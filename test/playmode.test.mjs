import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {modeOf,strip}=createRequire(import.meta.url)('../public/playmode.js');
test('It says who you are playing with',()=>{
  assert.equal(modeOf({}).id,'solo');assert.equal(modeOf({split:true,code:'ABC234',joined:true}).id,'split');
  const on=modeOf({code:'ABC234',joined:true,others:2});assert.equal(on.id,'online');assert.match(on.line,/^3 of you/);assert.ok(on.live);
  assert.match(modeOf({code:'ABC234',joined:true}).line,/Nobody else/);const lost=modeOf({code:'ABC234',others:2});assert.match(lost.line,/Connecting/);assert.ok(!lost.live,'no green light without a connection');
  assert.match(modeOf({lobby:true,code:'x',joined:true}).line,/shared mountain/);assert.match(modeOf({contest:true}).line,/contest/);
});
test('Exactly one way to play is lit, and leaving a group asks first',()=>{
  for(const now of [{},{split:true},{code:'ABC234'}]){const m=modeOf(now), h=strip(m);assert.equal(h.match(/aria-pressed="true"/g).length,1);assert.ok(h.includes(`data-mode="${m.id}" aria-pressed="true"`));}
  assert.ok(!strip(modeOf({code:'A'}),{leaving:true}).includes('data-mode="solo"'));assert.ok(!strip(modeOf({lesson:true}),{fixed:true}).includes('<button'));
});
