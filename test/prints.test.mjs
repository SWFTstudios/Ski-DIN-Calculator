// Prints in the snow and snow on clothes: a boot stays where it is put, a print is as deep as the snow, and powder cakes and shakes off.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {makePrints,onSquare} from '../public/prints.js';
import {makeCaked} from '../public/caked.js';
import {gait,legAt} from '../public/freeride.js';

test('a planted boot stands still on the snow, walking, running, wading and crawling',()=>{
  for(const p of [{},{run:true},{wade:1},{prone:1},{haul:true,wade:.5}]){
    p.prone??=0;const g=gait(p), at=a=>legAt(a,g.share,p.wade||0).z*g.reach, half=(1-g.share)*Math.PI, dt=.01;
    assert.ok(g.pace>0&&g.beat>0&&g.reach>.05&&g.reach<.75,JSON.stringify(g));
    for(let a=half+.05;a<2*Math.PI-half-.1;a+=.2)assert.ok(Math.abs((at(a+g.beat*dt)-at(a))/dt+g.pace)<.02,'the boot slides');
    let was=at(-Math.PI);for(let a=-Math.PI;a<Math.PI;a+=.02){const z=at(a);assert.ok(Math.abs(z-was)<.09,'the leg jumps');was=z;}
  }
  assert.ok(gait({wade:1,prone:0}).pace<gait({prone:0}).pace);assert.ok(legAt(0,.56).up>.9);assert.equal(legAt(Math.PI,.56).up,0);
});

const world=(depth=0)=>{const scene=new THREE.Scene();return {scene,prints:makePrints(scene,new THREE.MeshLambertMaterial(),()=>depth,new THREE.Vector3(.4,.7,.5).normalize())};};
const DT=1/60;
test('one step leaves one print, as deep as the boot went',()=>{
  for(const [snow,deep] of [[0,.02],[.3,.3]]){
    const {prints}=world(snow), own={};
    prints.touch(own,'l','ski',0,.5,0,0,DT);assert.equal(prints.count,0,'a boot in the air leaves nothing');
    for(let i=0;i<20;i++)prints.touch(own,'l','ski',0,0,0,0,DT,{least:-.025});
    assert.equal(prints.count,1);assert.ok(Math.abs(prints.made[0].d-deep)<.01,'depth '+prints.made[0].d);
    const out=prints.touch(own,'l','ski',0,.5,.1,0,DT);assert.ok(out<0,'pulling out says so');
    for(let i=0;i<3;i++)prints.touch(own,'l','ski',0,0,.8,0,DT,{least:-.025});assert.equal(prints.count,2);
    prints.clear();assert.equal(prints.count,0);prints.touch(own,'l','ski',0,0,.8,0,DT,{least:-.025});assert.equal(prints.count,1,'it can print again after a restart');
  }
});
test('the prints never run out of room, and every corner is a real number',()=>{
  const {scene,prints}=world(.2), own={};
  for(let i=0;i<400;i++){const kind=['ski','board','hand','knee','seat','side'][i%6];prints.touch(own,'a',kind,0,0,i,i,DT);prints.touch(own,'a',kind,0,0,i,i,DT);prints.touch(own,'a',kind,0,1,i,i,DT);}
  assert.ok(prints.count<=150&&prints.count>100);
  scene.traverse(o=>{if(!o.geometry)return;for(const k of ['position','normal','color','uv'])assert.ok(o.geometry.attributes[k].array.every(Number.isFinite),k);});
  prints.dispose();assert.equal(scene.children.length,0);
});
test('snowfall fills prints in',()=>{const {prints}=world(.2), own={};for(let i=0;i<3;i++)prints.touch(own,'a','ski',0,0,0,0,DT);const d=prints.made[0].d;for(let i=0;i<600;i++)prints.age(DT,1);assert.ok(prints.made[0].d<d*.6);});
test('the floor of a print follows the drawn hill',()=>{const pos=[0,0,0, 0,0,1, 1,1,0, 1,3,1];assert.equal(onSquare(pos,0,1,2,3,.5,.25),.5);assert.ok(Math.abs(onSquare(pos,0,1,2,3,1,1)-3)<1e-9);});

test('powder cakes on the legs, a fall on the side you land on, and riding shakes it off',()=>{
  const c=makeCaked(), go=(secs,p,thick=0,fall=0)=>{for(let t=0;t<secs;t+=DT)c.step(DT,p,thick,fall);};
  go(10,{surface:'foot',foot:true,v:1.5},0);assert.ok(c.on.shins<.01,'nothing sticks on a groomed trail');
  go(10,{surface:'foot',foot:true,v:1.5},1);const legs=c.on.shins;assert.ok(legs>.5&&c.high>.4);assert.ok(c.on.back<.05);
  go(30,{surface:'snow',v:14},0);assert.ok(c.on.shins<legs*.5);
  c.clear();go(1.5,{surface:'snow',v:5,slideV:6,tumble:1,fallSide:1,hurt:.3},1);assert.ok(c.on.left>.4&&c.on.right<.1);
  c.clear();go(60,{surface:'snow',v:0},0,1);assert.ok(c.on.crown>.5&&c.on.shins<.1,'snowfall settles on the hat');
  for(const k in c.on)assert.ok(c.on[k]>=0&&c.on[k]<=1);
});

test('nobody starts out snowy, even before the first step',()=>{
  const {u,much}=makeCaked();for(const k in u)assert.deepEqual(u[k].value.toArray(),[0,0,0,0],k);for(const k in much)assert.equal(much[k].value,0,k);
});
