// Arms with nothing to do: loose at the elbow, close to the body, on the thighs, by the sides or behind the back (easy.js).
import test from 'node:test';import assert from 'node:assert/strict';
import {makeRider} from '../public/rider.js';import {spawn,advance,animateRide} from '../public/freeride.js';import {plainSlope} from '../public/course.js';
const hill=plainSlope(8), flat=plainSlope(0);
function ride({sport='ski',poles=false,secs=3,v=11,on=hill,act}){
  const r=makeRider({sport,poles}), board=sport==='board', p=Object.assign(spawn(on,5,0),{own:true,going:true,v,board});let last=null, fast=0;
  for(let i=0;i<secs*60;i++){p.gas=.4;act?.(p,i/60);advance(p,on,1/60,board,poles);animateRide(p,r,on);r.cloth(1/60);
    const h=r.joints().hands.map(q=>q.clone().sub(r.joints().hip));if(last&&i>30)fast=Math.max(fast,...h.map((q,k)=>q.distanceTo(last[k])*60));last=h;}
  const j=r.joints(), angle=i=>{const a=j.shoulders[i].clone().sub(j.elbows[i]), b=j.hands[i].clone().sub(j.elbows[i]);return a.angleTo(b)*180/Math.PI;};
  return {r,p,j,H:r.H,fast,bend:[angle(0),angle(1)],out:[0,1].map(i=>Math.abs(j.hands[i].x-j.shoulders[i].x)/r.H)};
}
const letGo=p=>{p.gas=0;p.move=0;};
test('Leaning in for speed without poles the hands are ready in front at the waist, elbows by the ribs, chest up',()=>{
  const {j,H,bend,out}=ride({}), lean=Math.atan2(j.neck.z-j.hip.z,j.neck.y-j.hip.y)*180/Math.PI;
  for(const i of [0,1]){
    assert.ok(bend[i]>95&&bend[i]<140,`elbow ${bend[i]}`);assert.ok(out[i]<.09,`hand ${out[i]} out`);assert.ok(j.hands[i].z-j.hip.z>.08*H,'in front');
    assert.ok(Math.abs(j.hands[i].y-j.hip.y)<.08*H,'at the waist');assert.ok(Math.abs(j.elbows[i].x-j.shoulders[i].x)<.09*H,'elbow in');
  }
  assert.ok(lean>8&&lean<28,`a bit forward, not hunched: ${lean}`);
});
test('With poles the elbows stay by the ribs, bent about square, hands in front',()=>{
  const {j,H,bend,out}=ride({poles:true});
  for(const i of [0,1]){assert.ok(bend[i]>80&&bend[i]<125,`elbow ${bend[i]}`);assert.ok(out[i]<.09,`hand ${out[i]} out`);assert.ok(j.hands[i].z-j.shoulders[i].z>.08*H,'in front');assert.ok(Math.abs(j.elbows[i].x-j.shoulders[i].x)<.09*H,'elbow in');}
});
test('Let go of the controls and the arms drop to the sides, then meet behind the back, riding or waiting',()=>{
  for(const sport of ['ski','board'])for(const poles of sport==='ski'?[false,true]:[false])for(const [on,v] of [[hill,10],[flat,0]]){
    const soon=ride({sport,poles,on,v,secs:3.4,act:letGo}), late=ride({sport,poles,on,v,secs:8,act:letGo}), name=`${sport} ${poles} ${v}`;
    assert.equal(late.p.surface,'snow');
    for(const i of [0,1]){assert.ok(soon.bend[i]>128,`${name} elbow ${soon.bend[i]}`);assert.ok(soon.j.hands[i].y<soon.j.shoulders[i].y-.26*soon.H,name+' hangs');}
    assert.ok(late.j.hands[0].distanceTo(late.j.hands[1])<.13*late.H,`${name} hands together`);assert.ok(late.j.hands.every((h,i)=>h.z<late.j.elbows[i].z+.06*late.H),name+' behind');
    assert.ok(late.fast<2.2*late.H,`${name} the hands go there without a rush: ${late.fast}`);
  }
});
test('Ask for anything and the hands are back at once, and in a hard turn they balance',()=>{
  const {p}=ride({secs:8.5,act:(p,t)=>{if(t<8)letGo(p);else p.move=.8;}});assert.ok(p.clasp<.1&&p.calm===0);
  const turn=ride({sport:'board',v:13,secs:1.2,act:p=>{p.move=1;}});const calm=ride({sport:'board',v:13,secs:1.2}), arm=(o,i)=>o.j.hands[i].clone().sub(o.j.shoulders[i]);assert.ok([0,1].some(i=>arm(turn,i).distanceTo(arm(calm,i))>.06*turn.H),'the arms work');
});
