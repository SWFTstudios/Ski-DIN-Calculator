import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import {spawn,advance,animateRide,pop} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {moveBody} from '../public/motion.js';

for(const sport of ['ski','board']){
  test(sport+' arms follow the torso through an edge change',()=>{
    const p=Object.assign(spawn(plainSlope(10),20,0),{v:14,going:true,edge:1,board:sport==='board'});
    for(let i=0;i<10;i++)moveBody(p,1/120);
    assert.ok(p.hipLoad>p.chestLoad && p.chestLoad>p.armTrail && p.armTrail>0);
    p.edge=-1;
    for(let i=0;i<6;i++)moveBody(p,1/120);
    assert.ok(p.hipLoad<0 && p.chestLoad>0 && p.armTrail>0);
  });
}

test('rail posture leaves the steering timer alone',()=>{
  const p=Object.assign(spawn(plainSlope(10),20,0),{rail:{},slide:.32});
  moveBody(p,1/120);
  assert.ok(p.railSettle>0);
  assert.equal(p.slide,.32);
});

for(const sport of ['ski','board']){
  test(sport+' keeps hands low on a short straight hop',()=>{
    const c=plainSlope(10),p=Object.assign(spawn(c,20,0),{v:13,going:true,board:sport==='board'});
    const r=makeRider({sport});
    for(let i=0;i<=144;i++){
      p.move=i>45&&i<85?.82:0;
      if(i===120)pop(p,c);
      advance(p,c,1/60,p.board);
      animateRide(p,r,c);
    }
    const {hands,hip}=r.joints();
    assert.equal(p.surface,'air');
    assert.ok(hands.every(h=>h.y-hip.y<.26));
  });
}
