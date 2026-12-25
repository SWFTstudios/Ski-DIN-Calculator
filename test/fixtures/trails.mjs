// Tremblant's trails: the shared checks, then whole rides over everything built on them, on skis and on a board.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,TRAIL as RUNS} from '../../public/course.js';
import {TRAILS} from '../../public/tremblant.js';
import {spawn,advance} from '../../public/freeride.js';
import {checkHill} from './hills.mjs';
export function rideTrails(part,of){
  for(const [id,,title,,length,fall,,,,kind] of TRAILS.filter((t,i)=>i%of===part)){
    checkHill(id,fall,-1,48,36,500,3); // Dynamite is 43 degrees at its steepest, and Nansen is five kilometres long. Some trails are 14 m wide, so the lines are close
    test(`${id}: ${title} can be ridden top to bottom on skis and a board`,()=>{
      const c=makeCourse(RUNS[id]);assert.equal(c.finish,length);
      for(let s=0;s<c.finish;s+=10)assert.ok(c.half(s)>=6.5&&c.half(s)<=29,`${c.half(s)} m to the trees at ${s}`);
      for(const board of [false,true])for(const x of [-3,0,3]){
        const p=Object.assign(spawn(c,4,x),{going:true,v:2,board,level:'beginner'});let t=0;
        for(;!p.done&&t<500;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}
        assert.ok(p.done,`stuck at ${p.s|0} from ${x}`);assert.equal(p.stats.falls,0,`${board?'board':'skis'} from ${x}`);
      }
    });
    if(kind==='park')test(`${id}: a snowpark has things to ride`,()=>assert.ok(makeCourse(RUNS[id]).features.length||length<200));
  }
}
