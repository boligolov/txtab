// The playground: reads dropped files in the browser and shows what is in them. Nothing leaves the page.
import { CODES, dialects } from 'txtab';
import type { Column, Doc, Note, Table } from 'txtab';
import { analyse, NotATable, pickMain, sqlView } from './analyse.ts';
import type { Files, Run } from './analyse.ts';
import { EXAMPLES } from './examples.ts';

type Child = Node | string | null | undefined | false;

const MAX_ROWS = 200;
const MAX_SOURCE_LINES = 600;

function el(tag: string, attrs: Record<string, string | boolean | undefined> = {}, ...children: Child[]): HTMLElement {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === undefined || v === false) continue;
    if (k === 'class') e.className = String(v);
    else e.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of children) if (c !== null && c !== undefined && c !== false) e.append(c);
  return e;
}
const $ = (id: string) => document.getElementById(id)!;
const enc = new TextEncoder();
const muted = (text: string) => el('p', { class: 'muted' }, text);
const facts = (rows: [string, string][], cls = 'kv') => el('dl', { class: cls }, ...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)]));

// ---------------------------------------------------------------- input

async function readFileList(list: Iterable<File>): Promise<Files> {
  const files: Files = new Map();
  for (const f of list) {
    const data = new Uint8Array(await f.arrayBuffer());
    files.set(f.name, data);
    const rel = (f as File & { webkitRelativePath?: string }).webkitRelativePath;
    if (rel) files.set(rel.split('/').slice(1).join('/'), data);
  }
  return files;
}

// ---------------------------------------------------------------- render

const label = (t: Table) => t.name ?? `#${t.position}`;

function render(run: Run) {
  const { doc } = run;
  $('pg-file').textContent = run.name;
  renderConverted(run);
  renderStatus(run);
  renderProblems(doc);
  renderTables(doc);
  renderSql(doc);
  renderSource(run);
}

function renderConverted({ converted, name }: Run) {
  $('pg-convert').hidden = !converted;
  if (!converted) return;
  const link = el('a', { class: 'btn', href: '#', download: name }, `download ${name}`);
  link.addEventListener('click', (ev) => {
    ev.preventDefault();
    const href = URL.createObjectURL(new Blob([converted.text], { type: 'text/txtab' }));
    el('a', { href, download: name }).click();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
  });
  $('pg-convert-body').replaceChildren(
    el('p', {}, `${converted.from} is plain CSV. Here is a description for it, with column types guessed from the values. Keep ${name} next to ${converted.from}, which stays as it is. Check the types, and add what only you know: units, keys, meanings.`),
    link,
  );
}

function renderStatus({ doc, archive }: Run) {
  const verdict = doc.error
    ? el('p', { class: 'verdict bad' }, `✗ ${doc.error.code}`)
    : !doc.verified
      ? el('p', { class: 'verdict warn' }, '✗ readable, but the data and its description disagree')
      : el('p', { class: 'verdict ok' }, doc.warnings.length ? '✓ valid, with warnings' : '✓ valid');
  const count = (severity: string) => doc.diagnostics.filter((d) => d.severity === severity).length;
  const rows: [string, string][] = [
    ['verify', doc.verified ? 'pass' : 'fail'],
    ['version', doc.version],
    ['tables', String(doc.tables.length)],
    ['problems', `${count('FAIL')} errors · ${count('WARN')} warnings`],
    ...[...doc.meta].map(([k, v]): [string, string] => [`meta-${k}`, v || '(flag)']),
  ];
  if (archive) {
    rows.push(['main file', archive.main], ['entries', String(archive.entries.length)], ['zip comment', archive.comment ? `${enc.encode(archive.comment).length} bytes` : 'none']);
  }
  const general = doc.notes.filter((n) => n.table === undefined);
  $('pg-status').replaceChildren(verdict, facts(rows), ...(general.length ? [notesList(general)] : []));
}

/** Where a code is explained: the page of its extension, or the core. */
function codeHref(code: string): string {
  const extensions = JSON.parse($('pg-diags').dataset.codes!) as Record<string, string>;
  return Object.hasOwn(extensions, code) ? `/spec/extensions/${extensions[code]}/#codes` : '/spec/core/#conformance';
}

function renderProblems({ diagnostics }: Doc) {
  const box = $('pg-diags');
  if (!diagnostics.length) return box.replaceChildren(muted('No errors, no warnings.'));
  box.replaceChildren(
    el('ul', { class: 'diags' }, ...diagnostics.map((d) => {
      const jump = d.line > 0 && el('button', { type: 'button', class: 'jump' }, `line ${d.line}`);
      if (jump) jump.addEventListener('click', () => jumpTo(d.line));
      const code = CODES.includes(d.code) ? el('a', { class: 'code', href: codeHref(d.code) }, d.code) : d.code;
      return el('li', { class: d.severity === 'FAIL' ? 'fail' : 'warn' }, el('span', { class: 'sev' }, d.severity), code, jump || el('span', { class: 'where' }), el('span', { class: 'msg' }, d.message));
    })),
  );
}

function renderTables(doc: Doc) {
  const box = $('pg-tables');
  if (!doc.tables.length) return box.replaceChildren(muted(doc.ok ? 'The file has no tables.' : '—'));
  const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Tables' });
  const panel = el('div', { class: 'table-panel', role: 'tabpanel' });
  const show = (k: number) => {
    tabs.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-selected', i === k ? 'true' : 'false');
      b.tabIndex = i === k ? 0 : -1;
    });
    panel.replaceChildren(...tableView(doc.tables[k], doc));
  };
  doc.tables.forEach((t, k) => {
    const b = el('button', { type: 'button', role: 'tab', class: 'tab' }, label(t));
    b.addEventListener('click', () => show(k));
    tabs.append(b);
  });
  box.replaceChildren(tabs, panel);
  show(0);
}

function tableView(t: Table, doc: Doc): Node[] {
  const about: [string, string][] = [];
  const description = t.keys.get('description');
  if (description) about.push(['description', description]);
  about.push(
    ['records', !t.read ? 'not opened' : t.rows === undefined ? String(t.records.length) : `${t.records.length} read · ${t.rows} declared ${t.rows === t.records.length ? '✓' : '✗'}`],
    ['data', t.reference === undefined ? 'inline' : `${t.reference}${t.read ? '' : ' (not found)'}`],
    ['delimiter', t.delim === '\t' ? 'tab' : t.delim],
  );
  if (t.primaryKey.length) about.push(['primary key', t.primaryKey.join(', ')]);
  for (const u of t.unique) about.push(['unique', u.join(', ')]);
  for (const x of t.index) about.push(['index', x.join(', ')]);
  for (const f of t.foreignKeys) about.push(['foreign key', `${f.columns.join(', ')} → ${f.table} (${f.target.join(', ')})${f.onDelete ? `, on delete: ${f.onDelete}` : ''}${f.onUpdate ? `, on update: ${f.onUpdate}` : ''}`]);
  for (const [k, v] of t.meta) if (!t.implicit) about.push([`meta-${k}`, v || '(flag)']);
  const notes = doc.notes.filter((n) => n.table === t.position);
  const out: Node[] = [facts(about, 'kv facts')];
  if (t.read && t.width) out.push(...grid(t, t.width, notes));
  else out.push(muted(t.read ? 'No data.' : `The data is in ${t.reference}. Drop it together with this file to see the records.`));
  if (t.columns.length) out.push(el('h3', {}, 'columns'), columnsView(t));
  for (const [col, labels] of t.labels) {
    out.push(el('h3', {}, `values of ${col}`), facts([...labels]));
  }
  if (notes.length) out.push(el('h3', {}, 'notes'), notesList(notes));
  return out;
}

function grid(t: Table, width: number, notes: Note[]): Node[] {
  const at = Array.from({ length: width }, (_, p) => {
    const c = t.columnAt(p);
    const name = c?.name ?? t.headerCells?.[p] ?? String(p);
    return { c, head: t.headerCells?.[p] ?? name, links: t.links.get(name), labels: t.labels.get(name) };
  });
  const noteAt = new Map<string, string[]>();
  for (const n of notes) {
    if (n.row === undefined) continue;
    // a note without a column is about the whole record; without a header row a column is named by its number
    const p = n.col === undefined ? -1 : (t.positionOf(n.col) ?? Number(n.col));
    noteAt.set(`${n.row}:${p}`, [...(noteAt.get(`${n.row}:${p}`) ?? []), n.text]);
  }
  const dot = (row: number, p: number) => {
    const all = noteAt.get(`${row}:${p}`);
    return all && el('span', { class: 'note-dot', title: all.join('\n') }, '●');
  };
  const body = el('tbody');
  t.records.slice(0, MAX_ROWS).forEach((r, i) => {
    const cells = r.map((v, p) => {
      const href = at[p].links?.[i];
      const mark = dot(i, p);
      const content = v === null ? el('span', { class: 'null', title: 'null' }, '∅') : href ? el('a', { href, rel: 'noopener noreferrer nofollow', target: '_blank' }, v) : v;
      return el('td', { class: mark && 'has-note', title: v === null ? undefined : at[p].labels?.get(v) }, content, mark);
    });
    body.append(el('tr', {}, el('td', { class: 'rn' }, String(i), dot(i, -1)), ...cells));
  });
  for (const [name, values] of t.aggregates) {
    body.append(el('tr', { class: 'agg' }, el('td', { class: 'rn' }, name), ...at.map((_, p) => el('td', {}, values[p] ?? ''))));
  }
  const table = el('table', { class: 'grid' },
    el('thead', {},
      el('tr', {}, el('th', { class: 'rn', scope: 'col' }, '#'), ...at.map((a) => el('th', { scope: 'col', title: a.c?.get('description') }, a.head))),
      el('tr', { class: 'types' }, el('th', { class: 'rn' }), ...at.map(({ c }) => el('th', {}, [c?.get('type'), c?.get('unit')].filter(Boolean).join(' · ')))),
    ),
    body,
  );
  const out: Node[] = [el('div', { class: 'grid-wrap' }, table)];
  if (t.records.length > MAX_ROWS) out.push(muted(`Showing the first ${MAX_ROWS} of ${t.records.length} records.`));
  return out;
}

function columnsView(t: Table): Node {
  const shown = ['name', 'title', 'type', 'unit', 'description'];
  const other = (c: Column) => [...c.attrs].filter(([k]) => !shown.includes(k) && k !== 'index').flatMap(([k, all]) => all.map((v) => `${k}=${v}`)).join(' ');
  return el('div', { class: 'grid-wrap' }, el('table', { class: 'grid cols' },
    el('thead', {}, el('tr', {}, ...[...shown, 'field', 'other'].map((h) => el('th', { scope: 'col' }, h)))),
    el('tbody', {}, ...t.columns.map((c) => el('tr', {},
      ...shown.map((k) => el('td', { class: k === 'description' && 'other' }, c.get(k) ?? (k === 'name' ? `index ${c.get('index')}` : ''))),
      el('td', {}, c.position === undefined ? '—' : String(c.position)),
      el('td', { class: 'other' }, other(c)),
    ))),
  ));
}

function notesList(notes: Note[]): Node {
  return el('ul', { class: 'plain' }, ...notes.map((n) => {
    const where = ['row', 'key', 'col'].flatMap((k) => n.keys.all(k).map((v) => `${k}=${v}`)).join(' ');
    const tag = where || (n.row !== undefined ? `row=${n.row}` : n.table === undefined ? 'file' : 'table');
    const lost = n.row === undefined && (n.keys.has('row') || n.keys.has('key'));
    const by = [n.keys.get('author'), n.keys.get('created')].filter(Boolean).join(', ');
    return el('li', {}, el('span', { class: 'tag' }, tag), lost && el('span', { class: 'bad' }, ' (no such record)'), ` ${n.text}`, by && el('span', { class: 'muted' }, ` · ${by}`));
  }));
}

function renderSql(doc: Doc) {
  const box = $('pg-sql');
  if (!doc.ok || !doc.tables.length) return box.replaceChildren(muted('—'));
  const written = [...new Set(doc.sql.map((s) => s.dialect))];
  const targets = [...new Set([...written, ...dialects])];
  const select = el('select', { 'aria-label': 'Database' }, ...targets.map((t) => el('option', { value: t }, t))) as HTMLSelectElement;
  const schemas = el('input', { type: 'checkbox' }) as HTMLInputElement;
  const inSchemas = doc.tables.some((t) => t.keys.has('schema')) && el('label', { class: 'row' }, schemas, ' tables in their schemas');
  const out = el('div');
  const show = () => {
    const { script, queries, refused } = sqlView(doc, select.value, schemas.checked);
    const comment = (text: string) => el('span', { class: 'muted' }, `-- ${text}\n`);
    const lines = (all: string[]) => all.map((q) => `${q.replace(/;\s*$/, '')};\n`);
    out.replaceChildren(...[
      refused && el('p', { class: 'bad' }, refused),
      script && el('pre', { class: 'sql' }, ...lines(script.before), comment(`the data: ${script.order.join(', ')}`), ...lines(script.after)),
      script?.notes.length && el('h3', {}, 'what to know'),
      script?.notes.length && el('ul', { class: 'plain' }, ...script.notes.map((n) => el('li', {}, n))),
      queries.length && el('h3', {}, 'queries in the file'),
      queries.length && el('pre', { class: 'sql' }, ...lines(queries)),
    ].filter((x): x is HTMLElement => x instanceof Node));
  };
  select.addEventListener('change', show);
  schemas.addEventListener('change', show);
  box.replaceChildren(...[el('label', { class: 'row' }, 'database ', select), inSchemas, out].filter((x) => x instanceof Node));
  show();
}

function renderSource({ doc, main, archive }: Run) {
  const box = $('pg-source');
  const lines = new TextDecoder().decode(main).split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (lines.at(-1) === '') lines.pop();
  const marks = new Map<number, string>();
  for (const d of doc.diagnostics) if (marks.get(d.line) !== 'fail') marks.set(d.line, d.severity === 'FAIL' ? 'fail' : 'warn');
  const pre = el('pre', { class: 'src' });
  lines.slice(0, MAX_SOURCE_LINES).forEach((l, k) => {
    const n = k + 1;
    const line = el('span', { class: `sl ${marks.get(n) ?? ''}`, id: `src-${n}` }, el('span', { class: 'ln' }, String(n)));
    if (l === '#' || l.startsWith('# ')) {
      const [, kw, rest] = /^# ?(\S*)(.*)$/su.exec(l)!;
      line.append(el('span', { class: 't-pfx' }, '#'), ' ', el('span', { class: kw === '--' ? 't-comment' : 't-kw' }, kw), ...payloadNodes(kw, rest));
    } else line.append(el('span', { class: 't-data' }, l));
    pre.append(line);
  });
  box.replaceChildren(pre);
  if (lines.length > MAX_SOURCE_LINES) box.append(muted(`First ${MAX_SOURCE_LINES} of ${lines.length} lines.`));
  if (archive) box.prepend(muted(`${archive.main} in the archive, with: ${archive.entries.filter((e) => e !== archive.main).join(', ') || 'nothing else'}`));
}

// key=value payloads show their keys in violet, as on the rest of the site
const KV_KEYWORDS = new Set(['table', 'column', 'note', 'link', 'page', 'foreign-key', 'unique', 'index', 'value']);
function payloadNodes(kw: string, rest: string): (Node | string)[] {
  if (!KV_KEYWORDS.has(kw) && !kw.startsWith('texttables=')) return [kw === '--' ? el('span', { class: 't-comment' }, rest) : rest];
  return [...rest.matchAll(/([a-z][a-z0-9-]*)=("(?:[^"]|"")*"|\S*)|\s+|\S+/g)].map((m) =>
    m[1] ? el('span', {}, el('span', { class: 't-key' }, m[1]), '=', m[2]) : m[0],
  );
}

function jumpTo(line: number) {
  const target = document.getElementById(`src-${line}`);
  if (!target) return;
  target.scrollIntoView({ block: 'center', behavior: 'smooth' });
  target.classList.add('flash');
  setTimeout(() => target.classList.remove('flash'), 1200);
}

function showMessage(msg: string) {
  $('pg-convert').hidden = true;
  $('pg-file').textContent = '—';
  $('pg-status').replaceChildren(el('p', { class: 'verdict bad' }, '✗ ' + msg));
  for (const id of ['pg-diags', 'pg-tables', 'pg-sql', 'pg-source']) $(id).replaceChildren(el('p', { class: 'muted' }, '—'));
}

function load(files: Files, main = pickMain(files)) {
  if (main === undefined) return;
  try {
    render(analyse(main, files));
  } catch (e) {
    if (e instanceof NotATable) return showMessage(e.message);
    showMessage(`the playground hit a bug: ${(e as Error).message}`);
    console.error(e);
  }
}

// ---------------------------------------------------------------- wiring

export function mount() {
  const drop = $('pg-drop');
  const input = $('pg-files') as HTMLInputElement;
  input.addEventListener('change', async () => {
    if (input.files?.length) load(await readFileList(input.files));
  });
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('over'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', async (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    if (e.dataTransfer?.files.length) load(await readFileList(e.dataTransfer.files));
  });
  $('pg-parse').addEventListener('click', () => {
    const text = ($('pg-text') as HTMLTextAreaElement).value;
    if (!text.trim()) return;
    const name = text.startsWith('# texttables=') ? 'pasted.txtab' : 'pasted.csv';
    load(new Map([[name, enc.encode(text)]]), name);
  });
  document.querySelectorAll<HTMLButtonElement>('[data-example]').forEach((b) =>
    b.addEventListener('click', () => {
      const ex = EXAMPLES[b.dataset.example!];
      ($('pg-text') as HTMLTextAreaElement).value = ex.text;
      ($('pg-paste') as HTMLDetailsElement).open = true;
      load(new Map([[ex.name, enc.encode(ex.text)]]), ex.name);
    }),
  );
  const first = EXAMPLES[Object.keys(EXAMPLES)[0]];
  ($('pg-text') as HTMLTextAreaElement).value = first.text;
  load(new Map([[first.name, enc.encode(first.text)]]), first.name);
}
