// Publishes the agent skill (repo-root skills/txtab/) on the website:
//   public/skills/txtab.zip  — the skill folder, unzips to txtab/SKILL.md, txtab/references/…
//   public/skills/txtab/…    — the same files unzipped, for agents that fetch them one by one
// Runs via the `predev` / `prebuild` npm hooks. skills/txtab/ is the single source of truth;
// the public copy is generated and git-ignored.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { zipSync } from 'fflate';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..', '..');
const skillDir = resolve(repoRoot, 'skills', 'txtab');
const outDir = resolve(here, '..', 'public', 'skills');

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.name !== '__pycache__' && !e.name.endsWith('.pyc'))
    .flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
}

const files = walk(skillDir).sort();
if (!files.some((f) => relative(skillDir, f) === 'SKILL.md')) {
  throw new Error(`${skillDir}: no SKILL.md`);
}

rmSync(outDir, { recursive: true, force: true });
const entries = {};
// Fixed mtime so the archive only changes when the skill does.
const mtime = new Date('2026-01-01T00:00:00Z');
for (const file of files) {
  const rel = relative(skillDir, file).split('\\').join('/');
  const data = readFileSync(file);
  entries[`txtab/${rel}`] = [data, { mtime }];
  const dest = resolve(outDir, 'txtab', rel);
  mkdirSync(dirname(dest), { recursive: true });
  writeFileSync(dest, data);
}
writeFileSync(resolve(outDir, 'txtab.zip'), zipSync(entries, { level: 9 }));
console.log(`synced ${files.length} skill files -> public/skills/txtab/ and public/skills/txtab.zip`);
