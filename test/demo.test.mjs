import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import DEMO from '../public/demo.js';
import {BEATS,due} from '../public/calls.js';
import * as STORY from '../public/story.js';
const {TASKS,look,next,clean}=DEMO, esc=s=>s, hub=readFileSync(new URL('../public/hub.js',import.meta.url),'utf8');
const x=o=>({act:false,feat:null,eye:false,night:false,watched:false,sport:'ski',look:'a',talk:false,...o});
test('Each thing to try counts once, and changing your look or sport counts from what you came with',()=>{
  const d=clean(null);assert.deepEqual(look(d,x()),[]);assert.equal(next(d).id,'act');
  assert.deepEqual(look(d,x({feat:{kind:'air'}})),[]);
  for(const [id,o] of Object.entries({rail:{feat:{kind:'rail'}},eye:{eye:true},night:{night:true},watch:{watched:true},look:{look:'b'},sport:{sport:'board'},talk:{talk:true},act:{act:true}})){
    assert.deepEqual(look(d,x(o)).map(t=>t.id),[id]);assert.deepEqual(look(d,x(o)),[],id+' only once');}
  assert.equal(next(d),null);assert.deepEqual(clean(JSON.parse(JSON.stringify(d))),d);
});
test('Every page the demo leads to is in the menu and open in the demo',()=>{
  const menu=hub.slice(hub.indexOf('const MENU={'),hub.indexOf('function dropIn('));
  for(const t of TASKS)if(t.page)assert.ok(DEMO.page(t.page),t.id);
  for(const k of DEMO.PAGES)assert.match(menu,new RegExp(`^  ${k}:`,'m'),k);
  for(const k of ['mountain','online','contests','worlds','gallery','party'])assert.equal(DEMO.page(k),false,k);
  assert.ok(DEMO.page('privacy'),'saying no to counting works in the demo too');
});
test('The page about the full game offers to get it, or to play it for whoever may',()=>{
  assert.match(DEMO.fullHtml(false,esc),/data-game/);assert.doesNotMatch(DEMO.fullHtml(false,esc),/href="\/play/);
  assert.match(DEMO.fullHtml(true,esc),/href="\/play#ride"/);assert.doesNotMatch(DEMO.fullHtml(true,esc),/data-game/);
});
test('It is on for whoever may not play everything, and off for everybody else away from /demo',()=>{
  assert.equal(DEMO.on,false);DEMO.full=()=>false;assert.equal(DEMO.on,true);DEMO.full=()=>true;assert.equal(DEMO.on,false);
});
test('In the demo the story ends after act one, and the full game carries on from there',()=>{
  const c=STORY.blank();STORY.onlyAct(()=>true);
  try{
    assert.equal(STORY.stepOf(c).chapter.id,'shot');for(const g of STORY.goalsOf(STORY.OPENER))c.done[g.id]=1;c.told.fall=1;
    assert.equal(STORY.stepOf(c),null);assert.equal(STORY.departure(c,{rides:{}}),false,'nothing about later acts is settled');assert.equal(c.picks.departed,undefined);
    assert.equal(STORY.stepOf({...STORY.blank(),past:1}),null);
  }finally{STORY.onlyAct(()=>false);}
  assert.equal(STORY.stepOf(c).chapter.id,'local');
});
test('Nobody asks you to meet on a hill that is not in the demo',()=>{
  const src=readFileSync(new URL('../public/callsui.js',import.meta.url),'utf8');assert.equal((src.match(/due\(c/g)||[]).length,(src.match(/app\.hill\)/g)||[]).length);
  assert.ok(BEATS.some(b=>b.meet&&!DEMO.hill(b.meet.run))&&BEATS.some(b=>b.meet&&DEMO.hill(b.meet.run)));assert.equal(due.length>=2,true);
});
