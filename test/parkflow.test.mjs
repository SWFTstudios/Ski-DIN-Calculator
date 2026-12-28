import test from 'node:test';
import assert from 'node:assert/strict';
import {STARTERS,item,encode,ownRun} from '../public/parks.js';
import {makeCourse,RUNS} from '../public/course.js';
import {flow,stops} from '../public/parkflow.js';
import {scoreOf,sheetHtml} from '../public/scoresheet.js';
import {plan} from '../public/parkcrew.js';
import {speeds} from '../public/parkfit.js';
import {spawn,advance,pop} from '../public/freeride.js';
const own=p=>makeCourse(ownRun(encode(p))), build=(items,hill='a')=>own({hill,items}), starter=n=>own(STARTERS.find(s=>s.name===n).park);
// Send a rider down the best line in the real physics: hold to the next piece, pop just before the steel, and hop across where the line does.
function follow(c,line){
  const sp=speeds(c), p=Object.assign(spawn(c,Math.max(1,line[0].s-25),line[0].x),{going:true,own:true,level:'beginner'}), got=new Set(), off=[];p.v=sp(p.s);p.grade=c.pitch(p.s);p.vy=p.v*p.grade;let i=0, held=0;
  for(let n=0;n<120*160&&i<line.length&&p.s<c.finish;n++){
    if(p.rail)for(let k=i;k<line.length;k++)if(p.rail===line[k].f){if(!got.has(k)){got.add(k);off.push(p.v-line[k].v);}i=k+1;held=0;break;}
    if(i<line.length&&line[i].f.kind!=='rail'&&p.s>line[i].to){got.add(i);i++;held=0;}
    const N=line[i];if(!N)break;if(p.s>N.s+Math.max(1,(N.to-N.s)*.6)&&p.rail!==N.f){i++;held=0;continue;}
    if(p.rail){p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));if(N.how==='swap'&&p.s>N.s+.6||N.how==='gap'&&p.s>N.s-3.6){p.move=N.how==='swap'?Math.sign(N.x-p.x):0;if(++held===20)pop(p,c);}}
    else if(p.surface==='snow'){const want=Math.atan2(N.x-p.x,Math.max(3,Math.max(2,N.s-p.s)*.6));p.move=Math.max(-1,Math.min(1,(want-p.turn)*3));if(N.f.kind==='rail'&&p.s>N.s-2.2&&!held){held=1;pop(p,c);}}
    advance(p,c,1/120);if(p.stats.falls)break;
  }
  return {hit:got.size,falls:p.stats.falls,off:off.reduce((a,b)=>a+b,0)/Math.max(1,off.length)};
}
test('every park gets a whole score sheet, from 0 to 100, with real numbers in it',()=>{
  const list=[...STARTERS.filter(s=>s.park).map(s=>own(s.park)),...['street','jibs','all'].map(feel=>own(plan({feel,who:'all',style:'free'},4))),...['jibline','steelyard','foundry','laps'].map(k=>makeCourse(RUNS[k]))];
  for(const c of list){
    const f=flow(c);for(const n of [f.score,f.technical,f.difficulty,...f.parts.map(p=>p.score)])assert.ok(Number.isInteger(n)&&n>=0&&n<=100,String(n));
    assert.ok(f.top>3&&f.top<45&&f.drop>10,`${f.top} ${f.drop}`);assert.equal(f.tips.length,f.where.length);assert.ok(f.line.length>1);
    for(let i=1;i<f.line.length;i++)assert.ok(f.line[i].s>f.line[i-1].s,'the line goes down the hill');
    assert.doesNotMatch(sheetHtml(f,v=>v.toFixed(0)),/NaN|undefined|Infinity/);
  }
});
test('nothing, or next to nothing, gets no score',()=>{
  assert.equal(flow(build([])).score,0);assert.equal(scoreOf(build([])),null);assert.equal(scoreOf(build([item('a',120,0)])),null);
});
test('pieces that lead into each other flow better than the same ones with nothing between them',()=>{
  const at=gap=>flow(build([0,1,2,3,4].map(i=>item('i',90+i*gap,0)))), close=at(26), far=at(110);
  assert.ok(close.score>far.score+10,`${close.score} against ${far.score}`);assert.ok(far.tips.some(t=>/nothing/.test(t)));
});
test('a packed street is more technical than a first park, and slower',()=>{
  const a=flow(starter('Street jam')), b=flow(starter('First park'));
  assert.ok(a.technical>b.technical+25&&a.difficulty>b.difficulty&&a.top<b.top&&a.drop<b.drop);
});
test('big jumps make a hard park without making it a technical one',()=>{const f=flow(starter('Jump line'));assert.ok(f.difficulty>50&&f.technical<30,`${f.difficulty} ${f.technical}`);});
test('a rider sent down the best line gets on what the line says, at about the speed it says',()=>{
  for(const [k,part] of [['steelyard',.9],['jibline',.5]]){const c=makeCourse(RUNS[k]), {line}=flow(c), r=follow(c,line);assert.ok(r.falls||r.hit>=line.length*part,`${k}: ${r.hit} of ${line.length}`);assert.ok(Math.abs(r.off)<2.5,`${k}: ${r.off} m/s off`);}
});
test('riders slow down for a rail, and the next piece gets the speed they pick up from there',()=>{
  const c=starter('Jib garden'), hill=speeds(c), all=stops(c);assert.ok(all.filter(p=>p.f.kind==='rail').some(p=>p.v<hill(p.a)-3));for(const p of all)assert.ok(p.v<=p.free+1e-6&&p.free<=hill(p.a)+1e-6);
});
