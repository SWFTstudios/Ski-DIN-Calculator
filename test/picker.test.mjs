import test from 'node:test';import assert from 'node:assert/strict';import {existsSync,readFileSync} from 'node:fs';
import * as COURSE from '../public/course.js';import {shelves,onLine,inside,peaksOf,PICTURED,SHELVES,NOTES} from '../public/places.js';
import {limitsOf,valueAt,placeOf,fits,sorted,numbers,FULL} from '../public/ranges.js';import {PAINTED,SIZES} from '../public/painted.js';import {encode,dream} from '../public/realm.js';import {relief} from '../public/relief.js';import {loadMap,along} from '../public/trailmap.js';
const file=p=>new URL('../public/'+p,import.meta.url), runs=Object.fromEntries(Object.keys(COURSE.RUNS).map(id=>[id,id]));
test('every place has one card, with a picture that is there',()=>{
  const all=shelves(COURSE,runs), cards=all.flatMap(s=>s.cards), ids=cards.map(c=>c.id);
  assert.equal(new Set(ids).size,ids.length);for(const m of COURSE.MOUNTAINS)assert.ok(ids.includes(m.id),m.id);
  for(const c of cards){assert.ok(c.name&&c.say,c.id+' has no words');if(!c.page)assert.ok(c.pic&&existsSync(file(c.pic)),c.id+' has no picture');}
  for(const id of [...PICTURED,...PAINTED])assert.ok(existsSync(file(`relief/${id}-card.webp`)),id);
  for(const id in NOTES)assert.ok(ids.includes(id),`words for ${id}, which is no place`);
  assert.ok(all.every(s=>SHELVES[s.id]===s.title));
});
test('the server serves every picture',()=>{const src=readFileSync(new URL('../src/reliefs.js',import.meta.url),'utf8');for(const id of PAINTED)for(const f of [`${id}-card.webp`,`${id}.webp`,`${id}.js`])assert.ok(src.includes(`'/relief/${f}'`),f);for(const id of PICTURED)assert.ok(src.includes(`'/relief/${id}-card.webp'`),id);});
test('made-up worlds and player worlds find their shelf',()=>{
  const fake={...COURSE,MOUNTAINS:[{id:'peak',name:'Peak',place:'Nowhere',made:true}],trailsOf:()=>[],roamOf:()=>'peakroam',mountainOf:()=>'',levelOf:()=>'',wayOf:()=>({finish:900,features:[]}),RUNS:{}};
  const mine=encode(dream(3,0)), on=o=>Object.fromEntries(shelves(fake,{[mine]:'My world',own2abc:'Broken link'},o).map(s=>[s.id,s.cards.map(c=>c.id)]));
  assert.deepEqual(on(),{worlds:['peak'],contests:['contest'],yours:['gallery','worlds',mine]});assert.deepEqual(on({party:true,can:()=>false}),{},'a whole world is free roam, so not in split screen');
});
test('a tap finds the nearest spot on a trail',()=>{const o=onLine([[0,0],[100,0],[100,100]],[90,50]);assert.equal(o.far,10);assert.equal(o.k,.75);assert.deepEqual(o.at,[100,50]);
  const rim=[[0,0],[10,0],[10,10],[0,10]];assert.ok(inside(rim,[5,5]));assert.ok(!inside(rim,[15,5]));assert.ok(!inside(null,[5,5]));});
for(const id of PAINTED)test(`${id}: trails are in the picture and a tap comes back to the same place`,async()=>{
  const r=relief((await import(`../public/relief/${id}.js`)).default), map=await loadMap(id);let seen=0, right=0, out=0, n=0;
  for(const l of map.own)for(const k of [.1,.35,.6,.85]){const p=along(l.at,k), s=r.spot(...p);n++;if(s[0]<0||s[0]>r.w||s[1]<0||s[1]>r.h){out++;continue;}const b=r.place(s[0],s[1]);if(!b)continue;seen++;if(Math.hypot(b[0]-p[0],b[1]-p[1])<40)right++;}
  assert.ok(out/n<.02,`${out} of ${n} outside`);assert.ok(seen/n>.9,`${seen} of ${n} found`);assert.ok(right/n>.6,`${right} of ${n} right`);
});
for(const m of COURSE.MOUNTAINS.filter(m=>COURSE.roamOf(m.id)).slice(0,3))test(`${m.id}: a map spot is the same spot on the ground`,async()=>{
  const run=COURSE.roamOf(m.id);await COURSE.loadRun(run);const c=COURSE.makeCourse(COURSE.wayOf(run)), map=await loadMap(m.id);
  for(const l of map.own.slice(0,20)){const p=along(l.at,.5), g=c.fromMap(...p), b=c.onMap(...g);assert.ok(Math.hypot(b[0]-p[0],b[1]-p[1])<1,l.title+JSON.stringify([p,g,b]));}
});
test('the city stands on its own shelf, and its strip lists the street spots',async()=>{
  const city=shelves(COURSE,runs).find(s=>s.id==='city');assert.deepEqual(city.cards.map(c=>c.id),['foundry','newyork','hollow']);
  for(const {id} of city.cards){const c=COURSE.makeCourse(COURSE.RUNS[id]);assert.ok(c.spots.length>5&&c.spots.every(o=>o.name&&o.sub&&o.s>=4));assert.ok(!c.spots.some(o=>c.features.some(f=>f.name===o.name)));}
});
test('ranges keep to the ends you set, and both ends reach everything',()=>{
  const f={key:'length',step:50,curve:2}, list=[{length:112},{length:640},{length:3268},{}], lim=limitsOf(list,[f]).length;assert.deepEqual(lim,[100,3300]);
  assert.equal(valueAt(f,lim,0),100);assert.equal(valueAt(f,lim,FULL),3300);let was=0;for(let t=0;t<=FULL;t+=10){const v=valueAt(f,lim,t);assert.ok(v>=was);was=v;}
  for(const v of [100,600,1500,3300])assert.equal(valueAt(f,lim,placeOf(f,lim,v)),v);
  assert.equal(list.filter(o=>fits(o,{})).length,4);assert.deepEqual(list.filter(o=>fits(o,{length:[600,700]})),[list[1]]);assert.deepEqual(limitsOf([{length:200},{length:200}],[f]),{});
});
test('sorting puts what has no number last, both ways',()=>{const list=[{n:2},{},{n:5}], s=[['up','','n'],['down','','n',-1],['','']];assert.deepEqual(sorted(list,s,'up').map(o=>o.n),[2,5,undefined]);assert.deepEqual(sorted(list,s,'down').map(o=>o.n),[5,2,undefined]);assert.deepEqual(sorted(list,s,''),list);});
test('every card has a size to sort by, and peaks come from the trail map',async()=>{
  for(const c of shelves(COURSE,runs).flatMap(s=>s.cards).filter(c=>c.kind!=='link')){assert.ok(SIZES[c.id],c.id+' was not measured');assert.ok(c.drop>0&&c.longest>0&&c.trails>0,c.id);}
  const own=(await loadMap('breckenridge')).own, p=peaksOf(own);assert.equal(p[0].name,'Peak 8');assert.equal(p.length,5);assert.equal(p.reduce((n,k)=>n+k.count,0),own.length);assert.ok(p.every(k=>k.line.top===k.top&&k.line.side===k.name));assert.deepEqual(peaksOf((await loadMap('ruka')).own),[]);
  assert.ok(own.every(l=>{const n=numbers(l);return n.steep>=0&&n.steep<60&&n.fall>=0;}));
});
test('made-up worlds say how many trails they have, and Leviathan Peak has three peaks',async()=>{
  for(const p of COURSE.PEAKS){const own=(await loadMap(p.id)).own;assert.equal(own.length,SIZES[p.id][2],p.id);if(p.id==='leviathan')assert.deepEqual(peaksOf(own).map(k=>k.name),['The Skull','The Ribs','The Tail']);}
});
