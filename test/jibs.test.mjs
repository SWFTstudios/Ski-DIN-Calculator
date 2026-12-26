// Ledges, gap rails, pole jams, tree jibs and the trees they stand in: getting on, getting off, and going from one to the next.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,JIBLINE,TRAIL,RUNS} from '../public/course.js';
import {spawn,advance,animateRide,pop,along,beside} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {gate} from '../public/jibs.js';
import {pack,open,makeInbox} from '../public/net.js';
import {featuresAhead,hazardAhead} from '../public/marks.js';
import './fixtures/load-runs.mjs';
const c=makeCourse(JIBLINE), named=(n,k='rail')=>c.features.find(f=>f.name===n&&f.kind===k);
const balance=p=>p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;
function ride(course,s,x,v,more={}){const p=Object.assign(spawn(course,s,x),{going:true,v,level:'beginner',grade:course.pitch(s),...more});p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;}
function until(p,course,done,control=balance,most=1200){for(let i=0;i<most&&!done();i++){p.move=control(p);advance(p,course,1/120,p.board);}assert.ok(done(),JSON.stringify([p.s,p.x,p.surface,p.msg,p.rail?.name]));}
// Get on a rail without a ramp: pop when you are close enough.
function hopOn(f,x,more){const p=ride(c,f.s-9,x,8,more);until(p,c,()=>p.s>f.s+f.on-3.2);pop(p,c);until(p,c,()=>p.rail===f);return p;}
const both=(name,run)=>{for(const board of [false,true])test(`${name} ${board?'on a board':'on skis'}`,()=>run(board));};
both('You hop onto a ledge from beside it, and off again to the side you hold',board=>{
  const f=named('First ledge');
  for(const from of [-1.1,1.1])for(const side of [-1,1]){
    const p=hopOn(f,f.x+from,{board});until(p,c,()=>p.s>f.s+4);
    let held=0;until(p,c,()=>held++>30,()=>side);assert.equal(p.rail,f,'holding to one side to get ready does not throw you off');
    pop(p,c);until(p,c,()=>p.surface==='snow',()=>0);
    assert.ok((p.x-f.x)*side>f.w/2,`off on the side you held: ${p.x-f.x}`);assert.equal(p.stats.falls,0);
  }
});
both('A ledge stands in your way until you pop',board=>{
  const f=named('First ledge'), p=ride(c,f.s-6,f.x,8,{board});until(p,c,()=>p.s>f.s+f.end+2);assert.equal(p.surface,'snow');
});
both('Rail to rail: hold toward the next one and pop, and you land on it',board=>{
  const a=named('Transfer left'), b=named('Transfer right'), p=ride(c,a.s-6,a.x,8,{board});
  until(p,c,()=>p.rail===a&&p.s>b.s+2);let held=0;until(p,c,()=>held++>20,()=>-1);pop(p,c);
  until(p,c,()=>p.rail===b);assert.ok(p.chain.includes('Transfer'),p.chain.join());until(p,c,()=>p.surface==='snow');assert.equal(p.stats.falls,0);
});
both('Every gap has a kicker that carries you onto the steel',board=>{
  const gaps=c.rails.filter(f=>f.gap);assert.equal(gaps.length,4);
  for(const f of gaps){const k=named(f.name+' kicker','jump'), p=ride(c,k.s-12,f.x,7.5,{board});until(p,c,()=>p.s>k.s+k.lip-.7);pop(p,c);until(p,c,()=>p.rail===f);until(p,c,()=>p.surface==='snow');assert.equal(p.stats.falls,0,f.name);}
});
both('You ride straight onto a pole jam or a leaning trunk and fly off its high end',board=>{
  for(const n of ['Pole jam','Leaning trunk']){const f=named(n), p=ride(c,f.s-8,f.x,8,{board});let high=0;until(p,c,()=>p.rail===f);until(p,c,()=>p.surface==='snow'&&p.s>f.s+f.end,p=>{high=Math.max(high,p.y-c.height(p.s,p.x));return balance(p);});assert.ok(high>.9,n+' '+high);assert.equal(p.stats.falls,0);}
});
both('Stumps are for tapping on the way over',board=>{
  for(const f of c.rails.filter(f=>f.bonk)){const p=ride(c,f.s-10,f.x,8,{board});until(p,c,()=>p.s>f.s+f.on-p.v*.27);pop(p,c);until(p,c,()=>p.tapped===f.s);assert.ok(p.vy>0);until(p,c,()=>p.surface==='snow');assert.equal(p.stats.falls,0);assert.ok(p.s>f.s+1);}
});
test('Each ski moves by itself on a rail, and leaning onto one of them counts',()=>{
  const f=named('Long ledge'), p=hopOn(f,f.x,{}), rider=makeRider({sport:'ski'});until(p,c,()=>p.s>f.s+4);
  p.tip=.6;p.tipV=0;let last=null;const put=rider.pose;rider.pose=(q,...a)=>{last=q;return put(q,...a);};
  const gap=tip=>{p.tip=tip;p.tipV=0;animateRide(p,rider,c);return last.lift[0]-last.lift[1];};
  const left=gap(-.6), level=gap(0), right=gap(.6);assert.ok(Math.abs(level)<.02,'level: '+level);assert.ok(Math.abs(left)>.03&&Math.abs(right)>.03&&left*right<0,`the ski that comes up changes with the lean: ${left}, ${right}`);
  until(p,c,()=>p.chain.includes('One ski'),p=>{p.tip=.6;p.tipV=0;return 0;});
});
test('The trees in the Jib Line stop you, and stay clear of everything you can ride',()=>{
  assert.ok(c.trees.length>200);
  for(const t of c.trees){assert.ok(Math.abs(t.x)<c.half(t.s));for(const f of c.features)assert.ok(!(t.s>f.s-14&&t.s<f.s+f.end+10&&Math.abs(t.x-f.x)<(f.width||f.w)/2+1.5),`a tree on the way to ${f.name}`);}
  const t=c.trees.find(t=>!c.around(t.s-6,t.x,5).some(o=>o!==t&&o.s<t.s)), p=ride(c,t.s-6,t.x,9,{level:'advanced'});let hit=false;
  for(let i=0;i<240&&!hit;i++){p.x=t.x;p.turn=0;advance(p,c,1/120);hit=p.down>0;}assert.ok(hit);
});
test('Flags stand on both sides of a feature and never in the way',()=>{
  for(const f of c.features){const [a,b]=gate(f);assert.ok(a[1]<-(f.width||f.w)/2&&b[1]>(f.width||f.w)/2);}
});
test('Fallen logs and stumps lie at the edge of ordinary trails, always in the same places',()=>{
  const list=makeCourse(TRAIL.tremtopsoleil).features.filter(f=>f.log);assert.ok(list.length>3);
  assert.deepEqual(makeCourse(TRAIL.tremtopsoleil).features.filter(f=>f.log).map(f=>[f.s,f.x]),list.map(f=>[f.s,f.x]));
});
test('In free roam, logs, trunks and park rails point down their own trail, and you can ride them',()=>{
  const r=makeCourse(RUNS.copproam);assert.ok(r.rails.length>100);let ridden=0, tried=0;
  for(const f of r.rails.filter((f,i)=>!f.bonk&&i%4===0)){
    tried++;const at=d=>({s:f.s+d*f.c,x:f.x+d*f.n}), p=Object.assign(spawn(r,at(-6).s,at(-6).x),{going:true,v:8,level:'beginner',base:f.way,turn:0});p.y=r.height(p.s,p.x);r.at?.(p);const off=f.way-p.base;p.turn=off;p.heading=p.yaw=off;let popped=false,on=false;
    for(let i=0;i<500&&along(f,p)<f.end+2;i++){p.move=balance(p);if(f.bare&&!f.jam&&!popped&&p.surface==='snow'&&along(f,p)>f.on-3){popped=true;pop(p,r);}advance(p,r,1/120);if(p.rail===f){on=true;assert.ok(Math.abs(beside(f,p))<f.w/2+.3);}}
    ridden+=on;
  }
  assert.ok(ridden>tried*.9,`${ridden} of ${tried}`);
});
test('A friend on a rail that points its own way is seen on that rail',()=>{
  const r=makeCourse(RUNS.copproam), f=r.rails.find(f=>f.log&&!f.bonk&&Math.abs(f.way)>.4), d=(f.on+f.off)/2, p=spawn(r,f.s+d*f.c,f.x+d*f.n);Object.assign(p,{rail:f,surface:'rail',base:f.way,v:6,y:f.steel(f.s+d)});
  const box=makeInbox();for(let i=0;i<4;i++){const a=open(pack(p,r,i/15),r);assert.ok(a);box.add(a,i/15);}
  const q=spawn(r,0,0);box.play(q,.2,r);assert.equal(q.rail,f);assert.ok(Math.abs(q.y-f.steel(f.s+d))<.05);
});
test('Every one of them is named before you reach it, and a tree on your line is called out',()=>{
  for(const f of c.features.filter(f=>!f.gap)){const [o]=featuresAhead({course:c,p:{...spawn(c,f.s-22,f.x),v:9}},9).filter(o=>Math.abs(o.x-f.x)<.01);assert.ok(o,f.name);assert.ok(o.short&&!/kicker/.test(o.name),o.name);}
  const r=makeCourse(RUNS.copproam);let n=0;const some=r.rails.slice(0,60);for(const f of some)n+=featuresAhead({course:r,p:{s:f.s-20*f.c,x:f.x-20*f.n,base:f.way,turn:0,v:9}}).some(o=>o.name===f.name);assert.ok(n>54,n+' of 60');
  const t=c.trees.find(t=>!c.around(t.s-6,t.x,5).some(o=>o!==t&&o.s<t.s)), d=hazardAhead({course:c,p:{...spawn(c,t.s-7,t.x+.4),v:9}});assert.equal(d.what,'Tree');assert.equal(d.go,1);
});
test('Walking or sliding on your side among the trees of the Jib Line, you never end up inside one',()=>{
  const t=c.trees.find(t=>!c.around(t.s-6,t.x,5).some(o=>o!==t&&o.s<t.s));
  for(const how of [{foot:true},{}]){const p=ride(c,t.s-5,t.x+.05,9,{level:'advanced',...how});let near=9;for(let i=0;i<600;i++){p.move=0;p.gas=how.foot?1:0;if(!how.foot&&p.s<t.s-3){p.x=t.x;p.turn=0;}advance(p,c,1/120);near=Math.min(near,Math.hypot(p.s-t.s,p.x-t.x));}assert.ok(near>.3,near+'');}
});
