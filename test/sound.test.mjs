import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mix,events,keep,snowUnder,song} from '../public/sound.js';
import {spawn,advance,pop,loadPad,release} from '../public/freeride.js';
import {BEAT} from '../public/village.js';
import {plainSlope} from '../public/course.js';
const env={down:.3,off:-9,snow:'auto',indoor:false}, hill=plainSlope(10);
const at=(o,e={})=>mix({...spawn(hill,50,0),...o},{...env,...e});
const snowy=['glide','grit','carve','scrape','plume','slush'];
test('Wind grows with speed, in the air as well',()=>{
  const a=at({v:3}),b=at({v:12}),c=at({v:25});assert.ok(a.wind<b.wind&&b.wind<c.wind);assert.ok(a.windHz<c.windHz);
  assert.ok(at({v:20,surface:'air'}).wind>.4);assert.equal(at({v:0}).wind,0);
});
test('Snow is only heard while you are on it',()=>{
  for(const o of [{surface:'air'},{v:0},{surface:'foot',foot:true}])for(const k of snowy)assert.equal(at({v:15,edge:.6,brake:.4,...o},{snow:'slush'})[k],0,k);
  assert.ok(at({v:15}).glide>.1);
});
test('Edging hisses, braking scrapes, and steel is not plastic',()=>{
  assert.ok(at({v:15,edge:.8}).carve>at({v:15,edge:.2}).carve*3);assert.ok(at({v:15,brake:1}).scrape>.5);assert.ok(at({v:15}).scrape<.01);
  const rail=at({v:12,surface:'rail',rail:{}}),box=at({v:12,surface:'box',rail:{box:true}});assert.ok(rail.steel>.2&&!rail.plastic&&box.plastic>.2&&!box.steel);
});
test('Each kind of snow has its own sound',()=>{
  const o={v:15,edge:.5}, [packed,powder,ice,slush]=['packed','powder','ice','slush'].map(snow=>at(o,{snow}));
  assert.ok(slush.slush>.3&&!packed.slush&&!ice.slush);assert.ok(powder.plume>.1&&!packed.plume);assert.ok(ice.glideHz>packed.glideHz&&packed.glideHz>powder.glideHz);
  const p={...spawn(hill,50,0)};
  assert.equal(snowUnder(p,env).soft,0);assert.equal(snowUnder(p,{...env,off:5}).soft,1);assert.ok(snowUnder(p,{...env,down:1}).wet>.4);assert.equal(snowUnder(p,{...env,down:1,indoor:true}).wet,0);
});
test('A pop and a landing are each heard once on a real jump',()=>{
  const p=Object.assign(spawn(hill,50,0),{going:true,v:12}), heard=[];let was=null;
  const go=n=>{for(let i=0;i<n;i++){advance(p,hill,1/60);heard.push(...events(was,p).map(e=>e[0]));was=keep(p);}};
  go(20);assert.deepEqual(heard,[]);loadPad(p,0,0,hill);go(40);release(p,hill);go(200);
  assert.deepEqual(heard,['pop','land']);
});
test('Every number sent to the sound card is a real number',()=>{
  const p=Object.assign(spawn(hill,50,0),{going:true,v:12,gas:1});
  for(let i=0;i<300;i++){p.move=Math.sin(i/20);if(i%90===0)pop(p,hill);advance(p,hill,1/60);for(const [k,x] of Object.entries(mix(p,env)))assert.ok(Number.isFinite(x)&&(k.endsWith('Pan')||x>=0),k);}
});
test('Slope sounds never use a media element, which would stop music from another app',()=>{
  const code=readFileSync(new URL('../public/sound.js',import.meta.url),'utf8').replace(/\/\*[^]*?\*\//g,'');
  assert.doesNotMatch(code,/new Audio\(|createElement|MediaElement|MediaStream/);assert.match(code,/'ambient'/);
});
test('Edge pitch follows load and a pop off steel rings just once',()=>{
  const turn={v:13,edge:.8};
  assert.ok(at({...turn,load:1.7}).carveHz>at({...turn,load:.5}).carveHz);
  assert.ok(at(turn).carveHz>at({...turn,board:true}).carveHz);
  const rail=keep({surface:'rail',rail:{}}), air={surface:'air',popped:true,v:13,vy:4,airTime:.01};
  assert.deepEqual(events(rail,air).map(x=>x[0]),['railOff']);
  assert.ok(events(rail,air)[0][1]>events(rail,{...air,popped:false})[0][1]);
  assert.deepEqual(events(keep(air),air),[]);
  assert.deepEqual(events(keep({surface:'box',rail:{box:true}}),{surface:'snow',v:8}).map(x=>x[0]),['boxOff']);
});
test('The music at the lodge is only there near it, keeps to the beat of the lights, and never clips',()=>{
  assert.equal(at({v:3}).party,0);assert.equal(at({v:3},{party:{near:.4,pan:-.5}}).party,.4);assert.equal(at({v:3},{fire:{near:.2,pan:0}}).fire,.2);
  const a=song(8000);assert.equal(a.length,Math.round(BEAT*32*8000));let top=0;for(const v of a){assert.ok(Number.isFinite(v));top=Math.max(top,Math.abs(v));}assert.ok(top>.3&&top<1);
});
