// A straight air or a spin with no grab is a T: legs long, chest up against the horizon, arms out (docs/air-form.md). Checked on the drawn body.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V } from '../public/vendor/three-0.170.0.module.min.js';
import { moveById, rideMove } from '../public/movelist.js'; import { makePlayer } from '../public/replay.js'; import { animateRide, spawn } from '../public/freeride.js'; import { makeRider } from '../public/rider.js';
import { shapely, pulled } from '../public/form.js';
const D = 180 / Math.PI, UP = new V(0, 1, 0), bend = (a, b, c) => a.clone().sub(b).angleTo(c.clone().sub(b)) * D;
function film(id) {
  const m = moveById(id), { tape, course, length } = rideMove(m), p = spawn(course, 0, 0), board = m.sport === 'board', r = makeRider({ sport: m.sport, poles: !board }), play = makePlayer(tape), out = []; p.board = board;
  for (let t = 0; t < length; t += 1 / 60) { play(p, t, course); animateRide(p, r, course); r.root.updateMatrixWorld(true); const j = r.bones15().map(a => new V(...a)), mid = (a, b) => a.clone().lerp(b, .5), hip = mid(j[0], j[1]), neck = mid(j[2], j[3]);
    out.push({ t, air: p.surface === 'air', since: p.airTime, left: p.left, turned: Math.abs(p.yaw - p.startYaw) * D, off: neck.clone().sub(hip).angleTo(UP) * D, knee: Math.min(bend(j[0], j[9], j[11]), bend(j[1], j[10], j[12])), low: [0, 1].map(i => j[2 + i].y - j[7 + i].y), span: j[7].distanceTo(j[8]), hands: [j[7], j[8]], feet: j[11].distanceTo(j[12]), head: j[4], neck }); }
  r.dispose(); return out;
}
const held = f => f.filter(q => q.air && q.since > .6 && q.left > .7);
for (const id of ['pop', 'spin-180', 'spin-360', 'spin-back-360']) test('A T in the air: ' + id, () => {
  const all = held(film(id)); assert.ok(all.length > 30);
  for (const q of all) { const at = ' at ' + q.t.toFixed(2);
    assert.ok(q.off < 24, 'chest up ' + q.off.toFixed() + at); assert.ok(q.knee > 138, 'legs long ' + q.knee.toFixed() + at); assert.ok(q.span > 1.15, 'arms open ' + q.span.toFixed(2) + at);
    assert.ok(q.low.every(y => y > -.12 && y < .3), 'arms near shoulder height ' + q.low.map(y => y.toFixed(2)) + at); assert.ok(q.feet < .36, 'legs together ' + q.feet.toFixed(2) + at); }
});
for (const id of ['b-pop', 'b-spin-360', 'b-spin-back-360']) test('On a board the same upper body over softer knees: ' + id, () => {
  for (const q of held(film(id))) { const at = ' at ' + q.t.toFixed(2); assert.ok(q.off < 30, 'chest up ' + q.off.toFixed() + at); assert.ok(q.knee > 112 && q.knee < 150, 'knees soft ' + q.knee.toFixed() + at); assert.ok(q.span > 1.1, 'arms open' + at); }
});
test('The knees bend and the arms come down before the snow', () => { const f = film('spin-360'), up = held(f), last = f.filter(q => q.air).at(-1); assert.ok(Math.min(...last.low) > Math.max(...up.map(q => Math.min(...q.low))), 'hands lower at the snow'); });
test('A 360 keeps its arms open, a fast 1080 pulls them in and opens again', () => {
  const p = (spin, turned) => pulled({ spin, yaw: turned, startYaw: 0 }); assert.equal(p(9, 3), 0); assert.ok(p(9, 9) > .9); assert.equal(p(4, 9), 0); assert.ok(Math.min(...held(film('spin-1080')).map(q => q.span)) < 1.1);
});
test('A library spin comes round with the flight, not in the first half of it', () => { const f = film('spin-360').filter(q => q.air), total = f.at(-1).since, done = f.find(q => q.turned > 330); assert.ok(done.since / total > .5, (done.since / total).toFixed(2)); assert.ok(f.at(-1).turned > 340); });
test('Flips, rails, the halfpipe, falls and small hops keep their own shapes', () => {
  const p = { surface: 'air', airTime: 1, left: 1, pitch: 0, flip: 0, down: 0 }; assert.equal(shapely(p), 1);
  for (const o of [{ pitch: 1.2 }, { flip: 5 }, { rail: {} }, { pipe: {} }, { wall: .5 }, { fromRail: {} }, { down: 1 }, { surface: 'snow' }, { airTime: .2, left: .2 }]) assert.equal(shapely({ ...p, ...o }), 0, JSON.stringify(o));
});
test('Skiing along you stand tall, not folded over', () => { const f = film('cruise'), lean = f.slice(30).map(q => q.off); assert.ok(Math.max(...lean) < 42, Math.max(...lean).toFixed()); });
