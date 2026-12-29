import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {readFileSync} from 'node:fs';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,haul} from '../public/freeride.js';
import {pack,open,blend} from '../public/net.js';
import {villageOf} from '../public/village.js';
import {makeFolk} from '../public/basefolk.js';
import {idOf,makeDoable,sorted} from '../public/reach.js';
import {makeHangout,toastName} from '../public/hangout.js';
import * as WALLET from '../public/wallet.js';
import {LINES,TEMPERS,TOPICS,asksFor,askThem,dice,fond,levelOf,makeChat,makeFriends,whoIs} from '../public/smalltalk.js';
import {EXTRA,MOODS,SUBJECTS,usList} from '../public/talks.js';
import {makeSocial} from '../public/social.js';
import {chair,lounging,SIT,DANCE,WARM} from '../public/lounge.js';

const store=()=>{const m={};return {getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=v;}};};
function visit(run='laps',count=80){
  const course=makeCourse({...RUNS[run],id:run}), base=villageOf(course).bases[0], friends=makeFriends(store()), folk=makeFolk(base,{count,rand:dice(7),cast:(i,staff)=>whoIs(base.name,i,staff)}), P=spawn(course,base.s,base.x);
  Object.assign(P,{foot:true,own:true,s:base.s,x:base.x});P.kit={s:0,x:0,turn:0,heading:0};
  const hang=makeHangout({P,friends,haul,place:()=>({base,folk}),rand:dice(3),height:(s,x)=>course.height(s,x)});
  const run_=(t,f)=>{for(let i=0;i<t*60;i++){f?.();advance(P,course,1/60,false,true);hang.step(1/60);folk.step(1/60,{me:P});}};
  const put=o=>{P.s=o.s;P.x=o.x;P.v=0;}, tap=l=>{const o=hang.offers().find(o=>o.label.startsWith(l));assert.ok(o,`${l} in ${hang.offers().map(o=>o.label)}`);o.run();};
  return {course,base,friends,folk,P,hang,run:run_,put,tap};
}
const empty=(v,want)=>v.folk.spots.find(o=>!o.who&&!o.y&&want(o));

test('you can sit by the fire, toast a marshmallow and get up again',()=>{
  const v=visit(), {P}=v, o=empty(v,o=>o.do==='sit'&&/ fire /.test(o.group));v.put({s:o.s+1,x:o.x});v.run(.2);v.tap('Sit by the fire');v.run(4);
  assert.equal(P.hang,SIT);assert.equal(P.hangK,1);assert.equal(P.v,0);assert.ok(chair(P).w===1);
  const seat=v.folk.spots.find(q=>Math.hypot(q.s-P.s,q.x-P.x)<.02);assert.ok(seat.who,'nobody else takes your seat');
  v.tap('Toast');v.run(9);assert.equal(toastName(P.itemK),'golden');v.tap('Eat it, golden');v.run(4);assert.equal(P.item,0);
  v.run(1.5,()=>{P.gas=1;});P.gas=0;assert.equal(P.hang,0);assert.equal(seat.who,null);assert.ok(!v.hang.busy);
});
test('dancing changes moves without a jump, and letting go of the hill puts everything back',()=>{
  const v=visit(), {P}=v, o=empty(v,o=>o.do==='dance');v.put(o);v.run(.1);v.tap('Dance');v.run(2);assert.equal(P.hang,DANCE);
  let was=P.hangA;v.tap('Next move');v.run(1.2,()=>{assert.ok(Math.abs(P.hangA-was)<.2);was=P.hangA;});assert.equal(P.hangA,1);
  Object.assign(P,spawn(v.course,4,0));v.run(.1);assert.equal(P.hang,0);assert.ok(!v.hang.busy);
});
test('poses stay finite for every thing you can do',()=>{
  for(const hang of [0,SIT,WARM,DANCE])for(const item of [0,1,2,3])for(const gest of [0,1,2,3]){const p={hang,hangK:.7,hangH:.4,hangA:1.4,hangT:3.3,item,itemIn:.8,sip:.5,gest,gestT:gest?.5:0,sway:3,v:0},body={hip:[0,.5,0],lean:0,tilt:0,twist:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0,swing:1,w:1,hands:[[.13,.46,.02],[-.13,.46,.02]],feet:[[.05,0,0,0,.09,0],[-.05,0,0,0,-.09,0]]}, out=lounging(p,body), flat=JSON.stringify([out,chair(p)||0]);
    assert.ok(!/null,"|NaN|null\]/.test(flat));assert.deepEqual(body.hip,[0,.5,0]);for(const [i,h] of out.hands.entries()){assert.equal(h.length,3);assert.ok(Math.hypot(h[0]-out.hip[0]-(i?-1:1)*.103,h[1]-out.hip[1]-.268,h[2]-out.hip[2])<.5,'within reach');}}
});
test('talking makes friends, and they are the same person next time',()=>{
  const v=visit(), {P}=v, p=v.folk.folk.find(p=>p.who&&!p.staff&&p.doing==='stand'&&p.spot);v.put({s:p.s+1,x:p.x});v.run(.1);
  const o=v.hang.offers().find(o=>o.label.startsWith('Talk to'));o.run();const t=v.hang.talk;assert.ok(t.line.length>10);assert.equal(t.answers.length,5);assert.equal(new Set(t.tags.map(a=>a[0])).size,5,'one answer of every mood');v.run(.5);
  assert.ok(v.hang.answer(t.tags.findIndex(a=>TEMPERS[p.who.temper].likes.includes(a[0]))));const menu=v.hang.talk.answers;assert.ok(menu.includes('Riding')&&menu.includes('You and them')&&menu.includes('Do something'),'then it is your turn: '+menu);
  v.hang.answer(menu.indexOf('Riding'));const was=v.hang.talk;assert.equal(was.answers.length,5);assert.equal(was.answers.at(-1),'Something else');v.hang.answer(4);assert.deepEqual(v.hang.talk.answers,menu,'and back');
  v.hang.answer(menu.indexOf('Riding'));const ask=v.hang.talk.answers[0];v.hang.answer(0);assert.equal(v.hang.talk.you,ask);assert.ok(!v.hang.talk.answers.includes(ask),'asked once');v.hang.answer(0);assert.equal(v.hang.talk.tags.length,5);assert.ok(v.hang.talk.tags.every(a=>a[0]),'now they bring something up');v.hang.answer(0);
  v.run(40);assert.ok(v.hang.talk,'no hurry');v.run(25);assert.equal(v.hang.talk,null);
  const id=Object.values(v.folk.folk).map(p=>p.who?.id).find(id=>v.friends.get(id));assert.ok(v.friends.get(id).p>=3);assert.equal(v.friends.level(id),1);
  const [base,n]=id.split('#');assert.deepEqual(whoIs(base,+n).name,v.friends.get(id).n);
  assert.deepEqual([0,2,8,16].map(levelOf),[0,1,2,3]);
});
test('everyone has something to say in every kind of moment',()=>{
  assert.equal(new Set(TOPICS.map(t=>t.id)).size,TOPICS.length);
  for(const t of TOPICS){assert.equal(t.a.length,5,t.id);assert.equal(new Set(t.a.map(a=>a[1])).size,5,t.id);for(const a of t.a){assert.equal(a.length,3);assert.ok(MOODS[a[1]]);assert.ok(a[0].length<48,a[0]);}if(t.back)assert.equal(t.back.length,3);}
  const ctx={name:'Sam',trail:'Main Street',points:2400,trick:'Backside 360',score:700,falls:2,night:true,fall:.5,done:true,board:true,trails:['Gold Rush']};
  for(let i=0;i<200;i++){const f=makeFriends(store()),who=whoIs('A LODGE',i,i%9===0);for(let day=0;day<4;day++){const c=makeChat(who,f,ctx,dice(i*9+day));let o,n=0;while(o=c.say()){assert.ok(!/[{}]|undefined/.test(o.line),o.line);const r=c.pick(n++%5);assert.ok(!/[{}]|undefined/.test(r.line));}assert.ok(!/[{}]|undefined/.test(c.bye()));}}
});
test('every question has an answer from every kind of person, and nobody can be farmed for points',()=>{
  assert.equal(Object.keys(EXTRA).length,TOPICS.length);const ctx={name:'Sam',trail:'Main Street',board:true};
  for(const [id,[name,hint,list]] of Object.entries(SUBJECTS)){assert.ok(name&&hint);for(const [key,say,mood,back] of list){assert.ok(say.length<48,say);assert.ok(MOODS[mood],key);assert.deepEqual(Object.keys(back).sort(),Object.keys(TEMPERS).sort(),id+key);}}
  for(let i=0;i<60;i++){const f=makeFriends(store()), who=whoIs('A LODGE',i), c=makeChat(who,f,ctx,dice(i));let got=0,n=0;
    for(let s;s=c.subjects()[0];)for(const q of c.about(s[0])){const r=c.put(s[0],q.key);if(!r)break;assert.ok(!/[{}]|undefined/.test(q.say+r.line),r.line);got+=r.plus;n++;}
    assert.ok(n>=27);assert.ok(got<=6,'three questions count');}
});
test('somebody who is annoyed with you wants a sorry first',()=>{
  const f=makeFriends(store()), who=whoIs('A LODGE',3);let now=1e12;const S=makeSocial({friends:f,store:store(),now:()=>now});for(let i=0;i<4;i++){S.did(who.id,'snake',{name:who.name});now+=61e3;}assert.ok(S.gauge(who.id)<-.06);
  const c=makeChat(who,f,{name:'Sam'},dice(2),{social:S});assert.equal(c.say(),null);assert.equal(c.subjects()[0][0],'us');assert.equal(c.about('us')[0].say,'Sorry I snaked you');
  const was=S.gauge(who.id);assert.equal(c.put('us','sorry').plus,0);assert.ok(S.gauge(who.id)>was);assert.ok(!usList(who,S).some(q=>q[0]==='sorry'),'said once');
});
test('sweet talk is for somebody you have met, can be turned down kindly, once, and stays with your sweetheart',()=>{
  const all=Array.from({length:40},(_,i)=>whoIs('A LODGE',i)), yes=all.filter(fond), no=all.find(w=>!fond(w)), f=makeFriends(store()), chat=w=>makeChat(w,f,{name:'Sam'},dice(4)), has=w=>chat(w).subjects().some(s=>s[0]==='sweet');
  assert.ok(!has(yes[0]),'not with a stranger');for(const w of [yes[0],yes[1],no])f.add(w,3);assert.ok(has(yes[0])&&has(no));
  const c=chat(yes[0]), q=c.about('sweet');assert.equal(q.length,4);assert.ok(q.every(o=>o.kind==='sweet'));assert.ok(c.put('sweet',q[0].key).line.length>5);
  const d=chat(no), r=d.put('sweet',d.about('sweet')[0].key);assert.ok(r.no);assert.equal(d.put('sweet','cocoa'),null);assert.ok(!has(no),'never pushed');
  f.add(yes[0],20);askThem(yes[0],f,'heart');assert.ok(has(yes[0]));assert.ok(!has(yes[1]),'only them');askThem(yes[0],f,'part');assert.ok(!has(yes[0]));
});
test('friends see you sit, hold and wave, and the server lets every move through',()=>{
  const c=makeCourse({...RUNS.laps,id:'laps'}), a=spawn(c,20,0), b=spawn(c,20,0), p=spawn(c,20,0);Object.assign(a,{foot:true});Object.assign(b,{foot:true,hang:SIT,hangK:.1,item:2,itemIn:.1,gest:3,gestT:.1});
  const m=[pack(a,c,1),pack(b,c,1.066)];assert.ok(m[0].byteLength<=+/MOVE = (\d+)/.exec(readFileSync(new URL('../src/room.js',import.meta.url),'utf8'))[1]);
  for(const u of [0,.3,.5,.8,1]){blend(p,open(m[0],c),open(m[1],c),u,c);for(const k of ['hang','item','gest'])assert.ok(p[k]===a[k]||p[k]===b[k],k);}
});
test('tap on somebody and they come over to talk, on foot or on skis, and somebody who sits waits for you',()=>{
  for(const foot of [true,false]){const v=visit(), {P}=v, p=v.folk.folk.find(p=>p.who&&!p.staff&&p.doing==='stand'&&p.spot);P.foot=foot;const [s,x]=v.folk.way.free(p.s+7,p.x);v.put({s,x});const step=t=>{for(let i=0;i<t*60;i++){P.v=0;v.hang.step(1/60);v.folk.step(1/60,{me:P});}};
    assert.ok(v.hang.call(p));assert.match(P.msg,/is coming over/);assert.equal(v.hang.calling,p);step(12);assert.equal(v.hang.talk?.name,p.who.name,'foot '+foot);assert.ok(Math.hypot(p.s-P.s,p.x-P.x)<2.2);assert.ok(Math.abs(P.s-s)<.01,'you did not move');assert.ok(v.hang.answer(0));v.hang.close();step(1);assert.ok(!p.meeting);}
  const v=visit(), p=v.folk.folk.find(p=>p.who&&p.h&&p.doing==='sit'), at=[p.s,p.x];v.put({s:p.s+6,x:p.x});assert.ok(v.hang.call(p));assert.match(v.P.msg,/^Go over to/);v.run(1);assert.deepEqual([p.s,p.x],at);v.put({s:p.s+2,x:p.x});v.run(.2);assert.equal(v.hang.talk?.name,p.who.name);
});
test('friends come over and sit down with you',()=>{
  const v=visit('laps',60), o=empty(v,o=>o.do==='sit'&&/ fire /.test(o.group)&&v.folk.spots.filter(q=>q.group===o.group&&!q.who).length>2);
  for(const p of v.folk.folk)if(p.who&&!p.staff)v.friends.add(p.who,9);v.put({s:o.s+.5,x:o.x});v.run(.1);v.tap('Sit by the fire');v.run(12);
  assert.match(v.P.msg||'',/comes over/);
});
test('the ready-made lines and the server agree, and typed words are never sent',()=>{
  const room=readFileSync(new URL('../src/room.js',import.meta.url),'utf8');assert.equal(+/const SAYS = (\d+)/.exec(room)[1],LINES.length);
  assert.match(room,/tell\(\{ t: 'line', n: me\.n, i: d\.i \}, ws\)/);
});

test('food costs game cash and gives energy, and hot chocolate is always free',()=>{
  const v=visit(), {P}=v, food=v.folk.spots.find(o=>o.do==='serve'&&v.base.pieces[+/(\d+)( \w)?$/.exec(o.group)[1]].food);WALLET.spend(WALLET.cash());WALLET.tire(100);
  v.put({s:food.s+2,x:food.x});v.run(.1);const get=()=>v.hang.offers().find(o=>o.label.startsWith('Get '));assert.ok(v.hang.offers()[0].label.startsWith('Hot chocolate'),'the free one comes first when you are broke');
  get().run();v.run(.5);assert.equal(P.item,0,'no money, no food');v.tap('Hot chocolate');v.run(1.2);assert.equal(P.item,1);for(let i=0;i<4;i++){v.tap('Take a sip');v.run(1.4);}v.run(1);assert.equal(P.item,0);assert.equal(WALLET.energy(),8);
  WALLET.earn(20);v.put({s:food.s+2,x:food.x});v.run(.1);get().run();v.run(1.2);assert.equal(P.item,2);assert.ok(WALLET.cash()<20);const was=WALLET.energy();while(P.item){v.tap('Take a bite');v.run(1.4);}assert.ok(WALLET.energy()>=was+25);
});
test('every village has a lodge with a door you can walk up to',()=>{
  for(const id of Object.keys(RUNS)){let c;try{c=makeCourse({...RUNS[id],id});}catch{continue;}for(const b of villageOf(c)?.bases||[])assert.ok(b.spots.some(o=>o.do==='door'&&/ lodge /.test(o.group)),`${id} ${b.name}`);}
  const v=visit(), d=v.folk.spots.find(o=>o.do==='door'&&/ lodge /.test(o.group));v.put({s:d.s,x:d.x});v.run(.1);assert.ok(!v.hang.offers().some(o=>/shop/.test(o.label)),'only where there is a shop to open');
  // With no room behind the door the shop is at the door itself. The counter inside is tested in inside.test.mjs.
  let went=0;v.put({s:d.s,x:d.x});const h=makeHangout({P:v.P,friends:v.friends,haul,shop:()=>{went++;},place:()=>({base:v.base,folk:v.folk}),rand:dice(3),about:()=>({})});h.step(1/60);h.offers().find(o=>/shop/.test(o.label)).run();assert.equal(went,1);
});
test('a friend you ask along comes to the fire, waits, and remembers it',()=>{
  const v=visit(), {P}=v, p=v.folk.folk.find(p=>p.who&&!p.staff&&p.doing==='stand'&&p.spot);v.friends.add(p.who,8);v.put(p);v.run(.1);v.tap('Talk to '+p.who.name);v.hang.answer(0);v.hang.answer(v.hang.talk.answers.indexOf('Do something'));
  const at=v.hang.talk.answers.indexOf('Come and sit by the fire');assert.ok(at>=0,v.hang.talk.answers.join());const was=v.friends.get(p.who.id).p;v.hang.answer(at);v.run(60);assert.equal(p.doing,'sit');
  const seat=v.folk.spots.find(o=>o.g===p.spot.g&&o.who?.doing==='me');assert.ok(seat,'the place next to them is kept for you');v.put({s:seat.s,x:seat.x});v.run(.1);v.tap('Sit by the fire');v.run(5);assert.equal(v.friends.get(p.who.id).did,'sit');assert.equal(v.friends.get(p.who.id).p,was+2);
});
test('a sweetheart is one person, who may also kindly say no, and it can end well',()=>{
  const f=makeFriends(store()), all=Array.from({length:40},(_,i)=>whoIs('A LODGE',i,false)), yes=all.filter(fond), no=all.find(w=>!fond(w)), has=w=>asksFor(w,f).map(a=>a[0]);
  f.add(yes[0],15);assert.ok(!has(yes[0]).includes('heart'),'crew first');f.add(yes[0],1);f.add(yes[1],20);f.add(no,20);
  askThem(no,f,'heart');assert.equal(f.heart(),null);assert.ok(!has(no).includes('heart'),'asked once, never pushed');assert.equal(f.level(no.id),3);
  askThem(yes[0],f,'heart');assert.equal(f.heart(),yes[0].id);assert.ok(!has(yes[1]).includes('heart'));askThem(yes[0],f,'part');assert.equal(f.heart(),null);assert.equal(f.level(yes[0].id),3);
});

test('food is gone in two or three taps, a cup in sips or two quick taps, and a can in one',()=>{
  const v=visit(), {P,hang}=v, taps=(kind,gap)=>{assert.ok(hang.serve({name:'thing',energy:5,kind}));assert.equal(hang.holding,'thing');assert.equal(hang.serve({name:'two',kind}),false,'one thing in your hand at a time');v.run(1);let n=0;while(hang.offers()[0]?.id==='hand'&&n<9){const o=hang.offers()[0];o.run();n++;v.run(gap);}v.run(.6);assert.equal(P.item,0,kind);assert.equal(hang.holding,'');return n;};
  assert.equal(taps('snack',1.2),2);assert.equal(taps('meal',1.2),3);assert.equal(taps('can',2.4),1);assert.equal(taps('cup',1.6),4,'slow taps are sips');
  hang.serve({name:'root beer',kind:'cup'});v.run(1);v.tap('Take a sip');v.run(.2);v.tap('Take a sip');v.run(3);assert.equal(P.item,0,'two quick taps drink it all');
  hang.serve({name:'thing',kind:'meal'});v.run(1);for(let i=0;i<3;i++){v.tap('Take a bite');v.run(.1);}v.run(4);assert.equal(P.item,0,'taps while you chew count too');
  hang.serve({name:'chips',kind:'snack'});v.run(1);hang.give();v.run(1);assert.equal(P.item,0);
});
test('the most useful thing in reach comes first, whoever offers it',()=>{
  const d=makeDoable(), off=d.add(()=>[{label:'Buy a drink',icon:'can',run(){}},{label:'Open',icon:'door',rank:6,run(){}}]);d.add(()=>[{label:'nothing to run'},{label:'Report it',rank:5,run(){}}]);
  assert.deepEqual(d.list({}).map(o=>o.label),['Open','Report it','Buy a drink']);assert.equal(idOf({id:'hand',label:'x'}),'go:hand');off();assert.deepEqual(d.list({}).map(o=>o.label),['Report it']);
  const err=console.error;console.error=()=>{};d.add(()=>{throw new Error('broken');});assert.equal(d.list({}).length,1);console.error=err;assert.deepEqual(sorted([{label:'a'},{label:'b'}]).map(o=>o.label),['a','b']);
});

test('somebody you wrote to sees you at the base and comes over, and you get no nearer by yourself',()=>{
  const v=visit(), p=v.folk.folk.find(p=>p.who&&!p.h&&!p.staff&&p.doing==='stand'&&!(p.up>.1));let met=0;v.friends.add(p.who,8);
  v.hang.contacts={can:()=>false,get waiting(){return met?null:p.who.id;},met(){met++;}};const s=v.P.s=p.s+9;v.P.x=p.x;v.P.v=0;v.run(20,()=>{v.P.v=0;});
  assert.equal(met,1);assert.equal(v.hang.talk?.name,p.who.name);assert.ok(Math.abs(v.P.s-s)<3);
});
test('friends offer their number, you can ask for it too, and the bars know what somebody wants',()=>{
  const v=visit(), p=v.folk.folk.find(p=>p.who&&!p.h&&!p.staff&&p.doing==='stand'&&!(p.up>.1)), has=new Set();v.friends.add(p.who,8);
  v.hang.contacts={can:w=>!has.has(w.id),add(w){has.add(w.id);},waiting:null};const given=[];v.hang.needs={of:()=>[{k:'company',name:'Company',v:.2}],want:()=>({k:'company',say:'Wants somebody to talk to'}),fits:()=>false,give(id,what){given.push(what);return given.length===1;}};
  v.put({s:p.s+1.4,x:p.x});v.run(.1);assert.ok(v.hang.call(p));assert.equal(v.hang.talk.needs.want.k,'company');const was=v.friends.get(p.who.id).p;v.hang.answer(0);
  assert.ok(given.length);assert.ok(v.friends.get(p.who.id).p>=was+3,'just what they wanted counts double');
  for(let i=0;i<30&&!has.size;i++){const a=v.hang.talk.answers, at=['Yes, please','Swap numbers','Do something'].map(t=>a.indexOf(t)).find(i=>i>=0);v.hang.answer(at??0);}
  assert.ok(has.has(p.who.id));assert.match(v.hang.talk.note,/is in your phone now/);assert.ok(!v.hang.talk.answers.includes('Swap numbers'));
});
