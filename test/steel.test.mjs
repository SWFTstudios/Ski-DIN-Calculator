// What the skis, legs and arms do on a rail, read from the pose the game draws: slides, pedals, hops round, K-feds and 50-50s.
import test from 'node:test'; import assert from 'node:assert/strict';
import { plainSlope } from '../public/course.js';
import { makeRider } from '../public/rider.js';
import { spawn, advance, pop, animateRide } from '../public/freeride.js';

const hill = (more) => plainSlope(9, [{ kind: 'rail', name: 'Rail', s: 30, x: 0, path: [[0, .5], [26, .5]], ...more }]);
// Rides one rail and keeps every pose from the hop onto it until the snow.
function ride({ rail, on = 0, level = 'beginner', act = () => {} } = {}) {
  const c = hill(rail), p = spawn(c, 14, 0), f = c.rails[0], out = [], r = makeRider({ sport: 'ski', cm: 175, kg: 74, poles: true, lite: true }), draw = r.pose; r.pose = x => { r.last = x; draw(x); };
  Object.assign(p, { v: 8.5, going: true, level }); let since = 0;
  for (let i = 0; i < 1200 && !p.done; i++) {
    if (p.rail) since += 1 / 120;
    p.move = p.rail ? Math.max(-1, Math.min(1, -p.tip * 2 - p.tipV * .5)) : p.surface === 'air' && !p.fromRail ? on : 0;
    if (p.surface === 'snow' && p.s < f.s && p.s > f.s + f.on - 2.4 && !p.popped_) { p.popped_ = true; pop(p, c); }
    act(p, c, since); advance(p, c, 1 / 120); if (p.foot || p.tumble) break;
    animateRide(p, r, c); if (p.rail || p.fromRail) out.push({ ...r.last, p: { ...p }, on: !!p.rail, since });
    if (since && p.surface === 'snow') break;
  }
  r.dispose(); return out;
}
const settled = o => o.filter(q => q.on && q.since > .4), deg = 180 / Math.PI;
const feet = q => [0, 1].map(i => .17 + q.steps[i].x);

test('Straight along a box the boots are together, both skis flat, and the arms are out and never match', () => {
  const o = settled(ride({ rail: { w: .6, box: true } })); assert.ok(o.length > 60, o.length);
  for (const q of o) { const [a, b] = feet(q); assert.ok(a + b < .17 && a + b > .09, a + b); assert.ok(Math.abs(q.steps[0].lift - q.steps[1].lift) < .02); assert.ok(q.crouch < .45, q.crouch); }
  const gap = o.map(q => q.hands[0].y - q.hands[1].y); assert.ok(Math.max(...gap) - Math.min(...gap) > .05);
});
test('A thin rail carries one ski, and the other rides lower beside it and tips by itself', () => {
  const o = settled(ride({ level: 'intermediate', act: p => { if (p.rail) p.move = Math.max(-1, Math.min(1, (.4 - p.tip) * 2.6 - p.tipV * .6)); } })), q = o.at(-1), stood = q.p.stood > 0 ? 0 : 1, loose = 1 - stood;
  assert.ok(Math.abs(feet(q)[stood]) < .03, feet(q)); assert.ok(feet(q)[loose] > .1); assert.ok(q.steps[loose].lift < q.steps[stood].lift - .02);
  const tips = o.map(x => x.steps[loose].pitch - x.steps[stood].pitch); assert.ok(Math.max(...tips) - Math.min(...tips) > .04);
});
test('Sideways the feet stand wide, and the skis are neither square to the rail nor parallel', () => {
  for (const on of [1, -1]) for (const q of settled(ride({ on }))) {
    const [a, b] = feet(q), yaw = [1, -1].map((s, i) => Math.abs(Math.sin(q.p.yaw)) > .9 ? 90 - Math.abs(s * q.steps[i].yaw) * deg : NaN);
    assert.ok(a + b > .42 && a + b < .7, a + b); for (const y of yaw) assert.ok(y > 45 && y < 80, y); assert.ok(Math.abs(yaw[0] - yaw[1]) > 10, yaw);
  }
});
test('Pedaling is the front ski: heel down one way, tip down the other, while the back ski stays put', () => {
  for (const on of [1, -1]) {
    const o = settled(ride({ on, act: (p, c, t) => { if (p.rail) p.move = Math.max(-1, Math.min(1, p.move + .8 * Math.sin(t * 9))); } }));
    const front = Math.sin(o[0].p.yaw) > 0 ? 1 : 0, swing = i => { const v = o.map(q => q.steps[i].pitch); return Math.max(...v) - Math.min(...v); };
    assert.ok(swing(front) > .35, swing(front)); assert.ok(swing(1 - front) < .12, swing(1 - front));
  }
});
const swap = (on, way, more = () => {}) => ride({ on, act: (p, c, t) => { if (p.rail && t > .4 && !p.did) { p.did = true; pop(p, c); } if (p.did && p.surface === 'air' && !p.did2) p.move = way; if (p.did && p.rail) p.did2 = true; more(p, c, t); } });
test('In a hop round the legs go long, the feet come together, and one foot lands before the other', () => {
  for (const on of [1, -1]) for (const way of [1, -1]) {
    const o = swap(on, way), air = o.filter(q => !q.on && Math.abs(q.p.turnDir) === 1), mid = air[air.length >> 1]; assert.ok(air.length > 30, air.length);
    assert.ok(mid.crouch < .2, mid.crouch); assert.ok(feet(mid)[0] + feet(mid)[1] < .2, feet(mid)); assert.ok(mid.up < -.08);
    const land = o.find((q, i) => q.on && i && !o[i - 1].on), front = Math.sin(land.p.yaw) > 0 ? 1 : 0;
    assert.ok(land.steps[front].lift > land.steps[1 - front].lift + .02, 'back foot first');
  }
});
test('Nothing on steel jumps from one frame to the next', () => {
  const o = swap(1, -1); let worst = 0;
  for (let i = 1; i < o.length; i++) for (const k of [0, 1]) for (const n of ['x', 'z', 'lift', 'yaw', 'pitch']) if (o[i].steps && o[i - 1].steps) worst = Math.max(worst, Math.abs(o[i].steps[k][n] - o[i - 1].steps[k][n]));
  assert.ok(worst < .1, worst);
});
test('A K-fed throws the arms the other way before it leaves: one high in front, one low behind', () => {
  const o = swap(1, -1, (p, c, t) => { if (p.did2 && p.rail && t > .8) { p.low = true; p.move = 1; } }), q = o.filter(q => q.on).at(-1);
  assert.ok(Math.abs(q.p.coil) > .6, q.p.coil); const front = q.p.coil > 0 ? 1 : 0; assert.ok(q.hands[front].y > q.hands[1 - front].y + .05, JSON.stringify(q.hands)); assert.ok(q.hands[front].z > q.hands[1 - front].z);
});
