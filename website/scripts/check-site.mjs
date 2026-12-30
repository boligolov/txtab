// Checks the built site (after `astro build`): what search engines and link previews read, and that every internal
// link and anchor leads somewhere. Runs as `postbuild`; by hand: node scripts/check-site.mjs [dist]
//
// Every page: lang on <html>, a unique <title>, a description of 70–200 characters without markup, a canonical URL
// equal to its own address (the 404 page: noindex and no canonical), og:image that is a file of the site, a large
// Twitter card, exactly one h1, alt on every image, JSON-LD that parses. The sitemap lists exactly the indexable
// pages; robots.txt names it.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, posix, relative, sep } from 'node:path';

const SITE = 'https://texttables.dev/';
const root = process.argv[2] ?? 'dist';
const problems = [];
const say = (m) => problems.push(m);

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}
const unescape = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const attrsOf = (tag) => Object.fromEntries([...tag.matchAll(/([\w:-]+)="([^"]*)"/g)].map((m) => [m[1], unescape(m[2])]));
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'g'))].map((m) => attrsOf(m[0]));
const metaContent = (html, key, value) => tags(html, 'meta').find((a) => a[key] === value)?.content ?? null;

if (!existsSync(join(root, 'index.html'))) {
  console.error(`${root}/index.html not found: build the site first`);
  process.exit(1);
}
const files = walk(root).map((f) => relative(root, f).split(sep).join('/'));
const fileSet = new Set(files);
const html = files.filter((f) => f.endsWith('.html'));
const textOf = new Map(html.map((f) => [f, readFileSync(join(root, f), 'utf8')]));
const idsOf = (f) => new Set([...textOf.get(f).matchAll(/\sid="([^"]+)"/g)].map((m) => unescape(m[1])));

const titles = new Map();
const indexable = new Set();
let links = 0;

for (const rel of html) {
  const text = textOf.get(rel);
  const page = rel.replace(/(^|\/)index\.html$/, '$1');
  const noindex = metaContent(text, 'name', 'robots')?.includes('noindex') ?? false;
  const canonical = tags(text, 'link').find((a) => a.rel === 'canonical')?.href ?? null;

  // address
  if (rel === '404.html') {
    if (!noindex) say(`${rel}: the 404 page without noindex`);
    if (canonical) say(`${rel}: the 404 page names a canonical URL (${canonical})`);
  } else if (canonical !== SITE + page) say(`${rel}: canonical ${canonical}, not ${SITE + page}`);
  else if (!noindex) indexable.add(canonical);

  // what is read
  if (!/^<!doctype html>\s*<html lang="[a-z]{2}/i.test(text)) say(`${rel}: no doctype or no lang on <html>`);
  const title = unescape(text.match(/<title>([^<]*)<\/title>/)?.[1] ?? '');
  if (!title) say(`${rel}: no title`);
  else if (titles.has(title)) say(`${rel}: the same title as ${titles.get(title)}`);
  else titles.set(title, rel);
  const description = metaContent(text, 'name', 'description');
  if (!description) say(`${rel}: no description`);
  else {
    if (description.length < 70 || description.length > 200) say(`${rel}: a description of ${description.length} characters (70–200 show well)`);
    if (/[<>]/.test(description)) say(`${rel}: markup in the description`);
  }
  const image = metaContent(text, 'property', 'og:image');
  if (!image || !image.startsWith(SITE) || !fileSet.has(image.slice(SITE.length))) say(`${rel}: og:image ${image} is not a file of the site`);
  if (metaContent(text, 'name', 'twitter:card') !== 'summary_large_image') say(`${rel}: no large Twitter card`);
  if (!noindex && metaContent(text, 'property', 'og:url') !== canonical) say(`${rel}: og:url differs from the canonical URL`);
  const h1 = (text.match(/<h1[\s>]/g) ?? []).length;
  if (h1 !== 1) say(`${rel}: ${h1} h1 headings`);
  for (const img of tags(text, 'img')) if (!('alt' in img)) say(`${rel}: an image without alt`);
  for (const m of text.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(m[1]);
    } catch (e) {
      say(`${rel}: JSON-LD does not parse: ${e.message}`);
    }
  }

  // internal links and anchors
  const ids = idsOf(rel);
  for (const m of text.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
    const url = unescape(m[1]);
    if (!url || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(url)) continue; // external: not followed
    links++;
    const [pathAndQuery, hash] = url.split('#');
    const path = pathAndQuery.split('?')[0];
    let target = rel;
    if (path) {
      const abs = path.startsWith('/') ? path.slice(1) : posix.normalize(posix.join(posix.dirname(rel), path));
      target = abs === '' || abs.endsWith('/') ? abs + 'index.html' : abs;
      if (!fileSet.has(target) && fileSet.has(target + '/index.html')) target += '/index.html';
      if (!fileSet.has(target)) {
        say(`${rel}: link to ${url} leads nowhere`);
        continue;
      }
    }
    if (hash && target.endsWith('.html') && !(target === rel ? ids : idsOf(target)).has(decodeURIComponent(hash))) {
      say(`${rel}: link to ${url}: no element with id "${hash}"`);
    }
  }
}

// the sitemap lists every indexable page and nothing else; robots.txt names it
const maps = files.filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (!fileSet.has('sitemap-index.xml') || !maps.length) say('no sitemap-index.xml with its sitemaps');
const listed = new Set(maps.flatMap((f) => [...readFileSync(join(root, f), 'utf8').matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => unescape(m[1]))));
for (const u of indexable) if (!listed.has(u)) say(`sitemap: ${u} is missing`);
for (const u of listed) if (!indexable.has(u)) say(`sitemap: ${u} is not an indexable page`);
const robots = fileSet.has('robots.txt') ? readFileSync(join(root, 'robots.txt'), 'utf8') : '';
if (!robots.includes(`Sitemap: ${SITE}sitemap-index.xml`)) say(`robots.txt does not name ${SITE}sitemap-index.xml`);
for (const f of ['og.png', 'favicon.svg', 'llms.txt', 'skills/txtab.zip']) if (!fileSet.has(f)) say(`${f} is missing`);


// the data files of the specification, byte for byte, at the addresses that libraries download and schemas name in $id
const spec = join(import.meta.dirname, '../../spec');
for (const name of ['core', 'extensions', 'ddl'].flatMap((n) => [`${n}.json`, `${n}.schema.json`])) {
  if (!fileSet.has(`spec/${name}`)) say(`spec/${name} is missing`);
  else if (!readFileSync(join(root, 'spec', name)).equals(readFileSync(join(spec, name)))) say(`spec/${name} differs from the source`);
  const json = JSON.parse(readFileSync(join(spec, name), 'utf8'));
  const schema = `${SITE}spec/${name.replace(/(\.schema)?\.json$/, '.schema.json')}`;
  if ((name.endsWith('.schema.json') ? json.$id : json.$schema) !== schema) say(`spec/${name} does not name ${schema}`);
}

if (problems.length) {
  console.error(`site: ${problems.length} problem(s)\n - ${problems.join('\n - ')}`);
  process.exit(1);
}
console.log(`site ok: ${html.length} pages (${indexable.size} indexable), ${links} internal links`);
