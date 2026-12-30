import test from 'node:test'; import assert from 'node:assert/strict';
import link from '../public/link.js'; import phone from '../public/phone.js'; import rumble from '../public/rumble.js';
globalThis.RUMBLE=rumble.RUMBLE;const {LINK}=link, wait=ms=>new Promise(r=>setTimeout(r,ms));
const pen=()=>{const did=[];return {did,act:{move:(x,y)=>did.push(['move',x,y]),scroll:(x,y)=>did.push(['scroll',x,y]),down:()=>did.push('down'),up:()=>did.push('up')}};};
const send=(m,n,s)=>m.hear(LINK.open(LINK.pack(n,{point:true,mx:0,my:0,sx:0,sy:0,clicks:0,...s})));
test('a trackpad packet is as small as a thumb packet, and neither is taken for the other',()=>{
  const p=LINK.pack(9,{point:true,mx:12.5,my:-3,sx:4,sy:-40.25,clicks:7,press:true});assert.equal(p.byteLength,LINK.SIZE);
  assert.deepEqual(LINK.open(p),{n:9,point:true,sx:4,sy:-40.25,clicks:7,held:true,mx:12.5,my:-3});
  assert.equal(LINK.open(LINK.pack(1,{x:1,y:1,held:true,turn:true,lost:true})).point,undefined);
});
test('the cursor starts where it is, and a lost or late packet costs nothing',()=>{
  const {did,act}=pen(), m=LINK.mouse(act);send(m,1,{mx:500,my:80});assert.deepEqual(did,[]);
  send(m,2,{mx:510,my:80});send(m,5,{mx:540,my:70});send(m,4,{mx:530,my:75});assert.deepEqual(did,[['move',10,0],['move',30,-10]]);
});
test('sliding on and on never jumps when the totals run over',()=>{
  const {did,act}=pen(), m=LINK.mouse(act);let x=0;for(let n=1;n<400;n++)send(m,n,{mx:x+=100});assert.ok(did.length>390&&did.every(d=>d[1]===100));
});
test('every click counts once: quick, double, held and dragged',()=>{
  const {did,act}=pen(), m=LINK.mouse(act);send(m,1,{});send(m,2,{clicks:1});send(m,3,{clicks:1});assert.deepEqual(did,['down','up']);
  did.length=0;send(m,4,{clicks:3});assert.deepEqual(did,['down','up','down','up']);
  did.length=0;send(m,5,{clicks:4,press:true});send(m,6,{clicks:4,press:true,mx:9});send(m,7,{clicks:4,mx:9});assert.deepEqual(did,['down',['move',9,0],'up']);
});
test('a phone that leaves lets go of what it was dragging',()=>{
  const {did,act}=pen(), m=LINK.mouse(act);send(m,1,{});send(m,2,{clicks:1,press:true});m.forget();assert.deepEqual(did,['down','up']);
});

async function rig(t){
  const did=[], sent=[];let on, state='ride', game=null;
  globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};globalThis.document={getElementById:()=>null};
  globalThis.LINK={...LINK,can:()=>false,room:async()=>({code:'ABCDEF',key:'tv'}),wire:(c,h,o)=>{on=o;return {say:m=>sent.push(m),close(){}};}};
  const cursor={hand:()=>LINK.mouse({move:(x,y)=>did.push(['move',x,y]),scroll(){},down:()=>did.push('down'),up:()=>did.push('up')}),show(){did.push('show');},hide(){did.push('hide');},field:()=>null,answer:(p,d)=>did.push(['answer',d.i])};
  const P=phone.makePhone({esc:s=>s,small:()=>false,busy:()=>false,me:()=>({name:'Ana',sport:'ski'}),kit:()=>[],state:()=>state,say(){},using(){},lost(){},split(){},eat:()=>false,
    act:{drive(){},turn(){},centre(){},thumb(){did.push('load');},release(){did.push('release');},cancel(){}},views:{},view:()=>'mid',cursor,points:()=>false,game:()=>game,tap:(i,n)=>did.push(['tap',i,n]),back:()=>did.push('back')});
  t.after(()=>P.hand());P.ready(true);await wait(5);let n=0;
  return {did,P,word:d=>on.word(d),set:s=>state=s,play:g=>game=g,seat:id=>sent.filter(m=>m.id===id&&!m.d.feel).at(-1)?.d,
    move:(id,s)=>{const b=new Uint8Array(LINK.SIZE+4);new DataView(b.buffer).setUint32(0,id,true);b.set(new Uint8Array(LINK.pack(++n,s)),4);on.move(b.buffer);P.step(.016);}};
}
const pad=(id,key)=>({t:'pad',id,key,name:key}), point={point:true,mx:0,my:0,sx:0,sy:0,clicks:0};
test('the phone is told to be a trackpad when you pause, and thumbs when you ride',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));assert.ok(!r.seat(1).cursor);r.set('paused');r.P.step(.016);r.word({t:'say',id:1,d:{do:'none'}});assert.equal(r.seat(1).cursor,true);
});
test('a trackpad moves the cursor and never pops the rider, and only for the phone in charge',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.word(pad(2,'b'));r.move(1,point);r.did.length=0;r.move(1,{...point,mx:20,clicks:1});
  assert.ok(r.did.some(d=>d[0]==='move'&&d[1]===20)&&r.did.includes('down'));assert.ok(!r.did.includes('load'));
  r.did.length=0;r.move(2,{...point,mx:300,clicks:4});assert.deepEqual(r.did,[]);
});
test('a mini game shows on the phone in charge, and its buttons go back to the big screen',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.word(pad(2,'b'));r.play({title:'Snack stand',keys:['Cocoa']});r.word({t:'say',id:1,d:{do:'none'}});
  assert.equal(r.seat(1).game.title,'Snack stand');assert.ok(!r.seat(2).game);
  r.did.length=0;r.word({t:'say',id:2,d:{do:'game',i:0,t:'Cocoa'}});r.word({t:'say',id:1,d:{do:'game',i:'0',t:'Cocoa'}});assert.deepEqual(r.did,[]);
  r.word({t:'say',id:1,d:{do:'game',i:0,t:'Cocoa'}});assert.deepEqual(r.did,[['tap',0,'Cocoa']]);
  r.word({t:'say',id:1,d:{do:'back'}});assert.ok(!r.did.includes('back'),'no way back while you ride');r.set('paused');r.word({t:'say',id:1,d:{do:'back'}});assert.ok(r.did.includes('back'));
});
