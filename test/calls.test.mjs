// Your phone: who writes when, what the side challenges pay, and that timing a press or a slide matches the ride.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BEATS,CREDIT,DARES,GIFT,PEOPLE,PHONES,beat,buy,calls,due,get,hat,makeWatch,unread} from '../public/calls.js';
import {cash,earn,energy,eat,own,owns,spend,tire} from '../public/wallet.js';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import '../public/cell.js';
import './fixtures/load-runs.mjs';

const ride=()=>({stats:{},done:false,tumble:0,hurt:0,feat:null,hold:null,rail:null,surface:'snow'});
test('Everybody who writes is somebody, and says something',()=>{
  assert.equal(new Set(BEATS.map(b=>b.id)).size,BEATS.length);
  for(const b of BEATS){
    assert.ok(b.lines.length&&['text','call','scene'].includes(b.kind),b.id);if(b.kind==='text')assert.ok(PEOPLE[b.from]&&b.replies.length);
    else for(const [who,t] of b.lines)assert.ok(PEOPLE[who]&&t);
  }
  assert.deepEqual(Object.keys(PHONES),Object.keys(globalThis.CELL.MODELS));for(const p of Object.values(PHONES))assert.ok(p.price<=GIFT+CREDIT,'the hat, and a little from Sal, buys any of them');
});
test('A career of messages: the shop, the cracked phone, the job and the sponsor, each once',()=>{
  const c=calls(), see=makeWatch(c), p=ride(), got=[];let money=0;const pay=n=>{money+=n;};
  const lap=(tricks,crash)=>{Object.assign(p,{stats:{},done:false});see(p);
    for(const t of tricks){p.feat={kind:'air',name:t,grab:t.split(' · ')[1]||'',air:1};see(p);}
    if(crash){Object.assign(p,{tumble:.1,hurt:.6});see(p);see(p);p.tumble=0;see(p);}
    p.done=true;see(p);for(let b;b=due(c,true);){get(c,b,pay);got.push(b.id);}};
  assert.equal(due(c,true),null);lap(['Left 180']);assert.deepEqual(got,['hi']);
  lap(['A','B','C','D','E'],true);assert.ok(got.includes('crack')&&c.cracked);assert.equal(money,GIFT);assert.equal(c.n.slams,1);
  let left=money;assert.equal(buy(c,'smart',n=>n<=left&&(left-=n,true),left),true);assert.ok(!c.cracked&&c.model==='smart');assert.equal(buy(c,'nope',()=>true),false);
  for(let i=0;i<30;i++)lap([['Straight air','Left 180 · Mute','Left 180 · Safety','Right 180 · Tail'][i%4]]);
  for(const id of ['seen','dares','job','paid','sponsor','new'])assert.equal(got.filter(x=>x===id).length,1,id);
  assert.ok(got.indexOf('seen')<got.indexOf('job')&&got.indexOf('job')<got.indexOf('paid'));assert.ok(c.sponsor);assert.equal(money,GIFT+50);
  p.stats={};p.done=false;see(p);p.feat={kind:'air',name:'Backflip',grab:'',air:1};assert.equal(see(p)[0].pay,5);p.feat={...p.feat};assert.equal(see(p).length,0,'the same trick pays once');
});
test('The hat comes once, and Sal lets you owe a little on a phone, once',()=>{
  const c=calls();let got=0;const pay=n=>{got+=n;};assert.ok(hat(c,pay)&&c.cracked);assert.equal(hat(c,pay),false);assert.equal(got,GIFT);
  assert.equal(buy(c,'smart',()=>true,GIFT-1),false);let paid=0;assert.ok(buy(c,'smart',n=>(paid=n,true),GIFT));assert.equal(paid,90);assert.equal(c.owes,30);assert.ok(!c.cracked);
  assert.equal(calls(JSON.parse(JSON.stringify(c))).owes,30);assert.equal(buy(c,'slide',()=>true,40),false,'one debt at a time');
});
test('Scenes wait for the bottom, texts do not',()=>{
  const c=calls({n:{runs:3,lands:6,slams:1}});assert.equal(due(c,false).id,'hi');assert.equal(due(c,true).id,'crack');
});
test('A challenge pays each mark once, then a little for beating yourself',()=>{
  const c=calls(), see=makeWatch(c), p=ride(), hold=time=>{p.hold={end:1,time};return see(p);};see(p);
  assert.equal(hold(1.5).length,0);assert.deepEqual(hold(2.5).map(e=>[e.beat,e.pay]),[['juno',10]]);assert.equal(hold(2.4).length,0);
  assert.deepEqual(hold(9).map(e=>[e.beat,e.pay]),[['tuck',60]],'two marks at once');assert.equal(hold(9.2).length,0);assert.equal(hold(10)[0].pay,5);
  assert.equal(c.dares.tail.best,0);assert.ok(due(c,false).id==='king');
});
test('Saved messages survive being saved, half missing or broken',()=>{
  const c=calls();get(c,beat('hi'),()=>{});c.got[0].reply=1;assert.deepEqual(calls(JSON.parse(JSON.stringify(c))),c);assert.equal(unread(c),1);
  for(const bad of [null,7,[],{got:[{id:'x'},null,{id:'hi',reply:99}],dares:{nose:{best:'x',tier:9}},model:'brick',pin:'x',job:{}}]){const d=calls(bad);assert.equal(d.model,'');assert.equal(d.pin,'');assert.ok(d.dares.nose.tier<=3);due(d,true);makeWatch(d)(ride());}
});
test('The wallet never goes below nothing, and food tops up at full',()=>{
  const was=cash();earn(30.9,'x');assert.equal(cash(),was+30);assert.equal(spend(was+31),false);assert.equal(spend(-5),false);assert.equal(spend(NaN),false);assert.equal(cash(),was+30);
  assert.ok(spend(30));assert.equal(earn(NaN),was);assert.equal(tire(40),60);assert.equal(eat(500),100);assert.equal(energy(),100);assert.equal(owns('a'),false);own('a');own('a');assert.ok(owns('a'));
});
// Rides the real thing: hold a press with the stick on its sweet spot, and slide a rail.
const press=(end,level,plain)=>{
  const course=makeCourse(RUNS.laps), p=Object.assign(spawn(course,20,0),{own:true,going:true,v:7,level,plain}), out=[];
  for(let i=0;i<60*14;i++){const on=i>20&&i<60*12;p.low=p.held=on;p.gas=on?end*(i<40?.8:.62-.5*p.poise):0;p.gas=Math.max(-1,Math.min(1,p.gas));advance(p,course,1/60);if(p.hold&&p.hold!==out.at(-1))out.push(p.hold);}
  return Math.max(0,...out.filter(h=>h.end===end).map(h=>h.time));
};
test('Every press mark can be beaten by somebody who balances',t=>{
  for(const end of [1,-1]){const s=press(end,'intermediate',false);t.diagnostic(`${end>0?'nose':'tail'} ${s.toFixed(1)} s`);assert.ok(s>DARES[end>0?'nose':'tail'].marks[2][1],`${end} ${s}`);}
});
