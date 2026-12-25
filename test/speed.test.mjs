import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,MOUNTAIN,plainSlope} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import {exposure} from '../public/views.js';
const c=makeCourse(MOUNTAIN), G=9.81;
const ride=(course,s,x,v,o={})=>{const p=Object.assign(spawn(course,s,x),{going:true,v,level:'beginner',grade:course.pitch(s)},o);p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};
const step=(p,course=c)=>advance(p,course,1/120);
function slide(name,v,level='beginner'){
  const f=c.rails.find(f=>f.name===name), p=ride(c,f.s-1,f.x,v,{level}), out={floats:0,high:0,load:0,air:0};let was=false;
  for(let i=0;i<2400&&p.s<f.s+f.off+20&&(p.s<f.s+f.off||p.surface==='air');i++){
    p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));if(p.surface==='snow')p.move=0;
    step(p);
    if(p.float){out.high=Math.max(out.high,p.y-c.railY(f,p.s));out.air+=1/120;if(!was)out.floats++;}
    was=p.float;out.load=Math.max(out.load,p.rail?p.load:0);
  }
  return Object.assign(out,{p});
}
test('Speed decides whether a kink holds you: slow sticks, fast floats, faster floats further',()=>{
  for(const name of ['Down-flat-down','Kinked rail']){
    const slow=slide(name,7),mid=slide(name,12),fast=slide(name,name==='Kinked rail'?17:14);
    assert.equal(slow.floats,0);assert.ok(mid.floats&&fast.floats,name);
    if(name==='Kinked rail')assert.ok(fast.high>mid.high,JSON.stringify([mid.high,fast.high]));
    assert.ok(fast.high<.8);
    for(const r of [slow,mid,fast]){assert.equal(r.p.stats.falls,0);assert.equal(r.p.stats.rails,1);}
    assert.ok(fast.load>slow.load+.4,'dips press harder at speed');
  }
  assert.equal(slide('Flat rail',20).floats,0);
});
test('A flat rail takes off exactly the speed friction and air take',()=>{
  const course=plainSlope(9,[{kind:'rail',name:'R',s:100,x:0,ramp:12,path:[[0,.5],[60,.5]]}]), p=ride(course,104,0,12);
  while(!p.rail)step(p,course);
  const v=p.v,g=Math.tan(9*Math.PI/180),k=1/Math.hypot(1,g);for(let i=0;i<120;i++){p.tip=p.tipV=0;step(p,course);}
  const mid=(v+p.v)/2, want=G*g*k-.07*G*k-.5*.6/84*mid*mid;
  assert.ok(Math.abs(p.v-v-want)<.03,(p.v-v)+' vs '+want);
});
test('Coming onto a rail at an angle carries only the speed that points along it, and pushes you over',()=>{
  const course=plainSlope(9,[{kind:'rail',name:'R',w:.6,s:100,x:0,path:[[0,.5],[60,.5]]}]);
  const land=turn=>{const f=course.rails[0],s=f.s+f.on+4,p=ride(course,s,turn?-.3:0,12,{level:'advanced',turn});Object.assign(p,{surface:'air',y:course.railY(f,s)+.15,vy:-3,popped:true});while(p.surface==='air')step(p,course);assert.ok(p.rail);return p;};
  const straight=land(0),across=land(.4);
  assert.ok(across.v<straight.v*.95);assert.ok(across.tipV>straight.tipV+1);
});
test('Flight distance grows with speed as gravity says, and too fast for a jump lands flat',()=>{
  const f=c.features.find(f=>f.name==='Medium table'), go=v=>{const p=ride(c,f.s-3,f.x,v,{level:'advanced'});while(p.surface==='snow')step(p);const at=p.s;while(p.surface==='air')step(p);return [p.s-at,p.msg];};
  const [a]=go(12),[b]=go(16),[,over]=go(27);
  assert.ok(b/a>(16/12)**1.5);assert.match(over,/flat|Heavy/);
});
test('Riding down from the run-in at normal speed, no jump lands you flat',()=>{
  for(const f of c.features.filter(f=>f.kind==='jump'))for(const v of [15,17]){const p=ride(c,f.s-3,f.x,v,{level:'advanced'});while(p.surface==='snow')step(p);while(p.surface==='air')step(p);assert.equal(p.stats.falls,0,f.name+' '+v+' '+p.msg);}
});
test('Spins build and fade instead of switching on and off',()=>{
  const hill=plainSlope(10), p=ride(hill,50,0,12,{level:'advanced'});p.y+=8;Object.assign(p,{surface:'air',vy:4,popped:true,startYaw:0,move:1});
  advance(p,hill,.05);const early=p.spin;assert.ok(early>1&&early<5,early);
  advance(p,hill,.6);const full=p.spin;assert.ok(full>7&&full<=9.2,full);
  p.move=0;advance(p,hill,.1);assert.ok(p.spin>full*.3&&p.spin<full*.6,p.spin);
});
test('Motion blur is on while you move and off when standing, walking or in steady mode',()=>{
  const p=ride(c,150,0,15);assert.equal(exposure(p),1);assert.equal(exposure(p,true),0);p.v=.5;assert.equal(exposure(p),0);p.v=9;p.foot=true;assert.equal(exposure(p),0);
});
