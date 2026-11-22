// The parsed form of a Text Tables document.
import type { Diagnostic } from './errors.ts';

export interface Column {
  line: number;
  attrs: Record<string, string>;
  name: string | null;
  title: string | null;
  index: number | null;
  type: string | null;
  formula: string | null;
  computed: boolean;
  materialized: boolean;
  /** Bound physical position in the data (header cell or index), when known. */
  cell: number | null;
}

export type NoteTarget = 'file' | 'table' | 'column' | 'row' | 'cell';

export interface Note {
  line: number;
  attrs: Record<string, string>;
  text: string;
  col: string | null;
  row: string | null;
  key: string | null;
  target: NoteTarget;
  resolvedRow: number | null;
  resolvedCol: number | null;
  /** null: not checked (data not opened). */
  resolved: boolean | null;
}

export interface Link {
  line: number;
  attrs: Record<string, string>;
  href: string;
  col: string;
  row: string | null;
  key: string | null;
  resolvedRow: number | null;
  resolvedCol: number | null;
  resolved: boolean | null;
}

export interface Chart {
  line: number;
  /** null for the compact form, 'vega' (or another engine) for chart-<engine>. */
  engine: string | null;
  attrs: Record<string, string>;
  type: string | null;
  name: string | null;
  payload: string | null;
  known: boolean;
}

export type SqlSection = 'pre-data' | 'post-data' | 'dql';

export interface SqlLine {
  line: number;
  section: SqlSection;
  token: string;
  dialect: string;
  version: string | null;
  known: boolean;
  /** The inline statement; '' when the line names a script with reference=. */
  statement: string;
  /** The .sql file named by reference=, or null for an inline statement. */
  reference: string | null;
  /** Zero-based table index, -1 for the file block. */
  table: number;
}

export interface TableData {
  header: string[] | null;
  /** Raw field values after CSV unquoting. */
  records: string[][];
}

export interface Table {
  index: number;
  line: number;
  keys: Record<string, string>;
  name: string | null;
  rows: number;
  header: 0 | 1;
  delim: string;
  quote: string;
  nullMarker: string | null;
  encoding: string;
  reference: string | null;
  storage: 'rows' | 'columns';
  sectionSize: number | null;
  dataSize: number | null;
  columnsDeclared: number | null;
  meta: Record<string, string>;
  columns: Column[];
  aggregates: Record<string, string[]>;
  notes: Note[];
  links: Link[];
  charts: Chart[];
  sql: SqlLine[];
  /** Inline data, or external data once opened. */
  data: TableData | null;
  /** Records read: inline at parse time, external once opened. */
  rowsRead: number | null;
  /** Physical column count seen in the data. */
  width: number | null;
  /** 1-based line of the header row or first record, for inline tables. */
  dataLine: number | null;
}

export interface SystemLine {
  line: number;
  text: string;
  /** 'texttables' for line 1, '--' for comments, else the keyword. */
  keyword: string;
  table: number;
}

export interface Doc {
  recognized: boolean;
  ok: boolean;
  error: Diagnostic | null;
  /** Warnings (and the error, last) in the order found. */
  diagnostics: Diagnostic[];
  prefix: string | null;
  version: string | null;
  /** Effective encoding of the file: the BOM's, or encoding= (default UTF-8). */
  encoding: string | null;
  bom: string | null;
  firstLine: Record<string, string>;
  meta: Record<string, string>;
  notes: Note[];
  sql: SqlLine[];
  tables: Table[];
  /** Every line except data records, in file order: what an archive comment is made of. */
  systemLines: SystemLine[];
  lineCount: number;
}

export const warnings = (doc: Doc) => doc.diagnostics.filter((d) => d.severity === 'WARN');
