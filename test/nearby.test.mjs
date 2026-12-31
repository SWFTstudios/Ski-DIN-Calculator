import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCloseUp} from '../public/closeup.js';
import {nextBody} from '../public/crowdview.js';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn} from '../public/freeride.js';

test('A full cache can replace an absent rider without losing visible riders or crew',()=>{
  const dressed=visible=>({r:{root:{visible}}});
  const seen=dressed(true), crew={...dressed(false),lead:true}, away=dressed(false);
  const front={gap:18,priority:18}, behind={gap:8,priority:108};
  const all=[seen,crew,away,front,behind], active=[behind,front,seen];
  assert.deepEqual(nextBody(all,active,3),{drop:away,next:front});
  assert.deepEqual(nextBody([seen,crew,front],active,2),{});
  assert.equal(nextBody(all,active,4).next,front);
});

test('The fire circle loads visible faces first, one at a time, and releases them on departure',()=>{
  const c=makeCourse(RUNS.laps), me={...spawn(c,40,0),v:0,foot:true};
  const made=[], released=[];
  const close=makeCloseUp({cam:{position:{x:0,y:1,z:35}},most:()=>4,ready:()=>false,
    make:o=>{made.push(o);return {root:{visible:false},equip(){},dispose(){released.push(o);}};}});
  const people=[1,2,3,4,5].map(i=>({s:40+i,x:0,one:i/8,doing:'warm',look:{cm:170+i,skin:'#57341f',sport:'ski'}}));
  for(let i=0;i<8;i++){
    const n=made.length;
    const shown=close.draw(people,.1,{c,me,inFrame:p=>p!==people[0]});
    assert.equal(shown.size,0);
    assert.ok(made.length-n<=1);
  }
  assert.deepEqual(made.map(o=>o.cm),[172,173,174,175]);
  assert.ok(made.every(o=>o.head&&o.style&&o.lite==='face'));
  close.clear();assert.deepEqual(released,made);
});

import {makeRider} from '../public/rider.js';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {makeCrowdView} from '../public/crowdview.js';

test('Four people warming up together use real rider meshes',()=>{
  const c=makeCourse(RUNS.laps),me={...spawn(c,40,0),v:0,foot:true};
  const close=makeCloseUp({cam:{position:{x:0,y:1,z:35}},most:()=>4,make:makeRider});
  const people=[1,2,3,4].map(i=>({s:40+i,x:0,one:i/8,way:0,doing:'warm',look:{cm:170+i,skin:'#57341f',sport:'ski',jacket:'#aabbcc',hat:'#777777',pants:'#222222'}}));
  for(let i=0;i<12;i++)close.draw(people,.1,{c,me});
  assert.equal(close.out.length,4);
  for(const {r} of close.out)assert.ok(r.root.visible&&r.head&&r.bones15);
  close.clear();
});

test('Leaving the slope releases a visible slot, even while another model loads',()=>{
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera();
  const crowd=makeCrowdView({scene,cam,ready:()=>false});
  const b={sport:'ski',jacket:'#ffffff',pants:'#000000',p:{s:-10,x:0,y:0,yaw:0,edge:0,grade:0},r:{root:{visible:false}}};
  const c={centre:()=>0,turned:()=>0};
  crowd.draw([b],c,2);
  assert.equal(crowd.figures(),1);
  b.r.root.visible=true;
  crowd.draw([],c,2);
  assert.equal(b.r.root.visible,false);
  assert.equal(crowd.figures(),0);
});
