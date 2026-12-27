// The story: goals, how skills grow, and that nobody outside it rides any differently.
import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTERS,HOME,aimOf,nextGoal,LOW,SKILLS,TOP,blank,career,goalsOf,knack,known,lesson,makeStory,overall,stepOf} from '../public/story.js';
import {makeCourse,RUNS} from '../public/course.js';
import {PEOPLE} from '../public/calls.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {begin,place,step} from '../public/crowd.js';
import './fixtures/load-runs.mjs';
const land=o=>({kind:'air',name:'',score:200,spun:0,flips:0,grab:'',air:1,off:5,centre:null,pipe:false,...o});
// A ride with no snow: enough for the story to watch.
function rig(c=blank()){
  const S=makeStory(c), news=[];let p;
  const drop=(run,s=4)=>{p={s,done:false,stats:{falls:0},feat:null};rig.run=run;news.push(...S.tick(p,run));};
  return {c,S,news,drop,land:o=>{p.feat=land(o);news.push(...S.tick(p,rig.run));},fall:()=>{p.stats.falls++;S.tick(p,rig.run);},down:()=>{p.done=true;news.push(...S.tick(p,rig.run));}};
}
const TRICKS=['Left 180','Right 180 · Mute','Left 360 · Safety','Backflip','Right 360 · Tail','50-50','Left 540 · Mute','Nose butter 180°'];

test('Every goal is on the home hill, says how, and has its own name',()=>{
  const all=CHAPTERS.flatMap(c=>c.steps?goalsOf(c):[]);assert.equal(new Set(all.map(g=>g.id)).size,all.length);
  for(const g of all){assert.ok(g.met?g.run in HOME&&RUNS[g.run]:g.has,g.id);assert.ok(g.title&&g.how);}
  for(const x of CHAPTERS)for(const s of x.steps||[])for(const [who,line] of s.lines)assert.ok(PEOPLE[who]&&line,s.id);
  for(const g of all)if(g.at)assert.ok(aimOf(g,makeCourse(RUNS[g.run]).features,0),g.id+' has somewhere to do it');
  assert.doesNotMatch(JSON.stringify(CHAPTERS),/x games|olympic/i);
});
test('Chapter one can be ridden from start to end, in order, and says so once',()=>{
  const r=rig();r.drop('laps');assert.equal(stepOf(r.c).step.id,'up');
  r.land({});r.land({kind:'rail',name:'50-50',air:0,centre:80});r.down();assert.equal(stepOf(r.c).step.id,'style');
  r.drop('laps');r.land({name:TRICKS[1],spun:180,grab:'Mute'});r.land({kind:'butter',name:TRICKS[7],spun:180,air:0});assert.equal(stepOf(r.c).step.id,'crew');
  r.land({name:TRICKS[2],spun:360,grab:'Safety'});r.drop('jibline');r.land({kind:'rail',name:'Lipslide',air:0});r.drop('superpipe');r.land({pipe:true,name:'Straight air'});
  assert.deepEqual(stepOf(r.c).left.map(g=>g.id),['eight']);for(const name of TRICKS)r.land({name});assert.equal(stepOf(r.c).step.id,'film');
  r.drop('laps',300);for(const name of TRICKS)r.land({name});r.down();assert.ok(stepOf(r.c),'from half way does not count');
  r.drop('laps');for(const name of TRICKS)r.land({name});r.fall();r.fall();r.down();assert.ok(stepOf(r.c),'two falls do not count');
  r.drop('laps');for(let i=0;i<9;i++)r.land({name:TRICKS[0]});r.down();assert.ok(stepOf(r.c),'the same trick over and over does not count');
  r.drop('laps');for(const name of TRICKS.slice(0,5))r.land({name});r.fall();r.down();assert.equal(stepOf(r.c).chapter.id,'bib');
  assert.equal(r.news.filter(n=>n.over).length,1);assert.equal(r.news.filter(n=>n.goal).length,goalsOf(CHAPTERS[0]).length);
  r.drop('laps');r.land({name:'720'});r.down();assert.equal(r.news.filter(n=>n.over).length,1);
});
test('First Bib goes by what you did elsewhere: a sponsor, marks, people and contests',()=>{
  const r=rig(), no={sponsor:'',job:null,lands:12,marks:0,met:0,contests:{}};r.drop('laps');for(const g of goalsOf(CHAPTERS[0]))r.c.done[g.id]=1;
  assert.deepEqual(r.S.look(no),[]);const at=nextGoal(r.c,'laps');assert.deepEqual([at.goal.id,at.n,at.of],['shop',1,6]);assert.equal(r.S.far(at.goal),'12 of 30 landings');
  assert.deepEqual(r.S.look({...no,sponsor:'Second Chair',marks:1}).map(n=>n.goal.id),['shop','mark']);assert.equal(nextGoal(r.c).goal.id,'meet');
  const all=r.S.look({...no,met:1,contests:{steezslope:5}});assert.deepEqual(all.map(n=>n.goal?.id||n.step?.id),['meet','bib','first']);
  assert.equal(r.S.look({...no,contests:{steezslope:3,steezpipe:6}}).at(-1).over.id,'bib');assert.equal(nextGoal(r.c),null);
});
test('One landing finishes goals in its own step only',()=>{
  const r=rig();r.drop('laps');r.c.done={lap:1,steel:1};r.land({name:'Right 360 · Mute',spun:360,grab:'Mute'});
  assert.deepEqual(stepOf(r.c).left.map(g=>g.id),['grab','half','butter']);
});
test('New tricks teach the most, the same one less each time, and nothing goes past 99',()=>{
  const f=land({name:'Left 360 · Mute',spun:360,grab:'Mute'});assert.ok(lesson(f,0).spin>2*lesson(f,4).spin);assert.ok(lesson(f,0).style>lesson(f,1).style);
  assert.ok(lesson({...f,off:40},0).landing<.3*lesson(f,0).landing);
  const same=rig(), many=rig();same.drop('laps');many.drop('laps');
  for(let i=0;i<30;i++){same.land(f);many.land({...f,name:f.name+i});}
  assert.ok(overall(many.c)>overall(same.c)+3,`${overall(many.c)} ${overall(same.c)}`);assert.equal(known(same.c),1);
  for(let i=0;i<5000;i++)many.land({...f,name:'x'+i%900,flips:2});for(const k in SKILLS)assert.ok(many.c.skills[k]<=TOP);assert.ok(known(many.c)<=301);
});
test('A saved career survives being saved, half missing or broken',()=>{
  const r=rig();r.drop('laps');r.land({name:'Left 360',spun:360});assert.deepEqual(career(JSON.parse(JSON.stringify(r.c))),r.c);
  for(const bad of [undefined,null,7,[],{skills:{pop:'x',spin:1e9},done:null,log:[1]}]){const c=career(bad);assert.equal(c.skills.pop,LOW);assert.ok(c.skills.spin<=TOP);assert.ok(stepOf(c));}
});
test('At 99 the rider is exactly the one in Free Ride, and never better on the way there',()=>{
  const full=blank();for(const k in SKILLS)full.skills[k]=TOP;for(const v of Object.values(knack(full)))assert.equal(v,1);
  for(const v of Object.values(knack(blank())))assert.ok(v<=1&&v>=.8);
  const course=makeCourse(RUNS.laps), ride=k=>{const p=Object.assign(spawn(course,120,0),{own:true,going:true,v:9,level:'beginner',knack:k}), log=[];
    for(let i=0;i<60*25;i++){p.move=p.surface==='air'?.9:0;if(i===70||p.lipIn!==null&&p.lipIn<.05&&p.surface==='snow')pop(p,course);advance(p,course,1/60);log.push(p.s,p.y,p.yaw);}return log;};
  assert.deepEqual(ride(knack(full)),ride(undefined));assert.notDeepEqual(ride(knack(blank())),ride(undefined));
});
test('A brand new local still clears the jumps of the home hill',t=>{
  const course=makeCourse(RUNS.laps), jumps=course.features.filter(f=>f.kind==='jump');assert.ok(jumps.length>3);
  for(const f of jumps){const far={};
    for(const [who,k] of [['new',knack(blank())],['free',undefined]]){
      const p=Object.assign(spawn(course,f.s-(f.name==='Small table'?110:40),f.x),{own:true,going:true,v:9,level:'beginner',knack:k});let flew=false;
      for(let i=0;i<60*20&&!(flew&&p.surface!=='air');i++){if(p.lipIn!==null&&p.lipIn<.05&&p.surface==='snow'){p.crouch=.8;pop(p,course);}advance(p,course,1/60);if(p.surface==='air'&&p.s>f.s+f.lip-1)flew=true;}
      assert.equal(p.stats.falls,0,f.name+' '+who);far[who]=p.s-f.s-f.lip;}
    t.diagnostic(`${f.name} at ${f.s}: ${far.new.toFixed(1)} m, Free Ride ${far.free.toFixed(1)} m, table ${f.table}`);assert.ok(far.new>.8*far.free);
  }
});
test('What a rider lands on the real hill reaches the story',()=>{
  let dice=77;const was=Math.random;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
  try{
    const course=makeCourse(RUNS.laps), c=blank(), S=makeStory(c), kinds=new Set(), names=new Set();
    for(let lap=0;lap<6;lap++){const b={name:'Pip',sport:'ski',skill:'park',poles:false,lane:lap%2?4:0,air:[{spin:1},{grab:2},{spin:-1,grab:6}]}, at=Array.from({length:400},()=>place(b,course,{s:4,x:0,v:0},()=>true,true)).find(Boolean), p=begin(b,course,at);S.tick(p,'laps');
      for(let i=0;i<60*150&&!p.done;i++){const f=p.feat;step(b,course,1/60,[]);if(p.feat!==f){kinds.add(p.feat.kind);names.add(p.feat.name);for(const k of ['spun','air','off','score','flips'])assert.ok(Number.isFinite(p.feat[k]),k);}S.tick(p,'laps');}}
    assert.ok(kinds.has('air'),[...kinds].join());assert.ok(names.size>2,[...names].join());assert.ok(c.done.jump);assert.ok(overall(c)>LOW);
  }finally{Math.random=was;}
});

test('What you land is kept when the account swaps your data, and a page that loads again puts you back in the story',async()=>{
  const {makeStoryScreen}=await import('../public/storyui.js'), kept=new Map(), marks=new Set();
  globalThis.document={getElementById:()=>({textContent:'',innerHTML:'',hidden:true,dataset:{},style:{setProperty(){}}}),body:{classList:{add:k=>marks.add(k),remove:k=>marks.delete(k),contains:k=>marks.has(k)}}};
  globalThis.sessionStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)};
  let saved={}, hill='laps', p={s:4,v:0,done:false,feat:null,stats:{falls:0}};
  const screen=()=>makeStoryScreen({esc:x=>x,world:()=>({stats:()=>p,currentRun:()=>hill,resetRun(){},atlas:()=>({course:{features:[]}})}),outside:()=>({contests:{}}),scene:()=>{},saved:()=>saved,keep(){},save(){},sport:()=>'ski',no:()=>'',run:async()=>true,ride(){}});
  let ui=screen();ui.tick(p);assert.equal(ui.on,false,'Free Ride stays Free Ride');
  await ui.go('laps');ui.tick(p);
  saved=JSON.parse(JSON.stringify(saved));ui.tick(p); // the account answers in the middle of the lap
  p.feat=land({});ui.tick(p);p.done=true;ui.tick(p);assert.deepEqual(Object.keys(saved.ski.done).sort(),['jump','lap']);assert.ok(saved.ski.skills.pop>LOW);
  saved=JSON.parse(JSON.stringify(saved));p={s:4,v:0,done:false,feat:null,stats:{falls:0}};marks.clear();
  ui=screen();ui.tick(p);assert.equal(ui.on,true);p.feat=land({kind:'rail',name:'50-50',air:0});ui.tick(p);assert.ok(saved.ski.done.steel);
  ui.leave();ui=screen();ui.tick(p);assert.equal(ui.on,false,'leaving the story lasts');
  delete globalThis.document;delete globalThis.sessionStorage;
});
