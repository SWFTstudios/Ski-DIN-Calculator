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
    out.push({ edge: p.edge, turn: p.turn, knee: [0, 1].map(k => bend(j.hips[k], j.knees[k], j.feet[k])), hip: w(j.hip), neck: w(j.neck), feet: j.feet.map(w), hands: j.hands.map(w), rel: [0, 1].map(k => w(j.hands[k]).sub(w(j.neck))), apart: j.hands[0].distanceTo(j.hands[1]) }); }
  r.dispose(); return out;
}
const lean = (a, b) => Math.atan2(b.x - a.x, b.y - a.y) * D, mid = f => f[0].clone().add(f[1]).multiplyScalar(.5);
for (const poles of [true, false]) test('Skis carve with the legs, ' + (poles ? 'poles in hand' : 'no poles'), () => {
  const all = turns({ sport: 'ski', poles }), deep = all.filter(f => Math.abs(f.edge) > .95 && Math.abs(f.turn) < .35); assert.ok(deep.length > 10);
  for (const f of deep) { const inside = f.edge > 0 ? 0 : 1, legs = lean(mid(f.feet), f.hip) * Math.sign(f.edge), chest = lean(f.hip, f.neck) * Math.sign(f.edge);
    assert.ok(legs > 35, 'legs lean ' + legs.toFixed()); assert.ok(Math.abs(chest) < 22, 'chest leans ' + chest.toFixed());
    assert.ok(f.knee[1 - inside] > 115 && f.knee[1 - inside] < 160, 'outside knee ' + f.knee[1 - inside].toFixed()); assert.ok(f.knee[inside] < f.knee[1 - inside] - 25, 'inside knee ' + f.knee[inside].toFixed());
    // Hands level with each other and wider than the shoulders, never up at the ears or stuck to a knee.
    assert.ok(Math.abs(f.hands[0].y - f.hands[1].y) < .32, 'hands uneven by ' + (f.hands[0].y - f.hands[1].y).toFixed(2)); assert.ok(f.apart > .55, 'hands ' + f.apart.toFixed(2) + ' apart');
    for (const h of f.hands) assert.ok(h.y < f.neck.y - .08, 'hand as high as the neck'); }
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
