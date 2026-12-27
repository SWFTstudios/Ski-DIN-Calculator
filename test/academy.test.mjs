import test from 'node:test';
import assert from 'node:assert/strict';
import academy from '../public/academy.js';
import {makeKeys} from '../public/keys.js';
import setups from '../public/setups.js';
import {spawn,advance,release,loadPad,neutral} from '../public/freeride.js';
import {makeCourse,ACADEMY} from '../public/course.js';
const {LESSONS,words,makeTeacher}=academy, course=makeCourse(ACADEMY), HZ=1/60;
// The same calls hub.js gives the teacher, on the real physics.
function rig(board=false,goofy=false){
  const p=Object.assign(spawn(course,4,0),{own:true}), log=[], w=words('touch');
  const world={stats:()=>p,features:()=>course.features,clear(){neutral(p);},
    dropAt({s=4,x=0,v=0,sw=false,level='beginner'}){Object.assign(p,spawn(course,s,x),{v,going:v>0,level,board,goofy});p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.heading=p.yaw=sw?Math.PI:0;},
    hands:{drive(x,y){p.move=x;p.gas=y;},load(x,y){loadPad(p,x,y,course);},release(){release(p,course);}}};
  const T=makeTeacher(world,(e,d)=>{if(e!=='bar')log.push([e,d]);},{words:()=>w});
  return {p,T,log,world,step(){p.own=true;T.tick(HZ,p);advance(p,course,HZ,board,!board);}};
}
// A pupil who copies what was shown.
const copy=(r,m)=>{const a=r.T.step.show(r.p,m.t,m);r.world.hands.drive(a.x,a.y);if(a.hand){r.world.hands.load(...a.hand);m.held=true;}else if(a.pop){if(!m.held){r.world.hands.load(0,0);m.held=true;}}else if(m.held){r.world.hands.release();m.held=false;}};

test('There are twelve lessons in three groups, and every step can show itself and be done by copying it',()=>{
  assert.equal(LESSONS.length,12);assert.deepEqual([...new Set(LESSONS.map(l=>l.group))],['Fundamentals','Freestyle training','Stick tricks']);
  for(const [board,goofy] of [[false,false],[true,false],[true,true]])for(const l of LESSONS.filter(l=>!process.env.ONLY||process.env.ONLY.includes(l.id))){
    const r=rig(board,goofy);r.T.start(l.id);let m={t:0},was='',misses=0,time=0;
    while(r.T.phase!=='end'&&time<240){
      if(r.T.phase!==was){was=r.T.phase;m={t:0};if(was==='miss'){misses++;if(process.env.SAY)console.log('miss',board,l.id,r.T.step.id,r.T.note);}}
      if(r.T.phase==='try')copy(r,m);
      m.t+=HZ;time+=HZ;r.step();if(misses>5)break;
    }
    if(process.env.SAY)console.log(board?'board':'ski',l.id,time.toFixed(0)+' s',misses,r.log.filter(x=>x[0]==='good').map(x=>x[1].note).join(' | '));
    for(const [,d] of r.log.filter(x=>x[0]==='shown'))assert.ok(d.ok,`${l.id}: the demonstration of ${d.id} misses its own goal`);
    assert.equal(r.log.filter(x=>x[0]==='shown').length,l.steps.length);
    assert.equal(r.T.phase,'end',`${board?'board':'ski'} ${l.id} stuck on ${r.T.step?.id}: ${r.T.note}`);assert.ok(misses<=1,`${l.id} missed ${misses} times: ${r.T.note}`);
  }
});

test('On a keyboard, S or W alone lands in a press and taps hold it, the way the lesson says',()=>{
  const l=LESSONS.find(l=>l.id==='presses');
  for(const board of [false,true]){
    const p0=rig(board), {p,T,world}=p0, keys=makeKeys({drive:(x,y)=>world.hands.drive(x,y),load:(x,y)=>world.hands.load(x,y),release:()=>world.hands.release()});
    const set=(k,on)=>on?keys.press(k):keys.lift(k);let time=0,misses=0,was='',rest=0;
    T.start('presses');
    while(T.phase!=='end'&&time<120){
      if(T.phase!==was){was=T.phase;if(was==='miss')misses++;for(const k of ['Space','KeyS','KeyW'])keys.lift(k);rest=.2;}
      if(T.phase==='show')T.ready();
      if((rest-=HZ)>0||T.phase!=='try')keys.step(HZ,p);
      else{
        const id=T.step.id, own=id==='nose'?'KeyW':'KeyS', other=id==='nose'?'KeyS':'KeyW';
        if(id==='land'){set('Space',p.surface==='snow'&&p.lipIn!=null&&p.lipIn<.8&&!p.popNow);const near=p.surface==='air'&&p.left<.5&&p.airTime>.4;set('KeyS',near||!!p.way&&p.balance<.2);}
        else{set('Space',true);set(own,p.low&&(p.press*(id==='nose'?1:-1)<.45||p.balance<.1));set(other,p.balance>.5);}
        keys.step(HZ,p);
      }
      time+=HZ;p0.step();
    }
    assert.equal(T.phase,'end',`${board} stuck on ${T.step?.id}: ${T.note}`);assert.ok(misses<=1,`missed ${misses}: ${T.note}`);
  }
});
