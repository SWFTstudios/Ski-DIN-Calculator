import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {take} from './replay.test.mjs';
import {makeCrew} from '../public/crew.js';
import {makeCourse,MOUNTAIN} from '../public/course.js';
import {lessons,reader,weight,weightWords,dial,trick,turns,from,PARTS,SOURCES} from '../public/coachview.js';

const tricks=makeCrew(take,makeCourse(MOUNTAIN)).tricks, all=lessons(take,tricks);
// A recording made by hand: `rows` are the numbers at 60 a second, `words` the changes.
const tape=(rows,words)=>{const cols=[...new Set(rows.flatMap(Object.keys))], data=new Float32Array(rows.length*cols.length);rows.forEach((r,i)=>cols.forEach((c,j)=>{data[i*cols.length+j]=r[c]??0;}));return {cols,data,fixed:{},time:Float32Array.from(rows,(_,i)=>i/60),words:words.map(([i,w])=>[i,JSON.stringify(w)])};};
// A jump: off the snow at 2 s and down at 3 s, turned by `deg`, landing `off` degrees away from straight.
function jump({deg=360,off=0,early=0,msg='Perfect pop',miss=false,board=false,hit=3}={}){
  const D=Math.PI/180, rows=[], end=(deg+off)*D;
  for(let i=0;i<240;i++){const t=i/60, u=Math.max(0,Math.min(1,(t-2)/1)), air=t>=2&&t<3;rows.push({s:t*10,x:0,y:0,v:10,load:air?0:1,turn:0,yaw:t<2?early*D*Math.max(0,(t-1.8)/.2):t<3?end*Math.max(u,1e-6):0,flex:t>1.7&&t<1.9?.7:.2,'review.hit':t>=3?hit:0,'review.error':t>=3?Math.abs(off):0});}
  return trick(reader(tape(rows,[[0,{surface:'snow',board}],[120,{surface:'air',msg,board}],[180,{surface:'snow',board,review:{miss}}]])),{off:2,land:3,best:2.5,name:'Test'});
}
const step=(l,id)=>l.steps.find(s=>s.id===id);

test('every trick of a ride is taught in order, with four tips for every moment',()=>{
  assert.equal(all.filter(l=>tricks.some(t=>t.name===l.name)).length,tricks.length);
  for(const l of all){
    assert.ok(l.steps.length>=4,l.name);
    l.steps.forEach((s,i)=>{
      assert.ok(s.t>=0&&s.t<=take.length+.1&&(!i||s.t>l.steps[i-1].t),`${l.name} ${s.id}`);assert.ok(s.tips[s.first]);
      for(const [k] of PARTS){const [text,...src]=s.tips[k];assert.ok(text.length<115,text);assert.ok(src.every(x=>SOURCES[x]),text);}
      assert.ok(!/NaN|undefined/.test(dial(s.weight)+weightWords(s.weight)+(s.find?.text||'')));
    });
    assert.ok(l.steps.filter(s=>s.find?.main).length<=1,'one thing to work on first');
  }
});
test('the coach sees what went wrong, and says so',()=>{
  assert.ok(step(jump(),'land').find.good);assert.ok(step(jump(),'pop').find.good);assert.ok(step(jump(),'spin').find.good);
  assert.match(step(jump({off:-40}),'land').find.text,/40° short/);assert.match(step(jump({off:40}),'land').find.text,/40° too far/);
  assert.match(step(jump({deg:-360,off:40}),'land').find.text,/40° short/,'the other way round');
  assert.match(step(jump({early:30}),'spin').find.text,/on the ramp/);assert.match(step(jump({msg:'Popped early'}),'pop').find.text,/too early/);
  assert.match(step(jump({hit:8}),'land').find.text,/hard hit/);
  const l=jump({off:-40,msg:'Late pop',miss:true});assert.ok(step(l,'land').find.main);assert.ok(!step(l,'pop').find.main);
});
test('a spin is taught to the side it really turns',()=>{
  assert.match(step(jump(),'spin').tips.eyes[0],/left/);assert.match(step(jump({deg:-360}),'spin').tips.eyes[0],/right/);
});
test('the weight in a turn is on the outside ski, on its inside edge, forward and switch',()=>{
  for(const [edge,yaw,ski] of [[.8,0,'right'],[-.8,0,'left'],[.8,Math.PI,'left'],[-.8,Math.PI,'right']]){
    const rows=Array.from({length:180},(_,i)=>{const e=i>30&&i<140?edge:0;return {s:i/6,v:10,load:1,turn:0,yaw,edge:e,edgeBias:-e*Math.cos(yaw)*.78};}), r=reader(tape(rows,[[0,{surface:'snow'}]]));
    assert.match(weightWords(weight(r,1.5)),new RegExp(`81% on the ${ski} ski, inside edge`));
    const [t]=turns(r);assert.equal(t.outside,ski);assert.ok(step(t,'middle').find.good);assert.match(step(t,'middle').tips.feet[0],new RegExp(ski));
    assert.equal(/^Switch/.test(t.name),yaw>0);
  }
});
test('a board is on its toes or its heels, whichever way you stand or ride',()=>{
  for(const [edge,yaw,goofy,side] of [[-.8,0,false,'Toe'],[.8,0,false,'Heel'],[.8,0,true,'Toe'],[-.8,Math.PI,false,'Heel']]){
    const rows=Array.from({length:120},(_,i)=>({s:i/6,v:10,load:1,turn:0,yaw,edge:i>10&&i<100?edge:0})), r=reader(tape(rows,[[0,{surface:'snow',board:true,goofy}]]));
    assert.match(weightWords(weight(r,1)),new RegExp(side+' edge'));assert.match(step(turns(r)[0],'start').tips.feet[0],new RegExp(side.toLowerCase()+' side'));
  }
});
test('the newer balance numbers on rails are used when a ride has them',()=>{
  const r=reader(tape(Array.from({length:60},()=>({load:1,footL:.3,footR:.7,pedal:-.8,ball:0,shoulders:.4})),[[0,{surface:'rail'}]])), w=weight(r,.5);
  assert.equal(w.right.toFixed(1),'0.7');assert.match(weightWords(w),/Pedaling, right foot ahead/);assert.ok(w.twist>.3);
});
test('a ski guide is never named for a snowboard tip',()=>{
  for(const l of [jump({board:true}),jump({board:true,deg:0})])for(const s of l.steps)for(const [k] of PARTS)for(const [name] of from(s.tips[k],true))assert.ok(!/Backcountry|Camps|Carv|Red Bull|Newschoolers|Stomp|carved/.test(name),name);
});
test('in a film of several runs, each trick keeps its own run and the time in the film',()=>{
  const long=take.length, twice={parts:[{...take,base:0},{...take,base:long}]}, list=lessons(twice,[...tricks,...tricks.map(t=>({...t,off:t.off+long,land:t.land+long,best:t.best+long}))]);
  assert.equal(list.length,all.length*2);assert.ok(Math.abs(list[all.length].steps[0].t-all[0].steps[0].t-long)<.01);
});
test('tips are never drawn in lime on snow, and the coach leaves the edit alone',()=>{
  const code=readFileSync(new URL('../public/studio.js',import.meta.url),'utf8'), part=code.slice(code.indexOf('---------- the coach'),code.indexOf('---------- photos'));
  assert.ok(!/change\(|store\(|did\(|edit\s*=/.test(part));assert.match(part,/fillStyle='#fff';g\.fillText\(text/);
});
