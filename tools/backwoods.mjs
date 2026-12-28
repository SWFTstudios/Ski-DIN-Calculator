/* Lays out the made-up paths and cabins of a mountain with free roam, and writes them into its file in public/land/.
     node tools/backwoods.mjs <run id>…      such as tremroam. With no name it does every real mountain.
   A path leaves a trail at its edge, winds down through the trees and comes out on another trail. A lane does the same with cabins along it. Nothing here
   is mapped: it only looks at the ground, the tree cover, the trails and the lifts. The same file always gives the same paths. */
import {CABINS} from '../public/cabins.js';
import {readFileSync, writeFileSync} from 'node:fs';
import {RUNS, landOf, loadRun, makeCourse} from '../public/course.js';
import {roll} from '../public/roam.js';
import {built} from '../public/village.js';
const STEP=5, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), round=a=>a-2*Math.PI*Math.round(a/(2*Math.PI)), MARK='/* made up by tools/backwoods.mjs */';
const STYLE={copproam:'log',brecroam:'victorian',keysroam:'timber',pctyroam:'victorian',mammroam:'chalet',bigbroam:'modern',bttrroam:'timber',tremroam:'quebec',rukaroam:'log'};
// Our own names. None of them is a real trail.
const ONE=['Squirrel','Fox','Moss','Lantern','Crooked','Pine Needle','Woodpecker','Rabbit','Thimble','Old Boot','Whisper','Marmot','Bent Birch','Porcupine','Kindling','Snowshoe','Owl','Biscuit','Tangle','Hollow','Chipmunk','Sidewinder','Mitten','Raven','Cinnamon','Badger','Splinter','Juniper','Teapot','Weasel','Shortcut','Hush','Gumdrop','Elbow','Timber','Backpack','Nutcracker','Pocket','Ermine','Lost Glove'];
const TWO=['Alley','Run-In','Ditch','Squeeze','Wiggle','Chute','Path','Noodle','Dash','Sneak'];
const HOODS=['Lantern Lane','Kindling Corner','Woodsmoke','Hushwood','Snowed Inn Row','Mitten Hollow','Cocoa Camp','Tin Roof Hill','Elk Yard','Bramble Camp','Crooked Chimney','Slow Dog Lane','Candle Camp','Pocket Pines','Sleepy Rack'];

async function plan(id){
  const url=new URL(`../public/land/${id}.js`,import.meta.url), text=readFileSync(url,'utf8'), at=text.indexOf(MARK), bare=at<0?text.trimEnd().replace(/\};?$/,''):text.slice(0,at).replace(/,\s*$/,'');
  await loadRun(id);const land=landOf(id);land.paths=land.hoods=undefined;const c=makeCourse(RUNS[id]);
  const bases=c.village?.bases||[], side=c.wide, seed=[...id].reduce((a,k)=>Math.imul(a,31)+k.charCodeAt(0)|0,7)&0xffff;
  const taken=new Map(), sq=(s,x)=>Math.floor(s/12)*4096+Math.floor(x/12)+2048, take=(line,who)=>{for(const [s,x] of line)taken.set(sq(s,x),[...taken.get(sq(s,x))||[],[s,x,who]]);};
  const close=(s,x,far)=>{const n=Math.ceil(far/12);for(let a=-n;a<=n;a++)for(let b=-n;b<=n;b++)for(const o of taken.get(sq(s,x)+a*4096+b)||[])if(Math.hypot(o[0]-s,o[1]-x)<far)return true;return false;};
  const slope=(s,x)=>{const g=7;return [(c.ground(s-g,x)-c.ground(s+g,x))/2/g,(c.ground(s,x-g)-c.ground(s,x+g))/2/g];};
  const lifted=(s,x,far)=>c.lifts.some(l=>{const a=s-l.foot[0], b=x-l.foot[1], u=a*Math.cos(l.way)+b*Math.sin(l.way);return u>-30&&u<l.long+30&&Math.abs(b*Math.cos(l.way)-a*Math.sin(l.way))<(u<30||u>l.long-30?26:far);});
  let cover=0;for(let i=0;i<900;i++)cover+=c.woods(c.length*(.1+.8*roll(i,1)),side*(roll(i,2)*1.6-.8))/900; // how wooded this mountain is
  const edge=cover<.35?210:250; // metres to the end of the map
  /* Walk down from the side of a trail. `o` says how much it winds, how steep it may get, and how many trees there must be. */
  function walk(t,i,k,n,o){
    const half=k>0?t.l[i]:t.r[i], d=t.dir[i];let s=t.p[i][0]-Math.sin(d)*k*(half-1), x=t.p[i][1]+Math.cos(d)*k*(half-1), way=d+k*.75, woods=0, up=0, drop=c.ground(s,x);
    const line=[[s,x]], r=j=>roll(seed+n,t.n*64+i,j), long=o.wave[0]+(o.wave[1]-o.wave[0])*r(1), swing=o.swing[0]+(o.swing[1]-o.swing[0])*r(2), phase=r(3)*6.3;let trend=way, lean=r(4)<.5?1:-1, out=false;
    for(let j=1;j<=o.most/STEP;j++){
      const [a,b]=slope(s,x), g=Math.hypot(a,b), fall=Math.atan2(b,a);if(g>o.steep*1.75)return null;
      // The way it wants to go: down the hill where that is gentle, across it where it is steep.
      if(g>.03){let want=fall;if(g>o.steep){const off=Math.acos(o.steep/g);if(Math.abs(round(fall+lean*off-trend))>1.9)lean=-lean;want=fall+lean*off;}trend+=clamp(round(want-trend),-.16,.16);}
      const u=j*STEP, goal=trend+Math.min(1,u/40)*swing*Math.sin(u*2*Math.PI/long*(1+.25*Math.sin(u/90+phase))+phase);
      way+=clamp(round(goal-way),-o.bend,o.bend);s+=Math.cos(way)*STEP;x+=Math.sin(way)*STEP;
      if(s<edge||s>c.length-edge||Math.abs(x)>side-edge||lifted(s,x,9))return null;
      const y=c.ground(s,x), was=c.ground(...line.at(-1)), steep=(was-y)/STEP;if(steep>o.steep*1.5)return null;up=steep<.03?up+1:0;if(up>3||steep<-.09)return null;
      const e=c.near(s,x), home=e&&e.t===t;
      if(out&&e&&e.edge<-.5){ // it has come out on a trail
        line.push([s,x]);if(u<o.least||home&&u<o.least*1.5||e.t.title===''&&o.lane)return null;
        const turn=Math.cos(e.t.dir[e.i]-way);if(turn<.1)return null;
        const w=woods/line.length;if(w<o.woods)return null;
        return {line,long:u,woods:w,drop:drop-y,t,to:e.t};
      }
      if(!out&&(!e||e.edge>6))out=true;else if(!out&&u>45)return null;
      if(built(bases,s,x,o.lane?2:12)&&!o.lane)return null;
      if(close(s,x,o.clear)&&u>12)return null;
      const self=line.length-9;for(let q=0;q<self;q+=2)if(Math.hypot(line[q][0]-s,line[q][1]-x)<o.clear)return null;
      const w=c.woods(s,x);woods+=w;if(!o.lane&&u>25&&w<Math.min(.18,cover*.4)&&(!e||e.edge>14)&&r(j)<.5)return null;
      line.push([s,x]);
    }
    return null;
  }
  const from=[];for(const t of c.trails)if(t.title&&t.kind!=='pipe')for(let i=3;i<t.p.length-4;i+=2)for(const k of [-1,1])from.push([roll(t.n,i,k+9),t,i,k]);from.sort((a,b)=>a[0]-b[0]);
  /* ---------- the neighbourhoods ---------- */
  const hoods=[], lanes=[], small=line=>line.map(p=>p.map(v=>Math.round(v*10)/10));
  const lane={wave:[90,150],swing:[.3,.5],bend:.13,steep:.2,woods:.12,least:190,most:520,clear:30,lane:true};
  const found=[];for(let n=0;n<4;n++)for(const [,t,i,k] of from){const w=walk(t,i,k,n+50,lane);if(w){
    const end=w.line.at(-1), base=bases.length?Math.min(...bases.map(b=>Math.hypot(b.s-end[0],b.x-end[1]))):1e9;found.push({...w,base,score:w.long/400+w.woods*(base<420?.2:1)+roll(t.n,i,70+n)*.25});}}
  function settle(w,name,camp){ // put the cabins along one, or say it can't be done
    const p=w.line, way=i=>Math.atan2(p[Math.min(p.length-1,i+2)][1]-p[Math.max(0,i-2)][1],p[Math.min(p.length-1,i+2)][0]-p[Math.max(0,i-2)][0]), pieces=[], discs=[];
    const spot=(i,v)=>[p[i][0]-Math.sin(way(i))*v,p[i][1]+Math.cos(way(i))*v], put=(kind,s,x,turn,o,r)=>{pieces.push([kind,+(s-S).toFixed(1),+(x-X).toFixed(1),+round(turn).toFixed(2),o]);if(r)discs.push([s,x,r]);};
    const free=(s,x,r,flat)=>{ // nothing there yet, the lane keeps its room, and the ground is even enough
      if(lifted(s,x,8+r)||built(bases,s,x,r)||discs.some(d=>Math.hypot(d[0]-s,d[1]-x)<d[2]+r))return false;
      for(const q of p)if(Math.hypot(q[0]-s,q[1]-x)<r+3.6)return false;const y=c.ground(s,x);
      for(let a=0;a<6.2;a+=.785){const u=s+Math.cos(a)*r, v=x+Math.sin(a)*r;if(Math.abs(c.ground(u,v)-y)>r*flat)return false;if((c.near(u,v)?.edge??9)<1.5||c.lump(u,v)>.05)return false;}return true;};
    // The fire first, about half way, on the evener side. The place is measured from there.
    let S=0, X=0, hub=null;for(const di of [0,2,-2,4,-4,6,-6,9,-9]){const i=(p.length>>1)+di;if(!p[i])continue;for(const k of [1,-1]){const [s,x]=spot(i,k*12.5);if(!hub&&free(s,x,8,.24))hub=[s,x,i,k];}}if(!hub)return null;
    [S,X]=hub;const face=way(hub[2])-hub[3]*Math.PI/2, near=(u,v)=>[S+Math.cos(face)*u-Math.sin(face)*v,X+Math.sin(face)*u+Math.cos(face)*v];
    put('fire',S,X,face,{},9);const [ts,tx]=near(-4.5,4.6);put('table',ts,tx,face+.3,{shade:0});const [bs,bx]=near(-4.6,-3.6);put('bench',bs,bx,face,{});const [ls,lx]=near(-7.4,.5);put('logs',ls,lx,face,{});const [cs,cx]=near(-6.5,7.6);put('tree',cs,cx,1,{lit:1,k:.8});const [hs,hx]=near(1.5,5);put('chat',hs,hx,0,{n:3});
    let homes=0, dens=0, col=0;
    for(let i=5, k=roll(w.t.n,3)<.5?1:-1;i<p.length-5;i++){
      const pick=roll(i,seed&255,3), wants=homes%3===1&&homes>dens*3?'den':camp&&pick<.4?'tent':camp&&pick<.55?'kota':'cabin';let done=false;
      for(const side of [k,-k]){
        const way0=way(i), turn=way0-side*Math.PI/2;
        if(wants==='den'){const [s,x]=spot(i,side*8.6);const [a,b]=slope(s,x), g=Math.hypot(a,b), d=Math.atan2(b,a);if(g<.08||g>.36||Math.abs(round(d-way0))>.7||!free(s,x,4.7,.42))continue;
          const u=(m)=>[s+Math.cos(d)*m,x+Math.sin(d)*m];if(discs.some(q=>[-13,-8,9,14,20].some(m=>Math.hypot(u(m)[0]-q[0],u(m)[1]-q[1])<q[2]+3.4))||[-14,-8,9,16,24].some(m=>lifted(...u(m),7)))continue;
          put('den',s,x,d,{w:5,d:7,h:+(1.7+.4*pick).toFixed(2),col:col++},5.2);for(const m of [-14,-8,9,15,21])discs.push([...u(m),2.6]);dens++;done=true;break;}
        const W=wants==='cabin'?7+Math.round(3*pick):wants==='kota'?6:3, D=wants==='cabin'?6:wants==='kota'?6:4, r=Math.hypot(W,D)/2+.6;
        for(const more of [0,3,6]){const [s,x]=spot(i,side*(3.4+D/2+(wants==='cabin'?3.4:1.6)+more));if(!free(s,x,r,.22))continue;
          put(wants,s,x,turn+(roll(i,k,8)-.5)*.35,wants==='cabin'?{w:W,d:D,loft:pick>.45?1:0,col:col++}:{col:col++},r);done=true;
          if(wants==='cabin'){const side2=pick<.5?1:-1, a=turn+Math.PI/2*side2, [q,z]=[s+Math.cos(a)*(W/2+2.6),x+Math.sin(a)*(W/2+2.6)];if(roll(i,5)<.55&&free(q,z,1.6,.4))put(roll(i,6)<.5?'logs':'rack',q,z,turn,{},1.7);}break;}
        if(done)break;
      }
      if(done){homes++;k=-k;i+=camp?2:1;}
    }
    if(homes<(camp?4:5))return null;
    const all=[...pieces];for(const [,u,v] of all);return {hood:{name,style:STYLE[id],at:[+S.toFixed(1),+X.toFixed(1),0],room:11,pieces},homes,dens};
  }
  const want=c.length*side>2.6e6?3:2;
  for(const town of [true,false])for(const w of found.filter(w=>w.base<420===town).sort((a,b)=>b.score-a.score)){
    if(hoods.length>=(town?1:want))break;const m=w.line[w.line.length>>1];if(hoods.some(h=>Math.hypot(h.at[0]-m[0],h.at[1]-m[1])<700)||w.line.some(q=>close(...q,30)))continue;
    const name=HOODS[(seed+hoods.length*4)%HOODS.length], got=settle(w,name,!town&&hoods.length%2===1);if(!got)continue;
    hoods.push(got.hood);lanes.push([name,small(w.line),1]);take(w.line,'lane');for(const q of got.hood.pieces)take([[got.hood.at[0]+q[1],got.hood.at[1]+q[2]]],'house');console.log(' ',name,town?'runs into the village':'up the mountain',Math.round(w.long)+' m',got.homes+' homes',got.dens+' roofs');
  }
  /* ---------- the paths ---------- */
  const paths=[], goal=clamp(Math.round(c.trails.filter(t=>t.title).length*.34),12,46), path={wave:[42,78],swing:[.6,.95],bend:.34,steep:.24,woods:Math.min(.36,cover*.8),least:cover<.35?100:130,most:850,clear:17};
  // Where few fit, look again with an eye for shorter and steeper ones.
  const by=new Map();let tries=0;for(const [a,b,more] of [[0,3,{}],[3,8,{least:85,steep:.3,clear:14,woods:path.woods*.8}],[8,14,{least:70,steep:.34,clear:13,woods:path.woods*.6,wave:[36,60]}]]){
    if(paths.length>=Math.min(goal,14))break;const o={...path,...more}, all=[];
    for(let n=a;n<b;n++)for(const [,t,i,k] of from){const w=walk(t,i,k,n,o);if(w&&w.drop/w.long>.07)all.push({...w,score:Math.min(1.2,w.long/420)+w.woods+roll(t.n,i,40+n)*.35-(w.t===w.to?.3:0)});}
    tries+=all.length;for(const w of all.sort((a,b)=>b.score-a.score)){
      if(paths.length>=goal)break;const [s,x]=w.line[0];if((by.get(w.t)||0)>=3||paths.some(p=>Math.hypot(p[1][0][0]-s,p[1][0][1]-x)<110-a*7)||w.line.slice(4,-3).some(q=>close(...q,o.clear)))continue;
      const n=paths.length+seed;paths.push([ONE[(n*7)%ONE.length]+' '+TWO[(n*3+(n/10|0))%TWO.length],small(w.line)]);take(w.line,'path');by.set(w.t,(by.get(w.t)||0)+1);
    }
  }
  const long=paths.map(p=>(p[1].length-1)*STEP);console.log(id,paths.length,'paths of',Math.min(...long),'to',Math.max(...long),'m, from',tries,'tries;',hoods.length,'neighbourhoods from',found.length);
  writeFileSync(url,bare+`,\n${MARK}\n"paths":${JSON.stringify([...lanes,...paths])},\n"hoods":${JSON.stringify(hoods)}};\n`);
  CABINS[id]=lanes.map(([name,line])=>[name,...c.onMap(...line[1]).map(Math.round)]);
}
for(const id of process.argv.length>2?process.argv.slice(2):Object.keys(STYLE))await plan(id);
writeFileSync(new URL('../public/cabins.js',import.meta.url),`/* Made by tools/backwoods.mjs: where the lane through each neighbourhood of cabins starts, in metres on the mountain's own trail map. */\nexport const CABINS=${JSON.stringify(CABINS)};\n`);
