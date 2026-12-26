import test from 'node:test';
import assert from 'node:assert/strict';
import academy from '../public/academy.js';
import setups from '../public/setups.js';
import {spawn,advance,release,loadPad,neutral} from '../public/freeride.js';
import {makeCourse,ACADEMY} from '../public/course.js';
const {LESSONS,words,makeTeacher}=academy, course=makeCourse(ACADEMY), HZ=1/60;
// The same calls hub.js gives the teacher, on the real physics.
function rig(board=false,goofy=false){
  const p=spawn(course,4,0), log=[], w=words('touch');
  const world={stats:()=>p,features:()=>course.features,clear(){neutral(p);},
    dropAt({s=4,x=0,v=0,sw=false,level='beginner'}){Object.assign(p,spawn(course,s,x),{v,going:v>0,level,board,goofy});p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.heading=p.yaw=sw?Math.PI:0;},
    hands:{drive(x,y){p.move=x;p.gas=y;},load(x,y){loadPad(p,x,y,course);},release(){release(p,course);}}};
  const T=makeTeacher(world,(e,d)=>{if(e!=='bar')log.push([e,d]);},{words:()=>w});
  return {p,T,log,world,step(){T.tick(HZ,p);advance(p,course,HZ,board,!board);}};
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
