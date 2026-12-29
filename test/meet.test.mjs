import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,haul} from '../public/freeride.js';
import {villageOf} from '../public/village.js';
import {makeFolk} from '../public/basefolk.js';
import {makeHangout,GESTURES} from '../public/hangout.js';
import {dice,makeFriends,whoIs} from '../public/smalltalk.js';
import {eyeTo,gapFor,join,standing} from '../public/meet.js';
import {inTheWay,makeCloseUp,ownEyes} from '../public/closeup.js';
import {gestOf} from '../public/gestures.js';
import {DANCE,DANCES,FIVE} from '../public/lounge.js';
import {act,bodyFor} from '../public/closeup.js';

const WAYS=[FIVE,gestOf('both-hands'),gestOf('fist-bump'),gestOf('handshake')], two=(g,A,B,t,way=0)=>{const d=gapFor(g,A,B), p={y:0,gest:g,gestT:t,hang:0,hangK:0,hangA:0,hangT:0};return [{...p,s:0,x:0,H:A,turn:way},{...p,s:Math.cos(way)*d,x:Math.sin(way)*d,H:B,turn:way+Math.PI}];};
test('both hands go to one spot, within reach of both, for every pair of heights',()=>{
  for(const g of WAYS)for(const A of [1.55,1.75,1.95])for(const B of [1.55,1.75,1.95])for(const way of [0,1,2.5]){
    const [a,b]=two(g,A,B,.45,way), [ja,jb]=join(a,b), of=j=>j.filter(Boolean);assert.ok(of(ja).length&&of(ja).length===of(jb).length);
    for(const h of of(ja)){const near=Math.min(...of(jb).map(k=>Math.hypot(...k.at.map((v,i)=>v-h.at[i]))));assert.ok(near<.001,'one spot');assert.ok(h.w>.95);}
    for(const [p,j] of [[a,ja],[b,jb]])for(const h of of(j)){const d=Math.hypot(h.at[0]-p.x,h.at[1]-.8*p.H,h.at[2]-p.s);assert.ok(d<.47*p.H,`${g} ${A} ${B}: ${d/p.H} away from the shoulders`);}
    const facing=of(ja)[0].palm, other=of(jb).map(k=>k.palm);if(!of(ja)[0].fist)assert.ok(other.some(o=>o.reduce((n,v,i)=>n+v*facing[i],0)<-.99),'palm to palm');
  }
});
test('hands set off and come back gently, and never reach for somebody who is far away or turned round',()=>{
  for(const g of WAYS){let was=0;for(let t=.001;t<1;t+=.005){const [a,b]=two(g,1.7,1.8,t), w=join(a,b)[0].find(Boolean)?.w||0;assert.ok(Math.abs(w-was)<.13,`${g} at ${t}`);was=w;}assert.ok(was<.01);}
  const [a,b]=two(FIVE,1.7,1.8,.45);assert.deepEqual(join(a,{...b,s:3}),[[null,null],[null,null]]);assert.deepEqual(join(a,{...b,turn:0}),[[null,null],[null,null]]);
  assert.ok(Math.abs(eyeTo(a,b)[0])<.001);assert.equal(eyeTo(a,{...b,s:-1}),null);
});

function visit(){
  const course=makeCourse({...RUNS.laps,id:'laps'}), base=villageOf(course).bases[0], m={}, friends=makeFriends({getItem:k=>m[k]??null,setItem:(k,v)=>{m[k]=v;}}), folk=makeFolk(base,{count:80,rand:dice(7),cast:(i,staff)=>whoIs(base.name,i,staff)}), P=spawn(course,base.s,base.x);
  Object.assign(P,{foot:true,own:true,kit:{s:0,x:0,turn:0,heading:0}});const hang=makeHangout({P,friends,haul,place:()=>({base,folk}),rand:dice(3),height:(s,x)=>course.height(s,x)});
  const run=(t,f)=>{for(let i=0;i<t*60;i++){advance(P,course,1/60,false,true);hang.step(1/60);folk.step(1/60,{me:P});f?.();}};
  return {course,folk,P,hang,run,friends};
}
const near=v=>{const p=v.folk.folk.find(p=>p.doing==='stand'&&p.who&&!p.h&&!p.up&&!p.staff);v.P.s=p.s+1.8;v.P.x=p.x+.6;v.P.v=0;v.P.turn=0;v.P.yaw=0;v.run(.1);return p;};
test('computer characters come up to you for a high five, a high ten, a fist bump and a handshake',()=>{
  for(const [,id] of GESTURES.slice(0,4)){
    const v=visit();near(v);assert.ok(v.hang.gesture(id),id);const p=v.hang.meeting;assert.ok(p);let most=0, jump=0, was=[p.s,p.x], together=true;
    v.run(8,()=>{jump=Math.max(jump,Math.hypot(p.s-was[0],p.x-was[1]));was=[p.s,p.x];if(v.P.gestT>0&&v.hang.meeting){together&&=p.gest===v.P.gest&&Math.abs(p.gestT-v.P.gestT)<.05;const j=join(standing(v.P,1.75),standing({...p,y:v.P.y,yaw:p.way,base:0,hang:0},p.look.cm/100))[0];most=Math.max(most,...j.map(h=>h?.w||0));}});
    assert.ok(most>.95,`${id}: hands meet (${most})`);assert.ok(jump<.03,'they walk, they do not jump');assert.ok(together);assert.equal(v.hang.meeting,null);assert.ok(!p.meeting&&!p.gest);
  }
});
test('walking off ends it, and people answer what you do',()=>{
  const v=visit(), p=near(v);v.hang.gesture('handshake');v.run(.4);v.P.gas=1;v.run(.3);assert.equal(v.hang.meeting,null);v.P.gas=0;
  const w=visit(), o=near(w);w.hang.gesture('bow');let back=false;w.run(3,()=>{back||=w.folk.folk.some(p=>p.gest===gestOf('bow'));});assert.ok(back);w.run(6);assert.ok(w.folk.folk.every(p=>!p.gest));assert.ok(p&&o);
});
test('you can dance hand in hand, and they carry on alone afterwards',()=>{
  const v=visit(), o=v.folk.spots.find(o=>o.do==='dance'&&!o.who&&!o.y);v.P.s=o.s;v.P.x=o.x;v.run(.1);v.hang.offers().find(o=>o.label==='Dance').run();v.run(2);assert.equal(v.P.hang,DANCE);
  let q=null;for(let i=0;i<40&&!q;i++){q=v.hang.offers().find(o=>o.label.startsWith('Swing dance'));if(!q)v.run(2);}assert.ok(q,'somebody to dance with');q.run();const p=v.hang.meeting;v.run(5);
  assert.ok(p.swing);assert.equal(DANCES[v.P.hangA],'Swing dance');assert.ok(Math.hypot(p.s-v.P.s,p.x-v.P.x)<1.1);
  const r=act(act(spawn(v.course),p,0,{snap:true}),p,1/60,{beat:v.P.hangT}), j=join(standing(v.P,1.75),standing({...r,y:v.P.y},p.look.cm/100))[0];assert.ok(j.every(h=>h?.w>.9),JSON.stringify(j));
  v.hang.offers().find(o=>o.label==='Next move').run();v.run(1);assert.ok(!p.swing&&!v.hang.meeting);
});
test('everybody at the base has a body that fits them, and changes what they do without a jump',()=>{
  const v=visit();v.folk.folk.forEach((p,i)=>{p.i=i;});
  for(const p of v.folk.folk){const b=bodyFor(p.look,p.who.seed);assert.deepEqual(b,bodyFor(p.look,p.who.seed));assert.ok(b.kg>45&&b.kg<115&&b.jacket&&b.hair&&b.face);}
  const qs=v.folk.folk.map(p=>act(Object.assign(spawn(v.course),{sway:p.one*9}),p,0,{snap:true})), was=qs.map(q=>({...q}));
  v.run(60,()=>v.folk.folk.forEach((p,i)=>{const q=act(qs[i],p,1/60,{beat:v.P.sway}), o=was[i];
    if(q.hang!==o.hang)assert.ok(q.hangK<.06||o.hangK<.06);assert.ok(Math.abs(q.hangK-o.hangK)<.06);if(q.item!==o.item)assert.ok(q.itemIn<.1);if(q.gest!==o.gest&&q.gest&&o.gest)assert.ok(o.gestT<.01||o.gestT>.95||q.gestT<.05);assert.ok(Number.isFinite(q.hangA+q.stride+q.sip+q.say));Object.assign(o,q);}));
});

test('you see who stands right in front of your own eyes, and nobody fills a camera behind you',()=>{
  const eye={x:0,y:1.63,z:0}, behind={x:0,y:2.4,z:-4};
  assert.equal(ownEyes(eye,0,.1),true);assert.equal(ownEyes(behind,0,0),false);
  for(const gap of [1.2,.8,.5])assert.equal(inTheWay(eye,0,0,gap,true),false,'somebody '+gap+' m in front of you');
  assert.equal(inTheWay(eye,0,0,.1,true),true,'not from the inside');
  assert.equal(inTheWay(behind,0,1,-3.6,false),true,'somebody in front of the camera behind you');assert.equal(inTheWay(behind,0,0,0,false),false);
});

test('somebody stays a simple figure until every part of their detailed body can be drawn',()=>{
  const c=makeCourse(Object.values(RUNS)[0]), me={...spawn(c,40,0),foot:true}, root={visible:true,removeFromParent(){},traverse(){}};let made=0;
  const close=makeCloseUp({cam:{position:{x:0,y:0,z:0}},make:()=>{made++;return {root,H:1.75,equip(){}};},ready:()=>false});
  const p={s:41.4,x:0,look:{sport:'ski',cm:175,skin:'#a87048'},one:.3,with:true,doing:'stand',pose:[]};
  for(let i=0;i<6;i++){const real=close.draw([p],.1,{c,me});assert.equal(real.has(p),false);assert.equal(root.visible,false);}
  assert.equal(made,1);
});
