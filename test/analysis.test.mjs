import test from 'node:test';
import assert from 'node:assert/strict';
import {distanceIndex,makeTape,makePlayer} from '../public/replay.js';
import {plainSlope} from '../public/course.js';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import studio from '../public/studio.js';
const {EDIT}=studio;
test('Ghost follows downhill distance across stops, gaps, rewind and different starts',()=>{
  const at=distanceIndex({cols:['s'],data:[10,11,11,10,12,14,25],time:[0,1,2,3,4,5,6]});
  assert.equal(at(9),null);assert.equal(at(26),null);assert.equal(at(18),null);
  assert.equal(at(13),4.5);assert.equal(at(11),1);assert.equal(at(25),6);
  assert.equal(distanceIndex({cols:[]})(0),null);
});
test('Trims and repeated clips map contact to the correct edited time',()=>{
  const edit={clips:[{from:3,to:5,rate:.5},{from:4,to:6,rate:2}]};
  const events=EDIT.windows(edit,[{src:2},{src:4.5}]);
  assert.deepEqual(events.map(e=>e.time),[3,4.25]);
  for(const w of events){
    assert.equal(EDIT.at(edit,w.time).src,4.5);
    assert.ok(w.from>=0&&w.to<=EDIT.length(edit));
  }
  assert.deepEqual(EDIT.landings({me:{cols:[]},marks:[{t:1,name:'360'}]}),[{src:1,name:'360'}]);
});
test('An actual jump produces one review and a wearable ghost at the same distance',()=>{
  const c=plainSlope(9),p=Object.assign(spawn(c,15),{going:true,surface:'air',v:13,vy:1,airTime:.4});
  p.y+=1;
  const tape=makeTape({run:'laps',rider:{sport:'ski'}});
  for(let i=0;i<200;i++){advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const take=tape.done(),events=EDIT.landings(take);
  assert.equal(events.length,1);assert.match(events[0].report,/m\/s impact/);
  const q=spawn(c),read=makePlayer(take.me),at=distanceIndex(take.me),r=makeRider(take.rider);
  for(const s of [28,16,19,34]){
    assert.ok(read(q,at(s),c));animateRide(q,r,c);
    assert.ok(Math.abs(q.s-s)<.001&&Number.isFinite(r.root.position.y));
  }
  r.dispose();
});
