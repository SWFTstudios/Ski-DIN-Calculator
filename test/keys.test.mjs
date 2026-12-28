import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,release,loadPad,buckle,bindings,haul,animateRide} from '../public/freeride.js';
import {plainSlope,makeCourse,MOUNTAIN} from '../public/course.js';
import {makeRider} from '../public/rider.js';
import {makeLook,chase,firstPerson,eyes,VIEWS} from '../public/views.js';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import lib from '../public/keys.js';
const {KEYS,makeKeys}=lib, slope=plainSlope(10), hill=slope, mountain=makeCourse(MOUNTAIN);
// A rider with a keyboard plugged in, run at 60 frames a second.
function rig(o={},hill=slope){
  const p=Object.assign(spawn(hill,50,0),{going:true,level:'beginner',v:12},o);
  if(o.up){p.y+=o.up;Object.assign(p,{surface:'air',vy:7,left:1,popped:true});}
  const seen=[], k=makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,hill,t),release:()=>release(p,hill),look:(x,y)=>seen.push([x,y])});
  const go=(s,until)=>{for(let i=0;i<s*60;i++){k.step(1/60,p);advance(p,hill,1/60,p.board);if(until?.())break;}};
  return {p,k,go,seen,tap(c,s=.05){k.press(c);go(s);k.lift(c);},land:()=>go(9,()=>p.surface!=='air')};
}
test('W pushes off and tucks, S brakes, A and D carve to the left and right of the screen',()=>{
  const {p,k,go}=rig({v:0,going:false});go(1);assert.equal(p.v,0);
  k.press('KeyW');go(3);assert.ok(p.v>3);k.lift('KeyW');
  k.press('KeyD');go(1);assert.ok(p.turn<-.1);k.lift('KeyD');go(1);k.press('KeyA');go(1.5);assert.ok(p.turn>.1);k.lift('KeyA');
  k.press('KeyS');go(7);assert.ok(p.v<.5);k.clear();go(.1);assert.ok(Math.abs(p.move)<.01);
});
test('Holding Space crouches, lifting it pops once, and a very quick tap still counts',()=>{
  const {p,k,go,land}=rig();k.press('Space');go(1);assert.equal(p.surface,'snow');assert.ok(p.crouch>.9);
  k.lift('Space');go(.05);assert.equal(p.surface,'air');land();go(1);assert.equal(p.surface,'snow');assert.ok(p.crouch<.1);k.press('Space');k.lift('Space');go(.05);assert.equal(p.surface,'air');
});
test('Space held through a landing pops again on the very next press',()=>{
  for(const board of [false,true]){
    const {p,k,go,land}=rig({board,up:3});k.press('Space');go(.1);assert.equal(p.surface,'air');land();go(.2);k.lift('Space');go(.1);
    for(let i=0;i<5;i++){k.press('Space');go(.05);k.lift('Space');go(.05);assert.equal(p.surface,'air','press '+i);land();go(.1);}
  }
});
test('Space pressed just before touching down pops on landing, even after or during a grab',()=>{
  for(const early of [.05,.15,.25])for(const grab of ['','done','held']){
    const {p,k,go}=rig({up:3});if(grab){k.press('ArrowRight');go(.3);if(grab==='done')k.lift('ArrowRight');}
    go(5,()=>p.left<early);assert.equal(p.surface,'air');k.press('Space');
    const was=p.stats.falls;let landed=false,again=false;for(let i=0;i<40;i++){if(i===2)k.lift('Space');const t=p.airTime;go(1/60);if(p.airTime<t){landed=true;if(p.surface==='air')again=true;}}
    assert.ok(landed&&again,early+' '+grab);assert.equal(p.stats.falls,was);
  }
});
test('A press high in the air is a grab, not a pop saved for later',()=>{
  const {p,k,go,land}=rig({up:4});go(.1);k.press('Space');go(.05);k.lift('Space');land();assert.equal(p.surface,'snow');go(.3);assert.equal(p.surface,'snow');
});
test('Spins, flips, corks, rodeos and mistys all have keys',()=>{
  for(const [codes,name] of [[['KeyA'],/^Left \d+°/],[['KeyD'],/^Right \d+°/],[['KeyW'],/^(Double f|F)ront flip/],[['KeyS'],/^(Double b|B)ackflip/],[['KeyS','KeyA'],/^Left cork/],[['KeyW','KeyD'],/^Right bio/],[['KeyQ'],/^Left (rodeo|flatspin)/],[['KeyE'],/^Right (rodeo|flatspin)/],[['KeyE','KeyW'],/^Right misty/]]){
    const {p,k,go,land}=rig({up:4});codes.forEach(k.press);go(.62);codes.forEach(k.lift);land();assert.match(p.msg,name,codes.join('+'));
  }
});
test('Keys chain into the bigger spins from the trick library',()=>{
  const chain=(...parts)=>{const f=mountain.features.find(f=>f.size==='L'),{p,k,go,land}=rig({s:f.s-19,x:f.x,v:17.5},mountain);p.y=mountain.height(p.s,p.x);k.press('KeyW');go(3,()=>p.lipIn!==null&&p.lipIn<.08);k.lift('KeyW');k.press('Space');go(1,()=>p.surface==='air');k.lift('Space');for(const [codes,s] of parts){codes.forEach(k.press);go(s);codes.forEach(k.lift);}land();return p.msg;};
  assert.match(chain([['KeyD'],2.05]),/^Right 1080°/);assert.match(chain([['KeyS','KeyA'],1.7]),/^Left cork 900°/);
  assert.match(chain([['KeyE','KeyW'],.65],[['KeyD'],.45]),/^Right misty (720|900)°/);assert.match(chain([['KeyA'],.22],[['KeyQ'],.6]),/^Left flatspin/);
});
test('Arrows grab, two arrows reach the corners without catching the ones beside them, Shift or a second tap goes bigger',()=>{
  const one=(codes,f)=>{const r=rig({up:6});f?f(r):(codes.forEach((c,i)=>{r.k.press(c);if(!i)r.go(1/60);}),r.go(.35));return r.p.grabbed;};
  assert.equal(one(['ArrowUp']),'Nose');assert.equal(one(['ArrowRight']),'Safety');assert.equal(one(['ArrowDown']),'Blunt');assert.equal(one(['ArrowDown','ArrowRight']),'Tail');
  assert.equal(one(['ArrowUp','ArrowLeft']),'Mute');assert.equal(one(['ArrowDown','ArrowLeft']),'Cuban');assert.equal(one(['ArrowRight','ArrowUp']),'Screamin’ seaman');
  assert.equal(one(['ShiftLeft','ArrowUp']),'Truck driver');
  assert.equal(one(0,r=>{r.tap('ArrowUp',.12);r.go(.05);r.k.press('ArrowUp');r.go(.4);}),'Truck driver');
  assert.equal(one(0,r=>{r.k.press('Space');r.go(.5);}),'Spread eagle');
});
test('Letting go of the arrows lets go of the grab, and lands clean',()=>{
  const {p,k,go,land}=rig({up:3});k.press('ArrowLeft');go(.3);assert.equal(p.held,true);k.lift('ArrowLeft');go(.05);assert.equal(p.held,false);land();assert.match(p.msg,/^Japan/);
  go(.2);assert.equal(p.surface,'snow');
});
test('One arrow pops and grabs by itself, on flat snow, for a tap or a hold',()=>{
  for(const [codes,name] of [[['ArrowRight'],'Safety'],[['ArrowUp'],'Nose'],[['ArrowUp','ArrowLeft'],'Mute']])for(const s of [0,.05,.6])for(const board of [false,true]){
    const {p,k,go}=rig({board});codes.forEach(k.press);if(s)go(s);codes.forEach(k.lift);go(.4);
    assert.ok(p.airTime>.2,'left the snow');if(!board)assert.equal(p.grabbed,name,codes+' '+s);else assert.ok(p.grabbed&&!p.grabbed.includes(' to '),p.grabbed);
  }
});
test('Holding an arrow after landing does not keep hopping',()=>{
  const {p,k,go,land}=rig();k.press('ArrowRight');go(.1);assert.equal(p.surface,'air');land();for(let i=0;i<60;i++){go(1/60);assert.equal(p.surface,'snow');}
});
test('Before a jump the arrow waits for the lip, then grabs, however early you pressed it',()=>{
  const f=mountain.features.find(f=>f.size==='L');
  for(const [early,tap] of [[1.4,false],[1,true],[.5,false],[.2,true]]){
    const {p,k,go,land}=rig({s:f.s+f.lip-40,x:f.x,v:13},mountain);p.y=mountain.height(p.s,p.x);p.grade=(mountain.height(p.s+.2,p.x)-mountain.height(p.s-.2,p.x))/.4;p.vy=p.v*p.grade;
    go(6,()=>p.surface==='snow'&&p.lipIn!==null&&p.lipIn<=early);k.press('ArrowRight');if(tap){go(.03);k.lift('ArrowRight');}
    go(3,()=>p.surface==='air');const off=p.s-f.s-f.lip;assert.ok(Math.abs(off)<1.2,early+' left at '+off);land();assert.match(p.msg,/^(Tweaked )?Safety/);
  }
});
test('An arrow on a rail pops off into the grab',()=>{
  const f=mountain.rails.find(f=>f.box)||mountain.rails[0],{p,k,go}=rig({s:f.s-6,x:f.x,v:9},mountain);p.y=mountain.height(p.s,p.x);
  go(2,()=>p.nextRail);k.press('Space');go(2,()=>p.rail);k.lift('Space');assert.ok(p.rail);go(.1);k.press('ArrowRight');go(.35);assert.equal(p.rail,null);assert.equal(p.grabbed,'Safety');
});
test('Standing still the arrows look around, and that never turns into a grab',()=>{
  const {p,k,go,seen}=rig({v:0,going:false});k.press('ArrowRight');go(1);assert.deepEqual(seen.at(-1),[1,0]);assert.equal(p.surface,'snow');
  k.press('KeyW');go(3);assert.equal(p.surface,'snow');k.press('Space');go(.1);k.lift('Space');go(.1);assert.equal(p.surface,'air');assert.equal(p.grabbed,'');assert.deepEqual(seen.at(-1),[0,0]);
});
test('A frame that runs backwards in time does nothing',()=>{const {p,k}=rig();k.press('KeyW');k.step(-.02,p);k.lift('KeyW');k.step(-1,p);assert.equal(p.gas,0);});
test('Shift makes rail nudges and edges gentler',()=>{
  const a=rig(),b=rig();a.k.press('KeyD');b.k.press('KeyD');b.k.press('ShiftLeft');a.go(.6);b.go(.6);assert.ok(Math.abs(b.p.turn)<Math.abs(a.p.turn)*.7);
});
test('Boots and bindings need you standing still, walking works, and you go back to where the skis are',()=>{
  const {p,k,go}=rig({v:12});buckle(p);assert.match(p.msg,/Stop first/);bindings(p);assert.equal(p.fix,null);
  p.v=0;p.going=false;buckle(p);go(1.3);assert.equal(p.loose,true);
  const s=p.s;bindings(p);k.press('Space');go(.3);assert.equal(p.surface,'snow');k.lift('Space');go(1);assert.equal(p.foot,true);assert.ok(Math.abs(p.s-s)<.01);
  k.press('KeyS');go(4);k.lift('KeyS');assert.ok(p.s<s-3,'walked uphill to '+(p.s-s));
  k.press('Space');go(.2);assert.equal(p.foot,true);k.lift('Space');
  bindings(p);assert.match(p.msg,/Walk back/);
  k.press('KeyW');go(9,()=>p.s>s-1);k.lift('KeyW');go(.3);bindings(p);go(1.5);
  assert.equal(p.foot,false);assert.equal(p.surface,'snow');assert.equal(p.s,s);
  buckle(p);go(1.3);assert.equal(p.loose,false);k.press('KeyW');go(3);assert.ok(p.v>3);
});
for(const board of [false,true])test(`You can pick up your ${board?'board':'skis'}, carry them, put them down and get back in anywhere`,()=>{
  const {p,k,go}=rig({v:0,going:false,board}), way=()=>Math.hypot(p.s-p.kit.s,p.x-p.kit.x);
  haul(p);assert.equal(p.fix,null,'nothing to carry while they are on your feet');
  bindings(p);go(1.5);haul(p);go(.3);assert.equal(p.haul,false);go(1);assert.equal(p.haul,true);assert.equal(p.foot,true);
  k.press('KeyS');go(5);k.lift('KeyS');go(.3);assert.ok(way()>4,'walked '+way());
  haul(p);go(1.3);assert.equal(p.haul,false);assert.ok(way()<.5,'they stay where you put them');
  haul(p);go(1.3);k.press('KeyS');go(3);k.lift('KeyS');go(.3);const s=p.s;
  bindings(p);go(2.2);assert.equal(p.foot,false);assert.equal(p.haul,false);assert.equal(p.surface,'snow');assert.ok(Math.abs(p.s-s)<.05&&Math.abs(p.turn)<1.36);
  k.press('KeyW');go(4);assert.ok(p.v>2,'and ride off');
});
test('Walking is a stroll, Shift or the Run button runs, and the button goes off when you click back in',()=>{
  const pace=(jog,shift)=>{const r=rig({v:0,going:false});bindings(r.p);r.go(1);r.p.jog=jog;if(shift)r.k.press('ShiftLeft');r.k.press('KeyW');r.go(2);return r;};
  const walk=pace(false).p.v, held=pace(false,true).p.v, on=pace(true);assert.ok(walk>1.35&&walk<1.55,'walk '+walk);assert.ok(held>4.5&&Math.abs(on.p.v-held)<.01,'run '+held);
  on.k.lift('KeyW');on.go(.5);on.p.jog=false;on.go(.1);assert.equal(on.p.run,false);
  on.p.jog=true;on.p.s=on.p.kit.s;on.p.x=on.p.kit.x;bindings(on.p);on.go(1.5);assert.equal(on.p.foot,false);assert.equal(on.p.jog,false);
});
test('Loose boots turn slower and pop lower',()=>{
  const turn=loose=>{const r=rig({loose});r.k.press('KeyA');r.go(.8);return r.p.turn;}, pop=loose=>{const r=rig({loose});r.k.press('Space');r.go(.02);r.k.lift('Space');r.go(.02);r.land();return r.p.airTime;};
  assert.ok(turn(true)<turn(false)*.85);assert.ok(pop(true)<pop(false)*.85);
});
test('Every camera gives a finite picture on snow, in flips, on foot, and while looking around',()=>{
  const cam=new T.PerspectiveCamera(60,1.6,.05,900),mem=eyes(),look=makeLook();
  for(const sport of ['ski','board']){
    const r=makeRider({sport}),board=sport==='board';
    for(const state of [{},{up:4,gas:-1,move:.5},{foot:true,surface:'foot',v:0,gas:1}]){
      const {p}=rig({board,...state});
      for(let i=0;i<60;i++){look.x=i%2;look.y=1;advance(p,hill,1/60,board);animateRide(p,r,hill);look.step(1/60,p,i%2);
        firstPerson(cam,r,p,hill,look,mem,1/60);assert.ok([...cam.position,...cam.quaternion].every(Number.isFinite));
        for(const v of VIEWS.slice(1)){const c=chase(v,p,hill,hill.height,r.root.position.x,0,look,false);assert.ok([...c.eye,...c.at,c.fov].every(Number.isFinite));assert.ok(c.eye[1]>hill.height(c.eye[2],c.eye[0])+.5);}
      }
    }
    r.dispose();
  }
  const {p}=rig(),d=v=>{const c=chase(v,p,hill,hill.height,0,0,makeLook(),false);return Math.hypot(c.eye[0]-p.x,c.eye[2]-p.s);};
  assert.ok(d('near')<d('mid')&&d('mid')<d('far'));
});
test('Every shortcut has a place in the key list',()=>{
  const words=JSON.stringify(KEYS.table(false));for(const w of ['Buckle','Step out','First person','Pause','Back to the top'])assert.ok(words.includes(w),w);
  for(const s of ['snow','stopped','air','rail','foot'])assert.ok(KEYS.hints(s,true).length>3);
});
test('A held key eases into the turn, a tap is only a nudge, and it always gets all the way there and back',()=>{
  const moves=(feel,hold)=>{const {p,k}=rig();k.feel(feel);const out=[];k.press('KeyD');for(let i=0;i<120;i++){if(i===Math.round(hold*60))k.lift('KeyD');k.step(1/60,p);out.push(Math.abs(p.move));}return out;};
  for(const feel of ['soft','normal']){
    const m=moves(feel,1), steps=m.slice(1,60).map((v,i)=>v-m[i]);
    assert.ok(m[0]<.1&&steps[0]>m[0]*.9,'starts gently');assert.ok(Math.max(...steps)<.12,'no jolt');assert.ok(m[45]>.97);assert.equal(m.at(-1),0);
    assert.ok(Math.max(...moves(feel,.08))<.4,'a tap is a nudge');
  }
  assert.ok(moves('quick',1)[9]===1);assert.ok(moves('soft',1)[12]<moves('normal',1)[12]);
  assert.deepEqual(moves('nonsense',1),moves('normal',1));
});
test('Turning straight back the other way passes the middle without a stop',()=>{
  const {p,k}=rig(), out=[];k.press('KeyD');for(let i=0;i<40;i++)k.step(1/60,p);k.lift('KeyD');k.press('KeyA');for(let i=0;i<40;i++){k.step(1/60,p);out.push(p.move);}
  assert.ok(out.every((v,i)=>!i||v>=out[i-1]-1e-9));assert.ok(out.findIndex(v=>v>.0)<12);assert.ok(out.at(-1)>.95);
});

test('The hints draw your steering keys where they are, with a few words, and never crowd the screen',()=>{
  for(const board of [false,true])for(const s of ['snow','stopped','air','land','tail','nose','rail','foot']){const g=KEYS.glance(s,board);assert.equal(g.cells.map(c=>c[1]).join(''),'QWEASD');assert.ok(g.rows.length<6,s);for(const [,k,t] of [...g.rows,...g.bar?[g.bar]:[]])assert.ok(k&&t,s);for(const [,,t] of g.cells)assert.ok(t.length<11,t);}
  assert.deepEqual(KEYS.glance('foot',false).rows.slice(0,3).map(r=>r[2]),['Hands','Wave','Snowball']);
});
test('The hands panel fits twelve tiles, each with a picture, and leaves out what full hands cannot do',async()=>{
  const {tiles,ICONS}=await import('../public/handsui.js'), {GESTURES}=await import('../public/hangout.js');
  for(const w of [{},{balls:5},{balls:0,base:true},{balls:3,base:true,say:true}])for(const p of [{},{haul:true}]){const l=tiles(p,w);assert.ok(l.length<=12);for(const [k,t,g] of l){assert.ok(ICONS[k]&&t,k);if(g)assert.ok(GESTURES.some(o=>o[1]===g),g);}assert.equal(l.some(([k])=>k==='crawl'),!p.haul);}
});
