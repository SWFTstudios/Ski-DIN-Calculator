import test from 'node:test'; import assert from 'node:assert/strict';
import link from '../public/link.js'; import phone from '../public/phone.js';
const {LINK}=link, wait=ms=>new Promise(r=>setTimeout(r,ms));
/* phone.js with a pretend server: `on` is what it listens to, `sent` what it says. */
async function rig(t,kept=''){
  const store=new Map(kept?[['laps-phone',kept]]:[]), sent=[], did=[];let on, state='ride', eat=false;
  globalThis.sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};globalThis.document={getElementById:()=>null};
  globalThis.LINK={...LINK,can:()=>false,room:async()=>({code:'ABCDEF',key:'tv'}),wire:(c,h,o)=>{on=o;return {say:m=>sent.push(m),close(){}};}};
  const P=phone.makePhone({esc:s=>s,small:()=>false,busy:()=>false,me:()=>({name:'Ana',sport:'ski'}),kit:()=>[['bindings','Unclip skis']],state:()=>state,say(){},using:v=>did.push(v?'phone':'keys'),lost:()=>did.push('lost'),split:()=>did.push('split'),press1:a=>did.push(a),press:()=>eat,
    act:{drive:(x,y)=>void 0,load:()=>did.push('load'),release:()=>did.push('release'),cancel(){}}});
  t.after(()=>P.hand());P.ready(true);await wait(5);let n=0;
  const thumb=(id,s)=>{const b=new Uint8Array(LINK.SIZE+4);new DataView(b.buffer).setUint32(0,id,true);b.set(new Uint8Array(LINK.pack(++n,{x:0,y:0,hx:0,hy:0,taps:0,...s})),4);on.move(b.buffer);P.step(.016);};
  return {P,did,sent,thumb,store,word:m=>on.word(m),set:s=>state=s,eat:v=>eat=v,seat:id=>sent.filter(m=>m.id===id).at(-1)?.d};
}
const pad=(id,key)=>({t:'pad',id,key,name:key});
test('one phone steers the ride, and a quick first tap already pops',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));assert.equal(r.seat(1).seat.name,'Ana');assert.deepEqual(r.seat(1).kit,[['bindings','Unclip skis']]);
  r.thumb(1,{});assert.equal(r.P.on,false,'resting thumbs leave the keyboard in charge');r.thumb(1,{held:true,taps:1});r.thumb(1,{taps:1});assert.deepEqual(r.did,['phone','load','release']);
});
test('a second phone waits, and can split the screen but not steer',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.word(pad(2,'b'));assert.equal(r.seat(2).seat,null);
  r.thumb(2,{held:true,taps:1});r.word({t:'say',id:2,d:{do:'pause'}});assert.deepEqual(r.did,[]);r.word({t:'say',id:2,d:{do:'split'}});assert.deepEqual(r.did,['split']);
});
test('the phone in charge stays in charge after a reload, whatever order they come back in',async t=>{
  const r=await rig(t,'b');r.word({t:'pads',pads:[pad(1,'a'),pad(2,'b')]});assert.ok(r.seat(2).seat);assert.equal(r.seat(1).seat,null);assert.equal(r.P.host(),'b');
  r.word({t:'gone',id:2});r.word(pad(7,'b'));assert.ok(r.seat(7).seat,'the same phone under a new number');
});
test('losing the phone mid ride pauses it, and only then',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.word({t:'gone',id:1});assert.deepEqual(r.did,[]);
  r.word(pad(1,'a'));r.thumb(1,{y:1});r.word({t:'gone',id:1});assert.equal(r.did.at(-1),'lost');
});
test('a tap that answers a lesson card is not a pop as well',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.eat(true);r.thumb(1,{held:true,taps:1});r.thumb(1,{taps:1});assert.deepEqual(r.did,['phone']);
});
test('buttons a phone makes up do nothing',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));for(const d of [{do:'kit',what:'record'},{do:'sound'},{do:'constructor'},null,'x'])r.word({t:'say',id:1,d});assert.deepEqual(r.did,[]);r.word({t:'say',id:1,d:{do:'kit',what:'bindings'}});assert.deepEqual(r.did,['bindings']);
});
test('the replay editor borrows the paired phone, and gives it back',async t=>{
  const r=await rig(t), got=[];r.word(pad(1,'a'));r.word(pad(2,'b'));r.set('away');r.P.edit({state:()=>({clip:3}),command:d=>got.push(d)});
  assert.equal(r.seat(1).state,'edit');assert.equal(r.seat(1).clip,3);assert.equal(r.seat(2).state,'edit');
  r.word({t:'say',id:2,d:{do:'edit',a:'split',v:1}});r.word({t:'say',id:1,d:{do:'pause'}});assert.deepEqual(got,[{do:'edit',a:'split',v:1}]);assert.deepEqual(r.did,[]);
  r.P.edit(null);assert.equal(r.seat(1).state,'away');r.word({t:'say',id:1,d:{do:'edit',a:'x'}});assert.equal(got.length,1);
});
