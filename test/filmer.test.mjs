import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {spawn,advance} from '../public/freeride.js';
import {chase,makeLook} from '../public/views.js';

const hill=plainSlope(9,[{kind:'rail',name:'Tube',s:100,x:0,path:[[0,.5],[18,.5]]}]);
const f=hill.rails[0];
function entry(x=0){
  const p=spawn(hill,110,x);
  Object.assign(p,{going:true,surface:'air',v:10,vy:-3,y:hill.railY(f,110)+.005,yaw:.25,airTime:.5});
  advance(p,hill,1/120);
  assert.equal(p.rail,f);
  return p;
}
test('Advanced rail attempts reproduce entry, offset and runout feedback',()=>{
  const a=entry(),b=entry();
  assert.deepEqual([a.tip,a.tipV,a.wob],[b.tip,b.tipV,b.wob]);
  assert.ok(entry(.06).tip>a.tip);
  assert.ok(a.settleYaw>.2);
  for(const p of [a,b]){
    for(let i=0;i<400&&!p.review;i++){
      p.move=p.rail?-p.tip*1.5-p.tipV*.4:0;
      advance(p,hill,1/120);
    }
    assert.ok(p.review?.center>80);
    assert.ok(p.review.hit>0);
    assert.equal(p.review.miss,false);
    advance(p,hill,4.1);
    assert.equal(p.reviewTime,0);
  }
  assert.deepEqual(a.review,b.review);
});
test('Filmer moves alongside, clears snow and stays independent of trick yaw',()=>{
  for(const tall of [true,false])for(const v of [6,16,25]){
    const p=entry();p.v=v;
    const shot=()=>chase('filmer',p,hill,hill.height,0,0,makeLook(),tall);
    const c=shot();
    assert.ok(Math.abs(c.eye[0])>3);
    assert.ok(c.eye[1]>hill.height(c.eye[2],c.eye[0]));
    p.yaw+=Math.PI;
    assert.deepEqual(shot(),c);
    p.s=140;p.y=hill.height(140,0);
    assert.ok(shot().eye[2]<p.s-3);
  }
});

import {PerspectiveCamera,Vector3} from '../public/vendor/three-0.170.0.module.min.js';
test('Portrait and landscape preserve head and ski framing across the rail',()=>{
  for(const aspect of [390/844,16/9])for(const v of [6,16,25]){
    const p=entry();p.v=v;
    for(let i=0;i<=90;i++){
      p.s=95+i*.5;
      p.y=p.s>=f.s+f.on&&p.s<=f.s+f.off?hill.railY(f,p.s):hill.height(p.s,0);
      const c=chase('filmer',p,hill,hill.height,0,0,makeLook(),aspect<.8);
      const cam=new PerspectiveCamera(c.fov,aspect,.15,500);
      cam.position.set(...c.eye);cam.lookAt(...c.at);cam.updateMatrixWorld();
      for(const [dx,dy,dz] of [[0,1.9,0],[0,0,1],[0,0,-1],[1,0,0],[-1,0,0]]){
        const q=new Vector3(dx,p.y+dy,p.s+dz).project(cam);
        assert.ok(Math.abs(q.x)<1&&Math.abs(q.y)<1&&q.z<1,JSON.stringify({aspect,v,s:p.s,q}));
      }
    }
  }
});

import keys from '../public/keys.js';
import setups from '../public/setups.js';
import studio from '../public/studio.js';
import {VIEWS} from '../public/views.js';
test('Filmer is a per-clip editor option only',()=>{
  assert.deepEqual(Object.keys(keys.KEYS.views),VIEWS);
  assert.ok(!VIEWS.includes('filmer'));
  assert.ok(!('filmer' in setups.SETUPS.DO));
  const cameras=studio.EDIT.cameras(keys.KEYS.views);
  assert.equal(new Map(cameras).get('filmer'),'Chase cam');
  const edit=studio.EDIT.start({length:5},'near');
  studio.EDIT.split(edit,2);
  edit.clips[1].cam='filmer';
  assert.deepEqual(edit.clips.map(c=>c.cam),['near','filmer']);
});

import {makeFollower} from '../public/views.js';
import {makeCourse,RUNS} from '../public/course.js';
// Ride straight over a jump and film it the way world.js does. Gives back what the lens saw at each moment.
function filmed(tall,aspect){
  const c=makeCourse(RUNS.freeway), k=c.features.find(f=>f.name==='Second booter'), trail=makeFollower(), out=[];
  const p=spawn(c,k.s-42,k.x);Object.assign(p,{v:14,going:true,vy:14*c.pitch(k.s-42)});
  const ground=(s,x)=>c.height(s,x), cam=new PerspectiveCamera(60,aspect,.15,900);
  for(let i=0,after=0;i<900&&after<60;i++){
    advance(p,c,1/60);trail.step(1/60,p);
    const x=c.centre(p.s)+p.x, up=p.surface==='air'?Math.max(0,p.y-c.height(p.s,p.x)):0, shot=chase('filmer',p,c,ground,x,up,makeLook(),tall,false,trail);
    cam.fov=shot.fov;cam.updateProjectionMatrix();cam.position.set(...shot.eye);cam.lookAt(...shot.at);cam.updateMatrixWorld();
    out.push({air:p.surface==='air'&&p.airTime>.1,t:p.airTime,vy:p.vy,over:shot.eye[1]-p.y,clear:shot.eye[1]-c.height(shot.eye[2],shot.eye[0]-c.centre(shot.eye[2])),
      head:new Vector3(x,p.y+1.75,p.s).project(cam).y,feet:new Vector3(x,p.y,p.s).project(cam).y});
    if(out.some(o=>o.air)&&p.surface!=='air')after++;
  }
  return out;
}
test('On a jump the filmer looks up at the takeoff, then down on the landing, and never loses you',()=>{
  for(const [tall,aspect] of [[true,390/844],[false,16/9]]){
    const all=filmed(tall,aspect), air=all.filter(o=>o.air), start=air[0], end=air.at(-1);
    assert.ok(air.length>40);
    assert.ok(start.over<.9,'the lens is below your chest as you leave: '+start.over);
    assert.ok(end.over>1.5,'and above your head on the way down: '+end.over);
    const top=Math.max(...air.map(o=>(o.head+o.feet)/2));
    assert.ok(top>.05,'you climb into the top half of the picture: '+top);
    assert.ok((end.head+end.feet)/2<0,'and come down into the lower half');
    for(const o of all){assert.ok(o.head<.98&&o.feet>-.98,JSON.stringify(o));assert.ok(o.clear>.5,'above the snow');}
  }
});
test('The filmer needs no memory to start in the middle of a jump',()=>{
  const c=makeCourse(RUNS.freeway), k=c.features.find(f=>f.name==='Second booter'), p=spawn(c,k.s-42,k.x), trail=makeFollower();
  Object.assign(p,{v:14,going:true,vy:14*c.pitch(k.s-42)});
  for(let i=0;i<900&&!(p.surface==='air'&&p.airTime>.6);i++){advance(p,c,1/60);trail.step(1/60,p);}
  const at=t=>chase('filmer',p,c,(s,x)=>c.height(s,x),c.centre(p.s)+p.x,1,makeLook(),true,true,t).eye[1];
  assert.ok(Math.abs(at(trail)-at(null))<.25,`${at(trail)} and ${at(null)}`);
});
