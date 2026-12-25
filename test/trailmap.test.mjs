import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {SLOPES,LIFTS} from '../public/ruka.js';
import {RUNS} from '../public/course.js';
import {slopeAt} from '../public/trailmap.js';
const line=t=>t[7].split(' ').map(p=>p.split(',').map(Number));
test('Every slope on the trail map can be ridden, and stands where the map says',()=>{
  assert.equal(new Set(SLOPES.map(t=>t[0])).size,SLOPES.length);assert.ok(SLOPES.length>=38);assert.ok(LIFTS.length>10);
  for(const t of SLOPES){
    assert.ok(RUNS[t[0]]?.decor.night,t[0]);assert.match(t[0],/^[a-z0-9]{1,20}$/);
    const at=line(t), long=at.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-at[i][0],p[1]-at[i][1]),0);
    assert.ok(t[4]>long*.75&&t[4]<long*1.16,`${t[0]} is ${t[4]} m, drawn ${long|0} m`);
    for(const [x,y] of at)assert.ok(x>250&&x<2040&&y>20&&y<2240,t[0]+' runs off the map');
  }
});
test('A tap picks the slope under it, and a tap on bare hill picks nothing',()=>{
  const hits=SLOPES.filter(t=>{const at=line(t);return at.some((p,i)=>i&&slopeAt((p[0]+at[i-1][0])/2,(p[1]+at[i-1][1])/2,30)===t[0]);});
  assert.ok(hits.length>=SLOPES.length-1,'only '+hits.length);assert.equal(slopeAt(1700,120,90),'');
});
test('A run stays small enough to load in a blink, and the map barely weighs on the start',()=>{
  const size=f=>gzipSync(readFileSync(new URL('../public/'+f,import.meta.url))).length;
  for(const {land} of Object.values(RUNS))if(land)assert.ok(size(`land/${land}.js`)<20000,`${land} ${size(`land/${land}.js`)}`);
  assert.ok(size('ruka.js')<4000);
});
