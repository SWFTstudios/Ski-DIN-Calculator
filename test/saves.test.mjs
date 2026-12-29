import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const need=createRequire(import.meta.url), K=need('../public/saves.js'), SYNC=need('../public/sync.js');
const disk=(most=1e9)=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem(k,v){v=String(v);let n=v.length;for(const [a,b] of m)if(a!==k)n+=b.length;if(n>most)throw Error('full');m.set(k,v);},removeItem:k=>m.delete(k)};};
const you=(o={})=>({name:'Sam',status:{pop:2},sound:'loud',sport:'ski',goofy:true,story:{ski:{done:{hop:1}}},clock:900,run:'laps',kit:'night',wear:{cut:'puffy'},...o});
const put=(d,me,cash)=>{d.setItem('laps-v1',JSON.stringify(me));d.setItem('steez-wallet',JSON.stringify({cash,own:[]}));};
const now=d=>[JSON.parse(d.getItem('laps-v1')),JSON.parse(d.getItem('steez-wallet'))];

test('Going back puts your progress back and leaves you and your settings alone',()=>{
  const d=disk();put(d,you(),12);d.setItem('steez-friends','{"Ola":{}}');const s=K.take(d,you(),{name:'Hill'});assert.equal(K.keep(d,s),'');
  put(d,you({sound:'off',status:{pop:2,safety:2},story:{ski:{done:{hop:1,lap:1}}},calls:{got:['hi']},clock:5000,run:'copper',wear:{cut:'vest',ride:'mine'}}),300);d.removeItem('steez-friends');d.setItem('steez-people','{}');
  assert.ok(K.back(d,s.id));put(d,you({clock:9999}),999); // the old page still writes on its way out
  put(d,you({sound:'off',status:{pop:2,safety:2},calls:{got:['hi']},wear:{ride:'mine'}}),999);
  assert.deepEqual(K.start(d),{name:'Hill',fresh:false});const [p,w]=now(d);
  assert.deepEqual(p.story,{ski:{done:{hop:1}}});assert.equal(p.calls,undefined);assert.equal(p.clock,900);assert.equal(w.cash,12);
  assert.equal(p.sound,'off');assert.equal(p.status.safety,2);assert.deepEqual(p.wear,{cut:'puffy',ride:'mine'});
  assert.equal(d.getItem('steez-friends'),'{"Ola":{}}');assert.equal(d.getItem('steez-people'),null);assert.equal(K.start(d),null,'only once');
});
test('A new game starts from nothing, in your own clothes but not in what you bought',()=>{
  const d=disk(), me=you({calls:{model:'flip'},crew:{met:1},cell:{on:true},favors:{},patrol:{fine:5},wear:{cut:'puffy',gtop:'gold'}});put(d,me,80);
  K.fresh(d,me);assert.equal(K.start(d).fresh,true);const p=JSON.parse(d.getItem('laps-v1'));
  for(const k of ['story','calls','crew','cell','favors','patrol','clock'])assert.equal(p[k],undefined,k);
  for(const k of K.KEYS)assert.equal(d.getItem(k),null,k);assert.deepEqual(p.wear,{cut:'puffy'});assert.equal(p.name,'Sam');assert.equal(p.goofy,true);
});
test('Riding as one of the crew, you still come back as yourself',()=>{
  const d=disk();put(d,you({as:'pip',asFor:'ride',goofy:false,self:{sport:'board',goofy:true,wear:{}}}),1);const s=K.take(d,you());K.keep(d,s);K.back(d,s.id);K.start(d);
  const p=JSON.parse(d.getItem('laps-v1'));assert.equal(p.as,undefined);assert.equal(p.self,undefined);assert.equal(p.goofy,true);assert.equal(p.sport,'ski');
});
test('The game’s own saves make room for each other and never for yours',()=>{
  const d=disk();let at=1;const add=kind=>K.keep(d,K.take(d,you(),{kind,at:at++}));
  add('mine');for(let i=0;i<9;i++)add('auto');for(let i=0;i<5;i++)add('aside');
  const n=k=>K.list(d).filter(s=>s.kind===k).length;assert.deepEqual([n('mine'),n('auto'),n('aside')],[1,K.AUTOS,K.ASIDE]);assert.equal(K.list(d).find(s=>s.kind==='auto').at,10);
  while(n('mine')<K.MOST)add('mine');assert.equal(add('mine'),'full');assert.equal(n('mine'),K.MOST);
});
test('With no room left, older auto saves go first, and a failed save loses nothing',()=>{
  const d=disk(2600);let at=1;const big=kind=>K.keep(d,K.take(d,you({calls:'x'.repeat(500)}),{kind,at:at++}));
  assert.equal(big('auto'),'');assert.equal(big('auto'),'');assert.equal(big('mine'),'');assert.equal(big('mine'),'');
  while(!big('mine'));const was=K.list(d).length;assert.equal(big('mine'),'room');assert.equal(K.list(d).length,was);assert.ok(!K.list(d).some(s=>s.kind==='auto'));
});
test('An account takes over the game you went back to',()=>{
  const newer={p:you({story:{ski:{done:{hop:1,lap:1}}},calls:{got:[1]}}),g:{}}, old={p:you(),g:{}};
  assert.deepEqual(SYNC.merge(newer,old,newer),old);
});
test('Damaged saves are left out',()=>{const d=disk();d.setItem(K.LIST,'[1,{"id":"a"}]');assert.deepEqual(K.list(d),[]);d.setItem(K.NEXT,'{"p":1}');assert.equal(K.start(d),null);assert.equal(d.getItem(K.NEXT),null);});
test('booters you dug come back with a save, and are gone in a new game',()=>{
  const d=disk(), dug='{"copproam":[{"id":"abcdef12","k":"booter","s":900,"x":-40,"way":0.2,"n":7}]}';put(d,you(),12);d.setItem('steez-dug',dug);
  const s=K.take(d,you(),{});K.keep(d,s);d.setItem('steez-dug','{}');K.back(d,s.id);K.start(d);assert.equal(d.getItem('steez-dug'),dug);K.fresh(d,you());K.start(d);assert.equal(d.getItem('steez-dug'),null);
});
