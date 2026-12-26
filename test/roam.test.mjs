// Free roam: one whole mountain with no edges. Leave a trail anywhere, ride the trees and the side hits, come out on another run.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS,trailsOf,roamOf,mountainOf} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import {pack,open as unpack} from '../public/net.js';
import {makeTape} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import {CELL} from '../public/roam.js';
import './fixtures/load-runs.mjs';
const run=RUNS.copproam, c=makeCourse(run), all=new Set(trailsOf('copper').flatMap(g=>g[1].map(t=>t[0])));
const drop=(o,level='beginner')=>{const p=Object.assign(spawn(c,o.s,o.x),{base:o.base,going:true,level});c.at(p);return p;};
const easy=p=>{p.gas=p.v>13?-.35:p.v<6?.5:0;};
const ride=(p,secs,steer=()=>{},each=()=>{})=>{for(let t=0;t<secs;t+=1/60){easy(p);p.move=0;steer(p,t);advance(p,c,1/60);each(p,t);assert.ok(Number.isFinite(p.s+p.x+p.y+p.yaw+p.base+p.v));}return p;};

test('Copper has a free roam, with every trail and lift to drop in at',()=>{
  assert.equal(roamOf('copper'),'copproam');assert.equal(mountainOf('copproam'),'copper');assert.ok(c.open);
  const trails=c.spots.filter(o=>!o.lift), lifts=c.spots.filter(o=>o.lift);assert.ok(trails.length>100&&lifts.length>15);
  for(const o of trails)assert.ok(all.has(o.id),o.id);
  for(const o of c.spots){const [x,y]=c.onMap(o.s,o.x);assert.ok(x>=0&&y>=0&&x<=c.wide*2+3000&&y<=c.length+3000,o.name);assert.ok(!c.block(o.s,o.x)||Math.hypot(c.block(o.s,o.x).s-o.s,c.block(o.s,o.x).x-o.x)>.6,o.name+' starts in a tree');}
});
test('Hands off, a trail takes you down the hill along itself, without a fall',()=>{
  for(const id of ['coppandysencore','coppsoliloquy','copptripletreat']){const p=drop(c.spots.find(o=>o.id===id)), y=p.y;ride(p,60);assert.ok(y-p.y>60,id+' went down '+(y-p.y));assert.equal(p.stats.falls,0,id);}
});
test('Leave a trail on either side, ride through the trees and come out on another run',()=>{
  let crossed=0, woods=0;
  for(const o of c.spots.filter((o,i)=>i%9===0))for(const k of [1,-1]){
    const seen=new Set(), p=ride(drop(o),45,(p,t)=>{p.move=t>4&&t<7?k*.8:0;},p=>{const t=c.onTrail(p.s,p.x);if(t)seen.add(t.id);});
    crossed+=seen.size>1;woods+=p.stats.woods>0;assert.ok(p.stats.falls<3,`${o.name} ${p.stats.falls} falls`);
  }
  assert.ok(crossed>15,crossed+' rides reached another run');assert.ok(woods>3,woods+' came out of a tree line');
});
test('Trees stop you, stand clear of the trails, and are the same ones on every phone',()=>{
  const other=makeCourse(run), found=[];
  for(let i=200;i<700;i+=3)for(let j=100;j<600;j+=7){const t=c.tree(i,j);assert.deepEqual(t,other.tree(i,j));if(t)found.push(t);}
  assert.ok(found.length>2000,found.length);
  for(const t of found){const n=c.near(t.s,t.x);assert.ok(!n||n.t.kind==='glade'||n.edge>0);}
  assert.ok(c.tree(300,300)===null||Math.abs(c.tree(300,300).s-300.5*CELL)<CELL/2);
  // Straight at one, twelve metres up the hill from it, by yourself.
  let hit=0;for(const t of found.filter((t,i)=>i%200===0)){const base=c.down(t.s,t.x,0), p=drop({s:t.s-8*Math.cos(base),x:t.x-8*Math.sin(base),base},'advanced');p.v=10;for(let i=0;i<90;i++)advance(p,c,1/60);hit+=p.stats.falls>0;}
  assert.ok(hit>5,hit+' of the trees stopped you');
});
test('Side hits throw you in the air and let you land',()=>{
  assert.ok(c.hits.length>200);let flew=0, down=0;
  const some=c.hits.filter((h,i)=>i%25===0);
  for(const h of some){const p=drop({s:h.s-h.c*9,x:h.x-h.n*9,base:h.way});p.v=10.5;let up=0;for(let i=0;i<150;i++){advance(p,c,1/60);if(p.surface==='air')up+=1/60;}flew+=up>.25;down+=p.stats.falls;}
  assert.ok(flew>some.length*.6,`${flew} of ${some.length} flew`);assert.ok(down<=some.length*.15,down+' falls');
});
test('Lifts load at the foot and put you down at the top',()=>{
  for(const l of c.lifts.filter(l=>!l.carpet)){assert.ok(c.liftAt(l.foot[0]+3,l.foot[1]));const top=c.spots.find(o=>o.lift&&o.name===l.name);assert.ok(c.ground(top.s,top.x)>c.ground(...l.foot)+10,l.name);}
  assert.equal(c.liftAt(c.start.s,c.start.x),null);
});
test('Friends see which way you point, and a replay films you from beside your line',()=>{
  const p=drop(c.spots.find(o=>o.id==='coppsoliloquy')), tape=makeTape({run:'copproam',rider:{}},0);let far=0;
  for(let i=0;i<900;i++){easy(p);p.move=Math.sin(i/90);advance(p,c,1/60);tape.add(1/60,p,[],c);}
  const got=unpack(pack(p,c,0),c);assert.ok(Math.abs(p.base)>.01&&[...got].includes(Math.fround(p.base)));
  const crew=makeCrew({...tape.done()},c);
  for(const kind of ['side','knuckle','long'])for(let t=1;t<14;t+=.5){const s=crew.shot(kind,t);assert.ok(s.eye.every(Number.isFinite),kind);far=Math.max(far,Math.hypot(s.eye[0]-s.at[0],s.eye[2]-s.at[2]));}
  assert.ok(far<90,far+' metres away');
  // A filmer who rides with you turns with the hill, on the side you asked for, and goes round the trees.
  for(const who of ['rookie','pro','legend']){
    const film=crew.filming({who,side:'left'});let left=0;
    for(let t=1;t<14;t+=.5){const s=crew.shot('follow',t,{filmer:{who,side:'left'}}), q=film.at(t);assert.ok(s.eye.every(Number.isFinite)&&q.dist<40,who+q.dist);assert.ok(s.eye[1]>c.height(s.eye[2],s.eye[0]-c.centre(s.eye[2]))+.25,who);left+=q.ang<0&&q.ang>-100;}
    assert.ok(left>18,who+' '+left);
  }
});
test('On foot you can run off a trail through the trees, and never fall over one',()=>{
  const o=c.spots.find(o=>o.id==='coppandysencore'), p=drop(o);Object.assign(p,{foot:true,v:0,jog:true,going:true});
  for(let i=0;i<3600;i++){p.move=.8;p.gas=.6;advance(p,c,1/60);assert.ok(Number.isFinite(p.s+p.x+p.y));}
  assert.ok(Math.hypot(p.s-o.s,p.x-o.x)>100,'went '+Math.hypot(p.s-o.s,p.x-o.x));assert.equal(p.stats.falls,0);assert.equal(p.points,0);
});
test('Nobody gets out of the map, and the mountain carries on well past where you are turned back',async()=>{
  const {PAD,RIM}=await import('../public/roam.js'), gap=p=>Math.min(p.s,c.length-p.s,c.wide-Math.abs(p.x));
  for(const o of [...c.spots,...c.lifts.map(l=>({s:l.foot[0],x:l.foot[1]}))])assert.ok(gap(o)>RIM+20,o.name);
  // From near each side, head straight out: running, riding and in the air.
  for(const [s,x,way] of [[RIM+25,-300,Math.PI],[c.length-RIM-25,-300,0],[2500,c.wide-RIM-25,Math.PI/2],[2500,RIM+25-c.wide,-Math.PI/2]])for(const how of ['foot','ski','air']){
    const p=drop({s,x,base:way},'advanced');let least=1e9;p.v=how==='foot'?0:20;if(how==='foot')Object.assign(p,{foot:true,jog:true,view:0});if(how==='air'){p.surface='air';p.y+=6;p.vy=8;}
    for(let i=0;i<1500;i++){p.gas=how==='foot'?1:.3;p.move=0;advance(p,c,1/60);least=Math.min(least,gap(p));assert.ok(Number.isFinite(p.s+p.x+p.y));}
    assert.ok(least>=RIM-.01,`${how} got to ${least} m from the end`);
  }
  // No step where the survey ends, and hills, not a cliff, beyond it.
  for(let k=-c.wide;k<c.wide;k+=37)for(const at of [d=>[-d,k],d=>[c.length+d,k],d=>[Math.min(c.length,k+c.wide),c.wide+d],d=>[Math.min(c.length,k+c.wide),-c.wide-d]]){
    assert.ok(Math.abs(c.ground(...at(.5))-c.ground(...at(-.5)))<2.5);
    for(let d=0;d<PAD-10;d+=8)assert.ok(Math.abs(c.ground(...at(d+8))-c.ground(...at(d)))<20,`${at(d)}`);
  }
});
test('On an ordinary run you can walk down to the lodge, but not into it',()=>{
  const c=makeCourse(RUNS.coppandysencore), p=Object.assign(spawn(c,c.finish+60,0),{foot:true,jog:true,going:true,gas:1,view:0});
  for(let i=0;i<1200;i++){p.gas=1;advance(p,c,1/60);}assert.ok(p.s>c.finish+75&&p.s<c.finish+87,`${p.s-c.finish}`);
});
