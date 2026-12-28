// The trick runs (trickrun.js): everything a run asks for can be landed at that jump or rail, with the inputs the page tells you, and it counts.
import test from 'node:test';
import assert from 'node:assert/strict';
import TRICKS from '../public/tricks.js';
import HOWTO from '../public/howto.js';
import ACADEMY from '../public/academy.js';
import RUN from '../public/trickrun.js';
import {dial} from '../public/rider.js';
import {moveOf} from '../public/trickmoves.js';
import {rideMove} from '../public/movelist.js';
import {RUNS,makeCourse} from '../public/course.js';
import {spawn,advance,loadPad,release} from '../public/freeride.js';
const HZ=1/60, by=Object.fromEntries(TRICKS.all.map(t=>[t.id,t])), trick=id=>by[id], hills={}, hill=run=>hills[run]??=makeCourse(RUNS[run]);
const moves={}, moveFor=t=>moves[t.id]??=moveOf(t,HOWTO.plan(t,dial(t.sport==='board'))), calls={}, call=t=>calls[t.id]??=rideMove(moveFor(t)).p.feat?.name??'';
// Thumbs for one goal. Two grabs in one air: the first half of it for one, the rest for the other.
function thumbs(goal,c,f){
  const mem={}, one=c.rails.includes(f)?Object.create(c,{rails:{value:[f]}}):c;
  if(goal.parts.length<2){const t=goal.parts[0]||by[f.kind==='rail'?'slide':'mute'], m=moveFor(t);return (p,time)=>m.act(p,one,time,mem);}
  const at=goal.parts.map(t=>HOWTO.plan(t,dial(t.sport==='board')).grab);let end=0;
  return p=>{p.move=p.gas=0;
    if(p.surface!=='air'){if(p.lipIn!==null&&p.lipIn<.5&&!mem.held&&!mem.up){loadPad(p,0,0,c);mem.held=true;}if(mem.held&&(p.popNow||mem.up)){release(p,c);mem.held=false;}return;}
    if(!mem.up){mem.up=true;end=p.left;}
    if(p.left<.35)mem.over=true;
    const g=p.airTime<.2||mem.over?null:p.airTime<end*.45?at[0]:p.airTime<end*.45+.06?null:at[1];
    if(g){const a=g.sector*Math.PI/4;loadPad(p,.8*Math.sin(a),.8*Math.cos(a),c,g.twice);mem.held=true;}else if(mem.held){release(p,c);mem.held=false;}};
}
const ride=(set,board,o={})=>RUN.make({set:RUN.setOf(set),board,features:hill(RUN.setOf(set).run).features,trick,call,...o});
function drop(c,o,board,sw){
  const p=Object.assign(spawn(c,o.s,o.x),{own:true,v:o.v,going:true,level:'intermediate',board});p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);p.heading=p.yaw=sw?Math.PI:0;return p;
}
for(const set of RUN.SETS)test(`${set.name}: every trick it asks for lands at that spot and counts`,()=>{
  const c=hill(set.run), bad=[];
  for(const board of [false,true]){
    const r=ride(set.id,board);
    r.list.forEach((f,i)=>{for(const id of (set.run==='jibrun'?set[board?'board':'ski'][i]:set[board?'board':'ski'][f.size]).filter(id=>id!=='*')){
      const goal=RUN.goalOf(id,trick), p=drop(c,r.spot(i),board), act=thumbs(goal,c,f);let feat=null;
      for(let n=0;n<60*9&&!feat;n++){act(p,n*HZ);advance(p,c,HZ,board,false);if(p.s>f.s&&p.surface==='snow')feat=p.feat;}
      if(p.stats.falls||!RUN.counted(goal,call,feat))bad.push(`${f.name} ${id}: ${p.stats.falls?'fell':feat?.name}`);
    }});
  }
  assert.deepEqual(bad,[]);
});
for(const set of RUN.SETS)test(`${set.name}: one ride from the top asks for something at each spot, and judges it before the next one`,()=>{
  for(const board of [false,true]){
    const c=hill(set.run), seen={}, r=ride(set.id,board,{seen}), said=[], p=drop(c,{s:20,x:0,v:8},board);
    said.push(r.begin(p));let act=thumbs(r.goal,c,r.feature), from=0;
    for(let n=0;n<60*150&&!p.done;n++){
      act(p,(n-from)*HZ);advance(p,c,HZ,board,false);const e=r.tick(p);if(e)said.push(e);
      if(r.judged){const e=r.next(p);said.push(e);if(e.what==='end')break;from=n;assert.ok(p.s<r.feature.s-22,`${r.feature.name} is asked for at ${Math.round(p.s)}`);act=thumbs(r.goal,c,r.feature);}
    }
    assert.equal(said.at(-1).what,'end',set.id);assert.equal(r.results.length,r.list.length);assert.equal(p.stats.falls,0);
    assert.equal(r.landed,r.list.length,r.results.filter(x=>!x.ok).map(x=>x.goal.id+' '+x.why+' '+x.name).join(', '));assert.ok(r.results.at(-1).goal.any);assert.ok(r.points>0);
  }
});
test('A miss is said kindly and the run goes on, and the next run asks for what you have landed least',()=>{
  const c=hill('jumprun'), seen={safety:3,mute:1,japan:0}, r=ride('grabs',false,{seen}), p=drop(c,{s:20,x:0,v:8},false);
  r.begin(p);assert.equal(r.goal.id,'japan');let e=null;for(let n=0;n<60*30&&!e;n++){advance(p,c,HZ,false,false);e=r.tick(p);}
  assert.equal(e.what,'miss');assert.equal(e.why,'nothing');assert.equal(r.next(p).what,'goal');assert.equal(r.goal.id,'tailgrab');
  p.stats.falls++;assert.equal(r.tick(p).why,'fell');const s=r.spot(2);assert.ok(s.s<r.list[2].s&&s.s>r.list[1].s);
});
test('Whatever is asked of someone who comes in backwards can be landed that way',()=>{
  const bad=[];
  for(const set of RUN.SETS)for(const board of [false,true]){
    const c=hill(set.run), r=ride(set.id,board);
    r.list.forEach((f,i)=>{for(const id of r.pool(i,true).filter(id=>id!=='*')){
      const goal=RUN.goalOf(id,trick), p=drop(c,r.spot(i),board,true), act=thumbs(goal,c,f);let feat=null;
      for(let n=0;n<60*9&&!feat;n++){act(p,n*HZ);advance(p,c,HZ,board,false);if(p.s>f.s&&p.surface==='snow')feat=p.feat;}
      if(p.stats.falls||!RUN.counted(goal,call,feat))bad.push(`${f.name} ${id}: ${p.stats.falls?'fell':feat?.name}`);
    }});
  }
  assert.deepEqual([...new Set(bad)],[]);
});
test('Coming in backwards gives the switch name, and it still counts',()=>{
  const r=ride('spins',false), p=drop(hill('jumprun'),{s:20,x:0,v:8},false,true);r.begin(p);assert.equal(r.goal.id,'sw180');
  assert.ok(RUN.counted(RUN.goalOf('360',trick),call,{name:'Switch Left 360°'}));assert.ok(!RUN.counted(RUN.goalOf('360',trick),call,{name:'Left 180°'}));
  assert.ok(RUN.counted(RUN.goalOf('safety>blunt',trick),call,{name:'Safety to Blunt'}));assert.ok(!RUN.counted(RUN.goalOf('safety>blunt',trick),call,{name:'Safety'}));
});
test('Every goal says what to press, in every way of playing',()=>{
  for(const set of RUN.SETS)for(const board of [false,true])for(const id of Object.values(set[board?'board':'ski']).flat())for(const w of [ACADEMY.words('touch'),ACADEMY.words('touch',{},true)]){
    const goal=RUN.goalOf(id,trick), rows=RUN.stepsOf(goal,w,dial(board));assert.ok(goal,id);if(goal.any)continue;assert.equal(goal.parts.every(t=>t.sport===(board?'board':'ski')),true,id);
    assert.ok(rows.length&&rows.every(r=>!/undefined|NaN/.test(r.text)),id);assert.equal(rows.filter(r=>r.name==='Then').length,+id.includes('>'),id);
  }
  assert.equal(RUN.slowOf('nonsense'),2);assert.equal(RUN.slowOf(1),1);
});
