// Snowmobiles: what they do in deep snow and on trails, getting on and off, being thrown off, and what friends and replays see. docs/snowmobiles.md
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {SLED,drive,makeSleds,stands,canPark,parkedBy,sledding,PISTE} from '../public/sled.js';
import {makeDoable} from '../public/reach.js';
import {mix,sledSound} from '../public/sound.js';
import {pack,open,makeInbox} from '../public/net.js';

const course=makeCourse(RUNS.copproam);
// A plain hill to measure on.
const hill=(h,soft=.9)=>({open:true,height:h,snow:()=>soft,around:()=>[],block:()=>null,at(){},near:()=>null,span:[-1e5,1e5],room:(s,x)=>x});
function go(h,{soft=.9,secs=10,gas=1,steer=0,v=0,...more}={}){
  const c=hill(h,soft), p={s:0,x:0,y:h(0,0),v:0,vy:0,turn:0,yaw:0,base:0,time:0,going:true,stats:{},move:steer,gas,others:[],folk:[],ttl:0,...SLED,sled:1,sledV:v,foot:true,...more}, out={p,top:0,air:0,off:''};
  for(let i=0;i<secs*120&&!out.off;i++){drive(p,c,1/120,{off:(a,b,d,w)=>{out.off=w;}});out.top=Math.max(out.top,p.sledV);out.air=Math.max(out.air,p.sledAir);}
  return out;
}
const slope=d=>{const t=Math.tan(d*Math.PI/180);return s=>t*s;};
const me=(s,x)=>{const P=spawn(course,s,x);Object.assign(P,{own:true,base:0});return P;};
function ready(store=null){
  const at=stands(course)[0], P=me(at.s,at.x+1.9), says=[], S=makeSleds({P,course:()=>course,where:()=>'copproam',store,say:m=>says.push(m),afoot:()=>{P.foot=true;P.surface='foot';P.kit={s:P.s,x:P.x,turn:0,heading:0};}});S.step(1/60);
  return {P,S,says,run(secs,move=0,gas=0){for(let i=0;i<secs*60;i++){P.move=move;P.gas=gas;advance(P,course,1/60,false,true);S.step(1/60);for(const k in SLED)if(k!=='sledY')assert.ok(Number.isFinite(P[k]),k);}}};
}

test('it is quick in deep snow, and a run-up gets you up what a standing start does not',()=>{
  assert.ok(go(()=>0,{secs:20}).top>24,'over 85 km/h on the flat');
  assert.ok(go(slope(20)).p.s>40);
  assert.ok(Math.abs(go(slope(33)).p.s)<6,'from a standstill it digs in on a steep face');
  assert.ok(go(slope(33),{v:20}).p.s>90);
  assert.ok(go(slope(45),{v:20}).p.s<40,'nothing climbs everything');
});
test('the brake stops it, holding on reverses, and it stays where you leave it',()=>{
  const b=go(()=>0,{v:20,gas:-1,secs:2.5});assert.ok(b.p.sledV<1&&b.p.s<45);
  assert.ok(go(()=>0,{gas:-1,secs:4}).p.sledV<-1.5);
  assert.ok(Math.abs(go(slope(-15),{gas:0,secs:8}).p.s)<.5,'it does not roll away on its own');
});
test('it goes where the bars point, and nothing turns it for you',()=>{
  const l=go(()=>0,{v:10,steer:1,secs:2}).p, r=go(()=>0,{v:10,steer:-1,secs:2}).p;
  assert.ok(Math.abs(l.x)>3&&Math.abs(l.x+r.x)<1e-6);assert.equal(go(()=>0,{v:10,secs:5}).p.x,0);
  assert.equal(go((s,x)=>.3*x,{v:10,secs:4}).p.turn,0,'not even a side hill');
});
test('a lip sends it into the air and it lands again',()=>{
  const lip=s=>s<40?0:s<50?.35*(s-40)**2/10:0, o=go(lip,{v:18,secs:7,gas:.4});
  assert.ok(o.air>.6&&!o.off,o.off);assert.equal(o.p.sledAir,0);
});
test('two stand by the lifts, off the trail and clear of trees',()=>{
  const all=stands(course);assert.ok(all.length>=20);
  for(const o of all){assert.ok(canPark(course,o.s,o.x));const n=course.near(o.s,o.x,null,true);assert.ok(!n||n.edge>1);}
  assert.equal(stands({open:false}).length,0);
});
test('on, off, and your gear lies beside you where you stopped',()=>{
  const {P,S,run}=ready();assert.equal(S.acts(P)[0].label,'Ride the snowmobile');S.acts(P)[0].run();run(1);
  assert.equal(P.sled,1);assert.ok(P.foot);run(1.5,0,1);assert.ok(P.v>4);assert.equal(S.acts(P).length,0,'not while it moves');
  for(let i=0;i<20&&Math.abs(P.sledV)>.5;i++)run(.1,0,-1);run(.3);assert.equal(S.acts(P)[0].label,'Get off');S.acts(P)[0].run();run(1);
  assert.equal(P.sled,0);assert.ok(P.foot&&!P.lost);assert.ok(Math.hypot(P.kit.s-P.s,P.kit.x-P.x)<3.2);
  const o=parkedBy(P);assert.ok(o&&Math.hypot(o.s-P.s,o.x-P.x)<2);assert.equal(S.acts(P)[0].label,'Ride the snowmobile');
});
test('where you left it is kept on the device',()=>{
  const kept={}, store={getItem:k=>kept[k]??null,setItem(k,v){kept[k]=v;}};const a=ready(store);a.S.on();a.run(1);a.run(1,0,1);for(let i=0;i<20&&Math.abs(a.P.sledV)>.5;i++)a.run(.1,0,-1);a.S.off();a.run(1);
  const b=ready(store);assert.ok(Math.hypot(b.S.mine.s-a.S.mine.s,b.S.mine.x-a.S.mine.x)<.1);
  assert.doesNotThrow(()=>ready({getItem:()=>'{"copproam":{"s":"x"}}',setItem(){throw Error('full');}}).S.on());
});
test('put somewhere else while riding, it stays where you last were',()=>{
  const {P,S,run}=ready();S.on();run(1);run(1,0,1);const s=P.s;Object.assign(P,SLED,{foot:false,s:P.s+400});S.step(1/60);
  assert.ok(!S.riding&&Math.abs(S.mine.s-s)<2);
});
test('groomed trails are slow, off piste is not',()=>{
  const flat=hill(()=>0,0);flat.near=()=>({edge:-5});const p={s:0,x:0,y:0,v:0,vy:0,turn:0,yaw:0,base:0,time:0,going:true,stats:{},move:0,gas:1,others:[],folk:[],ttl:0,...SLED,sled:1,foot:true};
  for(let i=0;i<2400;i++)drive(p,flat,1/120);assert.ok(p.sledV<PISTE+3.5&&p.sledV>PISTE-3,String(p.sledV));
});
test('a tree at speed throws you off, and you get up on foot with your gear near',()=>{
  const {P,S,run}=ready(), tree=course.around(P.s,P.x,300).find(o=>Math.hypot(o.s-P.s,o.x-P.x)>20);assert.ok(tree);S.on();run(1);
  Object.assign(P,{sledV:20,s:tree.s-5,x:tree.x,turn:0,yaw:0,base:0,vy:0,sledY:null});P.y=course.height(P.s,P.x);
  let flung=false;for(let i=0;i<14;i++){run(.5,0,1);flung||=P.flung>0;if(flung&&!P.tumble&&P.foot)break;}
  assert.ok(flung);assert.ok(P.foot&&P.sled===0);assert.ok(Math.hypot(P.sledS-tree.s,P.sledX-tree.x)<8);assert.ok(Math.hypot(P.kit.s-P.s,P.kit.x-P.x)<6);
});
test('on it, getting off is the only thing on your buttons',()=>{
  const D=makeDoable();D.add(()=>[{label:'Open the door',run(){}},{id:'sled',label:'Get off',run(){}}]);
  assert.deepEqual(D.list({sled:1}).map(o=>o.label),['Get off']);assert.equal(D.list({sled:0}).length,2);
});
test('your hands are on the grips and your feet on the boards',()=>{
  const b={hip:[0,.5,0],hands:[[.1,.5,0],[-.1,.5,0]],feet:[[.05,0,0,0,0,0],[-.05,0,0,0,0,0]]}, o=sledding({...SLED,sled:1},b,1.8);
  assert.ok(o.hands[0][0]>.15&&o.hands[1][0]<-.15&&Math.abs(o.hands[0][1]*1.8-1.13)<.01);assert.ok(o.feet.every(f=>f[1]*1.8>.25));
});
test('friends and replays get every number they draw it from',()=>{
  const P=me(stands(course)[0].s,0);Object.assign(P,{foot:true,sled:1,sledV:12.5,sledGas:.8,sledSteer:-.4,sledP:.2,sledR:-.1,sledAir:.3,sledLean:.5,sledS:0,sledX:0,sledW:0});const box=makeInbox(), q=me(0,0);box.add(open(pack(P,course,1),course),1);assert.ok(box.play(q,1.1,course));
  for(const k of ['sled','sledV','sledGas','sledSteer','sledP','sledR','sledAir','sledLean'])assert.ok(Math.abs(q[k]-P[k])<.02,k+' '+q[k]);
});
test('a snowmobile somebody leaves does not fly across the mountain on your screen',()=>{
  const P=me(stands(course)[0].s,0), box=makeInbox(), q=me(0,0);P.foot=true;box.add(open(pack(P,course,1),course),1);Object.assign(P,{sledS:P.s,sledX:P.x,sledW:.5});box.add(open(pack(P,course,1.1),course),1.1);
  for(let t=1;t<1.6;t+=1/60)if(box.play(q,t,course))assert.ok(q.sledS===0||Math.abs(q.sledS-P.s)<.01,String(q.sledS));
});
test('the engine is heard, louder with the gas, and your boots are not',()=>{
  const on={...SLED,sled:1}, idle=sledSound(on), full=sledSound({...on,sledGas:1,sledV:25});assert.ok(idle.gain>.1&&full.gain>idle.gain&&full.rate>idle.rate*2);assert.equal(sledSound(SLED).gain,0);
  const P=me(100,0), m=mix({...P,...on,foot:true},{soft:1});assert.ok(m.sled>.1);assert.equal(mix(P,{soft:1}).sled,0);
  for(const v of Object.values(m))assert.ok(typeof v!=='number'||Number.isFinite(v));
});
test('it goes backwards, also back up a hill it has its nose down',()=>{
  const flat=go(()=>0,{gas:-1,secs:4});assert.ok(flat.p.sledV<-3.5&&flat.p.sledV>-5.5,String(flat.p.sledV));
  for(const soft of [0,.9])assert.ok(go(slope(-20),{gas:-1,secs:5,soft}).p.s<-8,'up a slope of 20 degrees');
  const l=go(()=>0,{gas:-1,steer:1,secs:4}).p;assert.ok(l.base+l.turn<-.5,'the bars work the other way round, as on a car');
});
// Somebody on foot who looks along `base`, and can't see what is behind them or far to the side.
const caller=(s,x,base)=>{
  const P=Object.assign(me(s,x),{foot:true,surface:'foot',base}), says=[], heard=[], sees=(a,b)=>{const u=(a-P.s)*Math.cos(base)+(b-P.x)*Math.sin(base), v=(b-P.x)*Math.cos(base)-(a-P.s)*Math.sin(base);return u>0&&Math.abs(v)<u*.9;};
  const S=makeSleds({P,course:()=>course,where:()=>'copproam',hidden:(a,b)=>!sees(a,b),say:m=>says.push(m),heard:n=>heard.push(n)});S.step(1/60);return {P,S,says,heard,sees};
};
test('call one and it drives up to you from where you can’t see it',()=>{
  let n=0, here=0, seed=11;const roll=()=>(seed=seed*16807%2147483647)/2147483647, E=course.edge, times=[];
  while(n<40){
    const s=E.s0+roll()*(E.s1-E.s0), x=E.x0+roll()*(E.x1-E.x0);if(!canPark(course,s,x))continue;n++;
    const {P,S,sees}=caller(s,x,roll()*6.28);S.acts(P).find(o=>o.id==='sledCall').run();let t=0, was=null;
    while(!S.mine&&t<30){S.step(1/60);t+=1/60;const q=S.comes;if(!q)continue;if(!was){assert.ok(!sees(q.s,q.x)&&Math.hypot(q.s-s,q.x-x)>=39,'starts out of sight');assert.deepEqual(S.acts(P),[]);}
      else assert.ok(Math.hypot(q.s-was[0],q.x-was[1])<1,'it drives, it never jumps');was=[q.s,q.x];assert.ok(Math.abs(P.sledS-q.s)<1e-9,'your map knows where it is');}
    assert.ok(S.mine,'it always ends up somewhere');if(Math.hypot(S.mine.s-s,S.mine.x-x)<11){here++;times.push(t);}assert.ok(Math.hypot(P.s-s,P.x-x)<1e-6,'nothing moves you');
  }
  assert.ok(here>=38,here+' of 40 got there');times.sort((a,b)=>a-b);assert.ok(times[20]<9,'soon enough: '+times[20]);
});
test('the one you left close by comes from where it stands, and one far off still comes',()=>{
  const at=stands(course)[0], P0=caller(at.s,at.x+30,0), {P,S}=P0;S.call();for(let t=0;t<30&&!S.mine;t+=1/60)S.step(1/60);const left={...S.mine};
  P.s+=14;P.x+=26;P.y=course.height(P.s,P.x);S.step(1/60);assert.equal(S.acts(P).find(o=>o.id==='sledCall')?.label,'Call your snowmobile');S.call();let first=null;
  for(let t=0;t<30&&(!S.mine||!first);t+=1/60){S.step(1/60);first||=S.comes&&{s:S.comes.s,x:S.comes.x};}
  assert.ok(Math.hypot(first.s-left.s,first.x-left.x)<1,'from where you left it');assert.ok(Math.hypot(S.mine.s-P.s,S.mine.x-P.x)<11);
});
