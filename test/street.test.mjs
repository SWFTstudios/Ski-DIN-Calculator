import test from 'node:test';
import assert from 'node:assert/strict';
import {HILLS,PIECES,MOST,item,clash,encode,decode,ownRun,reach} from '../public/parks.js';
import {makeCourse} from '../public/course.js';
import {speeds} from '../public/parkfit.js';
import {plan,check,budget,ROWS} from '../public/parkcrew.js';
import {spawn,advance,pop} from '../public/freeride.js';
const build=(items,hill='d')=>makeCourse(ownRun(encode({hill,items})));
// Ride at a rail from `back` metres up the hill, pop `lead` metres before the steel, and with `to` set hold to that side and pop again when that rail is near.
function ride(c,f,{back=12,lead=2.4,v,to,level='beginner'}={}){
  const s=f.s+f.on-back, p=Object.assign(spawn(c,s,f.ledge?f.x-f.w/2-.45:f.x),{going:true,own:true,level,v:v||speeds(c)(s)}), got=[];p.grade=c.pitch(s);p.vy=p.v*p.grade;let done=false, held=0;
  for(let n=0;n<1400&&p.s<Math.max(f.s+f.end,to?to.s+to.end:0)+6;n++){
    p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;
    if(!done&&p.surface==='snow'&&p.s>f.s+f.on-lead){done=true;pop(p,c);}
    if(to&&p.rail===f&&p.s>to.s+to.on-(to.x===f.x?4.6:2.5)&&held<20){p.move=Math.sign(to.x-f.x);if(++held===20)pop(p,c);}
    advance(p,c,1/120);if(p.rail&&!got.includes(p.rail))got.push(p.rail);if(to&&to.x===f.x&&p.rail===to)break; // one gap at a time
  }
  return {got,falls:p.stats.falls};
}
test('Two rails can stand close enough to swap across, and you land on the second one',()=>{
  for(const gap of [1,1.5,2,2.5,3])for(const side of [1,-1]){
    const items=[item('K',200,0,3),item('K',204,gap*side,3)];assert.equal(clash({hill:'d',items:[items[0]]},items[1]),'',`${gap} m`);
    const c=build(items), a=c.rails.find(f=>!f.x), b=c.rails.find(f=>f.x), r=ride(c,a,{to:b});assert.deepEqual(r.got,[a,b],`${gap*side} m across`);assert.equal(r.falls,0);
  }
  assert.equal(clash({hill:'d',items:[item('K',200,0,3)]},item('K',202,.5,3)),'taken','never through each other');
  // Rails with a ramp too, as long as nobody's ramp is under the other one's steel.
  assert.equal(clash({hill:'b',items:[item('d',200,0)]},item('d',200,1.5)),'');assert.ok(clash({hill:'b',items:[item('d',200,0)]},item('d',206,1.5)));
});
test('Every street piece can be ridden, and a lip only stands where there is room',()=>{
  for(const p of PIECES.filter(p=>p.group==='Street'||p.group==='City'))p.sizes.forEach((_,z)=>{const c=build([item(p.id,220,0,z)]);for(const f of c.rails){const before=p.id==='S'&&c.rails[c.rails.indexOf(f)-1], r=before?ride(c,before,{back:Math.min(22,before.on+1.6),to:f}):ride(c,f,{back:p.id==='T'?6:22,v:p.id==='T'?8:0,to:p.id==='S'?c.rails[1]:undefined});assert.ok(r.got.includes(f),`${p.name} ${z}: ${f.name}`);assert.equal(r.falls,0,`${p.name} ${z}: ${f.name}`);}});
  const alone=build([item('K',220,0)]).rails[0], behind=build([item('K',212,0,1),item('K',220,0)]).rails[1];
  assert.ok(alone.lead);assert.ok(!behind.lead);assert.ok(Math.abs(alone.s+alone.on-behind.s-behind.on)<1e-9,'the steel stays where it was');
});
test('The street holds you in, and its stairs end on the snow',()=>{
  const c=build([item('N',200,0,2)]), f=c.features.find(f=>f.kind==='stairs');assert.equal(c.room(100,40),HILLS.d.width/2-.6);assert.equal(c.snow(200,12.9),0);
  assert.ok(Math.abs(f.line(f.end))<.01);assert.ok(c.height(f.s+f.edge-.1,0)-c.bare(f.s+f.edge-.1,0)>1);assert.ok(c.sunk(f.s+f.steps[0].d+1,0)>.1);assert.equal(c.sunk(f.s+2,0),0);
});
test('A street jam is packed: rows close together, three lines or more in each, neighbours you can reach, the stairs last',()=>{
  for(const who of ['new','all','pro'])for(const style of ['free','real'])for(const seed of [1,2,3]){
    const park=plan({style,who,feel:'street',winter:'mid'},seed), name=`${who} ${style} ${seed}`;assert.ok(decode(encode(park)),name);assert.ok(park.items.length>=80&&park.items.length<=MOST,`${name}: ${park.items.length}`);
    assert.deepEqual(check(park).filter(b=>b.must),[],name);if(style==='real'){const {left}=budget(park,style);assert.ok(left.snow>=0&&left.hours>=0,name);}
    let low=0;for(const o of [...park.items].sort((a,b)=>a.s-b.s)){if(low)assert.ok(o.s-low<=12,`${name}: nothing for ${o.s-low} m at ${low}`);low=Math.max(low,o.s+reach(o).long);}
    const steel=makeCourse(ownRun(encode(park))).rails, alone=steel.filter(f=>!steel.some(g=>g!==f&&Math.abs(g.x-f.x)<=3.4&&Math.abs(g.x-f.x)>.5&&g.s+g.on<f.s+f.off+2.5&&g.s+g.off>f.s+f.on-2.5));assert.ok(alone.length<steel.length*.3,`${name}: ${alone.length} of ${steel.length} on their own`);
    assert.equal(park.items.findLast(o=>o.id==='N').size,who==='new'?1:2,name);
  }
  for(const row in ROWS)assert.ok(new Set(ROWS[row].map(([,x])=>x)).size>=3,row);
  assert.equal(plan({feel:'street',help:'none'}).items.length,0);
});
test('Ride a whole street jam rail by rail: each can be reached from the one before it',()=>{
  const c=makeCourse(ownRun(encode(plan({feel:'street',who:'all'},3)))), v=speeds(c);let fell=[], missed=[];
  for(const f of c.rails){const r=ride(c,f,{back:Math.min(6,f.on+3),v:8});if(!r.got.includes(f))missed.push(f.name);if(r.falls&&!f.name.startsWith('Gap'))fell.push(f.name); // you have to pop off the end of those: tried one by one above
  }
  assert.ok(missed.length<=c.rails.length*.1,`missed ${missed.length} of ${c.rails.length}: ${missed}`);assert.ok(fell.length<=c.rails.length*.05,`fell ${fell}`);
});
test('Skis rattle down the steps of a set you built, and nowhere else on it',()=>{
  const c=build([item('N',200,0,1)]), f=c.features.find(f=>f.kind==='stairs'), p=Object.assign(spawn(c,f.s+f.edge-4,1.2),{going:true,own:true,level:'beginner',v:5});let before=0, on=0;
  for(let i=0;i<600&&p.s<f.s+f.end+3;i++){advance(p,c,1/120);if(p.s<f.s+f.edge-.2)before=Math.max(before,p.treads);else on=Math.max(on,p.treads);}
  assert.equal(before,0);assert.ok(on>.5,`${on}`);assert.equal(p.stats.falls,0);
});
