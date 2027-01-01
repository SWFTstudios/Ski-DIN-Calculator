import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {JAM,chooseHuck,chooseTrick,EVENTS,FORMATS,JAMMERS,KINDS,LANE,LEVELS,LATE,RIVALS,jammed,lanesFor,poles,ridersIn,timed,POINTS,SERIES,STYLES,addResult,goodSeries,jumpOf,newSeries,runsOf,seriesTable,trickKey,clock,drive,enter,eventsIn,field,grade,judge,keepBest,makeMatch,nth,prize,route,talent} from '../public/contest.js';
import {RUNS,loadRun,makeCourse} from '../public/course.js';
import {CAST} from '../public/crowd.js';
import {gatesAt,layout,makeHeat,nearestSpot,nextMark,roar,waymarks} from '../public/arena.js';
import {bibId,readBib,tidyName} from '../public/bib.js';
const people=()=>[['Pip','ski'],['Moss','board'],['Juno','ski'],['Tuck','board']].map(([name,sport])=>({name,sport,cm:172,kg:70,poles:sport==='ski'})).concat(CAST.map(b=>({...b,poles:b.sport!=='board'})));
const courseOf=async e=>{await loadRun(e.run);return makeCourse(RUNS[e.run]);};
const HERE=eventsIn(RUNS); // knuckle hucks are only listed where Knuckle Hill is part of the game
// The same dice every time, so a test that passes keeps passing.
const dice=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
// A whole contest, with you ridden by the same legs at a level of your own. Slow riders may take four minutes at most.
async function ride(id,level,mine='medium',o={}){
  const event=EVENTS.find(e=>e.id===id), course=await courseOf(event), luck=Math.random;Math.random=dice(o.seed??1);
  try{const me={name:'You',sport:'ski',poles:true}, m=makeMatch({event,level,bots:people(),course,me:{},...o});
  while(m.line()){enter(me,event,course,m.me.lane,mine,2,m.way);let n=0;while(!m.over&&n++<15000){if(m.t>=0)drive(me,event,course,1/60);m.step(1/60,me.p);}assert.ok(m.over,id+' ends');while(!m.settle(50));}
  return m;}finally{Math.random=luck;}
}
const byId=(ids,f)=>Promise.all(ids.map(f));

test('Every event is on a run that exists, ends at its finish line, and finds its rivals',async()=>{
  for(const e of HERE.filter(e=>EVENTS.some(o=>o.id===e.id))){const c=await courseOf(e);assert.ok(KINDS[e.kind]);if(e.jump){const f=jumpOf(e,c);assert.ok(f,e.id);assert.ok(f.s-e.from>(e.kind==='knuckle'?85:90)&&e.to>f.s+f.end+10&&e.to<=c.finish,e.id+' has room before and after the jump');}else if(e.kind==='slalom')assert.ok(e.to<=c.finish);else if(!e.trail)assert.equal(e.to,c.finish,e.id);assert.ok(route(e,c).long>(e.jump?160:200));if(e.kind==='pipe')assert.ok(c.pipes.length);assert.equal(field(e.kind,people()).length,ridersIn(e,'final')-1);}
  assert.equal(new Set(EVENTS.map(e=>e.id)).size,EVENTS.length);
});
test('The riders in the game carry the names the contests look for',()=>{
  const hub=readFileSync(new URL('../public/hub.js',import.meta.url),'utf8');
  assert.match(hub,/const B = \(name, sport, look, ids\) => \(\{ \.\.\.WARDROBE\.BASE, \.\.\.look, name, sport,/,'a kit’s own name must not take the rider’s');
  for(const n of ['Pip','Moss','Juno'])assert.ok(hub.includes(`B('${n}'`));
});
test('A judged contest is two runs, and the best one counts',async()=>{
  await byId(EVENTS.filter(e=>e.kind==='slopestyle'||e.kind==='pipe').map(e=>e.id),async id=>{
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
  const e2=HERE.find(e=>e.kind==='trick'), jam=makeMatch({event:e2,bots:people(),course:await courseOf(e2),me:{}});jam.line();
  assert.equal(jam.rivals.filter(r=>r.wait<0&&r.b.went>=0).length,3);assert.equal(jam.rivals.length,JAMMERS);assert.equal(jam.rivals.filter(r=>r.wait>3).length,6);
});
test('Slopestyle, halfpipe and big air are one rider at a time, and the gate stays shut until the course is clear',async()=>{
  const event=EVENTS.find(e=>e.id==='steezslope'), course=await courseOf(event), idle={s:4,x:0,v:0,surface:'snow',stats:{falls:0},points:0};
  for(const luck of [.05,.5,.95]){
    const m=makeMatch({event,bots:people(),course,me:{},rnd:()=>luck});m.line();const first=m.waiting, t=m.t;assert.equal(!!first,luck>.1);
    for(let n=0;m.waiting&&n<4000;n++){m.step(1/60,idle);assert.ok(m.rivals.filter(r=>!r.stands).length<2);if(m.waiting)assert.equal(m.t,t);}
    assert.equal(m.waiting,'');for(let i=0;i<300;i++)m.step(1/60,idle);assert.ok(m.t>0);assert.ok(m.rivals.every(r=>r.stands),'nobody else is on it while you ride');
    const down=m.rivals.filter(r=>r.over).length;assert.equal(down,Math.floor(luck*6));m.step(1/60,{...idle,done:true});assert.ok(m.over&&m.settled===(down===5));while(!m.settle(50));assert.ok(m.rivals.every(r=>r.runs.length===1&&r.runs[0].score>0));
    m.line();if(m.waiting)assert.equal(m.waiting,m.table().at(-1).you?m.waiting:m.table().at(-1).name,'the best one goes last');
  }
});
test('The competition in the story: two real runs, you go last, and three people pass you before that',async()=>{
  const course=await courseOf(JAM.event), idle={s:4,stats:{falls:0},feat:null,v:9,surface:'snow'};
  for(const mark of [2,50,99]){
    const who=field('slopestyle',people(),{names:JAM.names}), m=makeMatch({event:JAM.event,bots:people(),course,me:{},who,runs:2,passed:true});assert.equal(who.length,5);
    m.line();while(m.waiting)m.step(1/60,idle);while(m.t<0)m.step(1/60,idle);m.step(1/60,{...idle,done:true});while(!m.settle(50));assert.ok(m.over&&!m.last);
    m.me.runs[0].score=mark;m.line();while(m.waiting)m.step(1/60,idle);assert.ok(m.last&&!m.over&&m.rivals.every(r=>r.runs.length===2),'everybody else is down');assert.ok(m.rivals.every(r=>r.b.lead===undefined),'lead is whom somebody rides with (crowd.js)');
    const at=m.standing().place, best=m.table().map(o=>o.best);assert.ok(mark<99?at>=4:at===4,`${mark}: ${at}`);assert.ok(best[0]<=100&&best[2]>mark);
  }
  assert.ok(!eventsIn(RUNS).some(e=>e.id==='jam'));const last=course.features.filter(f=>f.kind==='jump').at(-1);assert.ok(course.features.every(f=>f.kind==='roller'||f.s<=last.s));
  const big=course.features.find(f=>f.s===JAM.event.big);assert.equal(big.name,'Large table');assert.ok(!course.features.some(f=>f.s>big.s+big.lip&&f.kind!=='roller'),'the last jump of the course');
});
test('A net runs down both sides of the whole course',async()=>{
  const event=EVENTS.find(e=>e.id==='steezslope'), course=await courseOf(event), l=layout(event,route(event,course),course);
  for(const side of [1,-1])for(let s=event.from;s<event.to;s+=5)assert.ok(l.fences.some(f=>f.side===side&&f.line[0].s<=s+.01&&f.line.at(-1).s>=s-.01),side+' '+s);
  for(const f of l.fences)for(const o of f.line)assert.ok(Math.abs(o.x)>course.half(o.s)+1);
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
  assert.deepEqual(list.map(e=>e.id),['steezslope','steezbest','peak']);assert.equal(list[2].run,'big');
  await loadRun('copproam');const course=makeCourse(RUNS.copproam);
  assert.equal(route({trail:'Nowhere'},course),null);
});
test('Names and numbers read well',()=>{
  assert.deepEqual([1,2,3,4,11,21].map(nth),['1st','2nd','3rd','4th','11th','21st']);assert.equal(clock(62.856),'1:02.86');assert.equal(clock(9.5),'9.50 s');assert.equal(clock(null),'Did not finish');
  assert.ok(talent('hard',4).skill>talent('medium',0).skill&&talent('medium',4).pace>talent('easy',0).pace);assert.deepEqual(Object.keys(LEVELS),['easy','medium','hard']);
});

test('Big air adds up the two best different tricks, best trick takes the best one',async()=>{
  await byId(HERE.filter(e=>e.jump).map(e=>e.id),async id=>{
    const m=await ride(id,'medium'), t=m.table(), air=m.event.kind==='bigair';assert.equal(t.length,ridersIn(m.event));
    for(const o of t){
      assert.equal(o.runs.length,runsOf(m.event));assert.ok(o.runs.every(r=>r.time!==null&&r.score<=100),id+' '+o.name+' gets down every time: '+JSON.stringify(o.runs));
      const used=o.counts.map(n=>o.runs[n]);assert.equal(o.best,Math.round(used.reduce((n,r)=>n+r.score,0)*10)/10);assert.ok(used.length<=(air?2:1));
      if(used.length===2&&used.every(r=>r.trick))assert.notEqual(trickKey(used[0].trick),trickKey(used[1].trick));
      if(!air)assert.equal(o.best,Math.max(...o.runs.map(r=>r.score)));
    }
    assert.ok(t[0].best>(air?60:30),id+' '+t[0].best);
  });
  assert.equal(trickKey('Perfect pop Left 360° · Mute'),'Left 360°');assert.notEqual(trickKey('Left 360°'),trickKey('Right 360°'));
});
test('Everybody has their own way of riding',()=>{
  const go=(name,n=400)=>{const all=[];for(let i=0;i<n;i++)all.push(chooseTrick({name,able:.9},1.8));const mean=f=>all.reduce((a,t)=>a+f(t),0)/n;return {half:mean(t=>t.half),flip:mean(t=>t.flip?1:0),late:mean(t=>t.late?1:0)};};
  const dez=go('Dez'), moss=go('Moss'), fern=go('Fern'), pip=go('Pip');
  assert.ok(dez.half>moss.half+.5&&fern.flip>moss.flip*2&&dez.late>pip.late*3&&pip.flip===0);
  assert.equal(new Set(Object.values(STYLES).map(s=>s.bib)).size,Object.keys(STYLES).length);
});
test('A knuckle huck contest counts only what is done over that knuckle, and everyone has a way with it',()=>{
  const p={stats:{falls:0},points:0,surface:'snow',airTime:0,lastHuck:null}, j=judge('The knuckle');j.watch(p);
  p.points=900;p.msg='Left 720°  +900';assert.equal(j.watch(p),null,'the big jump beside it is worth nothing');
  p.points+=300;p.msg='Tail drag  +300';p.lastHuck={at:'Second knuckle'};assert.equal(j.watch(p),null);
  p.points+=400;p.msg='Hand drag  +400';p.lastHuck={at:'The knuckle'};assert.equal(j.watch(p).name,'Hand drag');assert.ok(j.single(420)>40);
  p.points+=100;assert.equal(j.watch(p),null,'one huck counts once');
  const go=name=>{let half=0,drag=0;for(let i=0;i<400;i++){const t=chooseHuck({name,able:.9});half+=t.half;drag+=t.drag;}return {half,drag};};
  assert.ok(go('Dez').half>go('Tuck').half*1.4&&go('Cade').drag>go('Pip').drag*2);
});
test('A friend’s rider can turn up, rides their own tricks, and never in a series',async()=>{
  const all=people(), own={name:'Ana',sport:'ski',guest:'g1',contestant:()=>({able:.5,pace:16,trick:()=>({half:1,side:1,grab:2,flip:0,late:false})})};all.push(own,{name:'',guest:'x',vacant:true,contestant(){throw Error('nobody here');}});
  const who=field('trick',all,{guests:2,rnd:()=>0});assert.ok(who.includes(all.length-2)&&!who.includes(all.length-1)&&who.length===JAMMERS);
  assert.ok(!field('trick',all,{names:SERIES[1].names}).some(i=>all[i].guest));
  const event=EVENTS.find(e=>e.id==='steezbest'), m=makeMatch({event,level:'easy',bots:all,course:await courseOf(event),me:{},who});m.line();const r=m.rivals.find(r=>r.b===own);assert.equal(r.name,'Ana’s rider');assert.equal(own.able,.5);
  m.step(1/60,{s:event.from,x:0,v:0,surface:'snow',stats:{falls:0},points:0});
});
test('A series gives points for every place, against the same people, and picks up where it stopped',()=>{
  const ids=new Set(EVENTS.map(e=>e.id));for(const s of SERIES){assert.ok(s.events.every(e=>ids.has(e)),s.id);assert.ok(s.names.length>=RIVALS);assert.equal(field('race',people(),{names:s.names}).length,s.names.length);}
  const table=names=>names.map(n=>n==='You'?{you:true,name:n}:{name:n});let o=newSeries('air','medium');
  o=addResult(o,table(['Dez','You','Juno','Cade','Fern','Moss']));o=JSON.parse(JSON.stringify(o));assert.ok(goodSeries(o));assert.equal(seriesTable(o)[1].name,'You');
  o=addResult(o,table(['You','Dez','Juno','Cade','Fern','Moss']));assert.equal(seriesTable(o)[0].points,POINTS[0]+POINTS[1]);assert.ok(seriesTable(o)[0].you,'level on points: the last contest decides');
  o=addResult(o,table(['You','Juno','Dez','Cade','Fern','Moss']));assert.equal(o.at,3);assert.equal(seriesTable(o)[0].points,280);assert.equal(addResult(o,table(['You'])),o);
  for(const bad of [null,{},{id:'air',level:'x',at:0,results:[]},{id:'air',level:'easy',at:2,results:[]},{id:'air',level:'easy',at:1,results:[[{}]]}])assert.ok(!goodSeries(bad));assert.ok(!goodSeries(newSeries('air','easy'),()=>false));
});
test('The crowd and the fences keep off the run',async()=>{
  await byId(HERE.filter(e=>EVENTS.some(o=>o.id===e.id)).map(e=>e.id),async id=>{
    const e=EVENTS.find(e=>e.id===id), c=await courseOf(e), way=route(e,c), l=layout(e,way,c);assert.ok(l.people.length>120&&l.people.length<1500,id+' '+l.people.length);assert.ok(l.fences.length>=4);
    if(!c.open)for(const o of [...l.people,...l.fences.flatMap(f=>f.line)]){const pipe=(c.pipes||[]).find(f=>o.s>f.s-3&&o.s<f.s+f.end+3);assert.ok(pipe?Math.abs(o.x-pipe.x)>pipe.half+.9:Math.abs(o.x)>c.half(o.s)+1,id+' '+o.s+' '+o.x);}
  });
  const h=makeHeat();h.rest(.1);h.hit(roar(800));assert.ok(h.now>.9);for(let i=0;i<600;i++)h.step(1/60);assert.ok(h.now<.2);
});
test('A bib is one short text, and nothing odd gets on it',()=>{
  const id=bibId({style:'wild',colour:'pink',no:7,name:'Elo'});assert.equal(id,'bib:wild:pink:7:ELO');assert.deepEqual(readBib(id),{style:'wild',colour:'pink',no:7,name:'ELO'});
  assert.equal(bibId({style:'x',colour:'constructor',no:1e9,name:'a:b\u202ec'}),'bib:bubble:lime:99:ABC');assert.equal(readBib('bib:toString:lime:1:A'),null);assert.equal(readBib(12),null);assert.equal(tidyName('  abcdefghijklmno '),'ABCDEFGHIJ');
});
test('The first three win game cash, more against harder riders',()=>{
  for(const l of Object.keys(LEVELS)){assert.ok(prize(l,1)>prize(l,2)&&prize(l,2)>prize(l,3)&&prize(l,3)>0);assert.equal(prize(l,4),0);}
  assert.ok(prize('hard',1)>prize('medium',1)&&prize('medium',1)>prize('easy',1));assert.equal(prize('',1),0);assert.equal(prize('easy',0),0);
});

test('A race has as many riders as you asked for, one to seven, with room for all of them in the gate',async()=>{
  assert.deepEqual(Object.values(FORMATS).map(f=>f.riders),[1,2,4,7]);
  for(const event of EVENTS.filter(e=>timed(e))){const course=await courseOf(event);for(const [f,{riders}] of Object.entries(FORMATS)){
    const m=makeMatch({event,bots:people(),course,me:{},who:field(event.kind,people(),{most:ridersIn(event,f)-1})});m.line();assert.equal(m.rivals.length,riders-1,event.id+' '+f);assert.equal(m.solo,riders===1);
    const lanes=[m.me.lane,...m.rivals.filter(r=>!r.stands).map(r=>r.b.lane)].sort((a,b)=>a-b);assert.equal(lanes.length,event.kind==='slalom'?Math.min(3,riders):riders);
    for(let i=1;i<lanes.length;i++)assert.ok(lanes[i]-lanes[i-1]>.9);assert.ok(Math.max(...lanes.map(Math.abs))<course.half(event.from)-1);}}
});
test('Alone against the clock there is one time, and a jam has ten people',async()=>{
  const m=await ride('superstar','easy','medium',{who:[]});assert.ok(m.settled&&m.solo);assert.equal(m.table().length,1);assert.ok(m.table()[0].best>30);
  for(const e of HERE.filter(jammed))assert.equal(field(e.kind,people(),{most:ridersIn(e)-1}).length,JAMMERS,e.id);
  const jam=await ride('steezbest','hard');assert.equal(jam.table().length,JAMMERS+1);for(const r of jam.rivals)assert.ok(r.b.able>0&&r.b.able<=1);
});
test('A slalom: everyone through their own gates, three at a time, and a missed gate costs two seconds',async()=>{
  for(const event of EVENTS.filter(e=>e.kind==='slalom')){
    const course=await courseOf(event), g=poles(event,0);assert.ok(g.length>=9,event.id+' '+g.length);for(let i=1;i<g.length;i++)assert.equal(g[i].side,-g[i-1].side);
    for(const lane of lanesFor(3))for(const o of poles(event,lane)){assert.ok(Math.abs(o.x)+2<course.half(o.s),'inside the fence');assert.ok(!course.features.some(f=>f.kind!=='roller'&&f.s<o.s+4&&f.s+(f.end||10)>o.s-4),'nothing in the way');}
    for(const level of ['easy','hard']){const m=await ride(event.id,level,'medium',{who:field('slalom',people(),{most:6})});assert.equal(m.table().length,7);assert.ok(m.settled);for(const o of m.table())assert.ok(o.runs[0].missed<=1&&o.best>12,`${event.id} ${o.name} ${o.runs[0].missed}`);}
    const m=makeMatch({event,bots:people(),course,me:{},who:[]}), p={s:event.from,x:0,v:20,surface:'snow',stats:{falls:0},points:0};m.line();while(m.t<0)m.step(1/60,p);
    for(;p.s<=event.to+1;p.s+=.33)m.step(1/60,p);assert.equal(m.me.missed,g.length,'straight down the middle misses them all');assert.ok(m.me.runs[0].time>g.length*LATE+15,String(m.me.runs[0].time));
  }
  assert.ok(LANE>7);
});

test('Open races have uninterrupted safety nets on both sides through the finish',async()=>{
  for(const event of EVENTS.filter(e=>e.kind==='race'&&e.trail)){
    const course=await courseOf(event), way=route(event,course);
    const {fences}=layout(event,way,course);
    for(const side of [-1,1]){
      let end=0;
      for(const {line} of fences.filter(f=>f.side===side).sort((a,b)=>a.line[0].d-b.line[0].d)){
        assert.ok(line[0].d<=end+.01,event.id+' gap at '+end);
        for(const p of line)assert.ok(Number.isFinite(p.s+p.x));
        end=Math.max(end,line.at(-1).d);
      }
      assert.ok(end>=way.long,event.id);
    }
  }
});

test('The arrow: every contest shows the way from the gate to the finish, one spot after the other',async()=>{
  for(const event of EVENTS){
    const course=await courseOf(event);if(!course)continue;
    const way=route(event,course), lane=event.kind==='slalom'?7.5:0, list=waymarks(event,way,course,lane), strict=event.kind==='slalom';
    assert.ok(list.length>1,event.id+' has nothing but a finish');assert.ok(list.at(-1).finish&&list.at(-1).d===way.long,event.id);
    list.forEach((m,i)=>{assert.ok(!i||m.d>list[i-1].d,event.id+' goes back up at '+m.d);assert.ok(m.up>2&&m.at.length);for(const o of m.at)assert.ok(Number.isFinite(course.height(o.s,o.x)),event.id);});
    let was=-1;for(let d=0;d<way.long;d+=3){const i=list.indexOf(nextMark(list,d,16,strict));assert.ok(i>=was&&i>=0,event.id+' at '+d);was=i;}
    assert.equal(nextMark(list,way.long+.1,16),null);
    if(strict){const gates=poles(event,lane);assert.deepEqual(list.slice(0,-1).map(m=>m.at[0].x),gates.map(g=>g.x));assert.equal(nextMark(list,list[0].d-.5,16,true),list[0]);}
    if(event.jump)assert.equal(list.length,2);
    if(event.kind==='race')assert.equal(list.length,gatesAt(way).length+1);
  }
  assert.deepEqual(nearestSpot({at:[{x:-9},{x:0},{x:8}]},5),{x:8});
});
