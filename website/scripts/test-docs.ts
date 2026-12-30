// Smoke test of the markdown pipeline: node scripts/test-docs.ts (Node >= 22.18)
// Renders every guide/ and spec/ page and checks that each internal link
// points at a page that exists and, when it has a #fragment, at a real heading.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { dataFiles, loadSection, rewriteHref, slugify, SECTIONS, type DocPage } from '../src/lib/docs.ts';

let failures = 0;
const fail = (msg: string) => {
  failures++;
  console.error('FAIL', msg);
};

const eq = (a: unknown, b: unknown, what: string) => {
  if (a !== b) fail(`${what}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);
};

eq(rewriteHref('tables.md', 'guide'), '/guide/tables/', 'same section');
eq(rewriteHref('tables.md#rows', 'spec'), '/spec/tables/#rows', 'with hash');
eq(rewriteHref('../spec/README.md', 'guide'), '/spec/', 'other readme');
eq(rewriteHref('../spec/', 'guide'), '/spec/', 'other dir');
eq(rewriteHref('links.md#codes', 'spec/extensions'), '/spec/extensions/links/#codes', 'same folder');
eq(rewriteHref('../core.md', 'spec/extensions'), '/spec/core/', 'out of a folder');
eq(rewriteHref('extensions/README.md', 'spec'), '/spec/extensions/', 'readme of a folder');
eq(rewriteHref('core.json', 'spec'), '/spec/core.json', 'a data file of the spec');
eq(rewriteHref('../fixtures/fixtures.yaml', 'spec'),
  'https://github.com/boligolov/txtab/blob/master/fixtures/fixtures.yaml', 'repo file');
eq(rewriteHref('../fixtures/', 'spec'), 'https://github.com/boligolov/txtab/tree/master/fixtures', 'repo dir');
eq(rewriteHref('#x', 'spec'), '#x', 'fragment');
eq(rewriteHref('https://a.b/c.md', 'spec'), 'https://a.b/c.md', 'absolute');
eq(slugify('Computed columns (`formula`)'.replace(/`/g, '')), 'computed-columns-formula', 'slug');

const all = new Map<string, DocPage>();
for (const s of SECTIONS) for (const p of loadSection(s)) all.set(p.url, p);

const data = new Set(dataFiles().map((f) => `/spec/${f}`));
let links = 0;
for (const page of all.values()) {
  for (const m of page.html.matchAll(/href="([^"]+)"/g)) {
    const href = m[1].replace(/&amp;/g, '&');
    if (href.startsWith('#')) {
      if (!page.headings.some((h) => h.id === href.slice(1))) fail(`${page.source}: ${href}`);
      continue;
    }
    if (!href.startsWith('/')) continue;
    links++;
    const [path, hash] = href.split('#');
    if (data.has(path)) continue;
    const target = all.get(path);
    if (!target) fail(`${page.source}: ${href} (no page)`);
    else if (hash && !target.headings.some((h) => h.id === hash)) fail(`${page.source}: ${href} (no heading)`);
  }
}

for (const p of all.values()) if (p.group === 'More') fail(`${p.source}: not listed in a README`);

// public/_redirects: every old address leads to a page, and is not a page itself
for (const line of readFileSync(join(import.meta.dirname, '../public/_redirects'), 'utf8').split('\n')) {
  if (!line || line.startsWith('#')) continue;
  const [from, to, code] = line.split(' ');
  const [page, hash] = to.split('#');
  if (!all.has(page) || (hash && !all.get(page)!.headings.some((h) => h.id === hash)) || code !== '301') fail(`_redirects: ${line}`);
  if (all.has(from.replace(/\/?$/, '/'))) fail(`_redirects: ${from} is a page`);
}

for (const s of SECTIONS) {
  const pages = loadSection(s);
  for (const g of new Set(pages.map((p) => p.group))) console.log(`${s} / ${g || '-'}:`, pages.filter((p) => p.group === g).map((p) => p.slug || '(index)').join(' '));
}
console.log(`${all.size} pages, ${links} internal links checked, ${failures} failures`);
process.exit(failures ? 1 : 0);
