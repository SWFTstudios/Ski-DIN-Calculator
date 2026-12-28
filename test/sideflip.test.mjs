import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,rideMove} from '../public/movelist.js';
import {flipName} from '../public/sideflip.js';

const clip=id=>MOVES.find(m=>m.id===id);
test('On a board the flips over nose and tail are tamedog and wildcat, and with the board across front flip and backflip',()=>{
  for(const [id,name,across,over] of [['b-air-wildcat','Wildcat',0,-1],['b-air-tamedog','Tamedog',0,1],['b-backflip','Backflip',1,-1],['b-front-flip','Front flip',1,1],['b-backflip-back','Backflip',-1,1],['b-front-flip-back','Front flip',-1,-1]]){
    const m=clip(id);let most=0, last=null, pitch=0;const r=rideMove({...m,act(p,c,t,mem){m.act(p,c,t,mem);if(p.surface==='air'){if(Math.abs(p.square)>Math.abs(most))most=p.square;last=p.square;pitch=p.pitch;}}});
    assert.equal(r.falls,0,id);assert.ok(r.said.at(-1).includes(name),id+': '+r.said.at(-1));assert.doesNotMatch(r.said.at(-1),/Shifty/);
    assert.ok(Math.abs(most-across)<.1,`${id} turned ${most} across`);assert.ok(Math.abs(last)<.12,'straight again to land');assert.equal(Math.sign(pitch),over);
  }
});
test('Names follow the chest: goofy, switch and doubles',()=>{
  const p={goofy:false,startYaw:0,turn:0,squared:1};
  assert.equal(flipName(p,1),'Front flip');assert.equal(flipName(p,-1),'Backflip');assert.equal(flipName({...p,goofy:true},1),'Backflip','the same side is the back of a goofy rider');
  assert.equal(flipName({...p,squared:0},-2),'Double wildcat');assert.equal(flipName({...p,squared:0,startYaw:Math.PI},1),'Switch Tamedog');assert.equal(flipName({...p,squared:-1,startYaw:Math.PI},1),'Switch Front flip');
});
test('A ski that is not on the rail keeps its own shape and moves in the wind, and one that is on it does not',async()=>{
  const {steelPose}=await import('../public/steel.js');assert.equal(typeof steelPose,'function');
  const at=(over)=>{const pose={flexion:[.5,.5],vibration:[.01,.01],crouch:.3,lean:0,tilt:0,twist:0,arms:.5,pitch:[0,0]};steelPose({...rider,...over},pose,0,1,[.08,-.08],1.78);return pose;};
  const r=rideMove({...clip('rail-tail-press'),tail:0,to:(p,t)=>t>1.7}), rider=r.p;assert.ok(rider.rail&&rider.press<-.8);
  const slow=at({v:1}), a=at({}), b=at({sway:rider.sway+.35}), free=a.dangling[0]>a.dangling[1]?0:1;
  assert.ok(a.dangling[free]>.5&&a.dangling[1-free]<.05);assert.ok(a.flexion[free]<.3&&a.flexion[1-free]===.5,'the rail bends only the ski it holds');
  assert.notDeepEqual(a.contour[free],b.contour[free]);assert.deepEqual(a.contour[1-free],[0,0]);
  assert.ok(Math.max(...slow.contour[free].map(Math.abs))<1e-6,'no wind, no flapping');
});
