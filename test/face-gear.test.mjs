// Face gear is layered like the real thing: skin, then mask, then goggles. Nothing underneath may come out through what is over it.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { unpackFace } from '../public/face.js'; import { makeRider } from '../public/rider.js'; import { makeHead, LOOK } from '../public/kit.js';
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

test('Goggles worn up sit on the helmet, off the face, and the face under them is as bare as with none',()=>{
  for (const hat of ['helmet', 'brim', 'beanie', 'cap']) { const soft = hat === 'beanie' || hat === 'cap', up = makeHead(H, { ...LOOK, hat, eyes: 'up', face: 'bare' }, soft), none = makeHead(H, { ...LOOK, hat, eyes: 'none', face: 'bare' }, soft), low = points(up.lens).reduce((m, [x, y, z]) => Math.abs(x) < .04 && z > .04 ? Math.min(m, y) : m, 1); // in front of the eyes, which are at .004
    assert.ok(low > .012, hat + ' ' + low); assert.equal(!!up.who.eyes, !!none.who.eyes); assert.deepEqual(points(up.who.skin, true), points(none.who.skin, true)); }
  const { lens, lid } = makeHead(H, { ...LOOK, eyes: 'up' }, false), shell = map(points(lid)); let under = 0; for (const [k, r] of map(points(lens))) if (shell.has(k) && r < shell.get(k)) under++; assert.equal(under, 0);
  assert.deepEqual(points(makeHead(H, { ...LOOK, hat: 'hood', eyes: 'up' }, false).lens), points(makeHead(H, { ...LOOK, hat: 'hood', eyes: 'goggles' }, false).lens), 'under a raised hood they stay down');
});

test('Losing a hat in a crash leaves a whole head with hair, whatever was worn',()=>{
  // looking straight down on the crown, every spot has skin and hair under it
  const holes = g => { const p = g.attributes.position, I = g.index.array, at = i => [p.getX(i) / H, p.getZ(i) / H, p.getY(i) / H]; let open = 0; for (let x = -.05; x <= .051; x += .01) for (let z = -.06; z <= .021; z += .01) { if (Math.hypot(x, z) > .064) continue; let hit = false; for (let i = 0; i < I.length && !hit; i += 3) { const [a, b, c] = [at(I[i]), at(I[i + 1]), at(I[i + 2])]; if (Math.min(a[2], b[2], c[2]) < .03) continue; const s = (m, n) => (n[0] - m[0]) * (z - m[1]) - (n[1] - m[1]) * (x - m[0]), u = s(a, b), v = s(b, c), w = s(c, a); hit = u >= 0 && v >= 0 && w >= 0 || u <= 0 && v <= 0 && w <= 0; } if (!hit) open++; } return open; };
  const shown = r => { const l = []; r.head.children.forEach(m => { if (m.isMesh && m.visible && m.layers.mask) l.push(m); }); return l; };
  for (const [hat, face, eyes] of [['beanie', 'tube', 'goggles'], ['cap', 'bare', 'shades'], ['bucket', 'bandana', 'goggles'], ['trapper', 'beard', 'up'], ['pom', 'skull', 'goggles']]) for (const head of ['one', 'five']) { const r = makeRider({ hat, face, eyes, head });
    r.strip(240); const on = shown(r).filter(m => m.geometry.attributes.wear); assert.ok(on.length >= 2, hat); for (const m of on.slice(0, 2)) assert.equal(holes(m.geometry), 0, hat + ' ' + head);
    r.strip(0); assert.ok(shown(r).filter(m => m.geometry.attributes.wear).every(m => holes(m.geometry) > 0), hat + ' is back on'); r.dispose?.(); }
});
test('A helmet stays on in a crash, whatever is stretched over it',()=>{ for (const hat of ['helmet', 'brim', 'mohawk', 'ears']) { const r = makeRider({ hat }), was = r.head.children.filter(m => m.layers.mask).length; r.strip(128); assert.equal(r.head.children.filter(m => m.layers.mask).length, was, hat); assert.equal(r.piece(7).children.length, 0, hat); } });
