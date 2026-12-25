// Ruka's slopes: the shared checks, then whole rides over everything built on them, on skis and on a board.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,TRAIL as RUNS} from '../../public/course.js';
import {SLOPES} from '../../public/ruka.js';
import {spawn,advance} from '../../public/freeride.js';
import {checkHill} from './hills.mjs';
export function rideSlopes(part,of){
  for(const [id,,title,,length,fall] of SLOPES.filter((t,i)=>i%of===part)){
    if(!['rukafis','rukavuosseli','rukapark','rukalong'].includes(id))checkHill(id,fall,-7,30);
    test(`${id}: ${title} can be ridden top to bottom on skis and a board`,()=>{
      const c=makeCourse(RUNS[id]);assert.equal(c.finish,length);assert.ok(c.features.length,'something to hit');
      for(const board of [false,true])for(const x of [-7,0,7]){
        const p=Object.assign(spawn(c,4,x),{going:true,v:2,board,level:'beginner'});let t=0;
        for(;!p.done&&t<200;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}
        assert.ok(p.done,`stuck at ${p.s|0} from ${x}`);assert.equal(p.stats.falls,0,`${board?'board':'skis'} from ${x}`);
      }
    });
  }
}
