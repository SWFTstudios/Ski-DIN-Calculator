/* Finds where you can turn off one trail onto another, from their lines on the trail map, and writes public/forks.js.

       node tools/forks.mjs          (after adding a resort, or `python3 tools/terrain.py joins`) */
import {writeFileSync,readdirSync} from 'node:fs';
import {SLOPES} from '../public/ruka.js';
import {TRAILS} from '../public/tremblant.js';
import {RESORTS} from '../public/resorts.js';
import {JOINS as OLD} from '../public/joins.js';
const STEP=5, NEAR=38, AHEAD=110, SPLIT=45, FIRST=150, APART=170, REST=140;
const maps={};for(const r of RESORTS)maps[r.id]=(await import(`../public/maps/${r.id}.js`)).LINES;
const hills=[[SLOPES,OLD,t=>t[7]],[TRAILS,OLD,t=>t[7]],...RESORTS.map(r=>[r.trails,r.joins,t=>maps[r.id][t[0]]])];
// A trail as a point every STEP metres of its real length.
function walk(t,path){
  const at=path.split(' ').map(p=>p.split(',').map(Number)), d=at.slice(1).map((p,i)=>Math.hypot(p[0]-at[i][0],p[1]-at[i][1])), whole=d.reduce((a,b)=>a+b,0), n=Math.floor(t[4]/STEP), out=[];
  let i=0, gone=0;for(let k=0;k<=n;k++){const want=whole*k/n;while(i<d.length-1&&gone+d[i]<want)gone+=d[i++];const f=Math.min(1,(want-gone)/(d[i]||1));out.push([0,1].map(j=>at[i][j]+(at[i+1][j]-at[i][j])*f));}
  return out;
}
// The nearest point of a trail: how far off, and which one.
const near=(b,p)=>{let k=-1,d=1e9;for(let i=0;i<b.at.length;i++){const x=b.at[i][0]-p[0],y=b.at[i][1]-p[1],e=Math.sqrt(x*x+y*y);if(e<d){d=e;k=i;}}return [d,k];};
const FORKS={};let count=0;
for(const [list,joins,line] of hills){
  const ways=list.filter(t=>t[9]!=='top').map(t=>({id:t[0],m:t[4],at:walk(t,line(t))}));
  for(const a of ways){
    const found=[];
    for(const b of ways){
      if(a===b)continue;
      // The last place where the two run side by side before they part.
      let was=null;
      for(let i=0;i<a.at.length;i++){
        const [d,k]=near(b,a.at[i]);
        if(d>NEAR+60&&!was){i+=Math.floor((d-NEAR)/STEP/1.5)-1;continue;} // far away: nothing to find in the next steps
        if(d<=NEAR){if(!was||d<=was[0]+12)was=[Math.min(d,was?.[0]??d),i,k];continue;}
        if(was)turn(...was);was=null;
      }
      function turn(d,i,k){
        const s=i*STEP, at=k*STEP, n=AHEAD/STEP, p=a.at[i], q=a.at[i+n], o=b.at[k], r=b.at[k+n];
        if(s<FIRST||!q||!r||b.m-at<REST||a.m-s<120)return;
        const f=[q[0]-p[0],q[1]-p[1]], g=[r[0]-o[0],r[1]-o[1]], dot=(f[0]*g[0]+f[1]*g[1])/(Math.hypot(...f)*Math.hypot(...g)||1), cross=(f[0]*g[1]-f[1]*g[0]);
        if(dot<-.2||Math.hypot(r[0]-q[0],r[1]-q[1])<SPLIT)return; // back up the hill, or still the same way down
        found.push([s,b.id,at,cross>0?1:-1,b.m-at]); // cross>0 in a map with y down: on your right
      }
    }
    // At its end most trails run on into another. Any other trail that goes down from there is a choice too.
    const next=joins[a.id], on=next&&ways.find(w=>w.id===next[0]), n=AHEAD/STEP;
    if(on&&a.m-8>=FIRST){
      const e=a.at.at(-1), j=Math.round(next[1]/STEP), q=on.at[Math.min(j+n,on.at.length-1)], f=[q[0]-e[0],q[1]-e[1]];
      for(const b of ways){
        if(b===a||b===on)continue;
        const [d,k]=near(b,e), r=b.at[k+n];if(d>NEAR+12||!r||b.m-k*STEP<REST)continue;
        const g=[r[0]-e[0],r[1]-e[1]], dot=(f[0]*g[0]+f[1]*g[1])/(Math.hypot(...f)*Math.hypot(...g)||1);
        if(dot>-.2&&Math.hypot(r[0]-q[0],r[1]-q[1])>=SPLIT)found.push([a.m-8,b.id,k*STEP,f[0]*g[1]-f[1]*g[0]>0?1:-1,b.m-k*STEP]);
      }
    }
    // One choice at a time, with room to read the next sign. The longer way on wins.
    const kept=[];for(const f of found.sort((x,y)=>y[4]-x[4]))if(kept.every(k=>Math.abs(k[0]-f[0])>=APART&&(k[1]!==f[1])))kept.push(f);
    if(kept.length){FORKS[a.id]=kept.sort((x,y)=>x[0]-y[0]).map(f=>f.slice(0,4));count+=kept.length;}
  }
  console.log(list[0][0],ways.length,'trails,',ways.filter(w=>FORKS[w.id]).length,'with a turn-off');
}
writeFileSync(new URL('../public/forks.js',import.meta.url),`/* Made by tools/forks.mjs: where you can turn off one trail onto another. Trail lines: (c) OpenStreetMap contributors, ODbL.
   Each trail: [metres down it, the other trail, metres down that one where you come in, 1 if it goes off to your right or -1 to your left]. */
export const FORKS={\n${Object.entries(FORKS).map(([k,v])=>k+':'+JSON.stringify(v)).join(',\n')}\n};\n`);
console.log(count,'turn-offs');
