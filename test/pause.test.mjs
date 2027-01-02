import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeRest} from '../public/views.js';
const flat={centre:()=>0,turned:()=>0}, root=new T.Vector3(0,0,10), p={s:10,behind:0};
const start=(x=0,y=2.4,z=5)=>{const cam=new T.PerspectiveCamera(50,1.6);cam.position.set(x,y,z);const rest=makeRest();rest.begin(cam,root,p,flat);return {cam,rest,step:(dt,still=false,ground=()=>0)=>rest.step(cam,root,1.8,p,flat,ground,dt,false,still,still?0:1)};};
test('Pausing carries on from where the camera was and then drifts without a jump',()=>{
  const {cam,step}=start(), was=cam.position.clone();step(.03);assert.ok(Math.abs(cam.aspect-1.6)<1e-9,'the picture keeps its shape');assert.ok(cam.position.distanceTo(was)<.6);
  let last=cam.position.clone();for(let i=0;i<300;i++){step(.033);assert.ok(cam.position.distanceTo(last)<.45);last.copy(cam.position);}
  assert.ok(cam.position.distanceTo(was)>2);
});
test('Less motion, and no spinning camera: one finished picture, and nothing moves after it',()=>{
  const {cam,step}=start();step(.016,true);const at=cam.position.clone();for(let i=0;i<20;i++)step(.016,true);assert.ok(cam.position.distanceTo(at)<1e-6);
});
test('You can turn and zoom as far as you like, and the camera never goes under the snow or into the rider',()=>{
  const {cam,rest,step}=start(), hill=()=>.4;rest.turn(400,-900);rest.zoom(-9000);step(.03,false,hill);assert.ok(cam.position.y>=.85-1e-9);assert.ok(cam.position.distanceTo(root)>1);
  rest.zoom(90000);step(.03,false,hill);assert.ok(cam.position.distanceTo(root)<13);const at=cam.position.clone();step(.5,false,hill);assert.ok(cam.position.distanceTo(at)<1e-6,'your own view stays put');
});
test('Pausing from inside the goggles starts from behind you',()=>{const {cam,step}=start(0,1.6,10.1);step(.01);assert.ok(cam.position.z<10);});
test('Every page of the pause menu has a place',()=>{
  const s=fs.readFileSync(new URL('../public/hub.js',import.meta.url),'utf8'), doors=s.slice(s.indexOf('const DOORS={'),s.indexOf('const doorOf='));
  const menu=s.slice(s.indexOf('const MENU={'),s.indexOf('function dropIn(')), pages=[...menu.matchAll(/^  (\w+):(?:\{|ONLINE)/gm)].map(m=>m[1]);assert.ok(pages.length>15);
  for(const k of pages)assert.ok(doors.includes(`'${k}'`),k+' is in no section');
});
test('Every section of the menu has a picture that the server has',async()=>{
  const {createRequire}=await import('node:module'), DECK=createRequire(import.meta.url)('../public/pausedeck.js'), served=fs.readFileSync(new URL('../src/reliefs.js',import.meta.url),'utf8'), s=fs.readFileSync(new URL('../public/hub.js',import.meta.url),'utf8');
  const doors=[...s.slice(s.indexOf('const DOORS={'),s.indexOf('const doorOf=')).matchAll(/^  (\w+):\[/gm)].map(m=>m[1]);assert.ok(doors.length>=10);
  for(const d of doors){assert.ok(DECK.PICS[d],d+' has no picture');assert.ok(served.includes(`'/${DECK.PIC(DECK.picOf(d))}'`),d);assert.ok(DECK.card(d,0,{title:'<b>',line:''},x=>x.replace('<','&lt;')).includes('&lt;b>'));}
  const {EVENTS}=await import('../public/contest.js'), {mountainOf}=await import('../public/course.js');
  for(const e of EVENTS)assert.ok(served.includes(`'/${DECK.placeOf(e.run,mountainOf(e.run))}'`),e.id);
});
test('A section can send the camera round without a jump, but never once you have turned it yourself',()=>{
  const {cam,rest,step}=start(), to=new T.Vector3();for(let i=0;i<120;i++)step(.033);
  rest.aim({r:3,e:.1,front:0});const last=cam.position.clone();for(let i=0;i<300;i++){step(.033);assert.ok(cam.position.distanceTo(last)<.45);last.copy(cam.position);}
  assert.ok(Math.abs(cam.position.distanceTo(root)-3)<1,'it came closer');
  rest.turn(200,0);step(.03);to.copy(cam.position);rest.aim({r:10,front:2});for(let i=0;i<60;i++)step(.033);assert.ok(cam.position.distanceTo(to)<1e-6);
});
test('Every page of the menu has a line that says what it is, short enough for its tile, in every language',async()=>{
  const {SAY,FRONT,MORE}=(await import('../public/pausedeck.js')).default, hub=fs.readFileSync(new URL('../public/hub.js',import.meta.url),'utf8');
  const pages=[...hub.slice(hub.indexOf('const MENU={'),hub.indexOf('function dropIn(')).matchAll(/^  (\w+):(?:\{|ONLINE)/gm)].map(m=>m[1]), doors=[...hub.slice(hub.indexOf('const DOORS={'),hub.indexOf('const doorOf=')).matchAll(/^  \w+:\['[^']+','([^']+)'/gm)].map(m=>m[1]);
  assert.ok(pages.length>35&&doors.length===11);for(const k of [...pages,...[...FRONT.solo,...FRONT.multi,...MORE.solo,...MORE.multi].filter(k=>/:/.test(k)).map(k=>k.split(':')[1])])assert.ok(SAY[k],k+' has no line in SAY');
  for(const l of [...Object.values(SAY),...doors])assert.ok(l.length<=55,l);
  for(const id of ['fr','de','es','ja']){const words=(await import('data:text/javascript,'+encodeURIComponent(fs.readFileSync(new URL(`../public/lang-${id}.js`,import.meta.url),'utf8')))).default;for(const l of [...Object.values(SAY),...doors])assert.ok(words[l],id+': '+l);}
});
test('With the spinning camera off it never goes round you, and with it on it goes as fast as you said',()=>{
  const turn=(pace,secs=20)=>{const cam=new T.PerspectiveCamera(50,1.6);cam.position.set(0,2.4,5);const rest=makeRest(), way=()=>Math.atan2(cam.position.x-root.x,cam.position.z-root.z);rest.begin(cam,root,p,flat);
    const run=(s,aim)=>{if(aim)rest.aim(aim);for(let i=0;i<s*30;i++)rest.step(cam,root,1.8,p,flat,()=>0,1/30,false,false,pace);return way();};
    const a=run(1), b=run(secs,{r:3,e:.1,front:1.2}), c=run(10);return {still:Math.abs(b-a),drift:c-b};};
  const off=turn(0), slow=turn(1), fast=turn(3);assert.ok(off.still<1e-6&&Math.abs(off.drift)<1e-6,'off stays at its side, also when a page would like another');
  assert.ok(slow.drift>.3&&Math.abs(fast.drift/slow.drift-3)<.05,`${slow.drift} ${fast.drift}`);
});
test('Nobody gets a spinning camera without asking, and every place goes by the same switch',()=>{
  const read=f=>fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8'), hub=read('hub.js'), lib=read('library.js'), world=read('world.js'), teach=read('teach.js');
  assert.ok(hub.includes('spinPace=()=>S.circle===true?S.circleSpeed||1:0')&&lib.includes('s.circle===true?s.circleSpeed||1:0'),'on only when it is true');
  assert.match(world,/let circling = 0;/);assert.match(world,/orbit\.a \+= real \* circling/);assert.match(teach,/yaw\+=dt\*\.45\*circle/);assert.match(lib,/yaw\+=dt\*\.45\*view\.spin/);
});
