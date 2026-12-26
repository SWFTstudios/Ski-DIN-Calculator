import test from 'node:test'; import assert from 'node:assert/strict';
import { makeRider } from '../public/rider.js'; import { Vector3 } from '../public/vendor/three-0.170.0.module.min.js';
import { breeze, handle, HANDLE } from '../public/flow.js';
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
test('Clothes float in the air and are pressed down by a landing',()=>{
  const r=makeRider({sport:'board'});let u;
  r.root.traverse(m=>[].concat(m.material||[]).forEach(x=>{const s={uniforms:{},vertexShader:'',fragmentShader:''};x.onBeforeCompile?.(s);if(s.uniforms.air)u=s.uniforms;}));
  let y=0,vy=0;const step=(n,g)=>{for(let i=0;i<n;i++){vy+=g/60;y+=vy/60;r.pose({crouch:.3});r.root.position.y=y;r.cloth(1/60);}};
  step(30,0);const rest=u.air.value.z, heavy=u.fall.value.length();
  step(30,-9.81);const lift=u.air.value.z, light=u.fall.value.length();
  assert.ok(lift>rest+.4,'the hem lifts: '+lift);assert.ok(light<heavy*.5);
  step(18,vy*-60/18);assert.ok(u.air.value.z<lift-.3,'and drops again');assert.ok(u.fall.value.length()>heavy);
  r.dispose();
});
test('Every clothes shader keeps its #defines at the start of a line',async()=>{
  const {clothe}=await import('../public/body.js');assert.ok(clothe);const common='#include <common>\n#include <begin_vertex>\n#include <map_fragment>';
  const r=makeRider({legs:'sherpa',cut:'sherpa'});let seen=0;
  r.root.traverse(m=>[].concat(m.material||[]).forEach(x=>{const s={uniforms:{},vertexShader:common,fragmentShader:common};x.onBeforeCompile?.(s);if(!s.uniforms.cling)return;seen++;for(const t of [s.vertexShader,s.fragmentShader])assert.ok(!/^[^\n]*[;)}] *#(define|if|endif|include)/m.test(t));}));
  assert.ok(seen);r.dispose();
});
const dressed = o => { const r = makeRider({ sport: 'ski', poles: true, ...o }); let u; r.root.traverse(m => [].concat(m.material || []).forEach(x => { const s = { uniforms: {}, vertexShader: '', fragmentShader: '' }; x.onBeforeCompile?.(s); if (s.uniforms.cling) u = s.uniforms; })); return [r, u]; };
const ride = (r, sec, move, sky) => { for (let i = 0; i < sec * 60; i++) { r.pose({ crouch: .3, arms: .3 }); move(i / 60); r.root.updateMatrixWorld(true); r.cloth(1 / 60, sky?.(i / 60)); } };
test('at speed the back of the jacket lifts and the front is pressed flat, more on a shell than on a puffer', () => {
  const back = cut => { const [r, u] = dressed({ cut }); ride(r, 2, t => { r.root.position.z = 15 * t; }); const c = u.cling.value, H = 1.75; assert.ok(c[0].z < .001 && c[0].z > -.02 * H, cut + ' front stays on the body: ' + c[0].z); r.dispose(); return -c[4].z; };
  const shell = back('shell'), puffer = back('puffer'); assert.ok(shell > .03 && shell < .15, 'shell ' + shell); assert.ok(puffer < shell * .5, 'puffer ' + puffer); });
test('gusts move the clothes of a rider who stands still, and still air does not', () => {
  const stir = sky => { const [r, u] = dressed({ cut: 'shell' }); let most = 0; ride(r, 12, () => { most = Math.max(most, ...u.cling.value.map(v => v.length())); }, sky); r.dispose(); return most; };
  const w = new Vector3(); assert.ok(stir(t => ({ wind: breeze(t, w) })) > .004); assert.equal(stir(), 0); });
test('a spin winds the hem up and it swings back past when the spin stops', () => {
  const [r, u] = dressed({ cut: 'hoodie' }), swirl = () => u.cling.value[2].z; // the left side of the hem, along the way it turns
  ride(r, .5, () => { r.spin.rotation.y += .1; }); const wound = swirl(); assert.ok(Math.abs(wound) > .01, 'winds up ' + wound); let past = 0; ride(r, .6, () => { past = Math.max(past, -Math.sign(wound) * swirl()); }); assert.ok(past > .004, 'and swings past ' + past); r.dispose(); });
test('deep snow holds the pant legs, and the hem never lifts clear of the pants', () => {
  const [r, u] = dressed({ cut: 'shell' }), snow = () => .4; ride(r, 1, t => { r.root.position.z = 2 * t; }, () => ({ snow })); assert.ok(u.buried.value.x > .5 && u.buried.value.y > .5); ride(r, .2, () => {}, () => ({ snow: () => -1 })); assert.equal(u.buried.value.x, 0);
  let y = 0, vy = 5; ride(r, 1, () => { vy -= 9.81 / 60; y += vy / 60; r.root.position.y = y; for (const v of u.cling.value.slice(0, 8)) assert.ok(v.y < .035, 'hem ' + v.y); }); r.dispose(); });
test('every fabric a rider can wear says how it moves', () => { for (const k of Object.keys(HANDLE)) for (const n of ['spring', 'calm', 'air', 'give', 'flap', 'fine']) assert.ok(HANDLE[k][n] > 0, k + ' ' + n); assert.equal(handle('something new'), HANDLE.canvas); });
