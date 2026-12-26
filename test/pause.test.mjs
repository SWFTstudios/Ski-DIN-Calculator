import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeRest} from '../public/views.js';
const flat={centre:()=>0,turned:()=>0}, root=new T.Vector3(0,0,10), p={s:10,behind:0};
const start=(x=0,y=2.4,z=5)=>{const cam=new T.PerspectiveCamera(50,1.6);cam.position.set(x,y,z);const rest=makeRest();rest.begin(cam,root,p,flat);return {cam,rest,step:(dt,still=false,ground=()=>0)=>rest.step(cam,root,1.8,p,flat,ground,dt,false,still)};};
test('Pausing carries on from where the camera was and then drifts without a jump',()=>{
  const {cam,step}=start(), was=cam.position.clone();step(.03);assert.ok(Math.abs(cam.aspect-1.6)<1e-9,'the picture keeps its shape');assert.ok(cam.position.distanceTo(was)<.6);
  let last=cam.position.clone();for(let i=0;i<300;i++){step(.033);assert.ok(cam.position.distanceTo(last)<.45);last.copy(cam.position);}
  assert.ok(cam.position.distanceTo(was)>2);
});
test('Less motion: one finished picture, and nothing moves after it',()=>{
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
