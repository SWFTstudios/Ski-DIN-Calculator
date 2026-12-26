// The computer riders: each kind rides its own way, on a trail and in free roam, and nobody ends up stuck, lost or in a heap.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,RUNS} from '../public/course.js';
import {spawn} from '../public/freeride.js';
import {CAST,SKILLS,begin,bodies,gone,howMany,place,step} from '../public/crowd.js';
import {makePlayer,makeTape} from '../public/replay.js';
import './fixtures/load-runs.mjs';
let dice=4242;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const DT=1/60, kinds=Object.keys(SKILLS), body=(skill,i)=>({name:skill+i,sport:i%2?'board':'ski',skill,poles:!(i%2),air:[{},{spin:1},{grab:2}]});
function ride(course,skill,i,secs,from){
  const b=body(skill,i), o={secs:0,falls:0,top:0,far:0,lost:0,sat:0,wide:0,down:0,woods:0};let P=from||{s:4,x:0,v:0}, at=null;
  for(let n=0;n<400&&!at;n++)at=place(b,course,P,()=>true,true);if(!at)return null;
  const p=begin(b,course,at), y=p.y;let left=0,right=0;
  for(let t=0;t<secs;t+=DT){const s=p.s,x=p.x;step(b,course,DT,[]);
    assert.ok(Number.isFinite(p.s+p.x+p.y+p.v+p.yaw+p.turn),skill);o.secs=t;o.far+=Math.hypot(p.s-s,p.x-x);o.top=Math.max(o.top,p.v);if(p.seated)o.sat+=DT;if(b.want>.3)right+=DT;if(b.want<-.3)left+=DT;
    if(course.open&&course.woods(p.s,p.x)>.3)o.woods+=DT;assert.ok(b.stood<=41,skill+' is stuck');if(b.over>3||p.done)break;}
  o.falls=p.stats.falls;o.down=y-p.y;o.turns=Math.min(left,right);o.air=p.stats.air;o.pace=o.far/Math.max(1,o.secs);return o;
}
const sum=(list,k)=>list.reduce((a,o)=>a+o[k],0);
for(const name of ['laps','coppandysencore','copproam','mammroam'].filter(r=>RUNS[r]))test('Everyone gets down '+name+' in their own way',t=>{
  const course=makeCourse(RUNS[name]), by={};
  for(const k of kinds){by[k]=[];for(let i=0;i<8;i++){const o=ride(course,k,i,70,course.open?course.start:undefined);if(o)by[k].push({...o});}
    const l=by[k], secs=sum(l,'secs');t.diagnostic(`${k}: ${l.length} rode, ${(sum(l,'far')/secs).toFixed(1)} m/s, top ${Math.max(0,...l.map(o=>o.top)).toFixed(1)}, ${sum(l,'falls')} falls in ${secs.toFixed(0)} s, down ${(sum(l,'down')/l.length).toFixed(0)}, turning ${(sum(l,'turns')/secs*2).toFixed(2)}, sat ${sum(l,'sat').toFixed(0)}, woods ${sum(l,'woods').toFixed(0)}`);
    if(l.length)assert.ok(sum(l,'falls')<=secs/25,`${k} fell ${sum(l,'falls')} times in ${secs} s`);}
  assert.ok(by.racer.length&&by.cruiser.length);
});

test('Someone is always about: ahead of you, or coming past from behind, and never popping up in view',()=>{
  for(const name of ['laps','copproam']){
    const course=makeCourse(RUNS[name]), P=course.open?{s:course.start.s,x:course.start.x,v:9}:{s:300,x:0,v:9};let seen=0;
    for(const first of [true,false])for(let i=0;i<120;i++){const at=place(body('cruiser',i),course,P,()=>false,first);if(!at)continue;seen++;
      const far=Math.hypot(at.s-P.s,at.x-P.x);assert.ok(far<330&&far>(first?14:190),name+' '+far);assert.ok(!course.block?.(at.s,at.x));}
    assert.ok(seen>40,name+' '+seen);
  }
});
test('Slow devices get fewer riders and fewer full bodies, and you can have the hill to yourself',()=>{
  assert.equal(howMany('busy',{step:5}),4+CAST.length);assert.equal(howMany('busy',{phone:true,step:3}),9);assert.equal(howMany('busy',{step:0}),6);assert.equal(howMany('few',{step:5}),5);assert.equal(howMany('off',{step:5}),0);
  assert.ok(bodies({phone:true,step:6})<=4);for(let i=1;i<7;i++)assert.ok(bodies({step:i})>=bodies({step:i-1}));
  for(const b of CAST)assert.ok(SKILLS[b.skill],b.name);assert.equal(new Set(CAST.map(b=>b.name)).size,CAST.length);
});
test('A replay keeps who was there, and stays small with everyone on the hill',()=>{
  const course=makeCourse(RUNS.laps), me=body('park',0), P=begin(me,course,{s:20,x:0,base:0}), list=CAST.map(b=>({...b,out:true,shown:false,gap:1e9})), tape=makeTape({run:'laps'},list.length);
  list.forEach((b,i)=>{const at={s:40+i*28,x:i%2?6:-6,base:0};begin(b,course,at);b.out=i===3;});
  let kept=null;const SECS=40;for(let t=0;t<SECS;t+=DT){step(me,course,DT,[]);for(const b of list){b.shown=!b.out;if(b.out)continue;step(b,course,DT,[]);b.gap=Math.abs(b.p.s-P.s);}tape.add(DT,P,list,course);if(Math.abs(t-20)<DT/2)kept=list.map(b=>b.p.s);}
  const take=tape.done(), q=spawn(course);
  take.bots.forEach((b,i)=>{makePlayer(b)(q,20,course);assert.equal(!!q.shown,i!==3,CAST[i].name);if(i!==3)assert.ok(Math.abs(q.s-kept[i])<1.2,CAST[i].name+' '+(q.s-kept[i]));});
  const size=x=>x.data.byteLength+x.time.byteLength+JSON.stringify(x.words).length, all=take.bots.reduce((n,b)=>n+size(b),0)/SECS*60/1e6;
  assert.ok(take.bots[3].time.length<3);assert.ok(all<9,all.toFixed(1)+' MB a minute');
});
