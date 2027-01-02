/* A whole mountain with no edges: real ground, real tree cover, and every trail, link and lift where it really is. No graphics in here.
   s and x lie on a straight map: s runs the way the mountain mostly falls and x to the left of it. A trail can point any way across that map, so
   a rider carries `base`, the way they have been going, which the camera looks along. It follows the rider and never the trail. The data comes from tools/roam.py. */
import {built,level,villageOf} from './village.js';
import {towersOf} from './liftline.js';
import {makeWorks} from './dig.js';
import {openWild} from './wilds.js';
import {hoodOf,ridden,roofAt,roofPosts,wall,DRIFT} from './hoods.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const round=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
// The same trees and side hits on every phone, so friends dodge the same ones: whole numbers only.
export const roll=(i,j,k=0)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export const CELL=6;              // metres: at most one tree stands in each square this size
export const PAD=960, RIM=90;    // metres of made-up mountain drawn past the survey so its end is never seen, and how far inside it riders are turned back
const lean=(h,u)=>h.side?h.side(u):0; // how far a curved rail has swung to the left, that far along it
// Is this spot on something that throws you? Most are round or square; lava runs along a line, `mid`, down the hill or across it.
export const touching=(o,s,x,more=0)=>{
  if(o.mid){const [u,v]=o.across?[x,s]:[s,x];return u>o.from-more&&u<o.to-(-more)&&Math.abs(v-o.mid(u))<o.w/2+more;}
  return o.r?Math.hypot(s-o.s,x-o.x)<o.r+more:Math.abs(s-o.s)<o.l/2+more&&Math.abs(x-o.x)<o.w/2+more;};
const BIN=48, WILD=new Set(['glade','bowl','mogul']);
const TRUNK=.34, REACH=16;        // how thick a tree is to run into, and how far from a trail its direction still counts

export function openCourse(run,d,{survey,jump,bump,rail,pipe,wild}){
  const real=survey(d), length=(d.rows-1)*d.step, side=(d.cols-1)*d.step/2, land=wild?openWild(wild,run.land,survey):null,
    // How far you can go, and how far there is anything to see: [s from, s to, x from, x to]. Without the land around it (wilds.js) the survey is all there is.
    edge=land?land.hem:[RIM,length-RIM,RIM-side,side-RIM], ends=land?land.ends:[-PAD,length+PAD,-side-PAD,side+PAD],
    // Past the survey the hill carries on the way it was going: the last stretch turned over, and flattening out further away.
    wildGround=land?(s,x)=>{const k=land.inside(s,x);return k===1?real.at(s,0,x):k?mix(land.at(s,x),real.at(s,0,x),k):land.at(s,x);}:(s,x)=>{const a=clamp(s,0,length), b=clamp(x,-side,side), y=real.at(a,0,b);if(a===s&&b===x)return y;const rise=y-real.at(clamp(2*a-s,0,length),0,clamp(2*b-x,-side,side));return y+rise/(1+Math.abs(rise)/260);};
  // The villages at the foot of the lifts stand on ground that crews have levelled.
  let town=null;const ground=(s,x)=>{const y=wildGround(s,x), l=town&&level(town.bases,s,x);return l?mix(y,l[0],l[1]):y;};
  /* ---------- trees ---------- */
  const wide=Math.ceil(d.cols/2)*2, cover=new Uint8Array(d.rows*wide);
  if(d.cover)cover.set(d.cover);else for(let i=0;i<d.trees.length;i++){const c=d.trees.charCodeAt(i), v=c>92?c-36:c-35;cover[i*2]=v/9|0;cover[i*2+1]=v%9;}
  // How much of the ground here is under trees, 0 to 1.
  const woods=(s,x)=>{if(land&&land.inside(s,x)<.5)return land.woods(s,x);s=2*clamp(s,0,length)-s;x=2*clamp(x,-side,side)-x;const a=clamp(s/d.step,0,d.rows-1.001), b=clamp((x-d.x0)/d.step,0,d.cols-1.001), i=a|0, j=b|0, u=a-i, v=b-j, at=(i,j)=>cover[i*wide+j];
    return ((at(i,j)*(1-v)+at(i,j+1)*v)*(1-u)+(at(i+1,j)*(1-v)+at(i+1,j+1)*v)*u)/8;};

  /* ---------- trails ---------- */
  const bins=new Map(), key=(s,x)=>Math.floor(s/BIN)*4096+Math.floor(x/BIN)+2048, trails=[], steps=[];
  const file=(map,box,v)=>{for(let i=Math.floor(box[0]/BIN);i<=Math.floor(box[1]/BIN);i++)for(let j=Math.floor(box[2]/BIN);j<=Math.floor(box[3]/BIN);j++){const k=i*4096+j+2048;if(map.has(k))map.get(k).push(v);else map.set(k,[v]);}};
  const add=(line,t)=>{
    // A point every 14 metres or so, with corners rounded off. A path in the woods winds tighter, so it gets one every 5.
    let p=[line[0]];for(let i=1;i<line.length;i++){const [a,b]=line[i-1], n=Math.max(1,Math.round(Math.hypot(line[i][0]-a,line[i][1]-b)/(t.path?5:14)));for(let k=1;k<=n;k++)p.push([a+(line[i][0]-a)*k/n,b+(line[i][1]-b)*k/n]);}
    for(let r=0;r<2;r++)p=p.map((q,i)=>i&&i<p.length-1?[0,1].map(j=>(p[i-1][j]+2*q[j]+p[i+1][j])/4):q);
    if(ground(...p[0])<ground(...p.at(-1)))p.reverse();
    const most=t.wide/2+7, dir=p.map((q,i)=>{const a=p[Math.max(0,i-1)], b=p[Math.min(p.length-1,i+1)];return Math.atan2(b[1]-a[1],b[0]-a[0]);});
    // The open snow on each side: out to where the trees begin.
    const reach=k=>{const w=p.map(([s,x],i)=>{let e=4;while(e<most&&woods(s-Math.sin(dir[i])*e*k,x+Math.cos(dir[i])*e*k)<.42)e+=2;return clamp(e-2,t.least,28);});return w.map((v,i)=>(w[Math.max(0,i-1)]+2*v+w[Math.min(p.length-1,i+1)])/4);};
    // Made-up trails say how wide they are at every point of their line.
    const edges=t.half?p.map((q,i)=>t.half[Math.round(i*(t.half.length-1)/(p.length-1))]):null;Object.assign(t,{p,dir,l:edges||reach(1),r:edges||reach(-1),n:trails.length});trails.push(t);
    for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]], long=Math.hypot(b[0]-a[0],b[1]-a[1]);if(long<.01)continue;
      const q={t,i,s:a[0],x:a[1],c:(b[0]-a[0])/long,n:(b[1]-a[1])/long,long}, m=t.path?14:30+REACH;steps.push(q);
      file(bins,[Math.min(a[0],b[0])-m,Math.max(a[0],b[0])+m,Math.min(a[1],b[1])-m,Math.max(a[1],b[1])+m],q);}
  };
  for(const [id,title,level,kind,w,line,half] of d.trails)add(line,{id,title,level,kind,half,wide:w,least:kind==='glade'?4:6,wild:WILD.has(kind)});
  for(const line of d.links)if(line.length>1)add(line,{id:'',title:'',level:'green',kind:line.kind||'link',half:line.half,wide:12,least:4,wild:WILD.has(line.kind)});
  // The paths people have ridden in through the trees, and the lane through each neighbourhood of cabins (hoods.js).
  const mostLane=w=>w.hood?2.8:1.5, laid=new Map();
  for(const [name,line,hood] of d.paths||[]){
    const t={id:'',title:'',name,level:'blue',kind:'path',path:true,hood:!!hood,wide:4,least:1.5,wild:true};t.half=[mostLane(t)];add(line,t);
    // How sharply it bends at each point, and how much of its walls stand there: none where it leaves a trail or meets one.
    const turn=t.p.map((q,i)=>i&&i<t.p.length-1?round(t.dir[i+1]-t.dir[i-1])/Math.max(1,Math.hypot(t.p[i+1][0]-t.p[i-1][0],t.p[i+1][1]-t.p[i-1][1])):0);
    t.curl=turn.map((v,i)=>((turn[i-1]||0)+2*v+(turn[i+1]||0))/4*(t.hood?0:ease((Math.min(i,t.p.length-1-i)-2)/4)));
  }
  for(const q of steps)if(q.t.path){const m=7, b=q.t.p[q.i];file(laid,[Math.min(q.s,b[0])-m,Math.max(q.s,b[0])+m,Math.min(q.x,b[1])-m,Math.max(q.x,b[1])+m],q);}
  // How deep the snow still is on a path, 0 to 1, and how high the wall of its bend. Null away from any path.
  const trod=(s,x)=>{const list=laid.get(key(s,x));if(!list)return null;let best=null, far=7;
    for(const q of list){const a=s-q.s, b=x-q.x, u=clamp(a*q.c+b*q.n,0,q.long), d=Math.hypot(a-q.c*u,b-q.n*u);if(d<far){far=d;best=[q,u/q.long,b*q.c-a*q.n];}}
    if(!best)return null;const [q,k,off]=best, half=q.t.l[0], curl=mix(q.t.curl[q.i-1],q.t.curl[q.i],k), side=Math.sign(off||1)*far;return {deep:ridden(side,half,curl),up:wall(side,half,curl)};};
  // The trail you are on, or beside: how far past its edge (less than 0 is on it), how far left of its middle, and which way it goes.
  const NONE=[], near=(s,x,way=null,groomed=false,only=-1)=>{
    let best=null, least=1e9;
    for(const q of bins.get(key(s,x))||NONE){
      if(groomed&&q.t.wild||only>=0&&q.t.n!==only)continue;
      const a=s-q.s, b=x-q.x, u=clamp(a*q.c+b*q.n,0,q.long), off=b*q.c-a*q.n, far=Math.hypot(a-q.c*u,b-q.n*u), k=u/q.long, half=off>0?q.t.l[q.i-1]*(1-k)+q.t.l[q.i]*k:q.t.r[q.i-1]*(1-k)+q.t.r[q.i]*k;
      const edge=far-half, score=Math.max(edge,-4)+far*.02+(way===null?0:9*(1-Math.cos(way-Math.atan2(q.n,q.c))));
      if(score<least){least=score;best={t:q.t,edge,off,half,i:q.i,k,q};}
    }
    return best;
  };
  const bearing=n=>{const a=n.t.dir[n.i-1], b=n.t.dir[n.i];return a+round(b-a)*n.k;};

  /* ---------- lifts ---------- */
  const towers=[], lifts=d.lifts.map(([name,kind,s1,x1,s2,x2])=>{
    const long=Math.hypot(s2-s1,x2-x1), low=ground(s1,x1)<=ground(s2,x2), foot=low?[s1,x1]:[s2,x2], top=low?[s2,x2]:[s1,x1], way=Math.atan2(top[1]-foot[1],top[0]-foot[0]), carpet=kind==='magic_carpet';
    const l={name,kind,long,foot,top,way,carpet,posts:towersOf(foot,top,long)};
    // No tower where a trail begins: the crew puts that one a few steps further along the line.
    // On a made-up mountain the crew moves a tower along its line rather than stand it in the middle of a way down.
    if(run.decor.made)l.posts=l.posts.map((p,i)=>i>1&&i<l.posts.length-2&&[0,7,-7,14,-14,21,-21,28,-28,35,-35,42,-42].map(d=>[p[0]+Math.cos(way)*d,p[1]+Math.sin(way)*d]).find(q=>!(near(...q)?.edge<2.5))||p);
    else l.posts.forEach((p,i)=>{if(i<2||i>l.posts.length-3)return;const k=i<l.posts.length/2?1:-1;for(let n=0;n<3&&trails.some(t=>t.title&&Math.hypot(t.p[1][0]-p[0],t.p[1][1]-p[1])<4);n++){p[0]+=5*k*Math.cos(way);p[1]+=5*k*Math.sin(way);}});
    if(!carpet)for(const p of l.posts)towers.push(p);
    return l;
  });
  const inLine=(s,x)=>lifts.some(l=>{const a=s-l.foot[0], b=x-l.foot[1], c=Math.cos(l.way), n=Math.sin(l.way), u=a*c+b*n;return u>-22&&u<l.long+22&&Math.abs(b*c-a*n)<(u<14||u>l.long-14?14:6);});

  /* ---------- the villages ---------- */
  town=villageOf({open:true,homes:d.homes,decor:run.decor,finish:length,length,wide:side,lifts:lifts.filter(l=>!l.carpet),ground:wildGround,woods,near});
  const bases=town?.bases||[], hoods=(d.hoods||[]).map(hoodOf), stands=[...bases,...hoods], roofs=hoods.flatMap(h=>h.roofs), drifts=new Map();
  if(hoods.length){town||={bases,spots:[],walls:[]};town.hoods=hoods;town.spots=[...town.spots,...hoods.flatMap(h=>h.spots)];town.walls=[...town.walls,...hoods.flatMap(h=>h.walls)];}
  for(const f of roofs){const m=f.d/2+DRIFT+2;file(drifts,[f.s-m,f.s+m,f.x-m,f.x+m],f);}

  /* ---------- side hits ----------
     Banks at the edge of a trail that people ride up and pop off, back towards the middle. Made of the same snow, so there is no paint on them. */
  const hits=[], lumps=new Map();
  // On a made-up mountain the giant kickers and rails have places of their own, and everything else keeps clear of them.
  const giants=[...d.kicks||[]].map(f=>({...jump({...f}),c:Math.cos(f.way),n:Math.sin(f.way),t:null})), rings=[], panes=[], G=9.81*(run.float||1);
  for(const h of giants){
    hits.push(h);const m=h.end+26;file(lumps,[h.s-m,h.s+m,h.x-m,h.x+m],h);
    // Rings hang where a rider doing about 80 km/h passes on the way.
    const v=22.5, s=h.s+h.lip*h.c, x=h.x+h.lip*h.n, y=ground(s,x)+h.h, up=Math.tan(h.angle*Math.PI/180)-(ground(s-3*h.c,x-3*h.n)-ground(s,x))/3, k=1/Math.hypot(1,up);
    if(h.pane){const t=h.pane, a=v*k*t;panes.push({s:s+a*h.c,x:x+a*h.n,y:y+v*k*up*t-G*t*t/2-5,w:13,h:13,colour:h.colour,...h.glass});}
    for(let i=0;i<h.ring;i++){const t=.75+i*.85, a=v*k*t;rings.push({s:s+a*h.c,x:x+a*h.n,y:y+v*k*up*t-G*t*t/2+1.1,way:h.way,c:h.c,n:h.n,r:5.2,colour:h.colour});}
  }
  // Halfpipes run straight down the map, on ground that is level from side to side.
  const pipes=(d.pipes||[]).map(f=>Object.assign(pipe({...f}),{c:1,n:0,way:0,giant:true}));for(const f of pipes)file(lumps,[f.s-20,f.s+f.end+20,f.x-34,f.x+34],f);
  // What throws you and what you can smash (`wonders` in freeride.js). Each lies on the ground here.
  const pads=(d.pads||[]).map(o=>({...o,hits:0}));for(const o of d.panes||[])panes.push({...o,y:ground(o.s,o.x)+o.up});for(const o of panes)o.hits=0;
  const claimed=(s,x)=>pads.some(o=>touching(o,s,x,12))||panes.some(o=>Math.abs(o.s-s)<30&&Math.abs(o.x-x)<o.w)||giants.some(h=>{const u=(s-h.s)*h.c+(x-h.x)*h.n;return u>-60&&u<h.end+150&&Math.abs((x-h.x)*h.c-(s-h.s)*h.n)<h.width/2+14;})||(d.steel||[]).some(f=>{const c=Math.cos(f.way), n=Math.sin(f.way), u=(s-f.s)*c+(x-f.x)*n, v=(x-f.x)*c-(s-f.s)*n;return u>-40&&u<f.parts[0][1]+60&&Math.abs(v-(f.curve?.[clamp((u-f.ramp)/4|0,0,f.curve.length-1)]||0))<18;})||(d.blocks||[]).some(b=>Math.hypot(b[0]-s,b[1]-x)<11+b[2]);
  for(const t of trails){
    if(!t.title||t.kind==='glade'||t.kind==='pipe'||t.p.length<12)continue;
    for(let i=4+(roll(t.n,1)*4|0);i<t.p.length-5;i+=5+(roll(t.n,i)*6|0)){
      const k=roll(t.n,i,2)<.5?1:-1, half=k>0?t.l[i]:t.r[i], way=t.dir[i]-k*.14, off=k*(half-.6), s=t.p[i][0]-Math.sin(t.dir[i])*off, x=t.p[i][1]+Math.cos(t.dir[i])*off;
      const drop=(ground(s,x)-ground(s+Math.cos(way)*18,x+Math.sin(way)*18))/18, bent=Math.abs(round(t.dir[Math.min(t.p.length-1,i+2)]-t.dir[i-1]));
      if(drop<.13||drop>.55||bent>.5||half<6||near(s,x,null).t!==t||inLine(s,x)||d.kicks&&claimed(s,x)||built(bases,s,x,30)||hoods.length&&built(hoods,s,x,16)||hits.some(h=>Math.hypot(h.s-s,h.x-x)<34))continue;
      const size=roll(t.n,i,3), f=jump({kind:'jump',s:0,x:0,h:.65+.6*size,angle:16+8*size,table:1.2,land:9+5*size,width:3.6+1.2*size}), h={...f,s,x,way,c:Math.cos(way),n:Math.sin(way),t};
      hits.push(h);const m=f.end+4;file(lumps,[s-m,s+m,x-m,x+m],h);
    }
  }
  // Small kickers somebody has shovelled on the straighter bits of a path.
  for(const t of trails)if(t.path&&!t.hood)for(let i=7+(roll(t.n,1)*6|0);i<t.p.length-9;i+=1){
    const [s,x]=t.p[i], way=t.dir[i+1], drop=(ground(s,x)-ground(s+Math.cos(way)*14,x+Math.sin(way)*14))/14;
    if(drop<.12||drop>.4||[0,1,2,3].some(k=>Math.abs(round(t.dir[i+k]-way))>.2)||inLine(s,x)||near(s,x)?.t!==t||built(stands,s,x,8)||hits.some(h=>Math.hypot(h.s-s,h.x-x)<34))continue;
    const f=jump({kind:'jump',s:0,x:0,h:.45+.3*roll(t.n,i,3),angle:17+5*roll(t.n,i,4),table:.7,land:7,width:2.6}), h={...f,s,x,way,c:Math.cos(way),n:Math.sin(way),t};
    hits.push(h);const m=f.end+4;file(lumps,[s-m,s+m,x-m,x+m],h);i+=12+(roll(t.n,i)*10|0);
  }
  /* ---------- jibs ----------
     Fallen logs, leaning trunks and stumps beside the trails and down the glades, and steel in the terrain parks. Each points down its trail (`way`), so
     what other runs measure along s is measured along that here. They stand in `jibs`, filed by place. */
  const jibs=[], steel=new Map(), BARK='#6f4a30', wood={tube:true,log:true,jib:true,colour:BARK};
  const stand=(t,i,off,f,need)=>{
    const way=t.dir[i], c=Math.cos(way), n=Math.sin(way), s=t.p[i][0]-n*off, x=t.p[i][1]+c*off, y=d=>ground(s+c*d,x+n*d), long=f.parts?f.parts.reduce((a,[,m])=>a+m,0):f.path.at(-1)[0], end=(f.bare?.6:f.ramp)+long;
    if(bases.length&&built(bases,s,x,30)||!t.hood&&hoods.length&&built(hoods,s,x,16)||roofs.some(r=>Math.hypot(r.s-s,r.x-x)<26))return false;
    let rough=0;for(let d=-9;d<end+18;d+=3)rough=Math.max(rough,Math.abs(y(d)-2*y(d+3)+y(d+6)));
    const fall=(y(0)-y(end))/end, tip=Math.abs(ground(s-n*2,x+c*2)-ground(s+n*2,x-c*2))/4;
    if(fall<.1||fall>.45||tip>.3||rough>.75||Math.abs(round(t.dir[Math.min(t.p.length-1,i+3)]-way))>.3||s<RIM+60||s>length-RIM-60||Math.abs(x)>side-RIM-60)return false;
    const w=woods(s+c*end/2,x+n*end/2);if(need&&(w<.3||near(s+c*end/2,x+n*end/2).edge<.5))return false;
    for(let u=-14;u<end+20;u+=5)if(inLine(s+c*u,x+n*u)||d.kicks&&claimed(s+c*u,x+n*u))return false;
    if(hits.some(h=>Math.hypot(h.s-s,h.x-x)<26+end)||jibs.some(h=>Math.hypot(h.s-s,h.x-x)<(need?46:0)+end+h.end&&!(h.t===t&&!need&&(h.i===i||Math.hypot(h.s-s,h.x-x)>end+16))))return false;
    const h=rail({kind:'rail',...f,s,x});Object.assign(h,{way,c,n,t,i,width:h.w});h.set(q=>y(q-s));jibs.push(h);
    const m=h.end+22, box=[s-m,s+m,x-m,x+m];file(steel,box,h);return true;
  };
  for(const t of trails){
    if(!(t.title||t.path)||t.kind==='pipe'||t.p.length<14)continue;
    if(t.hood)for(let i=3,k=0;i<t.p.length-4;i+=2){ // along the lane through the cabins: a porch, a fence, a stack of logs, a table
      const f=[{name:'Porch ledge',colour:'#7b573a',parts:[['down',7]],w:1,h:.42,box:true,solid:true,bare:true,ledge:true},{name:'Fence rail',colour:'#8a6646',parts:[['down',9]],w:.14,h:.6,ramp:6},{name:'Log pile',path:[[0,.62],[2.6,.62]],w:.6,bare:true,bonk:true,...wood},{name:'Long table',colour:'#a67c52',parts:[['down',6]],w:.8,h:.62,box:true,ramp:6}][k%4];
      if(stand(t,i,(k%2?-1:1)*1.9,f,false)){k++;i+=5;}}
    else if(t.path)for(let i=6+(roll(t.n,2)*9|0);i<t.p.length-6;i++){const one=roll(t.n,i,7), f=one<.3?{name:'Tree stump',path:[[0,.5],[.5,.5]],w:.5,bare:true,bonk:true,...wood}:{name:'Fallen log',parts:[['down',6+Math.round(2*roll(t.n,i,8))]],w:.4,h:.5,ramp:6,...wood};if(stand(t,i,one>.65?.9:-.9,f,false))i+=22;}
    else if(t.kind==='park')for(let i=5,k=0;i<t.p.length-6;i+=4,k++){
      const half=Math.min(t.l[i],t.r[i]), out=Math.min(half-3,6);if(out<2)continue;
      // Every row has its own lengths and its own thickness of barrel.
      const [wide,tube]=[[.22,'Skinny tube'],[.4,'Tube'],[.6,'Barrel'],[.9,'Fat barrel'],[1.2,'Giant barrel']][Math.floor(roll(t.n,i,9)*5)], one=roll(t.n,i,10), [down,flat]=[[2.5,2],[3,2.5],[4,3],[5,4]][Math.floor(one*4)];
      const set=[[{name:'Ledge',colour:'#8d99a8',parts:[['down',12]],w:1,h:.38,box:true,solid:true,bare:true,ledge:true},{name:'Down rail',colour:'#e8452b',parts:[['down',7+Math.round(one*6)]],h:.45,ramp:8}],
        [{name:'Flat box',colour:'#1b7fd1',parts:[['down',8]],w:.6,box:true,h:.45,ramp:8},{name:'Down-flat-down',colour:'#d53b7a',parts:[['down',down],['flat',flat],['down',down]],h:.45,ramp:8}],
        [{name:tube,colour:'#51657f',parts:[['down',7+Math.round(one*5)]],w:wide,tube:true,h:Math.max(.45,wide*.62),ramp:8},{name:'Butter box',colour:'#23a36b',parts:[['down',9]],w:1.8,box:true,h:.35,ramp:8}]][k%3];
      stand(t,i,out,set[0],false);stand(t,i,-out,set[1],false);
    }
    else for(let i=4+(roll(t.n,2)*5|0);i<t.p.length-6;i+=5+(roll(t.n,i,5)*6|0)){
      const glade=t.kind==='glade', k=roll(t.n,i,6)<.5?1:-1, kind=roll(t.n,i,7), long=6+Math.round(5*roll(t.n,i,8));
      const f=kind<.25?{name:'Tree stump',path:[[0,.6],[.5,.6]],w:.5,bare:true,bonk:true,...wood}:kind<.42?{name:'Leaning trunk',path:[[0,.04],[2.4,.32],[7,1.2]],w:.36,bare:true,jam:true,...wood}:{name:'Fallen log',parts:[['down',long]],w:.42,h:.55,ramp:8,...wood};
      // In a glade it lies right on your way down. Beside a trail it is a few metres into the trees.
      if(glade)stand(t,i,k*2,f,false);else for(const out of [3.5,6])if(stand(t,i,k*((k>0?t.l[i]:t.r[i])+out),f,true))break;
    }
  }
  for(const f of d.steel||[]){
    const c=Math.cos(f.way), n=Math.sin(f.way), h=rail({...f,curve:undefined}), long=h.off-h.on;Object.assign(h,{way:f.way,c,n,width:h.w});
    if(f.sway){const g=2*Math.PI*f.waves/long;h.side=u=>{const v=clamp(u-h.on,0,long);return f.sway*Math.sin(v*g)*ease(v/22)*ease((long-v)/22);};}
    // Steel round a bend: how far left of a straight line it is, every 4 metres, in one smooth curve.
    if(f.curve){const C=f.curve, g=i=>i<0?0:i<C.length?C[i]:C.at(-1)+(C.at(-1)-C.at(-2))*(i-C.length+1);h.side=u=>{const a=(u-h.on)/4;if(a<=-1)return 0;const i=Math.floor(a), t=a-i, v=1-t;return (v*v*v*g(i-1)+(3*t*t*t-6*t*t+4)*g(i)+(3*v*v*v-6*v*v+4)*g(i+1)+t*t*t*g(i+2))/6;};}
    if(h.side)h.slant=u=>Math.atan((h.side(u+.3)-h.side(u-.3))/.6); // which way it points there
    h.set(q=>{const u=q-h.s, b=h.side?.(u)||0;return ground(h.s+c*u-n*b,h.x+n*u+c*b);});jibs.push(h);
    const m=h.end+24, box=f.curve?[1e9,-1e9,1e9,-1e9]:[h.s-m*Math.abs(n)-26,h.s+m*Math.abs(c)+26,h.x-m*Math.abs(n)-26,h.x+m*Math.abs(n)+26];
    if(f.curve)for(let u=-24;u<=m;u+=6){const b=h.side(u), s=h.s+c*u-n*b, x=h.x+n*u+c*b;box[0]=Math.min(box[0],s-26);box[1]=Math.max(box[1],s+26);box[2]=Math.min(box[2],x-26);box[3]=Math.max(box[3],x+26);}
    file(steel,box,h);
  }
  const jibsAt=(s,x)=>steel.get(key(s,x))||NONE;
  // Riders have packed the snow on the way up to a jib and past it. 0 is packed, 1 is as deep as around it.
  const packed=(s,x)=>{let k=1;for(const h of jibsAt(s,x)){const a=s-h.s, b=x-h.x, u=a*h.c+b*h.n, w=Math.abs(b*h.c-a*h.n-lean(h,u))-h.w/2;if(u>-18&&u<h.end+12&&w<2.4)k=Math.min(k,Math.max(ease((w-1.1)/1.3),1-ease(Math.min((u+18)/8,(h.end+12-u)/8))));}return k;};
  // What people have shovelled (dig.js) comes and goes while you ride.
  const works=makeWorks();
  const lump=(s,x)=>{let y=0;for(const h of jibsAt(s,x)){const a=s-h.s, b=x-h.x;y=Math.max(y,bump(h,a*h.c+b*h.n,b*h.c-a*h.n));}const list=lumps.get(key(s,x));if(list)for(const h of list){const a=s-h.s, b=x-h.x;y=Math.max(y,bump(h,a*h.c+b*h.n,b*h.c-a*h.n));}for(const o of works.near(s,x)){const h=works.shape(o.id);if(h){const a=s-h.s, b=x-h.x;y=Math.max(y,bump(h,a*h.c+b*h.n,b*h.c-a*h.n));}}return y;};
  // Paths and roofs come on top of that.
  const heap=(s,x)=>{let y=lump(s,x);const w=trod(s,x), list=drifts.get(key(s,x));if(w)y=Math.max(y,w.up);if(list)for(const f of list)y=Math.max(y,roofAt(f,s,x));return y;};
  const height=(s,x)=>ground(s,x)+heap(s,x);
  // The side hit you are riding up: metres left to its lip.
  const facing=(list,s,x)=>{for(const h of list){const a=s-h.s, b=x-h.x, u=a*h.c+b*h.n;if(u>-24&&u<=h.lip&&Math.abs(b*h.c-a*h.n)<h.width/2+.4)return {left:h.lip-u,on:u>h.lip*.35,h};}return null;};
  const kicker=(s,x)=>facing(lumps.get(key(s,x))||NONE,s,x)||(works.hits.length?facing(works.hits,s,x):null);

  /* ---------- where each tree stands ---------- */
  // What is known of each square so far, kept in blocks of 64 by 64 that are made when somebody comes by.
  const known=new Map();let block_=null, blockKey=NaN;
  const kept=(i,j)=>{const k=(i>>6)*65536+(j>>6);if(k!==blockKey){block_=known.get(k);if(!block_)known.set(k,block_=new Uint8Array(4096));blockKey=k;}return block_;}, [S0,S1,X0,X1]=ends;
  // The tree in one square, or null.
  const tree=(i,j)=>{
    const known=kept(i,j), at=(i&63)*64+(j&63);if(known[at]===1)return null;
    const s_=(i+.5)*CELL, x_=(j+.5)*CELL-side;if(s_<S0||s_>S1||x_<X0||x_>X1)return null;
    // Out on the land between the resorts a tree goes by where it is on the earth, so it is the same one on either resort's map.
    let s, x;if(land&&(s_<0||s_>length||Math.abs(x_)>side)){let [e,n]=land.onEarth(s_,x_);i=Math.floor(e/CELL);j=Math.floor(n/CELL);[s,x]=land.fromEarth((i+.5+(roll(i,j,1)-.5)*.62)*CELL,(j+.5+(roll(i,j,2)-.5)*.62)*CELL);}
    else{s=(i+.5+(roll(i,j,1)-.5)*.62)*CELL;x=(j+.5+(roll(i,j,2)-.5)*.62)*CELL-side;}
    if(!known[at]){
      const c=woods(s,x);let yes=c>.1&&roll(i,j,3)<Math.min(.93,c*1.2);
      if(yes){const n=near(s,x,null);yes=!(n&&n.edge<(n.t.kind==='glade'?-1:n.t.path&&!n.t.hood?1.1:1.6))&&!inLine(s,x)&&!built(stands,s,x)&&!(lumps.get(key(s,x))||NONE).some(h=>{const a=s-h.s,b=x-h.x,u=a*h.c+b*h.n;return u>-16&&u<h.end+12&&Math.abs(b*h.c-a*h.n)<(h.giant?h.width/2+3:4.5);})&&!jibsAt(s,x).some(h=>{const a=s-h.s,b=x-h.x,u=a*h.c+b*h.n;return u>-20&&u<h.end+15&&Math.abs(b*h.c-a*h.n-lean(h,u))<h.w/2+2;});}
      known[at]=yes?2:1;if(!yes)return null;
    }
    const size=roll(i,j,4);return {s,x,k:.85+1.05*size**1.3,a:size*3,r:TRUNK};
  };
  // What you would ride into here: a tree or a lift tower, the nearest one.
  const posts=new Map();for(const [s,x] of towers)file(posts,[s-2,s+2,x-2,x+2],{s,x,k:1.1,r:.55});
  for(const [s,x,r,k,what] of d.blocks||[])file(posts,[s-r-1,s+r+1,x-r-1,x+r+1],{s,x,k:k/8.4,r,what:what||(r>5?'Rock tower':'Pillar')});
  // The outside of every building, a post at each step of its walls.
  for(const w of town?.walls||[])if(w.solid){const c=Math.cos(w.way), n=Math.sin(w.way), a=w.d/2-.5, b=w.w/2-.5, put=(z,y)=>{const s=w.s+z*c-y*n, x=w.x+z*n+y*c;file(posts,[s-2,s+2,x-2,x+2],{s,x,k:1.1,r:.7});};
    for(let y=-b;y<=b+.01;y+=2*b/Math.ceil(b))for(const z of [-a,a])put(z,y);for(let z=-a;z<=a+.01;z+=2*a/Math.ceil(a))for(const y of [-b,b])put(z,y);}
  for(const f of roofs)for(const o of roofPosts(f))file(posts,[o.s-2,o.s+2,o.x-2,o.x+2],o);
  const block=(s,x)=>{
    let best=null, least=1.4;const look=o=>{if(!o)return;const far=Math.hypot(o.s-s,o.x-x);if(far<least){least=far;best=o;}};
    const i=Math.floor(s/CELL), j=Math.floor((x+side)/CELL);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)look(tree(i+a,j+b));
    for(const o of posts.get(key(s,x))||NONE)look(o);
    return best;
  };

  /* ---------- snow ---------- */
  const soft=(s,x)=>{const k=works.firm(s,x);return k?k*lying(s,x):0;};
  const lying=(s,x)=>{
    if(run.decor.wild){const l=town&&level(town.bases,s,x);return (.84+.16*woods(s,x))*(l?1-l[1]/.94:1);} // nobody has been here: deep snow on the lines too
    const n=near(s,x,null,true);let out=n?clamp((n.edge+1)/4.5,0,1):1;if(!out)return 0;if(land&&!n&&land.inside(s,x)<1)out*=1-.8*land.packed(s,x);
    if(run.decor.made){const w=near(s,x);if(w?.t.wild&&w.t.half)out*=mix(.42,1,ease((w.edge+2)/6));} // the wind has packed the wild ways of a made-up mountain, so you keep your speed
    const l=town&&level(town.bases,s,x);const w=trod(s,x), deep=out*(.68+.28*woods(s,x))*packed(s,x)*(l?1-l[1]/.94:1);
    if(drifts.get(key(s,x))?.some(f=>roofAt(f,s,x)>.3))return Math.min(deep,.34);
    return w?Math.min(deep,mix(.34,deep,w.deep)):deep; // knee deep in the open, deepest under the trees where nobody has been
  };
  // It lies deep there, but it is ridden as if it were shallower: slowed by all of it, nobody carried enough speed to fly off the cliffs.
  const firm=run.decor.wild?(s,x)=>{const l=town&&level(town.bases,s,x);return (.46+.4*woods(s,x))*(l?1-l[1]/.94:1)*works.firm(s,x);}:undefined;
  /* Which way is down from here. A trail pulls you along it until you are well off it, or crossing it. Without one it is the fall line. */
  const down=(s,x,going)=>{
    const g=9, a=(ground(s+g,x)-ground(s-g,x))/2/g, b=(ground(s,x+g)-ground(s,x-g))/2/g, steep=Math.hypot(a,b), n=near(s,x,going);
    let c=Math.cos(going)*.03, e=Math.sin(going)*.03;const w=n?1-ease(n.edge/REACH):0;
    if(steep>.02){const k=(1-w)*Math.min(1,steep/.12);c-=k*a/steep;e-=k*b/steep;}
    if(w){const to=bearing(n);c+=w*Math.cos(to);e+=w*Math.sin(to);}
    // Close to where the map ends, down never leads out: it swings along the edge and a little back in.
    const back=(v,gap)=>{const k=1-ease((gap-RIM)/110);return Math.max(v,mix(v,.35,k));};
    c=back(c,s-edge[0]+RIM);c=-back(-c,edge[1]+RIM-s);e=back(e,x-edge[2]+RIM);e=-back(-e,edge[3]+RIM-x);
    return going+round(Math.atan2(e,c)-going);
  };
  // Straight down the hill from here, whatever trails there are. Null where it is close to flat.
  const fall=(s,x)=>{const g=9, a=ground(s+g,x)-ground(s-g,x), b=ground(s,x+g)-ground(s,x-g);return Math.hypot(a,b)/2/g>.07?Math.atan2(-b,-a):null;};
  /* The rest of the game asks about a place by `s` alone: how steep, how high. Here that means along `base` from the rider it was last asked for. */
  let me={s:0,x:0,base:0,c:1,n:0};const view={at:null}; // `view.at` is somewhere else to look at for a while, like the lift you are riding up on
  const at=p=>{const base=p.base||0;me={s:p.s,x:p.x,base,c:Math.cos(base),n:Math.sin(base)};}, base=s=>{const u=s-me.s;return ground(me.s+u*me.c,me.x+u*me.n);};
  // You can drop in at the top of every trail and every lift.
  const spots=[...trails.filter(t=>t.title).map(t=>({name:t.title,id:t.id,s:t.p[1][0],x:t.p[1][1],base:t.dir[1]})),
    ...lifts.map(l=>{const s=l.top[0]+Math.cos(l.way)*9, x=l.top[1]+Math.sin(l.way)*9;return {name:l.name,lift:true,s,x,base:down(s,x,l.way+Math.PI)};})];
  const start=spots.find(o=>o.id===run.start)||spots[0];
  // From here to the picture on the trail map, in its metres right and down, and back.
  const m=d.map, onMap=(s,x)=>{const [a,b]=m.down;return [m.origin[0]+s*a-x*b,m.tall-(m.origin[1]+s*b+x*a)];};
  const fromMap=(p,q)=>{const [a,b]=m.down, u=p-m.origin[0], v=m.tall-q-m.origin[1];return [u*a+v*b,v*a-u*b];};
  return {open:true,real:true,village:town,float:run.float||1,cushion:run.cushion||1,rings,pads,panes,sights:d.sights||[],blocks:d.blocks||[],lights:d.lights||[],dark:d.dark||[],heli:d.heli||null,cloud:d.cloud?[-700,-200,220,650].reduce((a,x)=>a+ground(d.cloud,x)/4,0)+6:0,made:!!run.decor.made,decor:run.decor,length,finish:length+1e3,wide:side,legs:[],features:jibs,rails:jibs,jibsAt,pipes,courses:d.courses||[],roughness:()=>.55,
    at,here:()=>view.at||me,view,paths:trails.filter(t=>t.path),trod,base,pitch:s=>(base(s+.4)-base(s-.4))/.8,centre:()=>0,bend:()=>Math.tan(me.base),turned:()=>me.base,curve:()=>0,half:()=>side,
    span:[edge[0],edge[1]],room:(s,x)=>clamp(x,edge[2],edge[3]),edge:{s0:edge[0],s1:edge[1],x0:edge[2],x1:edge[3]},ends,land,bearing:land?.bearing||0,onEarth:land?.onEarth,fromEarth:land?.fromEarth,peaks:land?.peaks||[],height,ground,snow:soft,firm,heap,railY:(f,s)=>f.steel(s),woods,near,down,fall,tree,block,kicker,lump,trails,lifts,works,get hits(){return works.hits.length?[...hits,...works.hits]:hits;},busy:(s,x)=>inLine(s,x)||built(stands,s,x,10),spots,start,onMap,fromMap,
    // `on` is the trail you were on: where two meet you stay on it until you really leave it.
    onTrail:(s,x,on=-1)=>{const n=near(s,x);if(!n||n.edge>=0)return null;return trails[on]&&n.t.n!==on&&near(s,x,null,false,on)?.edge<3?trails[on]:n.t.title?n.t:null;},
    around:(s,x,far)=>{const out=[], i=Math.floor(s/CELL), j=Math.floor((x+side)/CELL), m=Math.ceil(far/CELL);for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++){const o=tree(i+a,j+b);if(o)out.push(o);}for(const o of posts.get(key(s,x))||NONE)out.push(o);return out;},
    // The lift you can take from here: within a few steps of where it loads.
    // On a mountain with a helicopter that is the one waiting on its pad.
    liftAt:(s,x)=>d.heli&&Math.hypot(d.heli.s-s,d.heli.x-x)<30?{heli:true,name:'Helicopter'}:lifts.find(l=>!l.carpet&&Math.hypot(l.foot[0]-s,l.foot[1]-x)<34)||null};
}
