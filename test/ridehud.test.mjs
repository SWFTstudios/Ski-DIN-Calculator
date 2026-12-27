import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {signFade} from '../public/marks.js';
const {SPEED,makeTally,popLoad,makeGoing}=createRequire(import.meta.url)('../public/ridehud.js');
test('Speed reads in km/h or mph, and anything unknown is km/h',()=>{
  SPEED.use('mph');assert.equal(SPEED.text(11.1),'25 mph');SPEED.use('kmh');assert.equal(SPEED.text(11.1),'40 km/h');SPEED.use('toString');assert.equal(SPEED.unit,'kmh');SPEED.use(undefined);assert.equal(SPEED.name,'km/h');
});
test('The total counts up to exactly what was earned, also when tricks overlap, and a new run starts at once',()=>{
  const t=makeTally();assert.equal(t.more(0),0);
  assert.equal(t.more(450),450);t.add(450,1);assert.equal(t.at(.9),0);const mid=t.at(1.2);assert.ok(mid>0&&mid<450);
  assert.equal(t.more(1070),620);t.add(620,1.3);let was=mid;for(let s=1.2;s<2;s+=.016){const n=t.at(s);assert.ok(n>=was);was=n;}
  assert.equal(t.at(2.5),1070);assert.equal(t.busy,false);
  t.more(1100);t.add(30,9);assert.equal(t.more(0),0);assert.equal(t.at(9),0);
});
test('The pop bar fills with the crouch and says when to let go',()=>{
  const p={low:true,surface:'snow',crouch:.5,lipIn:null,rail:null};
  assert.ok(Math.abs(popLoad(p).fill-.525)<1e-9);assert.equal(popLoad(p).now,false);assert.equal(popLoad({...p,lipIn:.05}).now,true);
  assert.equal(popLoad({...p,surface:'air'}).fill,0);assert.equal(popLoad({...p,rail:{}},.1).now,true);
});
test('The bars leave as you ride off and wait a moment before they come back',()=>{
  const go=makeGoing(),p={going:false,v:0,surface:'snow'};assert.equal(go(p,.02),false);p.going=true;p.v=3;assert.equal(go(p,.02),true);
  p.v=.2;assert.equal(go(p,.5),true);assert.equal(go(p,1),false);p.v=5;p.done=true;assert.equal(go(p,.02),false);
});
test('A sign is full while you still have time to choose and gone before it covers the feature',()=>{
  assert.equal(signFade(60,15),1);assert.equal(signFade(9,15),0);const mid=signFade(19,15);assert.ok(mid>0&&mid<1);assert.equal(signFade(40,0),1);
});
