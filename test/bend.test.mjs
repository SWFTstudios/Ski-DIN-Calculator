import test from 'node:test';
import assert from 'node:assert/strict';
import * as BEND from '../public/bend.js';
import {HILLS,MOST,PIECES,item,encode,decode,ownRun,reach,clash,nearest,used,placesOf} from '../public/parks.js';
import {makeCourse} from '../public/course.js';
import {speeds} from '../public/parkfit.js';
import {check,cost,suggest} from '../public/parkcrew.js';
import {spawn,advance} from '../public/freeride.js';
const own=(items,hill='a')=>makeCourse(ownRun(encode({hill,items}))), rail=(bend,s=120,x=0,size=0)=>({...item('1',s,x,size),bend:BEND.settle(bend)});
let seed=7;const roll=()=>(seed=(seed*16807)%2147483647)/2147483647;
const wild=()=>BEND.settle(Array.from({length:1+Math.floor(roll()*9)},()=>[roll()*10,roll()*4,roll()*90-45]));
test('any shape you can pull a rail into can be built, and settles once',()=>{
  for(let i=0;i<3000;i++){
    const b=wild();assert.ok(BEND.same(BEND.settle(b),b));assert.ok(b.length&&b.length<=BEND.BENDS);assert.ok(b.reduce((n,p)=>n+p[0],0)<=BEND.LONGEST);
    for(const p of b)assert.deepEqual(BEND.unpack(BEND.pack(p)),p);
  }
});
test('a link brings back every bend',()=>{
  for(let i=0;i<60;i++){const park={hill:'a',items:[rail(wild(),120,0,i%4)]};if(clash(park,park.items[0]))continue;assert.deepEqual(decode(encode(park)),park);}
  const both={hill:'d',items:[rail([[4,.4,0],[3,.8,10]],60,-4),item('K',100,3),rail([[5,.6,-10]],130,2,3)]};assert.deepEqual(decode(encode(both)),both);
});
test('a tampered bend is no park',()=>{
  const run=encode({hill:'a',items:[rail([[4,.4,0]])]});assert.ok(decode(run));
  for(const bad of [run.slice(0,-5),run+'2ZZZZ',run.slice(0,5)+run.slice(-5),run+run.slice(-5).repeat(9),run.replace(/2....$/,'20FFF'),encode({hill:'a',items:[{...rail([[4,.4,0]]),bend:[[1,3,0]]}]})])assert.equal(decode(bad),null,bad);
});
test('pulling the end of a section puts it under your finger, and the rest follows',()=>{
  const b=BEND.settle([[5,.4,0],[5,.4,0],[5,.4,0]]), was=BEND.joints(b), to=BEND.pull(b,1,1,1), now=BEND.joints(to);
  assert.ok(Math.abs(now[1].d-was[1].d-1)<.3&&Math.abs(now[1].x-1)<.35,JSON.stringify(now));assert.ok(now[2].x>now[1].x);assert.deepEqual(to[0],b[0]);
  assert.ok(BEND.press(b,0,'turn',1)[0][2]>0,'left is plus');assert.equal(BEND.more(b,0).length,4);assert.equal(BEND.fewer(b,0).length,2);assert.equal(BEND.fewer([[4,.4,0]],0).length,1);
});
test('sections count towards what a park holds',()=>{
  const park={hill:'a',items:[rail([[3,.4,0],[3,.4,0]]),item('d',200,0)]};assert.equal(used(park),4);assert.equal(placesOf(park.items[0]),3);
  assert.ok(used({hill:'a',items:Array.from({length:MOST/4},()=>item('1',99,0))})>=MOST);
});
// The ramp meets the steel flush, and its snow ends 1.1 m further on.
test('the steel stays above the snow and inside its outline, and the crew can price it',()=>{
  for(let i=0;i<80;i++){
    const o=nearest({hill:'b',items:[]},rail(wild(),200,0,i%4));if(!o)continue;const c=own([o],'b'), r=c.rails[0], out=reach(o);
    for(let d=r.on+1.5;d<=r.off;d+=.5){const x=r.x+(r.side?.(d)||0), s=r.s+d;assert.ok(c.railY(r,s)>c.height(s,x)+.05,`${JSON.stringify(o.bend)} ${d}`);assert.ok(Math.abs(x-o.x)<=out.half&&s<=o.s+out.long+.01);}
    const p=cost(o);assert.ok(p.snow>0&&p.hours>0);
  }
});
test('a rider goes on at the start and rides a bent rail to its end',()=>{
  const shapes=[BEND.FIRST,[[5,.4,0],[4,.4,20],[4,.4,-20]],[[4,.4,0],[3,1.1,0],[4,1.1,0],[4,.4,0]],[[8,.6,25]]];
  for(const b of shapes)for(const size of [0,1,2,3]){
    const o=rail(b,160,0,size), c=own([o]), f=c.rails[0], p=Object.assign(spawn(c,130,0),{going:true,own:true,level:'beginner'});p.v=speeds(c)(130);p.grade=c.pitch(p.s);p.vy=p.v*p.grade;let far=0;
    for(let n=0;n<1600&&p.s<f.s+f.off+4;n++){if(p.rail){far=p.s-f.s-f.on;p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));}else p.move=0;advance(p,c,1/120);if(p.stats.falls)break;}
    assert.ok(far>(f.off-f.on)*.9,`${JSON.stringify(b)} as ${size}: ${far.toFixed(1)} of ${f.off-f.on}, ${p.stats.falls} falls`);
  }
});
test('the ten newer street shapes stand on every hill, each with its own look',()=>{
  const looks=new Set();for(const id of ['3','4'])PIECES.find(p=>p.id===id).sizes.forEach((name,z)=>{for(const hill in HILLS){const o=nearest({hill,items:[]},item(id,100,0,z));assert.ok(o,name);const c=own([o],hill);if(c.features[0].look)looks.add(c.features[0].look);assert.ok(c.rails.length);}});
  assert.ok(looks.size>=8,[...looks].join());
});
test('the city street has a crowd, but not where a wall ride stands',()=>{
  const wall=nearest({hill:'d',items:[]},item('Y',120,11,0)), dress=ownRun(encode({hill:'d',items:[wall]})).decor.dress;assert.ok(dress.people.length>300);
  assert.equal(dress.people.filter(p=>p.x>0&&p.up<2&&p.s>wall.s+1&&p.s<wall.s+6).length,0);assert.equal(ownRun(encode({hill:'a',items:[]})).decor.dress,undefined);
});
