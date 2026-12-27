// Barrels from thin to fat, down-flat-downs from short to long, and rails that bend: all of them ridden, on skis and on a board.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,STEELYARD,RUNS} from '../public/course.js';
import {spawn,advance,pop,paceFor,beside} from '../public/freeride.js';
import {PIECES,HILLS,item,encode,decode} from '../public/parks.js';
import './fixtures/load-runs.mjs';
const c=makeCourse(STEELYARD), steady=p=>p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;
function ride(course,f,more={},each=()=>{}){
  const v=f.bare?Math.max(9,paceFor(f)):paceFor(f), from=f.s-(f.gap?12:6), p=Object.assign(spawn(course,from,f.x),{going:true,v,level:'intermediate',own:true,grade:course.pitch(from),...more});p.vy=v*p.grade;
  for(let i=0;i<1100&&p.s<f.s+f.off+12&&!p.stats.falls;i++){p.move=steady(p);advance(p,course,1/120);each(p);}
  return p;
}
test('Every shape in The Steel Yard can be ridden from end to end, on skis and on a board',()=>{
  for(const f of c.rails.filter(f=>!f.bare||f.gap))for(const board of [false,true]){
    const p=ride(c,f,{board});assert.equal(p.stats.falls,0,`${f.name} ${board}: ${p.msg}`);assert.ok(p.slid>(f.off-f.on)*.8,`${f.name} ${board} slid ${p.slid}`);
  }
});
test('Barrels run from 22 cm to 1.2 m, down-flat-downs from 7 m to 24 m',()=>{
  const wide=c.rails.filter(f=>f.tube).map(f=>f.w), long=c.rails.filter(f=>/down-flat-down/i.test(f.name)).map(f=>f.off-f.on);
  assert.equal(Math.min(...wide),.22);assert.equal(Math.max(...wide),1.2);assert.ok(new Set(wide).size>=6);
  assert.ok(Math.min(...long)<=7.1&&Math.max(...long)>=23.9);
});
test('On a rail that bends you follow the steel, and you leave it the way it points',()=>{
  for(const f of c.rails.filter(f=>f.side)){
    let off=0;const p=ride(c,f,{},p=>{if(p.rail===f)off=Math.max(off,Math.abs(beside(f,p)));});
    assert.ok(off<.02,`${f.name} is ${off} m beside the steel`);
    const end=f.side(f.off), way=f.slant(f.off);if(Math.abs(way)>.1)assert.ok((p.x-f.x-end)*Math.sign(way)>1,`${f.name} went on to ${p.x-f.x}`);
  }
});
test('A left bend goes left, a right bend goes right',()=>{
  const at=n=>{const f=c.rails.find(f=>f.name===n);return f.side(f.off);};assert.ok(at('C-rail left')>1);assert.ok(at('C-rail right')<-1);
});
test('Hop on a bent rail and you come down on it again',()=>{
  for(const name of ['C-rail left','Long S-rail','Barrel S'])for(const board of [false,true]){
    const f=c.rails.find(f=>f.name===name);let hopped=false, back=false;
    const p=ride(c,f,{board},p=>{if(!hopped&&p.rail===f&&p.slid>3){pop(p,c);hopped=true;}else if(hopped&&p.rail===f&&p.surface==='rail')back=true;});
    assert.ok(back,`${name} ${board}: ${p.msg}`);assert.equal(p.stats.falls,0);
  }
});
test('The new pieces survive the link of a park, in every size, and have steel above the snow',()=>{
  const fresh=PIECES.filter(p=>'xyzABCDEFGHI'.includes(p.id));assert.equal(fresh.length,12);
  for(const hill of Object.keys(HILLS))for(const piece of fresh)piece.sizes.forEach((_,size)=>{const park={hill,items:[item(piece.id,120,0,size)]};assert.deepEqual(decode(encode(park)).items.map(o=>[o.id,o.s,o.x,o.size]),[[piece.id,120,0,size]],piece.name);});
  for(const piece of fresh){
    assert.ok(piece.sizes.length<=5);
    piece.sizes.forEach((_,z)=>{const list=piece.make(100,0,z,'#e8452b');const k=makeCourse({...STEELYARD,features:list});
      for(const f of k.rails)for(let d=f.on+.5;d<f.off;d+=.5)assert.ok(k.railY(f,f.s+d)>k.height(f.s+d,f.x+(f.side?f.side(d):0))+.05,`${piece.name} ${z} at ${d}`);
      const p=ride(k,k.rails[0]);assert.equal(p.stats.falls,0,`${piece.name} ${z}: ${p.msg}`);});
  }
});
test('The resorts have rails of every kind, and each kind can be ridden there',()=>{
  const seen=new Map(), kinds=['Skinny tube','Barrel','Fat barrel','Giant barrel','C-rail','S-rail','Elbow rail','Rainbow rail','Short rail','Long rail','Down-flat-down'];
  for(const [id,run] of Object.entries(RUNS)){
    if(run.open||id==='steelyard')continue;const k=makeCourse(run);
    for(const f of k.rails)if(!f.bare&&kinds.includes(f.name)){const list=seen.get(f.name)||seen.set(f.name,[]).get(f.name);if(list.length<5)list.push([id,k,f]);}
  }
  for(const n of kinds){const list=seen.get(n);assert.ok(list?.length>=3,n);
    for(const [id,k,f] of list){const p=ride(k,f);assert.ok(p.slid>(f.off-f.on)*.8,`${id} ${n} at ${f.s}: slid ${p.slid}, ${p.msg}`);}}
});
