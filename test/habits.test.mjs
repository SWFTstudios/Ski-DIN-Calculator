// The small things the body does by itself, on foot and on the snow (habits.js).
import test from 'node:test';import assert from 'node:assert/strict';
import {HABITS,habitAt,fits} from '../public/habits.js';import {IDLES} from '../public/handling.js';
import {makeRider} from '../public/rider.js';import {spawn,advance,animateRide} from '../public/freeride.js';import {plainSlope} from '../public/course.js';
import {MOVES,rideMove} from '../public/movelist.js';
const hill=plainSlope(6), flat=plainSlope(0), DT=1/60;
function go({secs=60,board=false,poles=!board,on=hill,v=9,act,start,draw=true}){
  const r=makeRider({sport:board?'board':'ski',poles}), p=Object.assign(spawn(on,5,0),{own:true,going:true,v,board},start), seen=new Set(), path=[];let bad=0;
  for(let i=0;i<secs*60;i++){p.gas=p.move=0;act?.(p,i*DT);if(v&&!p.foot)p.v=Math.min(p.v,v);advance(p,on,DT,board,poles);if(p.idle)seen.add(Math.abs(p.idle));path.push(p.s,p.x,p.y);
    if(draw&&i%3===0){animateRide(p,r,on);if(!r.bones15().flat().every(Number.isFinite))bad++;}}
  return {p,seen,path,bad};
}
test('every one has its own id, a name, a note, and an end',()=>{
  assert.equal(new Set(HABITS.map(h=>h.id)).size,HABITS.length);assert.ok(HABITS.length>=130);
  for(const h of HABITS){assert.ok(h.name&&h.note&&/^[swqrdlm]+$/.test(h.when)&&h.time>1,h.id);assert.ok(habitAt(h,0).w<.01&&habitAt(h,1).w<.01,h.id+' starts and ends with nothing');
    for(let u=0;u<=1;u+=.05)assert.ok(Object.values(habitAt(h,u)).flat().every(Number.isFinite),h.id);assert.ok(IDLES.some(o=>o?.habit===h),h.id);}
});
test('each situation has plenty to choose from, with poles, without, and on a board',()=>{
  for(const [when,n] of [['s',35],['w',15],['q',25],['r',18],['l',8],['d',8],['m',6]])for(const o of [{poles:true},{poles:false},{board:true,poles:false}]){if(o.poles&&/[sw]/.test(when))continue;const k=HABITS.filter(h=>fits(h,when,{hands:2,slow:true,...o})).length;assert.ok(k>=n,`${when} ${JSON.stringify(o)} ${k}`);}
});
test('left alone you keep doing something new: riding, waiting, standing and walking',()=>{
  for(const [name,o,n] of [['skis',{},5],['board',{board:true},5],['waiting',{v:0,on:flat},5],['waiting on a board',{v:0,on:flat,board:true},5],['standing',{v:0,on:flat,start:{foot:true,surface:'foot',kit:{s:30,x:9,turn:0,heading:0}}},6],['walking',{on:flat,v:0,start:{foot:true,surface:'foot',kit:{s:30,x:9,turn:0,heading:0}},act:p=>{p.gas=.8;}},5]]){
    const r=go(o);assert.ok(r.seen.size>=n,`${name}: ${r.seen.size}`);assert.equal(r.bad,0,name);}
});
test('none of them changes where you go, and asking for a turn ends it at once',()=>{
  const a=go({secs:40,draw:false}), b=go({secs:40,draw:false,start:{habitAt:999}});assert.ok(a.seen.size);assert.equal(b.seen.size,0);assert.deepEqual(a.path,b.path);
  let when=0;const c=go({secs:40,draw:false,act:(p,t)=>{if(p.idle&&!when)when=t;if(when&&t>when+.3){p.move=.9;if(t>when+.35)assert.equal(p.idle,0);}}});assert.ok(when&&c.p);
});
test('in first person nothing moves your head for you',()=>{
  const r=makeRider({sport:'ski'}), p=Object.assign(spawn(flat,5,0),{own:true,going:true,v:0,habitAt:99}), i=IDLES.findIndex(o=>o?.habit?.id==='hurt-look-back');let look=0;const pose=r.pose;r.pose=q=>{look=q.look||0;return pose(q);};const turn=eyed=>{Object.assign(p,{eyed,idle:0});for(let k=0;k<30;k++){advance(p,flat,DT,false,false);animateRide(p,r,flat);}p.idle=i;let most=0;const was=look;for(let u=.02;u<1;u+=.02){p.idleT=u;p.sway+=DT;animateRide(p,r,flat);most=Math.max(most,Math.abs(look-was));}return most;};
  const free=turn(0), own=turn(1);assert.ok(free>.5&&own<.05,`${own} ${free}`);
});
test('no joint snaps while one plays',()=>{
  // covered move by move in the library: the speed of hands and elbows seen from the hips
  return import('../public/replay.js').then(({makePlayer})=>{const riders={};for(const m of MOVES.filter((m,i)=>m.habit&&i%3===0)){const {tape,course,length}=rideMove(m), r=riders[m.sport+m.poles]||=makeRider({sport:m.sport,...(m.poles===false?{poles:false}:{})}), p=spawn(course,0,0), play=makePlayer(tape);p.board=m.sport==='board';let last=null;
    for(let t=0;t<length;t+=DT){play(p,t,course);animateRide(p,r,course);const j=r.bones15(), h=[5,6,7,8].map(k=>j[k].map((x,i)=>x-(j[0][i]+j[1][i])/2));if(last&&t>.3)h.forEach((a,k)=>{const d=Math.hypot(...a.map((x,i)=>x-last[k][i]))/DT;assert.ok(d<10,`${m.id} ${k} ${d.toFixed(1)} m/s at ${t.toFixed(2)}`);});last=h;}}});
});
