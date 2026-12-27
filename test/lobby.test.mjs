/* The shared mountain (src/lobby.js), on a real SQLite database and pretend Rooms: who gets in, who meets whom, and what strangers can and can't learn. */
import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
import {lobby,madeUp,AGE_ASKED} from '../src/lobby.js';import {SESSION_LIFE,api} from '../src/api.js';import {Room,card} from '../src/room.js';
const sha=s=>createHash('sha256').update(s).digest('hex'), DAY=864e5;
class Sock{got=[];a=null;closed=0;send(m){this.got.push(typeof m==='string'?JSON.parse(m):m);}close(c){this.closed=c||1000;this.ctx?.socks.delete(this);}serializeAttachment(a){this.a=structuredClone(a);}deserializeAttachment(){return this.a;}
  of(t){return this.got.filter(m=>m.t===t);}get moves(){return this.got.filter(m=>m instanceof ArrayBuffer).length;}}
function world({on='on'}={}){
  const lite=new DatabaseSync(':memory:'),dir=new URL('../migrations/',import.meta.url);for(const f of readdirSync(dir).sort())lite.exec(readFileSync(new URL(f,dir),'utf8'));
  const st=(sql,a=[])=>{const go=m=>lite.prepare(sql)[m](.../\?\d/.test(sql)?[Object.fromEntries(a.map((v,i)=>[String(i+1),v]))]:a);return {bind:(...b)=>st(sql,b),first:async()=>go('get')??null,all:async()=>({results:go('all')}),run:async()=>({meta:{changes:Number(go('run').changes)}})};};
  const ok={limit:async()=>({success:true})},all=new Map(),env={STRANGERS:on,DB:{prepare:s=>st(s)},LIMIT:ok,CLIP_LIMIT:ok,EMAIL:{send:async()=>{}}};
  const get=name=>{if(!all.has(name)){const store=new Map(),ctx={socks:new Set(),getWebSockets(){return [...this.socks];},acceptWebSocket(ws){ws.ctx=this;this.socks.add(ws);},storage:{get:async k=>structuredClone(store.get(k)),put:async(k,v)=>void store.set(k,structuredClone(v)),setAlarm:async()=>{},deleteAll:async()=>store.clear()}};all.set(name,{room:new Room(ctx,env),store});}return all.get(name);};
  env.ROOMS={idFromName:n=>n,get:n=>({fetch:(u,o)=>get(n).room.fetch(new Request(u,o))})};
  const user=(id,{asked=true,held=0}={})=>{const s=sha('cookie '+id);lite.prepare("INSERT INTO users (id,email,handle,held,created,data) VALUES (?,?,?,?,0,?)").run(id,id+'@secret.com',id.toLowerCase(),held,JSON.stringify({p:{name:'Real '+id},g:{}}));lite.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha(s),id,Date.now()+SESSION_LIFE-(asked?0:Date.now()-AGE_ASKED+DAY));return {cookie:'__Host-laps='+s,origin:'https://a.b'};};
  const post=(h,body,path='')=>lobby(new Request('https://a.b/api/lobby'+path,{method:'POST',headers:h,body:JSON.stringify(body)}),env);
  // Asks for a place, then comes in the way a phone does.
  const ride=async(id,h,group,run='alpine',more={})=>{const r=await post(h,{run,group}),j=await r.json();if(!r.ok)return j;const {room}=get('lobby:'+j.id),{admit}=await import('../src/lobby.js'),ws=new Sock();assert.equal(await admit(room,ws,id),true);
    await room.webSocketMessage(ws,JSON.stringify({t:'hi',name:'Real '+id,key:'k',run,look:{jacket:'#112233',wear:{body:{tall:-9,build:3,arms:1}}},...more}));return {ws,room,...j,h};};
  return {lite,env,get,user,post,ride};
}
const count=async f=>{const out=new Set();for(let i=0;i<500;i++)out.add(f());return out.size;};

test('while the switch is off, there is no shared mountain and nobody hears of one',async()=>{
  for(const on of [null,'','off','true']){const w=world({on}),h=w.user('Ana');assert.equal((await w.post(h,{run:'alpine'})).status,404);
    const me=await (await api(new Request('https://a.b/api/me',{headers:h}),{...w.env,STRANGERS:on})).json();assert.equal(me.user.id,'Ana');assert.ok(!('shared' in me));}
  const w=world(),h=w.user('Ana');assert.equal((await (await api(new Request('https://a.b/api/me',{headers:h}),w.env)).json()).shared,true);
  assert.ok(!/"STRANGERS"/.test(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8')),'the switch is not set in what gets published');
});
test('only accounts that were asked their age get in, and nobody who is on hold',async()=>{
  const w=world(),err=async(h,b={run:'alpine'})=>{const r=await w.post(h,b);return [r.status,(await r.json()).error];};
  assert.deepEqual(await err({origin:'https://a.b'}),[401,'signed_out']);assert.deepEqual(await err({...w.user('Old',{asked:false})}),[403,'again']);assert.deepEqual(await err(w.user('Bad',{held:1})),[403,'held']);
  const h=w.user('Ana');assert.deepEqual(await err({...h,origin:'https://evil.com'}),[403,'origin']);assert.deepEqual(await err(h,{run:'own1abc'}),[400,'run']);assert.equal((await w.post(h,{run:'alpine'})).status,200);
});
test('two groups of four share a mountain, friends stay together, and a third group gets a mountain of its own',async()=>{
  const w=world(),ids=[...'ABCDEFGHIJ'],hs=Object.fromEntries(ids.map(i=>[i,w.user(i)])),go=(i,g)=>w.ride(i,hs[i],g);
  const a=await go('A','AAAAAA'),e=await go('E','BBBBBB');assert.equal(e.id,a.id,'the second group joins the first');
  const third=await go('J','CCCCCC');assert.notEqual(third.id,a.id);
  for(const i of 'BCD')assert.equal((await go(i,'AAAAAA')).id,a.id);for(const i of 'FGH')assert.equal((await go(i,'BBBBBB')).id,a.id);
  assert.equal(a.room.riders().length,8);assert.equal((await go('I','AAAAAA')).error,'full','a fifth friend is told, not put with strangers');
});
test('two groups who arrive at the same moment still meet',async()=>{
  const w=world(),hs=['A','B'].map(i=>w.user(i)),r=await Promise.all(hs.map((h,i)=>w.post(h,{run:'alpine',group:'ABCDEF'.replace(/./,'XY'[i])}).then(r=>r.json())));assert.equal(r[0].id,r[1].id);
  const other=await (await w.post(w.user('C'),{run:'ruka'})).json();assert.notEqual(other.id,r[0].id,'another mountain is another place');
});
test('strangers learn a made-up name and the clothes, and nothing a player typed',async()=>{
  const w=world(),a=await w.ride('Ana',w.user('Ana'),'AAAAAA'),b=await w.ride('Ben',w.user('Ben'),'BBBBBB','alpine',{run:'own1abc'}),mate=await w.ride('Cat',w.user('Cat'),'AAAAAA');
  await b.room.webSocketMessage(b.ws,JSON.stringify({t:'trick',name:'call me 555 0100',pts:450}));
  for(const m of [{t:'ghost',id:'a'.repeat(20)},{t:'drop'},{t:'screen',key:'x'},{t:'pad',key:'x'},{t:'say',d:{x:'hello'}},{t:'chat',text:'hello'}])await b.room.webSocketMessage(b.ws,JSON.stringify(m));
  await b.room.webSocketMessage(b.ws,JSON.stringify({t:'look',name:'my number',run:'alpine',look:{jacket:'#445566'}}));
  const seen=JSON.stringify([...a.ws.got,...mate.ws.got]);for(const x of ['Real','555','Ana','Ben','hello','my number','BBBBBB','AAAAAA','own1','tall','build','uid','party','secret'])assert.ok(!seen.includes(x),x);
  assert.deepEqual(a.ws.of('trick'),[{t:'trick',n:2,pts:450}]);assert.match(a.name,/^[A-Z][a-z]+ [A-Z][a-z]+$/);assert.equal(a.ws.of('in')[0].name,a.name);
  assert.equal(a.ws.of('rider').find(m=>m.n===2).name,b.name);assert.equal(a.ws.of('rider').find(m=>m.n===2).mate,undefined);assert.equal(a.ws.of('rider').find(m=>m.n===3).mate,true,'you can tell your own group');
  assert.equal(a.ws.of('drop').length+a.ws.of('ghost').length,0);assert.ok(await count(()=>madeUp([]))>200);
});
test('moves reach everyone, and hiding someone cuts both off at once and for good',async()=>{
  const w=world(),a=await w.ride('Ana',w.user('Ana'),'AAAAAA'),b=await w.ride('Ben',w.user('Ben'),'BBBBBB'),c=await w.ride('Cat',w.user('Cat'),'BBBBBB'),move=new Float32Array([1,2]).buffer;
  await a.room.webSocketMessage(b.ws,move);assert.equal(a.ws.moves,1);assert.equal(c.ws.moves,1);
  assert.equal((await w.post(a.h,{n:2},`/${a.id}/report`)).status,200);assert.deepEqual(a.ws.of('gone'),[{t:'gone',n:2}]);assert.deepEqual(b.ws.of('gone'),[{t:'gone',n:1}]);
  await a.room.webSocketMessage(b.ws,move);await a.room.webSocketMessage(a.ws,move);assert.equal(a.ws.moves,1);assert.equal(b.ws.moves,0);assert.equal(c.ws.moves,3,'everyone else still sees both');
  await a.room.webSocketMessage(b.ws,JSON.stringify({t:'look',run:'alpine',look:{}}));assert.equal(a.ws.of('rider').filter(m=>m.n===2).length,1,'a change of clothes does not bring them back');
  a.room.leave(a.ws);const again=await w.ride('Ana',a.h,'DDDDDD');assert.notEqual(again.id,a.id,'never put together again');
  assert.equal(w.lite.prepare('SELECT COUNT(*) AS n FROM reports').get().n,0,'hiding alone reports nobody');
  const list=await (await api(new Request('https://a.b/api/blocks',{headers:a.h}),w.env)).json();assert.equal(list.blocks.length,1);assert.ok(!/ben/i.test(JSON.stringify(list)),'the list of blocked people does not say who it was');
});
test('a report reaches the owner with the right account, also after they left, and three people’s reports keep someone out',async()=>{
  const w=world(),bad=w.user('Bad');let b=await w.ride('Bad',bad,'BBBBBB');
  for(const [i,id] of ['Ana','Ben','Cat'].entries()){const h=w.user(id),a=await w.ride(id,h,'ACD'[i].repeat(6));assert.equal(a.id,b.id);const n=b.ws.a.n;if(i===2)b.room.leave(b.ws);
    assert.equal((await w.post(h,{n,reason:'nonsense'},`/${a.id}/report`)).status,400);assert.equal((await w.post(h,{n,reason:'bullying'},`/${a.id}/report`)).status,200);a.room.leave(a.ws);
    w.get('lobby:'+a.id).store.get('lobby').guests[id].at=0;}
  const r=w.lite.prepare('SELECT * FROM reports').all();assert.equal(r.length,3);assert.ok(r.every(x=>x.user_id==='Bad'&&x.reason==='bullying'&&x.note==='Shared mountain, riding as '+b.name));
  assert.equal((await (await w.post(bad,{run:'alpine'})).json()).error,'held');
  assert.equal((await w.post(w.user('Eve'),{n:1,reason:'spam'},`/${b.id}/report`)).status,404,'only someone who was there can report');
});
test('a friend can follow you there from your private group',async()=>{
  const w=world(),{room}=w.get('ABCDEF'),socks=[];for(const n of ['Ana','Ben']){const s=new Sock();room.ctx.acceptWebSocket(s);await room.webSocketMessage(s,JSON.stringify({t:'hi',key:n,name:n,run:'alpine',look:{}}));socks.push(s);}
  await room.webSocketMessage(socks[0],JSON.stringify({t:'shared',run:'alpine'}));await room.webSocketMessage(socks[0],JSON.stringify({t:'shared',run:'<b>'}));assert.deepEqual(socks[1].of('shared'),[{t:'shared',n:1,run:'alpine'}]);
});
