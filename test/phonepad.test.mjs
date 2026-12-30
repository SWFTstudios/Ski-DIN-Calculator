import test from 'node:test'; import assert from 'node:assert/strict';
import link from '../public/link.js'; import phone from '../public/phone.js'; import rumble from '../public/rumble.js';
globalThis.RUMBLE=rumble.RUMBLE;const {LINK}=link, wait=ms=>new Promise(r=>setTimeout(r,ms));
/* phone.js with a pretend server: `on` is what it listens to, `sent` what it says. */
async function rig(t,kept='',more={}){
  const store=new Map(kept?[['laps-phone',kept]]:[]), sent=[], did=[], turns=[];let on, state='ride', eat=false;
  globalThis.sessionStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};globalThis.document={getElementById:()=>null};
  globalThis.LINK={...LINK,can:()=>false,room:async()=>({code:'ABCDEF',key:'tv'}),wire:(c,h,o)=>{on=o;return {say:m=>sent.push(m),close(){}};}};
  const P=phone.makePhone({esc:s=>s,small:()=>false,busy:()=>false,me:()=>({name:'Ana',sport:'ski'}),kit:()=>[['bindings','Unclip skis']],state:()=>state,say(){},using:v=>did.push(v?'phone':'keys'),lost:()=>did.push('lost'),split:()=>did.push('split'),press1:a=>did.push(a),press:()=>eat,
    act:{drive:(x,y)=>void 0,turn:(x,y,h)=>turns.push([x,y,h]),centre:()=>did.push('centre'),thumb:()=>did.push('load'),release:()=>did.push('release'),cancel(){}},views:{mid:'Middle',far:'Far'},view:v=>v?did.push(v):'mid',...more});
  t.after(()=>P.hand());P.ready(true);await wait(5);let n=0;
  const thumb=(id,s)=>{const b=new Uint8Array(LINK.SIZE+4);new DataView(b.buffer).setUint32(0,id,true);b.set(new Uint8Array(LINK.pack(++n,{x:0,y:0,hx:0,hy:0,taps:0,...s})),4);on.move(b.buffer);P.look(.016);P.step(.016);};
  return {P,did,turns,sent,thumb,store,word:m=>on.word(m),set:s=>state=s,eat:v=>eat=v,seat:id=>sent.filter(m=>m.id===id).at(-1)?.d};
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
test('the camera pad turns the view, whoever steers, and only for the phone in charge',async t=>{
  const r=await rig(t), sum=()=>r.turns.reduce((a,[x,y])=>[a[0]+x,a[1]+y],[0,0]).map(Math.round);r.word(pad(1,'a'));r.word(pad(2,'b'));
  r.thumb(1,{tx:50});r.thumb(1,{tx:90,ty:-20,turn:true});assert.equal(r.P.on,false,'looking around leaves the keyboard in charge');
  for(let i=0;i<40;i++)r.P.look(.016);assert.deepEqual(sum(),[40,-20],'only what was slid since the first word');assert.equal(r.turns.at(-1)[2],true);
  r.thumb(2,{tx:0});r.thumb(2,{tx:300});for(let i=0;i<9;i++)r.P.look(.016);assert.deepEqual(sum(),[40,-20]);
  r.word({t:'gone',id:1});assert.deepEqual(r.turns.at(-1),[0,0,false],'a phone that leaves lets go of the camera');
});
test('a phone picks a view by name, and only a real one',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));assert.deepEqual([r.seat(1).view,r.seat(1).views],['mid',[['mid','Middle'],['far','Far']]]);
  for(const what of ['far','constructor','toString',7])r.word({t:'say',id:1,d:{do:'view',what}});r.word({t:'say',id:1,d:{do:'centre'}});assert.deepEqual(r.did,['far','centre']);
});
test('Ride on hands over even though the menu shuts a moment later',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.set('paused');r.word({t:'say',id:1,d:{do:'go'}});assert.equal(r.P.on,false);r.set('ride');await wait(90);assert.equal(r.P.on,true);
});
test('the phone in charge feels the ride, a waiting one does not',async t=>{
  const r=await rig(t);r.word(pad(1,'a'));r.word(pad(2,'b'));r.thumb(1,{x:.6});r.sent.length=0;
  r.P.feel({strong:.5,weak:.5,hit:90,charge:.5,now:true},1,1000);
  assert.deepEqual(r.sent.filter(m=>m.d.feel),[{t:'say',id:1,d:{feel:{h:3,c:5,n:1,k:90}}}]);
});
test('a phone only does what its buttons show, and lets go of a throw when it drops out',async t=>{
  const did=[], pad={on:'foot',acts:[['go:door','Go in','door']],balls:3,free:true};
  const r=await rig(t,'',{pad:{press:a=>did.push(a),state:()=>pad,list:()=>({title:'Clem',list:['Hi','Bye']}),choose:i=>did.push(i)}}), act=what=>r.word({t:'say',id:1,d:{do:'act',what}});
  r.word({t:'pad',id:1,key:'a',name:'a'});assert.deepEqual(r.seat(1).pad.acts,pad.acts);assert.deepEqual(r.seat(1).list.list,['Hi','Bye']);
  for(const a of ['go:door','ball+','ball-','hop','run+','go:shop','constructor',7])act(a);assert.deepEqual(did,['go:door','ball+','ball-','hop','run+']);
  did.length=0;for(const i of [1,-1,2,1.5,'0'])r.word({t:'say',id:1,d:{do:'say',i}});assert.deepEqual(did,[1,-1]);
  did.length=0;pad.on='ride';pad.balls=null;for(const a of ['hop','ball+','go:door'])act(a);assert.deepEqual(did,['go:door'],'no hop on skis, no throw with full hands');
  did.length=0;r.word({t:'gone',id:1});assert.ok(did.includes('ballx'));
});
test('Nose and Tail on the phone press the rider on the big screen, and only the middle pops',async t=>{
  const {spawn,advance,thumbPad,release,cancelTrick}=await import('../public/freeride.js'), {plainSlope}=await import('../public/course.js');
  const hill=plainSlope(10), p=Object.assign(spawn(hill,30,0),{going:true,v:9}), ride=s=>{for(let i=0;i<s*120;i++)advance(p,hill,1/120);};
  const r=await rig(t,'',{act:{drive(x,y){p.move=x;p.gas=y;},turn(){},centre(){},thumb:(x,y)=>thumbPad(p,x,y,hill),release:()=>release(p,hill),cancel:()=>cancelTrick(p)}});r.word(pad(1,'a'));
  let taps=0;
  for(const end of [1,-1]){
    r.thumb(1,{held:true,taps:++taps,hy:.9*end});ride(.8);assert.ok(p.press*end>.6,'touching the label');r.thumb(1,{taps});ride(.6);assert.equal(p.surface,'snow');
    r.thumb(1,{held:true,taps:++taps});for(const y of [.1,.2,.3,.4,.5,.7,.9]){r.thumb(1,{held:true,taps,hy:y*end});ride(.02);}
    ride(.6);assert.ok(p.press*end>.6,'pushing out from the middle');r.thumb(1,{taps});ride(.6);assert.equal(p.surface,'snow');
  }
  r.thumb(1,{held:true,taps:++taps});r.thumb(1,{taps});assert.equal(p.surface,'air');
});
