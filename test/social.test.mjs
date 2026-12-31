/* Solid people (bump.js), what they remember (social.js), snowballs (snowball.js) and the words (chatter.js), put together by crowdlife.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {contact,takes,limitOf,REACH} from '../public/bump.js';
import {advance,bumped,spawn} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {makeSocial,buddies,hillId,natureOf,feelOf} from '../public/social.js';
import {makeFriends} from '../public/smalltalk.js';
import {makeBalls,throwAt,aimed} from '../public/snowball.js';
import {SAY,line,memory,reason} from '../public/chatter.js';
import {makeCrowdLife} from '../public/crowdlife.js';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v))};};
const id=Object.keys(RUNS).find(k=>!RUNS[k].open&&!RUNS[k].file)||'park';
const flat=()=>{const c=makeCourse({...RUNS[id],id});return c;};
const at=(c,s,x,o={})=>{const p=spawn(c,s,x);p.y=c.height(s,x);p.vy=0;p.base=0;return Object.assign(p,o);};

test('Two people touch only when they are close, and landing on somebody is told apart from riding into them',()=>{
  const c=flat(), a=at(c,40,0,{v:9}), b=at(c,40.4,0,{v:0});
  const hit=contact(a,b,1/60);assert.ok(hit.hard>8&&hit.ns>.9&&!hit.over);
  assert.equal(contact(a,at(c,40+REACH+.3,0),1/60),null);
  assert.equal(contact(a,{...b,y:a.y+4},1/60),null,'over their head');
  const top=at(c,40,0,{v:6,surface:'air'});top.y=b.y+1;top.vy=-6;assert.equal(contact(top,b,1/60).over,'a');
  assert.ok(contact(at(c,41,0,{v:20}),b,.1),'nobody slips through anybody on a slow device');
});
test('A brush is a brush, speed knocks you down, help keeps you up longer, and a race is only shoulders',()=>{
  const p={}, h=(hard,over='')=>({hard,over});
  assert.equal(takes(p,h(.5),4),'touch');assert.equal(takes(p,h(2),4),'stagger');assert.equal(takes(p,h(6),4),'down');assert.equal(takes({seated:true},h(3),4),'down');
  assert.equal(takes(p,h(9),4,{soft:true}),'stagger');assert.equal(takes(p,h(3,'a'),4,{soft:true}),'down');assert.ok(limitOf(-1)>limitOf(0)&&limitOf(0)>limitOf(3));
});
test('Land on somebody sitting below a jump and you both crash, then both get up again',()=>{
  const c=flat(), a=at(c,60,0,{v:10,surface:'air',keeps:true}), b=at(c,60.3,0,{v:0,seated:true,seat:1,keeps:true});a.y=b.y+.7;a.vy=-7;
  const hit=contact(a,b,1/60);assert.equal(hit.over,'a');
  assert.ok(bumped(a,c,hit,-1,takes(a,hit,5),'Landed on Wren'));assert.ok(bumped(b,c,hit,1,takes(b,hit,4)));
  assert.ok(a.tumble>0&&b.tumble>0);assert.equal(a.msg,'Landed on Wren');assert.equal(a.stats.falls,1);
  for(let i=0;i<60*14;i++){advance(a,c,1/60);advance(b,c,1/60);}assert.ok(!(a.tumble>0)&&!(b.tumble>0));for(const p of [a,b])assert.ok([p.s,p.x,p.y,p.v].every(Number.isFinite));
});
test('What you do is remembered, cools off, and spreads to their friends',()=>{
  let t=1e12;const friends=makeFriends(store()), s=makeSocial({store:store(),friends,now:()=>t}), who=hillId('Wren');
  assert.equal(s.gauge(who),0);assert.ok(!s.met(who));
  s.did(who,'snake',{name:'Wren',where:'Lower Bowl'});assert.ok(s.gauge(who)<-.1&&s.met(who));assert.equal(s.sore(who).at,'Lower Bowl');
  const h=s.heat(who);s.did(who,'snake',{name:'Wren'});assert.ok(s.heat(who)<=h,'the same thing at the same moment counts once');
  t+=2*864e5;assert.ok(Math.abs(s.heat(who)-h/2)<.05);
  t+=1e5;s.did(who,'land',{name:'Wren',where:'Lower Bowl'});assert.ok(s.owes(who));
  const told=buddies(who);assert.ok(told.length&&!told.includes(who));for(const b of told){assert.equal(s.sore(b).by,'Wren');assert.ok(!s.met(b),'heard of you, never met');}
  s.did(who,'sorry');assert.ok(s.heat(who)<3);for(let i=0;i<8;i++){t+=1e5;s.did(who,'help',{name:'Wren'});}assert.ok(s.gauge(who)>.9);
  assert.equal(feelOf(-1),'Not talking to you');assert.equal(feelOf(1),'Best friends');
  assert.equal(new Set(Array.from({length:60},(_,i)=>natureOf('A#'+i))).size,4);
});
test('Starting over clears everyone, and real friends online make everyone a stranger for now',()=>{
  const kept=store(), friends=makeFriends(kept), s=makeSocial({store:kept,friends});friends.add({id:'A#1',name:'Maya'},9);s.did('hill#Rook','help',{name:'Rook'});assert.equal(s.list().length,2);
  s.strangers(true);s.did('hill#Fern','land',{name:'Fern'});assert.equal(s.gauge('hill#Rook'),0);s.strangers(false);assert.ok(s.gauge('hill#Rook')>0);assert.ok(!s.met('hill#Fern'));
  s.forget();assert.equal(s.list().length,0);assert.equal(makeSocial({store:kept,friends:makeFriends(kept)}).list().length,0);assert.equal(kept.getItem('steez-met'),'1');
  const bad=store();bad.setItem('steez-people','{"x":5,"y":{"log":3}}');assert.equal(makeSocial({store:bad}).list().length,0);
});
test('A snowball aimed at somebody who moves gets there, and one that misses lands in the snow',()=>{
  const who={}, vel=[2,0,5], from=[0,1.5,0];let got, balls=makeBalls();balls.throw(from,throwAt(from,[1,1,9],vel),'me');let t=0;
  while(balls.list.length&&t<4){t+=1/60;balls.step(1/60,[{at:[1+vel[0]*t,0,9+vel[2]*t],tall:1.75,who}],()=>0,(b,p)=>got=p);}assert.equal(got?.who,who);
  balls=makeBalls();got=1;balls.throw(from,[0,2,12],'me');for(let i=0;i<200;i++)balls.step(1/60,[],()=>0,(b,p)=>got=p);assert.equal(got,null);assert.equal(balls.list.length,0);
  assert.equal(throwAt(from,[0,0,90]),null);assert.equal(aimed(from,0,[{at:[0,0,-5]}]),null);assert.ok(aimed(from,0,[{at:[.5,0,8]}]));
});
test('Every line fills in, and nobody says something with a hole in it',()=>{
  const all=[];(function walk(o){Array.isArray(o)?all.push(...o):Object.values(o).forEach(walk);})(SAY);
  for(const t of all){assert.ok(t.length<64,t);assert.ok(!/hate|stupid|idiot|kill|hell|damn|shut up/i.test(t),t);assert.ok(!t.includes("'"),t);}
  assert.equal(line(['{trail}!']),'');for(const w of ['snake','cut','crash','land','spray','bump','ball','nice','help','beat','lost'])for(let i=0;i<8;i++)for(const o of [{w},{w,at:'A run',of:'Backflip'},{w,by:'Wren'}])assert.ok(!/[{}]|undefined/.test(memory(o)+reason(o)));
});
/* A whole scene: the course, you, and one rider. */
function scene(o={}){
  const c=flat(), P=at(c,60,0,{level:'intermediate',own:true}), social=makeSocial({store:store(),friends:makeFriends(store())}), said=[], b={name:'Rook',cm:180,skill:'racer',p:at(c,50,0,{keeps:true})};
  const life=makeCrowdLife({P,scene:{add(){}},host:null,social,spot:()=>null,spray(){},course:()=>c,ground:(s,x)=>c.height(s,x),rand:o.rand||(()=>.3)});return {c,P,social,b,life,said,step:(dt=1/60,more={})=>life.step(dt,{hill:[b],trail:'Test run',...more})};
}
test('Cutting across right in front of somebody is a snake. Riding straight ahead of them is not',()=>{
  const go=cut=>{const k=scene();Object.assign(k.b.p,{s:50,x:0,v:12,turn:0});Object.assign(k.P,{s:53,x:cut?3:0,v:12,turn:cut?-.35:0});for(let i=0;i<60;i++){for(const p of [k.P,k.b.p]){p.s+=p.v*Math.cos(p.turn)/60;p.x+=p.v*Math.sin(p.turn)/60;p.y=k.c.height(p.s,p.x);}k.step();}return k.social.sore('hill#Rook');};
  assert.equal(go(true)?.w,'snake');assert.equal(go(false),null);
});
test('Somebody who is cross throws one at you, tells you why, and takes a sorry',()=>{
  const k=scene();k.social.did('hill#Rook','land',{name:'Rook',where:'Test run'});Object.assign(k.P,{s:60,x:0,v:0});Object.assign(k.b.p,{s:66,x:1,v:0});
  let asked=false;for(let i=0;i<60*40&&!asked;i++){k.step();asked=!!k.life.asks;}assert.ok(asked);assert.equal(k.life.asking,'Rook');const h=k.social.heat('hill#Rook');assert.ok(k.life.answer(1));assert.ok(k.social.heat('hill#Rook')<h*.5);assert.equal(k.life.asks,null);
});
test('Your own snowballs run out sooner than you can pack them on the move, and hitting a friend is only a game',()=>{
  const k=scene();Object.assign(k.b.p,{s:66,x:0,v:0});k.P.v=0;k.step();assert.ok(k.life.pitch());for(let i=0;i<120;i++)k.step();assert.equal(k.social.heat('hill#Rook'),0);assert.ok(k.social.warmth('hill#Rook')>0);
  k.P.v=6;let n=0;for(let i=0;i<360;i++){if(k.life.pitch())n++;k.b.p.s=k.P.s+200;k.step();}assert.ok(n>0&&n<=5);assert.match(k.P.msg,/Out of snowballs/);
});
test('A held throw keeps to one person, steadies, and lands at full speed on somebody riding beside you',()=>{
  const k=scene({rand:()=>.9}), move=()=>{for(const p of [k.P,k.b.p]){p.s+=p.v/60;p.y=k.c.height(p.s,p.x);}k.step();};Object.assign(k.P,{s:60,x:0,v:13,turn:0});Object.assign(k.b.p,{s:67,x:3,v:14,turn:0});move();
  assert.equal(k.life.aim,null,'the camera is yours until you hold the button');assert.ok(k.life.hold());move();assert.ok(k.life.held);assert.ok(k.life.aim>.2&&k.life.aim<.6);const first=k.life.steady;for(let i=0;i<60;i++)move();assert.ok(first<.1&&k.life.steady===1);
  assert.ok(k.life.let());assert.ok(!k.life.held&&k.life.aim===null);let flinched=false;for(let i=0;i<90;i++){move();flinched||=k.b.p.ouch>0;}assert.ok(flinched,'it got there');assert.match(k.P.msg,/Rook/);assert.ok(!(k.b.p.tumble>0),'nobody falls over from snow');
  assert.ok(k.life.hold());k.life.unhold();assert.equal(k.life.let(),false,'called off');
});
test('Riding into somebody hard is their memory and your fall, and a friend online is never touched',()=>{
  const k=scene();Object.assign(k.b.p,{s:62,x:0,v:0,y:k.c.height(62,0)});Object.assign(k.P,{s:60,x:0,v:11});for(let i=0;i<20&&!(k.P.tumble>0);i++){k.P.s+=11/60;k.P.y=k.c.height(k.P.s,0);k.step();}
  assert.ok(k.P.tumble>0&&k.b.p.tumble>0);assert.equal(k.social.sore('hill#Rook').w,'crash');
  const q=scene();q.life.on.solid=false;Object.assign(q.b.p,{s:60.2,x:0,v:0,y:q.c.height(60.2,0)});q.P.v=11;q.step();assert.ok(!(q.P.tumble>0));
});
test('Locked on means it lands, on somebody carving far away too, and a quick tap can still miss',()=>{
  const go=(held,n)=>{let r=n*7919+13, t=n*.37, hit=false;const k=scene({rand:()=>(r=r*48271%2147483647)/2147483647});
    const move=()=>{t+=1/60;const vx=2.2*Math.cos(t*2.4);k.b.p.turn=Math.atan2(vx,12);k.b.p.x+=vx/60;for(const p of [k.P,k.b.p]){p.s+=p.v*Math.cos(p.turn||0)/60;p.y=k.c.height(p.s,p.x);}k.step();};
    Object.assign(k.P,{s:60,x:0,v:12,turn:0});Object.assign(k.b.p,{s:78,x:7,v:12});move();k.life.hold();for(let i=0;i<held;i++)move();k.life.let();for(let i=0;i<150;i++){move();hit||=k.b.p.ouch>0;}return hit;};
  let sure=0, quick=0;for(let n=0;n<20;n++){sure+=go(60,n);quick+=go(4,n);}assert.equal(sure,20);assert.ok(quick<15);
});
test('A crowd around you stays mostly quiet, and never shows more than two bubbles',()=>{
  const was=globalThis.document, el=()=>({hidden:false,className:'',textContent:'',style:{setProperty(){}},classList:{toggle(){},contains:()=>false},append(){},offsetWidth:80,offsetHeight:30});globalThis.document={createElement:el};
  try{
    const boxes=[], host={clientHeight:600,clientWidth:900,append(e){boxes.push(e);}}, k=scene(), c=k.c;let seed=7;const rand=()=>(seed=seed*16807%2147483647)/2147483647;
    const P=Object.assign(k.P,{s:60,x:0,v:0}), hill=Array.from({length:12},(_,i)=>({name:'Rider '+i,cm:175,p:{...k.b.p,s:62+i%4*2,x:(i%3-1)*2,v:0}}));
    const life=makeCrowdLife({P,scene:{add(){}},host,social:k.social,spot:()=>[450,300],spray(){},course:()=>c,ground:(s,x)=>c.height(s,x),rand});life.on.balls=false;
    let shown=0, most=0, last=0;for(let i=0;i<60*180;i++){life.step(1/60,{hill,trail:'Test run'});const n=boxes.filter(b=>b.className==='bubble'&&!b.hidden).length;if(n>last)shown+=n-last;last=n;most=Math.max(most,n);}
    if(process.env.COUNT)console.log('bubbles in three minutes',shown,'at once',most);assert.ok(shown<=9,shown+' bubbles');assert.ok(most<=2);
  }finally{globalThis.document=was;}
});
