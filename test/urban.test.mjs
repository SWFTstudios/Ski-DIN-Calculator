import test from 'node:test';
import assert from 'node:assert/strict';
import {plainSlope} from '../public/course.js';
import {SHAPES,solids,dressing} from '../public/urban.js';
import {spawn,advance,pop} from '../public/freeride.js';
const ride=(c,s,x,v,more={})=>{const p=Object.assign(spawn(c,s,x),{going:true,own:true,level:'intermediate',v,turn:0,grade:c.pitch(s),...more});p.yaw=p.turn;p.vy=v*p.grade;return p;};
const WALL={long:7,h:3.2,close:30,side:1};
// Rides at a wall and pops as soon as `when` says so, each once. Gives the rider and how high they got.
function up(size,{x=.5,v=8,turn=0,pops=[],s=14,level}={}){
  const c=plainSlope(5,SHAPES.wallride('Wall',22,2*(size.side||1),{...WALL,...size}),200), w=c.wallrides[0], p=ride(c,s,x*(size.side||1),v,{turn,...(level?{level}:{})}), left=[...pops];let top=0,on=0;
  for(let i=0;i<900&&p.s<70;i++){if(left.length&&left[0](p.onWall?p.wallU:w.see(p.s,p.x)[1],p)){left.shift();pop(p,c);}advance(p,c,1/120);if(p.onWall){on+=1/120;top=Math.max(top,w.at(p.wallU).y);}for(const k of ['s','x','y','v','turn','yaw','wall'])assert.ok(Number.isFinite(p[k]||0),k);}
  return {p,top,on,c};
}
test('You climb a wall with the speed you bring into it, and not higher',()=>{
  const {p,top,on}=up({}), into=8.4*Math.sin(30*Math.PI/180);
  assert.ok(on>.4,'on it '+on);assert.ok(top>.5&&top<=into*into/2/9.81+.05,'climbed '+top);assert.equal(p.stats.falls,0);assert.match(p.stats.bestName||'',/Wall ride/);
  assert.equal(p.base,0);assert.ok(Math.abs(p.wall)<.01,'stands upright again');
  assert.ok(up({close:15}).top<top,'less turned in, less high');
});
test('A pop at the foot takes you higher, and a pop up there throws you off it',()=>{
  const plain=up({}), push=up({},{pops:[b=>b>.15]}), throw_=up({},{pops:[b=>b>.15,(b,p)=>p.onWall&&b>1.5]});
  assert.ok(push.top>plain.top+.5,`${push.top} over ${plain.top}`);assert.ok(throw_.on<push.on);assert.ok(throw_.p.x<push.p.x-1,'further out over the street');
  for(const o of [push,throw_])assert.equal(o.p.stats.falls,0);
});
test('Left and right walls are the same thing mirrored, and one along the street works when you steer into it',()=>{
  const l=up({side:1}), r=up({side:-1});assert.ok(Math.abs(l.top-r.top)<.02);assert.ok(Math.abs(l.p.x+r.p.x)<.1);
  assert.ok(up({close:0},{x:0,turn:.45,s:18}).on>.4);assert.equal(up({close:0},{x:0}).on,0);
});
test('Jumping onto a wall works, sideways across it does not',()=>{
  const hop=[b=>b>-1];assert.ok(up({close:20},{x:0,turn:.3,pops:hop}).on>.3);
  const c=up({close:20},{x:0,turn:.3,pops:[(b,p)=>{if(p.surface==='air')p.yaw=p.turn+1.5;return b>-1;}],level:'advanced'});assert.equal(c.p.onWall||null,null);
});
test('Every shape starts where it is put, and its rails can all be ridden',()=>{
  for(const [k,make] of Object.entries(SHAPES)){
    const list=make(k,40,3), c=plainSlope(5,list,240);assert.ok(list.length&&list.every(f=>f.name&&f.kind),k);
    const near=Math.min(...c.features.map(f=>f.s+(f.on||0)));assert.ok(Math.abs(near-40)<2.5,k+' starts at '+near);
    for(const f of c.rails){const p=ride(c,Math.max(f.s+f.on-14,...c.rails.filter(o=>o!==f&&Math.abs(o.x-f.x)<1&&o.s+o.off<f.s+f.on).map(o=>o.s+o.off+.3)),f.x,7,{level:'beginner'});let popped=!f.bare||!!f.jam,on=0;
      while(p.s<f.s+f.off){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;if(!popped&&p.surface==='snow'&&p.s>f.s+f.on-2.2){popped=true;pop(p,c);}const was=p.s;advance(p,c,1/60);if(p.rail===f)on+=1/60;if(p.v<.2&&p.s-was<.001)break;}
      assert.ok(on>.25,`${f.name} at ${f.x}: ${on}`);}
  }
});
test('Nobody rides through a container, and beside it the way is open',()=>{
  const list=SHAPES.container('Box',30,0,{side:1,close:0}), c=plainSlope(5,list,200), box=list[1];
  const hit=ride(c,14,box.x,8);for(let i=0;i<500;i++){advance(hit,c,1/120);assert.ok(Math.abs(hit.x-box.x)>.9||hit.s<box.s+.4||hit.s>box.s+5.7,'inside it');}assert.equal(hit.stats.falls,1);
  const by=ride(c,14,box.x+2.2,8);for(let i=0;i<500;i++)advance(by,c,1/120);assert.equal(by.stats.falls,0);assert.ok(by.s>40);
  assert.equal(solids([],null),null);
});
test('The things round a course keep off it, and leave the crossings open',()=>{
  const d=dressing({length:300,width:26,finish:260,gaps:[[90,104]]});assert.ok(d.people.length>700&&d.barriers.length>150);
  for(const o of [...d.people,...d.barriers,...d.towers,...d.speakers]){assert.ok(Math.abs(o.x)>=12.99,'on the course');assert.ok(!(o.s>90.5&&o.s<103.5),'in the crossing at '+o.s);}
  assert.deepEqual(dressing({length:300,width:26,finish:260}).people[40],dressing({length:300,width:26,finish:260}).people[40]);
});
