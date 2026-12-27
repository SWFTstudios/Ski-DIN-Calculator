import test from 'node:test'; import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs'; import {DatabaseSync} from 'node:sqlite';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {begin,step} from '../public/crowd.js';
import {makeStudy,cleanStyle,guestOf,inWords,pickTrick,RANGE,ENOUGH} from '../public/style.js';
import {guests,clean,RANGE as SERVER} from '../src/guests.js'; import {Room} from '../src/room.js';
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const course=makeCourse(RUNS.laps);
// Laps down one run by a player who always does the same things.
function study(board,pace,bag,seconds=150){
  const s=makeStudy();for(let t=0;t<seconds;){const p=spawn(course,4,0);Object.assign(p,{level:'beginner',board,going:true,v:3});const mind={pace,lane:0,bag};for(let q=0;q<70&&p.s<course.finish-20;q+=1/60,t+=1/60){pilot(p,course,mind,1/60);advance(p,course,1/60,board,!board);s.watch(p,course,1/60,'laps');}}
  return s;
}
const quick=study(false,19,[{spin:-1,grab:2}]), slow=study(true,8,[{}]), style=quick.card('ski');
test('the game learns a style from riding, and says nothing before there is enough',()=>{
  assert.equal(makeStudy().card('ski'),null);assert.ok(quick.time('ski')>ENOUGH);assert.equal(quick.card('board'),null,'skis and snowboard are learned apart');
  assert.ok(style.pace>slow.card('board').pace+3.5,`${style.pace} against ${slow.card('board').pace}`);assert.deepEqual(style.places,['laps']);
  const [half,grab]=style.bag[0];assert.ok(Math.abs(half)>=2&&half<0,'spins the way they spin: '+JSON.stringify(style.bag));assert.equal(grab%8,2);assert.ok(style.able>slow.card('board').able);
  assert.match(inWords(style,()=>'safety'),/safety/);
});
test('it carries on from what was saved, and damaged savings start afresh',()=>{
  const again=makeStudy(JSON.parse(JSON.stringify(quick.data)));assert.deepEqual(again.card('ski'),style);
  for(const x of [null,5,'x',[],{ski:5,places:7},{ski:{t:'9',bag:{'__proto__':1,'<b>':[1,1]},fast:['x']}}])assert.equal(makeStudy(x).card('ski'),null);
});
for(const board of [false,true])test(`a friend’s ${board?'snowboarder':'skier'} rides like the one it was learned from`,()=>{
  const fast=guestOf('a',{name:'Ana',sport:board?'board':'ski',style}), easy=guestOf('b',{name:'Bo',sport:board?'board':'ski',style:{...style,pace:6,top:8,bag:[]}});
  const run=b=>{let v=0,n=0;b.p=spawn(course,0,0);const P=spawn(course,4,0);begin(b,course,{s:20,x:0,base:0});for(let t=0;t<50&&b.p.s<course.finish-60;t+=1/60){step(b,course,1/60,[P]);assert.ok(Number.isFinite(b.p.s+b.p.x+b.p.y+b.p.v));if(b.p.v>1){v+=b.p.v;n++;}}return v/n;};
  const a=run(fast),b=run(easy);assert.ok(a>b+3,`${a} against ${b}`);assert.equal(fast.name,'Ana');
  const c=fast.contestant(),t=c.trick(1.5,()=>.3);assert.ok(c.able>=0&&c.able<=1&&c.pace>=11);assert.deepEqual(Object.keys(t).filter(k=>k!=='tweak').sort(),['flip','grab','half','late','side']);
});
test('a rider only tries what fits in the air they have',()=>{
  const y={...cleanStyle(style),bag:[[-4,2,0,5,1.4],[1,-1,0,5,.5]],miss:0};
  for(let i=0;i<40;i++)assert.ok(pickTrick(y,.7).half<=1);assert.ok([...Array(60)].some(()=>pickTrick(y,1.6).half===4));assert.equal(pickTrick(y,.2).half,0);
});
test('a card from someone else’s phone is brought within limits, on both sides alike',()=>{
  assert.deepEqual(SERVER,RANGE);
  const wild={...style,pace:1e9,side:-50,bag:[[99,99,9,1e9,99],['x',0,0,0,0],...Array(40).fill([1,1,0,1,1])],places:['laps','<b>','x'.repeat(50),...Array(30).fill('coppa')],extra:'x'}, a=cleanStyle(wild);
  assert.equal(a.pace,26);assert.equal(a.side,-1.3);assert.deepEqual(a.bag[0],[8,15,2,1e4,9]);assert.equal(a.bag.length,16);assert.equal(a.places.length,12);assert.equal(a.extra,undefined);
  assert.deepEqual(clean({name:'Ana',style:wild}).style,a);assert.equal(cleanStyle({...style,pace:NaN}),null);assert.equal(clean({name:'Ana',style:{...style,pace:'9'}}),null);assert.equal(guestOf('a',{style:null}),null);
  const c=clean({name:' <b>Ana</b> with a long name ',email:'a@b.co',kg:70,cm:180,run:'laps',sport:'board',style,look:{jacket:'#112233',pants:'url(x)',wear:{body:{tall:3,build:-2,hips:1}}}});
  assert.deepEqual(c.look,{jacket:'#112233',wear:{body:{hips:1}}});assert.ok(c.name.length<=16);assert.deepEqual(Object.keys(c).sort(),['goofy','look','name','poles','sport','style']);assert.deepEqual(c.style,cleanStyle(style),'a real card arrives whole');
});

/* The Worker's side, on a real SQLite database. */
function server(){
  const lite=new DatabaseSync(':memory:');lite.exec(readFileSync(new URL('../migrations/0008_guests.sql',import.meta.url),'utf8'));
  const st=(sql,a=[])=>{const go=m=>lite.prepare(sql)[m](.../\?\d/.test(sql)?[Object.fromEntries(a.map((v,i)=>[String(i+1),v]))]:a);return {bind:(...b)=>st(sql,b),first:async()=>go('get')??null,run:async()=>({meta:{changes:Number(go('run').changes)}})};};
  const ok={limit:async()=>({success:true})}, env={DB:{prepare:s=>st(s)},LIMIT:ok,CLIP_LIMIT:ok};
  return {env,count:()=>Number(lite.prepare('SELECT COUNT(*) n FROM guests').get().n),ask:(method,id='',o,h={},now=1e12)=>{const body=o&&(typeof o==='string'?o:JSON.stringify(o));return guests(new Request('https://a.b/api/guest'+(id&&'/'+id),{method,body,headers:{origin:'https://a.b',...body?{'content-length':String(body.length)}:{},...h}}),env,now);}};
}
const ana={name:'Ana',sport:'ski',style};
test('a sent rider opens from its link, keeps up, and is gone once taken back',async()=>{
  const w=server(),r=await (await w.ask('POST','',ana)).json(),key={'x-guest-key':r.key};assert.match(r.id,/^[a-z2-9]{20}$/);
  assert.equal((await (await w.ask('GET',r.id)).json()).name,'Ana');
  assert.equal((await w.ask('PUT',r.id,{...ana,name:'Mallory'},{'x-guest-key':'guess'})).status,403);assert.equal((await w.ask('DELETE',r.id,undefined,{'x-guest-key':'guess'})).status,403);assert.equal((await w.ask('DELETE',r.id)).status,403);
  assert.equal((await w.ask('PUT',r.id,{...ana,style:{...style,pace:9}},key)).status,200);const got=await (await w.ask('GET',r.id)).json();assert.equal(got.style.pace,9);assert.equal(got.name,'Ana');
  assert.equal((await w.ask('DELETE',r.id,undefined,key)).status,200);assert.equal((await w.ask('GET',r.id)).status,404);assert.equal((await w.ask('PUT',r.id,ana,key)).status,404);assert.equal(w.count(),0);
});
test('riders nobody plays any more go away, and other sites, junk and floods are turned down',async()=>{
  const w=server(),DAY=864e5,r=await (await w.ask('POST','',ana)).json(),key={'x-guest-key':r.key};
  await w.ask('PUT',r.id,ana,key,1e12+60*DAY);assert.equal((await w.ask('GET',r.id,undefined,{},1e12+100*DAY)).status,200,'playing keeps it');assert.equal((await w.ask('GET',r.id,undefined,{},1e12+151*DAY)).status,404);
  await w.ask('POST','',ana,{},1e12+151*DAY);assert.equal(w.count(),1);
  assert.equal((await w.ask('POST','',ana,{origin:'https://evil.com'})).status,403);assert.equal((await w.ask('POST','','not json')).status,415);assert.equal((await w.ask('POST','',{name:'Ana'})).status,415);assert.equal((await w.ask('POST','','x'.repeat(9000))).status,413);assert.equal((await w.ask('GET','../ghosts')).status,404);assert.equal((await w.ask('POST','','null')).status,415);
  w.env.LIMIT={limit:async()=>({success:false})};assert.equal((await w.ask('POST','',ana)).status,429);
});
test('a rider left for the group reaches friends who join later',async()=>{
  const store=new Map(),all=[],room=new Room({getWebSockets:()=>all,storage:{get:async k=>store.get(k),put:async(k,v)=>void store.set(k,v)}});
  const sock=()=>{let a=null;const s={said:[],send:m=>s.said.push(JSON.parse(m)),serializeAttachment:v=>a=structuredClone(v),deserializeAttachment:()=>a,close(){}};all.push(s);return s;}, say=(s,m)=>room.webSocketMessage(s,JSON.stringify(m));
  const a=sock(),b=sock(),id='abcdefghjkmnpqrstuvw';await say(a,{t:'hi',key:'a',name:'Ana'});await say(b,{t:'hi',key:'b',name:'Bo'});await say(a,{t:'guest',id});await say(a,{t:'guest',id:'<b>'});await say(a,{t:'guest',id});
  assert.deepEqual(b.said.filter(m=>m.t==='guest').map(m=>m.id),[id,id]);const c=sock();await say(c,{t:'hi',key:'c',name:'Cy'});assert.deepEqual(c.said.find(m=>m.t==='in').guests,[id]);
});
