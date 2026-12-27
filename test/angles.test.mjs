import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {makeTape,makePlayer} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import ANGLES from '../public/angles.js';
import actions from '../public/actioncam.js';
import studio from '../public/studio.js';
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const {EDIT}=studio, ACTIONCAM=actions.ACTIONCAM||actions, IDS=Object.keys(ANGLES.LIST).filter(k=>!ANGLES.LIST[k].shot);
function line(run,walk){
  const c=makeCourse(RUNS[run]), p=Object.assign(spawn(c,walk?60:4,0),walk?{foot:true,surface:'foot',jog:walk>1,gas:1,kit:{s:60,x:0,turn:0,heading:0}}:{going:true,level:'beginner'}), mind={pace:17,bag:[{spin:1,grab:2}]}, tape=makeTape({run,rider:{}},0);
  for(let t=0;t<(walk?14:34)&&!p.done;t+=1/60){if(walk)p.gas=1;else pilot(p,c,mind,1/60);advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const take=tape.done();return {c,take,crew:makeCrew(take,c)};
}
const lines=[['laps',line('laps')],['superstar',line('superstar')],['bigsnow',line('bigsnow')],['walking',line('laps',1)],['running',line('laps',2)]];

test('Every angle keeps you in the picture and the lens out of the snow',()=>{
  for(const [run,{c,take,crew}] of lines){
    const play=makePlayer(take.me), p=spawn(c);
    for(const id of IDS)for(const [tall,aspect] of [[true,9/16],[false,16/9]]){
      const aim=ANGLES.LIST[id].aim||0;let seen=0, all=0;
      for(let t=0;t<take.length;t+=.19){
        const s=crew.shot('angle',t,{tall,angle:{id}}), cam=new PerspectiveCamera(s.fov,aspect,.15,900), where=[run,id,tall,t.toFixed(2)].join(' ');
        cam.position.set(...s.eye);cam.lookAt(...s.at);cam.updateMatrixWorld();play(p,t,c);
        const q=new Vector3(c.centre(p.s)+p.x,p.y+.95+aim,p.s).project(cam);all++;
        assert.ok(Math.abs(q.x)<.97&&Math.abs(q.y)<.97&&q.z<1,where+' '+JSON.stringify(q));if(Math.abs(q.x)<.75&&Math.abs(q.y)<.7)seen++;
        assert.ok(s.eye[1]-c.height(s.eye[2],s.eye[0]-c.centre(s.eye[2]))>.15,where+' is in the snow');
      }
      assert.ok(seen/all>.93,`${run} ${id} ${tall}: only ${(seen/all*100).toFixed(0)}% well inside the picture`);
    }
  }
});
test('What stands stays put, what rides never jumps, and any moment gives the same picture',()=>{
  for(const [run,{take,crew}] of lines)for(const id of IDS){
    const ride=!!ANGLES.LIST[id].ride, o={much:0,angle:{id}};
    for(let t=0;t<take.length-.1;t+=1/30){const a=crew.shot('angle',t,o), b=crew.shot('angle',t+1/30,o);if(a.post!==b.post)continue;const v=Math.hypot(...a.eye.map((e,i)=>e-b.eye[i]))*30;assert.ok(ride?v<46:v<1e-6,`${run} ${id} ${t.toFixed(2)} ${v}`);}
    assert.deepEqual(crew.shot('angle',5,o),crew.shot('angle',5,o));
  }
});
test('Side, distance and height do what they say',()=>{
  const {c,crew}=lines[1][1], t=crew.tricks.find(k=>!k.rail), mid=(t.off+t.land)/2, x=(id,o)=>{const s=crew.shot('angle',mid,{much:0,angle:{id,...o}});return s;};
  for(const id of ['beside','pole','boots','lip'])assert.ok(x(id,{side:'left'}).eye[0]>x(id,{side:'right'}).eye[0]+2,id); // left is +x
  const far=o=>x('pole',o).far;assert.ok(far({near:2})>far({near:1})*1.5);assert.ok(x('behind',{high:2.5}).eye[1]>x('behind',{high:1}).eye[1]+.8);
  assert.deepEqual(ANGLES.tidy(null),{id:'runin',side:'auto',near:1,high:1});assert.deepEqual(ANGLES.tidy({id:'constructor',side:'toString',near:'x',high:99}),{id:'runin',side:'auto',near:1,high:2.5});assert.equal(ANGLES.tidy({id:'helmet'}).id,'runin');
});
test('Every angle is described, in a group, and the ones you wear are real camera settings',()=>{
  for(const [id,a] of Object.entries(ANGLES.LIST)){assert.ok(ANGLES.GROUPS[a.group]&&a.name&&a.name.length<24&&a.about,id);assert.equal(!!a.ride+!!a.stand+!!a.shot,1,id);
    if(a.shot){const s=ACTIONCAM.clean({...ACTIONCAM.START,...a.shot});for(const [k,v] of Object.entries(a.shot))assert.equal(s[k],v,`${id} ${k}`);}else assert.equal(!!a.lens+!!a.fill,1,id);}
  for(const g of Object.keys(ANGLES.GROUPS))assert.ok(ANGLES.of(g).length>1);
});
test('An angle belongs to its clip: it shakes like itself and goes along to the other clips',()=>{
  const e=EDIT.dress({clips:[{from:0,to:4,rate:1,cam:'angle',look:[0,0],angle:{id:'boots',near:1.4}},{from:4,to:8,rate:1,cam:'mid',look:[0,0]}]});
  assert.equal(EDIT.shake(e.clips[0]),.4);EDIT.match(e,0);assert.deepEqual(e.clips[1].angle,e.clips[0].angle);assert.notEqual(e.clips[1].angle,e.clips[0].angle);
  assert.equal(EDIT.shake({cam:'angle',angle:{id:'runin'}}),0);
});
test('The new one-tap edits show each trick, then slowly with a freeze',()=>{
  const tricks=[{off:3,land:4,best:3.5},{off:9,land:11,best:10,rail:true}];
  for(const name of ['park','street']){const e=EDIT.mix({clips:[]},name,tricks,20,true);assert.equal(e.clips.length,4);const slow=e.clips[1];assert.ok(slow.rate<.4);
    const held=EDIT.time(slow,3.51)-EDIT.time(slow,3.49);assert.ok(held>.4&&held<1.2,'held for '+held);assert.ok(EDIT.span(slow)<7,'span '+EDIT.span(slow));}
  const e=EDIT.mix({clips:[]},'powder',tricks,30,true);assert.ok(e.clips.length>4);e.clips.slice(1).forEach((c,i)=>assert.ok(c.from>=e.clips[i].from));
});
