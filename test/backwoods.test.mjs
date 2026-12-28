// The made-up paths through the woods and the neighbourhoods of cabins, on every real mountain with free roam.
import test from 'node:test';
import assert from 'node:assert/strict';
import {makeCourse,MOUNTAINS,RUNS,roamOf} from '../public/course.js';
import {spawn,advance} from '../public/freeride.js';
import {roofAt,roofPosts} from '../public/hoods.js';
import {CABINS} from '../public/cabins.js';
import './fixtures/load-runs.mjs';
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)), real=MOUNTAINS.filter(m=>roamOf(m.id)&&!RUNS[roamOf(m.id)].decor.made);
assert.ok(real.length>=9);
for(const {id,name} of real)test(name+': paths and cabins',t=>{
  const c=makeCourse(RUNS[roamOf(id)]), village=c.village, paths=c.paths.filter(p=>!p.hood), lanes=c.paths.filter(p=>p.hood);
  assert.ok(paths.length>=12,paths.length+' paths');assert.ok(village.hoods.length>=2&&lanes.length===village.hoods.length);
  // The little houses on the picker's map stand where the lanes start.
  assert.deepEqual(CABINS[roamOf(id)].map(k=>k[0]),lanes.map(w=>w.name));for(const [name,x,y] of CABINS[roamOf(id)]){const [s,z]=c.fromMap(x,y);assert.ok(c.near(s,z)?.t.name===name||c.near(s,z)?.edge<9,name);}
  const drop=(s,x,base,v)=>{const p=Object.assign(spawn(c,s,x),{base,going:true,level:'beginner'});c.at(p);p.y=c.height(s,x);p.v=v;return p;};
  // Somebody rides every path from end to end, looking where they are going. Nothing in the game does that for them.
  const follow=(w,most)=>{const p=drop(...w.p[1],w.dir[1],5);let far=0;
    for(let k=0;k<150*60&&far<w.p.length-3;k++){const n=c.near(p.s,p.x,null,false,w.n);if(!n)break;far=Math.max(far,n.i);
      const to=w.p[Math.min(w.p.length-1,n.i+1)], d=wrap(Math.atan2(to[1]-p.x,to[0]-p.s)-p.base-p.turn);p.gas=p.v>most?-.6:p.v<most-2?.6:0;p.move=Math.max(-1,Math.min(1,2.4*d));advance(p,c,1/60);}
    return {done:far>=w.p.length-3,falls:p.stats.falls};};
  let whole=0, falls=0;for(const w of paths){for(const [s,x] of w.p.slice(2,-2)){const b=c.block(s,x);assert.ok(!b||Math.hypot(b.s-s,b.x-x)>1.2,w.name+' has a tree in it');}const r=follow(w,8);whole+=r.done;falls+=r.falls;}
  let down=0;for(const w of lanes){const r=follow(w,8);down+=r.done;falls+=r.falls;}
  t.diagnostic(`${whole} of ${paths.length} paths and ${down} of ${lanes.length} lanes ridden to the end, ${falls} falls, ${c.hits.filter(h=>h.t?.path).length} kickers, ${c.rails.filter(h=>h.t?.path).length} jibs`);
  assert.ok(whole>=paths.length*.9);assert.equal(down,lanes.length);assert.ok(falls<=paths.length*.35,falls+' falls');
  // Nothing stands on a trail, and no cabin in a lane.
  for(const h of village.hoods){assert.ok(h.pieces.filter(p=>['cabin','den','tent','kota'].includes(p.kind)).length>=4);assert.ok(h.spots.length>8);
    for(const p of h.pieces)assert.ok(!c.trails.some(t=>t.title&&c.near(p.s,p.x,null,false,t.n)?.edge<0),h.name+' '+p.kind+' stands on a trail');}
  // Up the drift, over the roof and off the front, without touching the walls. Straight at the front door you are stopped.
  let over=0, roofs=0;for(const f of village.hoods.flatMap(h=>h.roofs)){roofs++;const at=u=>[f.s+Math.cos(f.way)*u,f.x+Math.sin(f.way)*u], p=drop(...at(-16),f.way,8);let up=0, air=0;p.level='advanced';
    for(let i=0;i<60*4;i++){advance(p,c,1/60);if(roofAt(f,p.s,p.x)>1.2)up++;if(!p.grounded&&up)air++;}if(up>5&&air>5&&!p.stats.falls)over++;
    assert.ok(roofPosts(f).every(o=>roofAt(f,o.s,o.x)===0));}
  t.diagnostic(`${over} of ${roofs} roofs ridden over`);assert.ok(over>=roofs*.85);
});
