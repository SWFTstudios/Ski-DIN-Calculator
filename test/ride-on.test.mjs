import test from 'node:test';
import assert from 'node:assert/strict';
import './fixtures/load-runs.mjs';
import {spawn,advance} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {keepOut} from '../public/village.js';
const course=makeCourse(RUNS.laps);
const finish=o=>Object.assign(spawn(course,course.finish-6,0),{going:true,v:9,own:true},o);
const ride=(p,seconds,each)=>{for(let t=0;t<seconds;t+=1/60){each?.(p);advance(p,course,1/60,p.board);}return p;};

test('A run still ends by itself when you may not ride on',()=>{const p=ride(finish(),9);assert.ok(p.done);assert.ok(p.v<.5,'still at '+p.v);assert.ok(p.s<course.finish+45);});
test('Riding on, nothing brakes you at the finish, and you glide to a stop before the end of the village',()=>{
  const p=ride(finish({onward:true}),1.5);assert.ok(p.done);assert.ok(p.v>6,'slowed to '+p.v);const time=p.time;
  let least=99;ride(p,40,p=>{least=Math.min(least,course.finish+84-p.s);});assert.ok(least>=0);assert.ok(p.v<.6,'still at '+p.v);assert.equal(p.time,time,'the clock stays stopped');
});
test('Asking to step out brakes you to a stop',()=>{const p=ride(finish({onward:true}),1.5);p.halt=true;ride(p,6);assert.ok(p.v<.3,'still at '+p.v);});
test('Nobody rides through a wall',()=>{
  const wall={s:50,x:0,d:6,w:10,way:.4};
  for(let i=0;i<40;i++){const p={s:50+3*Math.sin(i),x:4*Math.cos(i*1.7),turn:0,v:8};keepOut([wall],p);const a=p.s-50,e=p.x,c=Math.cos(.4),n=Math.sin(.4);assert.ok(Math.abs(a*c+e*n)>=3.4||Math.abs(e*c-a*n)>=5.4);assert.ok(p.v<=8);}
});
