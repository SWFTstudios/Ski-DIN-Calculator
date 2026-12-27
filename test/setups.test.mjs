import test from 'node:test';
import assert from 'node:assert/strict';
import lib from '../public/keys.js';
import setups from '../public/setups.js';
import {spawn,advance,release,loadPad} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
const {tuneAxis,tunePad,stickAxes,makeCalibrator,SETUPS,makePadReader,makePadLearner,padValue}=setups, {KEYS,makeKeys,thumbAxes}=lib, hill=plainSlope(10);
const IDS={
  xbox:['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)','standard',17,4],
  ps5:['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)','standard',18,4],
  ps4ff:['54c-9cc-Wireless Controller','',14,8],
  ps3:['PLAYSTATION(R)3 Controller (Vendor: 054c Product: 0268)','',19,6],
  radio:['EdgeTX RadioMaster Pocket Joystick (Vendor: 1209 Product: 4f54)','',24,8],
  odd:['USB Gamepad (Vendor: 0079 Product: 0011)','',10,2]
};
function fake(kind){const [id,mapping,b,a]=IDS[kind];return {id,mapping,index:0,connected:true,axes:Array(a).fill(0),buttons:Array.from({length:b},()=>({pressed:false,value:0}))};}
const hit=(pad,n,on=true)=>{pad.buttons[n]={pressed:on,value:+on};};
// A rider with a controller: the same steps hub.js takes each frame.
function rig(kind,saved,up=0){
  const pad=fake(kind), who=SETUPS.identify(pad), setup=SETUPS.forPad(who,saved), reader=makePadReader(thumbAxes);
  const p=Object.assign(spawn(hill,50,0),{going:true,level:'beginner',v:12});if(up){p.y+=up;Object.assign(p,{surface:'air',vy:7,left:1,popped:true});}
  const k=makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,hill,t),release:()=>release(p,hill),look(){}});k.oneHand(setup.one);
  let was=[];const codes=['pop','tweak','rodeoL','rodeoR','nose','tail',...setup.one?[]:['gUp','gDown','gLeft','gRight']];
  const go=(s,until)=>{for(let i=0;i<s*60;i++){
    const r=reader.read(pad,setup,p), want=new Set([...r.down,...r.grab]);k.tilt(...r.body);
    for(const a of codes){const c=SETUPS.DO[a][1];if(want.has(a)&&!k.held(c))a[0]==='g'&&was.length?k.swing(c):k.press(c);else if(!want.has(a)&&k.held(c))k.lift(c);}
    was=r.grab;k.step(1/60,p);advance(p,hill,1/60,p.board);if(until?.())break;
  }};
  return {pad,p,go,reader,setup,land:()=>go(9,()=>p.surface!=='air')};
}
test('Each controller is recognised, however the browser writes its name',()=>{
  const who=k=>SETUPS.identify(fake(k));
  assert.equal(who('xbox').name,'Xbox Wireless Controller');assert.equal(who('ps5').name,'PS5 controller');assert.equal(who('ps4ff').key,'054c:09cc');assert.equal(who('ps4ff').raw,'ps4');
  assert.equal(who('ps3').raw,'ps3');assert.equal(who('radio').kind,'radio');assert.equal(who('radio').name,'RadioMaster Pocket');assert.equal(who('odd').sure,false);
  assert.equal(SETUPS.forPad(who('ps5')).label('b0'),'✕');assert.equal(SETUPS.forPad(who('ps3')).label('b14'),'✕');assert.equal(SETUPS.forPad(who('xbox')).label('a3-'),'Right stick ↑');
});
test('Every layout has a way to steer, pop and pause or reach the camera, and no button does two jobs',()=>{
  for(const [name,L] of Object.entries({...SETUPS.KEYLAYOUTS,...SETUPS.PADLAYOUTS})){
    for(const a of ['push','brake','left','right','pop','pause','camera','tweak'])assert.ok(L.map[a]?.length,name+' '+a);
    const all=Object.values(L.map).flat();assert.equal(new Set(all).size,all.length,name);
    for(const a in L.map)assert.ok(SETUPS.DO[a],a);
    if(!L.one)for(const a of ['gUp','gDown','gLeft','gRight'])assert.ok(L.map[a],name+' '+a);
  }
});
test('The stick steers as far as you push it, and a resting stick that drifts does nothing',()=>{
  const turn=x=>{const r=rig('xbox');r.pad.axes[0]=x;r.go(1);return r.p.turn;};
  assert.ok(Math.abs(turn(.08))<.01);assert.ok(turn(.5)<-.03);assert.ok(turn(1)<turn(.5));assert.ok(turn(-1)>.1);
  const r=rig('xbox',{dead:.25});r.pad.axes[0]=.3;r.go(.5);assert.ok(Math.abs(r.p.move)<.05);
});
test('Trigger or bottom button crouches and pops, on Xbox and both kinds of PlayStation input',()=>{
  for(const [kind,n] of [['xbox',7],['xbox',0],['ps5',7],['ps3',9],['ps3',14],['ps4ff',7]]){
    const r=rig(kind);r.go(.1);hit(r.pad,n);r.go(.6);assert.ok(r.p.crouch>.8,kind+n);assert.equal(r.p.surface,'snow');hit(r.pad,n,false);r.go(.06);assert.equal(r.p.surface,'air',kind+n);
  }
});
test('The right stick grabs like the arrows do: a flick on the snow pops and grabs, two flicks go bigger',()=>{
  const r=rig('xbox');r.pad.axes[2]=1;r.go(.4);assert.equal(r.p.surface,'air');assert.equal(r.p.grabbed,'Safety');r.land();r.go(1);assert.equal(r.p.surface,'snow');
  const grab=(x,y)=>{const r=rig('xbox',null,6);r.pad.axes[2]=x;r.pad.axes[3]=y;r.go(.4);return r.p.grabbed;};
  assert.equal(grab(0,-1),'Nose');assert.equal(grab(-.7,-.7),'Mute');assert.equal(grab(.7,.7),'Tail');
  const t=rig('xbox',null,6);t.pad.axes[3]=-1;t.go(.12);t.pad.axes[3]=0;t.go(.05);t.pad.axes[3]=-1;t.go(.4);assert.equal(t.p.grabbed,'Truck driver');
});
test('Southpaw swaps the sticks and the triggers',()=>{
  const r=rig('ps5',{layout:'southpaw'});r.pad.axes[2]=1;r.go(1);assert.ok(r.p.turn<-.1);r.pad.axes[2]=0;hit(r.pad,6);r.go(.3);hit(r.pad,6,false);r.go(.05);assert.equal(r.p.surface,'air');
  r.pad.axes[0]=1;r.go(.4);assert.equal(r.p.grabbed,'Safety');
});
test('One hand on a controller: spin, then hold pop and push the same stick to grab while the spin carries on',()=>{
  for(const [layout,x,pop] of [['left',0,6],['right',2,7]]){
    const r=rig('xbox',{layout},6);r.pad.axes[x]=1;r.go(.3);r.pad.axes[x]=0;hit(r.pad,pop);r.go(.02);r.pad.axes[x+1]=-1;const yaw=r.p.yaw;r.go(.4);
    assert.equal(r.p.grabbed,'Nose',layout);
  }
  const r=rig('xbox',{layout:'left'},6);r.pad.axes[0]=1;r.go(.3);hit(r.pad,6);const yaw=r.p.yaw;r.go(.35);assert.equal(r.p.grabbed,'Safety');assert.ok(Math.abs(r.p.yaw-yaw)>1.5,'kept spinning');
});
test('One hand on the keyboard works the same way, and a tuck held to the lip is not a grab',()=>{
  const make=up=>{const p=Object.assign(spawn(hill,50,0),{going:true,level:'beginner',v:12,y:0});p.y=hill.height(50,0)+up;if(up)Object.assign(p,{surface:'air',vy:7,left:1,popped:true});
    const k=makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,hill,t),release:()=>release(p,hill),look(){}});k.oneHand(true);return {p,k,go:s=>{for(let i=0;i<s*60;i++){k.step(1/60,p);advance(p,hill,1/60,false);}}};};
  const a=make(6);a.k.press('KeyA');a.go(.3);a.k.press('Space');a.k.lift('KeyA');a.k.press('KeyW');const yaw=a.p.yaw;a.go(.4);assert.equal(a.p.grabbed,'Nose');assert.ok(Math.abs(a.p.yaw-yaw)>1.5);
  a.k.lift('Space');a.go(.05);assert.equal(a.p.held,false);
  const b=make(0);b.k.press('Space');b.go(.3);assert.ok(b.p.low);b.k.press('KeyS');b.go(.4);assert.equal(b.p.way,-1,'tail press still works');
});
test('A drone radio: the throttle crouches and pops, then grabs, and never by just sitting there',()=>{
  for(const [layout,ail,ele,thr,rud] of [['aetr',0,1,2,3],['taer',1,2,0,3]]){
    const r=rig('radio',{layout});r.go(.5);assert.equal(r.p.low,false,'no report yet');r.pad.axes[thr]=-1;r.go(.3);assert.equal(r.p.surface,'snow');assert.equal(r.p.low,false);
    r.pad.axes[ele]=1;r.go(.2);assert.ok(r.p.gas>.9);r.pad.axes[ele]=0;r.pad.axes[ail]=1;r.go(.5);assert.ok(r.p.turn<0);r.pad.axes[ail]=0;
    r.pad.axes[thr]=.8;r.go(.5);assert.ok(r.p.low);assert.equal(r.p.surface,'snow');r.pad.axes[thr]=-1;r.go(.06);assert.equal(r.p.surface,'air');assert.equal(r.p.grabbed,'');
    r.pad.axes[thr]=1;r.go(.35);assert.equal(r.p.grabbed,'Nose');r.pad.axes[thr]=-1;r.land();r.go(.3);assert.equal(r.p.surface,'snow');
    r.pad.axes[rud]=1;r.go(.4);assert.equal(r.p.grabbed,'Safety');
  }
});
test('A button held while a menu closes does nothing until it has been let go',()=>{
  const r=rig('xbox');hit(r.pad,0);r.reader.read(r.pad,r.setup);r.reader.hush();r.go(.3);assert.equal(r.p.low,false);hit(r.pad,0,false);r.go(.1);assert.equal(r.p.surface,'snow');hit(r.pad,0);r.go(.2);assert.equal(r.p.low,true);
});
test('Changing a button swaps it with the old one, and half a stick brings its other half',()=>{
  const map=SETUPS.forKeys().map, out=SETUPS.assign(map,'pop','KeyE');assert.deepEqual(out,{rodeoR:['Space'],pop:['KeyE']});
  const m=SETUPS.forPad(SETUPS.identify(fake('xbox'))).map, s={...m,...SETUPS.assign(m,'gRight','a0+')};
  assert.deepEqual([s.gRight,s.gLeft,s.right,s.left],[['a0+'],['a0-'],['a2+'],['a2-']]);
  const same={...m,...SETUPS.assign(m,'pop','b7')};assert.deepEqual(same.pop,['b7']);
  assert.deepEqual(SETUPS.forKeys({layout:'constructor',map:{pop:'x'}}).map.pop,map.pop);
  assert.ok(!SETUPS.canUse('Escape')&&!SETUPS.canUse('MetaLeft')&&!SETUPS.canUse('F5')&&SETUPS.canUse('KeyF')&&SETUPS.canUse('ShiftRight'));
});
test('Listening hears a button, a stick and a throttle, and waits for them to be let go',()=>{
  const pad=fake('radio');pad.axes[2]=-1;const hear=f=>{const l=makePadLearner(pad);f();let got;for(let i=0;i<5;i++)got=l.poll(pad)||got;return [got,l];};
  let [got,l]=hear(()=>{pad.axes[2]=.9;});assert.equal(got,'a2+r');assert.equal(l.free(pad),false);pad.axes[2]=-1;assert.equal(l.free(pad),true);
  [got]=hear(()=>{pad.axes[1]=-.9;pad.axes[0]=.2;});assert.equal(got,'a1-');pad.axes[1]=0;[got,l]=hear(()=>hit(pad,3));assert.equal(got,'b3');hit(pad,3,false);assert.ok(l.free(pad));
  assert.equal(padValue(pad,'b99'),0);assert.equal(padValue(pad,'a99+'),0);
});
test('Hints and the full list use your own keys and buttons',()=>{
  const n=SETUPS.names(SETUPS.forKeys({layout:'lefty',map:{}})), pad=SETUPS.names(SETUPS.forPad(SETUPS.identify(fake('ps5')))), one=SETUPS.names(SETUPS.forKeys({layout:'left'}));
  assert.equal(KEYS.hints('snow',false,n)[0][0],'↑');assert.deepEqual(KEYS.hints('air',false,n)[3],['W A S D','Grab, hold it to tweak']);
  assert.equal(KEYS.hints('air',false,pad)[0][0],'Left stick ↔\uFE0E');assert.equal(pad.pop,'R2');assert.match(one.grab,/^Space \+ W A S D/);
  for(const names of [n,pad,one])for(const board of [true,false]){assert.ok(!/undefined|null/.test(JSON.stringify(KEYS.table(board,names))));for(const s of ['snow','stopped','air','land','tail','nose','rail','foot'])assert.ok(KEYS.hints(s,board,names).every(([k,t])=>k&&t));}
});
test('Home row leaves no job out, uses each key once, and draws every key it steers, grabs and pops with',()=>{
  const {map}=SETUPS.forKeys({layout:'home'}), all=Object.values(map).flat();assert.equal(new Set(all).size,all.length);
  for(const a in SETUPS.DO)assert.ok(map[a]?.length,a);
  const board=SETUPS.BOARD.flat();for(const id in SETUPS.KEYLAYOUTS)for(const a of ['push','brake','left','right','pop'])assert.ok(board.includes(SETUPS.forKeys({layout:id}).map[a][0]),id+' '+a);
});

test('Pocket mode 2 stick names follow the channel order and learned switch positions',()=>{
  for(const layout of ['aetr','taer']){
    const device=SETUPS.identify(fake('radio'));
    assert.equal(device.pocket,true);
    const setup=SETUPS.forPad(device,{layout,map:{pop:['b0'],camera:['a4+'],pause:['a4-']},switches:{b0:'SE','a4+':'SB ↑','a4-':'SB ↓'}});
    const names=SETUPS.names(setup);
    assert.equal(names.push,'Right stick ↑');
    assert.equal(names.gLeft,'Left stick ←');
    assert.equal(names.pop,'SE');
    assert.equal(names.camera,'SB ↑');
    assert.equal(names.pause,'SB ↓');
    const pad=fake('radio');
    const reader=makePadReader(thumbAxes);
    pad.axes[4]=1;
    assert.deepEqual(reader.read(pad,setup).pressed,['camera']);
    pad.axes[4]=-1;
    assert.deepEqual(reader.read(pad,setup).pressed,['pause']);
  }
});

test('A shared USB identifier alone does not establish the Pocket model',()=>{
  const pad={id:'USB Joystick (Vendor: 1209 Product: 4f54)'};
  const device=SETUPS.identify(pad);
  assert.equal(device.kind,'radio');
  assert.ok(!device.pocket);
  assert.equal(SETUPS.identify(pad,{[device.key]:{model:'pocket'}}).pocket,true);
});

test('Pocket shoulders act like buttons and only SE jumps from the snow',()=>{
  for(const [button,side] of [[0,'gLeft'],[1,'gRight']]){
    const r=rig('radio'), {pad,setup,reader,p}=r;
    assert.equal(setup.id,'pocket');
    assert.equal(SETUPS.names(setup).pop,'SE');
    // A click on the snow is not a jump, and does not carry over to the next one.
    hit(pad,button);r.go(.4);
    assert.equal(p.surface,'snow');assert.equal(p.low,false);
    hit(pad,2);r.go(.4);assert.ok(p.low);
    hit(pad,2,false);r.go(.15);
    assert.equal(p.surface,'air');assert.equal(p.grabbed||false,false);
    // Unlocking it is a click like any other: it grabs. The next lets go.
    hit(pad,button,false);r.go(.3);
    assert.deepEqual(reader.read(pad,setup,p).grab,[side]);assert.ok(p.grabbed);
    hit(pad,button);r.go(.1);
    assert.deepEqual(reader.read(pad,setup,p).grab,[]);assert.equal(p.held,false);
  }
});

test('Pocket shoulders: a click in the crouch waits for the jump, the other side takes over, and landing lets go',()=>{
  const {pad,setup,reader}=rig('radio'), snow={surface:'snow'}, air={surface:'air'}, grab=p=>reader.read(pad,setup,p).grab;
  grab(snow);hit(pad,2);grab(snow);hit(pad,0);assert.deepEqual(grab(snow),[]);
  hit(pad,2,false);assert.deepEqual(grab(air),['gLeft']);
  hit(pad,1);assert.deepEqual(grab(air),['gRight']);
  assert.deepEqual(grab(snow),[]);assert.deepEqual(grab(air),[],'still locked over from the last jump');
  hit(pad,1,false);assert.deepEqual(grab(air),['gRight']);
});

test('Pocket trick lever left over after a landing does not spin the next jump',()=>{
  const {pad,setup,reader}=rig('radio'), down=s=>reader.read(pad,setup,{surface:s}).down;
  pad.axes[6]=-1;assert.deepEqual(down('snow'),['rodeoL']);assert.deepEqual(down('air'),['rodeoL']);
  assert.deepEqual(down('snow'),[]);assert.deepEqual(down('air'),[]);
  pad.axes[6]=0;down('air');pad.axes[6]=1;assert.deepEqual(down('air'),['rodeoR']);
});

test('Pocket left stick stays where you leave it: it presses on the snow, grabs in the air, and never by just sitting there',()=>{
  for(const [layout,axis] of [['pocket',2],['pocketTaer',0]]){
    const {pad,setup,reader}=rig('radio',{layout}), at=(v,s)=>{pad.axes[axis]=v;const r=reader.read(pad,setup,{surface:s});return [...r.down,...r.grab];};
    at(0,'snow'); // before its first report every axis says 0
    assert.deepEqual(at(-1,'snow'),[]);assert.deepEqual(at(-1,'air'),[]);assert.deepEqual(at(-1,'snow'),[]);
    at(.01,'snow');assert.deepEqual(at(1,'snow'),['nose']);assert.deepEqual(at(-1,'snow'),['tail']);
    assert.deepEqual(at(-1,'air'),[],'a press held into the jump is not a grab');
    at(.01,'air');assert.deepEqual(at(1,'air'),['gUp']);assert.deepEqual(at(1,'snow'),[]);
  }
});

test('Pocket levers hold one direction, center releases, and CH12 stays unassigned',()=>{
  const {reader,pad,setup}=rig('radio',{layout:'pocketTaer'});
  hit(pad,3);
  for(const [axis,up,down] of [[5,'nose','tail'],[6,'rodeoL','rodeoR']]){
    for(const [v,action] of [[-1,up],[1,down]]){
      pad.axes[axis]=v;
      assert.deepEqual(reader.read(pad,setup).pressed,[action]);
      assert.deepEqual(reader.read(pad,setup).down,[action]);
      assert.deepEqual(reader.read(pad,setup).pressed,[]);
      pad.axes[axis]=0;
      assert.deepEqual(reader.read(pad,setup).down,[]);
    }
  }
});

test('The Pocket wheel moves the camera unless switched off, has end stops and does not repeat around a boundary',()=>{
  for(const wheel of [undefined,false]){
    const {reader,pad,setup}=rig('radio',{wheel});
    const sample=v=>{pad.axes[4]=v;return reader.read(pad,setup).pressed;};
    const events=[0,-1,-1,-.36,-.31,0,.7,1,1,.33,0].flatMap(sample);
    assert.deepEqual(events,wheel!==false?['near','mid','far','mid']:[]);
  }
});

test('Pocket hints say to jump before you click, and hold no gaps',()=>{
  const n=SETUPS.names(rig('radio').setup);
  assert.equal(n.jump,'SE, then SA or SD');assert.equal(n.grab,'SA, SD, Left stick');
  for(const s of ['snow','stopped','air','rail','foot'])assert.ok(KEYS.hints(s,false,n).every(([k,t])=>k&&t));
  assert.ok(!/undefined|null|Roll(?! (Left|Right) stick)|Pitch|Yaw|Throttle/.test(JSON.stringify([KEYS.table(false,n),KEYS.table(true,n)])));
});

/* Someone doing what the page asks: hands off, then both sticks round and round. `off`, `far` and `shake` are what is wrong with the sticks. */
function calibrate(kind,{off=0,far=1,shake=0,park}={}){
  const {pad,setup,reader}=rig(kind), run=makeCalibrator(stickAxes(setup)), log=[];
  const go=(s,f)=>{for(let i=0;i<s*60&&run.phase!=='done';i++){f(i/60);run.step(pad,1/60);if(log.at(-1)!==run.phase)log.push(run.phase);}};
  const rest=t=>{for(let n=0;n<4;n++)pad.axes[n]=n===park?-.9:off+shake*Math.sin(t*50+n);};
  go(1.5,rest);go(4,t=>{for(let n=0;n<4;n++)pad.axes[n]=off+far*(n%2?Math.cos(t*4):Math.sin(t*4))*(1-Math.abs(off));});go(2,rest);
  return {pad,setup,reader,run,log,cal:run.result()};
}
test('Calibration: a stick that rests off the middle and stops short steers straight and all the way',()=>{
  const {pad,setup,reader,log,cal}=calibrate('xbox',{off:.18,far:.8,shake:.01});
  assert.deepEqual(log,['rest','reach','done']);assert.deepEqual(Object.keys(cal),['0','1','2','3']);
  const read=(x,c)=>{pad.axes=[x,.18,.18,.18];return reader.read(pad,{...setup,cal:c},{surface:'snow'}).body[0];};
  assert.ok(read(.18+.656,null)<.9&&read(.18-.656,null)>-.5,'worn sticks are uneven without it');
  assert.equal(read(.185,cal),0);assert.ok(read(.18+.65,cal)>.99);assert.ok(read(.18-.65,cal)<-.99);
  assert.ok(Math.abs(read(.18+.3,cal)+read(.18-.3,cal))<.02,'the same both ways');
});
test('Calibration waits: for a first report, for hands off, and for every end of every stick',()=>{
  const {pad,setup}=rig('ps5'), run=makeCalibrator(stickAxes(setup)), go=(s,f=()=>{})=>{for(let i=0;i<s*60;i++){f(i/60);run.step(pad,1/60);}};
  go(3);assert.equal(run.awake,false);assert.equal(run.phase,'rest');
  pad.axes=[.9,0,0,0];go(3);assert.equal(run.phase,'rest','held over is not at rest');
  pad.axes=[.01,0,0,0];go(1.2);assert.equal(run.phase,'reach');
  go(5,t=>{pad.axes[0]=Math.sin(t*5);pad.axes[1]=Math.cos(t*5);});assert.equal(run.phase,'reach','the right stick has not moved');assert.ok(run.part>.4&&run.part<.6);
  assert.equal(run.result(),null);
});
test('Calibration of a Pocket: the left stick may stay down, and its middle is half way',()=>{
  const {setup,cal,pad,reader}=calibrate('radio',{off:.02,park:2});
  assert.deepEqual(stickAxes(setup).parked,[2]);assert.ok(Math.abs(cal[2][0])<.1);
  assert.equal(tunePad(pad,null),pad);assert.equal(tuneAxis(0,cal[2]),0);
  pad.axes.fill(0);pad.axes[2]=-.98;const s={...setup,cal};assert.deepEqual(reader.read(pad,s,{surface:'snow'}).down,[]);
  assert.equal(SETUPS.forPad(setup.who,{cal}).cal,cal);
});
