// Takes the txtab library from its repository next to this one ($TXTAB_TYPESCRIPT): npm run update-txtab
// It is not published yet, so its package is kept in vendor/, and the site builds without that repository.
import { execSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = join(import.meta.dirname, '..');
const vendor = join(root, 'vendor');
const source = process.env.TXTAB_TYPESCRIPT ?? join(root, '../../txtab-typescript');
const run = (command, cwd) => execSync(command, { cwd, stdio: 'inherit' });

mkdirSync(vendor, { recursive: true });
for (const f of readdirSync(vendor)) if (/^txtab-.*\.tgz$/.test(f)) rmSync(join(vendor, f));
run(`npm pack --pack-destination "${vendor}"`, source); // checks, tests and builds it first
const [file] = readdirSync(vendor).filter((f) => /^txtab-.*\.tgz$/.test(f));
run('npm uninstall txtab', root); // the same version again: npm would keep the old one
run(`npm install "./${relative(root, join(vendor, file)).replaceAll('\\', '/')}"`, root);
