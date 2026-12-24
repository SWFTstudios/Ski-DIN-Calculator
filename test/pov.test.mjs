import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeRider,perform} from '../public/rider.js';
import {helmet} from '../public/pov.js';
import tricks from '../public/tricks.js';
import steps from '../public/lessons.js';

function setup(opts={}){
  const hill=new T.Group(),cam=new T.PerspectiveCamera(110,.63,.025,420);
  hill.rotation.x=.2;
  const r=makeRider({sport:'ski',...opts});hill.add(r.root);r.head.visible=false;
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
      assert.ok(!ray.intersectObject(r.body).some(x=>x.distance<.6&&x.object.parent!==r.head),kg+' '+d+' '+mode);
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
