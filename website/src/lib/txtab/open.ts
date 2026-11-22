// Opening external data: reference= files and storage=columns directories (tables.md, archive.md).
import { diag, type Diagnostic } from './errors.ts';
import type { Table } from './model.ts';
import { dataChecks, resolveAddresses } from './parse.ts';
import { decoderFor, delimChars, quoteChar, sameEncoding, sniffBom, splitRecord } from './text.ts';

/** Where external data comes from: a folder, an archive, a set of dropped files. */
export interface Source {
  /** Bytes of a file by path relative to the main file's directory, or null. */
  read(path: string): Uint8Array | null;
  /** Names (files, and directories with a trailing '/') directly inside a directory, or null if it does not exist. */
  list(dir: string): string[] | null;
}

export interface OpenResult {
  ok: boolean;
  /** FAIL-level problem found in the external data, if any. */
  error: Diagnostic | null;
  diagnostics: Diagnostic[];
  /** A spec-allowed feature this implementation lacks (e.g. a compression method). */
  gap: string | null;
}

const lines = (text: string) => {
  const parts = text.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (parts.length && parts[parts.length - 1] === '') parts.pop();
  return parts;
};

function decodeExternal(t: Table, bytes: Uint8Array, out: Diagnostic[], what: string): string | null {
  const bom = sniffBom(bytes);
  let enc = t.encoding;
  if (bom) {
    if (t.keys.encoding !== undefined && !sameEncoding(t.keys.encoding, bom.encoding)) {
      out.push(diag('encoding-mismatch', `${what}: encoding=${t.keys.encoding} but the BOM says ${bom.encoding}`, t.line, t.index));
    }
    enc = bom.encoding;
    bytes = bytes.subarray(bom.length);
  }
  try {
    return (decoderFor(enc) ?? decoderFor('UTF-8')!)(bytes);
  } catch {
    out.push(diag('encoding-invalid-bytes', `${what} does not decode as ${enc}`, t.line, t.index));
    return null;
  }
}

/** Opens a table's external data into t.data; inline tables are already open. */
export function openTable(t: Table, src: Source): OpenResult {
  const out: Diagnostic[] = [];
  const done = (gap: string | null = null): OpenResult => {
    const error = out.find((x) => x.severity === 'FAIL') ?? null;
    return { ok: !error && !gap, error, diagnostics: out, gap };
  };
  if (t.reference === null) return done();
  if (t.storage === 'columns') return openColumns(t, src, out, done);

  let bytes: Uint8Array | null;
  try {
    bytes = src.read(t.reference);
  } catch (e) {
    return done((e as Error).message);
  }
  if (!bytes) {
    out.push(diag('reference-not-found', `${t.reference} is missing; the table is metadata-only`, t.line, t.index));
    return done();
  }
  const text = decodeExternal(t, bytes, out, t.reference);
  if (text === null) return done();
  const ls = lines(text);
  const delim = delimChars(t.delim);
  const quote = quoteChar(t.quote);
  const rows: string[][] = [];
  for (const [k, l] of ls.entries()) {
    const s = splitRecord(l, delim, quote);
    if ('unterminated' in s) {
      out.push(diag('quoted-value-raw-newline', `${t.reference} line ${k + 1}: a quoted value runs past the end of the line`, t.line, t.index));
      return done();
    }
    rows.push(s.fields);
  }
  const header = t.header === 1 ? rows.shift() ?? [] : null;
  t.data = { header, records: rows };
  t.rowsRead = rows.length;
  t.width = header ? header.length : rows.length ? rows[0].length : null;
  for (const [k, r] of rows.entries()) {
    if (t.width !== null && r.length !== t.width) {
      out.push(diag('record-arity-mismatch', `${t.reference} record ${k}: ${r.length} fields, expected ${t.width}`, t.line, t.index));
      return done();
    }
  }
  if (rows.length !== t.rows) out.push(diag('rows-mismatch', `rows=${t.rows} but ${t.reference} has ${rows.length} records`, t.line, t.index));
  if (t.columnsDeclared !== null && t.width !== null && t.width !== t.columnsDeclared) {
    out.push(diag('columns-mismatch', `columns=${t.columnsDeclared} but ${t.reference} has ${t.width}`, t.line, t.index));
  }
  bind(t);
  out.push(...resolveAddresses(t), ...dataChecks(t));
  return done();
}

function bind(t: Table) {
  const header = t.data?.header;
  for (const c of t.columns) {
    if (c.computed && !c.materialized) continue;
    if (t.header === 1 && header) {
      const pos = header.indexOf(c.title ?? c.name ?? '');
      c.cell = pos >= 0 ? pos : null;
    } else c.cell = c.index;
  }
}

const COL = /^(\d+)(?:-([A-Za-z_][A-Za-z0-9_]*))?(\.col|\/)$/;

function openColumns(t: Table, src: Source, out: Diagnostic[], done: (gap?: string | null) => OpenResult): OpenResult {
  const dir = t.reference!;
  let listing: string[] | null;
  try {
    listing = src.list(dir);
  } catch (e) {
    return done((e as Error).message);
  }
  if (!listing) {
    out.push(diag('reference-not-found', `${dir} is missing; the table is metadata-only`, t.line, t.index));
    return done();
  }
  const sectioned = t.sectionSize !== null;
  const files = listing
    .map((n) => ({ n, m: COL.exec(n) }))
    .filter((x) => x.m && (sectioned ? x.m[3] === '/' : x.m[3] === '.col'))
    .map((x) => ({ entry: x.n, index: Number(x.m![1]), name: x.m![2] ?? null }));
  const physical = t.columns.filter((c) => !c.computed || c.materialized);
  for (const [k, c] of physical.entries()) {
    const want = c.index ?? k;
    const f = files.find((x) => (c.name !== null ? x.name === c.name : x.index === want));
    if (!f) {
      out.push(diag('col-file-missing', `${dir}: no .col file for column ${c.name ?? want}`, c.line, t.index));
      return done();
    }
    c.cell = f.index;
  }
  if (t.columnsDeclared !== null && files.length !== t.columnsDeclared) {
    out.push(diag('col-count-mismatch', `${dir} has ${files.length} columns, columns=${t.columnsDeclared}`, t.line, t.index));
    return done();
  }
  files.sort((a, b) => a.index - b.index);
  const columns: string[][] = [];
  const decodeCol = (path: string): string[] | null => {
    const b = src.read(path);
    if (!b) return null;
    const text = decodeExternal(t, b, out, path);
    return text === null ? null : lines(text);
  };
  try {
    if (!sectioned) {
      for (const f of files) {
        const vals = decodeCol(dir + f.entry);
        if (!vals) return done();
        if (vals.length !== t.rows) {
          out.push(diag('col-line-count-mismatch', `${dir}${f.entry} has ${vals.length} lines, rows=${t.rows}`, t.line, t.index));
          return done();
        }
        columns.push(vals);
      }
    } else {
      const N = t.sectionSize!;
      const starts = files.map((f) =>
        (src.list(dir + f.entry) ?? []).filter((n) => /^\d+\.col$/.test(n)).map((n) => n).sort(),
      );
      const key = (xs: string[]) => xs.map((n) => Number(n.slice(0, -4))).join(',');
      if (starts.some((s) => key(s) !== key(starts[0]))) {
        out.push(diag('section-boundary-mismatch', `${dir}: columns have different section boundaries`, t.line, t.index));
        return done();
      }
      for (const [k, f] of files.entries()) {
        const vals: string[] = [];
        for (const [j, sec] of starts[k].entries()) {
          const start = Number(sec.slice(0, -4));
          const part = decodeCol(dir + f.entry + sec);
          if (!part) return done();
          const expectedStart = j * N;
          const expectedLen = Math.min(N, t.rows - expectedStart);
          if (start !== expectedStart || part.length !== expectedLen) {
            out.push(diag('section-partition-error', `${dir}${f.entry}${sec}: sections do not partition the rows by ${N}`, t.line, t.index));
            return done();
          }
          vals.push(...part);
        }
        if (vals.length !== t.rows) {
          out.push(diag('section-partition-error', `${dir}${f.entry}: sections hold ${vals.length} rows, rows=${t.rows}`, t.line, t.index));
          return done();
        }
        columns.push(vals);
      }
    }
  } catch (e) {
    return done((e as Error).message);
  }
  const records = Array.from({ length: t.rows }, (_, r) => columns.map((c) => c[r]));
  t.data = { header: null, records };
  t.rowsRead = records.length;
  t.width = columns.length;
  out.push(...resolveAddresses(t), ...dataChecks(t));
  return done();
}
