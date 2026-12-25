// The 360° camera on a pole: how it is worn and held, what it does to grabs, and how its footage is framed afterwards.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, release, loadPad, wield, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
import { makeRider, grabIds } from '../public/rider.js'; import { makeTape, makePlayer } from '../public/replay.js';
import { PerspectiveCamera, Vector3 } from '../public/vendor/three-0.170.0.module.min.js'; import { aimSelf } from '../public/actionview.js';
import studio from '../public/studio.js'; import SELFIE from '../public/selfie.js';
const { EDIT } = studio, hill = plainSlope(10), DT = 1 / 60, near = (a, b, e, m) => assert.ok(Math.abs(a - b) < e, `${m}: ${a} and ${b}`);
const worn = (o, board, goofy) => SELFIE.clean({ on: true, ...o }, board, goofy);
function flyer(board, o, goofy = false) { const p = Object.assign(spawn(hill, 50, 0), { going: true, level: 'beginner', v: 12, board, goofy, popped: true }); p.y += 2; Object.assign(p, { surface: 'air', vy: 9, left: 2 }); if (o) wield(p, worn(o, board, goofy)); return p; }
const run = (p, s, sector) => { for (let i = 0; i < s * 60; i++) { if (sector !== undefined && p.surface === 'air') loadPad(p, .8 * Math.sin(sector * Math.PI / 4), .8 * Math.cos(sector * Math.PI / 4), hill); advance(p, hill, DT, p.board); } return p; };

test('saved settings are always usable, and the camera is off until it is put on', () => {
  for (const bad of [undefined, null, 7, 'x', { cam: '__proto__', len: 'far', hold: 'constructor', hand: 5, on: 'yes' }]) assert.deepEqual(SELFIE.clean(bad), { on: false, cam: 'flow', len: 1.2, hold: 'front', hand: 1 });
  assert.equal(SELFIE.clean({ len: 99 }).len, 3); assert.equal(SELFIE.clean({ len: 0 }).len, .3); assert.equal(SELFIE.clean({}, true, true).hand, -1);
  for (const h of Object.keys(SELFIE.HOLDS)) for (const b of [false, true]) for (const s of [1, -1]) near(Math.hypot(...SELFIE.way(h, s, b, 1)), 1, 1e-9, h);
});
test('without the pole nothing about riding changes', () => {
  const a = run(flyer(false), .8, 2), b = run(flyer(false, { on: false }), .8, 2); assert.equal(a.grabbed, b.grabbed); assert.ok(!b.pole);
});
test('every grab is still there with one hand busy, in either hand', () => {
  for (const board of [false, true]) for (const goofy of [false, true]) for (const hand of [1, -1]) for (let s = 0; s < 8; s++) {
    const p = run(flyer(board, { hand }, goofy), .7, s), id = Object.keys(p.holds).find(k => p.holds[k] > .8); assert.ok(id, `sector ${s} finds a grab, board ${board}, hand ${hand}`);
    assert.equal(SELFIE.free(p, id), id, id + ' leaves the pole hand alone');
  }
});
test('the pole hand holds the pole in every grab while the free one reaches', () => {
  for (const board of [false, true]) { const r = makeRider({ sport: board ? 'board' : 'ski', selfie: worn({}) });
    for (const hand of [1, -1]) for (const id of new Set(grabIds(board).map(g => SELFIE.free({ pole: 1, board, poleHand: hand }, g)))) {
      const p = Object.assign(spawn(hill), { board }); wield(p, worn({ hand }, board)); advance(p, hill, .5, board);
      r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: .5, stick: p }); const eye = r.stick(0), j = r.joints(), fist = r.hands[hand > 0 ? 0 : 1].getWorldPosition(new Vector3());
      assert.ok(eye.distanceTo(fist) > .9 && eye.distanceTo(fist) < 1.5, `${id}: camera ${eye.distanceTo(fist).toFixed(2)} m from the fist`);
      assert.ok(Number.isFinite(j.hands[0].x + j.hands[1].x));
    } r.dispose(); }
});
test('changing hands takes a moment, and waits until a grab is over', () => {
  const p = flyer(false, { hand: 1 }); run(p, .3); assert.equal(p.poleHand, 1); wield(p, worn({ hand: -1 })); run(p, .1); assert.ok(p.poleHand < 1 && p.poleHand > -1, 'on its way'); run(p, .6); assert.equal(p.poleHand, -1);
  const q = flyer(false, { hand: 1 }); run(q, .6, 2); wield(q, worn({ hand: -1 })); run(q, .3, 2); assert.equal(q.poleHand, 1, 'still grabbing'); release(q, hill); run(q, 1.4); assert.equal(q.poleHand, -1);
});
test('the camera never goes under the snow and never comes out of the body', () => {
  for (const sport of ['ski', 'board']) { const r = makeRider({ sport, selfie: worn({}) }), board = sport === 'board';
    for (const hold of Object.keys(SELFIE.HOLDS)) for (const hand of [1, -1]) for (const len of [.5, 1.2, 3]) {
      const p = Object.assign(spawn(hill), { board }); wield(p, worn({ hold, hand, len }, board)); advance(p, hill, 1, board);
      for (const crouch of [.2, .9]) { r.pose({ crouch, stick: p }); r.root.updateWorldMatrix(true, true); const eye = r.stick(0, () => -.2), j = r.joints(), head = r.body.localToWorld(j.neck.clone());
        assert.ok(eye.y > -.2 + .1, `${sport} ${hold} ${len} is ${eye.y.toFixed(2)} high`); assert.ok(eye.distanceTo(head) > .25, `${sport} ${hold} ${len} is clear of the head`); }
    } r.dispose(); }
});
test('a recording remembers the pole, its hand and its length', () => {
  const p = Object.assign(spawn(hill, 5, 0), { going: true, level: 'beginner', gas: 1 }); wield(p, worn({ hand: 1, len: 2 })); const tape = makeTape({ rider: { selfie: worn({}) } }, 1), kept = [];
  for (let i = 0; i < 240; i++) { if (i === 120) wield(p, worn({ hand: -1, len: .6 })); advance(p, hill, DT); tape.add(DT, p, [], hill); kept.push([p.poleHand, p.poleLen, p.poleX]); }
  const take = tape.done(), play = makePlayer(take.me), q = spawn(hill); assert.equal(take.rider?.selfie?.on ?? take.selfie?.on, true);
  for (const i of [30, 100, 160, 230]) { play(q, i * DT + 1e-4, hill); assert.equal(q.pole, 1); near(q.poleHand, kept[i][0], .15, 'hand'); near(q.poleLen, kept[i][1], .08, 'length'); near(q.poleX, kept[i][2], .15, 'aim'); }
});
test('keys: one key changes the whole clip, more keys only their moment', () => {
  const c = SELFIE.clip(worn({ cam: 'punch', len: .9 }), 2); assert.equal(c.keys[0].fov, 128); assert.equal(c.keys[0].len, .9);
  SELFIE.put(c, 6, { yaw: 40 }); assert.equal(c.keys.length, 1); assert.equal(SELFIE.at(c, 0).yaw, 40);
  assert.ok(SELFIE.add(c, 6)); assert.ok(!SELFIE.add(c, 6)); SELFIE.put(c, 6, { yaw: -170 }); SELFIE.put(c, 2, { yaw: 170 });
  near(Math.abs(SELFIE.at(c, 4).yaw), 180, .001, 'the short way round'); assert.equal(SELFIE.at(c, 2).yaw, 170); assert.equal(SELFIE.at(c, 9).yaw, -170);
  c.ease = 'cut'; assert.equal(SELFIE.at(c, 5.9).yaw, 170); SELFIE.put(c, 4, { fov: 999 }); assert.equal(c.keys.length, 3); assert.equal(c.keys[1].fov, 300);
  assert.equal(SELFIE.next(c, 4, 1).t, 6); assert.equal(SELFIE.next(c, 4, -1).t, 2); assert.ok(SELFIE.drop(c, 4)); assert.ok(SELFIE.drop(c, 6)); assert.ok(!SELFIE.drop(c, 2), 'the last key stays');
  const t = SELFIE.tidy({ cam: 'nope', keys: [{ t: 3 }, { t: 1, yaw: NaN }, null, {}] }, {}); assert.deepEqual(t.keys.map(k => k.t), [1, 3]); assert.equal(t.cam, 'flow'); assert.ok(t.track && t.horizon && t.steady);
});
test('auto reframe sets keys in order around every trick, with one tiny planet', () => {
  const c = SELFIE.reframe(SELFIE.clip(worn({})), [{ off: 3, land: 4 }, { off: 8, land: 9.6 }, { off: 12, land: 12.5 }], 0, 15); assert.ok(c.keys.every((k, i) => !i || k.t > c.keys[i - 1].t)); assert.equal(c.keys.filter(k => k.pitch === -90).length, 1); near(c.keys.find(k => k.pitch === -90).t, 8.8, .01, 'the biggest'); assert.ok(c.keys.length >= 9);
});
test('the lens shows the angle asked for, bent or straight', () => {
  for (const shape of [16 / 9, 9 / 16, 1]) for (const fov of [60, 110, 200, 290]) for (const bend of [0, 50, 100]) {
    const o = SELFIE.optics({ fov, bend }, shape), long = Math.max(o.w, o.h), half = o.k ? Math.atan(long * o.k) / o.k : long; near(half * 2 * 180 / Math.PI, fov, .5, `${fov} at ${bend}`); near(o.w / o.h, shape, 1e-6, 'shape');
  }
});
test('speed ramps: any moment of the ride and of the video lead to each other', () => {
  const plain = { from: 2, to: 12, rate: .5, cam: 'chase' }; assert.equal(EDIT.span(plain), 20); assert.equal(EDIT.src(plain, 4), 4);
  for (const kind of ['slow', 'rush']) { const c = { ...plain, rate: 1 }; EDIT.ramp(c, kind, [{ off: 5, land: 6.5 }], 6); assert.ok(c.ramp?.length, kind); assert.notEqual(EDIT.span(c), 10);
    let was = -1; for (let s = 2; s <= 12; s += .13) { const t = EDIT.time(c, s); assert.ok(t > was); was = t; near(EDIT.src(c, t), s, 1e-4, kind); }
    EDIT.ramp(c, 'none', [], 6); assert.equal(EDIT.span(c), 10); }
});
test('the rider stays in the picture through a fast spin, level and without shake, for all three cameras', () => {
  const r = makeRider({ sport: 'ski', selfie: worn({}) }), cam = new PerspectiveCamera(60, 9 / 16, .05, 900), up = new Vector3(), at = new Vector3();
  for (const id of Object.keys(SELFIE.PROFILES)) { const p = flyer(false, { cam: id }), mem = {}; let most = 0, tilt = 0;
    for (let i = 0; i < 70; i++) { advance(p, hill, DT); p.yaw += DT * 12; animateRide(p, r, hill); r.root.updateWorldMatrix(true, true);
      aimSelf(cam, r.stick(DT, () => -99), r, p, hill, { ...SELFIE.at(SELFIE.clip(worn({ cam: id })), 0), cam: id, track: true, horizon: true, steady: true }, mem, DT, { cut: !i });
      r.spin.getWorldPosition(at); r.head.getWorldPosition(up); at.lerp(up, .45); most = Math.max(most, cam.getWorldDirection(new Vector3()).angleTo(at.sub(cam.position))); tilt = Math.max(tilt, Math.abs(new Vector3(1, 0, 0).applyQuaternion(cam.quaternion).y)); }
    assert.ok(most < .32, `${id}: ${(most * 57.3).toFixed(0)} degrees off the middle`); assert.ok(tilt < .02, `${id}: horizon ${tilt}`); }
  r.dispose();
});
