// Over the top of a big mound, laid out along the snow: see public/sweep.js.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {makeRider} from '../public/rider.js';
import {jolts} from '../tools/solid/measure.mjs';
import './fixtures/load-runs.mjs';
const course=makeCourse(RUNS.rukapark), whale=course.features.find(f=>f.name==='Big whale');
function ride({x=2.3,v=10.5,drive,board=true,goofy=false,secs=4},look){
  const p=Object.assign(spawn(course,whale.s-8,x),{own:true,going:true,level:'intermediate',board,goofy,v}), out=[];
  for(let t=0;t<secs;t+=1/60){p.move=drive.findLast(d=>d[0]<=t)[1];advance(p,course,1/60,board);look?.(p,t);out.push({t,sweep:p.sweep,turn:p.turn,air:p.surface==='air',fell:!!p.tumble,side:p.sweepSide,h:whale.shape(p.s-whale.s,p.x-whale.x)});}
  return out;
}
const OVER=[[0,0],[.6,1],[1.6,0],[1.8,-1],[2.75,0]];
test('up the mound, laid out over the top to the right, and down again on your feet',()=>{
  const r=ride({drive:OVER}), laid=r.filter(q=>q.sweep>.8), secs=laid.length/60;
  assert.ok(secs>.3&&secs<1.2,`laid out for ${secs.toFixed(2)} s`);
  assert.ok(Math.max(...laid.map(q=>q.h))>2.3,'near the top of the mound');
  assert.ok(laid.every(q=>q.side===-1&&!q.air),'turning right, on the snow the whole way');
  assert.ok(Math.max(...r.map(q=>q.turn))-r.at(-1).turn>1.6,'round by more than a quarter turn');
  assert.ok(r.every(q=>!q.fell)&&r.at(-1).sweep<.05,'standing again at the end');
});
test('the board, the front hand and the head stay where the snow lets them, and nothing snaps',()=>{
  for(const goofy of [false,true]){
    const r=makeRider({sport:'board',cm:176,kg:72,goofy}), seen=jolts();let snap=0, low=9, hand=9, hip=0;
    ride({drive:OVER,goofy},(p,t)=>{animateRide(p,r,course);r.root.updateMatrixWorld(true);r.cloth(1/60);const j=r.joints(), over=v=>{const w=r.body.localToWorld(v.clone());return w.y-course.height(w.z,w.x-course.centre(w.z));};
      const J=seen(r);if(t>.3)snap=Math.max(snap,...Object.values(J));
      if(p.sweep>.88){low=Math.min(low,over(j.neck),over(j.hip));hip=Math.max(hip,over(j.hip));hand=Math.min(hand,...j.hands.map(over));for(const f of j.feet)assert.ok(Math.abs(over(f))<.35,`a boot ${over(f).toFixed(2)} m off the snow`);}});
    assert.ok(low>.2,`body ${low.toFixed(2)} m above the snow`);assert.ok(hip<.8,`hips low, ${hip.toFixed(2)} m`);assert.ok(hand<.2&&hand>-.2,`a hand on the snow, ${hand.toFixed(2)} m`);assert.ok(snap<9,`worst snap ${snap.toFixed(1)} cm`);r.dispose();
  }
});
test('skis, flat snow and a light touch on the stick never set it off',()=>{
  assert.equal(Math.max(...ride({drive:OVER,board:false}).map(q=>q.sweep)),0);
  assert.equal(Math.max(...ride({drive:OVER.map(([t,m])=>[t,m*.6])}).map(q=>q.sweep)),0);
  const p=Object.assign(spawn(course,300,0),{own:true,going:true,level:'intermediate',board:true,v:12});let most=0;p.move=1;for(let i=0;i<90;i++){advance(p,course,1/60,true);most=Math.max(most,p.sweep);}assert.ok(most<.05);
});
