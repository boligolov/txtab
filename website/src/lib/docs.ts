// Renders the repo-root guide/ and spec/ markdown into site pages.
// The markdown stays the single source of truth; nothing here is copied into the site tree.
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, posix } from 'node:path';
import { Marked, Parser, type Tokens } from 'marked';

export const REPO = 'https://github.com/boligolov/txtab';
export const BRANCH = 'master';
export const SECTIONS = ['guide', 'spec'] as const;
export type Section = (typeof SECTIONS)[number];

export const SECTION_TITLES: Record<Section, string> = {
  guide: 'Guide',
  spec: 'Specification',
};

export interface Heading {
  depth: number;
  id: string;
  text: string;
}

export interface DocPage {
  section: Section;
  /** '' for the section's README (the index page); pages in folders have a path: '0.1/tables', and '0.1' for its README. */
  slug: string;
  /** The ## heading of the section's README that lists the page: a group in the sidebar. */
  group: string;
  /** Path of the source file relative to the repo root, e.g. 'guide/tables.md'. */
  source: string;
  url: string;
  title: string;
  html: string;
  headings: Heading[];
  /** For search results and link previews: the page's opening paragraph, plain text, 70–200 characters. */
  description: string;
  /** ISO date of the last commit that touched the source, when git knows it. */
  modified: string | null;
}

/** Repo root: the website is built from <repo>/website. TXTAB_ROOT overrides it for tests. */
export function repoRoot(): string {
  return process.env.TXTAB_ROOT ?? join(process.cwd(), '..');
}

export function pageUrl(section: Section, slug: string): string {
  return slug ? `/${section}/${slug}/` : `/${section}/`;
}

// ---------------------------------------------------------------- links

/** Rewrites a markdown link as written in a file of the folder `dir` ('guide', 'spec/0.1') to a site URL or a GitHub URL. */
export function rewriteHref(href: string, dir: string): string {
  if (/^(?:[a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href)) return href;
  const hashAt = href.indexOf('#');
  const path = hashAt >= 0 ? href.slice(0, hashAt) : href;
  const hash = hashAt >= 0 ? href.slice(hashAt) : '';
  if (!path) return hash;
  const resolved = posix.normalize(posix.join(dir, path));
  const doc = resolved.match(/^(guide|spec)(?:\/(|.*\/|.+\.md))?$/);
  if (doc) {
    const slug = (doc[2] ?? '').replace(/\.md$/, '').replace(/(^|\/)README$/, '').replace(/\/$/, '');
    return pageUrl(doc[1] as Section, slug) + hash;
  }
  if (/^spec\/[^/]+\.json$/.test(resolved)) return `/${resolved}${hash}`; // served by src/pages/spec/[file].json.ts
  if (resolved.startsWith('..')) return href;
  const isDir = resolved.endsWith('/') || !/\.[^/]+$/.test(resolved);
  const clean = resolved.replace(/\/$/, '');
  return `${REPO}/${isDir ? 'tree' : 'blob'}/${BRANCH}/${clean}${hash}`;
}

/** The data files of the specification and their schemas, served at /spec/<name>.json. */
export function dataFiles(): string[] {
  return readdirSync(join(repoRoot(), 'spec')).filter((f) => f.endsWith('.json')).sort();
}

// ---------------------------------------------------------------- headings

/** GitHub-style heading id, so anchors written for GitHub keep working on the site. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc}\- ]/gu, '')
    .replace(/ /g, '-');
}

// ---------------------------------------------------------------- code

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const KEYWORD = /^[a-z][a-z0-9-]*$/;
const KV_KEYWORDS = new Set(['table', 'column', 'note', 'link', 'chart']);

/** Panel colour of a code block, by its language. */
const PANE_COLOURS: Record<string, string> = {
  txtab: 'c-cyan', text: 'c-violet', sql: 'c-blue', sh: 'c-rose', bash: 'c-rose', shell: 'c-rose',
  python: 'c-sand', py: 'c-sand', r: 'c-sand', js: 'c-sand', ts: 'c-sand', yaml: 'c-amber', json: 'c-amber', csv: 'c-amber',
};

/** Prefix of a Text Tables snippet, or null when the block does not look like one. */
export function snippetPrefix(text: string): string | null {
  const first = text.split('\n').find((l) => l.trim() !== '') ?? '';
  const m = first.replace(/^﻿/, '').match(/^(\S{1,8}) (\S+)/);
  if (!m) return null;
  if (m[2].startsWith('texttables=')) return m[1];
  // '#' is the usual prefix; the spec writes the prefix as the placeholder 'P'.
  if ((m[1] === '#' || m[1] === 'P') && (KEYWORD.test(m[2]) || m[2] === '--')) return m[1];
  return null;
}

/** Colours system lines of a Text Tables snippet: prefix, keyword, `--` comments. */
export function highlightTxtab(text: string, prefix: string): string {
  return text
    .split('\n')
    .map((line) => {
      if (line === prefix) return `<span class="t-pfx">${esc(prefix)}</span>`;
      if (!line.startsWith(prefix + ' ')) return `<span class="t-data">${esc(line)}</span>`;
      const rest = line.slice(prefix.length + 1);
      const sp = rest.indexOf(' ');
      const word = sp >= 0 ? rest.slice(0, sp) : rest;
      const tail = sp >= 0 ? rest.slice(sp) : '';
      const pfx = `<span class="t-pfx">${esc(prefix)}</span> `;
      if (word === '--') return `${pfx}<span class="t-comment">${esc(rest)}</span>`;
      if (word.startsWith('texttables=')) {
        return `${pfx}<span class="t-kw">${esc(word)}</span>${highlightKv(tail)}`;
      }
      if (!KEYWORD.test(word)) return `<span class="t-data">${esc(line)}</span>`;
      // key=value payloads get coloured; free text (meta-*), positional (agg-*) and SQL stay plain.
      const body = KV_KEYWORDS.has(word) ? highlightKv(tail) : `<span class="t-text">${esc(tail)}</span>`;
      return `${pfx}<span class="t-kw">${esc(word)}</span>${body}`;
    })
    .join('\n');
}

function highlightKv(tail: string): string {
  return tail.replace(/(\s)([A-Za-z][A-Za-z0-9-]*)=("(?:[^"]|"")*"|\S*)|([^\s]+|\s+)/g, (all, sp, k, v, other) => {
    if (k) return `${sp}<span class="t-key">${esc(k)}</span>=<span class="t-val">${esc(v)}</span>`;
    return esc(other ?? all);
  });
}

// ---------------------------------------------------------------- rendering

function makeMarked(dir: string, headings: Heading[]) {
  const seen = new Map<string, number>();
  const marked = new Marked({ gfm: true });
  marked.use({
    walkTokens(token) {
      if (token.type === 'link' || token.type === 'image') {
        (token as Tokens.Link).href = rewriteHref((token as Tokens.Link).href, dir);
      }
    },
    renderer: {
      heading(this: { parser: Parser }, { tokens, depth }: Tokens.Heading) {
        const html = this.parser.parseInline(tokens);
        const text = this.parser.parseInline(tokens, this.parser.textRenderer);
        let id = slugify(text);
        const n = seen.get(id) ?? 0;
        seen.set(id, n + 1);
        if (n) id = `${id}-${n}`;
        headings.push({ depth, id, text });
        if (depth === 1) return `<h1 id="${id}">${html}</h1>\n`;
        return `<h${depth} id="${id}"><a class="anchor" href="#${id}" aria-hidden="true" tabindex="-1">${'#'.repeat(depth)}</a><span>${html}</span></h${depth}>\n`;
      },
      code({ text, lang }: Tokens.Code) {
        const language = (lang ?? '').trim().split(/\s+/)[0];
        const prefix = ['', 'txtab', 'text'].includes(language) ? snippetPrefix(text) : null;
        const body = prefix ? highlightTxtab(text, prefix) : esc(text);
        const name = prefix ? 'txtab' : language || 'text';
        const colour = PANE_COLOURS[name] ?? 'c-violet';
        return `<div class="pane code-pane ${colour}"><p class="pt">${esc(name)}</p><pre><code class="language-${esc(name)}">${body}</code></pre></div>\n`;
      },
    },
  });
  return marked;
}

export function renderMarkdown(md: string, dir: string) {
  const headings: Heading[] = [];
  const raw = makeMarked(dir, headings).parse(md, { async: false }) as string;
  const html = raw.replace(/<table>/g, '<div class="table-wrap"><table>').replace(/<\/table>/g, '</table></div>');
  return { html, headings };
}

// ---------------------------------------------------------------- pages

/** Pages of a section in the order its README links them, README first; a linked README of a folder brings the folder's
 *  pages in its own order. `group` is the ## heading the link stands under. */
export function sectionOrder(section: Section): { slug: string; group: string; source: string }[] {
  const root = join(repoRoot(), section);
  const files = new Set((readdirSync(root, { recursive: true }) as string[]).map((f) => f.replaceAll('\\', '/')).filter((f) => f.endsWith('.md')));
  const seen = new Set<string>();
  const out: { slug: string; group: string; source: string }[] = [];
  const add = (file: string, group: string) => {
    if (!files.has(file) || seen.has(file)) return;
    seen.add(file);
    out.push({ slug: file.replace(/\.md$/, '').replace(/(^|\/)README$/, ''), group, source: `${section}/${file}` });
    if (posix.basename(file) !== 'README.md') return;
    const dir = posix.dirname(file);
    let heading = group;
    for (const line of readFileSync(join(root, file), 'utf8').split('\n')) {
      if (dir === '.' && line.startsWith('## ')) heading = line.slice(3).trim();
      for (const m of line.matchAll(/\]\(([\w./-]+\.md)(#[^)]*)?\)/g)) {
        const target = posix.normalize(posix.join(dir, m[1]));
        // a folder lists its own pages; a page of a folder is not pulled out of it
        const own = posix.dirname(target) === dir;
        const folder = dir === '.' && posix.basename(target) === 'README.md';
        if (own || folder) add(target, heading);
      }
    }
  };
  add('README.md', '');
  for (const f of [...files].sort()) add(f, 'More');
  return out;
}

const cache = new Map<Section, DocPage[]>();

export function loadSection(section: Section): DocPage[] {
  const hit = cache.get(section);
  if (hit) return hit;
  const pages = sectionOrder(section).map(({ slug, group, source }) => {
    const md = readFileSync(join(repoRoot(), source), 'utf8');
    const { html, headings } = renderMarkdown(md, posix.dirname(source));
    const h1 = headings.find((h) => h.depth === 1);
    return {
      section,
      slug,
      group,
      source,
      url: pageUrl(section, slug),
      title: h1?.text ?? (slug || SECTION_TITLES[section]),
      html,
      headings,
      description: describe(md, section, h1?.text ?? SECTION_TITLES[section]),
      modified: lastModified(source),
    };
  });
  cache.set(section, pages);
  return pages;
}

// ---------------------------------------------------------------- search engines

/** Markdown inline syntax → plain text: links keep their text, code and emphasis lose their marks. */
export function plainText(md: string): string {
  return md
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/(\*\*|\*)(\S[^*]*?)\1/g, '$2')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Cuts text to at most `max` characters at a word boundary, ending with "…" when cut. */
export function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  return (space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,;:.—-]+$/, '') + '…';
}

/** The page's description: its opening paragraph of prose (before the first ## heading; not a list, table, quote,
 *  code or a short lead-in ending with ":"), 70–200 characters; otherwise a sentence made from the title. */
export function describe(md: string, section: Section, title: string): string {
  const intro = md.replace(/```[\s\S]*?```/g, '').split(/^## /m)[0];
  const blocks = intro.split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  // a short lead-in to a code block ("…is one line:") says little; a long one is the page's real opening
  const para = blocks.find((b) => !/^(#|[-*+] |\d+\. |\||>|<)/.test(b) && (!b.endsWith(':') || plainText(b).length >= 100));
  const text = para ? clip(plainText(para).replace(/:$/, '.'), 200) : '';
  if (text.length >= 70) return text;
  const name = section === 'guide' ? 'the Text Tables guide' : 'the Text Tables specification';
  const made = `${plainText(title)}, in ${name}: plain text tables that describe themselves.`;
  return clip(text ? `${text} ${made}` : made, 200);
}

/** ISO date of the last commit touching a repo file, or null outside git. */
export function lastModified(source: string): string | null {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cI', '--', source], { cwd: repoRoot(), encoding: 'utf8' }).trim() || null;
  } catch {
    return null;
  }
}

/** Short sidebar label: the title without a trailing "(`keyword`)" and without "Text Tables 0.1 — ". */
export function navLabel(page: DocPage): string {
  if (!page.slug) return 'Overview';
  return page.title.replace(/\s*\(.*\)\s*$/, '').replace(/^Text Tables [\d.]+ — /, '').replace(/^Extension: (.)/, (_, c: string) => c.toUpperCase());
}
