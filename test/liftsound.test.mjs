import test from 'node:test';import assert from 'node:assert/strict';
import {RUNS,roamOf,makeCourse} from '../public/course.js';import {liftLine} from '../public/liftline.js';
import {makeLiftEar,knocks,WHEELS} from '../public/liftsound.js';import {mix,liftEvents} from '../public/sound.js';import {spawn} from '../public/freeride.js';
import {makeRide,END} from '../public/rideup.js';import './fixtures/load-runs.mjs';
const c=makeCourse(RUNS[roamOf('mammoth')]), lines=c.lifts.filter(l=>!l.carpet&&l.long>300).map(l=>liftLine(c,l)), L=lines[0], side={x:1,y:0,z:0}, env={down:.3,off:-9,snow:'auto'};
test('each chair knocks once over every wheel, then it is quiet until the next one',()=>{
  const a=L.along[3];assert.equal(knocks(L,a,L.gap*5+a+1)-knocks(L,a,a+1),5*WHEELS);
  let was=knocks(L,a,0), quiet=0, most=0;for(let d=0;d<L.gap*3;d+=.05){const n=knocks(L,a,d);assert.ok(n>=was&&n-was<=1);quiet=n===was?quiet+.05:0;most=Math.max(most,quiet);was=n;}
  assert.ok(most>L.gap*.5);
});
test('a tower is loud when you stand by it, and a lift far away is silent',()=>{
  const ear=makeLiftEar(), p=L.pts[4], near=ear.step([L],()=>0,[p[0]+3,p[1]-6,p[2]],side);
  assert.ok(near.wheels>.4&&near.cable>.3&&near.wheelsPan<0);assert.equal(ear.step([L],()=>0,[p[0]+3000,p[1],p[2]],side),null);
  const foot=L.pts[0];assert.ok(ear.step([L],()=>0,[foot[0],foot[1],foot[2]+4],side).motor>.7);
  let n=0;const again=makeLiftEar();for(let t=0;t<20;t+=1/60)n+=again.step([L],()=>t*L.speed,[p[0],p[1]-5,p[2]],side).knocks;
  assert.ok(Math.abs(n-2*WHEELS*20*L.speed/L.gap)<=2*WHEELS,'the knocks keep up with the chairs');
});
test('riding up you hear the wind, the bar or the doors once, and snow only as you glide off',()=>{
  const at=seat=>mix(spawn(c,50,0),{...env,seat,lifts:{cable:.5,wheels:.2,motor:0,pan:0,wheelsPan:0,speed:5}}), sit={cabin:false,inside:false,bar:0,open:false,slide:0};
  assert.ok(at(sit).wind>.1&&at(sit).glide===0&&at({...sit,slide:1}).glide>.1);assert.ok(at({...sit,cabin:true,inside:true}).wind<at(sit).wind*.4);
  for(const [k,v] of Object.entries(at(sit)))assert.ok(Number.isFinite(v),k);
  const plan=makeRide({line:L,ground:(x,z)=>c.ground(z,x)});let was=null;const heard=[];for(let t=0;t<END;t+=1/60){const seat={cabin:false,bar:plan.bar(t),open:false};heard.push(...liftEvents(was,seat).map(e=>e[0]));was=seat;}
  assert.deepEqual(heard,['bar']);assert.deepEqual(liftEvents({cabin:true,bar:0,open:false},{cabin:true,bar:0,open:true}).map(e=>e[0]),['door']);
});
