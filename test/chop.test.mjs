import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance} from '../public/freeride.js';
import {makeCourse,plainSlope as slope,RUNS} from '../public/course.js';
import {beat} from '../public/chop.js';
const on=(c,o)=>Object.assign(spawn(c,o.s||20,o.x||0),{own:true,going:true,v:6,soft:o.soft||0,...o});
const ride=(p,c,sec,input={},each)=>{for(let i=0;i<sec*60;i++){Object.assign(p,input);advance(p,c,1/60,p.board,true);each?.(p,i/60);}return p;};
const needle=makeCourse({...RUNS.needle,id:'needle'});

test('Stick a little back on steep ground: short turns from side to side, straight down the line, at a steady jog',()=>{
  for(const board of [false,true]){
    const c=slope(36), p=on(c,{board}), sides=[];let up=0, fastest=0;
    ride(p,c,12,{gas:-.45},(p,t)=>{if(t<3)return;const s=Math.sign(p.slash);if(Math.abs(p.slash)>.4&&sides.at(-1)!==s)sides.push(s);up=Math.max(up,p.chopUp);fastest=Math.max(fastest,p.v);});
    assert.ok(sides.length>=6&&sides.length<=14,sides.length+' turns in 9 s');assert.ok(board?up===0:up>.05&&up<.3,'skis hop a little, a board stays on the snow, '+up);
    assert.ok(fastest<9&&p.v>1.5,'speed '+fastest+' '+p.v);assert.ok(Math.abs(p.x)<.05&&Math.abs(p.turn)<.01,'nothing steers you');assert.equal(p.surface,'snow');assert.equal(p.tumble,0);
  }
});
test('The same stick on a gentle hill is still a speed check, and letting go puts the feet back under you',()=>{
  const c=slope(12), p=ride(on(c,{v:9}),c,2,{gas:-.35});assert.equal(p.chop,0);
  const d=slope(36), q=ride(on(d,{}),d,4,{gas:-.45});assert.ok(q.chop>.9);ride(q,d,1.5,{gas:0});assert.equal(q.chop,0);assert.ok(Math.abs(q.slash)<.03);
});
test('One turn goes over into the next without a jump',()=>{
  for(const board of [false,true])for(let t=0;t<4;t+=.01){const a=beat(t,board), b=beat(t+.01,board);for(const k of Object.keys(a))if(k!=='side'&&k!=='u')assert.ok(Math.abs(a[k]-b[k])<.2,k+' at '+t);}
});
test('Between rock you get narrow, the feet only swing as far as they fit, and the rock holds',()=>{
  const c=needle, p=on(c,{s:476,v:4,soft:1,steep:.8});let tight=0, wide=0, most=0, open=0;
  ride(p,c,26,{gas:-.45},p=>{const l=c.wallAt(p.s,1), r=c.wallAt(p.s,-1);if(p.s>513&&p.s<521){tight=Math.max(tight,p.squeeze);most=Math.max(most,Math.abs(p.slash));}if(p.s>484&&p.s<490)open=Math.max(open,Math.abs(p.slash));if(l<99)assert.ok(p.x<l&&p.x>r);wide=p.squeeze;});
  assert.ok(p.s>560,'got through: '+p.s);assert.ok(tight>.8);assert.ok(most<open*.85,most+' '+open);assert.ok(wide<.05);
});
test('Meet the rock squarely with speed and you go down',()=>{
  const p=on(needle,{s:108,x:12,v:11,soft:1});ride(p,needle,1.5);assert.ok(p.tumble>0||p.down>0||p.stats.falls>0);
});
test('A booter into deep snow: in to the hips, then back up on top',()=>{
  for(const board of [false,true]){
    const p=on(needle,{s:584,v:9,soft:1,board});let deep=0, air=0;
    ride(p,needle,9,{},p=>{if(p.surface==='air'&&p.airTime>.4)air=1;if(air&&p.surface==='snow')deep=Math.max(deep,p.sink);});
    assert.ok(air,'flew');assert.ok(deep>.42,'sank '+deep);assert.ok(p.sink<.2&&p.plunge<.05);assert.equal(p.stats.falls,0);
  }
});
