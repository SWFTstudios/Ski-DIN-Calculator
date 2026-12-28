import test from 'node:test'; import assert from 'node:assert/strict'; import {createRequire} from 'node:module';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {PLACES,begin,rejoin,step} from '../public/crowd.js';
const Q=createRequire(import.meta.url)('../public/squad.js');
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const HOMES=Object.fromEntries(Q.CREW.map((id,i)=>[id,{sport:i%2?'board':'ski',goofy:i===3,poles:false,kit:'night',jacket:'#11111'+i,pants:'#222222',helmet:'#333333',skin:'#444444',scan:{},wear:{hat:'pom'}}]));
const you=()=>({name:'Ana',sport:'ski',goofy:false,poles:true,kit:'knit',jacket:'#aaaaaa',pants:'#bbbbbb',helmet:'#cccccc',skin:'#dddddd',wear:{hat:'ears'},scan:{},boardLen:154,story:{}});
test('the crew come after the film lap, on either kind of gear, and stay',()=>{
  const S=you();assert.equal(Q.hasMet(S),false);S.story.ski={done:{gate:1},over:0};assert.equal(Q.hasMet(S),false);S.story.ski.done.film=1;assert.ok(Q.hasMet(S));assert.ok(Q.meet(S));assert.equal(Q.meet(S),false);
  S.story={};assert.ok(Q.hasMet(S),'met is met');assert.equal(Q.inStory(S,'board'),false,'but a new career meets them again');for(const id of Q.CREW)assert.ok(Q.comes(S,id));Q.setComes(S,'moss',false);assert.equal(Q.comes(S,'moss'),false);
});
test('riding as one of them never costs you your own things',()=>{
  const S=you(), was=structuredClone(S);Q.become(S,'moss',HOMES);assert.equal(S.sport,'board');assert.equal(S.kit,'night');assert.equal(S.boardLen,undefined);assert.equal(S.name,'Ana');
  S.jacket='#123456';S.sport='ski';const saved=Q.asYourself(structuredClone(S),HOMES);assert.equal(saved.jacket,'#aaaaaa');assert.equal(saved.boardLen,154);assert.equal(saved.crew.moss.jacket,'#123456');assert.equal(saved.as,undefined);
  Q.become(S,'juno',HOMES);assert.equal(S.jacket,'#111112');assert.equal(Q.member(S,'moss',HOMES.moss).sport,'ski');Q.become(S,'',HOMES);const {crew,...me}=S;assert.deepEqual(me,was);
  assert.ok(Q.changed(S,'moss',HOMES.moss));assert.equal(Q.changed(S,'juno',HOMES.juno),false);Q.reset(S,'moss',HOMES.moss);assert.equal(Q.changed(S,'moss',HOMES.moss),false);
});
test('a wardrobe left open, or damaged savings, put you back into your own clothes',()=>{
  const S=you();Q.become(S,'tuck',HOMES,'kit');S.pants='#987654';Q.mend(S,HOMES);assert.equal(S.as,undefined);assert.equal(S.pants,'#bbbbbb');assert.equal(S.crew.tuck.pants,'#987654');
  const T={...you(),as:'nobody',self:{jacket:'#abcdef'}};Q.mend(T,HOMES);assert.equal(T.jacket,'#abcdef');assert.equal(T.as,undefined);assert.equal(Q.mend({...you(),as:'pip'},HOMES).as,undefined);
  for(const x of [null,5,'x',[]])assert.equal(Q.hasMet({crew:x,story:x}),false);
});
const mates=(course,P)=>PLACES.map((o,i)=>{const b={name:'m'+i,skill:i===3?'trees':'park',sport:i%2?'board':'ski',cm:170,kg:70,pace:12+i,air:[{}],first:true,lead:{p:P,...o}}, at=rejoin(b,i,course,P,()=>true);begin(b,course,at);b.p.v=at.v;return b;});
test('they start beside you, stay with you down the hill, and wait when you stop',()=>{
  const course=makeCourse(RUNS.laps), P=spawn(course,4,0), all=mates(course,P), far=()=>Math.max(...all.map(b=>Math.hypot(b.p.s-P.s,b.p.x-P.x)));
  assert.ok(far()<9);for(let t=0;t<6;t+=1/60)for(const b of all)step(b,course,1/60,[P,...all.map(o=>o.p)]);assert.ok(far()<12,'nobody leaves before you: '+far());
  const mind={pace:13,lane:0,bag:[{}]};Object.assign(P,{level:'beginner',going:true});let near=0,n=0;
  for(let t=0;t<30&&P.s<course.finish-60;t+=1/60){pilot(P,course,mind,1/60);advance(P,course,1/60,false,true);for(const b of all){step(b,course,1/60,[P,...all.map(o=>o.p)]);assert.ok(Number.isFinite(b.p.s+b.p.x+b.p.y+b.p.v));if(t>4){n++;if(Math.abs(b.p.s-P.s)<45)near++;}}}
  assert.ok(near/n>.75,'near you '+near/n);
  P.v=P.vy=0;for(let t=0;t<14;t+=1/60)for(const b of all)step(b,course,1/60,[P,...all.map(o=>o.p)]);
  assert.ok(all.filter(b=>b.p.v<.6||b.p.tumble).length>=3,'they stop: '+all.map(b=>b.p.v.toFixed(1)));
});

test('all of them are just above you, grow along with you, and at the top you are the best',()=>{
  const ahead=you=>Q.CREW.filter(id=>Q.level(id,you)>you).length;assert.equal(ahead(99),0);let was=4;
  for(let you=60;you<=99;you++){const n=ahead(you);assert.ok(n<=was);was=n;if(you<=80)assert.equal(n,4,you+' '+n);for(const id of Q.CREW){const l=Q.level(id,you);assert.ok(l-you<=8&&you-l<=6,id+you);if(you>60)assert.ok(l>=Q.level(id,you-1));}}
});
test('they throw tricks of their own, bigger ones as you get better, mostly stay up, and stop when you go down',()=>{
  const course=makeCourse(RUNS.laps), go=you=>{
    const P=spawn(course,4,0), mind={pace:13,lane:0,bag:[{}]}, sum=[0,0,0,0], falls=()=>all.reduce((n,b)=>n+b.p.stats.falls,0);Object.assign(P,{level:'beginner',going:true});
    const all=mates(course,P);all.forEach((b,i)=>b.mind=Q.mind(Q.CREW[i],you));
    for(let t=0;t<45;t+=1/60){pilot(P,course,mind,1/60);advance(P,course,1/60,false,true);all.forEach((b,i)=>{const f=b.p.feat;step(b,course,1/60,[P,...all.map(o=>o.p)]);if(b.p.feat!==f&&b.p.feat?.name)sum[i]+=1+b.p.feat.spun/180+2*b.p.feat.flips+(b.p.feat.grab?1:0);});}
    return {P,all,sum,falls:falls()};
  };
  const a=go(60), z=go(99);assert.ok(a.sum.every(n=>n>=4),''+a.sum);const add=x=>x.reduce((n,o)=>n+o,0);assert.ok(add(z.sum)>1.1*add(a.sum),a.sum+' '+z.sum);assert.ok(a.falls+z.falls<=6);
  const {P,all}=z;P.tumble=3;P.v=6;for(let t=0;t<9;t+=1/60){P.v=Math.max(0,P.v-6/60);if(t>3)P.tumble=0;for(const b of all)step(b,course,1/60,[P,...all.map(o=>o.p)]);}
  assert.ok(all.filter(b=>b.p.v<1||b.p.tumble).length>=3,'they wait: '+all.map(b=>b.p.v.toFixed(1)));
});
