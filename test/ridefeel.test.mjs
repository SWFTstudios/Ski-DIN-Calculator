// What you ride changes how it rides: width, where the bindings sit, flex, race and carving setups, and the mono board.
import test from 'node:test'; import assert from 'node:assert/strict';
import { build, feel, notes, styled, DEFAULT, STYLES, MONO, clean, APART } from '../public/shapes.js';
import { spawn, advance, animateRide, railSupport } from '../public/freeride.js'; import { steelFeet } from '../public/steel.js'; import { plainSlope } from '../public/course.js';
import { makeRider } from '../public/rider.js'; import { setupOf, store } from '../public/rig.js'; import { letGo, throwSki } from '../public/yard.js'; import { legShape, moveFeet } from '../public/feet.js';
const hill = plainSlope(13), deep = { ...hill, snow: () => 1 }, of = (o, board) => feel(build({ ...DEFAULT[board ? 'board' : 'ski'], ...o }, !!board, 1.75 * (board ? .88 : .95)));
const kind = (k, id) => feel(build(styled(k, id, 175 * (k === 'board' ? .88 : .95)), k === 'board', 1.6));
function ride(gear, { course = hill, board = false, secs = 1.2, waist = 88, mono = false, v = 11, ...at } = {}) {
  const p = Object.assign(spawn(course, 40, 0), { own: true, going: true, level: 'advanced', board, v, gear, mono, skiWidth: waist / 1000 }); p.grade = course.pitch(p.s); p.vy = p.v * p.grade;
  for (let i = 0; i < 60; i++) { p.move = p.gas = 0; advance(p, course, 1 / 60, board, false); } // the snow gets its say first
  p.v = v; p.turn = p.rate = 0; Object.assign(p, at); let most = 0; for (let i = 0; i < secs * 60; i++) { Object.assign(p, at); advance(p, course, 1 / 60, board, false); most = Math.max(most, Math.abs(p.press)); } return { p, most };
}
const round = (g, o) => Math.abs(ride(g, { move: .8, secs: .6, ...o }).p.turn);

test('the standard sizes ride like the standard pair', () => { for (const b of [0, 1]) for (const [k, v] of Object.entries(of({ profile: b ? 'camber' : 'rockercamber' }, b))) assert.ok(k === 'carve' ? v === 0 : k === 'trim' ? Math.abs(v) < .11 : Math.abs(v - 1) < .07, k + v); });
test('in powder fat skis come round sooner than skinny ones, and on firm snow it is the other way about', () => {
  const fat = of({ waist: 120, nose: 148, tail: 142 }), thin = of({ waist: 66, nose: 94, tail: 88 }), std = round(null, { course: deep });
  const f = round(fat, { course: deep, waist: 120 }), t = round(thin, { course: deep, waist: 66 }); assert.ok(f > std * 1.02 && t < std * .93 && f > t * 1.15, [f, std, t].join()); assert.ok(round(thin, { waist: 66 }) > round(fat, { waist: 120 }) * 1.05);
  assert.ok(ride(fat, { course: deep, waist: 120, secs: 3 }).p.v > ride(thin, { course: deep, waist: 66, secs: 3 }).p.v + .3, 'skinny ones are held back');
});
test('bindings far back help in powder and cost balance, spins and landing backwards', () => {
  const near = of({ mount: -2 }), far = of({ mount: -20 }), front = of({ mount: 6 }); assert.ok(far.trim > .6 && front.trim < -.2); assert.ok(round(far, { course: deep }) > round(near, { course: deep }) && round(front, { course: deep }) < round(near, { course: deep }));
  for (const k of ['rails', 'spin', 'back']) assert.ok(far[k] < near[k] - .08, k); assert.ok(far.nose < near.nose * .7 && far.tail > near.tail && front.nose > near.nose);
  assert.ok(Math.abs(build({ ...DEFAULT.ski, mount: -20 }, false, 1.8).ahead - .2) < 1e-9, 'and you see all of it');
});
test('a stiff ski hardly presses, and only if you stay on it. A soft one folds at once', () => {
  const at = { gas: 1, padPressure: 1, gasReady: true }, soft = of({ stiff: 1 }), hard = of({ stiff: 10 }), quick = g => ride(g, { ...at, secs: .1 }).most, long = g => ride(g, { ...at, secs: 1.6 }).most;
  assert.ok(quick(soft) > quick(null) && quick(null) > quick(hard) * 1.6, [quick(soft), quick(null), quick(hard)].join()); assert.ok(long(hard) > quick(hard) + .1 && long(hard) < .85, long(hard)); assert.ok(long(soft) > .95);
  assert.ok(soft.pop < 1 && hard.pop > 1 && soft.rails > hard.rails);
});
test('fat skis: one on a thin rail is easy, both takes far longer', () => {
  const both = (waist, tip) => { const p = Object.assign(spawn(hill, 40, 0), { rail: { w: .06, on: 0, off: 9, s: 0, x: 0, tube: true }, surface: 'rail', tip, own: true, gear: of({ waist, nose: waist + 28, tail: waist + 22 }) }); for (let i = 0; i < 400; i++) { steelFeet(p, 1 / 120); if (p.pair > .5) return i / 120; } return 9; };
  assert.ok(both(120, 0) > both(88, 0) * 1.4 && both(88, 0) < 1, both(120, 0)); assert.equal(both(120, .13), 9); assert.ok(both(88, .13) < 9);
  const f = { s: 0, x: 0, w: .06, on: 0, off: 9 }, p = x => ({ s: 2, x, yaw: 0, base: 0, tall: 1, skiHalf: .85 }); let w = 0, n = 0; for (let x = 0; x < .3; x += .005) { w += railSupport({ ...p(x), skiWidth: .12 }, f) > 0; n += railSupport({ ...p(x), skiWidth: .066 }, f) > 0; } assert.ok(w >= n);
});
test('race and carving setups grip, lean and keep their speed', () => {
  for (const k of ['ski', 'board']) for (const id of ['slalom', 'giant']) { const g = kind(k, id); assert.ok(g.carve > .8 && g.hold > 1.15 && g.nose < .6, k + id); }
  const s = kind('ski', 'slalom'), g = kind('ski', 'giant'); assert.ok(s.quick > g.quick * 1.15, 'slalom is quicker'); assert.ok(ride(s, { move: 1, waist: 66, secs: 2 }).p.v > ride(null, { move: 1, secs: 2 }).p.v);
  assert.ok(kind('board', 'surf').float > 1.3 && kind('ski', 'powder').float > 1.5); assert.ok(kind('ski', 'park').rails > kind('ski', 'giant').rails);
});
test('every kind of day is a setup the page accepts, and says what it does', () => { for (const k of ['ski', 'board']) for (const id in STYLES[k]) { const o = styled(k, id, 165), c = clean(o, k === 'board'); for (const n in o) assert.equal(c[n], o[n], id + n); const b = build(c, k === 'board', 1.6), t = notes(b, feel(b)); assert.ok(t.length <= 4 && t.every(x => /^[A-Z].*[.]$/.test(x))); } });
test('the mono board is one board: both feet on it, no wedge, no legs apart, off as one', () => {
  const g = store({ len: 178, waist: 98, skiRide: { profile: 'camber', shape: 'twin' } }, false, { shape: 'mono', stiff: 3 }), o = setupOf(g, false); assert.equal(o.shape, 'mono'); assert.equal(o.stiff, 3); assert.equal(o.waist, MONO.waist); assert.equal(g.waist, 98, 'your own skis keep their sizes'); assert.equal(setupOf(store(g, false, null), false).profile, 'camber');
  const r = makeRider({ sport: 'ski', cm: 178, ride: o }); assert.ok(r.plank.mono); assert.equal(r.packs.length, 1);
  for (const x of [{}, { edge: 1, wide: 1 }, { grab: 'mute', grabK: 1 }, { wedge: .3 }]) { r.pose({ crouch: .5, ...x }); const [a, b] = r.boots; assert.ok(Math.abs(a.position.distanceTo(b.position) - 2 * APART) < 1e-6); assert.ok(a.quaternion.angleTo(b.quaternion) < 1e-6); }
  const p = Object.assign(spawn(hill, 40, 0), { mono: true, skiWidth: .188, skiHalf: .9, tall: 1, yaw: 0, base: 0, din: 1, dinFit: 6 }); assert.equal(railSupport({ ...p, s: 2, x: .05 }, { s: 0, x: 0, w: .06, on: 0, off: 9 }), 3); assert.equal(railSupport({ ...p, s: 2, x: .2 }, { s: 0, x: 0, w: .06, on: 0, off: 9 }), 0);
  assert.equal(letGo(p, [2, 2]), 1); throwSki(p, 1, [0, 0, 0], [0, 0, 0]); assert.equal(p.lost || 0, 0); p.ask = { splay: 1, stagger: 1 }; moveFeet(p, .5); assert.equal(p.splay, 0); assert.equal(legShape({ ...p, left: 1, airTime: .5 }), null);
  const q = ride(feel(build(o, false, 1.8)), { mono: true, waist: 188, v: 4, gas: -.8, gasReady: true, secs: .8 }).p; assert.ok(q.plow < .01 && Math.abs(q.slash) > .3, 'it stops sideways'); r.dispose();
});
test('nothing breaks in the picture on any setup, turning, pressing and in the air', () => {
  for (const k of ['ski', 'board']) for (const id of [...Object.keys(STYLES[k]), ...(k === 'ski' ? ['mono'] : [])]) { const o = id === 'mono' ? MONO : styled(k, id, 165), r = makeRider({ sport: k, cm: 178, lite: true, ride: o }), p = Object.assign(spawn(hill, 40, 0), { going: true, own: true, level: 'advanced', board: k === 'board', v: 12, gear: r.ride, mono: r.plank.mono });
    for (let i = 0; i < 150; i++) { p.move = Math.sin(i / 20); p.v = 12; advance(p, hill, 1 / 60, p.board, false); animateRide(p, r, hill); const j = r.joints(); for (const v of [j.hip, ...j.knees, ...j.hands]) assert.ok(Number.isFinite(v.x + v.y + v.z), id); } r.dispose(); }
});
