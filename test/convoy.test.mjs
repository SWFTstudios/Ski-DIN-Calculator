// Your crew keep out of your way, and ride snowmobiles when you do. docs/story-crew.md
import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {PLACES,begin,rejoin,step,turnUp} from '../public/crowd.js';
import {across,NEXT} from '../public/wilds.js';
import {carryOver} from '../public/convoy.js';
import {SLED} from '../public/sled.js';
const Q=createRequire(import.meta.url)('../public/squad.js');
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const crew=(course,P)=>PLACES.map((o,i)=>{const b={name:'m'+i,skill:i===3?'trees':'park',sport:i%2?'board':'ski',cm:170,kg:70,air:[{}],first:true,mind:Q.mind(Q.CREW[i],75),lead:{p:P,...o}}, at=rejoin(b,i,course,P,()=>true);begin(b,course,at);b.p.v=at.v;return b;});
/* Ride for a while. `cuts` counts everyone who goes from one side of where you ride to the other within the next 2.5 seconds of you getting there. */
function go(course,P,all,secs,you,{warm=3}={}){
  const mine=[], trail=all.map(()=>[]), out={cuts:0,near:0,n:0,sled:0,least:99,who:[]};
  for(let t=0;t<secs;t+=1/60){
    you(t);advance(P,course,1/60,false,true);const people=[P,...all.map(b=>b.p)];
    for(const b of all){
      step(b,course,1/60,people);assert.ok(Number.isFinite(b.p.s+b.p.x+b.p.y+b.p.v+b.p.turn),b.name);
      if(Math.hypot(b.p.s-P.s,b.p.x-P.x)>90){const at=rejoin(b,1,course,P,()=>true);if(at){begin(b,course,at);b.p.v=at.v;b.u=b.w=b.wing=b.way=undefined;turnUp(b,course);out.again=(out.again||0)+1;}}
    }
    mine.push([P.s,P.x]);all.forEach((b,i)=>{trail[i].push([b.p.s,b.p.x,b.p,b.way]);if(t>warm){const far=Math.hypot(b.p.s-P.s,b.p.x-P.x);out.n++;out.near+=far<45;out.sled+=b.p.sled>=1;if(far<out.least)out.least=far;}});
  }
  // Which side of your track, between here and where you are 2.5 s later.
  for(let i=Math.round(warm*60);i<mine.length-150;i+=1)all.forEach((b,k)=>{
    const a=trail[k][i], c=trail[k][i+1];if(!c||a[2]!==c[2]||Math.hypot(c[0]-a[0],c[1]-a[1])>2)return;
    for(let j=i+1;j<i+150;j+=5){const p=mine[j], q=mine[Math.min(mine.length-1,j+5)];if(hit(a,c,p,q)){out.met=(out.met||0)+1;const f=trail[k][Math.max(0,i-30)], w=a[3], side=(c[1]-f[1])*Math.cos(w)-(c[0]-f[0])*Math.sin(w);if(Math.abs(side)<.5)return; /* they went straight on: you turned into where they ride */out.cuts++;out.who.push(b.name+' '+(i/60).toFixed(1)+'s, '+((j-i)/60).toFixed(1)+' s before you');return;}}
  });
  return out;
}
const hit=(a,b,c,d)=>{const o=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);return o(a,b,c)*o(a,b,d)<0&&o(c,d,a)*o(c,d,b)<0;};
const big=makeCourse(RUNS.copproam);
const me=(s,x,base)=>Object.assign(spawn(big,s,x),{own:true,base,going:true,keeps:true});
// Round the trees, as you would.
const dodge=P=>{const w=P.base+P.turn, c=Math.cos(w), n=Math.sin(w);let near=45, m=0;for(const o of big.around(P.s,P.x,45)){const a=o.s-P.s, e=o.x-P.x, u=a*c+e*n, l=e*c-a*n;if(u>0&&u<near&&Math.abs(l)<2.2){near=u;m=(l>0?-1:1)*Math.min(1,12/u);}}return m;};
const mount=(P,v=0)=>Object.assign(P,SLED,{foot:true,surface:'foot',sled:1,sledV:v,v:Math.abs(v)});
export {go,crew,big,me,mount,dodge};
const snow=(s,x,b)=>{const P=mount(me(s,x,b));return {P,all:crew(big,P)};};

test('you get on a snowmobile and so do all four, come up beside you and wait',()=>{
  const {P,all}=snow(1607,1299,-.28);go(big,P,all,16,()=>{P.gas=P.move=0;});
  for(const b of all){assert.equal(b.p.sled,1,b.name);assert.ok(b.p.foot&&b.p.v<1,b.name+' '+b.p.v);assert.ok(Math.hypot(b.p.s-P.s,b.p.x-P.x)<30);assert.ok(b.u<-4||Math.abs(b.w)>2,'not in front of you');}
  assert.ok(Math.hypot(P.s-1607,P.x-1299)<.5,'nobody moves you');
});
test('they ride ahead, beside and behind you, keep up, and nobody cuts across in front of you',()=>{
  for(const at of [[1535,-70,.88],[1607,1299,-.28]]){
    const {P,all}=snow(...at), o=go(big,P,all,22,t=>{P.gas=t>4&&P.v<14?.8:0;P.move=t>4?dodge(P)+.15*Math.sin(t*.7):0;});
    assert.equal(o.cuts,0,o.who.join('\n'));assert.ok(o.near/o.n>.9,'near '+o.near/o.n);assert.ok(o.sled/o.n>.9);assert.ok(o.least>2,'never on top of you: '+o.least);
    const u=all.map(b=>b.u);assert.ok(Math.max(...u)>6&&Math.min(...u)<-4,'some ahead, some behind: '+u.map(Math.round));
  }
});
test('back on your skis, and so are they',()=>{
  const {P,all}=snow(1607,1299,-.28);go(big,P,all,9,t=>{P.gas=P.v<9?.7:0;P.move=dodge(P);});
  Object.assign(P,SLED,{foot:false,surface:'snow',v:0,sled:0});go(big,P,all,9,()=>{P.v=0;P.gas=P.move=0;});
  for(const b of all){assert.equal(b.p.sled,0,b.name);assert.equal(b.p.foot,false);assert.ok(b.p.sledS||b.p.sledX,'their machine stays where they left it');}
});
test('they keep theirs while you are only off yours for a moment, and get back on after a fall',()=>{
  const {P,all}=snow(1607,1299,-.28);go(big,P,all,6,()=>{P.gas=P.move=0;});
  Object.assign(P,{sled:0,sledV:0,sledS:P.s,sledX:P.x+1.2,sledW:0,v:0});go(big,P,all,3,()=>{P.gas=P.move=0;});for(const b of all)assert.equal(b.p.sled,1);
  Object.assign(P,{sled:1,sledS:0,sledX:0});const b=all[1];b.p.tumble=.5;go(big,P,all,8,()=>{P.gas=P.move=0;});assert.equal(b.p.sled,1);assert.ok(!b.p.tumble);
});
test('on skis and boards they stay off your line too, straight down or in turns, on a park run and on an open mountain',()=>{
  const park=makeCourse(RUNS.laps), blue=big.trails.find(t=>t.level==='blue'&&t.p.length>60);
  for(const k of [0,.35]){
    const P=Object.assign(spawn(park,4,0),{going:true,own:true,level:'beginner'}), o=go(park,P,crew(park,P),22,t=>{P.move=k*Math.sin(t*1.6)-P.x*.03;P.gas=P.v<11?.4:-.1;});
    assert.equal(o.cuts,0,o.who.join('\n'));assert.ok(o.near/o.n>.85,'near '+o.near/o.n);assert.equal(o.sled,0);
    const R=me(blue.p[3][0],blue.p[3][1],blue.dir[3]), q=go(big,R,crew(big,R),20,t=>{const n=big.near(R.s,R.x,R.base+R.turn), to=(n?n.t.dir[n.i]-Math.max(-1,Math.min(1,n.off*.06)):R.base)+k*Math.sin(t*1.6)-R.base-R.turn;R.move=Math.max(-1,Math.min(1,2*(to-2*Math.PI*Math.round(to/2/Math.PI))));R.gas=R.v<9?.5:-.2;});
    assert.equal(q.cuts,0,q.who.join('\n'));assert.ok(q.near/q.n>.6,'near '+q.near/q.n);
  }
});
test('on a single run nobody gets one',()=>{
  const park=makeCourse(RUNS.laps), P=mount(Object.assign(spawn(park,4,0),{own:true})), all=crew(park,P);for(const b of all){step(b,park,1/60,[P]);assert.ok(!b.p.sled);}
});
test('over the top to the next mountain they come along, each where they were',()=>{
  const next=makeCourse(RUNS.brecroam), k=across(big.land,next.land), at=big.land.fromEarth(next.land.me.e-NEXT+10,next.land.me.n+300); // where the map changes
  const P=mount(me(...at,.4)), all=crew(big,P);go(big,P,all,8,()=>{P.gas=P.move=0;});
  const was=all.map(b=>[b.u,b.w]);k.move(P);P.y=next.height(P.s,P.x);P.sledY=null;for(const b of all)carryOver(b,k,next);
  go(next,P,all,1/60,()=>{},{warm:0});all.forEach((b,i)=>{assert.ok(Math.hypot(b.u-was[i][0],b.w-was[i][1])<1.5,b.name);assert.equal(b.p.sled,1);});
  go(next,P,all,6,()=>{P.gas=P.move=0;});
});
test('their snowmobiles drive up to them too, and nothing appears where you can see it',()=>{
  const P=Object.assign(me(1607,1299,-.28),{foot:true,surface:'foot',v:0,sledCall:true}), all=crew(big,P), starts=[];for(const b of all)b.lead.unseen=(s,x)=>Math.hypot(s-P.s,x-P.x)>25;
  for(let i=0;i<30;i++){go(big,P,all,1,()=>{P.gas=P.move=0;});for(const b of all)if(b.comes&&!b.saw){b.saw=true;starts.push(b.name);}if(all.every(b=>b.p.sled>=1))break;}
  assert.equal(starts.length,4,starts.join());for(const b of all)assert.equal(b.p.sled,1,b.name);
});
