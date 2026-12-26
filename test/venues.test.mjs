// The parks laid out by hand in tools/venues.mjs: the contest courses at Buttermilk and three of Copper's parks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,TRAIL,RUNS} from '../public/course.js';
import {spawn,advance,pop} from '../public/freeride.js';
import {VENUES} from '../tools/venues.mjs';
import './fixtures/load-runs.mjs';
test('Each park has what was laid out for it',()=>{
  for(const [id,{features}] of Object.entries(VENUES))assert.deepEqual(makeCourse(TRAIL[id]).features.map(f=>f.name).sort(),features.map(f=>f.name).sort(),id);
});
test('The contest courses have their published sizes',()=>{
  const slope=makeCourse(TRAIL.bttrslopestyle), jumps=slope.features.filter(f=>f.kind==='jump'&&f.x===0), rails=new Set(slope.rails.map(f=>f.s));
  assert.equal(jumps.length,3);assert.equal(rails.size,3);assert.ok(Math.max(...rails)<jumps[0].s);
  assert.equal(jumps[2].table,23);assert.equal(makeCourse(TRAIL.bttrbigair).features[0].table,23);
  const p=makeCourse(TRAIL.bttrsuperpipe).pipes[0];assert.equal(p.long,173);assert.equal(p.tall,6.7);
});
test('Every jump can be rolled and popped at the speed the hill gives, at every level',()=>{
  for(const id of Object.keys(VENUES)){
    const c=makeCourse(TRAIL[id]);
    for(const f of c.features.filter(f=>f.kind==='jump'))for(const level of ['beginner','advanced'])for(const popped of [false,true]){
      const pipe=c.pipes.find(g=>g.s<f.s), p=Object.assign(spawn(c,pipe?pipe.s+pipe.end+8:4,f.x),{going:true,v:pipe?10:2,level});let done=!popped,air=0;
      for(let t=0;t<90&&p.s<f.s+f.end+15;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;if(!done&&p.s>f.s+f.lip-1.5&&p.surface==='snow'){pop(p,c);done=true;}advance(p,c,1/120);if(p.surface==='air'&&p.s>f.s+f.lip-1)air+=1/120;}
      assert.equal(p.stats.falls,0,`${id} ${f.name} ${level} ${popped}`);assert.ok(air>(f.size==='XL'?1.6:.6),`${id} ${f.name}: ${air}`);
    }
  }
});
test('The 13 ft halfpipe is a smaller one of the same shape, and sends you over both lips',()=>{
  const c=makeCourse(TRAIL.copppipedream), f=c.pipes[0];
  assert.ok(Math.abs(f.tall-13*.3048)<.05);assert.ok(Math.abs(c.height(f.s+60,f.x+f.half+1)-c.height(f.s+60,f.x)-f.tall)<.4);
  for(const board of [false,true]){
    const p=Object.assign(spawn(c,f.s-30,0),{going:true,v:6,level:'beginner',board}), sides=new Set();let high=0;
    for(let t=0;t<60&&p.s<f.s+f.end;t+=1/120){p.move=p.pipe&&p.surface==='snow'&&Math.abs(p.turn)<.4?.95:0;advance(p,c,1/120);if(p.offLip&&p.surface==='air'){sides.add(Math.sign(p.x));high=Math.max(high,p.y-c.base(p.s)-f.tall);}}
    assert.equal(p.stats.falls,0);assert.equal(sides.size,2);assert.ok(high>.5&&high<3,'height '+high);
  }
});
