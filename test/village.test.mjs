import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {RUNS,makeCourse} from '../public/course.js';
import {villageOf,nearest} from '../public/village.js';
const inside=(w,s,x,m=0)=>{const a=s-w.s,b=x-w.x,c=Math.cos(w.way),n=Math.sin(w.way);return Math.abs(b*c-a*n)<w.w/2+m&&Math.abs(a*c+b*n)<w.d/2+m;};
const corners=w=>[[1,1],[1,-1],[-1,1],[-1,-1]].map(([p,q])=>{const z=p*w.d/2,y=q*w.w/2,c=Math.cos(w.way),n=Math.sin(w.way);return [w.s+z*c-y*n,w.x+z*n+y*c];});
// One course for each different base, and every mountain you can ride anywhere on.
const seen=new Map();for(const [id,r] of Object.entries(RUNS)){const k=r.open?id:r.decor.indoor?'hall':r.decor.lodge;if(!seen.has(k))seen.set(k,{r,c:makeCourse({...r,id})});}
const DO=['sit','eat','stand','warm','dance','dj','serve','queue','rack','door','throw','pose','photo','build','stroll'];
test('Every mountain outside has somewhere to go at the bottom, and the hall has its own',()=>{
  for(const [k,{r,c}] of seen){const v=villageOf(c);if(r.decor.indoor||r.decor.city){assert.equal(v,null,k);continue;}
    assert.ok(v?.bases.length,`${k} has a base`);assert.ok(v.bases.some(b=>b.spots.length>=8),`${k} has places to sit and stand`);assert.equal(villageOf(c),v,'worked out once');}
});
test('Places for people are open ground, apart from each other, and told in the agreed way',()=>{
  for(const [k,{c}] of seen){const v=villageOf(c);if(!v)continue;
    for(const b of v.bases)for(const [i,p] of b.spots.entries()){
      assert.ok(DO.includes(p.do),`${k} ${p.do}`);assert.ok([p.s,p.x,p.way].every(Number.isFinite),k);
      if(!p.y&&!['serve','dj'].includes(p.do))for(const w of b.walls)assert.ok(!inside(w,p.s,p.x,-.05),`${k} ${b.name}: ${p.group} ${p.do} stands in a wall`);
      for(let j=0;j<i;j++)assert.ok(Math.hypot(p.s-b.spots[j].s,p.x-b.spots[j].x)>=.45||(p.y||0)!==(b.spots[j].y||0),`${k} ${b.name}: two people in one place, ${p.group}`);
    }}
});
test('Buildings do not run through each other, and leave the way in from the hill open',()=>{
  for(const [k,{r,c}] of seen){const v=villageOf(c);if(!v)continue;
    for(const b of v.bases)for(const [i,w] of b.walls.entries())for(let j=0;j<i;j++)assert.ok(!corners(w).some(([s,x])=>inside(b.walls[j],s,x)),`${k} ${b.name}: walls ${i} and ${j}`);
    if(!r.open)for(const w of v.walls)for(let s=c.finish;s<c.finish+30;s+=2)for(const x of [-3,0,3])assert.ok(!inside(w,s,x,.5),`${k}: a wall across the finish`);}
});
test('The ground at the base is level enough to sit on',()=>{
  for(const [k,{r,c}] of seen){const v=villageOf(c);if(!v)continue;
    for(const b of v.bases)for(const p of b.spots.filter(p=>['sit','eat','dance'].includes(p.do)))assert.ok(Math.abs(c.height(p.s,p.x+.5)-c.height(p.s,p.x-.5))<.2,`${k} ${b.name}: ${p.group} leans`);}
});
test('The nearest base is the one you are at',()=>{for(const [,{c}] of seen){const v=villageOf(c);if(v)for(const b of v.bases)assert.equal(nearest(v,b.s,b.x).base,b);}assert.equal(nearest(null,0,0),null);});
