// Leaving a jump has to look like film of real riders: see the notes at the top of public/takeoff.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { spawn, advance, animateRide, loadPad, release } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
const D = 180 / Math.PI, hill = plainSlope(12, [{ kind: 'jump', name: 'Big jump', s: 120, x: 0, h: 3.2, angle: 28, table: 14, land: 34, width: 7, step: 14 }]);
const mid = (a, b) => a.clone().add(b).multiplyScalar(.5), bend = (a, b, c) => a.clone().sub(b).angleTo(c.clone().sub(b)) * D;
// One jump with the stick held to one side from `from` seconds before the lip. x is across the hill, + to the left.
function jump({ way = 1, from = .75, board = false, goofy = false, own = true, stick = 1 } = {}) {
  const r = makeRider({ sport: board ? 'board' : 'ski', poles: !board, cm: 178, kg: 74, goofy }), out = [], p = Object.assign(spawn(hill, 92, 0), { own, going: true, level: 'intermediate', board, goofy, v: 15 });
  p.grade = hill.pitch(p.s); p.y = hill.height(p.s, 0); p.vy = p.v * p.grade / Math.hypot(1, p.grade); let gone = 0;
  for (let i = 0; i < 400 && gone < .5; i++) {
    const left = p.surface === 'snow' ? p.lipIn ?? 9 : 0; p.move = left < from ? way * stick : 0; if (p.surface === 'snow' && left < .8 && !p.held && !p.windup) loadPad(p, 0, 0, hill); if (p.popNow && p.held) release(p, hill);
    if (p.surface === 'air') { gone += 1 / 60; if (gone > .25) p.move = way; }
    advance(p, hill, 1 / 60, board, !board); animateRide(p, r, hill); r.root.updateMatrixWorld(true); const j = r.joints(), w = v => r.body.localToWorld(v.clone()), up = p.surface === 'air';
    out.push({ at: up ? p.airTime : -(p.lipIn ?? 9), x: p.x, turn: p.turn, edge: p.edge, set: p.set, coil: p.coil, spin: p.spin, twist: p.shoulders * D, apart: j.feet[0].distanceTo(j.feet[1]), knee: [0, 1].map(k => bend(j.hips[k], j.knees[k], j.feet[k])), hip: w(j.hip), neck: w(j.neck), feet: j.feet.map(w), hands: j.hands.map(w), rel: j.hands.map(h => w(h).sub(w(j.neck))), face: Math.min(...j.hands.map(h => w(h).distanceTo(r.head.getWorldPosition(r.head.position.clone())))) });
  }
  r.dispose(); return out;
}
const near = (all, t) => all.reduce((a, b) => Math.abs(b.at - t) < Math.abs(a.at - t) ? b : a);
for (const way of [1, -1]) test('Skiers wind up away from a big spin with the feet apart, turning ' + (way > 0 ? 'left' : 'right'), () => {
  const all = jump({ way }), ride = near(all, -1.2), set = near(all, -.3), lip = near(all, -.01), out = near(all, .12);
  assert.ok(ride.apart < .32, 'rides in with the boots together: ' + ride.apart.toFixed(2)); assert.ok(set.apart > .5 && set.apart < .9, 'feet apart ' + set.apart.toFixed(2)); assert.ok(out.apart > .4, 'still apart just off the lip ' + out.apart.toFixed(2));
  assert.ok(set.twist * way < -40, 'wound ' + set.twist.toFixed()); assert.ok(Math.abs(lip.twist) < 30, 'square at the lip ' + lip.twist.toFixed()); assert.ok(out.twist * way > 5, 'thrown into it ' + out.twist.toFixed());
  for (const k of set.knee) assert.ok(k > 105 && k < 155, 'knee ' + k.toFixed());
  const lead = way > 0 ? 0 : 1; assert.ok(out.hands[lead].y > out.neck.y - .15, 'the leading arm goes up');
});
test('Winding up does not slide you off the side of the ramp, and carving still turns', () => {
  const wound = jump().at(-1), carved = near(jump({ from: 1.6 }), -.02); assert.ok(Math.abs(wound.x) < .5, 'drifted ' + wound.x.toFixed(2)); assert.ok(Math.abs(carved.turn) > .1, 'carved ' + carved.turn.toFixed(2)); assert.ok(carved.edge > .4);
});
test('A small push of the stick is a small wind-up, and no push is none', () => {
  const twist = o => Math.abs(near(jump(o), -.2).twist); assert.ok(twist({ stick: 0 }) < 2); assert.ok(twist({ stick: .5 }) < twist({}) * .75, twist({ stick: .5 }) + ' ' + twist({}));
  assert.ok(near(jump({ stick: 0 }), -.2).apart < .5, 'a straight air keeps the feet closer');
});
for (const goofy of [false, true]) test('Snowboarders turn off the heels to their front and off the toes to their back' + (goofy ? ', goofy' : ''), () => {
  for (const way of [1, -1]) {
    // Toes point to the rider's right on a regular board and to the left on a goofy one. The hips are behind the feet on the heels and over the toes on the toe edge.
    const toes = goofy ? 1 : -1, set = near(jump({ way, board: true, goofy }), -.12), heel = way === -toes, over = (set.neck.x - mid(...set.feet).x) * toes;
    assert.ok(heel ? over < -.12 : over > .05, `${heel ? 'heel' : 'toe'} edge, head ${over.toFixed(2)} m over the toes`); for (const k of near(jump({ way, board: true, goofy }), -.25).knee) assert.ok(k > 75 && k < 145, 'knee ' + k.toFixed());
  }
});
test('Nothing jumps from one frame to the next on the way through the lip', () => {
  for (const o of [{}, { from: 1.6 }, { from: .3 }, { board: true }, { board: true, way: -1 }, { board: true, from: 1.6 }, { stick: 0 }]) { const all = jump(o); for (let i = 1; i < all.length; i++) { if (all[i].at < -1.1) continue; const a = all[i - 1], b = all[i];
    for (const k of [0, 1]) { const m = b.rel[k].distanceTo(a.rel[k]); assert.ok(m < .3, JSON.stringify(o) + ` hand ${m.toFixed(2)} at ${b.at.toFixed(2)}`); } const h = b.neck.clone().sub(mid(...b.feet)).distanceTo(a.neck.clone().sub(mid(...a.feet))); assert.ok(h < .23, JSON.stringify(o) + ` body ${h.toFixed(2)} at ${b.at.toFixed(2)}`); } }
});
test('The arms swing round clear of the face, so they stay out of the way in first person', () => {
  for (const board of [false, true]) for (const way of [1, -1]) for (const f of jump({ board, way })) if (f.at > -1.1 && f.at < .3) assert.ok(f.face > .44, `${board ? 'board' : 'ski'} ${f.face.toFixed(2)} m at ${f.at.toFixed(2)}`);
});
