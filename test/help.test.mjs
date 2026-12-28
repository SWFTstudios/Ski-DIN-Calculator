// The seven steps of riding help: what each does to the ride, and when the game says you are ready for the next one.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,plainSlope} from '../public/course.js';
import {spawn,advance,loadPad,release,pop} from '../public/freeride.js';
import {STEPS,SKILLS,allOn,helpOf,overall,nameOf,hard,grade,makeTeacher,ready,say,offer,word} from '../public/help.js';
const DT=1/120, cl=(x,a=-1,b=1)=>Math.max(a,Math.min(b,x)), park=makeCourse(RUNS.laps);
const bar=(s,x,len,h=.45)=>({kind:'rail',name:'R'+s,s,x,w:.08,h,bare:true,street:true,parts:[['down',len]]});
const one=plainSlope(6,[bar(100,0,9)]), long=plainSlope(6,[bar(100,0,30)]);
const seeded=(seed,go)=>{let r=seed*48271%2147483647+11;const was=Math.random;Math.random=()=>(r=r*16807%2147483647)/2147483647;try{return go(Math.random);}finally{Math.random=was;}};
// A thumb that sees things late and shakes, on one rail.
function thumb(c,step,seed,{late=.24,shake=.22,popped=2.6,aim=0,v=7.2,hands=true,o={}}={}){
  return seeded(seed,rnd=>{
    const f=c.rails[0], end=f.s+f.on, p=Object.assign(spawn(c,end-13,f.x+aim),{own:true,going:true,v,help:allOn(step),level:word(step),...o}), seen=[];p.vy=p.v*c.pitch(p.s);let move=0,noise=0,done=false,rode=0,fell='';
    for(let t=0;t<9&&!fell;t+=DT){
      seen.push([p.tip,p.tipV]);const z=seen[Math.max(0,seen.length-1-Math.round(late/DT))];let want=0;noise+=-3*noise*DT+Math.sqrt(DT)*(rnd()+rnd()+rnd()-1.5)*3.2*shake;
      if(p.rail){rode+=DT;const felt=z[0]+z[1]*.3;want=hands&&Math.abs(felt)>.12?cl(-2*felt):0;}
      else if(p.surface!=='air'){if(rode)break;const d=end-p.s;if(d<popped+2.2&&!p.held&&!done)loadPad(p,0,0,c);if(d<popped&&!done){release(p,c);done=true;}if(d<-3)break;}
      move+=(want-move)*(1-Math.exp(-DT/.05));p.move=cl(move+(rode&&hands?noise:0));p.gas=0;advance(p,c,DT);if(p.stats.falls||p.slip)fell=p.msg||'slipped';
    }
    return {rode,fell,p};
  });
}
const share=(n,go)=>{let k=0;for(let i=1;i<=n;i++)k+=go(i)?1:0;return k/n;}, clean=r=>r.rode>0&&!r.fell;

test('Beginner, Medium and Expert ride exactly like the three old settings, apart from the timing window',()=>{
  for(const [step,level] of [[2,'beginner'],[4,'intermediate'],[6,'advanced']])for(const aim of [0,.5])for(const popped of [1.6,2.8])for(const seed of [1,2,3]){
    const a=thumb(one,step,seed,{aim,popped}), b=thumb(one,step,seed,{aim,popped,o:{help:null,level}});
    for(const k of ['s','x','y','v','tip','yaw','points'])assert.equal(a.p[k],b.p[k],`${level} ${k}`);
  }
});
test('Each step is harder to ride a long rail on than the one before, and the ends are far apart',()=>{
  const k=STEPS.map(s=>share(40,i=>clean(thumb(long,s.id,i,{late:.3,shake:.35}))));
  for(let i=1;i<7;i++)assert.ok(k[i]<=k[i-1]+.1,k.join(' '));
  assert.ok(k[0]>.95&&k[6]<.6,k.join(' '));
});
test('Full help: hands off you stay on, and with no help you come off',()=>{
  assert.ok(share(20,i=>clean(thumb(long,1,i,{hands:false})))>.95);assert.ok(share(20,i=>clean(thumb(long,7,i,{hands:false})))<.3);
});
test('How far beside a rail you can pop shrinks step by step',()=>{
  const reach=STEPS.map(s=>{let far=0;for(let x=.1;x<2;x+=.1)if(thumb(one,s.id,3,{aim:x,late:.15,shake:.05,popped:2.4}).rode>0)far=x;return far;});
  for(let i=1;i<7;i++)assert.ok(reach[i]<=reach[i-1]+1e-9,reach.join(' '));assert.ok(reach[0]>1.5&&reach[6]<.35,reach.join(' '));
});
test('Full help holds back a pop that comes far too early for a rail. The others let it go',()=>{
  assert.ok(thumb(one,1,3,{popped:7,late:.15,shake:.05}).rode>0);assert.equal(thumb(one,2,3,{popped:7,late:.15,shake:.05}).rode,0);
});
test('Without help you can still ride a rail: load up, pop in time, land on it',()=>{
  assert.ok(share(30,i=>clean(thumb(one,7,i,{late:.15,shake:.05,popped:2.2+i%5*.2})))>.7);
});
const jump=(step,before,after=0)=>{
  const f=park.features.find(f=>f.kind==='jump'), p=Object.assign(spawn(park,f.s-24,f.x),{own:true,going:true,v:14,help:allOn(step),level:word(step)});let let_=false;
  for(let i=0;i<900;i++){const left=p.surface==='snow'?(f.s+f.lip-p.s)/p.v:-p.airTime;if(!let_&&!p.held&&left<1.3)loadPad(p,0,0,park);if(!let_&&left<=(after?-after:before)){release(p,park);let_=true;}advance(p,park,DT);if(let_&&p.surface==='air'&&p.airTime>.05)break;}
  return p;
};
test('The window for a perfect pop narrows from anywhere on the way in to a tenth of a second',()=>{
  const says=(n,t)=>jump(n,t).msg;
  assert.equal(says(1,.8),'Perfect pop');assert.equal(says(2,.18),'Perfect pop');assert.equal(says(4,.18),'Good pop');assert.equal(says(6,.24),'Good pop');assert.equal(says(7,.24),'Popped early');assert.equal(says(7,.06),'Perfect pop');
  assert.equal(jump(6,0,.08).msg,'Late pop');assert.notEqual(jump(7,0,.08).msg,'Late pop');
});
test('Every go is noted with how far out you were, in words',()=>{
  const p=jump(2,.31);const e=p.goes.at(-1);assert.equal(e.skill,'pop');assert.ok(Math.abs(e.by-.31)<.03);assert.match(say(e),/^You let go 0\.3\d s before the lip$/);
  const r=thumb(one,2,3,{aim:.5,late:.15,shake:.05}), got=r.p.goes.map(e=>e.skill);assert.ok(got.includes('rails')&&got.includes('balance'),got.join());assert.match(say(r.p.goes.find(e=>e.skill==='rails')),/^Popped \d+ cm to the left of the rail$/);
  assert.equal(thumb(one,2,3,{o:{help:null}}).p.goes.length,0);
});
test('A spin says how early or late you stopped it',()=>{
  const spin=until=>{const f=park.features.find(f=>f.kind==='jump'), p=Object.assign(spawn(park,f.s-24,f.x),{own:true,going:true,v:15,help:allOn(2),level:'beginner'});let flew=false;
    for(let i=0;i<1400;i++){const left=(f.s+f.lip-p.s)/p.v;if(p.surface==='snow'&&!flew&&left<.6&&!p.held)loadPad(p,0,0,park);if(p.held&&p.popNow)release(p,park);p.move=p.surface==='air'&&Math.abs(p.yaw-p.startYaw)<until?1:0;advance(p,park,DT);if(p.surface==='air')flew=true;else if(flew)break;}return p;};
  const short=spin(1.35).goes.find(e=>e.skill==='air'), far=spin(4).goes.find(e=>e.skill==='air');assert.ok(short?.ok&&short.by>.22,JSON.stringify(short));assert.match(say(short),/early$/);assert.ok(far?.ok&&far.by<short.by+3);
});
test('The teacher offers less help once you are ready for it, more when it keeps going wrong, and stays quiet otherwise',()=>{
  const t=makeTeacher(), h=allOn(2), good={skill:'balance',ok:true,by:80}, bad={skill:'rails',ok:false,by:0};
  for(let i=0;i<7;i++)t.see(good,h);assert.equal(t.advice(h),null);t.see(good,h);assert.deepEqual(t.advice(h),{skill:'balance',to:3,up:true});assert.match(offer(t.advice(h)),/less help with rail balance/);
  t.clear('balance');assert.equal(t.advice(h),null);
  for(let i=0;i<6;i++)t.see(bad,h);assert.deepEqual(t.advice(h),{skill:'rails',to:1,up:false});
  assert.equal(makeTeacher(JSON.parse(JSON.stringify(t.log))).advice(h).skill,'rails');
  const top=makeTeacher();for(let i=0;i<8;i++)top.see(good,allOn(7));assert.equal(top.advice(allOn(7)),null);
  assert.ok(!ready({skill:'pop',ok:true,by:.19},2)&&ready({skill:'pop',ok:true,by:.1},2),'only good enough for the next step counts');
});
test('Saved settings carry over, and nonsense falls back to Beginner',()=>{
  assert.equal(overall(helpOf({assist:'advanced'})),6);assert.equal(overall(helpOf({assist:'intermediate'})),4);assert.equal(overall(helpOf({})),2);
  assert.deepEqual(helpOf({assist:'advanced',help:{pop:3,rails:99,balance:'x'}}),{pop:3,rails:6,balance:6,air:6});assert.equal(nameOf({pop:3,rails:6,balance:6,air:6}),'Your own mix');
  assert.equal(nameOf(allOn(5)),'5 of 7 · Hard');assert.equal(SKILLS.length,4);assert.equal(grade([1,2,3,4,5],.5),2.5);assert.equal(hard({level:'advanced'},'air'),2);
});
test('No step turns you or moves you while you ride along',()=>{
  const open=park.features.filter(f=>f.kind==='rail'||f.kind==='box'), x=[...Array(30).keys()].map(i=>i-15).find(x=>open.every(f=>f.s>120||Math.abs(f.x-x)>4));
  const go=o=>{const p=Object.assign(spawn(park,40,x),{own:true,going:true,v:12},o);for(let i=0;i<240;i++)advance(p,park,DT);return [p.x,p.turn,p.s];};
  const plain=go({level:'advanced'});for(const {id} of STEPS)assert.deepEqual(go({help:allOn(id),level:'advanced'}),plain,'step '+id);
});

test('the coach shows both hands, the moment you let go, and old takes without them', async()=>{
  const {reader,hands,handWords,drawHands}=await import('../public/coachview.js');
  // Recorded the way the game does it, so a change there shows up here.
  const {track}=await import('../public/replay.js'), tape=track(1/60), p={runners:[],holds:{},gas:0,hand:0,weight:0,surface:'snow'};
  for(const [t,move,held] of [[0,0,true],[.1,-1,true],[.2,-1,false],[.6,0,false]])tape.add(t,{...p,move,held},null,{});
  const r=reader(tape.done());
  assert.deepEqual(handWords(hands(r,.1)),['Riding hand: left.','Trick hand: holding, loaded to pop.']);
  assert.equal(hands(r,.2).let,true);assert.equal(hands(r,.6).let,false);
  const at=mirror=>{const xs=[];drawHands({beginPath(){},arc:x=>xs.push(x),fill(){},stroke(){}},800,450,4.5,hands(r,.1),mirror);return xs;};
  assert.ok(at(false)[0]<200&&at(false)[1]<at(false)[0],'the riding thumb is on the left, pushed left');assert.ok(at(true)[0]>600,'and on the right for a left-handed player');
  const old=reader({cols:['v'],data:[1],time:[0],words:[[0,'{}']]});
  assert.deepEqual(handWords(hands(old,0)),['Riding hand: resting.','Trick hand: off.']);
});
