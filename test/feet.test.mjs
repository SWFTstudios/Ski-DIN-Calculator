import test from 'node:test'; import assert from 'node:assert/strict';
import keysLib from '../public/keys.js'; import setups from '../public/setups.js';
import {spawn,advance,release,loadPad,animateRide} from '../public/freeride.js';
import {plainSlope,makeCourse,MOUNTAIN} from '../public/course.js'; import {makeRider} from '../public/rider.js';
const {makeKeys,thumbAxes}=keysLib, {SETUPS,makePadReader,makePadPlay}=setups, hill=plainSlope(10), mountain=makeCourse(MOUNTAIN);
const IDS={xbox:['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)','standard',17,4],radio:['EdgeTX RadioMaster Pocket Joystick (Vendor: 1209 Product: 4f54)','',24,8]};
// A rider with a controller, through the same three steps as the game: read it, hold down its keys, ride.
function rig({board=false,layout='feet',up=0,v=12,kind='xbox',plain=false,course=hill,...o}={}){
  const [id,mapping,b,a]=IDS[kind], pad={id,mapping,index:0,connected:true,axes:Array(a).fill(0),buttons:Array.from({length:b},()=>({pressed:false,value:0}))};
  const setup=SETUPS.forPad(SETUPS.identify(pad),{layout}), reader=makePadReader(thumbAxes);
  const p=Object.assign(spawn(course,50,0),{going:v>0,own:true,level:'intermediate',v,board},o);if(up){p.y+=up;Object.assign(p,{surface:'air',vy:7,left:1.4,popped:true,startYaw:p.yaw});}
  const k=makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load:(x,y,t)=>loadPad(p,x,y,course,t),release:()=>release(p,course),look(){}}), play=makePadPlay(k);
  const go=(s,until)=>{for(let i=0;i<s*60;i++){play.step(setup,reader.read(pad,setup,p),plain);k.step(1/60,p);advance(p,course,1/60,board,!board);if(until?.())break;}};
  // Sticks as you see them: [right, forward].
  const sticks=(l,r)=>{if(kind==='radio'){pad.axes[3]=l[0]||1e-6;pad.axes[2]=l[1]||1e-6;pad.axes[0]=r[0];pad.axes[1]=r[1];}else pad.axes.splice(0,4,l[0],-l[1],r[0],-r[1]);};
  return {p,pad,go,sticks,k,hit:(n,on=true)=>{pad.buttons[n]={pressed:on,value:+on};},land:()=>go(9,()=>p.surface!=='air')};
}
test('Both sticks together ride like the ordinary stick, one alone does it by half',()=>{
  const turn=(l,r)=>{const g=rig();g.sticks(l,r);g.go(1);assert.ok(g.p.turn*l[0]<=0&&g.p.turn*r[0]<=0);return g.p.move;}, both=turn([1,0],[1,0]), one=turn([1,0],[0,0]);
  assert.equal(both,-1);assert.ok(one<-.5&&one>-.7,one);assert.equal(turn([-1,0],[-1,0]),1);
  const go=rig({v:0});go.sticks([0,1],[0,1]);go.go(3);assert.ok(go.p.v>3);go.sticks([0,-1],[0,-1]);go.go(8);assert.ok(go.p.v<.5);
});
test('Tips together is a pizza that stops you, tips apart skates you off from a stop',()=>{
  const g=rig({v:8}), free=rig({v:8});g.sticks([1,0],[-1,0]);g.go(1);free.go(1);
  assert.equal(g.p.stopping,'pizza');assert.ok(g.p.plow>.8);assert.ok(Math.abs(g.p.turn)<.05);assert.ok(g.p.v<free.p.v-1.5,g.p.v+' '+free.p.v);
  const s=rig({v:0});s.sticks([-1,0],[1,0]);s.go(2);assert.ok(s.p.v>2,s.p.v);
});
test('In the air the feet make a spread eagle, a daffy with either foot first, and a shifty on a board',()=>{
  const shape=(l,r,o)=>{const g=rig({up:5,...o});g.sticks(l,r);g.go(.5);const seen=g.p.grabbed, spun=Math.abs(g.p.yaw), flip=Math.abs(g.p.pitch), left=g.p.stagger;g.sticks([0,0],[0,0]);g.land();assert.equal(g.p.stats.falls,0);return {seen,spun,flip,left};};
  const eagle=shape([-1,0],[1,0]), daffy=shape([0,1],[0,-1]), other=shape([0,-1],[0,1]), shifty=shape([-1,0],[1,0],{board:true});
  assert.equal(eagle.seen,'Spread eagle');assert.equal(daffy.seen,'Daffy');assert.equal(other.seen,'Daffy');assert.equal(shifty.seen,'Shifty');
  assert.ok(daffy.left>.8&&other.left<-.8);for(const s of [eagle,daffy,shifty]){assert.ok(s.spun<.2);assert.ok(s.flip<.3);}
});
test('A hand button turns its own stick into that hand while the other stick keeps the spin',()=>{
  const grab=(n,l,r)=>{const g=rig({up:7});g.sticks([0,0],[0,0]);g.go(.05);g.hit(n);g.sticks(l,r);g.go(.45);return g.p;};
  assert.equal(grab(5,[0,0],[0,0]).grabbed,'Safety');assert.equal(grab(4,[0,1],[0,0]).grabbed,'Nose');
  const p=grab(5,[1,0],[0,0]);assert.equal(p.grabbed,'Safety');assert.ok(Math.abs(p.yaw)>1.5,'kept spinning');
});
test('In one jump the hand goes from grab to grab, and the same way twice gives the harder one',()=>{
  const run=(kind,n,board,...ways)=>{const g=rig({kind,board,up:9});g.sticks([0,0],[0,0]);g.go(.05);g.hit(n);for(const [w,s] of ways){g.sticks([0,0],w);g.go(s);}return g.p.grabbed;}, up=[0,1], down=[0,-1], cuban=[-.7,-.7], side=[1,0], mid=[0,0];
  for(const [kind,n] of [['xbox',5],['radio',1]]){
    assert.equal(run(kind,n,false,[up,.4],[down,.4]).replace(/Tweaked /g,''),'Nose to Blunt');
    assert.equal(run(kind,n,false,[cuban,.1],[mid,.1],[cuban,.35]).replace(/Tweaked /g,''),'Stalefish');
    assert.equal(run(kind,n,false,[side,.1],[mid,.1],[side,.35]).replace(/Tweaked /g,''),'Liu Kang');
    assert.equal(run(kind,n,false,[side,.1],[mid,.1],[side,.35],[up,.4]).replace(/Tweaked /g,''),'Liu Kang to Nose','a new direction starts with its ordinary grab');
    assert.equal(run(kind,n,true,[cuban,.4]).replace(/Tweaked /g,''),'Method');
  }
});
test('On a board one foot alone presses its end, the other foot balances, and twisting the feet butters',()=>{
  for(const goofy of [false,true]){
    const front=goofy?1:0, one=(i,v)=>i===front===true||front===i?[v,[0,0]]:[[0,0],v];
    const put=(g,f,b)=>front===0?g.sticks(f,b):g.sticks(b,f);
    const nose=rig({board:true,goofy,v:8});put(nose,[0,1],[0,0]);nose.go(.8);assert.ok(nose.p.press>.6,'nose '+nose.p.press);
    const tail=rig({board:true,goofy,v:8});put(tail,[0,0],[0,-1]);tail.go(.8);assert.ok(tail.p.press<-.6,'tail');assert.ok(tail.p.v>5,'a tail press does not brake');tail.go(1.2);assert.equal(tail.p.stats.falls,0);
    const spin=rig({board:true,goofy,v:8});put(spin,[0,.9],[0,0]);spin.go(.5);put(spin,[.8,.7],[-.8,0]);spin.go(.6);assert.ok(Math.abs(spin.p.pivotTurn)>.6,'butter '+spin.p.pivotTurn);
  }
});
test('A board turned under you slides on the heels one way and on the toes the other',()=>{
  const slide=(d,goofy)=>{const g=rig({board:true,goofy,v:9});g.sticks([-d,0],[d,0]);g.go(1);assert.ok(g.p.plow>.8);assert.ok(g.p.v<8);return g.p.toes;};
  for(const goofy of [false,true])assert.notEqual(slide(1,goofy),slide(-1,goofy));
  assert.equal(slide(1,false),0);
});
test('On a rail the feet shove you back up',()=>{
  const f=mountain.features.find(f=>f.kind==='rail'&&!f.bonk), hold=k=>{const g=rig({course:mountain});Object.assign(g.p,{s:f.s+(f.on||0)+.5,x:f.x,rail:f,surface:'rail',v:7,tip:.25,tipV:0});g.sticks([0,k],[0,-k]);g.go(.3);return g.p.rail||g.p.tip?g.p.tip:9;};
  assert.ok(hold(1)<hold(0));assert.ok(hold(-1)>hold(0));
});
test('The Pocket: the left stick counts once it has been through the middle, and a click grabs',()=>{
  const g=rig({kind:'radio'});g.pad.axes[2]=-1;g.pad.axes[0]=.001;g.go(.5);assert.ok(Math.abs(g.p.gas)<.05,'a throttle at the bottom does not brake');
  g.sticks([0,0],[0,0]);g.go(.1);g.sticks([1,0],[-1,0]);g.go(.6);assert.ok(g.p.plow>.7);g.sticks([0,0],[0,0]);g.go(.3);
  const a=rig({kind:'radio',up:7});a.go(.05);a.hit(1);a.go(.45);assert.equal(a.p.grabbed,'Safety');
});
test('Keys can be feet too, and in a lesson or another layout nothing of this is left',()=>{
  const p=Object.assign(spawn(hill,50,0),{going:true,own:true,level:'intermediate',v:8}), k=makeKeys({drive:(x,y)=>{p.move=x;p.gas=y;},load(){},release(){},look(){}}), go=s=>{for(let i=0;i<s*60;i++){k.step(1/60,p);advance(p,hill,1/60);}};
  k.feet(true);k.press('KeyD');k.press('ArrowLeft');go(.8);assert.ok(p.plow>.8);assert.equal(p.surface,'snow','an arrow is a foot, not a grab');
  k.feet(false);k.clear();go(1);assert.equal(p.splay,0);assert.equal(p.stagger,0);
  const l=rig({plain:true});l.sticks([0,0],[1,0]);l.go(.4);assert.equal(l.p.grabbed,'Safety');assert.equal(l.p.splay,0);
});
test('You see each ski where its stick puts it, also riding backwards',()=>{
  const feet=(set,o={})=>{const g=rig({v:9,...o});g.sticks(...set);g.go(.8);return g.p;};
  assert.ok(feet([[-1,0],[1,0]]).splay>.9);assert.ok(feet([[0,1],[0,-1]],{heading:Math.PI}).stagger>.9);
});
test('The skis never go through each other or through a leg, however the feet move',async()=>{
  const {clashes}=await import('../tools/solid/measure.mjs'), THREE=await import('../public/vendor/three-0.170.0.module.min.js');
  // Seen from above, how far one ski lies over the other: the lines from tail to tip may not cross.
  const over=r=>{const [a,b,c,d]=r.boots.flatMap(b=>{b.updateMatrix();return [-r.half,r.half].map(z=>new THREE.Vector3(0,.02,z).applyMatrix4(b.matrix));}), side=(p,q,t)=>(q.x-p.x)*(t.z-p.z)-(q.z-p.z)*(t.x-p.x);
    return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;};
  const bad=[];
  for(const [name,l,to,o] of [['apart',[-1,0],[1,0],{v:4}],['apart, fast',[-1,0],[1,0],{v:14}],['together',[1,0],[-1,0],{v:9}],['left ahead',[0,1],[0,-1],{v:9}],['right ahead',[0,-1],[0,1],{v:9}],
    ['eagle',[-1,0],[1,0],{up:5}],['tips together in the air',[1,0],[-1,0],{up:5}],['daffy',[0,1],[0,-1],{up:5}],['other daffy',[0,-1],[0,1],{up:5}],['apart in switch',[-1,0],[1,0],{v:6,heading:Math.PI}]]){
    const g=rig(o), r=makeRider({sport:'ski',poles:true}), worst={};let crossed=0;
    for(let i=0;i<72;i++){if(i===6)g.sticks(l,to);if(i===48)g.sticks([0,0],[0,0]);g.go(1/60);animateRide(g.p,r,hill);r.root.updateMatrixWorld(true);if(over(r))crossed++;for(const [k,d] of Object.entries(clashes(r)))if(/ski/.test(k))worst[k]=Math.max(worst[k]||0,d);}
    if(crossed)bad.push(`${name}: crossed for ${crossed} pictures`);for(const k in worst)if(worst[k]>3)bad.push(`${name}: ${k} ${worst[k].toFixed(1)} cm`);
  }
  assert.deepEqual(bad,[]);
});
