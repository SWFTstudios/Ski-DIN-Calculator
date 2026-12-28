import test from 'node:test';
import assert from 'node:assert/strict';
import {PIECES,STARTERS,HILLS,item,clash,encode,decode,pieceOf} from '../public/parks.js';
import {STYLES,QUESTIONS,WINTERS,cost,budget,afford,check,mend,plan,suggest,DROP} from '../public/parkcrew.js';
import {makeAsk} from '../public/ask.js';
import {UNFINISHED,STEPS} from '../public/firstpark.js';
const must=p=>check(p).filter(b=>b.must), whos=['new','all','pro'], feels=['jumps','jibs','flow','all'];
test('Whatever you ask for, the crew lays out a park that is safe to open and fits the snow and the hours',()=>{
  for(const who of whos)for(const feel of feels)for(const winter of ['early','mid']){
    const park=plan({style:'real',who,feel,winter},7), name=`${who} ${feel} ${winter}`;
    assert.ok(park.items.length>=5,`${name}: ${park.items.length} pieces`);assert.ok(decode(encode(park)),name);assert.deepEqual(must(park),[],name);
    const {left}=budget(park,'real',winter);assert.ok(left.snow>=0&&left.hours>=0,name);
    if(who==='new')assert.ok(!park.items.some(o=>pieceOf(o).group==='Jumps'&&o.size>1),'first-timers get small jumps');
  }
  assert.equal(plan({help:'none'}).items.length,0);
  const half=plan({help:'half'},3);assert.ok(half.items.length&&half.items.every(o=>o.s<HILLS[half.hill].finish*.6));
  assert.deepEqual(plan({},5),plan({},5));assert.notDeepEqual(plan({},5),plan({},6));
});
test('Snow and hours grow with the piece, and run out only where the style says so',()=>{
  for(const p of PIECES.filter(p=>!p.kinds))for(let z=1;z<p.sizes.length;z++)assert.ok(cost(item(p.id,0,0,z)).snow>=cost(item(p.id,0,0,z-1)).snow,p.name);
  const park={hill:'a',items:[]}, big=item('a',200,0,4);
  assert.match(afford(park,'real','mid',big),/^Not enough snow/);assert.equal(afford(park,'mix','mid',big),'');assert.equal(afford(park,'free','early',big),'');
  assert.ok(budget(park,'real','deep').most.snow>budget(park,'real','early').most.snow);assert.ok(STYLES.real&&WINTERS.mid);
});
test('The crew sees what is wrong, and mending it leaves nothing worse',()=>{
  const short={hill:'a',items:[item('a',120,0,3),item('i',320,0)]}, [bad]=must(short);assert.equal(bad.kind,'short');
  const q=mend(short,bad);assert.ok(q);const next={...short,items:[q,short.items[1]]};assert.equal(clash(next,q),'');assert.deepEqual(must(next),[]);
  assert.equal(must({hill:'c',items:[item('a',700,0,1)]})[0].kind,'long');
  assert.ok(check({hill:'b',items:[item('i',200,0),item('d',222,0)]}).some(b=>b.kind==='close'));
  assert.ok(check({hill:'b',items:[item('a',200,0,2),item('d',225,7)]}).some(b=>b.kind==='beside'));
  assert.ok(DROP>0);
});
test('What the crew would add fits and causes no trouble',()=>{
  const park=structuredClone(STARTERS[1].park), was=check(park).length, o=suggest(park,300,'real','mid');assert.ok(o);assert.equal(clash(park,o),'');park.items.push(o);assert.ok(check(park).length<=was);
});
test('The questions lead to a park, with a way back and a surprise',()=>{
  let got=null, left=false;const ask=makeAsk({questions:QUESTIONS,done:a=>got=a,quit:()=>left=true,roll:()=>.5}), press=v=>ask.press({dataset:{ask:v}}), go=v=>ask.press({dataset:{askDo:v}});
  press('free');press('new');assert.equal(ask.answers.who,'new');go('back');assert.equal(ask.answers.who,undefined);press('nonsense');assert.equal(ask.answers.who,undefined);
  press('pro');press('jibs');assert.match(ask.html,/set up/,'no snow question when anything goes');press('full');assert.deepEqual(got,{style:'free',who:'pro',feel:'jibs',help:'full'});
  const two=makeAsk({questions:QUESTIONS,done:a=>got=a,quit:()=>left=true});two.press({dataset:{ask:'real'}});two.press({dataset:{askDo:'rest'}});assert.ok(got.who&&got.winter&&got.help);
  makeAsk({questions:QUESTIONS,done(){},quit:()=>left=true}).press({dataset:{askDo:'back'}});assert.ok(left);
});
test('The first lesson can be finished: every step waits, then moves on once you have done it',()=>{
  const park=structuredClone(UNFINISHED);assert.ok(decode(encode(park)));assert.deepEqual(must(park).map(b=>b.kind),['short'],'one thing is wrong with it');
  const h={park,picked:null,root:{querySelector:()=>null},go(){},look(){},pick(o){h.picked=o;},tell:o=>({says:must(park).some(b=>b.o===o)?'short':'good'})};
  const rail=park.items.find(o=>o.id==='g'), jump=park.items.find(o=>o.id==='a'&&o.size===4), box=item('i',246,0);
  const act=[null,()=>h.pick(rail),()=>{park.items.splice(park.items.indexOf(rail),1);h.picked=null;},()=>{park.items.push(box);h.picked=box;},()=>{box.x+=2;},()=>h.pick(jump),()=>{jump.size--;},()=>{park.items.push(item('d',270,-6),item('n',270,6));},null];
  assert.equal(act.length,STEPS.length);
  STEPS.forEach((s,i)=>{const was=s.begin?.(h);if(!act[i])return assert.ok(!s.done);assert.ok(!s.done(h,was),`${s.say} waits`);act[i]();assert.ok(s.done(h,was),`${s.say} moves on`);});
  assert.deepEqual(must(park),[]);assert.ok(park.items.every(o=>!clash(park,o)));
});
