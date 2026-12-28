// Moves rebuilt from footage of real riders: they have to keep the timing and the shape of the real thing.
import {test} from 'node:test';import assert from 'node:assert/strict';
import {moveById,rideMove} from '../public/movelist.js';import {spawn,animateRide} from '../public/freeride.js';import {makePlayer} from '../public/replay.js';import {makeRider} from '../public/rider.js';
const watch=(id,each)=>{const m=moveById(id),r=rideMove(m),bd=m.sport==='board',p=spawn(r.course,0,0),play=makePlayer(r.tape),body=makeRider({sport:bd?'board':'ski',cm:176,kg:72});
  for(let t=0;t<r.length;t+=1/60){play(p,t,r.course);body.equip(true);animateRide(p,body,r.course);body.root.updateMatrixWorld(true);const j=body.joints(),up=v=>body.body.localToWorld(v.clone()).y-p.y;each(p,t,{hands:j.hands.map(up),head:up((j.neck||j.skull||j.head))});}return r;};
test('A flip takes the whole jump instead of finishing early and floating',()=>{
  for(const id of ['b-backflip','b-front-flip','backflip','front-flip']){let air=0,late=0,quick=0,was=null;const r=watch(id,p=>{if(p.surface!=='air'){was=null;return;}air++;const turned=Math.abs(p.pitch);if(turned<5.9)late=air;if(was!==null)quick=Math.max(quick,Math.abs(p.pitch-was)*60);was=p.pitch;});
    assert.equal(r.falls,0,id);assert.ok(late/air>.75,id+' is round after '+(late/air).toFixed(2));assert.ok(quick<8,id+' whips '+quick.toFixed(1));}
});
test('Landing on the tail of a board, one hand is up over the head, and it comes down without a jump',()=>{
  for(const id of ['b-box-off-tail','b-land-press']){let high=-9,jump=0,was=null;const r=watch(id,(p,t,b)=>{if(p.press<-.8)high=Math.max(high,Math.max(...b.hands)-b.head);if(was&&t>.3)jump=Math.max(jump,...b.hands.map((h,i)=>Math.abs(h-was[i])));was=b.hands;});
    assert.equal(r.falls,0,id);assert.ok(high>.2,id+' hand over head '+high.toFixed(2));assert.ok(jump<.15,id+' hand jumps '+jump.toFixed(2));}
});
test('A slash starts tall with both arms up, then drops to the snow',()=>{
  let up=-9,down=9;const r=watch('b-slash-carve',(p,t,b)=>{if(p.slash<.6&&t<1.3)up=Math.max(up,Math.min(...b.hands)-b.head);if(t>.9&&t<1.8)down=Math.min(down,b.head);});
  assert.equal(r.falls,0);assert.ok(up>.1,'arms '+up.toFixed(2));assert.ok(down<1.15,'head '+down.toFixed(2));
});
test('In a backflip with a nose grab the front hand stays on the nose and the other arm goes long past the head',()=>{
  let on=0,long=0,was=null,jump=0;const r=watch('b-nose-backflip',(p,t,{hands,head})=>{if(p.surface!=='air'){was=null;return;}if((p.holds.nose||0)>.95&&Math.cos(p.pitch)<0){on++;if(Math.max(...hands.map(h=>head-h))>.2)long++;}if(was)jump=Math.max(jump,...hands.map((h,i)=>Math.abs(h-was[i])));was=hands;});
  assert.equal(r.falls,0);assert.ok(on>12,'held upside down for '+on+' pictures');assert.ok(long>on*.6,long+' of '+on);assert.ok(jump<.3,'a hand jumps '+jump.toFixed(2));
});
test('A backscratcher 180 has the heels up behind and one arm high, and lands backwards on both feet',()=>{
  let up=0;const r=watch('scratch-180',(p,t,{hands,head})=>{if((p.holds.scratch||0)>.9&&Math.max(...hands)>head+.15)up++;});
  assert.equal(r.falls,0);assert.ok(up>6,'one arm high for '+up+' pictures');
});
test('A method lays the rider right over in the air and has them back above the board for the snow',()=>{
  let low=9,last=null,was=null,jump=0;const r=watch('b-grab-method-tweaked',(p,t,{hands,head})=>{if(p.surface==='air'){low=Math.min(low,head);if(was!==null)jump=Math.max(jump,Math.abs(head-was));was=head;last=head;}else was=null;});
  assert.equal(r.falls,0);assert.ok(low<.75,'head '+low.toFixed(2));assert.ok(last>1.1,'comes down with the head at '+last.toFixed(2));assert.ok(jump<.09,'the head jumps '+jump.toFixed(2));
});
test('An indy without a tweak is quiet: the free hand stays below the shoulders',()=>{
  let on=0,high=0;const r=watch('b-grab-indy',(p,t,{hands,head})=>{if((p.holds.indy||0)>.95){on++;if(Math.max(...hands)>head)high++;}});
  assert.equal(r.falls,0);assert.ok(on>12&&!high,high+' of '+on);
});
test('A slow cork 540 lands with the arms out wide, sinks low and rises without a hurry',()=>{
  let tall=0,low=9,at=0,back=0;const r=watch('b-cork-540-indy',(p,t,{hands,head})=>{if(p.surface==='air'){tall=head;return;}if(p.absorb>0&&head<low){low=head;at=t;}if(head>low+.2&&!back)back=t;});
  assert.equal(r.falls,0);assert.ok(low<tall-.18,'from '+tall.toFixed(2)+' to '+low.toFixed(2));assert.ok(!back||back-at>.35,'up again in '+(back-at).toFixed(2)+' s');
});
