# texttables.dev

The Text Tables website: a static [Astro](https://astro.build) site served by Cloudflare Workers (static assets only, no server code).

| Path | Source |
| --- | --- |
| `/` | `src/pages/index.astro` |
| `/guide/…`, `/spec/…` | the markdown in the repo-root `guide/` and `spec/`, folders included, rendered by `src/lib/docs.ts` and `src/pages/[section]/[...page].astro` |
| `/agents/` | `src/pages/agents.astro` |
| `/skills/txtab.zip`, `/skills/txtab/…` | the repo-root `skills/txtab/`, copied by `scripts/sync-skill.mjs` (generated, git-ignored) |
| `/llms.txt` | `src/pages/llms.txt.ts` |
| `/playground/` | `src/pages/playground.astro`, `src/scripts/playground.ts`: drop a file, see what the parser sees |

The markdown is the single source of truth: edit `guide/` or `spec/`, not the site. Page order in the sidebar follows the links in each section's `README.md`, and its `##` headings are the groups. The pages of `spec/0.1/` are shown only from within that folder. When a page moves, add its old address to `public/_redirects`. Relative links between `.md` files become site URLs; links to `fixtures/` and other repo paths go to GitHub. Heading ids follow GitHub's rules, so `file.md#heading` anchors work in both places.

## The TypeScript parser

`src/lib/txtab/` is a Text Tables parser in TypeScript with no dependencies beyond `fflate`; the playground uses it in the browser.

| File | What |
| --- | --- |
| `parse.ts` | `.txtab` bytes → `Doc`: recognition, encodings, first line, blocks, records by count with recovery, columns, aggregates, notes, links, charts, SQL; the first FAIL stops it |
| `open.ts` | Opens `reference=` files and `storage=columns` directories through a `Source` |
| `archive.ts`, `zip.ts`, `bzip2.ts`, `lzma.ts` | `.txtab.zip`: main file, entries, ZIP64, the ZIP comment; Store, Deflate, BZIP2 and LZMA (Deflate64 and Zstandard are not decoded yet) |
| `sql.ts` | Statements for a target dialect, in execution order |
| `describe.ts` | Plain CSV → a `.txtab` that describes it (types inferred, aggregates computed) |
| `errors.ts` | The error-code registry of `spec/0.1/errors.md` |

`npm run fixtures` runs it against `../fixtures/fixtures.yaml`.

## Commands

Node 22.18 or later (the tests run TypeScript directly).

```sh
npm install
npm run dev       # local server; syncs the skill first
npm test          # docs links and anchors, then the fixture corpus
npm run fixtures  # the TypeScript parser against ../fixtures (optional filter: npm run fixtures -- archive/)
npm run build     # sync skill + test + build to dist/
npm run deploy    # build and deploy with wrangler
```

## Search engines and link previews

- Every page has its own `<title>`, a description of 70–200 characters (guide and spec pages: their opening paragraph, `describe` in `src/lib/docs.ts`), a canonical URL on `https://texttables.dev`, Open Graph and Twitter tags with a large image, and exactly one h1. The 404 page is `noindex` with no canonical URL.
- JSON-LD (`src/layouts/Base.astro`): the site and the specification on the home page, breadcrumbs on every other page, and a `TechArticle` with `dateModified` (the last git commit of the markdown) on guide and spec pages.
- `sitemap-index.xml` (`@astrojs/sitemap`) lists exactly the indexable pages, with `lastmod` from git, `changefreq` and `priority`; `public/robots.txt` names it. `/llms.txt` lists the pages for agents.
- The link-preview image, `public/og.png` (1200×630, committed), is drawn from an SVG by `scripts/og-image.mjs` with sharp: `npm run og` after changing the tagline or the look.
- `scripts/check-site.mjs` runs after every build (`postbuild`, or `npm run check`) and fails it when any of the above is wrong, or an internal link or `#anchor` leads nowhere.

## Domains

`texttables.dev` is the primary domain. `textab.dev` is an alias: add it to the Cloudflare zone and redirect it to `https://texttables.dev` with a redirect rule (path and query preserved).

## Look

Terminal style, dark only. Colours are CSS variables at the top of `src/styles/global.css`: amber for the prefix and primary actions, cyan for keywords and links, violet for attribute names. The font is the reader's own monospace (JetBrains Mono or Cascadia Code if installed); no web fonts are loaded.
