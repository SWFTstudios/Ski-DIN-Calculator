/* Big rooms of a mountain town that you ride through, and the ways between its houses. The same kind of thing as rooms.js, with the same answer: lanes, flights,
   features, solids, lights and gaps. No graphics and nothing global in here. */
import {RISE,TREAD} from './city.js';
import {along,overStairs} from './rooms.js';
export const box=(s0,s1,x0,x1,y0,y1,look='timber',what='Wall',more)=>({s0,s1,x0,x1,y0,y1,look,what,...more});
/* A line that goes down by `drop` over `long` metres in flights of steps, `sets` as [where, 0 to 1, how many steps], with floors that lean a little in between.
   `corners` are the bends of each flight, for the rails over it. */
export function stepped({s,y,long,drop,sets}){
  const steps=sets.reduce((n,[,k])=>n+k,0), run=long-steps*TREAD, tilt=(drop-steps*RISE)/run, line=[[s,y]], flights=[], corners=[];let a=s, h=y, was=0;
  for(const [at,n] of sets){const m=run*(at-was);was=at;a+=m;h-=m*tilt;line.push([a,h]);flights.push({s:a,y:h,n});const from=[a,h];a+=n*TREAD;h-=n*RISE;line.push([a,h]);corners.push([from,[a,h]]);}
  line.push([s+long,y-drop]);return {line,flights,corners,tilt};
}
/* A great hall. You come in at a front that stands open, go down its steps and leave at the back. The roof is `high` metres over the door and comes down once, by `lower`,
   so nobody's head is near it. `doors` are places in the side walls, [side, from, to], that open onto the street; `glass` sides are windows from floor to roof. */
export function greatHall({s,x,y,long=82,half=11,drop=10.8,high=7,lower=5,sets=[[.2,13],[.45,13],[.7,13],[.88,13]],front=13,at=0,back=13,out=0,doors=[],glass=[],posts=[-.62,.62]}){
  const t=stepped({s,y,long,drop,sets}), x0=x-half, x1=x+half, end=s+long, low=y-drop, top=y+high, mid=s+long*.5, second=top-lower, solids=[], lights=[], floor=p=>along(t.line,p), over=p=>p<mid?top:second;
  solids.push(box(s-.2,mid,x0,x1,top,top+.4,'rafters','Ceiling'),box(mid,end+.2,x0,x1,second,second+.4,'rafters','Ceiling'),box(mid-.2,mid+.2,x0,x1,second,top+.4,'timber','Ceiling'));
  for(const [p,q,w,c,h,yy] of [[s,s+.35,front,at,top,y],[end-.35,end,back,out,second,low]]){
    if(x+c-w/2-x0>.3)solids.push(box(p,q,x0,x+c-w/2,yy-2,h));if(x1-x-c-w/2>.3)solids.push(box(p,q,x+c+w/2,x1,yy-2,h));solids.push(box(p,q,x+c-w/2,x+c+w/2,yy+4.6,h));}
  for(const k of [-1,1]){const c=k<0?x0:x1, open=doors.filter(d=>d[0]===k).sort((a,b)=>a[1]-b[1]), cuts=[s,...open.flatMap(d=>[d[1],d[2]]),end];
    for(let i=0;i<cuts.length;i+=2)for(let p=cuts[i];p<cuts[i+1]-.1;){let q=Math.min(cuts[i+1],p+7);if(p<mid&&q>mid)q=mid;solids.push(box(p,q,c-.18,c+.18,floor(q)-2.4,over(p),glass.includes(k)?'glazed':'timber'));p=q;}
    for(const d of open)solids.push(box(d[1],d[2],c-.18,c+.18,floor(d[1])+4,over(d[1])));}
  const clear=p=>t.flights.every(f=>p<f.s-1.5||p>f.s+f.n*TREAD+1.5);
  for(let p=s+9;p<end-5;p+=11)if(clear(p))for(const k of posts)solids.push(box(p-.24,p+.24,x+k*half-.24,x+k*half+.24,floor(p)-1,over(p),'post','Post'));
  for(let p=s+5;p<end-3;p+=9)for(const k of [-.36,.36])lights.push({s:p,x:x+k*half,y:Math.max(floor(p)+4.2,over(p)-2.6),ball:true});
  return {long,half,drop,headroom:high,lanes:[{x0,x1,s0:s,s1:end,line:t.line}],flights:t.flights.map(f=>({...f,x0,x1})),corners:t.corners,floor,roofs:[[s,mid,top],[mid,end,second]],features:[],solids,lights,gaps:doors.map(d=>[d[1],d[2],d[0]<0?x0:x1])};
}
/* An alley of steps between two rows of houses, with a stone wall down each side low enough to slide and a handrail that wanders from side to side. */
export function stepAlley({s,x,y,long,drop,half=5,name='Steps',sets=[[.12,12],[.32,12],[.52,12],[.72,12],[.9,8]]}){
  const t=stepped({s,y,long,drop,sets}), x0=x-half, x1=x+half, word=['First','Second','Third','Fourth','Last'];
  return {long,half,drop,headroom:Infinity,lanes:[{x0,x1,s0:s,s1:s+long,line:t.line}],flights:t.flights.map(f=>({...f,x0,x1})),corners:t.corners,floor:p=>along(t.line,p),solids:[],lights:[],gaps:[],
    features:t.corners.flatMap((c,i)=>{const n=`${name}, ${word[i].toLowerCase()} `, k=i%2?1:-1;return [overStairs(n+'handrail',c,x+k*.5),overStairs(n+'wall',c,x-k*(half-.75),{ledge:true}),...(i%2?[overStairs(n+'far wall',c,x+k*(half-.75),{ledge:true,w:.7})]:[])];})};
}
/* Roofs you ride along, one house after the next down the hill. `ups` is how far the first bank of snow climbs. Each roof is level enough to rest on,
   and then there is a drop onto snow blown up against the next. `cuts` are the lengths of the roofs. */
export function roofLine({s,x,y,half,street,up=2.4,cuts=[22,20,18],lean=.05,bank=13,over=2.3}){
  const line=[[s,y],[s+1,y],[s+1+bank,y+up]], edges=[], tops=[];let a=s+1+bank, h=y+up;
  cuts.forEach((n,i)=>{const from=a;a+=n;h-=n*lean;line.push([a,h]);tops.push([from,a,line.at(-2)[1],h]);edges.push(a);const next=i<cuts.length-1?Math.max(street(a+8)+over,h-3.4):street(a+7);const fall=h-next, cliff=Math.min(1.5,fall*.5), slide=Math.max(3.5,(fall-cliff)/.5);line.push([a+.05,h-cliff],[a+slide,i<cuts.length-1?next:street(a+slide)]);a+=slide;h=i<cuts.length-1?next:street(a);});
  return {long:a-s,half,drop:y-h,headroom:Infinity,edges,tops,end:a,floor:p=>along(line,p),lanes:[{x0:x-half,x1:x+half,s0:s,s1:a,line}],flights:[],solids:[],lights:[],features:[],gaps:[]};
}
/* Warm pools, one below the other, each held by a low step you drop off. */
export function terraces({s,x,y,long,drop,half,n=7}){
  const line=[[s,y]], steps=[], d=(long-6)/n, fall=drop/n*.62, tilt=(drop-fall*(n-1))/long;let h=y;
  for(let i=0;i<n;i++){const a=s+i*d, b=i<n-1?a+d:s+long;h-=tilt*(b-a);line.push([b,h]);if(i<n-1){steps.push([b,h]);h-=fall;line.push([b+.05,h]);}}
  return {long,half,drop,headroom:Infinity,steps,fall,floor:p=>along(line,p),lanes:[{x0:x-half,x1:x+half,s0:s,s1:s+long,line}],flights:[],solids:[],lights:[],features:[],gaps:[]};
}
/* A frozen stream in a cut between two stone banks, `deep` metres under the street. */
export function creek({s,x,y,long,half=5,deep=2.4,street}){
  const to=s+long, line=[[s,y],[s+3,street(s+3)]];for(let p=s+15;p<to-26;p+=6)line.push([p,street(p)-deep]);const p=line.at(-1);line.push([to-1,street(to)],[to,street(to)]);void p;
  return {long,half,drop:y-street(to),headroom:3,floor:p=>along(line,p),lanes:[{x0:x-half,x1:x+half,s0:s,s1:to,line}],flights:[],solids:[],lights:[],features:[],gaps:[]};
}
