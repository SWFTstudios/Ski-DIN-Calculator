import '../public/angles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import '../public/studio.js';
import studio from '../public/studio.js';
import looks from '../public/looks.js';
const {EDIT}=studio, {LOOKS}=looks;
const line=()=>({clips:[{from:0,to:4,rate:1,cam:'mid',look:[0,0]},{from:6,to:10,rate:.5,cam:'side',look:[0,0]}]});
const TRICKS=[{off:3,best:3.6,land:4.2,name:'A'},{off:9,best:9.8,land:10.6,name:'B'},{off:15,best:15.4,land:16,name:'C'}];
const film=()=>Object.assign(EDIT.start({length:20},'near'),line());

test('clips change places, and only to a place that exists',()=>{
  const e=film();assert.ok(EDIT.move(e,0,1));assert.deepEqual(e.clips.map(c=>c.cam),['side','mid']);
  for(const to of [-1,1,2])assert.ok(!EDIT.move(e,1,to));
});
test('an effect stays on its moment of the ride through moving, slowing, splitting and trimming',()=>{
  const e=film();assert.ok(EDIT.hit(e,5,'jolt'));                 // one second into the slow second clip is half a second of riding
  const ref=EDIT.hits(e)[0].ref;assert.equal(ref.t,6.5);assert.ok(!EDIT.hit(e,5.02,'jolt'),'not twice on one moment');assert.ok(EDIT.hit(e,5,'flash'));
  EDIT.move(e,1,0);assert.equal(EDIT.hits(e).find(h=>h.kind==='jolt').at,1);
  assert.deepEqual(EDIT.going(e,1.1).map(([k,a])=>[k,+a.toFixed(3)]).sort(),[['flash',.1],['jolt',.1]]);assert.deepEqual(EDIT.going(e,.9),[]);
  EDIT.split(e,2);assert.equal(EDIT.hits(e).length,2,'a split does not double it');
  e.clips[0].from=6.6;assert.equal(EDIT.hits(e).length,0,'trimmed away');e.clips[0].from=6;assert.equal(EDIT.hits(e).length,2,'and back');
  assert.ok(EDIT.unhit(e,EDIT.hits(e).find(h=>h.kind==='jolt').ref));assert.deepEqual(EDIT.hits(e).map(h=>h.kind),['flash']);
});
test('one effect on every trick, once',()=>{
  const e=film();assert.ok(EDIT.strike(e,'rumble',TRICKS,'off'));assert.deepEqual(EDIT.hits(e).map(h=>h.ref.t),[3,9]);assert.ok(!EDIT.strike(e,'rumble',TRICKS,'off'));
});
test('every one-tap edit makes a film inside the ride, with tricks or without',()=>{
  for(const name of Object.keys(EDIT.MIXES))for(const [tricks,length] of [[TRICKS,20],[[],8],[TRICKS.slice(0,1),4.3]])for(const real of [true,false]){
    const e=EDIT.mix(film(),name,structuredClone(tricks),length,real), at=`${name} ${tricks.length}`;
    assert.ok(e.clips.length&&e.clips.length<40,at);assert.ok(EDIT.SHAPES[e.shape],at);
    for(const c of e.clips)assert.ok(c.from>=0&&c.to<=length&&c.to-c.from>=EDIT.LEAST-1e-9&&(real||c.cam!=='follow'),`${at} ${JSON.stringify(c)}`);
    assert.ok(EDIT.hits(e).every(h=>LOOKS.HITS[h.kind]),at);assert.ok(!e.fx||LOOKS.has(e),at);
  }
});
test('looks and effects from an old or broken file are cleaned',()=>{
  const e=film();e.fx='__proto__';e.clips[0].hits=[{t:2,kind:'jolt'},{t:'x',kind:'jolt'},{t:1,kind:'boom'},{t:1,kind:'flash'}];e.clips[1].hits=[];LOOKS.tidy(e);
  assert.ok(!('fx' in e)||!Object.hasOwn(e,'fx'));assert.deepEqual(e.clips[0].hits.map(h=>h.kind),['flash','jolt']);assert.ok(!e.clips[1].hits);
});
test('an effect ends on time and never shows the edge of the picture',()=>{
  for(const [kind,{secs}] of Object.entries(LOOKS.HITS)){
    assert.ok(!LOOKS.push([[kind,secs]]).on&&!LOOKS.push([[kind,-.01]]).on,kind);let seen=false;
    for(let a=0;a<secs;a+=1/60){const p=LOOKS.push([[kind,a]]);seen||=p.on;assert.ok(p.zoom>=1&&p.zoom<2.2&&Object.values(p).every(v=>typeof v==='boolean'||Number.isFinite(v)),kind);if(kind!=='whip')assert.ok(Math.max(Math.abs(p.x),Math.abs(p.y))<=(p.zoom-1)/2+1e-9,kind+' '+a);}
    assert.ok(seen,kind);
  }
});
