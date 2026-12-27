import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {EVENTS,KINDS,LEVELS,RIVALS,clock,drive,enter,eventsIn,field,grade,judge,keepBest,makeMatch,nth,prize,route,talent} from '../public/contest.js';
import {RUNS,loadRun,makeCourse} from '../public/course.js';
import {CAST} from '../public/crowd.js';
const people=()=>[['Pip','ski'],['Moss','board'],['Juno','ski'],['Tuck','board']].map(([name,sport])=>({name,sport,cm:172,kg:70,poles:sport==='ski'})).concat(CAST.map(b=>({...b,poles:b.sport!=='board'})));
const courseOf=async e=>{await loadRun(e.run);return makeCourse(RUNS[e.run]);};
// A whole contest, with you ridden by the same legs at a level of your own. Slow riders may take four minutes at most.
async function ride(id,level,mine='medium',o={}){
  const event=EVENTS.find(e=>e.id===id), course=await courseOf(event), me={name:'You',sport:'ski',poles:true}, m=makeMatch({event,level,bots:people(),course,me:{},...o});
  while(m.line()){enter(me,event,course,m.me.lane,mine,2,m.way);let n=0;while(!m.over&&n++<15000){if(m.t>=0)drive(me,event,course,1/60);m.step(1/60,me.p);}assert.ok(m.over,id+' ends');while(!m.settle(50));}
  return m;
}
const byId=(ids,f)=>Promise.all(ids.map(f));

test('Every event is on a run that exists, ends at its finish line, and finds its rivals',async()=>{
  for(const e of EVENTS){const c=await courseOf(e);assert.ok(KINDS[e.kind]);if(!e.trail)assert.equal(e.to,c.finish,e.id);assert.ok(route(e,c).long>200);if(e.kind==='pipe')assert.ok(c.pipes.length);assert.equal(field(e.kind,people()).length,RIVALS);}
  assert.equal(new Set(EVENTS.map(e=>e.id)).size,EVENTS.length);
});
test('The riders in the game carry the names the contests look for',()=>{
  const hub=readFileSync(new URL('../public/hub.js',import.meta.url),'utf8');
  assert.match(hub,/const B = \(name, sport, look, ids\) => \(\{ \.\.\.WARDROBE\.BASE, \.\.\.look, name, sport,/,'a kit’s own name must not take the rider’s');
  for(const n of ['Pip','Moss','Juno'])assert.ok(hub.includes(`B('${n}'`));
});
test('A judged contest is two runs, and the best one counts',async()=>{
  await byId(EVENTS.filter(e=>e.kind!=='race').map(e=>e.id),async id=>{
    const m=await ride(id,'easy'), t=m.table();assert.equal(t.length,RIVALS+1);
    for(const o of t){assert.equal(o.runs.length,2);assert.equal(o.best,Math.max(...o.runs.map(r=>r.score)));assert.ok(o.best>5&&o.best<100,id+' '+o.name+' '+o.best);}
    for(let i=1;i<t.length;i++)assert.ok(t[i-1].best>=t[i].best);assert.ok(m.last&&m.settled);assert.equal(m.line(),null);
  });
});
test('Everyone finishes a race, and harder rivals are quicker',async()=>{
  const wins=await byId(['superstar','rukafis','javelin'],async id=>{
    const [e,m,h]=await Promise.all(['easy','medium','hard'].map(l=>ride(id,l))), mean=x=>{const a=x.rivals.map(r=>r.runs[0].time);assert.ok(a.every(t=>t>10),id);return a.reduce((n,v)=>n+v)/a.length;};
    assert.ok(mean(e)>mean(m)+3&&mean(m)>mean(h)+2,[mean(e),mean(m),mean(h)].join());return e.table()[0].you&&!h.table()[0].you;
  });
  assert.ok(wins.every(Boolean),'a fair rider beats the easy field and not the hard one');
});
test('Nobody moves until the gate opens, except those who drop in before you',async()=>{
  const event=EVENTS.find(e=>e.id==='superstar'), course=await courseOf(event), race=makeMatch({event,bots:people(),course,me:{}});
  const at=race.line();assert.ok(race.t<-3);assert.ok(Math.abs(at.x)<2,'you stand near the middle');
  for(let i=0;i<180;i++)race.step(1/60,{s:4,x:0,stats:{falls:0},points:0});assert.ok(race.rivals.every(r=>r.b.went<.5));
  const lanes=[race.me.lane,...race.rivals.map(r=>r.b.lane)].sort((a,b)=>a-b);for(let i=1;i<lanes.length;i++)assert.ok(lanes[i]-lanes[i-1]>.9,'room between them');
  const e2=EVENTS.find(e=>e.kind==='pipe'), jam=makeMatch({event:e2,bots:people(),course:await courseOf(e2),me:{}});jam.line();
  assert.equal(jam.rivals.filter(r=>r.wait<0&&r.b.went>=0).length,2);assert.equal(jam.rivals.filter(r=>r.wait>3).length,3);
});
test('Among friends there are no computer riders, one run, and no countdown of its own',async()=>{
  const m=await ride('bttrpipe','','medium',{alone:true,x:1.7});assert.equal(m.rivals.length,0);assert.equal(m.runs,1);assert.equal(m.me.runs.length,1);assert.equal(m.gate.x,1.7);assert.ok(m.settled);
});
test('The judges count repeats for less and falls for a lot',()=>{
  const run=list=>{const j=judge(), p={stats:{falls:0},points:0,surface:'snow',airTime:0};j.watch(p);for(const [name,pts] of list){if(name==='fall')p.stats.falls++;else{p.points+=pts;p.msg=name+'  +'+pts;}j.watch(p);}return j;};
  const mix=run([['Left 360 · Mute',400],['Right 540 · Safety',400]]), same=run([['Left 360 · Mute',400],['Right 360 · Mute',400]]), fell=run([['Left 360 · Mute',400],['fall'],['Right 540 · Safety',400]]);
  assert.ok(mix.score(1700)>same.score(1700));assert.ok(mix.score(1700)>fell.score(1700)*1.4);assert.match(same.words(),/Repeated/);assert.match(fell.words(),/fall/);assert.equal(run([]).score(1700),0);
  assert.equal(grade(1700,0,1700),50);assert.ok(grade(1e6,0,1700)<=100);
});
test('A finish counts to the hundredth, and one line says where you are',async()=>{
  const event=EVENTS.find(e=>e.id==='superstar'), course=await courseOf(event), m=makeMatch({event,bots:people(),course,me:{},rnd:()=>.5});m.line();
  const p={s:4,x:0,v:20,surface:'snow',stats:{falls:0},points:0};while(m.t<0)m.step(1/60,p);
  while(!m.over){p.s+=20/60;m.step(1/60,p);if(m.me.went>100&&m.me.went<101){const s=m.standing();assert.ok(s.lead&&s.gap>0&&s.to);}}
  assert.ok(Math.abs(m.me.time-936/20)<.03,String(m.me.time));assert.ok(p.done);
});
test('Your best is kept, and a win at each level',()=>{
  const a=keepBest(undefined,{race:true,best:50,place:3,level:'easy'});assert.ok(a.first&&!a.better);
  const b=keepBest(a,{race:true,best:48,place:1,level:'easy'});assert.ok(b.better);assert.equal(b.won.easy,1);
  const c=keepBest(b,{race:true,best:60,place:4,level:'hard'});assert.equal(c.best,48);assert.deepEqual(c.won,{easy:1,hard:4});assert.ok(!c.better);
  assert.equal(keepBest({best:60,won:{}},{race:false,best:71,place:2,level:'easy'}).best,71);
});
test('Made-up mountains can bring races of their own, along one trail',async()=>{
  const runs={laps:RUNS.laps,big:{events:[{id:'peak',title:'Peak race',trail:'Ridge'},{id:'x',kind:'pipe',trail:'Ridge'},{title:'no id'}]}}, list=eventsIn(runs);
  assert.deepEqual(list.map(e=>e.id),['steezslope','peak']);assert.equal(list[1].run,'big');
  await loadRun('copproam');const course=makeCourse(RUNS.copproam);
  assert.equal(route({trail:'Nowhere'},course),null);
});
test('Names and numbers read well',()=>{
  assert.deepEqual([1,2,3,4,11,21].map(nth),['1st','2nd','3rd','4th','11th','21st']);assert.equal(clock(62.856),'1:02.86');assert.equal(clock(9.5),'9.50 s');assert.equal(clock(null),'Did not finish');
  assert.ok(talent('hard',4).skill>talent('medium',0).skill&&talent('medium',4).pace>talent('easy',0).pace);assert.deepEqual(Object.keys(LEVELS),['easy','medium','hard']);
});
test('The first three win game cash, more against harder riders',()=>{
  for(const l of Object.keys(LEVELS)){assert.ok(prize(l,1)>prize(l,2)&&prize(l,2)>prize(l,3)&&prize(l,3)>0);assert.equal(prize(l,4),0);}
  assert.ok(prize('hard',1)>prize('medium',1)&&prize('medium',1)>prize('easy',1));assert.equal(prize('',1),0);assert.equal(prize('easy',0),0);
});
