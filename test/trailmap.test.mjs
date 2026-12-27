import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {SLOPES,LIFTS} from '../public/ruka.js';
import {TRAILS} from '../public/tremblant.js';
import {CONTOURS,LIFTS as CHAIRS} from '../public/tremblantmap.js';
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
test('Tremblant has all four sides, its snowparks, and every trail where the map says',()=>{
  assert.equal(new Set(TRAILS.map(t=>t[0])).size,TRAILS.length);assert.ok(CONTOURS.length>10&&CHAIRS.length>=12);
  const own=TRAILS.filter(t=>t[9]!=='top'), km=own.reduce((n,t)=>n+t[4],0)/1000;
  assert.ok(own.length>=110&&km>78&&km<85,`${own.length} trails, ${km} km. The resort says 83.4 km`);
  for(const side of ['South','North','Edge','Soleil'])assert.ok(own.filter(t=>t[8]===side).length>7,side);
  assert.equal(own.filter(t=>t[9]==='park').length,5); // Adrenaline is on two trails
  for(const t of TRAILS){
    assert.ok(RUNS[t[0]]?.credit.includes('Open Government Licence')&&RUNS[t[0]].credit.includes('OpenStreetMap'),t[0]);assert.match(t[0],/^[a-z0-9]{1,20}$/);
    const at=line(t), long=at.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-at[i][0],p[1]-at[i][1]),0);
    assert.ok(t[4]>long*.72&&t[4]<long*1.16+4,`${t[0]} is ${t[4]} m, drawn ${long|0} m`);
  }
  const hits=own.filter(t=>{const at=line(t);return at.some((p,i)=>i&&slopeAt((p[0]+at[i-1][0])/2,(p[1]+at[i-1][1])/2,60,'tremblant',t[8])===t[0]);});
  assert.ok(hits.length>=own.length-3,'missed '+own.filter(t=>!hits.includes(t)).map(t=>t[0]));
});
test('A run stays small enough to load in a blink, and the map barely weighs on the start',()=>{
  const size=f=>gzipSync(readFileSync(new URL('../public/'+f,import.meta.url))).length;
  for(const {land,finish,open,decor} of Object.values(RUNS))if(typeof land==='string'&&!decor?.made)assert.ok(size(`land/${land}.js`)<(open?1100000:Math.max(20000,finish*10)),`${land} ${size(`land/${land}.js`)}`); // a whole mountain is only fetched when you pick it; Park City, the largest, is about 1 MB
  assert.ok(size('ruka.js')<4000);assert.ok(size('tremblant.js')<10000);
});
