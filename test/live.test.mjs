import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {live,versions} from '../src/updates.js';
import {day,deck,fresh,history,KEY,lastSeen,makeLive,words} from '../public/live.js';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'), LIST=JSON.parse(src('public/updates.json')), shop=(o={})=>({o,getItem:k=>o[k]??null,setItem(k,v){o[k]=String(v);}}), esc=s=>String(s).replace(/</g,'&lt;');

test('The version going live has its own line in public/updates.json (node tools/update.mjs "Title" "What changed")',()=>{
  assert.equal(LIST[0].cache,src('public/sw.js').match(/'(laps-\d+)'/)[1],'the newest line and the cache name in public/sw.js belong together');
});
test('Every version is kept, newest first, with a title and a time',()=>{
  assert.ok(LIST.length>=257);
  LIST.forEach((e,i)=>{assert.ok(e.title?.trim(),i);assert.ok(Date.parse(e.at)>0,e.title);if(i)assert.ok(Date.parse(LIST[i-1].at)>=Date.parse(e.at),`${LIST[i-1].title} is listed above ${e.title}`);if(e.pic)assert.ok(existsSync(new URL('../public'+e.pic,import.meta.url)),e.pic);});
});
test('A version is numbered by its place, and one without a line still counts',()=>{
  const t=JSON.stringify([{at:'2026-01-02T10:00Z',cache:'laps-8',title:'B'},{at:'2026-01-01T10:00Z',title:'A'}]);
  assert.deepEqual(versions(t,"const C = 'laps-8'",'').map(e=>e.v),[2,1]);
  const odd=versions(t,"const C = 'laps-9'",'2026-01-03T00:00:00Z');assert.deepEqual(odd.map(e=>e.v),[2.1,2,1]);assert.equal(odd[0].at,'2026-01-03T00:00:00.000Z');
  assert.equal(versions(t,"'laps-8'",'2026-01-02T12:00:00Z')[0].at,'2026-01-02T12:00:00.000Z','the time it really went live');
  assert.equal(versions(t,"'laps-8'",'2026-03-02T12:00:00Z')[0].at,'2026-01-02T10:00Z','the same version put up again much later');
});
test('The server only sends what is newer',async()=>{
  const list=[{v:3},{v:2},{v:1}];
  assert.deepEqual(await live(list,'1').json(),{v:3,updates:[{v:3},{v:2}]});assert.deepEqual((await live(list,'3').json()).updates,[]);assert.deepEqual((await live(list,'x').json()).updates,[]);
  assert.equal(live(list,'1').headers.get('cache-control'),'no-store');
});
test('Somebody new has nothing to catch up on, somebody who played before sees the newest once',()=>{
  const a=shop(), b=shop();assert.equal(lastSeen(a,9,true),9);assert.equal(lastSeen(b,9,false),8);assert.equal(b.o[KEY],'8');
  assert.equal(lastSeen({getItem(){throw Error('private window');}},9,false),9);
  assert.deepEqual(fresh([{v:9},{v:8},{v:7}],7).map(e=>e.v),[9,8]);
});
test('A new version is told once, after it was there twice, and no signal is no problem',async()=>{
  let answer={v:2,updates:[]}, told=0, later=[], t=0;const store=shop({[KEY]:'2'});
  const L=makeLive({list:[{v:2},{v:1}],store,isNew:false,ask:async v=>{assert.equal(v,2);if(answer===null)throw Error('offline');return answer;},told:()=>told++,wait:f=>later.push(f),clock:()=>t});
  await L.look();assert.equal(told,0);answer=null;await L.look();assert.ok(!L.waiting);
  answer={v:3,updates:[{v:3}]};await L.look();assert.equal(told,0);assert.equal(later.length,1);await later.pop()();assert.equal(told,1);assert.ok(L.waiting);assert.deepEqual(L.fresh,[{v:3}]);assert.deepEqual(L.all.map(e=>e.v),[3,2,1]);
  await L.look();assert.equal(told,1);assert.equal(later.length,0);
  L.saw();assert.deepEqual(L.fresh,[]);assert.ok(L.waiting,'still to be loaded');assert.equal(store.o[KEY],'3');
  answer={v:2,updates:[]};await L.look(60000);assert.ok(L.waiting);
});
test('Slides and list show the number and the time, and nobody can write markup into them',()=>{
  const now=new Date(2026,11,29,15), at=new Date(2026,11,29,14,5).toISOString(), list=[{v:3,at,title:'<img src=x>',line:'x',fr:['Titre']},{v:2,at:new Date(2026,11,28,9).toISOString(),title:'Two'}];
  const d=deck(list,{esc,lang:'en',waiting:true});assert.match(d,/Version 3/);assert.match(d,/Later/);assert.ok(!d.includes('<img src=x>'));assert.ok(!deck(list,{esc,lang:'en'}).includes('Updating'));
  assert.equal(day(at,'en',now),'Today');assert.equal(day(list[1].at,'fr',now),'Hier');assert.deepEqual(words(list[0],'fr'),{title:'Titre',line:'',own:true});assert.equal(words(list[1],'fr').title,'Two');
  const h=history(list,{esc,lang:'en',now});assert.equal(h.match(/<details/g).length,2);assert.equal(h.match(/ open>/g).length,1);assert.match(h,/1 update</);
});
