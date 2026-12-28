import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import {spawn,advance,loadPad,release} from '../public/freeride.js';

const DT=1/120, rail=(x,{long=14,h=.45,...more}={})=>({kind:'rail',name:'R',s:100,x,w:.08,h,bare:true,street:true,parts:[['down',long]],...more});
const pair=(gap,more)=>plainSlope(6,[rail(-gap/2,more),rail(gap/2,more)]);
/* Ride at the gap, pop, turn a quarter. `hop` hops half way round once up there. `each(p, t)` has the stick on the steel. */
function go(c,{board=false,level='intermediate',x=0,spin=1,hop=0,each}={}){
  const f=c.rails[0], start=f.s+f.on, p=Object.assign(spawn(c,start-8,x),{own:true,going:true,level,v:7,board});p.vy=p.v*c.pitch(p.s);
  let popped=false, on=0, two=0, hops=0;
  for(let t=0;t<6;t+=DT){
    p.move=0;
    if(!popped){if(start-p.s<4.8&&!p.held)loadPad(p,0,0,c);if(start-p.s<2.6){release(p,c);popped=true;}}
    const turned=Math.abs(p.yaw-p.startYaw)+Math.abs(p.spin)*.12;
    if(p.surface==='air'&&popped)p.move=!on?(turned<Math.PI/2?spin:0):hops===1&&turned<Math.PI?hop:0;
    if(p.rail){on+=DT;if(p.twin)two+=DT;each?.(p,two);if(hop&&!hops&&on>.5&&!p.held)loadPad(p,0,0,c);else if(p.held&&on>.7){p.move=hop;release(p,c);hops=1;}}
    advance(p,c,DT,board);
    if(p.stats.falls||on&&p.surface==='snow')break;
  }
  return {p,on,two,hops};
}
test('Skis and boards lie across two level rails and stay up by themselves, with any help and from a little to one side',()=>{
  for(const board of [false,true])for(const level of ['beginner','intermediate','advanced'])for(const gap of [.7,1.1,1.5])for(const x of [-.15,0,.15])for(const spin of [1,-1]){
    const o=go(pair(gap),{board,level,x,spin}), name=`${board?'board':'skis'} ${level} ${gap} ${x} ${spin}`;
    assert.equal(o.p.stats.falls,0,name);assert.ok(o.two>1.2,name+' '+o.two);assert.ok(o.on-o.two<.2,name);
  }
});
test('A pop and a 180 up there comes down on both again',()=>{
  for(const board of [false,true])for(const level of ['beginner','intermediate','advanced'])for(const hop of [1,-1]){
    const o=go(pair(1.2),{board,level,hop}), name=`${board} ${level} ${hop}`;
    assert.equal(o.hops,1,name);assert.equal(o.p.stats.falls,0,name);assert.ok(o.two>.9&&o.on-o.two<.2,name+' '+o.two);
  }
});
test('It works on boxes as well, but not over a gap longer than your skis or when one is much higher',()=>{
  const box={w:.4,h:.4,box:true};assert.ok(go(pair(1.3,box)).two>1.2);
  assert.equal(go(pair(2.2)).two,0);
  assert.equal(go(plainSlope(6,[rail(-.55,{h:.8}),rail(.55)])).two,0);
});
test('A long push, or one rail that stops before the other, tips you off to that side without a crash on low rails',()=>{
  const pushed=go(pair(1.1),{each:p=>{p.move=1;}});assert.ok(pushed.two>.6&&pushed.two<1.7,'it takes a while: '+pushed.two);assert.equal(pushed.p.stats.falls,0);
  for(const [a,b] of [[6,14],[14,6]]){const o=go(plainSlope(6,[rail(-.55,{long:a}),rail(.55,{long:b})]));assert.ok(o.two>.2&&o.two<1,String(o.two));assert.equal(o.p.stats.falls,0);}
});
test('Riding straight at one rail you get that one, whatever runs beside it',()=>{
  let away=0, two=0;const o=go(pair(1.2),{x:-.6,level:'beginner',each:p=>{p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));away=Math.max(away,Math.abs(p.x+.6));two+=p.twin?1:0;}}); // someone who keeps their balance
  assert.ok(o.on>1);assert.ok(away<.15,String(away));assert.equal(two,0);
});
