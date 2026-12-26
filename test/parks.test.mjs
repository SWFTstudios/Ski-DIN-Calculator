import test from 'node:test';
import assert from 'node:assert/strict';
import {PIECES,HILLS,STARTERS,COLOURS,MOST,TOP,item,reach,clash,nearest,encode,decode,ownRun,nameParks,toHash,fromHash} from '../public/parks.js';
import {makeCourse,wayOf,mountainOf,turnsOf} from '../public/course.js';
import {speeds,testJump} from '../public/parkfit.js';
import {card} from '../src/room.js';
const ready=STARTERS.filter(s=>s.park), same=p=>p.items.map(o=>({...o})).sort((a,b)=>a.s-b.s||a.x-b.x);
test('A park is the name of its run, and comes back piece for piece',()=>{
  for(const {park,name} of ready){
    const run=encode(park);assert.deepEqual(decode(run),{hill:park.hill,items:same(park)},name);
    assert.ok(wayOf(run));assert.equal(mountainOf(run),'');assert.equal(turnsOf(run).length,0);
    assert.equal(card({run}).run,run,'your group gets the same park');
  }
  const all=PIECES.flatMap(p=>p.sizes.flatMap((_,size)=>(p.paint===undefined?[0]:COLOURS.map((_,i)=>i)).map(paint=>({hill:'c',items:[item(p.id,133.5,p.alone?0:-4.5,size,paint)]}))));
  for(const park of all)assert.deepEqual(decode(encode(park)),park);
});
test('A broken or made-up name is no park',()=>{
  const run=encode(ready[0].park);
  for(const bad of ['own1','own1z',run.slice(0,-1),run+'a','own1a!',run.replace('own1a','own1__proto__'),'own1b'+'a0000','own1b'+'Z2m4S','own1a'+'a2m4S'.repeat(2),run+'<b>'])assert.equal(decode(bad),null,bad);
  assert.equal(ownRun('own1zz'),undefined);assert.equal(wayOf('own1zz'),undefined);
  assert.equal(card({run:'own1'+'a'.repeat(400)}).run,'laps');assert.equal(card({run:'own1a<script>'}).run,'laps');
});
test('A link brings the park and its name, whatever is in the name',()=>{
  const run=encode(ready[1].park);
  for(const name of ['Kai’s line','a.b (c)! 100%','🏔️ big'])assert.deepEqual(fromHash(toHash(run,name)),{run,name});
  assert.equal(fromHash('#park-1zz'),null);assert.equal(fromHash('#park-'+run.slice(3)+'.%E0%A4%A').run,run);assert.equal(fromHash(toHash(run,'x'.repeat(80))).name.length,24);
});
test('Every piece in every size can be built on every hill',()=>{
  for(const hill in HILLS)for(const p of PIECES)p.sizes.forEach((_,size)=>{
    const o=nearest({hill,items:[]},item(p.id,200,0,size));assert.ok(o,p.name);const c=makeCourse(ownRun(encode({hill,items:[o]}))), r=reach(o);
    assert.ok(c.features.length>0);for(const f of c.features)assert.ok(f.s>=o.s-.01&&f.s+f.end<=o.s+r.long+.6,`${p.name} ${size} fits its outline`);
    for(let s=0;s<c.finish;s+=3)assert.ok(Number.isFinite(c.height(s,o.x)));
  });
});
test('A piece only ever lands where there is room, until the hill is full',()=>{
  const park={hill:'a',items:[]};let n=0;
  while(park.items.length<MOST){const o=nearest(park,item(PIECES[n%22].id,60+n*37%600,(n*7)%20-10));if(!o)break;assert.equal(clash(park,o),'');park.items.push(o);n++;}
  assert.ok(n>20);assert.ok(decode(encode(park)));assert.equal(clash(park,{...park.items[0]}),'taken');assert.equal(clash(park,item('a',TOP-1,0)),'edge');assert.equal(clash({hill:'a',items:[]},item('d',100,30)),'edge');
});
test('Ride straight at every jump in the parks to start from and you land it',()=>{
  for(const {name,park} of ready){const c=makeCourse(ownRun(encode(park))),v=speeds(c);for(const f of c.features.filter(f=>f.kind==='jump'&&f.land>5))assert.equal(testJump(c,f,false,v).says,'good',`${name}, ${f.name} at ${f.s}`);}
});
test('A jump says when you come up short',()=>{const c=makeCourse(ownRun(encode({hill:'a',items:[item('a',60,0,4)]})));assert.equal(testJump(c,c.features[0],false,speeds(c)).says,'short');});
test('A park wears the name this device gave it',()=>{const run=encode(ready[0].park);nameParks([{run,name:'Backyard'}]);assert.equal(wayOf(run).name,'Backyard');nameParks([]);assert.equal(wayOf(run).name,'A friend’s park');});
