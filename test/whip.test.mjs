// Flips: a push is one long, laid-out flip that takes the whole jump, and only a flick or a second push makes more of them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, loadPad, release, trickName } from '../public/freeride.js'; import { plainSlope } from '../public/course.js'; import keys from '../public/keys.js';
const jump = (h, table) => ({ kind: 'jump', name: 'J', s: 120, x: 0, h, angle: 28, table, land: 34, width: 7, step: 14 });
const PARK = { flat: [plainSlope(5), 9], mid: [plainSlope(12, [jump(2.4, 10)]), 13], big: [plainSlope(14, [jump(4.2, 20)]), 17] };
// `stick(t)` is how far it is pushed, `t` seconds after the lip. `tap(t)` is whether S is down.
function fly(where, more, stick, tap) {
  const [c, v] = PARK[where], p = Object.assign(spawn(c, where === 'flat' ? 60 : 100, 0), { own: true, free: true, going: true, level: 'beginner', v, ...more }), k = tap && keys.makeKeys({ drive: (x, y) => { p.move = x; p.gas = y; }, load() {}, release() {}, look() {} });
  p.grade = c.pitch(p.s); p.vy = v * p.grade / Math.hypot(1, p.grade); loadPad(p, 0, 0, c); let up = false, air = 0, over = 0, fast = 0, long = 0, n = 0;
  for (let i = 0; i < 900; i++) {
    if (!up && (where === 'flat' ? i > 40 : p.popNow)) { release(p, c); up = true; }
    const t = p.surface === 'air' ? p.airTime : -(p.lipIn ?? 9);
    if (k) { if (tap(t)) k.press('KeyS'); else k.lift('KeyS'); k.step(1 / 60, p); } else p.gas = stick(t);
    advance(p, c, 1 / 60, p.board);
    if (p.surface === 'air' && up) { air = p.airTime; over = p.pitch / (2 * Math.PI); fast = Math.max(fast, Math.abs(p.flip)); long += p.layout; n++; } else if (air > .15) break;
  }
  return { over, fast, long: long / n, air, falls: p.stats.falls, msg: p.msg };
}
const out = (secs, way = -1) => t => t < .08 ? 0 : way * Math.min(1, (t - .08) / secs), hold = way => t => t > -.4 ? way : 0;
const riders = [['skis', {}], ['a board', { board: true }], ['skis, guided', { free: false }], ['a board, guided', { free: false, board: true }], ['split screen', { own: false, steered: true, free: false }], ['skis, no help', { level: 'advanced' }]];
for (const [name, more] of riders) test('A push, a hold and a key are one laid-out flip that takes the jump: ' + name, () => {
  for (const where of ['mid', 'big']) for (const way of [-1, 1]) for (const [how, f] of [['hold', fly(where, more, hold(way))], ['push', fly(where, more, out(.12, way))], ['slow push', fly(where, more, out(.25, way))], ['key', fly(where, more, null, t => t > .05)]]) {
    const at = [name, where, way, how, JSON.stringify(f)] + ''; assert.ok(Math.abs(Math.abs(f.over) - 1) < .12, at); assert.ok(f.long > .44, at); assert.equal(f.falls, 0, at); if (where === 'big' && !more.board) assert.ok(f.fast < 5.2, at);
  }
});
for (const [name, more] of riders.slice(0, 5)) test('A hard flick or a second push goes round more than once: ' + name, () => {
  const hard = fly('big', more, out(.04)), soft = fly('big', more, out(.12)), twice = fly('big', more, null, t => t > .05 && t < .2 || t > .28);
  assert.ok(Math.abs(hard.over) > 4.8, JSON.stringify(hard)); assert.ok(Math.abs(twice.over) > 1.9, JSON.stringify(twice)); assert.ok(Math.abs(soft.over) < 1.12);
});
test('On the flat a push stays the right way up, on both kits', () => {
  for (const board of [false, true]) for (const f of [fly('flat', { board }, hold(-1)), fly('flat', { board }, out(.12)), fly('flat', { board }, null, t => t > .05)]) { assert.ok(Math.abs(f.over) < .12, JSON.stringify(f)); assert.equal(f.falls, 0); }
});
test('A thumb put straight down on the edge of the pad is a push', () => assert.ok(Math.abs(fly('big', {}, t => t < .1 ? 0 : -1).over) < 1.12));
test('More than four flips are counted', () => { assert.equal(trickName(0, -7, 0, false), '7x backflip'); assert.equal(trickName(0, -4, 0, false), 'Quad backflip'); });
// The shape through the flight: `f.when` is how long the body was stretched before the tuck, `f.ball` how tight that got.
function shape(more, stick, where = 'big') {
  const [c, v] = PARK[where], p = Object.assign(spawn(c, 100, 0), { own: true, free: true, going: true, level: 'beginner', v, ...more }); p.grade = c.pitch(p.s); p.vy = v * p.grade / Math.hypot(1, p.grade); loadPad(p, 0, 0, c);
  let up = false, long = 0, n = 0, ball = 0, slow = 0, quick = 0, over = 0, tuckAt = -1; for (let i = 0; i < 900; i++) {
    if (!up && p.popNow) { release(p, c); up = true; } const t = p.surface === 'air' ? p.airTime : -(p.lipIn ?? 9); p.gas = stick(t); advance(p, c, 1 / 60, p.board);
    if (p.surface === 'air' && up) { n++; over = p.pitch / (2 * Math.PI); if (p.pullIn < .1 && tuckAt < 0) { long++; slow = Math.max(slow, p.airTime > .6 ? Math.abs(p.flip) : 0); } else if (tuckAt < 0) tuckAt = p.airTime; ball = Math.max(ball, p.pullIn); quick = Math.max(quick, Math.abs(p.flip)); } else if (n > 9) break;
  } return { long: long / n, ball, slow, quick, over, tuckAt, falls: p.stats.falls };
}
for (const [name, more] of riders) test('Long like Superman for most of the jump, then a tuck to finish it, twice as fast: ' + name, () => {
  for (const way of [-1, 1]) { const f = shape(more, out(.12, way)), at = JSON.stringify(f); assert.ok(f.long > .55 && f.ball > .8, at); assert.ok(f.quick > f.slow * 1.8, at); assert.ok(Math.abs(Math.abs(f.over) - 1) < .12 && !f.falls, at); }
});
for (const [name, more] of riders) test('Held part of the way, pushing further tucks you there and then, and easing off stretches you out: ' + name, () => {
  const half = t => t < .05 ? 0 : -.5 * Math.min(1, (t - .05) / .1), f = shape(more, t => t > .8 && t < 1.3 ? -1 : half(t)), g = shape(more, half), at = JSON.stringify([f, g]);
  assert.ok(f.tuckAt < .95 && g.tuckAt > 1.4, at); assert.ok(!f.falls && !g.falls, at);
  const two = shape(more, t => t < .35 ? half(t) : -1); assert.ok(Math.abs(two.over) > 1.85 && !two.falls, JSON.stringify(two)); // pulled in all the way round, one becomes two
  const against = shape(more, t => t > .9 && t < 1.2 ? .5 : half(t)); assert.ok(Math.abs(against.over) > .9, JSON.stringify(against)); // the other way never turns you back
});
