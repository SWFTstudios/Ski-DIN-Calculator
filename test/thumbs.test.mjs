import test from 'node:test';
import assert from 'node:assert/strict';
import lib from '../public/keys.js';
import {spawn,loadPad,cancelTrick,release} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
test('Thumb response scales with pad size and filters drift without suppressing diagonals',()=>{
  for(const r of [34,49,74]){
    const axes=(x,y,c)=>lib.thumbAxes(x*r,y*r,r,c);
    assert.deepEqual(axes(.08,-.05),[0,0]);
    assert.ok(Math.abs(axes(0,-1)[1]-1)<1e-8);
    assert.equal(axes(1,.1)[1],0);
    assert.ok(axes(.5,0,'soft')[0]<axes(.5,0)[0]&&axes(.5,0)[0]<axes(.5,0,'quick')[0]);
    const [x,y]=axes(-2,-2);assert.ok(x<0&&y>0&&Math.abs(Math.hypot(x,y)-1)<1e-6);
  }
});
test('Losing trick contact clears pressure without popping or dropping steering',()=>{
  const hill=plainSlope(10),p=Object.assign(spawn(hill,30,0),{going:true,v:9,move:.4,gas:.6});
  loadPad(p,0,0,hill);assert.ok(p.low);p.padPressure=.7;
  cancelTrick(p);release(p,hill);
  assert.equal(p.surface,'snow');assert.equal(p.padPressure,0);
  assert.equal(p.move,.4);assert.equal(p.gas,.6);assert.ok(!p.held&&!p.low);
  loadPad(p,0,0,hill);release(p,hill);assert.equal(p.surface,'air');
});
