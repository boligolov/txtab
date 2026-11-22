# texttables.dev

The Text Tables website: a static [Astro](https://astro.build) site served by Cloudflare Workers (static assets only, no server code).

| Path | Source |
| --- | --- |
| `/` | `src/pages/index.astro` |
| `/guide/…`, `/spec/…` | the repo-root `guide/*.md` and `spec/*.md`, rendered by `src/lib/docs.ts` and `src/pages/[section]/[...page].astro` |
| `/agents/` | `src/pages/agents.astro` |
| `/skills/txtab.zip`, `/skills/txtab/…` | the repo-root `skills/txtab/`, copied by `scripts/sync-skill.mjs` (generated, git-ignored) |
| `/llms.txt` | `src/pages/llms.txt.ts` |
| `/playground/` | `src/pages/playground.astro`, `src/scripts/playground.ts`: drop a file, see what the parser sees |

The markdown is the single source of truth: edit `guide/` or `spec/`, not the site. Page order in the sidebar follows the links in each section's `README.md`. Relative links between `.md` files become site URLs; links to `decisions/`, `fixtures/` and other repo paths go to GitHub. Heading ids follow GitHub's rules, so `file.md#heading` anchors work in both places.

## The TypeScript parser

`src/lib/txtab/` is a Text Tables parser in TypeScript with no dependencies beyond `fflate`; the playground uses it in the browser.

| File | What |
| --- | --- |
| `parse.ts` | `.txtab` bytes → `Doc`: recognition, encodings, first line, blocks, records by count with recovery, columns, aggregates, notes, links, charts, SQL; the first FAIL stops it |
| `open.ts` | Opens `reference=` files and `storage=columns` directories through a `Source` |
| `archive.ts`, `zip.ts`, `bzip2.ts`, `lzma.ts` | `.txtab.zip`: main file, entries, ZIP64, the ZIP comment; Store, Deflate, BZIP2 and LZMA (Deflate64 and Zstandard are not decoded yet) |
| `sql.ts` | Statements for a target dialect, in execution order |
| `describe.ts` | Plain CSV → a `.txtab` that describes it (types inferred, aggregates computed) |
| `errors.ts` | The error-code registry of `spec/errors.md` |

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

## Domains

`texttables.dev` is the primary domain. `textab.dev` is an alias: add it to the Cloudflare zone and redirect it to `https://texttables.dev` with a redirect rule (path and query preserved).

## Look

Terminal style, dark only. Colours are CSS variables at the top of `src/styles/global.css`: amber for the prefix and primary actions, cyan for keywords and links, violet for attribute names. The font is the reader's own monospace (JetBrains Mono or Cascadia Code if installed); no web fonts are loaded.
