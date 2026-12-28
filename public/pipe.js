/* Riding a halfpipe. Its walls are nearly upright, so up here the rider is not on a slope seen from above but on a bent sheet of snow.
   `u` is how far across that sheet you are, from the middle of the floor: positive is camera left. The speed is a real one in three
   directions, [down the pipe, across, up], and `turn` is the way you are heading on the snow under you: 0 is down the pipe and a
   quarter turn is straight up the wall. In the air it goes on following your flight, so coming back down is not a spin.
   Sizes are the FIS halfpipe rules: 6.7 m (22 ft) walls, 19 to 21 m from lip to lip and 18 degrees of fall.
   A smaller pipe is the same shape shrunk: `k` on the feature, 1 for the full size and .59 for 13 ft walls. */
import { hard } from './help.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const G=9.81, pi=Math.PI;
export const IN=14, OUT=9;                    // metres over which the walls rise at the top and run out at the bottom
const HALF=10, TALL=6.7, VERT=83*pi/180;      // lip to lip is 20 m, and the last of the wall stands at 83 degrees
const RX=6.5, RY=7.4, DECK=5, BANK=12;        // the curve is part of an ellipse, tighter at the bottom than a circle would be
const STEP=.02, T=[];
{ const end=Math.atan(Math.tan(VERT)*RX/RY), curve=RX*Math.sin(end), rise=RY*(1-Math.cos(end)), up=(TALL-rise)/Math.sin(VERT), flat=HALF-curve-up*Math.cos(VERT);
  let t=0;
  for(let u=0;;u+=STEP){
    if(u<=flat){T.push([u,0,0]);continue;}
    if(t<end){T.push([flat+RX*Math.sin(t),RY*(1-Math.cos(t)),Math.atan(RY/RX*Math.tan(t))]);t+=STEP/Math.hypot(RX*Math.cos(t),RY*Math.sin(t));continue;}
    const [x,y]=T.at(-1);if(y>=TALL-.001)break;
    T.push([Math.min(HALF,x+STEP*Math.cos(VERT)),Math.min(TALL,y+STEP*Math.sin(VERT)),VERT]);
  }
  T.at(-1)[0]=HALF; }
export const RIM=(T.length-1)*STEP;           // from the middle of the floor to the lip, measured along the snow
const wall=(u,z=1)=>{const a=clamp(Math.abs(u)/z/STEP,0,T.length-1.001), i=a|0, k=a-i, p=T[i], q=T[i+1], s=u<0?-1:1;
  return {x:z*s*(p[0]+(q[0]-p[0])*k),y:z*(p[1]+(q[1]-p[1])*k),a:s*(p[2]+(q[2]-p[2])*k),k:Math.max(0,(q[2]-p[2])/STEP/z)};};
const across=(x,z=1)=>{const d=Math.min(Math.abs(x)/z,HALF);let lo=0,hi=T.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(T[m][0]<=d)lo=m;else hi=m;}
  return (x<0?-1:1)*(lo+(d-T[lo][0])/Math.max(1e-6,T[hi][0]-T[lo][0]))*STEP*z;};
export const pipe=(f,k=f.k||1,half=HALF*k,tall=TALL*k)=>Object.assign(f,{k,end:f.long,width:2*(half+DECK),half,tall,
  shape(d,dx){
    if(d<=0||d>=f.long)return 0;
    const e=Math.abs(dx), full=ease(d/IN)*ease((f.long-d)/OUT);
    return full*(e<half?wall(across(dx,k),k).y:e<half+DECK?tall:tall*(1-ease((e-half-DECK)/BANK)));
  },
  // Columns for drawing it, evenly spaced along the snow, with two at each lip so the edge stays sharp.
  columns(n,reach){const out=[], rim=RIM*k, side=reach-half, m=Math.round(n/2*rim/(rim+side*.55)), rest=n/2-m;
    for(let i=0;i<=n/2;i++)out.push(i<m?wall(rim*i/(m-1),k).x:half+.03+(side-.03)*(i-m)/rest);
    return [...out.slice(1).reverse().map(x=>-x),...out];}});
// The pipe you are between the walls of, if any.
export const pipeAt=(p,course)=>course.pipes.find(f=>p.s>f.s+IN&&p.s<f.s+f.end-OUT&&Math.abs(p.x-f.x)<(p.pipe?f.half+3:f.half-.01));
// The snow under you: which way it falls (f), which way is across it (l), which way is off it (n).
function sheet(p,course,u){
  const w=wall(u,p.pipe), m=-course.pitch(p.s), c=1/Math.hypot(1,m), f=[c,0,-m*c], e=[0,Math.cos(w.a),Math.sin(w.a)];
  const d=e[2]*f[2], q=1/Math.sqrt(1-d*d), l=e.map((v,i)=>(v-d*f[i])*q), n=[f[1]*l[2]-f[2]*l[1],f[2]*l[0]-f[0]*l[2],f[0]*l[1]-f[1]*l[0]].map(v=>-v);
  return {...w,m,f,l,n:n[2]<0?n.map(v=>-v):n,e,lie:Math.atan(m),tilt:Math.atan2(Math.sin(w.a)*c,Math.cos(w.a))};
}
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const speed=p=>[p.goS,p.goX,p.goY];
const keep=(p,v)=>{[p.goS,p.goX,p.goY]=v;};
const face=(p,k)=>{p.lie=k.lie;p.wall=k.tilt;};
const heading=(v,k)=>Math.atan2(dot(v,k.l),dot(v,k.f));
const near=(a,b)=>b+Math.atan2(Math.sin(a-b),Math.cos(a-b));
// Turning with your flight or the bend of the wall is not spinning, so everything that measures a spin comes along.
function steer(p,to){to=near(to,p.turn);const d=to-p.turn;p.turn=to;p.yaw+=d;p.startYaw+=d;}
export function enter(p,course,f){
  const air=p.surface==='air', c=air?1:1/Math.hypot(1,p.grade);
  p.pipe=f.k;p.u=across(p.x-f.x,f.k); // `pipe` is the size of the one you are in, or 0
  const k=sheet(p,course,p.u), v=[p.v*c*Math.cos(p.turn),p.v*c*Math.sin(p.turn),air?p.vy:p.v*c*p.grade], off=dot(v,k.n);
  if(!air)for(let i=0;i<3;i++)v[i]-=off*k.n[i];
  keep(p,v);face(p,k);steer(p,heading(v,k));p.heldTurn=0;p.leaving=0;
}
export function leave(p,course){
  const v=speed(p);p.pipe=0;p.wall=0;
  const flat=Math.hypot(v[0],v[1]);
  steer(p,Math.atan2(v[1],v[0]));p.vy=v[2];p.v=p.surface==='air'?flat:Math.hypot(...v);p.grade=course.pitch(p.s);
}
/* One step on the snow. `force` has what the rest of the ride worked out: friction, drag, brakes and pushing along.
   Says how long until the lip, 0 when you have gone off it, or nothing if you are not heading there. */
export function ride(p,course,f,dt,force){
  const k=sheet(p,course,p.u), side=Math.sign(p.u)||1, fast=p.v, t=[0,1,2].map(i=>Math.cos(p.turn)*k.f[i]+Math.sin(p.turn)*k.l[i]);
  let v=t.map(x=>x*fast);
  const b=[0,1,2].map(i=>-Math.sin(p.turn)*k.f[i]+Math.cos(p.turn)*k.l[i]);
  const vu=v[1]*Math.cos(k.a)+(v[2]+k.m*v[0])*Math.sin(k.a), push=G*k.n[2]+k.k*vu*vu; // the curve presses you into the wall
  /* Pointing the stick at a wall sends you up it. Let go and you hold your line across the floor and up the other side, which is how
     riders link walls. A stick still held over from the last wall is ignored until you let it go or point it somewhere new. */
  if(Math.abs(p.move)<.2||p.heldTurn&&Math.sign(p.move)!==p.heldTurn)p.heldTurn=0;
  const want=p.heldTurn?0:p.move, left=f.s+f.end-OUT-p.s;
  let aim=Math.abs(want)>.12?want*1.28:p.turn;
  if(hard(p,'air')<2){
    if(Math.abs(want)<=.12&&Math.abs(p.turn)>.45)aim=Math.sign(p.turn)*Math.max(Math.abs(p.turn),1.16);
    if(left<fast*1.9&&Math.abs(k.a)<.9)aim=clamp(-(p.x-f.x)*.06,-.4,.4); // the pipe is running out: point it down the hill
    if(Math.abs(p.turn)>.45&&vu*side<0&&Math.abs(want)<=.12)aim=p.turn; // coming down a wall, let it run
  }
  const pull=-G*b[2], hold=1.3*push+1.5, edge=clamp(fast*clamp((aim-p.turn)*4.2,-2.6,2.6)+pull,-hold,hold);
  p.rate=fast>.6?clamp((edge-pull)/fast,-5,5):0;
  /* Every wall is 11 m of hill gained, far more than anyone wants. Riders bleed it off with their edges across the floor.
     Tucking keeps it, for the biggest airs. */
  const check=Math.abs(p.turn)>.45?Math.max(0,fast-12.6*Math.sqrt(f.k))*(hard(p,'air')>=2?1.5:2.2)*clamp(1-1.6*Math.max(0,p.gas),0,1)*(1-Math.min(1,Math.abs(k.a)/1.2)):0;
  const along=-G*t[2]+force(push,edge)-check;
  let next=Math.max(0,fast+along*dt);
  if(next<.25&&Math.abs(k.a)>.2)next=.25; // nobody stands still on a wall
  const way=p.turn+p.rate*dt, go=[0,1,2].map(i=>next*(Math.cos(way)*k.f[i]+Math.sin(way)*k.l[i]));
  p.s+=go[0]*dt;p.u+=(go[1]*Math.cos(k.a)+(go[2]+k.m*go[0])*Math.sin(k.a))*dt;
  const over=Math.abs(p.u)>=RIM*f.k;p.u=clamp(p.u,-RIM*f.k,RIM*f.k);
  // The same speed, bent round to lie along the snow where you are now.
  const q=sheet(p,course,p.u);
  v=[0,1,2].map(i=>next*(Math.cos(way)*q.f[i]+Math.sin(way)*q.l[i]));keep(p,v);
  p.x=f.x+q.x;p.y=course.base(p.s)+q.y;p.v=next;p.vy=v[2];p.grade=0;p.turn=way;p.push=push/G;p.lean=0;face(p,q);
  p.bite=Math.atan2(edge,Math.max(push,3));
  const climb=(v[2]+q.m*v[0])*Math.sin(q.a)+v[1]*Math.cos(q.a);
  if(over&&climb*side>.3)return 0;
  if(over)p.u=side*(RIM*f.k-.01);
  return climb*side>.8&&Math.abs(q.a)>.35?(RIM*f.k-Math.abs(p.u))/(climb*side):null;
}
// Leaving the snow. Off the lip a rider pushes away from the wall just enough to come back down on it. `pop` is what the legs add, m/s.
export function takeoff(p,course,f,pop,lip){
  const v=speed(p), side=Math.sign(p.u)||1, k=sheet(p,course,p.u);
  if(lip){
    v[2]+=pop*.62;
    const up=v[2]+k.m*v[0], air=(up+Math.sqrt(up*up+2*G*1.1))/G;
    v[1]=-side*(.16+.05*air)/air;p.x=f.x+side*(f.half-.02);
  }else for(let i=0;i<3;i++)v[i]+=pop*k.n[i];
  keep(p,v);p.offLip=+lip;p.v=Math.hypot(...v);p.vy=v[2];
}
// Seconds until the snow, following the flight from here.
function remaining(p,course,f){
  const v=speed(p);
  for(let t=.04;t<4;t+=.04){
    const s=p.s+v[0]*t, x=p.x+v[1]*t-f.x, y=p.y+v[2]*t-G*t*t/2-course.base(s);
    if(y<=(Math.abs(x)<f.half?wall(across(x,f.k),f.k).y:f.tall))return t-.02;
  }
  return 4;
}
/* One step in the air. Gives back how hard and how fast you met the snow, or nothing while you are still flying. */
export function fly(p,course,f,dt,drag){
  const v=speed(p), k0=1-drag*Math.hypot(...v)*dt;
  for(let i=0;i<3;i++)v[i]*=k0;
  p.s+=v[0]*dt;p.x+=v[1]*dt;p.y+=v[2]*dt-G*dt*dt/2;v[2]-=G*dt;keep(p,v);
  const dx=p.x-f.x, floor=course.base(p.s), side=Math.sign(dx)||1;
  p.u=across(dx,f.k);
  const k=sheet(p,course,p.offLip?side*RIM*f.k:p.u);
  // Lying out flat against the wall at the lip, more upright at the top of the flight.
  if(p.tickN++%4===0)p.left=remaining(p,course,f);else p.left=Math.max(0,p.left-dt);
  steer(p,heading(v,k));
  const open=p.offLip?.42*ease(p.airTime*2.2)*ease(p.left*2.2):0;
  p.wall+=(k.tilt*(1-open)-p.wall)*(1-Math.exp(-14*dt));p.lie=k.lie;p.v=Math.hypot(...v);p.vy=v[2];
  if(Math.abs(dx)>=f.half){ // out over the deck
    if(p.y>floor+f.tall)return null;
    p.y=floor+f.tall;p.u=side*RIM*f.k;leave(p,course);return {deck:true};
  }
  const q=sheet(p,course,p.u), into=-dot(v,q.n);
  if(p.y>floor+q.y||into<=0)return null;
  p.y=floor+q.y;p.offLip=0;
  for(let i=0;i<3;i++)v[i]+=into*q.n[i];
  keep(p,v);face(p,q);steer(p,heading(v,q));
  return {hit:into,along:Math.hypot(...v),side};
}
/* What riders call it. Turning round to come back down is not counted unless you do something with it: once round on top of it is a 540,
   turning up the hill instead is an alley-oop, and not turning at all lands you backwards. */
export function airName(rel,side,flips,board,goofy,sw){
  const total=rel-180*side, alley=total*side>0;
  if(!total&&!flips)return {name:'Air to fakie',total};
  if(Math.abs(total)===180&&!alley&&!flips)return {name:(sw?'Switch ':'')+(board?(side===(goofy?-1:1)!==sw?'Backside air':'Frontside air'):'Straight air'),total};
  return {name:'',total,alley};
}
