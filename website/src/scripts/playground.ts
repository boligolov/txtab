// The playground: parse dropped files in the browser and show what the parser sees. Nothing leaves the page.
import { applySql, checkSqlReferences, openTable, parse, parseArchive, verifyOk, isNull, parseTemplate, expandTemplate, safeUrl } from '../lib/txtab/index.ts';
import type { ArchiveResult, Diagnostic, Doc, OpenResult, Source, Table } from '../lib/txtab/index.ts';
import { describeCsv } from '../lib/txtab/describe.ts';
import { sniffBom, decoderFor } from '../lib/txtab/text.ts';
import { EXAMPLES } from './examples.ts';

type Files = Map<string, Uint8Array>;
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

// ---------------------------------------------------------------- input

function sourceFor(files: Files): Source {
  const find = (p: string) => files.get(p) ?? files.get(p.replace(/^.*\//, '')) ?? null;
  return {
    read: (p) => find(p),
    list(dir) {
      const prefix = dir.endsWith('/') ? dir : dir + '/';
      const names = new Set<string>();
      for (const n of files.keys()) {
        if (!n.startsWith(prefix)) continue;
        const rest = n.slice(prefix.length);
        const slash = rest.indexOf('/');
        names.add(slash < 0 ? rest : rest.slice(0, slash + 1));
      }
      return names.size ? [...names] : null;
    },
  };
}

function pickMain(files: Files): string | null {
  const names = [...files.keys()];
  return (
    names.find((n) => /\.txtab\.zip$/i.test(n)) ??
    names.find((n) => /\.txtab$/i.test(n)) ??
    names.find((n) => /\.zip$/i.test(n)) ??
    names.find((n) => /\.(csv|tsv|txt)$/i.test(n)) ??
    names[0] ??
    null
  );
}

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

// ---------------------------------------------------------------- run

interface Run {
  name: string;
  bytes: Uint8Array;
  doc: Doc;
  archive: ArchiveResult | null;
  opened: Record<number, OpenResult>;
  converted: { from: string; text: string } | null;
  gap: string | null;
  /** Where reference= files come from: the dropped files, or the archive's entries. */
  source: Source | null;
  /** sql-reference-not-found for scripts that were not dropped with the file. */
  sqlDiags: Diagnostic[];
}

function analyse(name: string, files: Files, converted: Run['converted'] = null): Run | { notTxtab: string } {
  const bytes = files.get(name)!;
  let doc: Doc;
  let archive: ArchiveResult | null = null;
  let src: Source | null = sourceFor(files);
  let gap: string | null = null;
  if (/\.zip$/i.test(name)) {
    archive = parseArchive(bytes, name, sourceFor(files));
    doc = archive.doc;
    src = archive.source;
    gap = archive.gap;
  } else doc = parse(bytes);

  if (!doc.recognized && !converted) {
    if (/\.zip$/i.test(name)) return { notTxtab: `${name} is not a ZIP archive.` };
    const text = decodeLoose(bytes);
    try {
      const d = describeCsv(text, name);
      const newName = name.replace(/\.[^.]+$/, '') + '.txtab';
      files.set(newName, enc.encode(d.text));
      return analyse(newName, files, { from: name, text: d.text });
    } catch (e) {
      return { notTxtab: `${name} is not Text Tables, and it does not read as CSV: ${(e as Error).message}` };
    }
  }
  const opened: Record<number, OpenResult> = { ...(archive?.opened ?? {}) };
  if (doc.ok && src) {
    for (const t of doc.tables) {
      if (t.reference === null || opened[t.index]) continue;
      opened[t.index] = openTable(t, src);
      if (opened[t.index].gap) gap = opened[t.index].gap;
    }
  }
  const sqlDiags = doc.ok ? checkSqlReferences(doc, src) : [];
  return { name, bytes, doc, archive, opened, converted, gap, source: src, sqlDiags };
}

function decodeLoose(bytes: Uint8Array, encoding?: string | null): string {
  const bom = sniffBom(bytes);
  const name = bom?.encoding ?? encoding ?? 'UTF-8';
  const body = bom ? bytes.subarray(bom.length) : bytes;
  try {
    return (decoderFor(name) ?? decoderFor('UTF-8')!)(body);
  } catch {
    return new TextDecoder('utf-8').decode(body);
  }
}

// ---------------------------------------------------------------- render

const label = (t: Table) => t.name ?? `#${t.index}`;

function render(run: Run) {
  const { doc } = run;
  $('pg-file').textContent = run.name;
  const allDiags: Diagnostic[] = [...doc.diagnostics];
  for (const r of Object.values(run.opened)) for (const d of r.diagnostics) if (!allDiags.includes(d)) allDiags.push(d);
  allDiags.push(...run.sqlDiags);

  // convert banner
  const conv = $('pg-convert');
  conv.hidden = !run.converted;
  if (run.converted) {
    const link = el('a', { class: 'btn', href: '#', download: run.name }, `download ${run.name}`);
    link.addEventListener('click', (ev) => {
      ev.preventDefault();
      const a = el('a', { href: URL.createObjectURL(new Blob([run.converted!.text], { type: 'text/txtab' })), download: run.name });
      a.click();
      setTimeout(() => URL.revokeObjectURL((a as HTMLAnchorElement).href), 1000);
    });
    $('pg-convert-body').replaceChildren(
      el('p', {}, `${run.converted.from} is plain CSV. Here it is described as Text Tables: column types inferred from the values, aggregates computed over every row. Check the types before you rely on them.`),
      link,
    );
  }

  // status
  const verdict = !doc.recognized
    ? el('p', { class: 'verdict bad' }, '✗ not Text Tables')
    : run.gap
      ? el('p', { class: 'verdict warn' }, `… ${run.gap}`)
      : doc.ok
        ? el('p', { class: 'verdict ok' }, allDiags.some((d) => d.severity === 'WARN') ? '✓ valid, with warnings' : '✓ valid')
        : el('p', { class: 'verdict bad' }, `✗ ${doc.error!.code}`);
  const extra = Object.values(run.opened).flatMap((r) => r.diagnostics);
  const rows: [string, string][] = [];
  if (doc.recognized) {
    rows.push(['verify', doc.ok && verifyOk(doc, extra) && !extra.some((d) => d.severity === 'FAIL') ? 'pass' : 'fail']);
    rows.push(['prefix', doc.prefix ?? '—']);
    rows.push(['version', doc.version ?? '—']);
    rows.push(['encoding', `${doc.encoding ?? '—'}${doc.bom ? ' (BOM)' : ''}`]);
    rows.push(['tables', String(doc.tables.length)]);
    rows.push(['lines', String(doc.lineCount)]);
    rows.push(['problems', `${allDiags.filter((d) => d.severity === 'FAIL').length} errors · ${allDiags.filter((d) => d.severity === 'WARN').length} warnings`]);
    if (run.archive) {
      rows.push(['main file', run.archive.mainName ?? '—']);
      rows.push(['entries', String(run.archive.entries.length)]);
      const c = run.archive.comment;
      rows.push(['zip comment', !c.present ? 'none' : `${c.bytes} bytes${c.truncated ? ', truncated' : ''}${c.valid ? '' : ', not usable'}`]);
    }
  }
  $('pg-status').replaceChildren(verdict, el('dl', { class: 'kv' }, ...rows.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));

  // diagnostics
  const dl = $('pg-diags');
  if (!allDiags.length) dl.replaceChildren(el('p', { class: 'muted' }, doc.recognized ? 'No errors, no warnings.' : '—'));
  else {
    dl.replaceChildren(
      el('ul', { class: 'diags' }, ...allDiags.map((d) => {
        const where = [d.line ? `line ${d.line}` : '', d.table !== undefined && doc.tables[d.table] ? `table ${label(doc.tables[d.table])}` : ''].filter(Boolean).join(' · ');
        const code = el('a', { class: 'code', href: '/spec/0.1/errors/' }, d.code);
        const line = d.line ? el('button', { type: 'button', class: 'jump', 'data-line': String(d.line) }, where) : el('span', { class: 'where' }, where);
        return el('li', { class: d.severity === 'FAIL' ? 'fail' : 'warn' }, el('span', { class: 'sev' }, d.severity), code, line, el('span', { class: 'msg' }, d.message));
      })),
    );
    dl.querySelectorAll<HTMLButtonElement>('button.jump').forEach((b) => b.addEventListener('click', () => jumpTo(Number(b.dataset.line))));
  }

  renderTables(run);
  renderSql(run);
  renderSource(run, allDiags);
}

function renderTables(run: Run) {
  const box = $('pg-tables');
  const { doc } = run;
  if (!doc.tables.length) {
    box.replaceChildren(el('p', { class: 'muted' }, doc.recognized && doc.ok ? 'The file declares no tables.' : '—'));
    return;
  }
  const tabs = el('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Tables' });
  const panel = el('div', { class: 'table-panel', role: 'tabpanel' });
  const show = (k: number) => {
    tabs.querySelectorAll('button').forEach((b, i) => {
      b.setAttribute('aria-selected', i === k ? 'true' : 'false');
      (b as HTMLButtonElement).tabIndex = i === k ? 0 : -1;
    });
    panel.replaceChildren(...tableView(doc.tables[k], run));
  };
  doc.tables.forEach((t, k) => {
    const b = el('button', { type: 'button', role: 'tab', class: 'tab' }, label(t));
    b.addEventListener('click', () => show(k));
    tabs.append(b);
  });
  box.replaceChildren(tabs, panel);
  show(0);
}

function tableView(t: Table, run: Run): Node[] {
  const out: Node[] = [];
  const opened = run.opened[t.index];
  const dialect = `delim=${t.delim} quote=${t.quote}${t.nullMarker ? ` null=${t.nullMarker}` : ''}`;
  const facts: [string, string][] = [
    ['rows', `${t.rows} declared${t.rowsRead !== null ? ` · ${t.rowsRead} read` : ' · not opened'}${t.rowsRead !== null && t.rowsRead !== t.rows ? ' ✗' : t.rowsRead !== null ? ' ✓' : ''}`],
    ['header', t.header ? 'yes' : 'no'],
    ['dialect', dialect],
    ['encoding', t.encoding],
    ['data', t.reference === null ? 'inline' : `${t.storage === 'columns' ? 'columns in ' : ''}${t.reference}${opened && !t.data ? ' (not found)' : ''}`],
  ];
  if (t.columnsDeclared !== null) facts.push(['columns=', String(t.columnsDeclared)]);
  if (t.dataSize !== null) facts.push(['data-size', `${t.dataSize} bytes`]);
  for (const [k, v] of Object.entries(t.meta)) facts.push([`meta-${k}`, v || '(flag)']);
  out.push(el('dl', { class: 'kv facts' }, ...facts.flatMap(([k, v]) => [el('dt', {}, k), el('dd', {}, v)])));

  // the grid
  const data = t.data;
  const width = t.width ?? Math.max(0, ...t.columns.map((c) => (c.cell ?? -1) + 1));
  const byCell = new Map(t.columns.filter((c) => c.cell !== null).map((c) => [c.cell!, c]));
  if (data && width) {
    const head = Array.from({ length: width }, (_, k) => data.header?.[k] ?? byCell.get(k)?.name ?? String(k));
    const types = Array.from({ length: width }, (_, k) => {
      const c = byCell.get(k);
      if (!c) return '';
      return [c.type, c.attrs.unit, c.attrs.role].filter(Boolean).join(' · ');
    });
    const noteAt = new Map<string, string[]>();
    for (const n of t.notes) {
      if (n.resolvedRow === null || n.resolvedCol === null) continue;
      const k = `${n.resolvedRow}:${n.resolvedCol}`;
      noteAt.set(k, [...(noteAt.get(k) ?? []), n.text]);
    }
    const linkAt = new Map(t.links.filter((l) => l.resolved).map((l) => [`${l.resolvedRow}:${l.resolvedCol}`, l.href]));
    const templates = new Map<number, ReturnType<typeof parseTemplate>>();
    for (const c of t.columns) if (c.cell !== null && c.attrs.link !== undefined) templates.set(c.cell, parseTemplate(c.attrs.link));

    const table = el('table', { class: 'grid' });
    table.append(
      el('thead', {},
        el('tr', {}, el('th', { class: 'rn', scope: 'col' }, '#'), ...head.map((h) => el('th', { scope: 'col' }, h))),
        el('tr', { class: 'types' }, el('th', { class: 'rn' }, ''), ...types.map((x) => el('th', {}, x))),
      ),
    );
    const body = el('tbody');
    data.records.slice(0, MAX_ROWS).forEach((r, i) => {
      const tr = el('tr', {}, el('td', { class: 'rn' }, String(i)));
      for (let k = 0; k < width; k++) {
        const v = r[k];
        const td = el('td');
        if (v === undefined) td.append(el('span', { class: 'missing' }, ''));
        else if (isNull(t, v)) td.append(el('span', { class: 'null', title: 'null' }, '∅'));
        else {
          let href = linkAt.get(`${i}:${k}`) ?? null;
          const tpl = templates.get(k);
          if (!href && tpl) href = expandTemplate(t, tpl, r, k);
          td.append(href && safeUrl(href) ? el('a', { href, rel: 'noopener noreferrer nofollow', target: '_blank' }, v) : v);
        }
        const notes = noteAt.get(`${i}:${k}`);
        if (notes) {
          td.classList.add('has-note');
          td.append(el('span', { class: 'note-dot', title: notes.join('\n') }, '●'));
        }
        tr.append(td);
      }
      body.append(tr);
    });
    for (const [name, vals] of Object.entries(t.aggregates)) {
      body.append(el('tr', { class: 'agg' }, el('td', { class: 'rn' }, name), ...Array.from({ length: width }, (_, k) => el('td', {}, vals[k] ?? ''))));
    }
    table.append(body);
    out.push(el('div', { class: 'grid-wrap' }, table));
    if (data.records.length > MAX_ROWS) out.push(el('p', { class: 'muted' }, `Showing the first ${MAX_ROWS} of ${data.records.length} records.`));
  } else {
    out.push(el('p', { class: 'muted' }, t.reference !== null ? `The data is in ${t.reference}. Drop it together with this file to see the rows.` : 'No data.'));
  }

  // columns
  if (t.columns.length) {
    const attrs = (c: Table['columns'][number]) =>
      Object.entries(c.attrs).filter(([k]) => !['name', 'title', 'type', 'unit', 'role', 'agg', 'index'].includes(k)).map(([k, v]) => `${k}=${v}`).join(' ');
    out.push(el('h3', {}, 'columns'));
    out.push(el('div', { class: 'grid-wrap' }, el('table', { class: 'grid cols' },
      el('thead', {}, el('tr', {}, ...['name', 'title', 'type', 'unit', 'role', 'agg', 'bound to', 'other'].map((h) => el('th', { scope: 'col' }, h)))),
      el('tbody', {}, ...t.columns.map((c) => el('tr', {},
        el('td', {}, c.name ?? `index ${c.index}`), el('td', {}, c.title ?? ''), el('td', {}, c.type ?? ''), el('td', {}, c.attrs.unit ?? ''),
        el('td', {}, c.attrs.role ?? ''), el('td', {}, c.attrs.agg ?? ''),
        el('td', {}, c.computed && !c.materialized ? 'computed' : c.cell !== null ? `field ${c.cell}` : '—'), el('td', { class: 'other' }, attrs(c)),
      ))),
    )));
  }

  // notes, links, charts
  if (t.notes.length) {
    out.push(el('h3', {}, 'notes'));
    out.push(el('ul', { class: 'plain' }, ...t.notes.map((n) => el('li', {},
      el('span', { class: 'tag' }, n.target), ' ',
      [n.col !== null ? `col=${n.col}` : '', n.row !== null ? `row=${n.row}` : '', n.key !== null ? `key=${n.key}` : ''].filter(Boolean).join(' '),
      n.resolved === false ? el('span', { class: 'bad' }, ' (unresolved)') : '',
      ' — ', n.text, n.attrs.author ? el('span', { class: 'muted' }, ` · ${n.attrs.author}`) : '',
    ))));
  }
  if (t.charts.length) {
    out.push(el('h3', {}, 'charts'));
    out.push(el('ul', { class: 'plain' }, ...t.charts.map((c) => el('li', {},
      el('span', { class: 'tag' }, c.engine ? `chart-${c.engine}` : c.type ?? ''), ' ',
      c.engine ? (c.payload ?? '').slice(0, 120) : Object.entries(c.attrs).filter(([k]) => k !== 'type').map(([k, v]) => `${k}=${v}`).join(' '),
    ))));
  }
  return out;
}

function renderSql(run: Run) {
  const box = $('pg-sql');
  const { doc } = run;
  if (!doc.sql.length) {
    box.replaceChildren(el('p', { class: 'muted' }, 'No sql-* lines in this file.'));
    return;
  }
  const targets = [...new Set(doc.sql.map((l) => l.token))];
  const select = el('select', { id: 'pg-sql-target', 'aria-label': 'Target dialect' }, ...targets.map((t) => el('option', { value: t }, t))) as HTMLSelectElement;
  const outBox = el('div');
  const show = () => {
    const a = applySql(doc, select.value, { source: run.source });
    const dql = doc.sql.filter((l) => l.section === 'dql' && l.dialect === a.lines[0]?.dialect);
    const terminated = (t: string) => (/;\s*$/.test(t) ? t.replace(/\s+$/, '') : t + ';');
    outBox.replaceChildren(
      el('pre', { class: 'sql' }, ...a.statements.map(({ line: l, text }) => el('span', {}, el('span', { class: 'muted' }, `-- ${l.section}, line ${l.line}${l.table >= 0 ? `, table ${label(doc.tables[l.table])}` : ''}${l.reference ? `, ${l.reference}` : ''}\n`), terminated(text) + '\n'))),
      a.warnings.length ? el('p', { class: 'muted' }, a.warnings.map((w) => w.code).join(', ')) : '',
      dql.length ? el('p', { class: 'muted' }, `${dql.length} sql-dql line(s) for this dialect: shown in the source, never executed.`) : '',
    );
  };
  select.addEventListener('change', show);
  box.replaceChildren(el('label', { class: 'row' }, 'target ', select), outBox);
  show();
}

function renderSource(run: Run, diags: Diagnostic[]) {
  const box = $('pg-source');
  const text = decodeLoose(run.bytes, run.doc.encoding);
  if (/\.zip$/i.test(run.name)) {
    const c = run.archive?.comment;
    box.replaceChildren(
      el('p', { class: 'muted' }, `Archive entries: ${run.archive?.entries.join(', ') || '—'}`),
      c?.text ? el('pre', { class: 'src' }, c.text) : el('p', { class: 'muted' }, 'No readable ZIP comment.'),
    );
    return;
  }
  const lines = text.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  const marks = new Map<number, string>();
  for (const d of diags) if (d.line) marks.set(d.line, d.severity === 'FAIL' || marks.get(d.line) === 'fail' ? 'fail' : 'warn');
  const P = run.doc.prefix;
  const pre = el('pre', { class: 'src' });
  lines.slice(0, MAX_SOURCE_LINES).forEach((l, k) => {
    const n = k + 1;
    const isSys = P !== null && (l === P || l.startsWith(P + ' '));
    const line = el('span', { class: `sl${marks.has(n) ? ' ' + marks.get(n) : ''}`, id: `src-${n}` }, el('span', { class: 'ln' }, String(n)));
    if (isSys && n > 1) {
      const rest = l.slice(P!.length + 1);
      const sp = rest.indexOf(' ');
      const kw = sp < 0 ? rest : rest.slice(0, sp);
      line.append(el('span', { class: 't-pfx' }, P!), ' ', el('span', { class: kw === '--' ? 't-comment' : 't-kw' }, kw));
      if (sp >= 0) line.append(...payloadNodes(kw, rest.slice(sp)));
    } else if (n === 1 && P !== null) {
      const sp1 = l.indexOf(' ', P.length + 1);
      line.append(el('span', { class: 't-pfx' }, P), ' ', el('span', { class: 't-kw' }, sp1 < 0 ? l.slice(P.length + 1) : l.slice(P.length + 1, sp1)));
      if (sp1 >= 0) line.append(...payloadNodes('texttables=', l.slice(sp1)));
    } else line.append(el('span', { class: 't-data' }, l));
    pre.append(line);
  });
  box.replaceChildren(pre);
  if (lines.length > MAX_SOURCE_LINES) box.append(el('p', { class: 'muted' }, `First ${MAX_SOURCE_LINES} of ${lines.length} lines.`));
}

// key=value payloads show their keys in violet, as on the rest of the site
const KV_KEYWORDS = new Set(['table', 'column', 'note', 'link', 'chart']);
function payloadNodes(kw: string, rest: string): (Node | string)[] {
  if (!KV_KEYWORDS.has(kw) && !kw.startsWith('texttables=')) return [kw === '--' ? el('span', { class: 't-comment' }, rest) : rest];
  return [...rest.matchAll(/([A-Za-z][\w-]*)=("(?:[^"]|"")*"|\S*)|(\s+|\S+)/g)].map((m) =>
    m[1] ? el('span', {}, el('span', { class: 't-key' }, m[1]), '=', m[2]) : m[3],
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

function load(files: Files, main?: string) {
  const name = main ?? pickMain(files);
  if (!name) return;
  try {
    const r = analyse(name, files);
    if ('notTxtab' in r) showMessage(r.notTxtab);
    else render(r);
  } catch (e) {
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
    const name = text.trimStart().match(/^\S{1,8} texttables=/) ? 'pasted.txtab' : 'pasted.csv';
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
