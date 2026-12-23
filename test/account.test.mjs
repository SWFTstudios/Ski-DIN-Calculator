import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import { publicProfile } from '../src/api.js';
const S = createRequire(import.meta.url)('../public/sync.js');
test('two phones changing different things both keep their changes', () => {
  const base = { p: { name: 'A', status: { pop: 2, 180: 1 } }, g: { lb: 180 } }, here = { p: { name: 'A', status: { pop: 2, 180: 2 } }, g: { lb: 190 } }, there = { p: { name: 'B', status: { pop: 2, 180: 1, 360: 1 } }, g: { lb: 180 } };
  assert.deepEqual(S.merge(base, here, there), { p: { name: 'B', status: { pop: 2, 180: 2, 360: 1 } }, g: { lb: 190 } });
});
test('unticking and removing stick', () => { assert.deepEqual(S.merge({ s: { a: 2 }, d: { a: 5 } }, { s: { a: 0 }, d: {} }, { s: { a: 2 }, d: { a: 5 } }), { s: { a: 0 }, d: {} }); assert.deepEqual(S.merge({ x: 1 }, { x: 1 }, {}), {}); });
test('first sign-in keeps the furthest progress', () => { const o = S.first({ p: { name: 'x', status: { a: 2, b: 0 } }, g: { lb: 1 } }, { p: { name: 'y', status: { a: 1, b: 2 } }, g: {} }); assert.deepEqual(o.p.status, { a: 2, b: 2 }); assert.equal(o.p.name, 'y'); assert.equal(o.g.lb, 1); assert.deepEqual(S.first({ p: 1 }, null), { p: 1 }); });
test('a public profile never carries private details', () => {
  const u = { id: 'ID9', email: 'secret@example.com', handle: 'kai', data: JSON.stringify({ p: { name: 'Kai', status: { pop: 2, 180: 1 }, jacket: 'url(x)', boardLen: 155 }, g: { lb: 190, inches: 71, age: 30, skiBrand: 'Atomic', bsl: 306 } }) }, out = JSON.stringify(publicProfile(u));
  for (const x of ['secret', 'ID9', '190', '71', 'age', '306', 'url', '155']) assert.ok(!out.includes(x), x); assert.deepEqual(publicProfile(u).status, { pop: 2 });
  for (const data of [null, 'x', '{"p":null,"g":null}', '[]']) try { publicProfile({ handle: 'a', data }); } catch (e) { assert.fail(data + e); }
});
