import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,rideMove} from '../public/movelist.js';
import {RECOIL,unbend,swing,recoilPose,skiBend} from '../public/recoil.js';
const rider=(o={})=>({board:false,surface:'box',foot:false,rail:{w:.6},press:-1,sitBack:0,slim:0,stood:1,pair:0,decked:1,yaw:0,turn:0,v:5,...RECOIL,...o});
const run=(p,secs,each)=>{for(let i=0;i<secs*120;i++){unbend(p,1/120);each?.(p);}};
const flat=()=>({pitch:[0,0],crouch:.4,crossRail:0});
const drawn=p=>{const q=flat();recoilPose(p,q);return q;};
const watch=id=>{const m=MOVES.find(m=>m.id===id), act=m.act, rows=[];m.act=(p,c,t,mem)=>{act(p,c,t,mem);rows.push({s:p.surface,m:p.whipM,t:p.whipT,whip:p.whip,cling:p.cling});};try{rideMove(m);}finally{m.act=act;}return rows;};

test('a bend that lets go passes straight, swings the other way about eight times a second and is gone in under a second',()=>{
  const all=Array.from({length:120},(_,i)=>swing(i/120).bent);
  assert.equal(all[0],1);assert.ok(Math.min(...all)<-.55&&Math.min(...all)>-.85);
  let turns=0;for(let i=1;i<60;i++)if(all[i]*all[i-1]<0)turns++;assert.ok(turns>=7&&turns<=9,'crossings '+turns);
  assert.ok(Math.abs(all[96])<.02);
});
test('sliding off in a tail press, the tails stay bent until they are off the edge; a pop or a nose press lets go at once',()=>{
  const go=o=>{const p=rider(o);run(p,.1);assert.equal(p.whipM,0);p.surface='air';p.rail=null;let held=0;run(p,.5,p=>{if(!p.whipT)held++;});return {held:held/120,p};};
  const slid=go({slidOff:true}).held;assert.ok(slid>.08&&slid<.13,'held '+slid);
  assert.ok(go({slidOff:false}).held<.02);assert.ok(go({press:1,slidOff:true}).held<.02);
  assert.ok(go({v:1,slidOff:true}).held<=.24,'never hangs on for long');
});
test('it goes on from the bend you held, with no jump',()=>{
  const p=rider({slidOff:false});run(p,.1);assert.ok(Math.abs(p.whip+skiBend(-1,0))<1e-9);p.surface='air';p.rail=null;unbend(p,1e-6);
  const q=drawn(p);assert.ok(Math.abs(q.whip.curls[0]/1.07-skiBend(-1,0))<1e-4);assert.ok(Math.abs(q.whip.others[0]-.22*skiBend(-1,0))<1e-4);assert.ok(Math.abs(q.pitch[0])<1e-4);
});
test('a ski that hung loose has nothing to let go of',()=>{
  const p=rider({rail:{w:.08},slim:1,slidOff:false});run(p,.1);p.surface='air';p.rail=null;run(p,.06);const q=drawn(p);
  assert.ok(q.whip.curls[0]<-.1);assert.ok(Math.abs(q.whip.curls[1])<1e-9);
});
test('touching down stops it within a few hundredths, and standing there it is the press again',()=>{
  const p=rider({slidOff:false});run(p,.1);p.surface='air';p.rail=null;run(p,.1);p.surface='snow';p.press=0;run(p,.1);assert.ok(p.whipM<.07);run(p,.2);assert.equal(p.whipM,0);assert.ok(Math.abs(p.whip)<1e-9);
});
test('a gentle ride off a jump shivers nothing',()=>{const p=rider({surface:'snow',rail:null,press:.05});run(p,.1);p.surface='air';run(p,.1);assert.equal(p.whipM,0);});
for(const id of ['rail-tail-press','ledge-nose-press','log-tail-press','tube-nose-press','b-rail-nose-press','b-ledge-tail-press','b-blunt','nose-butter-flat','b-tail-butter-double'])test(id+' lets go off the end',()=>{
  const air=watch(id).filter(q=>q.s==='air'&&q.m===1);assert.ok(air.length>20,'air '+air.length);assert.ok(Math.max(...air.map(q=>q.t))>.12);
});
