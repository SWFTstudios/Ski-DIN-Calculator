import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {PLAN,RISE,TREAD,HALF,WAY,RUNUP,spotAt} from '../public/city.js';
const c=makeCourse(RUNS.foundry);
const drop=(spot,x,more={})=>{const p=Object.assign(spawn(c,spot.s,x),{going:true,own:true,level:'beginner',v:spot.v,grade:c.pitch(spot.s),...more});p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
test('The stairs have the steps they say, and the ground follows them',()=>{
  const sixteen=PLAN.stairs.find(f=>f.name==='The Sixteen');assert.deepEqual(sixteen.flights.map(f=>f.n),[8,8]);
  for(const f of PLAN.stairs){const n=f.flights.reduce((n,o)=>n+o.n,0);
    assert.ok(Math.abs(f.high-f.low-n*RISE)<1e-9,f.name);assert.ok(Math.abs(c.height(f.top,0)-c.height(f.end,0)-n*RISE)<.12,f.name+' ground');
    assert.ok(f.end-f.top>=n*TREAD-1e-9);}
});
test('Every spot has a clear run-in, and starts at the speed a standing rider comes with',()=>{
  assert.equal(c.spots.length,8);
  for(const o of c.spots){
    assert.ok(o.to-o.s>=(o.name==='Corner Five'?30:RUNUP)-.01,o.name);assert.ok(o.v>=2&&o.v<11,o.name+' '+o.v);
    for(const f of c.features)assert.ok(f.s+f.end<=o.s+8||f.s>=o.to-4,`${f.name} stands in the run-in of ${o.name}`);
    const p=drop(o,o.x), end=Math.min(o.to-1.5,...c.rails.filter(f=>f.s+f.on>o.s+8).map(f=>f.s+f.on));while(p.s<end)advance(p,c,1/120);
    assert.equal(p.stats.falls,0);assert.ok(p.v>3&&p.v<10.5,`${o.name}: ${p.v}`); // on the easier settings riders slow themselves for a rail
  }
});
test('A pop at the end of the run-in puts you on every rail, and nobody falls',()=>{
  for(const f of c.rails.filter(f=>!f.jam)){
    const o=c.spots.findLast(o=>o.to<=f.s+f.on+4), p=drop(o,f.ledge?f.x-f.w/2-.45:f.x);let popped=false,on=0;
    while(p.s<f.s+f.end+6){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-2.2){popped=true;pop(p,c);}advance(p,c,1/120);if(p.rail===f)on+=1/120;}
    assert.ok(on>.08,`${f.name} ${on}`);assert.equal(p.stats.falls,0,f.name);
    if(f.name==='Down-flat-down')assert.ok(on>1,'time to balance on the sixteen: '+on);
  }
});
test('The way round every drop is open, and the walls hold',()=>{
  for(const x of [-10,8]){const p=Object.assign(spawn(c,4,x),{going:true,own:true,level:'advanced'});for(let i=0;i<120*150&&!p.done;i++)advance(p,c,1/60);assert.ok(p.done,'from '+x);assert.equal(p.stats.falls,0);}
  for(const w of PLAN.ways){assert.ok(c.city.wall(w.s+1.5)>.25);assert.ok(c.height(w.s+1.5,WAY-1)>c.height(w.s+1.5,WAY+1)+.25);}
  for(let s=0;s<PLAN.finish;s+=3)for(const x of [-40,40])assert.ok(Math.abs(c.room(s,x,Math.sign(x)*10,c.height(s,0)))<=HALF,'houses at '+s);
});
test('Going back finds the spot you are at',()=>{
  assert.equal(spotAt(c.spots,0),null);assert.equal(spotAt(null,50),null);
  for(const o of c.spots){assert.equal(spotAt(c.spots,o.s).name,o.name);assert.equal(spotAt(c.spots,o.to+4).name,o.name);}
});
test('With no help at all, a loaded pop and skis turned across still get you on every rail',()=>{
  for(const f of c.rails.filter(f=>!f.jam)){
    const o=c.spots.findLast(o=>o.to<=f.s+f.on+4);let on=false;
    for(const lead of [1.7,2.1,2.5,3]){const p=drop(o,f.x,{level:'advanced'});let popped=false;
      for(let n=0;n<2400&&p.s<f.off+f.s&&!on;n++){if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-lead){popped=true;p.crouch=1;pop(p,c);}if(popped&&p.surface==='air'){p.yaw=1.45;p.heading=0;}advance(p,c,1/120);on=p.rail===f;}}
    assert.ok(on,f.name);
  }
});
