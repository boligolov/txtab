// The error-code registry of spec/0.1/errors.md: severity and behaviour under `txtab verify`.

export type Severity = 'FAIL' | 'WARN';
/** '-' unchanged in verify, 'fail' escalated to FAIL, 'never' stays a warning. */
export type VerifyRule = '-' | 'fail' | 'never';

const F = (): [Severity, VerifyRule] => ['FAIL', '-'];
const W = (v: VerifyRule = '-'): [Severity, VerifyRule] => ['WARN', v];

export const CODES: Record<string, [Severity, VerifyRule]> = {
  // file and first line
  'prefix-invalid': F(),
  'kv-malformed': F(),
  'value-invalid': F(),
  'key-unknown': W(),
  'key-duplicate': W(),
  'key-misplaced': W(),
  'version-unknown': W(),
  'first-line-not-ascii': F(),
  'encoding-mixed-inline': F(),
  'encoding-unknown': W(),
  'encoding-invalid-bytes': F(),
  'encoding-mismatch': W(),
  // system lines
  'keyword-malformed': F(),
  'keyword-unknown': W(),
  'column-in-file-block': F(),
  'agg-in-file-block': F(),
  'link-in-file-block': F(),
  'chart-in-file-block': F(),
  'note-address-in-file-block': F(),
  'directive-after-data': F(),
  'meta-duplicate': W(),
  // tables
  'tables-mismatch': F(),
  'tables-missing': F(),
  'table-missing-rows': F(),
  'table-name-invalid': F(),
  'table-name-duplicate': F(),
  'rows-mismatch': W('fail'),
  'columns-mismatch': W('fail'),
  'data-in-reference-table': F(),
  'reference-escapes-dir': F(),
  'reference-not-found': W('never'),
  'storage-columns-without-dir': F(),
  'section-size-without-columns': W(),
  // data records
  'record-arity-mismatch': F(),
  'quote-none-delimiter-in-value': F(),
  'quoted-value-raw-newline': F(),
  'record-starts-with-prefix': W(),
  // columns
  'column-missing-name': F(),
  'column-name-invalid': F(),
  'column-missing-index': F(),
  'column-malformed-attribute': F(),
  'column-unknown-attribute': W(),
  'column-name-header-mismatch': W(),
  'column-title-header-mismatch': W(),
  'column-duplicate': W(),
  'column-count-mismatch': W('never'),
  'default-with-nulls': W('never'),
  'references-unresolved': W(),
  'unit-unknown-column': F(),
  // computed columns
  'formula-references-computed': F(),
  'formula-unknown-reference': F(),
  'formula-parse-error': F(),
  'formula-index-forbidden': F(),
  'formula-requires-header': F(),
  'computed-materialized-mismatch': F(),
  'computed-default-ignored': W(),
  'computed-stale': W('never'),
  // aggregates
  'agg-unknown': W(),
  'agg-duplicate': W(),
  'agg-arity-mismatch': W('never'),
  'agg-type-mismatch': W(),
  'agg-mismatch': W('never'),
  // sql
  'sql-dialect-missing': F(),
  'sql-unknown-dialect': W(),
  'sql-dialect-family': W(),
  'sql-version-mismatch': W(),
  'sql-no-match': W(),
  'sql-reference-not-found': W('never'),
  'ddl-column-mismatch': W('never'),
  // notes and links
  'note-malformed': F(),
  'note-missing-text': F(),
  'note-row-and-key': F(),
  'link-malformed': F(),
  'link-missing-href': F(),
  'link-missing-address': F(),
  'link-row-and-key': F(),
  'note-unresolved': W('never'),
  'link-unresolved': W('never'),
  'link-duplicate': W(),
  'link-unknown-column': W(),
  'link-template-malformed': W(),
  'link-unsafe-scheme': W('never'),
  // charts
  'chart-missing-type': F(),
  'chart-missing-name': F(),
  'chart-unknown-column': F(),
  'chart-missing-required-channel': F(),
  'chart-vega-invalid-json': F(),
  'chart-duplicate-name': W(),
  'chart-unknown-type': W(),
  'chart-unknown-channel': W(),
  // archive and column storage
  'zip-main-not-first': F(),
  'zip-main-bad-name': F(),
  'zip-unsupported-compression': F(),
  'zip-encrypted': F(),
  'zip-comment-not-utf8': W(),
  'zip-comment-not-prefix': W(),
  'zip-comment-disagree': W(),
  'col-file-missing': F(),
  'col-count-mismatch': F(),
  'col-line-count-mismatch': F(),
  'section-partition-error': F(),
  'section-boundary-mismatch': F(),
};

export interface Diagnostic {
  code: string;
  severity: Severity;
  message: string;
  /** 1-based line in the file (or the archive's main file), when the problem has one. */
  line?: number;
  /** Zero-based table index, when the problem belongs to a table. */
  table?: number;
}

export function diag(code: string, message: string, line?: number, table?: number): Diagnostic {
  const entry = CODES[code];
  if (!entry) throw new Error(`unregistered code ${code}`);
  return { code, severity: entry[0], message, line, table };
}

/** Thrown at the first FAIL-level problem; the parser stops there. */
export class ParseFail extends Error {
  diagnostic: Diagnostic;
  constructor(d: Diagnostic) {
    super(`${d.code}: ${d.message}`);
    this.diagnostic = d;
  }
}

export const isEscalated = (code: string) => CODES[code]?.[1] === 'fail';
