import {test} from 'node:test';
import assert from 'node:assert/strict';
import rumble from '../public/rumble.js';
const {RUMBLE}=rumble, dt=1/60;
const snow={surface:'snow',v:15,buzz:.6,edge:0,load:1,low:false,crouch:0,down:0,lipIn:null}, air={...snow,surface:'air',popped:true};
const run=(feel,p,n=1)=>{let f;for(let i=0;i<n;i++)f=feel.step(p,dt);return f;};
const quiet=f=>f.strong<.02&&f.weak<.02;

test('snow hums, more when it is rough and fast, and not at all standing still or in the air',()=>{
  const at=p=>run(RUMBLE.makeFeel(),{...snow,...p},5).weak;
  assert.ok(at({})>.03);assert.ok(at({buzz:1.2})>at({}));assert.ok(at({v:4})<at({}));
  assert.equal(at({v:0}),0);assert.equal(at({foot:{}}),0);
  const feel=RUMBLE.makeFeel();run(feel,snow,5);run(feel,air,30);assert.ok(quiet(run(feel,air)));
});
test('a pop tightens as it charges, clicks once when full, and kicks as it lets go',()=>{
  const feel=RUMBLE.makeFeel();run(feel,snow,5);
  const half=run(feel,{...snow,low:true,crouch:.5},10), most=run(feel,{...snow,low:true,crouch:.9},10);assert.ok(most.weak>half.weak&&most.strong>half.strong);
  let clicks=0;for(let i=0;i<60;i++)if(feel.step({...snow,low:true,crouch:1},dt).hit)clicks++;assert.equal(clicks,1);
  const pop=run(feel,air);assert.ok(pop.strong>.8);assert.equal(pop.charge,0);assert.ok(quiet(run(feel,air,20)));
});
test('it taps when it is time to let go, once for each lip, and only while the pop is held',()=>{
  const taps=p=>{const feel=RUMBLE.makeFeel();run(feel,snow,2);let n=0;for(const lipIn of [1,.6,.3,.18,.1,.05])if(feel.step({...snow,...p,lipIn},dt).now&&feel.step({...snow,...p,lipIn},dt).hit===0)n++;return n;};
  assert.ok(taps({low:true,crouch:.6})>0);assert.equal(taps({}),0);
  const feel=RUMBLE.makeFeel();run(feel,snow);assert.equal(feel.step({...snow,low:true,crouch:.4,popNow:true},dt).now,true);assert.equal(feel.step({...snow,crouch:.4,popNow:true},dt).now,false,'not while the pop is up');
});
test('a hard landing hits harder than a soft one, and rails, falls and losing your balance are felt',()=>{
  const land=touchForce=>{const feel=RUMBLE.makeFeel();run(feel,air,5);return feel.step({...snow,touchForce},dt).strong;};
  assert.ok(land(1)>land(.1)+.3);
  const feel=RUMBLE.makeFeel();run(feel,air,5);assert.ok(feel.step({...snow,surface:'rail',rail:{}},dt).weak>.8);
  run(feel,snow,40);assert.ok(feel.step({...snow,down:2},dt).strong>.9);
  const tip=b=>run(RUMBLE.makeFeel(),{...snow,balance:b},3).weak;assert.ok(tip(.95)>tip(.2)+.2);assert.equal(tip(.2),tip(undefined));assert.equal(tip(-1),tip(0),'sinking out of a press is no danger');
  const rail=b=>run(RUMBLE.makeFeel(),{...snow,surface:'rail',rail:{},balance:b},3).weak;assert.ok(rail(-.95)>rail(0)+.2);
});
test('a controller is played a few times a second, let go when it is quiet, and never breaks the game',async()=>{
  const said=[], pad={vibrationActuator:{playEffect:(k,e)=>{said.push(e);return Promise.reject(new Error('gone'));},reset:()=>{said.push('off');return Promise.reject(new Error('gone'));}}};
  const shake=RUMBLE.makeShake();for(let t=0;t<1000;t+=16)shake.play(pad,{strong:.2,weak:.2},1,t);
  assert.ok(said.length>=9&&said.length<=12,said.length+' effects');assert.ok(said.every(e=>e.duration>100));
  shake.play(pad,{strong:1,weak:1},1,1008);assert.equal(said.at(-1).strongMagnitude,1,'a knock does not wait its turn');
  for(let t=1100;t<1300;t+=16)shake.play(pad,{strong:0,weak:0},1,t);assert.equal(said.filter(x=>x==='off').length,1);
  const n=said.length;shake.play(pad,{strong:1,weak:1},RUMBLE.LEVELS.off,2000);assert.equal(said.length,n);
  shake.play({},{strong:1,weak:1},1,3000);shake.play(null,{strong:1,weak:1},1,3000);await 0;
  assert.equal(RUMBLE.can({}),false);assert.equal(RUMBLE.can(null),false);assert.equal(RUMBLE.can(pad),true);
});
test('a phone hears only what changed, and never misses a knock',()=>{
  const said=[], tell=RUMBLE.makeTell(d=>said.push(d.feel)), f=(o={})=>({strong:0,weak:0,hit:0,charge:0,now:false,...o});
  for(let t=0;t<3000;t+=16)tell.step(f(),1,t);assert.ok(said.length<=1,'silence is not repeated');
  said.length=0;for(let t=3000;t<6000;t+=16)tell.step(f({weak:.5}),1,t);assert.ok(said.length<=4,said.length+' messages');
  said.length=0;tell.step(f({weak:.5,hit:90}),1,6010);for(let t=6020;t<6200;t+=16)tell.step(f({weak:.5}),1,t);assert.deepEqual(said.map(x=>x.k).filter(Boolean),[90]);
  said.length=0;for(let t=7000;t<7500;t+=16)tell.step(f({weak:1,hit:90,charge:.5}),0,t);assert.ok(said.every(x=>!x.h&&!x.k));assert.equal(said[0].c,5,'the ring still fills with vibration off');
});
