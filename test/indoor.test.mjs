import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {spawn,advance} from '../public/freeride.js';
import {makeMountain} from '../public/mountain.js';
const c=makeCourse(RUNS.bigsnow);
test('Indoor profile matches drop and grade limits, leaving room for each landing',()=>{
  assert.ok(Math.abs(c.base(0)-c.base(c.finish)-160*.3048)<.02);
  for(let s=0;s<=c.finish;s+=.25)assert.ok(-c.pitch(s)>=.0299&&-c.pitch(s)<=.2601);
  for(const x of [10,17]){
    const lane=c.features.filter(f=>f.x===x);
    assert.equal(lane.length,5);
    lane.forEach((f,i)=>assert.ok(f.s+f.end+(f.kind==='jump'?18:20)<(lane[i+1]?.s||c.finish)));
  }
});
test('All lanes reach the runout and each feature is accessible from practice',()=>{
  for(const f of [null,...c.features])for(const board of [false,true]){
    const rail=f?.kind==='rail',s=f?Math.max(4,f.s-(rail?26:f.kind==='banks'?7:42)):4;
    const p=Object.assign(spawn(c,s,f?.x||0),{going:true,level:'beginner',v:f?rail?11:f.kind==='banks'?6:14:2});
    let touched=false;
    for(let i=0;i<7200&&!(p.done&&p.v<1.5);i++){
      advance(p,c,1/120,board);
      if(f&&(rail?p.rail===f:f.kind==='banks'?p.s>f.s&&p.s<f.s+f.end&&Math.abs(p.x-f.x)<f.width/2:p.surface==='air'&&p.s>f.s+f.lip&&p.s<f.s+f.end))touched=true;
    }
    assert.ok(p.done&&p.s<c.length&&p.v<1.5);
    assert.ok(!f||touched,f?.name);
    if(!f)assert.equal(p.stats.rails,0);
  }
});
test('Walls and nets hold riders on the snow, on it and in the air',()=>{
  for(const board of [false,true])for(const [s,x,way] of [[20,-3,-1],[120,-6,-1],[100,17,1],[190,-3,-1],[190,-13,1],[190,17,1]]){
    const p=Object.assign(spawn(c,s,x),{going:true,level:'advanced',board,v:14}),net=s===190&&Math.abs(x)<17;
    for(let i=0;i<1200&&!p.done;i++){
      p.move=way;p.pop=i%90===0;advance(p,c,1/120,board);
      assert.ok(p.x<22.4&&p.x>(p.s<c.decor.hall.step?-8.4:-22.4),`${s} ${x}: ${p.s} ${p.x}`);
      if(net&&p.s<291)assert.ok(x<-8.6?p.x<-8.6:p.x>-8.6,'nobody rides through the net');
    }
  }
});
test('Indoor scene builds, updates lift and releases geometry',()=>{
  const ctx=new Proxy({measureText:()=>({width:150}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),createLinearGradient:()=>({addColorStop(){}}),createRadialGradient:()=>({addColorStop(){}}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx}),createElementNS:()=>({addEventListener(){},removeEventListener(){}})}; globalThis.Image=class{}; // pictures never arrive in here
  try{
    const m=makeMountain(c);m.build(-20,45);m.update(10,1/60);
    let lightCount=0;
    m.group.traverse(o=>{if(o.isInstancedMesh&&o.material.color?.getHexString()==='f4faff')lightCount+=o.count;});
    assert.ok(lightCount>100);m.dispose();
  }finally{delete globalThis.document;delete globalThis.Image;}
});
