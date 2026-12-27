import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {PLAN,HALF,WALL} from '../public/newyork.js';
import {clipBoxes} from '../public/rooms.js';
const c=makeCourse(RUNS.newyork), room=k=>PLAN.rooms.filter(r=>r.kind===k);
const start=(s,x,v=6,level='advanced')=>Object.assign(spawn(c,s,x),{going:true,own:true,level,v});
// Somebody who looks a little way ahead along a line, pushes when it is slow, and lets a rail go by itself.
const line=(p,way,each=()=>{})=>{const end=way.at(-1)[0], x=s=>{let i=1;while(i<way.length-1&&s>way[i][0])i++;const [a,b]=[way[i-1],way[i]];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])));};
  for(let n=0;n<120*120&&p.s<end;n++){const ahead=2.5+p.v*.4, d=Math.atan2(x(p.s+ahead)-p.x,ahead)-(p.base||0)-p.turn;p.gas=p.surface!=='air'&&p.v<4?.5:0;
    p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):p.surface==='air'?0:Math.max(-1,Math.min(1,2.6*d));advance(p,c,1/120);each(p);assert.equal(p.stats.falls,0,`fell at ${p.s.toFixed(1)}, ${p.x.toFixed(1)}`);}
  assert.ok(p.s>=end,`stopped at ${p.s.toFixed(1)}, ${p.x.toFixed(1)}`);return p;};
const LINES={
  avenue:[[4,0],[45,-10],[70,-10.4],[390,-10.4],[420,-12.5],[440,-9],[462,0],[617,0]],
  hall:[[4,0],[40,1],[617,1]],
};
test('You can ride it top to bottom down the avenue, or in through the window and out of the lobby',()=>{
  for(const k in LINES){let roofed=0;const p=line(start(4,0,4),LINES[k],p=>{if(c.city.roof(p.s,p.x,p.y+.6)<Infinity)roofed+=1/120;});assert.ok(k==='avenue'?roofed<3:roofed>8,`${k}: ${roofed} s inside`);assert.ok(p.v>3,k);}
});
test('The fire stairs are open from the office to the lobby',()=>{
  const f=room('stairwell')[0];line(start(76,19,7),[[76,19],[100,19.2],[110,18.6],[146,18.6],[156,18],[165,17.5]]);assert.equal(f.flights.reduce((n,o)=>n+o.n,0),52);
});
test('Every hole in a side wall lets you out to the street and in again',()=>{
  for(const [a,b,x] of PLAN.gaps)for(const k of [-1,1]){const p=start(a+1.2,x-k*1.6,5);p.turn=p.yaw=k*.6;line(p,[[a,x-k*2],[b-2,x+k*2],[b+4,x+k*2.5]]);assert.ok((p.x-x)*k>1,`still on the same side at ${p.s}`);}
});
test('Walls, floors overhead and houses hold',()=>{
  for(const [s,x] of [[66,-5],[66,19],[153,0]]){const p=start(s,x,8);if(s>100){assert.ok(c.city.roof(s,x,c.height(s,x)+.6)<Infinity);continue;}for(let i=0;i<120*4;i++)advance(p,c,1/120);assert.ok(p.stats.falls===1&&p.s<72.1,`${x} went through the wall to ${p.s}`);}
  for(let s=0;s<PLAN.finish;s+=3)for(const x of [-40,40])assert.ok(Math.abs(c.room(s,x,Math.sign(x)*10,c.height(s,0)))<=HALF,'houses at '+s);
  // A big pop under a low ceiling ends at the ceiling.
  for(const s of [78,280,340]){const p=start(s,0,7);p.crouch=1;pop(p,c);p.vy=9;for(let i=0;i<120;i++){advance(p,c,1/120);if(p.surface==='air')assert.ok(p.y+1.6<=c.city.roof(p.s,p.x,c.height(p.s,p.x)+.6)+.05,'head through the ceiling at '+p.s);}}
});
test('Every spot has a clear run-in',()=>{
  assert.equal(c.spots.length,7);
  for(const o of c.spots)for(const level of ['beginner','advanced']){const p=start(o.s,o.x,o.v,level);const end=Math.min(o.to-1.5,...c.rails.filter(f=>Math.abs(f.x-o.x)<1.4&&f.s+f.on>o.s+6).map(f=>f.s+f.on));for(let i=0;i<120*12&&p.s<end-.8&&!p.stats.falls;i++)advance(p,c,1/120);assert.ok(p.s>=end-.8,`${o.name} stops at ${p.s}`);assert.equal(p.stats.falls,0,o.name);}
});
test('A loaded pop puts you on every rail and ledge',()=>{
  const missed=[];for(const f of c.rails.filter(f=>!f.jam&&!f.jib&&f.name!=='Pipe gap 2')){let on=false;
    for(const lead of [1.7,2.1,2.5,3])for(const v of [6,8]){const p=start(f.s+f.on-4,f.x,v);let popped=false;for(let n=0;n<1500&&p.s<f.s+f.off&&!on&&!p.stats.falls;n++){if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-lead){popped=true;p.crouch=1;pop(p,c);}if(popped&&p.surface==='air'){p.yaw=1.45;p.heading=0;}advance(p,c,1/120);on=p.rail===f;}}
    if(!on)missed.push(f.name);}
  assert.deepEqual(missed,[]);
});
test('The camera stays out of walls and off the ceiling',()=>{
  for(let s=74;s<176;s+=4)for(const x of [-6,0,6]){const y=c.height(s,x);if(c.city.near(s).some(b=>b.y0<y+1.6&&s>b.s0-.3&&s<b.s1+.3&&x>b.x0-.3&&x<b.x1+.3))continue;
    const head=[x,y+1.5,s], eye=[x+1,y+6,s-7];clipBoxes(c.city,c.height,head,eye);assert.ok(!c.city.inside(eye[2],eye[0],eye[1])&&eye[1]>c.height(eye[2],eye[0]),`camera in a wall at ${s},${x}`);}
});
test('Nothing in it is steep or high enough to hurt',()=>{
  for(let x=-22;x<=22;x+=2)for(let s=5;s<PLAN.finish;s+=.5){const d=c.height(s,x)-c.height(s+.5,x);assert.ok(d<3.8,`a drop of ${d.toFixed(1)} m at ${s}, ${x}`);}
});
