import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn,advance,pop,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {chase,makeLook,makeFollower} from '../public/views.js';
import {pack,open,makeInbox} from '../public/net.js';
const c=makeCourse(RUNS.superpipe), f=c.pipes[0], deg=180/Math.PI;
/* Drops in, points at the first wall once and then lets it run, popping at each lip if asked. */
function run({level='beginner',board=false,pops=true,each=()=>{}}={}){
  const p=Object.assign(spawn(c,4,0),{going:true,level,v:2,board}), airs=[];let was='snow',aimed=0;
  for(let t=0;t<80&&!p.done;t+=1/60){
    if(p.pipe&&!aimed&&p.s>f.s+20){p.move=1;aimed=1;}
    if(aimed===1&&p.surface==='air'){p.move=0;aimed=2;}
    if(pops&&p.toLip!=null&&p.toLip<.12&&!p.windup)pop(p,c);
    advance(p,c,1/60,board);
    if(p.pipe&&p.surface==='air'){if(was!=='air')airs.push({high:0,side:Math.sign(p.x)});const a=airs.at(-1);a.high=Math.max(a.high,p.y-c.base(p.s)-f.tall);a.time=p.airTime;}
    was=p.surface;each(p,t);
  }
  return {p,airs};
}
test('The superpipe is the size the FIS halfpipe rules ask for',()=>{
  const s=f.s+90, floor=c.height(s,f.x);
  assert.equal(f.half*2,20);assert.ok(f.half*2>=19&&f.half*2<=21);
  for(const side of [-1,1]){
    assert.ok(Math.abs(c.height(s,f.x+side*(f.half+1))-floor-6.7)<.05);
    const steep=Math.atan((c.height(s,f.x+side*9.98)-c.height(s,f.x+side*9.9))/.08)*deg;assert.ok(steep>78&&steep<88,'nearly upright at the lip: '+steep);
  }
  const fall=Math.atan(-c.pitch(s))*deg;assert.ok(fall>=17&&fall<=19,fall);
  assert.ok(f.end-23>150,'more than 150 m of full wall');
});
for(const board of [false,true])for(const level of ['beginner','intermediate','advanced'])
  test(`${board?'A snowboarder':'A skier'} (${level}) links airs from wall to wall and rides out`,()=>{
    const {p,airs}=run({level,board});
    assert.ok(p.done);assert.equal(p.stats.falls,0);assert.ok(airs.length>=4&&airs.length<=7,airs.length);
    airs.slice(1).forEach((a,i)=>assert.equal(a.side,-airs[i].side,'the walls take turns'));
    for(const a of airs){assert.ok(a.high>1&&a.high<7,`${a.high} m over the lip`);assert.ok(a.time>.9&&a.time<2.7,a.time+' s');}
    assert.ok(p.points>0);
  });
test('Popping at the lip goes higher than just riding off it',()=>{
  const top=o=>Math.max(...run(o).airs.map(a=>a.high));
  assert.ok(top({pops:true})>top({pops:false})+.4);
});
test('Feet stay on the wall, and nothing about the rider jumps while the wall turns up',()=>{
  const r=makeRider({sport:'ski'});let was=null, worst=0, far=0;
  run({each(p){
    animateRide(p,r,c);r.root.updateMatrixWorld(true);
    const at=r.root.position.clone(), q=r.root.quaternion.clone();
    if(was&&p.pipe){worst=Math.max(worst,at.distanceTo(was.at)*60-p.v);far=Math.max(far,q.angleTo(was.q)*60);if(process.env.DBG&&q.angleTo(was.q)*60>9)console.log(p.s.toFixed(1),p.surface,p.airTime.toFixed(2),p.left.toFixed(2),'wall',p.wall.toFixed(2),'turn',p.turn.toFixed(2),'yaw',p.yaw.toFixed(2),(q.angleTo(was.q)*60).toFixed(1),p.msg);}
    was={at,q};
  }});
  assert.ok(worst<9,worst+' m/s faster than the ride');assert.ok(far<14,far+' rad/s');r.dispose();
});
test('Every chase camera stays out of the snow and keeps you in the picture',()=>{
  for(const view of ['near','mid','far','filmer']){
    const look=makeLook(), trail=makeFollower();
    run({each(p){
      trail.step(1/60,p);if(!p.pipe)return;
      const s=chase(view,p,c,c.height,p.x,0,look,false,false,trail), [x,y,z]=s.eye;
      assert.ok(y>c.height(z,x)+.4,view+' is under the snow');
      const to=[p.x-x,p.y+.8-y,p.s-z], aim=s.at.map((v,i)=>v-s.eye[i]), n=Math.hypot(...to), m=Math.hypot(...aim);
      assert.ok(n>1.5&&n<16,view+' '+n);
      assert.ok(Math.acos(Math.min(1,to.reduce((k,v,i)=>k+v*aim[i],0)/n/m))*deg<22,view);
    }});
  }
});
test('Friends online see you lean with the wall',()=>{
  let tried=0;
  run({each(p,t){
    if(!p.pipe||Math.abs(p.wall)<1||tried++)return;
    const box=makeInbox(), q=spawn(c,0,0);box.add(open(pack(p,c,t),c),t);assert.ok(box.play(q,t+.1,c));
    assert.ok(Math.abs(q.wall-p.wall)<.01);assert.ok(Math.hypot(q.x-p.x,q.y-p.y)<.6);
  }});
  assert.ok(tried);
});
test('a hand on the lip stays where you put it, and you drop back in on your board',async()=>{
  const {MOVES}=await import('../public/movelist.js'), {animateRide}=await import('../public/freeride.js'), {makeRider}=await import('../public/rider.js'), THREE=await import('../public/vendor/three-0.170.0.module.min.js');
  const m=MOVES.find(m=>m.id==='b-handplant'), c=m.hill();
  for(const goofy of [false,true])for(const v of [12,12.6,14]){
    const p=Object.assign(spawn(c,80,-4),{going:true,own:true,board:true,goofy},m.start(),{v}), r=makeRider({sport:'board',goofy}), mem={};let held=0, worst=0;
    for(let t=0;t<6&&!m.to(p,t,mem);t+=1/120){
      m.act(p,c,t,mem);advance(p,c,1/120,true);animateRide(p,r,c);
      if(p.planting&&p.plant>.995&&p.plantT>.45){r.root.updateMatrixWorld(true);held++;worst=Math.max(worst,r.hands[goofy?0:1].localToWorld(new THREE.Vector3(0,-.05*r.H,0)).distanceTo(new THREE.Vector3(p.plantX+c.centre(p.plantS),p.plantY,p.plantS)));}
    }
    assert.ok(held>90,`${v} m/s: on the hand for ${held} steps`);assert.ok(worst<.08,`the palm is ${(worst*100).toFixed(1)} cm from its place`);
    assert.equal(p.stats.falls,0);assert.ok(p.pipe,'back in the pipe');assert.match(p.msg,/^Handplant/);
  }
});
