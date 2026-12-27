// Racing on worlds players built, your library, and the server's part: rooms anyone can join and the board of best times.
import test from 'node:test'; import assert from 'node:assert/strict'; import {DatabaseSync} from 'node:sqlite'; import {readFileSync,readdirSync} from 'node:fs'; import {createHash} from 'node:crypto';
import {racesOn,makeClock,timeOf,clockText,MISS} from '../public/race.js'; import {dream,encode,decode,HALF,STARTERS,routeX} from '../public/realm.js'; import * as PARKS from '../public/parks.js';
import {save,forget,saved,library} from '../public/mylibrary.js'; import {shelves} from '../public/places.js'; import * as COURSE from '../public/course.js';
import {api} from '../src/api.js'; import {BEST,maker,madeUp} from '../src/gallery.js'; import {Room,rooms,SEATS,PHRASES} from '../src/room.js'; import {LAYOUT} from '../public/net.js';
const kept=new Map();globalThis.localStorage??={getItem:k=>kept.get(k)??null,setItem:(k,v)=>kept.set(k,v)};
const token=id=>createHash('sha256').update('t'+id).digest('hex'), sha=s=>createHash('sha256').update(s).digest('hex'), run=n=>encode(dream(n)), park=PARKS.encode(PARKS.STARTERS.find(s=>s.park).park);
// Down the middle of every gate at a steady speed, or `off` metres beside one of them.
const ride=(gates,v=20,skip=-9,off=60)=>{const c=makeClock(gates);let t=0;for(let s=gates[0].s-30;s<gates.at(-1).s+30;s+=v/60,t+=1/60){const i=gates.findIndex(g=>g.s>=s), b=gates[i<0?gates.length-1:i], a=gates[Math.max(0,(i<0?gates.length:i)-1)], k=b.s===a.s?0:(s-a.s)/(b.s-a.s);c.step(s,Math.abs(s-gates[skip]?.s)<3?gates[skip].x+off:a.x+(b.x-a.x)*Math.max(0,Math.min(1,k)),t);}return c;};

test('every route of a world is a race, its gates stand on the route and in order',()=>{
  for(let n=1;n<=24;n++){const w=dream(n), list=racesOn(encode(w));assert.equal(list.length,w.routes.length);
    for(const r of list){assert.ok(r.gates.length>=4);assert.equal(r.gates[0].kind,'start');assert.equal(r.gates.at(-1).kind,'finish');r.gates.forEach((g,i)=>{assert.ok(Math.abs(g.x-routeX(w,r.r,g.s))<1);assert.ok(g.half>HALF);if(i)assert.ok(g.s-r.gates[i-1].s>=80,`${n}: ${g.s}`);});}}
  assert.equal(racesOn(park).length,1);assert.deepEqual(racesOn('laps'),[]);assert.deepEqual(racesOn('own2zzz'),[]);
});
test('the start of each race is a place you can drop in, above its first gate',async()=>{
  const id=run(3);await COURSE.loadRun(id);const c=COURSE.makeCourse(COURSE.wayOf(id));for(const r of racesOn(id)){const o=c.spots.find(o=>o.id===r.spot);assert.ok(o);assert.ok(o.s<r.gates[0].s-20);assert.ok(Math.abs(o.x-r.gates[0].x)<HALF);assert.ok(r.gates.at(-1).s<c.length-200);}
});
test('the clock starts at the gate, not at the top, and a missed gate costs five seconds',()=>{
  const {gates}=racesOn(run(3))[0], clean=ride(gates), long=(gates.at(-1).s-gates[0].s)/20;assert.ok(clean.over);assert.equal(clean.missed,0);assert.ok(Math.abs(clean.ms/1000-long)<.02,`${clean.ms} ${long}`);assert.equal(clean.splits.length,gates.length);
  const miss=ride(gates,20,2);assert.equal(miss.missed,1);assert.ok(Math.abs(miss.ms-clean.ms-MISS*1000)<20);
  const c=makeClock(gates);c.step(0,0,0);c.step(9999,0,1);assert.ok(c.over,'falling past everything still ends it');assert.equal(clockText(83456),'1:23.46');
});
test('a line ridden at fifteen pictures a second gives the same time as the clock on the screen',()=>{
  const {gates}=racesOn(run(3))[0], v=23, frames=[];for(let i=0;i/15*v<gates.at(-1).s+50;i++){const s=100+i/15*v;frames.push([s,routeX(dream(3),0,s)]);}
  const t=timeOf(frames,0,1,15,gates);assert.ok(Math.abs(t.ms-(gates.at(-1).s-gates[0].s)/v*1000)<5);assert.equal(timeOf(frames.slice(0,40),0,1,15,gates),null);
});
test('your library keeps what others built, by name and builder, on a shelf of its own',()=>{
  const id=run(5);assert.equal(save({run:id,name:'Sky\u202e high',maker:'Lunar Fox 12',id:'x'}),'');assert.equal(saved(id).name,'Sky high');assert.notEqual(save({run:'own2<b>',name:'x'}),'');assert.equal(save({run:park,name:'Kicker',maker:'Icy Owl 40'}),'');
  const runs={[id]:COURSE.wayOf(id).name,[park]:COURSE.wayOf(park).name,[run(6)]:'Mine'}, got=shelves(COURSE,runs), lib=got.find(s=>s.id==='library');assert.deepEqual(lib.cards.map(c=>[c.name,c.place]),[['Sky high','By Lunar Fox 12'],['Kicker','By Icy Owl 40']]);assert.ok(got.find(s=>s.id==='yours').cards.some(c=>c.name==='Mine'));
  forget(id);forget(park);assert.equal(library().length,0);assert.ok(!shelves(COURSE,runs).some(s=>s.id==='library'));
});

function app(){
  const dir=new URL('../migrations/',import.meta.url), lite=new DatabaseSync(':memory:');lite.exec('PRAGMA foreign_keys=ON');for(const f of readdirSync(dir).sort())lite.exec(readFileSync(new URL(f,dir),'utf8'));
  const st=(sql,a=[])=>{const go=m=>{const nums=/\?\d/.test(sql), q=lite.prepare(sql);return q[m](...(nums?[Object.fromEntries(a.map((v,i)=>[String(i+1),v]))]:a));};return {bind:(...b)=>st(sql,b),first:async()=>go('get')??null,all:async()=>({results:go('all')}),run:async()=>({meta:{changes:Number(go('run').changes)}})};};
  const ok={limit:async()=>({success:true})}, who=['boss','ana','ben','cy'];for(const id of who)lite.prepare('INSERT INTO users (id, email, created, role) VALUES (?, ?, 0, ?)').run(id,id+'@x.co',id==='boss'?'owner':null),lite.prepare('INSERT INTO sessions VALUES (?, ?, 9e15)').run(sha(token(id)),id);
  const env={DB:{prepare:s=>st(s),batch:async l=>{const out=[];for(const q of l)out.push(await q.all());return out;}},LIMIT:ok,CLIP_LIMIT:ok,EMAIL:{send:async()=>{}},MAIL_FROM:'a@b.co',STRANGERS:'on',CLIPS:{list:async()=>({objects:[]})}};
  const raw=(user,method,path,body)=>api(new Request('https://x/api/'+path,{method,headers:{origin:'https://x',...user?{cookie:'__Host-laps='+token(user)}:{},...body instanceof Uint8Array?{'content-length':String(body.length)}:{}},body:body instanceof Uint8Array?body:body&&JSON.stringify(body)}),env);
  const call=async(...a)=>{const r=await raw(...a);return {status:r.status,...await r.json()};};
  const world=(id,r,state=1,by='ana')=>{lite.prepare('INSERT INTO worlds (id, user_id, run, name, state, at, shown_at) VALUES (?, ?, ?, ?, ?, 0, 0)').run(id,by,r,'W',state);return id;};
  return {lite,env,raw,call,world};
}
const ID='11111111-1111-4111-8111-111111111111', ID2='22222222-2222-4222-8222-222222222222', NO='33333333-3333-4333-8333-333333333333';
const line=(r,n=900)=>{const words=new TextEncoder().encode(JSON.stringify({v:1,hz:15,n,cols:LAYOUT.slice(1),grabs:['mute'],rails:{},points:5,top:9,name:'Real Name',sport:'ski',run:r,look:{jacket:'#112233',wear:{hat:'beanie',body:{tall:3,legs:1}}}})), b=new Uint8Array(8+words.length+200);b.set([83,84,71,49]);new DataView(b.buffer).setUint32(4,words.length);b.set(words,8);return b;};

test('a time goes on the board under a made-up name, the best one counts, and it goes with its rider',async()=>{
  const a=app(), r=run(3);a.world(ID,r);const post=(who,ms,o={})=>a.call(who,'POST',`gallery/time?world=${o.id||ID}&route=${o.route??1}&ms=${ms}`,o.line||line(r));
  assert.equal((await post('',61000)).error,'signed_out');assert.equal((await post('ben',61000)).place,1);assert.equal((await post('cy',50000)).place,1);assert.equal((await post('ben',70000)).ms,61000,'a slower one changes nothing');assert.equal((await post('ben',45000)).place,1);
  const got=await a.call('ben','GET','gallery/world?run='+r);assert.deepEqual(got.times.map(t=>[t.route,t.ms,t.name,!!t.you]),[[1,45000,await maker('ben'),true],[1,50000,await maker('cy'),false]]);assert.ok(!/@|"ben"|"cy"/.test(JSON.stringify(got)));
  const file=new Uint8Array(await(await a.raw('','GET','gallery/time/'+got.times[0].id)).arrayBuffer()), h=JSON.parse(new TextDecoder().decode(file.subarray(8,8+new DataView(file.buffer).getUint32(4))));assert.equal(h.name,await maker('ben'));assert.equal(h.run,r);assert.deepEqual(h.look.wear.body,{legs:1},'not how tall they are');
  assert.equal((await a.call('cy','DELETE','gallery/time/'+got.times[0].id)).status,404);assert.equal((await a.call('ben','DELETE','gallery/time/'+got.times[0].id)).ok,true);assert.equal((await a.call('','GET','gallery/world?id='+ID)).times.length,1);
  assert.equal((await a.call('cy','POST','delete',{})).ok,true);assert.equal(a.lite.prepare('SELECT COUNT(*) AS n FROM world_times').get().n,0);
});
test('a run from another mountain, one too short for its time and one for a world nobody may see are refused',async()=>{
  const a=app(), r=run(3);a.world(ID,r);a.world(NO,run(4),0);const post=(q,l=line(r))=>a.call('ben','POST','gallery/time?'+q,l);
  assert.equal((await post(`world=${ID}&route=0&ms=60000`,line(run(4)))).error,'line');assert.equal((await post(`world=${ID}&route=0&ms=290000`,line(r,60))).error,'line');assert.equal((await post(`world=${NO}&route=0&ms=60000`,line(run(4)))).error,'missing');
  for(const q of [`world=${ID}&route=9&ms=60000`,`world=${ID}&route=0&ms=3`,`world=${ID}&route=0&ms=1.5`,'world=x&route=0&ms=60000'])assert.equal((await post(q)).error,'json');assert.equal((await post(`world=${ID}&route=0&ms=60000`,new Uint8Array(300))).error,'line');
  assert.equal((await a.call('ben','GET','gallery/world?id='+NO)).status,404);a.lite.exec("UPDATE users SET held = 1 WHERE id = 'ben'");assert.equal((await post(`world=${ID}&route=0&ms=60000`)).error,'held');
});
test('only the best twenty stay for each route',async()=>{
  const a=app(), r=run(3);a.world(ID,r);for(let i=0;i<BEST+5;i++){a.lite.prepare('INSERT INTO users (id, email, created) VALUES (?, ?, 0)').run('u'+i,i+'@y.co');a.lite.prepare('INSERT INTO world_times VALUES (?, ?, 0, ?, ?, ?, 0)').run('t'+i,ID,'u'+i,50000+i,new Uint8Array(3));}
  assert.equal((await a.call('ben','POST',`gallery/time?world=${ID}&route=0&ms=49000`,line(r))).place,1);assert.equal(a.lite.prepare('SELECT COUNT(*) AS n FROM world_times').get().n,BEST);assert.equal((await a.call('cy','POST',`gallery/time?world=${ID}&route=0&ms=90000`,line(r))).place,0);assert.equal((await a.call('','GET','gallery/world?id='+ID)).times.length,5);
});
test('parks go in the gallery too, and the list can show only one kind or who is busy',async()=>{
  const a=app();assert.equal((await a.call('ben','POST','gallery',{run:park,name:'My park'})).ok,true);a.world(ID,run(3));a.world(ID2,park.slice(0,10));a.lite.prepare('INSERT INTO world_rooms VALUES (?, 1, 5, ?)').run(ID2,Date.now());
  const ids=async q=>(await a.call('','GET','gallery'+q)).worlds.map(w=>w.id);assert.deepEqual(await ids('?kind=worlds'),[ID]);assert.deepEqual(await ids('?kind=courses'),[ID2]);assert.equal((await ids('?by=here'))[0],ID2);assert.equal((await a.call('','GET','gallery?by=here')).worlds[0].here,5);
});

class Sock{got=[];a=null;closed=0;send(m){this.got.push(typeof m==='string'?JSON.parse(m):m);}close(c){this.closed=c||1000;this.ctx.socks.delete(this);}serializeAttachment(a){this.a=structuredClone(a);}deserializeAttachment(){return this.a;}}
function hangout(a,world){
  const store=new Map(world?[['world',world],['open',1]]:[['open',1]]), ctx={socks:new Set(),getWebSockets(){return [...this.socks];},storage:{get:async k=>store.get(k),put:async(k,v)=>store.set(k,v),setAlarm:async()=>{},deleteAll:async()=>store.clear()}}, room=new Room(ctx,a?.env);
  return {room,join:async(name,run='laps')=>{const s=new Sock();s.ctx=ctx;ctx.socks.add(s);s.say=m=>room.webSocketMessage(s,JSON.stringify(m));await s.say({t:'hi',key:'k-'+name,name,run,look:{jacket:'#112233',wear:{hat:'beanie',body:{tall:4,legs:2}}}});return s;}};
}
test('strangers on a world see made-up names, and nothing anyone typed gets through',async()=>{
  const a=app(), r=run(3);a.world(ID,r);const h=hangout(a,{id:ID,room:1,run:r}), x=await h.join('Real Name','own1rude'), y=await h.join('Other Name'), seen=()=>x.got.at(-1);
  assert.equal(y.got[0].name,await madeUp('rider:k-Other Name'));assert.equal(y.got[0].room,1);assert.equal(y.got[0].riders[0].run,r,'everyone is on this world');assert.deepEqual(y.got[0].riders[0].look.wear.body,{legs:2});
  await y.say({t:'look',name:'Rude Words',run:'own1x',look:{}});assert.equal(seen().name,y.got[0].name);await y.say({t:'trick',name:'call me on 555',pts:50});assert.deepEqual(seen(),{t:'trick',n:2,name:'Trick',pts:50});
  const n=x.got.length;for(const m of [{t:'ghost',id:'a'.repeat(20)},{t:'drop'},{t:'screen',key:'z'},{t:'wave',k:PHRASES},{t:'wave',k:'hello'},{t:'time',ms:'now'}])await y.say(m);assert.equal(x.got.length,n);
  await y.say({t:'wave',k:1});assert.deepEqual(seen(),{t:'wave',n:2,k:1});await y.say({t:'wave',k:2});assert.equal(x.got.length,n+1,'not faster than anyone can read');assert.ok(!/Real|Other|Rude|555/.test(JSON.stringify([x.got,y.got])));
  assert.equal(a.lite.prepare('SELECT riders FROM world_rooms').get().riders,2);await h.room.leave(x);await h.room.leave(y);assert.equal(a.lite.prepare('SELECT COUNT(*) AS n FROM world_rooms').get().n,0);
});
test('one rider calls a race, everyone hears it, and the next call has to wait',async()=>{
  const r=run(3), h=hangout(null), x=await h.join('Ana',r), y=await h.join('Ben',r);await x.say({t:'race',r:1});assert.deepEqual(y.got.at(-1),{t:'race',n:1,r:1,run:r});assert.deepEqual(x.got.at(-1),y.got.at(-1));
  await y.say({t:'race',r:0});assert.deepEqual(y.got.at(-1),{t:'wait'});await y.say({t:'ready'});assert.deepEqual(x.got.at(-1),{t:'ready',n:2});await y.say({t:'time',ms:61234});assert.deepEqual(x.got.at(-1),{t:'time',n:2,ms:61234});
  const z=hangout(null), q=await z.join('Cy');await q.say({t:'race',r:0});assert.deepEqual(q.got.at(-1),{t:'wait'},'only on something a player built');
});
test('you join the fullest room with a free place, and get your own room back after losing signal',async()=>{
  const a=app(), r=run(3), to=[];a.world(ID,r);a.world(NO,run(4),0);a.env.ROOMS={idFromName:n=>n,get:n=>({fetch:async q=>{to.push([n,new URL(q.url).searchParams.get('run')]);return new Response('ok');}})};
  const go=async(id,q='',h={upgrade:'websocket'})=>(await rooms({url:`https://x/api/room/world-${id}${q}`,method:'GET',headers:new Headers({origin:'https://x',...h})},a.env)).status;
  a.env.STRANGERS=undefined;assert.equal(await go(ID),404);assert.equal((await a.call('','GET','gallery')).meet,undefined);assert.equal(to.length,0);a.env.STRANGERS='on';assert.equal((await a.call('','GET','gallery')).meet,true); // off unless it is switched on
  assert.equal(await go(ID),200);assert.deepEqual(to.at(-1),[`world:${ID}:1`,r]);const put=a.lite.prepare('INSERT INTO world_rooms VALUES (?, ?, ?, ?)');put.run(ID,1,SEATS,Date.now());await go(ID);assert.equal(to.at(-1)[0],`world:${ID}:2`);
  put.run(ID,2,2,Date.now());put.run(ID,3,5,Date.now());await go(ID);assert.equal(to.at(-1)[0],`world:${ID}:3`);await go(ID,'?room=2');assert.equal(to.at(-1)[0],`world:${ID}:2`);await go(ID,'?room=900');assert.equal(to.at(-1)[0],`world:${ID}:3`);
  await go(NO);assert.equal(to.at(-1)[1],'','one that isn’t in the gallery has no run, so the room turns you away');assert.equal(await go('nope'),404);assert.equal(await go(ID,'',{}),426);
});
