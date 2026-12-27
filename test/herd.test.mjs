// Friends in one group see the same computer riders, each phone moves its share, and nobody is left behind when a phone goes quiet.
import test from 'node:test'; import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn} from '../public/freeride.js';
import {CAST,begin,step} from '../public/crowd.js';
import {BYTES,open,pack} from '../public/net.js';
import {MOST,isHerd,makeHerd,read,write} from '../public/herd.js';
let dice=77;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const course=makeCourse(RUNS.laps), DT=1/60;
function phone(n){const bots=CAST.map(b=>({...b,out:true,shown:false,first:true,wait:0,p:spawn(course,0,0)}));bots.forEach((b,i)=>{if(b.with)b.mate=bots[i-1];});const h=makeHerd(()=>bots);h.me=n;return {n,bots,h,on:true};}
const start=(ph,i,now)=>{const b=ph.bots[i];if(b.out&&(ph.first||ph.h.settled(now)&&ph.h.mine(i,now))){begin(b,course,{s:20+i*22,x:i%2?4:-4,base:0});b.out=b.first=false;b.shown=true;}};
function run(phones,secs,from,each){for(let now=from;now<from+secs;now+=DT){for(const a of phones){if(!a.on)continue;a.h.step(now,DT,course,spawn);a.bots.forEach((b,i)=>{start(a,i,now);if(!b.out&&!b.by){step(b,course,DT,[]);b.shown=true;}});const m=a.h.tell(now,course,p=>p.s);if(m){assert.ok(m.byteLength<=2048&&m.byteLength%4===0&&m.byteLength!==BYTES);for(const o of phones)if(o!==a&&o.on)o.h.hear(a.n,m,now,course);}}each?.(now);}return from+secs;}
test('a move survives being made small',()=>{
  const b={...CAST[0]};begin(b,course,{s:40,x:2,base:0});for(let t=0;t<9;t+=DT){step(b,course,DT,[]);if(t%1>DT)continue;const m=pack(b.p,course,t), a=open(m,course), [[i,c]]=read(write([[5,m]],t),course);assert.equal(i,5);a.forEach((v,k)=>assert.ok(Math.abs(v-c[k])<=5e-4,k+': '+v+' '+c[k]));}
});
test('four friends see the same riders, share the work, and nobody is there twice',()=>{
  const ph=[1,2,3,4].map(phone);let t=run(ph,8,0), worst=0,n=0;
  t=run(ph,12,t,()=>{CAST.forEach((_,i)=>{const own=ph.filter(a=>!a.bots[i].out&&!a.bots[i].by);assert.ok(own.length<=1,CAST[i].name+' is there twice');if(!own.length)return;for(const a of ph){const b=a.bots[i];if(!b.by||!b.shown)continue;n++;worst=Math.max(worst,Math.hypot(b.p.s-own[0].bots[i].p.s,b.p.x-own[0].bots[i].p.x));}});});
  assert.ok(n>5000,String(n));assert.ok(worst<14,'off by '+worst);
  for(const a of ph)assert.ok(a.bots.filter(b=>!b.out&&!b.by).length<=5,'one phone does too much');
  const pair=CAST.findIndex(b=>b.with);assert.equal(ph.find(a=>a.h.mine(pair,t)),ph.find(a=>a.h.mine(pair-1,t)));
});
test('whoever was there first hands over a fair share to friends who join',()=>{
  const ph=[1,2].map(phone);ph[0].first=true;ph[1].on=false;let t=run(ph,3,0);assert.equal(ph[0].bots.filter(b=>!b.out).length,CAST.length);
  ph[0].first=false;ph[1].on=true;t=run(ph,16,t);const n=ph.map(a=>a.bots.filter(b=>!b.out&&!b.by).length);assert.ok(Math.abs(n[0]-n[1])<=2,n.join());
});
test('when a phone goes quiet, another carries its riders on from where they were',()=>{
  const ph=[1,2].map(phone);let t=run(ph,6,0);const left=ph[1].bots.map((b,i)=>!b.out&&!b.by?[i,b.p.s]:null).filter(Boolean);assert.ok(left.length>2);
  ph[1].on=false;t=run(ph,3,t);
  for(const [i,s] of left){const b=ph[0].bots[i];assert.equal(b.by,0);assert.ok(!b.out);assert.ok(b.p.s>s-3&&b.p.s<s+110,b.name+' jumped '+(b.p.s-s));}
  ph[0].h.forget(2);assert.deepEqual(ph[0].h.crew(t),[1]);
});
test('nonsense is thrown away, and a full message stays small',()=>{
  const p=spawn(course,50,0), m=pack(p,course,1);assert.ok(!isHerd(m));assert.equal(read(m,course),null);
  const bad=write([[1,m]],1);new DataView(bad).setUint8(8,40);const got=read(bad,course,14);assert.ok(!got||got.length<=40&&got.every(([i])=>i<14));
  assert.equal(read(bad.slice(0,40),course),null);
  const noise=new Uint8Array(1200).map(()=>Math.random()*256);new DataView(noise.buffer).setUint32(0,0x44524548,true);assert.doesNotThrow(()=>read(noise.buffer,course,14));
  assert.ok(write(Array.from({length:40},(_,i)=>[i,m]),1).byteLength<=MOST+4);
});
