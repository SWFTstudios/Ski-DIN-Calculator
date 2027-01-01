// Turns have to look like a real carve: the legs lean in, the chest stays up, and the hands stay out where a skier or snowboarder holds them.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { spawn, advance, animateRide } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
const hill = plainSlope(13), D = 180 / Math.PI, bend = (a, b, c) => a.clone().sub(b).angleTo(c.clone().sub(b)) * D;
// Two linked turns, first one way and then the other, seen from the hill: x is across it and y is up.
function turns(o, amp = .8) {
  const r = makeRider({ cm: 178, kg: 74, ...o }), board = o.sport === 'board', out = [];
  const p = Object.assign(spawn(hill, 40, 0), { going: true, level: 'beginner', board, goofy: !!o.goofy, v: 11 }); p.grade = hill.pitch(p.s); p.vy = p.v * p.grade;
  for (let i = 0; i < 480; i++) { const a = Math.sin(2 * Math.PI * i / 60 / 3.2); p.move = Math.sign(a) * Math.min(1, Math.abs(a) * 1.6) * amp; p.v = 11; advance(p, hill, 1 / 60, board, !!o.poles); animateRide(p, r, hill);
    if (i < 200) continue; r.root.updateMatrixWorld(true); const j = r.joints(), w = v => r.body.localToWorld(v.clone());
    out.push({ edge: p.edge, turn: p.turn, knee: [0, 1].map(k => bend(j.hips[k], j.knees[k], j.feet[k])), hip: w(j.hip), neck: w(j.neck), feet: j.feet.map(w), hands: j.hands.map(w), rel: [0, 1].map(k => w(j.hands[k]).sub(w(j.neck))), pelvis: -Math.atan2(w(j.hips[0]).y - w(j.hips[1]).y, w(j.hips[0]).x - w(j.hips[1]).x) * D, apart: j.hands[0].distanceTo(j.hands[1]) }); }
  r.dispose(); return out;
}
const lean = (a, b) => Math.atan2(b.x - a.x, b.y - a.y) * D, mid = f => f[0].clone().add(f[1]).multiplyScalar(.5);
for (const poles of [true, false]) test('Skis carve with the legs, ' + (poles ? 'poles in hand' : 'no poles'), () => {
  const all = turns({ sport: 'ski', poles }), deep = all.filter(f => Math.abs(f.edge) > .95 && Math.abs(f.turn) < .35); assert.ok(deep.length > 10);
  for (const f of deep) { const inside = f.edge > 0 ? 0 : 1, legs = lean(mid(f.feet), f.hip) * Math.sign(f.edge), chest = lean(f.hip, f.neck) * Math.sign(f.edge);
    assert.ok(legs > 35, 'legs lean ' + legs.toFixed()); assert.ok(chest > 5 && chest < 30 && chest < legs - 10, `chest leans ${chest.toFixed()} over legs at ${legs.toFixed()}`);
    // The bend between legs and chest is shared with the hips: a waist only bends about 25 degrees sideways, and the pelvis can't lie flat along with the legs.
    const waist = Math.abs(f.pelvis - lean(f.hip, f.neck)); assert.ok(waist < 27, 'folded at the waist by ' + waist.toFixed()); assert.ok(f.hip.y - mid(f.feet).y > .47, 'sits down in the turn, hips ' + (f.hip.y - mid(f.feet).y).toFixed(2));
    assert.ok(f.knee[1 - inside] > 115 && f.knee[1 - inside] < 160, 'outside knee ' + f.knee[1 - inside].toFixed()); assert.ok(f.knee[inside] < f.knee[1 - inside] - 25, 'inside knee ' + f.knee[inside].toFixed());
    // Hands level with each other and wider than the shoulders, never up at the ears or stuck to a knee.
    assert.ok(Math.abs(f.hands[0].y - f.hands[1].y) < .32, 'hands uneven by ' + (f.hands[0].y - f.hands[1].y).toFixed(2)); assert.ok(f.apart > .55, 'hands ' + f.apart.toFixed(2) + ' apart');
    for (const h of f.hands) assert.ok(h.y < f.neck.y - .08, 'hand as high as the neck'); }
});
for (const poles of [true, false]) test('Going into the next turn the chest goes along with the legs, it does not fall in ahead of them, ' + (poles ? 'poles in hand' : 'no poles'), () => {
  let most = 0; for (const f of turns({ sport: 'ski', poles })) most = Math.max(most, (lean(f.hip, f.neck) - lean(mid(f.feet), f.hip)) * Math.sign(f.edge)); assert.ok(most < 24, 'chest ahead by ' + most.toFixed());
});
// Seen along the skis with up as up: an elbow that tucks in under the ribs sends the forearm out sideways, like an arm bent the wrong way.
for (const poles of [true, false]) test('In a carve the elbows point out and back, and the hands stay out in front, ' + (poles ? 'poles in hand' : 'no poles'), () => {
  const r = makeRider({ sport: 'ski', cm: 178, kg: 74, poles }), p = Object.assign(spawn(hill, 40, 0), { going: true, level: 'beginner', v: 11 }); p.grade = hill.pitch(p.s); p.vy = p.v * p.grade; let seen = 0;
  for (let i = 0; i < 480; i++) { p.move = Math.sin(2 * Math.PI * i / 60 / 3.2) * .9; p.v = 11; advance(p, hill, 1 / 60, false, poles); animateRide(p, r, hill); if (i < 200 || Math.abs(p.edge) < .5) continue; seen++; r.root.updateMatrixWorld(true);
    const j = r.joints(), C = Math.cos(p.turn), S = Math.sin(p.turn), along = v => { const q = r.body.localToWorld(v.clone()).sub(r.root.position); return q.set(q.x * C - q.z * S, q.y, q.x * S + q.z * C); };
    for (const k of [0, 1]) { const s = k ? -1 : 1, sh = along(j.shoulders[k]), e = along(j.elbows[k]), h = along(j.hands[k]), line = h.clone().sub(sh).normalize(), off = e.clone().sub(sh); off.addScaledVector(line, -off.dot(line)).normalize(); const at = ` (hand ${k}, edge ${p.edge.toFixed(2)})`;
      assert.ok(off.x * s > .1, 'elbow tucked in by ' + (-off.x * s).toFixed(2) + at); assert.ok(off.z < -.5, 'elbow not behind the arm, ' + off.z.toFixed(2) + at); assert.ok(e.y < sh.y - .05, 'elbow as high as the shoulder' + at);
      assert.ok((h.x - sh.x) * s > .1, 'hand in front of the belly' + at); assert.ok(h.z > e.z, 'forearm points back' + at); assert.ok(bend(sh, e, h) > 90, 'arm folded to ' + bend(sh, e, h).toFixed() + at); } }
  assert.ok(seen > 60); r.dispose();
});
test('With poles the hands are carried in front, without them they hang lower', () => {
  const low = poles => { const f = turns({ sport: 'ski', poles }).filter(f => Math.abs(f.edge) > .95); return f.reduce((n, x) => n + (x.hands[0].y + x.hands[1].y) / 2 - x.neck.y, 0) / f.length; }; assert.ok(low(true) > low(false) + .04, low(true) + ' ' + low(false));
});
for (const goofy of [false, true]) test('A snowboarder presses the hips over the toe edge and sits behind the heel edge' + (goofy ? ', goofy' : ''), () => {
  const all = turns({ sport: 'board', goofy }), toe = all.filter(f => f.edge * (goofy ? -1 : 1) < -.95), heel = all.filter(f => f.edge * (goofy ? -1 : 1) > .95); assert.ok(toe.length > 10 && heel.length > 10);
  const fold = f => bend(f.neck, f.hip, mid(f.feet)), mean = (l, g) => l.reduce((n, f) => n + g(f), 0) / l.length, knees = f => (f.knee[0] + f.knee[1]) / 2;
  assert.ok(mean(toe, fold) > 140, 'folds at the waist on the toes: ' + mean(toe, fold).toFixed()); assert.ok(mean(heel, fold) < mean(toe, fold) - 8, 'sits on the heels ' + mean(heel, fold).toFixed());
  for (const l of [toe, heel]) assert.ok(mean(l, knees) > 95 && mean(l, knees) < 140, 'knees ' + mean(l, knees).toFixed());
});
test('Nothing jumps from one frame to the next', () => {
  for (const o of [{ sport: 'ski', poles: true }, { sport: 'ski' }, { sport: 'board' }]) { const all = turns(o); let most = 0; for (let i = 1; i < all.length; i++) for (const k of [0, 1]) most = Math.max(most, all[i].rel[k].distanceTo(all[i - 1].rel[k])); assert.ok(most < .09, (o.sport + ' hand moves ' + (most * 100).toFixed(1) + ' cm in a frame')); }
});
test('The hips roll from edge to edge without snapping, on the same line as before', () => {
  for (const sport of ['ski', 'board']) {
    const r = makeRider({ sport, poles: sport === 'ski', cm: 178, kg: 74 }), p = Object.assign(spawn(hill, 40, 0), { going: true, level: 'beginner', board: sport === 'board', v: 12 }); let last, most = 0, wide = 0;
    for (let i = 0; i < 400; i++) { p.move = Math.floor(i / 50) % 2 ? 1 : -1; p.v = 12; advance(p, hill, 1 / 60, p.board, true); animateRide(p, r, hill); r.root.updateMatrixWorld(true);
      const j = r.joints(), w = v => r.body.localToWorld(v.clone()), x = w(j.hip).x - mid(j.feet.map(w)).x; if (i > 60) { most = Math.max(most, Math.abs(x - last) * 60); wide = Math.max(wide, Math.abs(x)); } last = x; }
    assert.ok(most < 4.2, sport + ' hips cross at ' + most.toFixed(1) + ' m/s'); assert.ok(wide > .5, 'still lean right over: ' + wide.toFixed(2)); r.dispose();
  }
});
test('Poles go round the legs, and neither pole nor wrist jumps', () => {
  for (const sw of [false, true]) for (const [name, act] of [['straight', () => {}], ['tuck', p => { p.gas = 1; }], ['stop', (p, t) => { p.gas = t > 1 ? -1 : 0; }], ['turns', (p, t) => { p.move = Math.sin(t * 2.4); }]]) {
    const r = makeRider({ sport: 'ski', poles: true, cm: 178, kg: 74 }), p = Object.assign(spawn(hill, 40, 0), { going: true, level: 'beginner', v: 12, heading: sw ? Math.PI : 0, yaw: sw ? Math.PI : 0 }); const V = (x, y, z) => r.hands[0].position.clone().set(x, y, z); let inside = 0, all = 0, jump = 0; const was = [];
    for (let i = 0; i < 180; i++) { act(p, i / 60); advance(p, hill, 1 / 60, false, true); animateRide(p, r, hill); r.cloth(1 / 60); if (i < 30) continue; const j = r.joints(), long = r.H * .66;
      r.poles.forEach((m, h) => { all++; const way = V(0, 1, 0).applyQuaternion(m.quaternion); if (was[h]) jump = Math.max(jump, was[h].angleTo(way) * D); was[h] = way; let deep = 1;
        for (let k = .15; k < 1; k += .1) { const at = V(0, (k - .5) * long, 0).applyQuaternion(m.quaternion).add(m.position);
          for (const s of [0, 1]) for (const [a, b] of [[j.hips[s], j.knees[s]], [j.knees[s], j.feet[s]]]) { const ab = b.clone().sub(a), t = Math.max(0, Math.min(1, at.clone().sub(a).dot(ab) / ab.lengthSq())); deep = Math.min(deep, at.distanceTo(a.clone().addScaledVector(ab, t)) - .035 * r.H); } }
        if (deep < 0) inside++; }); }
    assert.ok(inside / all < .06, `${sw ? 'switch ' : ''}${name}: a pole is inside a leg in ${(inside / all * 100).toFixed()}% of pictures`); assert.ok(jump < 20, name + ' pole jumps ' + jump.toFixed()); r.dispose();
  }
});
