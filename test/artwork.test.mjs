import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { PAINTED, ROWS, wrapOf, strip, feathers } from '../public/artwork.js'; import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
const W = createRequire(import.meta.url)('../public/wardrobe.js'), at = f => new URL('../' + f, import.meta.url), worker = fs.readFileSync(at('src/worker.js'), 'utf8');
const size = f => { const b = fs.readFileSync(at(f)); return b.toString('latin1', 12, 16) === 'VP8X' ? [b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1] : [b.readUInt16LE(26) & 16383, b.readUInt16LE(28) & 16383]; };
test('every painted graphic has its two pictures, is served and can be picked', () => {
  assert.deepEqual(W.GROUND, PAINTED); for (const id of Object.keys(PAINTED)) { assert.ok(W.SLOTS.art.items[id], id); for (const [kind, wide] of [['ski', 640], ['board', 960]]) { const f = `art/${id}-${kind}.webp`; assert.deepEqual(size('public/' + f), [wide, 2048], f); assert.ok(worker.includes(`'/${f}': [`), f); assert.ok(fs.statSync(at('public/' + f)).size < 4e5, f); } }
  assert.deepEqual(size('public/art/park.webp'), [2048, 2048]); assert.ok(worker.includes("'/art/park.webp': ["));
});
test('wraps stay the same each time, and only go on boxes and barrels', () => {
  const box = { s: 120, x: 3, box: true, w: 1 }; assert.equal(wrapOf(box), wrapOf({ ...box })); for (const k of ['ledge', 'street', 'giant', 'glass', 'log', 'bone']) assert.equal(wrapOf({ ...box, [k]: true }), -1, k); assert.equal(wrapOf({ s: 120, x: 3, w: .1 }), -1);
  const seen = new Set(Array.from({ length: 200 }, (_, i) => wrapOf({ ...box, s: i * 17 }))); assert.deepEqual([...seen].sort(), [-1, 0, 1, 2, 3]); assert.equal(ROWS.tall.length, 4); assert.equal(ROWS.thin.length, 4);
});
test('wraps and flags are whole shapes', () => { const g = new THREE.Group(), V = (x, y, z) => new THREE.Vector3(x, y, z); strip([0, 1, 2].map(i => [[V(0, 1, i), V(0, 0, i)], i ? 1 : 0]), 'tall', 1, g, true); feathers([{ x: 1, y: 2, z: 3, way: .2, art: 5 }], g); assert.equal(g.children.length, 3);
  g.traverse(m => { const p = m.geometry?.attributes.position; if (p) { assert.ok([...p.array].every(Number.isFinite)); assert.ok(Math.max(...m.geometry.index.array) < p.count); } }); });
