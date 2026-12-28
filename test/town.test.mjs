import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {PLAN,HALF} from '../public/town.js';
import {clipBoxes,makeClip} from '../public/rooms.js';
const c=makeCourse(RUNS.hollow), room=k=>PLAN.rooms.filter(r=>r.kind===k);
const start=(s,x,v=6,level='advanced')=>Object.assign(spawn(c,s,x),{going:true,own:true,level,v});
// Somebody who looks a little way ahead along a line, pushes when it is slow, and lets a rail go by itself.
const line=(p,way,each=()=>{})=>{const end=way.at(-1)[0], x=s=>{let i=1;while(i<way.length-1&&s>way[i][0])i++;const [a,b]=[way[i-1],way[i]];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])));};
  for(let n=0;n<120*120&&p.s<end;n++){const ahead=2.5+p.v*.4, d=Math.atan2(x(p.s+ahead)-p.x,ahead)-(p.base||0)-p.turn;p.gas=p.surface!=='air'&&p.v<4?.5:0;
    p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):p.surface==='air'?0:Math.max(-1,Math.min(1,2.6*d));advance(p,c,1/120);each(p);assert.equal(p.stats.falls,0,`fell at ${p.s.toFixed(1)}, ${p.x.toFixed(1)}`);}
  assert.ok(p.s>=end,`stopped at ${p.s.toFixed(1)}, ${p.x.toFixed(1)}`);return p;};
// Ways down, as [metres on, metres to the left]. Each keeps to one kind of place in every row of houses, and changes over at the streets across.
const [A,B,C,D]=PLAN.rowsAt, WAYS={
  'the streets':[[4,-3],[A[0]-4,-10.4],[A[1],-10.6],[B[0]-2,2.4],[B[1],2.6],[C[0]-2,-.4],[C[1],-.5],[D[0]-2,1],[D[1],1],[540,3]],
  'the lodge, the hotel and the cocoa works':[[4,-3],[A[0]-4,1],[A[0]+14,5.2],[A[1],5.4],[B[0]-2,2.6],[B[1],2.6],[C[0]-4,14],[C[0]+12,15.2],[C[1]-8,15],[D[0]+2,17],[D[1],18],[540,17]],
  'the cable house':[[4,-20],[A[0]-4,-34.2],[A[1],-34.2],[B[0],-36],[B[0]+18,-36],[B[0]+40,-39],[B[1],-36],[C[0]-2,-24],[C[1],-23],[D[0],-32],[D[1],-31.4],[540,-33]],
  'the steps and the pools':[[4,6],[A[0]-4,19],[A[0]+14,20.8],[A[1],19],[B[0],23],[B[1],23],[C[0]-2,31],[C[0]+14,33],[C[1],28.6],[D[0],30],[D[1],30],[540,30]],
  'the roofs and the pools':[[4,20],[A[0]-4,42],[A[0]+34,42],[A[1],41.5],[B[0],40.5],[B[1],41],[C[0]-2,34],[C[1],34],[D[0],36],[D[1],36.6],[540,34]],
  'the hidden roofs and the stream':[[4,-20],[A[0]-4,-34.2],[B[0],-24],[B[1],-24.5],[C[0]-2,-37],[C[0]+17,-37.6],[C[0]+54,-38],[C[1],-26],[D[0],-15.4],[D[0]+16,-15.6],[D[1],-14],[540,-10]]
};
test('There is no set way: six ways down, and you change over at every street across',()=>{
  for(const k in WAYS){let roofed=0;const p=line(start(...WAYS[k][0],4),WAYS[k],p=>{if(c.city.roof(p.s,p.x,p.y+.6)<Infinity)roofed+=1/120;});assert.ok(!/lodge|cable/.test(k)||roofed>6,`${k}: ${roofed} s inside`);assert.ok(p.v>3,k);}
});
test('Every side door of a hall lets you out to the street and in again',()=>{
  assert.ok(PLAN.gaps.length>=6);
  for(const [a,b,x] of PLAN.gaps)for(const k of [-1,1]){const p=start(a+1.2,x-k*1.6,5);p.turn=p.yaw=k*.6;line(p,[[a,x-k*2],[b-2,x+k*2],[b+3,x+k*2.3]]);assert.ok((p.x-x)*k>1,`still on the same side at ${p.s}`);}
});
test('Ceilings are high: at least 4.2 metres over your skis everywhere inside',()=>{
  for(const h of PLAN.halls)for(let s=h.s0+1;s<h.s1-1;s+=.5)for(let x=h.x0+1;x<h.x1-1;x+=1){const up=c.city.roof(s,x,c.height(s,x)+.6)-c.height(s,x);assert.ok(up>4.2,`${h.kind}: ${up.toFixed(1)} m at ${s}, ${x}`);}
});
test('Every spot has a clear run-in',()=>{
  assert.ok(c.spots.length>20);
  for(const o of c.spots)for(const level of ['beginner','advanced']){const p=start(o.s,o.x,o.v,level);const end=Math.min(o.to-1.5,...c.rails.filter(f=>Math.abs(f.x-o.x)<1.4&&f.s+f.on>o.s+6).map(f=>f.s+f.on));for(let i=0;i<120*12&&p.s<end-.8&&!p.stats.falls;i++)advance(p,c,1/120);assert.ok(p.s>=end-.8,`${o.name} stops at ${p.s}`);assert.equal(p.stats.falls,0,o.name);}
});
test('A loaded pop puts you on every rail, ledge, bench and sill',()=>{
  const missed=[];for(const f of c.rails.filter(f=>!f.jam&&!f.jib&&!/ 2$/.test(f.name))){let on=false;
    for(const lead of [1.7,2.1,2.5,3])for(const v of [6,8]){const p=start(f.s+f.on-4,f.x,v);let popped=false;for(let n=0;n<1500&&p.s<f.s+f.off&&!on&&!p.stats.falls;n++){if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-lead){popped=true;p.crouch=1;pop(p,c);}if(popped&&p.surface==='air'){p.yaw=1.45;p.heading=0;}advance(p,c,1/120);on=p.rail===f;}}
    if(!on)missed.push(`${f.name} ${f.s|0}`);}
  assert.deepEqual(missed,[]);
});
test('Balconies, awnings, window sills, wood piles and every other high thing take you even without a pop',()=>{
  const missed=[], looks=['cabs','porch','bus','shelter'], high=c.rails.filter(f=>looks.includes(f.look)||f.bank||/handrail/.test(f.name));assert.ok(high.filter(f=>f.bank?.h>1.9).length>=8);
  for(const f of high)for(const level of ['beginner','advanced']){
    const p=start(Math.max(2,f.s+f.on-(f.bank?.run||f.ramp||4.6)-3),f.x+.1,8,level);let far=0;for(let n=0;n<1200&&p.s<f.s+f.off&&!p.stats.falls;n++){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);if(p.rail===f)far+=p.v/120;}
    if(far<(f.off-f.on)*.35||p.stats.falls)missed.push(`${f.name} ${f.s|0} ${level} ${far.toFixed(1)} ${p.stats.falls?p.msg:''}`);}
  assert.deepEqual(missed,[]);
});
test('Nothing stands in anything else',()=>{
  const from=f=>f.s+f.on-Math.max(f.bank?f.bank.run+1:f.ramp||0,.6), bad=[];
  for(const f of c.rails)for(const b of PLAN.solids){const w=f.w/2;if(b.what==='Roof edge'||f.s+f.off<b.s0||from(f)>b.s1||f.x+w<=b.x0+.03||f.x-w>=b.x1-.03)continue;const s=Math.max(f.s+f.on,Math.min(f.s+f.off,(b.s0+b.s1)/2));if(b.y0<f.steel(s)+2)bad.push(`${f.name} ${f.s|0} in ${b.what}`);}
  assert.deepEqual([...new Set(bad)],[]);
});
test('The camera stays out of walls and off the ceiling',()=>{
  for(const h of PLAN.halls)for(let s=h.s0+3;s<h.s1-2;s+=5)for(const u of [-.5,0,.5]){const x=(h.x0+h.x1)/2+u*(h.x1-h.x0)*.5, y=c.height(s,x);if(c.city.near(s).some(b=>b.y0<y+1.6&&s>b.s0-.3&&s<b.s1+.3&&x>b.x0-.3&&x<b.x1+.3))continue;
    const head=[x,y+1.5,s], eye=[x+1,y+6,s-7];clipBoxes(c.city,c.height,head,eye);const hit=c.city.inside(eye[2],eye[0],eye[1]);assert.ok((!hit||hit.look==='post')&&eye[1]>c.height(eye[2],eye[0]),`camera in a wall at ${s},${x}`);}
});
test('No drop is high enough to hurt',()=>{
  for(let x=-50;x<=50;x+=2)for(let s=5;s<PLAN.finish;s+=.5){const d=c.height(s,x)-c.height(s+.5,x);assert.ok(d<2.6,`a drop of ${d.toFixed(1)} m at ${s}, ${x}`);}
});
test('It moves smoothly down every street and through every hall',()=>{
  for(const x of [-37,-14,3,15,28,43]){const clip=makeClip();let last=null;for(let s=14;s<PLAN.finish-2;s+=8/60){const y=c.height(s,x);if(c.city.block(s,x,y)){clip.reset();last=null;continue;}
    const head=[x,y+1.4,s], eye=[x,y+2.7,s-6.6];clip.step(c.city,c.height,head,eye,[0,0,8],1/60);const r=eye.map((v,i)=>v-head[i]);if(last)assert.ok(Math.hypot(r[0]-last[0],r[2]-last[2])<.75,`jumps at ${s.toFixed(1)}, ${x}`);last=r;}}
});
test('The camera leans with the ground under you, not with stairs beside it',()=>{
  for(const x of [-37,-23,-14,-2,3,15,31,43])for(let s=4;s<PLAN.finish-1;s+=.1){const d=Math.abs(c.pitch(s+.1,x)-c.pitch(s,x));assert.ok(d<.05,`jolt of ${d.toFixed(3)} at ${s.toFixed(1)}, ${x}`);}
});
test('A pop puts you on the low sills, and sill by sill you get up to the mouldings',()=>{
  const steer=p=>{p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}, jump=p=>{p.crouch=1;pop(p,c);};
  const low=c.edges.filter(e=>e.name==='Window sill'&&e.steel(e.s)-c.height(e.s-.3,e.x-e.back*.45)<.8);assert.ok(low.length>30,`${low.length} low sills`);
  for(const level of ['beginner','advanced']){let on=0, fell=0;for(const f of low){const p=start(Math.max(1,f.s-4),f.x-f.back*.3,6,level);let popped=false, was=false;
    for(let n=0;n<700&&p.s<f.s+f.off+4&&!p.stats.falls;n++){if(!popped&&p.surface==='snow'&&p.s>f.s-1.7){popped=true;jump(p);}steer(p);was||=p.rail===f;}on+=was;fell+=p.stats.falls;}
    assert.ok(on/low.length>.8,`${level}: on ${on} of ${low.length}`);assert.ok(fell/low.length<.1,`${level}: ${fell} falls`);}
  // Lined up with the sills at an easy speed, every moulding is within reach. A second piece of the same moulding is reached along the first.
  const belts=c.edges.filter(e=>e.name==='Stone moulding'), missed=[];let tried=0;
  for(const b of belts){const f=c.edges.filter(e=>Math.abs(e.x-b.x)<.05&&e.s<b.s&&b.s-e.s<14).sort((a,b)=>a.s-b.s)[0];if(!f||f.steel(f.s)-c.height(f.s,f.x-f.back*.6)>.8)continue;tried++;const p=start(Math.max(1,f.s-4),f.x-f.back*.05,8);let popped=false, on=false;
    for(let n=0;n<1500&&p.s<b.s+b.off&&!on&&!p.stats.falls;n++){if(p.surface==='snow'&&!popped&&p.s>f.s-1.6){popped=true;jump(p);}if(p.rail&&p.rail!==b&&p.s>p.rail.s+p.rail.off-1)jump(p);steer(p);on=p.rail===b;}if(!on)missed.push(`${b.s|0}, ${b.x.toFixed(1)}`);}
  assert.ok(tried>=8);assert.deepEqual(missed,[]);
  for(const e of c.edges.filter(e=>/sill|moulding/.test(e.name)))for(const d of [0,e.off])assert.ok(e.steel(e.s+d)>c.height(e.s+d,e.x-e.back*.6)+.1,`${e.name} under the snow at ${e.s+d|0}, ${e.x}`);
});
