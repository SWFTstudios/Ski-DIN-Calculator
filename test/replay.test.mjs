import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,pilot,animateRide,loadPad,release} from '../public/freeride.js';
import {makeCourse,MOUNTAIN} from '../public/course.js';
import {makeRider} from '../public/rider.js';
import {makeTape,makePlayer} from '../public/replay.js';
import {mp4} from '../public/video.js';
import studio from '../public/studio.js';
const {EDIT,clock}=studio, course=makeCourse(MOUNTAIN);

// A robot rides the whole mountain while a tape runs. It picks its lines and tricks by dice, thrown the same way every time, or now and then it would ride past every rail. `kept` is what really happened, to compare with.
function ride(seconds=70,fps=60,sport='ski'){
  const p=Object.assign(spawn(course,4,0),{going:true,level:'beginner'}), q=Object.assign(spawn(course,30,4),{going:true}), mind={pace:16,bag:[{spin:1,grab:2},{spin:-1},{grab:0}]}, other={pace:14,bag:[{}]};
  const tape=makeTape({run:'laps',rider:{sport}},1), kept=[];let t=0;
  while(t<seconds&&!p.done){
    pilot(p,course,mind,1/fps);advance(p,course,1/fps,sport==='board');pilot(q,course,other,1/fps);advance(q,course,1/fps);
    kept.push({t,s:p.s,x:p.x,y:p.y,yaw:p.yaw,pitch:p.pitch,flex:p.flex,surface:p.surface,rail:p.rail,holds:{...p.holds},runner:p.runners[0].y,msg:p.msg,q:q.s});
    tape.add(1/fps,p,[{p:q,shown:true}],course);t+=1/fps;
  }
  return {take:tape.done(),kept};
}
const chance=Math.random;let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const {take,kept}=ride();Math.random=chance;
export {take};

test('a replay is the same ride: place, turn, grabs, rails and words',()=>{
  assert.ok(kept.some(k=>k.surface==='air')&&kept.some(k=>k.rail)&&kept.some(k=>Object.keys(k.holds).length),'the ride has air, a rail and a grab');
  const play=makePlayer(take.me), p=spawn(course), near=(a,b,e,m)=>assert.ok(Math.abs(a-b)<e,`${m}: ${a} and ${b}`);
  for(const k of kept){
    play(p,k.t+1e-5,course);
    for(const f of ['s','x','y','yaw','pitch','flex'])near(p[f],k[f],.02,f+' at '+k.t.toFixed(2));
    near(p.runners[0].y,k.runner,.002,'runner');assert.equal(p.surface,k.surface);assert.equal(p.rail,k.rail);assert.equal(p.msg,k.msg);
    for(const id in k.holds)if(k.holds[id]>.01)near(p.holds[id],k.holds[id],.02,'hold '+id);
  }
});
test('jumping to any moment gives the same picture as playing up to it',()=>{
  const play=makePlayer(take.me), a=spawn(course), b=spawn(course), pick=p=>JSON.stringify([p.s,p.x,p.y,p.yaw,p.surface,p.holds,p.runners,p.msg]);
  for(let t=0;t<30;t+=.25)play(a,t,course);
  play(a,30,course);play(b,55,course);play(b,30,course);assert.equal(pick(a),pick(b));
});
test('slow motion moves smoothly, and never sweeps through a landing',()=>{
  const play=makePlayer(take.me), p=spawn(course);let was=null, stuck=0;
  for(let t=5;t<40;t+=1/240){
    play(p,t,course);
    if(was){assert.ok(p.s-was.s<.2&&p.s>=was.s-1e-3,'at '+t);if(p.v>3&&p.s===was.s)stuck++;assert.ok(Math.abs(p.y-was.y)<.2);}
    was={s:p.s,y:p.y};
  }
  assert.ok(stuck<5);
});
test('every recorded moment can be drawn, on skis and on a board',()=>{
  for(const sport of ['ski','board']){
    const {take}=ride(40,60,sport), r=makeRider({sport}), play=makePlayer(take.me), p=spawn(course);
    for(let t=0;t<take.length;t+=.37){play(p,t,course);animateRide(p,r,course);assert.ok(Number.isFinite(r.root.position.x+r.root.position.y+r.spin.rotation.y),sport+' at '+t);}
  }
});
test('robots are in the replay, a fast screen does not make it bigger, and it stays small',()=>{
  const p=spawn(course);makePlayer(take.bots[0])(p,20,course);assert.ok(Math.abs(p.s-kept[1200].q)<1);assert.equal(p.shown,true);
  const fast=ride(20,120).take, slow=ride(20,60).take;assert.ok(fast.me.time.length<=slow.me.time.length*1.05);
  const size=t=>[t.me,...t.bots].reduce((n,x)=>n+x.data.byteLength+x.time.byteLength+JSON.stringify(x.words).length,0);
  assert.ok(size(take)/take.length*60<4.1e6,(size(take)/take.length*60/1e6).toFixed(1)+' MB a minute');
  assert.ok(take.marks.length>1&&take.marks.every(m=>m.name&&!m.name.includes('+')));
  structuredClone(take); // what the browser does to store it
});
test('small objects on the rider are recorded too, and come back as fresh copies',()=>{
  const p=Object.assign(spawn(course,4,0),{v:9}), tape=makeTape({},0);
  for(let i=0;i<240;i++){p.s+=.15;p.neck=i/100;p.head=i<120?{air:false,end:i/10,on:null}:{air:true,end:i/10,on:.5};p.fix=i<60?null:{what:'boots',t:i/60,time:1.1};tape.add(1/60,p,[],course);}
  const take=tape.done(), play=makePlayer(take.me), q=spawn(course);assert.ok(take.me.words.length<6,'one entry per real change');
  play(q,1+1e-5,course);assert.ok(Math.abs(q.neck-.6)<.01&&Math.abs(q.head.end-6)<.1);assert.equal(q.head.on,null);assert.equal(q.head.air,false);assert.equal(q.fix.what,'boots');
  q.head.air='changed';play(q,1.1,course);assert.equal(q.head.air,false);play(q,3,course);assert.equal(q.head.on,.5);play(q,.2,course);assert.equal(q.fix,null);
});
test('a line too short to watch is not kept',()=>{
  const tape=makeTape({},0), p=spawn(course,4,0);for(let i=0;i<600;i++)tape.add(1/60,p,[],course);assert.equal(tape.done(),null);
});
test('splitting changes nothing you see, and each piece keeps its own speed and camera',()=>{
  const e=EDIT.start({length:10},'mid');assert.equal(EDIT.length(e),10);
  assert.ok(EDIT.split(e,4));assert.equal(e.clips.length,2);for(const t of [0,3.9,4.1,9.9])assert.ok(Math.abs(EDIT.at(e,t).src-t)<1e-9);
  e.clips[1].rate=.5;e.clips[1].look[0]=1;assert.equal(EDIT.length(e),16);assert.equal(EDIT.at(e,6).src,5);assert.equal(e.clips[0].look[0],0);
  assert.equal(EDIT.split(e,4),false);assert.equal(EDIT.split(e,0),false);
  assert.ok(EDIT.trim(e,6,'start'));assert.equal(e.clips[1].from,5);assert.ok(EDIT.trim(e,2,'end'));assert.equal(e.clips[0].to,2);
  assert.ok(EDIT.copy(e,0));assert.equal(e.clips.length,3);e.clips[0].rate=2;assert.equal(e.clips[1].rate,1);
  assert.ok(EDIT.remove(e,0)&&EDIT.remove(e,0));assert.equal(EDIT.remove(e,0),false);
  assert.equal(EDIT.at(e,999).src,10);assert.equal(clock(59.96),'1:00.0');assert.equal(clock(83.4),'1:23.4');
});
test('an action camera clip keeps its own settings, and a new one starts from those already in the video',()=>{
  const mine={camera:'x6',lens:'mega'}, e=EDIT.start({length:10},'action','wide',mine);
  assert.deepEqual(e.clips[0].shot,mine);assert.notEqual(e.clips[0].shot,mine);
  EDIT.split(e,4);e.clips[1].shot.lens='planet';assert.equal(e.clips[0].shot.lens,'mega');
  const old=EDIT.start({length:10},'mid');assert.equal(old.clips[0].shot,undefined);EDIT.split(old,5);
  old.clips[0].cam='action';EDIT.dress(old,mine);old.clips[0].shot.lens='hole';old.clips[1].cam='action';EDIT.dress(old,mine);
  assert.equal(old.clips[1].shot.lens,'hole');assert.equal(mine.lens,'mega');
});
test('the video file is laid out so players can find every frame',()=>{
  const frames=[{size:900,key:true,at:0},{size:50,key:false,at:2},{size:40,key:false,at:1},{size:800,key:true,at:3}];
  const head=mp4({width:1080,height:1920,codec:'avc1.64002A',config:new Uint8Array([1,100,0,42,255]),frames}), v=new DataView(head.buffer), name=i=>String.fromCharCode(...head.slice(i+4,i+8));
  const found={}, walk=(from,to)=>{for(let i=from;i<to;){const n=v.getUint32(i),k=name(i);found[k]=[i+8,Math.min(to,i+n)];if(['moov','trak','mdia','minf','stbl'].includes(k))walk(i+8,i+n);i+=n;}};walk(0,head.length);
  assert.equal(name(head.length-8),'mdat');assert.equal(v.getUint32(head.length-8),1790+8);
  assert.equal(v.getUint32(found.stco[0]+8),head.length,'the first frame starts right after the header');
  assert.deepEqual([0,1,2,3].map(i=>v.getUint32(found.stsz[0]+12+i*4)),[900,50,40,800]);
  assert.deepEqual([v.getUint32(found.stss[0]+8),v.getUint32(found.stss[0]+12)],[1,4]);
  assert.equal(v.getUint32(found.mvhd[0]+16),6000);assert.equal(v.getInt32(found.ctts[0]+20),1500);assert.equal(v.getInt32(found.ctts[0]+28),-1500);
});
test('Dragging the end of a clip trims it, brings back what was cut, and stops at the ends of the ride',()=>{
  const e=EDIT.start({length:20});EDIT.split(e,8);
  EDIT.pull(e,1,'from',11,20);assert.equal(e.clips[1].from,11);assert.equal(EDIT.length(e),17);
  EDIT.pull(e,1,'from',5,20);assert.equal(e.clips[1].from,5);
  EDIT.pull(e,1,'from',-3,20);assert.equal(e.clips[1].from,0);
  EDIT.pull(e,1,'to',99,20);assert.equal(e.clips[1].to,20);
  EDIT.pull(e,0,'to',-1,20);assert.ok(EDIT.span(e.clips[0])>=EDIT.LEAST-1e-9);
});
test('One camera can go on every clip, and each clip keeps its own copy',()=>{
  const e=EDIT.start({length:20});EDIT.split(e,8);Object.assign(e.clips[1],{cam:'side',size:1,look:[.4,0]});
  EDIT.match(e,1);assert.deepEqual(e.clips.map(c=>[c.cam,c.size,c.look[0]]),[['side',1,.4],['side',1,.4]]);
  e.clips[0].look[0]=1;assert.equal(e.clips[1].look[0],.4);assert.equal(e.clips[0].to,8);
});
test('A line has a name short enough for the top bar of a phone',()=>{
  const now=new Date(2026,11,25,14,30).getTime();
  assert.match(studio.lineName({at:now-6e5,length:39.2},now),/^Today .*2:20.* · 0:39$/);
  assert.doesNotMatch(studio.lineName({at:now-864e5*2,length:125.7},now),/Today/);
  assert.ok(studio.lineName({at:now-864e5*2,length:125.7},now).endsWith('2:06'));
});
