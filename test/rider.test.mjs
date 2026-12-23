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

test('swaps leave and reconnect with the rail and finish facing downhill', () => {
  const r = makeRider({ sport: 'ski' });
  for (const id of ['swap','pretz','double-swap']) {
    const m = T.byId[id].motion;
    for (const start of m.second ? [10.7,13.75] : [12]) {
      assert.equal(perform(r,m,start-.1,0).grind,1);
      assert.ok(perform(r,m,start+.8,0).y>.75);
      assert.equal(perform(r,m,start+1.7,0).grind,1);
    }
    const end=perform(r,m,22,0);
    assert.ok(Math.cos(end.yaw)>.999);
    assert.equal(end.y,0);
  }
  r.dispose();
});
test('the outside ski guide alternates and disappears at edge change',()=>{
  const r=makeRider({sport:'ski'}), m={...T.byId.parallel.motion,guide:true};
  for (const [d,side] of [[3,1],[Math.PI/.45,0],[10,-1]]) {
    perform(r,m,d,0);
    const markers=[];
    r.root.traverse(o=>{if(o.material?.color?.getHexString()==='ff3800' && o.visible) markers.push(Math.sign(o.parent.position.x))});
    assert.deepEqual(markers,side?[side]:[]);
  }
  r.dispose();
});
