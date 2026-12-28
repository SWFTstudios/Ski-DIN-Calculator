// A snowboarder on a rail: locking in, the seesaw, the slides on one end, the one-two to the next rail, and shoulders that look where you go.
import test from 'node:test'; import assert from 'node:assert/strict';
import { moveById, rideMove } from '../public/movelist.js';
import { makePlayer } from '../public/replay.js';
import { makeRider } from '../public/rider.js';
import { spawn, animateRide } from '../public/freeride.js';
import { Vector3 } from '../public/vendor/three-0.170.0.module.min.js';
import { deckPose } from '../public/steel.js';

// Played back from the tape, so it also shows that replays and friends see the same thing.
const seen = {};
function poses(id) {
  if (seen[id]) return seen[id];
  const { tape, course, length } = rideMove(moveById(id)), p = spawn(course, 0, 0), r = makeRider({ sport: 'board', lite: true }), play = makePlayer(tape), out = [], draw = r.pose; r.pose = x => { r.last = x; draw(x); };
  for (let t = 0; t < length; t += 1 / 120) { play(p, t, course); animateRide(p, r, course); const q = r.last; out.push({ t, p: { ...p }, pitch: q.pitch[0], crouch: q.crouch, hipX: q.hipX, twist: q.twist, hands: q.hands }); }
  r.dispose(); return seen[id] = out;
}
const first = o => o.findIndex(q => q.p.rail);
for (const id of ['b-boardslide', 'b-boardslide-front', 'b-lipslide', 'b-lipslide-back']) test(`${id}: long legs onto it, a deep sink within half a second, and most of the way back up`, () => {
  const o = poses(id), i = first(o), at = s => o[i + Math.round(s * 120)].crouch, low = Math.max(...o.slice(i, i + 72).map(q => q.crouch)), when = o.slice(i, i + 72).findIndex(q => q.crouch === low) / 120;
  assert.ok(low > at(0) + .2, `${at(0)} to ${low}`); assert.ok(when > .15 && when < .5, when); assert.ok(at(1) < low - .15, 'up again');
});
test('The weight rocks from boot to boot on its own, and further when you work the stick', () => {
  const swing = id => { const o = poses(id), i = first(o), q = o.slice(i + 96, i + 200).filter(q => q.p.rail).map(q => q.p.seesaw); return [Math.max(...q), Math.min(...q)]; };
  const [up, down] = swing('b-boardslide'), [more, less] = swing('b-seesaw'); assert.ok(up > .25 && down < -.25, [up, down]); assert.ok(more - less > up - down + .2, [more, less]);
  for (const q of poses('b-seesaw').filter(q => q.p.rail && Math.abs(q.p.seesaw) > .5)) { assert.equal(Math.sign(q.pitch), Math.sign(q.p.seesaw), 'the heavy end is down'); assert.ok(q.hands[q.p.seesaw > 0 ? 1 : 0].y > q.hands[q.p.seesaw > 0 ? 0 : 1].y - .12); }
});
test('A blunt slide and a tailslide have the nose up, a noseslide the tail, all well off the level', () => {
  for (const [id, way] of [['b-blunt', -1], ['b-tailslide', -1], ['b-noseslide', 1]]) { const q = poses(id).filter(q => q.p.rail && Math.abs(q.p.press) > .9); assert.ok(q.length > 60, id); for (const { p, pitch } of q) { assert.equal(Math.sign(p.press), way); assert.ok(pitch * way > -.1, `${id} ${pitch}`); } }
});
test('With your back to the end of the rail the shoulders come round to look, with your chest to it they stay', () => {
  const mid = id => { const o = poses(id), q = o.slice(first(o) + 60, first(o) + 160); return q.reduce((n, { p }) => n + p.shoulders, 0) / q.length; };
  assert.ok(mid('b-boardslide-front') > .3, mid('b-boardslide-front')); assert.ok(Math.abs(mid('b-boardslide')) < .2, mid('b-boardslide'));
});
test('To the next rail it is a one, two: the near end up first, and down first', () => {
  const air = poses('b-transfer').filter(q => q.p.cross && q.p.surface === 'air'); // to the left, on the front boot's side
  assert.ok(air.find(q => q.p.crossK > .2).pitch < -.12); assert.ok(air.find(q => q.p.crossK > .75).pitch > .1);
});
test('No jumps from one moment to the next', () => {
  for (const id of ['b-boardslide', 'b-boardslide-front', 'b-lipslide', 'b-lipslide-back', 'b-seesaw', 'b-blunt', 'b-noseslide', 'b-tailslide', 'b-transfer', 'b-transfer-straight', 'b-270-out', 'b-270-out-back', 'b-fifty', 'b-270-on', 'b-270-on-right', 'b-180-on', 'b-indy-on']) {
    const o = poses(id); for (let i = 1; i < o.length; i++) for (const k of ['pitch', 'crouch', 'hipX']) assert.ok(Math.abs(o[i][k] - o[i - 1][k]) < .1, `${id} ${k} at ${o[i].t.toFixed(2)}: ${o[i - 1][k]} to ${o[i][k]}`);
  }
});
test('Three quarters of a turn onto the rail both ways, and a grab let go before the steel', () => {
  for (const [id, way] of [['b-270-on', 1], ['b-270-on-right', -1]]) { const o = poses(id), i = first(o); assert.ok(Math.abs(o[i].p.yaw - way * 1.5 * Math.PI) < .15, `${id} ${o[i].p.yaw}`); }
  const o = poses('b-indy-on'), i = first(o); assert.ok(o.some(q => q.p.surface === 'air' && q.p.holds.indy > .9)); assert.ok(!(o[i].p.holds.indy > .1), 'hand off before landing');
});
test('A goofy rider does the same, mirrored', () => {
  const ride = goofy => { const p = { ...spawn(rideMove(moveById('b-seesaw')).course, 0, 0), board: true, rail: { w: .08 }, goofy, decked: 1, seesaw: goofy ? -.5 : .5, cross: 0 }, pose = { pitch: [0, 0], hipX: 0, tilt: 0, twist: 0, crouch: .4, lean: 0 }; deckPose(p, pose, goofy ? -1 : 1, 0, goofy ? -1 : 1); return pose; };
  const a = ride(false), b = ride(true); assert.ok(Math.abs(a.pitch[0] - b.pitch[0]) < 1e-9); for (const k of ['hipX', 'tilt', 'twist']) assert.ok(Math.abs(a[k] + b[k]) < 1e-9, k); assert.ok(Math.abs(a.crouch - b.crouch) < 1e-9);
});

/* The bend. Heights along the middle of the board over the steel, and how steep it is, from the loaded end (0) to the free one. */
function bent(id, { goofy = false, give } = {}) {
  const { tape, course } = rideMove(moveById(id)), p = spawn(course, 0, 0), r = makeRider({ sport: 'board', lite: true, goofy }), play = makePlayer(tape), v = new Vector3(); let pose, was = r.pose; r.pose = x => { pose = x; was(x); }; const out = [];
  for (let t = 1; t < 2.8; t += 1 / 60) {
    play(p, t, course); if (goofy) p.goofy = true; p.give = give; animateRide(p, r, course); if (!p.rail || Math.abs(p.press) < .95) continue;
    r.root.updateWorldMatrix(true, true); const m = r.deck.children[0], a = m.geometry.attributes.position, L = Math.sign(p.press); let low = 9; const soles = [];
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (Math.abs(v.x - p.rail.x) < p.rail.w / 2 + .02) low = Math.min(low, v.y - course.railY(p.rail, v.z)); }
    const slope = (from, to) => { const at = z => { let b = 9, y = 0, x = 0; for (let i = 0; i < a.count; i++) { const d = Math.abs(a.getZ(i) - z); if (d < b) { b = d; y = a.getY(i); x = a.getZ(i); } } return [x, y]; }, [x0, y0] = at(from * -L), [x1, y1] = at(to * -L); return Math.atan2(y1 - y0, Math.abs(x1 - x0)); };
    out.push({ t, low, arc: pose.arc, flat: slope(-.45, -.25), up: slope(.35, .5) });
  }
  r.dispose(); return out;
}
for (const id of ['b-blunt', 'b-noseblunt', 'b-tailslide', 'b-noseslide', 'b-rail-tail', 'b-rail-nose']) test(`${id}: flat on the steel under the loaded boot, then one curve up to the free end`, () => {
  const o = bent(id); assert.ok(o.length > 20, `${o.length}`);
  for (const q of o) { assert.ok(q.low > -.02 && q.low < .03, `rests on it: ${q.low} at ${q.t}`); assert.ok(Math.abs(q.flat) < .12, `flat ${q.flat}`); assert.ok(q.up > .25 && q.up < .85, `up ${q.up}`); }
});
test('A soft board bends more and a stiff one less, and both stay on the steel', () => {
  const mean = give => { const o = bent('b-blunt', { give: { nose: give, tail: give, mid: give } }); for (const q of o) assert.ok(q.low > -.02 && q.low < .03, `${give}: ${q.low}`); return o.reduce((s, q) => s + q.up, 0) / o.length; };
  const soft = mean(1.4), plain = mean(1), stiff = mean(.7); assert.ok(soft > plain + .1 && plain > stiff + .1, [soft, plain, stiff].join());
});
test('A goofy rider bends the board the same way, seen in a mirror', () => {
  const one = bent('b-rail-nose'), two = bent('b-rail-nose', { goofy: true }); assert.ok(two.length > 20);
  for (const [i, q] of two.entries()) { assert.ok(q.low > -.02 && q.low < .03, `${q.low}`); assert.ok(Math.abs(q.up - one[i].up) < .02, `${q.up} ${one[i].up}`); }
});
test('Feet set back on a stiff or long board: it still rests on the steel and bends', () => {
  const { tape, course } = rideMove(moveById('b-noseslide')), v = new Vector3();
  for (const goofy of [false, true]) {
    const p = spawn(course, 0, 0), r = makeRider({ sport: 'board', lite: true, goofy, boardLen: 164, ride: { shape: 'tapered', len: 164, setback: 6, stance: 56, stiff: 9 } }), play = makePlayer(tape); let n = 0;
    for (let t = 1; t < 2.8; t += 1 / 60) { play(p, t, course); p.goofy = goofy; animateRide(p, r, course); if (!p.rail || Math.abs(p.press) < .95) continue; r.root.updateWorldMatrix(true, true); const m = r.deck.children[0], a = m.geometry.attributes.position; let low = 9; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld); if (Math.abs(v.x - p.rail.x) < p.rail.w / 2 + .02) low = Math.min(low, v.y - course.railY(p.rail, v.z)); } n++; assert.ok(low > -.02 && low < .035, `${goofy} ${low}`); }
    assert.ok(n > 20); r.dispose();
  }
});
