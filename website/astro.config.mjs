import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = 'https://texttables.dev';

// Source file of a page, relative to the website folder: guide/ and spec/ pages
// come from the repo-root markdown, the rest from src/pages.
function sources(url) {
  const path = url.slice(site.length).replace(/^\/|\/$/g, '');
  const doc = path.match(/^(guide|spec)(?:\/(.+))?$/);
  if (doc) return [doc[2] ? `../${path}.md` : `../${path}/README.md`, `../${path}/README.md`].filter((f) => existsSync(f));
  return path ? [`src/pages/${path}.astro`, `src/pages/${path}/index.astro`] : ['src/pages/index.astro'];
}

// lastmod = date of the last commit touching the page's source, so it only moves when the page does.
function lastmod(url) {
  try {
    return execFileSync('git', ['log', '-1', '--format=%cI', '--', ...sources(url)], { encoding: 'utf8' }).trim() || undefined;
  } catch {
    return undefined;
  }
}

// A hint for crawlers: the home page, then the section indexes and the playground, then the pages of the guide and the spec.
function priority(url) {
  const path = url.slice(site.length);
  if (path === '' || path === '/') return 1.0;
  if (/^\/(guide|spec)\/$/.test(path)) return 0.9;
  if (path === '/playground/' || path === '/guide/introduction/') return 0.8;
  if (path.startsWith('/guide/')) return 0.7;
  if (path.startsWith('/spec/0.1/')) return 0.3;
  return 0.6;
}

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      // only pages that may be indexed (the 404 page is noindex); scripts/check-site.mjs checks the list
      filter: (page) => !/\/404\/?$/.test(page) && !page.endsWith('.txt'),
      serialize(item) {
        item.lastmod = lastmod(item.url);
        item.changefreq = 'weekly';
        item.priority = priority(item.url);
        return item;
      },
    }),
  ],
});
