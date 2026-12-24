import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCourse,BRECK} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
const c=makeCourse(BRECK), bare=makeCourse({...BRECK,features:[]});
const go=(course,s,x,v,gas=0)=>{const p=Object.assign(spawn(course,s,x),{going:true,v,gas,level:'advanced',grade:course.pitch(s)});p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};

test('The real hill keeps its measured drop, steepness and halfpipe',()=>{
  const drop=c.base(0)-c.base(c.finish);
  assert.ok(Math.abs(drop-184)<3,'drop '+drop);
  // The survey reads 16 to 17 degrees beside the pipe, and walls of 4 to 7 m either side of its floor.
  const fall=Math.atan((bare.height(120,20)-bare.height(230,20))/110)*180/Math.PI;assert.ok(fall>14&&fall<19,'slope '+fall);
  for(const s of [150,180,210]){
    const floor=bare.height(s,0), rim=side=>Math.max(...Array.from({length:22},(_,i)=>bare.height(s,side*(8+i))))-floor;
    assert.ok(rim(1)>4&&rim(1)<8,`left wall ${rim(1)} at ${s}`);assert.ok(rim(-1)>2&&rim(-1)<7,`right wall ${rim(-1)} at ${s}`);
  }
});
test('Real ground has no cracks, and the finish is close to flat',()=>{
  for(let x=-14;x<=14;x+=3.5)for(let s=1;s<c.length;s+=.5){
    const step=Math.abs(c.height(s+.05,x)-c.height(s,x));
    assert.ok(step<.35||c.features.some(f=>f.kind==='jump'&&Math.abs(s-f.s-f.lip)<.3),`step ${step} at ${s},${x}`);
  }
  assert.ok(Math.abs(c.pitch(c.length-5))<.08);
});
test('Letting it run gives real trail speeds and never throws a rider off bare snow',()=>{
  const p=go(bare,4,0,2);let top=0,t=0;
  while(!p.done&&t<90){advance(p,bare,1/60);t+=1/60;top=Math.max(top,p.v);assert.equal(p.surface,'snow','left the snow at '+p.s);}
  assert.ok(p.done);assert.ok(top>19&&top<26,'top speed '+top); // 70 to 90 km/h, standing up
});
test('Every jump fits the speed this hill gives: over the table, onto the first half of the landing',()=>{
  for(const f of c.features.filter(f=>f.kind==='jump')){
    const run=go(bare,4,0,2);while(run.s<f.s-15)advance(run,bare,1/120);
    const p=go(c,f.s-15,f.x,run.v);let flew=false;
    for(let i=0;i<1200;i++){advance(p,c,1/120);if(p.surface==='air'&&p.s>f.s+f.lip)flew=true;else if(flew)break;}
    const into=(p.s-f.s-f.knuckle)/f.land;assert.ok(into>.05&&into<.55,`${f.name} at ${run.v.toFixed(1)} m/s: ${into}`);assert.equal(p.stats.falls,0,f.name);
  }
});
test('The terrain file is served and saved for offline use',()=>{
  for(const f of ['src/worker.js','public/sw.js'])assert.ok(readFileSync(f,'utf8').includes("'/freeway.js'"),f);
});
