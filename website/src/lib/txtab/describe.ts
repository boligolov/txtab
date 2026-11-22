// Plain CSV/TSV → a .txtab that describes it: inferred types, aggregates, the data inline.
import { splitRecord } from './text.ts';

export interface DescribeResult {
  text: string;
  delimiter: string;
  rows: number;
  columns: number;
}

const DELIM_NAMES: Record<string, string> = { ',': 'comma', '\t': 'tab', ';': 'semicolon', '|': 'pipe' };
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/;

function guessDelimiter(lines: string[]): string {
  let best = ',';
  let bestScore = -1;
  for (const d of Object.keys(DELIM_NAMES)) {
    const counts = lines.slice(0, 20).map((l) => splitRecord(l, d, '"')).map((s) => ('fields' in s ? s.fields.length : 0));
    const first = counts[0] ?? 0;
    if (first < 2) continue;
    const same = counts.filter((c) => c === first).length;
    const score = same * 100 + first;
    if (score > bestScore) { best = d; bestScore = score; }
  }
  return best;
}

const INT = /^-?\d+$/;
const DEC = /^-?\d+\.\d+$/;
const FLOAT = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DATETIME = /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?(?:Z|[+-]\d{2}:?\d{2})?$/;
const BOOL = /^(?:true|false)$/i;

function inferType(values: string[]): string {
  const vs = values.filter((v) => v !== '');
  if (!vs.length) return 'string';
  if (vs.every((v) => INT.test(v))) {
    return vs.every((v) => Math.abs(Number(v)) <= 2147483647) ? 'int' : 'long';
  }
  if (vs.every((v) => INT.test(v) || DEC.test(v))) return 'decimal';
  if (vs.every((v) => INT.test(v) || DEC.test(v) || FLOAT.test(v))) return 'double';
  if (vs.every((v) => BOOL.test(v))) return 'boolean';
  if (vs.every((v) => DATE.test(v))) return 'date';
  if (vs.every((v) => DATETIME.test(v))) return 'datetime';
  return 'string';
}

/** Exact decimal sum of integer/decimal strings. */
function decimalSum(vs: string[]): string {
  const scale = Math.max(0, ...vs.map((v) => (v.includes('.') ? v.length - v.indexOf('.') - 1 : 0)));
  let total = 0n;
  for (const v of vs) {
    const neg = v.startsWith('-');
    const [a, b = ''] = v.replace('-', '').split('.');
    const n = BigInt(a + b.padEnd(scale, '0'));
    total += neg ? -n : n;
  }
  const neg = total < 0n;
  let s = (neg ? -total : total).toString().padStart(scale + 1, '0');
  if (scale) s = s.slice(0, -scale) + '.' + s.slice(-scale);
  return (neg ? '-' : '') + s;
}

const cmp = (type: string) => (a: string, b: string) =>
  type === 'string' || type === 'date' || type === 'datetime' ? (a < b ? -1 : a > b ? 1 : 0) : Number(a) - Number(b);

function columnName(header: string, k: number, used: Set<string>): string {
  let n = header.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '').toLowerCase();
  if (!n || !/^[A-Za-z_]/.test(n)) n = `col_${n || k}`;
  let out = n;
  for (let i = 2; used.has(out); i++) out = `${n}_${i}`;
  used.add(out);
  return out;
}

const quoteIfNeeded = (v: string, delim: string) =>
  v.includes(delim) || v.includes('"') || v !== v.trim() ? `"${v.replace(/"/g, '""')}"` : v;
const kvValue = (v: string) => (/[\s"]/.test(v) || v === '' ? `"${v.replace(/"/g, '""')}"` : v);

/** Describes a CSV text. Throws when a value spans lines (Text Tables records are single-line). */
export function describeCsv(text: string, fileName: string): DescribeResult {
  const lines = text.replace(/^﻿/, '').split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  if (!lines.length) throw new Error('the file is empty');
  const delim = guessDelimiter(lines);
  const rows = lines.map((l, i) => {
    const s = splitRecord(l, delim, '"');
    if ('unterminated' in s) throw new Error(`line ${i + 1}: a quoted value continues on the next line; Text Tables records are single-line`);
    return s.fields;
  });
  const header = rows.shift()!;
  const width = header.length;
  const bad = rows.findIndex((r) => r.length !== width);
  if (bad >= 0) throw new Error(`line ${bad + 2} has ${rows[bad].length} fields, the header has ${width}`);

  const used = new Set<string>();
  const cols = header.map((h, k) => {
    const values = rows.map((r) => r[k]);
    const type = inferType(values);
    const name = columnName(h, k, used);
    return { name, title: h !== name ? h : null, type, values };
  });

  const needsQuote = rows.some((r) => r.some((v) => v.includes(delim) || v.includes('"'))) || header.some((v) => v.includes(delim) || v.includes('"'));
  const allLines = [header, ...rows].map((r) => r.join(delim));
  const prefix = ['#', '##', '%%', '//', ';;'].find((p) => !allLines.some((l) => l === p || l.startsWith(p + ' ')) && !p.includes(delim)) ?? '#';
  const P = prefix;
  const table = (fileName.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9_]+/g, '_').replace(/^_+|_+$/g, '') || 'data').replace(/^(\d)/, '_$1');

  const out: string[] = [];
  out.push(`${P} texttables=0.1 delim=${DELIM_NAMES[delim]}${needsQuote ? ' quote=double' : ''}`);
  out.push(`${P} meta-source ${fileName}`);
  out.push(`${P} meta-tool texttables.dev playground`);
  out.push(`${P} table name=${NAME.test(table) ? table : 'data'} rows=${rows.length} columns=${width}`);
  for (const c of cols) {
    out.push(`${P} column name=${c.name}${c.title !== null ? ` title=${kvValue(c.title)}` : ''} type=${c.type}`);
  }
  const agg = (name: string, f: (c: (typeof cols)[number]) => string) => {
    const vals = cols.map(f);
    if (vals.some((v) => v !== '')) out.push(`${P} agg-${name} ${vals.map((v) => quoteIfNeeded(v, delim)).join(delim)}`);
  };
  const nonNull = (c: (typeof cols)[number]) => c.values.filter((v) => v !== '');
  agg('count-nonnull', (c) => String(nonNull(c).length));
  agg('count-null', (c) => String(c.values.length - nonNull(c).length));
  agg('count-distinct', (c) => String(new Set(nonNull(c)).size));
  const exact = new Set(['int', 'long', 'decimal']);
  agg('sum', (c) => (exact.has(c.type) && nonNull(c).length ? decimalSum(nonNull(c)) : ''));
  agg('min', (c) => (exact.has(c.type) || c.type === 'double' ? ([...nonNull(c)].sort(cmp(c.type))[0] ?? '') : ''));
  agg('max', (c) => (exact.has(c.type) || c.type === 'double' ? ([...nonNull(c)].sort(cmp(c.type)).pop() ?? '') : ''));
  agg('len-min', (c) => (c.type === 'string' && nonNull(c).length ? String(Math.min(...nonNull(c).map((v) => [...v].length))) : ''));
  agg('len-max', (c) => (c.type === 'string' && nonNull(c).length ? String(Math.max(...nonNull(c).map((v) => [...v].length))) : ''));
  const ser = (r: string[]) => r.map((v) => (needsQuote ? quoteIfNeeded(v, delim) : v)).join(delim);
  out.push(ser(header));
  for (const r of rows) out.push(ser(r));
  return { text: out.join('\n') + '\n', delimiter: DELIM_NAMES[delim], rows: rows.length, columns: width };
}
