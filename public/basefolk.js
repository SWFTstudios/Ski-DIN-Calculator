/* The people at the bottom of the hill. Everyone has somewhere to be: they click out at the rack, stand in line for food, find a table, warm up
   by the fire, dance, or stand around talking, and after a while they go and do something else. No graphics in here; people.js draws them.
   Where there is to go comes from village.js: its `spots` and `walls`, in metres along and across the hill. */
import {dress} from './people.js';
import {dice} from './smalltalk.js';
import {secsOf} from './gestures.js';
const line=o=>o?.do==='queue'||o?.do==='lift'; // people here stand one behind the other
const any=(r,a,b)=>a+(b-a)*r(), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const STAY={stand:[25,80],eat:[35,90],sit:[40,110],warm:[30,100],dance:[40,150],queue:[5,11],lift:[3,6],rack:[4,8],door:[.3,1.2],stroll:[2,9],throw:[30,80],pose:[18,40],photo:[18,40],build:[40,90]}, WISH={stand:3,eat:2.4,sit:2,warm:2.6,dance:4.5,queue:2.4,lift:1.8,stroll:3.2,throw:2.6,pose:1.6,photo:1.6,build:1.6};
export const FELL=3.4, lying=p=>p.fell>0?Math.max(0,Math.min(1,(FELL-p.fell)/.3,p.fell/.9)):0; // seconds on the snow, and how far down they are
export const STAFF=['dj','serve'];
/* ---------- ways round the walls ---------- */
const LOOSE=.45;
// `bend` turns a place on the hill into one where the walls are straight, and back, for a room in a lodge where the trail curves (inside.js).
export function ways(walls,bend=null){
  const W=walls.map(w=>({...w,c:Math.cos(w.way),n:Math.sin(w.way),a:w.d/2,b:w.w/2})), into=(w,s,x)=>{s-=w.s;x-=w.x;return [s*w.c+x*w.n,-s*w.n+x*w.c];}, outof=(w,u,v)=>[w.s+u*w.c-v*w.n,w.x+u*w.n+v*w.c];
  const inside=(s,x,m=LOOSE)=>W.some(w=>{const [u,v]=into(w,s,x);return Math.abs(u)<w.a+m&&Math.abs(v)<w.b+m;});
  const clear=(p,q)=>!W.some(w=>{const a=into(w,...p), b=into(w,...q);let lo=0, hi=1;for(const [i,h] of [[0,w.a+LOOSE],[1,w.b+LOOSE]]){const d=b[i]-a[i];if(Math.abs(d)<1e-6){if(Math.abs(a[i])>=h)return false;continue;}let t=(-h-a[i])/d, u=(h-a[i])/d;if(t>u)[t,u]=[u,t];lo=Math.max(lo,t);hi=Math.min(hi,u);if(lo>=hi)return false;}return true;});
  const corners=W.flatMap(w=>[[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>outof(w,i*(w.a+LOOSE+.15),j*(w.b+LOOSE+.15)))).filter(p=>!inside(...p)), long=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const rows=[], links=i=>rows[i]||=corners.map((b,j)=>i!==j&&clear(corners[i],b)?long(corners[i],b):Infinity); // worked out when first needed
  // Someone standing at a door or a counter is right against a wall, so the walk starts by stepping back from it.
  const free=(s,x)=>{for(let k=0;k<4;k++){const w=W.find(w=>{const [u,v]=into(w,s,x);return Math.abs(u)<w.a+LOOSE&&Math.abs(v)<w.b+LOOSE;});if(!w)break;const [u,v]=into(w,s,x), du=w.a+LOOSE+.02-Math.abs(u), dv=w.b+LOOSE+.02-Math.abs(v);[s,x]=du<dv?outof(w,u+(u<0?-du:du),v):outof(w,u,v+(v<0?-dv:dv));}return [s,x];};
  function path(from,to){
    const a=free(...from), b=free(...to), end=long(b,to)>.05?[b,to]:[to];if(clear(a,b))return long(a,from)>.05?[a,...end]:end;
    const cost=corners.map(c=>clear(a,c)?long(a,c):Infinity), via=corners.map(()=>-1), done=new Set();let best=Infinity, last=-1;
    for(;;){let i=-1;for(let j=0;j<corners.length;j++)if(!done.has(j)&&cost[j]<(i<0?Infinity:cost[i]))i=j;if(i<0||cost[i]>=best)break;done.add(i);
      if(clear(corners[i],b)&&cost[i]+long(corners[i],b)<best){best=cost[i]+long(corners[i],b);last=i;}
      const row=links(i);for(let j=0;j<corners.length;j++)if(cost[i]+row[j]<cost[j]){cost[j]=cost[i]+row[j];via[j]=i;}}
    if(last<0)return null;const out=[...end];for(let i=last;i>=0;i=via[i])out.unshift(corners[i]);return out;
  }
  if(bend){const {in:i,out:o}=bend, back=p=>o(p);return {path:(a,b)=>path(i(...a),i(...b))?.map(back)??null,inside:(s,x,m)=>inside(...i(s,x),m),free:(s,x)=>{const a=i(s,x), b=free(...a);return a[0]===b[0]&&a[1]===b[1]?[s,x]:o(b);},clear:(a,b)=>clear(i(...a),i(...b))};}
  return {path,inside,free,clear};
}
/* ---------- everyone ---------- */
/* `cast(i,staff)` says who the i-th person is (whoIs in smalltalk.js), so that you meet the same people again. Without it they are strangers. */
export function makeFolk(base,{count,rand=Math.random,cast=null,nobody=false}){
  const spots=base.spots.map((o,i)=>({...o,i,who:null,do:o.do==='queue'&&/ lift /.test(o.group)?'lift':o.do})), way=ways(base.walls||[],base.bend), groups=new Map(), folk=[], staff=nobody?[]:spots.filter(o=>STAFF.includes(o.do));
  for(const o of spots){const g=(o.group??'one'+o.i)+' '+o.do;o.g=g;if(!groups.has(g))groups.set(g,[]);groups.get(g).push(o);}
  for(const g of groups.values())if(line(g[0]))g.sort((a,b)=>a.n-b.n);
  for(const o of spots)if(o.do==='throw')o.mate=groups.get(o.g).find(q=>q.n===(o.n^1)); // who their snowballs are for
  const public_=spots.filter(o=>!STAFF.includes(o.do)&&o.do!=='rack'&&o.do!=='door'&&o.do!=='rest'), doors=spots.filter(o=>o.do==='door'), racks=spots.filter(o=>o.do==='rack');
  const kinds=new Set(public_.map(o=>o.do)), stay=o=>any(rand,...(STAY[o.do]||[30,60]));
  // One place to go: the kind first, then a group of that kind, sooner one with people in it already.
  function choose(p,kind){
    const list=[];let all=0;
    for(const [,g] of groups){const o=g[0].do;if(kind?o!==kind:!WISH[o])continue;
      const taken=g.filter(o=>o.who).length, free=line(g[0])?g.find((q,i)=>!q.who&&g.slice(i).every(r=>!r.who)):g[Math.floor(rand()*g.length)]?.who?g.find(q=>!q.who):null, spot=free||(!line(g[0])?g.find(q=>!q.who):null);if(!spot||p.spot&&spot.g===p.spot.g)continue;
      if((o==='dance'||o==='sit'&&/ fire /.test(g[0].group||''))&&g.length>3&&g.length-taken<3)continue; // two places stay free for you and whoever you bring along
      if(p.fed&&o==='queue'||o==='eat'&&!p.fed&&!kind)continue;
      const w=(kind?1:WISH[o])*Math.sqrt(g.length)*(taken&&taken<g.length?g.length>12?2.2:5:1);all+=w;list.push([w,spot]);}
    let n=rand()*all;for(const [w,spot] of list)if((n-=w)<=0)return spot;return list.at(-1)?.[1];
  }
  const leave=p=>{if(p.spot?.who===p)p.spot.who=null;};
  function go(p,spot){
    if(!spot)return false;const path=way.path([p.s,p.x],[spot.s,spot.x]);if(!path)return false;
    leave(p);p.spot=spot;spot.who=p;p.path=path;p.doing='walk';p.look.toast=false;p.look.plate=p.fed&&spot.do==='eat';p.on=false;p.carry=spot.do==='lift';p.up=0;return true;
  }
  function settle(p){const o=p.spot;p.s=o.s;p.x=o.x;p.doing=o.do;p.left=stay(o);p.h=o.h||0;p.up=o.y||0;p.on=o.do==='lift';p.carry=false;p.turn=o.way+(o.do==='dance'?any(rand,-.5,.5):0);p.path=null;
    if(o.do==='eat'){p.look.plate=!o.h;p.fed=false;}if(o.do==='warm'||o.do==='sit'||o.do==='stand'||o.do==='dance')p.look.mug=p.look.mug||rand()<(o.do==='dance'?.2:.3)?p.cup:null;else p.look.mug=null;
    p.look.toast=o.do==='warm'&&!p.look.mug&&/ fire /.test(o.group||'')&&rand()<.55; // a marshmallow on a stick
    // Somebody you know comes up: a wave, and one back.
    const all=['stand','warm','sit','build','pose'].includes(o.do)&&groups.get(o.g).filter(q=>q.who&&q.who!==p&&q.who.doing!=='walk'&&!q.who.with);if(all&&all.length&&rand()<.5){p.hi=Math.max(p.hi,1);all[rand()*all.length|0].who.hi=1.2;}}
  function next(p){
    const was=p.spot?.do;
    if(line(p.spot)&&p.spot.n>0){p.left=2;return;}
    if(was==='queue'){p.fed=true;const eat=choose(p,'eat')||choose(p,'sit');if(rand()<.5)p.look.mug=p.cup;if(eat&&go(p,eat))return;p.fed=false;}
    if(was==='lift'&&!p.spot.n){leave(p);p.spot=null;p.on=false;p.doing='in';p.left=any(rand,20,70);return;} // off up the hill
    if(rand()<.14&&doors.length){const d=doors[rand()*doors.length|0];if(!d.who&&go(p,d))return;}
    if(!go(p,choose(p)))p.left=any(rand,8,20);
  }
  const person=who=>{const look={...dress(who?dice(who.seed):rand),...who?.look};return {look,who,with:false,hi:0,saying:0,s:0,x:0,way:0,turn:0,v:0,pace:any(rand,1.05,1.55),stride:rand()*9,one:rand(),cup:['#f2f0ea','#c8372d','#2d5fa8','#39424f'][rand()*4|0],doing:'stand',left:0,h:0,mixed:1,late:rand()};};
  for(const [i,o] of staff.entries()){const p=person(cast?.(i,true));if(p.who&&o.do==='dj')p.who={...p.who,dj:true};p.staff=true;p.spot=o;o.who=p;settle(p);p.way=p.turn;p.left=Infinity;if(o.do==='dj'){p.look.cans=true;p.look.helmet=null;}folk.push(p);}
  // Start with a base that has been open for hours: groups already together, some people on their way.
  for(let i=staff.length;i<count&&!nobody;i++){const p=person(cast?.(i-staff.length,false)), o=rand()<.2&&kinds.has('eat')&&choose(p,'eat')||choose(p);if(!o)break;p.spot=o;o.who=p;p.fed=o.do==='eat';settle(p);p.way=p.turn;p.left*=rand();folk.push(p);
    if(rand()<.1){const from=public_[rand()*public_.length|0], [s,x]=way.free(from.s+any(rand,-4,4),from.x+any(rand,-4,4));p.s=s;p.x=x;if(!go(p,o))settle(p);}}
  let talkAt=0;
  /* Everybody knows who is around them. Come close on foot and they shift to let you by; brush against somebody and they give way, look round, and
     make whoever is behind them shuffle up as well, so a crowd opens in front of you and closes again behind. Come fast on skis and whoever is in
     your line steps out of it, if they see you in time. Nobody in here moves you. */
  const loose=p=>!p.h&&!p.staff&&!p.up&&!p.on&&!(p.fell>0)&&p.doing!=='in'&&p.doing!=='glide'&&!p.with&&!p.meeting&&!p.swing;
  function budge(p,ds,dx){const s=p.s+ds, x=p.x+dx;if(way.inside(s,x,.12)&&!way.inside(p.s,p.x,.12))return false;p.s=s;p.x=x;const by=Math.hypot(ds,dx);p.shift=.22;if(p.doing!=='walk')p.stride+=by;return true;}
  // Which way to step aside: the short one, unless a table or a wall is there.
  const sideOf=(p,off,c,n)=>{const to=off<0?-1:1;return Math.abs(off)<.7&&way.inside(p.s-n*to*.9,p.x+c*to*.9,.12)?-to:to;};
  function aware(p,me,dt){
    if(p.shift>0)p.shift-=dt;if(p.brush>0)p.brush=Math.max(0,p.brush-dt*1.8);
    if(!loose(p))return;
    if(me){
      const a=p.s-me.s, b=p.x-me.x, d=Math.hypot(a,b), v=me.v||0, c=Math.cos(me.turn||0), n=Math.sin(me.turn||0), on=a*c+b*n, off=b*c-a*n;
      if(me.foot){
        if(d<1.15&&d>.01){
          const near=1-d/1.15, side=sideOf(p,off,c,n), into=v>.25&&on>0;
          let gs=0, gx=0;if(into&&Math.abs(off)<.62){gs=-n*side*1.25;gx=c*side*1.25;} // out of your way
          if(d<.62){gs+=a/d*1.5;gx+=b/d*1.5;if(d<.54&&!(p.brush>.35)&&v>.2){p.brush=1;p.shove=Math.sign(Math.sin(p.way)*-a+Math.cos(p.way)*b)||1;p.look2=1.6;p.talk=p.laugh=false;}}
          if(gs||gx){const k=dt*Math.min(1.7,.7+near*2+v*.3);budge(p,gs*k,gx*k);p.moved=true;}
        }
      }else if(v>2.5&&on>.4&&on<v*1.5&&Math.abs(off)<1.15&&p.one<.88){const side=sideOf(p,off,c,n), k=dt*2.3;if(budge(p,-n*side*k,c*side*k)){p.moved=true;p.look2=1.2;}}
    }
    // Back to where they were, once there is room again.
    if(p.moved&&p.doing!=='walk'){
      const o=p.spot;if(!o){p.moved=false;return;}const a=o.s-p.s, b=o.x-p.x, d=Math.hypot(a,b);if(d<.03){p.moved=false;return;}
      if(me&&me.foot&&Math.hypot(o.s-me.s,o.x-me.x)<1.2||me&&!me.foot&&me.v>1&&Math.hypot(o.s-me.s,o.x-me.x)<6)return;
      const k=Math.min(d,dt*.9)/d;budge(p,a*k,b*k);
    }
  }
  // Nobody stands inside anybody else: whoever was pushed pushes on.
  function pack(dt){for(const p of folk){if(!(p.shift>0)||!loose(p))continue;for(const q of folk){if(q===p||q.up||q.doing==='in')continue;const a=q.s-p.s, b=q.x-p.x;if(a>.5||a<-.5||b>.5||b<-.5)continue;const d=Math.hypot(a,b);if(d>.42||d<.01)continue;const by=Math.min(.42-d,dt*1.3);
    if(loose(q)&&!(q.moved&&!p.moved)){budge(q,a/d*by,b/d*by);if(q.doing!=='walk')q.moved=true;}else budge(p,-a/d*by,-b/d*by);}}}
  /* `me` is where the player is, or null. `hidden(s,x)` says if a place is out of the picture. */
  function step(dt,{me=null,hidden=()=>false}={}){
    if(!(dt>0))return;dt=Math.min(dt,.1);
    if((talkAt-=dt)<0){talkAt=1.6;for(const g of groups.values()){if(rand()<.45)continue;const here=g.filter(o=>o.who&&o.who.doing!=='walk'&&!['dance','queue','lift','dj','throw','pose','photo','stroll'].includes(o.do)).map(o=>o.who);for(const p of here)p.talk=p.hear=p.laugh=false;if(here.length<2)continue;const one=here[rand()*here.length|0];for(const p of here){p.hear=p!==one;p.laugh=rand()<.12;}one.talk=true;}}
    for(const p of folk){
      if(p.doing==='in'){ // inside the lodge, or gone up for another lap
        if((p.left-=dt)>0)continue;const rack=racks.filter(o=>!o.who);
        if(rand()<.6&&rack.length){const r=rack[rand()*rack.length|0], s=r.s-any(rand,60,90), x=r.x*.4+any(rand,-6,6);if(hidden(s,x)&&!way.inside(s,x,2)&&(!me||Math.hypot(me.s-s,me.x-x)>25)){leave(p);p.s=s;p.x=x;p.up=0;p.spot=r;r.who=p;p.path=way.path([s,x],[r.s,r.x])||[[r.s,r.x]];p.doing='glide';p.v=7;p.on=true;p.look.mug=null;p.look.up=false;p.behind=null;continue;}}
        p.doing='stand';if(p.behind){through(p,p.behind,true);continue;}if(!go(p,choose(p))){p.doing='in';p.left=4;}continue;
      }
      if(p.hi>0)p.hi=Math.max(0,p.hi-dt);
      if(p.fell>0){p.fell=Math.max(0,p.fell-dt);p.v=0;p.talk=p.hear=p.laugh=false;p.see=null;continue;} // knocked over by somebody on skis: on their hands and knees, and up again
      // Something they do with their hands (closeup.js draws it). While they shake yours, hangout.js moves them.
      if(p.gestT>0&&!p.meeting){p.gestT+=dt/secsOf(p.gest);if(p.gestT>=1)p.gest=p.gestT=0;}
      if(p.meeting||p.swing){p.see=me?Math.max(-1.1,Math.min(1.1,wrap(Math.atan2(me.x-p.x,me.s-p.s)-p.way))):null;p.talk=p.hear=p.laugh=false;continue;}
      // Talking with you: they stop what they were about to do and turn to you, or just look over from their seat.
      if(p.with&&me){
        const to=Math.atan2(me.x-p.x,me.s-p.s), seat=p.h&&p.doing!=='walk'||p.doing==='serve'||p.doing==='dj';p.v=0;if(!seat)p.way+=wrap(to-p.way)*(1-Math.exp(-6*dt));
        p.see=Math.max(-1.1,Math.min(1.1,wrap(to-p.way)));p.talk=!!p.saying;p.hear=!p.saying;continue;
      }
      aware(p,me,dt);
      const moving=p.doing==='walk'||p.doing==='glide';
      if(moving){
        const to=p.path[0], ds=to[0]-p.s, dx=to[1]-p.x, far=Math.hypot(ds,dx), rest=far+p.path.slice(1).reduce((n,q,i)=>n+Math.hypot(q[0]-p.path[i][0],q[1]-p.path[i][1]),0), glide=p.doing==='glide';
        let aim=Math.atan2(dx,ds), fast=glide?Math.min(7,.9+rest*.22):p.pace*Math.min(1,.35+rest*.6);
        // Going round whoever is in the way.
        if(!glide&&far>1.2)for(const o of folk){if(o===p||o.doing==='in')continue;const a=o.s-p.s, b=o.x-p.x, d=a*a+b*b;if(d>2.2||d<1e-4)continue;const turn=wrap(Math.atan2(b,a)-aim);if(Math.abs(turn)<1){aim+=(turn>0?-1:1)*.7*(1-Math.sqrt(d)/1.5);if(d<.4)fast*=.6;if(d<.13)budge(p,-a*dt*3,-b*dt*3);break;}}
        if(!glide&&me?.foot&&far>.6){const a=me.s-p.s, b=me.x-p.x, d=a*a+b*b;if(d<4&&d>1e-4){const turn=wrap(Math.atan2(b,a)-aim);if(Math.abs(turn)<1){aim+=(turn>0?-1:1)*.9*(1-Math.sqrt(d)/2);if(d<.7)fast*=.45;}}} // and round you
        if(p.shut&&p.path.length>1&&far<1.05&&p.shut())fast=0; // the door is still swinging
        const off=wrap(aim-p.way);p.way+=off*(1-Math.exp(-(glide?2.6:6)*dt));p.edge=glide?off:0;if(!glide&&Math.abs(off)>1.1)fast*=.25;
        p.v+=(fast-p.v)*(1-Math.exp(-(glide?1.2:5)*dt));const go_=Math.min(p.v*dt,far), dir=far<1?Math.atan2(dx,ds):p.way;p.s+=Math.cos(dir)*go_;p.x+=Math.sin(dir)*go_;p.stride+=go_;
        if(far-go_<(p.path.length>1?.5:.06)){p.path.shift();if(!p.path.length&&p.then){const f=p.then;p.then=null;p.path=null;p.doing='stand';p.left=2;f(p);continue;}if(!p.path.length){const was=p.doing;settle(p);p.v=0;if(was==='glide'){p.on=false;p.left=any(rand,3,6);}}}
        if(p.path&&p.spot?.y&&rest<2.4)p.up=p.spot.y; // up onto the deck
      }else{
        if(p.on&&p.spot&&p.doing==='lift'){const k=1-Math.exp(-2.2*dt);p.s+=(p.spot.s-p.s)*k;p.x+=(p.spot.x-p.x)*k;} // shuffle up on their skis
        p.way+=wrap(p.turn-p.way)*(1-Math.exp(-5*dt));
        if(line(p.spot)&&p.spot.n>0){const ahead=groups.get(p.spot.g)[groups.get(p.spot.g).indexOf(p.spot)-1];if(ahead&&!ahead.who&&(p.late-=dt)<0){p.late=any(rand,.3,1.1);const o=p.spot;o.who=null;p.spot=ahead;ahead.who=p;if(p.on)continue;{p.path=[[ahead.s,ahead.x]];p.doing='walk';}continue;}}
        else if((p.left-=dt)<0){if(p.doing==='door'){const d=gate?.(p);if(d){through(p,d);continue;}leave(p);p.spot=null;p.doing='in';p.left=any(rand,12,70);continue;}next(p);}
      }
      // People look up when you ride or walk by.
      const near=me&&Math.hypot(me.s-p.s,me.x-p.x)<9?wrap(Math.atan2(me.x-p.x,me.s-p.s)-p.way):null;p.see=near!==null&&Math.abs(near)<1.7&&(p.one<.75||p.hi>0||p.look2>0)?near:null;if(p.look2>0)p.look2-=dt;
    }
    pack(dt);
  }
  /* Through a door that opens. `gate(p)` says where it leads: {out, mid, in, shut, to}, the places on this side and beyond it, and the crowd in there, if anyone can see it.
     They walk on and are part of that crowd from then on. Otherwise they wait behind the door and come back out after a while. */
  function through(p,d,back=false){
    leave(p);p.spot=null;p.doing='walk';p.up=0;p.look.mug=p.look.plate=null;p.behind=null;p.shut=d.shut;p.path=back?[d.mid,d.out]:[d.mid,d.in];if(back)[p.s,p.x]=d.in;
    p.then=()=>{p.shut=null;if(back){if(!go(p,choose(p)))p.left=any(rand,2,5);return;}const to=d.to?.();if(to&&!p.staff){folk.splice(folk.indexOf(p),1);p.with=false;to.join(p);}else{p.doing='in';p.behind=d;p.left=any(rand,12,70);}};
  }
  // `ns,nx` is the way they were pushed (bump.js).
  function knock(p,down,ns,nx){if(p.staff||p.h||p.meeting||p.swing)return;const [s,x]=way.free(p.s+ns*.3,p.x+nx*.3);p.s=s;p.x=x;if(down&&!(p.fell>0)){p.fell=FELL;p.look.mug=p.look.plate=null;}}
  function join(p){folk.push(p);p.spot=null;p.fed=false;p.doing='stand';if(!go(p,choose(p)))p.left=any(rand,1,4);}
  let gate=null;
  // Someone gives up their place to you.
  const away=p=>{leave(p);if(!go(p,choose(p))){p.spot=null;p.path=null;p.doing='in';p.left=5;}};
  return {folk,step,spots,way,groups,go,away,join,knock,set gate(f){gate=f;}};
}
