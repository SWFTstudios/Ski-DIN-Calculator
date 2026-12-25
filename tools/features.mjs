/* Sets out the jumps, rails, moguls and powder on Ruka's slopes, and writes them into each file in public/land/.
   The slopes are real. These features are ours, so each one is tried out by riding it here, and kept only where the hill's own speed carries
   you to a clean landing. The four runs written out in course.js are left alone.

       node tools/features.mjs          (after `python3 tools/terrain.py ruka`) */
import {readFileSync,writeFileSync} from 'node:fs';
import {execFile} from 'node:child_process';
import {availableParallelism} from 'node:os';
import {fileURLToPath} from 'node:url';
import {makeCourse,loadRun,RUNS} from '../public/course.js';
import {SLOPES} from '../public/ruka.js';
import {spawn,advance} from '../public/freeride.js';

const SIZES={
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
const TITLE={S:['Side hit','Small table','Roadside hit'],M:['Medium table','Forest medium','Lower medium','Last medium'],L:['Big table','Lower booter','Last booter']};

export function plan(slope){
  const [id,,,level]=slope, run=RUNS[id];
  // The groomer leaves strips of powder along the trees. Slopes that are never groomed are deep from side to side.
  // Vuosseli FreeRide joins the groomed Vuosseli slope after 390 m.
  const end=run.finish, h=Math.floor(makeCourse({...run,features:[],powder:[]}).half(end/2)), deep=end<300?12:8, powder=level==='free'?[[14,id==='rukafree'?390:end-24,-h,h,1]]:[.16,.42,.68].map((k,i)=>{const a=Math.round(end*k),b=a+Math.round(Math.min(110,end*.2));return i%2?[a,b,-h,deep-h,1]:[a,b,h-deep,h,1];});
  const bare=makeCourse({...run,features:[],powder}), out=[], used={};
  const go=(c,s,x,v,level='advanced')=>{const p=Object.assign(spawn(c,s,x),{going:true,v,level,grade:c.pitch(s)});p.vy=v*p.grade/Math.hypot(1,p.grade);return p;};
  const speed=[];{const p=go(bare,4,0,2);for(let t=0;!p.done&&t<200;t+=1/120){advance(p,bare,1/120);speed[p.s|0]??=p.v;}}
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
    if(RAILS[want]){const {name:n,...r}=RAILS[want],f={kind:'rail',name:n,s,x,...r};return at(s-15)>6&&slides(f)&&f;}
    for(const size of want.split('|'))for(const shape of SIZES[size]){
      const f={kind:'jump',name:'',size,s,x,...shape}, into=lands(f,1);
      if(into>.12&&into<.44&&!Number.isNaN(lands(f,.85))&&!Number.isNaN(lands(f,1.1)))return f;
    }
  };
  const long=f=>makeCourse({...run,features:[f],powder}).features[0].end;
  if(id==='ruka3'){ // the bump run
    for(const [i,x] of [-9,-3,3,9].entries())out.push({kind:'roller',name:'Moguls',s:70+(i%2)*3.5,x,h:.45,long:7,count:22,width:3.4,soft:2.4});
  }else{
    const todo=PLAN[level], room=(end-60-60)/todo.length;let next=level==='green'?50:62, side=1;
    for(const [i,want] of todo.entries()){
      if(want==='roll'){const s=Math.max(next,Math.round(60+room*i));if(s+45>end-55)continue;out.push({kind:'roller',name:name('roll',['Rollers','Low rollers']),s,x:0,h:.6,long:15,count:2,width:14,soft:3});next=s+60;continue;}
      const half=bare.half(end/2), pair=Array.isArray(want), x=pair?half>17?7:6:Math.round(half*.34);
      for(let s=Math.max(next,Math.round(60+room*i));s<end-85;s+=6){
        const got=pair?want.map((w,k)=>one(w,s,k?-x:x)).filter(Boolean):[one(want,s,x*side)].filter(Boolean);
        if(got.length<(pair?2:1))continue;
        for(const f of got)if(f.kind==='jump')f.name=name(f.size,TITLE[f.size]);
        const stop=Math.max(...got.map(f=>f.s+long(f)));if(stop>end-40)break;
        out.push(...got);next=Math.round(stop)+42;side=-side;break;
      }
    }
  }
  return {features:out,powder};
}
const here=fileURLToPath(import.meta.url), file=id=>new URL(`../public/land/${id}.js`,import.meta.url);
const jobs=SLOPES.filter(t=>RUNS[t[0]].name===`Ruka by night · ${t[2]}`&&!['rukafis','rukavuosseli','rukapark','rukalong'].includes(t[0]));
if(process.argv[2]){
  const slope=SLOPES.find(t=>t[0]===process.argv[2]);await loadRun(slope[0]);const put=plan(slope), old=readFileSync(file(slope[0]),'utf8');
  const cut=old.indexOf('export default '), land=JSON.parse(old.slice(cut+15,old.lastIndexOf(';'))), {heights,...rest}=land;
  writeFileSync(file(slope[0]),old.slice(0,cut)+'export default '+JSON.stringify({...rest,...put}).slice(0,-1)+',\n"heights":"'+heights+'"};\n');
  console.log(slope[0].padEnd(10),put.features.map(f=>`${f.s} ${f.name}${f.size?' '+f.size:''}`).join(', '));
}else if(process.argv[1]===here){
  const left=[...jobs];await Promise.all(Array.from({length:availableParallelism()},async()=>{for(let t;t=left.shift();)await new Promise((ok,no)=>execFile(process.execPath,[here,t[0]],(e,o)=>{if(e)return no(e);process.stdout.write(o);ok();}));}));
}
