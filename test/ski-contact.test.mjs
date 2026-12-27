import {DynamicDrawUsage} from '../public/vendor/three-0.170.0.module.min.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,railSupport} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {makeRider} from '../public/rider.js';
const snow=plainSlope(9),park=plainSlope(9,[{kind:'rail',s:100,x:0,w:.12,path:[[0,.5],[20,.5]]}]);
const f=park.rails[0];
function drop(course,x,yaw,level='advanced'){
  const p=Object.assign(spawn(course,110,x),{surface:'air',yaw,going:true,v:14,vy:-5,airTime:.55,level});
  p.y=(course===park?park.railY(f,110):snow.height(110,x))+.004;
  advance(p,course,1/120);
  return p;
}
test('Rail catches depend on projected ski width, spacing and yaw in Advanced',()=>{
  assert.equal(drop(park,0,0).railSupport,3,'boots together, right on top of it');
  for(const x of [-.34,.34])assert.equal(drop(park,x,0).rail,null,'too far out to reach');
  assert.equal(drop(park,0,0,'beginner').rail,f);
  for(const x of [-.17,.17]){
    const p=drop(park,x,0);
    assert.equal(p.rail,f);
    assert.equal(p.railSupport,x<0?1:2);
    advance(p,park,.1);
    assert.ok(railSupport(p,f)&&Math.abs(p.x-f.x)<.1,'you shift over it');
  }
  assert.equal(drop(park,0,Math.PI/2).railSupport,3);
});
test('A partially rotated ski landing scrubs speed only on advanced',()=>{
  assert.ok(drop(snow,0,.55).v<drop(snow,0,0).v);
  assert.equal(drop(snow,0,.55,'beginner').v,drop(snow,0,0,'beginner').v);
});
test('Carving transfers load to the opposite ski and releases it in flight',()=>{
  for(const move of [-1,1]){
    const p=Object.assign(spawn(snow,50),{v:17,move,going:true});
    advance(p,snow,.22);
    assert.ok((p.skiFlex.right-p.skiFlex.left)*move>0);
    assert.ok(p.skid>0);
    const peak=Math.max(p.skiFlex.left,p.skiFlex.right);
    Object.assign(p,{surface:'air',vy:4,y:p.y+4});
    advance(p,snow,.3);
    assert.ok(Math.max(p.skiFlex.left,p.skiFlex.right)<peak*.05);
  }
});
test('Flexion bends one ski outside the binding and resets without drift',()=>{
  const r=makeRider({sport:'ski',skiLen:180});
  const skis=r.kit.filter(m=>m.geometry?.attributes.position.usage===DynamicDrawUsage);
  assert.equal(skis.length,2);
  const attr=skis.map(m=>m.geometry.attributes.position);
  const before=attr.map(a=>a.array.slice());
  r.pose({flexion:[.04,0]});
  assert.notDeepEqual(attr[0].array,before[0]);
  assert.deepEqual(attr[1].array,before[1]);
  for(let i=0;i<attr[0].count;i++)if(Math.abs(attr[0].getZ(i))<.3)assert.equal(attr[0].getY(i),before[0][3*i+1]);
  r.pose({});
  assert.deepEqual(attr[0].array,before[0]);
  r.dispose();
});
