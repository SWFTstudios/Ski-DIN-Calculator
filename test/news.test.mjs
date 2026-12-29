import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {ID,KEY,SLIDES,comesFirst,deck,seen,slidesFor,unseen} from '../public/news.js';
test('The slides show once, and again for the next update',()=>{
  const m=new Map(), store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  assert.ok(unseen(store));seen(store);assert.ok(!unseen(store));assert.equal(m.get(KEY),ID);
  m.set(KEY,'2026-01-01');assert.ok(unseen(store));
  assert.ok(!unseen({getItem(){throw Error('private window');}}),'never every single time where nothing can be kept');
});
test('A link to a friend or a lesson is not held up',()=>{
  for(const h of ['','#ride','#start'])assert.ok(comesFirst(h),h);
  for(const h of ['#join-ABCD','#lesson-welcome','#pov-180','#ghost-1','#story'])assert.ok(!comesFirst(h),h);
});
test('A slide for something that is not there yet stays away, and every picture exists',()=>{
  assert.equal(slidesFor(()=>false,false).length,SLIDES.filter(s=>!s.needs).length);assert.equal(slidesFor(()=>true,false).length,SLIDES.length);
  assert.ok(slidesFor(()=>true,true).some(s=>/press J/.test(s.line)));
  for(const s of SLIDES)assert.ok(existsSync(new URL('../public'+s.pic,import.meta.url)),s.pic);
  assert.equal(deck(SLIDES,x=>x).match(/<article/g).length,SLIDES.length);
});
