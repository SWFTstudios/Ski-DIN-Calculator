// What you ride on shows in the body, and changes nothing about where or how fast you go (public/surfaces.js).
import test from 'node:test';
import assert from 'node:assert/strict';
import {UNDER,surfacePose,crudOf,feelUnder,grainOf,snag,pillow} from '../public/surfaces.js';
import {plainSlope,makeCourse} from '../public/course.js';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {moveById,rideMove} from '../public/movelist.js';
import {makePlayer} from '../public/replay.js';
// Where hips, shoulders and feet are, measured along the hill and straight up from it, in metres from the middle of the boots.
function look(id,times){
  const {tape,course}=rideMove(moveById(id)), board=id.startsWith('b-'), p=spawn(course,0,0), r=makeRider({sport:board?'board':'ski'}), play=makePlayer(tape), out=[];
  for(let t=0;out.length<times.length;t+=1/60){play(p,t,course);animateRide(p,r,course,1/60);if(t<times[out.length])continue;
    const b=r.bones15(), a=Math.atan(p.grade||0), mid=(i,j)=>[0,1,2].map(n=>(b[i][n]+b[j][n])/2), feet=mid(11,12), tips=mid(13,14), at=q=>({along:(q[2]-feet[2])*Math.cos(a)+(q[1]-feet[1])*Math.sin(a),up:(q[1]-feet[1])*Math.cos(a)-(q[2]-feet[2])*Math.sin(a)});
    out.push({hips:at(mid(0,1)),shoulders:at(mid(2,3)),hands:at(mid(7,8)),tips:at(tips),apart:Math.hypot(...b[11].map((v,n)=>v-b[12][n])),sink:p.sink});}
  return out;
}
const mean=(l,f)=>l.reduce((v,o)=>v+f(o),0)/l.length, T=[1,1.4,1.8,2.2,2.6,3];
test('in powder the hips sit a little behind the boots, more on a snowboard than a skier\'s chest allows, and never far back',()=>{
  for(const id of ['powder-float','b-powder-float']){const hips=mean(look(id,T),o=>o.hips.along);assert.ok(hips<-.03&&hips>-.14,id+' '+hips);}
  assert.ok(mean(look('b-powder-float',T),o=>o.shoulders.along)<-.03);
  assert.ok(mean(look('powder-float',T),o=>o.hands.along)>.12,'hands in front');
});
test('the pillows lift you and let you down, and turns press you in and float you out',()=>{
  const span=l=>Math.max(...l.map(o=>o.sink))-Math.min(...l.map(o=>o.sink)), many=Array.from({length:30},(_,i)=>1+i*.1);
  assert.ok(span(look('powder-float',many))>.08);
  const turns=look('powder',many);assert.ok(span(turns)>.2);
  const low=turns.filter(o=>o.sink>.17), high=turns.filter(o=>o.sink<.03);assert.ok(low.length&&high.length&&mean(high,o=>o.hips.up)>mean(low,o=>o.hips.up)+.12);
  for(let s=0;s<200;s+=.7)assert.ok(Math.abs(pillow(s,3))<=1);
});
test('feet are close in powder and wide on ice',()=>{
  const wide=mean(look('ice',T),o=>o.apart), close=mean(look('powder',T),o=>o.apart);assert.ok(wide>close+.08,wide+' '+close);
});
test('bark is rougher than concrete, concrete than steel, and only rough things tug',()=>{
  const rail={kind:'rail'}, log={kind:'rail',log:true,tube:true,s:5}, ledge={kind:'rail',box:true,solid:true,ledge:true,s:5}, most=f=>{let m=0;for(let s=5;s<25;s+=.05)m=Math.max(m,snag(f,s));return m;};
  assert.ok(grainOf(log)>grainOf(ledge)&&grainOf(ledge)>grainOf(rail));assert.equal(most(rail),0);assert.ok(most(log)>.4&&most(ledge)>.4&&most(log)<=1);
  assert.equal(snag(log,9.3),snag(log,9.3));
});
test('deep snow grabs the skis as you ride in, and lets go as you ride out',()=>{
  const p={...UNDER,surface:'snow',soft:0,v:12,s:0,x:0}, c={};
  feelUnder(p,c,.016);assert.equal(p.lurch,0);p.soft=1;feelUnder(p,c,.016);assert.ok(p.lurch>.8);
  for(let i=0;i<200;i++)feelUnder(p,c,.016);assert.ok(Math.abs(p.lurch)<.02);
  p.soft=0;feelUnder(p,c,.016);assert.ok(p.lurch<-.8);assert.ok(crudOf(.45)>.9&&crudOf(0)===0&&crudOf(1)===0);
});
test('ice lies where the hill is steep, and never in soft snow or in front of a jump',()=>{
  const jump={kind:'jump',name:'J',s:300,x:0,h:1.2,angle:18,table:6,land:20,width:6,step:6}, way=deg=>({grade:[[-60,deg],[600,deg]],length:600,finish:560,width:[[0,40],[600,40]],powder:[[100,200,-20,20,1]],features:[jump],ice:1});
  const steep=makeCourse(way(20)), flat=makeCourse({...way(6),features:[]});let most=0;
  for(let s=0;s<600;s+=2)for(let x=-15;x<=15;x+=3){assert.equal(flat.ice(s,x),0);const k=steep.ice(s,x);assert.ok(k>=0&&k<=1);most=Math.max(most,k);if(steep.snow(s,x)>.2)assert.equal(k,0);if(Math.abs(x)<4&&s>280&&s<300)assert.ok(k<.01);}
  assert.ok(most>.9);assert.equal(plainSlope(20).ice,undefined);
});
test('ice changes how you look and not where you go',()=>{
  const run=ice=>{const c={...plainSlope(16),...(ice?{ice:()=>1}:{})}, p=Object.assign(spawn(c,60,0),{own:true,going:true,level:'intermediate',v:10,vy:0});p.grade=c.pitch(60);p.y=c.height(60,0);
    for(let t=0;t<4;t+=1/120){p.move=.5*Math.sin(t*2.5);p.gas=0;advance(p,c,1/120,false,true);}return p;}, a=run(false), b=run(true);
  assert.ok(b.icy>.9&&a.icy===0);for(const k of ['s','x','v','turn','tip'])assert.equal(a[k],b[k],k);
});
test('heli-ski snow lies deep but rides as fast as before: where you are and how fast is the same as if it were shallow',async()=>{
  const {loadRun,RUNS}=await import('../public/course.js');await loadRun('heliroam');const c=makeCourse(RUNS.heliroam), shallow={...c,snow:c.firm,firm:undefined};
  for(const board of [false,true]){
    const [a,b]=[c,shallow].map(c=>{const p=Object.assign(spawn(c,900,-730),{going:true,own:true,base:0,v:10}), v=[];for(let i=0;i<480;i++){p.move=.55*Math.cos(i/60*2*Math.PI/3);advance(p,c,1/60,board);v.push([p.s,p.x,p.v]);}return {v,p};});
    a.v.forEach((q,i)=>q.forEach((n,j)=>assert.ok(Math.abs(n-b.v[i][j])<1e-9,`${board} ${i} ${j}: ${n} ${b.v[i][j]}`)));assert.ok(a.p.soft>.8&&b.p.soft<.6);
  }
});
test('in powder turns the tips are far higher on the way up than on the way down, one ski a little before the other, and shallow snow changes nothing',()=>{
  const tip=(board,soft,way,lean=0)=>{const p={surface:'snow',soft,sink:.1,v:10,chop:0,plunge:0,slash:0}, m={}, pose=()=>({pitch:[0,0],crouch:.3,arms:0,hipX:0,tilt:0,shift:0,lean:0,footZ:[0,0],plant:[0,0],lift:[0,0],wide:0});let q;
    for(let i=0;i<20;i++){p.sink-=way*.45/60*.8;q=pose();surfacePose(p,q,{board,side:1,sticks:!board,calm:1,lean},m,1/60);}return q.pitch.map(v=>-v);};
  for(const board of [false,true]){assert.ok(tip(board,1,1)[0]-tip(board,1,-1)[0]>.15);assert.ok(tip(board,1,1)[0]<.75,'no wheelie');assert.equal(Math.abs(tip(board,.1,1)[0]),0);}
  const [a,b]=tip(false,1,1,.5);assert.ok(Math.abs(a-b)>.04&&Math.abs(a-b)<.1);
});
