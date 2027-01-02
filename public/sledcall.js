/* A snowmobile that comes when you call it, like a horse. It starts where you can't see it, or where you left it if that is close by, and drives itself to you with the same engine
   and the same snow as any other (drive() in sled.js). First the ground round you is searched outwards from where it should stop, so there is a way all the way to you
   before it sets off. Your crew's come the same way (convoy.js). No graphics in here, and nothing touches you or the camera. docs/snowmobiles.md */
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), wrap=a=>a-2*pi*Math.round(a/(2*pi));
const CELL=2.5, FAR=36, LATE=26;      // metres between the spots looked at, how many of them out from the middle, and the seconds it may take
export const OUT=40, AWAY=85;         // metres: it starts at least this far off, and one you left closer than AWAY comes from where it stands
const SIDE=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
// Is there room to drive straight from one spot to another, `by` metres on top of the tree itself?
function straight(course,a,b,by){
  const c=b.s-a.s, n=b.x-a.x, long=Math.hypot(c,n)||.01;
  return !course.around((a.s+b.s)/2,(a.x+b.x)/2,long/2+2).some(o=>{const k=clamp(((o.s-a.s)*c+(o.x-a.x)*n)/long/long);return Math.hypot(a.s+c*k-o.s,a.x+n*k-o.x)<(o.r||.3)+by;});
}
/* Every spot with a way to `to`, nearest first: room between the trees and nothing too steep. `who` is the one who called: it goes round them.
   `until(spot)` ends the search. A spot is {s,x,far,via}: `far` is the way still to go and `via` the next spot on it. */
export function waysTo(course,to,who,until=()=>false){
  const W=FAR*2+1, seen=new Map(), hs=new Map(), heap=[], sp=course.span;
  const at=(i,j)=>({s:to.s+i*CELL,x:to.x+j*CELL}), key=(i,j)=>(i+FAR)*W+j+FAR, high=(i,j)=>{const k=key(i,j);let h=hs.get(k);if(h===undefined){const o=at(i,j);hs.set(k,h=course.height(o.s,o.x));}return h;};
  const open=(i,j)=>{
    if(Math.abs(i)>=FAR||Math.abs(j)>=FAR)return false;if(!i&&!j)return true;const {s,x}=at(i,j);
    if(sp&&(s<sp[0]+4||s>sp[1]-4)||course.room&&Math.abs(course.room(s,x)-x)>1e-6||Math.hypot(s-who.s,x-who.x)<2.2||course.busy?.(s,x))return false;
    if(Math.hypot(high(i+1,j)-high(i-1,j),high(i,j+1)-high(i,j-1))/2/CELL>.62)return false;
    return !course.around(s,x,3).some(o=>Math.hypot(o.s-s,o.x-x)<(o.r||.3)+1.15);
  };
  const push=o=>{let i=heap.push(o)-1;while(i){const u=(i-1)>>1;if(heap[u].cost<=o.cost)break;heap[i]=heap[u];i=u;}heap[i]=o;};
  const pop=()=>{const top=heap[0], o=heap.pop();if(heap.length){let i=0;for(;;){let c=2*i+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1].cost<heap[c].cost)c++;if(heap[c].cost>=o.cost)break;heap[i]=heap[c];i=c;}heap[i]=o;}return top;};
  const spots=new Map();push({i:0,j:0,cost:0,far:0,via:null});
  while(heap.length){
    const o=pop(), k=key(o.i,o.j);if(spots.has(k))continue;Object.assign(o,at(o.i,o.j));spots.set(k,o);if(until(o))break;
    for(const [a,b] of SIDE){
      const i=o.i+a, j=o.j+b, n=key(i,j);if(Math.abs(i)>=FAR||Math.abs(j)>=FAR||spots.has(n))continue;if(!seen.has(n))seen.set(n,open(i,j));if(!seen.get(n))continue;
      const d=CELL*Math.hypot(a,b), g=(high(o.i,o.j)-high(i,j))/d;if(g>.42||!straight(course,at(i,j),o,.85))continue; // too steep to climb from a slow start
      push({i,j,cost:o.cost+d*(1+(g>0?3*g:-1.5*g)),far:o.far+d,via:o});
    }
  }
  return {to,near(s,x){ // the closest spot with a way to you
    const i=Math.round((s-to.s)/CELL), j=Math.round((x-to.x)/CELL);let best=null, least=3*CELL;
    for(let a=-2;a<3;a++)for(let b=-2;b<3;b++){if(Math.abs(i+a)>=FAR||Math.abs(j+b)>=FAR)continue;const o=spots.get(key(i+a,j+b)), d=o?Math.hypot(o.s-s,o.x-x)+o.far*.02:1e9;if(d<least){least=d;best=o;}}return best;},spots};
}
/* Where it should stop: beside you, a step ahead of where you look. `fits(s,x)` says whether a snowmobile can stand there. */
export function besideYou(who,fits,look=(who.base||0)+(who.view||who.turn||0)){
  const c=Math.cos(look), n=Math.sin(look);
  for(const [u,v] of [[1,2.3],[1,-2.3],[-.4,2.6],[-.4,-2.6],[2.4,2.6],[2.4,-2.6],[3.6,0],[1,4.2],[1,-4.2],[5,2],[5,-2],[-3.6,0],[1,6.5],[1,-6.5],[7,0],[-6,3],[-6,-3],[2,9],[2,-9]]){const s=who.s+u*c-v*n, x=who.x+u*n+v*c;if(fits(s,x))return {s,x};}
  return null;
}
const going=new Set(); // all that are on their way, so they keep out of each other's way
/* Send one. `engine` is {drive, fresh, turning} of sled.js, `hidden(s,x)` is true where you can't see, `from` is where yours stands, if you have one.
   Gives null when none can come. step(dt,who,people) gives 'comes', 'here' or 'lost', and `p` is the machine itself, a rider's numbers with nobody on it. */
export function send({course,who,engine,fits,hidden,from=null}){
  const to=besideYou(who,fits);if(!to)return null;
  const close=from&&Math.hypot(from.s-who.s,from.x-who.x)<AWAY;let start=null, last=null;
  let ways=waysTo(course,to,who,o=>{
    if(close)return Math.hypot(o.s-from.s,o.x-from.x)<CELL;const far=Math.hypot(o.s-who.s,o.x-who.x);if(far<OUT)return false;last=o;
    return hidden(o.s,o.x)&&fits(o.s,o.x)&&!!(start=o);
  });
  const mine=close&&ways.near(from.s,from.x);if(close&&!mine)return send({course,who,engine,fits,hidden});
  start||=!close&&last; // in the open, with nothing to hide behind: as far off as it gets
  if(!start&&!mine)return null;
  const at=mine?{...from}:{s:start.s,x:start.x,w:0}, way=(mine||start).via, w=mine?from.w:way?Math.atan2(way.x-at.x,way.s-at.s):0;
  const p={...engine.fresh,sled:1,foot:true,s:at.s,x:at.x,y:course.height(at.s,at.x),base:0,turn:w,yaw:w,v:0,vy:0,rate:0,time:0,going:true,stats:{},move:0,gas:0,others:[],folk:[],ttl:1,pep:1.25,impact:0,wade:0,sway:0};if(!mine)p.sledV=7;
  let was={s:who.s,x:who.x}, t=0, asked=0, stuck=0, back=0, slow=0, tries=0, lane=ways;const me={p,course};going.add(me);
  const end=how=>{going.delete(me);p.sledV=p.sledSlip=p.sledGas=p.v=0;return how;};
  const one=dt=>{
    const o=lane.near(p.s,p.x), v=p.sledV, w=p.base+p.turn, last=Math.hypot(lane.to.s-p.s,lane.to.x-p.x), far=o?Math.max(last,o.far):last;
    let aim=o;if(o)for(let left=(slow>0?1.5:3)+Math.max(0,v)*.45;left>0&&aim.via&&(aim===o||straight(course,p,aim.via,.62));aim=aim.via)left-=aim.far-aim.via.far;
    const q=aim?.via?aim:lane.to, off=wrap(Math.atan2(q.x-p.x,q.s-p.s)-w);if(last<1.3||last<3&&Math.abs(off)>1.4){p.move=0;p.gas=v>.3?-1:0;return v<.5&&!(p.sledAir>0);}
    let pace=Math.min(14,Math.sqrt(2*2.6*Math.max(0,far-.9))+.5,Math.abs(off)>.5?Math.max(4,8-5*Math.abs(off)):99,slow>0?4.5:99);slow-=dt;
    stuck=pace>1&&Math.abs(v)<.5?stuck+dt:Math.max(0,stuck-dt);if(stuck>1&&!(back>0)){back=1+.7*((tries++)%3);stuck=-.5;slow=back+2.5;}
    if(back>0){back-=dt;p.gas=-1;p.move=clamp(-off*1.5,-1,1);return false;}
    p.move=clamp(off*2.4,-1,1);p.gas=pace<v-.4?clamp((pace-v)*.4,-1,0):clamp((pace-v)*.35+.1+.03*pace,.06,1);return false;
  };
  return {p,stop:()=>end('lost'),step(dt,you=who,people=[]){
    t+=dt;if(t>LATE)return end('lost');
    // You went on: it follows, and looks for a new way.
    if((asked-=dt)<=0&&Math.hypot(you.s-was.s,you.x-was.x)>4){asked=1;const next=besideYou(you,fits);if(next){const w=waysTo(course,next,you,o=>Math.hypot(o.s-p.s,o.x-p.x)<CELL);if(w.near(p.s,p.x)){lane=w;was={s:you.s,x:you.x};}}}
    p.others=[you,...people,...[...going].filter(o=>o!==me&&o.course===course).map(o=>o.p)].filter(o=>Math.hypot(o.s-p.s,o.x-p.x)<6);
    for(let left=Math.min(dt,.1);left>1e-6;left-=1/120)if(one(1/120))return end('here');else engine.drive(p,course,Math.min(left,1/120),{off:()=>{p.sledV*=-.2;p.sledSlip=0;p.sledAir=0;p.sledY=null;stuck=2;}});
    return 'comes';
  }};
}
