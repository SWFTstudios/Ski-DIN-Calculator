import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {RUNS,makeCourse} from '../public/course.js';
import {villageOf} from '../public/village.js';
import {makeFolk} from '../public/basefolk.js';
import {POSES,REACH,dress,makePeople,newPose} from '../public/people.js';
import {makeReady} from '../public/ready.js';
import {dice,whosHere} from '../public/smalltalk.js';
const base=(id='laps')=>villageOf(makeCourse({...RUNS[id],id})).bases[0], still=()=>({s:0,x:0,v:0,turn:0,foot:true});
const alone=(what='stand')=>{const b=base(), F=makeFolk(b,{count:200,rand:dice(3)}), p=F.folk.find(p=>p.doing===what&&!p.up&&!p.h&&!p.staff);F.folk.length=0;F.folk.push(p);p.left=1e9;return {F,p};};

test('A resort town is full, and people do all kinds of things there',()=>{
  const b=base(), F=makeFolk(b,{count:265,rand:dice(5)}), did=new Set();assert.ok(F.folk.length>=250,F.folk.length+' people');
  for(let i=0;i<30*60;i++){F.step(1/30,{hidden:()=>true});if(i%15===0)for(const p of F.folk)did.add(p.doing);}
  for(const what of ['throw','pose','photo','build','stroll','walk','dance','warm'])assert.ok(did.has(what),what);
  assert.ok(F.folk.some(p=>p.look.toast),'somebody is toasting a marshmallow');
});
test('The way in from the hill stays open',()=>{for(const id of ['laps','freeway','superpipe']){const b=base(id);for(const o of b.spots){const u=(o.s-b.at.s), v=o.x-b.at.x;if(u>30&&u<55)assert.ok(Math.abs(v)>3,`${id} ${o.group} ${o.do}`);}}});
test('Walk into somebody and they make way, look round, and go back once you are gone',()=>{
  const {F,p}=alone(), [s,x]=[p.s,p.x], me=still();let touched=false, looked=false, least=9;
  for(const w of [0,1.5,3,4.5]){p.s=s;p.x=x;me.turn=w;me.v=1.3;me.s=s-Math.cos(w)*2.5;me.x=x-Math.sin(w)*2.5+.02;
    for(let i=0;i<30*4;i++){me.s+=Math.cos(w)*me.v/30;me.x+=Math.sin(w)*me.v/30;F.step(1/30,{me});least=Math.min(least,Math.hypot(p.s-me.s,p.x-me.x));touched||=p.brush>0;looked||=p.see!==null;assert.ok(Math.hypot(p.s-s,p.x-x)<2.5,'not pushed far');}
    for(let i=0;i<30*4;i++)F.step(1/30,{me:{...me,s:s+50}});assert.ok(Math.hypot(p.s-s,p.x-x)<.05,'back where they were');}
  assert.ok(looked);assert.ok(least>.2,'you never stand inside them: '+least.toFixed(2));assert.ok(touched||least>.5);
});
test('Stand still next to somebody and they stay as they are',()=>{const {F,p}=alone(), s=p.s, x=p.x, me={...still(),s:p.s+.9,x:p.x};for(let i=0;i<60;i++)F.step(1/30,{me});assert.ok(Math.hypot(p.s-s,p.x-x)<.02);});
test('Come in fast on skis and most people step out of your line',()=>{
  const {F,p}=alone(), s=p.s, x=p.x;p.one=.3;const me={s:s-14,x,v:9,turn:0,foot:false};for(let i=0;i<90&&me.s<p.s-.2;i++){me.s+=me.v/30;F.step(1/30,{me});}
  assert.ok(Math.abs(p.x-me.x)>.8,'out of the way by '+Math.abs(p.x-me.x).toFixed(2));
});
test('Whoever sits, serves or plays the music stays put',()=>{const b=base(), F=makeFolk(b,{count:200,rand:dice(3)});for(const p of F.folk.filter(p=>p.h||p.staff).slice(0,40)){const s=p.s, x=p.x;p.left=1e9;const me={...still(),s:s-.4,x,v:1.4};F.step(1/30,{me});if(p.doing==='walk')continue;assert.equal(p.s,s);assert.equal(p.x,x);}});
test('Nobody is pushed into a wall',()=>{
  const b=base(), F=makeFolk(b,{count:250,rand:dice(9)}), me=still(), r=dice(4);let bad=0;Object.assign(me,{s:b.s,x:b.x,v:1.4});
  for(let i=0;i<30*90;i++){if(i%60===0){const p=F.folk[r()*F.folk.length|0];me.turn=Math.atan2(p.x-me.x,p.s-me.s);}me.s+=Math.cos(me.turn)*me.v/30;me.x+=Math.sin(me.turn)*me.v/30;F.step(1/30,{me,hidden:()=>true});if(i%30===0)for(const p of F.folk){assert.ok(Number.isFinite(p.s+p.x+p.way));if(p.moved&&F.way.inside(p.s,p.x,-.05))bad++;}}
  assert.ok(bad<4,bad+' in a wall');
});
test('The further off somebody is, the plainer they are drawn, and far ones cost one order for all of them',()=>{
  const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(), all=makePeople({scene,most:300,cam,reach:REACH.phone}), pose=newPose(), look=dress(dice(2));POSES.stand(pose,1,{way:.4});
  all.start();const at=(z)=>({x:0,y:0,z,yaw:0}), cells=[];for(let i=0;i<300;i++)cells.push(all.put(look,at(3+i*.4),pose));all.done();
  const [near,mid,far]=all.levels;assert.equal(near+mid+far,300);assert.ok(near>0&&near<=22&&mid>30&&far>200,`${near} ${mid} ${far}`);assert.equal(cells[0],null);assert.equal(cells.at(-1).level,2);
  all.start();assert.ok(all.again(cells.at(-1)));assert.ok(!all.again(null));all.done();assert.deepEqual(all.levels,[0,0,1]);
  // Never more with every piece than there is room for: the rest are drawn plainly instead of losing a leg.
  all.start();for(let i=0;i<60;i++)all.put(look,at(4),pose);all.done();assert.deepEqual(all.levels,[22,38,0]);
});
test('Until its program is ready a thing is left out, and when you stand still the picture waits',()=>{
  let ready=false;const made=new Map(), gl={domElement:{addEventListener(){}},properties:{get:m=>made.get(m)||{}},shadowMap:{enabled:false},getRenderTarget:()=>null,compile(o){made.set(o.material,{currentProgram:{isReady:()=>ready}});},initTexture(){}};
  const scene=new THREE.Scene(), a=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshBasicMaterial()), g=makeReady(gl);scene.add(a);
  assert.equal(g.look(scene,null,true),false);assert.equal(g.look(scene,null,false),true);assert.equal(a.layers.mask,0);
  ready=true;assert.equal(g.look(scene,null,false),true);assert.equal(a.layers.mask,1);assert.equal(g.hidden,0);
  ready=false;const b=new THREE.Mesh(a.geometry,new THREE.MeshBasicMaterial());scene.add(b);g.look(scene,null,false);assert.equal(b.layers.mask,0);g.flush();assert.equal(b.layers.mask,1);
});
test('A new place is got ready a few pieces at a time, never all in one picture',()=>{
  const made=new Map();let most=0, now=0, asked=0;const gl={domElement:{addEventListener(){}},properties:{get:m=>made.get(m)||{}},shadowMap:{enabled:false},getRenderTarget:()=>null,initTexture(){},
    compile(o){now++;const till=performance.now()+4;while(performance.now()<till);made.set(o.material,{currentProgram:{isReady:()=>true,getUniforms(){asked++;}}});}};
  const scene=new THREE.Scene(), box=new THREE.BoxGeometry(), g=makeReady(gl);for(let i=0;i<30;i++)scene.add(new THREE.Mesh(box,new THREE.MeshBasicMaterial()));
  let pictures=0;while(!g.look(scene,null,true)&&pictures++<99){most=Math.max(most,now);now=0;}
  assert.ok(most<=4,`${most} kinds in one picture`);assert.equal(asked,30);assert.equal(g.hidden,0);assert.equal(g.near,1);
});
test('Everybody in a big crowd is somebody else, those you know first',()=>{
  const who=whosHere('LAPS',[7,190]), F=makeFolk(base(),{count:265,rand:dice(5),cast:who}), ids=F.folk.map(p=>p.who.id);
  assert.ok(ids.length>=250);assert.equal(new Set(ids).size,ids.length);assert.equal(who(0).id,'LAPS#7');assert.equal(who(1).id,'LAPS#190');
  const worn=new Map();for(const p of F.folk)worn.set(p.look.jacket,(worn.get(p.look.jacket)||0)+1);assert.ok(Math.max(...worn.values())<ids.length*.2,'jackets are mixed');
});
