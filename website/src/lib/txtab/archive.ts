// .txtab.zip: main file first, references resolved against entries, the ZIP comment (archive.md).
import { diag, type Diagnostic } from './errors.ts';
import type { Doc } from './model.ts';
import { openTable, type OpenResult, type Source } from './open.ts';
import { parse } from './parse.ts';
import { ALLOWED_METHODS, DECODED_METHODS, METHOD_NAMES, openZip, ZipError, type ZipFile } from './zip.ts';

export interface CommentInfo {
  present: boolean;
  bytes: number;
  /** UTF-8 and a valid prefix of the main file. */
  valid: boolean;
  text: string | null;
  truncated: boolean;
  /** 1-based line of `P meta-comment-truncated`, when present. */
  flagLine: number | null;
  keptTables: (string | null)[];
  containsComments: boolean;
  equalsMainWithoutData: boolean;
  keywords: string[];
}

export interface ArchiveResult {
  doc: Doc;
  /** Entries in central-directory order. */
  entries: string[];
  mainName: string | null;
  comment: CommentInfo;
  /** Archive entries first, then the fallback next to the archive. */
  source: Source | null;
  /** A spec-allowed feature this implementation lacks. */
  gap: string | null;
  /** Results of opening storage=columns tables during verification, by table index. */
  opened: Record<number, OpenResult>;
}

const noComment = (): CommentInfo => ({
  present: false, bytes: 0, valid: false, text: null, truncated: false, flagLine: null, keptTables: [],
  containsComments: false, equalsMainWithoutData: false, keywords: [],
});

function failDoc(code: string, message: string): Doc {
  const d = diag(code, message);
  return {
    recognized: true, ok: false, error: d, diagnostics: [d], prefix: null, version: null, encoding: null, bom: null,
    firstLine: {}, meta: {}, notes: [], sql: [], tables: [], systemLines: [], lineCount: 0,
  };
}

const norm = (path: string) => {
  const out: string[] = [];
  for (const seg of path.split('/')) {
    if (seg === '..') out.pop();
    else if (seg && seg !== '.') out.push(seg);
  }
  return out.join('/');
};

function archiveSource(zip: ZipFile, base: string, outside: Source | null): Source {
  const byName = new Map(zip.entries.map((e) => [e.name, e]));
  return {
    read(path) {
      const e = byName.get(norm(base + path));
      if (e && !e.isDir) {
        if (e.flags & 1) throw new ZipError(`${e.name} is encrypted`);
        return zip.read(e);
      }
      return outside?.read(path) ?? null;
    },
    list(dir) {
      const prefix = norm(base + dir) + '/';
      const names = new Set<string>();
      for (const e of zip.entries) {
        if (!e.name.startsWith(prefix) || e.name === prefix) continue;
        const rest = e.name.slice(prefix.length);
        const slash = rest.indexOf('/');
        names.add(slash < 0 ? rest : rest.slice(0, slash + 1));
      }
      if (names.size) return [...names];
      return outside?.list(dir) ?? null;
    },
  };
}

/** Parses a .txtab.zip. `archiveName` is the file name (for the main-file name rule); `outside` reads next to it. */
export function parseArchive(bytes: Uint8Array, archiveName: string, outside: Source | null = null): ArchiveResult {
  const result = (doc: Doc, extra: Partial<ArchiveResult> = {}): ArchiveResult => ({
    doc, entries: [], mainName: null, comment: noComment(), source: null, gap: null, opened: {}, ...extra,
  });
  let zip: ZipFile;
  try {
    zip = openZip(bytes);
  } catch (e) {
    const doc = failDoc('zip-main-not-first', (e as Error).message);
    doc.recognized = false;
    return result(doc);
  }
  const entries = zip.entries.map((e) => e.name);
  const main = zip.entries[0];
  if (!main || main.isDir || !main.name.endsWith('.txtab')) {
    return result(failDoc('zip-main-not-first', `the first entry is ${main ? main.name : 'missing'}, not a .txtab main file`), { entries });
  }
  const base = archiveName.replace(/^.*[/\\]/, '').replace(/\.zip$/i, '');
  const mainBase = main.name.replace(/^.*\//, '');
  if (mainBase !== base && mainBase !== 'data.txtab') {
    return result(failDoc('zip-main-bad-name', `main file ${main.name}; expected ${base} or data.txtab`), { entries });
  }
  if (main.flags & 1) return result(failDoc('zip-encrypted', `${main.name} is encrypted and no password was given`), { entries });
  if (!ALLOWED_METHODS.has(main.method)) {
    return result(failDoc('zip-unsupported-compression', `${main.name} uses compression method ${main.method}`), { entries });
  }
  if (!DECODED_METHODS.has(main.method)) {
    const doc = failDoc('zip-unsupported-compression', 'not decoded');
    return result({ ...doc, ok: false, error: null, diagnostics: [] }, { entries, gap: `${METHOD_NAMES[main.method]} decompression is not implemented here` });
  }

  const doc = parse(zip.read(main));
  const dir = main.name.includes('/') ? main.name.slice(0, main.name.lastIndexOf('/') + 1) : '';
  const source = archiveSource(zip, dir, outside);
  const out = result(doc, { entries, mainName: main.name, source });
  if (!doc.ok) return out;

  // verification: column-stored tables must be complete (archive.md#column-storage)
  for (const t of doc.tables) {
    if (t.storage !== 'columns') continue;
    const r = openTable(t, source);
    out.opened[t.index] = r;
    if (r.gap) { out.gap = r.gap; continue; }
    if (r.error) {
      doc.ok = false;
      doc.error = r.error;
      doc.diagnostics.push(r.error);
      return out;
    }
  }

  out.comment = readComment(zip.comment, doc, doc.diagnostics);
  return out;
}

function readComment(raw: Uint8Array, doc: Doc, d: Diagnostic[]): CommentInfo {
  const info = noComment();
  if (!raw.length) return info;
  info.present = true;
  info.bytes = raw.length;
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(raw);
  } catch {
    d.push(diag('zip-comment-not-utf8', 'the archive comment is not UTF-8'));
    return info;
  }
  info.text = text;
  const lines = text.split('\n').map((l) => (l.endsWith('\r') ? l.slice(0, -1) : l));
  if (lines.length && lines[lines.length - 1] === '') lines.pop();
  const P = doc.prefix!;
  const isSys = (l: string) => l === P || l.startsWith(P + ' ');
  const kw = (l: string) => (l === P ? '--' : l.slice(P.length + 1).split(' ', 1)[0]);
  if (!lines.length || !lines[0].startsWith(P + ' texttables=') || !lines.every(isSys)) {
    d.push(diag('zip-comment-not-prefix', 'the archive comment is not a Text Tables prefix of the main file'));
    return info;
  }
  info.keywords = [...new Set(lines.slice(1).map(kw))];
  info.containsComments = lines.slice(1).some((l) => kw(l) === '--');
  const flag = lines.findIndex((l) => l === `${P} meta-comment-truncated`);
  info.truncated = flag >= 0;
  info.flagLine = flag >= 0 ? flag + 1 : null;
  info.keptTables = lines.filter((l) => kw(l) === 'table').map((l) => /(?:^| )name=(\S+)/.exec(l.slice(P.length + 7))?.[1] ?? null);

  const mainAll = doc.systemLines.map((s) => s.text);
  const main = doc.systemLines.filter((s) => s.keyword !== '--').map((s) => s.text);
  info.equalsMainWithoutData = lines.join('\n') === mainAll.join('\n');
  const body = lines.filter((_, k) => k !== flag || flag !== 1);
  // a subsequence of the main file's lines that keeps line 1 and every table line
  let j = 0;
  let sub = true;
  for (const l of body) {
    while (j < main.length && main[j] !== l) j++;
    if (j === main.length) { sub = false; break; }
    j++;
  }
  const tablesKept = doc.systemLines.filter((s) => s.keyword === 'table').every((s) => body.includes(s.text));
  const complete = body.length === main.length;
  if (!sub || body[0] !== main[0] || !tablesKept || (!info.truncated && !complete) || (flag >= 0 && flag !== 1)) {
    d.push(diag('zip-comment-disagree', 'the archive comment disagrees with the main file'));
    return info;
  }
  info.valid = true;
  return info;
}
