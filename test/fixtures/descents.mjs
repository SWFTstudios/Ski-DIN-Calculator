// Ways down over several trails in a row: they hold together where trails meet, and there is one finish, at the foot of the mountain.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,TRAIL} from '../../public/course.js';
import {JOINS} from '../../public/joins.js';
import {spawn,advance} from '../../public/freeride.js';
import {misfits} from '../../tools/joins.mjs';
import './load-runs.mjs';
export function rideDown(part,of){
  for(const id of Object.keys(JOINS).filter((t,i)=>i%of===part))test(`${id}: one ride from its top to the foot of the mountain`,()=>{
    const run=RUNS[id], c=makeCourse(run), last=c.legs.at(-1);
    assert.equal(c.legs[0].id,id);assert.ok(!JOINS[last.id],'it ends where another trail goes on');assert.ok(c.finish>TRAIL[id].finish+50);
    assert.equal(run.decor.signs.filter(s=>/^SLOW|^TO THE/.test(s[2])).length<=1,true);
    for(const l of c.legs.slice(1)){
      assert.ok(run.decor.signs.some(s=>s[0]===l.s+12),'a sign with the name of '+l.title);
      for(const x of [-7,0,7])for(let s=l.s-60;s<l.s+30;s+=.5){
        assert.ok(Math.abs(c.height(s+.05,x)-c.height(s,x))<.1,`a crack at ${s},${x}`);assert.ok(Math.abs(c.pitch(s+.5)-c.pitch(s))<.06,'a kink at '+s);
        assert.ok(Math.abs(c.bend(s))<.37,'bend at '+s);if(x===0)assert.ok(c.pitch(s)<0,'uphill at '+s);
      }
      assert.ok(!c.features.some(f=>f.s<l.s+39&&f.s+f.end>l.s-32),'something is built on the join');
    }
    for(const [board,x] of [[false,0],[true,3]]){
      const p=Object.assign(spawn(c,4,x),{going:true,v:2,board,level:'beginner'}), named=new Set();let t=0;
      for(;!p.done&&t<900;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);if(p.ttl>0)named.add(p.msg);}
      assert.ok(p.done,'stuck at '+(p.s|0));assert.equal(p.stats.falls,0);assert.ok(p.s>=c.finish);
      assert.ok(named.has(last.title),'never told you that you are on '+last.title);
    }
    assert.deepEqual(misfits(c,makeCourse({...run,only:{features:[]}})).map(f=>f.name+' '+f.s),[]);
  });
}
