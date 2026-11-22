// Selecting SQL statements for a target dialect (sql.md#matching-a-target-dialect).
import { diag, type Diagnostic } from './errors.ts';
import type { Doc, SqlLine } from './model.ts';
import { splitDialect } from './parse.ts';

export type MatchKind = 'exact' | 'family' | 'version-mismatch' | 'none';

export function matchKind(line: SqlLine, target: string): MatchKind {
  const t = splitDialect(target);
  if (line.dialect !== t.dialect) return 'none';
  if (line.version === t.version) return 'exact';
  if (line.version === null || t.version === null) return 'family';
  return 'version-mismatch';
}

export interface Applied {
  /** Statements in execution order: pre-data in file order, then post-data. */
  lines: SqlLine[];
  warnings: Diagnostic[];
}

export function applySql(doc: Doc, target: string, opts: { strict?: boolean; section?: 'pre-data' | 'post-data' } = {}): Applied {
  const out: SqlLine[] = [];
  const warnings: Diagnostic[] = [];
  for (const section of ['pre-data', 'post-data'] as const) {
    if (opts.section && opts.section !== section) continue;
    for (const l of doc.sql) {
      if (l.section !== section) continue;
      const k = matchKind(l, target);
      if (k === 'none') continue;
      if (k === 'family') warnings.push(diag('sql-dialect-family', `${l.token} for target ${target}`, l.line, l.table >= 0 ? l.table : undefined));
      if (k === 'version-mismatch') {
        warnings.push(diag('sql-version-mismatch', `${l.token} for target ${target}`, l.line, l.table >= 0 ? l.table : undefined));
        if (opts.strict) continue;
      }
      out.push(l);
    }
  }
  if (!out.length) warnings.push(diag('sql-no-match', `no SQL line matches ${target}`));
  return { lines: out, warnings };
}
