import test from 'node:test';
import assert from 'node:assert/strict';
import {TREMOR,tremble,tremorPose,chain,softness,through,reaches} from '../public/tremor.js';
import {spawn,advance} from '../public/freeride.js';
import {makeCourse,MOUNTAIN} from '../public/course.js';
const rider=(o={})=>({surface:'snow',board:false,foot:false,tumble:0,fix:null,v:15,s:0,x:0,edge:0,brake:0,slash:0,skid:0,soft:0,buzz:.1,impact:0,flex:.4,whipM:0,...TREMOR,...o});
const run=(p,secs,each)=>{for(let i=0;i<secs*120;i++){p.s+=p.v/120;p.impact*=Math.exp(-5/120);tremble(p,1/120);each?.(p);}return p;};
const flat=()=>({pitch:[0,0],lift:[0,0],footZ:[0,0],crouch:.4,lean:.2,arms:.4,hipX:0,nod:0});
const drawn=p=>{const q=flat();tremorPose(p,q);return q;};
const swing=(p,key,secs=1)=>{let a=9,b=-9;run(p,secs,p=>{const v=[drawn(p)].map(key)[0];a=Math.min(a,v);b=Math.max(b,v);});return b-a;};

test('a knock reaches the knees first, then the back, then the head, and is gone in a second',()=>{
  const first=k=>{for(let t=0;t<1;t+=.001)if(chain(t)[k]>.05)return t;};
  assert.ok(first('knees')<first('back')&&first('back')<first('head'));
  for(const k of ['knees','back','head'])assert.ok(Math.abs(chain(1.15)[k])<.01);
});
test('soft knees pass on far less than straight legs, or legs already folded up',()=>{
  assert.ok(softness(.45)>.95);assert.ok(softness(.06)<.05);assert.ok(softness(.98)<.3);assert.ok(through(1)<.25&&through(0)>1);
  const head=flex=>{const p=run(rider({flex}),.5);p.impact=.7;return swing(p,q=>q.nod);};
  assert.ok(head(.08)>2.5*head(.45));
  assert.ok(reaches(rider({flex:.08,supple:0})).hit>1.5*reaches(rider({flex:.45,supple:1})).hit);
});
test('hard snow, speed and skidding shake you, powder and standing still do not',()=>{
  const at=o=>run(rider(o),1).shiv;
  assert.ok(at({buzz:.3})>at({buzz:.05}));assert.ok(at({v:22})>at({v:8}));assert.ok(at({brake:1})>at({edge:.5}));
  assert.ok(at({soft:1,buzz:.3})<.15*at({buzz:.3}));assert.equal(at({v:0}),0);
  assert.ok(run(rider({brake:1}),1).judder>.5);assert.equal(run(rider({edge:1}),1).judder,0);
});
test('soft tips flap more than stiff ones, and tips more than tails',()=>{
  const end=(give,way)=>swing(run(rider({buzz:.4,give}),1),q=>q.contour[0][way]);
  assert.ok(end({nose:1.4,tail:1.4},1)>1.5*end({nose:.7,tail:.7},1));assert.ok(end({},1)>end({},0));
});
test('on snow the ends are only ever knocked up, and off a lip they ring both ways and stop',()=>{
  const p=run(rider({buzz:.4}),.5);p.impact=.8;run(p,.6,p=>{for(const [a,b] of drawn(p).contour)assert.ok(a>=0&&b>=0);});
  p.surface='air';p.popped=true;let low=0,high=0;run(p,.5,p=>{for(const [,b] of drawn(p).contour||[]){low=Math.min(low,b);high=Math.max(high,b);}});
  assert.ok(low<-.01&&high>.01);run(p,1);assert.equal(p.ringK,0);
});
test('it swings about nothing: over a second of rough snow no part drifts',()=>{
  const p=run(rider({buzz:.4,brake:.5}),1), sum={crouch:0,lean:0,nod:0};run(p,5,p=>{const q=drawn(p);for(const k in sum)sum[k]+=(q[k]-flat()[k])/600;});
  for(const k in sum)assert.ok(Math.abs(sum[k])<.002,k+' '+sum[k]);
});
test('the ride itself is the same, to the last digit, with and without it',()=>{
  const course=makeCourse(MOUNTAIN), go=wipe=>{const p=spawn(course,20);p.going=true;p.v=8;for(let i=0;i<120*12;i++){p.move=Math.sin(i/90);advance(p,course,1/120);if(wipe)Object.assign(p,TREMOR);}return [p.s,p.x,p.v,p.turn,p.yaw,p.neck,p.stats.falls];};
  assert.deepEqual(go(true),go(false));
});
