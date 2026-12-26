import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {makeMarker,rewind} from '../public/marker.js';
import {spawn,advance} from '../public/freeride.js';
import {plainSlope,makeCourse,RUNS} from '../public/course.js';
const {SETUPS}=createRequire(import.meta.url)('../public/setups.js');
const ride=(p,course,s,each)=>{for(let i=0;i<s*60;i++){advance(p,course,1/60,p.board);each?.();}};
test('Going back gives the same place, speed, direction, time and points',()=>{
  const hill=plainSlope(12), m=makeMarker(), p=Object.assign(spawn(hill,40,2),{v:13,going:true,own:true,move:.4,points:300});
  ride(p,hill,.5,()=>m.watch(p,'x',hill));assert.ok(m.set());
  const p0=p.vy, was={s:p.s,x:p.x,v:p.v,turn:p.turn,time:p.time}, q=spawn(hill,p.s,p.x);p.points=900;ride(p,hill,3);
  rewind(q,m.at,hill);assert.ok(Math.abs(q.vy-p0)<.2,'follows the slope');for(const k in was)assert.ok(Math.abs(q[k]-was[k])<1e-9,k);assert.equal(q.points,300);
  ride(q,hill,.2);assert.equal(q.surface,'snow');assert.ok(Math.abs(q.v-was.v)<1.5,'keeps its speed');assert.equal(q.fix,null);
});
test('Set in the air, on a rail or after a fall, it marks the run-in',()=>{
  const hill=plainSlope(12), m=makeMarker(), p=Object.assign(spawn(hill,40,0),{v:12,going:true});m.watch(p,'x',hill);
  for(const odd of [{surface:'air'},{surface:'rail',rail:{}},{tumble:.4},{lost:1},{sim:{}},{down:.9},{foot:true},{done:true}]){m.watch({...spawn(hill,90,3),...odd},'x',hill);assert.equal(m.here().s,40);}
  m.fresh();assert.equal(m.set(),false);
});
test('Coming back switch stays switch, and tries do not change the marker',()=>{
  const hill=plainSlope(12), m=makeMarker(), p=Object.assign(spawn(hill,40,0),{v:12,going:true,heading:Math.PI,yaw:Math.PI});m.watch(p,'x',hill);m.set();
  for(let n=0;n<3;n++){const q=spawn(hill,40,0);rewind(q,m.at,hill);assert.ok(Math.cos(q.yaw)<-.99);q.stats.tricks=5;assert.equal(m.at.stats.tricks,0);}
});
test('A marker before each jump of the park launches the same way every time',()=>{
  const park=makeCourse(RUNS.laps), p=Object.assign(spawn(park,4,0),{v:8,going:true}), m=makeMarker();let n=0, up=false;
  for(let i=0;i<60*40&&!p.done;i++){m.watch(p,'laps',park);advance(p,park,1/60,p.board);
    const off=p.surface==='air'&&!up;up=p.surface==='air';if(off&&n<4){n++;m.set();const go=()=>{const q=spawn(park,m.at.s,m.at.x);rewind(q,m.at,park);ride(q,park,1);return [q.s,q.y];};assert.deepEqual(go(),go());}}
  assert.ok(n>0);
});
test('Every layout has the marker, and a button you gave to something else stays yours',()=>{
  for(const [name,L] of Object.entries({...SETUPS.KEYLAYOUTS,...SETUPS.PADLAYOUTS}))assert.equal(L.map.spot?.length,1,name);
  const k=SETUPS.forKeys({layout:'standard',map:{sound:['KeyG']}});assert.deepEqual(k.map.sound,['KeyG']);assert.deepEqual(k.map.spot,[]);
});
test('After a crash that throws your gear, going back puts it all on again',()=>{
  const hill=plainSlope(12), m=makeMarker(), p=Object.assign(spawn(hill,40,0),{v:16,going:true});m.watch(p,'x',hill);m.set();
  Object.assign(p,{surface:'air',vy:6,y:p.y+5,yaw:1.6,pitch:2,spin:9});for(let i=0;i<180;i++){advance(p,hill,1/60,p.board);m.watch(p,'x',hill);}
  assert.ok(p.stats.falls>0,'it was a crash');
  Object.assign(p,spawn(hill,m.at.s,m.at.x));rewind(p,m.at,hill);
  assert.ok(!p.lost&&!p.sim&&!p.tumble&&!p.fix);assert.equal(p.stats.falls,0);
  ride(p,hill,1);assert.equal(p.surface,'snow');assert.ok(p.v>14&&p.stats.falls===0);
});
