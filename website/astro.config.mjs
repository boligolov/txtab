import { execFileSync } from 'node:child_process';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const site = 'https://texttables.dev';

// Source file of a page, relative to the website folder: guide/ and spec/ pages
// come from the repo-root markdown, the rest from src/pages.
function sources(url) {
  const path = url.slice(site.length).replace(/^\/|\/$/g, '');
  const doc = path.match(/^(guide|spec)(?:\/(.+))?$/);
  if (doc) return [`../${doc[1]}/${doc[2] ?? 'README'}.md`];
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

export default defineConfig({
  site,
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      serialize(item) {
        item.lastmod = lastmod(item.url);
        return item;
      },
    }),
  ],
});
