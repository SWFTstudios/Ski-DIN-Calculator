import test from 'node:test';
import assert from 'node:assert/strict';
import {CHOICES,PLAIN,STEPS,TOP,guess,makeTuner,pixels,roof} from '../public/graphics.js';
const ride=(p,ms,seconds,calm=false)=>{for(let t=0;t<seconds*1000;t+=ms)p.frame(ms,calm);return p.level;};
test('The first guess fits the device',()=>{
  const at=(gpu,o)=>guess({gpu,...o});
  assert.equal(at('ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)'),4);
  assert.equal(at('ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)'),5);
  assert.equal(at('ANGLE (NVIDIA, NVIDIA GeForce RTX 3060 Direct3D11 vs_5_0 ps_5_0, D3D11)'),5);
  assert.equal(at('Apple GPU'),4);assert.equal(at('Apple GPU',{phone:true}),PLAIN);
  assert.equal(at('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)'),PLAIN);
  assert.equal(at('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device))'),1);assert.equal(at('Apple M1',{memory:4}),PLAIN);assert.equal(guess(),PLAIN);
  assert.equal(roof({phone:true}),PLAIN);
});
test('A smooth ride keeps its picture, and goes up only while standing still',()=>{
  const p=makeTuner();assert.equal(ride(p,16.7,30),PLAIN);assert.equal(p.fps,60);
  assert.equal(ride(p,16.7,2,true),PLAIN+1);assert.equal(ride(p,16.7,30,true),TOP);
});
test('A slow ride eases step by step, a very slow one faster, and a step that was too much is left alone for a good while',()=>{
  const p=makeTuner({start:TOP});assert.equal(ride(p,24,5),TOP-1);assert.equal(p.ceiling,TOP-1);
  ride(p,16.7,60,true);assert.equal(p.level,TOP-1);ride(p,16.7,60,true);assert.equal(p.level,TOP); // a long smooth stretch earns another try
  const q=makeTuner({start:TOP});assert.equal(ride(q,100,5),TOP-2);assert.equal(ride(q,100,30),0);
  assert.equal(ride(makeTuner({start:PLAIN}),24,60),PLAIN); // 42 a second is fine for the plain picture
});
test('A screen that only shows 30 a second gets its plain picture back, and still eases if it falls behind',()=>{
  const p=makeTuner();ride(p,33.4,40);assert.equal(p.level,PLAIN);assert.ok(p.held);assert.equal(ride(p,33.4,60,true),PLAIN);
  ride(p,50,60);assert.equal(p.level,0);assert.equal(ride(p,33.4,60),0);
  const tv=makeTuner({start:TOP});ride(tv,33.4,60);assert.equal(tv.level,PLAIN);
});
test('What a player picks is kept to',()=>{
  for(const [floor,top] of Object.values(CHOICES)){const p=makeTuner({start:PLAIN,floor,top});ride(p,100,60);assert.equal(p.level,floor);const q=makeTuner({start:PLAIN,floor,top});ride(q,16.7,60,true);assert.equal(q.level,top);}
});
test('A big TV never gets more pixels than its step allows',()=>{
  STEPS.forEach((o,i)=>{const k=pixels(i,2,3840,2160);assert.ok(3840*2160*k*k<=o.most*1.01||k===.5,o.name);assert.ok(pixels(i,2,390,844)<=o.sharp);});
});
