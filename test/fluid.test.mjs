import test from 'node:test';
import assert from 'node:assert/strict';
import { follow, fluid, glide, through, melt } from '../public/fluid.js';
import { check } from '../tools/solid/measure.mjs';
import { MOVES } from '../public/movelist.js';
import { arm, DRIVE } from '../public/poling.js';
const dt = 1 / 60;
test('a limb starts slowly, flies, and settles without going past', () => {
  const s = { on: 0 }; follow(s, 0, 24, dt); const x = [0]; for (let i = 0; i < 60; i++) x.push(follow(s, 1, 24, dt)); const v = x.slice(1).map((n, i) => n - x[i]), top = v.indexOf(Math.max(...v));
  assert.ok(top > 1, 'quickest later, not at once'); assert.ok(v[0] < v[top] * .4); assert.ok(x.every(n => n <= 1.0001)); assert.ok(x[18] > .95, 'still quick');
  assert.ok(glide(.05) < .01 && glide(.95) > .99 && Math.abs(glide(.5) - .5) < 1e-9); for (const t of [0, .2, .5, .9, 1]) assert.ok(Math.abs(through(t * t * (3 - 2 * t)) - t) < 1e-9);
});
test('a still is exact, and drawing it twice changes nothing', () => {
  const kept = {}; let p = fluid({ crouch: .3, twist: 0 }, kept, 0); assert.equal(p.crouch, .3); p = fluid({ crouch: .9, twist: 1 }, kept, 0); assert.equal(p.crouch, .9);
  p = fluid({ crouch: .1, twist: 1 }, kept, dt); assert.ok(p.crouch > .8); const again = fluid({ crouch: .1, twist: 1 }, kept, 0); assert.ok(Math.abs(again.crouch - p.crouch) < 1e-9);
});
test('hands on steel fade in and out', () => {
  const kept = {}, hands = [1, -1].map(() => ({ x: .3, y: .2, z: 0, w: 1 })); fluid({}, kept, dt); fluid({ crouch: 0 }, kept, dt); let p = fluid({ crouch: 0, hands }, kept, dt); assert.ok(p.hands[0].w < .2); for (let i = 0; i < 40; i++) p = fluid({ crouch: 0, hands }, kept, dt); assert.ok(p.hands[0].w > .99);
  p = fluid({ crouch: 0 }, kept, dt); assert.ok(p.hands[0].w > .8 && p.hands[0].x === .3); for (let i = 0; i < 60; i++) p = fluid({ crouch: 0 }, kept, dt); assert.equal(p.hands, undefined);
});
test('a leap melts away, and smooth moves are left alone', () => {
  const m = melt(75, .5); let x = 0, last = 0, most = 0; for (let i = 0; i < 60; i++) { x += .01; const o = m.follow(x, 0, 0, dt, true)[0]; if (i > 2) assert.ok(Math.abs(o) < 1e-9); }
  last = x; for (let i = 0; i < 60; i++) { const at = x + .3 + m.follow(x + .3, 0, 0, dt, true)[0]; most = Math.max(most, Math.abs(at - last)); last = at; } assert.ok(most < .13, most); assert.ok(Math.abs(last - x - .3) < .001);
});
test('the poles never throw the hands back for a moment as they go in', () => {
  const at = u => arm(u, -99, 3, 1, -.03); const end = arm(.999, -99, 3, 1, -.03), go = at(.002); assert.ok(Math.hypot(end.y - go.y, end.z - go.z) < .08); assert.ok(at(DRIVE * .99).z < 0);
});
// Seen from the hips, in body heights: how fast each joint flies, and how hard it is pushed. A real hand reaching for a grab does 3 to 5 heights a second.
for (const [id, fast, hard] of [['grab-mute', 5.6, 165], ['b-grab-method', 4.2, 125], ['spin-540', 3.6, 100], ['front-swap', 4.2, 125], ['b-stomp', 2.4, 80]]) test(id + ' flows', async () => {
  const F = [], N = ['neck', 'left hand', 'right hand', 'left knee', 'right knee', 'left foot', 'right foot'];
  await check(MOVES.find(m => m.id === id), {}, (t, c, r) => { const j = r.joints(), g = v => v.clone().sub(j.hip).divideScalar(r.H); F.push([t, [g(j.neck), ...j.hands.map(g), ...j.knees.map(g), ...j.feet.map(g)]]); });
  for (let i = 3; i < F.length; i++) N.forEach((n, k) => { const v = F[i][1][k].clone().sub(F[i - 1][1][k]).multiplyScalar(60), was = F[i - 1][1][k].clone().sub(F[i - 2][1][k]).multiplyScalar(60), a = v.distanceTo(was) * 60;
    assert.ok(v.length() < fast, `${n} at ${F[i][0].toFixed(2)} s: ${v.length().toFixed(1)}`); assert.ok(a < hard, `${n} jerks at ${F[i][0].toFixed(2)} s: ${a.toFixed(0)}`); });
});
