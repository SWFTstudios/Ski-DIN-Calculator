// On foot in a city: steps land on stairs, boots stay put, rails are vaulted or climbed and never walked through, and you always end up where you were heading.
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,animateRide,hop} from '../public/freeride.js';
import {onFoot,treadAt,strides,VAULT,CLIMB,UP} from '../public/onfoot.js';
import {makeCourse,plainSlope,RUNS} from '../public/course.js';
import {PLAN} from '../public/city.js';
import {makeRider} from '../public/rider.js';
const DT=1/60, H=1.75, L=Math.PI/2, city=makeCourse(RUNS.foundry);
const bar=(h,w=.07)=>plainSlope(0,[{kind:'rail',name:'bar',s:59.4,x:0,w,h,bare:true,street:true,parts:[['down',9]],...(w>.4?{box:true,solid:true,ledge:true}:{})}]);
const walker=(c,s,x,way=0,o={})=>Object.assign(spawn(c,s,x),{level:'advanced',own:true,foot:true,surface:'foot',kit:{s,x,turn:0,heading:0},turn:way,yaw:way,view:way,gas:1},o);
const go=(p,c,t,each)=>{for(let i=0;i<t/DT;i++){advance(p,c,DT,p.board,!p.board);each?.(i*DT);}};
// Where the boots are in the world, from the pose, and how high over what is under them.
const boots=(p,c)=>{const a=p.yaw+p.base;return onFoot(p,c,H).feet.map(f=>{const [x,y,z]=f.map(v=>v*H);return {s:p.s+z*Math.cos(a)-x*Math.sin(a),x:p.x+z*Math.sin(a)+x*Math.cos(a),y:p.y+y+.042,tip:f[3]};});};

test('A step gets longer with speed, and a runner leaves the ground',()=>{
  const slow=strides(1.4), quick=strides(2.4), run=strides(5);
  assert.ok(slow.step>.68&&slow.step<.78);assert.ok(quick.step>slow.step&&run.step>quick.step*1.5);assert.ok(slow.share>.55&&run.share<.35);
});
for(const [name,way,jog] of [['down',0,false],['up',Math.PI,false],['down at a run',0,true],['up at a run',Math.PI,true]])test(`Going ${name} the stairs, every boot stands on a tread`,()=>{
  const f=PLAN.stairs.find(q=>q.name==='Library Ten').flights[0], end=f.s+f.n*city.city.tread, p=walker(city,way?end+3:f.s-3,0,way,{jog});let on=0, slid=0;const was=[null,null];
  go(p,city,9,()=>{
    if(p.s<f.s+.5||p.s>end-.5)return;
    boots(p,city).forEach((b,i)=>{
      if(Math.abs(b.tip)>.04){was[i]=null;return;}const t=treadAt(city,b.s,b.x);if(!t||Math.abs(b.y-t.y)>.02){was[i]=null;return;}
      on++;assert.ok(Math.abs(b.s-t.s)<.09,'off the middle of its tread by '+(b.s-t.s).toFixed(2));
      if(was[i])slid=Math.max(slid,Math.abs(b.s-was[i]));was[i]=b.s;
    });
  });
  assert.ok(on>10,'boots flat on treads: '+on);assert.ok(slid<.02,'a standing boot slides '+slid.toFixed(3));assert.ok(way?p.s<f.s:p.s>end,'and got to the other end');
  assert.ok(Math.abs(p.turn-way)<.01&&Math.abs(p.x)<.05,'straight on');
});
for(const haul of [false,true])for(const [name,h,w,jog,act] of [['Running at a handrail is a vault',.9,.07,true,VAULT],['Walking into a handrail climbs over it',.9,.07,false,CLIMB],['Walking into a chest-high wall climbs up it',1.2,3,false,UP]])test(name+(haul?', skis on the shoulder too':''),()=>{
  const c=bar(h,w), p=walker(c,64,-3.2,L,{jog,haul}), r=makeRider({sport:'ski'});let seen=0, was=null, closest=9, high=0;
  go(p,c,act===CLIMB?5:4.2,t=>{
    if(p.act)seen=p.act;animateRide(p,r,c);r.root.updateMatrixWorld(true);const j=r.joints(), at=[j.neck,j.hip,...j.knees,...j.feet,...j.hands].map(v=>v.clone().applyMatrix4(r.body.matrixWorld));
    assert.ok(at.every(v=>Number.isFinite(v.x+v.y+v.z)));
    if(was)at.forEach((v,i)=>{const sp=v.distanceTo(was[i])/DT;assert.ok(sp<17,`joint ${i} snaps at ${sp.toFixed(1)} m/s, ${t.toFixed(2)} s`);});was=at;
    if(p.act===act){const hand=j.hands[p.actHand>0?0:1].clone().applyMatrix4(r.body.matrixWorld);closest=Math.min(closest,Math.abs(hand.y-p.actY));high=Math.max(high,at[1].y);}
    if(w<.4)for(const b of boots(p,c))if(Math.abs(b.x)<.05)assert.ok(b.y>h-.03,'a boot goes through the rail at '+b.y.toFixed(2)); // never through the steel
  });
  assert.equal(seen,act);assert.ok(closest<.06,'the hand takes hold, '+closest.toFixed(2));assert.ok(p.x>(w>1?-1.2:.4),'and over, x '+p.x.toFixed(2));assert.ok(Math.abs(p.s-64)<.05&&Math.abs(p.turn-L)<.01,'straight on');assert.ok(high>.93,'hips '+high);
});
test('Along a rail you just walk, and a flat bar is stepped over',()=>{
  const c=bar(.9), p=walker(c,60,-.3,.12);go(p,c,3,()=>assert.equal(p.act,0));assert.ok(p.x<-.2&&p.s>63.8);
  const low=bar(.4), q=walker(low,64,-2,L);go(q,low,3,()=>{assert.equal(q.act,0);for(const b of boots(q,low))if(Math.abs(b.x)<.04)assert.ok(b.y>.36,'boot at '+b.y);});assert.ok(q.x>.8);
});
test('Off a wall you fall, land on your legs and walk on',()=>{
  const c=bar(1.2,3), p=walker(c,64,.4,L,{y:1.2});let air=0, deep=0, last=p.y;
  go(p,c,4,()=>{air=Math.max(air,p.fly);deep=Math.max(deep,p.soak);assert.ok(last-p.y<.1);last=p.y;});
  assert.ok(air>.35&&air<.6,'in the air '+air);assert.ok(deep>.6);assert.equal(p.soak,0);assert.equal(p.y,0);assert.ok(p.v>1.3);
});
test('Jump: on the spot, and as a long leap at a run',()=>{
  const c=plainSlope(0), p=walker(c,60,0,0,{jog:true});go(p,c,1.5);hop(p);const s=p.s;let up=0,to=0;go(p,c,1.2,()=>{up=Math.max(up,p.y);if(p.fly>0)to=p.s;});assert.ok(up>.3&&up<.5,'up '+up);assert.ok(to-s>2&&to-s<3.6,'far '+(to-s));
  const q=walker(c,60,0,0,{gas:0});hop(q);go(q,c,.3);assert.ok(q.hop>0&&!q.fly);
});
test('Letting go of the stick, you stop within a few steps and stand still',()=>{
  const c=plainSlope(0), p=walker(c,60,0,0,{jog:true});go(p,c,2);const s=p.s;p.gas=0;go(p,c,2);assert.ok(p.v<.02&&p.s-s>.6&&p.s-s<2.5,'after '+(p.s-s));
  const was=boots(p,c);go(p,c,1);boots(p,c).forEach((b,i)=>assert.ok(Math.hypot(b.s-was[i].s,b.x-was[i].x)<.01));
});
/* What made the walk look like marching: knees that never straighten, a knee pulled up high in front, and a body that dropped 15 to 20 cm at every step
   down a slope. A strolling person stands on a nearly straight leg and keeps the head about level. */
test('A stroll: straight standing leg, low knees, and a level head on flat snow and on slopes',()=>{
  for(const [name,degrees,way,most] of [['flat',0,0,.07],['down a slope',12,0,.08],['up a slope',8,Math.PI,.08]]){
    const c=plainSlope(degrees), p=walker(c,60,0,way);go(p,c,4);let hi=-9,lo=9,knee=9,lift=0;
    go(p,c,6,()=>{const b=onFoot(p,c,H);hi=Math.max(hi,b.hip[1]*H);lo=Math.min(lo,b.hip[1]*H);
      b.feet.forEach(([x,y,z,tip])=>{const ay=y*H+.245*Math.cos(tip)+.035*Math.sin(tip), az=z*H+.245*Math.sin(tip)-.035*Math.cos(tip), d=Math.hypot(ay-b.hip[1]*H,az-b.hip[2]*H), T=.2425*H, Q=.249*.82*H, bend=Math.PI-Math.acos(Math.max(-1,Math.min(1,(T*T+Q*Q-d*d)/(2*T*Q))));
        if(Math.abs(tip)<.03&&Math.abs(az)<.12)knee=Math.min(knee,bend);lift=Math.max(lift,Math.atan2(az-b.hip[2]*H,b.hip[1]*H-ay)+Math.acos(Math.max(-1,Math.min(1,(T*T+d*d-Q*Q)/(2*T*d)))));});});
    assert.ok(hi-lo<most,`${name}: the hips move ${((hi-lo)*100).toFixed(1)} cm up and down`);if(!degrees){assert.ok(knee<.62,'standing knee '+knee.toFixed(2));assert.ok(lift<.85,'thigh in front '+lift.toFixed(2));}
  }
});
