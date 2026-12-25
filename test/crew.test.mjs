import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {makeTape,makePlayer} from '../public/replay.js';
import {makeCrew,CREW} from '../public/crew.js';
import studio from '../public/studio.js';
const {EDIT}=studio;
// The same made-up rides every time.
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
function line(run,seconds=40){
  const c=makeCourse(RUNS[run]), p=Object.assign(spawn(c,4,0),{going:true,level:'beginner'}), mind={pace:17,bag:[{spin:1,grab:2},{spin:-1,grab:0}]}, tape=makeTape({run,rider:{}},0);
  for(let t=0;t<seconds&&!p.done;t+=1/60){pilot(p,c,mind,1/60);advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const take=tape.done();return {c,take,crew:makeCrew(take,c)};
}
const lines=['laps','freeway','superstar','bigsnow'].map(r=>[r,line(r)]);
const [,{c,take,crew}]=lines[1];

test('The crew finds the tricks in a line, in order, with the photo moment inside each',()=>{
  for(const [run,{crew}] of lines){
    assert.ok(crew.tricks.length,run);let last=0;
    for(const t of crew.tricks){assert.ok(t.off>=last&&t.best>=t.off&&t.best<=t.land&&t.land<=crew.end+.01,run+JSON.stringify(t));assert.ok(t.name);last=t.land;}
  }
});
test('Every crew camera keeps you in the picture and stays out of the snow, wide and tall',()=>{
  for(const [run,{c,take,crew}] of lines){
    const play=makePlayer(take.me), p=spawn(c);
    for(const kind of CREW)for(const [tall,aspect] of [[true,9/16],[false,16/9]])for(const size of [-1,0,1])for(let t=0;t<take.length;t+=.21){
      const s=crew.shot(kind,t,{tall,size}), cam=new PerspectiveCamera(s.fov,aspect,.15,900), where=[run,kind,tall,size,t.toFixed(2)].join(' ');
      cam.position.set(...s.eye);cam.lookAt(...s.at);cam.updateMatrixWorld();play(p,t,c);
      const q=new Vector3(c.centre(p.s)+p.x,p.y+.95,p.s).project(cam);
      assert.ok(Math.abs(q.x)<.6&&Math.abs(q.y)<.7&&q.z<1,where+JSON.stringify(q));
      assert.ok(s.eye[1]-c.height(s.eye[2],s.eye[0]-c.centre(s.eye[2]))>.3,where+' is in the snow');
    }
  }
});
test('In the air the side and knuckle cameras look up at you, and nothing hides you',()=>{
  const play=makePlayer(take.me), p=spawn(c);
  for(const t of crew.tricks.filter(t=>!t.rail&&t.land-t.off>1))for(const kind of ['side','knuckle']){
    const s=crew.shot(kind,(t.off+t.land)/2);assert.ok(s.eye[1]<s.at[1],kind);
    for(let u=.15;u<1;u+=.1){
      const at=t.off+(t.land-t.off)*u, [x,y,z]=crew.shot(kind,at).eye;play(p,at,c);
      for(let k=.05;k<.95;k+=.05){const zz=z+(p.s-z)*k, xx=x+(c.centre(p.s)+p.x-x)*k, yy=y+(p.y+1-y)*k;assert.ok(yy>c.height(zz,xx-c.centre(zz)),`${kind} ${t.name} ${u.toFixed(2)}`);}
    }
  }
});
test('The skiing camera moves smoothly, and a standing one only moves on a cut',()=>{
  for(const [run,{take,crew}] of lines){
    for(let t=0;t<take.length-.1;t+=1/60){
      const a=crew.shot('side',t,{calm:true}), b=crew.shot('side',t+1/60,{calm:true}), d=Math.hypot(...a.eye.map((v,i)=>v-b.eye[i]))*60;
      assert.ok(d<48,`${run} ${t.toFixed(2)}: ${d.toFixed(0)} m/s`);
      const e=crew.shot('knuckle',t,{calm:true}), f=crew.shot('knuckle',t+1/60,{calm:true});if(e.post===f.post)assert.deepEqual(e.eye,f.eye);
    }
  }
});
test('Clips the studio makes stay inside the line, and cover the whole trick',()=>{
  for(const t of crew.tricks)for(const k of EDIT.film(t,take.length)){assert.ok(k.from>=0&&k.to<=take.length&&k.from<t.off&&k.to>=Math.min(take.length,t.land)&&EDIT.CREW.includes(k.cam));}
  const all=EDIT.montage(crew.tricks,take.length);assert.equal(all.length,crew.tricks.length+1);
  for(const k of all)assert.ok(k.to-k.from>EDIT.LEAST&&k.from>=0&&k.to<=take.length);
  assert.equal(EDIT.montage([crew.tricks[0]],take.length).length,2);
  const e={clips:all}, t=crew.tricks[1];assert.ok(Math.abs(EDIT.at(e,EDIT.when(e,t.best)).src-t.best)<1e-6);
  assert.equal(EDIT.when({clips:[{from:5,to:6,rate:1}]},1),null);
  assert.equal(EDIT.proofs(t).length,6);
});
test('The studio and the crew agree on the camera names',()=>assert.deepEqual(EDIT.CREW,CREW));
test('A replay video is 24 frames with a 180 degree shutter unless you pick something else',()=>{
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-9,a+' and '+b);
  near(EDIT.shutter({}).open,1/48);near(EDIT.shutter({fps:30}).open,1/60);near(EDIT.shutter({fps:60}).open,1/120);
  assert.equal(EDIT.shutter({fps:7}).fps,24);
  const fast=EDIT.shutter({shutter:'fast'});assert.ok(fast.open<1/180&&fast.parts===1);
  for(const [fps] of EDIT.RATES)assert.ok(EDIT.shutter({fps}).parts>1);
});
