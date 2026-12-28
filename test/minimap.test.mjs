// The small map and the trail signs: you stand where the hill says, and a sign never sends you up a hill.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,MOUNTAINS,roamOf,trailsOf,turnsOf} from '../public/course.js';
import {loadMap} from '../public/trailmap.js';
import {placeOf,trailsNear} from '../public/minimap.js';
import './fixtures/load-runs.mjs';
const bent=a=>Math.abs(a-2*Math.PI*Math.round(a/2/Math.PI)), away=(at,line)=>Math.min(...line.slice(1).map((b,i)=>{const a=line[i],x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((at[0]-a[0])*x+(at[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(at[0]-a[0]-x*t,at[1]-a[1]-y*t);}));

for(const {id,name,made} of MOUNTAINS.filter(m=>roamOf(m.id)))test(`${name} free roam: on every trail the map shows you on its line, pointing down it`,async()=>{
  const run=roamOf(id), course=makeCourse(RUNS[run]), map=await loadMap(id);let seen=0;
  for(const t of course.trails.filter(t=>t.title&&t.p.length>9)){
    const i=t.p.length>>1, line=map.lines.find(l=>l.id===t.id), me=placeOf({course,run,p:{s:t.p[i][0],x:t.p[i][1],base:t.dir[i],turn:0}},map);
    assert.ok(away(me.at,line.at)<14,`${t.title} is ${away(me.at,line.at).toFixed(0)} m off its line`);
    // Down the line is the way you point: from the spot before to the spot after.
    const [u,v]=[i-1,i+1].map(k=>placeOf({course,run,p:{s:t.p[k][0],x:t.p[k][1],base:0,turn:0}},map).at), way=Math.atan2(v[0]-u[0],u[1]-v[1]);assert.ok(bent(way-me.way)<.01,`${t.title} points ${bent(way-me.way)}`);seen++;
  }
  assert.ok(seen>(course.decor.wild?3:made?4:25),seen+' trails');
});
for(const {id,name} of MOUNTAINS.filter(m=>roamOf(m.id)))test(`${name} free roam: signs go to other trails, downhill and not far`,()=>{
  const course=makeCourse(RUNS[roamOf(id)]);let some=0, n=0, slow=0;
  for(const o of course.spots){
    const p={s:o.s,x:o.x,base:o.base,turn:0}, t0=performance.now(), found=trailsNear({course,p});slow=Math.max(slow,performance.now()-t0);n++;some+=found.length>0;assert.ok(found.length<=3);
    const on=course.onTrail(p.s,p.x);for(const f of found){assert.notEqual(f.key,on?.id);assert.ok(f.far<=420&&course.ground(f.s,f.x)<course.ground(p.s,p.x),`${f.title} from ${o.name}`);}
    assert.equal(new Set(found.map(f=>f.key)).size,found.length);
  }
  if(course.decor.wild){assert.equal(some,0);return;} // no signs in the backcountry
  assert.ok(some>n*.8,`${some} of ${n} places have a sign`);console.log(`  ${some} of ${n} places have a sign, slowest look ${slow.toFixed(1)} ms`);
});
test('On a run you move down its line, over to the side you ride on, and signs show the turn-offs ahead',async()=>{
  for(const [id,run] of [['copper','coppandysencore'],['tremblant',trailsOf('tremblant')[2][1][0][0]],['ruka',trailsOf('ruka')[1][1][0][0]]]){
    const map=await loadMap(id), course=makeCourse(RUNS[run]), at=(s,x=0,turn=0)=>placeOf({course,run,p:{s,x,turn}},map);let gone=0;
    for(let s=20;s<course.finish-20;s+=20){const a=at(s), b=at(s+20), step=Math.hypot(b.at[0]-a.at[0],b.at[1]-a.at[1]);assert.ok(step<90,`${run} jumps ${step.toFixed(0)} m at ${s}`);gone+=step;}
    assert.ok(gone>course.finish*.75&&gone<course.finish*1.25,`${run} ${gone|0} of ${course.finish|0} m`);
    const m=at(200), l=at(200,8), across=Math.atan2(l.at[0]-m.at[0],m.at[1]-l.at[1]);assert.ok(bent(across-(m.way-Math.PI/2))<.01,'x is to the left');assert.ok(bent(at(200,0,.5).way-m.way+.5)<.01);
  }
  const run='coppandysencore', course=makeCourse(RUNS[run]), turns=turnsOf(run), t=turns[0], [o]=trailsNear({course,turns,p:{s:t.s-200,x:0}});
  assert.equal(o.title,t.title);assert.equal(Math.sign(o.x),t.side);assert.ok(Math.abs(o.far-200)<1);assert.equal(trailsNear({course,turns:[],p:{s:0,x:0}}).length,0);
});
