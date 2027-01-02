import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { createRequire } from 'node:module';
import { unpackFace, PEOPLE, faceReady } from '../public/face.js'; import { STUFF, patches } from '../public/stuff.js'; import { makeRider } from '../public/rider.js';
const W = createRequire(import.meta.url)('../public/wardrobe.js'), b = fs.readFileSync(new URL('../public/cloth/face.cloth', import.meta.url));
unpackFace(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const shapes = r => { const l = []; r.root.traverse(m => m.geometry?.attributes.position && l.push(m)); return l; };
test('every face in the wardrobe is a different real shape', () => {
  assert.ok(faceReady()); assert.deepEqual(Object.keys(W.SLOTS.head.items), PEOPLE);
  const seen = new Set(PEOPLE.map(head => { const r = makeRider({ ...W.kit('track'), head }), skin = shapes(r).find(m => m.geometry.attributes.wear && m.geometry.attributes.uv && m.parent === r.head); assert.ok(skin.geometry.index.count > 3000); for (const v of skin.geometry.attributes.position.array) assert.ok(Math.abs(v) < .4); return [...skin.geometry.attributes.position.array.slice(0, 600)].map(v => v.toFixed(4)).join(); }));
  assert.equal(seen.size, PEOPLE.length);
});
test('the face stays under the helmet, the hat and the neck tube', () => {
  for (const kit of ['night', 'track', 'lumber', 'swirl']) for (const head of PEOPLE) { const r = makeRider({ ...W.kit(kit), head, cm: 175 }), skin = shapes(r).find(m => m.material.customProgramCacheKey?.() === 'skin'), p = skin.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) / 1.75, y = p.getY(i) / 1.75, z = p.getZ(i) / 1.75; if (y > .035) assert.ok(Math.hypot(x / .085, y / .092, (z + .003) / .096) < 1, kit + ' ' + head); if (y < -.115) assert.ok(Math.hypot(x, z) < .0475, 'neck'); } }
});
test('everything a rider wears says what it is made of', () => {
  for (const kit of Object.keys(W.KITS)) for (const m of shapes(makeRider({ ...W.kit(kit), poles: true, extras: Object.keys(W.EXTRAS) }))) if (m.material.customProgramCacheKey?.().startsWith('gear')) { const s = m.geometry.attributes.stuff; assert.equal(s?.count, m.geometry.attributes.position.count, kit); for (const v of s.array) assert.ok(v >= 0 && v < Object.keys(STUFF).length); }
  const d = patches().image; assert.equal(d.data.length, d.width * d.height * 4 * d.depth);
});
test('no lump sticks out of the throat, and the neck has no ring round it on a bare face', async () => {
  const A = await import('../public/anatomy.js'), T = await import('../public/tailor.js'), b = fs.readFileSync(new URL('../public/cloth/body.cloth', import.meta.url)); T.unpack('body', b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
  const g = A.cutBody(1, 1, { top: 1, sleeve: 2.4 }), p = g.attributes.position, w = g.attributes.wear; let seen = 0;
  for (const i of new Set(g.index.array)) if (w.getX(i) < -.5 && p.getY(i) > .31) { seen++; assert.ok(p.getZ(i) < .045, `the throat stands ${p.getZ(i).toFixed(3)} out at ${p.getY(i).toFixed(3)}`); }
  assert.ok(seen > 20);
  const r = makeRider({ ...W.kit('track'), face: 'bare', hat: 'none', eyes: 'none', cm: 175 }), skin = shapes(r).find(m => m.material.customProgramCacheKey?.() === 'skin'); assert.ok(skin.geometry.attributes.nape.array.some(v => v > .9), 'the root of the neck stays with the shoulders'); assert.ok(skin.customDepthMaterial);
});
