import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,TRAIL,KNUCKLES} from '../public/course.js';
import {spawn,advance,loadPad,release,pilot} from '../public/freeride.js';
import {LOW} from '../public/huck.js';
const hill=makeCourse(TRAIL.knuckle), dt=1/60;
// Rides one knuckle. `act(p, left, m)` steers; `left` is the seconds to the edge.
function over(name,{board=false,v=12.4,level='intermediate'}={},act=()=>{}){
  const f=hill.features.find(f=>f.name===name), edge=f.s+f.lip, p=spawn(hill,edge-v*1.5,f.x), m={};Object.assign(p,{v,going:true,own:true,level,time:1});p.grade=hill.pitch(p.s);p.vy=v*p.grade;
  let air=0,high=0,skim=0,hands=0,down=0;
  for(let i=0;i<300&&down<30;i++){act(p,(edge-p.s)/Math.max(1,p.v),m);advance(p,hill,dt,board,!board);if(p.surface==='air'){air+=dt;high=Math.max(high,p.clear||0);skim=Math.max(skim,p.skim);hands=Math.max(hands,p.hands);}else if(air)down++;}
  return {p,air,high,skim,hands,huck:p.lastHuck};
}
const pop=(p,left,m)=>{if(left<.7&&!m.held){m.held=true;loadPad(p,0,0,hill);}if(left<.08&&!m.let){m.let=true;release(p,hill);}};
const butter=way=>(p,left,m)=>{p.move=p.gas=0;if(left<.9&&!m.held){m.held=true;loadPad(p,0,0,hill);}if(m.held&&!m.let){if(left>.45)p.gas=way*.7;else{p.move=1;p.gas=way*.3;}}if(left<.08&&!m.let){m.let=true;release(p,hill);}if(p.surface==='air'&&p.left>.4)p.move=1;};
const drag=(p,left,m)=>{pop(p,left,m);if(p.surface==='air'&&p.airTime>.13&&!m.hand){m.hand=true;loadPad(p,0,0,hill);}if(m.hand&&p.held&&p.left<.36)release(p,hill);};

test('The snow over a knuckle is smooth, with a long way down behind the edge',()=>{
  for(const size in KNUCKLES)assert.ok(KNUCKLES[size].up>KNUCKLES[size].h*6,'an easy way up');
  for(const f of hill.features.filter(f=>f.kind==='knuckle')){
    let before=null;for(let s=f.s-6;s<f.s+f.end+6;s+=.25){const slope=(hill.height(s+.25,f.x)-hill.height(s,f.x))/.25;if(before!==null)assert.ok(Math.abs(slope-before)<.16,`${f.name} at ${s-f.s}: ${before} to ${slope}`);before=slope;}
    assert.ok(hill.height(f.s+f.lip,f.x)-hill.height(f.s+f.end,f.x)>4,f.name);
  }
});
test('Riding over with your hands off never throws you',()=>{
  for(const f of hill.features.filter(f=>f.kind==='knuckle'))for(const v of [7,12,16])for(const board of [false,true])assert.equal(over(f.name,{v,board}).p.stats.falls,0,`${f.name} at ${v}`);
});
test('A small pop floats low over the edge',()=>{
  for(const board of [false,true]){const r=over('Wide knuckle',{board},pop);assert.ok(r.air>.6&&r.air<1.6,String(r.air));assert.ok(r.high<LOW,String(r.high));assert.equal(r.p.stats.falls,0);assert.equal(r.huck.low,true);}
});
test('Butters off the nose and the tail turn slowly over the edge and count as one trick',()=>{
  for(const board of [false,true])for(const [way,name] of [[1,'Nose butter'],[-1,'Tail butter']]){const r=over('Wide knuckle',{board},butter(way));assert.match(r.huck.name,new RegExp(name+' \\d+°'));assert.ok(Math.abs(r.huck.turned)>=180);assert.equal(r.p.stats.falls,0);}
});
test('A nose left hanging scrapes the snow, a hand put down drags on it, and both score more than a plain float',()=>{
  const plain=over('Wide knuckle',{},pop).huck.score, nose=over('Wide knuckle',{},(p,left,m)=>{pop(p,left,m);p.gas=m.held&&(p.surface==='snow'?!m.let:p.left>.2)?.7:0;}), hand=over('Wide knuckle',{},drag), tripod=over('Wide knuckle',{board:true},drag);
  assert.ok(nose.skim>.8);assert.match(nose.huck.name,/Nose/);assert.ok(nose.huck.score>plain);
  assert.equal(hand.huck.name,'Hand drag');assert.equal(tripod.huck.name,'Tripod');assert.ok(hand.hands>.95);assert.ok(hand.huck.score>plain);
  for(const r of [nose,hand,tripod]){assert.equal(r.p.stats.falls,0);for(const k of ['trail','skim','hands'])assert.ok(Math.abs(r.p[k])<.05,`${k} is let go on the snow`);}
});
test('The left stick picks which hands go down',()=>{
  const reach=(move,gas)=>(p,left,m)=>{drag(p,left,m);const on=m.hand&&p.surface==='air'&&p.left>.34;p.move=on?move:0;p.gas=on?gas:0;};
  for(const [board,move,gas,name] of [[false,0,-.9,'Two-hand drag'],[false,0,.9,'Front hand drag'],[false,.9,0,'Hand drag'],[false,-.9,0,'Hand drag'],[true,.9,0,'One-hand drag'],[true,0,-.9,'Layback']]){
    const r=over('Wide knuckle',{board,v:13},reach(move,gas));assert.equal(r.huck.hand,name);assert.ok(r.hands>.95);assert.equal(r.p.stats.falls,0,name);if(move&&!board)assert.equal(Math.sign(r.p.handSide),Math.sign(move),'the hand you lean to');
  }
});
test('A turning butter leans off axis and is upright again to land',()=>{
  for(const way of [1,-1]){let most=0;const act=butter(way), r=over('Wide knuckle',{},(p,l,m)=>{act(p,l,m);most=Math.max(most,Math.abs(p.cork));});assert.ok(most>.4,String(most));assert.ok(Math.abs(r.p.cork)<.05);}
});
test('Computer riders huck the knuckles and ride away',()=>{
  let hucks=0,falls=0;const bag=[{},{spin:1},{spin:2},{grab:2}];
  for(let i=0;i<8;i++){const p=spawn(hill,20,0), mind={pace:12+i%3*3,bag,swing:i};p.level='intermediate';p.v=5;let last=null;for(let k=0;k<60*90&&!p.done;k++){pilot(p,hill,mind,dt);advance(p,hill,dt,i%2===1,i%2===0);if(p.lastHuck!==last){last=p.lastHuck;hucks++;}}falls+=p.stats.falls;assert.ok(p.done);}
  assert.ok(hucks>=16,String(hucks));assert.ok(falls<=2,String(falls));
});

// Presses an end on the way up, goes half way round on it if `turn`, then holds the stick `at` that way through the pop and `hold` seconds more.
const off=({end=1,turn=1,at=[0,1],hold=.2})=>(p,left,m)=>{p.move=p.gas=0;if(left<1.1&&!m.held){m.held=true;loadPad(p,0,0,hill);}
  if(p.surface==='snow'&&m.held&&!m.let){if(left>.62||!turn)p.gas=end*.75;else if(Math.abs(p.pivotTurn)<2.5){p.move=turn;p.gas=end*.3;}if(left<.16)[p.move,p.gas]=at;}
  if(left<.08&&!m.let){m.let=true;release(p,hill);}if(p.surface==='air'&&p.airTime<hold)[p.move,p.gas]=at;};
test('A loaded end pushed on through the pop throws you over it, and the stick says which way',()=>{
  const go=(o,board=false,v=15)=>{const r=over('The knuckle',{v,board},off(o));assert.equal(r.p.stats.falls,0,JSON.stringify(o));return r.huck.name;};
  assert.equal(go({}),'Nose butter 180° · Switch Front flip');
  assert.equal(go({hold:2}),'Nose butter 180° · Switch Double front flip');
  assert.match(go({at:[.71,.71],hold:.7}),/^Nose butter 180° · Switch Left (double )?misty/);
  assert.match(go({at:[-.71,.71],hold:.2}),/misty/);
  assert.equal(go({end:-1,at:[0,-1]}),'Tail butter 180° · Switch Backflip');
  assert.match(go({end:-1,at:[.71,-.71],hold:.2}),/rodeo/);
  assert.match(go({at:[.71,-.71],hold:.8}),/flatspin|cork|rodeo/);
  assert.match(go({turn:0},true),/Tamedog/);assert.match(go({end:-1,turn:0,at:[0,-1]},true),/Wildcat/);
  assert.equal(go({at:[0,.74]}),'Nose butter 180° · Switch Front flip','a held key is all the way');assert.doesNotMatch(go({at:[1,.74]}),/flip|misty/,'both keys keep turning');
  for(const at of [[0,.5],[0,0]])assert.doesNotMatch(go({at}),/flip|misty/,'an eased stick stays low');
});
test('Going over an end lands on your feet at every speed, on every knuckle',()=>{
  for(const f of hill.features.filter(f=>f.kind==='knuckle'))for(const v of [10,12,14,17])for(const board of [false,true])for(const end of [1,-1])for(const hold of [.1,2])assert.equal(over(f.name,{v,board},off({end,at:[0,end],hold})).p.stats.falls,0,`${f.name} at ${v}, end ${end}, held ${hold}`);
});
test('A big mound rolls over like a knuckle, and a small one is still just a bump',()=>{
  const ride=(h,r)=>{const c=makeCourse({...TRAIL.knuckle,features:[{kind:'mound',name:'Whale',s:150,x:0,h,r}]}),f=c.features[0],v=9,p=spawn(c,f.s+f.r-v*1.5,0),m={};Object.assign(p,{v,going:true,own:true,level:'intermediate',time:1});p.grade=c.pitch(p.s);p.vy=v*p.grade;let hands=0,down=0;
    for(let i=0;i<300&&down<20;i++){const left=(f.s+f.r*.85-p.s)/Math.max(1,p.v);p.move=p.gas=0;if(left<.7&&!m.held){m.held=true;loadPad(p,0,0,c);}if(left<.08&&!m.let){m.let=true;release(p,c);}
      if(p.surface==='air'&&p.airTime>.13&&!m.hand){m.hand=true;loadPad(p,0,0,c);}if(m.hand){p.gas=-.9;if(p.held&&p.left<.36)release(p,c);}
      advance(p,c,dt,true,false);if(p.surface==='air')hands=Math.max(hands,p.hands);else if(m.hand)down++;}
    assert.equal(p.stats.falls,0);return {hands,huck:p.lastHuck};};
  for(const [h,r] of [[2.3,8],[2.1,7.5]]){const a=ride(h,r);assert.ok(a.hands>.7);assert.equal(a.huck.name,'Layback');}
  assert.equal(ride(1.1,6).huck,null);
});
