/* Builds and checks a whole resort by itself, and prints a few lines. See docs/adding-a-resort.md.

       node tools/resort.mjs mammoth        (an entry in tools/resorts.json)
       node tools/resort.mjs --index        (only writes public/resorts.js again)

   1. tools/resort.py fetches and measures the ground, trails, trees and lifts.      2. Jumps, rails, moguls, pipes and powder are set out on every trail.
   3. Every trail is ridden and measured. One that fails is taken out again.         4. Trails are joined down to the base, and every way down is ridden. */
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {spawnSync,spawn} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {gzipSync} from 'node:zlib';
const here=fileURLToPath(import.meta.url), at=p=>fileURLToPath(new URL(p,import.meta.url)), read=f=>JSON.parse(readFileSync(f,'utf8')), [what,...rest]=process.argv.slice(2), file=id=>at(`./resorts/${id}.json`);
export function index(){
  const order=Object.keys(read(at('./resorts.json'))), all=order.filter(id=>existsSync(file(id))).map(id=>read(file(id)));
  writeFileSync(at('../public/resorts.js'),'/* Made by tools/resort.mjs from tools/resorts/. The trails of each resort, in the same order as in tremblant.js, then the size of a terrain park. Their lines are in maps/.\n   Trail lines: (c) OpenStreetMap contributors, ODbL. */\nexport const RESORTS=[\n'+all.map(r=>JSON.stringify(r)).join(',\n')+'\n];\n');
}
// What a trail must pass before it is let into the game. Says what is wrong, or nothing.
async function inspect(row){
  const {makeCourse,TRAIL}=await import('../public/course.js'), {spawn:put,advance}=await import('../public/freeride.js');
  const [id,,,,length,fall]=row, c=makeCourse(TRAIL[id]);
  if(c.finish!==length||Math.abs(c.base(0)-c.base(length)-fall)>3)return 'its length or drop is off';
  for(let s=10;s<length-10;s+=5){const a=Math.atan((c.base(s-10)-c.base(s+10))/20)*180/Math.PI;if(a<-1||a>48)return 'too steep or uphill';}
  for(let s=0;s<length;s+=5)if(Math.abs(c.bend(s))>=.37)return 'bends too sharply';
  for(let x=-14;x<=14;x+=7)for(let s=1;s<c.length;s+=.5)if(Math.abs(c.height(s+.05,x)-c.height(s,x))>.35&&!c.features.some(f=>f.kind==='jump'&&Math.abs(s-f.s-f.lip)<.3||f.kind==='pipe'))return 'a crack in the snow';
  for(const board of [false,true])for(const x of [-3,0,3]){
    const p=Object.assign(put(c,4,x),{going:true,v:2,board,level:'beginner'});for(let t=0;!p.done&&t<700;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}
    if(!p.done)return 'you get stuck';if(p.stats.falls)return 'you fall by just riding down';
  }
}
// Runs one kind of work on many trails, spread over the processors. Answers {id: result}.
async function spread(kind,ids){
  const n=Math.min(availableParallelism(),ids.length), out={};
  await Promise.all(Array.from({length:n},(_,k)=>new Promise((ok,no)=>{
    const p=spawn(process.execPath,[here,'--'+kind],{stdio:['pipe','pipe','inherit']});let got='';p.stdout.on('data',d=>got+=d);p.stdin.end(JSON.stringify(ids.filter((_,i)=>i%n===k)));
    p.on('close',code=>{if(code)return no(new Error(kind+' stopped'));Object.assign(out,JSON.parse(got));ok();});
  })));
  return out;
}
const python=(...a)=>{const r=spawnSync('python3',[at('./resort.py'),...a],{encoding:'utf8',maxBuffer:1e8,stdio:['ignore','pipe','inherit']});if(r.status)throw new Error('tools/resort.py stopped');return JSON.parse(r.stdout.trim().split('\n').at(-1));};
const count=list=>Object.entries(list.reduce((n,w)=>({...n,[w]:(n[w]||0)+1}),{})).map(([w,n])=>`${n} ${w}`).join(', ')||'none';

if(process.argv[1]!==here);
else if(what==='--index')index();
else if(what==='--furnish'||what==='--ways'){
  const ids=JSON.parse(readFileSync(0,'utf8')), {RESORTS}=await import('../public/resorts.js'), rows=new Map(RESORTS.flatMap(r=>r.trails).map(t=>[t[0],t])), out={};
  if(what==='--ways'){const {check}=await import('./joins.mjs');for(const id of ids)try{out[id]={skip:await check(id)};}catch(e){out[id]={no:e.message.split(': ')[1]};}}
  else{
    const {furnish}=await import('./features.mjs'), {forget,loadRun}=await import('../public/course.js');
    for(const id of ids)try{const put=await furnish(rows.get(id));forget(id,put);out[id]={no:await inspect(rows.get(id)),n:put.features.length,pipe:put.features.some(f=>f.kind==='pipe')};}catch(e){out[id]={no:'setting out failed: '+e.message};}
  }
  process.stdout.write(JSON.stringify(out));
}else{
  const start=Date.now(), set=read(at('./resorts.json'))[what];if(!set)throw new Error('No entry for '+what+' in tools/resorts.json');
  let sum=python(what);index();
  console.error('setting out and riding every trail');
  const made=await spread('furnish',read(file(what)).trails.map(t=>t[0])), drop=Object.fromEntries(Object.entries(made).filter(([,m])=>m.no).map(([id,m])=>[id,m.no]));
  if(Object.keys(drop).length)sum=python(what,'--drop',JSON.stringify(drop));index();
  console.error('riding every way down to the base');
  const book=read(file(what)), ways=await spread('ways',Object.keys(book.joins)), broken=Object.keys(ways).filter(id=>ways[id].no);
  // A way down that can't be ridden ends where its own trail ends. Ways that ran over it change too, so ride them again.
  for(const [id,w] of Object.entries(ways))if(w.skip?.length)book.skip[id]=w.skip;
  for(const id of broken)delete book.joins[id];
  writeFileSync(file(what),JSON.stringify(book));index();
  const again=broken.length?await spread('ways',Object.keys(book.joins)):{};let bad=0;for(const [id,w] of Object.entries(again)){if(w.no){delete book.joins[id];bad++;}else if(w.skip.length)book.skip[id]=w.skip;else delete book.skip[id];}
  writeFileSync(file(what),JSON.stringify(book));index();
  const land=book.trails.map(t=>readFileSync(at(`../public/land/${t[0]}.js`))), size=gzipSync(readFileSync(at(`../public/maps/${what}.js`))).length, wantPark=Object.keys(set.parks||{}).length;
  const all=Object.values(ways).flatMap(w=>w.skip||[]).length, parks=book.trails.filter(t=>t[9]==='park'||t[9]==='pipe'), bare=parks.filter(t=>!made[t[0]].n).map(t=>t[2]);
  const faults=[book.trails.length<20&&'under 20 trails',Object.keys(drop).length>book.trails.length*.12&&'too many trails failed',parks.length<wantPark&&`${wantPark-parks.length} park(s) missing`,bare.length&&'nothing to ride in: '+bare.join(', '),bad&&bad+' ways down still broken',size>60000&&'map too big'].filter(Boolean);
  console.log([`${faults.length?'LOOK AT':'PASS'} ${set.name}: ${book.trails.length} trails, ${sum.km} km, ${sum.lifts} lifts, in ${Math.round((Date.now()-start)/1000)} s`,
    ...faults.map(f=>'  ! '+f),`  parks: ${parks.map(t=>`${t[2]} (${t[11]}, ${made[t[0]].n})`).join(', ')||'none'}`,
    `  sides: ${count(book.trails.map(t=>t[8]))}`,`  left out: ${count(Object.entries(sum.left_out).flatMap(([w,n])=>Array(n).fill(w)))}`,
    `  joined to another: ${Object.keys(book.joins).length}, not joined because of a fault: ${broken.length}, jumps left out on them: ${all}`,
    `  ground ${(land.reduce((n,l)=>n+gzipSync(l).length,0)/1e6).toFixed(1)} MB sent if you rode them all, map ${Math.round(size/1000)} KB`].join('\n'));
}
