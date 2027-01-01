import test from 'node:test';
import assert from 'node:assert/strict';
import {makeRider} from '../public/rider.js';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
const course=plainSlope(14);
function coast(poles,turn=0){
  const r=makeRider({sport:'ski',poles}),p=Object.assign(spawn(course,5,0),{going:true,v:14});
  for(let i=0;i<90;i++){p.steer=turn;advance(p,course,1/60,false,poles);animateRide(p,r,course);r.cloth(1/60);}
  return {r,j:r.joints(),p};
}
const stick=r=>{const seen=[];r.body.traverse(o=>{if(o.isMesh&&o.geometry.boundingBox===null)o.geometry.computeBoundingBox();if(o.isMesh&&o.geometry.boundingBox.max.y-o.geometry.boundingBox.min.y>1&&!o.isSkinnedMesh)seen.push(o);});return seen;};
test('Between tricks a skier hangs the hands low, stands tall without leaning back and keeps the boots together',()=>{
  for(const poles of [true,false]){
    const {j}=coast(poles);
    for(const h of j.hands)assert.ok(h.y<j.hip.y+.02,`hand ${h.y} should hang below hip ${j.hip.y}`);
    assert.ok(j.neck.z-j.hip.z>0&&j.neck.z-j.hip.z<.25,`over the feet, not hunched: ${j.neck.z-j.hip.z}`);
    assert.ok(Math.abs(j.feet[0].x-j.feet[1].x)<.24,`boots ${Math.abs(j.feet[0].x-j.feet[1].x)} apart`);
  }
});
test('Poles stay in the hands through every ski grab',()=>{
  const r=makeRider({sport:'ski',poles:true});r.pose({});
  const poles=stick(r);assert.equal(poles.length,2);
  for(const id of ['safety','mute','nose','tail','japan','eagle']){r.pose({crouch:.5,arms:.7,float:1,holds:{[id]:1}});assert.ok(poles.every(p=>p.visible),id);}
});
test('Free hands and knees style the apex, then release for landing in both sports',()=>{
  for(const sport of ['ski','board']){
    const r=makeRider({sport}),p=Object.assign(spawn(course,5,0),{board:r.board,surface:'air',v:14,reach:1,flex:.46,arm:.77});
    let pose;
    const solve=r.pose;r.pose=o=>{pose=o;solve(o);};
    p.left=.6;animateRide(p,r,course);const apex=pose;
    p.left=.06;animateRide(p,r,course);
    assert.ok(apex.crouch>pose.crouch&&apex.arms<pose.arms);
    assert.ok(apex.drape>0&&pose.drape===0);
    if(r.board)assert.ok(apex.hipX<pose.hipX);
    else assert.ok(apex.lift[0]>apex.lift[1]);
    r.dispose();
  }
});
