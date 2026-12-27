// The shop you walk into (public/shopping.js, and the store in public/inside.js): reach everything, try it on, buy it with the game's own cash.
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {createRequire} from 'node:module';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn} from '../public/freeride.js';
import {roomsOf,roomAt,within} from '../public/inside.js';
import {villageOf} from '../public/village.js';
import {makeFolk} from '../public/basefolk.js';
import {PITCH,SAL,makeShopping,stand} from '../public/shopping.js';
import {makeHangout} from '../public/hangout.js';
import {SAL_IS,dice,makeFriends} from '../public/smalltalk.js';

const LODGE=createRequire(import.meta.url)('../public/lodge.js');
const seen=new Map();for(const [id,r] of Object.entries(RUNS)){if(r.decor.indoor||r.decor.city)continue;const k=r.open?id:r.decor.lodge;if(!seen.has(k))seen.set(k,makeCourse({...r,id}));}
const shops=[...seen].flatMap(([id,c])=>roomsOf(c).filter(r=>r.store).map(r=>({id,c,r})));
// What hub.js gives the shop, with a purse of its own.
function counter(cash=65){
  const own=new Set(), on={}, trying={}, items=LODGE.items;
  return {own,on,trying,get cash(){return cash;},rack:[{id:'a',name:'Hoodie',way:'Black',v:'a.0',at:0,pic:''},{id:'a',name:'Hoodie',way:'White',v:'a.1',at:1,pic:''},{id:'b',name:'Tee',way:'Black',v:'b.0',at:0,pic:''}],colors:id=>id==='a'?2:1,
    look:(slot,id)=>({name:items[id].name,price:items[id].price,mine:own.has(id),worn:(trying[slot]??on[slot])===id,short:Math.max(0,items[id].price-cash)}),
    wear(slot,id){if(!id||own.has(id)||slot==='ktop'){on[slot]=id;delete trying[slot];}else trying[slot]=id;},back(slot){const l=slot?[slot]:Object.keys(trying), n=l.filter(k=>trying[k]).length;for(const k of l)delete trying[k];return n;},
    buy(slot,id){if(cash<items[id].price)return false;cash-=items[id].price;own.add(id);on[slot]=id;delete trying[slot];return true;}};
}
function visit(cash,more={}){
  const {c:course,r}=shops[0], P=spawn(course,r.p.s,0), sh=counter(cash);Object.assign(P,{foot:true,base:0,v:0});let room=r;const shop=makeShopping({P,room:()=>room,shelf:()=>sh,rand:dice(3),...more});
  const at=w=>{const [s,x]=r.outof(w.at[0]+Math.sin(w.way)*1.05,w.at[2]+Math.cos(w.way)*1.05);Object.assign(P,{s,x,v:0});const [a,b]=r.outof(w.at[0],w.at[2]);P.turn=Math.atan2(b-x,a-s);return shop.offers();};
  const say=word=>{const i=shop.card.answers.findIndex(a=>a.startsWith(word));assert.ok(i>=0,`${word} in ${shop.card.answers}`);shop.answer(i);};
  return {course,r,P,sh,shop,at,say,ware:slot=>r.wares.find(w=>w.slot===slot),leave(){room=null;}};
}
test('every base with room for it has one shop, and every shop sells the same things',()=>{
  assert.ok(shops.length>=20);for(const [id,c] of seen)for(const b of villageOf(c).bases)assert.equal(b.pieces.filter(p=>p.store).length,b.big?1:0,`${id} ${b.name}`);
  for(const {id,r} of shops){const has=k=>r.wares.filter(w=>w.slot===k).map(w=>w.id).sort();
    for(const slot of ['gtop','geyes','ghat','gdeck'])assert.deepEqual(has(slot),Object.keys(LODGE.items).filter(k=>LODGE.items[k].slot===LODGE.SLOTS[slot]&&LODGE.items[k].price!==null).sort(),`${id} ${slot}`);
    assert.equal(has('ktop').length,1);assert.equal(has('phone').length,1);assert.equal(r.spots.filter(o=>o.do==='serve').length,1);assert.equal(r.S.fire,null);}
});
test('you can walk to everything on sale and there is a clear view of it',()=>{
  const {r}=shops[0], f=makeFolk(r.base,{count:0}), from=r.outof(-.1,r.S.door-1.6);
  for(const w of r.wares){const spot=[w.at[0]+Math.sin(w.way)*1.15,w.at[2]+Math.cos(w.way)*1.15];assert.ok(within(r,...spot,.2),w.slot+w.id);assert.ok(f.way.path(from,r.outof(...spot))?.length,w.slot+w.id);
    const [x,z]=stand(r,...spot);assert.ok(within(r,x,z,.2)&&Math.hypot(x-spot[0],z-spot[1])>1.3,`${w.slot}${w.id}: no room to see yourself`);}
});
test('every piece has its own line, and Sal gives the right price',()=>{
  for(const [id,o] of Object.entries(LODGE.items))if(o.price!==null)assert.ok(PITCH[id],id);
  const text=[...Object.values(PITCH),...[0,100,400].flatMap(c=>[SAL(c).line,...SAL(c).answers.flat()])].join(' ');assert.ok(!/proud|\u2014/i.test(text));
  assert.equal(LODGE.items.berry.price,40);assert.match(SAL(100).answers[1][1],/berry ones, forty dollars/);assert.equal(SAL_IS.id,'sal');
});
test('look, try on, too dear, then buy it and wear it',()=>{
  const v=visit(65), w=v.ware('gtop'), o=v.at(w);assert.equal(o.length,1);assert.match(o[0].label,/^Look at /);o[0].run();assert.equal(v.shop.ware,w);assert.equal(v.shop.shot().me,false);
  v.say('Try it on');assert.equal(v.sh.trying.gtop,w.id);assert.equal(v.shop.ware,null);assert.equal(v.shop.shot().me,true);v.say('Buy it');assert.ok(!v.sh.own.has(w.id));assert.match(v.shop.card.line,/No rush/);assert.equal(v.sh.cash,65);
  v.say('Take it off');assert.ok(!v.sh.trying.gtop);v.say('Put it back');assert.equal(v.shop.open,false);
  const g=v.r.wares.find(w=>w.id==='berry');v.at(g)[0].run();assert.equal(v.shop.card.name,LODGE.items.berry.name);v.say('Buy it for $40');assert.equal(v.sh.cash,25);assert.equal(v.sh.on.geyes,'berry');assert.match(v.shop.card.note,/^Yours/);
});
test('what you did not buy goes back when you leave, and walking off closes the card',()=>{
  const v=visit(10), w=v.ware('gtop');v.shop.step(1/60);v.at(w)[0].run();v.say('Try it on');v.say('Keep it on');v.shop.step(1/60);assert.equal(v.sh.trying.gtop,w.id);
  v.at(w)[0].run();for(let i=0;i<20;i++)v.shop.step(1/60,1);assert.equal(v.shop.open,false);v.leave();v.shop.step(1/60);assert.ok(!v.sh.trying.gtop);assert.match(v.P.msg,/back on the shelf/);
});
test('the KIOSK rail is free, shows no price, and steps through pieces and colors',()=>{
  const v=visit(0);v.at(v.ware('ktop'))[0].run();v.say('Try it on');assert.equal(v.sh.on.ktop,'a.0');v.say('Another color');assert.equal(v.sh.on.ktop,'a.1');v.say('Another color');assert.equal(v.sh.on.ktop,'a.0');v.say('Next piece');
  assert.match(v.shop.card.line,/^Tee/);assert.ok(!/\$/.test(JSON.stringify(v.shop.card)));
});
test('phones are on sale only when the story sells them',()=>{
  const none=visit(65);assert.ok(!none.at(none.ware('phone')).some(o=>/phones/.test(o.label)));let mine=false, asked=0;
  const v=visit(65,{phones:()=>[{id:'flip',name:'Flip',price:20,note:'It rings.',mine}],buyPhone:id=>{asked++;return mine=id==='flip';}});v.at(v.ware('phone'))[0].run();v.say('Flip');assert.equal(v.shop.card.line,'It rings.');v.say('Buy it for $20');assert.equal(asked,1);assert.ok(v.shop.card.answers.includes('Flip, yours'));
});
test('Sal is at the till, tells you things, and the story can put its own words there',()=>{
  const {c:course,r}=shops[0], P=spawn(course,r.p.s,0);Object.assign(P,{foot:true,own:true,base:0});P.kit={s:0,x:0,turn:0,heading:0};const folk=makeFolk(r.base,{count:0,rand:dice(5),cast:(i,own)=>SAL_IS});
  const hang=makeHangout({P,friends:makeFriends({getItem:()=>null,setItem(){}}),haul(){},room:()=>r,place:()=>({base:r.base,folk}),rand:dice(3),height:()=>r.y+r.S.floor});
  const o=r.spots.find(o=>o.do==='stand'&&/ till /.test(o.group));Object.assign(P,{s:o.s,x:o.x,turn:o.way??0});for(let i=0;i<30;i++)folk.step(1/60,{me:null});
  assert.equal(roomAt(course,P.s,P.x),r);const talk=()=>hang.offers().find(o=>o.label==='Talk to Sal');assert.ok(talk(),hang.offers().map(o=>o.label).join());talk().run();assert.equal(hang.teller.who.id,'sal');const n=hang.talk.answers.length;hang.answer(0);assert.equal(hang.talk.answers.length,n-1);assert.match(hang.talk.line,/one free/);hang.close();
  let ran=0;hang.scene=who=>who.id==='sal'?{line:'Somebody left this for you.',answers:[['Who?','You will see.',()=>ran++]]}:null;talk().run();assert.equal(hang.talk.line,'Somebody left this for you.');hang.answer(0);assert.equal(ran,1);assert.equal(hang.talk.line,'You will see.');
});
