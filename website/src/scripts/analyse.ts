// What the playground shows, without the page: scripts/test-playground.ts runs it in Node.
import { DdlError, describe, openArchive, parse, parseArchive, ReadError, script, sqlFor, WriteError } from 'txtab';
import type { Doc, Script } from 'txtab';

const isUtf8 = (data: Uint8Array): boolean => {
  try {
    new TextDecoder('utf-8', { fatal: true }).decode(data);
    return true;
  } catch {
    return false;
  }
};

/** Dropped files by name. */
export type Files = Map<string, Uint8Array>;

export interface Run {
  name: string;
  doc: Doc;
  /** The bytes of the .txtab, which for an archive is the one inside. */
  main: Uint8Array;
  archive: { main: string; entries: string[]; comment: string } | null;
  /** A CSV file that is described: `name` is its new description. */
  converted: { from: string; text: string } | null;
}

/** Why there is nothing to show. */
export class NotATable extends Error {}

export function pickMain(files: Files): string | undefined {
  const names = [...files.keys()];
  const first = (rx: RegExp) => names.find((n) => rx.test(n));
  return first(/\.txtab\.zip$/i) ?? first(/\.txtab$/i) ?? first(/\.zip$/i) ?? first(/\.(csv|tsv|txt)$/i) ?? names[0];
}

/** Dropped files have no directories: `data/a.csv` is found as `a.csv` too. */
const filesOf = (files: Files) => ({
  read: (path: string) => files.get(path) ?? files.get(path.replace(/^.*\//, '')),
});

export function analyse(name: string, files: Files): Run {
  const data = files.get(name)!;
  if (/\.zip$/i.test(name)) {
    try {
      const a = openArchive(data);
      return {
        name, doc: parseArchive(data), main: a.main, converted: null,
        archive: { main: a.name, entries: a.files.list(''), comment: new TextDecoder().decode(a.comment) },
      };
    } catch (e) {
      if (e instanceof ReadError) throw new NotATable(`${name}: ${e.diagnostic?.message ?? e.message}`);
      throw e;
    }
  }
  const doc = parse(data, { files: filesOf(files) });
  if (doc.recognized) return { name, doc, main: data, archive: null, converted: null };
  if (/\.txtab$/i.test(name)) throw new NotATable(`${name} does not begin with "# texttables=1"`);
  let text: string;
  try {
    text = describe(data, name);
  } catch (e) {
    if (!(e instanceof WriteError)) throw e;
    if (!isUtf8(data)) throw new NotATable(`${name} is not in UTF-8. Save it in UTF-8, or drop it with a .txtab that names its encoding=`);
    throw new NotATable(`${name} is not Text Tables, and does not read as CSV: ${e.message}`);
  }
  const described = `${name.replace(/\.[^.]*$/, '')}.txtab`;
  const main = new TextEncoder().encode(text);
  return { name: described, doc: parse(main, { files: filesOf(files) }), main, archive: null, converted: { from: name, text } };
}

export interface SqlView {
  script: Script | null;
  queries: string[];
  /** Why there is no script. */
  refused: string | null;
}

/** The SQL for a dialect: what makes the tables, and the queries written in the file. `schemas`: each table in its `schema=`. */
export function sqlView(doc: Doc, dialect: string, schemas = false): SqlView {
  const out: SqlView = { script: null, queries: [], refused: null };
  try {
    out.queries = sqlFor(doc, dialect, 'sql-dql');
    out.script = script(doc, dialect, { schemas });
  } catch (e) {
    if (!(e instanceof DdlError)) throw e;
    out.refused = e.message;
  }
  return out;
}
