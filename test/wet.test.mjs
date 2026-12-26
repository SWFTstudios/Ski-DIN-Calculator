/* Water and fog on the goggles: when they build up, when the glove comes, and what a rub is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeWet,makeBreath,splash,free,WIPE} from '../public/wet.js';
const {LINK}=createRequire(import.meta.url)('../public/link.js');
const ride=(more={})=>({surface:'snow',v:10,edge:0,brake:0,slash:0,soft:0,impact:0,down:0,press:0,gas:0,holds:{},lipIn:null,...more});
const run=(w,p,seconds,o)=>{const seen=[];for(let i=0;i<seconds*60;i++)seen.push({...w.step(1/60,p,o)});return seen;};

test('Cruising hardly wets the lens. A hockey stop, deep snow and a hard landing do',()=>{
  assert.equal(splash(ride()),0);
  assert.ok(splash(ride({slash:1,brake:1}))>.2);assert.ok(splash(ride({soft:1,edge:.8}))>splash(ride({edge:.8})));
  const w=makeWet();run(w,ride({surface:'air'}),.5);run(w,ride({impact:1}),.1);assert.ok(w.amount.snow>.3);const stuck=w.amount;run(w,ride(),4);assert.ok(w.amount.snow<stuck.snow*.6&&w.amount.wet>stuck.wet+.05,'it melts into drops');
  const off=makeWet();run(off,ride({surface:'air',slash:1,brake:1}),2);assert.equal(off.amount.wet+off.amount.snow,0);
});
test('Fog stays light however long you stand there, and speed clears it',()=>{
  const w=makeWet(), still=ride({v:0,brake:1});run(w,still,600,{auto:false});
  assert.ok(w.amount.fog>.4&&w.amount.fog<=.7);const was=w.amount.fog;run(w,ride({v:20}),40,{auto:false});assert.ok(w.amount.fog<was*.6);
});
test('The glove comes by itself once the lens is wet, and leaves it clean',()=>{
  const w=makeWet();run(w,ride({slash:1,brake:1}),3);assert.ok(!w.wiping,'not in the middle of a stop');assert.ok(w.amount.wet+w.amount.snow>.8);
  let seen=run(w,ride(),14);const up=seen.filter(o=>o.k>0);
  assert.ok(up.length>50&&up.length<=WIPE*60+1);assert.equal(Math.max(...up.map(o=>o.k)),1);
  assert.ok(up[0].x>.9&&up.at(-1).x<-.9);assert.ok(w.amount.wet+w.amount.snow<.05);
  assert.ok(seen.slice(0,-1).every((o,i)=>Math.abs(seen[i+1].k-o.k)<.12),'no jumps');
});
test('You breathe out about every four seconds, quicker when you work, and speed thins it',()=>{
  const puffs=(p,s=60)=>{const b=makeBreath();let n=0,was=0,most=0;for(let i=0;i<s*60;i++){const o=b.step(1/60,p);if(o.blow>0&&!was)n++;was=o.blow;most=Math.max(most,o.power);assert.ok(o.age>=0&&o.age<=1&&o.blow>=0);}return [n,most];};
  const [rest,thick]=puffs(ride({v:0})), [work]=puffs(ride({v:1,gas:1})), [,thin]=puffs(ride({v:20}));
  assert.ok(rest>=14&&rest<=17,rest+'');assert.ok(work>rest*1.5&&work<32,work+'');assert.ok(thin<thick*.7);
});
test('It waits for a jump, a rail or a grab to be over',()=>{
  for(const p of [{surface:'air'},{rail:{}},{lipIn:.8},{held:true},{edge:.8},{press:1}])assert.ok(!free(ride(p)),JSON.stringify(p));
  assert.ok(free(ride())&&free(ride({v:0})));
});
test('A rub wipes at once, also when nothing wipes by itself, but not with a hand on the skis',()=>{
  const w=makeWet();run(w,ride({slash:1,brake:1}),3,{auto:false});run(w,ride(),20,{auto:false});assert.ok(w.amount.wet>.3);
  w.rub();assert.ok(run(w,ride(),.5,{auto:false}).some(o=>o.k===1));run(w,ride(),1,{auto:false});assert.ok(w.amount.wet<.05);
  w.rub();const busy=run(w,ride({surface:'air',holds:{mute:1}}),1,{auto:false});assert.ok(busy.every(o=>o.k===0));
  assert.ok(run(w,ride(),1,{auto:false}).some(o=>o.k>0),'then it comes');
});
test('Less movement: the lens clears without a glove. A paused ride stands still',()=>{
  const w=makeWet();run(w,ride({slash:1,brake:1}),3);const all=run(w,ride(),14,{calm:true});
  assert.ok(all.every(o=>o.k===0&&o.smear===0&&Math.abs(o.front)>1.5));assert.ok(w.amount.wet<.05);
  const a={...w.step(0,ride())};assert.deepEqual({...w.step(0,ride({slash:1,brake:1}))},a);
});
test('The camera pole keeps its hand, so the other one wipes',()=>{
  for(const [p,hand] of [[{},1],[{pole:1,poleHand:1},1],[{pole:1,poleHand:-1},0]]){const w=makeWet();w.rub();assert.equal(run(w,ride(p),.5).at(-1).hand,hand);}
});
test('A rub is back and forth. One long drag is only a drag',()=>{
  let n=0;const r=LINK.rub(()=>n++);let t=0;const go=(dx,steps=5)=>{for(let i=0;i<steps;i++)r(dx/steps,t+=16);};
  go(400,30);assert.equal(n,0);t+=1000;go(40);go(-40);assert.equal(n,0);go(40);assert.equal(n,1);
  t+=1000;go(40);t+=1000;go(-40);t+=1000;go(40);assert.equal(n,1);for(let i=0;i<20;i++)go(i%2?4:-4);assert.equal(n,1);
});
test('Sideways on a board only the front hand reaches. If it holds the camera pole, the lens clears without a glove',()=>{
  for(const near of [0,1]){const w=makeWet();w.rub();const o=run(w,ride(),.5,{near}).at(-1);assert.equal(o.hand,near);assert.ok(o.k>0);}
  const w=makeWet();run(w,ride({slash:1,brake:1}),3,{auto:false});w.rub();assert.ok(run(w,ride({pole:1,poleHand:1}),2,{near:0,auto:false}).every(o=>o.k===0));assert.ok(w.amount.wet<.05);
});
