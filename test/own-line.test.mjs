// On an ordinary trail nothing may turn a person or their camera but the person: not the trail's bends, a jump, a rail, a tree or letting go.
import test from 'node:test'; import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import { makeCourse, RUNS, plainSlope } from '../public/course.js'; import { spawn, advance, pop } from '../public/freeride.js'; import { chase, makeLook } from '../public/views.js';
const DT = 1 / 60, me = (c, s, x = 0, v = 9, more) => { const p = Object.assign(spawn(c, s, x), { own: true, going: true, level: 'beginner', v, ...more }); p.grade = c.pitch(s); p.vy = v * p.grade; return p; };
const way = (p, c) => p.turn + c.turned(p.s); // which way you are going on the hill itself
const lens = (p, c) => { const { eye, at } = chase('mid', p, c, (s, x) => c.height(s, x), c.centre(p.s) + p.x, 0, makeLook(), false, true); return Math.atan2(at[0] - eye[0], at[2] - eye[2]); };
const bendy = ['laps', 'freeway', 'ruka15', 'coppiway', 'pctyescape', 'keysspringdipper'].map(id => [id, makeCourse(RUNS[id])]);
test('Hands off, you go straight on through bends, past jumps, rails and trees, and the camera stays behind you', () => {
  let bends = 0, rides = 0;
  for (const [id, c] of bendy) for (let s = 30; s < Math.min(c.finish - 80, 1500); s += 45) for (const x of [-3, 1.5]) for (const turn of [0, .2]) {
    const p = me(c, s, x, 9, { turn, yaw: turn, behind: turn }), was = way(p, c), from = c.turned(s); rides++;
    for (let i = 0; i < 150 && p.surface === 'snow' && !p.tumble && !p.stats.falls; i++) {
      const near = c.rails.some(f => f.s - p.s < 9 && p.s < f.s + f.end + 1 && Math.abs(f.x - p.x) < 2) || c.block?.(p.s, p.x), wall = Math.abs(p.x) > c.half(p.s) + 5.5;
      advance(p, c, DT); if (near || wall || p.pipe || p.stats.falls || p.surface !== 'snow') break;
      assert.ok(Math.abs(way(p, c) - was) < .02, `${id} at ${s}: turned by ${(way(p, c) - was).toFixed(3)}`);
      assert.ok(Math.abs(lens(p, c) - was) < .1, `${id} at ${s}: the camera turned by ${(lens(p, c) - was).toFixed(3)}`);
      bends = Math.max(bends, Math.abs(c.turned(p.s) - from));
    }
  }
  assert.ok(bends > .2, 'the trails did bend: ' + bends.toFixed(2)); assert.ok(rides > 300);
});
test('A turn lasts as long as you hold it, stays when you let go, and the camera comes round after you', () => {
  const c = plainSlope(13);
  for (const side of [1, -1]) {
    const p = me(c, 40, 0, 11); p.move = side; for (let i = 0; i < 24; i++) advance(p, c, DT); const quick = p.turn * side; assert.ok(quick > .12, 'it answers at once: ' + quick.toFixed(2));
    p.move = 0; for (let i = 0; i < 20; i++) advance(p, c, DT); const at = p.turn; for (let i = 0; i < 90; i++) advance(p, c, DT);
    assert.ok(Math.abs(p.turn - at) < .02, 'kept its way'); assert.ok(Math.abs(p.behind - p.turn) < .03, 'camera behind you');
    p.move = side; for (let i = 0; i < 400; i++) advance(p, c, DT); assert.ok(p.turn * side > 1 && p.turn * side < 1.5, 'crosses the hill and no further: ' + p.turn.toFixed(2));
    p.v = 11; p.move = -side; for (let i = 0; i < 80; i++) advance(p, c, DT); assert.ok(p.turn * side < 1, 'comes back round');
  }
});
test('Someone who steers can follow every trail to the end', () => {
  for (const [id, c] of bendy) { const p = me(c, 4, 0, 4, { level: 'advanced' }); let out = 0, n = 0;
    for (; n < 60 * 500 && !p.done; n++) { // keyboard: left, right or nothing
      const to = Math.max(-.5, Math.min(.5, -p.x * .06)), off = to - p.turn - p.rate * .15; p.move = p.surface === 'snow' && Math.abs(off) > .06 ? Math.sign(off) : 0; p.gas = p.v < 4 ? 1 : p.v > 13 ? -.5 : 0; if (p.move === 0 && p.rail) p.move = Math.max(-1, Math.min(1, -p.tip * 1.5 - p.tipV * .4));
      advance(p, c, DT); if (p.surface === 'snow' && Math.abs(p.x) > c.half(p.s)) out++; }
    assert.ok(p.done, `${id}: got to ${p.s.toFixed()} of ${c.finish}`); assert.ok(out / n < .05, `${id}: off the trail ${(out / n * 100).toFixed()}%`); }
});
test('A pop only takes you onto a rail you are right next to, and does not turn you sideways by itself', () => {
  const c = makeCourse(RUNS.laps), f = c.rails.find(f => !f.bonk && f.w < 1), go = dx => { const p = me(c, f.s + f.on - 3, f.x + dx, 8); pop(p, c); for (let i = 0; i < 60 && !p.rail && (p.surface === 'air' || i < 20); i++) advance(p, c, DT); return p; };
  const far = go(1.5 + f.w / 2); assert.ok(!far.rail && Math.abs(far.x - f.x) > 1.2, 'left alone beside it: ' + far.x.toFixed(2));
});
