import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {makeCrowdView} from '../public/crowdview.js';

test('Skiers and boarders have articulated outfits while their full bodies load',()=>{
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera();
  const crowd=makeCrowdView({scene,cam,build:()=>assert.fail('No model builds during riding')});
  const course={centre:()=>0,turned:()=>0};
  const rider=(s,sport)=>({sport,jacket:'#cc55aa',pants:'#eeeeee',p:{s,x:0,y:0,yaw:0,edge:0,grade:0}});
  const line=[rider(2,'ski'),rider(5,'ski'),rider(40,'board'),rider(120,'ski')];
  crowd.draw(line,course,2);
  assert.equal(crowd.figures(),3);
  const lenses=scene.children.find(m=>m.material?.isMeshPhongMaterial&&m.visible);
  assert.equal(lenses.count,2);
  crowd.draw(line,course,2,1);
  assert.equal(crowd.figures(),4);
  assert.equal(lenses.count,3);
  crowd.hide(line);
  assert.equal(crowd.figures(),0);
});
