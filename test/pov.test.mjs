import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeRider,perform,pace,JUMP} from '../public/rider.js';
import {helmet,headRun} from '../public/pov.js';
import {along} from '../public/headcam.js';
import tricks from '../public/tricks.js';
import steps from '../public/lessons.js';

function setup(opts={}){
  const hill=new T.Group(),cam=new T.PerspectiveCamera(110,.63,.025,420);
  hill.rotation.x=.2;
  const r=makeRider({sport:'ski',...opts});hill.add(r.root);r.inside(true);
  function shot(id,d,mode='line'){
    const m=tricks.byId[id].motion,o=perform(r,m,d,d/6.6);
    r.root.position.x=o.x;r.root.position.z=o.climb?20-d:d;
    return helmet(cam,r,hill,m,d,o,mode);
  }
  return {cam,hill,r,shot};
}
test('Projected gaze follows feature contact and exit',()=>{
  const {shot,cam,hill}=setup();
  for(const d of [3,7.8,9,12]){
    const pt=shot('rail',d);
    assert.equal(pt.label,'End of rail');
    const end=hill.localToWorld(new T.Vector3(0,.5,17.3)).project(cam);
    assert.ok(Math.abs(pt.y-(1-end.y)*50)<.001);
  }
  assert.equal(shot('rail',17).label,'Landing zone');
  assert.equal(shot('rail',20).label,'Runout');
  assert.equal(shot('rail',8,'scan').scan,true);
});
test('Camera follows height, flex, arm geometry and board stance',()=>{
  const a=setup({cm:160}),b=setup({cm:190});
  a.shot('rail',7);b.shot('rail',7);assert.ok(a.cam.position.y<b.cam.position.y);
  const y=a.cam.position.y;a.shot('rail',8);assert.ok(a.cam.position.y>y);
  const views=[45,75,105].map(kg=>{
    const {shot,cam,r}=setup({kg});
    for(const mode of ['left','right'])for(const d of [2,7.8,9,12]){
      shot('rail',d,mode);r.root.updateWorldMatrix(true,true);
      const ray=new T.Raycaster();ray.setFromCamera(new T.Vector2(),cam);
      assert.ok(!ray.intersectObject(r.body).some(x=>x.distance<.6&&x.object.parent!==r.head&&[].concat(x.object.material)[x.face.materialIndex||0]?.visible!==false),kg+' '+d+' '+mode);
    }
    return cam.quaternion.clone();
  });
  assert.ok(views[0].angleTo(views[2])>.01);
  const regular=setup({sport:'board'}),goofy=setup({sport:'board',goofy:true});
  regular.shot('b-fs-boardslide',4);goofy.shot('b-fs-boardslide',4);
  assert.ok(regular.cam.position.x*goofy.cam.position.x<0);
});
test('Every chapter returns finite helmet and marker coordinates in all modes',()=>{
  for(const sport of ['ski','board']){
    const {shot,cam}=setup({sport});
    for(const t of tricks.all.filter(t=>t.sport===sport))for(const s of steps(t)){
      for(const mode of ['line','scan','left','right']){
        const p=shot(t.id,(s.lo+s.hi)/2,mode);
        assert.ok([p.x,p.y,p.line,...cam.position,...cam.quaternion].every(Number.isFinite),t.id);
      }
    }
  }
});
/* The head movement, played at full speed at 60 frames a second. */
function ride(t,{goofy=false,from=0,to=26}={}){
  const m=t.motion,hill=new T.Group(),cam=new T.PerspectiveCamera(110,.63,.025,420);hill.rotation.x=.2;
  const r=makeRider({sport:t.sport,goofy});hill.add(r.root);const run=headRun(r,hill,m),v=pace(m),out=[];
  for(let d=from;d<to;d+=v/60){
    const o=perform(r,m,d,d/v);r.root.position.x=o.x;r.root.position.z=along(o,d);r.root.updateWorldMatrix(true,true);
    const mark=helmet(cam,r,hill,m,d,o,'line',0,0,run);
    out.push({d,o,mark,q:cam.quaternion.clone(),p:cam.position.clone()});
  }
  r.dispose();return out;
}
const flying=tricks.all.filter(t=>['jump','rail','drop','pipe'].includes(t.motion.kind));
test('Eyes are on the landing when the rider touches down, and the head never snaps',()=>{
  for(const t of flying)for(const goofy of t.sport==='board'?[false,true]:[false]){
    const f=ride(t,{goofy,from:6,to:24}),end=f.findLastIndex(x=>x.o.air);
    assert.ok(f[end].mark.visible,t.id+' lands blind: '+f[end].mark.label);
    for(let i=1;i<f.length;i++){
      const turn=f[i].q.angleTo(f[i-1].q)*180/Math.PI*60;assert.ok(turn<1050,t.id+' head at '+turn.toFixed()+'°/s, d='+f[i].d.toFixed(1));
      assert.ok(f[i].p.distanceTo(f[i-1].p)<.3,t.id+' eye jumps at '+f[i].d.toFixed(1));
    }
  }
});
test('The view turns with a spin: full turns come round, a zero spin never leaves the hill',()=>{
  const turned=id=>{let sum=0,last;for(const {q} of ride(tricks.byId[id],{from:7,to:22})){const f=new T.Vector3(0,0,-1).applyQuaternion(q),a=Math.atan2(f.x,f.z);if(last!==undefined)sum+=Math.atan2(Math.sin(a-last),Math.cos(a-last));last=a;}return Math.round(sum/Math.PI*180/90)*90+0;};
  for(const [id,want] of [['pop',0],['zero',0],['180',0],['360',360],['360-right',-360],['720',720],['1080',1080],['1080-right',-1080],['270out',360],['270out-right',-360],['450out',360],['270on',360],['b-fs900',720]])assert.equal(turned(id),want,id);
});
test('Scrubbing back to a moment gives the same picture, and Horizon stays level',()=>{
  const {cam,hill,r}=setup(),m=tricks.byId['540'].motion,run=headRun(r,hill,m),at=(d,mode)=>{const o=perform(r,m,d,d/pace(m));r.root.position.x=o.x;r.root.position.z=d;helmet(cam,r,hill,m,d,o,mode,0,0,run);return cam.quaternion.clone();};
  const a=at(13,'line');at(19,'line');assert.ok(a.angleTo(at(13,'line'))<1e-6);
  for(const d of [8,11,13,15,18]){const up=new T.Vector3(1,0,0).applyQuaternion(at(d,'scan'));assert.ok(Math.abs(up.y)<.02,'tilted at '+d);}
});
test('Airtime matches the height under gravity, and bigger spins get more of it',()=>{
  const air=id=>{const m=tricks.byId[id].motion;return (JUMP.land-JUMP.lip)/pace(m);};
  assert.ok(air('pop')<air('360')&&air('360')<air('720')&&air('720')<air('1080'));assert.ok(air('1080')>1.5&&air('1080')<1.8);
});
