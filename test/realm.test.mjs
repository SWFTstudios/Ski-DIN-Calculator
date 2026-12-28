import test from 'node:test';
import assert from 'node:assert/strict';
import {PIECES,THEMES,STARTERS,LEVELS,MOST,DROPS,GAP,HALF,item,pieceOf,rideable,clash,nearest,routeX,routeAt,lastOf,longOf,encode,decode,planOf,bare,dream,moveWay,moveDrop,addDrop,cutDrop,addRoute,cutRoute,toHash,fromHash,nameRealms} from '../public/realm.js';
import {loadRun,makeCourse,wayOf,mountainOf,turnsOf,landOf} from '../public/course.js';
import {check} from '../public/realmfit.js';
import {fromHash as parkFrom,toHash as parkTo,STARTERS as PARKS,encode as parkRun} from '../public/parks.js';
import {villageOf} from '../public/village.js';
import {card} from '../src/room.js';
const dreams=STARTERS.map(s=>dream(s.seed,s.theme)), sorted=w=>({...w,items:[...w.items].sort((a,b)=>a.s-b.s||a.x-b.x||(a.id<b.id?-1:1))});
test('A world is the name of its run, and comes back piece for piece',()=>{
  for(const w of [...dreams,bare(),bare(3,DROPS[1]),bare(1,DROPS[0])]){
    const run=encode(w);assert.deepEqual(decode(run),sorted(w));assert.equal(encode(decode(run)),run);assert.ok(wayOf(run));assert.equal(mountainOf(run),'');assert.equal(turnsOf(run).length,0);
    assert.equal(card({run}).run,run,'your group gets the same world');
  }
  for(const p of PIECES)p.sizes.forEach((_,size)=>{const w=bare(), o=nearest(w,item(p.id,1500,routeX(w,1,1500),size));assert.ok(o,p.name);w.items.push(o);assert.deepEqual(decode(encode(w)).items,[o],p.name);});
});
test('The letters in old links never change',()=>{
  assert.equal(PIECES.map(p=>p.id).join(''),'abcdefghijklmnopqrstABCDEFGHIJKLN');
  assert.equal(encode({theme:2,steep:1,wild:2,woods:1,sights:2,seed:9,drops:[{s:600,face:1},{s:1240,face:0},{s:1880,face:2}],routes:[{level:2,gully:1,name:3,x:[0,-120]}],items:[{id:'a',s:600,x:0,size:2,paint:3}]}),'own22312790Y1200322163g8eca4Qg8f');
});
test('A broken or made-up name is no world',()=>{
  const run=encode(dreams[0]);
  for(const bad of ['own2',run.slice(0,-1),run+'a',run+'<b>',run.replace('own2','own1'),'own2'+'z'.repeat(60),'own2'+'0'.repeat(60),run+run.slice(-6),'own2'+'_proto__'.repeat(4)]){assert.equal(decode(bad),null,bad);assert.equal(wayOf(bad),undefined);}
  assert.equal(card({run:'own2'+'a'.repeat(1200)}).run,'laps');assert.equal(card({run:run+'<script>'}).run,'laps');
  // Random changes to a real name either give another proper world or none, and never an error.
  let n=7;const next=m=>(n=n*16807%2147483647)%m;for(let i=0;i<400;i++){const at=4+next(run.length-4), bent=run.slice(0,at)+'0a9ZkQ'[next(6)]+run.slice(at+1), w=decode(bent);if(w){assert.equal(encode(w).length,bent.length);assert.ok(planOf(w).long>0);}}
});
test('A link brings the world and its name, and links to parks still work',()=>{
  const run=encode(dreams[1]);for(const name of ['Kai’s world','a.b (c)! 100%','🏔️ big'])assert.deepEqual(fromHash(toHash(run,name)),{run,name});
  assert.equal(fromHash('#world-2zz'),null);assert.equal(fromHash(toHash(run)+'.%E0%A4%A').run,run);assert.equal(fromHash(toHash(run,'x'.repeat(80))).name.length,24);
  const park=parkRun(PARKS.find(s=>s.park).park);assert.equal(parkFrom(parkTo(park,'Old')).run,park);assert.equal(fromHash(parkTo(park,'Old')),null);assert.equal(parkFrom(toHash(run,'New')),null);
  nameRealms([{run,name:'Mine'}]);assert.equal(wayOf(run).name,'Mine');nameRealms([]);assert.equal(wayOf(run).name,'A friend’s world');
});
test('Every change leaves a world that can be built, with its pieces on it',()=>{
  for(const [i,w] of dreams.entries()){
    const end=w.drops.length-1, all={way:moveWay(w,1,1,-300),drop:moveDrop(w,1,w.drops[1].s+60),last:moveDrop(w,end,5000),add:addDrop(w),cut:cutDrop(w,1),cutLast:cutDrop(w,end),route:addRoute(w),cutRoute:cutRoute(w,0)};
    for(const [k,r] of Object.entries(all)){
      if(!r){assert.ok(k==='route'&&w.routes.length===4||k==='add'&&w.drops.length===DROPS[1]||k.startsWith('cut')&&w.drops.length===DROPS[0],k);continue;}
      assert.deepEqual(decode(encode(r.world)),sorted(r.world),STARTERS[i].name+' '+k);assert.equal(r.world.items.length+r.lost+(r.gone||0),w.items.length,k);r.world.drops.forEach((d,j)=>j&&assert.ok(d.s-r.world.drops[j-1].s>=GAP));
    }
    const o=w.items.find(o=>pieceOf(o).lip&&Math.abs(o.s-w.drops[1].s)<2&&routeAt(w,o.s,o.x).r===1);if(o)assert.ok(all.way.world.items.some(q=>q.id===o.id&&q.size===o.size&&q.s===o.s&&Math.abs(q.x-(routeX(all.way.world,1,o.s)+o.x-routeX(w,1,o.s)))<2),'a jump goes along with its route');
  }
  assert.equal(cutRoute({...bare(),routes:bare().routes.slice(0,1)},0),null);assert.equal(cutDrop(bare(0,DROPS[0]),0),null);
});
for(const [i,s] of STARTERS.entries())test(`${s.name}: every route runs downhill, and the test rider gets down everything`,async()=>{
  const w=dreams[i], run=encode(w);await loadRun(run);const c=makeCourse(wayOf(run));assert.ok(landOf(run));assert.ok(w.items.length>25&&w.items.length<=MOST);
  assert.ok(villageOf(c),'a village at the bottom');assert.equal(c.trails.length,w.routes.length+1);assert.equal(c.lifts.length,1);
  for(let r=0;r<w.routes.length;r++)for(let s=180;s<lastOf(w);s+=20)assert.ok(c.ground(s,routeX(w,r,s))>c.ground(s+20,routeX(w,r,s+20)),`route ${r} climbs at ${s}`);
  for(const o of w.items)assert.equal(clash(w,o),'');
  const says=await check(run), rides=Object.entries(says);assert.equal(rides.length,w.items.filter(rideable).length);
  assert.deepEqual(rides.filter(([,t])=>t.says!=='good').map(([k,t])=>k+' '+t.says),[]);
});
test('A piece that is in the wrong place is called out',async()=>{
  const w=bare();w.items.push(nearest(w,item('a',900,routeX(w,0,900),3)));assert.ok(Math.abs(w.items[0].s-900)<20);
  const off=nearest(w,item('d',1500,700,1));w.items.push(off);const says=await check(encode(w));assert.equal(Object.keys(says).length,2);
  assert.ok(['good','rough'].includes(says[[off.id,off.s,off.x,off.size].join()].says));
  assert.equal(clash(w,item('E',1500,routeX(w,0,1500))),'route');assert.equal(clash(w,{...w.items[0]}),'taken');assert.equal(clash(w,item('a',longOf(w),0)),'edge');
  assert.ok(THEMES.length===6&&LEVELS.length===4&&HALF>0);
});
test('the gondola of a player’s world has no tower on a route and no seat in the snow',async()=>{
  const {liftLine,HANG}=await import('../public/liftline.js');const C=await import('../public/course.js');
  for(const k of [1,2,3,4]){const id=encode(dream(k));await C.loadRun(id);const c=C.makeCourse(C.wayOf(id));
    for(const l of c.lifts){for(const p of l.posts)assert.ok(!(c.near(...p)?.edge<2.5),`world ${k}: a tower on a route`);const L=liftLine(c,l);for(let a=0;a<=L.long;a+=5){const q=L.at(a);assert.ok(q[1]-HANG-c.ground(q[2],q[0])>-.35,`world ${k}: the seat is in the snow at ${a}`);}}}
});
