/* The shared mountain (src/lobby.js), on a real SQLite database and pretend Rooms: who gets in, who meets whom, and what strangers can and can't learn. */
import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';import {createHash} from 'node:crypto';
import {lobby,madeUp} from '../src/lobby.js';import {api} from '../src/api.js';import {RULES,band} from '../src/entry.js';import {moderate} from '../src/safety.js';import {Room,card} from '../src/room.js';
const sha=s=>createHash('sha256').update(s).digest('hex'), DAY=864e5;
class Sock{got=[];a=null;closed=0;send(m){this.got.push(typeof m==='string'?JSON.parse(m):m);}close(c){this.closed=c||1000;this.ctx?.socks.delete(this);}serializeAttachment(a){this.a=structuredClone(a);}deserializeAttachment(){return this.a;}
  of(t){return this.got.filter(m=>m.t===t);}get moves(){return this.got.filter(m=>m instanceof ArrayBuffer).length;}}
function world({on='on'}={}){const mails=[];
  const lite=new DatabaseSync(':memory:'),dir=new URL('../migrations/',import.meta.url);for(const f of readdirSync(dir).sort())lite.exec(readFileSync(new URL(f,dir),'utf8'));
  const st=(sql,a=[])=>{const go=m=>lite.prepare(sql)[m](.../\?\d/.test(sql)?[Object.fromEntries(a.map((v,i)=>[String(i+1),v]))]:a);return {bind:(...b)=>st(sql,b),first:async()=>go('get')??null,all:async()=>({results:go('all')}),run:async()=>({meta:{changes:Number(go('run').changes)}})};};
  const ok={limit:async()=>({success:true})},all=new Map(),env={STRANGERS:on,MAIL_FROM:'x@a.b',OWNER_EMAIL:'',DB:{prepare:s=>st(s),batch:async l=>{const out=[];for(const x of l)out.push(await x.run());return out;}},LIMIT:ok,CLIP_LIMIT:ok,EMAIL:{send:async m=>void mails.push(m)}};
  const get=name=>{if(!all.has(name)){const store=new Map(),ctx={socks:new Set(),getWebSockets(){return [...this.socks];},acceptWebSocket(ws){ws.ctx=this;this.socks.add(ws);},storage:{get:async k=>structuredClone(store.get(k)),put:async(k,v)=>void store.set(k,structuredClone(v)),setAlarm:async()=>{},deleteAll:async()=>store.clear()}};all.set(name,{room:new Room(ctx,env),store});}return all.get(name);};
  env.ROOMS={idFromName:n=>n,get:n=>({fetch:(u,o)=>get(n).room.fetch(new Request(u,o))})};
  const user=(id,{fresh=false,held=0}={})=>{const s=sha('cookie '+id);lite.prepare("INSERT INTO users (id,email,handle,held,created,data) VALUES (?,?,?,?,0,?)").run(id,id+'@secret.com',id.toLowerCase(),held,JSON.stringify({p:{name:'Real '+id},g:{}}));lite.prepare('INSERT INTO sessions VALUES (?,?,?)').run(sha(s),id,Date.now()+DAY);if(!fresh)lite.prepare("INSERT INTO shared_entry (user_id,band,aged,rules,agreed) VALUES (?,'adult',0,?,0)").run(id,RULES);return {cookie:'__Host-laps='+s,origin:'https://a.b'};};
  const post=(h,body,path='',cf={country:'US',regionCode:'CO'})=>lobby(Object.assign(new Request('https://a.b/api/lobby'+path,{method:'POST',headers:h,body:JSON.stringify(body)}),{cf}),env);
  // Asks for a place, then comes in the way a phone does.
  const ride=async(id,h,group,run='alpine',more={})=>{const r=await post(h,{run,group}),j=await r.json();if(!r.ok)return j;const {room}=get('lobby:'+j.id),{admit}=await import('../src/lobby.js'),ws=new Sock();assert.equal(await admit(room,ws,id),true);
    await room.webSocketMessage(ws,JSON.stringify({t:'hi',name:'Real '+id,key:'k',run,look:{jacket:'#112233',wear:{body:{tall:-9,build:3,arms:1}}},...more}));return {ws,room,...j,h};};
  return {lite,env,get,user,post,ride,mails};
}
const count=async f=>{const out=new Set();for(let i=0;i<500;i++)out.add(f());return out.size;};

test('while the switch is off, there is no shared mountain and nobody hears of one',async()=>{
  for(const on of [null,'','off','true']){const w=world({on}),h=w.user('Ana');assert.equal((await w.post(h,{run:'alpine'})).status,404);
    const me=await (await api(new Request('https://a.b/api/me',{headers:h}),{...w.env,STRANGERS:on})).json();assert.equal(me.user.id,'Ana');assert.ok(!('shared' in me));}
  const w=world(),h=w.user('Ana');assert.equal((await (await api(new Request('https://a.b/api/me',{headers:h}),w.env)).json()).shared,true);
  assert.ok(!/"STRANGERS"/.test(readFileSync(new URL('../wrangler.jsonc',import.meta.url),'utf8')),'the switch is not set in what gets published');
});
test('only signed-in accounts get in, and nobody who is on hold',async()=>{
  const w=world(),err=async(h,b={run:'alpine'})=>{const r=await w.post(h,b);return [r.status,(await r.json()).error];};
  assert.deepEqual(await err({origin:'https://a.b'}),[401,'signed_out']);assert.deepEqual(await err(w.user('New',{fresh:true})),[403,'entry']);assert.deepEqual(await err(w.user('Bad',{held:1})),[403,'held']);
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
  for(const m of [{t:'ghost',id:'a'.repeat(20)},{t:'guest',id:'a'.repeat(20)},{t:'drop'},{t:'screen',key:'x'},{t:'pad',key:'x'},{t:'say',d:{x:'hello'}},{t:'chat',text:'hello'}])await b.room.webSocketMessage(b.ws,JSON.stringify(m));
  await b.room.webSocketMessage(b.ws,JSON.stringify({t:'look',name:'my number',run:'alpine',look:{jacket:'#445566'}}));
  const seen=JSON.stringify([...a.ws.got,...mate.ws.got]);for(const x of ['Real','555','Ana','Ben','hello','my number','BBBBBB','AAAAAA','own1','tall','build','uid','party','secret'])assert.ok(!seen.includes(x),x);
  assert.deepEqual(a.ws.of('trick'),[{t:'trick',n:2,pts:450}]);assert.match(a.name,/^[A-Z][a-z]+ [A-Z][a-z]+$/);assert.equal(a.ws.of('in')[0].name,a.name);
  assert.equal(a.ws.of('rider').find(m=>m.n===2).name,b.name);assert.equal(a.ws.of('rider').find(m=>m.n===2).mate,undefined);assert.equal(a.ws.of('rider').find(m=>m.n===3).mate,true,'you can tell your own group');
  assert.equal(a.ws.of('drop').length+a.ws.of('ghost').length+a.ws.of('guest').length,0);assert.ok(await count(()=>madeUp([]))>200);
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
/* The way in (src/entry.js). */
const J=async r=>({status:(await r).status,...await (await r).json()}),born=years=>{const d=new Date();return {month:d.getUTCMonth()+1,year:d.getUTCFullYear()-years};};
const asks=w=>({enter:(h,b)=>J(w.post(h,b,'/enter')),go:h=>J(w.post(h,{run:'alpine'})),parent:b=>J(w.post({origin:'https://a.b'},b,'/parent')),token:()=>w.mails.at(-1).text.match(/parent\.html#([0-9a-f]{64})/)[1]});
test('which side of 13 and 18 someone is on',()=>{
  const now=Date.UTC(2026,11,27),at=(year,month)=>band({year,month},now);
  assert.equal(at(2008,11),'adult');assert.equal(at(2008,12),'teen','18 this month: the day is not known, so not yet');assert.equal(at(2013,11),'teen');assert.equal(at(2013,12),'soon');assert.equal(at(2014,1),'young');
  for(const b of [null,{},{year:'2000',month:1},{year:2000,month:13},{year:1800,month:1},{year:2027,month:1}])assert.equal(band(b,now),null);
});
test('an adult says their age, agrees to the rules and rides, and new rules ask again',async()=>{
  const w=world(),a=asks(w),h=w.user('Ana',{fresh:true});assert.equal((await a.go(h)).need,'age');assert.equal((await J(lobby(Object.assign(new Request('https://a.b/api/lobby',{headers:{cookie:h.cookie}}),{cf:{country:'US'}}),w.env))).need,'age','a browser sends no origin when it only asks');assert.equal((await a.enter(h,{agree:RULES})).error,'order');
  assert.equal((await a.enter(h,{born:born(30)})).need,'rules');assert.equal((await a.go(h)).need,'rules');assert.equal((await a.enter(h,{agree:'2020-01-01'})).error,'rules');
  assert.equal((await a.enter(h,{agree:RULES})).need,null);assert.equal((await a.go(h)).status,200);
  assert.ok(!JSON.stringify(w.lite.prepare('SELECT * FROM shared_entry').get()).includes(String(born(30).year)),'the birthday is not kept');
  w.lite.exec("UPDATE shared_entry SET rules='2020-01-01'");assert.equal((await a.go(h)).need,'rules');
});
test('someone who says they are under 13 stays out, can’t try another year, and the owner hears of it',async()=>{
  const w=world(),a=asks(w),h=w.user('Kid',{fresh:true});assert.equal((await a.enter(h,{born:born(12)})).need,'young');assert.equal((await a.enter(h,{born:born(40)})).need,'young');
  assert.equal((await a.enter(h,{parent:'mum@home.com'})).need,'young');assert.equal((await a.go(h)).need,'young');assert.equal(w.mails.length,0);assert.equal(w.lite.prepare('SELECT reason FROM reports').get().reason,'age');
});
test('from 13 to 17 a parent has to say yes, and can take it back while they ride',async()=>{
  const w=world(),a=asks(w),h=w.user('Tim',{fresh:true});assert.equal((await a.enter(h,{born:born(15)})).need,'parent');assert.equal((await a.enter(h,{agree:RULES})).error,'order');
  for(const own of ['tim@secret.com','T.im+mum@secret.com'])assert.equal((await a.enter(h,{parent:own})).error,'own');for(const bad of ['','x','a@b','a@b.com, c@d.com',{},null])assert.equal((await a.enter(h,{parent:bad})).error,'email');
  const r=await a.enter(h,{parent:' Mum@Home.com '});assert.equal(r.need,'waiting');assert.equal(r.parent,'mum@home.com');assert.equal(w.mails.at(-1).to,'mum@home.com');assert.ok(!JSON.stringify(w.mails).includes('Tim@secret'),'the email does not give the teen’s address away');
  const token=a.token();assert.ok(!JSON.stringify(w.lite.prepare('SELECT * FROM shared_entry').get()).includes(token),'only a hash of the link is kept');
  assert.equal((await a.go(h)).need,'waiting');assert.equal((await a.parent({token})).allowed,false);
  assert.equal((await a.parent({token,answer:'yes',rules:RULES})).error,'tick');assert.equal((await a.parent({token,answer:'yes',adult:true,rules:'old'})).error,'tick');assert.equal((await a.go(h)).need,'waiting');
  assert.equal((await a.parent({token,answer:'yes',adult:true,rules:RULES})).allowed,true);assert.equal(w.mails.length,2,'the parent gets a way to take it back');assert.equal((await a.go(h)).need,'rules');
  assert.equal((await a.enter(h,{agree:RULES})).need,null);const on=await w.ride('Tim',h,'AAAAAA');assert.equal(on.room.riders().length,1);
  assert.equal((await a.parent({token,answer:'no'})).stopped,true);assert.equal(on.room.riders().length,0);assert.ok(on.ws.closed,'they are off the mountain at once');assert.equal((await a.go(h)).need,'parent');
  assert.equal(w.lite.prepare('SELECT parent FROM shared_entry').get().parent,null);assert.equal((await a.parent({token})).status,404);
});
test('a parent’s link runs out after a week, made-up links do nothing, and a parent can’t be flooded',async()=>{
  const w=world(),a=asks(w),h=w.user('Tim',{fresh:true});await a.enter(h,{born:born(15)});await a.enter(h,{parent:'mum@home.com'});const token=a.token();
  for(const t of [undefined,'','x','0'.repeat(64),{}])assert.equal((await a.parent({token:t,answer:'yes',adult:true,rules:RULES})).status,404);
  w.lite.prepare('UPDATE shared_entry SET asked=?').run(Date.now()-7*DAY-1);assert.equal((await a.parent({token,answer:'yes',adult:true,rules:RULES})).status,404);assert.equal((await a.go(h)).need,'parent');
  await a.enter(h,{parent:'mum@home.com'});assert.equal((await a.parent({token})).status,404,'a new link replaces the old one');await a.enter(h,{parent:'mum@home.com'});assert.equal((await a.enter(h,{parent:'mum@home.com'})).error,'slow');
  const sis=w.user('Sis',{fresh:true});await a.enter(sis,{born:born(14)});assert.equal((await a.enter(sis,{parent:'mum@home.com'})).error,'slow');assert.equal(w.mails.length,3);
});
test('it is only open where it was checked',async()=>{
  const w=world(),h=w.user('Ana'),at=async(cf)=>(await J(w.post(h,{run:'alpine'},'',cf))).need??null;assert.equal(await at(),null);for(const cf of [undefined,{},{country:'GB'},{country:'T1'}].slice(1))assert.equal(await at(cf),'place');
  w.env.STRANGERS_NOT='TX, UT';assert.equal(await at({country:'US',regionCode:'TX'}),'place');assert.equal(await at({country:'US',regionCode:'CO'}),null);w.env.STRANGERS_IN='US,CA';assert.equal(await at({country:'CA',regionCode:'QC'}),null);
});
test('the pages for it are only there while it is on, and say the same version as the server',async()=>{
  const page=readFileSync(new URL('../public/shared.html',import.meta.url),'utf8');assert.ok(page.includes('Version '+RULES),'a change to the rules needs a new version, which asks everyone again');
  const worker=readFileSync(new URL('../src/worker.js',import.meta.url),'utf8');assert.match(worker,/SHARED\.has\(path\) && !strangers\(env\)/);
});
