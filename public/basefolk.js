/* The people at the bottom of the hill. Everyone has somewhere to be: they click out at the rack, stand in line for food, find a table, warm up
   by the fire, dance, or stand around talking, and after a while they go and do something else. No graphics in here; people.js draws them.
   Where there is to go comes from the base itself (`spots` and `walls`, in metres along and across the hill). */
import {dress} from './people.js';
const any=(r,a,b)=>a+(b-a)*r(), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const STAY={stand:[25,80],eat:[35,90],sit:[40,110],warm:[30,100],dance:[40,150],queue:[5,11],rack:[4,8],door:[12,70]}, WISH={stand:3,eat:2.4,sit:2,warm:2.6,dance:3,queue:2.4,door:1.3};
export const STAFF=['dj','serve'];
/* A plain base, for a mountain that has no village yet: people talking on the snow in front of the lodge. */
export function plainBase(course){
  if(course.decor?.indoor||course.hall)return null;
  let s0=course.finish+98, x0=2;
  if(course.open){const l=course.lifts.reduce((a,b)=>course.height(...b.foot)<course.height(...a.foot)?b:a);s0=l.foot[0]+52;x0=l.foot[1];}
  const walls=[{s:s0,x:x0,way:Math.PI,w:32,d:17}], spots=[];if(!course.open)walls.push({s:s0-20,x:-26,way:Math.PI,w:11,d:9},{s:s0-14,x:31,way:Math.PI,w:13,d:9});
  let g=0;for(const [ds,dx,n] of [[-19,-9,5],[-23,6,4],[-15,14,3],[-30,-2,4],[-33,15,5],[-29,-16,3],[-41,8,3],[-39,-9,4],[-14,-3,3],[-47,-19,3],[-45,21,4]]){g++;
    for(let i=0;i<n;i++){const a=i/n*Math.PI*2+g*1.3, r=.55+n*.09;spots.push({s:s0+ds+Math.cos(a)*r,x:x0+dx+Math.sin(a)*r,way:wrap(a+Math.PI),do:'stand',group:'talk'+g});}}
  for(const dx of [-6,0,6])spots.push({s:s0-9.6,x:x0+dx,way:0,do:'door',group:'door'+dx});
  for(let i=0;i<5;i++)spots.push({s:s0-26,x:x0+20+i*.9,way:0,do:'rack',group:'rack'});
  return {spots,walls};
}
/* ---------- ways round the walls ---------- */
const LOOSE=.45;
export function ways(walls){
  const W=walls.map(w=>({...w,c:Math.cos(w.way),n:Math.sin(w.way),a:w.d/2,b:w.w/2})), into=(w,s,x)=>{s-=w.s;x-=w.x;return [s*w.c+x*w.n,-s*w.n+x*w.c];}, outof=(w,u,v)=>[w.s+u*w.c-v*w.n,w.x+u*w.n+v*w.c];
  const inside=(s,x,m=LOOSE)=>W.some(w=>{const [u,v]=into(w,s,x);return Math.abs(u)<w.a+m&&Math.abs(v)<w.b+m;});
  const clear=(p,q)=>!W.some(w=>{const a=into(w,...p), b=into(w,...q);let lo=0, hi=1;for(const [i,h] of [[0,w.a+LOOSE],[1,w.b+LOOSE]]){const d=b[i]-a[i];if(Math.abs(d)<1e-6){if(Math.abs(a[i])>=h)return false;continue;}let t=(-h-a[i])/d, u=(h-a[i])/d;if(t>u)[t,u]=[u,t];lo=Math.max(lo,t);hi=Math.min(hi,u);if(lo>=hi)return false;}return true;});
  const corners=W.flatMap(w=>[[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>outof(w,i*(w.a+LOOSE+.15),j*(w.b+LOOSE+.15)))).filter(p=>!inside(...p)), long=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const links=corners.map((a,i)=>corners.map((b,j)=>i!==j&&clear(a,b)?long(a,b):Infinity));
  // Someone standing at a door or a counter is right against a wall, so the walk starts by stepping back from it.
  const free=(s,x)=>{for(let k=0;k<4;k++){const w=W.find(w=>{const [u,v]=into(w,s,x);return Math.abs(u)<w.a+LOOSE&&Math.abs(v)<w.b+LOOSE;});if(!w)break;const [u,v]=into(w,s,x), du=w.a+LOOSE+.02-Math.abs(u), dv=w.b+LOOSE+.02-Math.abs(v);[s,x]=du<dv?outof(w,u+(u<0?-du:du),v):outof(w,u,v+(v<0?-dv:dv));}return [s,x];};
  function path(from,to){
    const a=free(...from), b=free(...to), end=long(b,to)>.05?[b,to]:[to];if(clear(a,b))return long(a,from)>.05?[a,...end]:end;
    const cost=corners.map(c=>clear(a,c)?long(a,c):Infinity), via=corners.map(()=>-1), done=new Set();let best=Infinity, last=-1;
    for(;;){let i=-1;for(let j=0;j<corners.length;j++)if(!done.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j;if(i<0||cost[i]>=best)break;done.add(i);
      if(clear(corners[i],b)&&cost[i]+long(corners[i],b)<best){best=cost[i]+long(corners[i],b);last=i;}
      for(let j=0;j<corners.length;j++)if(cost[i]+links[i][j]<cost[j]){cost[j]=cost[i]+links[i][j];via[j]=i;}}
    if(last<0)return null;const out=[...end];for(let i=last;i>=0;i=via[i])out.unshift(corners[i]);return out;
  }
  return {path,inside,free,clear};
}
/* ---------- everyone ---------- */
export function makeFolk(base,{count,rand=Math.random}){
  const spots=base.spots.map((o,i)=>({...o,i,who:null})), way=ways(base.walls||[]), groups=new Map(), folk=[], staff=spots.filter(o=>STAFF.includes(o.do));
  for(const o of spots){const g=o.group??'one'+o.i;o.g=g;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(o);}
  for(const g of groups.values())if(g[0].do==='queue')g.sort((a,b)=>a.n-b.n);
  const public_=spots.filter(o=>!STAFF.includes(o.do)&&o.do!=='rack'&&o.do!=='door'), doors=spots.filter(o=>o.do==='door'), racks=spots.filter(o=>o.do==='rack');
  const kinds=new Set(public_.map(o=>o.do)), stay=o=>any(rand,...(STAY[o.do]||[30,60]));
  // One place to go: the kind first, then a group of that kind, sooner one with people in it already.
  function choose(p,kind){
    const list=[];let all=0;
    for(const [,g] of groups){const o=g[0].do;if(kind?o!==kind:!WISH[o]||o==='door')continue;
      const taken=g.filter(o=>o.who).length, free=o==='queue'?g.find((q,i)=>!q.who&&g.slice(i).every(r=>!r.who)):g[Math.floor(rand()*g.length)]?.who?g.find(q=>!q.who):null, spot=free||(o!=='queue'?g.find(q=>!q.who):null);if(!spot||p.spot&&spot.g===p.spot.g)continue;
      if(p.fed&&o==='queue'||o==='eat'&&!p.fed&&!kind)continue;
      const w=(kind?1:WISH[o])*Math.sqrt(g.length)*(taken&&taken<g.length?2.2:1);all+=w;list.push([w,spot]);}
    let n=rand()*all;for(const [w,spot] of list)if((n-=w)<=0)return spot;return list.at(-1)?.[1];
  }
  const leave=p=>{if(p.spot?.who===p)p.spot.who=null;};
  function go(p,spot){
    if(!spot)return false;const path=way.path([p.s,p.x],[spot.s,spot.x]);if(!path)return false;
    leave(p);p.spot=spot;spot.who=p;p.path=path;p.doing='walk';p.look.plate=p.fed&&spot.do==='eat';return true;
  }
  function settle(p){const o=p.spot;p.s=o.s;p.x=o.x;p.doing=o.do;p.left=stay(o);p.h=o.h||0;p.y=o.y;p.turn=o.way+(o.do==='dance'?any(rand,-.5,.5):0);p.path=null;
    if(o.do==='eat'){p.look.plate=!o.h;p.fed=false;}if(o.do==='warm'||o.do==='sit'||o.do==='stand'||o.do==='dance')p.look.mug=p.look.mug||rand()<(o.do==='dance'?.2:.3)?p.cup:null;else p.look.mug=null;}
  function next(p){
    const was=p.spot?.do;
    if(was==='queue'){if(p.spot.n>0){p.left=2;return;}p.fed=true;const eat=choose(p,'eat')||choose(p,'sit');if(rand()<.5)p.look.mug=p.cup;if(eat&&go(p,eat))return;p.fed=false;}
    if(rand()<.14&&doors.length){const d=doors[rand()*doors.length|0];if(!d.who&&go(p,d))return;}
    if(!go(p,choose(p)))p.left=any(rand,8,20);
  }
  const person=()=>{const look=dress(rand);return {look,s:0,x:0,way:0,turn:0,v:0,pace:any(rand,1.05,1.55),stride:rand()*9,one:rand(),cup:['#f2f0ea','#c8372d','#2d5fa8','#39424f'][rand()*4|0],doing:'stand',left:0,h:0,mixed:1,late:rand()};};
  for(const o of staff){const p=person();p.staff=true;p.spot=o;o.who=p;settle(p);p.way=p.turn;p.left=Infinity;if(o.do==='dj'){p.look.cans=true;p.look.helmet=null;}folk.push(p);}
  // Start with a base that has been open for hours: groups already together, some people on their way.
  for(let i=staff.length;i<count;i++){const p=person(), o=choose(p,rand()<.2&&kinds.has('eat')?'eat':undefined);if(!o)break;p.spot=o;o.who=p;p.fed=o.do==='eat';settle(p);p.way=p.turn;p.left*=rand();folk.push(p);
    if(rand()<.1){const from=public_[rand()*public_.length|0], [s,x]=way.free(from.s+any(rand,-4,4),from.x+any(rand,-4,4));p.s=s;p.x=x;p.y=undefined;go(p,o);}}
  let talkAt=0;
  /* `me` is where the player is, or null. `hidden(s,x)` says if a place is out of the picture. */
  function step(dt,{me=null,hidden=()=>false}={}){
    if(!(dt>0))return;dt=Math.min(dt,.1);
    if((talkAt-=dt)<0){talkAt=1.6;for(const g of groups.values()){if(rand()<.45)continue;const here=g.filter(o=>o.who&&o.who.doing!=='walk'&&!['dance','queue','dj'].includes(o.do)).map(o=>o.who);for(const p of here)p.talk=p.hear=p.laugh=false;if(here.length<2)continue;const one=here[rand()*here.length|0];for(const p of here){p.hear=p!==one;p.laugh=rand()<.12;}one.talk=true;}}
    for(const p of folk){
      if(p.doing==='in'){ // inside the lodge, or gone up for another lap
        if((p.left-=dt)>0)continue;const rack=racks.filter(o=>!o.who);
        if(rand()<.6&&rack.length){const r=rack[rand()*rack.length|0], s=r.s-any(rand,60,90), x=r.x*.4+any(rand,-6,6);if(hidden(s,x)&&!way.inside(s,x,2)&&(!me||Math.hypot(me.s-s,me.x-x)>25)){leave(p);p.s=s;p.x=x;p.y=undefined;p.spot=r;r.who=p;p.path=way.path([s,x],[r.s,r.x])||[[r.s,r.x]];p.doing='glide';p.v=7;p.on=true;p.look.mug=null;p.look.up=false;continue;}}
        p.doing='stand';if(!go(p,choose(p))){p.doing='in';p.left=4;}continue;
      }
      const moving=p.doing==='walk'||p.doing==='glide';
      if(moving){
        const to=p.path[0], ds=to[0]-p.s, dx=to[1]-p.x, far=Math.hypot(ds,dx), rest=far+p.path.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-p.path[i][0],q[1]-p.path[i][1]),0), glide=p.doing==='glide';
        let aim=Math.atan2(dx,ds), fast=glide?Math.min(7,.9+rest*.22):p.pace*Math.min(1,.35+rest*.6);
        // Going round whoever is in the way.
        if(!glide&&far>1.2)for(const o of folk){if(o===p||o.doing==='in')continue;const a=o.s-p.s, b=o.x-p.x, d=a*a+b*b;if(d>2.2||d<1e-4)continue;const turn=wrap(Math.atan2(b,a)-aim);if(Math.abs(turn)<1){aim+=(turn>0?-1:1)*.7*(1-Math.sqrt(d)/1.5);if(d<.4)fast*=.6;break;}}
        const off=wrap(aim-p.way);p.way+=off*(1-Math.exp(-(glide?2.6:6)*dt));p.edge=glide?off:0;if(!glide&&Math.abs(off)>1.1)fast*=.25;
        p.v+=(fast-p.v)*(1-Math.exp(-(glide?1.2:5)*dt));const go_=Math.min(p.v*dt,far), dir=far<1?Math.atan2(dx,ds):p.way;p.s+=Math.cos(dir)*go_;p.x+=Math.sin(dir)*go_;p.stride+=go_;
        if(far-go_<(p.path.length>1?.5:.06)){p.path.shift();if(!p.path.length){const was=p.doing;settle(p);p.v=0;if(was==='glide'){p.on=false;p.left=any(rand,3,6);}}}
        if(p.path)p.y=undefined;
      }else{
        p.way+=wrap(p.turn-p.way)*(1-Math.exp(-5*dt));
        if(p.doing==='queue'&&p.spot.n>0){const ahead=groups.get(p.spot.g)[groups.get(p.spot.g).indexOf(p.spot)-1];if(ahead&&!ahead.who&&(p.late-=dt)<0){p.late=any(rand,.3,1.1);const o=p.spot;o.who=null;p.spot=ahead;ahead.who=p;p.path=[[ahead.s,ahead.x]];p.doing='walk';continue;}}
        else if((p.left-=dt)<0){if(p.doing==='door'){leave(p);p.spot=null;p.doing='in';p.left=stay({do:'door'});continue;}next(p);}
      }
      // People look up when you ride or walk by.
      const near=me&&Math.hypot(me.s-p.s,me.x-p.x)<9?wrap(Math.atan2(me.x-p.x,me.s-p.s)-p.way):null;p.see=near!==null&&Math.abs(near)<1.7&&p.one<.75?near:null;
    }
  }
  return {folk,step,spots,way,groups};
}
