// Trees never hide the rider from the cameras that follow them, and thin out in front of where they are going.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {RICH,seePast,CHASED,FILMED} from '../public/rich.js';
const at=new T.Vector3(3,10,50), from=d=>new T.Vector3(3,10,50-d), way=[0,-.3,1];
test('Every following camera is cleared up to the rider, the far one at full speed too',()=>{
  for(const d of [3.5,6,11.5,16,20]){seePast(from(d),at,way);assert.ok(Math.abs(RICH.clear.value-(d-.6))<1e-6,d+' m');assert.ok(RICH.ahead.value.w>.5&&RICH.ahead.value.w<1,'the branches ahead stay faintly there');assert.ok(RICH.ahead.value.z>at.z);}
  seePast(from(CHASED+2),at,way);assert.equal(RICH.clear.value,0);assert.equal(RICH.ahead.value.w,0);
});
test('Film cameras only clear what is close, and through your own eyes trees stay solid',()=>{
  seePast(from(FILMED-2),at);assert.ok(RICH.clear.value>0);assert.equal(RICH.ahead.value.w,0);
  seePast(from(FILMED+3),at);assert.equal(RICH.clear.value,0);
  seePast(from(4),at,way);seePast(from(4),at,null,false);assert.equal(RICH.clear.value,0);assert.equal(RICH.ahead.value.w,0);
});
