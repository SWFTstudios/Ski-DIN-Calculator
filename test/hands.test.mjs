// Hands: the right way round, really holding what they hold, and never snapping from one shape to another.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { unpackHands, mitt, PAIRS } from '../public/gloves.js'; import { makeRider, grabIds, grabInfo } from '../public/rider.js';
const b = fs.readFileSync(new URL('../public/cloth/hands.cloth', import.meta.url)); unpackHands(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
const turned = (r, i, x, y, z) => r.hands[i].position.clone().set(x, y, z).applyQuaternion(r.hands[i].quaternion);

test('The left hand is a left hand and the right hand a right one: thumbs in front, palms to the body', () => {
  for (const hands of PAIRS) for (const side of [1, -1]) { const g = mitt(1, side, { hands, mitts: '#333333', skin: '#c98d62' }), p = g.attributes.position; let palm = 0, thumb = -1;
    for (let i = 0; i < p.count; i++) { if (p.getY(i) < -.085) palm = Math.abs(p.getX(i)) > Math.abs(palm) ? p.getX(i) : palm; if (p.getY(i) < -.03 && p.getY(i) > -.06) thumb = Math.max(thumb, p.getZ(i)); }
    assert.ok(palm * side < 0, `${hands} ${side}: fingers curl toward the palm`); assert.ok(thumb > .03, hands + ' thumb is in front');
    assert.equal(g.morphAttributes.position.length, 2); assert.ok(g.attributes.position.array.every(Number.isFinite) && g.morphAttributes.position.every(m => m.array.every(Number.isFinite)), hands); }
  for (const sport of ['ski', 'board']) for (const poles of [false, true]) { const r = makeRider({ sport, poles }); r.pose({ crouch: .3 }); for (const i of [0, 1]) { const s = i ? -1 : 1; assert.ok(r.hands[i].position.x * s > 0, 'hands[' + i + '] is on its own side'); assert.ok(turned(r, i, -s, 0, 0).x * s < -.3 || turned(r, i, -s, 0, 0).y < -.5, `${sport}${poles ? ' with poles' : ''}: palm ${i} faces in or down`); } r.dispose(); }
});
test('In every grab the fingers are on the edge they hold, and the wrist bends no further than a wrist can', () => {
  const bad = []; for (const sport of ['ski', 'board']) for (const cm of [150, 178, 198]) { const r = makeRider({ sport, cm, kg: 22 * (cm / 100) ** 2 });
    for (const id of grabIds(sport === 'board')) for (const bone of [0, .5, 1]) { const { off } = r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, bone }), j = r.joints(), g = grabInfo(sport === 'board', id);
      for (const i of [0, 1]) { if (off[i] > .06) bad.push(`${id} ${cm} ${bone}: hand ${i} is ${(off[i] * 100).toFixed(0)} cm off`); const bend = turned(r, i, 0, -1, 0).angleTo(j.hands[i].clone().sub(j.elbows[i])) * 180 / Math.PI; if (bend > 70) bad.push(`${id} ${cm}: wrist ${i} bends ${bend.toFixed(0)} degrees`); } } r.dispose(); }
  assert.deepEqual(bad, []);
});
test('Hands move into a grab and out of it without a jump', () => {
  const bad = []; for (const sport of ['ski', 'board']) { const r = makeRider({ sport }); for (const id of grabIds(sport === 'board')) { let was = null; for (let k = 0; k <= 200; k++) { r.pose({ holds: { [id]: k / 200 }, float: 1, crouch: .5 }); const now = [0, 1].map(i => [r.hands[i].position.clone(), r.hands[i].quaternion.clone()]);
    if (was) for (const i of [0, 1]) { const d = now[i][0].distanceTo(was[i][0]) * 100, a = now[i][1].angleTo(was[i][1]) * 180 / Math.PI; if (d > 4 || a > 12) bad.push(`${id} hand ${i} at ${k / 200}: ${d.toFixed(1)} cm, ${a.toFixed(0)} degrees`); } was = now; } } r.dispose(); }
  assert.deepEqual(bad, []);
});
