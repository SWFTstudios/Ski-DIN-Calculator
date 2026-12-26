import './fixtures/load-runs.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS} from '../public/course.js';
import {PLACES,anAcre,atBase,newDay,placeOf,poisson,wanted} from '../public/population.js';
import {spotOf,suits,CAST} from '../public/crowd.js';
import {makeFolk} from '../public/basefolk.js';
import {POSES,SIZE,newPose} from '../public/people.js';
import {villageOf} from '../public/village.js';
const dice=(d=99)=>()=>(d=d*16807%2147483647)/2147483647;
const mean=(place,where,want='real')=>{const r=dice();let n=0;for(let i=0;i<3000;i++)n+=wanted(place,newDay(r),where,want,r());return n/3000;};

test('How many riders there are follows the real numbers',()=>{
  for(const [k,p] of Object.entries(PLACES)){const a=anAcre(k,{busy:1});assert.ok(a>.2&&a<6,k+' '+a);assert.ok(p.visits&&p.days&&p.acres);}
  assert.ok(anAcre('bigbear',{busy:1})>4*anAcre('parkcity',{busy:1})); // as many people on a small hill
  const r=dice();let n=0;for(let i=0;i<20000;i++)n+=poisson(3,r());assert.ok(Math.abs(n/20000-3)<.1);
  const days=Array.from({length:4000},()=>newDay(r).busy);assert.ok(Math.abs(days.reduce((a,b)=>a+b)/4000-1)<.08);
});
test('Easy trails near the base are busy, and far places nearly empty',()=>{
  const at=(level,down,o={})=>mean('breckenridge',{level,down,half:17,...o});
  assert.ok(at('green',.4)>at('blue',.4)&&at('blue',.4)>at('black',.4)&&at('black',.4)>at('glade',.4));assert.ok(at('blue',1)>1.4*at('blue',.3));
  const far=mean('breckenridge',{level:'bowl',lift:1200,off:0,half:17}), woods=mean('breckenridge',{level:'free',lift:900,off:80,half:17});
  assert.ok(far>0&&far<.6,'far '+far);assert.ok(woods<.1,'woods '+woods);
  assert.equal(mean('breckenridge',{level:'green',down:1},'off'),0);assert.ok(mean('copper',{level:'blue',down:.5},'busy')>mean('copper',{level:'blue',down:.5}));
  assert.equal(placeOf('freeway','x'),'breckenridge');assert.equal(placeOf('laps',''),'steez');
  for(const b of CAST)assert.ok(suits(b,'green')>0&&suits(b,'glade')>0,b.name);assert.ok(suits({skill:'first'},'green')>10*suits({skill:'first'},'black'));
});
test('Every kind of place on a mountain has a level',()=>{
  const c=makeCourse(RUNS.copproam);for(const t of c.trails){const [s,x]=t.p[t.p.length>>1], o=spotOf(c,{s,x});assert.ok(o.half>0&&o.lift<1e4&&o.cell,t.n);}
  assert.ok(spotOf(makeCourse(RUNS.laps),{s:100,x:0}).down<.5);
});
for(const id of ['laps','copproam'])test('People at the base of '+id+' find things to do and walk round the walls',()=>{
  const village=villageOf(makeCourse(RUNS[id]));
  for(const base of village.bases){
    const most=base.big?60:14, F=makeFolk(base,{count:most,rand:dice(7)}), seen=new Set(), went=new Set(), home=F.folk.map(p=>p.spot);let walls=0, n=0;assert.ok(F.folk.length>=most*.6);
    for(let i=0;i<30*240;i++){F.step(1/30,{me:{s:base.s,x:base.x},hidden:()=>true});if(i%30)continue;
      F.folk.forEach((p,j)=>{n++;seen.add(p.doing);assert.ok(Number.isFinite(p.s+p.x+p.way+p.stride));if(p.spot!==home[j])went.add(p);if(p.doing==='walk'&&F.way.inside(p.s,p.x,-.1))walls++;if(p.spot)assert.equal(p.spot.who,p);});}
    assert.ok(walls<n*.004,base.name+' '+walls);for(const what of base.big?['walk','eat','sit','stand','queue','warm']:['walk','sit'])assert.ok(seen.has(what),base.name+' '+what);
    if(base.spots.some(o=>o.do==='dance'))assert.ok(seen.has('dance')&&seen.has('dj'));assert.ok(went.size>F.folk.length*.6,base.name+' '+went.size);
  }
  assert.ok(atBase('breckenridge',{busy:1},90,'real',3)>4*atBase('breckenridge',{busy:1},90,'real',0));assert.equal(atBase('ruka',{busy:1},90,'off',3),0);
});
test('Every pose is made of real numbers',()=>{for(const k in POSES)for(const h of [0,.45])for(const extra of [{},{talk:true,mug:'#fff'},{laugh:true,across:1,down:.5}]){const p=newPose();POSES[k](p,3.3,{way:.6,stride:2,beat:4.2,h,sport:'ski',...extra});assert.equal(p.length,SIZE);assert.ok(p.every(Number.isFinite),k);}});
