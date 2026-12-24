import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { Vector3 } from '../public/vendor/three-0.170.0.module.min.js';
const hands = r => r.joints().hands.map(h => h.clone()), far = (a, b) => Math.max(...a.map((p, i) => p.distanceTo(b[i])));
const go = (r, s, sec, move) => { for (let t = 0; t < sec; t += 1 / 60) { r.pose({ crouch: .3, arms: .3 }); move?.(t); r.cloth(1 / 60); } };
test('the pose is exact until time passes, then settles back to it', () => { for (const sport of ['ski', 'board']) {
  const r = makeRider({ sport, poles: true }), calm = (r.pose({ crouch: .3, arms: .3 }), hands(r)); r.cloth(0); assert.equal(far(calm, hands(r)), 0);
  go(r, 0, 1); assert.ok(far(calm, hands(r)) < .003, 'still when nothing moves');
  let most = 0; go(r, 0, .8, t => { r.root.position.y = Math.sin(t * 9) * .3; most = Math.max(most, far(calm, hands(r))); }); go(r, 0, .05, () => {}); most = Math.max(most, far(calm, hands(r)));
  assert.ok(most > .02 && most < .35, sport + ' arms swing when shaken: ' + most); r.root.position.y = 0; go(r, 0, 4); assert.ok(far(calm, hands(r)) < .004, 'and settle'); r.dispose(); } });
test('looseness survives long frames, jumps across the map and grabs', () => { for (const sport of ['ski', 'board']) { const r = makeRider({ sport, poles: true });
  for (let i = 0; i < 200; i++) { r.pose({ crouch: (i % 7) / 7, float: i % 40 > 20 ? 1 : 0, ...(i % 40 > 25 ? { grab: sport === 'ski' ? 'mute' : 'indy', grabK: 1 } : {}) }); r.spin.rotation.y += .4; if (i % 50 === 0) r.root.position.z += 80; r.root.position.x = Math.sin(i) * .8; r.cloth(i % 11 ? .016 : .3);
    if (i % 40 > 25) assert.ok(r.touch.gap.every(g => g < .05), sport + ' hand stays on the grab');
    r.body.traverse(o => assert.ok(Number.isFinite(o.position.length() + o.quaternion.length()))); } r.dispose(); } });
test('toe edge and heel edge are different shapes', () => { const r = makeRider({ sport: 'board' }), hip = edge => { r.pose({ crouch: .45, edge }); return [r.joints().hip.z, r.touch.body.back]; }; const [t, a] = hip(1), [h, b] = hip(-1); assert.ok(t > h + .15, 'hips go over the edge you are on'); assert.ok(b > a + 15, 'chest up on the toes, folded on the heels'); });
test('A rider that has not moved yet is drawn exactly as posed',async()=>{
  const {clothe}=await import('../public/body.js');assert.ok(clothe);
  const r=makeRider({cm:178,kg:74});r.pose({});let seen=0;
  r.root.traverse(m=>[].concat(m.material||[]).forEach(x=>{const s={uniforms:{},vertexShader:'',fragmentShader:''};x.onBeforeCompile?.(s);if(s.uniforms.cling){seen++;for(const v of s.uniforms.cling.value)assert.equal(v.length(),0);}}));
  assert.ok(seen);
});
