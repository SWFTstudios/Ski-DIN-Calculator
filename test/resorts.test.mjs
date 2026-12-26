// The resorts made by tools/resort.mjs. That command rides every trail before it lets it in, so here a few from each are ridden again.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {RESORTS} from '../public/resorts.js';
import {PACKS} from '../src/packs.js';
import {makeCourse,RUNS,TRAIL,MOUNTAINS,mountainOf,trailsOf} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import {loadMap,slopeAt} from '../public/trailmap.js';
import './fixtures/load-runs.mjs';
const text=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'), set=JSON.parse(text('tools/resorts.json'));
const ride=(c,board)=>{const p=Object.assign(spawn(c,4,0),{going:true,v:2,board,level:'beginner'});for(let t=0;!p.done&&t<1500;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}return p;};
test('Every resort has its own short name, and no run belongs to two mountains',()=>{
  const names=RESORTS.flatMap(r=>r.trails.map(t=>t[0]));assert.equal(new Set(names).size,names.length);
  assert.equal(new Set(RESORTS.map(r=>r.prefix)).size,RESORTS.length);
  for(const run of ['laps','freeway','payday','dreammaker','superstar','bigsnow'])assert.equal(mountainOf(run),'');
  assert.equal(new Set(MOUNTAINS.map(m=>m.id)).size,MOUNTAINS.length);
  assert.ok(gzipSync(text('public/resorts.js')).length<7000*RESORTS.length,'the list weighs on the start');
});
for(const r of RESORTS){
  test(r.name+': the list, the map and the ground files belong together',async()=>{
    const m=await loadMap(r.id), pack=PACKS[r.id], bytes=f=>readFileSync(new URL('../public/'+f,import.meta.url)).length;
    assert.equal(m.lines.length,r.trails.length);assert.ok(m.contours.length>10&&m.lifts.length>5);
    assert.equal(pack.map,bytes(`maps/${r.id}.js`),'run node tools/pack.mjs');assert.deepEqual(Object.keys(pack.land).filter(k=>!RUNS[k].open),r.trails.map(t=>t[0]));
    assert.equal(trailsOf(r.id).flatMap(g=>g[1]).filter(([k])=>!RUNS[k].open).length,r.trails.length);
    for(const t of r.trails){
      assert.match(t[0],/^[a-z0-9]{1,20}$/);assert.equal(mountainOf(t[0]),r.id);assert.equal(pack.land[t[0]],bytes(`land/${t[0]}.js`),t[0]);
      assert.ok(RUNS[t[0]].credit.includes('OpenStreetMap')&&RUNS[t[0]].credit.includes('Meta'));
      for(const [x,y] of m.lines.find(l=>l.id===t[0]).at)assert.ok(x>=0&&y>=0&&x<=r.size[0]&&y<=r.size[1],t[0]+' runs off the map');
    }
    for(const [a,[b]] of Object.entries(r.joins))assert.ok(TRAIL[a]&&TRAIL[b]);
    const hit=m.lines.filter(l=>l.at.some((p,i)=>i&&slopeAt((p[0]+l.at[i-1][0])/2,(p[1]+l.at[i-1][1])/2,30,r.id,l.side,false)===l.id));assert.ok(hit.length>m.lines.length*.95);
  });
  test(r.name+': its terrain parks and pipes are there to ride',()=>{
    for(const [name,size] of Object.entries(set[r.id].parks||{})){
      const t=r.trails.find(t=>t[2]===name);assert.ok(t,name);assert.equal(t[11],size);
      const f=makeCourse(TRAIL[t[0]]).features;assert.ok(size==='pipe'?f.some(f=>f.kind==='pipe'):f.length,name);
    }
  });
  const some=[...r.trails.filter(t=>t[11]),...r.trails.filter((t,i)=>i%15===0)];
  test(r.name+': a few trails, on skis and a board, by themselves and down to the base',()=>{
    for(const [id] of some)for(const run of new Set([TRAIL[id],RUNS[id]])){const c=makeCourse(run);for(const board of [false,true]){const p=ride(c,board);assert.ok(p.done,`${id} stuck at ${p.s|0}`);assert.equal(p.stats.falls,0,id);}}
  });
}
