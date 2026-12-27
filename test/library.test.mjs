// Every clip in the motion library is ridden by the game's own code, so a change to the ride that breaks a move shows up here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,GROUPS,moveById,rideMove,realOf} from '../public/movelist.js';
test('every move has its own id, a name, a group and a note',()=>{
  assert.equal(new Set(MOVES.map(m=>m.id)).size,MOVES.length);
  const groups=new Set(GROUPS.map(g=>g[0]));
  for(const m of MOVES){assert.ok(m.name&&m.note&&groups.has(m.group)&&/^(ski|board)$/.test(m.sport),m.id);assert.equal(moveById(m.id),m);}
});
test('every grab links to a film of a real rider doing it',()=>{
  for(const m of MOVES.filter(m=>/^(b-)?grab-/.test(m.id))){const real=realOf(m.id);assert.ok(real,m.id+' has no film');assert.match(real.url,/^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}&t=\d+s?$/,m.id);assert.ok(real.by,m.id);}
});
test('the rider does every move, says the trick it is named for, and only falls when the move is a fall',()=>{
  const wrong=[];
  for(const m of MOVES){const r=rideMove(m), said=r.said.join(' | ');
    if(!(r.length>.5&&r.length<20))wrong.push(m.id+' lasts '+r.length);
    if(m.says&&!m.says.test(said))wrong.push(m.id+' said '+said);
    const {cols,data}=r.tape, k=cols.indexOf('tumble'), down=!!r.falls||k>=0&&data.some((v,i)=>i%cols.length===k&&v>0);
    if(down!==/fall-/.test(m.id))wrong.push(m.id+(down?' fell':' did not fall'));}
  assert.deepEqual(wrong,[]);
});
test('a move rides the same way every time, so the clip and the big view match',()=>{
  const m=moveById('spin-720'), a=rideMove(m), b=rideMove(m);assert.equal(a.length,b.length);assert.deepEqual(Array.from(a.tape.data),Array.from(b.tape.data));
});
test('on foot, the clips show what they are named for',()=>{
  const most=(id,k)=>{const {cols,data}=rideMove(moveById(id)).tape, i=cols.indexOf(k);return i<0?0:data.reduce((v,x,n)=>n%cols.length===i?Math.max(v,Math.abs(x)):v,0);};
  for(const id of ['stairs-down','stairs-up','stairs-down-run','stairs-up-run','carry-stairs'])assert.ok(most(id,'stepping')>.9,id);
  assert.ok(most('wall-drop','fly')>.35&&most('wall-drop','soak')>.6);assert.ok(most('leap','fly')>.3);
});
test('between two moments of a take, a move over a rail is never half of one',async()=>{
  const {makePlayer}=await import('../public/replay.js'),{animateRide,spawn}=await import('../public/freeride.js'),{makeRider}=await import('../public/rider.js');
  for(const id of ['vault','climb-up']){
    const {tape,course,length}=rideMove(moveById(id)),p=spawn(course,0,0),r=makeRider({sport:'ski'}),play=makePlayer(tape);
    for(let t=0;t<length;t+=.0071){play(p,t,course);assert.ok(Number.isInteger(p.act),`${id} ${p.act} at ${t}`);if(p.actT>.98||p.actT<.02){animateRide(p,r,course);assert.ok(r.bones15().flat().every(Number.isFinite),`${id} at ${t}`);}}
  }
});
