/* A whole mountain with no edges: real ground, real tree cover, and every trail, link and lift where it really is. No graphics in here.
   s and x lie on a straight map: s runs the way the mountain mostly falls and x to the left of it. A trail can point any way across that map, so
   a rider carries `base`, the way down from where they are, and steers to either side of it. On a trail that is along the trail, in the trees
   it is straight down the hill. The data comes from tools/roam.py. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
const round=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
// The same trees and side hits on every phone, so friends dodge the same ones: whole numbers only.
const roll=(i,j,k=0)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+Math.imul(k,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export const CELL=6;              // metres: at most one tree stands in each square this size
export const PAD=960, RIM=90;    // metres of made-up mountain drawn past the survey so its end is never seen, and how far inside it riders are turned back
const BIN=48, WILD=new Set(['glade','bowl','mogul']);
const TRUNK=.34, REACH=16;        // how thick a tree is to run into, and how far from a trail its direction still counts

export function openCourse(run,d,{survey,jump,bump}){
  const real=survey(d), length=(d.rows-1)*d.step, side=(d.cols-1)*d.step/2, 
    // Past the survey the hill carries on the way it was going: the last stretch turned over, and flattening out further away.
    ground=(s,x)=>{const a=clamp(s,0,length), b=clamp(x,-side,side), y=real.at(a,0,b);if(a===s&&b===x)return y;const rise=y-real.at(clamp(2*a-s,0,length),0,clamp(2*b-x,-side,side));return y+rise/(1+Math.abs(rise)/260);};
  /* ---------- trees ---------- */
  const wide=Math.ceil(d.cols/2)*2, cover=new Uint8Array(d.rows*wide);
  for(let i=0;i<d.trees.length;i++){const c=d.trees.charCodeAt(i), v=c>92?c-36:c-35;cover[i*2]=v/9|0;cover[i*2+1]=v%9;}
  // How much of the ground here is under trees, 0 to 1.
  const woods=(s,x)=>{s=2*clamp(s,0,length)-s;x=2*clamp(x,-side,side)-x;const a=clamp(s/d.step,0,d.rows-1.001), b=clamp((x-d.x0)/d.step,0,d.cols-1.001), i=a|0, j=b|0, u=a-i, v=b-j, at=(i,j)=>cover[i*wide+j];
    return ((at(i,j)*(1-v)+at(i,j+1)*v)*(1-u)+(at(i+1,j)*(1-v)+at(i+1,j+1)*v)*u)/8;};

  /* ---------- trails ---------- */
  const bins=new Map(), key=(s,x)=>Math.floor(s/BIN)*4096+Math.floor(x/BIN)+2048, trails=[], steps=[];
  const file=(map,box,v)=>{for(let i=Math.floor(box[0]/BIN);i<=Math.floor(box[1]/BIN);i++)for(let j=Math.floor(box[2]/BIN);j<=Math.floor(box[3]/BIN);j++){const k=i*4096+j+2048;if(map.has(k))map.get(k).push(v);else map.set(k,[v]);}};
  const add=(line,t)=>{
    // A point every 14 metres or so, with corners rounded off.
    let p=[line[0]];for(let i=1;i<line.length;i++){const [a,b]=line[i-1], n=Math.max(1,Math.round(Math.hypot(line[i][0]-a,line[i][1]-b)/14));for(let k=1;k<=n;k++)p.push([a+(line[i][0]-a)*k/n,b+(line[i][1]-b)*k/n]);}
    for(let r=0;r<2;r++)p=p.map((q,i)=>i&&i<p.length-1?[0,1].map(j=>(p[i-1][j]+2*q[j]+p[i+1][j])/4):q);
    if(ground(...p[0])<ground(...p.at(-1)))p.reverse();
    const most=t.wide/2+7, dir=p.map((q,i)=>{const a=p[Math.max(0,i-1)], b=p[Math.min(p.length-1,i+1)];return Math.atan2(b[1]-a[1],b[0]-a[0]);});
    // The open snow on each side: out to where the trees begin.
    const reach=k=>{const w=p.map(([s,x],i)=>{let e=4;while(e<most&&woods(s-Math.sin(dir[i])*e*k,x+Math.cos(dir[i])*e*k)<.42)e+=2;return clamp(e-2,t.least,28);});return w.map((v,i)=>(w[Math.max(0,i-1)]+2*v+w[Math.min(p.length-1,i+1)])/4);};
    Object.assign(t,{p,dir,l:reach(1),r:reach(-1),n:trails.length});trails.push(t);
    for(let i=1;i<p.length;i++){const [a,b]=[p[i-1],p[i]], long=Math.hypot(b[0]-a[0],b[1]-a[1]);if(long<.01)continue;
      const q={t,i,s:a[0],x:a[1],c:(b[0]-a[0])/long,n:(b[1]-a[1])/long,long}, m=30+REACH;steps.push(q);
      file(bins,[Math.min(a[0],b[0])-m,Math.max(a[0],b[0])+m,Math.min(a[1],b[1])-m,Math.max(a[1],b[1])+m],q);}
  };
  for(const [id,title,level,kind,w,line] of d.trails)add(line,{id,title,level,kind,wide:w,least:kind==='glade'?4:6,wild:WILD.has(kind)});
  for(const line of d.links)if(line.length>1)add(line,{id:'',title:'',level:'green',kind:'link',wide:12,least:4,wild:false});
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
    const long=Math.hypot(s2-s1,x2-x1), low=ground(s1,x1)<=ground(s2,x2), foot=low?[s1,x1]:[s2,x2], top=low?[s2,x2]:[s1,x1], way=Math.atan2(top[1]-foot[1],top[0]-foot[0]), n=Math.max(1,Math.round(long/70)), carpet=kind==='magic_carpet';
    const l={name,kind,long,foot,top,way,carpet,posts:Array.from({length:n+1},(_,i)=>[foot[0]+(top[0]-foot[0])*i/n,foot[1]+(top[1]-foot[1])*i/n])};
    if(!carpet)for(const p of l.posts)towers.push(p);
    return l;
  });
  const inLine=(s,x)=>lifts.some(l=>{const a=s-l.foot[0], b=x-l.foot[1], c=Math.cos(l.way), n=Math.sin(l.way), u=a*c+b*n;return u>-22&&u<l.long+22&&Math.abs(b*c-a*n)<(u<14||u>l.long-14?14:6);});

  /* ---------- side hits ----------
     Banks at the edge of a trail that people ride up and pop off, back towards the middle. Made of the same snow, so there is no paint on them. */
  const hits=[], lumps=new Map();
  for(const t of trails){
    if(!t.title||t.kind==='glade'||t.kind==='pipe'||t.p.length<12)continue;
    for(let i=4+(roll(t.n,1)*4|0);i<t.p.length-5;i+=5+(roll(t.n,i)*6|0)){
      const k=roll(t.n,i,2)<.5?1:-1, half=k>0?t.l[i]:t.r[i], way=t.dir[i]-k*.14, off=k*(half-.6), s=t.p[i][0]-Math.sin(t.dir[i])*off, x=t.p[i][1]+Math.cos(t.dir[i])*off;
      const drop=(ground(s,x)-ground(s+Math.cos(way)*18,x+Math.sin(way)*18))/18, bent=Math.abs(round(t.dir[Math.min(t.p.length-1,i+2)]-t.dir[i-1]));
      if(drop<.13||drop>.55||bent>.5||half<6||near(s,x,null).t!==t||inLine(s,x)||hits.some(h=>Math.hypot(h.s-s,h.x-x)<34))continue;
      const size=roll(t.n,i,3), f=jump({kind:'jump',s:0,x:0,h:.65+.6*size,angle:16+8*size,table:1.2,land:9+5*size,width:3.6+1.2*size}), h={...f,s,x,way,c:Math.cos(way),n:Math.sin(way),t};
      hits.push(h);const m=f.end+4;file(lumps,[s-m,s+m,x-m,x+m],h);
    }
  }
  const lump=(s,x)=>{let y=0;const list=lumps.get(key(s,x));if(list)for(const h of list){const a=s-h.s, b=x-h.x;y=Math.max(y,bump(h,a*h.c+b*h.n,b*h.c-a*h.n));}return y;};
  const height=(s,x)=>ground(s,x)+lump(s,x);
  // The side hit you are riding up: metres left to its lip.
  const kicker=(s,x)=>{for(const h of lumps.get(key(s,x))||NONE){const a=s-h.s, b=x-h.x, u=a*h.c+b*h.n;if(u>-24&&u<=h.lip&&Math.abs(b*h.c-a*h.n)<h.width/2+.4)return {left:h.lip-u,on:u>h.lip*.35,h};}return null;};

  /* ---------- where each tree stands ---------- */
  const M=PAD/CELL, N=Math.ceil(length/CELL)+1+M, W=Math.ceil(side*2/CELL)+1+M, known=new Uint8Array((N+M)*(W+M));
  // The tree in one square, or null.
  const tree=(i,j)=>{
    if(i<-M||j<-M||i>=N||j>=W)return null;const at=(i+M)*(W+M)+j+M;if(known[at]===1)return null;
    const s=(i+.5+(roll(i,j,1)-.5)*.62)*CELL, x=(j+.5+(roll(i,j,2)-.5)*.62)*CELL-side;
    if(!known[at]){
      const c=woods(s,x);let yes=c>.1&&roll(i,j,3)<Math.min(.93,c*1.2);
      if(yes){const n=near(s,x,null);yes=!(n&&n.edge<(n.t.kind==='glade'?-1:1.6))&&!inLine(s,x)&&!(lumps.get(key(s,x))||NONE).some(h=>{const a=s-h.s,b=x-h.x,u=a*h.c+b*h.n;return u>-16&&u<h.end+12&&Math.abs(b*h.c-a*h.n)<4.5;});}
      known[at]=yes?2:1;if(!yes)return null;
    }
    const size=roll(i,j,4);return {s,x,k:.85+1.05*size**1.3,a:size*3,r:TRUNK};
  };
  // What you would ride into here: a tree or a lift tower, the nearest one.
  const posts=new Map();for(const [s,x] of towers)file(posts,[s-2,s+2,x-2,x+2],{s,x,k:1.1,r:.55});
  const block=(s,x)=>{
    let best=null, least=1.4;const look=o=>{if(!o)return;const far=Math.hypot(o.s-s,o.x-x);if(far<least){least=far;best=o;}};
    const i=Math.floor(s/CELL), j=Math.floor((x+side)/CELL);for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)look(tree(i+a,j+b));
    for(const o of posts.get(key(s,x))||NONE)look(o);
    return best;
  };

  /* ---------- snow ---------- */
  const soft=(s,x)=>{
    const n=near(s,x,null,true), out=n?clamp((n.edge+1)/4.5,0,1):1;if(!out)return 0;
    return out*(.68+.28*woods(s,x)); // knee deep in the open, deepest under the trees where nobody has been
  };
  /* Which way is down from here. A trail pulls you along it until you are well off it, or crossing it. Without one it is the fall line. */
  const down=(s,x,going)=>{
    const g=9, a=(ground(s+g,x)-ground(s-g,x))/2/g, b=(ground(s,x+g)-ground(s,x-g))/2/g, steep=Math.hypot(a,b), n=near(s,x,going);
    let c=Math.cos(going)*.03, e=Math.sin(going)*.03;const w=n?1-ease(n.edge/REACH):0;
    if(steep>.02){const k=(1-w)*Math.min(1,steep/.12);c-=k*a/steep;e-=k*b/steep;}
    if(w){const to=bearing(n);c+=w*Math.cos(to);e+=w*Math.sin(to);}
    // Close to where the map ends, down never leads out: it swings along the edge and a little back in.
    const back=(v,gap)=>{const k=1-ease((gap-RIM)/110);return Math.max(v,mix(v,.35,k));};
    c=back(c,s);c=-back(-c,length-s);e=back(e,x+side);e=-back(-e,side-x);
    return going+round(Math.atan2(e,c)-going);
  };
  /* The rest of the game asks about a place by `s` alone: how steep, how high. Here that means along `base` from the rider it was last asked for. */
  let me={s:0,x:0,base:0,c:1,n:0};
  const at=p=>{const base=p.base||0;me={s:p.s,x:p.x,base,c:Math.cos(base),n:Math.sin(base)};}, base=s=>{const u=s-me.s;return ground(me.s+u*me.c,me.x+u*me.n);};
  // You can drop in at the top of every trail and every lift.
  const spots=[...trails.filter(t=>t.title).map(t=>({name:t.title,id:t.id,s:t.p[1][0],x:t.p[1][1],base:t.dir[1]})),
    ...lifts.map(l=>{const s=l.top[0]+Math.cos(l.way)*9, x=l.top[1]+Math.sin(l.way)*9;return {name:l.name,lift:true,s,x,base:down(s,x,l.way+Math.PI)};})];
  const start=spots.find(o=>o.id===run.start)||spots[0];
  // From here to the picture on the trail map, in its metres right and down, and back.
  const m=d.map, onMap=(s,x)=>{const [a,b]=m.down;return [m.origin[0]+s*a-x*b,m.tall-(m.origin[1]+s*b+x*a)];};
  return {open:true,real:true,decor:run.decor,length,finish:length+1e3,wide:side,legs:[],features:[],rails:[],pipes:[],roughness:()=>.55,
    at,here:()=>me,base,pitch:s=>(base(s+.4)-base(s-.4))/.8,centre:()=>0,bend:()=>Math.tan(me.base),turned:()=>me.base,curve:()=>0,half:()=>side,
    span:[RIM,length-RIM],room:(s,x)=>clamp(x,RIM-side,side-RIM),height,ground,snow:soft,railY:()=>0,woods,near,down,tree,block,kicker,lump,trails,lifts,hits,spots,start,onMap,
    // `on` is the trail you were on: where two meet you stay on it until you really leave it.
    onTrail:(s,x,on=-1)=>{const n=near(s,x);if(!n||n.edge>=0)return null;return trails[on]&&n.t.n!==on&&near(s,x,null,false,on)?.edge<3?trails[on]:n.t.title?n.t:null;},
    around:(s,x,far)=>{const out=[], i=Math.floor(s/CELL), j=Math.floor((x+side)/CELL), m=Math.ceil(far/CELL);for(let a=-m;a<=m;a++)for(let b=-m;b<=m;b++){const o=tree(i+a,j+b);if(o)out.push(o);}for(const o of posts.get(key(s,x))||NONE)out.push(o);return out;},
    // The lift you can take from here: within a few steps of where it loads.
    liftAt:(s,x)=>lifts.find(l=>!l.carpet&&Math.hypot(l.foot[0]-s,l.foot[1]-x)<34)||null};
}
