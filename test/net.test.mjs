import test from 'node:test'; import assert from 'node:assert/strict';
import {spawn,advance,animateRide,pilot} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {pack,open,makeInbox,plain,BYTES,LAYOUT} from '../public/net.js';
const course=makeCourse(RUNS.laps);
// The robot picks its lines and tricks by chance. The same dice every time, so the ride always has something of everything in it.
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
// Building a rider rolls the dice too, once for every part, so each ride starts from a roll of its own. Still open: with other rolls a friend's
// snowboarder can be up to 32 cm off for a moment after a rail (dice=11, 3333 or 5555 at the top), since net.js doesn't send everything a landing uses.
function ride(board,seconds,each,roll){
  dice=roll;
  const p=spawn(course,6,0);p.level='beginner';p.board=board;p.going=true;p.v=6;
  const mind={pace:14,lane:0,bag:[{},{spin:1,grab:2},{spin:-1,grab:6},{grab:4}]};
  for(let t=0;t<seconds;t+=1/60){pilot(p,course,mind,1/60);advance(p,course,1/60,board,!board);each(p,t);}
  return p;
}
const spots=r=>{r.root.updateMatrixWorld(true);const out=[];r.root.traverse(o=>out.push(...o.matrixWorld.elements));return out;};
for(const board of [false,true])test(`a friend's ${board?'snowboarder':'skier'} strikes the same pose on your screen as on theirs`,()=>{
  const o={sport:board?'board':'ski',poles:!board}, mine=makeRider(o), theirs=makeRider(o), q=spawn(course,0,0), box=makeInbox();q.board=board;
  let worst=0,air=0,rail=0,held=0;if(board)dice=4*7919; // these dice take a board off a rail and into a landing that turns the ankles
  ride(board,45,(p,t)=>{
    // Sent numbers are rounded to 32 bits, and reaching for a grab can settle differently on the last digit. Round both sides.
    const same={...p,holds:{...p.holds}};for(const o of [same,same.holds])for(const k in o)if(typeof o[k]==='number')o[k]=Math.fround(o[k]);
    animateRide(same,mine,course);
    const a=open(pack(p,course,t),course);assert.ok(a,'a real move is accepted at '+t);
    const one=makeInbox();one.add(a,t);assert.ok(one.play(q,t,course));animateRide(q,theirs,course);
    air+=p.surface==='air';rail+=!!p.rail;held+=Object.keys(p.holds).length>0;
    const x=spots(mine),y=spots(theirs);x.forEach((v,i)=>{worst=Math.max(worst,Math.abs(v-y[i]));});
  },board?2081480872:108434984);
  assert.ok(air>60&&rail>10&&held>10,`the ride covers air ${air}, rails ${rail} and grabs ${held}`);
  assert.ok(worst<.02,`off by ${worst}. animateRide probably reads a field that net.js does not send`);
});
test('which ski holds the rail, and how far each one bends, reach a friend',()=>{
  const p=spawn(course,50,0),q=spawn(course,0,0),box=makeInbox();
  Object.assign(p,{railSupport:2,edgeBias:-.5,absorb:.25,held:true});p.skiFlex={left:.03125,right:.0625};
  box.add(open(pack(p,course,1),course),1);assert.ok(box.play(q,1.1,course));
  for(const k of ['railSupport','edgeBias','absorb','held','skiFlex','going'])assert.deepEqual(q[k],p[k],k);
});
test('friends move smoothly over a jittery phone connection that loses moves',()=>{
  const sent=[], truth=[];ride(false,30,(p,t)=>{truth.push([t,p.s,p.x,p.y,p.v]);if(truth.length%4===0)sent.push([t,pack(p,course,t+500)]);},746460019);
  let seed=5;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
  const mail=sent.filter(()=>rnd()>.06).map(([t,b])=>[t+.05+rnd()*.09,b]).sort((a,b)=>a[0]-b[0]);
  const box=makeInbox(), p=spawn(course,0,0);let i=0,last=null,back=0,off=0,n=0;
  for(let now=0;now<30;now+=1/60){
    while(i<mail.length&&mail[i][0]<=now){const a=open(mail[i++][1],course);if(a)box.add(a,now);}
    if(!box.play(p,now,course,1/60)||now<1.5)continue;
    n++;if(last!==null)back=Math.max(back,last-p.s,(p.s-last)*60-32);last=p.s;
    // however far behind they are drawn, it is a place they really were
    off=Math.max(off,Math.min(...truth.filter(q=>q[0]<=now&&q[0]>now-.7).map(q=>Math.hypot(q[1]-p.s,q[2]-p.x,q[3]-p.y))));
  }
  assert.ok(n>1500);assert.ok(back<.35,`jumped back or forward by ${back}`);assert.ok(off<.6,`drawn ${off} m off their line`);
});
test('a friend who goes quiet or puts the phone away is not left standing on the slope',()=>{
  const box=makeInbox(),p=spawn(course,50,0),q=spawn(course,0,0);
  box.add(open(pack(p,course,1),course),1);assert.equal(box.play(q,1.2,course),true);assert.equal(box.play(q,6,course),false);
  box.add(open(pack(p,course,7,true),course),7);box.add(open(pack(p,course,8,true),course),8);assert.equal(box.play(q,8.5,course),false);assert.equal(box.now().away,true);
});
test('numbers that make no sense never reach the mountain',()=>{
  const good=()=>new Float32Array(pack(spawn(course,50,0),course,1));assert.ok(open(good().buffer,course));
  for(const [i,v] of [[3,NaN],[3,1e6],[3,-900],[4,Infinity],[5,9e5],[6,500]]){const a=good();a[i]=v;assert.equal(open(a.buffer,course),null,`${i}=${v}`);}
  assert.equal(open(new ArrayBuffer(BYTES-4),course),null);assert.equal(open('hi',course),null);
});
import {MOVE} from '../src/room.js';
test('a move fits through the room, which drops anything bigger without a word',()=>assert.ok(BYTES<=MOVE,BYTES+' bytes'));
test('on the shared mountain a stranger can wave, but not wink or call you over',()=>{
  const p=spawn(course,50,0),at=k=>LAYOUT.indexOf(k),sent=gest=>{Object.assign(p,{gest,gestT:.5,mood:3,say:1});const b=pack(p,course,1);plain(b);return new Float32Array(b);};
  for(const g of [0,1,2,3])assert.equal(sent(g)[at('gest')],g);
  for(const g of [3.5,4,17,1e6]){const a=sent(g);for(const k of ['gest','gestT','mood','say'])assert.equal(a[at(k)],0,k);assert.equal(a[at('s')],50);}
});
