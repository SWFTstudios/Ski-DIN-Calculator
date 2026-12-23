import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,release,neutral,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
const rail=[{kind:'rail',x:0,s:0}];
function fly(p,park,turn=0){
  p.move=turn; release(p);
  assert.equal(p.surface,'air');
  for(let i=0;i<300 && p.surface==='air';i++)advance(p,park,1/120);
  assert.notEqual(p.surface,'air');
}
test('No autopilot, drive from rest, carve and brake to a stop',()=>{
  const p=spawn();advance(p,[],2);assert.equal(p.v,0);
  p.gas=1;advance(p,[],1);assert.ok(p.v>5);
  p.move=.5;advance(p,[],.5);assert.ok(p.x>0);
  p.gas=-1;advance(p,[],2);assert.equal(p.v,0);
  neutral(p);advance(p,[],1);assert.equal(p.v,0);
});
test('Every ramp position permits release and charge increases impulse',()=>{
  for(const s of [1,6,8,9.95,12,19,24]){
    const p=Object.assign(spawn(),{s,held:true});
    advance(p,[{s:0,x:0,kind:'jump'}],.7);release(p);
    assert.equal(p.surface,'air');assert.ok(p.vy>5);
    const vy=p.vy;release(p);assert.equal(p.vy,vy);
  }
});
test('Timed rail entry, swap and opposite 270 out score only on landing',()=>{
  for(const sign of [-1,1]){
    const p=Object.assign(spawn(),{s:7.3,v:7,y:.2,vy:1});
    fly(p,rail,.43*sign);assert.equal(p.surface,'rail');
    fly(p,rail,.98*sign);assert.equal(p.surface,'rail');
    assert.equal(p.points,0);p.move=0;
    while(p.s<15.9)advance(p,rail,.01);
    fly(p,rail,-sign);assert.equal(p.surface,'snow');
    assert.match(p.msg,/Swap · Pretzel 270° off/);assert.ok(p.points>=540);
  }
});
test('Rail needs alignment and angle, boxes accept straight landings',()=>{
  for(const [box,x,turn,target] of [[false,0,0,'snow'],[false,1,.4,'snow'],[true,0,0,'box']]){
    const p=Object.assign(spawn(),{s:7.3,v:7,y:.2,vy:1,x});
    fly(p,[{...rail[0],box}],turn);assert.equal(p.surface,target);
  }
});
test('A full tail lean produces a backflip, a nose lean a front flip',()=>{
  for (const weight of [-1,1]){
    const p=Object.assign(spawn(),{weight,held:true});
    advance(p,[],.8);assert.equal(Math.sign(p.pitch),weight);
    fly(p,[]);assert.match(p.msg,weight<0?/Backflip/:/Front flip/);
  }
});
test('Ski and snowboard grips use the airborne pad and release without an extra jump',()=>{
  for(const board of [true,false]){
    const p=spawn();release(p);p.held=true;advance(p,[],.27,board);
    assert.equal(p.grabbed,board?'Indy':'Safety');
    release(p);advance(p,[],.17,board);assert.equal(p.surface,'snow');
  }
});
test('Rider poses stay finite through skate, pole pushes and tuck',()=>{
  for(const poles of [false,true]){
    const r=makeRider({sport:'ski',poles}),p=Object.assign(spawn(),{gas:1});
    for(let i=0;i<60;i++){
      advance(p,[],.05,false,poles);animateRide(p,r);r.root.updateMatrixWorld();
      r.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
    r.dispose();
  }
});
test('Spin with the left pad for a 360, centre to slow before landing',()=>{
  for (const sign of [-1,1]){
    const p=Object.assign(spawn(),{held:true});
    advance(p,[],.75);release(p);
    p.move=sign;advance(p,[],.57);p.move=0;advance(p,[],.3);
    assert.equal(p.surface,'snow');assert.ok(Math.abs(p.yaw-sign*2*Math.PI)<.01);
    assert.equal(p.points,360);
  }
});
