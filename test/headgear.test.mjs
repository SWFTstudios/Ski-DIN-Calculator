// Glasses, visors, helmets and masks (public/headgear.js): every one can be drawn, worn, taken off, and changes what you see.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { LOOK, makeHead } from '../public/kit.js'; import { hat, soft } from '../public/wear.js';
import { COVERS, GLASSES, LIDS, MASKS, hasLens, seenThrough, specs } from '../public/headgear.js';
const need = createRequire(import.meta.url), W = need('../public/wardrobe.js'), LODGE = need('../public/lodge.js'), H = 1.8;
const whole = g => { const p = g.attributes.position; assert.ok(p.count > 20); for (const v of p.array) assert.ok(Number.isFinite(v)); g.computeBoundingBox(); return g.boundingBox; };

test('every pair of glasses sits in front of the face and is no wider than it should be', () => {
  for (const eyes of Object.keys(GLASSES)) for (const face of ['bare', 'tube']) { const h = makeHead(H, { ...LOOK, hat: 'beanie', eyes, face }, true, false), b = whole(h.frame);
    assert.ok(b.max.z > .075 * H && b.max.z < .13 * H, eyes + b.max.z); assert.ok(b.max.x < .16 * H && b.min.x > -.16 * H, eyes); assert.ok(b.max.y < .07 * H && b.min.y > -.08 * H, eyes); }
});
test('every new hat and mask is whole, in full and in the light version', () => {
  for (const id of Object.keys(LIDS)) { const look = { ...LOOK, hat: id }, b = whole(hat(H, look).isBufferGeometry ? hat(H, look) : hat(H, look).geometry || Object.values(hat(H, look)).find(g => g?.isBufferGeometry)); assert.ok(b.max.y > .05 * H, id); assert.equal(soft(look), id === 'cone' || COVERS.includes(id), id); }
});
test('a mask over the head hides the goggles, and they come back when a crash takes it off', () => {
  for (const id of COVERS) { const o = { ...LOOK, hat: id, eyes: 'goggles' }; assert.equal(seenThrough(o).kind, MASKS[id].kind); assert.equal(hasLens(o), false); assert.equal(seenThrough(o, 128), null); }
});
test('what you wear changes what you see, and taking it off gives you bare eyes', () => {
  const see = (o, lost) => seenThrough({ ...LOOK, hat: 'beanie', ...o }, lost), kinds = new Set(Object.keys(GLASSES).map(eyes => see({ eyes }).kind)); assert.ok(kinds.size >= 9);
  for (const eyes of Object.keys(GLASSES)) assert.equal(see({ eyes }, 16), null, eyes); assert.equal(see({ eyes: 'up' }), null); assert.equal(see({ eyes: 'goggles' }).kind, 0);
  assert.deepEqual([see({ eyes: 'up', hat: 'brim' }).kind, see({ eyes: 'up', hat: 'brim' }).peak > 0, see({ eyes: 'up', hat: 'brim' }, 128)], [-1, true, null]); assert.equal(see({ hat: 'full' }).chin, 1);
  assert.equal(hasLens({ eyes: 'boom' }), false); assert.equal(hasLens({ eyes: 'round' }), true); assert.equal(hasLens({ eyes: 'goggles' }, 16), false);
});
test('everything on the shelves and in the trunks is something the rider can wear', () => {
  const eyes = [...Object.keys(GLASSES), ...Object.keys(W.SLOTS.eyes.items)], hats = [...Object.keys(LIDS), ...Object.keys(W.SLOTS.hat.items)];
  for (const [id, o] of Object.entries(LODGE.items)) { if (o.wear.eyes) assert.ok(eyes.includes(o.wear.eyes), id); if (o.wear.hat) assert.ok(hats.includes(o.wear.hat), id); assert.equal(!!o.over, COVERS.includes(o.wear.hat), id); }
  const o = W.dress({ ...W.kit('night'), geyes: 'boom', ghat: 'paperbag' }); assert.equal(o.eyes, 'boom'); assert.equal(o.hat, 'bag'); assert.equal(W.clean({ geyes: 'boom', ghat: 'nope' }).geyes, 'boom');
  for (const k of ['round', 'square', 'aviator', 'cat', 'visor']) assert.ok(W.SLOTS.eyes.items[k]); for (const k of ['skate', 'full']) assert.ok(W.SLOTS.hat.items[k]);
});
