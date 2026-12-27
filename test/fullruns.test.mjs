import test from 'node:test';
import assert from 'node:assert/strict';
import {PACKS} from '../src/packs.js';
import {readFileSync} from 'node:fs';
import {makeCourse,RUNS} from '../public/course.js';
import {go,checkHill} from './fixtures/hills.mjs';
import {spawn,advance,pop} from '../public/freeride.js';
// Name, measured drop, and the flattest and steepest the middle of the trail may be over 20 m, in degrees.
const HILLS=[['payday',382,2,21],['dreammaker',442,-5,31],['superstar',361,12,30],
  ['rukafis',170,3,28],['rukavuosseli',168,2,20],['rukapark',112,.5,22],['rukalong',167,0,15]];
for(const hill of HILLS)checkHill(...hill);
test('Killington keeps its superpipe walls, with nothing built between them',()=>{
  const c=makeCourse(RUNS.dreammaker);
  for(const s of [1510,1560,1610]){
    const floor=c.height(s,-3), rim=side=>Math.max(...Array.from({length:22},(_,i)=>c.height(s,-3+side*(8+i))))-floor;
    for(const side of [1,-1])assert.ok(rim(side)>3&&rim(side)<9,`wall ${rim(side)} at ${s}, side ${side}`);
  }
  assert.ok(!c.features.some(f=>f.s+f.end>1480));
});
test('The ground of every run is served, and none of it is loaded before that run is picked',()=>{
  const lands=readFileSync('src/lands.js','utf8'), sw=readFileSync('public/sw.js','utf8');
  const away=Object.assign({},...Object.values(PACKS).map(p=>p.land)); // the resorts' ground comes from the bucket
  assert.ok(readFileSync('src/worker.js','utf8').includes('...Object.fromEntries(Object.entries(LANDS).map(([name, land]) => [`/land/${name}.js`, [land, JS]]))'));
  for(const {land,decor} of Object.values(RUNS))if(typeof land==='string'&&!decor?.made)assert.ok(land in away||lands.includes(`import ${land} from '../public/land/${land}.js';`)&&lands.match(/LANDS = .*/)[0].includes(land),land);
  // Each is fetched when picked, so none may slow a first visit.
  assert.ok(!sw.includes("'/land/"));for(const f of ['course.js','ruka.js','world.js','hub.js'])assert.ok(!/(from|import\()\s*'\.\/land/.test(readFileSync('public/'+f,'utf8')),f);
});
test('Popped at the speed the hill gives, the Star booter holds you up for about as long as a real big jump',()=>{
  const c=makeCourse(RUNS.superstar), f=c.features.find(f=>f.name==='Star booter'), s=f.s-170, g=c.pitch(s);
  const p=Object.assign(spawn(c,s,f.x),{going:true,v:8,vy:8*g/Math.hypot(1,g),level:'advanced',grade:g});
  while(p.surface==='snow'||p.s<f.s+f.lip-1){if(p.surface==='snow'&&p.lipIn!==null&&p.lipIn<.05){p.crouch=.8;pop(p,c);}advance(p,c,1/120);}
  let t=0;while(p.surface==='air'){advance(p,c,1/120);t+=1/120;}
  assert.ok(t>2&&t<2.5,t);assert.equal(p.stats.falls,0);assert.ok(p.s<f.s+f.end);
});
test('Only Ruka, two contest courses and the pinball mountain are ridden at night, and each Ruka run credits the survey and the map',()=>{
  for(const [name,run] of Object.entries(RUNS)){
    assert.equal(!!run.decor.night,name.startsWith('ruka')||['bttrbigair','bttrsuperpipe','tiltroam'].includes(name),name);
    if(name.startsWith('ruka'))for(const who of ['ArcticDEM','Polar Geospatial Center','OpenStreetMap'])assert.ok(run.credit.includes(who),name+' '+who);
  }
});
