import test from 'node:test';
import assert from 'node:assert/strict';
import {RESORTS} from '../public/resorts.js';
import {spawn,advance,stopAngle} from '../public/freeride.js';
import {plainSlope,makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
const hill=plainSlope(9), on=soft=>({...hill,snow:()=>soft});
const go=(o={},c=hill)=>Object.assign(spawn(c,50,0),{going:true,v:15,level:'advanced'},o);
const ride=(p,seconds,c=hill,each)=>{for(let t=0;t<seconds;t+=1/60){advance(p,c,1/60,p.board);each?.(p,t);}return p;};
const stop=(gas,soft=0,o={})=>{const c=on(soft),p=go({gas,soft,...o},c);let t=0;while(p.v>.4&&t<20){advance(p,c,1/60,p.board);t+=1/60;}return {t,far:p.s-50};};

test('How far the stick is pulled picks the stop',()=>{
  for(const [gas,name] of [[-.35,'check'],[-.65,'pizza'],[-1,'hockey']])assert.equal(ride(go({gas}),.25).stopping,name);
  assert.equal(ride(go(),.5).stopping,'');
});
test('A hockey stop throws the skis across the hill and stops in half the distance of a pizza',()=>{
  const p=ride(go({gas:-1}),.5);assert.ok(Math.abs(stopAngle(p))>1.2);assert.ok(p.plow<.1);
  const hard=stop(-1), slow=stop(-.65);
  assert.ok(hard.far<22&&hard.far>8,'hockey '+hard.far);assert.ok(slow.far>hard.far*2,'pizza '+slow.far);
});
test('Too slow for a hockey stop, a full pull is a pizza',()=>{
  const p=ride(go({gas:-1,v:4}),.3);assert.equal(p.stopping,'pizza');assert.ok(Math.abs(p.slash)<.01);assert.ok(p.plow>.5);
  ride(p,3);assert.equal(p.v,0);
});
test('Speed checks swing from side to side, take off a little speed each, and let the skis run between',()=>{
  const p=go({gas:-.35}), sides=new Set();let least=1;
  ride(p,1.5,hill,(p,t)=>{if(Math.abs(p.slash)>.4)sides.add(Math.sign(p.slash));if(t>.5)least=Math.min(least,Math.abs(p.slash));});
  assert.equal(sides.size,2);assert.ok(least<.1);assert.ok(p.v>9&&p.v<13.5,'still moving at '+p.v);
});
test('One quick flick is one speed check, and then you carry on',()=>{
  const p=go({gas:-.6});ride(p,.1);p.gas=0;let most=0;ride(p,1,hill,p=>most=Math.max(most,Math.abs(p.slash)));
  assert.ok(most>.4);assert.equal(p.stopping,'');assert.ok(Math.abs(p.slash)<.03);assert.ok(p.v>12&&p.v<14.8);
});
test('Steering picks the side of the stop, and a hard turn with a little pull only skids',()=>{
  for(const move of [-.5,.5])assert.equal(Math.sign(ride(go({gas:-1,move}),.3).slash),Math.sign(move));
  const p=ride(go({gas:-.3,move:.8}),.5);assert.equal(p.stopping,'skid');assert.ok(Math.abs(p.slash)<.01);
});
test('Boards stop on the heels whichever foot leads, and pop out of a stop straight',()=>{
  for(const goofy of [false,true]){const p=ride(go({gas:-1,board:true,goofy}),.5);assert.ok(stopAngle(p,true)*(goofy?-1:1)>1);}
  const p=ride(go({gas:-1}),.4);p.surface='air';p.y+=3;ride(p,.35);assert.equal(stopAngle(p),0);assert.ok(Math.abs(p.slash)<.05);
});
test('Deep snow is slower, turns rounder, and makes a pizza weak',()=>{
  const speed=soft=>ride(go({soft}),5,on(soft)).v, turned=soft=>Math.abs(ride(go({soft,move:.6}),.35,on(soft)).turn);
  assert.ok(speed(0)>speed(.5)&&speed(.5)>speed(1)+2);assert.ok(turned(1)<turned(0)*.85);
  assert.ok(stop(-.65,1).t>stop(-.65,0).t);assert.ok(stop(-1,1).far<22);
  const p=ride(go({v:3},on(1)),1,on(1));assert.ok(p.sink>.12);assert.equal(ride(go(),1).sink,0);
  assert.ok(ride(go({board:true,soft:1}),5,on(1)).v>speed(1),'a board floats better');
});
test('Snow gets deeper towards the trees, stays groomed at every jump and rail a crew built, and indoors and in the city it is all groomed',()=>{
  for(const [name,run] of Object.entries(RUNS)){
    if(run.open)continue; // free roam has no edges to measure from: see roam.test.mjs
    const c=makeCourse(run), s=run.finish-90;
    if(run.decor.indoor||run.decor.city){assert.equal(c.snow(s,c.half(s)+5),0);continue;}
    assert.ok(c.snow(s,c.half(s)+5)>.95,name);
    for(const f of c.features)if(!f.wild)for(let s=f.s-18;s<f.s+f.end;s+=2)for(const k of [-1,0,1])assert.ok(c.snow(s,f.x+k*(f.width||f.w)/2)<.05,`${name} ${f.name} at ${s}`);
    let deep=0;for(let s=0;s<run.finish;s+=5)for(let x=-c.half(s)+2;x<c.half(s)-2;x+=2)deep+=c.snow(s,x)>.9;// Tremblant's narrow trails are groomed from side to side, as they are there.
    // The Academy and the trick runs are groomed for learning.
    if(name!=='academy'&&!run.school&&!name.startsWith('trem')&&!RESORTS.some(r=>name.startsWith(r.prefix)))assert.ok(deep>20,name+' has powder to ride');
  }
});
