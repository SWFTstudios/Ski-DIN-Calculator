import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {bento,FRONT,MORE,RIDER_LINKS,icon}=createRequire(import.meta.url)('../public/pausedeck.js');
test('Every tile gets a place in the grid once, the first ones biggest',()=>{
  for(const list of [...Object.values(FRONT),...[1,2,3,5,7,9].map(n=>FRONT.solo.slice(0,n))]){const b=bento(list);assert.deepEqual([b.big,...b.beside,...b.mid,...b.small],list);assert.ok(b.mid.length<=4);}
  assert.equal(bento(FRONT.solo).big,'page:map');assert.equal(bento(FRONT.multi).big,'page:online');
});
test('The first screen stays short, and Gear is under Rider, with a drawing on each',()=>{
  for(const side of ['solo','multi']){const all=[...FRONT[side],...MORE[side]];assert.ok(FRONT[side].length<=8);assert.equal(FRONT[side].at(-1),'more');assert.equal(new Set(all).size,all.length,'nothing twice');
    for(const k of ['settings','controls','learn','rider','film'])assert.ok(all.includes(k),k);
    assert.ok(RIDER_LINKS.includes('go:gear'));
    for(const k of RIDER_LINKS)assert.ok(!all.includes(k),'Rider links belong inside Rider');
    const seen=all.map(k=>icon(k.split(':').pop()));for(const k of all)assert.notEqual(icon(k.split(':').pop()),k==='settings'?'':icon('settings'),k+' has no drawing of its own');assert.equal(new Set(seen).size,seen.length,'no two look the same');}
});
