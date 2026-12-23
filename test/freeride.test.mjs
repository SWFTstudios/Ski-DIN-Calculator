import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,release,neutral,animateRide,loadPad,nearby,entryName,doubleTap,trickName} from '../public/freeride.js';
import {makeRider,dial,grabInfo} from '../public/rider.js';
const rail=[{kind:'rail',x:0,s:0}];
function fly(p,park,turn=0){
  p.move=turn; release(p,park);
  assert.equal(p.surface,'air');
  for(let i=0;i<300 && p.surface==='air';i++)advance(p,park,1/120);
  assert.notEqual(p.surface,'air');
}
test('No autopilot, drive from rest, carve and brake to a stop',()=>{
  const p=spawn();advance(p,[],2);assert.equal(p.v,0);
  p.gas=1;advance(p,[],1);assert.ok(p.v>5);
  p.move=.5;advance(p,[],.5);assert.ok(p.x>0);
  p.gas=-1;advance(p,[],2);assert.equal(p.v,0);
  neutral(p);advance(p,[],1);assert.equal(p.v,0);
});
test('Every ramp position permits release and charge increases impulse',()=>{
  for(const s of [1,6,8,9.95,12,19,24]){
    const p=Object.assign(spawn(),{s,held:true});
    advance(p,[{s:0,x:0,kind:'jump'}],.7);release(p);
    assert.equal(p.surface,'air');assert.ok(p.vy>5);
    const vy=p.vy;release(p);assert.equal(p.vy,vy);
  }
});
test('Timed rail entry, swap and opposite 270 out score only on landing',()=>{
  for(const sign of [-1,1]){
    const p=Object.assign(spawn(),{s:7.3,v:7,y:.2,vy:1});
    fly(p,rail,.43*sign);assert.equal(p.surface,'rail');
    fly(p,rail,.98*sign);assert.equal(p.surface,'rail');
    assert.equal(p.points,0);p.move=0;
    while(p.s<15.9)advance(p,rail,.01);
    fly(p,rail,-sign);assert.equal(p.surface,'snow');
    assert.match(p.msg,/Blind swap · (Left|Right) Pretzel 270° off/);assert.ok(p.points>=540);
  }
});
test('Rail needs alignment and angle, boxes accept straight landings',()=>{
  for(const [box,x,turn,target] of [[false,0,0,'snow'],[false,1,.4,'snow'],[true,0,0,'box']]){
    const p=Object.assign(spawn(),{s:7.3,v:7,y:.2,vy:1,x});
    fly(p,[{...rail[0],box}],turn);assert.equal(p.surface,target);
  }
});
const air=(o={})=>Object.assign(spawn(),{surface:'air',y:3,vy:7,v:12,left:1},o);
const fall=(p,park=[])=>{for(let i=0;i<600&&p.surface==='air';i++)advance(p,park,1/120,p.board);return p;};
const push=(p,sector)=>loadPad(p,Math.sin(sector*Math.PI/4),Math.cos(sector*Math.PI/4));
test('Letting go keeps your speed, and a tuck adds more',()=>{
  const p=Object.assign(spawn(),{v:60/3.6});advance(p,[],8);
  assert.ok(p.v*3.6>58,'coasting at '+p.v*3.6);
  const slow=Object.assign(spawn(),{v:4});advance(slow,[],5);assert.ok(slow.v>10);
  p.gas=1;advance(p,[],10);assert.ok(p.v*3.6>72&&p.v*3.6<84);
});
test('Nothing the thumbs do on the snow turns into a flip at takeoff',()=>{
  for(const level of ['beginner','advanced'])for(const gas of [1,-.5])for(const weight of [0,1,-1]){
    const p=Object.assign(spawn(),{level,s:0,v:13,gas:Math.max(0,gas),move:.4});
    loadPad(p,0,weight);
    for(let i=0;i<400&&p.surface!=='air';i++){advance(p,[{s:0,x:0,kind:'jump',k:1.7}],1/120);p.x=0;if(p.s>15)p.gas=gas;if(p.s>16.5)release(p);}
    assert.equal(p.surface,'air');
    for(let i=0;i<300&&p.surface==='air';i++){advance(p,[{s:0,x:0,kind:'jump',k:1.7}],1/120);assert.ok(Math.abs(p.pitch)<.45);assert.ok(Math.abs(p.yaw-p.startYaw)<.6);}
    assert.doesNotMatch(p.msg,/flip|°|Off balance/);
  }
});
test('Re-centring the stick arms it, then up and down flip',()=>{
  for(const way of [1,-1]){
    const p=air({gas:way,flipReady:false,level:'beginner'});
    advance(p,[],.1);assert.equal(p.flip,0);
    p.gas=0;advance(p,[],.02);p.gas=way;fall(p);
    assert.match(p.msg,way<0?/^Backflip/:/^Front flip/);
  }
});
test('Diagonals go off axis and straight diagonals invert',()=>{
  for(const [move,gas,name] of [[.85,-.5,/^Left cork 360°|^Left cork 540°|^Left cork 720°/],[-.85,.5,/^Right bio/],[.55,-.83,/^Left rodeo/],[-.55,.83,/^Right misty/]]){
    const p=air({level:'beginner',vy:8});p.move=move;p.gas=gas;advance(p,[],.62);p.move=p.gas=0;fall(p);
    assert.match(p.msg,name);assert.doesNotMatch(p.msg,/Off balance/);
  }
  assert.equal(trickName(180,1,0,false),'Left misty 540°');
  assert.equal(trickName(-360,-2,0,false),'Right double cork 1080°');
  assert.equal(trickName(0,1,0,true),'Switch Backflip');
});
test('Every direction of the grab dial connects, and a second tap changes it',()=>{
  for(const board of [false,true])dial(board).ring.forEach(([one,two],i)=>{
    const p=air({board});push(p,i);assert.equal(p.grip,one);
    if(one!==two)assert.equal(doubleTap(p),grabInfo(board,two).name);
    advance(p,[],.3,board);assert.equal(p.grabbed,grabInfo(board,one).name);
    if(one===two)return;
    const q=air({board});push(q,i);advance(q,[],.13,board);release(q);advance(q,[],.1,board);
    push(q,i);advance(q,[],.35,board);assert.equal(q.grabbed,grabInfo(board,two).name);
  });
});
test('Grabs chain without lifting, while spinning',()=>{
  const p=air({level:'beginner',vy:8});p.move=1;push(p,7);advance(p,[],.4);
  push(p,4);advance(p,[],.4);p.move=0;fall(p);
  assert.match(p.msg,/^Left (360|540|720)° · Mute to Blunt/);
  assert.ok(p.points>360+2*(110+170)-1);
});
test('Resting on the pad in the air is a spread eagle, and landing with it does not pop',()=>{
  const p=air({level:'beginner'});loadPad(p,0,0);advance(p,[],.4);
  assert.equal(p.grabbed,'Spread eagle');fall(p);
  assert.equal(p.surface,'snow');loadPad(p,0,0);advance(p,[],.3);assert.equal(p.charge,0);
  release(p);assert.equal(p.surface,'snow');
  loadPad(p,0,0);advance(p,[],.3);release(p);assert.equal(p.surface,'air');
});
test('Holding pop over the lip still pops, then the same thumb grabs',()=>{
  const jump=[{s:0,x:0,kind:'jump',k:1.7}],go=held=>{const p=Object.assign(spawn(),{level:'beginner',s:0,v:13});if(held)loadPad(p,0,0,jump);
    for(let i=0;i<400&&p.surface!=='air';i++)advance(p,jump,1/120);return p;};
  const p=go(true),q=go(false);assert.ok(p.vy>q.vy+4);
  advance(p,jump,.3);assert.equal(p.grabbed,'');
  loadPad(p,0,1,jump);advance(p,jump,.3);assert.equal(p.grabbed,'Nose');
  fall(p,jump);assert.match(p.msg,/Nose/);
});
test('Pulling back for a backflip does not brake the landing',()=>{
  const p=air({level:'beginner',gas:-1});fall(p);const v=p.v;
  advance(p,[],.4);assert.ok(p.v>=v-.2);
  p.gas=0;advance(p,[],.05);p.gas=-1;advance(p,[],.4);assert.ok(p.v<v-3);
});
test('Assisted riders come upright from any input they hold to the ground',()=>{
  let bad=0,n=0;const where=[];
  for(const level of ['beginner','intermediate'])for(let a=0;a<32;a++)for(const vy of [3,4,5,6,7,8,9,10,11,12]){
    const p=air({level,y:2,vy,move:Math.cos(a*Math.PI/16),gas:Math.sin(a*Math.PI/16)});fall(p);
    n++;if(/Off balance/.test(p.msg)){bad++;where.push([level,a,vy].join());}
  }
  assert.equal(bad,0,bad+' of '+n+' crashed: '+where);
});
test('Rider poses stay finite through skate, pole pushes and tuck',()=>{
  for(const poles of [false,true]){
    const r=makeRider({sport:'ski',poles}),p=Object.assign(spawn(),{gas:1});
    for(let i=0;i<60;i++){
      advance(p,[],.05,false,poles);animateRide(p,r);r.root.updateMatrixWorld();
      r.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
    r.dispose();
  }
});
test('Spin with the left pad for a 360, centre to slow before landing',()=>{
  for (const sign of [-1,1]){
    const p=Object.assign(spawn(),{held:true});
    advance(p,[],.75);release(p);
    p.move=sign;advance(p,[],.57);p.move=0;advance(p,[],.3);
    assert.equal(p.surface,'snow');assert.ok(Math.abs(p.yaw-sign*2*Math.PI)<.01);
    assert.equal(p.points,360);
  }
});
test('Assisted entries work from either side throughout the cue at different speeds',()=>{
  for(const v of [4,7,10,14,18])for(const side of [-1,1])for(const charge of [0,1]){
    let count=0;
    for(let s=0;s<17;s+=.25){
      const p=Object.assign(spawn(),{level:'beginner',s,v,x:-side*1.08,charge});
      if(!nearby(p,rail))continue;
      count++;release(p,rail);
      for(let i=0;i<120&&p.surface==='air';i++){
        advance(p,rail,1/120);
        if(p.y<.5 && p.vy>0)assert.equal(p.x,-side*1.08);
      }
      assert.equal(p.surface,'rail',JSON.stringify({v,side,charge,s}));
      assert.equal(p.msg,'Railslide');
    }
    assert.ok(count>0);
  }
});
test('Approach decides face, steering decides which end crosses',()=>{
  for(const side of [1,-1])for(const move of [0,1,-1])for(const board of [true,false]){
    const p=Object.assign(spawn(),{level:'beginner',s:10,v:7,x:-side*1.08,board,goofy:true});
    release(p,rail);p.move=move;
    for(let i=0;i<120&&p.surface==='air';i++)advance(p,rail,1/120,board);
    const face=board?(side===1?'Frontside ':'Backside '):'';
    assert.equal(p.msg,face+(move===-side?'Lipslide':board?(move?'Boardslide':'50-50'):'Railslide'));
  }
  assert.equal(entryName(true,false,-1,-90),'Frontside Boardslide');
  assert.equal(entryName(true,true,-1,90,true),'Switch Frontside Lipslide');
});
test('Intermediate guides close approaches only, advanced leaves trajectory manual',()=>{
  for(const [level,x,expected] of [['intermediate',1.08,true],['intermediate',1.6,false],['advanced',1.08,false]]){
    const p=Object.assign(spawn(),{level,x,s:10,v:7,move:-.45});
    release(p,rail);assert.equal(p.approach.assisted,expected);
    advance(p,rail,.45);assert.equal(!!p.rail,expected);
  }
});
test('Swipe launches once and a quick lift still registers the grab',()=>{
  for(const board of [true,false])for(const x of [-1,1]){
    const p=Object.assign(spawn(),{board});loadPad(p,0,0);advance(p,[],.5,board);
    loadPad(p,x,0);assert.equal(p.surface,'air');release(p);
    advance(p,[],.16,board);
    assert.equal(p.grabbed,board?(x<0?'Melon':'Indy'):(x<0?'Japan':'Safety'));
    advance(p,[],.8,board);assert.equal(p.surface,'snow');assert.equal(p.buffer<=0,true);
  }
});
test('Assisted entries still catch at top speed on the long rails',()=>{
  const long=[{kind:'rail',x:0,s:0,long:9}];
  for(const v of [18,21,24])for(const side of [-1,1]){
    let count=0;
    for(let s=-4;s<17;s+=.25){
      const p=Object.assign(spawn(),{level:'beginner',s,v,x:-side*1.08,charge:.5});
      if(!nearby(p,long))continue;
      count++;release(p,long);fall(p,long);assert.equal(p.surface,'rail',JSON.stringify({v,side,s}));
    }
    assert.ok(count>0);
  }
});
test('A steering input on snow cannot drive through a rail',()=>{
  const p=Object.assign(spawn(),{s:10,v:7,move:1,x:-1});
  advance(p,rail,.5);assert.ok(p.x<=-.27);
});
