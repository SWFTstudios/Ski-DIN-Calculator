import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance} from '../public/freeride.js';
import {plainSlope,makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
const hill=plainSlope(10);
// Coming down with the stick already held back, as after a backflip or when reaching for the brake early.
const landing=(c,o={})=>{
  const p=Object.assign(spawn(c,140,0),{going:true,level:'beginner',v:12,surface:'air',airTime:.6,move:.38,gas:-.92},o);
  p.y=c.height(p.s,p.x)+1.2;
  for(let i=0;i<600&&p.surface==='air';i++)advance(p,c,1/120,p.board);
  assert.equal(p.surface,'snow');return p;
};
test('A stick held back through a landing gets a moment to let go, then brakes to a stop',()=>{
  for(const board of [false,true])for(const heading of [0,Math.PI])for(const level of ['beginner','intermediate','advanced']){
    const p=landing(hill,{board,level,heading,yaw:heading,startYaw:heading}), v=p.v;
    if(p.tumble)continue; // landed too far off to stay up
    assert.equal(p.gasReady,false);
    advance(p,hill,.3,board);assert.ok(p.v>v-.5,'no brake straight after a flip');
    advance(p,hill,.6,board);assert.ok(p.brake>.5,'brakes once the stick is clearly held');
    advance(p,hill,7,board);assert.ok(p.v<.5,`${level} still drifting at ${p.v}`);
  }
});
test('Every run lets you stop after a landing, in the open and up against the trees',()=>{
  for(const [name,run] of Object.entries(RUNS)){
    const c=makeCourse(run);
    for(const x of [0,c.half(140)+5.5]){
      const p=landing(c,{x,heading:Math.PI,yaw:Math.PI,startYaw:Math.PI});
      advance(p,c,c.features.some(f=>f.name==='Moguls')?24:12); // on a steep trail that is all bumps it takes twice as long
      assert.ok(p.foot||p.v<.5,`${name} at ${x}: still drifting at ${p.v}`);
    }
  }
});
test('Steering answers straight after a landing with the stick held back',()=>{
  for(const side of [-1,1]){const p=landing(hill,{move:side*.7,gas:-.7});advance(p,hill,.8);assert.ok(p.turn*side>.4);}
});
test('A brake held since before a bump keeps braking when you touch down',()=>{
  const p=landing(hill,{flipReady:false});assert.equal(p.gasReady,true);
  const v=p.v;advance(p,hill,.4);assert.ok(p.v<v-.5);
});
test('Centring the stick after a landing gives the brake back at once',()=>{
  const p=landing(hill);p.gas=0;advance(p,hill,.05);p.gas=-1;advance(p,hill,.2);assert.ok(p.brake>.5);
});
