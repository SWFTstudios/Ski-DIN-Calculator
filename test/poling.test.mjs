import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
function start(deg,gas,secs,{poles=true,board=false,look}={}){
  const hill=plainSlope(deg),p=spawn(hill,40,0);
  for(let i=0;i<secs*60;i++){p.gas=gas;advance(p,hill,1/60,board,poles);look?.(p,hill,i/60);}
  return p.v*3.6;
}
test('A push from a stop gets you to riding speed in two seconds, even on the flat',()=>{
  const full=start(0,1,2);assert.ok(full>25&&full<33,full);
  assert.ok(start(0,1,1)>16);
});
test('Half a push on the pad is nearly a whole one, and a light touch stays gentle',()=>{
  assert.ok(start(0,.4,2)>.85*start(0,1,2));
  assert.ok(start(0,.12,2)<.5*start(0,1,2));
});
test('Poling climbs out of a dip, and never beats a real skater on the flat',()=>{
  assert.ok(start(-8,.4,3)>15);
  assert.ok(start(0,1,20)<37);
});
test('Poles help, and every way of pushing works',()=>{
  const poles=start(0,1,1),skate=start(0,1,1,{poles:false}),board=start(0,1,1,{board:true,poles:false});
  assert.ok(poles>skate&&skate>board&&board>8,[poles,skate,board].join(' '));
});
test('The speed comes while the hands drive back, from in front of the body to behind it',()=>{
  const r=makeRider({sport:'ski',poles:true});let was=0,reach=[9,-9],drive=0,back=0;
  start(3,1,1.6,{look:(p,hill)=>{
    animateRide(p,r,hill);const j=r.joints(),z=(j.hands[0].z+j.hands[1].z)/2-j.hip.z;reach=[Math.min(reach[0],z),Math.max(reach[1],z)];
    if(Math.cos(p.phase)<0)drive+=p.v-was;else back+=p.v-was;was=p.v;}});
  assert.ok(reach[1]>.35&&reach[0]<-.2,reach.join(' '));assert.ok(drive>1.8*back,drive+' '+back);
});
