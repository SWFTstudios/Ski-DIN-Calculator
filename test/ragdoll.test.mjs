// Crashes run on physics, bindings let go at their DIN, and hard hits throw your gear.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,animateRide,bindings} from '../public/freeride.js';
import {fall} from '../public/moves.js';
import {plainSlope,makeCourse,RUNS} from '../public/course.js';
import {begin,place,step} from '../public/crowd.js';
import {makeRider} from '../public/rider.js';
import {pack,open,blend,LAYOUT} from '../public/net.js';
import {letGo,strain,guessDin,count,pieceAt} from '../public/yard.js';
import {THICK,middle} from '../public/ragdoll.js';
const DT=1/60, hill=()=>plainSlope(12);
const crash=({v=10,hit=9,how,tree,board=false,din=0,c=hill(),secs=12,each}={})=>{
  if(tree)c.around=()=>[{s:60+tree,x:.05,r:.25,k:1}];
  const r=makeRider({sport:board?'board':'ski',poles:!board}), p=Object.assign(spawn(c,60,0),{level:'advanced',going:true,v,board});
  p.dinFit=6;p.din=din||6;animateRide(p,r,c);fall(p,v,hit,1,c,how);
  for(let t=0;t<secs&&p.tumble;t+=DT){advance(p,c,DT,board,!board);animateRide(p,r,c);each?.(p,c,r,t);}
  return {p,c,r};
};
test('A fall comes to rest and you get up, on skis and on a board, slow and fast',()=>{
  for(const board of [false,true])for(const v of [3,9,18]){
    const {p}=crash({v,hit:v*.6,board});assert.equal(p.tumble,0,`${v} m/s still down`);assert.equal(p.sim,null);assert.ok(Number.isFinite(p.s+p.x+p.y));
  }
});
test('Nothing sinks into the snow and no bone stretches on the way',()=>{
  crash({v:14,hit:9,each(p,c){const d=p.sim;if(!d||p.rise)return;d.x.forEach((q,i)=>{const deep=c.height(q[2],q[0]-0)-q[1];assert.ok(deep<.15-THICK[i]*.2,`part ${i} ${deep} m under`);});
    const l=(a,b)=>Math.hypot(...d.x[a].map((n,k)=>n-d.x[b][k]));for(const [a,b,most] of [[0,9,.65],[9,11,.65],[2,5,.45],[5,7,.45]])assert.ok(l(a,b)<most,`${a} to ${b}: ${l(a,b)}`);}});
});
test('A tree stops a body dead, and a faster one makes a yard sale',()=>{
  let past=0;const slow=crash({v:4,hit:4,tree:2});assert.equal(slow.p.lost,0,'a bump keeps your gear on');
  const {p}=crash({v:16,hit:8,tree:3,each(p){if(p.sim&&!p.rise)past=Math.max(past,p.sim.x[4][2]);}});
  assert.ok(past<60+3+3.5,'head got to '+past);assert.ok(count(p.lost)>=4,'lost '+p.lost);assert.equal(p.msg,'Yard sale!');
});
test('Riding into a tree slowly only knocks you down, and at speed your gear flies',()=>{
  const into=(v,board)=>{ // straight at a tree two metres ahead, the way a player meets one
    const c=hill(), tree={s:62.5,x:.04,r:.34,k:1};c.block=(s,x)=>Math.hypot(s-tree.s,x-tree.x)<1.4?tree:null;c.around=()=>[tree];
    const p=Object.assign(spawn(c,60,0),{level:'advanced',own:true,going:true,v,board,din:6,dinFit:6});let lost=0;
    for(let i=0;i<360;i++){advance(p,c,DT,board,!board);lost|=p.lost;}
    return {lost,falls:p.stats.falls,yards:p.stats.yards||0};
  };
  for(const board of [false,true]){
    for(const v of [6,7,8]){const r=into(v,board);assert.equal(r.falls,1,v+' m/s knocks you down');assert.equal(r.lost,0,`${v} m/s, board ${board}: lost ${r.lost}`);}
    for(const v of [9,10,11]){const r=into(v,board);assert.equal(r.falls,1);assert.equal(r.yards,0,v+' m/s is no yard sale');}
    for(const v of [14,18])assert.equal(into(v,board).yards,1,v+' m/s is a yard sale');
  }
});
test('In a lesson nothing comes off',()=>{assert.equal(crash({v:16,hit:14,tree:3,din:99}).p.lost,0);});
test('Each ski lets go on its own, and a higher DIN holds more',()=>{
  const of=(din,k,board=false)=>letGo({din,dinFit:6,board,lost:0},k);
  assert.equal(of(6,[1.1,.9]),1);assert.equal(of(6,[.9,1.1]),2);assert.equal(of(6,[.9,.9]),0);assert.equal(of(3,[.6,.6]),3);assert.equal(of(12,[1.5,1.5]),0);
  assert.equal(of(1,[9,9],true),0,'a snowboard stays on');
  const [flat]=strain.landing(8,0,0,0),[across]=strain.landing(8,.9,0,0);assert.ok(across>flat*1.3,'landing sideways twists the binding');
  assert.ok(strain.pop(5,0)<1&&strain.landing(6,.1,0,0)[0]<1,'a normal jump holds at the suggested DIN');
  assert.ok(guessDin(75,'advanced')>guessDin(75,'beginner')&&guessDin(100,'advanced')>guessDin(50,'advanced'));
});
test('Land the same jump sideways: skis come off set low and stay on set high',()=>{
  const land=din=>{const c=hill(),p=Object.assign(spawn(c,140,0),{going:true,level:'advanced',v:12,surface:'air',airTime:.8,heading:.85,yaw:.85,startYaw:.85,vy:-7});p.dinFit=6;p.din=din;p.y=c.height(p.s,p.x)+1;for(let i=0;i<30;i++)advance(p,c,DT);return p.lost&3;};
  assert.ok(land(1),'DIN 1 lets go');assert.equal(land(16),0,'DIN 16 holds');
});
test('After a yard sale you are on foot, and Gear back on puts everything back',()=>{
  let off=0; // a ski that lands right beside you is picked up as you stand, so count what came off, not what is still missing
  const {p,c}=crash({v:16,hit:13,how:{vel:[0,-13,14],turn:[3,3,0]},each:p=>{off|=p.lost;}});assert.equal(off&3,3);p.lost|=1;assert.ok(p.foot);
  bindings(p);assert.equal(p.lost,0);for(let i=0;i<60*8&&p.foot;i++)advance(p,c,DT);assert.equal(p.foot,false);
});
test('Thrown gear lands on the snow and always lands in the same place',()=>{
  const c=hill(), o={t:6,s:60,x:0,y:c.height(60,0)+1,vs:9,vx:1,vy:3,k:12.3};
  for(let i=0;i<8;i++){const a={...pieceAt(o,i,c.height)};assert.ok(a.down&&Math.abs(a.y-c.height(a.s,a.x))<.2,'piece '+i);pieceAt({...o,t:.3},i,c.height);const b=pieceAt(o,i,c.height);assert.ok(Math.hypot(a.x-b.x,a.s-b.s)<1e-9);}
});
test('Replays and friends see the same body and the same missing gear',()=>{
  const c=hill(), r=makeRider({sport:'ski',poles:true}), p=Object.assign(spawn(c,60,0),{level:'advanced',going:true,v:16});animateRide(p,r,c);
  const row=[];fall(p,16,13,1,c,{vel:[0,-13,14],turn:[3,3,0]});for(let i=0;i<30;i++){advance(p,c,DT);animateRide(p,r,c);row.push(new Float32Array(pack(p,c,i*DT)));}
  assert.equal(row[0].length,LAYOUT.length);assert.equal(row.at(-1)[LAYOUT.indexOf('lost')],p.lost);
  const j=LAYOUT.findIndex(k=>k.startsWith('joint_'));assert.ok(row.at(-1).slice(j,j+15).every(v=>v>=0),'joints are sent');
  const f=spawn(c,60,0), a=open(row[4].buffer,c), b=open(row[20].buffer,c);assert.ok(a&&b);blend(f,row[0],b,.3,c);assert.ok(f.lost===row[0][LAYOUT.indexOf('lost')],'missing gear is never half way');
  blend(f,b,b,1,c);assert.deepEqual(Object.keys(f.doll),Object.keys(p.doll));
});
test('However hard the slam, the snow never throws anyone back up or speeds them up',()=>{
  const real=Math.random;let seed=7;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  try{for(let n=0;n<12;n++){const v=6+Math.random()*12;let top=0,fast=0;const vel=[Math.random()*4-2,-Math.random()*13,v];
    crash({v,hit:v*.8,how:{vel,turn:[Math.random()*8-4,Math.random()*4-2,Math.random()*6-3]},each(p,c,r,t){if(!p.sim||p.rise)return;const q=p.sim.x[0];if(t>.5)top=Math.max(top,q[1]-c.height(q[2],q[0]));fast=Math.max(fast,Math.hypot(...middle(p.sim.v)));}});
    assert.ok(top<1.6,'hips '+top+' m up');assert.ok(fast<Math.hypot(...vel)+2.5,fast+' m/s');}}finally{Math.random=real;}
});

test('Computer riders tumble for real but keep their gear, and ride on',()=>{
  const course=makeCourse(RUNS.laps);let fell=0;
  for(let i=0;i<8;i++){
    const b={sport:i%2?'board':'ski',skill:'cruiser',poles:!(i%2)};let at=null;for(let n=0;n<400&&!at;n++)at=place(b,course,{s:4,x:0,v:0},()=>true,true);if(!at)continue;
    const p=begin(b,course,at);p.v=14;assert.equal(fall(p,16,9,1),true);fell++;
    for(let t=0;t<14;t+=1/60){step(b,course,1/60,[]);assert.equal(p.lost||0,0);assert.ok(!p.foot);}
    assert.ok(!p.tumble,'still down');
  }
  assert.ok(fell>4);
});

test('A body has weight: it hits, stays down, digs in and slides to a stop',()=>{
  for(const board of [false,true]){
    let top=0,low=9,at=[],first=null;const c=hill(), vy=13*c.pitch(60)/Math.hypot(1,c.pitch(60));
    const {p}=crash({v:13,hit:9,board,c,how:{vel:[1,-9+vy,13],turn:[2,1,0]},each(p,c,r,t){if(!p.sim||p.rise)return;const m=middle(p.sim.x), up=m[1]-c.height(m[2],m[0]);
      if(up<.3)first??=t;if(first!==null)top=Math.max(top,up);if(p.v<.3)low=Math.min(low,...[0,1,2,3].map(i=>p.sim.x[i][1]-c.height(p.sim.x[i][2],p.sim.x[i][0])));at.push(p.v);}});
    assert.ok(first!==null&&first<.6,'down after '+first);assert.ok(top<.75,'bounced to '+top);assert.ok(low<.1,'lies on top of the snow: '+low);
    assert.ok(p.thuds>=1&&p.thud>.1&&p.thud<=1);assert.ok(at[60]<at[10]*.75,'the snow holds hard at speed');
  }
});
