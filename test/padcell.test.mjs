import test from 'node:test'; import assert from 'node:assert/strict';
import link from '../public/link.js'; import phone from '../public/phone.js'; import rumble from '../public/rumble.js'; import {merge} from '../public/padcell.js';
globalThis.RUMBLE=rumble.RUMBLE;const {LINK}=link, wait=ms=>new Promise(r=>setTimeout(r,ms));
// The big screen with phones on it, and in `got` what the phone in charge has put together from the pieces.
async function rig(t){
  const did=[], sent=[];let on, view=null, got=null;
  globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};globalThis.document={getElementById:()=>null};
  globalThis.LINK={...LINK,can:()=>false,room:async()=>({code:'ABCDEF',key:'tv'}),wire:(c,h,o)=>{on=o;return {say:m=>{sent.push(m);if(m.id===1&&'cell' in m.d)got=merge(got,JSON.parse(JSON.stringify(m.d.cell)));},close(){}};}};
  const P=phone.makePhone({esc:s=>s,small:()=>false,busy:()=>false,me:()=>({name:'Ana',sport:'ski'}),kit:()=>[],state:()=>'ride',say(){},using(){},lost(){},split(){},act:{},views:{},view:()=>'mid',points:()=>false,cell:{view:()=>view,press:d=>did.push(d),can:()=>true}});
  t.after(()=>P.hand());P.ready(true);await wait(5);on.word({t:'pad',id:1,key:'a',name:'a'});on.word({t:'pad',id:2,key:'b',name:'b'});sent.length=0;
  return {P,did,sent,cells:()=>sent.filter(m=>'cell' in m.d),show:v=>{view=v;P.fresh();},get got(){return got;},say:(id,d)=>on.word({t:'say',id,d:{do:'cell',...d}})};
}
const ring={at:'ring',key:'dial1',name:'Pip',model:'smart',color:'snow',look:'day',ring:'flip',loud:'ring',mug:{w:'pip',l:'P'}};
test('a call rings on the phone in charge and nowhere else, and stops when it is over',async t=>{
  const r=await rig(t);r.show(ring);assert.equal(r.got.at,'ring');assert.equal(r.got.name,'Pip');assert.ok(r.cells().every(m=>m.id===1));
  const n=r.cells().length;r.P.fresh();assert.equal(r.cells().length,n,'nothing new, nothing sent');r.show(null);assert.equal(r.got,null);
});
test('answer and decline come from the phone in charge only',async t=>{
  const r=await rig(t);r.show(ring);r.say(2,{what:'answer'});assert.deepEqual(r.did,[]);r.say(1,{what:'answer'});assert.equal(r.did[0].what,'answer');
});
test('the big screen is quiet while the phone or its speaker plays the call',async t=>{
  const r=await rig(t);assert.equal(r.P.held,true);assert.equal(r.P.far,false);
  for(const [to,far] of [['speaker',true],['phone',true],['tv',false],['speaker',true],['kitchen',false]]){r.say(1,{what:'route',to});assert.equal(r.P.far,far,to);}
});
test('a long chat arrives whole, in pieces the server lets through, and then only what is new',async t=>{
  const r=await rig(t), log=Array.from({length:60},(_,i)=>({c:i%3?'':'me',t:i+' '+'snow '.repeat(30)})), chat={...ring,at:'chat',key:'chat:pip',back:[0,'‹'],away:[1,'Put it away'],picks:[]};
  r.show({...chat,log});assert.equal(r.got.log.length,60);assert.ok(r.cells().length>3);assert.ok(r.cells().every(m=>JSON.stringify(m).length<4096));
  r.sent.length=0;r.show({...chat,log:[...log,{c:'dots',t:''}]});r.show({...chat,log:[...log,{c:'pop',t:'New one'}]});assert.equal(r.cells().length,2);assert.equal(r.got.log.length,61);assert.equal(r.got.log.at(-1).t,'New one');
  r.show({...chat,log:log.slice(0,5)});assert.equal(r.got.log.length,5);
});
test('the phone takes only plain, known things, and never half a chat',()=>{
  assert.equal(merge(null,null),null);assert.equal(merge(null,{at:'bank'}),null);assert.equal(merge(null,{at:'chat',key:'k',from:4,log:[]}),false);
  const v=merge(null,{at:'chat',key:'k',model:'__proto__',color:'url(x)',name:{},from:0,mug:{w:'<b>'},picks:[['0','x'],[2,'Yes']],log:[{c:'me "onload',t:7},{c:'pop evil',t:'hi',w:'pip'}]});
  assert.equal(v.model,'droid');assert.equal(v.kit.color.droid,'');assert.equal(v.name,'');assert.equal(v.mug.w,'');assert.deepEqual(v.picks,[[2,'Yes']]);assert.deepEqual(v.log[0].c,['me']);assert.deepEqual(v.log[1].c,['pop']);
});
