// Runs the TypeScript parser against the shared corpus: node scripts/fixtures.ts [filter]
// Walks fixtures/fixtures.yaml (fixtures/README.md) and checks every expectation the parser can answer.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { loadAll } from 'js-yaml';
import { CODES } from '../src/lib/txtab/errors.ts';
import { applySql, openTable, parse, parseArchive, verifyOk, type Doc, type OpenResult, type Source } from '../src/lib/txtab/index.ts';
import type { CommentInfo } from '../src/lib/txtab/archive.ts';

const root = process.env.TXTAB_FIXTURES ?? resolve(process.cwd(), '..', 'fixtures');
const filter = process.argv[2] ?? '';
const [head, entries] = loadAll(readFileSync(join(root, 'fixtures.yaml'), 'utf8')) as [{ error_kinds: string[] }, any[]];

function fsSource(dir: string): Source {
  return {
    read(p) {
      const f = join(dir, p);
      return existsSync(f) && statSync(f).isFile() ? new Uint8Array(readFileSync(f)) : null;
    },
    list(p) {
      const f = join(dir, p);
      if (!existsSync(f) || !statSync(f).isDirectory()) return null;
      return readdirSync(f, { withFileTypes: true }).map((e) => (e.isDirectory() ? e.name + '/' : e.name));
    },
  };
}

const J = (v: unknown) => JSON.stringify(v);
const sorted = (xs: string[]) => [...xs].sort();
let pass = 0;
let failed = 0;
let gaps = 0;
const report: string[] = [];

// the manifest's code list must equal the registry
const registry = Object.keys(CODES).sort();
if (J(sorted(head.error_kinds)) !== J(registry)) {
  const missing = registry.filter((c) => !head.error_kinds.includes(c));
  const extra = head.error_kinds.filter((c) => !registry.includes(c));
  report.push(`error_kinds differ from the registry: missing ${J(missing)}, extra ${J(extra)}`);
  failed++;
}

for (const e of entries) {
  if (e.superseded_by || !e.id.includes(filter)) continue;
  const x = e.expect ?? {};
  const errs: string[] = [];
  const eq = (what: string, got: unknown, want: unknown) => {
    if (J(got) !== J(want)) errs.push(`${what}: got ${J(got)}, want ${J(want)}`);
  };
  const path = join(root, e.id);
  const bytes = new Uint8Array(readFileSync(path));
  let doc: Doc;
  let source: Source | null = fsSource(dirname(path));
  let comment: CommentInfo | null = null;
  let gap: string | null = null;
  const opened: Record<number, OpenResult> = {};
  if (e.id.startsWith('archive/')) {
    const r = parseArchive(bytes, basename(path), fsSource(dirname(path)));
    doc = r.doc;
    source = r.source;
    comment = r.comment;
    gap = r.gap;
    Object.assign(opened, r.opened);
  } else doc = parse(bytes);

  if (gap) {
    gaps++;
    report.push(`GAP  ${e.id}: ${gap}`);
    continue;
  }

  if (x.recognized === false) eq('recognized', doc.recognized, false);
  else {
    eq('recognized', doc.recognized, true);
    if (x.parse) eq('parse', doc.ok ? 'ok' : 'fail', x.parse);
    if (x.error_kind) eq('error_kind', doc.error?.code ?? null, x.error_kind);
    if (x.warnings) eq('warnings', sorted(doc.diagnostics.filter((d) => d.severity === 'WARN').map((d) => d.code)), sorted(x.warnings));
    if (x.verify) eq('verify', verifyOk(doc) ? 'ok' : 'fail', x.verify);
    if (x.tables_read !== undefined) eq('tables_read', doc.tables.length, x.tables_read);
    if (x.prefix !== undefined) eq('prefix', doc.prefix, x.prefix);
    if (x.version !== undefined) eq('version', doc.version, x.version);
    if (x.encoding !== undefined) eq('encoding', doc.encoding, x.encoding);
    for (const [k, v] of Object.entries(x.first_line ?? {})) eq(`first_line.${k}`, doc.firstLine[k], v);
    if (x.meta) eq('meta', doc.meta, x.meta);
    if (x.notes) eq('notes', doc.notes.map((n) => ({ target: n.target })), x.notes);

    // open external data (reference= files, column directories)
    if (doc.ok && source) {
      for (const t of doc.tables) if (t.reference !== null && !opened[t.index]) opened[t.index] = openTable(t, source);
      const g = Object.values(opened).find((r) => r.gap);
      if (g) {
        gaps++;
        report.push(`GAP  ${e.id}: ${g.gap}`);
        continue;
      }
    }

    (x.tables ?? []).forEach((want: any, k: number) => {
      const t = doc.tables[k];
      if (!t) { errs.push(`tables[${k}] missing`); return; }
      const p = `tables[${k}]`;
      // columns: described physical columns (column lines that are stored or materialized)
      const physical = t.columns.filter((c) => !c.computed || c.materialized).length;
      const simple: Record<string, unknown> = {
        name: t.name, rows: t.rows, rows_read: t.rowsRead, storage: t.storage, reference: t.reference,
        columns: physical, delim: t.delim, encoding: t.encoding, header: String(t.header), data_size: t.dataSize,
      };
      for (const [key, v] of Object.entries(want)) {
        if (key in simple) { eq(`${p}.${key}`, simple[key], v); continue; }
        if (key === 'meta') {
          // spot check: the keys named; {} means none at all
          const m = v as Record<string, string>;
          if (!Object.keys(m).length) eq(`${p}.meta`, t.meta, {});
          for (const [mk, mv] of Object.entries(m)) eq(`${p}.meta.${mk}`, t.meta[mk], mv);
          continue;
        }
        if (key === 'aggregates') for (const [a, vals] of Object.entries(v as object)) eq(`${p}.aggregates.${a}`, t.aggregates[a], vals);
        else if (key === 'computed') {
          const c = v as { virtual?: string[]; materialized?: string[] };
          if (c.virtual) eq(`${p}.computed.virtual`, t.columns.filter((x) => x.computed && !x.materialized).map((x) => x.name), c.virtual);
          if (c.materialized) eq(`${p}.computed.materialized`, t.columns.filter((x) => x.computed && x.materialized).map((x) => x.name), c.materialized);
        } else if (key === 'charts') {
          const c = v as { count?: number; types?: string[]; engines?: string[] };
          if (c.count !== undefined) eq(`${p}.charts.count`, t.charts.length, c.count);
          if (c.types) eq(`${p}.charts.types`, t.charts.filter((x) => x.engine === null).map((x) => x.type), c.types);
          if (c.engines) eq(`${p}.charts.engines`, t.charts.filter((x) => x.engine !== null).map((x) => x.engine), c.engines);
        } else if (key === 'notes') {
          const c = v as { count?: number; targets?: string[]; resolved_rows?: (number | null)[]; texts?: string[] };
          if (c.count !== undefined) eq(`${p}.notes.count`, t.notes.length, c.count);
          if (c.targets) eq(`${p}.notes.targets`, t.notes.map((n) => n.target), c.targets);
          if (c.resolved_rows) eq(`${p}.notes.resolved_rows`, t.notes.map((n) => n.resolvedRow), c.resolved_rows);
          if (c.texts) eq(`${p}.notes.texts`, t.notes.map((n) => n.text), c.texts);
        } else if (key === 'links') {
          const c = v as { count?: number };
          if (c.count !== undefined) eq(`${p}.links.count`, t.links.length, c.count);
        } else errs.push(`${p}.${key}: runner does not check this field`);
      }
    });

    if (x.sql) {
      for (const [sec, n] of Object.entries(x.sql as Record<string, number>)) {
        const section = sec === 'pre_data' ? 'pre-data' : sec === 'post_data' ? 'post-data' : sec;
        eq(`sql.${sec}`, doc.sql.filter((l) => l.section === section).length, n);
      }
    }
    if (x.apply) {
      const a = applySql(doc, x.apply.target, { source });
      if (x.apply.order) eq('apply.order', a.lines.map((l) => l.line), x.apply.order);
      if (x.apply.warnings) eq('apply.warnings', sorted(a.warnings.map((w) => w.code)), sorted(x.apply.warnings));
      if (x.apply.references) eq('apply.references', a.references, x.apply.references);
    }
    for (const [key, want] of Object.entries((x.open ?? {}) as Record<string, any>)) {
      const t = doc.tables.find((tt) => tt.name === key) ?? doc.tables[Number(key)];
      if (!t) { errs.push(`open.${key}: no such table`); continue; }
      const r = opened[t.index];
      if (!r) { errs.push(`open.${key}: not opened`); continue; }
      if (want.rows_read !== undefined) eq(`open.${key}.rows_read`, t.rowsRead, want.rows_read);
      if (want.warnings) eq(`open.${key}.warnings`, sorted(r.diagnostics.filter((d) => d.severity === 'WARN').map((d) => d.code)), sorted(want.warnings));
      if (r.error) errs.push(`open.${key}: ${r.error.code} ${r.error.message}`);
    }
    if (x.comment) {
      const c = x.comment;
      if (!comment) errs.push('comment: not an archive');
      else {
        if (c.truncated !== undefined) eq('comment.truncated', comment.truncated, c.truncated);
        if (c.flag_line !== undefined) eq('comment.flag_line', comment.flagLine, c.flag_line);
        if (c.kept_tables) eq('comment.kept_tables', comment.keptTables, c.kept_tables);
        if (c.max_bytes !== undefined && comment.bytes > c.max_bytes) errs.push(`comment: ${comment.bytes} bytes > ${c.max_bytes}`);
        if (c.contains_comments !== undefined) eq('comment.contains_comments', comment.containsComments, c.contains_comments);
        if (c.equals_main_without_data !== undefined) eq('comment.equals_main_without_data', comment.equalsMainWithoutData, c.equals_main_without_data);
        for (const k of c.includes ?? []) if (!comment.keywords.includes(k)) errs.push(`comment: missing ${k}`);
        for (const k of c.excludes ?? []) if (comment.keywords.includes(k)) errs.push(`comment: has ${k}`);
      }
    }
  }

  if (errs.length) {
    failed++;
    report.push(`FAIL ${e.id}\n     ${errs.join('\n     ')}${doc.error ? `\n     (parser: ${doc.error.code} at line ${doc.error.line ?? '-'}: ${doc.error.message})` : ''}`);
  } else pass++;
}

console.log(report.join('\n'));
console.log(`\n${pass} passed, ${failed} failed, ${gaps} not implemented here (of ${entries.length} fixtures)`);
process.exit(failed ? 1 : 0);
