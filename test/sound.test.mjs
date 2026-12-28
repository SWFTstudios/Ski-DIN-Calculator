import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import './fixtures/load-runs.mjs';
import {mix,events,keep,snowUnder,song} from '../public/sound.js';
import {spawn,advance,pop,loadPad,release} from '../public/freeride.js';
import {BEAT} from '../public/village.js';
import {RUNS,makeCourse,plainSlope} from '../public/course.js';
import {KINDS,FLOORS,SNOWS,madeOf,railSound,stepOn} from '../public/foley.js';
import {MAP} from '../public/foleymap.js';
import {floorKind,footfalls,underfoot,treadAt,topAt} from '../public/onfoot.js';
import {deckAt,roomsOf} from '../public/inside.js';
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
  assert.equal(snowUnder(p,env).soft,0);assert.equal(snowUnder(p,{...env,off:5}).soft,1);assert.equal(snowUnder(p,{...env,down:1}).wet,0,'the bottom of the hill is cold too');assert.equal(snowUnder(p,{...env,snow:'slush'}).wet,1);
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
test('Every rail is made of something, and different ones do not sound alike',()=>{
  const f=o=>({on:0,off:9,w:.1,...o}), rails={rail:f({}),handrail:f({street:true}),tube:f({tube:true,w:.4}),barrel:f({tube:true,w:.9}),box:f({box:true,w:.6}),edge:f({box:true,ledge:true,colour:'#8d99a8'}),stone:f({box:true,ledge:true,colour:'#9b9a96'}),wood:f({tube:true,log:true,w:.42}),bin:f({box:true,look:'bin'})};
  for(const [kind,r] of Object.entries(rails)){assert.equal(madeOf(r),kind);const m=at({v:12,surface:r.box?'box':'rail',rail:r});assert.equal(KINDS[m.rubKind-1],kind);assert.ok(m.rub>.4);assert.ok(MAP['hit_'+kind]&&MAP['rub_'+kind]);}
  assert.ok(railSound(f({tube:true,w:1.2,off:18})).rate<railSound(f({tube:true,w:.6,off:6})).rate);
  const hop=events(keep({surface:'rail',rail:rails.rail}),{surface:'rail',rail:rails.tube,v:9});assert.equal(hop[0][0],'rail');assert.equal(hop[0][2].rail.kind,railSound(rails.tube).kind); // from one straight onto the next
});
test('Steps change with what is underfoot',()=>{
  const on=(e,p={})=>stepOn(snowUnder({...spawn(hill,50,0),...p},{...env,...e}));
  assert.equal(on({}),'groomed');assert.equal(on({soft:.9}),'powder');assert.equal(on({soft:.4}),'crud');assert.equal(on({snow:'ice'}),'ice');assert.equal(on({snow:'slush'}),'slush');
  assert.equal(on({down:1}),'groomed'); // no puddles at the bottom of a ski hill
  assert.equal(on({soft:.9,under:{crust:true}}),'crust');assert.equal(on({soft:.9,under:{grass:true,crust:true}}),'grass');assert.equal(on({under:{melt:1}}),'water');assert.equal(on({under:{melt:.4}}),'slush');
  assert.equal(on({snow:'ice',under:{floor:'wood'}}),'wood');assert.equal(on({snow:'powder',under:{grass:true}}),'powder');
  for(const k of [...SNOWS,...FLOORS])for(const part of ['heel_','toe_'])assert.ok(MAP[part+k].length>2,part+k);
});
test('Walking is heard as heel, toe, then the other boot, louder the faster you go',()=>{
  const p=Object.assign(spawn(hill,50,0),{foot:true,surface:'foot'}), heard=[], at=[];let was=null;
  for(let i=0;i<360;i++){p.gas=1;p.move=0;advance(p,hill,1/60);for(const e of events(was,p)){heard.push(e);at.push(i/60);}was=keep(p);}
  const steps=heard.map((e,i)=>({part:e[0],k:e[1],left:e[2]?.left,t:at[i]})).filter(e=>e.part==='heel'||e.part==='toe').slice(2);
  assert.ok(steps.length>16,`${steps.length} sounds`);
  const from=steps.findIndex(e=>e.part==='heel');for(let i=from;i+3<steps.length;i+=2){assert.equal(steps[i].part,'heel');assert.equal(steps[i+1].part,'toe');assert.equal(steps[i].left,steps[i+1].left);assert.notEqual(steps[i].left,steps[i+2].left);const gap=steps[i+1].t-steps[i].t;assert.ok(gap>.03&&gap<.25,`${gap} s`);}
  const loud=v=>{const a={foot:true,surface:'foot',v,stride:0,yaw:0}, f=footfalls(a);return events(keep({...a,stride:f.heel-.05}),{...a,stride:f.heel+.05})[0];};
  assert.equal(loud(1.2)[0],'heel');assert.ok(loud(1.2)[1]<loud(1.9)[1]&&loud(1.9)[1]<loud(4)[1]);assert.deepEqual(events(keep({foot:true,v:0,stride:3}),{foot:true,v:0,stride:3}),[]);
});
test('The feet know wood, stone and snow apart',()=>{
  const [id,run]=Object.entries(RUNS).find(([,r])=>r.decor.city), city=makeCourse({...run,id}), f=city.city.flights[0], x=city.city.stairsFrom+1, tread=treadAt(city,f.s+.1,x);
  assert.equal(floorKind(city,f.s+.1,x,tread.y),'concrete');
  const block=city.rails.find(r=>r.ledge&&r.bare), s=block.s+(block.on+block.off)/2;assert.equal(floorKind(city,s,block.x,topAt(city,s,block.x)),'stone');
  const [wid,wood]=Object.entries(RUNS).find(([,r])=>r.open), hillside=makeCourse({...wood,id:wid}), room=roomsOf(hillside)[0];
  if(room){const [a,b]=room.outof(0,0);assert.equal(floorKind(hillside,a,b,deckAt(hillside,a,b)),'wood');assert.equal(floorKind(hillside,a+80,b,hillside.height(a+80,b)),'');}
});
test('Fires melt the snow, and a crust lies only on open, ungroomed snow',()=>{
  const c={rails:[],decor:{},height:()=>0,snow:(s,x)=>x>10?1:0,woods:(s,x)=>x>200?1:0}, kinds=(x,o)=>Array.from({length:300},(_,i)=>underfoot(c,i*3,x,0,o));
  assert.ok(underfoot(c,50,0,0,{fires:[{s:50,x:.5}]}).melt>.9);assert.equal(underfoot(c,50,0,0,{fires:[{s:50,x:8}]}).melt,0);
  const share=a=>a.filter(o=>o.crust).length/a.length, day=share(kinds(20)), night=share(kinds(20,{cold:true}));assert.ok(day>.05&&day<.5&&night>day,`${day} ${night}`);assert.equal(share(kinds(0)),0);assert.equal(share(kinds(220)),0);
});
test('The bottom of the hill sounds like a ski hill: people and a lift near it, none far off or indoors',()=>{
  assert.equal(at({v:0}).base,0);assert.equal(at({v:0},{base:.7}).base,.7);assert.equal(at({v:0},{base:.7,indoor:true}).base,0);
  const by=at({v:0},{lift:{near:.8,pan:-.4}});assert.ok(by.cable>.2&&by.wheels>.2&&by.cablePan===-.4);assert.equal(at({v:0}).cable,0);
  for(const k of ['air_pines','air_ridge','air_town','air_fire','air_skis','life_clack','life_buckle','life_bind','life_stop'])assert.ok(MAP[k],k);
  assert.ok(at({v:15,edge:.8}).rasp>at({v:15}).rasp*1.5);assert.ok(at({v:15,edge:.8},{snow:'powder'}).rasp<.15);assert.equal(at({v:15,surface:'air'}).rasp,0);
});
test('Ordinary snow hardly crackles while you ride',()=>{assert.ok(at({v:15}).grit<at({v:15},{snow:'ice'}).grit*.25);});
test('The sound file is served to players and kept for riding without signal',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');assert.ok(read('public/sw.js').includes("'/foley.mp3'"));assert.ok(read('src/worker.js').includes("'/foley.mp3': ["));assert.ok(read('wrangler.jsonc').includes('public/*.mp3'));
  assert.ok(readFileSync(new URL('../public/foley.mp3',import.meta.url)).length<850e3);
});
