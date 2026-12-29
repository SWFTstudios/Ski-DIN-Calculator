// The story: goals, how skills grow, and that nobody outside it rides any differently.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BIG,CHAPTERS,build,canBuild,cost,worth,HOME,OPENER,fallen,join,outroOf,opening,replay,aimOf,nextGoal,LOW,SKILLS,TOP,blank,career,goalsOf,knack,known,lesson,makeStory,overall,stepOf} from '../public/story.js';
import {makeCourse,RUNS} from '../public/course.js';
import {BEATS,PEOPLE} from '../public/calls.js';
import {PANELS,ink} from '../public/ink.js';
import {eventOf} from '../public/contest.js';
import {spawn,advance,catchEdge,pop} from '../public/freeride.js';
import {begin,place,step} from '../public/crowd.js';
import './fixtures/load-runs.mjs';
import {learning,sizeOf} from '../public/catch.js';
const land=o=>({kind:'air',name:'',score:200,spun:0,flips:0,grab:'',air:1,off:5,centre:null,pipe:false,...o});
// A ride with no snow: enough for the story to watch.
// The rider in most of these has act one behind them.
const after=()=>({...blank(),past:1}), LOCAL=CHAPTERS.find(x=>x.id==='local');
function rig(c=after()){
  const S=makeStory(c), news=[];let p;
  const drop=(run,s=4)=>{p={s,v:0,surface:'snow',done:false,stats:{falls:0},feat:null};rig.run=run;news.push(...S.tick(p,run,null,rig.bout));};
  return {c,S,news,drop,at:o=>{Object.assign(p,o);news.push(...S.tick(p,rig.run,null,rig.bout));},land:o=>{p.feat=land(o);news.push(...S.tick(p,rig.run,null,rig.bout));},fall:()=>{p.stats.falls++;S.tick(p,rig.run,null,rig.bout);},down:()=>{p.done=true;news.push(...S.tick(p,rig.run,null,rig.bout));}};
}
const TRICKS=['Left 180','Right 180 · Mute','Left 360 · Safety','Backflip','Right 360 · Tail','50-50','Left 540 · Mute','Nose butter 180°'];

test('Every goal is on the home hill, says how, and has its own name',()=>{
  const all=CHAPTERS.flatMap(c=>c.steps?goalsOf(c):[]);assert.equal(new Set(all.map(g=>g.id)).size,all.length);
  for(const g of all){assert.ok(g.met?g.run in HOME&&RUNS[g.run]:g.has,g.id);assert.ok(g.title&&g.how);}
  for(const x of CHAPTERS)for(const s of x.steps||[])for(const [who,line,look] of [...s.lines||[],...s.again||[],...s.invite||[],...s.between||[],...x.fall||[],...x.outro?.lines||[]]){assert.ok(who===''||who==='card'||PEOPLE[who],s.id);assert.ok(line.length&&(!Array.isArray(line)||who==='you'),s.id);assert.ok(!look||PANELS[look],look);}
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
  assert.equal(r.news.filter(n=>n.over).length,1);assert.equal(r.news.filter(n=>n.goal).length,goalsOf(LOCAL).length);
  r.drop('laps');r.land({name:'720'});r.down();assert.equal(r.news.filter(n=>n.over).length,1);
});
test('First Bib goes by what you did elsewhere: a sponsor, marks, people and contests',()=>{
  const r=rig(), no={sponsor:'',job:null,lands:12,marks:0,met:0,contests:{}};r.drop('laps');for(const g of goalsOf(LOCAL))r.c.done[g.id]=1;
  assert.deepEqual(r.S.look(no),[]);const at=nextGoal(r.c,'laps');assert.deepEqual([at.goal.id,at.n,at.of],['shop',1,6]);assert.equal(r.S.far(at.goal),'12 of 30 landings');
  assert.deepEqual(r.S.look({...no,sponsor:'Second Chair',marks:1}).map(n=>n.goal.id),['shop','mark']);assert.equal(nextGoal(r.c).goal.id,'meet');
  const all=r.S.look({...no,met:1,contests:{steezslope:5}});assert.deepEqual(all.map(n=>n.goal?.id||n.step?.id),['meet','bib','first']);
  assert.equal(r.S.look({...no,contests:{steezslope:3,steezpipe:6}}).at(-1).over.id,'bib');assert.equal(nextGoal(r.c).chapter.id,'tour');
});
test('One landing finishes goals in its own step only',()=>{
  const r=rig();r.drop('laps');r.c.done={lap:1,steel:1};r.land({name:'Right 360 · Mute',spun:360,grab:'Mute'});
  assert.deepEqual(stepOf(r.c).left.map(g=>g.id),['grab','half','butter']);
});
test('New tricks pay the most, the same one less each time, and you choose what the XP builds',()=>{
  const f=land({name:'Left 360 · Mute',spun:360,grab:'Mute'});assert.ok(lesson(f,0).spin>2*lesson(f,4).spin);assert.ok(lesson(f,0).style>lesson(f,1).style);
  assert.ok(lesson({...f,off:40},0).landing<.3*lesson(f,0).landing);
  const same=rig(), many=rig();same.drop('laps');many.drop('laps');
  for(let i=0;i<30;i++){same.land(f);many.land({...f,name:f.name+i});}
  assert.ok(many.c.xp>2*same.c.xp,`${many.c.xp} ${same.c.xp}`);assert.equal(known(same.c),1);assert.equal(overall(many.c),LOW,'nothing grows by itself');
  const c=blank(), w=o=>worth(c,{...f,...o},0);assert.ok(w({perfect:true})>w({})&&w({})>2*w({shaky:true}));assert.ok(!build(c,'spin')&&!canBuild(c));c.xp=cost(c,'spin');
  assert.ok(canBuild(c)&&!build(c,'nonsense')&&build(c,'spin'));assert.equal(c.skills.spin,LOW+1);assert.equal(c.xp,0);assert.equal(c.skills.pop,LOW);
  c.xp=1e6;for(let i=0,was=0;build(c,'spin');i++){const n=cost(c,'spin');assert.ok(!n||n>=was);was=n;assert.ok(i<50);}assert.equal(c.skills.spin,TOP);
  for(let i=0;i<5000;i++)many.land({...f,name:'x'+i%900,flips:2});for(const k in SKILLS)assert.ok(many.c.skills[k]<=TOP);assert.ok(known(many.c)<=301);
});
test('A saved career survives being saved, half missing or broken',()=>{
  const r=rig();r.drop('laps');r.land({name:'Left 360',spun:360});assert.deepEqual(career(JSON.parse(JSON.stringify(r.c))),r.c);
  for(const bad of [undefined,null,7,[],{skills:{pop:'x',spin:1e9},done:null,log:[1]}]){const c=career(bad);assert.equal(c.skills.pop,LOW);assert.ok(c.skills.spin<=TOP);assert.ok(stepOf(c));}
});
test('At 99 the rider is exactly the one in Free Ride, and never better on the way there',()=>{
  const full=blank();for(const k in SKILLS)full.skills[k]=TOP;for(const v of Object.values(knack(full)))assert.equal(v,1);
  const {sure,...rest}=knack(blank());assert.equal(sure,0);for(const v of Object.values(rest))assert.ok(v<=1&&v>=.8);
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
    const course=makeCourse(RUNS.laps), c=blank(), S=(c.past=1,makeStory(c)), kinds=new Set(), names=new Set();
    for(let lap=0;lap<6;lap++){const b={name:'Pip',sport:'ski',skill:'park',poles:false,lane:lap%2?4:0,air:[{spin:1},{grab:2},{spin:-1,grab:6}]}, at=Array.from({length:400},()=>place(b,course,{s:4,x:0,v:0},()=>true,true)).find(Boolean), p=begin(b,course,at);S.tick(p,'laps');
      for(let i=0;i<60*150&&!p.done;i++){const f=p.feat;step(b,course,1/60,[]);if(p.feat!==f){kinds.add(p.feat.kind);names.add(p.feat.name);for(const k of ['spun','air','off','score','flips'])assert.ok(Number.isFinite(p.feat[k]),k);}S.tick(p,'laps');}}
    assert.ok(kinds.has('air'),[...kinds].join());assert.ok(names.size>2,[...names].join());assert.ok(c.done.jump);assert.ok(c.xp>300);
  }finally{Math.random=was;}
});

test('Act one: ride around, get asked, two runs, and whatever you do off the last jump is where it goes wrong',()=>{
  const ends={trick:r=>{r.at({s:BIG.lip+20});r.land({spun:180,name:'x'});},straight:r=>{r.at({s:BIG.lip+20});r.land({});},crash:r=>r.at({s:BIG.lip+30,tumble:1}),round:r=>r.at({s:BIG.to+1})};
  for(const [k,end] of Object.entries(ends)){
    const r=rig(blank()), step=()=>stepOf(r.c).step.id;rig.bout=null;assert.ok(opening(r.c));r.drop('laps');assert.equal(step(),'roam');
    for(const name of TRICKS.slice(0,3))r.land({name});r.down();assert.equal(nextGoal(r.c,'laps').goal.id,'enter','somebody at the bottom asks');
    r.c.picks.enter=1;r.drop('laps');r.down();assert.equal(step(),'roam','not yet is fine');r.c.picks.enter=0;r.at({});assert.equal(step(),'comp');
    rig.bout={run:1,over:false};r.drop('laps');r.at({s:BIG.lip+20});r.land({name:'y',spun:360});r.at({s:BIG.to+5});r.at({tumble:1});assert.ok(!r.c.done.run1&&!r.c.done.throw,'run one is a run like any other');
    rig.bout={run:1,over:true};r.down();assert.ok(r.c.done.run1&&!r.c.done.throw);
    rig.bout={run:2,over:false};r.drop('laps');r.at({s:300,tumble:1});r.at({tumble:0});r.land({name:'z'});r.at({s:BIG.lip-2});assert.ok(!r.c.done.throw,'a fall further up is only a fall');
    end(r);assert.ok(fallen(r.c)&&opening(r.c),k);assert.equal(r.c.picks.fell,k==='crash'?1:0);assert.equal(r.news.at(-1).over,OPENER);assert.equal(r.c.over,0);
    const told=OPENER.fall.filter(l=>!l[3]?.when||l[3].when(r.c)).map(l=>l[1]).join(' ');assert.equal(/won/.test(told),k!=='crash');
    r.c.told.fall=1;assert.ok(!opening(r.c)&&!fallen(r.c));assert.equal(step(),'up');
    assert.deepEqual(career(JSON.parse(JSON.stringify(r.c))),r.c);replay(r.c);assert.equal(step(),'comp');assert.equal(career(JSON.parse(JSON.stringify(r.c))).past,0);
  }
  rig.bout=null;const c=blank();join(c);assert.equal(stepOf(c).step.id,'comp','yes in Free Ride goes straight to the competition');
});
test('Somebody who had already started carries on where they were, and can still play act one',()=>{
  const old=career({done:{jump:1,steel:1}});assert.equal(stepOf(old).step.id,'up');assert.ok(!opening(old));replay(old);assert.equal(stepOf(old).step.id,'comp');assert.ok(old.done.jump);
  assert.equal(stepOf(career({})).step.id,'roam');assert.equal(stepOf(career({past:0,done:{gate:1,warm:1,pull:1},told:{gate:1}})).step.id,'roam','halfway through the old one');
});
test('A brand new rider can throw a 360 off the big jump, land it, and then the edge catches',t=>{
  const course=makeCourse(RUNS.laps), f=course.features.find(f=>f.name===BIG.name);assert.ok(Math.abs(f.s+f.lip-BIG.lip)<1.5);let best=0;
  for(const board of [false,true])for(const level of ['beginner','intermediate']){
    let landed=false;
    for(const hold of [.3,.45,.6,.75,.9,1.05,1.2,1.4]){
      const p=Object.assign(spawn(course,700,f.x),{own:true,going:true,v:14,level,board,knack:knack(blank())});let up=0;
      for(let i=0;i<60*12&&!landed;i++){
        if(p.surface==='snow'&&p.lipIn!==null&&p.lipIn<.05&&p.s>800){p.crouch=.8;pop(p,course);}
        if(p.surface==='air'&&p.s>BIG.lip-1){up+=1/60;p.move=up<hold?1:0;}else p.move=0;
        advance(p,course,1/60,board);const q=p.feat;
        if(q&&q.kind==='air'&&p.s>BIG.lip&&p.s<BIG.to){best=Math.max(best,q.spun);landed=q.spun>=360&&!p.tumble;break;}
      }
      if(!landed)continue;
      for(let i=0;i<60;i++)advance(p,course,1/60,board);assert.ok(catchEdge(p,course));assert.ok(p.tumble>0);
      for(let i=0;i<60*12&&p.tumble;i++)advance(p,course,1/60,board);assert.ok(!p.tumble,'and gets up again');break;
    }
    t.diagnostic(`${board?'board':'ski'} ${level}: ${landed} (${best})`);assert.ok(landed,`${board} ${level} ${best}`);
  }
});

test('The tour goes stop by stop, every contest on it is real, and a podium is a part for the film',()=>{
  const tour=CHAPTERS.find(x=>x.id==='tour'), r=rig(), o={sponsor:'x',job:null,lands:99,marks:1,met:1,contests:{steezslope:1,steezpipe:1}};
  for(const g of goalsOf(tour))assert.ok(eventOf(g.event)&&RUNS[eventOf(g.event).run],g.event);
  for(const x of CHAPTERS.slice(0,CHAPTERS.indexOf(tour)))if(!x.opener)for(const g of goalsOf(x))r.c.done[g.id]=1;
  for(const s of tour.steps){
    assert.equal(stepOf(r.c).step.id,s.id);for(const g of s.goals)o.contests[g.event]=5;r.S.look(o);assert.equal(stepOf(r.c).step.id,s.id,'fifth is a ride, not a part');
    for(const g of s.goals)o.contests[g.event]=3;r.S.look(o);
  }
  assert.equal(stepOf(r.c).step.id,'coach');
});

// Rides the last three acts with one answer to every week, and says what was heard on the way.
function toTheEnd(answer){
  const r=rig(), o={sponsor:'x',job:null,lands:99,marks:1,met:1,contests:{}}, seen=[];
  for(const x of CHAPTERS.slice(0,CHAPTERS.findIndex(x=>x.id==='offer')))if(!x.opener)for(const g of goalsOf(x))r.c.done[g.id]=1;
  for(let n=0;n<90&&stepOf(r.c);n++){
    const {step,left}=stepOf(r.c), g=left[0];if(step.ask&&!(step.id in r.c.picks))r.c.picks[step.id]=answer;
    const now=stepOf(r.c).left[0];seen.push(now.id);
    if(now.event){o.contests[now.event]=2;r.S.look(o);continue;}
    r.drop(now.run);for(let i=0;i<8;i++)r.land({name:`${now.id} ${i} ${n}`,spun:540,pipe:now.run==='superpipe'});if(now.live)r.at({s:BIG.lip+1,surface:'air'});r.down();
  }
  return {r,seen};
}
test('The last three acts can be ridden to the end, whichever you choose, and the choice decides what you do and hear',()=>{
  const train=toTheEnd(0), film=toTheEnd(1);
  for(const x of [train,film]){assert.equal(stepOf(x.r.c),null);assert.equal(outroOf(x.r.c)?.id,'ender');x.r.c.told['ender-end']=1;assert.equal(outroOf(x.r.c),null);assert.ok(x.seen.includes('rook540')&&x.seen.includes('finaldrop'));assert.deepEqual(career(JSON.parse(JSON.stringify(x.r.c))),x.r.c);}
  assert.ok(train.seen.includes('w3train')&&!train.seen.includes('w3film'));assert.ok(film.seen.includes('w3film')&&!film.seen.includes('w3train'));
  const tape=CHAPTERS.find(x=>x.id==='rock').steps.find(s=>s.id==='tape').lines, hears=c=>tape.filter(l=>!l[3]?.when||l[3].when(c)).map(l=>l[2]);
  assert.ok(hears(train.r.c).includes('photo')&&!hears(film.r.c).includes('photo'));assert.ok(hears(film.r.c).includes('gym'));
  for(const g of CHAPTERS.flatMap(x=>x.steps||[]).flatMap(s=>s.goals))if(g.event)assert.ok(eventOf(g.event)&&RUNS[eventOf(g.event).run],g.event);
});
test('Rolling out at the bottom does not ride the world final for you',()=>{
  const {r}=toTheEnd(1);delete r.c.done.finaldrop;delete r.c.done.ender;delete r.c.done.clean;r.drop('laps');for(let i=0;i<5;i++)r.land({name:'z'+i});r.at({s:1000,v:9});r.down();assert.equal(stepOf(r.c).step.id,'final');r.at({s:1010});assert.equal(stepOf(r.c).step.id,'final');
  r.drop('laps');r.at({s:BIG.lip+1,surface:'air'});assert.equal(stepOf(r.c).step.id,'lastshot');
});
test('Every drawing draws, the same each time, and every scene starts with one',()=>{
  for(const k in PANELS){const s=ink(k);assert.equal(s,ink(k),k);assert.doesNotMatch(s,/NaN|undefined|Infinity/,k);assert.equal((s.match(/<g\b/g)||[]).length,(s.match(/<\/g>/g)||[]).length,k);assert.ok(s.length<300e3,k+' '+s.length);}
  for(const x of CHAPTERS){for(const s of x.steps)for(const l of [s.lines,s.again,s.invite,s.between])if(l)assert.ok(l[0][2],s.id);for(const l of [x.fall,x.outro?.lines])if(l)assert.ok(l[0][2],x.id);}
  const used=new Set([...JSON.stringify([CHAPTERS,BEATS]).matchAll(/"(\w+)"(?=\]|,\{)/g)].map(m=>m[1]));assert.deepEqual(Object.keys(PANELS).filter(k=>!used.has(k)),[]);
});

test('What you land is kept when the account swaps your data, and a page that loads again puts you back in the story',async()=>{
  const {makeStoryScreen}=await import('../public/storyui.js'), kept=new Map(), marks=new Set();
  globalThis.document={getElementById:()=>({textContent:'',dataset:{},style:{},lastChild:{},hidden:true}),body:{classList:{add:k=>marks.add(k),remove:k=>marks.delete(k),contains:k=>marks.has(k)}}};
  globalThis.sessionStorage={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v),removeItem:k=>kept.delete(k)};
  let saved={ski:{past:1,told:{up:1}}}, hill='laps', p={s:4,v:0,done:false,feat:null,stats:{falls:0}};
  const screen=()=>makeStoryScreen({esc:x=>x,world:()=>({stats:()=>p,currentRun:()=>hill,resetRun(){},spot:()=>null,atlas:()=>({course:{features:[]}})}),outside:()=>({contests:{}}),saved:()=>saved,keep(){},save(){},sport:()=>'ski',no:()=>'',run:async()=>true,ride(){}});
  let ui=screen();ui.tick(p);assert.equal(ui.on,false,'Free Ride stays Free Ride');
  await ui.go('laps');ui.tick(p);
  saved=JSON.parse(JSON.stringify(saved));ui.tick(p); // the account answers in the middle of the lap
  p.feat=land({});ui.tick(p);p.done=true;ui.tick(p);assert.deepEqual(Object.keys(saved.ski.done).sort(),['jump','lap']);assert.ok(saved.ski.xp>0);assert.equal(saved.ski.skills.pop,LOW);
  saved=JSON.parse(JSON.stringify(saved));p={s:4,v:0,done:false,feat:null,stats:{falls:0}};marks.clear();
  ui=screen();ui.tick(p);assert.equal(ui.on,true);p.feat=land({kind:'rail',name:'50-50',air:0});ui.tick(p);assert.ok(saved.ski.done.steel);
  ui.leave();ui=screen();ui.tick(p);assert.equal(ui.on,false,'leaving the story lasts');
  delete globalThis.document;delete globalThis.sessionStorage;
});

/* The Large table with a given hold on the stick. `sure` riders are 60 or 99 all round, or nobody at all: Free Ride. */
function huck({skill,flip=0,hold,yaw=null,pitch=null}){
  const course=makeCourse(RUNS.laps), f=course.features.find(f=>f.name==='Large table'), c=blank();for(const k in SKILLS)c.skills[k]=skill||LOW;
  const p=Object.assign(spawn(course,700,f.x),{own:true,going:true,v:14,level:'beginner',free:true,poles:true,knack:skill?knack(c):undefined});let up=0;
  for(let i=0;i<60*14;i++){
    if(p.surface==='snow'&&p.lipIn!==null&&p.lipIn<.05&&p.s>800){p.crouch=.8;pop(p,course);}
    if(p.surface==='air'&&p.s>f.s+f.lip-1){up+=1/60;const x=up<hold?1:0;p.move=flip?0:x;p.gas=flip?-x:0;
      if(yaw!==null&&p.left<.05){p.yaw=yaw*Math.PI/180;p.spin=p.spinH=0;p.pitch=pitch*2*Math.PI;p.flip=p.flipH=0;p.aided=0;p.letGo=(pitch-.2)*2*Math.PI;}}else p.move=p.gas=0;
    const was=p.feat;advance(p,course,1/60,false,true);
    if(up>.3&&p.surface!=='air')return {p,feat:p.feat!==was?p.feat:null,fell:p.stats.falls>0||p.tumble>0,shaky:p.stum>0||!!p.feat?.shaky,trace:[p.v,p.yaw,p.save,p.stum].join()};
  }
}
test('A beginner stumbles out of tricks the best ride away, and Free Ride is not touched',()=>{
  const holds=[.2,.3,.4,.5,.6,.8,1,1.2,1.4,1.6], n={};for(const skill of [LOW,80,TOP])n[skill]=holds.filter(hold=>{const r=huck({skill,hold});return r.shaky||r.fell;}).length;
  assert.ok(n[LOW]>=3&&n[LOW]<=9,'some of them: '+n[LOW]);assert.ok(n[80]<=n[LOW]);assert.equal(n[TOP],0);
  assert.equal(huck({hold:1}).feat.shaky,undefined);assert.equal(huck({hold:1}).trace,huck({skill:TOP,hold:1}).trace);
});
test('On the first day you already have 180s, 360s, one flip either way and 270s on and off a rail',()=>{
  for(const off of [0,.3,.6,1])for(const [spun,flips] of [[180,0],[360,0],[0,1],[0,-1]])assert.equal(learning(0,sizeOf(spun,flips),off).much,0,spun+' '+flips+' '+off);
  assert.ok(learning(0,sizeOf(720,0),.9).much>0);assert.ok(learning(0,sizeOf(0,2),.9).much>0);
  for(const flip of [1,-1])for(const hold of [.05,.2,.5]){const r=huck({skill:LOW,flip,hold});assert.ok(r.feat&&!r.fell&&!r.shaky,JSON.stringify([flip,hold,r.feat]));assert.equal(r.feat.flips,1);}
  const course=makeCourse(RUNS.laps);
  const slide=({name,board,level,way,on})=>{ // on: tap and press again for the 270 on. Otherwise a plain slide and a 270 off the end.
    const f=course.rails.find(f=>f.name===name), p=Object.assign(spawn(course,f.s-40,f.x),{own:true,going:true,v:9,level,board,knack:knack(blank())});let up=0, out=0, pops=0;
    for(let i=0;i<1800&&!p.stats.falls;i++){p.move=0;
      if(p.surface==='snow'){if(pops>1)return p.msg;if(!pops&&p.s>f.s+f.on-p.v*.3){p.crouch=.9;pop(p,course);pops=1;}}
      else if(p.rail){if(on)return p.msg;p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));if(f.s+f.off-p.s<p.v*.25&&pops===1){p.crouch=.9;pop(p,course);pops=2;}}
      else if(pops>1){out+=1/60;p.move=out<.5?-way:0;}
      else if(p.approach){up+=1/60;p.move=!on||up<.08||up>.12?way:0;}
      advance(p,course,1/60,board,!board);}
    return 'fell';
  };
  for(const board of [false,true])for(const level of ['beginner','intermediate'])for(const way of [1,-1]){
    for(const name of ['Long tube','Flat box','Wide box'])assert.match(slide({name,board,level,way,on:true}),/270° on/,[name,board,level,way].join());
    assert.match(slide({name:'Flat box',board,level,way}),/270° off/,['off',board,level,way].join());
  }
});
test('A quadruple flip landed perfectly is landed, by anybody, and a sloppy one is not',()=>{
  const good=huck({skill:LOW,flip:1,hold:.8,yaw:4,pitch:4});assert.ok(good.feat.perfect&&!good.fell&&!good.shaky,JSON.stringify(good.feat));assert.equal(good.feat.flips,4);assert.match(good.p.msg,/Perfect landing/);
  const bad=huck({skill:LOW,flip:1,hold:.8,yaw:55,pitch:4.08});assert.ok(bad.fell||bad.shaky);
  const pro=huck({skill:TOP,flip:1,hold:.8,yaw:40,pitch:4.03});assert.ok(!pro.fell&&!pro.shaky);
});
test('Free Ride only goes by your skills when you ask for it, and gives everything back',async()=>{
  const {makeStoryScreen}=await import('../public/storyui.js');
  globalThis.document={getElementById:()=>({textContent:'',dataset:{},style:{},lastChild:{},hidden:true}),body:{classList:{add(){},remove(){},contains:()=>false}}};
  const saved={}, p={s:4,v:0,feat:null,stats:{falls:0},msg:''};const paid=[];let on=false, busy='';
  const ui=makeStoryScreen({esc:x=>x,world:()=>({stats:()=>p,currentRun:()=>'copper'}),saved:()=>saved,outside:()=>({contests:{}}),keep(){},save(){},sport:()=>'ski',no:()=>busy,earn:()=>on,xp:n=>paid.push(n)});
  const throwIt=()=>{p.feat=land({name:'Left 360',spun:360});p.msg='Left 360  +400';ui.tick(p);};
  throwIt();assert.equal(p.knack,undefined);assert.equal(saved.ski.xp,0);assert.equal(ui.level,TOP);assert.equal(paid.length,0);
  on=true;ui.tick(p);assert.equal(p.knack.sure,0);assert.equal(ui.level,LOW);assert.equal(saved.ski.xp,0,'what you landed before does not count');throwIt();assert.ok(saved.ski.xp>0);assert.deepEqual(paid,[saved.ski.xp]);
  busy='In a contest';ui.tick(p);assert.ok(!('knack' in p));busy='';ui.tick(p);assert.ok(p.knack);on=false;ui.tick(p);assert.ok(!('knack' in p));assert.equal(ui.level,TOP);
  delete globalThis.document;
});
