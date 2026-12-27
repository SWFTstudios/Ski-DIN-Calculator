/* The crew for whole mountains (realmcrew.js) and the first lesson of the mountain builder (firstworld.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import {STYLES,QUESTIONS,allowed,budget,afford,check,cures,plan,suggest,spot,daysOf} from '../public/realmcrew.js';
import {STYLES as PARK,QUESTIONS as ASKED} from '../public/parkcrew.js';
import {bare,item,encode,decode,nearest,routeX,clash,pieceOf,rideable,moveWay} from '../public/realm.js';
import {check as ride} from '../public/realmfit.js';
import {STEPS,UNFINISHED,WAY} from '../public/firstworld.js';
const every=q=>QUESTIONS.find(o=>o.id===q).from.map(f=>f[0]);
test('Both builders offer the same three styles, by the same names',()=>{
  assert.deepEqual(Object.keys(STYLES),Object.keys(PARK));for(const k of Object.keys(STYLES))assert.equal(STYLES[k].name,PARK[k].name);
  assert.equal(QUESTIONS[0].ask,ASKED[0].ask);
});
test('Every answer gives a mountain that can be built and sent, within its limits',()=>{
  let n=0;for(const style of every('style'))for(const size of every('size'))for(const who of every('who'))for(const feel of every('feel'))for(const help of every('help')){
    const w=plan({style,size,who,feel,look:String(n%6),help},++n), run=encode(w), name=[style,size,who,feel,help].join();assert.ok(decode(run),name);assert.equal(encode(decode(run)),run);
    for(const o of w.items){assert.equal(clash(w,o),'',name);assert.ok(allowed(style,o.id),name);}assert.ok(budget(w,style).left>=0,name);assert.equal(w.items.some(rideable),help!=='none',name);
    assert.ok(w.routes.some(r=>r.level<2),name+': an easier way down');if(style==='real')assert.ok(w.theme<2);
  }
});
test('The test rider gets down what the crew lays out',async()=>{
  for(const [i,a] of [{style:'real',size:'small',who:'new',feel:'jumps'},{style:'mix',size:'mid',who:'all',feel:'all',look:'2'},{style:'free',size:'big',who:'pro',feel:'jibs',look:'5'}].entries()){
    const w=plan(a,i+4), t=await ride(encode(w));assert.deepEqual(Object.entries(t).filter(([,v])=>v.says!=='good'),[]);assert.deepEqual(check(w,t,a.style).filter(b=>b.must),[]);}
});
test('A real crew runs out of days and has no cannons',()=>{
  const w=bare(0,3), put=(id,s,z)=>nearest(w,item(id,s,Math.round(routeX(w,1,s)),z));assert.match(afford(w,'real',put('q',1000,0)),/real crew/);assert.equal(afford(w,'mix',put('q',1000,0)),'');
  assert.equal(budget(w,'mix').left,Infinity);let n=0;while(!afford(w,'real',item('A',1000,500,2))&&n++<20)w.items.push(item('A',700+n*20,500,2));assert.ok(n>1&&n<20);assert.match(afford(w,'real',item('A',1000,500,2)),/days left/);
  assert.equal(afford(w,'real',item('A',1000,500,1),w.items[0]),'','a smaller one always fits in its place');
});
test('The crew says what is wrong, and its first answer mends it',()=>{
  const w=bare(0,4);w.items.push(item('q',1000,Math.round(routeX(w,0,1000)),0));let f=check(w,{},'real');assert.equal(f[0].kind,'toy');assert.equal(cures(w,f[0],'real')[0].items.length,0);
  assert.ok(f.some(b=>b.kind==='empty'));const e=f.find(b=>b.kind==='empty'), more=cures(w,e,'real')[0];assert.ok(!check(more,{},'real').some(b=>b.kind==='empty'&&b.r===e.r));
  const o=nearest(w,item('a',w.drops[1].s,Math.round(routeX(w,1,w.drops[1].s)),3));w.items=[o];f=check(w,{[spot(o)]:{says:'hard',speed:20}},'mix');assert.equal(f[0].kind,'hard');
  for(const c of cures(w,f[0],'mix')){assert.equal(c.items.length,1);assert.notEqual(spot(c.items[0]),spot(o));assert.equal(clash(c,c.items[0]),'');}
  assert.deepEqual(check(plan({help:'full'},3),{},'mix').filter(b=>b.must),[]);
});
test('Asking for one more piece always gives something that fits, until the mountain is full',()=>{
  const w=bare(0,5);let n=0;for(let o;(o=suggest(w,1500,'real'))&&n<200;n++){assert.equal(clash(w,o),'');assert.ok(allowed('real',o.id));w.items.push(o);}assert.ok(n>8&&n<200);assert.ok(daysOf(w.items[0])>0);
});
test('The first lesson can be finished, one step after the other',async()=>{
  const h={world:decode(encode(UNFINISHED)),picked:null,tab:'Jumps',look(){}};assert.ok(h.world);for(const o of h.world.items)assert.equal(clash(h.world,o),'',o.id);
  const add=(id,s)=>{const w=h.world, o=nearest(w,item(id,s,Math.round(routeX(w,WAY,s))));assert.ok(o);w.items.push(o);}, skull=()=>h.world.items.find(o=>o.id==='H');
  const act=[null,()=>{h.picked={kind:'item',o:skull()};},()=>{h.world.items=h.world.items.filter(o=>o.id!=='H');h.picked=null;},()=>add('a',1210),()=>add('d',1210),()=>{h.world=moveWay(h.world,WAY,1,600).world;},()=>h.world.items.push(item('A',1500,-600,1)),null];
  assert.equal(act.length,STEPS.length);for(const [i,s] of STEPS.entries()){const was=s.begin?.(h);if(s.done)assert.ok(!s.done(h,was),'not done yet: '+s.say);act[i]?.();if(s.done)assert.ok(s.done(h,was),s.say);if(typeof s.glow==='function')assert.equal(typeof s.glow(h),'string');}
  assert.ok(h.world.items.every(o=>pieceOf(o)));const t=await ride(encode(h.world));assert.deepEqual(Object.values(t).filter(v=>v.says!=='good'),[]);
});
