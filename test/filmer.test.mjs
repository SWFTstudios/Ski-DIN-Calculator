import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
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
import studio from '../public/studio.js';
import {VIEWS} from '../public/views.js';
test('Filmer is a per-clip editor option only',()=>{
  assert.deepEqual(Object.keys(keys.KEYS.views),VIEWS);
  assert.ok(!VIEWS.includes('filmer'));
  assert.ok(!Object.values(keys.KEYS.act).includes('filmer'));
  const cameras=studio.EDIT.cameras(keys.KEYS.views);
  assert.equal(new Map(cameras).get('filmer'),'Filmer');
  const edit=studio.EDIT.start({length:5},'near');
  studio.EDIT.split(edit,2);
  edit.clips[1].cam='filmer';
  assert.deepEqual(edit.clips.map(c=>c.cam),['near','filmer']);
});
