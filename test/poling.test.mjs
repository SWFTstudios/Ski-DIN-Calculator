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
  assert.ok(reach[1]>.35&&reach[0]<-.15,reach.join(' '));assert.ok(drive>1.8*back,drive+' '+back);
});
/* The look of it. Runs a skier from a stop and hands each picture to `look`. */
function watch(deg,secs,look,o={}){
  const r=makeRider({sport:'ski',poles:true,...o});
  start(deg,1,secs,{poles:o.poles??true,look:(p,hill,t)=>{animateRide(p,r,hill);r.cloth(1/60);r.root.updateMatrixWorld(true);look(p,r,t);}});
}
test('A planted pole stays where it bit the snow while the skier goes past it',()=>{
  for(const deg of [0,5,-9,-22]){
    let was=[null,null],held=0,worst=0,far=0;
    watch(deg,3,(p,r)=>{for(const i of [0,1]){
      const at=r.driven[i]>.95?r.body.localToWorld(r.tips[i].clone()):null, j=r.joints();
      if(at&&was[i]){worst=Math.max(worst,at.distanceTo(was[i]));held++;}
      was[i]=at;far=Math.max(far,Math.abs(j.hands[i].distanceTo(r.tips[i])-r.H*.66)*(r.driven[i]>.95));}});
    assert.ok(held>12,deg+'° held '+held);assert.ok(worst<.04,deg+'° slid '+worst);assert.ok(far<.12,deg+'° pole length off by '+far);
  }
});
test('The back folds into the push first, and the arms are straight at the end of it',()=>{
  let bent=0,late=0,elbow=[9,0];
  watch(0,1.4,(p,r,t)=>{const j=r.joints(),lean=Math.atan2(j.neck.z-j.hip.z,j.neck.y-j.hip.y),arm=j.hands[0].distanceTo(j.shoulders[0]);
    if(lean>bent)bent=lean;late=Math.max(late,arm);if(r.driven[0]>.95)elbow=[Math.min(elbow[0],arm),Math.max(elbow[1],arm)];});
  assert.ok(bent>.8,'folds '+bent);assert.ok(elbow[1]>elbow[0]+.08&&late>.5,elbow+' '+late);
});
test('Skating opens the skis, moves the weight from one to the other and lifts the free one',()=>{
  for(const poles of [true,false]){
    let left=0,right=0,lift=[0,0],open=0;
    watch(0,2,(p,r)=>{const j=r.joints();left=Math.max(left,j.hip.x);right=Math.min(right,j.hip.x);[0,1].forEach(i=>{lift[i]=Math.max(lift[i],j.feet[i].y);});open=Math.max(open,j.feet[0].x-j.feet[1].x);},{poles});
    assert.ok(left>.08&&right<-.08&&open>.45&&lift[0]>.22&&lift[1]>.22,[poles,left,right,open,lift].join(' '));
  }
});
