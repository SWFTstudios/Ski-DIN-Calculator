// Whatever body someone picks, the clothes stay whole, the hands still reach, the skis and the ride stay the same.
import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module'; import fs from 'node:fs';
import { makeRider, grabIds, grabInfo } from '../public/rider.js'; import { unpack, SHAPES } from '../public/tailor.js'; import { figure, bonesOf, LIMITS } from '../public/shape.js'; import { cutBody, limbsOf } from '../public/anatomy.js'; import { publicLook, publicProfile } from '../src/api.js';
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
const load = n => { const b = fs.readFileSync(new URL(`../public/cloth/${n}.cloth`, import.meta.url)); unpack(n, b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
test('the skeleton is a human one, and no knee or elbow folds or bends back further than a real one', () => {
  const [L] = bonesOf(figure(180, 75), {}), of = k => L[k] / 1.8; // measured parts of body height, de Leva 1996
  for (const [k, v] of Object.entries({ thigh: .2425, shin: .249, up: .162, fore: .154 })) assert.ok(Math.abs(of(k) - v) < .004, k);
  const bad = [], bend = (a, b, c) => b.clone().sub(a).angleTo(c.clone().sub(b)) * 180 / Math.PI;
  for (const sport of ['ski', 'board']) for (const body of [undefined, all(-10), all(10), W.SHAPES.lanky, W.SHAPES.compact]) { const r = makeRider({ sport, body, cm: 175, kg: 70 }), look = name => { const j = r.joints(); for (const i of [0, 1]) { const k = bend(j.hips[i], j.knees[i], j.feet[i]), e = bend(j.shoulders[i], j.elbows[i], j.hands[i]); if (k > LIMITS.knee || e > LIMITS.elbow) bad.push(`${sport} ${name} knee ${k.toFixed(0)} elbow ${e.toFixed(0)}`); } };
    for (const crouch of [0, .5, 1, 1.1]) for (const float of [0, 1]) for (const arms of [0, .5, 1]) { r.pose({ crouch, float, arms }); look('crouch ' + crouch); }
    for (const id of grabIds(sport === 'board')) for (const w of [.25, .5, .75, 1]) for (const bone of [0, 1]) { r.pose({ holds: { [id]: w }, float: 1, crouch: .5, tweak: 1, bone }); look(id); } r.dispose(); }
  assert.deepEqual(bad, []);
});
test('there is always a base layer on the body: only arms, neck and the backs of the wrists are bare', () => {
  load('body'); for (const lite of [false, true]) { const at = cutBody(1.75, 1, {}, lite).attributes; let bare = 0;
    for (let i = 0; i < at.position.count; i++) { if (at.wear.getY(i) <= 0) continue; bare++; const far = at.wear.getX(i), y = at.position.getY(i) / 1.75; assert.ok(far > .5 && far < 2.5 || y > .28 && Math.abs(at.position.getX(i)) < .12, `bare skin at ${far.toFixed(2)} ${y.toFixed(2)}`); } assert.ok(bare > 100); }
});
test('the body follows every setting, stays whole, and wears nothing out: arms show only under a T-shirt', () => {
  for (const n of ['body', ...SHAPES]) load(n); const flesh = r => { let f; r.root.traverse(m => { if (m.isSkinnedMesh && m.material.customProgramCacheKey?.() === 'body') f = m; }); return f; }, wide = (r, a, b) => { const p = flesh(r).geometry.attributes.position; let w = 0; for (let i = 0; i < p.count; i++) if (p.getY(i) > a * r.H && p.getY(i) < b * r.H && Math.abs(p.getX(i)) < .15 * r.H) w = Math.max(w, p.getZ(i) - 0); return w / r.H; };
  const o = { ...W.kit('night'), cm: 175, kg: 70, base: true }, rows = [all(-10), {}, all(10)].map(body => { const r = makeRider({ ...o, body: { tall: 0, ...body } }); for (const k of ['position', 'normal']) for (const v of flesh(r).geometry.attributes[k].array) assert.ok(Number.isFinite(v)); return wide(r, .05, .12); }); assert.ok(rows[0] < rows[1] && rows[1] < rows[2], rows.join());
  const arms = kit => { const g = flesh(makeRider(kit)).geometry, w = g.attributes.wear; return g.index.array.some(i => w.getX(i) > .9 && w.getX(i) < 1.3); }; assert.ok(!arms(W.kit('night'))); assert.ok(arms(W.dress({ ...W.kit('night'), ...W.clean({ ktop: 'ess-tee.0' }) })));
  const f = figure(175, 70, { waist: 10 }), g = figure(175, 70), belly = x => limbsOf(x, bonesOf(x, {})[0]).find(l => l.bone === 10).ra[1]; assert.ok(belly(f) > belly(g) * 1.1);
});
