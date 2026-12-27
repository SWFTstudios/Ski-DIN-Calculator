import '../public/angles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,MOUNTAIN} from '../public/course.js';
import {makeTape,makePlayer} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import '../public/looks.js';
import studio from '../public/studio.js';
import FILM from '../public/film.js';
import PROJECT from '../public/project.js';
const {EDIT,lineName}=studio, course=makeCourse(MOUNTAIN);
function ride(seconds=34,sport='ski'){
  const p=Object.assign(spawn(course,4,0),{going:true,level:'beginner'}), mind={pace:16,bag:[{spin:1,grab:2},{spin:-1},{grab:0}]}, tape=makeTape({run:'laps',rider:{sport}},0);
  for(let t=0;t<seconds&&!p.done;t+=1/60){pilot(p,course,mind,1/60);advance(p,course,1/60,sport==='board');tape.add(1/60,p,[],course);}
  return tape.done();
}
// The robot throws the same dice every time. Thrown at random, one ride in eighty is cut in the very instant it leaves the snow, where the two copies may name either surface.
const chance=Math.random;let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const RUN=ride();Math.random=chance;
const TRICKS=makeCrew(RUN,course).tricks, look=(tr,t)=>{const p=spawn(course);makePlayer(tr)(p,t,course);return [p.s,p.x,p.y,p.yaw].map(v=>+v.toFixed(2)).concat(p.surface);};
const inside=f=>{for(const c of f.edit.clips){assert.ok(c.to-c.from>=EDIT.LEAST-1e-9);if(c.slate)continue;const p=f.parts.find(p=>c.from>=p.base-1e-6&&c.to<=p.base+p.length+1e-6);assert.ok(p,JSON.stringify(c));}};
const order=f=>[...new Set(f.edit.clips.map(c=>c.card))].map(k=>f.cards.findIndex(c=>c.id===k));

test('a piece cut out of a run is the same ride',()=>{
  const part=FILM.crop(RUN,8.3,19.1);assert.ok(Math.abs(part.length-10.8)<.1,part.length);
  for(const t of [.1,2,5.5,9.9])look(part.me,t).forEach((v,i)=>{const w=look(RUN.me,t+8.3)[i];typeof v==='number'?assert.ok(Math.abs(v-w)<.06,`${t}: ${v} ${w}`):assert.equal(v,w);});
  assert.ok(part.marks.every(m=>m.t>=0&&m.t<=part.length));
});
test('every plan plays from start to end before anything is ridden',()=>{
  for(const k in FILM.BOARDS){const f=FILM.make(k,{run:'laps'});assert.equal(f.edit.clips.length,f.cards.length);assert.ok(f.edit.clips.every(c=>c.slate&&FILM.words(f,c.card).name));assert.ok(EDIT.length(f.edit)>1);assert.equal(FILM.done(f),0);
    for(const c of f.cards)assert.ok(FILM.IDEAS[c.what]&&FILM.CAMS[c.cam]);}
});
test('runs go in the place of their cards, in any order, and never overlap',()=>{
  const f=FILM.make('tricks',{run:'laps'});
  for(const i of [2,0,3,1]){const c=f.cards[i];FILM.keep(f,c.id,RUN,FILM.piece(c,RUN,TRICKS),TRICKS);inside(f);assert.deepEqual(order(f),[0,1,2,3]);}
  f.parts.reduce((a,b)=>(assert.ok(b.base>=a.base+a.length+5&&Number.isInteger(b.base)),b));
  assert.equal(FILM.next(f),undefined);assert.ok(f.marks.length&&lineName(f).includes('4 shots'));
  const last=TRICKS.at(-1), c=f.edit.clips[1];assert.ok(c.to-c.from>last.land-last.off,'the whole trick is in it');
});
test('three tries are kept, the best can be chosen, and old ones are let go',()=>{
  const f=FILM.make('blank',{run:'laps'}), c=f.cards[0];for(let i=0;i<5;i++)FILM.keep(f,c.id,RUN,[i*3,i*3+4],TRICKS);
  assert.equal(c.tries.length,3);assert.equal(f.parts.length,3);assert.equal(c.pick,c.tries[2]);
  assert.ok(FILM.choose(f,c.id,c.tries[0]));assert.equal(FILM.partOf(f,c).id,c.tries[0]);inside(f);assert.ok(!FILM.choose(f,c.id,'nope'));
});
test('one ride can be filmed from three places, and outlives its first card',()=>{
  const f=FILM.make('angles',{run:'laps'});assert.equal(FILM.next(f),f.cards[0]);FILM.keep(f,f.cards[0].id,RUN,[0,RUN.length],TRICKS);
  assert.equal(f.parts.length,1);assert.equal(FILM.done(f),3);assert.deepEqual(f.edit.clips.map(c=>c.cam),['side','follow','eye']);assert.ok(Math.abs(EDIT.length(f.edit)-RUN.length)<.1);
  FILM.drop(f,f.cards[0].id);assert.equal(f.parts.length,1);assert.equal(FILM.done(f),2);inside(f);
});
test('cards can be added, moved and deleted without losing a cut',()=>{
  const f=FILM.make('tricks',{run:'laps'}), c=f.cards[1];FILM.keep(f,c.id,RUN,[4,9],TRICKS);const t=f.edit.clips.slice(0,1).reduce((n,k)=>n+EDIT.span(k),0)+2;assert.ok(EDIT.split(f.edit,t));
  assert.ok(FILM.move(f,c.id,1));assert.deepEqual(order(f),[0,1,2,3]);assert.equal(f.edit.clips.filter(k=>k.card===c.id).length,2);assert.ok(!FILM.move(f,f.cards[0].id,-1));
  const n=FILM.add(f);assert.equal(f.edit.clips.at(-1).card,n.id);while(f.cards.length>1)assert.ok(FILM.drop(f,f.cards[0].id));assert.ok(!FILM.drop(f,f.cards[0].id));assert.ok(f.edit.clips.length);
});
test('one-tap edits cut every shot by itself and leave the title cards in',()=>{
  for(const name of Object.keys(EDIT.MIXES)){
    const f=FILM.make('tricks',{run:'laps'});for(const i of [0,2])FILM.keep(f,f.cards[i].id,RUN,FILM.piece(f.cards[i],RUN,TRICKS),TRICKS);
    f.edit.fx='vhs';const e=FILM.mix(f,f.edit,(x,k,long)=>EDIT.mix(x,name,k,long,true));assert.equal(e,f.edit);inside(f);assert.deepEqual(order(f),[0,1,2,3],name);assert.equal(e.title,f.name);
    assert.equal(e.clips.filter(c=>c.slate).length,2);if(name==='raw')assert.ok(!e.fx);for(const c of e.clips)for(const h of c.hits||[])assert.ok(h.t>=c.from-6&&h.t<=c.to+6);
  }
});
test('a clip can be pulled to the ends of its own run and no further',()=>{
  const f=FILM.make('tricks',{run:'laps'});for(const i of [0,1])FILM.keep(f,f.cards[i].id,RUN,[10,14],TRICKS);
  for(const i of [0,1]){const c=f.edit.clips[i], p=f.parts[i], pull=(side,by)=>EDIT.pull(f.edit,i,side,c[side]+by,...FILM.ends(f,c).reverse());pull('from',-99);assert.equal(c.from,p.base);pull('to',99);assert.equal(c.to,p.base+p.length);}
  const s=f.edit.clips[2];EDIT.pull(f.edit,2,'to',99,...FILM.ends(f,s).reverse());assert.ok(s.slate&&s.to<=0);
});
test('a filmer keeps to the same moment when the run has moved in time',()=>{
  const c=FILMER.tidy({who:'pro',keys:[{t:44,ang:10,dist:5}],tricks:{'46.50':'beside'}}), l=FILMER.shift(c,-40);
  assert.equal(l.keys[0].t,4);assert.equal(FILMER.route(l,6.5),'beside');assert.deepEqual(FILMER.shift(l,40),c);
});
test('a film can go to an account and come back',()=>{
  const f=FILM.make('friends',{run:'laps'});FILM.keep(f,f.cards[1].id,RUN,[4,9],TRICKS);const g=PROJECT.unpack(PROJECT.pack(f));
  assert.deepEqual(g.edit,f.edit);assert.deepEqual(look(g.parts[0].me,3),look(f.parts[0].me,3));
});
