import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,release,neutral,animateRide,loadPad,nearby,entryName,doubleTap,trickName,pilot,pop} from '../public/freeride.js';
import {makeCourse,plainSlope,MOUNTAIN} from '../public/course.js';
import {makeRider,dial,grabInfo} from '../public/rider.js';
const hill=plainSlope(10), level='beginner';
const RAIL={kind:'rail',name:'Rail',s:100,x:0,path:[[0,.5],[18,.5]]}, BOX={...RAIL,name:'Box',w:.6,box:true}, rail=plainSlope(9,[RAIL]), box=plainSlope(9,[BOX]);
const TABLE={kind:'jump',name:'Table',s:100,x:0,h:1.6,angle:20,table:9,land:27,width:5.2,step:9}, park=plainSlope(9,[TABLE]);
const ride=(course,o={})=>{const p=Object.assign(spawn(course,o.s||0,o.x||0),{going:true,level},o);p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
const fall=(p,c=hill)=>{for(let i=0;i<900&&p.surface==='air';i++)advance(p,c,1/120,p.board);return p;};
const air=(o={})=>{const p=ride(hill,{s:50,v:12,...o});p.y+=o.up||2;Object.assign(p,{surface:'air',vy:3.5,left:1,startYaw:0,popped:true},o);return p;};
const push=(p,sector)=>loadPad(p,Math.sin(sector*Math.PI/4),Math.cos(sector*Math.PI/4),hill);
const until=(p,c,f,n=2400)=>{for(let i=0;i<n&&!f(p);i++)advance(p,c,1/120,p.board);return p;};

test('You wait at the top until you push, then gravity does the work, and braking stops you',()=>{
  const p=spawn(hill);advance(p,hill,2);assert.equal(p.v,0);
  p.gas=1;advance(p,hill,1);p.gas=0;const v=p.v;assert.ok(v>1.5);advance(p,hill,4);assert.ok(p.v>v+3);
  p.move=.5;advance(p,hill,.6);assert.ok(p.x>0);
  p.move=0;p.gas=-1;advance(p,hill,6);assert.ok(p.v<.5,'still moving at '+p.v);
});
test('Gravity, drag and friction give real speeds: standing tall settles, a tuck is faster, steeper is faster',()=>{
  const top=(deg,gas)=>{const c=plainSlope(deg,[],4000),p=ride(c,{v:10,gas});advance(p,c,60);return p.v*3.6;};
  const tall=top(10,0),tuck=top(10,1),steep=top(15,0);
  assert.ok(tall>60&&tall<95,'upright '+tall);assert.ok(tuck>tall+12,'tuck '+tuck);assert.ok(steep>tall+15,'steep '+steep);
  // Terminal speed from the equation of motion: m g (sin a - mu cos a) = 1/2 rho CdA v^2
  const a=10*Math.PI/180,want=Math.sqrt(2*84*9.81*(Math.sin(a)-.045*Math.cos(a))/.6)*3.6;assert.ok(Math.abs(tall-want)<4,tall+' vs '+want);
});
test('A flight follows a real parabola',()=>{
  const p=air({up:6,vy:4}),y=p.y;advance(p,hill,.5);
  assert.ok(Math.abs(p.y-(y+4*.5-9.81*.125))<.12);
});
test('Turns are limited by how far a body can lean',()=>{
  const p=ride(hill,{v:22,move:1});let most=0;for(let i=0;i<120;i++){advance(p,hill,1/60);most=Math.max(most,Math.abs(p.v*p.rate/9.81));}
  assert.ok(most<1.5&&most>.6,'side load '+most);
});
test('One touch pops anywhere, straight away, and a tuck pops higher',()=>{
  const go=gas=>{const p=ride(hill,{s:20,v:9,gas});advance(p,hill,.6);loadPad(p,0,0,hill);release(p,hill);assert.equal(p.surface,'air');fall(p);return p.airTime;};
  const tall=go(0),tucked=go(1);assert.ok(tall>.3,tall);assert.ok(tucked>tall+.12,tucked+' vs '+tall);
});
test('The lip rewards timing: right on it beats early, early beats asleep',()=>{
  const go=gap=>{const p=ride(park,{s:60,v:13.5}),f=park.features[0];until(p,park,p=>p.surface==='air'||f.s+f.lip-p.s<gap*p.v);if(gap&&p.surface==='snow')loadPad(p,0,0,park);release(p,park);until(p,park,p=>p.surface==='air');const msg=p.msg;until(p,park,p=>p.surface!=='air');assert.doesNotMatch(p.msg,/Off balance|flat/);return [p.airTime,msg];};
  const [perfect,msg]=go(.08),[good]=go(.2),[none]=go(0);
  assert.equal(msg,'Perfect pop');assert.ok(perfect>good&&good>none-.2,[perfect,good,none].join());assert.ok(perfect>none+.12);assert.ok(perfect>1&&perfect<2.3);
});
test('The pop cue counts down to the lip',()=>{
  const p=ride(park,{s:93,v:13});advance(p,park,1/60);const a=p.lipIn;assert.ok(a>.5);advance(p,park,.3);assert.ok(Math.abs(a-.3-p.lipIn)<.12);
});
test('Every table on the mountain can be cleared and landed at normal speed',()=>{
  const c=makeCourse(MOUNTAIN);
  for(const f of c.features.filter(f=>f.kind==='jump'))for(const popped of [true,false]){
    const p=ride(c,{s:f.s-19,x:f.x,v:{S:13,M:14.5,L:17.5}[f.size]||13.5});
    until(p,c,p=>p.surface==='air'||(popped&&f.s+f.lip-p.s<.09*p.v));if(popped)pop(p,c);until(p,c,p=>p.surface==='air');until(p,c,p=>p.surface!=='air');
    assert.equal(p.surface,'snow');assert.equal(p.stats.falls,0,f.name);assert.ok(p.airTime>.6&&p.airTime<2.6,f.name+' '+p.airTime);
  }
});
test('Robot riders reach the bottom, use the park, and rarely fall',()=>{
  const c=makeCourse(MOUNTAIN);let falls=0,rails=0,tricks=0;
  for(let i=0;i<6;i++){
    const p=ride(c,{s:8,x:i-3,v:3}),mind={pace:13+i%3,swing:i,bag:[{},{spin:1},{grab:i%8}]};
    for(let n=0;n<60*220&&!p.done;n++){pilot(p,c,mind,1/60);advance(p,c,1/60);assert.ok(Number.isFinite(p.s+p.x+p.y+p.v+p.yaw));}
    assert.ok(p.done,'rider '+i+' stopped at '+p.s);falls+=p.stats.falls;rails+=p.stats.rails;tricks+=p.stats.tricks;
  }
  assert.ok(falls<=6,'falls '+falls);assert.ok(rails>=3,'rails '+rails);assert.ok(tricks>=6,'tricks '+tricks);
});
test('Nothing the thumbs do on the snow turns into a flip or spin at takeoff',()=>{
  for(const gas of [1,-.4,0])for(const move of [.4,-.4]){
    const p=ride(park,{s:80,v:14,gas:Math.max(0,gas)});until(p,park,p=>p.s>98);p.move=move;p.gas=gas;until(p,park,p=>p.surface==='air');
    for(let i=0;i<400&&p.surface==='air';i++){advance(p,park,1/120);assert.ok(Math.abs(p.pitch)<.45);assert.ok(Math.abs(p.yaw-p.startYaw)<.7);}
    assert.doesNotMatch(p.msg,/flip|°|Off balance/);
  }
});
test('Re-centring the stick arms it, then up and down flip',()=>{
  for(const way of [1,-1]){
    const p=air({up:4,vy:7,gas:way,flipReady:false});
    advance(p,hill,.1);assert.equal(p.flip,0);
    p.gas=0;advance(p,hill,.02);p.gas=way;fall(p);
    assert.match(p.msg,way<0?/^(Double b|B)ackflip/i:/^(Double f|F)ront flip/i);
  }
});
test('Diagonals go off axis and steep diagonals invert',()=>{
  for(const [move,gas,name] of [[.85,-.5,/^Left cork/],[-.85,.5,/^Right bio/],[.55,-.83,/^Left (rodeo|flatspin)/],[-.55,.83,/^Right misty/]]){
    const p=air({up:4,vy:7});p.move=move;p.gas=gas;advance(p,hill,.62);p.move=p.gas=0;fall(p);
    assert.match(p.msg,name);assert.doesNotMatch(p.msg,/Off balance/);
  }
  assert.equal(trickName(180,1,0,false),'Left misty 540°');
  assert.equal(trickName(-360,-2,0,false),'Right double cork 1080°');
  assert.equal(trickName(0,1,0,true),'Switch Backflip');
});
test('Every direction of the grab dial connects, and a second tap changes it',()=>{
  for(const board of [false,true])dial(board).ring.forEach(([one,two],i)=>{
    const p=air({up:6,board});push(p,i);assert.equal(p.grip,one);
    if(one!==two)assert.equal(doubleTap(p),grabInfo(board,two).name);
    advance(p,hill,.3,board);assert.equal(p.grabbed,grabInfo(board,one).name);
    if(one===two)return;
    const q=air({up:6,board});push(q,i);advance(q,hill,.13,board);release(q);advance(q,hill,.1,board);
    push(q,i);advance(q,hill,.35,board);assert.equal(q.grabbed,grabInfo(board,two).name);
  });
});
test('The thumb that popped slides straight into a grab, and grabs chain without lifting',()=>{
  const p=ride(park,{s:60,v:14.5});until(p,park,p=>p.lipIn!==null&&p.lipIn<.09);loadPad(p,0,0,park);until(p,park,p=>p.surface==='air',40);assert.equal(p.surface,'air');
  advance(p,park,.25);assert.equal(p.grabbed,'');push(p,7);advance(p,park,.35);push(p,4);advance(p,park,.35);until(p,park,p=>p.surface!=='air');
  assert.match(p.msg,/^(Tweaked )?Mute to (Tweaked )?Blunt/);
});
test('Resting on the pad in the air is a spread eagle, and landing with it does not pop',()=>{
  const p=air();loadPad(p,0,0,hill);advance(p,hill,.4);
  assert.equal(p.grabbed,'Spread eagle');fall(p);
  assert.equal(p.surface,'snow');loadPad(p,0,0,hill);advance(p,hill,.2);assert.equal(p.surface,'snow');
  release(p,hill);loadPad(p,0,0,hill);release(p,hill);assert.equal(p.surface,'air');
});
test('Pulling back for a backflip does not brake the landing',()=>{
  const p=air({up:4,vy:7,gas:-1});fall(p);const v=p.v;
  advance(p,hill,.4);assert.ok(p.v>=v-.4);
  p.gas=0;advance(p,hill,.05);p.gas=-1;advance(p,hill,.6);assert.ok(p.v<v-1.5);
});
test('Assisted riders come upright from any input they hold to the ground',()=>{
  let bad=0,n=0;const where=[];
  for(const level of ['beginner','intermediate'])for(let a=0;a<32;a+=2)for(const vy of [2,4,6,8]){
    const p=air({level,vy,move:Math.cos(a*Math.PI/16),gas:Math.sin(a*Math.PI/16)});fall(p);
    n++;if(/Off balance/.test(p.msg)){bad++;where.push([level,a,vy].join());}
  }
  assert.equal(bad,0,bad+' of '+n+' crashed: '+where);
});
test('Assisted entries catch from either side, throughout the cue, at every speed, on rails and boxes',()=>{
  for(const c of [rail,box])for(const v of [6,9,12,16,20])for(const side of [-1,1]){
    let count=0;
    for(let s=88;s<112;s+=1.5){
      const p=ride(c,{s,v,x:-side*.95});if(!nearby(p,c))continue;
      count++;loadPad(p,0,0,c);release(p,c);fall(p,c);
      assert.ok(p.rail,JSON.stringify({v,side,s,box:c===box,msg:p.msg}));
    }
    assert.ok(count>0,'no cue at '+v);
  }
});
test('Riding straight up the lip without a pop still gets you on a box',()=>{
  const wide=makeCourse(MOUNTAIN),f=wide.features.find(f=>f.name==='Wide box');
  for(const v of [10,13,16]){const p=ride(wide,{s:f.s-16,x:f.x,v});until(p,wide,p=>p.rail||p.s>f.s+14);assert.ok(p.rail,'missed at '+v);}
});
test('On a rail you tip over unless you balance, and balancing keeps you on',()=>{
  const c=plainSlope(9,[{...RAIL,path:[[0,.5],[60,.5]]}]);
  const go=(lv,steer)=>{const p=ride(c,{s:103.5,v:9});loadPad(p,0,0,c);release(p,c);fall(p,c);p.level=lv;assert.ok(p.rail);p.tip=.2;until(p,c,p=>{p.move=steer(p);return !p.rail;},1800);return p;};
  assert.match(go('advanced',()=>0).msg,/Slipped off/);
  assert.equal(go('advanced',p=>Math.max(-1,Math.min(1,-p.tip*1.6-p.tipV*.5))).stats.falls,0);
  assert.equal(go('beginner',p=>Math.max(-1,Math.min(1,-p.tip*1.6-p.tipV*.5))).stats.falls,0);
});
test('Approach decides face, steering decides which end crosses',()=>{
  for(const side of [1,-1])for(const move of [0,1,-1])for(const board of [true,false]){
    const p=ride(rail,{s:103.5,v:9,x:-side*.95,board,goofy:true});
    loadPad(p,0,0,rail);release(p,rail);p.move=move;fall(p,rail);
    const face=board?(side===1?'Frontside ':'Backside '):'';
    assert.equal(p.msg,face+(move===-side?'Lipslide':board?(move?'Boardslide':'50-50'):'Railslide'));
  }
  assert.equal(entryName(true,false,-1,-90),'Frontside Boardslide');
  assert.equal(entryName(true,true,-1,90,true),'Switch Frontside Lipslide');
});
test('A rider can never drive through the side of a rail or freeze beside it',()=>{
  const p=ride(rail,{s:109,v:7,move:1,x:-1.1});advance(p,rail,.5);assert.ok(p.x<=-.2);
  p.move=0;const s=p.s;advance(p,rail,4);assert.ok(p.s>s+12,'moved '+(p.s-s));
});
test('Rider poses stay finite through skating, tucks, turns, air, rails and falls',()=>{
  const c=makeCourse(MOUNTAIN);
  for(const sport of ['ski','board']){
    const r=makeRider({sport,poles:sport==='ski'}),p=ride(c,{s:140,v:0,x:5.6,gas:1,board:sport==='board'});
    for(let i=0;i<300;i++){
      p.move=p.rail?-p.tip:.4*Math.sin(i/9)*(p.s<150);if(i%50===30)loadPad(p,0,1,c);if(i%50===45)release(p,c);
      advance(p,c,.05,sport==='board',true);animateRide(p,r,c);r.root.updateMatrixWorld();
      r.root.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
    }
    r.dispose();
  }
});
test('Letting go of both pads clears every input',()=>{const p=spawn(hill);Object.assign(p,{move:1,gas:1,held:true});neutral(p);assert.deepEqual([p.move,p.gas,p.held],[0,0,false]);});
test('No joint snaps through a run-up, a spinning jump and the landing, and the arms move like a person’s',()=>{
  const c=makeCourse(MOUNTAIN),k=c.features.find(f=>f.kind==='jump');
  for(const sport of ['ski','board']){
    const board=sport==='board',r=makeRider({sport,cm:178,kg:74}),p=spawn(c,k.s-42,k.x);Object.assign(p,{v:14,going:true,level:'beginner',board,vy:14*c.pitch(k.s-42)});
    let was,flown=0,rise=0,before=0,twist=0;
    for(let i=0;i<420;i++){
      if(!flown&&p.surface==='snow'&&p.s>k.s+k.lip-1)pop(p,c);
      p.move=p.surface==='air'&&p.left>.4?1:0;advance(p,c,1/60,board,false);animateRide(p,r,c);r.root.updateMatrixWorld(true);r.cloth(1/60);
      const j=r.joints(),now=[...j.hands,...j.elbows,...j.shoulders,...j.knees,j.neck,j.hip].map(v=>v.clone());
      if(p.surface==='air'){flown++;if(flown<14)rise=Math.max(rise,now[0].y);twist=Math.max(twist,r.touch.body.shoulders);}else if(!flown)before=now[0].y;
      if(was&&i>5)now.forEach((v,n)=>{const speed=v.distanceTo(was[n])*60;assert.ok(speed<9,`${sport} joint ${n} moves at ${speed.toFixed(1)} m/s in frame ${i}`);});
      was=now;
    }
    assert.ok(flown>30);assert.ok(rise>before+.12,'the arms swing up through the pop');assert.ok(twist>12,'the shoulders lead the spin');r.dispose();
  }
});
test('Clipping the side of a jump never throws you higher than riding over the lip does',()=>{
  const c=plainSlope(12,[{...TABLE,h:2.4,angle:22}]),f=c.features[0];
  const high=(x,from,turn,v)=>{const p=ride(c,{s:f.s+from,x,v,turn,time:1,level:'advanced'});let most=0,up=0;for(let i=0;i<500&&p.s<f.s+f.end;i++){advance(p,c,1/120);if(p.surface==='air'){up=Math.max(up,p.vy);most=Math.max(most,p.y-c.height(p.s,p.x));}}return {most,up};};
  const over=high(0,-15,0,21);assert.ok(over.up>2);
  for(const turn of [.2,.5,1])for(const from of [-4,3,8,14])for(const off of [-5,-2])for(const v of [14,21]){const {most,up}=high(-f.width/2+off,from,turn,v);
    assert.ok(up<over.up+1&&most<over.most+2.5,`${most.toFixed(1)} m high, ${up.toFixed(1)} m/s up, from ${from},${off} at ${turn}`);}
});
test('Lips are cut steeper where the landing has room, and the jump stays where it was',()=>{
  const c=plainSlope(14,[TABLE]),g=plainSlope(14,[{...TABLE,kick:0}]),slow=makeCourse({grade:[[-60,1],[80,4],[98,9],[400,9]],width:[[0,60]],length:400,features:[TABLE]});
  assert.equal(c.features[0].lip,g.features[0].lip);assert.equal(c.features[0].end,g.features[0].end);assert.ok(slow.features[0].kick>c.features[0].kick);
  const f=slow.features[0],k=slow.height(f.s+f.lip,0)-slow.base(f.s+f.lip);assert.ok(Math.abs(k-TABLE.h)<.01,'as high as drawn '+k);
});
test('Skis and boards bend to the ramp instead of cutting into it',()=>{
  const c=plainSlope(9,[TABLE]),f=c.features[0];
  for(const sport of ['ski','board']){
    const board=sport==='board',r=makeRider({sport}),p=ride(c,{s:f.s-9,v:16,time:1,level:'advanced',board}),planks=[];let seen=0;
    r.root.traverse(o=>{if(o.isMesh&&!o.isSkinnedMesh){o.geometry.computeBoundingBox();const {min,max}=o.geometry.boundingBox;if(max.z-min.z>1.3&&max.y-min.y<.3)planks.push(o);}});assert.equal(planks.length,board?1:2);
    for(;;){advance(p,c,1/120,board);if(p.surface!=='snow')break;animateRide(p,r,c);r.root.updateMatrixWorld(true);if(p.s<f.s+f.late+1)continue;seen++;
      const v=r.root.position.clone();for(const o of planks){const at=o.geometry.attributes.position;for(let i=0;i<at.count;i++){v.fromBufferAttribute(at,i).applyMatrix4(o.matrixWorld);if(v.z<f.s+f.lip-.02)assert.ok(v.y>c.height(v.z,v.x)-.012,`${sport} ${((c.height(v.z,v.x)-v.y)*100).toFixed(1)} cm deep`);}}}
    assert.ok(seen>20);r.dispose();
  }
});
