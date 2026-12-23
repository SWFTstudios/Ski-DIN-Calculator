const test = require('node:test'), assert = require('node:assert').strict, G = require('../public/gear.js');
const names = (k, q) => G.search(k, q).map(r => `${r.brand} ${r.model}`.trim());
test('no duplicate or empty names', () => {
  for (const bs of Object.values(G.list)) {
    assert.equal(new Set(bs.map(b => G.norm(b.brand))).size, bs.length);
    for (const b of bs) { assert.ok(b.brand); assert.equal(new Set(b.models.map(m => m.name)).size, b.models.length, b.brand); }
  }
});
test('Salomon X Pro 100 is found however it is typed', () => { for (const q of ['x pro 100', 'salomon xpro 100', 'X-Pro 100']) assert.ok(names('boot', q).includes('Salomon X Pro 100'), q); });
test('names with slashes survive', () => assert.ok(names('boot', 's/pro').includes('Salomon S/Pro')));
test('search by brand, model, keyword, and without accents or spaces', () => {
  assert.equal(names('ski', 'volkl')[0], 'Völkl'); assert.ok(names('ski', 'arv96').includes('Armada ARV 96'));
  assert.ok(names('ski', 'line park').includes('Line Chronic')); assert.ok(names('ski', '96 armada').includes('Armada ARV 96'));
  assert.deepEqual(names('ski', 'zzzz'), []); assert.equal(G.search('ski', '').length, G.list.ski.length);
});
test('past-season skis are listed', () => { for (const q of ['atomic infamous', 'infamous', 'line prophet 98', 'k2 public enemy']) assert.ok(names('ski', q).length, q); });
