// Turning off onto another trail while you ride: the hill is the same up to the turn, and the new way goes on down to the foot.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,TRAIL,turnsOf,wayOf,partAt,rootOf,mountainOf,hasRun} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import './fixtures/load-runs.mjs';
const all=Object.keys(TRAIL).flatMap(id=>turnsOf(id).filter(t=>t.s<=(RUNS[id].legs?.[1]?.s??1e9)+1));
test('every big mountain has turn-offs, each onto a real trail with a name and a side',()=>{
  assert.ok(all.length>400);
  for(const m of ['ruka','tremblant','mammoth','copper','breckenridge','keystone','parkcity','bigbear'])assert.ok(all.some(t=>mountainOf(t.to)===m),m);
  for(const t of all){assert.ok(TRAIL[t.id]&&t.title&&Math.abs(t.side)===1,t.to);const w=wayOf(t.to);assert.ok(w.finish>t.s+100,t.to);assert.equal(w.legs.filter(l=>l.id===t.id).length,1);assert.ok(hasRun(t.to));}
});
test('names of ways are checked',()=>{
  for(const n of ['nope','laps~100~freeway~0','tremstandard~1520','tremstandard~x~tremroyscott~0','tremstandard~1520~constructor~0','__proto__~1~2~3'])assert.equal(wayOf(n),undefined,n);
  assert.equal(rootOf('tremstandard~1520~tremroyscott~0'),'tremstandard');assert.ok(!Object.keys(RUNS).some(k=>k.includes('~')));
});
for(const t of all.filter((t,i)=>i%9===0))test('turning off: '+t.to,()=>{
  const from=makeCourse(RUNS[rootOf(t.to)]), to=makeCourse(wayOf(t.to)), at=partAt(from,to,t.s);
  for(let s=Math.max(0,at-90);s<at+6;s+=1.5)for(const x of [-6,0,6]){assert.ok(Math.abs(from.height(s,x)-to.height(s,x))<.05,`the snow jumps at ${s},${x}`);assert.ok(Math.abs(from.centre(s)-to.centre(s))<.01);}
  assert.ok(from.decor.signs.some(s=>s[0]===t.s-80),'a sign before the turn');
  const p=Object.assign(spawn(from,4,0),{going:true,v:2,level:'beginner'});let c=from;
  for(let q=0;!p.done&&q<900;q+=1/120){
    if(c===from&&p.s>=at&&p.surface==='snow'&&!p.rail){c=to;p.nextRail=p.missed=p.approach=null;p.y=to.height(p.s,p.x);}
    p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);
  }
  assert.ok(p.done&&c===to&&p.s>=to.finish,'got to the foot on the new trail');assert.ok(p.stats.falls<=1);
});
