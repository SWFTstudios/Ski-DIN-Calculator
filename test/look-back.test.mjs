import {test} from 'node:test';import assert from 'node:assert/strict';import {createRequire} from 'node:module';
import {makeLook} from '../public/views.js';import {REACH,facing,turnHead} from '../public/neck.js';
const {LINK}=createRequire(import.meta.url)('../public/link.js'), {SETUPS}=createRequire(import.meta.url)('../public/setups.js');
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), rider=o=>({yaw:0,turn:0,rate:0,spin:0,flip:0,pivotRate:0,slash:0,surface:'snow',board:false,...o});
const settle=(p,s=1)=>{for(let i=0;i<s*60;i++)turnHead(p,1/60);return p;};
test('looking back puts the camera on your other side and leaves the way you walk alone',()=>{
  const l=makeLook();assert.equal(l.seen(false,false),l);l.a=.4;l.back=true;
  assert.ok(Math.abs(Math.abs(wrap(l.seen(false,false).a-l.a))-Math.PI)<1e-9);assert.equal(l.a,.4);
  assert.equal(l.seen(true,false),l,'in your goggles the head turns instead');assert.notEqual(l.seen(true,true),l);
});
test('in your goggles the head turns up the hill, no further than a neck goes, and comes back',()=>{
  for(const o of [{},{board:true},{board:true,goofy:true},{yaw:Math.PI},{turn:.5,yaw:.5}]){
    const p=settle(rider(o));assert.ok(Math.abs(wrap(facing(p)-p.turn))<.75,'ahead first');
    p.peek=true;settle(p);const off=Math.abs(wrap(facing(p)-p.turn-Math.PI));
    assert.ok(Math.abs(p.neck)<=REACH+1e-6&&off<Math.PI-REACH+.02,JSON.stringify(o)+off);
    const side=Math.sign(p.neck);for(let i=0;i<120;i++){p.turn=p.yaw=(o.yaw||0)+.1*Math.sin(i/5);if(o.yaw)p.turn=.1*Math.sin(i/5);turnHead(p,1/60);if(Math.abs(p.neck)>1)assert.equal(Math.sign(p.neck),side,'stays over one shoulder');}
  }
  const p=settle(rider());p.peek=true;settle(p);p.peek=false;settle(p);assert.ok(Math.abs(p.neck)<.05);
});
test('a spin, a rail or a fall keeps your eyes where they belong',()=>{
  for(const o of [{surface:'air',spin:5,startYaw:0,left:.5},{rail:{}},{tumble:1}]){const a=settle(rider(o),.3), b=settle(rider({...o,peek:true}),.3);assert.equal(a.neck,b.neck);}
});
test('a still finger on the phone’s camera pad looks back until it lifts, a sliding one never does',()=>{
  const S={x:0,y:0,hx:0,hy:0,held:false,taps:0,tx:0,ty:0};let on=false,x=0;const w=LINK.swipes(a=>{x+=a;},v=>{on=v;});let n=0;
  const at=(s,k=1)=>{w.hear(LINK.open(LINK.pack(++n,{...S,...s})));for(let i=0;i<k;i++)w.step(.016);};
  at({turn:true},10);assert.equal(on,false,'not at once');at({turn:true},15);assert.equal(on,true);at({turn:true,tx:60},5);assert.equal(x,0,'and it holds');at({tx:60},2);assert.equal(on,false);
  at({turn:true,tx:60},2);at({turn:true,tx:90},60);assert.equal(on,false);assert.ok(Math.abs(x-30)<.1);at({tx:90},2);
  at({turn:true,tx:90},25);assert.equal(on,true);w.forget();assert.equal(on,false);
});
test('every keyboard layout has a key for it, and nothing else uses that key',()=>{
  for(const id in SETUPS.KEYLAYOUTS){const {map}=SETUPS.forKeys({layout:id}), k=map.back[0];assert.ok(k,id);assert.deepEqual(Object.keys(map).filter(a=>map[a].includes(k)),['back'],id);}
  for(const id of ['standard','feet','southpaw','buttons']){const {map}=SETUPS.PADLAYOUTS[id], b=map.back[0];assert.deepEqual(Object.keys(map).filter(a=>map[a].includes(b)),['back'],id);}
});
test('the game still has every link of it, after merges with other work',async()=>{
  const {readFile}=await import('node:fs/promises'), src=async f=>String(await readFile(new URL('../public/'+f,import.meta.url)));
  const world=await src('world.js'), split=await src('split.js'), hub=await src('hub.js'), party=await src('party.js'), replay=await src('replay.js');
  assert.match(world,/\n\s+back\(on\) \{ wantBack/,'the world takes the ask');assert.match(world,/lookBack\(dt\)/,'and looks every frame');assert.match(world,/keepStill\(\)/,'a still finger asks');assert.match(world,/letGo\(\); finger = px = null/,'lifting it ends it');
  assert.match(split,/\n\s+back\(on\)\{/,'each split screen seat has it');assert.match(split,/p\.peek=q\.gaze\.back/);
  assert.match(hub,/W\.back\('flip'\)/);assert.match(hub,/back:on=>W\?\.back\(/,'a phone as controller');assert.match(party,/q\.act\.back\(/);assert.match(replay,/'peek'/);
});
