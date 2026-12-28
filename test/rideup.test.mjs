import test from 'node:test';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
import {MOUNTAINS,RUNS,roamOf,makeCourse} from '../public/course.js';import {liftLine,liftTo,HANG} from '../public/liftline.js';
import {makeRide,seated,SIDE,BACK,OFF,END} from '../public/rideup.js';import './fixtures/load-runs.mjs';
const far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])), rides=l=>!l.carpet&&!/bar|platter|rope|tow|drag/.test(l.kind)&&l.long>160;
for(const {id,name} of MOUNTAINS.filter(m=>roamOf(m.id)&&!RUNS[roamOf(m.id)].heli))test(name+': every lift can be ridden up',()=>{
  const c=makeCourse(RUNS[roamOf(id)]), ground=(x,z)=>c.ground(z,x);assert.ok(c.lifts.some(rides));
  for(const l of c.lifts.filter(rides)){
    const line=liftLine(c,l), p=makeRide({line,ground});
    for(let a=0;a<=line.long;a+=3){const q=line.at(a);assert.ok(q[1]-HANG-ground(q[0],q[2])>-.35,`${l.name}: the seat is in the snow at ${a}`);}
    const seat=line.at(line.long-1);assert.ok(seat[1]-HANG-ground(seat[0],seat[2])<1.7,l.name+': too high to get off');
    let was=null, stood=[];
    for(let t=0;t<END;t+=1/30){
      const h=p.chair(t), k=p.shot(t), cam=p.camera(t), tall=p.camera(t,true);
      if(was&&was.k===k){assert.ok(far(h.at,was.h.at)<.3,`${l.name}: the chair jumps at ${t}`);assert.ok(far(cam.eye,was.cam.eye)<.4&&far(cam.at,was.cam.at)<.5,`${l.name}: the camera jumps at ${t}`);}
      for(const e of [cam,tall])assert.ok(e.eye[1]-ground(e.eye[0],e.eye[2])>.3,`${l.name}: the camera is in the snow at ${t.toFixed(1)}`);
      for(let i=0;i<4;i++){const r=p.rider(i,t);if(!r)continue;assert.ok(Math.abs(r.y-ground(r.x,r.z))<1e-9);assert.ok(Math.hypot(r.x-cam.eye[0],r.z-cam.eye[2])>.8,`${l.name}: rider ${i} goes through the camera`);if(stood[i])assert.ok(Math.hypot(r.x-stood[i].x,r.z-stood[i].z)<.2);stood[i]=r;}
      was={h,k,cam};
    }
    assert.equal(stood.filter(Boolean).length,4,l.name);assert.ok(p.rider(0,END-.01).stood===1);
  }
  for(const o of c.spots){const l=liftTo(c,o.s,o.x,o.lift?o.name:'');if(l)assert.ok(rides(l));}
  assert.ok(c.spots.filter(o=>liftTo(c,o.s,o.x,'')).length>c.spots.length*.6,'most places have a lift to them');
});
test('the line goes round in one piece, chairs evenly apart',()=>{
  const c=makeCourse(RUNS[roamOf('mammoth')]), L=liftLine(c,c.lifts.find(rides));assert.ok(Math.abs(L.loop-L.many*L.gap)<1e-6);
  let was=L.go(0);for(let d=.5;d<=L.loop+.5;d+=.5){const n=L.go(d);assert.ok(far(n.at,was.at)<1,'a jump at '+d);assert.ok(Math.abs(Math.sin(n.yaw-was.yaw))<.3);was=n;}
});
test('the second time only the end plays, and with reduced motion one still picture',()=>{
  const c=makeCourse(RUNS[roamOf('mammoth')]), line=liftLine(c,c.lifts.find(rides)), ground=(x,z)=>c.ground(z,x);
  assert.equal(makeRide({line,ground}).start,0);assert.ok(makeRide({line,ground,quick:true}).start>=SIDE+BACK);const m=makeRide({line,ground,calm:true}), e=m.camera(m.start);
  for(let t=m.start;t<END;t+=.1){assert.deepEqual(m.camera(t).eye,e.eye);assert.deepEqual(m.camera(t).at,e.at);}assert.ok(SIDE+BACK+OFF<10);
});
test('everyone sits with their boots below the seat, on skis, on a board and in a cabin',()=>{
  for(const board of [false,true])for(const cabin of [false,true])for(let i=0;i<4;i++){const s=seated(i,3,{board,cabin,goofy:i>1,bar:0});assert.ok(s.hip[1]>.25&&s.feet[0][1]<.05&&s.w===1);assert.equal(!!s.free,board&&!cabin);}
});
test('friends ride up together: the next chair is one gap behind, and the countdown leaves time for the ride',()=>{
  const c=makeCourse(RUNS[roamOf('mammoth')]), line=liftLine(c,c.lifts.find(rides)), p=makeRide({line,ground:(x,z)=>c.ground(z,x)});
  for(const t of [0,3,6])assert.ok(Math.abs(p.chair(t).d-p.chair(t,-line.gap).d-line.gap)<1e-6);
  const up=+readFileSync(new URL('../public/online.js',import.meta.url),'utf8').match(/UP = (\d+)/)[1];assert.ok(up>=END*1000+1000);
});
