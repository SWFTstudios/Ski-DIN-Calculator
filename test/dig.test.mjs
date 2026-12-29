// The shovel: a booter you dig yourself is real snow, throws you, and is shared with friends.
import {site,dug} from '../src/dug.js';
import test from 'node:test';import assert from 'node:assert/strict';
import {makeCourse,RUNS,loadRun} from '../public/course.js';import {spawn,advance} from '../public/freeride.js';
import {helpOut,FULL,SCOOP,sizeOf,spotFor,makeDigger,clean,booter,stances} from '../public/dig.js';
import './fixtures/load-runs.mjs';
await loadRun('heliroam');
const c=makeCourse(RUNS.copproam), W=c.works;
// Places beside the trails where one can stand, straight down the hill.
const places=(c,most=12)=>{const out=[];for(const t of c.trails)for(let i=6;i<t.p.length-6&&out.length<most;i+=9)for(const k of [1,-1]){const off=k*((k>0?t.l[i]:t.r[i])+9), s=t.p[i][0]-Math.sin(t.dir[i])*off, x=t.p[i][1]+Math.cos(t.dir[i])*off, way=c.fall(s,x);if(way!==null&&!spotFor(c,s,x,way)){out.push({s,x,way});break;}}return out;};
const spots=places(c);
const stroll=(p,c,d,secs,each=()=>{})=>{for(let t=0;t<secs;t+=1/60){p.move=p.gas=0;each(p,t);advance(p,c,1/60);d.step(1/60);}};
const digger=(c,o,more={})=>{const p=Object.assign(spawn(c,o.s-2.4*Math.cos(o.way),o.x-2.4*Math.sin(o.way)),{base:o.way,foot:true,own:true,going:true}), said=[], sent=[], d=makeDigger({P:p,course:()=>c,where:()=>'copproam',say:t=>said.push(t),send:m=>sent.push(structuredClone(m)),...more});c.at(p);p.turn=0;p.haul=0;return {p,d,said,sent};};
test('there is room for booters beside the trails, and none on them',()=>{
  assert.ok(spots.length>8,spots.length);const t=c.trails.find(t=>t.title&&!t.wild), [s,x]=t.p[8];assert.match(spotFor(c,s,x,t.dir[8]),/groomed/);
  const o=spots[0];assert.match(spotFor(c,o.s,o.x,o.way+Math.PI),/down the hill/);assert.ok(spotFor(makeCourse(RUNS.laps),50,0,0));
});
test('you walk to the side of the pile, dig, and it grows to a full booter that stays put',()=>{
  const o=spots[1], {p,d,said,sent}=digger(c,o);d.take();assert.ok(d.out);const flat=c.height(o.s,o.x);d.begin();assert.ok(d.on);const lip=structuredClone(d.site);
  let last=0;stroll(p,c,d,3+FULL*SCOOP*1.1,()=>{const h=c.height(o.s,o.x)-flat;assert.ok(h>=last-.02);last=h;});
  assert.equal(d.on,null,'stops by itself');const site=W.get(lip.id);assert.equal(site.n,FULL);assert.equal(site.s,lip.s);assert.ok(last>1.7&&last<2.1,String(last));assert.match(said.at(-1),/send it/);
  assert.ok(sent.length>=FULL-1&&sent.every(m=>m.site&&m.run==='copproam'));assert.ok(Math.hypot(p.s-o.s,p.x-o.x)<5);assert.equal(c.snow(o.s-3*Math.cos(o.way),o.x-3*Math.sin(o.way)),0,'packed run-in');
  d.begin();assert.match(said.at(-1),/as big/);d.remove(site);assert.ok(Math.abs(c.height(o.s,o.x)-flat)<1e-9);
});
test('push the stick and you walk away from it',()=>{
  const {p,d}=digger(c,spots[2]);d.take();d.begin();stroll(p,c,d,3);assert.ok(d.on);assert.ok(p.spadeK>.9);stroll(p,c,d,1.5,p=>{p.gas=1;});assert.equal(d.on,null);assert.ok(p.v>.5);W.load([]);
});
for(const board of [false,true])test('every size throws you, bigger ones further, and you ride away from it '+(board?'on a board':'on skis'),()=>{
  const far=[];for(const n of [8,18,FULL]){let air=0,down=0;for(const o of spots.slice(0,8)){
    W.load([{id:'aaaaaa',k:'booter',...o,n}]);const f=W.hits[0];assert.ok(f.lip>0&&f.end>f.lip);
    const p=Object.assign(spawn(c,o.s-15*Math.cos(o.way),o.x-15*Math.sin(o.way)),{base:o.way,going:true,own:true,level:'beginner',v:9});c.at(p);let most=0;
    for(let t=0;t<5;t+=1/60){p.move=0;p.gas=0;advance(p,c,1/60,board);assert.ok(Number.isFinite(p.s+p.x+p.y+p.v));if(p.surface==='air')most=Math.max(most,p.airTime);}air+=most/8;down+=p.stats.falls;}
    far.push(air);if(n<FULL)assert.ok(down<=3,`${down} falls at ${n}`);}
  W.load([]);console.log(far);assert.ok(far[0]>.3&&far[1]>far[0]&&far[2]>far[1],far.join());
});
test('a trail you pack is firm underfoot, and it is one line',()=>{
  const o=spots[3], {p,d,said}=digger(c,o), before=c.snow(p.s,p.x);assert.ok(before>.4);d.take();d.pack();assert.ok(d.packing);const from=[p.s,p.x];
  stroll(p,c,d,8,p=>{p.gas=1;});d.pack();assert.ok(!d.packing);assert.match(said.at(-1),/packed/);const t=W.list[0];assert.ok(t.p.length>4);const [s,x]=t.p[3];assert.ok(c.snow(s,x)<.01);assert.ok(Math.hypot(p.s-from[0],p.x-from[1])>5);assert.deepEqual(clean(structuredClone(t)),t);W.load([]);
});
test('it is still there next time, and twelve is the most',()=>{
  const m=new Map(), store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}, o=spots[4], {d}=digger(c,o,{store});d.take();d.begin();d.scoop();d.scoop();const n=d.site.n;
  const c2=makeCourse(RUNS.copproam), b=digger(c2,spots[5],{store});b.d.visit();assert.equal(c2.works.list.length,1);assert.equal(c2.works.list[0].n,n);assert.ok(c2.height(o.s,o.x)-c2.ground(o.s,o.x)>.3);
  for(const q of spots.slice(5)){Object.assign(b.p,{s:q.s-2.4*Math.cos(q.way),x:q.x-2.4*Math.sin(q.way),base:q.way,turn:0});b.d.take();b.d.begin();b.d.stop();}assert.ok(c2.works.list.length<=12);W.load([]);
  m.set('steez-dug','{"copproam":[{"id":"x"},7],"y":3}');digger(c2,o,{store});
});
test('friends dig on the same pile: every scoop counts, and nobody else can knock yours down',()=>{
  const c2=makeCourse(RUNS.copproam), o=spots[6], A=digger(c,o), B=digger(c2,o);A.d.visit();B.d.visit();const pass=()=>{const a=A.sent.splice(0), b=B.sent.splice(0);a.forEach(m=>B.d.heard(m,'Ana'));b.forEach(m=>A.d.heard(m,'Ben'));};
  A.d.take();A.d.begin();A.d.scoop();pass();assert.equal(c2.works.list[0].by,'Ana');B.d.take();B.d.begin();assert.equal(B.d.on,A.d.on);
  A.d.scoop();B.d.scoop();pass();assert.equal(W.list[0].n,4);assert.equal(c2.works.list[0].n,4);assert.equal(c.height(o.s,o.x),c2.height(o.s,o.x));
  assert.equal(A.d.heard({run:'copproam',gone:W.list[0].id},'Ben'),null);assert.equal(W.list.length,1);A.d.remove(W.list[0]);pass();assert.equal(c2.works.list.length,0);
  for(const bad of [null,{},{run:'copproam'},{run:'copproam',site:{id:'aaaaaa',k:'booter',s:NaN,x:0,way:0,n:3}},{run:'copproam',site:{id:'<b>aaaa',k:'booter',s:1,x:0,way:0,n:3}},{run:'copproam',site:{id:'aaaaaa',k:'booter',s:1,x:0,way:0,n:999}}])assert.equal(A.d.heard(bad),null);
  A.d.heard({run:'copproam',site:{id:'bbbbbb',k:'booter',...o,n:9}},'Ben');assert.equal(W.list.length,1);A.d.alone();assert.equal(W.list.length,0);
});
test('on Cloudbreak too',()=>{const k=makeCourse(RUNS.heliroam), at=places(k,6);assert.ok(at.length>3,at.length);k.works.load([{id:'aaaaaa',k:'booter',...at[0],n:FULL}]);assert.ok(k.height(at[0].s,at[0].x)-k.ground(at[0].s,at[0].x)>1.5);assert.equal(k.firm(at[0].s,at[0].x),0);});
test('the group’s server and the phones agree on what a booter or a trail may be',()=>{
  const p=Array.from({length:5},(_,i)=>[100+i*1.5,3]), good=[{id:'abcdef12',k:'booter',s:10.123,x:-4,way:.5,n:30},{id:'abcdef12',k:'trail',p}];
  const bad=[null,{},{...good[0],id:'<b>'},{...good[0],n:31},{...good[0],n:0},{...good[0],s:NaN},{...good[0],way:9},{...good[0],s:'1'},{...good[1],p:[[0,0]]},{...good[1],p:[[0,0],[9,9]]},{...good[1],p:[...Array(71)].map((_,i)=>[i,0])}];
  for(const o of [...good,...bad])assert.deepEqual(site(o),clean(o)||null,JSON.stringify(o));
  assert.ok(good.every(o=>site(o))&&!bad.some(o=>site(o)));
  assert.deepEqual(dug({gone:'abcdef12'}),{gone:'abcdef12'});assert.equal(dug({gone:'../x'}),null);assert.equal(dug({site:good[0],add:900}).add,4);
});
test('your crew steps out, digs at a place of their own, and goes back to their skis',()=>{
  const o=spots[6];W.load([{id:'aaaaaa',k:'booter',...o,n:12}]);const f=W.hits[0], crew=[4,-5].map(k=>{const p=Object.assign(spawn(c,o.s-9*Math.cos(o.way)-k*Math.sin(o.way),o.x-9*Math.sin(o.way)+k*Math.cos(o.way)),{base:o.way});return {p,home:[p.s,p.x],job:null};}), all=crew.map(b=>b.p);
  const run=(secs,f)=>{for(let t=0;t<secs;t+=1/60)for(const b of crew){if(b.job||f)b.job=helpOut(b.p,b.job,f,1/60,c,all);assert.ok(Number.isFinite(b.p.s+b.p.x+b.p.y));}};
  run(12,f);for(const {p} of crew){assert.ok(p.foot&&p.spade===1&&p.spadeK>.9&&p.spadeT>1);assert.ok(Math.hypot(p.s-o.s,p.x-o.x)<6);}
  assert.ok(Math.hypot(all[0].s-all[1].s,all[0].x-all[1].x)>.8,'not in the same place');
  run(15,null);for(const b of crew){assert.equal(b.job,null);assert.ok(!b.p.foot&&!b.p.spade);assert.ok(Math.hypot(b.p.s-b.home[0],b.p.x-b.home[1])<.01);}W.load([]);
});
test('it works in the deep snow of the helicopter mountain too',()=>{
  const h=makeCourse(RUNS.heliroam), at=places(h,6);assert.ok(at.length>3,at.length);const {p,d}=digger(h,at[1]);d.take();d.begin();const flat=h.ground(at[1].s,at[1].x);stroll(p,h,d,3+FULL*SCOOP*1.1);
  assert.equal(h.works.list[0].n,FULL);assert.ok(h.height(at[1].s,at[1].x)-flat>1.7);assert.ok(h.firm(at[1].s,at[1].x)<.01);
});
