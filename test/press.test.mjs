import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,loadPad,release,neutral,pop} from '../public/freeride.js';
import {plainSlope,makeCourse,MOUNTAIN,JIBS} from '../public/course.js';
const hill=plainSlope(8), course=makeCourse(MOUNTAIN);
const TABLE={kind:'jump',name:'Table',s:100,x:0,h:1.6,angle:20,table:9,land:27,width:5.2,step:9}, park=plainSlope(9,[TABLE]);
const ride=(c,o={})=>{const p=Object.assign(spawn(c,o.s||50,o.x||0),{going:true,level:'beginner',v:10},o);p.grade=c.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
const until=(p,c,f,n=1200)=>{for(let i=0;i<n&&!f();i++)advance(p,c,1/120,p.board);assert.ok(f(),JSON.stringify([p.s,p.surface,p.msg]));};
const deg=p=>Math.abs(p.pivotTurn)*180/Math.PI;
// Hold pop, load an end, then swing the stick sideways for a while.
const butter=(c,end,stick,time,o)=>{const p=ride(c,o);loadPad(p,0,0,c);p.gas=end;advance(p,c,.4,p.board);p.move=stick;p.gas=end*Math.sqrt(1-stick*stick);advance(p,c,time,p.board);return p;};

test('Holding pop bends the legs, adds to a tuck, and pops higher the longer you hold',()=>{
  const flex=(gas,hold)=>{const p=ride(hill,{gas});if(hold)loadPad(p,0,0,hill);advance(p,hill,.6);assert.equal(p.surface,'snow');return p.flex;};
  assert.ok(flex(0,true)>flex(0,false)+.2);assert.ok(flex(1,true)>flex(1,false)+.1);
  const air=t=>{const p=ride(hill);loadPad(p,0,0,hill);advance(p,hill,t);release(p,hill);assert.equal(p.surface,'air');until(p,hill,()=>p.surface==='snow');return p.airTime;};
  assert.ok(air(.6)>air(.03)+.08);
});
test('Pop held with the stick back presses the tail, forward presses the nose, and neither brakes or tucks',()=>{
  for(const board of [false,true])for(const end of [-1,1]){
    const p=ride(hill,{board});loadPad(p,0,0,hill);p.gas=end;advance(p,hill,.6,board);
    assert.ok(p.press*end>.9);assert.ok(p.brake<.01);assert.ok(p.v>9);
    p.gas=0;advance(p,hill,.5,board);assert.ok(Math.abs(p.press)<.1);assert.equal(p.surface,'snow');assert.match(p.msg,end<0?/^Tail butter/:/^Nose butter/);
  }
});
test('Without pop held the stick still only brakes and tucks on snow',()=>{
  for(const gas of [-1,1]){const p=ride(hill,{gas});advance(p,hill,.6);assert.ok(Math.abs(p.press)<.01);}
});
test('Crouching while already tucked stays a tuck until the stick is let go',()=>{
  const p=ride(hill,{gas:1});loadPad(p,0,0,hill);advance(p,hill,.6);assert.ok(Math.abs(p.press)<.01);
  p.gas=0;advance(p,hill,.05);p.gas=1;advance(p,hill,.5);assert.ok(p.press>.9);
});
test('Letting go of pop with the stick still back does not slam the brakes on landing',()=>{
  const p=ride(hill);loadPad(p,0,0,hill);p.gas=-1;advance(p,hill,.5);release(p,hill);until(p,hill,()=>p.surface==='snow');const v=p.v;advance(p,hill,.3);assert.ok(p.v>v-.5);
});
test('How far a butter goes follows the stick, the speed and the slope, and stops at 360',()=>{
  assert.ok(deg(butter(hill,-1,.25,1.2))<100);assert.ok(deg(butter(hill,-1,.5,1.2))>deg(butter(hill,-1,.25,1.2))+40);
  const far=(slope,v)=>deg(butter(plainSlope(slope),-1,1,2.5,{v}));
  assert.ok(far(3,4)<250);assert.ok(far(3,14)>far(3,4)+60);assert.ok(far(16,4)>far(3,4)+60);assert.ok(far(18,14)<=360.01&&far(18,14)>350);
});
test('Drag on a loaded nose whips it round, drag on a loaded tail holds it straight',()=>{
  assert.ok(deg(butter(plainSlope(15),1,.3,1.3))>deg(butter(plainSlope(15),-1,.3,1.3))+30);
});
test('A butter settles into switch or right round, and popping carries it into the air',()=>{
  for(const board of [false,true])for(const side of [-1,1]){
    const p=butter(hill,-1,side,.75,{board});neutral(p);advance(p,hill,.7,board);
    assert.equal(p.heading,side*Math.PI);assert.match(p.msg,/^Tail butter 180°/);
    const q=butter(hill,1,side,.45,{board});release(q,hill);assert.equal(q.surface,'air');assert.ok(q.spin*side>1);
    until(q,hill,()=>q.surface==='snow');assert.equal(q.stats.falls,0);assert.match(q.msg,/^Nose butter/);
  }
});
test('Rails and boxes take the same presses and butters, and keep the crouch from the snow',()=>{
  for(const f of course.rails)for(const board of [false,true])for(const end of [-1,1]){
    const long=f.parts?.length===1&&f.off-f.on>=16, p=ride(course,{s:f.s-8,x:f.x,v:long?12:8,board});loadPad(p,0,0,course);until(p,course,()=>!!p.rail);assert.ok(p.low);
    p.gas=end;advance(p,course,.45,board);assert.ok(p.press*end>.8);assert.match(p.msg,end<0?/Tail press/:/Nose press/);
    if(!long)continue; // 9 metres or a kink is over in a second: time for the press, not for a butter as well.
    p.move=1;p.gas=0;advance(p,course,.55,board);assert.ok(p.rail,f.name);assert.ok(deg(p)>90,f.name+' '+deg(p));
    p.move=0;advance(p,course,.35,board);assert.ok(p.rail);assert.match(p.msg,/Butter (90|180|270)°/);assert.equal(p.pivotTurn,0);
    release(p,course);assert.equal(p.surface,'air');until(p,course,()=>p.surface==='snow');assert.equal(p.stats.falls,0,f.name);
  }
});
test('Nothing pops until you let go: held past the lip you ride off it, and a hair late still helps',()=>{
  const off=(late,o={})=>{const p=ride(park,{s:70,v:13.5,...o});until(p,park,()=>p.lipIn!==null&&p.lipIn<.8);loadPad(p,0,0,park);
    until(p,park,()=>p.surface==='air');assert.equal(p.popped,false);assert.equal(p.msg,'');const up=p.vy;advance(p,park,late);release(p,park);return [p,up];};
  for(const board of [false,true])for(const level of ['beginner','advanced']){
    const [p]=off(.3,{board,level});assert.equal(p.popped,false);assert.equal(p.msg,'');
    advance(p,park,.1);loadPad(p,1,0,park);advance(p,park,.25);assert.equal(p.grabbed,board?p.grabbed:'Safety');assert.ok(p.grabbed);release(p,park);
    until(p,park,()=>p.surface==='snow');advance(p,park,.1);assert.equal(p.surface,'snow');assert.equal(p.stats.falls,0);
    const [q,up]=off(.05,{board,level});assert.equal(q.msg,'Late pop');assert.ok(q.vy>up);
  }
  const held=ride(park,{s:70,v:13.5});loadPad(held,0,0,park);until(held,park,()=>held.surface==='air');until(held,park,()=>held.surface==='snow');advance(held,park,.3);
  assert.equal(held.surface,'snow');release(held,park);advance(held,park,.2);loadPad(held,0,0,park);advance(held,park,.2);release(held,park);assert.equal(held.surface,'air','the next pop works');
});
test('Sliding the pop thumb out goes straight into that grab, and a thumb set down off centre just crouches',()=>{
  const p=ride(hill);loadPad(p,0,0,hill);advance(p,hill,.3);loadPad(p,1,0,hill);assert.equal(p.surface,'air');advance(p,hill,.25);assert.equal(p.grabbed,'Safety');
  const q=ride(hill);loadPad(q,.6,0,hill);loadPad(q,.65,0,hill);advance(q,hill,.3);assert.equal(q.surface,'snow');assert.ok(q.crouch>.8);
});
test('Cancelling both pads stands you up without a pop',()=>{
  const p=ride(hill);loadPad(p,0,0,hill);p.gas=-1;advance(p,hill,.4);neutral(p);advance(p,hill,.6);assert.equal(p.surface,'snow');assert.ok(p.crouch<.05&&Math.abs(p.press)<.05);
});

test('Half a thumb is a nose or tail press on every kind of obstacle, on skis and a board',()=>{
  const steel=(w,h,more)=>[{kind:'rail',name:'R',s:100,x:0,w,h,bare:true,street:true,parts:[['down',14]],...more}], shaped=(path,w=.08)=>steel(w,.45,{parts:undefined,path});
  const all={rail:steel(.08,.45),tube:steel(.4,.45,{tube:true}),barrel:steel(1.2,.85,{tube:true}),box:steel(.6,.4),wide:steel(1.1,.4),ledge:[JIBS.ledge('L',100,0,12)],log:[JIBS.log('Log',100,0,9)],kinked:steel(.08,.45,{parts:JIBS.kinks(4,3)}),dip:shaped(JIBS.sag(12,.4)),waves:shaped(JIBS.wave(12,2)),rainbow:shaped(JIBS.bow(9,.9),.3),'pole jam':[JIBS.jam('J',100,0,8,1.4)]};
  for(const [name,list] of Object.entries(all)){const c=plainSlope(6,list), f=c.rails[0];for(const board of [false,true])for(const end of [-.5,.5]){
    const p=ride(c,{s:f.s+f.on-6,x:0,v:7,board,own:true});until(p,c,()=>p.s>f.s+f.on-2.6);pop(p,c);until(p,c,()=>p.rail===f);
    let on=0;until(p,c,()=>{p.gas=end;p.move=Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46));return p.loaded||(on+=1)>90||!p.rail;});
    assert.equal(Math.sign(p.loaded),Math.sign(end),`${name} ${board?'board':'skis'} ${end}`);assert.match(p.msg,end<0?/Tail press/:/Nose press/);
  }}
});
