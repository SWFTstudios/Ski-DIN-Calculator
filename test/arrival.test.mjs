import test from 'node:test';import assert from 'node:assert/strict';
import {ARRIVALS,HOP,FLY,DOOR,LOOK,HOVER,LEAVE,makeDrop,roomToLand,makeArrivals} from '../public/arrival.js';
import {spawn,advance} from '../public/freeride.js';import {makeCourse,RUNS} from '../public/course.js';import {HELI} from '../public/helicopter.js';
const c=makeCourse({...RUNS.needle,id:'needle'}), ground=(x,z)=>c.height(z,x-c.centre(z)), at={ground,x:c.centre(4),z:4}, far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
test('every place with an arrival exists',()=>{for(const id in ARRIVALS)assert.ok(RUNS[id],id);});
test('the helicopter flies on without a jump, clear of the ground, and is gone in the end',()=>{
  const p=makeDrop(at);let was=p.heli(0);
  for(let t=1/60;t<p.end;t+=1/60){const h=p.heli(t);if(p.shot(t)==='door'&&p.shot(t-1/60)==='fly'){was=h;continue;} // a cut
    assert.ok(far([h.x,h.y,h.z],[was.x,was.y,was.z])<1.7,'a jump at '+t.toFixed(2));for(const k of ['yaw','pitch','roll'])assert.ok(Math.abs(h[k]-was[k])<.06,k+' at '+t.toFixed(2));
    assert.ok(h.y-ground(h.x,h.z)>HOVER-.15,'too low at '+t.toFixed(2)+': '+(h.y-ground(h.x,h.z)));was=h;}
  assert.ok(was.z-at.z>200);
});
test('it hangs still while you get out, facing across the hill with the door downhill',()=>{
  const p=makeDrop(at), a=p.sill(HOP-.5), b=p.sill(HOP);assert.ok(far(a,b)<.12);assert.ok(b[2]<at.z&&b[2]>at.z-3,'the sill is just above your spot');assert.ok(b[1]-ground(b[0],b[2])<3.4);
});
test('the camera only jumps where a new shot starts, and stays above the snow',()=>{
  for(const o of [{},{quick:true},{calm:true}])for(const tall of [false,true]){const p=makeDrop({...at,...o});let was=null, shot='';
    for(let t=p.start;t<HOP+1.5;t+=1/60){const y=t<HOP?null:[at.x,ground(at.x,at.z)+.5,at.z-1], k=p.camera(t,y,tall);assert.ok(k.eye[1]>ground(k.eye[0],k.eye[2])+.5);if(was&&p.shot(t)===shot)assert.ok(far(k.eye,was.eye)<1.7,'at '+t.toFixed(2));was=k;shot=p.shot(t);}}
});
test('seen again it is only the hop, and with reduced motion one still picture',()=>{
  assert.equal(makeDrop(at).start,0);const q=makeDrop({...at,quick:true});assert.ok(HOP-q.start<1.2);const m=makeDrop({...at,calm:true}), e=m.camera(m.start).eye;for(let t=m.start;t<HOP;t+=.1)assert.deepEqual(m.camera(t).eye,e);assert.ok(FLY+DOOR+LOOK<8,'short');
});
test('there is room at the top of The Needle, none in a chute, among trees or at the bottom',()=>{
  assert.ok(roomToLand(c,4,0));assert.ok(!roomToLand(c,c.finish-20,0));for(const w of c.walls)assert.ok(!roomToLand(c,(w.from+w.to)/2,0));
  assert.ok(HELI&&makeDrop(at));
});
test('you land on your feet in the deep snow, on skis and on a board, at every level, and nothing steers you',()=>{
  for(const board of [false,true])for(const level of ['beginner','intermediate','advanced','pro']){
    const [x,y,z]=makeDrop(at).sill(HOP), p=Object.assign(spawn(c,4,0),{board,level,own:true,s:z,x:x-c.centre(z),y,...LEAVE,surface:'air',going:true,left:.8,flex:.7,takeoff:{s:z,x,y}}), x0=p.x;let t=0;
    for(;t<6&&p.surface==='air';t+=1/60)advance(p,c,1/60,board,true);assert.ok(t>.4&&t<1.6,'in the air '+t);
    for(let i=0;i<240;i++)advance(p,c,1/60,board,true);assert.ok(!p.tumble&&!p.down,`${board} ${level}: ${p.msg}`);assert.ok(p.v>3);assert.ok(Math.abs(p.x-x0)<.3,'drifted '+(p.x-x0));
  }
});
test('no arrival where there is none, or no room',async()=>{
  const P=spawn(c,4,0), a=makeArrivals({P,course:()=>c,changed(){},ground});assert.equal(await a.begin('laps'),false);P.s=c.finish-10;assert.equal(await a.begin('needle'),false);assert.equal(a.on,false);assert.equal(a.go(),false);
});
