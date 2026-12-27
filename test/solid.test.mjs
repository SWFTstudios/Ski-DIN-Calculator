// Legs, arms, boots, skis, boards and poles are solid: nothing goes through anything else. `node tools/solid/measure.mjs` shows every clash in every move.
import test from 'node:test'; import assert from 'node:assert/strict';
import { MOVES, moveById } from '../public/movelist.js'; import { makeRider, grabIds, grabInfo } from '../public/rider.js';
import { clashes, check, apart } from '../tools/solid/measure.mjs'; import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z);
test('the measuring stick itself is right', () => {
  assert.ok(Math.abs(apart(V(0, 0, 0), V(1, 0, 0), V(.5, .3, -1), V(.5, .3, 1)) - .3) < 1e-9);
  assert.ok(Math.abs(apart(V(0, 0, 0), V(1, 0, 0), V(2, 0, 0), V(3, 0, 0)) - 1) < 1e-9);
});
for (const sport of ['ski', 'board']) test(sport + ' grabs keep legs, arms and gear apart while they are held and tweaked', () => {
  const bad = [], board = sport === 'board';
  for (const cm of [150, 178, 198]) { const r = makeRider({ sport, cm, kg: 22 * (cm / 100) ** 2, poles: !board, draped: false });
    for (const id of grabIds(board)) for (const bone of [0, .5, 1]) { if (bone && !grabInfo(board, id).tw) continue;
      r.pose({ holds: { [id]: 1 }, float: 1, crouch: .5, tweak: .5 + bone / 2, bone });
      for (const [k, d] of Object.entries(clashes(r))) if (d > 3) bad.push(`${id} ${cm} tweaked ${bone}: ${k} ${d.toFixed(1)} cm`); }
    r.dispose(); }
  assert.deepEqual(bad, []);
});
// Fast limbs may brush for a moment. What may not happen is one thing staying inside another where you can see it.
const RIDE = ['cruise', 'pizza', 'hockey-stop', 'switch', 'march', 'chop', 'spin-540', 'front-swap', 'b-spin-540', 'b-carves', 'grab-japan', 'grab-japan-tweaked', 'grab-mute', 'b-grab-method', 'b-grab-indy-tweaked'].filter(moveById);
for (let n = 0; n < 3; n++) test('riding never leaves a leg, an arm or a ski inside another, part ' + (n + 1), async () => {
  const bad = []; for (const id of RIDE.filter((_, i) => i % 3 === n)) { const held = {};
    await check(moveById(id), {}, (t, now) => { for (const k of new Set([...Object.keys(held), ...Object.keys(now)])) { held[k] = now[k] > 4.5 ? (held[k] || 0) + 1 : 0; if (held[k] === 9) bad.push(`${id}: ${k} at ${t.toFixed(2)} s`); if (now[k] > 13) bad.push(`${id}: ${k} ${now[k].toFixed(1)} cm at ${t.toFixed(2)} s`); } }); }
  assert.deepEqual(bad, []);
});
