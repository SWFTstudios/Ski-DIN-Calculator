import test from 'node:test';
import assert from 'node:assert/strict';
import {compass,runMap,runPlace,liftFor,wayTo,onRim} from '../public/waypoint.js';
const flat={finish:200,centre:()=>0,height:s=>-s/5,features:[{name:'Box',s:60,x:3,kind:'rail'},{name:'Box',s:60,x:3,kind:'rail'},{name:'Kicker',s:120,kind:'jump'}],spots:[]};
// A mountain falling 1 m in 5 as s grows, with the map laid straight over it.
const lift={name:'Big Chair',foot:[300,0],top:[0,0]}, open={open:true,fromMap:(x,y)=>[y,x],ground:s=>-s/5,lifts:[lift,{name:'Magic carpet',carpet:true,foot:[250,0],top:[0,0]}]};
test('A run without a trail map gets one, with what is built on it',()=>{
  const m=runMap(flat,'x','The Line');assert.ok(m.flat);assert.deepEqual(m.marks.map(k=>k.name),['Box','Kicker']);assert.deepEqual(m.marks[0].at,[3,60]);
  const [x,y,w,h]=m.box[''];for(const [a,b] of m.lines[0].at)assert.ok(a>x&&a<x+w&&b>y&&b<y+h);
  assert.deepEqual(runPlace(flat,{s:50,x:2,turn:0},'x').at,[2,50]);
});
test('The sign points at the spot, and says when you are there',()=>{
  const goal={at:[0,100],name:'Lodge'};assert.equal(compass([0,0],[0,-5]),0);
  const w=wayTo({course:open,p:{s:20,x:0}},null,goal,{});assert.deepEqual([w.s,w.x,w.far,!!w.there],[100,0,80,false]);
  assert.ok(wayTo({course:open,p:{s:95,x:4}},null,goal,{}).there);
  const f=wayTo({course:flat,p:{s:10,x:0}},null,{at:[3,60],name:'Box'},{flat:true});assert.deepEqual([f.s,f.x],[60,3]);assert.ok(wayTo({course:flat,p:{s:58,x:0}},null,{at:[3,60]},{flat:true}).there);
});
test('A spot above you sends you to a lift you can glide down to',()=>{
  const w=wayTo({course:open,p:{s:200,x:0}},null,{at:[0,50],name:'Peak'},{});assert.ok(w.lift);assert.equal(w.name,'Big Chair');assert.equal(w.s,300);
  assert.equal(liftFor(open,{s:400,x:0},[50,0]),null,'its foot is above you');
});
test('On a trail the spot is exact, and off it the sign leads the way the map says',()=>{
  const course={finish:1000,centre:()=>0,legs:[{id:'a',s:0,at:0},{id:'b',s:400,at:100}]}, map={lines:[{id:'a',length:400},{id:'b',length:800}]}, p={s:100,x:0,turn:0}, me={at:[0,100],way:Math.PI,trail:'a'};
  assert.equal(wayTo({course,p},me,{at:[0,0],line:'b',k:.5},map).s,700);
  const w=wayTo({course,p},me,{at:[0,150],line:''},map);assert.ok(Math.abs(w.s-150)<1e-6&&Math.abs(w.x)<1e-6);assert.equal(w.far,50);
});
test('The flag waits on the rim while its spot is off the small map',()=>{
  assert.deepEqual(onRim([5,5],10,50),{at:[5,5],out:false});const o=onRim([300,-40],10,50);assert.ok(o.out);assert.ok(Math.abs(Math.hypot(o.at[0],o.at[1]+10)-50)<1e-6);
});
