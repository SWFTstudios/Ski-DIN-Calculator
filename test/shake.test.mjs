import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {spawn,advance} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {chase,makeLook,makeFollower,makeHand,strength,carried} from '../public/views.js';
import {PerspectiveCamera,Vector3} from '../public/vendor/three-0.170.0.module.min.js';
import studio from '../public/studio.js';
const {EDIT}=studio;

// Ride over a jump, or down in turns, and film it the way world.js does.
function ride(view,{much=1,tall=false,turns=false,riding=false}={}){
  const c=makeCourse(RUNS.freeway), k=c.features.find(f=>f.name==='Second booter'), trail=makeFollower(), hand=makeHand(), look=makeLook(), out=[], held=riding?carried(much):{hand:much,loose:1,steady:0};
  const p=spawn(c,turns?20:k.s-42,k.x);Object.assign(p,{v:14,going:true,vy:14*c.pitch(p.s)});
  const cam=new PerspectiveCamera(48,tall?390/844:16/9,.15,900), aimed=new Vector3(), v=new Vector3();let high=0;
  for(let i=0,after=0;i<420&&after<60;i++){
    if(turns)p.move=Math.sin(i/25)*.9;advance(p,c,1/60);
    const x=c.centre(p.s)+p.x, air=p.surface==='air';trail.step(1/60,p,x);high+=((air?Math.max(0,p.y-c.height(p.s,p.x)):0)-high)*(1-Math.exp(-5/60));
    const s=chase(view,p,c,(s,x)=>c.height(s,x),x,high,look,tall,held.steady,trail), q=i?1-Math.exp(-s.k/60):1;
    hand.lift(cam);cam.position.lerp(v.set(...s.eye),q);aimed.lerp(v.set(...s.at),q);cam.lookAt(aimed);cam.fov=s.fov;cam.updateProjectionMatrix();
    hand.step(cam,1/60,p,i/60,{much:held.hand,loose:held.loose});cam.updateMatrixWorld();
    out.push({air,over:cam.position.y-p.y,clear:cam.position.y-c.height(cam.position.z,cam.position.x-c.centre(cam.position.z)),eye:cam.position.clone(),q:cam.quaternion.clone(),head:v.set(x,p.y+1.8,p.s).project(cam).clone(),feet:new Vector3(x,p.y,p.s).project(cam)});
    if(!turns&&out.some(o=>o.air)&&!air)after++;
  }
  return out;
}
const apart=(a,b)=>a.reduce((s,o,i)=>s+o.q.angleTo(b[i].q),0)/a.length;
test('Every follow camera keeps you in the picture, at any shake, over jumps and through turns',()=>{
  for(const view of ['near','mid','far'])for(const tall of [false,true])for(const turns of [false,true])for(const much of [0,1,strength(2)])
    for(const o of ride(view,{much,tall,turns})){for(const p of [o.head,o.feet])assert.ok(Math.abs(p.x)<.75&&Math.abs(p.y)<.8,JSON.stringify({view,tall,turns,much,p}));assert.ok(o.clear>.4);}
});
test('The camera is still on the ramp as you leave it, and above you as you come down',()=>{
  for(const view of ['mid','far']){const air=ride(view).filter(o=>o.air);assert.ok(air.length>30);assert.ok(air.at(-1).over-air[0].over>1,`${view}: ${air[0].over} then ${air.at(-1).over}`);}
});
test('More shake moves the picture more, none is smooth, and the same ride always looks the same',()=>{
  const none=ride('mid',{much:0}), some=ride('mid'), wild=ride('mid',{much:strength(2)});
  assert.ok(apart(none,some)>.004);assert.ok(apart(none,wild)>2.5*apart(none,some));
  assert.ok(apart(some,ride('mid'))<1e-6);
  // The sway never builds up: the camera stays within half a metre of the steady one.
  none.forEach((o,i)=>assert.ok(o.eye.distanceTo(wild[i].eye)<.6));
});
// How much the picture trembles: where the lens points against its own half-second average.
const tremble=o=>{const at=o.map(o=>{const d=new Vector3(0,0,-1).applyQuaternion(o.q);return [Math.atan2(d.x,d.z),Math.asin(d.y)];});let sum=0,n=0;
  for(let i=40;i<at.length-15;i++,n++)for(const j of [0,1]){let m=0;for(let k=-15;k<=15;k++)m+=at[i+k][j]/31;sum+=(at[i][j]-m)**2;}return Math.sqrt(sum/n);};
test('Riding, the normal setting is calm, none is calmer still, and the slider reaches what a film has',()=>{
  for(const view of ['near','mid','far']){
    const film=tremble(ride(view)), at=v=>tremble(ride(view,{much:strength(v),riding:true})), [none,normal,wild]=[0,1,2].map(at);
    assert.ok(normal<film*.65,`${view}: ${normal} against ${film}`);assert.ok(none<=normal*1.02&&normal<wild);assert.ok(Math.abs(wild/film-1)<.2);
  }
});
test('Close behind, the lens is always a little above your eyes, so you see what is coming',()=>{
  for(const turns of [false,true])for(const o of ride('near',{turns,riding:true}).slice(30))assert.ok(o.over>1.75,String(o.over));
});
test('Each clip keeps its own shake, and "use on all clips" carries it along',()=>{
  const e=EDIT.start({length:9},'mid');EDIT.split(e,4);
  assert.equal(EDIT.shake(e.clips[0]),1);assert.ok(!('shake' in e.clips[0]));
  e.clips[1].shake=0;assert.equal(EDIT.shake(e.clips[1]),0);assert.equal(EDIT.shake(e.clips[0]),1);
  EDIT.match(e,1);assert.deepEqual(e.clips.map(EDIT.shake),[0,0]);
  assert.ok(EDIT.shake({cam:'action',shot:{stable:'on'}})<.5);assert.equal(EDIT.shake({cam:'action',shot:{stable:'off'}}),1);
});
