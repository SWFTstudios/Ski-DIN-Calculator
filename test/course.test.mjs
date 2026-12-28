import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCourse,MOUNTAIN,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {PARTS,advice,phase,reading} from '../public/coach.js';
import {makeRider,RUN} from '../public/rider.js';
import {createRequire} from 'node:module';
const TRICKS=createRequire(import.meta.url)('../public/tricks.js');
const c=makeCourse(MOUNTAIN);
test('The run goes downhill the whole way to a flat finish',()=>{
  assert.ok(c.base(0)-c.base(c.finish)>150);
  for(let s=0;s<c.finish;s+=2)assert.ok(c.pitch(s)<-.02,'flat at '+s);
  assert.ok(Math.abs(c.pitch(c.length-5))<.05);
});
test('Snow has no cracks or walls where you ride',()=>{
  for(let x=-10;x<=10;x+=2)for(let s=1;s<c.finish;s+=.5){const h=c.height(s,x);assert.ok(Number.isFinite(h));
    const step=Math.abs(c.height(s+.05,x)-h);assert.ok(step<.35||c.features.some(f=>f.kind==='jump'&&Math.abs(s-f.s-f.lip)<.3),`step ${step} at ${s},${x}`);}
});
test('The park has real variety and every jump lands on a slope steeper than the hill',()=>{
  const jumps=c.features.filter(f=>f.kind==='jump'),rails=c.rails;
  assert.ok(new Set(jumps.map(f=>f.h)).size>=4);assert.ok(new Set(rails.map(f=>f.name)).size>=8);for(const f of rails)assert.ok(f.off-f.on>=6&&f.off-f.on<=24.1,f.name+' is a length parks really use');
  for(const f of jumps){const a=f.s+f.knuckle+f.land*.3,g=(c.height(a+1,f.x)-c.height(a-1,f.x))/2;assert.ok(g<c.pitch(f.s-3)-.05,f.name+' landing '+g);}
});
test('The coach covers every trick, every body part and every moment',()=>{
  for(const t of (TRICKS.all||TRICKS.TRICKS?.all||Object.values(TRICKS)[0])){
    const m=t.motion,end=RUN[m.kind]||30;
    for(let d=0;d<end;d+=.5){const a=advice(t.sport==='board',phase(m,d));assert.ok(a.title,t.id+' at '+d);assert.equal(a.cues.length,PARTS.length);assert.ok(a.cues.every(Boolean));}
  }
});
test('Joint readings come from the posed rider',()=>{
  const r=makeRider({sport:'ski'});r.pose({crouch:.1});const tall=r.touch.body.knees[0];r.pose({crouch:.8});assert.ok(r.touch.body.knees[0]>tall+40);
  for(const [id] of PARTS)assert.equal(typeof reading(id,r.touch.body),'string');
  for(const [id] of PARTS)r.show(id);r.show('');r.dispose();
});
test('Every file the app loads is served and saved for offline use',()=>{
  const worker=readFileSync('src/worker.js','utf8'),sw=readFileSync('public/sw.js','utf8');
  for(const f of ['rider','freeride','world','course','mountain','body','coach','keys','views','stills'])for(const text of [worker,sw])assert.ok(text.includes(`'/${f}.js'`),f);
});
test('Rails are straight steel, their flat parts are level',()=>{
  const on=(f,d)=>{if(f.way===undefined)return [f.s+d,f.x];const b=f.side?.(d)||0;return [f.s+d*f.c-b*f.n,f.x+d*f.n+b*f.c];}; // in free roam a rail points down its own trail, and a bend swings square to it
  for(const run of Object.values(RUNS)){
    const c=makeCourse(run);
    for(const f of c.rails.filter(f=>!f.bonk&&!f.jam)){ // a stump is short, and a pole jam starts in the snow. Street pieces are short: a bin is 2.4 m
      assert.ok(f.off-f.on>=(f.street?2.3:f.level?3:6)&&f.off-f.on<=(f.giant?310:f.level?30:24.1),f.name+' '+(f.off-f.on)); // only a made-up mountain has giants, and a handrail is as long as its stairs
      for(let d=f.on+.5;d<=f.off;d+=.5)assert.ok(c.railY(f,f.s+d)>c.height(...on(f,d))+.1,`${c.name||''} ${f.name} touches the snow at ${d}`);
      let at=f.on;for(const [kind,m] of f.parts||[]){
        if(kind==='flat')assert.ok(Math.abs(c.railY(f,f.s+at+1)-c.railY(f,f.s+at+m-1))<.03,f.name+' is not level');
        at+=m;
      }
    }
  }
});
