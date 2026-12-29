import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,COVER,depthOf} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {cover,makeTrench,makeClouds} from '../public/powder.js';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
const hill=plainSlope(14), on=soft=>({...hill,snow:()=>soft});
const ride=(soft,o={},seconds=2,each)=>{const c=on(soft), p=Object.assign(spawn(c,50,0),{going:true,v:12,level:'advanced',soft},o);for(let t=0;t<seconds;t+=1/60){each?.(p,t);advance(p,c,1/60,p.board);}return p;};

test('Deep snow lies on untouched snow only, never on the trail',()=>{
  for(const soft of [0,.2,.3])assert.equal(cover(soft,40,5),0);
  for(let s=0;s<60;s+=1.7)assert.ok(Math.abs(cover(1,s,s*.6)-COVER)<=.051);
  assert.ok(depthOf(.5)>0&&depthOf(.5)<.4);
});
test('Speed floats you up, and going slowly you sink',()=>{
  const slow=ride(1,{v:3},.8,p=>{p.v=3;}), fast=ride(1,{v:16},2,p=>{p.v=16;});
  assert.ok(slow.sink>fast.sink+.1,`${slow.sink} ${fast.sink}`);assert.equal(ride(0).sink,0);
});
test('Each turn presses you in, and you float back up between them',()=>{
  const deep=[], light=[];ride(1,{},7,(p,t)=>{p.v=12;p.move=Math.sign(Math.sin(t*2.4))*.8;if(t>1)(Math.abs(p.edge)>.7?deep:Math.abs(p.edge)<.15?light:[]).push(p.sink);});
  const mean=a=>a.reduce((x,y)=>x+y,0)/a.length;assert.ok(deep.length>20&&light.length>5);
  assert.ok(Math.max(...deep)-Math.min(...light)>.09,`${Math.max(...deep)} ${Math.min(...light)}`);assert.ok(mean(deep)>mean(light));
});
test('The trench is as deep as your feet, has raised sides, and is only as long as its last slices',()=>{
  const scene=new THREE.Scene(), t=makeTrench(scene,new THREE.MeshBasicMaterial(),()=>5,new THREE.Vector3(-.7,.5,.3)), o=z=>({x:0,z,vx:0,vz:1,w:.3,d:.4,floor:1,left:.1,right:.2});
  for(let z=0;z<200;z+=.2)t.cut(o(z));t.cut(null);
  const p=scene.children[0].geometry.attributes.position, y=Array.from({length:p.count},(_,i)=>p.getY(i)), z=Array.from({length:p.count},(_,i)=>p.getZ(i));
  assert.ok(y.every(Number.isFinite));assert.ok(Math.min(...y)<4.65&&Math.min(...y)>4.4);assert.ok(Math.max(...y)>5.1&&Math.max(...y)<5.5);
  assert.ok(Math.max(...z)-Math.min(...z)<130);t.clear();assert.equal(Math.max(...p.array),0);
});

test('two ski grooves remain distinct after loose snow settles, a board leaves one base',()=>{
  function centreRise(floor){
    const scene=new THREE.Scene();
    const t=makeTrench(scene,new THREE.MeshBasicMaterial(),()=>1,new THREE.Vector3(-.7,.5,.3));
    for(let z=0;z<14;z+=.36)t.cut({x:0,z,vx:0,vz:1,w:.32,d:.32,floor,left:.08,right:.12});
    const p=scene.children[0].geometry.attributes.position;
    let sum=0,n=0;
    for(let i=7;i<p.count;i+=15)if(p.getZ(i)>2&&p.getZ(i)<10){
      sum+=p.getY(i)-(p.getY(i-1)+p.getY(i+1))*.5;n++;
    }
    t.dispose();assert.ok(n>10);return sum/n;
  }
  assert.ok(centreRise(.9)>.02);
  assert.ok(Math.abs(centreRise(1.02))<.012);
});

test('tip spray follows ski spacing, stays finite on expiry and clears for a new run',()=>{
  const scene=new THREE.Scene(),snow=makeClouds(scene),a=snow.points.geometry.attributes;
  const tip={x:3,y:1,z:0,vx:12,vz:0,half:.17,k:1};
  snow.tips(tip);snow.tips(tip);
  assert.ok(Math.abs(a.position.getZ(1)-.17)<.001);
  assert.ok(Math.abs(a.position.getZ(2)+.17)<.001);
  snow.step(.05);snow.step(1);
  assert.ok(a.look.array.every(Number.isFinite));
  assert.ok(a.position.getY(1)<-50);
  snow.clear();assert.ok(a.look.array.every(x=>x===0));
  snow.tips({...tip,board:true});
  assert.ok(Math.abs(a.position.getZ(3))<=.171);
});

test('nearby riders share a bounded spray budget and do not use the main rider allowance',()=>{
  const scene=new THREE.Scene(),snow=makeClouds(scene),a=snow.points.geometry.attributes;
  const turn={x:0,y:1,z:0,vx:0,vz:12,v:12,deep:1,edge:1,side:[1,0],half:.2};
  for(let i=0;i<50;i++)snow.ride({...turn,few:true});
  const active=()=>a.look.array.filter((x,i)=>i%4===0&&x>0).length;
  assert.equal(active(),3);
  snow.ride(turn);assert.equal(active(),8);
  snow.step(1/60);
  for(let i=0;i<10;i++)snow.ride({...turn,few:true});
  assert.equal(active(),10);
  assert.equal(scene.children.length,1);
  assert.equal(a.position.count,640);
});
