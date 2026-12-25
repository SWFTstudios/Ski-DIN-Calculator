import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
import { makeRider, perform, RUN, grabIds, orient } from '../public/rider.js';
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

test('hands really reach the ski or board in every grab, for every size, without impossible legs',()=>{
  for(const sport of ['ski','board'])for(const id of grabIds(sport==='board'))for(const goofy of [false,true])
    for(const o of [{cm:110,kg:19},{cm:175,kg:74},{cm:200,kg:120},{cm:175,skiLen:195,boardLen:165},{cm:175,skiLen:150,boardLen:140}]){
      const r=makeRider({sport,goofy,...o}),t=r.pose({holds:{[id]:1},float:1});
      assert.ok(Math.max(...t.gap)<.02,sport+' '+id+' misses by '+Math.max(...t.gap));
      assert.ok(t.leg.every(l=>l>.12&&l<1.12),sport+' '+id+' legs '+t.leg);
      assert.equal(all(r),0);r.dispose();
    }
});
test('one grab melts into the next without a jump',()=>{
  const r=makeRider({sport:'ski'}),hand=()=>r.hands[1].position.clone();
  r.pose({holds:{mute:1}});let last=hand();
  for(let k=.02;k<=1;k+=.02){r.pose({holds:{mute:1-k,blunt:k}});const h=hand();assert.ok(h.distanceTo(last)<.09);last=h;}
  r.dispose();
});
test('a whole flip brings the rider back upright however it is tilted',()=>{
  const r=makeRider({sport:'ski'}),v=new THREE.Vector3();
  for(const axis of [0,.5,1.05,-.6])for(const yaw of [0,Math.PI,5]){orient(r,yaw,2*Math.PI,axis);v.set(0,1,0).applyQuaternion(r.spin.quaternion);assert.ok(v.y>.999);orient(r,yaw,-1.28,axis);v.set(0,1,0).applyQuaternion(r.spin.quaternion);assert.ok(v.y>.2,'corks stay head up');}
  r.dispose();
});

test('no pose asks for more than a real ankle, knee or back can give',()=>{
  for(const sport of ['ski','board']){
    const r=makeRider({sport}),limit=sport==='ski'?45:52;
    for(const id of grabIds(sport==='board')){const b=r.pose({holds:{[id]:1},float:1}).body;assert.ok(Math.max(...b.ankles)<limit,id+' ankles '+b.ankles);assert.ok(Math.max(...b.knees)<160,id+' knees '+b.knees);}
    for(let c=0;c<=1;c+=.1){const b=r.pose({crouch:c}).body;assert.ok(b.ankles[0]>8&&b.ankles[0]<36,'boot flex '+b.ankles[0]);assert.ok(b.back>=4&&b.back<70);assert.ok(b.knees[0]<125);}
    r.dispose();
  }
});

test('the back bends as a curve and still puts the neck where the pose wants it',()=>{
  const r=makeRider({sport:'ski'}),e=new THREE.Euler(),bones=()=>{let s;r.root.traverse(o=>{if(o.isSkinnedMesh)s=o.skeleton.bones;});return s;};
  const pitch=n=>e.setFromQuaternion(bones()[n].quaternion,'YXZ').x;
  for(const lean of [.3,-.3]){
    r.pose({float:1,crouch:.5,lean});const back=r.touch.body.back*Math.PI/180,parts=[0,10,11,1].map(pitch);
    for(let i=1;i<4;i++)assert.ok(Math.abs(parts[i])>Math.abs(parts[i-1]),'each part bends further: '+parts);
    const {neck,hip}=r.joints(),line=Math.atan2(neck.z-hip.z,neck.y-hip.y);assert.ok(Math.abs(line-back)<.09,'neck line '+line+' wanted '+back);
  }
  r.dispose();
});

test('a grab turns the shoulders and hips apart, more when it is pushed',()=>{
  for(const [sport,ids] of [['ski',['mute','safety','japan','octo']],['board',['indy','mute','melon','stale']]]){
    const r=makeRider({sport});
    // measured in space, not on the ground: in a safety the body leans so far over that a turn hardly shows from above
    const line=([l,m])=>l.clone().sub(m),apart=(id,tweak)=>{r.pose({holds:{[id]:1},float:1,tweak});const j=r.joints();return line(j.shoulders).angleTo(line(j.hips))*180/Math.PI;};
    for(const id of ids){const held=apart(id,0),pushed=apart(id,1);assert.ok(pushed>30&&pushed>held*1.25,`${id} held ${held} pushed ${pushed}`);}
    r.dispose();
  }
});
test('no grab wrings a sleeve',()=>{
  for(const sport of ['ski','board'])for(const goofy of [false,true]){
    const r=makeRider({sport,goofy});let bones;r.root.traverse(o=>{if(o.isSkinnedMesh)bones=o.skeleton.bones;});
    for(const id of grabIds(sport==='board'))for(const w of [.5,1]){r.pose({holds:{[id]:w},float:1});
      for(const i of [0,1]){const q=bones[6+i].quaternion.clone().invert().multiply(bones[8+i].quaternion),t=2*Math.atan2(Math.abs(q.y),Math.abs(q.w))*180/Math.PI;assert.ok(t<90,`${sport} ${id} sleeve twist ${t}`);}}
    r.dispose();
  }
});
