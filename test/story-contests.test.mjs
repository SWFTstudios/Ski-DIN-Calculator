import test from 'node:test';
import assert from 'node:assert/strict';
import {makeContests} from '../public/contestui.js';
import {makeStoryScreen} from '../public/storyui.js';
import {blank,stepOf} from '../public/story.js';
import {prize} from '../public/contest.js';
import {RUNS} from '../public/course.js';

test('Bib on reads old finishes and pays each ranked rematch once',async()=>{
  const c=blank(), saved={ski:c}, screen={}, results={contains:()=>false};
  while(stepOf(c).left[0].id!=='first')c.done[stepOf(c).left[0].id]=1;
  c.told.bib=1;
  let record=JSON.stringify({best:{steezslope:{best:84.8,won:{easy:1,hard:5}}}}), saves=0, match;
  globalThis.localStorage={getItem:k=>k==='steez-contests'?record:null,setItem:(k,v)=>{if(k==='steez-contests')record=v;}};
  globalThis.FLAGS={attr:()=>''};
  globalThis.document={body:{classList:{add(){}}},getElementById:()=>screen};
  let rank=1;
  const payments=[], world={currentRun:()=>'laps',people:()=>[],rivals(){},contest(opts){
    if(!opts)return match;
    const row=(name,score,you=false)=>({name,best:score,you,runs:[{score,words:''}],counts:[0]});
    const rows=[row('You',84.8,true),row('Juno',57.8),row('Cade',50.3)];
    const me=rows.shift();
    rows.push(row('Dez',48.2));
    rows.splice(rank-1,0,me);
    return match={...opts,rivals:[],me,over:true,settled:true,last:true,run:2,table:()=>rows};
  }};
  const app={world:()=>world,esc:x=>x,name:()=>'You',runs:()=>RUNS,run:()=>true,no:()=>'',ride(){},take(){},outfit:{on(){}},
    pay:n=>payments.push(n),ranked:()=>story.refresh(),sport:()=>'ski',saved:()=>saved,save:()=>saves++,
    outside:()=>({contests:contests.places()})};
  const contests=makeContests(app), story=makeStoryScreen(app);
  assert.match(story.menu.html(),/6 of 6[\s\S]*?<h3>Take your bib to the pipe/);
  story.menu.html();
  assert.equal(saves,1);
  assert.deepEqual(payments,[]);
  for(const event of ['steezslope','steezpipe']){
    assert.equal(await contests.start(event,'easy'),'');
    contests.finish(results);
    contests.finish(results);
    assert.match(results.innerHTML,/\$2,500/);
  }
  assert.deepEqual(payments,[2500,2500]);
  assert.equal(stepOf(saved.ski).chapter.id,'tour');
  assert.equal(saves,2);
  for(rank of [2,3,4]){
    await contests.start('steezslope','easy');
    contests.finish(results);
  }
  assert.deepEqual(payments,[2500,2500,1500,750]);
  assert.equal(contests.places().steezslope,1);
  assert.deepEqual([1,2,3,4].map(n=>prize('easy',n)),[2500,1500,750,0]);
});
