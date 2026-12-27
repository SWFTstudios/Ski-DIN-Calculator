import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,animateRide,bindings,sit,crawl,hop,pop} from '../public/freeride.js';
import {fall,bodyOf,over} from '../public/moves.js';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {firstPerson,eyes,makeLook} from '../public/views.js';
import {plainSlope} from '../public/course.js';
import {makeRider} from '../public/rider.js';
import {makeKeys} from './../public/keys.js';
const hill=(deg=10,o={})=>Object.assign(plainSlope(deg),o), DT=1/60;
const rider=(c,o={})=>Object.assign(spawn(c,60,0),{level:'advanced'},o);
const run=(p,c,t,each)=>{for(let i=0;i<t/DT;i++){advance(p,c,DT,p.board,!p.board);each?.(i*DT);}};
const foot=c=>rider(c,{foot:true,surface:'foot',kit:{s:60,x:0,turn:0,heading:0}});

for(const board of [false,true])for(const side of [-1,1])test(`${board?'A snowboarder':'A skier'} who goes down on side ${side} slides, lies still, gets up and can ride off`,()=>{
  const c=hill(),r=makeRider({sport:board?'board':'ski',poles:!board}),p=rider(c,{v:7,going:true,board,turn:.2,yaw:.2});
  assert.equal(fall(p,13,4,side),true);let low=9,was,stopped=0,up=0;const s=p.s;
  run(p,c,7,t=>{
    animateRide(p,r,c);r.root.updateMatrixWorld(true);r.cloth(DT);
    const j=r.joints(),pts=[j.neck,j.hip,...j.knees,...j.feet,...j.hands].map(v=>v.clone().applyMatrix4(r.body.matrixWorld));
    assert.ok(pts.every(v=>Number.isFinite(v.x+v.y+v.z)));
    if(p.tumble&&p.v===0){stopped||=t;const h=pts.map(v=>v.y-c.height(v.z,v.x));low=Math.min(low,h[1]);assert.ok(Math.min(...h)>-.22,'nothing sinks far into the snow: '+Math.min(...h));}
    if(was)pts.forEach((v,i)=>{const sp=v.distanceTo(was[i])/DT;assert.ok(sp<17,'joint '+i+' snaps at '+sp.toFixed(1)+' m/s, t '+t.toFixed(2));});was=pts;
    if(!p.tumble&&!up)up=t;
  });
  assert.ok(p.s>s+3,'slid');assert.ok(low<.35,'hips on the snow, lowest '+low);assert.ok(stopped>1&&up>stopped+1.2&&up<5.5,`stopped at ${stopped}, up at ${up}`);
  assert.equal(p.down,0);assert.ok(Math.cos(p.heading)>.99);p.gas=1;run(p,c,2);assert.ok(p.v>3,'rides off at '+p.v);
});
test('A small mistake is a stumble, a hard one is a fall, and pushing gets you up sooner',()=>{
  const c=hill(),time=gas=>{const p=rider(c,{v:6});fall(p,13,4,1);let t=0;p.gas=gas;while(p.tumble){advance(p,c,DT,false,true);t+=DT;}return t;};
  assert.equal(fall(rider(c),4,1,1),false);assert.ok(time(1)<time(0)-.5);
});
test('A body that keeps twitching gets up all the same, but not while it is still sliding',()=>{
  const c=hill(),time=(o={},each)=>{const p=rider(c,{v:6,...o});fall(p,13,4,1);let t=0;while(p.tumble&&t<30){if(p.sim)p.sim.calm=0;each?.(p);advance(p,c,DT,!!o.board,true);t+=DT;}return t;};
  for(const board of [false,true]){const t=time({board});assert.ok(t>8&&t<12,'up after '+t);}
  assert.equal(time({},p=>{if(!p.rise&&p.sim)for(const v of p.sim.v)v[2]=6;})>=30,true,'stays down while sliding');
});
test('Sitting down, crawling and hopping, in boots and with a board on',()=>{
  const c=hill(5);
  for(const board of [false,true]){const p=rider(c,{board});sit(p);run(p,c,2);assert.equal(p.seat,1);assert.equal(p.v,0);p.gas=1;run(p,c,3);assert.equal(p.seat,0);assert.ok(p.v>1);}
  const fast=rider(c,{v:8});sit(fast);assert.equal(fast.seated,false,'not while riding');
  const p=foot(c);crawl(p);p.gas=1;run(p,c,2);assert.ok(p.v>.4&&p.v<1,'crawls at '+p.v);assert.ok(bodyOf(p).w>.99);crawl(p);run(p,c,2);assert.ok(p.v>1.7);
  hop(p);let high=0;const r=makeRider({sport:'ski'});run(p,c,1.5,()=>{animateRide(p,r,c);r.root.updateMatrixWorld(true);high=Math.max(high,r.joints().feet[0].clone().applyMatrix4(r.body.matrixWorld).y-c.height(p.s,p.x));});
  assert.ok(high>.3&&high<.8,'feet at '+high);assert.equal(p.hop,0);
});
test('Deep snow slows your walk, and trees stop you on foot',()=>{
  const pace=soft=>{const c=hill(3,{snow:()=>soft}),p=foot(c);p.gas=1;run(p,c,3);return p.v;};assert.ok(pace(.95)<pace(0)*.6);
  const c=hill(3),tree={s:64,x:.05,r:.3,k:1};Object.assign(c,{open:true,span:[0,900],room:(s,x)=>x,down:()=>0,woods:()=>.3,onTrail:()=>null,near:()=>null,block:(s,x)=>Math.hypot(s-tree.s,x-tree.x)<1.4?tree:null,around:()=>[tree]});
  const p=foot(c);p.gas=1;let near=9,arm=0;run(p,c,5,()=>{near=Math.min(near,Math.hypot(p.s-tree.s,p.x-tree.x));arm=Math.max(arm,p.guard);});
  assert.ok(near>.45,'walked into it: '+near);assert.ok(arm>.3,'puts a hand up');assert.ok(p.s>66,'and round it');
  const q=rider(c,{s:52,v:9,going:true,x:.05});let fell=false;run(q,c,2.5,()=>{fell=fell||q.tumble>0;});assert.ok(fell,'riding into it puts you down');
});
test('Snowboarders strap in sitting down, skiers step in standing up',()=>{
  const c=hill(4);for(const board of [true,false]){const p=foot(c);p.board=board;bindings(p);run(p,c,1);assert.equal(!!bodyOf(p),board);run(p,c,1.5);assert.equal(p.foot,false);}
});
test('Q sits, E hops and X crawls, each once a press',()=>{
  const did=[],act=Object.fromEntries(['drive','load','release','look','haul','sit','crawl','hop'].map(k=>[k,()=>did.push(k)])),k=makeKeys(act);
  const p=foot(hill());for(const code of ['KeyQ','KeyE','KeyX']){k.press(code);for(let i=0;i<9;i++)k.step(DT,p);k.lift(code);k.step(DT,p);}
  assert.deepEqual(did,['sit','hop','crawl']);did.length=0;const q=rider(hill(),{v:9});k.press('KeyQ');k.step(DT,q);k.lift('KeyQ');assert.ok(!did.includes('sit'));
});
test('First person: a tumble never puts your own body in front of your eyes',()=>{
  for(const board of [false,true]){
    const c=hill(8),p=rider(c,{v:11,board}),r=makeRider({sport:board?'board':'ski'}),cam=new T.PerspectiveCamera(80,1.7,.05,900),mem=eyes(),look=makeLook();fall(p,11,9,1);
    for(let i=0;i<60*8&&p.tumble>0;i++){advance(p,c,1/60,board);animateRide(p,r,c);firstPerson(cam,r,p,c,look,mem,1/60);r.root.updateWorldMatrix(true,true);
      assert.ok(cam.position.toArray().every(Number.isFinite)&&cam.position.y>c.height(p.s,p.x)+.2);
const j=r.joints(),o=over(p);if(o&&Math.sin(o/2)**2>.35)for(const at of [j.neck,...j.knees,...j.feet,...j.hips])assert.ok(r.body.localToWorld(new T.Vector3().copy(at)).applyMatrix4(cam.matrixWorldInverse).z>0,`body in view at ${p.tumble.toFixed(2)}`);
      // Getting up as well: with your hips ahead of your eyes, you would look down your own collar.
      if(p.tumble>0){const look=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion).setY(0).normalize(),far=Math.max(...j.hips.map(at=>r.body.localToWorld(new T.Vector3().copy(at)).sub(cam.position).dot(look)));
        assert.ok(far<0,`hips ${far.toFixed(2)} m ahead at ${p.tumble.toFixed(2)}, rise ${p.rise.toFixed(2)}`);}
    }
    assert.equal(p.tumble,0);
  }
});
