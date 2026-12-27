/* The test rider for worlds people build: rides at every piece on the mountain and says how it went. It runs beside the game as a worker, so building
   never waits for it, and the tests call check() directly. No graphics in here. */
import {spawn,advance,along} from './freeride.js';
import {pieceOf,wayAt,routeAt,routeX,decode,rideable} from './realm.js';
import {loadRun,makeCourse,wayOf} from './course.js';
const round=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* Speed at each metre down each route, in m/s, for someone who lets it run: the hill pulls, the snow and the air hold back. */
export function paces(course,w){
  return w.routes.map((_,r)=>{const v2=[16], x=s=>routeX(w,r,s), y=s=>course.ground(s,x(s));let was=y(130);
    for(let s=135;s<course.length-200;s+=5){const now=y(s), l=Math.hypot(5,x(s)-x(s-5)), v=v2.at(-1);v2.push(Math.max(16,Math.min(900,v+2*(9.81*(was-now)-l*(.045*9.81+.0042*v)))));was=now;}
    return s=>Math.sqrt(v2[Math.max(0,Math.min(v2.length-1,Math.round((s-130)/5)))]);});
}
/* Ride at one piece: {says, speed, air, far}. `says` is 'good', 'miss' (never got on it or off it), 'hard' (fell) or 'rough' (off the routes, and it went wrong). */
export function trial(course,w,o,pace){
  const p0=pieceOf(o), way=wayAt(w,o), c=Math.cos(way), n=Math.sin(way), {r,off}=routeAt(w,o.s,o.x), on=Math.abs(off)<30, v=on?Math.min(30,pace[Math.max(0,r)](Math.min(o.s,w.drops.at(-1).s))):14;
  const run=p0.box(o.size)[0]+(p0.group==='Rails'?26:16), s0=o.s-run*c, x0=o.x-run*n, p=Object.assign(spawn(course,s0,x0),{going:true,own:true,level:'beginner',v,base:way});course.at(p);p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  const steel=p0.group==='Rails'&&course.rails.find(f=>f.giant&&Math.hypot(f.s-o.s,f.x-o.x)<1), pad=course.pads.find(q=>Math.hypot(q.s-o.s,q.x-o.x)<1), hits=pad?.hits, end=p0.box(o.size)[1];
  let air=0, fly=0, far=0, got=false, from=0, long=0;
  for(let t=0;t<34;t+=1/60){
    const u=(p.s-o.s)*c+(p.x-o.x)*n, e=(p.x-o.x)*c-(p.s-o.s)*n;
    if(p.rail)p.move=Math.max(-1,Math.min(1,-(p.tip*3+p.tipV*.9)));else if(p.surface==='air')p.move=0;else p.move=Math.max(-1,Math.min(1,2.2*round(way+Math.atan2(-e,25)-p.base-p.turn)));
    advance(p,course,1/60,false);
    if(steel&&p.rail===steel){got=true;far=along(steel,p)/steel.off;}
    if(pad&&(pad.hits>hits||pad.kind==='boost'&&u>end))got=true;
    if(p.surface==='air'){if(!fly)from=u;fly+=1/60;}else{if(fly>.25&&fly>air){air=fly;long=u-from;if(p0.group==='Jumps')got=true;}fly=0;if(got&&!p.rail&&u>end-30&&(p0.group!=='Boosts'||air>0||pad?.kind==='boost'))break;}
    if(p.stats.falls||u>end+260)break;
  }
  const fell=p.stats.falls>0||p.down>0, smash=!steel&&!pad&&p0.group==='Boosts';
  const says=fell?(on?'hard':'rough'):steel&&far<.9||!got&&!smash?(on?'miss':'rough'):'good';
  return {says,speed:v,air,far:Math.round(long)};
}
export const spot=o=>[o.id,o.s,o.x,o.size].join();
export async function check(run,heard=()=>{}){
  const w=decode(run);await loadRun(run);const course=makeCourse(wayOf(run)), pace=paces(course,w), out={};
  for(const o of w.items)if(rideable(o)){out[spot(o)]=trial(course,w,o,pace);heard(out);}
  return out;
}
// As a worker: a newer world always replaces the one being ridden.
if(typeof WorkerGlobalScope!=='undefined'&&self instanceof WorkerGlobalScope){
  let last='', busy=false;
  const go=async()=>{busy=true;while(last){const run=last;last='';try{
    const w=decode(run);await loadRun(run);const course=makeCourse(wayOf(run)), pace=paces(course,w), out={};
    for(const [i,o] of w.items.filter(rideable).entries()){out[spot(o)]=trial(course,w,o,pace);if(i%6===5){postMessage({run,out});await new Promise(r=>setTimeout(r));if(last)break;}}
    if(!last)postMessage({run,out,done:true});}catch(e){postMessage({run,error:String(e)});}}busy=false;};
  // Tries changes to one piece in turn and says which is the first that rides well: its place in the list, or -1.
  const cure=async({id,tries})=>{let cured=-1;try{for(const [i,[run,key]] of tries.entries()){const w=decode(run), o=w.items.find(o=>spot(o)===key);await loadRun(run);const course=makeCourse(wayOf(run));if(trial(course,w,o,paces(course,w)).says==='good'){cured=i;break;}}}catch{}postMessage({id,cured});};
  self.onmessage=e=>{if(e.data.tries)return cure(e.data);last=e.data;if(!busy)go();};
}
