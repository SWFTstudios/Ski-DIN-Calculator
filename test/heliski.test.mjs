import test from 'node:test';import assert from 'node:assert/strict';
import {loadRun,makeCourse,RUNS} from '../public/course.js';import {DROPS,PAD} from '../public/cloudbreak.js';import {makeFlight,AT,SHOTS,PLACE,ROOM} from '../public/heliski.js';import {makeRadio,LINES,NAMES} from '../public/radio.js';
import {spawn,advance} from '../public/freeride.js';
await loadRun('heliroam');const c=makeCourse(RUNS.heliroam), ground=(x,z)=>c.ground(z,x), far=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const at=(t,s)=>{let i=1;while(i<t.p.length-1&&t.p[i][0]<s)i++;const a=t.p[i-1], b=t.p[i];return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])));};
const flight=(id,more={})=>{const d=c.spots.find(o=>o.id===id), t=c.trails.find(t=>t.id===id);return makeFlight({ground,pad:{x:PAD.x,z:PAD.s},drop:{x:d.x,z:d.s},line:s=>at(t,s),cloud:c.cloud,...more});};
test('a mountain with nothing built on it: four ways down, no lifts, no rails, no built jumps',()=>{
  assert.deepEqual(c.spots.map(o=>o.id).sort(),DROPS.map(d=>d.id).sort());assert.equal(c.lifts.length,0);assert.equal(c.rails.length,0);assert.equal(c.pads.length,0);assert.ok(c.float===1);
  assert.ok(c.liftAt(PAD.s+4,PAD.x-3).heli);assert.equal(c.liftAt(2000,0),null);assert.ok(c.ground(200,0)-c.ground(3600,0)>1300);
});
for(const {id,title} of DROPS)test(title+': the flight',()=>{
  const f=flight(id);let was=null;
  for(let t=0;t<f.end;t+=1/60){
    const k=f.shot(t), h=f.heli(t);assert.ok(Object.values(h).every(Number.isFinite));
    assert.ok(h.y-ground(h.x,h.z)>-.35,`${k}: the helicopter is ${(h.y-ground(h.x,h.z)).toFixed(2)} m above the snow at ${t.toFixed(1)}`);
    for(const tall of [false,true]){const cam=f.camera(t,tall);assert.ok([...cam.eye,...cam.at,cam.fov].every(Number.isFinite));assert.ok(cam.eye[1]-ground(cam.eye[0],cam.eye[2])>.6,`${k}: the camera is in the snow at ${t.toFixed(1)}`);}
    const cam=f.camera(t), turn=a=>Math.atan2(a.at[0]-a.eye[0],a.at[2]-a.eye[2]);
    if(was?.k===k){assert.ok(far([h.x,h.y,h.z],was.h)<1.3,`${k}: the helicopter jumps at ${t.toFixed(1)}`);assert.ok(far(cam.eye,was.cam.eye)<1.3,`${k}: the camera jumps at ${t.toFixed(1)}`);if(k==='leave'){const d=turn(cam)-turn(was.cam);assert.ok(Math.abs(Math.atan2(Math.sin(d),Math.cos(d)))<.07,`the camera whips round at ${t.toFixed(1)}: ${d}`);}}
    for(let i=0;i<ROOM;i++){const r=f.rider(i,t);if(!r.in)assert.ok(Math.abs(r.y-ground(r.x,r.z))<.6&&Number.isFinite(r.yaw));if(was?.k===k&&!r.in&&!was.r[i].in)assert.ok(far([r.x,r.z],[was.r[i].x,was.r[i].z])<.1);}
    was={k,h:[h.x,h.y,h.z],cam,r:Array.from({length:ROOM},(_,i)=>f.rider(i,t))};
  }
  // Everybody is out and in their place before it lifts off, the camera ends behind you, and above the clouds is above the clouds.
  for(let i=0;i<ROOM;i++){const r=f.rider(i,AT.leave-.01), [a,b]=PLACE[i];assert.ok(far([r.x,r.z],[f.drop[0]+a,f.drop[1]+b])<.05,'rider '+i+' is still walking');}
  const end=f.camera(f.end);assert.ok(end.eye[2]<f.drop[1]&&end.at[2]>f.drop[1]);assert.ok(f.heli(AT.cabin+1).y>c.cloud+60);assert.ok(f.heli(AT.cloud).y<c.cloud&&f.white(AT.cloud+2)>.5&&f.white(AT.cabin-.1)<.1);
  assert.equal(flight(id,{quick:true}).shot(flight(id,{quick:true}).start),'leave');
});
for(const board of [false,true])for(const {id,title} of DROPS)test(`${title}: ridden to the bottom ${board?'on a board':'on skis'}, with somebody on the radio`,()=>{
  const t=c.trails.find(t=>t.id===id), o=c.spots.find(o=>o.id===id), p=Object.assign(spawn(c,o.s,o.x),{going:true,level:'beginner',own:true,v:2.6,base:0});c.at(p);
  const r=makeRadio(()=>.3), said=[], crew=['pip','juno'].map(id=>({id,p:{surface:'snow',airTime:0,stats:{falls:0}}}));let time=0;r.step(.1,{shot:'pad',p,crew,line:id,above:900});
  for(;time<300&&p.s<3600;time+=1/60){const ah=21+p.v*.28, d=Math.atan2(at(t,p.s+ah)-p.x,ah)-p.base-p.turn;p.gas=p.surface==='air'?0:p.v>20?-.2:.4;p.move=p.surface==='air'?0:Math.max(-1,Math.min(1,2.2*Math.atan2(Math.sin(d),Math.cos(d))));advance(p,c,1/60,board);
    const l=r.step(1/60,{shot:'',p,crew,line:c.near(p.s,p.x)?.t.id||'',above:p.y-c.cloud});if(l)said.push({...l,time});}
  assert.ok(p.s>=3600,`stopped at ${p.s|0}`);assert.ok(p.stats.falls<=1,p.stats.falls+' falls');
  const kinds=said.map(l=>l.kind);for(const k of ['drop','cloud','trees','bottom'])assert.ok(kinds.includes(k),`nobody said ${k}: ${kinds}`);if(DROPS.find(d=>d.id===id).cliffs)assert.ok(kinds.includes('cliff'));
  for(const l of said)assert.ok(['pip','juno'].includes(l.who));for(let i=1;i<said.length;i++)assert.ok(said[i].time-said[i-1].time>1.4);assert.ok(said.length<14,said.length+' lines');
});
test('alone, only the pilot is on the radio, and every line is a sentence',()=>{
  const p={s:200,v:8,surface:'snow',airTime:0,tumble:0,stats:{falls:0}}, r=makeRadio();let who=null;for(let i=0;i<600&&!who;i++){p.s+=.1;who=r.step(.1,{shot:'',p,crew:[],line:'heliglacier',above:800})?.who;}assert.equal(who,'pilot');
  for(const [k,all] of Object.entries(LINES))for(const [id,list] of Object.entries(all)){assert.ok(NAMES[id],k);for(const l of list)assert.match(l,/^[A-Z].*[.!?]$/);}
});
