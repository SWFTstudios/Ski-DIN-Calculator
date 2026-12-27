// The rooms in the lodges: you can get in, reach everything, and get out again (public/inside.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,haul} from '../public/freeride.js';
import {villageOf} from '../public/village.js';
import {DOOR,bay,clip,deckAt,makeDoor,panes,roomAt,roomsOf,shell,within} from '../public/inside.js';
import {makeFolk} from '../public/basefolk.js';
import {makeHangout} from '../public/hangout.js';
import {makeFriends,dice} from '../public/smalltalk.js';
import {PULL,PUSH} from '../public/lounge.js';
import {handle} from '../public/handling.js';

// One course for each different base, and every mountain you can ride anywhere on.
const seen=new Map();for(const [id,r] of Object.entries(RUNS)){if(r.decor.indoor||r.decor.city)continue;const k=r.open?id:r.decor.lodge;if(!seen.has(k))seen.set(k,makeCourse({...r,id}));}
const rooms=[...seen].flatMap(([id,c])=>roomsOf(c).map(r=>({id,c,r})));
const inWall=(w,x,z,m=0)=>{const a=z-w.s,b=x-w.x,c=Math.cos(w.way),n=Math.sin(w.way);return Math.abs(b*c-a*n)<w.w/2+m&&Math.abs(a*c+b*n)<w.d/2+m;};

test('every lodge has one room, with a fire, something to eat, the gear shop and a way out',()=>{
  assert.ok(rooms.length>=40);
  for(const [id,c] of seen)assert.equal(roomsOf(c).length,villageOf(c).bases.flatMap(b=>b.pieces.filter(p=>p.kind==='lodge')).length,id);
  for(const {id,r} of rooms){const has=k=>r.pieces.some(p=>p.kind===k), does=k=>r.spots.filter(o=>o.do===k).length;
    if(r.store){assert.ok(has('till')&&does('serve')===1&&does('door')===1,`${id} ${r.name}`);continue;}
    for(const k of ['hearth','kitchen','table',r.b.pieces.some(p=>p.store)?'shelf':'shop'])assert.ok(has(k),`${id} ${r.name} ${k}`);
    assert.ok(does('sit')+does('eat')>=5&&does('queue')&&does('serve')>=(has('shop')?2:1)&&does('door')===1,`${id} ${r.name}`);}
});
test('every place in a room is inside it, and what you stand at is not inside the furniture',()=>{
  for(const {id,r} of rooms)for(const o of r.spots){const [x,z]=r.into(o.s,o.x), at=`${id} ${r.name} ${o.do}${o.group}`;
    assert.ok(Math.hypot(x-o.at[0],z-o.at[1])<1e-6,at);assert.ok(within(r,x,z,.15),at);
    if(['queue','door','stand','warm'].includes(o.do))for(const w of r.walls)assert.ok(!inWall(w,x,z,.05),`${at} stands in something`);}
});
test('people inside can walk to every place, and to the door',()=>{
  const sizes=new Map(rooms.map(o=>[`${o.r.S.w}x${o.r.S.d}`,o]));assert.equal(sizes.size,5);
  for(const {r} of sizes.values()){const f=makeFolk(r.base,{count:r.spots.length>>1,rand:dice(5)}), from=r.outof(-.1,r.S.door-1.6);
    for(const o of r.spots.filter(o=>['queue','stand','eat','sit'].includes(o.do))){assert.ok(f.way.path(from,[o.s,o.x])?.length,`${r.name} ${o.do}${o.group}`);}
    for(let i=0;i<60*40;i++)f.step(1/60,{me:null});
    for(const p of f.folk)if(p.doing!=='in'){const [x,z]=r.into(p.s,p.x);assert.ok(Number.isFinite(x)&&within(r,x,z,-.3),`${r.name} someone is at ${x},${z}`);}}
});
test('floor, deck and steps carry you, and the snow beyond them does not count',()=>{
  for(const {id,c,r} of rooms){const at=(x,z)=>deckAt(c,...r.outof(x,z)), F=r.y+r.S.floor, front=r.p.d/2+r.S.deck;
    assert.equal(at(0,0),F,id);assert.equal(at(0,r.S.door),F,id);assert.equal(at(0,front-.2),F,id);assert.ok(at(0,front+.2)<F&&at(0,front+.9)<at(0,front+.2),id);assert.equal(at(0,front+3),null);assert.equal(at(0,-r.S.Z-3),null);
    for(let z=-r.S.Z+.3;z<r.S.Z;z+=1.7)for(let x=-r.S.X+.3;x<r.S.X;x+=2.3){const [s,q]=r.outof(x,z);assert.ok(r.ground(s,q)<F,`${id} ${r.name}: snow through the floor at ${x},${z}`);}}
});
function visit(id='laps'){
  const course=makeCourse({...RUNS[id],id}), r=roomsOf(course)[0], P=spawn(course,r.p.s-20,0);r.view={seen:true};
  Object.assign(P,{foot:true,own:true,rooms:true});P.kit={s:0,x:0,turn:0,heading:0};const door=makeDoor({P,haul,course:()=>course});
  const stand=(x,z,out)=>{[P.s,P.x]=r.outof(x,z);P.v=0;P.turn=r.p.way+(out?Math.PI:0)-r.turned(P.s)-(P.base||0);P.y=deckAt(course,P.s,P.x);};
  const run=(t,f,more={})=>{for(let i=0;i<t*60;i++){f?.();door.step(1/60,{me:true,...more});}};
  return {course,r,P,door,stand,run};
}
test('you pull the door open from outside and push it from inside, and it falls shut behind you',()=>{
  for(const id of ['laps','mammarriba','tremtopnansen'])for(const out of [true,false]){
    const {r,P,door,stand,run}=visit(id);stand(-.2,r.S.door+(out?1.1:-1.1),out);run(.05);const o=door.offers();
    assert.deepEqual(o.map(o=>o.label),[out?'Pull the door open':'Push the door open'],id);o[0].run();let hand=0;run(3,()=>{hand=Math.max(hand,P.gest||0);});
    assert.equal(hand,out?PULL:PUSH,id);assert.equal(r.open,1,id);assert.ok(!door.busy);assert.ok(Math.abs(door.angle(r)-DOOR.swing)<1e-6);assert.equal(door.offers().length,0);
    stand(0,r.S.door+(out?-4:4));run(DOOR.stay+DOOR.shut+1);assert.equal(r.open,0,id);
  }
});
test('a shut door stops you, an open one lets you through and nothing else does',()=>{
  const {r,door,stand,run}=visit();stand(0,r.S.door+.6,true);run(.05);const z=q=>r.into(...q)[1];
  assert.ok(z(door.hold(...r.outof(0,r.S.door+.2)))>r.S.door+.4);r.open=1;assert.ok(Math.abs(z(door.hold(...r.outof(0,r.S.door+.1)))-r.S.door-.1)<1e-6);
  assert.ok(Math.abs(r.into(...door.hold(...r.outof(.8,r.S.door)))[0])<=.28);
});
test('where there is no shop building Sal sells gear at a counter in the room, and the cook inside gives you hot chocolate',()=>{
  for(const id of ['mammarriba']){const {course,r,P,door,stand}=visit(id);const folk=makeFolk(r.base,{count:8,rand:dice(7)});let went=0;
    const hang=makeHangout({P,friends:makeFriends({getItem:()=>null,setItem(){}}),haul,door,shop:()=>{went++;},place:()=>({base:r.base,folk}),rand:dice(3),height:(s,x)=>deckAt(course,s,x)??course.height(s,x)});
    const at=(o)=>{stand(...o.at);door.step(1/60);return hang.offers().map(o=>o.label);};
    at(r.spots.find(o=>o.do==='stand'&&/ shop /.test(o.group)));const o=hang.offers().find(o=>/gear shop/.test(o.label));assert.ok(o,id);o.run();assert.equal(went,1);
    assert.ok(at(r.spots.find(o=>o.do==='queue')).some(l=>/^Hot chocolate/.test(l)),id);}
});
test('the door waits for whoever is in the way, and opens for friends and people of the base',()=>{
  const {r,stand,run}=visit();stand(0,r.S.door+6);run(1.2,null,{others:[r.outof(0,r.S.door-.6)]});assert.equal(r.open,1);
  run(8,null,{others:[r.outof(.1,r.S.door)]});assert.equal(r.open,1);run(4);assert.equal(r.open,0);
});
test('you can walk in and across the room on foot, over the floor and not through the walls',()=>{
  for(const id of ['laps','mammarriba','tremtopnansen','copproam']){
    const {course,r,P,door,stand}=visit(id);const hang=makeHangout({P,friends:makeFriends({getItem:()=>null,setItem(){}}),haul,door,place:()=>({base:r.base,folk:makeFolk(r.base,{count:0})}),rand:dice(3),height:(s,x)=>deckAt(course,s,x)??course.height(s,x)});
    stand(0,r.S.door+1.6);P.base=0;P.turn=r.p.way+Math.PI-r.turned(P.s);r.want=1;r.till=1e9;r.open=1;
    for(let i=0;i<60*12;i++){door.step(1/60);P.gas=0;P.turn=r.p.way+Math.PI-r.turned(P.s);P.v=1.4;advance(P,course,1/60,false,true);const h=hang.hold?.(P.s,P.x);if(h)[P.s,P.x]=h;const [x,z]=r.into(P.s,P.x);assert.ok(Number.isFinite(x+z+P.y),id);if(z<r.S.Z-1){assert.ok(roomAt(course,P.s,P.x),id);assert.ok(Math.abs(P.y-r.y-r.S.floor)<.25,`${id} stands at ${P.y-r.y}`);assert.ok(!P.tumble);if(z<0)break;}}
    assert.ok(roomAt(course,P.s,P.x),`${id} never got in: ${r.into(P.s,P.x)}`);
  }
});
test('the camera stays in the room with you, and never closer than it has to be',()=>{
  for(const {id,c,r} of rooms){const w=(x,y,z)=>{const [s,q]=r.outof(x,z);return [c.centre(s)+q,r.y+r.S.floor+y,s];}, back=e=>{const [x,z]=r.into(e[2],e[0]-c.centre(e[2]));return [x,e[1]-r.y,z];};
    let e=w(0,1.8,3);const same=[...e];clip(r,w(0,1.5,-1),e);assert.ok(e.every((v,i)=>Math.abs(v-same[i])<1e-6),id);
    for(const [x,z] of [[r.S.X-.5,0],[-r.S.X+.5,1],[2,-r.S.Z+.5]])for(let a=0;a<6.3;a+=.7){e=w(x+4*Math.sin(a),1.9,z+4*Math.cos(a));const head=w(x,1.5,z);clip(r,head,e);const [u,v,q]=back(e);
      assert.ok(Math.abs(u)<r.S.X&&Math.abs(q)<r.S.door+5&&v<r.S.high&&v>r.S.floor,`${id} ${u},${v},${q}`);if(Math.abs(u)>=r.S.X-.05||q<-r.S.Z+.05)assert.fail(id);assert.ok(Math.hypot(...e.map((k,i)=>k-head[i]))>.85,`${id}: in your face`);}}
});
test('windows inside are where they are outside, and none is behind the door',()=>{
  for(const {id,r} of rooms){const p=r.p, S=shell(p), list=S.big?bay(p).filter(q=>q.k<2):panes(p.w,p.floors);assert.ok(list.length>=3,id);for(const q of list)assert.ok(q.w>.3&&q.h>.3&&q.y-q.h/2>S.floor-.25&&q.y+q.h/2<S.high,`${id} ${JSON.stringify(q)}`);if(S.big)assert.ok(list.every(q=>q.k||Math.abs(q.x)-q.w/2>DOOR.half),id);}
});
test('nothing outside puts the people in a room in the shade',async()=>{
  const {litBy}=await import('../public/lighting.js'), {course:c,r}=visit('tremtopnansen'), place=litBy(c,{group:{traverse(){}},ground:()=>0});
  const at=(x,z)=>{const [s,q]=r.outof(x,z);return place.indoors(s,c.centre(s)+q);};assert.ok(at(0,0)&&at(r.S.X-1,0));assert.ok(!at(0,r.S.door+3));
});
test('walking close by a table in the room you turn a shoulder, whichever way the trail bends outside',()=>{let tried=0;
  for(const {id,c,r} of rooms.filter(o=>!o.r.store).slice(0,12)){
    const q=r.pieces.map(t=>r.walls.find(w=>!w.solid&&Math.abs(w.s-t.z)+Math.abs(w.x-t.x)<.01&&w.w>.5)).find(w=>w&&Math.abs(Math.sin(w.way))<.01);if(!q)continue;
    const near=side=>{const at=r.outof(q.x+side*(q.w/2+.33),q.s-.5), to=r.outof(q.x+side*(q.w/2+.33),q.s+.5), p=spawn(c,at[0],at[1]);
      Object.assign(p,{own:true,foot:true,rooms:true,surface:'foot',v:1.5,gas:1,bend:r.base.bend,walls:r.base.walls});p.lookAt=0;handle(p,c,1/60,Math.atan2(to[1]-at[1],to[0]-at[0]),1);return p.toPast;};
    tried++;const a=near(1), b=near(-1);assert.ok(Math.abs(a)>.2&&Math.abs(b)>.2,`${id} ${r.name} ${a} ${b}`);}
  assert.ok(tried>=6,`tried ${tried}`);
});
