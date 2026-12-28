import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,MOUNTAIN,plainSlope} from '../public/course.js';
import {spawn,advance,animateRide,neutral,pop} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {exposure} from '../public/views.js';
import keys from '../public/keys.js';
const c=makeCourse(MOUNTAIN), tube=c.rails.find(f=>f.name==='The long one');
function start(f=tube,board=false,s=f.s-8){
  const p=Object.assign(spawn(c,s,f.x),{board,going:true,level:'beginner',v:12,grade:c.pitch(s)});
  p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  return p;
}
const step=p=>advance(p,c,1/120,p.board);
function until(p,done,control=()=>{}){
  for(let i=0;i<960&&!done();i++){control();step(p);}
  assert.ok(done(),JSON.stringify([p.s,p.msg,p.surface,p.yaw,p.v]));
}
function balance(p){p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));}
test('Every ramp rides onto the feature with no jump, and you slide it end to end at practice speed',()=>{
  for(const f of c.rails)for(const board of [false,true]){
    const p=start(f,board);p.v=8;p.vy=p.v*p.grade/Math.hypot(1,p.grade);
    assert.equal(f.lip,7);
    until(p,()=>!!p.rail,()=>assert.equal(p.surface,'snow'));
    assert.match(p.msg,/Ride-on/);
    const at=p.time;
    until(p,()=>!p.rail,()=>balance(p));
    assert.ok(p.time-at>(f.off-f.on)/11,f.name);assert.ok(!p.slip,f.name);
    p.move=0;until(p,()=>p.surface==='snow');assert.equal(p.stats.falls,0);
  }
});
function line(dir,swap,board=false){
  const p=start(tube,board);p.v=8;p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  until(p,()=>p.s>tube.s+tube.on-4);
  pop(p,c);p.move=dir;
  until(p,()=>!!p.rail);
  assert.equal(p.heading,dir*Math.PI/2);
  if(swap){
    until(p,()=>p.steady>.18,()=>balance(p));
    pop(p,c);p.move=-dir;
    until(p,()=>!!p.rail);
    assert.match(p.msg,/Front swap/);
  }
  p.gas=1;
  until(p,()=>tube.s+tube.off-p.s<.33*p.v,()=>balance(p));
  assert.ok(p.chain.some(x=>/^(Nose press|Noseslide|Noseblunt slide)$/.test(x)),p.chain.join()); // across the rail on a board it has its own name
  p.gas=0;pop(p,c);p.move=swap?dir:-dir;
  until(p,()=>p.surface==='snow');
  assert.equal(p.stats.falls,0);assert.ok(p.points>700);
  return p;
}
test('K-Feds require a real front swap and reversed 270 exit on skis in either direction',()=>{
  for(const sign of [-1,1]){
    const p=line(sign,true);
    assert.match(p.msg,/K-Fed/);assert.equal(p.stats.rails,1);assert.equal(p.stats.tricks,1);
    assert.doesNotMatch(line(sign,true,true).msg,/K-Fed/);
    assert.match(line(sign,false).msg,/Pretzel 270/);
  }
});
test('A loaded nose or tail raises the opposite end, pivots into switch and settles once',()=>{
  const slope=plainSlope(8);
  for(const board of [false,true])for(const goofy of [true,false])for(const dir of [-1,1]){
    const p=Object.assign(spawn(slope,50),{going:true,v:10,grade:slope.pitch(50),goofy,pressure:dir});
    p.vy=p.v*p.grade/Math.hypot(1,p.grade);
    const r=makeRider({sport:board?'board':'ski',goofy});
    advance(p,slope,.55,board);animateRide(p,r,slope);r.root.updateMatrixWorld(true);
    assert.ok(p.press*dir>.94);assert.equal(p.surface,'snow');
    let measured=0;
    r.root.traverse(m=>{
      if(!m.isMesh||!m.material.defines?.WIDE)return;
      const a=m.geometry.attributes.position, v=r.root.position.clone();
      const low=[Infinity,Infinity];
      for(let i=0;i<a.count;i++){
        v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);
        const end=+(a.getZ(i)*dir<0);
        low[end]=Math.min(low[end],v.y-slope.height(v.z,v.x));
      }
      assert.ok(Math.abs(low[0])<.055&&low[1]>low[0]+.075,JSON.stringify({board,goofy,dir,low}));
      measured++;
    });
    assert.equal(measured,board?1:2);r.dispose();
    p.move=1;advance(p,slope,.7,board);neutral(p);advance(p,slope,.7,board);
    assert.equal(p.heading,Math.PI);assert.match(p.msg,dir>0?/Nose butter 180/:/Tail butter 180/);
    assert.equal(p.stats.tricks,1);assert.ok(Math.abs(p.press)<.01);
  }
});
test('Chatter has separate phases, quiets in flight and respects camera settings',()=>{
  const p=start(tube,false,29);
  advance(p,c,.5);assert.ok(p.buzz>.08);
  assert.notEqual(p.runners[0].y,p.runners[1].y);
  assert.ok(exposure(p)>0);assert.equal(exposure(p,true),0);
  pop(p,c);advance(p,c,.25);assert.ok(p.buzz<.001);
});
test('Keyboard and pad pressure are independent of speed and reset on cancel',()=>{
  const p=start(tube),k=keys.makeKeys({});
  k.press('KeyZ');k.step(.02,p);assert.equal(p.pressure,1);
  k.lift('KeyZ');k.press('KeyX');k.step(.02,p);assert.equal(p.pressure,-1);
  p.padPressure=1;advance(p,c,.5);assert.ok(p.press>.9);assert.equal(p.gas,0);
  neutral(p);assert.equal(p.pressure+p.padPressure,0);
});
