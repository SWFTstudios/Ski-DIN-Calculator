import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,pilot,trickName,entryName} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {makeTape} from '../public/replay.js';
import {makeCrew} from '../public/crew.js';
import {grabIds,grabInfo} from '../public/rider.js';
import C from '../public/callouts.js';
import studio from '../public/studio.js';
import {mp4,weave} from '../public/video.js';
const {EDIT}=studio;
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const grabs=[...new Set([true,false].flatMap(b=>grabIds(b).map(id=>grabInfo(b,id).name)))], known=new Set(C.script(grabs));
const says=w=>w.say.split(', ').flatMap(s=>C.pieces(s,k=>known.has(k))).join(' ');
function ride(run,board,bag){
  const c=makeCourse(RUNS[run]), p=Object.assign(spawn(c,4,0),{going:true,level:'beginner',board}), tape=makeTape({run,rider:{sport:board?'board':'ski'}},0), mind={pace:17,bag};
  for(let t=0;t<55&&!p.done;t+=1/60){pilot(p,c,mind,1/60);advance(p,c,1/60,board);tape.add(1/60,p,[],c);}
  const take=tape.done();return {take,calls:C.read(take,makeCrew(take,c).tricks,grabInfo)};
}
const rides=[['laps',false],['superstar',true],['bigsnow',false],['freeway',false],['freeway',true]].map(([r,b])=>[r+(b?' board':''),ride(r,b,[{spin:1,grab:2},{spin:-1,grab:0},{spin:1.5,grab:3}])]);

test('The words are what a rider would say',()=>{
  const say=(n,o)=>C.words(n,o||{}).say;
  assert.equal(say('Switch Left 540° · Tweaked Mute'),'switch left five, mute');
  assert.equal(say('Ride-on · Railslide · Right 90° off',{rail:true,side:-1}),'right side rail slide, ninety out');
  assert.equal(say('Right 360° · Indy',{board:true}),'backside three, indy');
  assert.equal(say('Right 360° · Indy',{board:true,goofy:true}),'frontside three, indy');
  assert.equal(say('Nose'),'nose grab');
  assert.equal(say('Railslide · Front swap · K-Fed · 270° off',{rail:true}),'rail slide, front swap, k-fed');
  assert.equal(C.words('Switch Left 540° · Tweaked Mute').text,'Switch Left 540 · Tweaked Mute');
});
test('Every trick the game can name has a voice for every word of it',()=>{
  const names=[];
  for(const rot of [0,180,-180,360,-360,540,720,900,1080,1260,1440])for(const flips of [-3,-2,-1,0,1,2,3])for(const lean of [-1,0,1])for(const sw of [false,true])for(const sh of [false,true]){const n=trickName(rot,flips,lean,sw,sh);if(n&&+(/\d+/.exec(n)?.[0]||0)<=1800)names.push(n);}
  for(const board of [false,true])for(const goofy of [false,true])for(const side of [-1,0,1])for(const r of [0,90,-90,180,270,-270,360,450])for(const sw of [false,true])names.push(entryName(board,goofy,side,r,sw));
  for(const n of ['90','180','270','360'])names.push('Left '+n+'° off','Butter '+n+'°','Nose butter '+n+'°');
  names.push(...grabs,'Mute to Japan','Left Pretzel 270° off','Front swap','Blind swap','360° swap','Nose press','Tail press','Tail butter','Alley-oop Left 540°','Air to fakie','Switch Straight air','Switch Backside air','Frontside air','Stump bonk','Transfer · Front swap','Zero spin','One ski','Transfer · K-Fed · Locked in');
  for(const n of names)for(const o of [{},{board:true},{rail:true,side:1}]){
    const w=C.words(n,o);assert.ok(!w.plain,n);assert.equal(says(w),w.say.replaceAll(',',''),n);
  }
});
test('Each trick is called before you leave the snow, one thing at a time',()=>{
  let called=0;
  for(const [name,{take,calls}] of rides){
    assert.ok(calls.length,name);const e=EDIT.start(take);
    const list=C.plan(calls,{when:s=>EDIT.when(e,s),total:EDIT.length(e),seed:name});
    let end=0;for(const c of list.filter(c=>c.say)){assert.ok(c.at>=end-.001,name+JSON.stringify([end,c]));end=c.end;}
    for(const c of list.filter(c=>c.text)){const T=calls[c.i].off;assert.ok(c.from<T,name);if(c.say){called++;assert.ok(c.end<=T+.31);}assert.ok(c.to>c.from);}
  }
  assert.ok(called>=10,String(called));
});
test('Cut, slowed and repeated clips move the calls with them, and a trick is called once',()=>{
  const {take,calls}=rides[3][1], k=calls[1], e=EDIT.start(take);
  e.clips=EDIT.film(k,take.length);
  const list=C.plan(calls,{when:s=>EDIT.when(e,s),total:EDIT.length(e)}).filter(c=>c.text);
  assert.equal(list.length,1);assert.ok(list[0].from<EDIT.when(e,k.off));
});
test('A trick you fell on is still called, by how far round you got',()=>{
  const tr={time:Float32Array.from({length:60},(_,i)=>i/30),cols:['yaw','down','holds.mute'],fixed:{pitch:0,heading:0},data:new Float32Array(180)};
  for(let i=0;i<60;i++){tr.data[i*3]=i<15?0:Math.min(1,(i-15)/28)*7.5;tr.data[i*3+1]=i>44?1:0;tr.data[i*3+2]=i>20&&i<40?1:0;}
  const [c]=C.read({me:tr,rider:{}},[{off:.5,land:1.45,name:'Jump',rail:false}],grabInfo);
  assert.equal(c.say,'left five, mute');assert.equal(c.fell,true);
});
test('A video with sound keeps every picture and every packet of sound, in turns',()=>{
  const frames=Array.from({length:61},(_,i)=>({size:100+i,key:i%48===0,at:i})), audio={codec:'mp4a.40.2',rate:48000,channels:2,config:Uint8Array.of(0x11,0x90),sizes:Array.from({length:120},(_,i)=>50+i%3),each:1024};
  const w=weave(frames,24,audio);assert.equal(w.reduce((n,b)=>n+b.pictures,0),61);assert.equal(w.reduce((n,b)=>n+b.sounds,0),120);assert.ok(w.length>1&&w.every(b=>b.pictures&&b.sounds));
  const head=mp4({width:320,height:180,fps:24,codec:'avc1.42E02A',config:new Uint8Array(8),frames,audio}), text=Buffer.from(head).toString('latin1');
  assert.ok(text.includes('mp4a')&&text.includes('esds')&&text.includes('soun'));
  const first=text.indexOf('stco'), at=new DataView(head.buffer).getUint32(first+12);assert.equal(at,head.length); // the first picture comes right after the index
});
test('Only a voice with other ways of talking uses them, and a mix yells for the big tricks',()=>{
  assert.equal(C.tone({say:'left nine, mute'},0,'rowan','yell'),'');assert.equal(C.tone({say:'left nine, mute'},0,'elombe'),'yell');assert.equal(C.tone({say:'left three'},0,'elombe'),'');
  assert.equal(C.tone({say:'left three'},0,'elombe','whisper'),'whisper');assert.equal(C.tone({say:'left nine'},0,'elombe','talk'),'');
  const rails=Array.from({length:60},(_,i)=>C.tone({say:'rail slide',rail:true},i,'elombe','mix','a')).filter(x=>x==='whisper').length;assert.ok(rails>8&&rails<30);
});
test('A voice fetches its list and then only the lines it says',async()=>{
  const at={a:[0,4],b:[20000,5]}, list=Buffer.from(JSON.stringify(at)), body=Buffer.alloc(20005);body.write('AAAA');body.write('BBBBB',20000);
  const file=Buffer.concat([Buffer.from([0,0,0,list.length]),list,body]), was=globalThis.fetch, asked=[];
  for(const whole of [false,true]){asked.length=0;
    globalThis.fetch=async(u,{headers:{range}})=>{const [x,z]=range.slice(6).split('-').map(Number);asked.push(z-x+1);return new Response(whole?file:file.subarray(x,z+1),{status:whole?200:206});};
    try{const p=await C.openPack('/media/x.bin');assert.ok(p.has('b')&&!p.has('c'));assert.equal(Buffer.from(await p.bytes('a')).toString(),'AAAA');assert.equal(Buffer.from(await p.bytes('b')).toString(),'BBBBB');}finally{globalThis.fetch=was;}
    assert.deepEqual(asked,whole?[16384]:[16384,5]);}
});
