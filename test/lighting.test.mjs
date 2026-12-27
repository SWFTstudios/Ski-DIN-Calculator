import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {CELL, N, SPAN, SIDE, hides, lightAt, litBy, makePlace, pool, LIT} from '../public/lighting.js';
import {MOUNTAIN, makeCourse} from '../public/course.js';

const flat=()=>0, red={s:100,x:0,up:10,rgb:[1,.2,.1],power:3,reach:60};

test('a lamp is brightest straight below and gone at its reach', () => {
  let was=pool(10,60,0);assert.equal(was,1);
  for(let d=2;d<=60;d+=2){const k=pool(10,60,d);assert.ok(k<was);was=k;}
  assert.equal(pool(10,60,60),0);assert.equal(pool(10,60,90),0);
  const under=lightAt({lamps:[red],ground:flat},100,0), out=lightAt({lamps:[red],ground:flat},100,30);
  assert.ok(under.lamp[0]>8*out.lamp[0]);assert.ok(under.lamp[0]>4*under.lamp[1]);assert.ok(Math.abs(under.up-10)<1e-9);
});
test('big things hide more of the ceiling than small ones, and less from further off', () => {
  assert.ok(hides(5,20,1)>hides(5,20,10));assert.ok(hides(5,20,5)>hides(2,20,5));assert.ok(hides(5,20,5)>hides(5,5,5));
  assert.ok(hides(50,200,0)<=.5001,'a wall hides half the ceiling at most');
  const o={blocks:[{s:0,x:0,r:5,tall:20}],ground:flat};assert.ok(lightAt(o,0,6).open<.75);assert.ok(lightAt(o,0,100).open>.99);
});
test('a shadow falls away from the sun, as long as the thing is tall', () => {
  const o=sun=>({blocks:[{s:0,x:0,r:3,tall:10}],sun,ground:flat}), sun=[-.6,.6,0]; // from the right (-x), at 45 degrees
  const at=(s,x)=>lightAt(o(sun),s,x);
  assert.ok(at(0,6).shadow>.9);assert.ok(at(0,-6).shadow<.01,'nothing on the sunny side');assert.ok(at(12,6).shadow<.01,'nor beside it');assert.equal(at(0,20).shadow,0);
  assert.ok(at(0,6).top<10&&at(0,6).top>3,'and it only reaches part of the way up');
  assert.equal(at(0,0).shadow,0,'a thing does not stand in its own shadow');assert.equal(lightAt(o(null),0,6).shadow,0);
});
test('a dark room is dark inside and not outside', () => {
  const o={dark:[{s0:0,s1:50,x0:-20,x1:20,level:.3}],ground:flat};
  assert.ok(Math.abs(lightAt(o,25,0).level-.3)<1e-6);assert.equal(lightAt(o,80,0).level,1);
});
test('every lit material asks this file, and all of them share one picture', () => {
  assert.ok(Number.isInteger(SPAN/SIDE)&&N*CELL===SPAN);
  assert.equal(T.ShaderChunk.lights_fragment_end.split('place_lieOf.x>0.').length,2);
  for(const k of ['phong','lambert','standard','physical']){const u=T.UniformsUtils.clone(T.ShaderLib[k].uniforms);for(const n in LIT)assert.equal(u[n].value,LIT[n].value,k+' '+n);}
});
test('on a real trail the trees and the lodge shade the snow, and it is off when nothing is set', () => {
  const course=makeCourse(MOUNTAIN), trees=[{x:course.centre(200)+30,z:200,k:1.5}], mountain={hall:false,ground:(s,x)=>course.height(s,x),group:{traverse(f){f({trees});}}};
  const p=litBy(course,mountain);assert.ok(p.near(200,course.centre(200)+30,40).length>=1);assert.equal(p.lamps.length,0);
  const beside=lightAt({...p,sun:[-.72,.52,.3],blocks:p.near(200,course.centre(200)+30,60)},200,course.centre(200)+34);assert.ok(beside.shadow>.5);
  assert.equal(litBy(course,{...mountain,hall:true}),null,'halls have a light of their own');
  const place=makePlace();place.set(p,[-.72,.52,.3]);assert.ok(place.on);const t=performance.now();place.follow(200,0);for(let i=0;i<500;i++)place.follow(200,0);assert.ok(performance.now()-t<6000);
  place.set(null);assert.equal(place.on,false);assert.equal(LIT.place_lieOf.value.x,0);
});
