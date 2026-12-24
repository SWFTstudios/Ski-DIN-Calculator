import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeRider,perform,pace,RUN} from '../public/rider.js';
import {along} from '../public/headcam.js';
import {lookingAt} from '../public/pov.js';
import {PARTS,phase} from '../public/coach.js';
import {frame,legend,move} from '../public/stills.js';
import tricks from '../public/tricks.js';

test('Every tip of every trick has its body part in the picture',()=>{
  const hill=new T.Group(),cam=new T.PerspectiveCamera(34,1.6,.05,900);hill.rotation.x=.2;
  const riders={ski:makeRider({sport:'ski'}),board:makeRider({sport:'board'})};hill.add(riders.ski.root,riders.board.root);
  const shown={head:p=>[p.eyes],shoulders:p=>p.shoulders,arms:p=>p.hands,core:p=>[p.hip,p.neck],hips:p=>[p.hip,p.hips[0],p.hips[1]],knees:p=>p.knees,ankles:p=>p.feet};
  for(const t of tricks.all){
    const m=t.motion,r=riders[t.sport]||riders.ski;
    for(let d=2;d<(RUN[m.kind]||30);d+=3){
      const o=perform(r,m,d,d/pace(m)),name=phase(m,d);r.root.position.x=o.x;r.root.position.z=along(o,d);hill.updateMatrixWorld(true);
      const {target,label}=lookingAt(r,hill,m,d,o);assert.ok(label);
      for(const [part] of PARTS){
        const p=frame(cam,r,part,name,target,()=>-99,()=>false);
        for(const v of shown[part](p)){const n=v.clone().project(cam);assert.ok(n.z<1&&Math.abs(n.x)<1&&Math.abs(n.y)<1,`${t.id} ${name} ${part} at ${d}: ${n.x.toFixed(2)}, ${n.y.toFixed(2)}`);}
        assert.ok(legend(part,name));
      }
    }
  }
});
test('Snowboard moves can differ from ski moves, and unknown ones draw nothing',()=>{
  assert.equal(move(false,'load','hips')[0],'Sink');assert.equal(move(true,'load','hips')[0],'Sink');
  assert.equal(move(true,'load','arms'),null);assert.equal(move(false,'stand','head'),null);
});
