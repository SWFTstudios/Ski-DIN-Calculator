import test from 'node:test';
import assert from 'node:assert/strict';
import {trickName,spawn,advance,loadPad,release,gesture} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import lib from '../public/keys.js';
const JUMP={kind:'jump',name:'Big',s:120,x:0,h:3.2,angle:28,table:14,land:34,width:7,step:14};
const park=plainSlope(12,[JUMP]), rad=Math.PI/180;
const start=(c,o={})=>{const p=Object.assign(spawn(c,o.s||60,0),{going:true,level:'intermediate',v:15},o);p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
const step=(p,c,n=1)=>{for(let i=0;i<n;i++)advance(p,c,1/60,p.board);};
const until=(p,c,f,n=900)=>{let i=0;for(;i<n&&!f();i++)step(p,c);assert.ok(f(),JSON.stringify([p.s,p.surface,p.msg,p.pitch]));};
// Angles go round the stick from forward (0) over the left of the rider (90) to back (180).
const aim=(p,a)=>{p.move=Math.sin(a*rad);p.gas=Math.cos(a*rad);};
// Hold pop up to the jump, do `stick(p,time to the lip)` on the way, let go right at the lip.
function hit(o,stick,air=()=>{},seen=()=>{}){
  const p=start(park,o);until(p,park,()=>p.lipIn!==null&&p.lipIn<.5);loadPad(p,0,0,park);
  for(let i=0;i<90&&p.surface==='snow';i++){stick(p,p.lipIn??0);if(p.popNow&&p.held)release(p,park);step(p,park);}
  assert.equal(p.surface,'air');until(p,park,()=>{if(p.surface==='air'){air(p,p.airTime);seen(p);}return p.surface!=='air';});return p;
}
test('A stick already held back or forward at the pop goes straight into the flip',()=>{
  for(const level of ['beginner','intermediate','advanced'])for(const board of [false,true])for(const way of [-1,1]){
    let early=0;
    const p=hit({level,board},(p)=>{p.gas=way;},(p,t)=>{if(t<=.2)early=p.pitch;p.gas=Math.abs(p.pitch)<3?way:0;if(level==='advanced'&&Math.abs(p.pitch)>=5&&Math.abs(p.flip)>1)p.gas=-way*.5;});
    assert.ok(early*way>1,'turning within a fifth of a second '+early);
    if(level!=='advanced')assert.match(p.msg,way<0?board?/Wildcat/:/ackflip/:board?/Tamedog/:/ront flip/);
  }
});
test('Tucked before pressing pop stays a tuck, and rolling off a jump on the brake is not a backflip',()=>{
  const p=start(park,{gas:1});let most=0;until(p,park,()=>p.lipIn!==null&&p.lipIn<.5);loadPad(p,0,0,park);
  until(p,park,()=>{if(p.popNow&&p.held)release(p,park);return p.surface==='air';});
  until(p,park,()=>{most=Math.max(most,Math.abs(p.pitch));return p.surface!=='air';});assert.ok(most<.1);assert.equal(p.way,0);
  const q=start(park,{v:16});until(q,park,()=>q.s>JUMP.s+2);q.gas=-.4;until(q,park,()=>q.surface==='air');most=0;
  until(q,park,()=>{most=Math.max(most,Math.abs(q.pitch));return q.surface!=='air';});assert.ok(most<.1);
});
test('On the flat there is no time for a flip, so nothing happens',()=>{
  const flat=plainSlope(6), p=start(flat,{v:9});loadPad(p,0,0,flat);p.gas=-1;step(p,flat,24);release(p,flat);let most=0;
  until(p,flat,()=>{most=Math.max(most,Math.abs(p.pitch));return p.surface==='snow';});assert.ok(most<.6);assert.equal(p.stats.falls,0);
});
test('Simple controls never start any of it',()=>{
  let most=0;hit({plain:true},p=>{p.gas=-1;},()=>{},p=>{most=Math.max(most,Math.abs(p.pitch));});assert.ok(most<.1);
});
const roll=(from,to,at=.2,time=.16)=>(p,t)=>aim(p,from+(to-from)*Math.max(0,Math.min(1,(at-t)/time)));
test('Stick moves: J turns and hooks each give their own trick, both ways and on both kits',()=>{
  for(const level of ['beginner','intermediate'])for(const board of [false,true])for(const side of [1,-1])for(const [from,to,name] of [[180,90,/cork \d+°/],[0,90,/misty \d+°/],[90,180,/flatspin \d+°/],[90,0,/underflip \d+°/]]){
    const [a,b]=side>0?[from,to]:[360-from,360-to];
    const p=hit({board,level},roll(a,b),(p,t)=>{if(p.left<.5||t>.55)p.move=p.gas=0;});
    assert.match(p.msg,name,[board,side,from,to]+'');assert.match(p.msg,side>0?/Left/:/Right/);assert.equal(p.stats.falls,0);
  }
});
test('The same moves work just after the pop',()=>{
  const p=hit({},()=>{},(p,t)=>{if(t<.3)aim(p,180-90*Math.min(1,t/.15));else if(p.left<.45)p.move=p.gas=0;});assert.match(p.msg,/Left cork/);
});
test('All the way round is a double, but only where there is air for it',()=>{
  const p=hit({},roll(180,-150,.42,.38),(p,t)=>{if(t>.7)p.move=p.gas=0;});
  assert.match(p.msg,/Left double cork \d+°/);
  const flat=start(plainSlope(6),{v:9});flat.trace={start:Math.PI,last:0,sweep:-5,age:0,still:0,out:0};flat.low=true;loadPad(flat,0,0,plainSlope(6));release(flat,plainSlope(6));step(flat,plainSlope(6),3);assert.equal(flat.style,null);
  assert.equal(gesture({start:Math.PI,last:0,sweep:-5}).kind,'double');assert.equal(gesture({start:Math.PI,last:0,sweep:.7}),null);
});
const land=(o,lean,hold=lean)=>{const c=o.c||plainSlope(5),p=start(c,{v:9,level:'advanced',...o});p.y+=2.2;Object.assign(p,{surface:'air',vy:1,left:1,popped:true,startYaw:0});
  until(p,c,()=>{if(p.left<.3)p.gas=lean;return p.surface==='snow';});p.gas=hold;return [p,c];};
test('Leaning a little as you land carries on into a press without pop, and centring ends it',()=>{
  for(const level of ['beginner','advanced'])for(const way of [-1,1])for(const board of [false,true]){
    const [p,c]=land({board,level},.62*way);assert.equal(p.stats.falls,0);step(p,c,120);
    assert.ok(p.press*way>.6);assert.ok(Math.abs(p.balance)<.4,p.balance);assert.ok(p.v>7);
    p.gas=0;step(p,c,40);assert.ok(Math.abs(p.press)<.1);assert.equal(p.way,0);assert.match(p.msg,/butter|Nose|Tail/);
  }
});
test('Right back on the stick at landing is still a brake',()=>{
  for(const level of ['beginner','intermediate']){const [p,c]=land({level},-1);assert.equal(p.stats.falls,0);step(p,c,60);assert.equal(p.way,0);assert.ok(p.brake>.3);}
  const [p]=land({level:'advanced'},-1);assert.equal(p.stats.falls,1,'without help it starts a flip you have no room for');assert.ok(p.tumble);
});
test('Holding a press: forgiving on the flat, and steep snow puts you down if you lean too far',()=>{
  const hold=(deg,out,o={})=>{const c=plainSlope(deg),p=start(c,{v:9,level:'advanced',...o});loadPad(p,0,0,c);let t=0;p.gas=-out;for(;t<240&&!p.stats.falls;t++){p.gas=typeof out==='function'?-out(p):-out;step(p,c);}return [t/60,p];};
  assert.equal(hold(3,1)[0],4);
  const [t,p]=hold(18,1);assert.ok(t>.9&&t<3.2,t);assert.match(p.msg,/Tail dug in/);assert.ok(p.down>0);
  assert.equal(hold(18,p=>Math.max(.3,Math.min(1,.62-p.balance*.6)))[0],4); // someone watching the bar can hold it
  assert.equal(hold(18,1,{plain:true})[0],4);
  assert.ok(hold(18,1,{level:'beginner'})[0]<3.2); // the level is help on rails, not a simpler press
});
test('The pop gauge fills while you hold, empties when you let go, and knows the moment',()=>{
  const p=start(park);assert.equal(p.charge,0);loadPad(p,0,0,park);step(p,park,40);assert.ok(p.charge>.9);
  until(p,park,()=>p.popNow);assert.ok(p.lipIn<.13);release(p,park);until(p,park,()=>p.surface==='air');assert.equal(p.msg,'Perfect pop');step(p,park);assert.equal(p.charge,0);assert.ok(!p.popNow);
});
test('On a keyboard a held key finds the sweet spot, and S then A as you pop is a cork',()=>{
  const c=plainSlope(5),p=start(c,{v:9,level:'advanced'}),k=lib.makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,c,t),release:()=>release(p,c),look(){}});
  const go=n=>{for(let i=0;i<n;i++){k.step(1/60,p);step(p,c);}};k.press('Space');go(5);k.press('KeyS');go(200);assert.equal(p.stats.falls,0);assert.ok(p.press<-.7);assert.ok(Math.abs(p.balance)<.35);
  const q=start(park),h=lib.makeKeys({drive:(x,y)=>{q.move=x;q.gas=y;},load:(x,y,t)=>loadPad(q,x,y,park,t),release:()=>release(q,park),look(){}});
  h.press('Space');let n=0;for(let i=0;i<900&&!(q.stats.tricks||q.stats.falls);i++){
    if(q.lipIn!==null&&q.lipIn<.3&&n===0){h.press('KeyS');n=1;}if(q.lipIn!==null&&q.lipIn<.14&&n===1){h.press('KeyA');n=2;}if(n===2&&q.lipIn!==null&&q.lipIn<.05){h.lift('Space');n=3;}if(n===3&&q.airTime>.03)h.lift('KeyS');if(n===3&&q.airTime>.5)h.lift('KeyA');
    h.step(1/60,q);step(q,park);}
  assert.match(q.msg,/Left cork/);
});
test('Controllers and radios: a stick already back when pop is let go is a backflip, and a rolled stick a cork',()=>{
  for(const [path,name] of [[t=>180,/ackflip/],[t=>180-90*Math.max(0,Math.min(1,(.2-t)/.15)),/Left cork/]]){
    const q=start(park),h=lib.makeKeys({drive:(x,y)=>{q.move=x;q.gas=y;},load:(x,y,t)=>loadPad(q,x,y,park,t),release:()=>release(q,park),look(){}});let down=0;
    for(let i=0;i<900&&!(q.stats.tricks||q.stats.falls);i++){
      const t=q.surface==='air'?-q.airTime:q.lipIn??9;
      if(!down&&t<.5){h.press('Space');down=1;}if(down===1&&(q.popNow||t<0)){h.lift('Space');down=2;}
      if(down){const a=path(t)*rad,on=t>-.45;h.tilt(on?-Math.sin(a):0,on?Math.cos(a):0);}
      h.step(1/60,q);step(q,park);}
    assert.match(q.msg,name);
  }
});
test('Riding switch, a flip over the shoulder is named by the way you really tip',()=>{
  assert.match(trickName(180,1,0,true,'under'),/Switch Left flatspin 540/);assert.match(trickName(180,-1,0,true,true),/Switch Left underflip 540/);
  assert.match(trickName(180,-1,0,true),/Switch Left misty 540/);assert.match(trickName(180,1,0,false,'under'),/^Left underflip 540/);
});
test('Leaning too far in a fast press on steep snow throws you off your feet, and you get up again',()=>{
  const c=plainSlope(24),p=start(c,{v:13,level:'advanced'});loadPad(p,0,0,c);p.gas=-1;
  for(let t=0;t<400&&!p.stats.falls;t++)step(p,c);
  assert.equal(p.stats.falls,1);assert.ok(p.tumble);step(p,c,6);assert.equal(p.balance,0);p.gas=0;step(p,c,900);assert.equal(p.tumble,0);
});
const byKeys=(p,c)=>lib.makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,c,t),release:()=>release(p,c),look(){}});
test('On keys, W or S alone just before the snow lands you in a press, and S still brakes',()=>{
  const ride=(key,at,o={})=>{const p=start(park,{v:13.5,...o}),k=byKeys(p,park);let flew=false,n=0;k.press('Space');
    for(let i=0;i<1500&&n<120;i++){k.step(1/60,p);step(p,park);if(p.popNow)k.lift('Space');if(p.surface==='air'){flew=true;if(p.left<at)k.press(key);}else if(flew)n++;}
    return [p,k,m=>{for(let i=0;i<m;i++){k.step(1/60,p);step(p,park);}}];};
  for(const [key,way] of [['KeyS',-1],['KeyW',1]])for(const board of [false,true])for(const level of ['beginner','intermediate'])for(const at of [.8,.4,.1]){
    const [p]=ride(key,at,{board,level});assert.equal(p.way,way,[key,board,level,at]+'');assert.equal(p.stats.falls,0);assert.ok(p.brake<.05);
  }
  const [p,k,go]=ride('KeyS',.3);k.lift('KeyS');go(50);assert.equal(p.way,0);k.press('KeyS');go(40);assert.ok(p.brake>.5,'let go and press again to brake');
  const [q]=ride('KeyS',.3,{plain:true});assert.equal(q.way,0);
});
test('Tapping keys balances a press on steep snow, where only holding tips you over',()=>{
  const hold=(deg,tap)=>{const c=plainSlope(deg),p=start(c,{v:9}),k=byKeys(p,c);k.press('Space');k.step(1/60,p);k.press('KeyS');let t=0;
    for(;t<360&&!p.stats.falls;t++){k.step(1/60,p);step(p,c);if(tap&&t>12&&t%12===0){if(p.balance>.25){k.lift('KeyS');if(p.balance>.6)k.press('KeyW');}else{k.lift('KeyW');k.press('KeyS');}}}
    return t/60;};
  assert.equal(hold(5),6);assert.ok(hold(18)<4);assert.equal(hold(18,true),6);
});
