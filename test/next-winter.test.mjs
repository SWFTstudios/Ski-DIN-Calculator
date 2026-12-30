import test from 'node:test';
import assert from 'node:assert/strict';
import {blank,career,CHAPTERS,departure,goalsOf,winter,nextWinterLines,winterLap} from '../public/story.js';
import {calls} from '../public/calls.js';
import {makeSocial,buddies} from '../public/social.js';

test('Next winter: every week, side trip and dialogue combination survives a reload',()=>{
  const counts=[0,0,0,0],scenes=new Set();
  for(let n=0;n<512;n++){
    const c=blank(),bits=['week1','week2','week3','walls','camera','board','jib','promise','swap'];
    bits.forEach((k,i)=>c.picks[k]=(n>>i)&1);
    const copy=career(JSON.parse(JSON.stringify(c))),w=winter(copy);
    const p=c.picks,films=p.week1+p.week2+p.week3;
    assert.equal(w.path,films>=2?(p.board&&(p.camera||p.week1)?2:3):(p.walls||p.week2?1:0));
    const out=nextWinterLines(copy,CHAPTERS.at(-1).outro.lines);
    assert.equal(out.filter(l=>l[1]===w.title).length,1);
    assert.equal(out.at(-1)[1],'Make your crew');
    counts[w.path]++;scenes.add(w.scene);
    const x={run:w.run,down:true,lap:{top:true,tricks:new Set(['A','B','C']),rails:3,pipe:3,grab:true,spin:true,falls:0}};
    assert.equal(winterLap(copy,x),false);
    copy.told['ender-end']=1;
    assert.equal(winterLap(copy,x),true);
    assert.equal(winterLap(copy,x),false);
  }
  assert.ok(counts.every(Boolean));assert.equal(scenes.size,8);
});
test('Leaving for Vermont locks earlier phone invitations per career',()=>{
  const c=blank(),phone=calls({got:[{id:'walls',paid:2},{id:'camera',paid:2}],rides:{jib:1}});
  assert.equal(departure(c,phone),false);
  for(const ch of CHAPTERS.slice(0,3))for(const g of goalsOf(ch))c.done[g.id]=1;
  assert.equal(departure(c,phone),true);assert.equal(c.picks.walls,1);assert.equal(c.picks.camera,0);
  assert.equal(c.picks.jib,1);assert.equal(departure(c,calls({rides:{camera:1}})),false);assert.equal(c.picks.camera,0);
});
test('Help travels once to a known buddy, including after a save reload, never in multiplayer',()=>{
  let t=1000;const bag=new Map(),store={getItem:k=>bag.get(k),setItem:(k,v)=>bag.set(k,v)};
  const load=()=>makeSocial({store,now:()=>t}),a='base#1',b=buddies(a)[0];
  let s=load();s.saw(b,'Lee');s.did(a,'help',{name:'Kit'});t+=95000;
  s=load();s.strangers(true);s.advance();assert.equal(s.network().length,0);
  s.strangers(false);s.advance();const l=s.network().find(n=>n.id===b);
  assert.equal(l.heard[0].from,a);assert.ok(l.gauge>0);
  s=load();s.advance();assert.equal(s.get(b).log.length,1);s.forget();assert.equal(s.network().length,0);
});