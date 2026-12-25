// Rides the game's Large table (18 m) at a range of speeds and writes where each one lands, for the speed slider on the landing page.
//   node tools/landing/jump.mjs > public/homejump.js
import {spawn,advance} from '../../public/freeride.js';
import {plainSlope} from '../../public/course.js';
const c=plainSlope(10,[{kind:'jump',name:'Large table',size:'L',s:60,x:0,h:3.3,angle:27.5,table:18,land:38,width:6.4,step:12}],300), f=c.features[0], lip=f.s+f.lip, y0=c.height(lip-.05,0), r=v=>Math.round(v*100)/100, runs=[];
for(let k=38;k<=92;k+=1.5){
  const p=Object.assign(spawn(c,58,0),{going:true,level:'beginner',v:k/3.6});p.grade=c.pitch(58);p.vy=p.v*p.grade;let off=0,was=p.surface,path=[],speed=0,vy=0,v=0;
  for(let t=0;t<12;t+=1/60){
    vy=p.vy;v=p.v;advance(p,c,1/60);
    if(!off&&p.surface==='air'&&was!=='air'){off=t;speed=p.v*3.6;}
    if(off){path.push([p.s-lip,p.y-y0]);if(p.surface!=='air'){
      // How hard it lands: the height you would have to step off onto flat ground to hit the snow at the same speed.
      const slope=(c.height(p.s+.5,0)-c.height(p.s-.5,0)), into=(v*slope-vy)/Math.hypot(1,slope), n=12, at=q=>{const i=q*(path.length-1),a=Math.floor(i),b=Math.min(path.length-1,a+1);return path[a].map((z,j)=>r(z+(path[b][j]-z)*(i-a)));};
      runs.push({v:Math.round(speed),air:r(t-off),far:r(p.s-lip),fall:r(into*into/19.62),flat:/flat/i.test(p.msg||''),path:Array.from({length:n+1},(_,i)=>at(i/n))});break;}}
    was=p.surface;
  }
}
// A run that clips the edge of the table and skips on is left out: it lands further than a faster one.
const clean=runs.filter((o,i)=>!runs[i+1]||o.far<runs[i+1].far);
const seen=new Set(), snow=[];for(let s=-16;s<=74;s+=1)snow.push([s,r(c.height(lip+s-(s===0?.05:0),0)-y0)]);
console.log('/* Made by tools/landing/jump.mjs from the game\'s own ride physics. Don\'t edit by hand. */\nconst HOMEJUMP='+JSON.stringify({table:18,end:r(f.end-f.lip),snow,runs:clean.filter(o=>!seen.has(o.v)&&seen.add(o.v))})+';');
