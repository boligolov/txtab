// Selecting SQL statements for a target dialect (sql.md#matching-a-target-dialect).
import { diag, type Diagnostic } from './errors.ts';
import type { Doc, SqlLine } from './model.ts';
import type { Source } from './open.ts';
import { splitDialect } from './parse.ts';

export type MatchKind = 'exact' | 'family' | 'version-mismatch' | 'none';

export function matchKind(line: SqlLine, target: string): MatchKind {
  const t = splitDialect(target);
  if (line.dialect !== t.dialect) return 'none';
  if (line.version === t.version) return 'exact';
  if (line.version === null || t.version === null) return 'family';
  return 'version-mismatch';
}

export interface Statement {
  line: SqlLine;
  /** The inline statement, or the whole script read from the line's reference= file. */
  text: string;
}

export interface Applied {
  /** Statements in execution order: pre-data in file order, then post-data. */
  statements: Statement[];
  /** The lines that produced them. */
  lines: SqlLine[];
  /** The reference= files read, in order. */
  references: string[];
  warnings: Diagnostic[];
}

/** Reads a reference= script: UTF-8, BOM stripped; null when it is missing. */
export function readScript(line: SqlLine, source: Source | null): string | null {
  if (!line.reference || !source) return null;
  let bytes: Uint8Array | null = null;
  try {
    bytes = source.read(line.reference);
  } catch {
    bytes = null;
  }
  if (!bytes) return null;
  return new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
}

/** sql-reference-not-found for every reference= script that cannot be read. */
export function checkSqlReferences(doc: Doc, source: Source | null): Diagnostic[] {
  return doc.sql
    .filter((l) => l.reference !== null && readScript(l, source) === null)
    .map((l) => diag('sql-reference-not-found', `${l.reference} is missing; the line is skipped`, l.line, l.table >= 0 ? l.table : undefined));
}

export function applySql(
  doc: Doc,
  target: string,
  opts: { strict?: boolean; section?: 'pre-data' | 'post-data'; source?: Source | null } = {},
): Applied {
  const statements: Statement[] = [];
  const references: string[] = [];
  const warnings: Diagnostic[] = [];
  let matched = false;
  for (const section of ['pre-data', 'post-data'] as const) {
    if (opts.section && opts.section !== section) continue;
    for (const l of doc.sql) {
      if (l.section !== section) continue;
      const k = matchKind(l, target);
      if (k === 'none') continue;
      matched = true;
      const table = l.table >= 0 ? l.table : undefined;
      if (k === 'family') warnings.push(diag('sql-dialect-family', `${l.token} for target ${target}`, l.line, table));
      if (k === 'version-mismatch') {
        warnings.push(diag('sql-version-mismatch', `${l.token} for target ${target}`, l.line, table));
        if (opts.strict) continue;
      }
      if (l.reference !== null) {
        const text = readScript(l, opts.source ?? null);
        if (text === null) {
          warnings.push(diag('sql-reference-not-found', `${l.reference} is missing; the line is skipped`, l.line, table));
          continue;
        }
        references.push(l.reference);
        statements.push({ line: l, text });
      } else statements.push({ line: l, text: l.statement });
    }
  }
  if (!matched) {
    warnings.push(diag('sql-no-match', `no SQL line matches ${target}`));
  }
  return { statements, lines: statements.map((x) => x.line), references, warnings };
}
