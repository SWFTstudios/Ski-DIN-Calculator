import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {makeTape} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import {makeRider} from '../public/rider.js';
import {skyFor} from '../public/weather.js';
import looks from '../public/looks.js';
import studio from '../public/studio.js';
const {EDIT}=studio, LOOKS=looks.LOOKS||looks;
function ride(run,start,drive,secs,extra={}){
  const c=makeCourse(RUNS[run]), p=Object.assign(spawn(c,start,extra.x||0),{own:true,going:true,level:'intermediate',v:13,...extra}), tape=makeTape({run,rider:{}});
  for(let t=0;t<secs;t+=1/60){for(const [at,q] of drive)if(at<=t)Object.assign(p,q);advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const take=tape.done();return {c,p,take,crew:makeCrew(take,c)};
}
test('A run with floodlights is misty at night, one without is clear',()=>{
  assert.equal(skyFor('own',true),'mist');assert.equal(skyFor('own',false),'blue');assert.equal(skyFor('blue',true),'blue');
});
test('The camera on the snow waits just below your slash',()=>{
  for(const board of [true,false]){
    const {c,take,crew}=ride('rukavuosseli',170,[[0,{gas:0}],[4,{gas:-1}],[5,{gas:.4}]],8,{board}), all=crew.tricks.slashes;
    const q=all.find(q=>q.off>3.5);assert.ok(q.off>3.9&&q.off<4.6&&q.best>=q.off&&q.best<=q.land);
    const s=crew.shot('angle',q.best,{angle:{id:'burst'}}), at=crew.shot('angle',q.best-.5,{angle:{id:'burst'}});
    const later=crew.shot('angle',q.best+.5,{angle:{id:'burst'}});assert.deepEqual(s.post,at.post);assert.deepEqual(s.post,later.post,'gone before the snow lands');assert.ok(Math.hypot(...s.eye.map((v,i)=>v-s.at[i]))<7,'too far away for the snow to reach');
  }
});
test('Floodlit is a whole edit: short shots, one in red, and the slash seen from the snow',()=>{
  const {take,crew}=ride('rukavuosseli',170,[[0,{gas:0}],[4,{gas:-1}],[5,{gas:.4}]],12), e=EDIT.mix({clips:[],title:''},'flood',crew.tricks,take.length,true);
  assert.equal(e.fx,'flood');assert.ok(LOOKS.of(e,e.clips[0]));assert.ok(e.clips.every(k=>k.to-k.from<=3.6));
  const q=crew.tricks.slashes[0];assert.ok(e.clips.some(k=>k.angle.id==='burst'&&k.from<q.best&&k.to>q.best));
});
test('Laid right over, one hand comes down to the snow without going through it. With poles it does not',()=>{
  for(const [sport,goofy] of [['board',false],['board',true],['ski',false]])for(const way of [1,-1]){
    const low=poles=>{
      const c=makeCourse(RUNS.rukavuosseli), r=makeRider({sport,goofy,cm:178,kg:74,poles}), p=Object.assign(spawn(c,170,0),{own:true,going:true,level:'intermediate',board:sport==='board',goofy,v:12});
      for(let t=0;t<2.4;t+=1/60){p.move=t>1.2?way:0;advance(p,c,1/60,p.board,poles);animateRide(p,r,c);}
      assert.ok(Math.abs(p.edge)>.95);
      return Math.min(...r.joints().hands.map(h=>{const q=r.body.localToWorld(h.clone());return q.y-c.height(q.z,q.x-c.centre(q.z));}));
    };
    const h=low(false);assert.ok(h<.42&&h>-.05,`${sport} ${goofy} ${way}: ${h}`);if(sport==='ski')assert.ok(low(true)>.45);
  }
});
