import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {modeOf,sides,sideOf,status}=createRequire(import.meta.url)('../public/playmode.js');
test('It says who you are playing with',()=>{
  assert.equal(modeOf({}).id,'solo');assert.equal(modeOf({split:true,code:'ABC234',joined:true}).id,'split');
  const on=modeOf({code:'ABC234',joined:true,others:2});assert.equal(on.id,'online');assert.match(on.line,/^3 of you/);assert.ok(on.live);
  assert.match(modeOf({code:'ABC234',joined:true}).line,/Nobody else/);const lost=modeOf({code:'ABC234',others:2});assert.match(lost.line,/Connecting/);assert.ok(!lost.live,'no green light without a connection');
  assert.match(modeOf({lobby:true,code:'x',joined:true}).line,/shared mountain/);assert.match(modeOf({contest:true}).line,/contest/);
});
test('The switch lights the menu you look at, and leaving a group asks first',()=>{
  for(const [now,side] of [[{},'solo'],[{split:true},'multi'],[{code:'ABC234'},'multi']]){const on=sideOf(modeOf(now)), h=sides(on);assert.equal(on,side);assert.equal(h.match(/aria-pressed="true"/g).length,1);assert.ok(h.includes(`data-side="${side}" aria-pressed="true"`));}
  assert.ok(!status(modeOf({})).includes('<button'),'nothing to leave when you ride alone');assert.match(status(modeOf({split:true})),/End split screen/);assert.match(status(modeOf({code:'A'})),/Leave group/);
  assert.ok(!status(modeOf({code:'A'}),{leaving:true}).includes('data-mode="solo"'));assert.ok(!status(modeOf({code:'A'}),{fixed:true}).includes('<button'));
});
