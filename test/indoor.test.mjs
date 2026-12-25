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
  for(const x of [-5,5]){
    const lane=c.features.filter(f=>f.x===x);
    assert.equal(lane.length,3);
    lane.forEach((f,i)=>assert.ok(f.s+f.end+26<(lane[i+1]?.s||c.finish)));
  }
});
test('All lanes reach the runout and each feature is accessible from practice',()=>{
  for(const f of [null,...c.features])for(const board of [false,true]){
    const rail=f?.kind==='rail',s=f?f.s-(rail?26:42):4;
    const p=Object.assign(spawn(c,s,f?.x||0),{going:true,level:'beginner',v:f?rail?11:14:2});
    let touched=false;
    for(let i=0;i<7200&&!(p.done&&p.v<1.5);i++){
      advance(p,c,1/120,board);
      if(f&&(rail?p.rail===f:p.surface==='air'&&p.s>f.s+f.lip&&p.s<f.s+f.end))touched=true;
    }
    assert.ok(p.done&&p.s<c.length&&p.v<1.5);
    assert.ok(!f||touched,f?.name);
    if(!f)assert.equal(p.stats.rails,0);
  }
});
test('Indoor scene builds, updates lift and releases geometry',()=>{
  const ctx=new Proxy({measureText:()=>({width:150}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:(x,y,w,h)=>({data:new Uint8ClampedArray(w*h*4)})},{get:(o,k)=>o[k]||(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  try{
    const m=makeMountain(c);m.build(-20,45);m.update(10,1/60);
    let lightCount=0;
    m.group.traverse(o=>{if(o.isInstancedMesh&&o.material.color?.getHexString()==='e1faff')lightCount+=o.count;});
    assert.ok(lightCount>100);m.dispose();
  }finally{delete globalThis.document;}
});
