// Your phone: who writes when, what the side challenges pay, and that timing a press or a slide matches the ride.
import test from 'node:test';
import assert from 'node:assert/strict';
import {BEATS,CREW,ON_TIME,TOO_LATE,answerTo,linesOf,met,planNow,reach,reply,roomOf,doneOf,CREDIT,DARES,GIFT,PEOPLE,PHONES,beat,buy,calls,due,get,hat,makeWatch,unread,BASIC,FIRST,short} from '../public/calls.js';
import {cash,earn,energy,eat,own,owns,spend,tire} from '../public/wallet.js';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import '../public/cell.js';
import './fixtures/load-runs.mjs';

const ride=()=>({stats:{},done:false,tumble:0,hurt:0,feat:null,hold:null,rail:null,surface:'snow'});
test('Everybody who writes is somebody, and says something',()=>{
  assert.equal(new Set(BEATS.map(b=>b.id)).size,BEATS.length);
  for(const b of BEATS){
    assert.ok(b.lines.length&&['text','call','scene'].includes(b.kind),b.id);if(b.kind==='text'){assert.ok(b.in==='crew'||PEOPLE[b.from]);assert.ok(b.replies.length);for(const [who,t] of [...linesOf(b),...b.replies.flatMap((x,i)=>answerTo(b,i)),...b.meet?doneOf(b):[]])assert.ok(PEOPLE[who]&&typeof t==='string',b.id);}
    else for(const [who,t] of b.lines)assert.ok(PEOPLE[who]&&t);
  }
  assert.deepEqual(Object.keys(PHONES),Object.keys(globalThis.CELL.MODELS));for(const [k,p] of Object.entries(PHONES))assert.equal(p.price<=GIFT,BASIC.includes(k),'the hat buys either cheap one, and no other');
  assert.equal(PHONES.brick.price,40);assert.equal(PHONES.flip.price,75);assert.ok(PHONES[FIRST].price>GIFT+CREDIT);
});
test('A career of messages: the shop, the cracked phone, the job and the sponsor, each once',()=>{
  const c=calls(), see=makeWatch(c), p=ride(), got=[];let money=0;const pay=n=>{money+=n;};
  const lap=(tricks,crash)=>{Object.assign(p,{stats:{},done:false});see(p);
    for(const t of tricks){p.feat={kind:'air',name:t,grab:t.split(' · ')[1]||'',air:1};see(p);}
    if(crash){Object.assign(p,{tumble:.1,hurt:.6});see(p);see(p);p.tumble=0;see(p);}
    p.done=true;see(p);for(let b;b=due(c,true);){get(c,b,pay);got.push(b.id);}};
  assert.equal(due(c,true),null);lap(['Left 180']);assert.deepEqual(got,[],'nobody has your number');
  lap(['A','B','C','D','E'],true);assert.deepEqual(got,['crack']);assert.ok(c.cracked&&!reach(c));assert.equal(money,GIFT);assert.equal(c.n.slams,1);
  let left=money;assert.equal(buy(c,'smart',()=>true,9999),false,'only the two cheap ones while yours is broken');assert.equal(buy(c,'flip',n=>n<=left&&(left-=n,true),left),true);assert.ok(!c.cracked&&c.model==='flip');assert.equal(left,GIFT-75);assert.equal(short(c,'slide',240),0,'the dear ones are for later');assert.equal(buy(c,'nope',()=>true),false);
  lap(['A']);assert.deepEqual(got.slice(1,3),['number','hi'],'Pip puts a number in the new phone, then writes');
  for(let i=0;i<30;i++)lap([['Straight air','Left 180 · Mute','Left 180 · Safety','Right 180 · Tail'][i%4]]);
  for(const id of ['seen','dares','job','paid','sponsor','new'])assert.equal(got.filter(x=>x===id).length,1,id);
  assert.ok(got.indexOf('seen')<got.indexOf('job')&&got.indexOf('job')<got.indexOf('paid'));assert.ok(c.sponsor);assert.equal(money,GIFT+50);
  p.stats={};p.done=false;see(p);p.feat={kind:'air',name:'Backflip',grab:'',air:1};assert.equal(see(p)[0].pay,5);p.feat={...p.feat};assert.equal(see(p).length,0,'the same trick pays once');
});
test('The hat comes once, and Sal lets you owe a little on a phone, once',()=>{
  const c=calls();let got=0;const pay=n=>{got+=n;};assert.ok(hat(c,pay)&&c.cracked);assert.equal(hat(c,pay),false);assert.equal(got,GIFT);
  assert.equal(buy(c,'flip',()=>true,44),false);let paid=0;assert.ok(buy(c,'flip',n=>(paid=n,true),45));assert.equal(paid,45);assert.equal(c.owes,30);assert.ok(!c.cracked);
  assert.equal(calls(JSON.parse(JSON.stringify(c))).owes,30);assert.equal(buy(c,'brick',()=>true,39),false,'one debt at a time');
});
const known=(more={})=>calls({got:['crack','number','hi','new','dares','tuck','seen'].map(id=>({id,read:true,reply:0})),model:'flip',n:{runs:5,lands:22},...more});
test('Scenes wait for the bottom, calls for a stop, and texts come on the way down too',()=>{
  const c=calls({n:{runs:3,lands:6}});assert.equal(due(c,false),null);assert.equal(due(c,true).id,'crack');
  const d=known({job:'paid'});assert.equal(due(d,false,null,true).id,'added');assert.equal(due(d,false).id,'sponsor');
  const old=calls({got:[{id:'hi',read:true}],n:{runs:3,lands:12}});assert.ok(reach(old),'whoever got texts before keeps getting them');assert.equal(due(old,false).id,'seen');
});
test('The crew chat opens once each of them has your number, and everybody else has a chat of their own',()=>{
  const c=known();c.got=c.got.filter(g=>g.id!=='tuck');assert.equal(met(c).length,3);assert.equal(due(c,false).id,'tuck');get(c,beat('tuck'),()=>{});
  assert.equal(due(c,false).id,'added');const b=beat('added');assert.equal(roomOf(b),'crew');assert.equal(new Set(linesOf(b).map(l=>l[0])).size,CREW.length);
  get(c,b,()=>{});assert.equal(unread(c,'crew'),1);assert.equal(unread(c,'pip'),0);assert.equal(roomOf(beat('dares')),'juno');
});
test('A meet-up: say yes, ride there, do it, and it pays more when you are on time',()=>{
  for(const late of [false,true]){
    let t={day:1,hour:12,now:720};const c=known(), p=ride(), see=makeWatch(c,()=>t);get(c,beat('added'),()=>{});see(p,'jibline');
    const b=due(c,false,t,true);assert.ok(b.meet&&!b.clock);const g=get(c,beat('jib'),()=>{},t);assert.deepEqual([g.day,g.hour],[1,12]);assert.equal(c.plan,null);reply(c,g,0,t);assert.equal(due(c,true,t),null,'one at a time');
    const land=(kind,name,run='jibline')=>{p.feat={kind,name,air:1};return see(p,run);};
    land('rail','50-50','laps');assert.equal(planNow(c,t).far,'0 of 3','only counts where they are');for(let i=0;i<4;i++)land('rail','50-50');assert.equal(planNow(c,t).i,1);
    p.done=true;see(p,'jibline');p.done=false;assert.ok(c.plan,'the bottom is the last thing');land('butter','Nose butter');assert.deepEqual(calls(JSON.parse(JSON.stringify(c))),c);
    if(late)t={day:1,hour:18,now:1080};p.done=true;const news=see(p,'jibline').find(n=>n.met);assert.equal(news.pay,late?TOO_LATE:ON_TIME);assert.equal(c.plan,null);assert.equal(g.paid,news.pay);assert.equal(unread(c,'moss'),1);
    assert.equal(due(c,false,t),null,'they leave you alone for a while');t={...t,now:t.now+400};assert.ok(due(c,false,{...t,hour:12}).meet&&due(c,false,{...t,hour:12}).id!=='jib','somebody else next');
  }
});
test('Time of day decides what comes, and nothing waits for a clock that is not there',()=>{
  const c=known();get(c,beat('added'),()=>{},{day:1,hour:1,now:60});const at=(hour,now=5000)=>due(c,false,{day:4,hour,now});
  assert.equal(at(3),null,'they sleep');for(let i=0;i<9;i++){const b=at(21);assert.ok(b);if(b.id==='night')break;get(c,b,()=>{},{day:1,hour:1,now:60});assert.ok(i<8);}
  assert.equal(due(c,false,{day:1,hour:12,now:61}),null);assert.ok(!due(known({got:[...known().got,{id:'added',read:true,reply:0}]}),false,null).clock);
});
test('A challenge pays each mark once, then a little for beating yourself',()=>{
  const c=calls(), see=makeWatch(c), p=ride(), hold=time=>{p.hold={end:1,time};return see(p);};see(p);
  assert.equal(hold(1.5).length,0);assert.deepEqual(hold(2.5).map(e=>[e.beat,e.pay]),[['juno',10]]);assert.equal(hold(2.4).length,0);
  assert.deepEqual(hold(9).map(e=>[e.beat,e.pay]),[['tuck',60]],'two marks at once');assert.equal(hold(9.2).length,0);assert.equal(hold(10)[0].pay,5);
  assert.equal(c.dares.tail.best,0);get(c,beat('hi'),()=>{});assert.equal(due(c,false).id,'king');
});
test('Saved messages survive being saved, half missing or broken',()=>{
  const c=calls();get(c,beat('hi'),()=>{});c.got[0].reply=1;assert.deepEqual(calls(JSON.parse(JSON.stringify(c))),c);assert.equal(unread(c),1);
  for(const bad of [null,7,[],{got:[{id:'x'},null,{id:'hi',reply:99}],dares:{nose:{best:'x',tier:9}},model:'nope',pin:'x',job:{}}]){const d=calls(bad);assert.equal(d.model,'');assert.equal(d.pin,'');assert.ok(d.dares.nose.tier<=3);due(d,true);makeWatch(d)(ride());}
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
