import test from 'node:test';
import assert from 'node:assert/strict';
import {placeDots} from '../public/minimap.js';
const box={clear:15,cy:11,R:36}, far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]), dot=(x,y,r=4.5)=>({at:[x,y],r});
const fine=list=>{for(const [i,d] of list.entries()){
  assert.ok(Math.hypot(d.at[0],d.at[1]+box.cy)<box.R+.01,'on the map');assert.ok(Math.hypot(...d.at)>box.clear-1.5,'clear of your arrow');
  for(const o of list.slice(i+1))assert.ok(far(d.at,o.at)>d.r+o.r-1,'apart');}};
test('Your crew right beside you stand round your arrow, each on their own side',()=>{
  const list=placeDots([dot(1,-.5),dot(-1,-.5),dot(1.5,1),dot(-1.5,1)],box);fine(list);
  assert.deepEqual(list.map(d=>Math.sign(d.at[0])),[1,-1,1,-1]);assert.ok(list.every(d=>!d.out));
});
test('All in the same spot still come apart',()=>fine(placeDots([dot(0,0),dot(0,0),dot(0,0,7),dot(0,0,7)],box)));
test('Someone in view stays where they are, someone past the edge waits on the rim in their direction',()=>{
  const [a,b]=placeDots([dot(5,-30),dot(0,400)],box);assert.ok(far(a.at,[5,-30])<1e-6);assert.ok(!a.out);
  assert.ok(b.out);assert.ok(Math.abs(b.at[0])<1e-6&&b.at[1]>0);assert.ok(Math.abs(b.at[1]+box.cy-box.R)<1e-6);
});
test('Seven friends and nobody at all both work',()=>{fine(placeDots(Array.from({length:7},(_,i)=>dot(i-3,i%2,4.5)),box));assert.deepEqual(placeDots([],box),[]);});
