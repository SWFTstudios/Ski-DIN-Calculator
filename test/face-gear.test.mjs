// Face gear is layered like the real thing: skin, then mask, then goggles. Nothing underneath may come out through what is over it.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { unpackFace } from '../public/face.js'; import { makeHead, LOOK } from '../public/kit.js';
const b = fs.readFileSync(new URL('../public/cloth/face.cloth', import.meta.url)); unpackFace(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const H = 1.8, points = (g, used) => { const p = g.attributes.position, l = [], seen = used && new Set(g.index.array); for (let i = 0; i < p.count; i++) if (!seen || seen.has(i)) l.push([p.getX(i) / H, p.getY(i) / H, p.getZ(i) / H]); return l; };
const map = l => { const m = new Map(); for (const [x, y, z] of l) { const a = Math.atan2(x, z + .002); if (Math.abs(a) < .9) { const k = Math.round(a / .06) + ',' + Math.round(y / .004), r = Math.hypot(x, z + .002); m.set(k, Math.max(m.get(k) || 0, r)); } } return m; };
for (const face of ['tube', 'bandana', 'skull']) for (const head of ['one', 'three', 'five', 'six']) test(`${face} on face ${head}: skin under the mask, mask under the goggles`, () => {
  const h = makeHead(H, { ...LOOK, face, head }, false), skin = map(points(h.who.skin, true)), mask = map(points(h.face)), frame = map(points(h.frame)); let through = 0, over = 0, met = 0;
  for (const [k, r] of skin) if (mask.has(k) && +k.split(',')[1] * .004 > -.07 && r > mask.get(k) + .0015) through++;
  for (const [k, r] of mask) if (frame.has(k)) { met++; if (r > frame.get(k) + .0005) over++; }
  assert.equal(through, 0); assert.ok(met > 5); assert.equal(over, 0);
});
test('The helmet stays inside the hood that is sewn round it', () => { const { lid } = makeHead(H, { ...LOOK, hat: 'helmet' }, false); lid.computeBoundingBox(); const { min, max } = lid.boundingBox; assert.ok(max.x / H < .0915 && max.y / H < .09 && max.z / H < .0985 && min.z / H > -.1055, JSON.stringify([min, max].map(v => v.toArray().map(x => x / H)))); });
for (const face of ['tube', 'bandana', 'skull']) for (const eyes of ['none', true]) test(`${face} without goggles (${eyes}): no skin through the mask`, () => {
  for (const head of ['one', 'two', 'four', 'five']) { const h = makeHead(H, { ...LOOK, face, head, eyes }, false), skin = map(points(h.who.skin, true)), mask = map(points(makeHead(H, { ...LOOK, face, head, eyes: eyes === true ? 'goggles' : eyes }, false).face)); let through = 0;
    for (const [k, r] of skin) if (mask.has(k) && +k.split(',')[1] * .004 > -.07 && +k.split(',')[1] * .004 < -.018 && r > mask.get(k) + .0015) through++;
    assert.equal(through, 0, head); }
});
