// Nobody on snow stands still: the hands keep correcting, never the same on both sides, and none of it touches the ride (alive.js).
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { spawn, advance, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
const hill = plainSlope(13), D = 180 / Math.PI;
function ride(o, drawn = true, amp = .8) {
  const r = makeRider({ cm: 178, kg: 74, ...o }), board = o.sport === 'board', p = Object.assign(spawn(hill, 40, 0), { going: true, level: 'beginner', board, v: 11 }), out = [];
  for (let i = 0; i < 420; i++) { p.move = amp * Math.sin(i / 60 * 2); p.v = 11; advance(p, hill, 1 / 60, board, false); if (drawn) animateRide(p, r, hill); if (!drawn || i < 120) continue; r.root.updateMatrixWorld(true); const j = r.joints();
    out.push({ up: r.bones15().slice(2, 4).map((s, k) => { const h = r.body.localToWorld(j.hands[k].clone()), v = [h.x - s[0], h.y - s[1], h.z - s[2]]; return Math.acos(-v[1] / Math.hypot(...v)) * D; }), heel: p.edge, fold: j.neck.clone().sub(j.hip) }); }
  r.dispose(); return { out, end: [p.s, p.x, p.v, p.yaw] };
}
test('Arms keep balancing in turns, wide and never the same on both sides', () => {
  for (const sport of ['ski', 'board']) { const { out } = ride({ sport }), hi = out.map(f => Math.max(...f.up)).sort((a, b) => a - b), gap = out.map(f => Math.abs(f.up[0] - f.up[1])).sort((a, b) => a - b), mid = l => l[l.length >> 1];
    assert.ok(mid(hi) > 40, `${sport}: the wider arm is only ${mid(hi).toFixed()} degrees out`); assert.ok(mid(gap) > 6, `${sport}: arms match within ${mid(gap).toFixed()}`); assert.ok(hi.at(-5) - hi[5] > 15, `${sport}: hardly move, ${(hi.at(-5) - hi[5]).toFixed()}`); }
});
test('Drawing a rider changes nothing about the ride', () => { for (const sport of ['ski', 'board']) assert.deepEqual(ride({ sport }).end, ride({ sport }, false).end); });
test('Two riders side by side do not move as one', () => { const a = ride({ sport: 'board', cm: 178 }).out, b = ride({ sport: 'board', cm: 172 }).out; assert.ok(a.reduce((n, f, i) => n + Math.abs(f.up[0] - b[i].up[0]), 0) / a.length > 2); });
