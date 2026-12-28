// Helping out: what a trick is worth, who asks for what on every mountain, what comes back for it, and the story's days.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as COURSE from '../public/course.js';
import {createRequire} from 'node:module';
import {ASKS,JOBS,LOCALS,REST,TIP_GAP,askOf,asking,crowd,favors,fill,finish,hillOf,hiring,order,ticket,wage,waits,worth} from '../public/favors.js';
import {career,nextGoal,makeStory,waiting} from '../public/story.js';
import {read} from '../public/clock.js';
const air=o=>({kind:'air',name:'x',spun:0,flips:0,...o});
test('A bigger trick is worth more, from nothing to three dollars',()=>{
  assert.deepEqual([air(),air({spun:180}),air({spun:540,grab:'Mute'}),air({spun:720,flips:1}),{kind:'rail',name:'50-50'}].map(worth),[0,1,2,3,1]);assert.equal(worth(null),0);
});
test('The crowd pays now and then, never often, and a bet is won by doing it again',()=>{
  const k={}, big=air({spun:1080,flips:2});let got=0;for(let t=0;t<7200;t+=10){const r=crowd(k,big,t);got+=r?.pay||0;}assert.ok(got<60,'two hours of the biggest tricks: '+got);
  const b={}, seq=[.1,.5,.1,.1], r=crowd(b,big,1000,()=>seq.shift());assert.ok(r.bet);assert.equal(crowd(b,big,1010).pay,1);assert.equal(crowd(b,big,1012,()=>0),null);assert.equal(crowd(b,air({spun:180}),1010+TIP_GAP-1,()=>0),null);
  assert.equal(crowd({},big,1000,(q=>()=>q.shift())([.1,.9,.1,.1]),['Pip']).meal,true);
});
test('Every mountain has something to ask, on a trail that is really there',()=>{
  const runs=Object.keys(COURSE.RUNS), seen=new Set();
  for(const run of [...COURSE.MOUNTAINS.map(m=>runs.find(r=>COURSE.mountainOf(r)===m.id&&!COURSE.RUNS[r].open)),'laps','superpipe','superstar','payday'].filter(Boolean)){
    const h=hillOf(run,COURSE);if(!h)continue;seen.add(h.id);const list=asking(favors(),h,0);assert.ok(list.length>=1);
    for(const o of list){assert.ok(COURSE.wayOf(o.run)&&COURSE.RUNS[o.run].finish>500&&COURSE.RUNS[o.run].finish<20000,o.run);assert.ok(!/[{}]/.test(fill(askOf(o).say,o,COURSE)));assert.deepEqual(favors(JSON.parse(JSON.stringify({on:o}))).on,o);}
  }
  for(const id of Object.keys(LOCALS))assert.ok(seen.has(id),id);
  for(const L of Object.values(LOCALS)){assert.equal(L.asks.length,3);assert.ok(createRequire(import.meta.url)('../public/lodge.js').items[L.gear],L.gear);}
  assert.equal(new Set(Object.values(LOCALS).map(l=>l.gear)).size,Object.keys(LOCALS).length);
});
test('A favor from start to end: food, then a few dollars, then something to wear',()=>{
  const c=favors(), h=hillOf('laps',COURSE), got=[];
  for(let i=0;i<3;i++){c.on=asking(c,h,0).find(o=>o.local);got.push(finish(c,0));}
  assert.deepEqual(got.map(r=>Object.keys(r)[0]),['meal','cash','gear']);assert.ok(!asking(c,h,0).some(o=>o.local));
  c.on=asking(c,h,0)[0];const r=finish(c,100);assert.ok(r.cash<10||r.meal);assert.equal(asking(c,h,120).length,0);assert.equal(asking(c,h,170).length,1);
  assert.equal(favors({on:{ask:'no'},far:{steez:9,x:1},next:3}).far.steez,3);assert.ok(Object.keys(ASKS).length>7);
});
test('Whoever waits stands on the snow beside the way down, and nowhere else',()=>{
  const course=COURSE.makeCourse('laps'), o={run:'laps',at:.5,side:1}, w=waits(o,'laps',course,1000);assert.ok(Math.abs(w.x)<course.half(w.s)&&w.s===500);assert.equal(waits(o,'jibline',course,1000),null);
  assert.ok(waits(o,'x',{open:true,spots:[{id:'laps',s:10,x:5,base:0}]},9).s>10);
});
test('Jobs: the pay is small, and they don’t need you all day',()=>{
  for(const j of Object.keys(JOBS)){assert.equal(wage(j,99,20),JOBS[j].most);assert.equal(wage(j,0,20),5);}
  const c=favors({worked:1e6});assert.ok(!hiring(c,1e6+REST-1)&&hiring(c,1e6+REST));
  for(let i=0;i<20;i++)assert.ok(order(i).length>=1&&order(i).length<=3);let good=0;for(let i=0;i<400;i++){const t=ticket('Friday','Here');good+=t.ok;assert.equal(t.ok,t.place==='Here'&&['Friday','Season'].includes(t.day));}assert.ok(good>160&&good<300);
});
test('Some parts of the story have a day of their own',()=>{
  const c=career(), ch=c.done;c.past=1;for(const id of ['jump','steel','lap','grab','half','butter','three','jib','pipe','eight'])ch[id]=1;
  assert.ok(!nextGoal(c).wait,'without a clock nothing waits');const now=600, due=nextGoal(c,'',now).wait;assert.deepEqual([read(due).day,read(due).hour],[3,9]);
  assert.equal(nextGoal(c,'',now+500).wait,due,'the day stays put');assert.equal(career(JSON.parse(JSON.stringify(c))).due.film,due);assert.ok(!nextGoal(c,'',due).wait);
  const step=nextGoal(c,'',now).step, s=makeStory(c), p={stats:{falls:0},s:0,done:false,feat:null};s.tick(p,'laps',now);
  for(let i=0;i<6;i++){p.feat={name:'t'+i,kind:'air',air:1,off:0,spun:0,flips:0,score:1};s.tick(p,'laps',now);}p.done=true;s.tick(p,'laps',now);assert.ok(!c.done.film,'not before the day');
  c.told.film=1;assert.equal(waiting(c,step,now),0,'once it has begun it doesn’t stop');
});
