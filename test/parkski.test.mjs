// How a park skier carries the arms and feet round a trick, with poles and with empty hands: see the notes at the top of public/parkski.js.
import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { spawn, advance, animateRide, loadPad, release } from '../public/freeride.js'; import { plainSlope } from '../public/course.js';
const hill = plainSlope(12, [{ kind: 'jump', name: 'Big jump', s: 120, x: 0, h: 3.2, angle: 28, table: 14, land: 34, width: 7, step: 14 }]);
// One jump, from the run-in until two seconds after the landing. `stick` is held to one side on the way up, `turn` in the air.
function ride({ poles = true, board = false, stick = 0, turn = 0 } = {}) {
  const r = makeRider({ sport: board ? 'board' : 'ski', poles: poles && !board, cm: 178, kg: 74 }), out = [], p = Object.assign(spawn(hill, 78, 0), { own: true, going: true, level: 'intermediate', board, v: 14.5 });
  p.grade = hill.pitch(p.s); p.y = hill.height(p.s, 0); p.vy = p.v * p.grade / Math.hypot(1, p.grade); let gone = 0, down = 0;
  for (let i = 0; i < 600 && down < 2; i++) {
    const left = p.surface === 'snow' && !gone ? p.lipIn ?? 9 : 9; p.move = left < .75 ? stick : 0;
    if (left < .5 && !p.held && !p.windup) loadPad(p, 0, 0, hill); if (p.popNow && p.held) release(p, hill);
    if (p.surface === 'air') { gone += 1 / 60; if (gone > .05 && gone < .8) p.move = turn; } else if (gone) down += 1 / 60;
    advance(p, hill, 1 / 60, board, poles && !board); animateRide(p, r, hill); r.root.updateMatrixWorld(true); const j = r.joints();
    // in the body's own space: y up, and ahead measured from the middle of the shoulders
    const mid = j.shoulders[0].clone().add(j.shoulders[1]).multiplyScalar(.5);
    out.push({ at: gone ? down ? 10 + down : gone : -(p.lipIn ?? 9), s: p.s, x: p.x, y: p.y, v: p.v, set: p.set, stag: p.staggered, feet: j.feet[0].z - j.feet[1].z, hands: j.hands.map(h => h.clone().sub(mid)), low: j.hands.map(h => h.y - Math.min(j.feet[0].y, j.feet[1].y)), width: Math.abs(j.hands[0].x - j.hands[1].x), fell: p.down > 0 });
  }
  r.dispose(); return out;
}
const near = (all, t) => all.reduce((a, b) => Math.abs(b.at - t) < Math.abs(a.at - t) ? b : a), high = f => Math.max(...f.hands.map(h => h.y));
for (const poles of [true, false]) {
  const say = poles ? 'with poles' : 'with empty hands', all = ride({ poles });
  test('One ski rides a little ahead, and no further than half a boot, ' + say, () => {
    assert.ok(Math.abs(near(all, -1.3).stag) > .2, 'run-in ' + near(all, -1.3).stag); assert.ok(Math.abs(near(all, -.1).stag) > Math.abs(near(all, -1.3).stag), 'further at the lip');
    for (const f of all) assert.ok(Math.abs(f.stag) <= 1); assert.ok(!all.some(f => f.fell));
  });
  test('The arms go down and back before the lip and lead off it, ' + say, () => {
    const back = near(all, -.18), off = near(all, .2); assert.ok(Math.max(...back.hands.map(h => h.y)) < -.36, 'low ' + high(back)); assert.ok(high(off) > high(back) + .25, `swings up ${high(back).toFixed(2)} to ${high(off).toFixed(2)}`);
  });
  test('After the landing the hands come down in front of the knees before you stand up, ' + say, () => {
    const bow = near(all, 10.7); for (const h of bow.hands) assert.ok(h.y < -.25, 'hand ' + h.y.toFixed(2)); assert.ok(bow.width < .98, 'width ' + bow.width.toFixed(2));
  });
}
test('Empty hands fly wider than hands with poles', () => { const a = near(ride({ poles: false, turn: 1 }), .25), b = near(ride({ turn: 1 }), .25); assert.ok(a.width > b.width, a.width + ' ' + b.width); });
test('Wound right up with empty hands, you fold down and a hand hangs by the boots', () => {
  for (const stick of [1, -1]) { const all = ride({ poles: false, stick, turn: stick }), low = Math.min(...all.filter(f => f.at < 0 && f.at > -.5).flatMap(f => f.low)); assert.ok(low > .1 && low < .52, 'lowest hand ' + low.toFixed(2)); }
});
test('None of it changes where you go, and a snowboarder has none of it', () => {
  for (const f of ride({ board: true })) assert.equal(f.stag, 0);
  const a = ride({ poles: true }), b = ride({ poles: false }); for (let i = 0; i < 100; i++) assert.ok(Math.abs(a[i].x - b[i].x) < 1e-9 && a[i].x === 0, 'sideways');
});
test('Nothing jumps from one frame to the next', () => {
  for (const o of [{}, { poles: false }, { turn: 1 }, { poles: false, turn: -1 }, { poles: false, stick: 1, turn: 1 }]) { const all = ride(o); for (let i = 1; i < all.length; i++) for (const k of [0, 1]) { const m = all[i].hands[k].distanceTo(all[i - 1].hands[k]); assert.ok(m < .2, `${JSON.stringify(o)} hand ${m.toFixed(2)} at ${all[i].at.toFixed(2)}`); } }
});
