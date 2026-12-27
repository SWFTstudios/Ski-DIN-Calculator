/* Faces, gestures and dances: every one gives real numbers, starts and ends standing still, stays within reach, and works on a rider. */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MOODS,PARTS,faceOf,feel,moodAt,moodOf} from '../public/feelings.js';
import {ACTS,FIRST,STEPS,acting,gestOf,secsOf} from '../public/gestures.js';
import {DANCE,DANCES,LOUNGE,lounging} from '../public/lounge.js';
import {GESTURES} from '../public/hangout.js';
const sound=(o,name)=>{for(const v of Object.values(o))if(typeof v==='number')assert.ok(Number.isFinite(v),name);else if(v&&typeof v==='object')sound(v,name);};
const body=()=>({hip:[0,.5,0],lean:0,tilt:0,twist:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0,swing:1,w:1,hands:[[.13,.5,.05],[-.13,.5,.05]],feet:[[.07,0,0,0,.1,0],[-.07,0,0,0,-.1,0]]});
test('every mood is made of movements the face has',()=>{
  const head=readFileSync(new URL('../public/cloth/moods.cloth',import.meta.url)).toString('latin1');
  for(const [k,unit] of Object.entries(PARTS))for(const side of unit.includes('*')?['left','right']:[''])assert.ok(head.includes(unit.replace('*',side)),k);
  assert.equal(new Set(MOODS.map(m=>m.id)).size,MOODS.length);
  MOODS.forEach((m,i)=>{for(const k in m.face)assert.ok(PARTS[k]||PARTS[k.replace(/[LR]$/,'')],m.id+' '+k);for(let t=0;t<12;t+=.05)for(const talk of [0,1]){const o=feel(i,t,{talk,seed:.3});sound(o,m.id);for(const k in o.face)assert.ok(Math.abs(o.face[k])<2.2,`${m.id} ${k} ${o.face[k]}`);assert.ok(Math.abs(o.nod)<.7&&Math.abs(o.look)<.7,m.id);}});
});
test('a face eases from one mood into the next',()=>{
  const p={sway:0,mood:moodAt('happy'),gestT:0}, keep={};let was=null;
  for(let i=0;i<120;i++){p.sway+=2.8/60;if(i===60)p.mood=moodAt('sad');const o=faceOf(p,keep);if(was&&i>58&&i<80)assert.ok(Math.abs((o.face.smile||0)-was)<.16,`frame ${i}`);was=o.face.smile||0;}
  assert.ok(was<.1);
});
test('a rider gets a face for what happens',()=>{
  assert.equal(moodOf({v:5}),0);assert.equal(moodOf({tumble:1,rise:0}),moodAt('scared'));assert.equal(moodOf({foot:true,gest:gestOf('shivering'),gestT:.5}),moodAt('cold'));assert.equal(moodOf({mood:3,v:0}),3);
});
test('gestures start and end standing still, and nobody reaches further than an arm',()=>{
  assert.equal(new Set(ACTS.map(a=>a.id)).size,ACTS.length);
  ACTS.forEach((a,i)=>{const g=i+FIRST;assert.equal(gestOf(a.id),g);if(a.mood)assert.equal(MOODS[moodAt(a.mood)].id,a.mood,a.id);
    for(let k=1;k<200;k++){const o=acting(g,k/200);sound(o,a.id);for(const h of ['a','b'])if(o[h])assert.ok(Math.hypot(...o[h])<.35,`${a.id} ${h} at ${k/200}`);}
    assert.ok(acting(g,1e-4).w<.01&&acting(g,1-1e-4).w<.01,a.id);
    for(const hang of [0,DANCE])for(const extra of [{},{item:1,itemIn:1},{haul:true}]){let was=null;for(let k=1;k<200;k++){const o=lounging({...LOUNGE,sway:1,v:0,hang,hangK:hang?1:0,hangA:0,hangT:0,gest:g,gestT:k/200,...extra},body());sound(o,a.id);
      if(was)for(const j of [0,1]){const d=Math.hypot(...o.hands[j].map((v,q)=>v-was.hands[j][q]))/(secsOf(g)/200);assert.ok(d<6.5,`${a.id} jerks ${d.toFixed(1)}`);}was=o;}}});
  for(const [,id] of GESTURES)assert.ok(id==='wave'||id==='high-five'||gestOf(id),id); // those two live in lounge.js
});
test('dances keep both feet near the snow and blend into each other',()=>{
  assert.equal(DANCES.length,4+STEPS.length);
  for(let a=0;a<=DANCES.length-1;a+=.25)for(let b=0;b<16;b+=.05){const o=lounging({...LOUNGE,sway:1,v:0,hang:DANCE,hangK:1,hangA:a,hangT:b},body());sound(o,DANCES[Math.floor(a)]);assert.ok(o.feet.every(f=>f[1]>-.02&&f[1]<.2),DANCES[Math.floor(a)]);}
});
