import test from 'node:test';
import assert from 'node:assert/strict';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {PLAN,RISE,TREAD,HALF,WAY,kerb,ALLEY,spotAt} from '../public/city.js';
const c=makeCourse(RUNS.foundry);
const drop=(s,x,v,more={})=>{const p=Object.assign(spawn(c,s,x),{going:true,own:true,level:'beginner',v,grade:c.pitch(s),...more});p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
// How fast somebody comes to a place who started at the spot before it.
const pace=s=>{const o=c.spots.findLast(o=>o.s<=s)||c.spots[0];return Math.min(9.2,Math.max(5.5,o.v));};
// Where you can set off for a rail: straight in line with it, clear of whatever ends in front of it.
const before=(f,x=f.x)=>Math.max(f.s+f.on-12,...c.rails.filter(o=>o!==f&&Math.abs(o.x-x)<(o.w+f.w)/2+.45&&o.s+o.off<f.s+f.on+.5).map(o=>o.s+o.off+.25));
const steady=p=>p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;
test('The stairs have the steps they say, and the ground follows them',()=>{
  const sixteen=PLAN.stairs.find(f=>f.name==='The Sixteen');assert.deepEqual(sixteen.flights.map(f=>f.n),[8,8]);
  for(const f of PLAN.stairs){const n=f.flights.reduce((n,o)=>n+o.n,0);
    assert.ok(Math.abs(f.high-f.low-n*RISE)<1e-9,f.name);assert.ok(Math.abs(c.height(f.top,-7.7)-c.height(f.end,-7.7)-n*RISE)<.12,f.name+' ground');
    assert.ok(f.end-f.top>=n*TREAD-1e-9);}
});
test('The street is packed: a new row within 20 metres everywhere, and neighbours close enough to swap to',()=>{
  const on=c.rails.filter(f=>!f.jam);assert.ok(on.length>150,on.length+' rails');
  for(let s=20;s<PLAN.finish-86;s+=2)assert.ok(c.features.some(f=>f.kind!=='tower'&&f.s+(f.on||0)<s+20&&f.s+f.end>s),'nothing near '+s);
  const near=on.filter(f=>on.some(o=>o!==f&&Math.min(o.s+o.off,f.s+f.off)-Math.max(o.s+o.on,f.s+f.on)>2&&Math.abs(o.x-f.x)>.6&&Math.abs(o.x-f.x)<3.2));
  assert.ok(near.length>on.length*.8,`${near.length} of ${on.length} have one beside them`);
  assert.ok(c.wallrides.length>=10&&PLAN.stairs.every(f=>on.filter(o=>o.s<f.top&&o.s+o.off>f.end).length>=8));
});
test('Nothing stands inside anything else, on a crossing or in the open lane',()=>{
  const half=f=>f.kind==='rail'?f.w/2:f.wide/2, solid=c.features.filter(f=>f.kind==='rail'||f.kind==='stand'), ends=f=>f.kind==='rail'?[f.s+(f.bare?f.on:0),f.s+f.off]:[f.s,f.s+f.long];
  solid.forEach((f,i)=>{const [a,b]=ends(f);assert.ok(f.x-half(f)>ALLEY[1],f.name+' in the lane');
    for(const k of PLAN.crossings)assert.ok(b<k-3||a>k+3,f.name+' on a crossing');
    for(const o of solid.slice(i+1)){const [d,e]=ends(o);if(d<b-.2&&e>a+.2)assert.ok(Math.abs(o.x-f.x)-half(f)-half(o)>.25,`${f.name} and ${o.name}`);}
    for(const w of c.wallrides)for(let s=a;s<b;s+=.5)for(const side of [-1,1]){const [u,v]=w.see(s,f.x+side*half(f));assert.ok(!(u>-.2&&u<w.long+.2&&v>-.4&&v<w.deep+.5)||/container/.test(f.name),`${f.name} in ${w.name}`);}});
});
test('A pop puts you on every rail from straight ahead, and nobody falls',()=>{
  for(const f of c.rails){
    const s=before(f), room=f.s+f.on-s, p=drop(s,f.x,pace(s)), lip=f.ramp||PLAN.lips.some(l=>Math.abs(l.x-f.x)<.1&&l.to<f.s+f.on&&l.to>f.s-1);let popped=!!(f.ramp||f.jam),on=0;
    for(let i=0;i<1000&&p.s<f.s+f.off+3;i++){p.move=steady(p);if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-Math.min(room-.05,2.2)){popped=true;pop(p,c);}advance(p,c,1/120);if(p.rail===f)on+=1/120;else if(on)break;}
    assert.ok(on>.15,`${f.name} at ${f.s.toFixed()}: ${on.toFixed(2)} ${p.msg} ${lip}`);assert.equal(p.stats.falls,0,f.name+' '+p.msg);
    if(f.name==='Down-flat-down')assert.ok(on>1,'time to balance on the sixteen: '+on);
  }
});
test('With no help at all, a loaded pop with the skis across still gets you onto the stairs',()=>{
  for(const f of c.rails.filter(f=>PLAN.stairs.some(o=>f.s<o.top&&f.s+f.off>o.end))){
    let on=false;for(const lead of [1.7,2.1,2.5,3]){const s=before(f), p=drop(s,f.x,pace(s),{level:'advanced'});let popped=false;
      for(let n=0;n<2400&&p.s<f.off+f.s&&!on;n++){if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-lead){popped=true;p.crouch=1;pop(p,c);}if(popped&&p.surface==='air'){p.yaw=1.45;p.heading=0;}advance(p,c,1/120);on=p.rail===f;}}
    assert.ok(on,f.name);
  }
});
test('With no help, a pop that comes a metre early or late still gets you onto the bars in the street',()=>{
  let tries=0,crash=0,on=0;for(const f of c.rails.filter((f,i)=>i%4===0&&!PLAN.stairs.some(o=>f.s<o.top&&f.s+f.off>o.end)))for(const [lead,off] of [[1.2,.1],[2,-.15],[3,.1]]){
    const s=before(f), p=drop(s,f.x+off,pace(s),{level:'advanced'});let popped=!!f.ramp,got=false;tries++;
    for(let i=0;i<600&&p.s<f.s+f.off&&!got;i++){if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-Math.min(lead,f.s+f.on-s-.05)){popped=true;p.crouch=.5;pop(p,c);}advance(p,c,1/120);got=p.rail===f;}
    if(got)on++;if(p.stats.falls)crash++;}
  assert.ok(on>tries*.85,`${on} of ${tries} got on`);assert.ok(crash<tries*.05,`${crash} of ${tries} crashed`);
});
test('Every wall can be ridden, by popping at its foot',()=>{
  for(const w of c.wallrides){
    let best=0, falls=9;for(const part of [.35,.5,.65])for(const turn of [.12,.3]){const [s1,x1]=w.put(w.long*part,0), t=turn*w.side, s=s1-5, p=drop(s,x1-5*Math.tan(t),7.5,{turn:t,yaw:t});let popped=false,top=0;
      for(let i=0;i<360;i++){if(!popped&&(p.onWall||w.see(p.s,p.x)[1]>.15)){popped=true;pop(p,c);}advance(p,c,1/120);if(p.onWall===w)top=Math.max(top,w.at(p.wallU).y);}
      if(top>best){best=top;falls=p.stats.falls;}}
    assert.ok(best>1.1,`${w.name} ${best}`);assert.equal(falls,0,w.name);
  }
});
test('The lane down the side is open from top to bottom, and the houses hold',()=>{
  const p=drop(17,-9.6,4,{level:'advanced'});for(let i=0;i<120*150&&!p.done;i++)advance(p,c,1/60);assert.ok(p.done);assert.equal(p.stats.falls,0);
  for(const w of PLAN.ways){assert.ok(c.city.wall(w.s+1.5)>.25);assert.ok(c.height(w.s+1.5,WAY-1)>c.height(w.s+1.5,WAY+.6)+.2);}
  for(let s=0;s<PLAN.finish;s+=3)for(const x of [-40,40])assert.ok(Math.abs(c.room(s,x,Math.sign(x)*10,c.height(s,0)))<=kerb(s,Math.sign(x)),'barrier at '+s);
});
test('Spots: each has a clear metre to set off from, and going back finds the one you are at',()=>{
  assert.ok(c.spots.length>=8);assert.equal(spotAt(c.spots,0),null);assert.equal(spotAt(null,50),null);
  for(const o of c.spots){assert.ok(o.v>=2&&o.v<10.5,o.name+' '+o.v);assert.equal(spotAt(c.spots,o.s).name,o.name);
    for(const f of c.rails)assert.ok(o.s<f.s+f.on-3||o.s>f.s+f.off||Math.abs(o.x-f.x)>f.w/2+.35,`${o.name} sets off into ${f.name}`);}
});
test('You drop in from the tower without falling off it',()=>{
  const p=Object.assign(spawn(c,4,0),{own:true,level:'beginner'});assert.ok(c.height(4,0)>c.height(4,9)+1.8);p.gas=1;for(let i=0;i<60*12&&p.s<20;i++)advance(p,c,1/60);assert.ok(p.s>=20&&p.v>5,'at '+p.s+' with '+p.v);assert.equal(p.stats.falls,0);
});
