import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {PLAN,HALF,WALL,WEST,EAST,BACK} from '../public/newyork.js';
import {clipBoxes,makeClip} from '../public/rooms.js';
import {edgesOf} from '../public/edges.js';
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
  stoops:[[4,4],[50,29],[72,30.4],[180,30.6],[380,31.2],[410,31],[460,30],[617,30]],
  subway:[[4,-4],[40,-12],[66,-43],[72,-43],[150,-37.5],[186,-41],[214,-43.5],[224,-45],[370,-46],[400,-43],[566,-42.8],[580,-41],[617,-40]],
  roofs:[[4,4],[52,28],[70,44],[84,51],[190,58],[212,61],[232,61],[250,58],[300,50],[310,50],[340,45.6],[370,45.6],[400,48],[440,40],[617,38]],
};
test('There are five ways down: the avenue, the tower, Stoop Street, the subway and the roofs',()=>{
  for(const k in LINES){let roofed=0;const p=line(start(4,0,4),LINES[k],p=>{if(c.city.roof(p.s,p.x,p.y+.6)<Infinity)roofed+=1/120;});assert.ok(k==='hall'||k==='subway'?roofed>8:roofed<7,`${k}: ${roofed} s inside`);assert.ok(p.v>3,k);}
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
  assert.equal(c.spots.length,13);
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
  for(let x=-66;x<=66;x+=2)for(let s=5;s<PLAN.finish;s+=.5){const d=c.height(s,x)-c.height(s+.5,x);assert.ok(d<3.8,`a drop of ${d.toFixed(1)} m at ${s}, ${x}`);}
});
test('Cars, porches, buses, bus stops and handrails take you even without a pop',()=>{
  const missed=[], looks=['cabs','porch','bus','shelter','train'];for(const f of c.rails.filter(f=>looks.includes(f.look)||/handrail/.test(f.name)))for(const level of ['beginner','advanced']){
    const p=start(Math.max(2,f.s+f.on-(f.bank?.run||f.ramp||4.6)-3),f.x+.1,8,level);let far=0;for(let n=0;n<1200&&p.s<f.s+f.off&&!p.stats.falls;n++){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);if(p.rail===f)far+=p.v/120;}
    if(far<(f.off-f.on)*.35||p.stats.falls)missed.push(`${f.name} ${f.s|0} ${level} ${far.toFixed(1)}`);}
  assert.deepEqual(missed,[]);
});
test('The roofs are well above Stoop Street, and the platform well below it',()=>{
  const r=room('roofs')[0], p=room('station')[0].platform;
  assert.ok(c.height(PLAN.towers.find(t=>t.kind==='roofs').s1-4,50)-c.height(PLAN.towers.find(t=>t.kind==='roofs').s1-4,30)>4);assert.ok(c.height(p[0]+10,30)-c.height(p[0]+10,-44)>1.8);assert.ok(r.features.length>8);
});
test('Every edge with sky over it is something to slide',()=>{
  // Any made box counts, wherever it stands: a sill as deep as a ski is wide does, a covered or nameless one does not.
  const box=(o={})=>({s0:10,s1:15,x0:3,x1:3.42,y0:.3,y1:.46,look:'sill',what:'Window sill',...o}), n=(...b)=>edgesOf(b,()=>0).map(e=>e.name);
  assert.deepEqual(n(box()),['Window sill']);assert.deepEqual(n(box({edge:'Flower box'})),['Flower box']);assert.deepEqual(n(box({edge:false})),[]);assert.deepEqual(n(box({y0:8,y1:8.2})),[]);
  const names=new Set(c.edges.map(e=>e.name));for(const k of ['Window sill','Stone moulding','Snow wall'])assert.ok(names.has(k),k);
  assert.ok(c.edges.filter(e=>e.name==='Window sill').length>100);assert.ok(c.features.filter(f=>/stair ledge|terrace wall/i.test(f.name)).length>=12,'ledges beside the stairs');
});
test('A pop from the snow puts you on the low sills, on any level',()=>{
  const low=c.edges.filter(e=>e.name==='Window sill'&&e.steel(e.s)-c.height(e.s-.3,e.x-e.back*.45)<.8);
  for(const level of ['beginner','advanced']){let on=0, fell=0;for(const f of low){const p=start(Math.max(1,f.s-4),f.x-f.back*.3,6,level);let popped=false, was=false;
    for(let n=0;n<700&&p.s<f.s+f.off+4&&!p.stats.falls;n++){if(!popped&&p.surface==='snow'&&p.s>f.s-1.7){popped=true;p.crouch=1;pop(p,c);}p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);was||=p.rail===f;}on+=was;fell+=p.stats.falls;}
    assert.ok(on/low.length>.88,`${level}: on ${on} of ${low.length}`);assert.ok(fell/low.length<.1,`${level}: ${fell} falls`);}
});
test('Sill by sill you get up to the high mouldings',()=>{
  const belts=c.edges.filter(e=>e.name==='Stone moulding');let up=0;
  for(const b of belts){const f=c.edges.filter(e=>Math.abs(e.x-b.x)<.05&&e.s<b.s&&b.s-e.s<14).sort((a,b)=>a.s-b.s)[0];if(!f)continue;const p=start(Math.max(1,f.s-4),f.x-f.back*.35,6);let popped=false, on=false;
    for(let n=0;n<1500&&p.s<b.s+b.off&&!on&&!p.stats.falls;n++){if(p.surface==='snow'&&!popped&&p.s>f.s-1.6){popped=true;p.crouch=1;pop(p,c);}if(p.rail&&p.rail!==b&&p.s>p.rail.s+p.rail.off-1){p.crouch=1;pop(p,c);}p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);on=p.rail===b;}up+=on;}
  assert.ok(up>=belts.length*.6,`${up} of ${belts.length}`);
});
test('There is room over your head indoors',()=>{
  for(const r of PLAN.rooms)for(const l of r.lanes)for(let s=l.s0+.5;s<l.s1;s+=1.5)for(let x=l.x0+1;x<l.x1-.9;x+=1.5){const y=c.height(s,x);assert.ok(c.city.roof(s,x,y+.6)-y>3.4,`${r.kind} at ${s}, ${x}`);}
});
test('The camera leans with the street you are on, not with stairs beside it',()=>{
  for(const x of [-46,-14,-3,3,30,50])for(let s=4;s<PLAN.finish-1;s+=.1){const d=Math.abs(c.pitch(s+.1,x)-c.pitch(s,x));assert.ok(d<.03,`jolt of ${d.toFixed(3)} at ${s.toFixed(1)}, ${x}`);}
  assert.ok(Math.abs(c.pitch(99,-14)-c.pitch(103,-14))<.05,'the hall stairs tilt the avenue');
});
test('It moves smoothly round walls and never into them',()=>{
  for(const [x,s0,s1] of [[-14,74,180],[19,74,165],[-1,74,170],[66,76,100]]){const clip=makeClip();let last=null;for(let s=s0;s<s1;s+=8/60){const y=c.height(s,x), head=[x,y+1.4,s], eye=[x,y+2.7,s-6.6];clip.step(c.city,c.height,head,eye,[0,0,8],1/60);const r=eye.map((v,i)=>v-head[i]);if(last)assert.ok(Math.hypot(r[0]-last[0],r[2]-last[2])<.75,`jumps at ${s.toFixed(1)}, ${x}`);last=r;}}
});
