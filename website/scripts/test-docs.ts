// Smoke test of the markdown pipeline: node scripts/test-docs.ts (Node >= 22.18)
// Renders every guide/ and spec/ page and checks that each internal link
// points at a page that exists and, when it has a #fragment, at a real heading.
import { loadSection, rewriteHref, slugify, SECTIONS, type DocPage } from '../src/lib/docs.ts';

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
eq(rewriteHref('../decisions/0001-prefix-and-keywords.md', 'spec'),
  'https://github.com/boligolov/txtab/blob/master/decisions/0001-prefix-and-keywords.md', 'decision');
eq(rewriteHref('../decisions/', 'spec'), 'https://github.com/boligolov/txtab/tree/master/decisions', 'decisions dir');
eq(rewriteHref('#x', 'spec'), '#x', 'fragment');
eq(rewriteHref('https://a.b/c.md', 'spec'), 'https://a.b/c.md', 'absolute');
eq(slugify('Computed columns (`formula`)'.replace(/`/g, '')), 'computed-columns-formula', 'slug');

const all = new Map<string, DocPage>();
for (const s of SECTIONS) for (const p of loadSection(s)) all.set(p.url, p);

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
    const target = all.get(path);
    if (!target) fail(`${page.source}: ${href} (no page)`);
    else if (hash && !target.headings.some((h) => h.id === hash)) fail(`${page.source}: ${href} (no heading)`);
  }
}

for (const s of SECTIONS) {
  console.log(s, loadSection(s).map((p) => p.slug || '(index)').join(' '));
}
console.log(`${all.size} pages, ${links} internal links checked, ${failures} failures`);
process.exit(failures ? 1 : 0);
