// The 3D rider on a trick's page rides the trick with the game's own code, and the lesson cut from that ride has something to say for every moment.
import test from 'node:test';
import assert from 'node:assert/strict';
import TRICKS from '../public/tricks.js';
import HOWTO from '../public/howto.js';
import ACADEMY from '../public/academy.js';
import {dial} from '../public/rider.js';
import {moveOf} from '../public/trickmoves.js';
import {MOVES,moveById,rideMove} from '../public/movelist.js';
import {lessonOf,lookAt,stepAt,controlOf,playRows,soles,soleWords,weightAt,LEARN} from '../public/trickcoach.js';
const board=t=>t.sport==='board', DEMO=['slip','bumpslip','skin','b-toe','b-split'], TAU=2*Math.PI;
const all=TRICKS.all.map(t=>{const move=moveOf(t,HOWTO.plan(t,dial(board(t))));return {t,move,ride:move&&rideMove(move)};}), ridden=all.filter(a=>a.move);
const of=id=>{const a=all.find(a=>a.t.id===id);return {...a,l:lessonOf(a.ride,a.t.motion,a.t.name)};};
test('The 3D rider can do every trick but the five the game has no controls for',()=>{
  assert.deepEqual(all.filter(a=>!a.move).map(a=>a.t.id).sort(),[...DEMO].sort());
  for(const {t,ride} of ridden){assert.equal(ride.falls,0,t.id+' falls: '+ride.said.join(', '));assert.ok(ride.length>2&&ride.length<11,t.id+' is '+ride.length.toFixed(1)+' s');}
});
test('Jumps turn as far as the trick says, the way it says',()=>{
  for(const {t,ride} of ridden.filter(a=>a.t.motion.kind==='jump'&&!a.t.motion.flip&&!a.t.motion.cork)){
    const c=ride.tape.cols, y=c.indexOf('yaw'), n=c.length, at=i=>y<0?0:ride.tape.data[i*n+y];let turn=0;for(let i=1;i<ride.tape.time.length;i++)turn+=at(i)-at(i-1);
    assert.ok(Math.abs(turn*360/TAU-(t.motion.spin||0))<50,`${t.id} turned ${Math.round(turn*360/TAU)}`);
  }
});
test('Every moment has a time, tips for eyes, shoulders, legs and feet, a place to look and joint cues',()=>{
  for(const {t,ride} of ridden){
    const l=lessonOf(ride,t.motion,t.name);assert.ok(l.steps.length>=3,t.id+' has '+l.steps.length+' moments');let was=-1;
    for(const s of l.steps){
      assert.ok(s.t>=was&&s.t<=l.end,t.id+' '+s.name);was=s.t;assert.ok(s.from<=s.t&&s.to>=s.t&&s.to-s.from>.2,t.id+' '+s.name+' loop');
      for(const k of ['eyes','shoulders','legs','feet'])assert.ok(s.tips[k]?.[0]?.length>5,t.id+' '+s.name+' '+k);assert.ok(['eyes','shoulders','legs','feet'].includes(s.first));
      const o=lookAt(l,s.t);assert.ok(o.target&&(o.over||Number.isFinite(o.s)&&Number.isFinite(o.x)),t.id+' '+s.name+' look');assert.ok(s.joints);
    }
  }
});
test('Each moment of a jump or a rail lights up the control that does it',()=>{
  const words=ACADEMY.words('touch');
  for(const id of ['360safety','slide','swap','b-540','ao360-left','wedge','b-press']){const {t,l}=of(id), rows=HOWTO.steps(t,words,dial(board(t)));for(const s of l.steps)assert.ok(controlOf(s,rows),id+' '+s.name);}
  const {t,l}=of('360safety'), rows=HOWTO.steps(t,words,dial(false));assert.equal(controlOf(l.steps.find(s=>s.id==='grab'),rows).part,'Grab');assert.equal(controlOf(l.steps.find(s=>s.id==='spin'),rows).part,'Rotation');
});
test('Weight under the feet: the outside ski on its big toe side in a carve, both inside edges in a wedge, nothing in the air',()=>{
  const carve=of('carve').l, mid=carve.steps.find(s=>/Right turn: middle/.test(s.name)), w=weightAt(carve,mid.t), f=soles(w,[44,44]);
  assert.ok(w.left>.6,'the left ski is the outside one in a right turn');assert.ok(f[0].edge>.3&&f[1].edge<-.3);assert.ok(f[0].zones.toeIn>f[0].zones.toeOut);assert.match(soleWords(w,f),/left foot.*inside edge, big toe side/);
  const wedge=of('wedge').l, p=weightAt(wedge,wedge.steps[1].t);assert.match(soleWords(p,soles(p)),/both inside edges/);
  const spin=of('360').l, a=weightAt(spin,spin.steps.find(s=>s.id==='spin').t), g=soles(a,[30,30]);assert.ok(Object.values(g[0].zones).every(v=>v===0));assert.match(soleWords(a,g),/no weight/);
  const heel=of('b-stop').l, h=weightAt(heel,heel.steps[2].t);assert.match(soleWords(h,soles(h)),/heel edge/);
});
test('In a spin the eyes go over the leading shoulder, then to the landing',()=>{
  for(const [id,over] of [['360',1],['360-right',-1]]){const l=of(id).l;assert.equal(lookAt(l,l.steps.find(s=>s.id==='spin').t).over,over);assert.ok(lookAt(l,l.steps.find(s=>s.id==='spot').t).s>100);}
  assert.equal(stepAt(of('360').l,0),0);
});
test('Clips in the motion library get a lesson too, and their link goes to a real trick',()=>{
  const ids=new Set(TRICKS.all.map(t=>t.id));assert.ok(MOVES.filter(m=>ids.has(LEARN(m.id))).length>60);
  for(const m of MOVES){const k=LEARN(m.id);if(ids.has(k))assert.equal(TRICKS.all.find(t=>t.id===k).sport,m.sport,m.id);}
  for(const id of ['pizza','spin-360','railslide','carves','walk'])assert.ok(lessonOf(rideMove(moveById(id))).steps.length>1,id);
});
test('The spot to look at after landing stays ahead of the rider', () => {
  const l=lessonOf(rideMove(moveById('grab-mute')));
  for(const t of [l.steps.at(-1).t,l.end])assert.ok(lookAt(l,t).s-l.r.num(l.r.at(t),'s')>10);
});
test('In the game, every line of a trick has its own moment on the ride, in order',()=>{
  const words=ACADEMY.words('touch');
  for(const {t,ride} of ridden){const l=lessonOf(ride,t.motion,t.name), rows=HOWTO.steps(t,words,dial(board(t))), acts=playRows(l,rows,HOWTO.pressed);let was=-1;
    assert.equal(acts.length,rows.length,t.id);for(const a of acts){assert.ok(a.t>was,`${t.id} ${rows[a.row].part}`);was=a.t;assert.ok(a.from<=a.t&&a.to>a.from&&a.to<=l.end+1e-6,`${t.id} ${rows[a.row].part}`);}}
  const {t,l}=of('360safety'), rows=HOWTO.steps(t,words,dial(false)), at=Object.fromEntries(playRows(l,rows,HOWTO.pressed).map(a=>[rows[a.row].part,l.r.surface(l.r.at(a.t))]));
  assert.deepEqual([at.Takeoff,at.Rotation,at.Grab],['snow','air','air']);
});
