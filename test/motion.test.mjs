import test from 'node:test';
import assert from 'node:assert/strict';
import {measure,calibrate,valid,moveBody,applyBody,recovery,standard} from '../public/motion.js';
import {spawn,advance} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {makeTape,makePlayer} from '../public/replay.js';
const course=plainSlope(10);
const standing=[{x:20,y:160},{x:28,y:115},{x:16,y:70},{x:20,y:10}];
const low=[{x:20,y:160},{x:40,y:120},{x:0,y:97},{x:27,y:45}];
const sample=(t,points)=>({t,...measure(points)});
const capture=calibrate([sample(0,standing),sample(.12,low),sample(.48,standing)]);
test('Side view scales and mirrors without changing joint angles',()=>{
  const other=measure(low.map(({x,y})=>({x:220-x*2,y:y*2})));
  assert.deepEqual(other,measure(low));
  assert.ok(valid(capture)&&capture.fold>.2&&capture.depth>.25);
  assert.throws(()=>measure([...low].reverse()));
  assert.throws(()=>calibrate([0,.2,.6].map(t=>sample(t,standing))));
  assert.ok(!valid({...standard,peak:Infinity}));
});
test('Contact loads the legs before the chest and settles to rest',()=>{
  const p=Object.assign(spawn(course),{touchForce:1,touchAge:0,capture});
  moveBody(p,.12);
  assert.equal(p.absorb,capture.depth);
  const fold=p.fold;
  moveBody(p,.045);
  assert.ok(p.absorb<capture.depth&&p.fold>fold);
  moveBody(p,.6);
  assert.equal(p.absorb,0);assert.equal(p.fold,0);
});
test('A bigger landing takes longer to stand up from, a small one is quick, and marked timing is left alone',()=>{
  const up=(force,capture)=>{const p=Object.assign(spawn(course),{touchForce:force,touchAge:0,capture});let t=0;do{moveBody(p,1/120);t+=1/120;}while(p.absorb>0&&t<2);return t;};
  assert.ok(up(.2)<.6&&up(1.25)>.8&&up(1.25)<.9);
  assert.ok(up(.6)>up(.2)&&up(1.25)>up(.6));
  assert.ok(Math.abs(up(1.25,capture)-up(.2,capture))<.01);
  assert.ok(recovery(0)>standard.peak);
});
test('Personal motion changes the pose, preserves the line and records for playback',()=>{
  const land=()=>Object.assign(spawn(course,50),{going:true,surface:'air',v:12,vy:-6,airTime:.6,y:course.height(50,0)+.01});
  const p=land(),q=land(),tape=makeTape({run:'laps',rider:{sport:'ski'}},0);
  p.capture=capture;
  let difference=0;
  for(let i=0;i<180;i++){
    for(const x of [p,q])advance(x,course,1/60);
    assert.deepEqual([p.s,p.x,p.y,p.v,p.points],[q.s,q.x,q.y,q.v,q.points]);
    difference=Math.max(difference,Math.abs(p.flex-q.flex));
    tape.add(1/60,p,[],course);
  }
  assert.ok(difference>.04);
  const take=tape.done(),out=spawn(course);
  assert.ok(!JSON.stringify(take.me).includes('capture'));
  const play=makePlayer(take.me);
  play(out,.12,course);const peak=out.absorb;assert.ok(peak>.2);
  play(out,.8,course);assert.equal(out.absorb,0);
  play(out,.12,course);assert.equal(out.absorb,peak);
});
test('Opposite rail corrections mirror arms and grabs take priority',()=>{
  const p=Object.assign(spawn(course),{rail:{},tip:.55,tipV:.8});
  const pose=()=>({lean:0,arms:.5,swing:0,twist:0,wide:.5,hipX:0,footZ:[0,0]});
  moveBody(p,.1);const a=pose();applyBody(p,a);
  p.tip*=-1;p.tipV*=-1;p.balanceArm=0;moveBody(p,.1);
  const b=pose();applyBody(p,b);assert.ok(a.balance>0&&a.balance===-b.balance);
  p.holds={grab:1};applyBody(p,b);assert.ok(b.balance===0);
});

import {captureUI,savedMotion} from '../public/motion.js';
test('Three marked frames apply locally, release video and reset',()=>{
  const elements={},context={drawImage(){},beginPath(){},arc(){},fill(){},stroke(){},moveTo(){},lineTo(){}};
  const get=k=>elements[k]??={};
  const video={load(){},removeAttribute(){},readyState:3,videoWidth:200,videoHeight:200,duration:3};
  Object.assign(get('canvas'),{getContext:()=>context,getBoundingClientRect:()=>({left:0,top:0,width:200,height:200})});
  let value,result;
  globalThis.document={createElement:()=>video};
  globalThis.localStorage={setItem:(_,s)=>value=s,getItem:()=>value,removeItem:()=>value=null};
  try{
    captureUI({querySelector:get},{addEventListener(){}},x=>result=x);
    get('[type=file]').onchange({target:{files:[new Blob(['local'])]}});
    video.onloadedmetadata();
    for(const frame of [standing,low,standing]){
      video.onseeked();
      for(const {x,y} of frame)get('canvas').onclick({clientX:x,clientY:y});
      get('[data-next]').onclick();
    }
    assert.ok(valid(result));assert.deepEqual(result,savedMotion());
    assert.deepEqual(Object.keys(result),Object.keys(standard));
    assert.equal(get('[data-stage]').hidden,true);
    get('[data-reset]').onclick();assert.equal(savedMotion(),undefined);
  }finally{delete globalThis.document;delete globalThis.localStorage;}
});
