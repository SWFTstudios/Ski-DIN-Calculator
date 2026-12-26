import test from 'node:test'; import assert from 'node:assert/strict';
import {spawn,advance,pilot} from '../public/freeride.js';
import {makeCourse,RUNS} from '../public/course.js';
import {makeTape,makePlayer} from '../public/replay.js';
import {LAYOUT} from '../public/net.js';
import {makeLine,openLine,layLine,sharedUntil,HZ} from '../public/ghostline.js';
let dice=7919;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
const course=makeCourse(RUNS.laps), C=Object.fromEntries(LAYOUT.map((k,i)=>[k,i]));
function ride(board,seconds){
  const p=spawn(course,4,0);p.level='beginner';p.board=board;p.going=true;p.v=3;
  const tape=makeTape({run:'laps',rider:{sport:board?'board':'ski',poles:!board,kg:71,cm:182}}),mind={pace:14,lane:0,bag:[{},{spin:1,grab:2},{spin:-1,grab:6},{grab:4}]};
  for(let t=0;t<seconds;t+=1/60){pilot(p,course,mind,1/60);advance(p,course,1/60,board,!board);tape.add(1/60,p,[],course);}
  return tape.done();
}
const card={name:'Ana',look:{jacket:'#112233'}};
for(const board of [false,true])test(`a ${board?'snowboarder':'skier'}’s line comes back as it was ridden, and stays small`,()=>{
  const take=ride(board,60), file=makeLine(take,course,card), line=openLine(file), read=makePlayer(take.me), p=spawn(course,0,0);
  assert.equal(line.name,'Ana');assert.equal(line.sport,board?'board':'ski');assert.ok(Math.abs(line.length-take.length)<.1);
  assert.ok(file.byteLength/take.length<900,`${Math.round(file.byteLength/take.length)} bytes a second`);
  assert.ok(!/"(kg|cm)"/.test(new TextDecoder().decode(file.slice(0,6000))),'height and weight stay home');
  let air=0,rail=0;
  line.frames.forEach((a,i)=>{read(p,i/HZ,course);
    for(const k of ['s','x','y'])assert.ok(Math.abs(a[C[k]]-p[k])<.003,`${k} at ${i}`);
    for(const k of ['turn','yaw','pitch','edge','press'])assert.ok(Math.abs(a[C[k]]-(p[k]||0))<.002,`${k} at ${i}`);
    air+=p.surface==='air';rail+=!!p.rail;assert.equal(a[C.rail]>=0,!!p.rail);});
  assert.ok(air>15&&rail>4,`air ${air}, rails ${rail}`);
  const laid=layLine(line,course,'laps');assert.equal(laid.length,line.frames.length);
});
test('a line only shows where the hill is the same',()=>{
  const line=openLine(makeLine(ride(false,25),course,card));
  assert.equal(layLine(line,course,'freeway'),null);
  const moved=Object.create(course,{height:{value:(s,x)=>course.height(s,x)+(s>40?3:0)}});assert.equal(layLine(line,moved,'laps'),null,'the hill was rebuilt');
  assert.equal(sharedUntil('a','a'),Infinity);assert.equal(sharedUntil('a','b'),0);
  assert.equal(sharedUntil('a~500~b~20','a'),460);assert.equal(sharedUntil('a~500~b~20','a~500~b~20~900~c~5'),860);assert.equal(sharedUntil('a~500~b~20','a~300~c~1'),260);
});
test('a damaged or made up file is refused',()=>{
  const f=makeLine(ride(false,20),course,card);
  for(const x of [new ArrayBuffer(0),new ArrayBuffer(50),f.slice(0,f.byteLength-60),f.slice(0,40)])assert.throws(()=>openLine(x),e=>e.known===true);
});

/* The Worker's side, on a real SQLite database and a pretend bucket. */
import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import {ghosts,clean} from '../src/ghosts.js';
function server(){
  const lite=new DatabaseSync(':memory:'),files=new Map();lite.exec(readFileSync(new URL('../migrations/0005_ghosts.sql',import.meta.url),'utf8'));
  const st=(sql,a=[])=>{const go=m=>lite.prepare(sql)[m](.../\?\d/.test(sql)?[Object.fromEntries(a.map((v,i)=>[String(i+1),v]))]:a);return {bind:(...b)=>st(sql,b),first:async()=>go('get')??null,all:async()=>({results:go('all')}),run:async()=>({meta:{changes:Number(go('run').changes)}})};};
  const ok={limit:async()=>({success:true})}, env={DB:{prepare:s=>st(s)},LIMIT:ok,CLIP_LIMIT:ok,CLIPS:{put:async(k,v)=>files.set(k,v),get:async k=>files.has(k)?{body:files.get(k)}:null,delete:async k=>files.delete(k)}};
  return {files,ask:(method,id='',body,h={},now=1e12)=>ghosts(new Request('https://a.b/api/ghost'+(id&&'/'+id),{method,body,headers:{origin:'https://a.b',...body?{'content-length':String(body.byteLength)}:{},...h}}),env,now)};
}
const file=()=>makeLine(ride(false,20),course,{...card,email:'a@b.co',look:{jacket:'#112233',pants:'url(x)'}});
test('a sent line opens from its link until its rider takes it back',async()=>{
  const w=server(),r=await (await w.ask('POST','',file())).json();assert.match(r.id,/^[a-z2-9]{20}$/);
  const got=openLine(await (await w.ask('GET',r.id)).arrayBuffer());assert.equal(got.name,'Ana');assert.equal(got.frames.length>200,true);assert.equal(got.email,undefined);assert.deepEqual(got.look,{jacket:'#112233'});
  assert.equal((await w.ask('DELETE',r.id,undefined,{'x-ghost-key':'guess'})).status,403);assert.equal((await w.ask('GET',r.id)).status,200);
  assert.equal((await w.ask('DELETE',r.id,undefined,{'x-ghost-key':r.key})).status,200);assert.equal((await w.ask('GET',r.id)).status,404);assert.equal(w.files.size,0);
});
test('old lines go away by themselves, and other sites and junk are turned down',async()=>{
  const w=server(),r=await (await w.ask('POST','',file())).json(),late=1e12+91*864e5;
  assert.equal((await w.ask('GET',r.id,undefined,{},late)).status,404);await w.ask('POST','',file(),{},late);assert.equal(w.files.size,1);
  assert.equal((await w.ask('POST','',file(),{origin:'https://evil.com'})).status,403);assert.equal((await w.ask('POST','',new ArrayBuffer(5000))).status,415);assert.equal((await w.ask('POST','',new ArrayBuffer(5e5))).status,413);assert.equal((await w.ask('GET','../clips')).status,404);
  const text=(f,o)=>{const b=new Uint8Array(f),n=new DataView(f).getUint32(4),h={...JSON.parse(new TextDecoder().decode(b.slice(8,8+n))),...o},t=new TextEncoder().encode(JSON.stringify(h)),x=new Uint8Array(8+t.length+500);x.set(b.slice(0,4));new DataView(x.buffer).setUint32(4,t.length);x.set(t,8);return x.buffer;};
  assert.ok(clean(text(file(),{run:'coppa~120.5~coppb~30'})));assert.equal(clean(text(file(),{run:'<b>'})),null);assert.equal(clean(text(file(),{cols:['"><img>']})),null);
});
