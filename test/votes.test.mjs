import test from 'node:test'; import assert from 'node:assert/strict';
import votes from '../public/votes.js'; import * as V from '../src/vote.js'; import menus from '../public/seatmenu.js'; import {beside} from '../public/split.js';
const {VOTES}=votes, {makeSeatMenu}=menus;globalThis.VOTES=VOTES;

test('everyone, more than half, or the host alone: the game and the server count the same way',()=>{
  assert.deepEqual(Object.keys(VOTES.RULES),V.RULES);assert.equal(VOTES.TIME*1000,V.TIME);
  for(const rule of V.RULES)for(let n=1;n<=8;n++)for(let yes=0;yes<=n;yes++)for(let no=0;yes+no<=n;no++)for(const late of [false,true])
    assert.equal(VOTES.decide(rule,n,yes,no,late),V.decide(rule,n,yes,no,late));
  const d=V.decide;
  assert.equal(d('all',3,2,0),null);assert.equal(d('all',3,3,0),true);assert.equal(d('all',3,1,1),false);assert.equal(d('all',3,2,0,true),false,'no answer is not a yes');
  assert.equal(d('most',4,2,0),null);assert.equal(d('most',4,3,0),true);assert.equal(d('most',4,2,2),false,'half is not more than half');assert.equal(d('most',3,1,0,true),false);
  assert.equal(d('host',4,1,3),true);assert.equal(d('all',1,1,0),true,'alone there is nobody to ask');
});
test('whoever started leads, and while they are away the one who came next',()=>{
  assert.equal(V.leader([{n:2},{n:5,host:true}]),5);assert.equal(V.leader([{n:2,with:5},{n:5}]),5,'not a second player on somebody’s screen');assert.equal(V.leader([]),0);
});

function rig(more={}){
  const log=[],q={name:'Ana',kind:'pad',view:'mid',pref:null,act:{centre:()=>log.push('centre')}}, o={host:()=>true,held:()=>false,asked:()=>null,resume:()=>log.push('resume'),pause:()=>log.push('pause'),
    views:{mid:'Mid',near:'Near'},view:(q,v)=>{q.view=v;},changed:(q,k)=>log.push(k),steering:()=>'normal',layouts:()=>({list:{a:'A',b:'B'},now:'a'}),buzz:()=>'mid',label:()=>'Controller',calibrate:(q,on)=>log.push('cal'+on),calText:()=>'',
    top:()=>log.push('top'),others:()=>[{name:'Ben'}],join:(q,p)=>log.push('join '+p.name),spots:()=>Array.from({length:20},(_,i)=>({name:'T'+i,lift:i<3})),to:(q,s)=>log.push('to '+s.name),
    rule:()=>'all',setRule:r=>log.push('rule '+r),places:()=>[{id:'x',name:'X',runs:[['x','X']]},{id:'c',name:'C',runs:[['c1','C one'],['c2','C two']]}],propose:r=>log.push('ask '+r),opened(){},closed(){},draw(){},...more}, M=makeSeatMenu(o);
  q.pref=M.fresh();const at=label=>{const i=M.sheet(q).rows.findIndex(r=>r.label===label);assert.ok(i>=0,label+' in '+M.sheet(q).rows.map(r=>r.label));M.pick(q,i);};
  return {q,M,log,at};
}
test('each player’s menu changes only their own camera and controls',()=>{
  const {q,M,log,at}=rig();M.open(q);at('Camera');at('View');assert.equal(q.view,'near');at('Looking around');assert.equal(q.pref.look,'quick');at('Camera shake');assert.equal(q.pref.calm,true);
  at('Back');at('Controls');const s=M.sheet(q),i=s.rows.findIndex(r=>r.label==='Steering');M.turn(q,-1,i);assert.equal(q.pref.steer,'soft');at('Back');at('Ride on');assert.equal(q.menu,null);assert.deepEqual(log.filter(l=>/pause|ask/.test(l)),[]);
});
test('only the host finds the moves for everybody, and long lists come a few at a time',()=>{
  const g=rig({host:()=>false});g.M.open(g.q);assert.ok(!g.M.sheet(g.q).rows.some(r=>/everyone/i.test(r.label)));
  g.at('Go somewhere');g.at('Top of a trail');assert.equal(g.M.sheet(g.q).rows.length,10);g.at('More');g.at('More');g.at('T19');assert.deepEqual(g.log,['to T19']);
  const h=rig();h.M.open(h.q);h.at('Move everyone');h.at('How we decide');h.at('C');h.at('C two');assert.deepEqual(h.log,['rule most','ask c2']);assert.equal(h.q.menu,null);
});
test('when the host pauses for everyone, the others can still set their camera but not ride on',()=>{
  const g=rig({host:()=>false,held:()=>true});g.M.open(g.q);const r=g.M.sheet(g.q).rows.map(r=>r.label);assert.ok(!r.includes('Ride on')&&!r.includes('Go somewhere')&&r.includes('Camera')&&r.includes('Controls'));
});
test('joining a friend puts you next to them, not in them',()=>{
  for(const base of [0,1,Math.PI/2]){const a=beside({s:100,x:5,base},1.7);assert.ok(Math.abs(Math.hypot(a.s-100,a.x-5)-1.7)<1e-9);}
});
