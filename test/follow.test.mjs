import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {makeTape,makePlayer} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import FILMER from '../public/filmers.js';
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
function line(run,seconds=40){
  const c=makeCourse(RUNS[run]), p=Object.assign(spawn(c,4,0),{going:true,level:'beginner'}), mind={pace:17,bag:[{spin:1,grab:2},{spin:-1,grab:0}]}, tape=makeTape({run,rider:{}},0);
  for(let t=0;t<seconds&&!p.done;t+=1/60){pilot(p,c,mind,1/60);advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const take=tape.done();return {c,take,crew:makeCrew(take,c)};
}
const lines=['laps','freeway','superstar','bigsnow'].map(r=>[r,line(r)]), {c,take,crew}=lines[2][1], WHO=Object.keys(FILMER.WHO);

test('Every filmer keeps you in the picture and the lens out of the snow',()=>{
  for(const [run,{c,take,crew}] of lines){
    const play=makePlayer(take.me), p=spawn(c);
    for(const who of WHO)for(const [tall,aspect] of [[true,9/16],[false,16/9]])for(let t=0;t<take.length;t+=.17){
      const s=crew.shot('follow',t,{tall,filmer:{who}}), cam=new PerspectiveCamera(s.fov,aspect,.15,900), where=[run,who,tall,t.toFixed(2)].join(' ');
      cam.position.set(...s.eye);cam.lookAt(...s.at);cam.updateMatrixWorld();play(p,t,c);
      const q=new Vector3(c.centre(p.s)+p.x,p.y+.95,p.s).project(cam);
      assert.ok(Math.abs(q.x)<.85&&Math.abs(q.y)<.8&&q.z<1,where+JSON.stringify(q));
      assert.ok(s.eye[1]-c.height(s.eye[2],s.eye[0]-c.centre(s.eye[2]))>.3,where+' is in the snow');
    }
  }
});
test('Between cuts they move like a person: no faster than they dare, no jumps in the picture',()=>{
  for(const [run,{take,crew}] of lines)for(const who of WHO){
    const path=crew.filming({who}).path, top=FILMER.WHO[who].speed;
    path.slice(1).forEach((b,i)=>{const a=path[i];if(b.cut)return;const v=Math.hypot(b.them[0]-a.them[0],b.them[1]-a.them[1])*10;assert.ok(v<top+6,`${run} ${who} ${b.t}: ${v.toFixed(0)} m/s`);if(b.still)assert.ok(v<.01);});
    for(let t=0;t<take.length-.1;t+=1/60){const o={calm:true,filmer:{who}}, a=crew.shot('follow',t,o), b=crew.shot('follow',t+1/60,o);
      if(a.post===b.post)assert.ok(Math.hypot(...a.eye.map((v,i)=>v-b.eye[i]))*60<top+22,`${run} ${who} ${t.toFixed(2)}`);}
  }
});
test('The bigger the jump and the greener the filmer, the less they follow',()=>{
  const rank={up:2,beside:1,wait:0}, order=['rookie','buddy','pro','legend'];
  for(const [,{crew}] of lines){
    const plans=order.map(who=>crew.filming({who}).tricks);
    plans[0].forEach((t,i)=>{if(!t.rail)for(let k=1;k<4;k++)assert.ok(rank[plans[k][i].do]>=rank[plans[k-1][i].do]);assert.ok(t.why);});
  }
  const all=lines.flatMap(([,l])=>l.crew.filming({who:'rookie'}).tricks.filter(t=>!t.rail));assert.ok(all.some(t=>t.do==='wait')&&all.every(t=>t.do!=='up'||t.land-t.off<=.4));
});
test('Your word goes: a route for one jump, a side, and keys',()=>{
  const t=crew.filming({who:'rookie'}).tricks.find(t=>!t.rail), f=FILMER.tidy({who:'rookie'});
  for(const how of ['up','beside','wait']){FILMER.setRoute(f,t.off,how);assert.equal(crew.filming(f).tricks.find(k=>k.off===t.off).do,how);}
  FILMER.setRoute(f,t.off,'auto');assert.deepEqual(f.tricks,{});
  for(const [side,sign] of [['left',-1],['right',1]]){const film=crew.filming({who:'legend',side});for(const t of film.tricks)if(t.do==='beside')assert.equal(Math.sign(film.at((t.off+t.land)/2).ang),sign,side);}
  const k=FILMER.tidy({who:'pro'}), at=8;FILMER.put(k,at-1,{ang:70,dist:5,high:1.5});FILMER.put(k,at+1.5,{ang:70,dist:5});
  const got=crew.filming(k).at(at);assert.ok(Math.abs(got.ang-70)<22&&Math.abs(got.dist-5)<1.5,JSON.stringify(got));
  const p=crew.filming(k), m=p.path.find(q=>q.t===at), back=p.from(at,...m.them);assert.ok(Math.abs(back.ang-got.ang)<2&&Math.abs(back.dist-got.dist)<.3);
  const s=FILMER.tidy({keys:[{t:5,ang:120,dist:9,high:1.2,stand:true},{t:8,ang:10}]}), still=crew.filming(s).path.filter(q=>q.t>5.1&&q.t<7.8);assert.ok(still.every(q=>q.still&&q.them[1]===still[0].them[1]));
});
test('Filmer settings survive bad input, and keys can be set, moved and removed',()=>{
  assert.deepEqual(FILMER.tidy(null),FILMER.tidy({who:'x',gear:'y',side:3,tricks:{a:'up',2:'fly'},keys:[null,{t:'1'}]}));
  const f=FILMER.tidy({});assert.equal(FILMER.at(f,1),null);assert.equal(FILMER.on(f,1),-1);assert.equal(FILMER.pull(f,1),0);
  FILMER.put(f,2,{ang:170},{ang:20,dist:6,high:1,size:0});FILMER.put(f,4,{ang:-170});assert.equal(f.keys[0].dist,6);assert.equal(FILMER.add(f,2),false);
  assert.ok(Math.abs(FILMER.at(f,3).ang)>175);assert.ok(FILMER.drop(f,2)&&FILMER.drop(f,4)&&!f.keys.length);
  assert.deepEqual(FILMER.tidy(JSON.parse(JSON.stringify(f))),f);
});
