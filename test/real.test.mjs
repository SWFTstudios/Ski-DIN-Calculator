// Real motion under the rider (public/real.js): the ride moves the tape, and nothing jumps.
import test from 'node:test'; import assert from 'node:assert/strict';
import { Vector3 as V } from '../public/vendor/three-0.170.0.module.min.js';
import { TAKES, HZ } from '../public/takes.js'; import { look, lasts, picked, realMotion } from '../public/real.js';
import { moveById, rideMove } from '../public/movelist.js'; import { makePlayer } from '../public/replay.js'; import { animateRide, spawn } from '../public/freeride.js'; import { makeRider } from '../public/rider.js';
const flying = o => ({ surface: 'air', airTime: .3, left: .3, spin: 0, flip: 0, pitch: 0, s: 70, flex: .3, absorb: 0, fold: 0, ...o });
const film = id => { const m = moveById(id), { tape, course, length } = rideMove(m), p = spawn(course, 0, 0), board = m.sport === 'board', r = makeRider({ sport: m.sport, poles: !board }), play = makePlayer(tape), out = []; p.board = board;
  for (let t = 0; t < length; t += 1 / 60) { play(p, t, course); animateRide(p, r, course); r.root.updateMatrixWorld(true); const j = r.bones15().map(a => new V(...a)), neck = j[2].clone().lerp(j[3], .5); out.push({ w: r.moved.real.w || 0, air: p.surface === 'air', hands: [7, 8].map(i => j[i].clone().sub(neck).divideScalar(r.H)) }); }
  r.dispose(); return out; };
test('Every piece is whole and shaped like a person', () => {
  for (const [part, list] of Object.entries(TAKES.pop)) for (const t of list) { assert.equal(t.d.length, t.n * 9, part); assert.ok(lasts(t) > .3 && lasts(t) < 1.5);
    for (let i = 0; i <= 20; i++) { const q = look(t, lasts(t) * i / 20, false); for (const k of [3, 6]) assert.ok(Math.hypot(q[k], q[k + 1], q[k + 2]) < .42, 'an arm longer than an arm'); assert.ok(Math.abs(q[0]) < 1.4 && Math.abs(q[1]) < .4 && Math.abs(q[2]) < .6); } }
  for (const t of TAKES.pop.air) assert.ok(t.off > .1 && t.off < lasts(t)); assert.equal(HZ, 30);
});
test('Swapping sides twice gives the same body back', () => { const t = TAKES.pop.air[1], a = [...look(t, .3, false)], b = [...look(t, .3, true)]; assert.equal(b[3], -a[6]); assert.equal(b[7], a[4]); assert.equal(b[1], -a[1]); });
test('A replay picks the same take as the ride did', () => assert.equal(picked({ s: 71.2 }), picked({ s: 71.25 })));
for (const id of ['ollie', 'b-ollie']) test('The pop is ridden on real motion and never jumps: ' + id, () => {
  const f = film(id); assert.ok(Math.max(...f.filter(q => q.air).map(q => q.w)) > .9); assert.ok(f[0].w === 0 && f.at(-1).w < .5);
  for (let i = 1; i < f.length; i++) for (const k of [0, 1]) assert.ok(f[i].hands[k].distanceTo(f[i - 1].hands[k]) < .085, 'a hand jumped at ' + (i / 60).toFixed(2));
});
test('It steps aside for spins, flips, long flights, rails, falls and hands on the gear', () => {
  const w = (o, free = 1) => realMotion(flying(o), {}, false, free, {}, 0); assert.ok(w({}) > .9);
  for (const o of [{ spin: 6 }, { pitch: 1.5 }, { airTime: 1, left: 1 }, { rail: {} }, { pipe: {} }, { down: 1 }, { foot: true }]) assert.equal(w(o), 0, JSON.stringify(o)); assert.equal(w({}, 0), 0);
  const k = {}; realMotion(flying({ rail: {} }), {}, false, 1, k, 1 / 60); assert.equal(realMotion(flying(), {}, false, 1, k, 1 / 60), 0, 'a hop off a rail has its own shape');
  const j = {}; for (let i = 0; i < 40; i++) realMotion(flying(), {}, false, 1, j, 1 / 60); const w0 = j.w, w1 = realMotion(flying({ rail: {} }), {}, false, 1, j, 1 / 60); assert.ok(w1 > .7 * w0 && w1 < w0, 'catching a rail lets go gently');
});
test('A harder landing folds you deeper', () => {
  const lean = hit => { const k = {}, p = flying({ airTime: .6, left: .01 }); let top = 0; realMotion(p, {}, false, 1, k, 1 / 60); Object.assign(p, { surface: 'snow', absorb: hit }); for (let i = 0; i < 30; i++) { const pose = {}; realMotion(p, pose, false, 1, k, 1 / 60); top = Math.max(top, pose.real?.lean || 0); } return top; };
  assert.ok(lean(.45) > lean(.2) && lean(.2) > lean(.03));
});
