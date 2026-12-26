/* Rides every way down that runs over several trails, and leaves out the jumps and rails that no longer fit there: you can come onto a trail
   faster than from its own start, and fly past a landing. The names go into SKIP in public/joins.js, as metres down the way and metres across.

       node tools/joins.mjs          (after `python3 tools/terrain.py joins` or a change to jumps or speed) */
import {readFileSync,writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {makeCourse,loadRun,RUNS} from '../public/course.js';
import {JOINS} from '../public/joins.js';
import {spawn,advance} from '../public/freeride.js';
const go=(c,s,x,v,level)=>{const p=Object.assign(spawn(c,s,x),{going:true,v,level,grade:c.pitch(s)});p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};
const steer=p=>{p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;};
// Which of these features don't fit the speed of the hill, each tried by itself.
export function misfits(c,bare){
  const speed=[], p=go(bare,4,0,2,'advanced');for(let t=0;!p.done&&t<900;t+=1/120){advance(p,bare,1/120);speed[p.s|0]??=p.v;}
  const at=s=>{while(speed[s|0]===undefined)s--;return speed[s|0];};
  return c.features.filter(f=>{
    if(!f.leg||f.kind==='roller'||f.bonk)return false;
    const p=go(c,f.s-15,f.x,at(f.s-15),f.kind==='rail'?'beginner':'advanced');let used=false;
    for(let i=0;i<1500&&p.s<f.s+f.end+25;i++){steer(p);advance(p,c,1/120);if(f.kind==='rail')used||=p.rail===f;else if(p.surface==='air'&&p.s>f.s+f.lip)used=true;else if(used)break;}
    const into=(p.s-f.s-f.knuckle)/f.land;return !used||p.stats.falls>0||f.kind==='jump'&&!(into>.06&&into<.54);
  });
}
// The first feature that trips a rider who lets it run, or null. `stuck` is set if they never get down.
function trip(c){
  for(const board of [false,true])for(const x of [-3,0,3]){
    const p=go(c,4,x,2,'beginner');p.board=board;for(let t=0;!p.done&&!p.stats.falls&&t<900;t+=1/120){steer(p);advance(p,c,1/120);}
    if(!p.done)return {stuck:!p.stats.falls,s:p.s};
  }
  return null;
}
const key=f=>f.s+','+f.x;
export async function check(id){
  await loadRun(id);const run=RUNS[id], c=makeCourse(run), out=misfits(c,makeCourse({...run,only:{features:[]}})).map(key);
  for(let i=0;i<20;i++){
    const now=makeCourse({...run,only:{features:c.features.filter(f=>!out.includes(key(f)))}}), bad=trip(now);if(!bad)return out;
    const f=now.features.filter(f=>f.s<bad.s).at(-1);if(bad.stuck||!f?.leg)throw new Error(`${id}: ${bad.stuck?'stuck':'fell'} at ${bad.s|0}`);
    out.push(key(f));
  }
}
const here=fileURLToPath(import.meta.url);
if(process.argv[1]===here){
  if(process.argv[2])console.log(JSON.stringify(await check(process.argv[2])));
  else{
    const left=Object.keys(RUNS).filter(k=>RUNS[k].legs&&k in JOINS), skip={}, file=new URL('../public/joins.js',import.meta.url), old=readFileSync(file,'utf8'), cut=old.indexOf('// Jumps and rails left out');
    const head=(cut<0?old.replace(/export const SKIP=.*\n/,''):old.slice(0,cut));writeFileSync(file,head+'// Jumps and rails left out\nexport const SKIP={};\n');
    await Promise.all(Array.from({length:availableParallelism()},async()=>{for(let id;id=left.shift();)await new Promise((ok,no)=>execFile(process.execPath,[here,id],(e,o)=>{if(e)return no(e);const list=JSON.parse(o);if(list.length)skip[id]=list;ok();}));}));
    writeFileSync(file,head+'// Jumps and rails left out of a way down, because you arrive too fast or too slow for them there. Made by tools/joins.mjs.\nexport const SKIP='+JSON.stringify(Object.fromEntries(Object.entries(skip).sort()))+';\n');
    console.log(Object.values(skip).flat().length+' left out on '+Object.keys(skip).length+' ways down');
  }
}
