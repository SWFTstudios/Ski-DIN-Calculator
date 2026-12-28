import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {bento,FRONT}=createRequire(import.meta.url)('../public/pausedeck.js');
test('Every tile gets a place in the grid once, the first ones biggest',()=>{
  for(const list of [...Object.values(FRONT),...[1,2,3,5,7,9].map(n=>FRONT.solo.slice(0,n))]){const b=bento(list);assert.deepEqual([b.big,...b.beside,...b.mid,...b.small],list);assert.ok(b.mid.length<=4);}
  assert.equal(bento(FRONT.solo).big,'page:map');assert.equal(bento(FRONT.multi).big,'page:online');
});
