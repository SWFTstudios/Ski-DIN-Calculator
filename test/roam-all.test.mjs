// Every mountain with free roam: all its trails and lifts are on it, they join up, a trail takes you down by itself, and nobody gets out.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,MOUNTAINS,RUNS,trailsOf,roamOf} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import {RIM} from '../public/roam.js';
import './fixtures/load-runs.mjs';
// Copper is ridden from end to end in roam.test.mjs.
for(const {id,name} of MOUNTAINS.filter(m=>roamOf(m.id)&&m.id!=='copper'))test(name+': one open mountain',()=>{
  const run=RUNS[roamOf(id)], c=makeCourse(run), gap=p=>Math.min(p.s,c.length-p.s,c.wide-Math.abs(p.x)), all=trailsOf(id).flatMap(g=>g[1].map(t=>t[0])).filter(t=>!RUNS[t].open);
  const drop=o=>{const p=Object.assign(spawn(c,o.s,o.x),{base:o.base,going:true,level:'beginner'});c.at(p);return p;};
  const ride=(p,secs,move=()=>0,each=()=>{})=>{for(let t=0;t<secs;t+=1/60){p.gas=p.v>13?-.35:p.v<6?.5:0;p.move=move(t);advance(p,c,1/60);each(p);}assert.ok(Number.isFinite(p.s+p.x+p.y+p.base));return p;};
  // Nothing left out, and nothing close to where riders are turned back.
  const here=new Set(c.spots.filter(o=>!o.lift).map(o=>o.id));assert.deepEqual(all.filter(t=>!here.has(t)),[]);assert.equal(c.start.id,run.start);
  for(const o of c.spots){assert.ok(gap(o)>RIM+20,o.name);const b=c.block(o.s,o.x);assert.ok(!b||Math.hypot(b.s-o.s,b.x-o.x)>.6,o.name+' starts in a tree');}
  for(const l of c.lifts)assert.ok(gap({s:l.foot[0],x:l.foot[1]})>RIM+20,l.name);
  assert.ok(c.hits.length>40,c.hits.length+' side hits');
  // Hands off from the start, then off to each side from a spread of trails.
  const p=drop(c.start), y=p.y;ride(p,45);assert.ok(y-p.y>40,'went down '+(y-p.y));assert.equal(p.stats.falls,0);
  let crossed=0, rides=0;const some=c.spots.filter(o=>!o.lift), n=Math.ceil(some.length/7);
  for(const o of some.filter((o,i)=>i%n===0))for(const k of [1,-1]){const seen=new Set();rides++;
    const p=ride(drop(o),40,t=>t>4&&t<7?k*.8:0,p=>{const t=c.onTrail(p.s,p.x);if(t)seen.add(t.id);});crossed+=seen.size>1;assert.ok(gap(p)>=RIM-.01);assert.ok(p.stats.falls<4,`${o.name} ${p.stats.falls} falls`);}
  assert.ok(crossed>=rides*.4,`${crossed} of ${rides} reached another run`);
  // Straight out over each side.
  for(const [s,x,way] of [[RIM+25,0,Math.PI],[c.length-RIM-25,0,0],[c.length/2,c.wide-RIM-25,Math.PI/2],[c.length/2,RIM+25-c.wide,-Math.PI/2]]){
    const p=drop({s,x,base:way});p.level='advanced';p.v=20;for(let i=0;i<900;i++){p.gas=.3;p.move=0;advance(p,c,1/60);assert.ok(gap(p)>=RIM-.01,`got to ${gap(p)} m from the end`);}
  }
});
