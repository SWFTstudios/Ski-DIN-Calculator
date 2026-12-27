// Finding a move in the motion library: what you type, pick and sort gives the moves you mean.
import test from 'node:test';
import assert from 'node:assert/strict';
import {MOVES,GROUPS} from '../public/movelist.js';
import {EMPTY,KINDS,SORTS,find,fromQuery,kindOf,toQuery} from '../public/libfind.js';
const names=s=>find(MOVES,GROUPS,s).list.map(m=>m.name);
test('with nothing picked every move is there, in its section',()=>{
  const f=find(MOVES,GROUPS,EMPTY);assert.equal(f.list.length,MOVES.length);assert.equal(f.flat,false);assert.equal(f.all,MOVES.length);
  assert.equal(Object.values(f.counts).reduce((a,b)=>a+b),MOVES.length);
});
test('every move is found by its own name, near the top',()=>{for(const m of MOVES){const l=find(MOVES,GROUPS,{q:m.name}).list;assert.ok(l.slice(0,8).some(o=>o.name===m.name),`${m.name}: ${l.slice(0,3).map(o=>o.name)}`);}});
test('spelling the way people type still finds it',()=>{
  for(const [q,want] of [['5050',/^50-50/],['50 50',/^50-50/],['kfed',/K-Fed/i],['k fed',/K-Fed/i],['japn',/Japan/],['JAPAN tweaked',/^Japan, tweaked/],['screamin seaman',/Screamin/],['walkng',/Walking/]])assert.match(names({q})[0]||'nothing',want,q);
  assert.deepEqual(names({q:'zzzz'}),[]);assert.equal(names({q:'  -- '}).length,MOVES.length);
});
test('filters work together, and the counts say what each section would show',()=>{
  for(const [sport] of KINDS)for(const [type] of GROUPS){const f=find(MOVES,GROUPS,{sport,type});assert.ok(f.list.every(m=>m.group===type&&(!sport||kindOf(m)===sport)));assert.equal(f.list.length,f.counts[type]);}
  assert.ok(find(MOVES,GROUPS,{q:'360',sport:'board'}).list.every(m=>m.sport==='board'));
});
test('sorting',()=>{
  const az=names({sort:'az'});assert.ok(az.indexOf('Left 180')<az.indexOf('Left 1080'));assert.equal(names({sort:'za'})[0],az.at(-1));
  assert.equal(find(MOVES,GROUPS,{sort:'seen'},[MOVES[9].id,MOVES[3].id]).list[1],MOVES[3]);assert.equal(find(MOVES,GROUPS,{sort:'seen'}).list.length,MOVES.length);
});
test('the address remembers what you picked, and ignores nonsense',()=>{
  const s={q:'left & right',sport:'ski',type:'grabs',sort:'az'};assert.deepEqual(fromQuery(toQuery(s),GROUPS),s);assert.equal(toQuery(EMPTY),'');
  assert.deepEqual(fromQuery('?type=__proto__&sport=boat&sort=1',GROUPS),EMPTY);assert.equal(SORTS[0][0],'');
});
