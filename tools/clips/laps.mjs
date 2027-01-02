/* Follow-cam laps: a long film of park laps with one filmer riding behind, every trick at a set moment.
     node tools/clips/laps.mjs [take]        rides the takes without filming, and prints when each feature is met against when it should be
     LIST=laps N=4 node tools/clips/film.mjs <out> 1440 1080 60 1 [takes]    then tools/clips/laps.sh joins them
   A take is [id, from, to, rider, sky, hill, [[moment, feature, size, paint, move, more], …]]. Moments are seconds of the whole film. Each feature is set down the hill so
   that it is met at its moment, so the park and the cut come out of the same list. Everything in it is a park anybody can build in the game. */
import {ride} from './ride.mjs';import {MOVES} from '../../public/movelist.js';import {item,reach,PIECES} from '../../public/parks.js';
const BLUE=1,GREEN=3,STEEL=5;
// In the air (jump) or onto steel.
export const TAKES=[
  ['01',0,16.55,1,'cloudy','a',[[1.75,'i',1,BLUE,'front-swap',{v:11}],[5.9,'n',1,BLUE,'tube-270-out',{v:11}],[10.35,'k',0,STEEL,'blind-swap',{v:12}],[13.2,'n',0,BLUE,'pretzel-270',{v:12,lead:.8}],[15.1,'i',0,BLUE,'270-out',{x:1.5,lead:.6}]],'slash'],
  ['02',16.55,31.2,1,'cloudy','a',[[17.1,'y',2,BLUE,'front-swap'],[21.6,'k',1,STEEL,'front-swap'],[26.2,'n',0,BLUE,'pretzel-270'],[29.65,'d',2,BLUE,'blind-swap']],'slash'],
  ['03',31.2,33.45,1,'cloudy','a',[[31.7,'d',2,BLUE,'270-out']],'slash',{cam:1,end:'whip'}],
  ['04',33.45,49,1,'cloudy','a',[[34.9,'k',1,STEEL,'one-ski'],[38.75,'k',1,STEEL,'front-swap'],[43.4,'n',1,BLUE,'front-swap'],[47.05,'i',1,BLUE,'pretzel-270']],'slash',{end:'whip'}],
  ['05',49,60.2,1,'clear','b',[[52,'a',2,0,'cork-900-mute'],[56.8,'a',2,0,'cork-900-mute']],'ride'],
  ['06',60.2,73.6,1,'clear','b',[[61.6,'a',2,0,'cork-900-mute'],[67.5,'a',1,0,'cork-720-tail',{v:13.5}],[71.1,'h',1,GREEN,'gap-270-swap',{v:10,lead:.7}]],'ride'],
  ['07',73.6,79,1,'clear','b',[[76.3,'a',2,0,'cork-1080-mute',{v:13.5}]],'ride',{cam:1}],
  ['08',79,94.4,1,'clear','b',[[79.6,'a',2,0,'cork-1080-mute',{v:13.5}],[85.6,'a',1,0,'rodeo-540-mute',{v:13.5}],[89.3,'h',1,GREEN,'pedaling',{v:10,lead:.7}],[92.45,'i',1,BLUE,'one-ski-swap']],'slash'],
  ['09',94.4,97,1,'clear','a',[[95.3,'i',2,BLUE,'270-out']],'ride'],
  ['10',97,99.2,1,'clear','a',[[97.3,'h',0,BLUE,'gap-270-on']],'slash',{cam:1}],
  ['11',99.2,106.8,1,'clear','a',[[103.75,'f',0,GREEN,'front-swap']],'ride'],
  ['12',106.8,115.8,1,'clear','a',[[107.35,'f',0,GREEN,'front-swap'],[112.35,'i',1,BLUE,'blind-swap']],'slash'],
  ['13',115.8,122.6,1,'clear','a',[[116.5,'n',1,BLUE,'one-ski'],[121.2,'y',2,BLUE,'rail-perfect']],'ride',{cam:1}],
  ['14',122.6,128.2,2,'clear','b',[[126.2,'c',0,0,'misty-540-safety']],'ride'],
  ['15',128.2,135,2,'clear','b',[[129.2,'c',0,0,'misty-540-safety'],[132.85,'i',1,BLUE,'pretzel-270',{x:5}]],'ride'],
  ['16',135,148.2,2,'clouds','a',[[138.1,'d',2,STEEL,'blind-swap',{v:11}],[142.7,'d',0,BLUE,'tube-heels',{v:12}],[144.85,'G',0,BLUE,'one-ski-swap',{v:12,lead:.7}],[147.45,'G',0,BLUE,'one-ski',{x:1.5,lead:.6}]],'slash',{cam:1}],
  ['17',148.2,155.2,2,'clouds','a',[[148.55,'d',2,STEEL,'front-swap'],[152.95,'i',2,BLUE,'front-swap']],'ride'],
  ['18',155.2,162,2,'clouds','a',[[156.6,'i',2,BLUE,'one-ski-swap'],[159.4,'c',0,0,'cork-540-mute']],'ride',{cam:1}],
  ['19',162,172.4,2,'clouds','b',[[163.5,'e',0,GREEN,'rail-360-tail'],[168.85,'G',0,BLUE,'one-ski-swap',{x:0}]],'slash',{end:'whip'}],
  ['20',172.4,184.6,2,'clouds','b',[[173,'a',2,0,'backflip-mute'],[178.8,'a',1,0,'cork-900-safety',{v:13.5}],[182.2,'a',2,0,'rodeo-540-mute']],'ride'],
  ['21',184.6,218.6,2,'clear','b',[[185.5,'a',2,0,'rodeo-540-mute'],[191.6,'a',2,0,'cork-900-mute'],[198,'a',2,0,'cork-900-safety'],[204,'a',2,0,'cork-720-japan'],[208.4,'a',2,0,'cork-720-japan'],[213.05,'h',1,GREEN,'gap-270-swap',{v:10,lead:.7}],[216.4,'d',2,STEEL,'blind-swap']],'slash',{end:'whip'}],
  ['22',218.6,229,2,'clear','c',[[219.7,'d',1,STEEL,'front-swap',{v:13}],[222.4,'a',1,0,'cork-540-mute',{v:13.5}],[226,'a',2,0,'cork-720-tail']],'ride'],
  ['23',229,244.2,2,'clear','b',[[231.5,'a',1,0,'cork-900-mute',{v:13.5}],[234.8,'a',2,0,'cork-900-mute'],[240.8,'a',2,0,'cork-540-mute',{x:0}]],'ride',{cam:1}],
  ['24',244.2,257.66,2,'clear','b',[[244.7,'a',2,0,'cork-540-mute'],[250.9,'h',1,GREEN,'gap-270-swap'],[254.25,'h',1,GREEN,'gap-270-swap']],'slash']
];
const NAME=Object.fromEntries(PIECES.map(p=>[p.id,p.name])),SNOW=new Set(['a','b','c']);
const LAST={slash:[[0,{to:0}],[.9,{move:.5}],[1.25,{move:0,gas:-1}],[1.9,{move:.2,gas:-.5}]],ride:[[0,{move:.3}],[.5,{move:-.35}],[1.3,{move:.4}],[2.3,{move:-.4}],[3.3,{move:.35}]]};
export function build([id,from,to,,,hill,list,last]){
  const lead=list[0][0]-from+.6,first=SNOW.has(list[0][1])?1.8:1.2;
  const v0=k=>list[k][5]?.v||(SNOW.has(list[k][1])?12:list[k][1]==='h'?9:9.5);
  const at=[Math.ceil(46+v0(0)*lead)],seen={},names=list.map(([,p])=>{const n=seen[p]=(seen[p]||0)+1;return NAME[p]+(n>1?' '+n:'');});
  const park=()=>({hill,items:list.slice(0,at.length).map(([,p,z,c],i)=>item(p,at[i],list[i][5]?.x||0,z,c))});
  const line=n=>list.slice(0,n).map(([,p,,,move,more],i)=>({move,on:names[i],v:v0(i),...(i?{}:{run:Math.max(.6,lead-first)}),...(i===list.length-1?{drive:LAST[last]}:{}),...more,...(more?.off?{x:(more.x||0)+more.off}:{})}));
  // When the rider gets to each feature: off the lip, or down on the steel.
  const met=(r,n)=>{const T=[];for(const [t,surface,s] of r.marks){const k=T.length;if(k>=n)break;const snow=SNOW.has(list[k][1]);if(s>at[k]-1&&(snow?surface==='air':/rail|box/.test(surface)))T.push(t);}return T;};
  let r,T;
  for(let n=1;n<=list.length;n++){
    if(n>1)at.push(Math.round(at[n-2]+Math.max(20,(list[n-1][0]-list[n-2][0])*11)));
    if(n===1)continue;
    // Tried all along the hill round the likely place: on time, standing up, and with the trick it should be.
    const q=list[n-1],w=list[n-2],near=at[n-2]+((q[5]?.x||0)===(w[5]?.x||0)?Math.ceil(2*(reach(item(w[1],0,0,w[2])).long+2.1))/2:4),guess=Math.max(near,at[n-1]),gap=q[0]-list[0][0],says=MOVES.find(m=>m.id===q[4]).says;let best=null;
    const look=s=>{if(s<near||s>1000)return;at[n-1]=s;try{r=ride(park(),line(n),{ride:q[0]-from+7});}catch{return;}T=met(r,n);if(T.length<n)return;
      const err=gap-T[n-1]+T[0],done=r.said.filter(o=>o[0]>T[n-1]).map(o=>o[1]).join(' '),bad=Math.abs(err)*(err<0?1.3:1)+(r.fell?5:0)+(says?.test(done)?0:.35);if(!best||bad<best.bad)best={bad,at:s};};
    for(let d=0;d<=36;d+=2){look(guess+d);if(d)look(guess-d);}
    for(const d of [-1,1,-.5,.5])look((best?.at??guess)+d);
    at[n-1]=best?.at??guess;
  }
  r=ride(park(),line(list.length),{ride:to-from+6});T=met(r,list.length);
  return {id,from,to,park:park(),line:line(list.length),run:r.run,start:+(T[0]-(list[0][0]-from)).toFixed(3),off:list.map(([t],i)=>+((T[i]??99)-T[0]-t+list[0][0]).toFixed(2)),T,...r};
}
/* Lands every trick on its moment to the hundredth: where the park left a few tenths too many between two features, time runs a little faster while the rider
   only glides from one to the next. `ramp` is the speed ramp of the film editor (studio.js). */
const MOST=1.5;
export function ramps(b,list){
  const out=[];let worst=1,late=0;
  list.forEach(([t],k)=>{if(!k||!b.T[k])return;const more=b.T[k]-b.T[k-1]-t+list[k-1][0]+late;if(Math.abs(more)<.02){late=more;return;}
    const down=b.marks.find(m=>m[0]>b.T[k-1]&&m[1]==='snow')?.[0]??b.T[k-1]+.5, a=Math.min(down+.15,b.T[k]-.9),z=b.T[k]-.3,w=z-a,q=w*.2;
    let lo=.6,hi=MOST;const film=f=>(w-2*q)/f+2*q*(Math.abs(f-1)<1e-4?1:Math.log(f)/(f-1));for(let i=0;i<40;i++){const f=(lo+hi)/2;if(film(f)>w-more)lo=f;else hi=f;}
    late=more-w+film(lo);worst=Math.max(worst,lo);out.push([a,1],[a+q,lo],[z-q,lo],[z,1]);});
  return {late,ramp:out.map(([t,f])=>[+t.toFixed(3),+f.toFixed(3)]),worst};
}
const WHO={1:{kit:'stealth',wear:{hat:'helmet',helmet:'#141517',jacket:'#1e2024',pants:'#191a1d',mitts:'#17181a',deck:'#e9e7e0',ink:'#17181a',lens:'#c9ced2'}},2:{kit:'puffer',wear:{hat:'helmet',helmet:'#141517',jacket:'#17181b',second:'#6d7178',pants:'#17181a',mitts:'#17181a',mask:'#17181a',deck:'#e8862a',ink:'#e9c42e',lens:'#c9ced2'}}};
// The light of each part of the day: thin cloud in the morning, then a deep blue sky, and broken cloud after lunch.
const SKY={cloudy:{time:'morning',sky:'broken',fx:'lap',tune:{light:.12}},clear:{time:'morning',sky:'blue',fx:'lap',tune:{light:.16,contrast:.1}},clouds:{time:'morning',sky:'broken',fx:'lap',tune:{light:.1}}};
/* Where the filmer is: behind on the way in, then right beside you, low, looking up. [seconds from the feature, degrees round you, metres away, lens above the snow] */
const RAIL=[[-1.5,-16,4.2,.8],[-.25,-40,2.3,.5],[.5,-62,1.9,.45],[1.3,-50,2.4,.6],[2.2,-20,4.4,.9]],AIR=[[-1.5,-12,3.4,.7],[-.2,-16,2,.45,.4],[.5,-36,1.8,.3,1],[1.5,-48,1.8,.3,1],[2.1,-36,2.5,.5,.3],[3,-16,4.4,.9]];
function round(list,side=-1){const out=[];list.forEach(([t,p,,,,more],i)=>{const before=list[i-1]?.[0]??-9,after=list[i+1]?.[0]??1e9,w=more?.cam??side;for(const [d,a,...rest] of SNOW.has(p)?AIR:RAIL)if(!(d<-.3&&t+d<before+1.9)&&!(d>1.2&&t+d>after-.5))out.push([t+d,a*w,...rest]);});return out.sort((a,b)=>a[0]-b[0]);}
export const filmed=t=>{const b=build(t),{ramp,late}=ramps(b,t[6]),{fx,...air}=SKY[t[4]],long=t[2]-t[1];
  const clip={from:b.start,to:b.start+long+4,rate:1,cam:'follow',look:[0,0],size:0,shake:.6,filmer:{who:'legend',gear:'superwide',side:t[8]?.side||'auto',tricks:{},keys:[...(t[9]||[]).map(([at,...k])=>[at-t[1]+b.start,...k]),...round(t[6].map((q,i)=>[b.T[i],...q.slice(1)]),t[8]?.cam)].map(([at,ang,dist,high,size])=>({t:+at.toFixed(2),ang,dist,high,size:size||0}))}};
  if(ramp.length)clip.ramp=ramp;
  // Snow on the lens, or a whip of the camera, hides the cut.
  const end=b.T.at(-1)+t[2]-t[6].at(-1)[0]-late,hide=t[7]==='slash'?t[8]?.end||'snow':t[8]?.end;if(hide)clip.hits=[{t:+(end-(hide==='snow'?.3:.14)).toFixed(3),kind:hide}];
  return {id:t[0],long,job:{run:b.run,line:b.line,seed:7,ride:Math.ceil(b.start+long+5),poles:true,level:'intermediate',clean:1,plain:1,hit:1,lamp:0,grade:'film',...WHO[t[3]],...air,fx,clips:[clip]}};};
const all=process.argv[1]===new URL(import.meta.url).pathname;
export const CUT=all?[]:TAKES.filter(t=>!process.argv[8]||process.argv[8].split(',').includes(t[0])).map(filmed);
if(process.argv[1]===new URL(import.meta.url).pathname)for(const t of TAKES.filter(t=>!process.argv[2]||process.argv[2].split(',').includes(t[0]))){let b;try{b=build(t);}catch(e){console.log(t[0],e.message);continue;}console.log(b.id,'faster',ramps(b,t[6]).worst.toFixed(2),'start',b.start,'off',b.off.join(' '),b.fell?'FELL '+b.fell+' of '+(b.start+b.to-b.from).toFixed(1):'','at',b.park.items.map(i=>i.s).join(' '),'end',b.end,'\n   ',b.said.map(q=>q[1]).filter(q=>/\+/.test(q)).join(' | '));}
