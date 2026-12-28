import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,rideMove} from '../public/movelist.js';
import {HOPON,getOn,shouldersOn,edgeOn,hopPose,lookOn} from '../public/hopon.js';

const watch=id=>{const m=MOVES.find(m=>m.id===id), act=m.act, rows=[];m.act=(p,c,t,mem)=>{act(p,c,t,mem);const f=c.rails[0];rows.push({t,surface:p.surface,x:p.x,turn:p.turn,y:p.y,h:p.y-c.height(p.s,p.x),over:p.y-c.railY(f,Math.max(p.s,f.s+f.on)),yaw:p.yaw,low:p.low,slash:p.slash,crouch:p.crouch,flown:p.airTime,ready:p.onReady,set:p.onSet,push:p.onPush,air:p.onAir,k:p.onK,by:p.onBy,shoulders:p.shoulders});};try{const r=rideMove(m);return {rows,r};}finally{m.act=act;}};
const board=(o={})=>({board:true,goofy:false,foot:false,surface:'snow',slip:false,approach:null,low:false,move:0,edge:0,airTime:0,...HOPON,...o});
const flat=()=>({crouch:.4,lean:0,hipX:0,tilt:0,twist:0,look:1.05,pitch:[0,0]});

for(const id of ['b-lipslide-back','b-boardslide','b-boardslide-front','b-fifty'])test(id+' is popped, not slid sideways onto the steel',()=>{
  const {rows,r}=watch(id), up=rows.findIndex(q=>q.surface==='air');
  assert.equal(r.falls,0);
  const before=rows.slice(0,up), low=before.filter(q=>q.low).length/120, air=rows.slice(up).filter((q,i,a)=>a.slice(0,i+1).every(q=>q.surface==='air'));
  assert.ok(low>.25&&low<.7,'crouched for '+low);
  assert.ok(before.at(-1).crouch>.7,'low before the pop');
  assert.ok(before.every(q=>Math.abs(q.slash)<.05),'the board runs straight into it');
  assert.ok(Math.max(...air.map(q=>q.over))>.12,'clears the steel');
  assert.ok(air.length/120>.45&&air.length/120<.75,'air '+air.length/120);
  if(id!=='b-fifty'){
    const side=Math.sign(before.at(-1).x);assert.ok(Math.abs(before.at(-1).turn)>.1&&Math.sign(before.at(-1).turn)===-side,'comes in at an angle');
    // It crosses at an even speed: no step is more than twice the average one.
    const steps=air.slice(1).map((q,i)=>Math.abs(q.x-air[i].x)), mean=steps.reduce((a,b)=>a+b,0)/steps.length;assert.ok(Math.max(...steps)<2.1*mean);
    assert.ok(before.at(-1).ready>.8&&Math.abs(before.at(-1).set)>.9);
    assert.equal(Math.sign(before.at(-1).shoulders),-Math.sign(before.at(-1).set),'the shoulders are wound the other way');
  }
});
test('a turn to the chest side leaves off the toes, to the back off the heels, and goofy is the mirror of it',()=>{
  const p=board({low:true,onWay:-1});for(let i=0;i<60;i++)getOn(p,1.2,5,1/120);
  assert.ok(p.onReady>.9&&p.onSet<-.9);
  assert.ok(edgeOn(p)<-.2);assert.ok(shouldersOn(p,0)>.4);
  const regular=flat(), goofy=flat();hopPose(p,regular,1,1);hopPose({...p,onSet:-p.onSet},goofy,-1,1);
  assert.ok(regular.crouch>.65&&regular.lean>.2);
  assert.ok(Math.abs(regular.lean-goofy.lean)<1e-9&&Math.abs(regular.hipX+goofy.hipX)<1e-9);
  for(const n of ['x','y','z'])assert.ok(Math.abs(regular.hands[0][n]-goofy.hands[1][n])<1e-9);
});
test('the head turns to the rail before the pop, over the shoulder when it is behind',()=>{
  const p=board({low:true});for(let i=0;i<60;i++)getOn(p,1.4,3,1/120);
  const pose=flat();lookOn(p,pose,1);assert.ok(pose.look>1.05);assert.ok(pose.nod>.05);
  const q=board({low:true});for(let i=0;i<60;i++)getOn(q,-1.4,3,1/120);const other=flat();lookOn(q,other,1);assert.ok(other.look<1.05);
});
test('the nose leaves first, then the knees come up and the legs reach down again',()=>{
  const at=(k,push,air)=>{const pose=flat();hopPose(board({onK:k,onPush:push,onAir:air,onSet:-1,onBy:1}),pose,1,1);return pose;};
  assert.ok(at(0,1,.2).pitch[0]<-.2);assert.ok(at(0,1,.2).crouch<.25);
  assert.ok(at(.42,0,1).crouch>.85);assert.ok(at(.98,0,1).crouch<.55);
  assert.ok(at(.62,0,1).pitch[0]>0,'on a lipslide the back foot lifts the tail over');
});
test('nothing of it on skis, on foot or with no rail about',()=>{
  const p={...board({low:true}),board:false};getOn(p,1,3,1/60);assert.equal(p.onReady,0);
  const q=board({low:true});getOn(q,null,null,1/60);assert.equal(q.onReady,0);
  const pose=flat();hopPose(q,pose,1,1);assert.deepEqual(pose,flat());
});
test('in a ski tail press the free leg goes with the body: both tips up, and only the ski on the rail is bent',async()=>{
  const {steelPose}=await import('../public/steel.js');
  const p=press=>({planted:1,turnK:0,swung:0,turnDir:0,coil:0,unweigh:0,footfall:0,pair:0,slim:1,stood:1,refoot:0,sway:1,tipV:0,tip:.1,v:8,press,rail:{},drop:0,absorb:0,bridged:0,pedal:0,rock:0,pedalV:0,seesaw:0});
  const pose=press=>{const o={crouch:.4,lean:0,hipX:0,pitch:[0,0],flexion:[1,1]};steelPose(p(press),o,0,1,[0,0],1.75,1);return o;};
  const tail=pose(-1), nose=pose(1), free=tail.dangling.findIndex(v=>v>.9);assert.ok(free>=0);
  assert.ok(Math.abs(tail.steps[free].pitch-tail.steps[1-free].pitch)<.08,'same angle as the other leg');
  assert.ok(Math.abs(tail.steps[free].lift)<Math.abs(nose.steps[free].lift));
  assert.equal(tail.flexion[free],0);
});
