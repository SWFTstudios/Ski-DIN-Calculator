// 50-50s on a thin rail, on skis: one ski on and one hanging, both like a roof when you are dead level, and the two ways across to the next rail.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moveById, rideMove } from '../public/movelist.js';
import { makePlayer } from '../public/replay.js';
import { makeRider } from '../public/rider.js';
import { spawn, animateRide } from '../public/freeride.js';

// Every pose of a clip, played back the way the library and replays do, so it also shows that the new numbers are recorded.
function poses(id) {
  const m = moveById(id), { tape, course, length } = rideMove(m), p = spawn(course, 0, 0), r = makeRider({ sport: 'ski', lite: true }), play = makePlayer(tape), out = [], draw = r.pose; r.pose = x => { r.last = x; draw(x); };
  for (let t = 0; t < length; t += 1 / 120) { play(p, t, course); animateRide(p, r, course); const q = r.last; if (q.steps) out.push({ t, p: { ...p }, x: [0, 1].map(i => (i ? -1 : 1) * (.112 + .058 * (q.wide + .12 * (q.back || 0)) + q.steps[i].x)), steps: q.steps.map(s => ({ ...s })) }); }
  r.dispose(); return out;
}
test('Leaning a little, one ski is on the rail and the other one hangs well beside and below it', () => {
  const o = poses('rail-straight').filter(q => q.p.rail && q.p.tip > .25 && q.p.pair < .01 && Math.abs(q.p.stood) > .99 && !q.p.low); assert.ok(o.length > 60, o.length);
  for (const q of o) { const on = q.p.stood > 0 ? 0 : 1; assert.ok(Math.abs(q.x[on]) < .03, q.x); assert.ok(Math.abs(q.x[1 - on]) > .15, q.x); assert.ok(q.steps[1 - on].lift < q.steps[on].lift - .08); }
});
test('Dead level, both skis are on: together, at about 45 degrees, the right one a little higher', () => {
  const o = poses('rail-perfect').filter(q => q.p.rail && q.p.pair > .98); assert.ok(o.length > 120, o.length);
  for (const q of o) { assert.ok(q.x[0] < .06 && q.x[1] > -.06 && q.x[0] > 0 && q.x[1] < 0, q.x); for (const s of q.steps) assert.ok(s.edge < -.65 && s.edge > -.85, s.edge); assert.ok(q.steps[1].lift > q.steps[0].lift); }
});
for (const [id, side, two] of [['transfer-straight', 1, 0], ['transfer-straight-right', -1, 0], ['transfer-both', 1, 1], ['transfer-both-right', -1, 1]]) test(`${id}: the leading leg reaches, the other one leaves last, and the leading foot lands`, () => {
  const o = poses(id), air = o.filter(q => q.p.cross && q.p.surface === 'air'), first = side > 0 ? 0 : 1, from = o.indexOf(air[0]), before = o[from - 1].p, at = k => air.find(q => q.p.crossK >= k); assert.ok(air.length > 25, air.length);
  if (two) assert.ok(before.pair > .9, 'off both skis'); else assert.ok(before.pair < .1 && before.stood * side < -.95, 'off the far foot, with the near one free');
  if (!two) assert.ok(o.slice(0, from).some(q => q.p.stood * side > .95), 'it changed feet for it');
  assert.ok(at(.5).x[first] * side > .3, 'reaching'); assert.ok(at(.12).x[1 - first] * side < -.1, 'still pushing');
  // One, two: the first foot is up while the second still pushes, and on the new rail it is down while the second is still coming.
  const low = q => q.steps[first].lift - q.steps[1 - first].lift; assert.ok(low(at(.2)) > .12, 'one, then two'); assert.ok(low(o.slice(from).find(q => q.p.rail)) < -.08, 'and one, two again on landing');
  const down = o.slice(from).find(q => q.p.rail && !q.p.cross && q.p.slim > .9); assert.ok(down.p.stood * side > .95); assert.ok(Math.abs(down.x[first]) < .04, down.x); assert.ok(down.x[1 - first] * side < -.12, 'the other one hangs on the near side');
  let worst = 0; for (let i = 1; i < o.length; i++) for (const k of [0, 1]) for (const n of ['x', 'z', 'lift', 'yaw', 'pitch']) worst = Math.max(worst, Math.abs(o[i].steps[k][n] - o[i - 1].steps[k][n]));
  assert.ok(worst < .1, 'no jumps ' + worst);
});
