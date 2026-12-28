// Phones in the hand: held right, filmed from their own lens, and on offer for any recorded run.
import test from 'node:test'; import assert from 'node:assert/strict';
import { spawn, advance, wield, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
import { makeRider, grabIds } from '../public/rider.js'; import { makeTape, makePlayer } from '../public/replay.js';
import { PerspectiveCamera, Vector3 } from '../public/vendor/three-0.170.0.module.min.js'; import { aimCell } from '../public/actionview.js'; import { eyes, makeLook } from '../public/views.js';
import studio from '../public/studio.js'; import CELL from '../public/cell.js'; import SELFIE from '../public/selfie.js';
const { EDIT } = studio, hill = plainSlope(10), DT = 1 / 60, worn = (o, board, goofy) => CELL.clean({ on: true, ...o }, board, goofy);
const all = f => { for (const sport of ['ski', 'board']) for (const goofy of [false, true]) for (const model of Object.keys(CELL.MODELS)) for (const shot of Object.keys(CELL.SHOTS)) for (const hand of [1, -1]) f({ sport, goofy, model, shot, hand, name: [sport, goofy ? 'goofy' : 'regular', model, shot, hand].join(' ') }); };

test('saved settings are always usable', () => {
  for (const bad of [undefined, null, 7, { model: '__proto__', shot: 'constructor', hand: 4, on: 1 }]) assert.deepEqual(CELL.clean(bad), { on: false, model: 'droid', shot: 'selfie', hand: 1 });
  assert.equal(CELL.tidy({ model: 'flip', ultra: true }).ultra, false); assert.equal(CELL.view(CELL.tidy({ model: 'smart', ultra: true })), 106);
});
test('a selfie has your face in it, and a handheld shot looks down the hill past you', () => {
  const riders = {}, head = new Vector3(), v = new Vector3();
  all(o => {
    const r = riders[o.sport + o.goofy] ||= makeRider({ sport: o.sport, goofy: o.goofy, handy: true }), board = o.sport === 'board', p = Object.assign(spawn(hill, 40, 0), { board, goofy: o.goofy, going: true, v: 10, level: 'beginner' }), cam = new PerspectiveCamera(50, 1), look = makeLook();
    for (let i = 0; i < 40; i++) { advance(p, hill, DT, board); const c = CELL.tidy(o); CELL.carry(p, c); animateRide(p, r, hill); r.root.updateWorldMatrix(true, true); aimCell(cam, r.stick(DT), r, p, hill, c, r.mem ||= {}, r.eyes ||= eyes(), look, DT, { cut: !i }); }
    r.head.getWorldPosition(head); const far = cam.position.distanceTo(head), ahead = cam.getWorldDirection(new Vector3());
    if (o.shot === 'selfie') { const off = v.subVectors(head, cam.position).normalize().angleTo(ahead) * 180 / Math.PI; assert.ok(far > .35 && far < 1.1, `${o.name}: ${far.toFixed(2)} m from the face`); assert.ok(off < 15, `${o.name}: face ${off.toFixed(0)}° off the middle`); }
    if (o.shot === 'selfie') { const l = r.head.worldToLocal(cam.position.clone()), off = Math.abs(Math.atan2(l.x, l.z)) * 180 / Math.PI; assert.ok(off < 12, `${o.name}: looks ${off.toFixed(0)}° past the lens`); }
    else { assert.ok(ahead.z > .7, `${o.name}: looks ${ahead.z.toFixed(2)} down the hill`); assert.ok(far > .2 && cam.position.z > head.z + .05, `${o.name}: the phone is in front of the face, ${(cam.position.z - head.z).toFixed(2)}`); }
    assert.ok(r.cell.group.visible);
  });
  for (const k in riders) riders[k].dispose();
});
test('the lens is never inside the head in any grab, and the phone hand is never the one that grabs', () => {
  for (const board of [false, true]) { const r = makeRider({ sport: board ? 'board' : 'ski', handy: true });
    for (const id of grabIds(board)) for (const shot of ['selfie', 'pov']) for (const hand of [1, -1]) {
      const p = Object.assign(spawn(hill), { board, holds: { [id]: 1 } }); CELL.carry(p, CELL.tidy({ shot, hand })); const [to] = Object.keys(p.holds); assert.equal(SELFIE.free(p, to), to);
      r.pose({ holds: p.holds, float: 1, crouch: .5, tweak: .5, stick: p }); r.root.updateWorldMatrix(true, true); const d = r.stick(0).distanceTo(r.head.getWorldPosition(new Vector3())); assert.ok(d > .2, `${id} ${shot} ${hand}: ${d.toFixed(2)} m`);
    } r.dispose(); }
});
test('a recording remembers the phone, and one ridden without still offers it', () => {
  const p = Object.assign(spawn(hill, 5, 0), { going: true, level: 'beginner', gas: 1 }); wield(p, worn({ model: 'slide', hand: -1 })); const tape = makeTape({ rider: { cell: worn({ model: 'slide', hand: -1 }) } });
  for (let i = 0; i < 240; i++) { advance(p, hill, DT); tape.add(DT, p, [], hill); }
  const take = tape.done(), q = spawn(hill); makePlayer(take.me)(q, 2, hill); assert.equal(q.cell, 'slide'); assert.equal(q.poleHand, -1);
  const e = EDIT.start(take, 'cell'); assert.deepEqual(e.clips[0].cell, { model: 'slide', shot: 'selfie', hand: -1, ultra: false });
  assert.equal(EDIT.start({ length: 9, rider: { sport: 'ski' } }, 'cell').clips[0].cell.model, 'droid'); assert.ok(EDIT.cameras({}).some(([k]) => k === 'cell'));
  EDIT.split(e, 1); e.clips[0].cell.shot = 'pov'; EDIT.match(e, 0); assert.equal(e.clips[1].cell.shot, 'pov'); assert.notEqual(e.clips[1].cell, e.clips[0].cell);
  wield(p, null); assert.equal(p.cell, ''); assert.equal(p.pole, 0);
});
test('a selfie brings your head back after a handheld shot put it away', () => { // the same camera, so nothing else does it
  const r = makeRider({ sport: 'ski', handy: true }), p = Object.assign(spawn(hill, 40, 0), { going: true, v: 10, level: 'beginner' }), cam = new PerspectiveCamera(), mem = {}, seen = eyes(), look = makeLook();
  for (const [shot, there] of [['selfie', true], ['pov', false], ['selfie', true]]) { const c = CELL.tidy({ shot }); CELL.carry(p, c); animateRide(p, r, hill); r.root.updateWorldMatrix(true, true); aimCell(cam, r.stick(DT), r, p, hill, c, mem, seen, look, DT, { cut: true }); assert.equal(r.head.visible, there, shot); }
  r.dispose();
});
