import test from 'node:test'; import assert from 'node:assert/strict';
import {Room,SEATS,FULL,rooms,card} from '../src/room.js';
class Sock{got=[];a=null;closed=0;send(m){this.got.push(typeof m==='string'?JSON.parse(m):m);}close(c){this.closed=c||1000;this.room.socks.delete(this);}serializeAttachment(a){this.a=structuredClone(a);}deserializeAttachment(){return this.a;}}
function make(){
  const store=new Map(),ctx={socks:new Set(),getWebSockets(){return [...this.socks];},storage:{get:async k=>store.get(k),put:async(k,v)=>store.set(k,v),setAlarm:async t=>store.set('alarm',t),deleteAll:async()=>store.clear()}};
  const room=new Room(ctx);
  return {room,store,ctx,join:async(name,key=name)=>{const s=new Sock();s.room=ctx;ctx.socks.add(s);await room.webSocketMessage(s,JSON.stringify({t:'hi',key,name,run:'laps',look:{}}));return s;}};
}
const last=s=>s.got.at(-1);
test('riders hear who is there, who comes and who goes, and never each other’s key',async()=>{
  const r=make(),a=await r.join('Ana','secret-a'),b=await r.join('Ben','secret-b');
  assert.deepEqual(a.got[0],{t:'in',you:1,riders:[],host:true});assert.equal(last(a).t,'rider');assert.equal(last(a).name,'Ben');
  assert.equal(b.got[0].you,2);assert.equal(b.got[0].riders[0].name,'Ana');assert.ok(!JSON.stringify([a.got,b.got]).includes('secret'));
  r.room.leave(b);assert.deepEqual(last(a),{t:'gone',n:2});
});
test('moves go to everyone else with the rider’s number in front',async()=>{
  const r=make(),a=await r.join('Ana'),b=await r.join('Ben'),n=a.got.length;
  await r.room.webSocketMessage(a,new Float32Array([1.5,-2]).buffer);
  const m=last(b);assert.equal(new DataView(m).getUint32(0,true),1);assert.deepEqual([...new Float32Array(m.slice(4))],[1.5,-2]);assert.equal(a.got.length,n);
  const before=b.got.length;await r.room.webSocketMessage(a,new ArrayBuffer(4096));await r.room.webSocketMessage(a,new ArrayBuffer(5));assert.equal(b.got.length,before,'too big or odd is dropped');
});
test('a ready-made line goes to the others as its number, and nothing typed gets through',async()=>{
  const r=make(),a=await r.join('Ana'),b=await r.join('Ben'),say=i=>r.room.webSocketMessage(a,JSON.stringify({t:'line',i,text:'hello'}));
  const n=b.got.length;for(const i of ['hello',-1,1.5,99,null])await say(i);assert.equal(b.got.length,n);
  await say(3);assert.deepEqual(last(b),{t:'line',n:1,i:3});await say(4);assert.equal(b.got.length,n+1,'not too many at once');
});
test('eight can ride, the ninth is told it is full, and a phone coming back takes its own place',async()=>{
  const r=make(),all=[];for(let i=0;i<SEATS;i++)all.push(await r.join('R'+i));
  const extra=await r.join('late');assert.equal(extra.closed,FULL);
  const back=await r.join('R3');assert.ok(all[3].closed);assert.equal(back.got[0].t,'in');assert.equal(back.got[0].riders.length,SEATS-1);
});
test('someone flooding the group is ignored, and a silent phone loses its place',async()=>{
  const r=make(),a=await r.join('Ana'),b=await r.join('Ben');b.got=[];
  for(let i=0;i<500;i++)await r.room.webSocketMessage(a,new ArrayBuffer(8));assert.ok(b.got.length<100,String(b.got.length));
  r.room.seen.get(b).at-=60000;r.room.seen.set(a,{left:80,at:Date.now()});r.room.swept=0;await r.room.webSocketMessage(a,new ArrayBuffer(8));assert.ok(b.closed);assert.deepEqual(last(a),{t:'gone',n:2});
});
test('only a name, a mountain and clothes are passed on',()=>{
  const c=card({name:'  Zo\u0000e\u202e  the   very long named one',cm:180,kg:70,email:'x@y.z',run:'<b>',sport:'x',look:{jacket:'#112233',pants:'url(x)',email:'x@y.z',wear:{hat:'beanie',cut:'"><img>'}}});
  assert.equal(c.name,'Zoe the very lon');assert.equal(c.run,'laps');assert.deepEqual(c.look,{jacket:'#112233',wear:{hat:'beanie'}});assert.ok(!/cm|kg|email/.test(JSON.stringify(c)));
});
test('an unused group is forgotten',async()=>{const r=make();r.store.set('open',1);await r.room.alarm();assert.equal(r.store.size,0);});
test('groups start only from the game itself, with a code that is easy to read out',async()=>{
  const env={LIMIT:{limit:async()=>({success:true})},CLIP_LIMIT:{limit:async()=>({success:true})},ROOMS:{idFromName:n=>n,get:n=>({fetch:async()=>new Response(n)})}},ask=(path,o)=>rooms(new Request('https://a.b'+path,o),env),origin={origin:'https://a.b'};
  assert.equal((await ask('/api/room',{method:'POST',headers:{origin:'https://evil.com'}})).status,403);
  assert.match((await (await ask('/api/room',{method:'POST',headers:origin})).json()).code,/^[A-HJKMNP-Z2-9]{6}$/);
  assert.equal((await ask('/api/room/nope',{headers:origin})).status,404);assert.equal((await ask('/api/room/ABCDEF',{headers:origin})).status,426);
});
test('a group can line up for a contest and hear each other’s times',async()=>{
  const r=make(),a=await r.join('Ana'),b=await r.join('Ben'),say=(s,m)=>r.room.webSocketMessage(s,JSON.stringify(m));
  await say(a,{t:'rule',rule:'host'});await say(a,{t:'drop',event:'superstar',run:'superstar'});assert.deepEqual(last(b),{t:'drop',n:1,run:'superstar',event:'superstar'});assert.deepEqual(last(a),last(b));
  await say(a,{t:'result',event:'superstar',v:48.1234});assert.deepEqual(last(b),{t:'result',n:1,event:'superstar',v:48.12});
  const n=b.got.length;for(const bad of [{v:-1},{v:'9'},{v:1e9},{event:'<b>',v:3},{event:7,v:3},{}])await say(a,{t:'result',event:'superstar',...bad});assert.equal(b.got.length,n);
  r.room.dropped=0;await say(a,{t:'drop',event:'<script>',run:'superstar'});assert.deepEqual(last(b),{t:'drop',n:1,run:'laps'});
  r.room.dropped=0;await say(a,{t:'drop',event:'superstar',run:'<b>'});assert.equal(last(b).run,'laps');
});
test('a booter somebody digs goes to the rest of the group, checked, and never back to them',async()=>{
  const r=make(),a=await r.join('Ana'),b=await r.join('Ben'),tell=o=>r.room.webSocketMessage(a,JSON.stringify({t:'dig',run:'copproam',...o})),site={id:'abcdef12',k:'booter',s:900,x:-40,way:.2,n:7},n=a.got.length;
  await tell({site:{...site,note:'hello'},add:1});assert.deepEqual(last(b),{t:'dig',n:1,run:'copproam',site,add:1});assert.equal(a.got.length,n);
  await tell({gone:site.id});assert.deepEqual(last(b),{t:'dig',n:1,run:'copproam',gone:site.id});
  const m=b.got.length;await tell({site:{...site,n:900}});await tell({site,run:'<b>'});await tell({});assert.equal(b.got.length,m);
});

test('the host asks the group to another mountain, and it goes only when enough say yes',async()=>{
  const r=make(),a=await r.join('Ana','ka'),b=await r.join('Ben','kb'),c=await r.join('Cal','kc'),say=(s,m)=>r.room.webSocketMessage(s,JSON.stringify(m)),got=(s,t)=>s.got.filter(m=>m.t===t).at(-1),done=()=>{r.room.dropped=0;for(const s of [a,b,c])s.got=[];};
  assert.ok(b.got[0].riders[0].host);assert.ok(!b.got[0].host);
  await say(b,{t:'move',run:'payday'});assert.deepEqual(last(b),{t:'no',why:'host'});assert.ok(!got(a,'vote'));
  await say(a,{t:'move',run:'<b>'});assert.ok(!got(b,'vote'));
  await say(a,{t:'move',run:'payday'});let v=got(b,'vote');assert.deepEqual([v.n,v.run,v.of,v.yes],[1,'payday',[1,2,3],[1]]);assert.ok(v.left>29000&&v.left<=30000);
  await say(a,{t:'move',run:'laps'});assert.deepEqual(last(a),{t:'no',why:'wait'});
  await say(b,{t:'ballot',id:v.id,yes:true});assert.ok(!got(a,'drop'));await say(c,{t:'ballot',id:v.id,yes:true});assert.deepEqual(last(b),{t:'drop',n:1,run:'payday'});assert.equal(got(b,'voted').ok,true);done();
  await say(a,{t:'move',run:'payday'});await say(c,{t:'ballot',id:got(c,'vote').id,yes:false});assert.equal(got(a,'voted').ok,false);assert.ok(!got(a,'drop'));done();
  await say(b,{t:'rule',rule:'host'});assert.ok(!got(a,'rule'),'only the host sets the rule');await say(a,{t:'rule',rule:'most'});assert.equal(got(c,'rule').rule,'most');
  await say(a,{t:'move',run:'payday'});await say(c,{t:'ballot',id:got(c,'vote').id,yes:true});assert.equal(last(b).t,'drop');done();
  await say(a,{t:'move',run:'payday'});r.room.vote.end=0;await say(b,{t:'line',i:1});assert.equal(got(a,'voted').ok,false,'after half a minute it is over');done();
  await say(a,{t:'rule',rule:'all'});await say(a,{t:'move',run:'payday'});await say(b,{t:'ballot',id:got(b,'vote').id,yes:true});c.close();r.room.leave(c);assert.equal(got(b,'drop')?.run??(await new Promise(f=>setTimeout(()=>f(got(b,'drop')?.run),5))),'payday','someone who left is not waited for');
  const d=await r.join('Dee','kd');assert.equal(d.got[0].riders.find(x=>x.name==='Ana').host,true);a.close();r.room.leave(a);r.room.dropped=0;
  await say(b,{t:'move',run:'payday'});assert.equal(got(d,'vote').n,2,'the next one leads while the host is away');r.room.closeVote();
  const e=await r.join('Ana','ka');assert.equal(e.got[0].host,true,'and the host is the host again on coming back');
});
