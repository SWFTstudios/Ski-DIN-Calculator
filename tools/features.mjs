/* Sets out the jumps, rails, moguls and powder on Ruka's slopes and Tremblant's trails, and writes them into each file in public/land/.
   The slopes are real. These features are ours, so each one is tried out by riding it here, and kept only where the hill's own speed carries
   you to a clean landing. The four runs written out in course.js are left alone.

       node tools/features.mjs ruka          (after `python3 tools/terrain.py ruka`; `tremblant` works the same, and one run's name does only that run) */
import {readFileSync,writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {makeCourse,loadRun,TRAIL as RUNS} from '../public/course.js';
import {SLOPES} from '../public/ruka.js';
import {TRAILS} from '../public/tremblant.js';
import {RESORTS} from '../public/resorts.js';
import {spawn,advance} from '../public/freeride.js';
import {VENUES} from './venues.mjs';

const SIZES={
  XL:[[3,24,20],[2.7,23,18],[2.4,21,16]].map(([h,angle,table])=>({h,angle,table,land:50,width:9})),
  L:[[1.9,17,12],[1.7,16,10],[1.5,15,9]].map(([h,angle,table])=>({h,angle,table,land:38,width:7})),
  M:[[1.35,14,9],[1.2,13,8],[1.1,13,6]].map(([h,angle,table])=>({h,angle,table,land:32,width:6})),
  S:[[.8,12,5],[.7,11,4],[.55,10,3],[.45,9,2]].map(([h,angle,table])=>({h,angle,table,land:22,width:5}))
};
// Real lengths, in metres: see `bar` in course.js.
const RAILS={
  box:{name:'Butter box',colour:'#23a36b',w:1.8,box:true,h:.35,parts:[['down',9]]}, flat:{name:'Flat box',colour:'#1b7fd1',w:.6,box:true,parts:[['down',8]]},
  rail:{name:'Flat rail',colour:'#e8452b',parts:[['down',10]]}, kink:{name:'Down-flat-down',colour:'#d53b7a',parts:[['down',4.5],['flat',3.5],['down',4.5]]},
  tube:{name:'Long tube',colour:'#51657f',w:.4,tube:true,parts:[['down',16]]}
};
// What each kind of slope gets, in order down the hill. A pair sits side by side. A name in lower case is a rail.
const PLAN={
  green:['S','box'], blue:['roll','S','box','M|S','roll','S'], red:['M|S','L|M|S',['flat','rail'],'M|S','M|S','S'], black:['M|S','M|S','S'], free:['S','M|S'],
  park:[['flat','rail'],['M|S','L|M|S'],['M|S','L|M|S'],['tube','kink'],['M|S','L|M|S'],['M|S','L|M|S']]
};
const TITLE={S:['Side hit','Small table','Roadside hit'],M:['Medium table','Forest medium','Lower medium','Last medium'],L:['Big table','Lower booter','Last booter'],XL:['Money booter','Pro table','Last money booter']};

// Tremblant's trails are measured as wide as they are, so the plan follows the kind of trail as well as its colour.
const KIND={green:'green',blue:'blue',black:'red',double:'black',glade:'glade',mogul:'mogul',park:'park',top:'top',bowl:'bowl',pipe:'pipe'};
// A resort's terrain park is one of these over and over, from top to bottom.
const PARK={S:['box','S','rail','S'],M:[['flat','box'],['S','M|S'],'tube',['S','M|S']],L:[['flat','kink'],['M|S','L|M|S'],['tube','rail'],['M|S','L|M|S']],XL:[['flat','rail'],['L|M|S','XL|L|M'],['tube','kink'],['L|M|S','XL|L|M'],['M|S','XL|L|M']]};
Object.assign(PLAN,{glade:['S'],bowl:['S','S'],pipe:[],mogul:[],top:['S','M|S','S','M|S','S','M|S','S'],small:['box','S','box','S','rail','S']});

export function plan(slope){
  const [id,,,colour,,,,,side,kind,,size]=slope, run=side?{...RUNS[id],width:landOf(id).width}:RUNS[id], level=!side?colour:kind==='park'&&colour==='green'?'small':KIND[kind||colour];
  // The groomer leaves strips of powder along the trees. Slopes that are never groomed are deep from side to side.
  // Vuosseli FreeRide joins the groomed Vuosseli slope after 390 m.
  const plain=makeCourse({...run,features:[],powder:[]}), tight=(a,b)=>{let w=99;for(let s=a;s<=b;s+=4)w=Math.min(w,plain.half(s));return w;};
  const end=run.finish, h=Math.floor(plain.half(end/2)), deep=end<300?12:8, powder=side?snowfall(plain,end,level):level==='free'?[[14,id==='rukafree'?390:end-24,-h,h,1]]:[.16,.42,.68].map((k,i)=>{const a=Math.round(end*k),b=a+Math.round(Math.min(110,end*.2));return i%2?[a,b,-h,deep-h,1]:[a,b,h-deep,h,1];});
  const bare=makeCourse({...run,features:[],powder}), out=[], used={};
  const go=(c,s,x,v,level='advanced')=>{const p=Object.assign(spawn(c,s,x),{going:true,v,level,grade:c.pitch(s)});p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};
  const speed=[];{const p=go(bare,4,0,2);for(let t=0;!p.done&&t<500;t+=1/120){advance(p,bare,1/120);speed[p.s|0]??=p.v;}}
  const at=s=>{while(speed[s|0]===undefined)s--;return speed[s|0];};
  const name=(kind,list)=>{const n=used[kind]=(used[kind]||0)+1;return list[n-1]||`${list[0]} ${n}`;};
  const lands=(f,k)=>{ // how far down the landing you touch, or NaN
    const c=makeCourse({...run,features:[f],powder}), g=c.features[0], p=go(c,f.s-15,f.x,at(f.s-15)*k);let air=false;
    for(let i=0;i<1500&&p.s<f.s+g.end+25;i++){advance(p,c,1/120);if(p.surface==='air'&&p.s>f.s+g.lip)air=true;else if(air)return p.stats.falls?NaN:(p.s-f.s-g.knuckle)/f.land;if(p.stats.falls)return NaN;}
    return NaN;
  };
  const slides=f=>{const c=makeCourse({...run,features:[f],powder}), g=c.features[0], p=go(c,f.s-15,f.x,at(f.s-15),'beginner');let on=false;
    for(let i=0;i<1500&&p.s<f.s+g.end+20;i++){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);on||=!!p.rail;}return on&&!p.stats.falls&&p.s>=f.s+g.end;};
  const one=(want,s,x)=>{
    if(side&&Math.abs(x)+3.6>tight(s-16,Math.min(end,s+70)))return;
    if(RAILS[want]){const {name:n,...r}=RAILS[want],f={kind:'rail',name:n,s,x,...r};return at(s-15)>6&&slides(f)&&f;}
    for(const size of want.split('|'))for(const shape of SIZES[size]){
      const f={kind:'jump',name:'',size,s,x,...shape}, into=lands(f,1);
      if(into>.12&&into<.44&&!Number.isNaN(lands(f,.85))&&!Number.isNaN(lands(f,1.1)))return f;
    }
  };
  const long=f=>makeCourse({...run,features:[f],powder}).features[0].end;
  if(VENUES[id])out.push(...VENUES[id].features);
  else if(level==='pipe'){ // As low on the trail as it fits, where it is steep enough to carry you from wall to wall.
    for(const long of [180,150,120])for(let s=end-long-46;s>46&&!out.length;s-=10){
      const fall=(bare.base(s+10)-bare.base(s+long-10))/(long-20);if(fall<.13||tight(s-10,s+long+10)<20)continue;
      const f={kind:'pipe',name:'Superpipe',s,x:0,long}, c=makeCourse({...run,features:[f],powder});
      if([false,true].every(board=>[-3,0,3].every(x=>{const p=go(c,4,x,2,'beginner');p.board=board;for(let t=0;!p.done&&t<300;t+=1/120)advance(p,c,1/120);return p.done&&!p.stats.falls;})))out.push(f);
    }
  }else if(level==='mogul'){ // As high as they can be with a straight line down them still rideable.
    // If they can't fill the trail, they fill the half of it where they can.
    for(const [h,a,b] of [[0,1],[.45,1],[0,.5]].flatMap(([a,b])=>[.45,.35,.25,.18].map(h=>[h,56+Math.round((end-116)*a),56+(end-116)*b]))){
      const w=Math.floor(tight(a-16,b))-1.7, count=Math.floor((b-a-6)/7), cols=Math.max(2,Math.round(w*2/6)+1);
      const field=Array.from({length:cols},(_,i)=>({kind:'roller',name:'Moguls',s:a+(i%2)*3.5,x:Math.round((-w+2*w*i/(cols-1))*10)/10,h,long:7,count,width:3.4,soft:2.4}));
      const c=makeCourse({...run,features:field,powder});
      if([false,true].every(board=>[-3,0,3].every(x=>{const p=go(c,4,x,2,'beginner');p.board=board;for(let t=0;!p.done&&t<300;t+=1/120)advance(p,c,1/120);return p.done&&!p.stats.falls;}))){out.push(...field);break;}
    }
  }else if(id==='ruka3'){ // the bump run
    for(const [i,x] of [-9,-3,3,9].entries())out.push({kind:'roller',name:'Moguls',s:70+(i%2)*3.5,x,h:.45,long:7,count:22,width:3.4,soft:2.4});
  }else{
    const line=PARK[size], todo=line?Array.from({length:Math.max(0,Math.min(14,Math.floor((end-110)/70)))},(_,i)=>line[i%line.length]):end<200?[]:PLAN[level], room=(end-60-60)/todo.length;let next=level==='green'?50:62, side=1;
    for(const [i,want] of todo.entries()){
      if(want==='roll'){const s=Math.max(next,Math.round(60+room*i));if(s+45>end-55)continue;out.push({kind:'roller',name:name('roll',['Rollers','Low rollers']),s,x:0,h:.6,long:15,count:2,width:14,soft:3});next=s+60;continue;}
      const s0=Math.max(next,Math.round(60+room*i)), half=side?tight(s0,Math.min(end,s0+90)):bare.half(end/2), pair=Array.isArray(want), x=pair?half>17?7:half>12||!side?6:5:Math.round(half*.34);
      for(let s=Math.max(next,Math.round(60+room*i));s<end-85;s+=6){
        // Where a trail is too narrow for two side by side, build the first that fits, in the middle.
        const got=pair&&side&&half<10?want.map(w=>one(w,s,0)).filter(Boolean).slice(0,1):pair?want.map((w,k)=>one(w,s,k?-x:x)).filter(Boolean):[one(want,s,x*side)].filter(Boolean);
        if(got.length<(pair&&!(side&&half<10)?2:1))continue;
        for(const f of got)if(f.kind==='jump')f.name=name(f.size,TITLE[f.size]);
        const stop=Math.max(...got.map(f=>f.s+long(f)));if(stop>end-40)break;
        out.push(...got);next=Math.round(stop)+42;side=-side;break;
      }
    }
  }
  if(side&&!VENUES[id]){ // Then the whole trail, from both sides of it: whatever trips a rider on the way comes out again.
    for(let left=out.length;left>0;left--){
      const c=makeCourse({...run,features:out,powder});let fell=0;
      for(const board of [false,true])for(const x of [-3,0,3]){const p=go(c,4,x,2,'beginner');p.board=board;for(let t=0;!p.done&&!p.stats.falls&&t<500;t+=1/120){p.move=p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;advance(p,c,1/120);}if(p.stats.falls||!p.done)fell=Math.max(fell,p.s);}
      if(!fell)break;
      const i=out.reduce((a,f,i)=>f.s<fell&&(a<0||f.s>=out[a].s)?i:a,-1);if(i<0)break;out.splice(i,1);
    }
  }
  return {features:out,powder:VENUES[id]?VENUES[id].powder||[]:powder};
}
// The groomer leaves strips of powder along the trees of a wide trail. Glades are never groomed.
function snowfall(c,end,level){
  if(level==='glade'){ // Deep snow stops you where it is nearly flat, so there the way is ridden in already.
    const deep=[];let from=0;for(let s=14;s<=end-20;s+=2){const steep=s<end-20&&(c.base(Math.max(0,s-14))-c.base(s+14))/28>.17;if(steep)from||=s;else if(from){if(s-from>30)deep.push([from,s,-9,9,1]);from=0;}}
    return deep;
  }
  if(level==='bowl'){ // Nobody grooms a bowl: deep from side to side, except where it is too flat to get through that.
    const deep=[];let from=0;for(let s=14;s<=end-20;s+=2){const steep=s<end-20&&(c.base(Math.max(0,s-14))-c.base(s+14))/28>.2;if(steep)from||=s;else if(from){if(s-from>30){let w=99;for(let q=from;q<=s;q+=4)w=Math.min(w,c.half(q));w=Math.floor(w);deep.push([from,s,-w,w,1]);}from=0;}}
    return deep;
  }
  if(level==='mogul'||level==='pipe'||end<200)return [];
  return [.16,.42,.68].map((k,i)=>{const a=Math.round(end*k), b=a+Math.round(Math.min(110,end*.2));let h=99;for(let s=a;s<=b;s+=4)h=Math.min(h,c.half(s));h=Math.floor(h);
    return h<10?null:i%2?[a,b,-h,5-h,1]:[a,b,h-5,h,1];}).filter(Boolean);
}
const here=fileURLToPath(import.meta.url), file=id=>new URL(`../public/land/${id}.js`,import.meta.url);
const landOf=id=>{const t=readFileSync(file(id),'utf8');return JSON.parse(t.slice(t.indexOf('export default ')+15,t.lastIndexOf(';')));};
const ALL=[...SLOPES,...TRAILS,...RESORTS.flatMap(r=>r.trails)], what=process.argv[2]||'ruka';
const jobs=what==='tremblant'?TRAILS:SLOPES.filter(t=>RUNS[t[0]].name===`Ruka by night · ${t[2]}`&&!['rukafis','rukavuosseli','rukapark','rukalong'].includes(t[0]));
// Works out what goes on one trail and writes it into the trail's own file.
export async function furnish(slope){
  await loadRun(slope[0]);const put=plan(slope), old=readFileSync(file(slope[0]),'utf8');
  const cut=old.indexOf('export default '), land=JSON.parse(old.slice(cut+15,old.lastIndexOf(';'))), {heights,...rest}=land;
  writeFileSync(file(slope[0]),old.slice(0,cut)+'export default '+JSON.stringify({...rest,...put}).slice(0,-1)+',\n"heights":"'+heights+'"};\n');
  return put;
}
if(process.argv[1]===here&&ALL.some(t=>t[0]===what)){
  const put=await furnish(ALL.find(t=>t[0]===what));console.log(what.padEnd(10),put.features.map(f=>`${f.s} ${f.name}${f.size?' '+f.size:''}`).join(', '));
}else if(process.argv[1]===here){
  const left=[...jobs];await Promise.all(Array.from({length:availableParallelism()},async()=>{for(let t;t=left.shift();)await new Promise((ok,no)=>execFile(process.execPath,[here,t[0]],(e,o)=>{if(e)return no(e);process.stdout.write(o);ok();}));}));
}
