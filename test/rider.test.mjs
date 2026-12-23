import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { makeRider, perform, RUN } from '../public/rider.js';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
const T = createRequire(import.meta.url)('../public/tricks.js');
const sizes = [{ cm: 110, kg: 19 }, { cm: 182, kg: 86 }, { cm: 200, kg: 140 }], all = r => { r.root.updateMatrixWorld(true); let bad = 0; r.root.traverse(o => { if (o.matrixWorld.elements.some(n => !Number.isFinite(n))) bad++; }); return bad; };
test('every trick animates cleanly for small, average and big riders, both stances', () => {
  for (const t of T.all) for (const s of sizes) for (const goofy of [false, true]) { const r = makeRider({ ...s, sport: t.sport, goofy, poles: true });
    for (let d = 0; d <= (RUN[t.motion.kind] || 30); d += 1.3) { const o = perform(r, t.motion, d, d / 6); assert.equal(all(r), 0, `${t.id} ${d}`); assert.ok(r.root.position.y > -.4 && r.root.position.y < 7, `${t.id} height ${r.root.position.y} at ${d}`); assert.ok(Number.isFinite(o.yaw)); } r.dispose(); }
});
test('turns lean to the inside', () => { const up = new THREE.Vector3();
  for (const id of ['parallel', 'carve', 'switch', 'b-turn', 'b-switch']) { const r = makeRider({ sport: T.byId[id].sport }); for (let d = 0; d < 28; d += 1) { const o = perform(r, T.byId[id].motion, d, 0); if (Math.abs(o.x) < 1) continue; r.root.updateMatrixWorld(true); up.set(0, 1, 0).transformDirection(r.root.matrixWorld); assert.ok(up.x * o.x < 0, id); } } });
test('nose points up the ramp going forward and in switch', () => { const v = new THREE.Vector3(); for (const [id, z] of [['360', 1], ['sw180', -1]]) { const r = makeRider({ sport: 'ski' }); perform(r, T.byId[id].motion, 9.9, 0); r.root.updateMatrixWorld(true); v.set(0, 0, z).transformDirection(r.spin.matrixWorld); assert.ok(v.y > .2 && v.z > .5, id); } });
