import test from 'node:test'; import assert from 'node:assert/strict';
import {panes,lane} from '../public/split.js'; import link from '../public/link.js'; import qr from '../public/qr.js'; import {Room} from '../src/room.js';
const {LINK}=link, {QR}=qr;

test('the panes fill the screen without overlapping, on a wide and a tall one',()=>{
  for(const [w,h] of [[1920,1080],[400,900]])for(let n=1;n<=4;n++){
    const a=panes(n,w,h);assert.equal(a.length,n);assert.ok(Math.abs(a.reduce((t,p)=>t+p.w*p.h,0)-1)<1e-9);
    for(let i=0;i<n;i++)for(let j=0;j<i;j++)assert.ok(a[i].x+a[i].w<=a[j].x+1e-9||a[j].x+a[j].w<=a[i].x+1e-9||a[i].y+a[i].h<=a[j].y+1e-9||a[j].y+a[j].h<=a[i].y+1e-9);
  }
  assert.deepEqual(panes(2,1920,1080).map(p=>p.h),[1,1]);assert.deepEqual(panes(2,400,900).map(p=>p.w),[1,1]);
  assert.deepEqual([0,1,2].map(i=>lane(i,3)),[-1.7,0,1.7]);
});

const S={x:0,y:0,hx:0,hy:0,held:false,lost:false,taps:0};
function rig(){const did=[],act={drive:(x,y)=>act.at=[x,y],thumb:(x,y)=>did.push('load'),release:()=>did.push('release'),cancel:()=>did.push('cancel')},h=LINK.hands(act);let n=0;
  return {did,act,h,send:s=>h.hear(LINK.open(LINK.pack(++n,{...S,...s}))),at:(k,s)=>h.hear(LINK.open(LINK.pack(k,{...S,...s})))};}
test('what a thumb does survives the trip, and junk does not get in',()=>{
  const b=LINK.pack(70000,{x:-1,y:.5,hx:.25,hy:-.75,held:true,lost:false,taps:300}),o=LINK.open(b);
  assert.equal(b.byteLength,LINK.SIZE);assert.equal(o.x,-1);for(const [k,v] of [['y',.5],['hx',.25],['hy',-.75]])assert.ok(Math.abs(o[k]-v)<.01);
  assert.equal(o.held,true);assert.equal(o.taps,300&255);assert.equal(LINK.open(new ArrayBuffer(8)),null);assert.equal(LINK.open('hi'),null);
});
test('a tap between two frames still pops, once',()=>{
  const r=rig();r.send({});r.h.step(.016);r.send({held:true,taps:1});r.send({taps:1});r.h.step(.016);r.h.step(.016);assert.deepEqual(r.did,['load','release']);
});
test('a lost packet costs nothing, and a late one is ignored',()=>{
  const r=rig();r.at(1,{});r.h.step(.016);r.at(3,{taps:1});r.at(2,{held:true,taps:1});r.h.step(.016);assert.deepEqual(r.did,['load','release']);
  r.at(65535,{held:true,taps:2});r.h.step(.016);assert.equal(r.did.length,2);
});
test('a held thumb lets go once, and a touch the phone took away never pops',()=>{
  const r=rig();r.send({});r.h.step(.016);r.send({held:true,taps:1});r.h.step(.016);r.h.step(.016);assert.deepEqual(r.did,['load']);r.send({taps:1});r.h.step(.016);assert.deepEqual(r.did,['load','release']);
  r.send({held:true,taps:2});r.h.step(.016);r.send({lost:true,taps:2});r.h.step(.016);assert.equal(r.did.at(-1),'cancel');
});
test('a phone that goes silent stops steering',()=>{const r=rig();r.send({x:1,held:true,taps:1});r.h.step(.016);r.h.step(2);assert.equal(r.did.at(-1),'cancel');assert.ok(r.h.quiet);});

class Sock{got=[];a=null;closed=0;send(m){this.got.push(typeof m==='string'?JSON.parse(m):m);}close(c){this.closed=c||1000;this.ctx.socks.delete(this);}serializeAttachment(a){this.a=structuredClone(a);}deserializeAttachment(){return this.a;}}
function make(){const store=new Map(),ctx={socks:new Set(),getWebSockets(){return [...this.socks];},storage:{get:async k=>store.get(k),put:async(k,v)=>store.set(k,v)}},room=new Room(ctx);
  return {room,join:async m=>{const s=new Sock();s.ctx=ctx;ctx.socks.add(s);await room.webSocketMessage(s,JSON.stringify(m));return s;},say:(s,m)=>room.webSocketMessage(s,m instanceof ArrayBuffer?m:JSON.stringify(m))};}
test('phones talk to the screen and the screen to each phone, never phone to phone',async()=>{
  const r=make(),tv=await r.join({t:'screen',key:'tv'}),a=await r.join({t:'pad',key:'a',name:'Ana'}),b=await r.join({t:'pad',key:'b'});
  assert.deepEqual(a.got[0],{t:'you',id:1,lit:true});assert.equal(tv.got[1].name,'Ana');assert.equal(tv.got[2].named,false);
  const n=b.got.length;await r.say(a,LINK.pack(5,S));const m=tv.got.at(-1);assert.equal(new DataView(m).getUint32(0,true),1);assert.equal(LINK.open(m.slice(4)).n,5);
  await r.say(a,{t:'say',d:{do:'go'}});assert.deepEqual(tv.got.at(-1),{t:'say',id:1,d:{do:'go'}});assert.equal(b.got.length,n);
  await r.say(tv,{t:'say',id:2,d:{state:'ride'}});assert.deepEqual(b.got.at(-1),{t:'say',d:{state:'ride'}});assert.equal(a.got.length,1);
});
test('a second screen can’t take over, and a reloaded phone is known by its key',async()=>{
  const r=make(),tv=await r.join({t:'screen',key:'tv'}),x=await r.join({t:'screen',key:'other'});assert.ok(x.closed);
  const a=await r.join({t:'pad',key:'a'});r.room.leave(a);assert.deepEqual(tv.got.at(-1),{t:'gone',id:1});await r.join({t:'pad',key:'a'});assert.equal(tv.got.at(-1).key,'a');
  const back=await r.join({t:'screen',key:'tv'});assert.ok(tv.closed);assert.equal(back.got[0].pads[0].key,'a');
});
test('two riders on one screen both count online, and only the first gets everyone’s moves',async()=>{
  const r=make(),hi=(key,more)=>r.join({t:'hi',key,name:key,run:'laps',look:{},...more}),a=await hi('a'),b=await hi('b',{with:1,mute:true}),c=await hi('c');
  assert.equal(c.got[0].riders.length,2);assert.equal(c.got[0].riders[1].with,1);assert.ok(!('mute' in c.got[0].riders[1])&&!('key' in c.got[0].riders[1]));
  const n=b.got.length;await r.say(c,new Float32Array([1]).buffer);assert.equal(b.got.length,n);assert.ok(a.got.at(-1) instanceof ArrayBuffer);
});
test('the code to scan is a proper QR code',()=>{
  const g=QR.grid('https://ski-din-calculator.elombe.workers.dev/pad.html#ABC234'),n=g.length;assert.equal((n-17)%4,0);
  for(const [y,x] of [[0,0],[0,n-7],[n-7,0]])for(let i=0;i<7;i++)assert.ok(g[y][x+i]&&g[y+i][x]&&g[y+3][x+3]);
});
test('the camera pad: lost packets, wrapping and a finger held too long',()=>{
  let x=0,y=0,held=null;const w=LINK.swipes((a,b,h)=>{x+=a;y+=b;held=h;}), at=(n,s)=>w.hear(LINK.open(LINK.pack(n,{...S,turn:true,...s}))), run=n=>{for(let i=0;i<n;i++)w.step(.016);};
  at(1,{tx:8180,ty:0});at(4,{tx:8200,ty:3.25});at(3,{tx:8190,ty:0});run(40);assert.ok(Math.abs(x-20)<.01&&Math.abs(y-3.25)<.01,`${x} ${y}`);assert.equal(held,true);
  run(120);assert.equal(held,false,'no word for a while lets go');at(5,{tx:8210,ty:3.25,turn:false});run(40);assert.ok(Math.abs(x-30)<.01);
});
