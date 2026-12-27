// Markers on jumps, rails, trees and trail edges: they speak up in time, point the right way, and stand on the right trail.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,levelOf} from '../public/course.js';
import {spawn} from '../public/freeride.js';
import {featuresAhead,hazardAhead} from '../public/marks.js';
import './fixtures/load-runs.mjs';
const roam=makeCourse(RUNS.copproam), at=(o,v=12)=>({s:o.s,x:o.x,base:o.base||0,turn:0,v,surface:'snow'});
test('Every jump and rail on Steez Mountain is announced at least two seconds before you reach it, and never once it is behind you',()=>{
  const c=makeCourse(RUNS.laps);
  for(const v of [5,12,20])for(const f of c.features){
    const found=s=>featuresAhead({course:c,p:{...spawn(c,s,f.x),v}},9);
    assert.ok(found(f.s-Math.max(12,v*2)).some(o=>Math.abs(o.x-f.x)<.01&&o.s>=f.s),`${f.name} at ${v} m/s`);
    assert.ok(!found(f.s+2).some(o=>o.key===f.kind+f.s+','+f.x),f.name+' behind');
  }
  const row=featuresAhead({course:c,p:{...spawn(c,180,8),v:12}},2);assert.equal(row.length,2);assert.equal(row[0].name,'Flat rail');assert.equal(row[0].short,'Rail');
  assert.equal(featuresAhead({course:c,p:{...spawn(c,270,0),v:12}},3)[0].short,'M jump');
});
test('Riding at a tree warns you in time, and the way it sends you is clear of that tree',()=>{
  let n=0;
  for(let i=100;i<700&&n<200;i+=7)for(let j=100;j<600&&n<200;j+=11){
    const t=roam.tree(i,j);if(!t)continue;n++;const base=roam.down(t.s,t.x,0), c=Math.cos(base), k=Math.sin(base), side=n%2?.5:-.5;
    // Ten metres up the hill, with the tree half a metre to one side of the line.
    const p=at({s:t.s-10*c+side*k,x:t.x-10*k-side*c,base},14), d=hazardAhead({course:roam,p});assert.ok(d,'a warning');assert.ok(d.far<11);
    if(d.s===t.s)assert.equal(d.go,side>0?-1:1);
  }
  assert.ok(n>100);
  for(const f of [{foot:true},{surface:'air'},{v:2}])assert.equal(hazardAhead({course:roam,p:{...at(roam.start),...f}}),null);
});
test('Down the middle of an open trail there is nothing to warn about',()=>{
  let warned=0, n=0;for(const t of roam.trails.filter(t=>t.title&&!t.wild&&t.p.length>12))for(let i=2;i<t.p.length-6;i+=4){n++;const d=hazardAhead({course:roam,p:at({s:t.p[i][0],x:t.p[i][1],base:t.dir[i]},9)});warned+=!!d;}
  assert.ok(warned<n*.05,`${warned} of ${n}`);
});
test('Side hits ahead are marked in free roam',()=>{
  let n=0;for(const h of roam.hits.slice(0,80)){const p=at({s:h.s-25*h.c,x:h.x-25*h.n,base:h.way},12);n+=featuresAhead({course:roam,p}).some(o=>o.key==='hit'+h.s+','+h.x);}assert.ok(n>70,n+' of 80');
});
test('Trail poles know their color',()=>{assert.equal(levelOf('coppandysencore'),'blue');assert.equal(levelOf('laps'),'');});
