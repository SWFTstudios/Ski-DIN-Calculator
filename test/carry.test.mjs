import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import { makeRider } from '../public/rider.js';
import { spawn, advance, animateRide, wield } from '../public/freeride.js';
import { plainSlope } from '../public/course.js';
import { BOX, makeProd } from '../public/carry.js';
import '../public/selfie.js'; import '../public/cell.js';
globalThis.SELFIE ??= (await import('../public/selfie.js')).default; globalThis.CELL ??= (await import('../public/cell.js')).default;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
/* A real ride down a plain slope, drawn 60 times a second. `each` sees every picture after the first second. */
function ride({ deg = 8, v = 9, weave = 0, gas = 0, time = 4, look = {}, cam = null }, each) {
  const c = plainSlope(deg), p = spawn(c, 40, 0), r = makeRider({ sport: 'ski', poles: true, ...look }), snow = (x, z) => c.height(z, x - c.centre(z)), dt = 1 / 60; p.board = look.sport === 'board'; p.v = v; p.boom = !!r.boom; p.goofy = !!look.goofy; if (cam) wield(p, cam);
  for (let t = 0; t < time; t += dt) { p.gas = gas; p.move = weave ? Math.sin(t * weave) * .9 : 0; advance(p, c, dt, p.board, !!r.poles.length); animateRide(p, r, c); r.root.updateMatrixWorld(true); r.cloth(dt, { wind: V(), snow }); if (cam) r.stick(dt, snow); r.root.updateMatrixWorld(true); if (t > 1) each(r, snow, p, t); }
}
const ends = (r, m) => { const l = r.H * .33; return { tip: V(0, l, 0).applyMatrix4(m.matrixWorld), top: V(0, -l, 0).applyMatrix4(m.matrixWorld) }; };
test('Pole tips touch the snow and never sink into it, straight, turning and tucked', () => {
  for (const [name, o, least] of [['straight', {}, 150], ['turning', { weave: 2 }, 25], ['tucked', { deg: 14, v: 14, gas: 1 }, 60]]) { let touch = 0;
    ride(o, (r, snow) => r.poles.forEach(m => { const { tip } = ends(r, m), up = tip.y - snow(tip.x, tip.z); assert.ok(up > -.03, `${name}: ${(up * 100).toFixed(1)} cm under`); if (up < .02) touch++; })); assert.ok(touch > least, `${name}: touched ${touch} times`); }
});
test('A planted tip stays where it went in while the rider goes by', () => {
  const t = makeProd(), flat = () => 0, tip = V(), ahead = V(0, 0, 1), out = V(1, 0, 0); let pin = null, n = 0;
  for (let i = 0; i < 40; i++) { const fist = V(0, 1, i / 60 * 5); t.settle(fist, tip.set(0, .1, fist.z - .5), 1.2, 1 / 60, flat, { plant: 1, ahead, out }); if (!t.pinned) continue; assert.ok(Math.abs(tip.distanceTo(fist) - 1.2) < 2e-3); pin ||= tip.clone(); n++; assert.ok(tip.distanceTo(pin) < .22, 'slid ' + tip.distanceTo(pin)); }
  assert.ok(n > 8, 'planted for ' + n);
});
test('Two poles in one hand are two poles, both in the fist and out of the snow', () => {
  for (const o of [{ look: { selfie: { on: true } }, cam: { on: true, hold: 'front', hand: 1, len: 1.2 } }, { look: { selfie: { on: true } }, cam: { on: true, hold: 'side', hand: -1, len: 1.2 }, weave: 2 }, { look: { extras: ['boombox'] }, weave: 2 }]) {
    const by = o.cam ? o.cam.hand : 1; ride(o, (r, snow) => { const [a, b] = r.poles.map(m => ends(r, m)), hand = r.hands[by > 0 ? 1 : 0].getWorldPosition(V());
      assert.ok(a.tip.distanceTo(b.tip) > .035, 'one on top of the other ' + a.tip.distanceTo(b.tip)); assert.ok(a.top.distanceTo(b.top) < .08, 'the grips came apart ' + a.top.distanceTo(b.top) + ' ' + a.tip.distanceTo(b.tip) + JSON.stringify(o.cam || 0));
      for (const e of [a, b]) { assert.ok(e.top.distanceTo(hand) < .2, 'not in the hand'); assert.ok(e.tip.y - snow(e.tip.x, e.tip.z) > -.04, 'under the snow'); } }); }
});
test('The boombox hangs from its fist, hits the leg, and goes into neither leg nor snow', () => {
  for (const look of [{ sport: 'ski' }, { sport: 'board', poles: false }, { sport: 'board', poles: false, goofy: true }]) { let hits = 0, most = 0, deep = 0, n = 0;
    ride({ weave: 1.8, time: 6, look: { ...look, extras: ['boombox'] } }, (r, snow) => { const g = r.boom.group, i = r.boom.by > 0 ? 0 : 1, handle = V(0, BOX.y + BOX.bar, 0).applyMatrix4(g.matrixWorld); n++;
      assert.ok(handle.distanceTo(r.hands[i].getWorldPosition(V())) < .16, 'let go of the handle'); if (r.boom.knock > .3) hits++;
      const up = V(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).y; most = Math.max(most, Math.acos(Math.min(1, up)));
      for (const x of [1, -1]) for (const z of [1, -1]) { const c = V(x * BOX.x, -BOX.y, z * BOX.z).applyMatrix4(g.matrixWorld); assert.ok(c.y - snow(c.x, c.z) > -.05, look.sport + ' in the snow ' + (c.y - snow(c.x, c.z))); }
      const J = r.bones15(), box = new THREE.Box3(V(-BOX.x, -BOX.y, -BOX.z), V(BOX.x, BOX.y, BOX.z)); for (const [a, b] of [[0, 9], [1, 10], [9, 11], [10, 12]]) for (let k = .3; k < .9; k += .1) { const at = g.worldToLocal(V(...J[a]).lerp(V(...J[b]), k)); deep = Math.max(deep, .035 - box.distanceToPoint(at)); }
    });
    assert.ok(hits > 5, 'never hit the leg'); assert.ok(deep < .03, `${look.sport}: ${(deep * 100).toFixed(1)} cm into the leg`); assert.ok(most > .2 && most < 1.5, 'swings ' + most); }
});
test('On the shoulder it stays clear of the head', () => ride({ weave: 2, look: { extras: ['boombox'], boom: 'high' } }, r => { const head = r.boom.group.worldToLocal(r.head.localToWorld(V(0, .06 * r.H, 0))), gap = Math.max(Math.abs(head.x) - BOX.x, Math.abs(head.y) - BOX.y, Math.abs(head.z) - BOX.z); assert.ok(gap > .05, 'in the head ' + gap); }));
