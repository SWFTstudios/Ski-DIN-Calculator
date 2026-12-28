// Hands, gear and other people while you are on foot: nothing jumps, nothing is walked through, and what you put down stays where you put it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,animateRide,haul,regrip} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {makeRider,restAs} from '../public/rider.js';
import {MOVES,rideMove} from '../public/movelist.js';
import {makePlayer} from '../public/replay.js';
import {GRIPS,gripName,freeHand,wayOf,sideOf} from '../public/handling.js';
const DT=1/60, L=Math.PI/2, flat=plainSlope(0);
const bar=(h,o={})=>plainSlope(0,[{kind:'rail',name:'bar',s:59.4,x:0,w:.07,h,bare:true,street:true,parts:[['down',9]],...o}]);
const person=(o={})=>{const p=spawn(o.course||flat,60,0);delete o.course;return Object.assign(p,{level:'advanced',own:true,foot:true,surface:'foot',kit:{s:60,x:0,turn:0,heading:0},gas:0},o);};
const go=(p,c,t,each)=>{for(let i=0;i<t/DT;i++){advance(p,c,DT,p.board,!p.board);each?.(i*DT);}};
const at=(r,v)=>v.clone().applyMatrix4(r.body.matrixWorld);

for(const m of MOVES.filter(m=>m.group==='about'||m.group==='carry'||m.id==='sit'||m.id==='crawl'))test(`${m.id}: no joint and no gear jumps`,()=>{
  const ride=rideMove(m), c=ride.course, q=spawn(c,0,0), play=makePlayer(ride.tape), r=makeRider({sport:m.sport});let was=null, on=null; // stepping in, arms and knees go from walking to riding in one go, as before
  for(let t=0;t<ride.length;t+=DT){play(q,t,c);animateRide(q,r,c);r.root.updateMatrixWorld(true);
    const j=r.joints(), now=[j.neck,j.hip,...j.knees,...j.feet,...j.hands].map(v=>at(r,v));assert.ok(now.every(v=>Number.isFinite(v.x+v.y+v.z)),'a real pose at '+t.toFixed(2));
    if(was&&!q.tumble)now.forEach((v,i)=>{const sp=v.distanceTo(was[i])/DT;assert.ok(sp<(i<2||q.foot===on?17:99)+q.v*.4,`joint ${i} snaps at ${sp.toFixed(1)} m/s, ${t.toFixed(2)} s`);});was=now;on=q.foot;}
});
for(const board of [false,true])test(`Every way to carry your ${board?'board':'skis'}, one after the other, and back to the first`,()=>{
  const p=person({board,haul:true}), names=new Set();
  for(let i=0;i<(board?5:6);i++){names.add(gripName(p));assert.equal(freeHand(p),board&&wayOf(p.gripB)===2?0:-sideOf(p.gripB));p.waits=0;regrip(p);assert.ok(/^(Skis|Board) /.test(p.msg));go(p,flat,1.2);assert.equal(p.gripB,p.grip);assert.equal(p.gripT,1);}
  assert.equal(p.grip,0);assert.equal(names.size,board?5:6);assert.equal(GRIPS.ski.length,GRIPS.board.length);
});
test('Waiting with skis, they stand on their tails beside you, and come up again when you walk',()=>{
  const p=person({haul:true});go(p,flat,5);assert.equal(wayOf(p.gripB),3);p.gas=1;go(p,flat,1.5);assert.equal(wayOf(p.gripB),0);assert.ok(p.v>1.15);
});
test('Skis are stood in the snow in front of you, a board is laid on its bindings, and either leans on a wall in reach',()=>{
  for(const board of [false,true]){
    const p=person({board,haul:true});haul(p,flat);go(p,flat,1.4);assert.equal(p.haul,false);assert.equal(p.kit.up,board?0:1);assert.equal(p.kit.over,board?1:0);assert.ok(Math.hypot(p.kit.s-p.s,p.kit.x-p.x)<.5);
    haul(p,flat);go(p,flat,1.4);assert.equal(p.haul,true);
    const c=bar(1.25,{w:3,box:true,solid:true,ledge:true}), q=person({course:c,board,haul:true,s:64,x:-2.2,turn:L,yaw:L,view:L});haul(q,c);go(q,c,1.4);assert.equal(q.kit.wall,1);assert.ok(q.kit.x<-1.5&&q.kit.x>-2.05,'against it, not in it: '+q.kit.x);
  }
});
test('What stands in the snow has its tails in it and its tips up',()=>{
  const g=makeRider({sport:'ski'}).leave(), kit={up:1,over:0,lean:.07,wall:0};restAs(g,kit,new THREE.Quaternion(),0);g.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(g);assert.ok(box.min.y>-.25&&box.min.y<0,'tails '+box.min.y);assert.ok(box.max.y>1.4,'tips '+box.max.y);
});
test('You go down far enough for a bar at head height, and stand up behind it',()=>{
  for(const h of [1.35,1.5,1.65]){const c=bar(h), p=person({course:c,s:64,x:-2,turn:L,yaw:L,view:L,gas:1}), r=makeRider({sport:'ski'});let least=9, most=0;
    go(p,c,4.6,()=>{assert.equal(p.act,0);animateRide(p,r,c);r.root.updateMatrixWorld(true);const j=r.joints(), top=at(r,j.head||j.neck);if(Math.abs(p.x)<.12){least=Math.min(least,h-top.y);}most=Math.max(most,p.duck);});
    assert.ok(p.x>1,'through, x '+p.x);assert.ok(most>.02,'down '+most);assert.ok(least>(r.joints().head?.1:.2),`${h}: room ${least.toFixed(2)}`);assert.ok(p.duck<.02);}
});
test('In a crowd the near shoulder goes back, and you never stand inside anyone',()=>{
  const one={s:63,x:.42}, p=person({gas:1,folk:[one]});let turned=0, near=9;go(p,flat,4.3,()=>{turned=Math.max(turned,Math.abs(p.past));near=Math.min(near,Math.hypot(p.s-one.s,p.x-one.x));});
  assert.ok(turned>.3,'turned '+turned);assert.ok(near>.4,'near '+near);assert.ok(p.s>65&&p.past===0);
});
test('Hands go into pockets when you say so, come out to run, and leave room for a cup',()=>{
  const p=person();regrip(p);go(p,flat,1);assert.equal(p.pocket,1);p.gas=1;go(p,flat,1);assert.equal(p.pocket,1,'a walk is fine');p.jog=true;go(p,flat,1);assert.equal(p.pocket,0);p.jog=false;p.run=false;p.gas=0;p.item=1;go(p,flat,2);assert.equal(p.pocket,0);
});
test('Standing about, you do small things by yourself, and stop when you walk off',()=>{
  const p=person({}), seen=new Set();go(p,flat,60,()=>{if(p.idle)seen.add(p.idle);});assert.ok(seen.size>=3,[...seen].join());p.gas=1;go(p,flat,1.6);assert.equal(p.idle,0);assert.ok(p.v>1.3);
});
