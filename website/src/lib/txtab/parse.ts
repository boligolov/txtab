// Text Tables parser: bytes in, Doc out. Follows spec/0.1/ section by section; the first FAIL stops it.
import { diag, ParseFail, type Diagnostic } from './errors.ts';
import { parseFormula } from './formula.ts';
import type { Chart, Column, Doc, Link, Note, SqlLine, SqlSection, Table } from './model.ts';
import {
  decoderFor, delimChars, isAsciiCompatible, latin1, quoteChar, sameEncoding, sniffBom, splitRecord, tokenizeKv,
  type Decode,
} from './text.ts';

export const SUPPORTED_VERSIONS = ['0.1'];
const KEYWORD = /^[a-z][a-z0-9-]*$/;
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;
const UINT = /^\d+$/;

const FILE_KEYS = new Set(['texttables', 'tables']);
const DEFAULT_KEYS = new Set(['delim', 'quote', 'null', 'encoding']);
const TABLE_KEYS = new Set(['name', 'rows', 'header', 'columns', 'reference', 'storage', 'section-size', 'data-size']);

const COLUMN_ATTRS = new Set([
  'name', 'title', 'description', 'index', 'type', 'format', 'example', 'unit', 'required', 'default',
  'min', 'max', 'len-min', 'len-max', 'enum', 'pattern', 'regexp-dialect', 'unique', 'references',
  'role', 'agg', 'order', 'separator', 'link', 'formula', 'materialized',
]);
const NUMERIC = new Set(['int', 'long', 'float', 'double', 'decimal']);
const AGGS = new Set(['count-nonnull', 'count-null', 'count-distinct', 'sum', 'avg', 'min', 'max', 'len-min', 'len-max']);
const NUMERIC_AGGS = new Set(['sum', 'avg', 'min', 'max']);
const STRING_AGGS = new Set(['len-min', 'len-max']);

const CHART_TYPES: Record<string, (c: Set<string>) => boolean> = {
  bar: (c) => c.has('x') && c.has('y'),
  line: (c) => c.has('x') && c.has('y'),
  area: (c) => c.has('x') && c.has('y'),
  point: (c) => c.has('x') || c.has('y'),
  circle: (c) => c.has('x') && c.has('y'),
  arc: (c) => c.has('theta'),
  rect: (c) => c.has('x') && c.has('y') && c.has('color'),
  tick: (c) => c.has('x') || c.has('y'),
  boxplot: (c) => c.has('x') || c.has('y'),
  text: (c) => c.has('x') && c.has('y') && c.has('text'),
  sparkline: (c) => c.has('y'),
};
const CHANNELS = new Set(['x', 'y', 'x2', 'y2', 'color', 'size', 'theta', 'radius', 'shape', 'opacity', 'column', 'row', 'detail', 'order', 'tooltip', 'text']);
const MODIFIERS = new Set(['title', 'aggregate', 'bin', 'stack', 'sort', 'limit', 'hole']);

export const SQL_DIALECTS: Record<string, string> = {
  ansi: 'ansi', mysql: 'mysql', mariadb: 'mariadb', postgres: 'postgres', postgresql: 'postgres', pg: 'postgres',
  mssql: 'mssql', sqlserver: 'mssql', sqlite: 'sqlite', oracle: 'oracle', db2: 'db2', clickhouse: 'clickhouse',
  snowflake: 'snowflake', bigquery: 'bigquery', duckdb: 'duckdb',
};
const SQL_TOKEN = /^[a-z][a-z0-9_]*(?:-[0-9a-z][0-9a-z.]*)?$/;

/** Splits a dialect token into a canonical dialect and a version (sql.md#dialects). */
export function splitDialect(token: string): { dialect: string; version: string | null; known: boolean } {
  const names = Object.keys(SQL_DIALECTS).sort((a, b) => b.length - a.length);
  for (const n of names) {
    if (token === n) return { dialect: SQL_DIALECTS[n], version: null, known: true };
    if (token.startsWith(n + '-')) return { dialect: SQL_DIALECTS[n], version: token.slice(n.length + 1), known: true };
  }
  return { dialect: token, version: null, known: false };
}

// ---------------------------------------------------------------- lines

interface Lines {
  count: number;
  /** Line i (0-based) is P + space, or exactly P. */
  isSys(i: number): boolean;
  /** Line i decoded with `decode`; FAILs with encoding-invalid-bytes. */
  text(i: number, decode?: Decode): string;
}

function byteLines(bytes: Uint8Array, start: number): Uint8Array[] {
  const out: Uint8Array[] = [];
  let s = start;
  for (let i = start; i < bytes.length; i++) {
    if (bytes[i] === 0x0a) {
      const e = i > s && bytes[i - 1] === 0x0d ? i - 1 : i;
      out.push(bytes.subarray(s, e));
      s = i + 1;
    }
  }
  if (s < bytes.length) {
    let e = bytes.length;
    if (bytes[e - 1] === 0x0d) e--;
    out.push(bytes.subarray(s, e));
  }
  return out;
}

function textLines(text: string): string[] {
  const parts = text.split('\n');
  if (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts.map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
}

// ---------------------------------------------------------------- helpers

function parseKv(payload: string, code: string, line: number, table: number | undefined, d: Diagnostic[]) {
  const r = tokenizeKv(payload);
  if (r.error) throw new ParseFail(diag(code, r.error, line, table));
  const attrs: Record<string, string> = {};
  for (const [k, v] of r.pairs) {
    if (k in attrs) d.push(diag('key-duplicate', `${k}= repeated; the last wins`, line, table));
    attrs[k] = v;
  }
  return attrs;
}

/** Reference paths: relative, never escaping their directory. */
export function referenceEscapes(ref: string): boolean {
  if (/^([/\\]|[A-Za-z]:)/.test(ref) || ref.includes('://')) return true;
  let depth = 0;
  for (const seg of ref.split(/[/\\]/)) {
    if (seg === '..') depth--;
    else if (seg && seg !== '.') depth++;
    if (depth < 0) return true;
  }
  return false;
}

export const isNull = (t: Table, v: string) => v === '' || (t.nullMarker !== null && v === t.nullMarker);

const percentEncode = (v: string) =>
  Array.from(new TextEncoder().encode(v))
    .map((b) => {
      const c = String.fromCharCode(b);
      return /[A-Za-z0-9\-._~]/.test(c) ? c : '%' + b.toString(16).toUpperCase().padStart(2, '0');
    })
    .join('');

export const SAFE_SCHEMES = new Set(['http', 'https', 'mailto']);
export const safeUrl = (url: string) => {
  const m = /^([A-Za-z][A-Za-z0-9+.-]*):/.exec(url);
  return !!m && SAFE_SCHEMES.has(m[1].toLowerCase());
};

type Piece = { lit: string } | { ph: string };
/** Parses a link= template; null when a `{` is never closed. */
export function parseTemplate(tpl: string): Piece[] | null {
  const out: Piece[] = [];
  let lit = '';
  for (let i = 0; i < tpl.length; i++) {
    const c = tpl[i];
    if (c === '{') {
      if (tpl[i + 1] === '{') { lit += '{'; i++; continue; }
      const end = tpl.indexOf('}', i + 1);
      if (end < 0) return null;
      if (lit) out.push({ lit });
      lit = '';
      out.push({ ph: tpl.slice(i + 1, end) });
      i = end;
    } else lit += c;
  }
  if (lit) out.push({ lit });
  return out;
}

/** The final URL of a link= template for one record, or null when a placeholder is null or unknown. */
export function expandTemplate(t: Table, pieces: Piece[], record: string[], cell: number): string | null {
  const single = pieces.length === 1 && 'ph' in pieces[0];
  let url = '';
  for (const p of pieces) {
    if ('lit' in p) { url += p.lit; continue; }
    const pos = placeholderCell(t, p.ph, cell);
    if (pos === null) return null;
    const v = record[pos];
    if (v === undefined || isNull(t, v)) return null;
    url += single ? v : percentEncode(v);
  }
  return url;
}

function placeholderCell(t: Table, ph: string, cell: number): number | null {
  if (ph === '$') return cell;
  if (UINT.test(ph)) return t.header === 0 ? Number(ph) : null;
  return storedCell(t, ph);
}

/** Position of a stored or materialized column by name: a bound column line, else a header cell. */
export function storedCell(t: Table, name: string): number | null {
  const c = t.columns.find((x) => x.name === name && (!x.computed || x.materialized) && x.cell !== null);
  if (c) return c.cell;
  const h = t.data?.header?.indexOf(name) ?? -1;
  return h >= 0 ? h : null;
}

/** The id column's position: the single role=id column, else the single unique=1 column. */
export function idCell(t: Table): number | null {
  for (const pick of [(c: Column) => c.attrs.role === 'id', (c: Column) => c.attrs.unique === '1']) {
    const found = t.columns.filter(pick);
    if (found.length === 1) return found[0].cell;
    if (found.length > 1) return null;
  }
  return null;
}

function resolveCol(t: Table, col: string): number | null {
  if (t.header === 0) {
    if (!UINT.test(col)) return null;
    const n = Number(col);
    return t.width !== null && n < t.width ? n : null;
  }
  return storedCell(t, col);
}

function resolveRow(t: Table, row: string | null, key: string | null): number | null {
  const recs = t.data?.records ?? [];
  if (row !== null) {
    if (!UINT.test(row)) return null;
    const n = Number(row);
    return n < recs.length ? n : null;
  }
  if (key !== null) {
    const id = idCell(t);
    if (id === null) return null;
    const i = recs.findIndex((r) => r[id] !== undefined && !isNull(t, r[id]) && r[id] === key);
    return i >= 0 ? i : null;
  }
  return null;
}

/** Resolves note and link addresses against the table's data; returns the warnings. */
export function resolveAddresses(t: Table): Diagnostic[] {
  const out: Diagnostic[] = [];
  for (const n of t.notes) {
    const wantsRow = n.row !== null || n.key !== null;
    const r = wantsRow ? resolveRow(t, n.row, n.key) : null;
    const c = n.col !== null ? resolveCol(t, n.col) : null;
    n.resolvedRow = r;
    n.resolvedCol = c;
    n.resolved = (!wantsRow || r !== null) && (n.col === null || c !== null);
    if (!n.resolved) out.push(diag('note-unresolved', `note address does not resolve`, n.line, t.index));
  }
  const seen = new Map<string, Link>();
  for (const l of t.links) {
    const r = resolveRow(t, l.row, l.key);
    const c = resolveCol(t, l.col);
    l.resolvedRow = r;
    l.resolvedCol = c;
    l.resolved = r !== null && c !== null;
    if (!l.resolved) {
      out.push(diag('link-unresolved', `link address does not resolve`, l.line, t.index));
      continue;
    }
    const k = `${r}:${c}`;
    if (seen.has(k)) out.push(diag('link-duplicate', `two links on one cell; the last wins`, l.line, t.index));
    seen.set(k, l);
  }
  return out;
}

/** Checks that need the data: defaults vs nulls, link templates producing unsafe URLs. */
export function dataChecks(t: Table): Diagnostic[] {
  const out: Diagnostic[] = [];
  const recs = t.data?.records ?? [];
  for (const c of t.columns) {
    if (c.cell === null) continue;
    if (c.attrs.default !== undefined && !c.computed && recs.some((r) => r[c.cell!] !== undefined && isNull(t, r[c.cell!]))) {
      out.push(diag('default-with-nulls', `column ${c.name ?? c.index} has default= and nulls in the data`, c.line, t.index));
    }
    const tpl = c.attrs.link;
    if (tpl !== undefined) {
      const pieces = parseTemplate(tpl);
      if (pieces && pieces.every((p) => 'lit' in p || placeholderCell(t, p.ph, c.cell!) !== null)) {
        const bad = recs.some((r) => {
          const url = expandTemplate(t, pieces, r, c.cell!);
          return url !== null && !safeUrl(url);
        });
        if (bad) out.push(diag('link-unsafe-scheme', `column ${c.name ?? c.index}: a link's scheme is not http, https or mailto`, c.line, t.index));
      }
    }
  }
  for (const l of t.links) {
    if (l.resolved && !safeUrl(l.href)) out.push(diag('link-unsafe-scheme', `link scheme is not http, https or mailto`, l.line, t.index));
  }
  return out;
}

// ---------------------------------------------------------------- parse

export interface ParseOptions {
  /** Treat the file as an archive's main file (affects nothing in parsing today; kept for messages). */
  name?: string;
}

function emptyDoc(): Doc {
  return {
    recognized: false, ok: false, error: null, diagnostics: [], prefix: null, version: null, encoding: null, bom: null,
    firstLine: {}, meta: {}, notes: [], sql: [], tables: [], systemLines: [], lineCount: 0,
  };
}

export function parse(bytes: Uint8Array, _opts: ParseOptions = {}): Doc {
  const doc = emptyDoc();
  try {
    run(bytes, doc);
    doc.ok = true;
  } catch (e) {
    if (!(e instanceof ParseFail)) throw e;
    doc.ok = false;
    doc.error = e.diagnostic;
    doc.diagnostics.push(e.diagnostic);
  }
  return doc;
}

function run(bytes: Uint8Array, doc: Doc): void {
  const d = doc.diagnostics;
  const fail = (code: string, msg: string, line?: number, table?: number): never => {
    throw new ParseFail(diag(code, msg, line, table));
  };

  // -- encoding and lines (file-structure.md#recognition, #encoding)
  const bom = sniffBom(bytes);
  doc.bom = bom?.encoding ?? null;
  let first: string;
  let wideText: string[] | null = null;
  let narrow: Uint8Array[] = [];
  if (bom && !isAsciiCompatible(bom.encoding)) {
    let text: string;
    try {
      text = decoderFor(bom.encoding)!(bytes.subarray(bom.length));
    } catch {
      if (!looksRecognized(bytes, bom)) return;
      return fail('encoding-invalid-bytes', `bytes do not decode as ${bom.encoding}`);
    }
    wideText = textLines(text);
    first = wideText[0] ?? '';
  } else {
    narrow = byteLines(bytes, bom ? bom.length : 0);
    first = narrow.length ? latin1(narrow[0]) : '';
  }
  const sp = first.indexOf(' ');
  if (sp < 0 || !first.slice(sp + 1).startsWith('texttables=')) return; // not Text Tables
  doc.recognized = true;
  if (/[^\x00-\x7f]/.test(first)) fail('first-line-not-ascii', 'line 1 must be ASCII', 1);

  const P = first.slice(0, sp);
  doc.prefix = P;
  if (P.length < 1 || P.length > 8 || /[^\x21-\x7e]/.test(P) || /^[A-Za-z0-9]/.test(P)) {
    fail('prefix-invalid', `prefix "${P}" must be 1–8 printable ASCII characters, not starting with a letter or digit`, 1);
  }

  // -- first line (first-line.md)
  const fl = parseKv(first.slice(sp + 1), 'kv-malformed', 1, undefined, d);
  doc.firstLine = fl;
  doc.version = fl.texttables ?? null;
  if (!SUPPORTED_VERSIONS.includes(fl.texttables)) d.push(diag('version-unknown', `texttables=${fl.texttables} is not implemented; reading best-effort`, 1));
  for (const k of Object.keys(fl)) {
    if (FILE_KEYS.has(k) || DEFAULT_KEYS.has(k)) continue;
    if (TABLE_KEYS.has(k)) d.push(diag('key-misplaced', `${k}= is a table key; ignored on the first line`, 1));
    else if (!k.startsWith('x-')) d.push(diag('key-unknown', `unknown key ${k}=`, 1));
  }
  let tablesDeclared: number | null = null;
  if (fl.tables !== undefined) {
    if (!UINT.test(fl.tables)) fail('value-invalid', `tables=${fl.tables}`, 1);
    tablesDeclared = Number(fl.tables);
  }
  checkDialectValues(fl, 1, undefined);
  const fileDelim = fl.delim ?? 'comma';
  const fileQuote = fl.quote ?? 'none';
  checkPrefix(P, fileDelim, fileQuote, 1, undefined);

  // file encoding
  let fileEncoding = 'UTF-8';
  if (bom) {
    fileEncoding = bom.encoding;
    if (fl.encoding !== undefined && !sameEncoding(fl.encoding, bom.encoding)) {
      d.push(diag('encoding-mismatch', `encoding=${fl.encoding} but the BOM says ${bom.encoding}; the BOM wins`, 1));
    }
  } else if (fl.encoding !== undefined) {
    if (!isAsciiCompatible(fl.encoding) || !decoderFor(fl.encoding)) {
      d.push(diag('encoding-unknown', `unknown encoding ${fl.encoding}; using UTF-8`, 1));
    } else fileEncoding = fl.encoding;
  }
  doc.encoding = fileEncoding;
  const fileDecode = decoderFor(fileEncoding)!;
  const L: Lines = wideText ? makeTextLines(wideText) : makeByteLines(narrow);
  doc.lineCount = L.count;
  const isSysAt = (i: number) => L.isSys(i);
  const textAt = (i: number, dec: Decode) => {
    try {
      return L.text(i, dec);
    } catch {
      return fail('encoding-invalid-bytes', `line ${i + 1} does not decode`, i + 1);
    }
  };
  const sysText = (i: number) => textAt(i, fileDecode);
  const splitSys = (s: string) => {
    if (s === P) return { kw: '--', payload: '' };
    const rest = s.slice(P.length + 1);
    const k = rest.indexOf(' ');
    return k < 0 ? { kw: rest, payload: '' } : { kw: rest.slice(0, k), payload: rest.slice(k + 1) };
  };
  doc.systemLines.push({ line: 1, text: first, keyword: 'texttables', table: -1 });

  // -- body
  let cur: Table | null = null;
  const names = new Set<string>();
  const seenMeta = new Set<string>();
  let i = 1;
  while (i < L.count) {
    if (isSysAt(i)) {
      const text = sysText(i);
      const { kw, payload } = splitSys(text);
      const ln = i + 1;
      if (kw === '--') {
        doc.systemLines.push({ line: ln, text, keyword: '--', table: cur ? cur.index : -1 });
        i++;
        continue;
      }
      if (!KEYWORD.test(kw)) fail('keyword-malformed', `"${kw}" is not a keyword`, ln, cur?.index);
      if (kw === 'table') {
        if (cur) finishTable(cur);
        cur = startTable(payload, ln, doc.tables.length);
        doc.tables.push(cur);
        seenMeta.clear();
        doc.systemLines.push({ line: ln, text, keyword: kw, table: cur.index });
        i++;
        continue;
      }
      doc.systemLines.push({ line: ln, text, keyword: kw, table: cur ? cur.index : -1 });
      directive(kw, payload, ln, cur);
      i++;
      continue;
    }
    // a non-system line: the data section of the current table
    if (!cur) fail('directive-after-data', 'data before the first table line', i + 1);
    const t = cur!;
    if (t.reference !== null) fail('data-in-reference-table', `table ${label(t)} has reference= and no inline data`, i + 1, t.index);
    i = readData(t, i);
    finishTable(t);
    cur = null;
  }
  if (cur) finishTable(cur);

  // -- whole-file checks
  if (doc.tables.length > 1 && tablesDeclared === null) fail('tables-missing', `${doc.tables.length} table lines and no tables= on the first line`, 1);
  const expected = tablesDeclared ?? 1;
  if (doc.tables.length !== expected) {
    fail('tables-mismatch', `tables=${expected} but ${doc.tables.length} table lines`, 1);
  }
  for (const t of doc.tables) {
    for (const c of t.columns) {
      const ref = c.attrs.references;
      if (ref === undefined) continue;
      const dot = ref.indexOf('.');
      const target = dot < 0 ? undefined : doc.tables.find((x) => x.name !== null && x.name === ref.slice(0, dot));
      const col = dot < 0 ? '' : ref.slice(dot + 1);
      const ok = target && (target.columns.some((x) => x.name === col) || (target.data?.header ?? []).includes(col));
      if (!ok) d.push(diag('references-unresolved', `references=${ref} does not resolve`, c.line, t.index));
    }
  }

  // ---------------------------------------------------------------- nested steps

  function label(t: Table) {
    return t.name ?? `#${t.index}`;
  }

  function checkDialectValues(kv: Record<string, string>, line: number, table: number | undefined) {
    if (kv.delim !== undefined && kv.delim === '') fail('value-invalid', 'delim= is empty', line, table);
    if (kv.quote !== undefined && kv.quote === '') fail('value-invalid', 'quote= is empty', line, table);
  }

  function checkPrefix(p: string, delim: string, quote: string, line: number, table: number | undefined) {
    const dc = delimChars(delim);
    const qc = quoteChar(quote);
    if ((dc && p.includes(dc)) || (qc && p.includes(qc))) {
      fail('prefix-invalid', `prefix "${p}" contains the delimiter or the quote character`, line, table);
    }
  }

  function startTable(payload: string, ln: number, index: number): Table {
    const kv = parseKv(payload, 'kv-malformed', ln, index, d);
    for (const k of Object.keys(kv)) {
      if (TABLE_KEYS.has(k) || DEFAULT_KEYS.has(k)) continue;
      if (FILE_KEYS.has(k)) d.push(diag('key-misplaced', `${k}= is a file key; ignored on a table line`, ln, index));
      else if (!k.startsWith('x-')) d.push(diag('key-unknown', `unknown key ${k}=`, ln, index));
    }
    if (kv.rows === undefined) fail('table-missing-rows', 'table line without rows=', ln, index);
    if (!UINT.test(kv.rows)) fail('value-invalid', `rows=${kv.rows}`, ln, index);
    if (kv.header !== undefined && kv.header !== '0' && kv.header !== '1') fail('value-invalid', `header=${kv.header}`, ln, index);
    for (const k of ['columns', 'data-size']) if (kv[k] !== undefined && !UINT.test(kv[k])) fail('value-invalid', `${k}=${kv[k]}`, ln, index);
    if (kv['section-size'] !== undefined && !/^[1-9]\d*$/.test(kv['section-size'])) fail('value-invalid', `section-size=${kv['section-size']}`, ln, index);
    const storage = kv.storage ?? 'rows';
    if (storage !== 'rows' && storage !== 'columns') fail('value-invalid', `storage=${storage}`, ln, index);
    checkDialectValues(kv, ln, index);
    if (kv.name !== undefined) {
      if (!NAME.test(kv.name)) fail('table-name-invalid', `table name "${kv.name}"`, ln, index);
      if (names.has(kv.name)) fail('table-name-duplicate', `two tables named ${kv.name}`, ln, index);
      names.add(kv.name);
    }
    const reference = kv.reference ?? null;
    if (reference !== null && referenceEscapes(reference)) fail('reference-escapes-dir', `reference=${reference}`, ln, index);
    if (storage === 'columns' && !(reference && reference.endsWith('/'))) fail('storage-columns-without-dir', 'storage=columns needs reference= to a directory', ln, index);
    if (kv['section-size'] !== undefined && storage !== 'columns') d.push(diag('section-size-without-columns', 'section-size= ignored without storage=columns', ln, index));

    const delim = kv.delim ?? fileDelim;
    const quote = kv.quote ?? fileQuote;
    checkPrefix(P, delim, quote, ln, index);

    let encoding = fileEncoding;
    if (kv.encoding !== undefined) {
      const known = !!decoderFor(kv.encoding);
      if (!known) d.push(diag('encoding-unknown', `unknown encoding ${kv.encoding}; using UTF-8`, ln, index));
      else encoding = kv.encoding;
      if (known && reference === null && !sameEncoding(encoding, fileEncoding) && (!isAsciiCompatible(encoding) || !isAsciiCompatible(fileEncoding))) {
        fail('encoding-mixed-inline', `inline table in ${encoding} inside a ${fileEncoding} file`, ln, index);
      }
    }
    return {
      index, line: ln, keys: kv, name: kv.name ?? null, rows: Number(kv.rows), header: kv.header === '0' ? 0 : 1,
      delim, quote, nullMarker: (kv.null ?? fl.null) || null, encoding, reference, storage: storage as 'rows' | 'columns',
      sectionSize: kv['section-size'] !== undefined && storage === 'columns' ? Number(kv['section-size']) : null,
      dataSize: kv['data-size'] !== undefined ? Number(kv['data-size']) : null,
      columnsDeclared: kv.columns !== undefined ? Number(kv.columns) : null,
      meta: {}, columns: [], aggregates: {}, notes: [], links: [], charts: [], sql: [],
      data: null, rowsRead: reference === null ? 0 : null, width: null, dataLine: null,
    };
  }

  function directive(kw: string, payload: string, ln: number, t: Table | null) {
    const ti = t?.index;
    if (kw.startsWith('meta-')) {
      const key = kw.slice(5);
      const target = t ? t.meta : doc.meta;
      if (seenMeta.has(key)) d.push(diag('meta-duplicate', `meta-${key} repeated; the last wins`, ln, ti));
      seenMeta.add(key);
      target[key] = payload.trim();
      return;
    }
    if (kw === 'sql-pre-data' || kw === 'sql-post-data' || kw === 'sql-dql') {
      const sp2 = payload.indexOf(' ');
      const token = sp2 < 0 ? payload : payload.slice(0, sp2);
      if (!token || !SQL_TOKEN.test(token)) fail('sql-dialect-missing', `${kw} needs a dialect token first`, ln, ti);
      const s = splitDialect(token);
      if (!s.known) d.push(diag('sql-unknown-dialect', `unknown SQL dialect ${token}`, ln, ti));
      let statement = sp2 < 0 ? '' : payload.slice(sp2 + 1);
      let reference: string | null = null;
      // sql.md#external-scripts-reference: a single reference=<path> token instead of a statement
      if (statement.startsWith('reference=')) {
        const r = tokenizeKv(statement);
        if (r.error || r.pairs.length !== 1) fail('kv-malformed', r.error ?? 'reference= must be the only token after the dialect', ln, ti);
        reference = r.pairs[0][1];
        if (!reference || referenceEscapes(reference)) fail('reference-escapes-dir', `reference=${reference}`, ln, ti);
        statement = '';
      }
      const line: SqlLine = {
        line: ln, section: kw.slice(4) as SqlSection, token, dialect: s.dialect, version: s.version, known: s.known,
        statement, reference, table: t ? t.index : -1,
      };
      doc.sql.push(line);
      if (t) t.sql.push(line);
      return;
    }
    if (kw === 'note') {
      const attrs = parseKv(payload, 'note-malformed', ln, ti, []);
      if (attrs.text === undefined) fail('note-missing-text', 'note without text=', ln, ti);
      if (attrs.row !== undefined && attrs.key !== undefined) fail('note-row-and-key', 'note with both row= and key=', ln, ti);
      const addressed = attrs.col !== undefined || attrs.row !== undefined || attrs.key !== undefined;
      if (!t && addressed) fail('note-address-in-file-block', 'an addressed note before the first table', ln);
      const rowish = attrs.row !== undefined || attrs.key !== undefined;
      const note: Note = {
        line: ln, attrs, text: attrs.text, col: attrs.col ?? null, row: attrs.row ?? null, key: attrs.key ?? null,
        target: !t ? 'file' : rowish && attrs.col !== undefined ? 'cell' : attrs.col !== undefined ? 'column' : rowish ? 'row' : 'table',
        resolvedRow: null, resolvedCol: null, resolved: null,
      };
      (t ? t.notes : doc.notes).push(note);
      return;
    }
    const inFile = (code: string) => fail(code, `${kw} before the first table line`, ln);
    if (kw === 'column') {
      if (!t) return inFile('column-in-file-block');
      t.columns.push(column(payload, ln, t));
      return;
    }
    if (kw.startsWith('agg-')) {
      if (!t) return inFile('agg-in-file-block');
      const name = kw.slice(4);
      if (!AGGS.has(name)) { d.push(diag('agg-unknown', `unknown aggregate ${kw}`, ln, ti)); return; }
      if (name in t.aggregates) d.push(diag('agg-duplicate', `${kw} repeated; the last wins`, ln, ti));
      const sp3 = splitRecord(payload, delimChars(t.delim), quoteChar(t.quote));
      t.aggregates[name] = 'fields' in sp3 ? sp3.fields : [payload];
      return;
    }
    if (kw === 'link') {
      if (!t) return inFile('link-in-file-block');
      const attrs = parseKv(payload, 'link-malformed', ln, ti, []);
      if (attrs.href === undefined) fail('link-missing-href', 'link without href=', ln, ti);
      if (attrs.row !== undefined && attrs.key !== undefined) fail('link-row-and-key', 'link with both row= and key=', ln, ti);
      if (attrs.col === undefined || (attrs.row === undefined && attrs.key === undefined)) fail('link-missing-address', 'link needs col= and row= or key=', ln, ti);
      t.links.push({
        line: ln, attrs, href: attrs.href, col: attrs.col, row: attrs.row ?? null, key: attrs.key ?? null,
        resolvedRow: null, resolvedCol: null, resolved: null,
      });
      return;
    }
    if (kw === 'chart' || kw.startsWith('chart-')) {
      if (!t) return inFile('chart-in-file-block');
      t.charts.push(chart(kw, payload, ln, t));
      return;
    }
    d.push(diag('keyword-unknown', `unknown keyword ${kw}`, ln, ti));
  }

  function column(payload: string, ln: number, t: Table): Column {
    const attrs = parseKv(payload, 'column-malformed-attribute', ln, t.index, d);
    for (const k of Object.keys(attrs)) {
      if (!COLUMN_ATTRS.has(k) && !k.startsWith('x-')) d.push(diag('column-unknown-attribute', `unknown column attribute ${k}=`, ln, t.index));
    }
    const name = attrs.name ?? null;
    if (name !== null && !NAME.test(name)) fail('column-name-invalid', `column name "${name}"`, ln, t.index);
    let index: number | null = null;
    if (attrs.index !== undefined) {
      if (!UINT.test(attrs.index)) fail('column-malformed-attribute', `index=${attrs.index}`, ln, t.index);
      index = Number(attrs.index);
    }
    if (attrs.materialized !== undefined && attrs.materialized !== '0' && attrs.materialized !== '1') {
      fail('column-malformed-attribute', `materialized=${attrs.materialized}`, ln, t.index);
    }
    const formula = attrs.formula ?? null;
    const computed = formula !== null;
    if (computed && index !== null) fail('formula-index-forbidden', 'a computed column has no index=', ln, t.index);
    if (computed && t.header === 0) fail('formula-requires-header', 'computed columns need header=1', ln, t.index);
    if (t.header === 1 && name === null) fail('column-missing-name', 'header=1 and the column has no name=', ln, t.index);
    if (t.header === 0 && index === null && !computed) fail('column-missing-index', 'header=0 and the column has no index=', ln, t.index);
    if (computed && (attrs.default !== undefined || attrs.required !== undefined)) {
      d.push(diag('computed-default-ignored', 'default= and required= are ignored on a computed column', ln, t.index));
    }
    const col: Column = {
      line: ln, attrs, name, title: attrs.title ?? null, index, type: attrs.type ?? null, formula, computed,
      materialized: attrs.materialized === '1', cell: null,
    };
    const same = t.columns.findIndex((x) => (name !== null && x.name === name) || (t.header === 0 && index !== null && x.index === index));
    if (same >= 0) {
      d.push(diag('column-duplicate', `two column lines for ${name ?? index}; the last wins`, ln, t.index));
      t.columns.splice(same, 1);
    }
    return col;
  }

  function chart(kw: string, payload: string, ln: number, t: Table): Chart {
    if (kw !== 'chart') {
      const engine = kw.slice(6);
      if (engine === 'vega') {
        try {
          JSON.parse(payload);
        } catch {
          fail('chart-vega-invalid-json', 'chart-vega payload is not JSON', ln, t.index);
        }
        return { line: ln, engine, attrs: {}, type: null, name: null, payload, known: true };
      }
      d.push(diag('chart-unknown-type', `unknown chart engine ${engine}`, ln, t.index));
      return { line: ln, engine, attrs: {}, type: null, name: null, payload, known: false };
    }
    const attrs = parseKv(payload, 'kv-malformed', ln, t.index, []);
    if (attrs.type === undefined) fail('chart-missing-type', 'chart without type=', ln, t.index);
    if (attrs.name === undefined) fail('chart-missing-name', 'chart without name=', ln, t.index);
    const known = attrs.type in CHART_TYPES;
    if (!known) d.push(diag('chart-unknown-type', `unknown chart type ${attrs.type}`, ln, t.index));
    if (t.charts.some((c) => c.name === attrs.name)) d.push(diag('chart-duplicate-name', `two charts named ${attrs.name}`, ln, t.index));
    return { line: ln, engine: null, attrs, type: attrs.type, name: attrs.name, payload: null, known };
  }

  function checkCharts(t: Table) {
    for (const ch of t.charts) {
      if (ch.engine !== null || !ch.known) continue;
      const used = new Set<string>();
      for (const [k, v] of Object.entries(ch.attrs)) {
        if (k === 'type' || k === 'name' || k.startsWith('x-')) continue;
        if (MODIFIERS.has(k)) continue;
        if (!CHANNELS.has(k)) { d.push(diag('chart-unknown-channel', `unknown chart channel ${k}=`, ch.line, t.index)); continue; }
        used.add(k);
        for (const col of k === 'tooltip' ? v.split(',') : [v]) {
          if (col === 'count()') continue;
          if (!t.columns.some((c) => c.name === col)) fail('chart-unknown-column', `chart ${ch.name}: ${k}=${col} has no column line`, ch.line, t.index);
        }
      }
      if (!CHART_TYPES[ch.type!](used)) fail('chart-missing-required-channel', `chart ${ch.name}: type=${ch.type} lacks a required channel`, ch.line, t.index);
    }
  }

  function readData(t: Table, start: number): number {
    const dec = t.encoding === fileEncoding ? fileDecode : decoderFor(t.encoding) ?? fileDecode;
    const delim = delimChars(t.delim);
    const quote = quoteChar(t.quote);
    const split = (i: number) => {
      const s = splitRecord(textAt(i, dec), delim, quote);
      if ('unterminated' in s) fail('quoted-value-raw-newline', 'a quoted value runs past the end of the line', i + 1, t.index);
      return (s as { fields: string[] }).fields;
    };
    const isTableLine = (i: number) => isSysAt(i) && splitSys(sysText(i)).kw === 'table';
    let i = start;
    t.dataLine = start + 1;
    let header: string[] | null = null;
    if (t.header === 1) {
      header = split(i);
      i++;
    }
    const records: string[][] = [];
    const lineOf: number[] = [];
    // records by count (file-structure.md#reading)
    while (records.length < t.rows && i < L.count) {
      if (isTableLine(i)) break;
      if (isSysAt(i)) d.push(diag('record-starts-with-prefix', `record on line ${i + 1} starts with the prefix`, i + 1, t.index));
      records.push(split(i));
      lineOf.push(i + 1);
      i++;
    }
    // after the count: comments, then the next table line or EOF; a data line means more records than rows
    let extra = false;
    while (i < L.count && !isTableLine(i)) {
      if (isSysAt(i)) {
        const text = sysText(i);
        const { kw } = splitSys(text);
        if (kw !== '--') fail('directive-after-data', `${kw} after the data of table ${label(t)}`, i + 1, t.index);
        doc.systemLines.push({ line: i + 1, text, keyword: '--', table: t.index });
      } else {
        records.push(split(i));
        lineOf.push(i + 1);
        extra = true;
      }
      i++;
    }
    if (records.length !== t.rows) {
      d.push(diag('rows-mismatch', `rows=${t.rows} but ${records.length} records${extra ? ' (read on to the next table)' : ''}`, t.line, t.index));
    }
    const width = header ? header.length : records.length ? records[0].length : null;
    t.width = width;
    if (width !== null) {
      records.forEach((r, k) => {
        if (r.length === width) return;
        if (quote === null && r.length > width) fail('quote-none-delimiter-in-value', `quote=none and a value contains the delimiter`, lineOf[k], t.index);
        fail('record-arity-mismatch', `record has ${r.length} fields, the table has ${width}`, lineOf[k], t.index);
      });
    }
    t.data = { header, records };
    t.rowsRead = records.length;
    return i;
  }

  function finishTable(t: Table) {
    if (t.reference === null && t.data === null && t.rows > 0) {
      d.push(diag('rows-mismatch', `rows=${t.rows} but the table has no data`, t.line, t.index));
    }
    // binding (columns.md#binding-to-data)
    const header = t.data?.header ?? null;
    const physical = t.columns.filter((c) => !c.computed || c.materialized);
    if (t.reference === null) {
      if (t.header === 1 && header) {
        for (const c of t.columns) {
          const want = c.title ?? c.name!;
          const pos = header.indexOf(want);
          if (c.computed && !c.materialized) {
            if (header.includes(c.name!)) fail('computed-materialized-mismatch', `computed column ${c.name} has data but no materialized=1`, c.line, t.index);
            continue;
          }
          if (pos < 0) {
            if (c.computed) fail('computed-materialized-mismatch', `materialized=1 but column ${c.name} has no data`, c.line, t.index);
            d.push(c.title !== null
              ? diag('column-title-header-mismatch', `no header cell equals title "${c.title}"`, c.line, t.index)
              : diag('column-name-header-mismatch', `no header cell equals name ${c.name}`, c.line, t.index));
          } else c.cell = pos;
        }
      } else if (t.header === 0) {
        let over = false;
        for (const c of physical) {
          if (c.index === null) continue;
          if (t.width !== null && c.index >= t.width) over = true;
          else c.cell = c.index;
        }
        if (over || (t.width !== null && physical.length > t.width)) {
          d.push(diag('column-count-mismatch', `the column lines do not fit the ${t.width} fields of the data`, t.line, t.index));
        }
      }
      if (t.columnsDeclared !== null && t.width !== null && t.columnsDeclared !== t.width) {
        d.push(diag('columns-mismatch', `columns=${t.columnsDeclared} but the data has ${t.width}`, t.line, t.index));
      }
    } else if (t.header === 0) {
      for (const c of physical) c.cell = c.index;
    }

    // units, formulas
    const declared = new Set(t.columns.map((c) => c.name).filter((n): n is string => n !== null));
    const stored = new Set([...physical.filter((c) => !c.computed).map((c) => c.name!), ...(header ?? [])]);
    const computedNames = new Set(t.columns.filter((c) => c.computed).map((c) => c.name));
    for (const c of t.columns) {
      const unit = c.attrs.unit;
      if (unit?.startsWith('@') && !declared.has(unit.slice(1))) fail('unit-unknown-column', `unit=${unit} names no column of the table`, c.line, t.index);
      if (c.formula === null) continue;
      let refs: string[];
      try {
        refs = parseFormula(c.formula).refs;
      } catch (e) {
        return fail('formula-parse-error', `formula "${c.formula}": ${(e as Error).message}`, c.line, t.index);
      }
      for (const r of refs) {
        if (computedNames.has(r)) fail('formula-references-computed', `formula of ${c.name} uses computed column ${r}`, c.line, t.index);
        if (!stored.has(r)) fail('formula-unknown-reference', `formula of ${c.name} uses unknown column ${r}`, c.line, t.index);
      }
    }

    // link= templates
    for (const c of t.columns) {
      const tpl = c.attrs.link;
      if (tpl === undefined) continue;
      const pieces = parseTemplate(tpl);
      if (!pieces) { d.push(diag('link-template-malformed', `link= template of ${c.name ?? c.index} has an unterminated {`, c.line, t.index)); continue; }
      for (const p of pieces) {
        if (!('ph' in p) || p.ph === '$') continue;
        const ok = UINT.test(p.ph) ? t.header === 0 : physical.some((x) => x.name === p.ph) || (header ?? []).includes(p.ph);
        if (!ok) { d.push(diag('link-unknown-column', `link= placeholder {${p.ph}} names no stored column`, c.line, t.index)); break; }
      }
    }

    // aggregates (aggregates.md)
    const slots = t.width ?? t.columnsDeclared;
    for (const [name, values] of Object.entries(t.aggregates)) {
      if (slots !== null && values.length > slots) d.push(diag('agg-arity-mismatch', `agg-${name} has ${values.length} values for ${slots} columns`, undefined, t.index));
      values.forEach((v, pos) => {
        if (v === '') return;
        const c = t.columns.find((x) => x.cell === pos);
        if (!c || !c.type) return;
        if ((NUMERIC_AGGS.has(name) && !NUMERIC.has(c.type)) || (STRING_AGGS.has(name) && c.type !== 'string')) {
          d.push(diag('agg-type-mismatch', `agg-${name} on ${c.type} column ${c.name ?? pos}`, undefined, t.index));
        }
      });
    }

    checkCharts(t);
    if (t.data) {
      d.push(...resolveAddresses(t));
      d.push(...dataChecks(t));
    }
  }

  function makeByteLines(bl: Uint8Array[]): Lines {
    const pb = new TextEncoder().encode(P);
    const isSys = (i: number) => {
      const b = bl[i];
      if (b.length < pb.length) return false;
      for (let k = 0; k < pb.length; k++) if (b[k] !== pb[k]) return false;
      return b.length === pb.length || b[pb.length] === 0x20;
    };
    return { count: bl.length, isSys, text: (i, dec) => (dec ?? fileDecode)(bl[i]) };
  }

  function makeTextLines(tl: string[]): Lines {
    return {
      count: tl.length,
      isSys: (i) => tl[i] === P || tl[i].startsWith(P + ' '),
      text: (i) => tl[i],
    };
  }
}

function looksRecognized(bytes: Uint8Array, bom: { encoding: string; length: number }): boolean {
  // A wide-encoded file whose bytes do not decode: decide recognition from the ASCII bytes of line 1.
  const step = bom.encoding.startsWith('UTF-32') ? 4 : 2;
  const le = bom.encoding.endsWith('LE');
  let s = '';
  for (let i = bom.length; i + step <= bytes.length && s.length < 64; i += step) {
    const b = le ? bytes[i] : bytes[i + step - 1];
    if (b === 0x0a) break;
    s += String.fromCharCode(b);
  }
  const sp = s.indexOf(' ');
  return sp > 0 && s.slice(sp + 1).startsWith('texttables=');
}

/** verify: the parse succeeded and no warning escalates (errors.md, "→ FAIL"). */
export function verifyOk(doc: Doc, extra: Diagnostic[] = []): boolean {
  return doc.ok && ![...doc.diagnostics, ...extra].some((x) => x.severity === 'WARN' && (x.code === 'rows-mismatch' || x.code === 'columns-mismatch'));
}
