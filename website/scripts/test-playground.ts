// The playground without a browser: node scripts/test-playground.ts (Node >= 22.18)
// The examples show what they should, and the txtab package in vendor/ knows the specification of this repository.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { archive, dialects } from 'txtab';
import { analyse, NotATable, pickMain, sqlView, type Files } from '../src/scripts/analyse.ts';
import { EXAMPLES } from '../src/scripts/examples.ts';

const root = join(import.meta.dirname, '..');
for (const name of ['core', 'extensions', 'ddl']) {
  const mine = (await import(new URL(`./data/${name}.js`, import.meta.resolve('txtab')).href)).default;
  const spec = JSON.parse(readFileSync(join(root, `../spec/${name}.json`), 'utf8'));
  assert.deepEqual(mine, spec, `spec/${name}.json has changed: npm run update-txtab`);
}

const enc = new TextEncoder();
const files = (all: Record<string, string>): Files => new Map(Object.entries(all).map(([k, v]) => [k, enc.encode(v)]));

for (const [key, e] of Object.entries(EXAMPLES)) {
  const { doc, converted } = analyse(e.name, files({ [e.name]: e.text }));
  const codes = doc.diagnostics.map(String).join('\n');
  if (e.shows === 'error') assert.ok(doc.error, key);
  else if (e.shows === 'fails') assert.ok(doc.ok && !doc.verified, key);
  else assert.ok(doc.verified && doc.diagnostics.length === 0, `${key}\n${codes}`);
  assert.equal(converted !== null, e.shows === 'csv', key);
  if (doc.verified) for (const d of dialects) assert.equal(sqlView(doc, d).refused, null, `${key} ${d}`);
}

// several files, found by their last name; without them only a warning
const two = files({ 'a.csv': 'x\n1\n', 'main.txtab': '# texttables=1\n# table name=a reference=data/a.csv delim=comma\n' });
assert.equal(pickMain(two), 'main.txtab');
assert.deepEqual(analyse('main.txtab', two).doc.tables[0].records, [['1']]);

const orders = enc.encode(EXAMPLES.orders.text);
const zipped = analyse('orders.txtab.zip', new Map([['orders.txtab.zip', archive('orders.txtab', orders)]]));
assert.ok(zipped.doc.verified && zipped.archive?.main === 'orders.txtab');
assert.deepEqual(zipped.main, orders);

for (const [name, data] of [['a.zip', 'x'], ['a.txtab', 'a;b\n'], ['a.csv', ''], ['a.csv', 'a,b\n1\n']]) {
  assert.throws(() => analyse(name, files({ [name]: data })), NotATable, name);
}
assert.throws(() => analyse('a.csv', new Map([['a.csv', Uint8Array.of(0xe9, 10, 49, 10)]])), /not in UTF-8/);
assert.match(sqlView(analyse('orders.txtab', files({ 'orders.txtab': EXAMPLES.orders.text })).doc, 'nosuch').refused!, /no rules/);

// two tables with one name in the database: only in their schemas
const both = analyse('s.txtab', files({ 's.txtab': '# texttables=1\n# table name=a schema=x sql-name=t\n# column name=i type=int\ni\n1\n\n# table name=b schema=y sql-name=t\n# column name=i type=int\ni\n1\n' })).doc;
assert.match(sqlView(both, 'postgres').refused!, /two tables/);
assert.match(sqlView(both, 'postgres', true).script!.before.join('\n'), /"x"\."t"[^]*"y"\."t"/);
console.log(`playground: ${Object.keys(EXAMPLES).length} examples ok`);
