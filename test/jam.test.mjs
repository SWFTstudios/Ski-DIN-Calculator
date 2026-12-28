// Street jams: from one rail to the next, standing still on a ledge, stairs on skis, and tricks linked into a line.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope,makeCourse,RUNS} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {MOVES,rideMove,moveById} from '../public/movelist.js';
import {LINK} from '../public/jam.js';
import './fixtures/load-runs.mjs';
const balance=p=>p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;
const bar=(s,x,len,o={})=>({kind:'rail',name:'R',s,x,w:.1,h:.4,bare:true,parts:[['down',len]],...o}), LEDGE={w:.6,box:true,solid:true,ledge:true};
function ride(list,act,o={}){
  const c=plainSlope(o.deg??8,list), p=Object.assign(spawn(c,88,0),{own:true,going:true,level:'intermediate',v:7,...o,rail:null}), mem={}, chance=Math.random;let seed=5;Math.random=()=>(seed=seed*16807%2147483647)/2147483647;
  p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);mem.said=[];mem.p=p;
  try{for(let i=0;i<120*(o.secs||9);i++){p.move=balance(p);p.gas=0;const f=c.rails.find(f=>f.s>p.s);if(p.surface==='snow'&&p.nextRail===f&&f&&p.s>f.s-p.v*.33){if(p.level==='advanced')p.crouch=1;pop(p,c);}act?.(p,c,i/120,mem);advance(p,c,1/120,p.board);if(p.msg!==mem.said.at(-1))mem.said.push(p.msg);}}finally{Math.random=chance;}
  return mem;
}
// Onto the first (sideways or straight), held to a side, popped, and then the stick does `after`.
const hop=(side,after,o,gap=2,dh=0)=>ride([bar(100,0,14),bar(104,gap,16,{h:.4+dh})],(p,c,t,m)=>{const [a,b]=c.rails;
  if(p.surface==='air'&&!m.on)p.move=side;if(p.rail===b)m.b=true;
  if(p.rail===a){m.on=true;if(p.s>103.5){p.move=1;m.h??=t;if(t-m.h>.15&&!m.gone){if(p.level==='advanced')p.crouch=1;pop(p,c);m.gone=true;}}}else if(m.gone&&p.surface==='air'&&!m.b)p.move=after;},o);
const last=m=>m.said.filter(s=>/\+\d/.test(s)).at(-1)||'';
for(const board of [false,true])test(`From one rail to the next the stick picks the landing, ${board?'on a board':'on skis'}`,()=>{
  for(const [side,after,want] of [[0,0,/50-50 · Transfer · (Backside |Frontside )?50-50/],[1,0,/slide · Transfer ·/],[1,1,/swap transfer/],[1,-1,/swap transfer/]]){const m=hop(side,after,{board});assert.match(last(m),want);assert.equal(m.p.stats.falls,0);}
  assert.notEqual(last(hop(1,1,{board})).match(/Front|Blind/)[0],last(hop(1,-1,{board})).match(/Front|Blind/)[0]);
});
test('Rails up to 3.2 m apart and 30 cm higher or lower are within reach with help',()=>{
  for(const level of ['beginner','intermediate'])for(const gap of [1.2,2,3.2])for(const dh of [-.3,0,.3]){const m=hop(0,0,{level},gap,dh);assert.match(last(m),/Transfer/,[level,gap,dh].join());assert.equal(m.p.stats.falls,0);}
});
test('Without help you can still jump across to a rail 1.8 m away, and it is called a transfer',()=>assert.match(last(hop(0,0,{level:'advanced'},1.8)),/Transfer/));
const over=(gap,turn,o)=>ride([bar(100,0,7),bar(107+gap,0,8)],(p,c,t,m)=>{const [a,b]=c.rails;if(p.surface==='air'&&!m.on)p.move=turn;if(p.rail===b)m.b=true;
  if(p.rail===a){m.on=true;if(p.s>105.9&&!m.gone){pop(p,c);m.gone=true;}}else if(m.gone&&p.surface==='air'&&!m.b)p.move=-turn;},o);
test('Off the end of a rail and onto the next is a rail gap, straight or with a swap',()=>{
  for(const gap of [1.5,2.5,3]){const m=over(gap,0);assert.match(last(m),/50-50 · Rail gap/);assert.equal(m.p.stats.falls,0);}
  assert.match(last(over(2.5,1)),/Rail gap · (Front|Blind) swap/);
  assert.doesNotMatch(last(over(9,0)),/gap/);
});
const standing=(o={})=>ride([bar(100,0,12,{...LEDGE,...o.rail})],(p,c,t,m)=>{if(p.surface==='air'&&!m.on)p.move=1;if(!p.rail)return;m.on??=t;const u=t-m.on;
  if(u>.4&&u<2.6)p.gas=-1;m.low=Math.min(m.low??9,p.v);if(u>2.4)m.at??=p.s;if(u>2.9)o.go?.(p,c,u,m);},{v:6,...o});
test('Skis across a ledge and the stick back: you stop on top, stand there, and nothing pushes you off',()=>{
  const m=standing();assert.ok(m.low===0,'slowest '+m.low);assert.match(m.said.join('|'),/Stall/);assert.equal(m.p.stats.falls,0);
});
test('From standing you hop off to the side, or push on along it',()=>{
  const off=standing({go:(p,c,u,m)=>{p.move=1;if(u>3.1&&!m.w){m.w=1;pop(p,c);}}});assert.equal(off.p.surface,'snow');assert.match(last(off),/Stall/);assert.equal(off.p.stats.falls,0);
  const on=standing({deg:1,go:p=>{p.gas=1;}});assert.ok(!on.p.rail&&on.p.s>112,'pushed along to the end');assert.equal(on.p.stats.falls,0);
});
test('A thin rail is no place to stop',()=>{const m=standing({rail:{w:.08,box:false,ledge:false,solid:false}});assert.doesNotMatch(m.said.join('|'),/Stall/);});
test('Rail after rail is a line that pays more each time, and it ends if you wait or fall',()=>{
  const three=ride([100,121,142].map(s=>bar(s,0,8)),null,{secs:12});assert.match(three.said.join('|'),/Line of 2.*Line of 3/);
  const far=ride([bar(100,0,8),bar(100+8+7*(LINK+3),0,8)],null,{secs:14});assert.doesNotMatch(far.said.join('|'),/Line of/);assert.equal(far.p.linked,0);
});
test('Skis rattle down the city stairs, and it counts',()=>{
  const c=makeCourse(RUNS.foundry), f=c.city.flights.find(f=>f.n>=10), end=f.s+f.n*c.city.tread, p=Object.assign(spawn(c,f.s-5,.4),{own:true,going:true,level:'intermediate',v:6});let most=0;const said=[];
  for(let i=0;i<600&&p.s<end+7;i++){p.move=p.gas=0;advance(p,c,1/120);most=Math.max(most,p.treads);said.push(p.msg);}
  assert.ok(most>.8,'on stairs '+most);assert.ok(said.some(s=>/Down the stairs/.test(s)));assert.equal(p.treads,0);assert.equal(p.stats.falls,0);
});
test('No joint jumps from one moment to the next in any street move',async()=>{
  const {animateRide,spawn}=await import('../public/freeride.js'),{makeRider}=await import('../public/rider.js'),{makePlayer}=await import('../public/replay.js');
  for(const m of MOVES.filter(m=>m.group==='street')){const {tape,course,length}=rideMove(m), p=spawn(course,0,0), r=makeRider({sport:m.sport}), play=makePlayer(tape);let was=null, seen=[];
    for(let t=0;t<length;t+=1/60){play(p,t,course);p.board=m.sport==='board';animateRide(p,r,course);const now=r.bones15().map(b=>[b[0]-p.x,b[1]-p.y,b[2]-p.s]);
      seen=[...seen,p.surface].slice(-4);
      // The frame your feet meet or leave something is the legs being put down, as everywhere else in the game.
      if(was&&new Set(seen).size===1)now.forEach((b,i)=>{const d=Math.hypot(...b.map((v,k)=>v-was[i][k]));assert.ok(Number.isFinite(d)&&d<.25,`${m.id} joint ${i} moved ${d} at ${t.toFixed(2)}`);});was=now;}}
});
