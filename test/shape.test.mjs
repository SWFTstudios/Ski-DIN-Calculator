// Whatever body someone picks, the clothes stay whole, the hands still reach, the skis and the ride stay the same.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
import { makeRider, grabIds, grabInfo } from '../public/rider.js'; import { unpack, SHAPES } from '../public/tailor.js'; import { publicLook, publicProfile } from '../src/api.js';
const W = createRequire(import.meta.url)('../public/wardrobe.js'), all = v => Object.fromEntries(W.PARTS.map(k => [k, v]));
const BODIES = { ...W.SHAPES, least: all(-10), most: all(10), 'long arms': { tall: -10, reach: 10, stride: -10 }, 'short arms': { tall: 10, reach: -10, stride: 10, shoulders: -10 }, 'broad and light': { build: -10, shoulders: 10, chest: 10, waist: -10, hips: 10 } };
const skin = r => { const l = []; r.root.traverse(m => { if (m.isSkinnedMesh) l.push(m); }); return l; };
for (const draped of [false, true]) test((draped ? 'draped' : 'older') + ' clothes stretch onto every body without tearing', () => {
  if (draped) for (const n of SHAPES) { const b = fs.readFileSync(new URL(`../public/cloth/${n}.cloth`, import.meta.url)); unpack(n, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); }
  const looks = draped ? ['night', 'puffer', 'desert', 'redhood'] : ['yeti'];
  for (const kit of looks) for (const [name, body] of Object.entries(BODIES)) {
    const o = { ...W.kit(kit), extras: Object.keys(W.EXTRAS), draped }, plain = makeRider({ ...o, body: { tall: body.tall ?? 0, build: body.build ?? 0 } }), r = makeRider({ ...o, body: { tall: 0, build: 0, ...body } }), A = skin(plain), B = skin(r);
    A.forEach((m, n) => { const a = m.geometry.attributes, b = B[n].geometry.attributes, I = m.geometry.index?.array; if (!I || !a.wear) return; let worst = 1, tight = 0;
      const len = (p, i, j) => Math.hypot(p.getX(i) - p.getX(j), p.getY(i) - p.getY(j), p.getZ(i) - p.getZ(j));
      for (let i = 0; i < I.length; i += 3) { const was = len(a.position, I[i], I[i + 1]), now = len(b.position, I[i], I[i + 1]); if (was > .012) { worst = Math.max(worst, now / was); if (was > now * 1.8) tight++; } }
      for (const k of ['position', 'normal', 'dpos', 'dnor']) if (b[k]) for (const v of b[k].array) if (!Number.isFinite(v)) assert.fail(`${kit} ${name} ${k}`);
      assert.ok(worst < 2, `${kit} on ${name}: the cloth stretches ${worst.toFixed(2)} times`); assert.ok(tight < I.length / 3 * .005, `${kit} on ${name}: ${tight} folds pinched`); });
    plain.dispose(); r.dispose(); }
});
test('hands still reach the skis or board in every grab', () => {
  const bad = []; for (const sport of ['ski', 'board']) for (const [name, body] of Object.entries(BODIES)) { const r = makeRider({ sport, body, cm: 175, kg: 70 });
    for (const id of grabIds(sport === 'board')) for (const bone of [0, 1]) { if (bone && !grabInfo(sport === 'board', id).tw) continue; r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: 1, bone }); const miss = Math.max(...r.touch.gap) * 100; if (miss > 2) bad.push(`${sport} ${id} ${bone ? 'tweaked ' : ''}on ${name} misses by ${miss.toFixed(1)} cm`); const leg = Math.max(...r.touch.leg); if (leg > 1.08) bad.push(`${sport} ${id} on ${name} stretches a leg ${leg.toFixed(2)}`); } r.dispose(); }
  assert.deepEqual(bad, []);
});
test('the ride does not know about the body: same skis, same board', () => {
  for (const sport of ['ski', 'board']) { const a = makeRider({ sport, cm: 168, kg: 60 }), b = makeRider({ sport, cm: 168, kg: 60, body: all(10) }), c = makeRider({ sport, cm: 168, kg: 60, body: {} }); assert.equal(a.half, b.half); assert.equal(a.H, c.H); assert.ok(b.H > a.H); assert.deepEqual([b.o.cm, b.o.kg], [168, 60]); [a, b, c].forEach(r => r.dispose()); }
});
test('only real body settings are kept, friends see them, strangers never see height or build', () => {
  const body = { tall: 3, build: -2, legs: 11, arms: 'x', waist: 1.5, hips: -4, evil: 1 }, wear = { hat: 'pom', body }; assert.deepEqual(W.clean(wear).body, { tall: 3, build: -2, hips: -4 }); assert.equal(W.clean({ body: 4 }).body, undefined);
  assert.deepEqual(publicLook({ wear }).wear.body, { tall: 3, build: -2, hips: -4 }); assert.deepEqual(publicLook({ wear: { body: all(2) } }).wear.body, all(2));
  assert.deepEqual(publicProfile({ handle: 'a', data: JSON.stringify({ p: { wear } }) }).look.wear.body, { hips: -4 });
  for (const s of Object.values(W.SHAPES)) { const { name, ...b } = s; assert.deepEqual(W.clean({ body: b }).body, Object.fromEntries(W.PARTS.filter(k => k in b).map(k => [k, b[k]]))); }
});
