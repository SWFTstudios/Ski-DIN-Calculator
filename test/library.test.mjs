// Every clip in the motion library is ridden by the game's own code, so a change to the ride that breaks a move shows up here.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,GROUPS,moveById,rideMove} from '../public/movelist.js';
test('every move has its own id, a name, a group and a note',()=>{
  assert.equal(new Set(MOVES.map(m=>m.id)).size,MOVES.length);
  const groups=new Set(GROUPS.map(g=>g[0]));
  for(const m of MOVES){assert.ok(m.name&&m.note&&groups.has(m.group)&&/^(ski|board)$/.test(m.sport),m.id);assert.equal(moveById(m.id),m);}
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
