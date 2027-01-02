// In a trick tip the rider's shoulders really wind up against the spin before the lip, throw the other way after it, and the lesson has a moment for each.
import test from 'node:test';
import assert from 'node:assert/strict';
import TRICKS from '../public/tricks.js';
import HOWTO from '../public/howto.js';
import {dial} from '../public/rider.js';
import {moveOf} from '../public/trickmoves.js';
import {makeShow,twistNow} from '../public/showroom.js';
import {lessonOf} from '../public/trickcoach.js';
import {rideMove} from '../public/movelist.js';
const jumps=TRICKS.all.filter(t=>t.motion.kind==='jump'&&!t.motion.clip), move=t=>moveOf(t,HOWTO.plan(t,dial(t.sport==='board')));
test('Every spin off a jump has a wind-up before the lip and a throw after it, the way the trick turns',()=>{
  for(const t of jumps){const l=lessonOf(rideMove(move(t)),t.motion,t.name), ids=l.steps.map(s=>s.id), at=k=>l.steps.find(s=>s.id===k).t;
    if(!t.motion.spin){assert.ok(!ids.includes('wind'),t.id);assert.equal(ids.includes('throw'),!!t.motion.flip,t.id);continue;}
    assert.ok(l.wind,t.id+' has no wind-up');assert.equal(l.wind.way,Math.sign(t.motion.spin),t.id);assert.ok(at('wind')<at('load')&&at('load')<l.wind.lip&&at('throw')>l.wind.lip,t.id+' '+ids);}
});
test('The shoulders turn against the spin, pass square at the lip and go past it',()=>{
  for(const id of ['180','360','360-right','540','sw360','swmisty5','misty5','cork7','1080mute','b-fs360','b-bs540','b-fs-cork7']){
    const t=jumps.find(t=>t.id===id), show=makeShow(move(t)), l=lessonOf(show.ride,t.motion,t.name), w=l.wind, see=u=>{show.to(w.lip+u);return twistNow(show);};
    const start=see(-1), wound=see(-.2), thrown=see(.25);
    assert.ok((wound.now-start.now)*w.way<-15,`${id} winds up only ${Math.round(wound.now-start.now)}`);assert.ok(Math.abs(wound.now)<75,`${id} twists ${Math.round(wound.now)}`);
    assert.ok((thrown.now-wound.now)*w.way>30,`${id} throws only ${Math.round(thrown.now-wound.now)}`);assert.equal(wound.thrown,false);assert.equal(thrown.thrown,true);}
});
