import test from 'node:test';
import assert from 'node:assert/strict';
import lib from '../public/keys.js';
import {spawn,loadPad,thumbPad,cancelTrick,release,advance} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
test('Thumb response scales with pad size and filters drift without suppressing diagonals',()=>{
  for(const r of [34,49,74]){
    const axes=(x,y,c)=>lib.thumbAxes(x*r,y*r,r,c);
    assert.deepEqual(axes(.08,-.05),[0,0]);
    assert.ok(Math.abs(axes(0,-1)[1]-1)<1e-8);
    assert.equal(axes(1,.1)[1],0);
    assert.ok(axes(.5,0,'soft')[0]<axes(.5,0)[0]&&axes(.5,0)[0]<axes(.5,0,'quick')[0]);
    const [x,y]=axes(-2,-2);assert.ok(x<0&&y>0&&Math.abs(Math.hypot(x,y)-1)<1e-6);
  }
});
test('Losing trick contact clears pressure without popping or dropping steering',()=>{
  const hill=plainSlope(10),p=Object.assign(spawn(hill,30,0),{going:true,v:9,move:.4,gas:.6});
  loadPad(p,0,0,hill);assert.ok(p.low);p.padPressure=.7;
  cancelTrick(p);release(p,hill);
  assert.equal(p.surface,'snow');assert.equal(p.padPressure,0);
  assert.equal(p.move,.4);assert.equal(p.gas,.6);assert.ok(!p.held&&!p.low);
  loadPad(p,0,0,hill);release(p,hill);assert.equal(p.surface,'air');
});

const rider=(o={})=>{const hill=plainSlope(10),p=Object.assign(spawn(hill,30,0),{going:true,v:9},o);return {hill,p,go:(x,y)=>thumbPad(p,x,y,hill),up:()=>release(p,hill),run:t=>{for(let i=0;i<t*120;i++)advance(p,hill,1/120);}};};
test('A thumb on Nose or Tail presses and never pops',()=>{
  for(const end of [1,-1])for(const board of [false,true]){
    const {p,go,up,run}=rider({board});
    go(.1,.56*end);assert.ok(!p.low&&!p.held);run(1);
    assert.ok(p.press*end>.6,'the end is loaded');assert.equal(p.surface,'snow');
    up();run(.1);assert.equal(p.surface,'snow');run(1);assert.ok(Math.abs(p.press)<.1);
    go(0,.56*end);up();run(.05);assert.equal(p.surface,'snow','a quick tap there is no pop either');
  }
});
test('Pushing a thumb up or down from the middle presses, even in a tuck',()=>{
  for(const end of [1,-1]){
    const {p,go,up,run}=rider({gas:.8});
    go(0,0);run(.3);assert.ok(p.low);
    for(let y=0;y<=1;y+=.1){go(.05,y*end);run(1/60);assert.equal(p.surface,'snow');}
    run(.6);assert.ok(p.press*end>.6);
    go(0,.4*end);run(.2);assert.ok(p.press*end>.6,'a thumb that drifts in keeps the press');
    up();run(.05);assert.equal(p.surface,'snow');
  }
});
test('The middle still pops, also out of a press, and sideways pops into a grab',()=>{
  let r=rider();r.go(.1,.2);r.up();assert.equal(r.p.surface,'air');
  r=rider();r.go(0,.7);r.run(.5);r.go(0,.1);r.run(.05);assert.equal(r.p.surface,'snow');assert.ok(r.p.low);r.up();assert.equal(r.p.surface,'air');
  r=rider();r.go(0,0);r.run(.1);r.go(.9,.2);assert.equal(r.p.surface,'air');
  r=rider({plain:true});r.go(0,.7);r.up();assert.equal(r.p.surface,'air','Simple controls have no presses');
  r=rider();r.p.spent=true;r.go(0,.9);assert.ok(!r.p.padPressure,'a grab held through the landing is not a press');
});
