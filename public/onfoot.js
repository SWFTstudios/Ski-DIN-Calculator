/* Moving on foot the way people do it in a city: every boot finds its own step on a staircase, and what stands in the way is stepped over,
   vaulted, climbed or dropped off. freeride.js walks you about and calls this. Nothing in here ever turns you: you go over a rail because
   you walked or ran into it, and come down on the far side still heading where you were heading.
   What it does is kept as plain numbers on the rider (`act`, `actT`, ...), so replays, friends and ghosts show it too.
   The shapes and timings come from footage of real people: docs/on-foot.md says which numbers were read and which were chosen. */
import {handled,freeHand,UNDER} from './handling.js';
import {deckAt} from './inside.js';
import {WALKS,WAVES} from './walks.js';
import {madeOf,feet as heard} from './foley.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=a=>a-Math.round(a/(2*pi))*2*pi, follow=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
export const VAULT=1, CLIMB=2, UP=3; // over on one hand at a run, climbing over at a walk, climbing up onto something
/* act: which of those, actT: how far through it (0 to 1), actS/X/Y: the near edge of the top, where your hands go, actHand: 1 left hand, -1 right,
   actH: how high it stands over the ground you came from, actEnd: how high the far side is over that ground, actW: how thick it is.
   fly: seconds in the air (below zero, how much of the landing is still to melt away), soak: how deep a landing has the legs bent right now, 0 to 1, stepping: 1 up stairs, -1 down them, haste: speeding up or stopping.
   bank: leaning into a bend, + left. puff: out of breath, 0 to 1. duck: how far down you are to get under something, m. past: a shoulder turned to slip by, + when it is on your left.
   palm: a hand on something, + left hand and - right, and palmX/Y/Z where it is, from you, in the body's space. pocket: how far your hands are in your pockets.
   idle, idleT: what you do while you stand about, and how far through it. gripA, gripB, gripT: how you held your gear, how you hold it now, and how far you are from one to the other (gear.js).
   The rest is only for the physics. */
export const FOOT={act:0,actT:0,actS:0,actX:0,actY:0,actHand:1,actH:0,actEnd:0,actW:0,fly:0,soak:0,stepping:0,haste:0,bank:0,puff:0,duck:0,past:0,palm:0,palmX:0,palmY:0,palmZ:0,pocket:0,idle:0,idleT:0,gripA:0,gripB:0,gripT:1, grip:0,waits:0,pockets:false,sprint:0,still:0,idleAt:7,idlePick:null,toPast:0,lookAt:0,path:null,soaked:9,soakBy:0,pushing:0,leap:0};
const STEP=.5, REACH=1.2, WALL=1.9, BODY=.24; // m: what you just step onto, the highest rail you get over, the highest wall you get up, and half of you

/* ---------- what the ground is for feet ---------- */
// The step of a staircase at s, x: how high its tread is, where its middle is and how deep it is. Null off the stairs.
export function treadAt(course,s,x){
  const C=course.city;if(!C?.flights||x<C.stairsFrom)return null;
  for(const f of C.flights){const i=Math.floor((s-f.s)/C.tread);if(i>=0&&i<f.n)return {y:f.y-(i+1)*C.rise,s:f.s+(i+.5)*C.tread,i,n:f.n,deep:C.tread,high:C.rise};}
  return null;
}
const steel=(course,s,x)=>course.jibsAt?course.jibsAt(s,x):course.rails||[];
const local=(f,s,x)=>{const c=f.c??1, n=f.n||0, a=s-f.s, b=x-f.x;return [a*c+b*n,b*c-a*n-(f.side?.(a*c+b*n)||0)];}; // along it and across it
const broad=f=>f.w>=.5&&(f.box||f.solid||f.ledge);
// The top of a ledge, box or pad you could stand on at s, x, or null.
export function topAt(course,s,x,edge=0){
  let top=deckAt(course,s,x);for(const f of steel(course,s,x)){if(!broad(f))continue;const [u,w]=local(f,s,x);if(u<f.on-edge||u>f.off+edge||Math.abs(w)>f.w/2+edge)continue;const y=course.railY(f,f.s+clamp(u,f.on,f.off));if(top===null||y>top)top=y;}
  return top;
}
// What that is made of, for the sound of your steps: 'wood', 'stone', 'box', 'metal', or nothing on snow. `y` is where your feet are.
export function floorKind(course,s,x,y){
  const d=deckAt(course,s,x);if(d!==null&&y>d-.25)return 'wood';
  for(const f of steel(course,s,x)){if(!broad(f))continue;const [u,w]=local(f,s,x);if(u<f.on||u>f.off||Math.abs(w)>f.w/2+.1||y<course.railY(f,f.s+clamp(u,f.on,f.off))-.12)continue;const m=madeOf(f);return m==='bin'?'metal':m==='wood'||m==='edge'?'wood':m==='stone'?f.look==='barrier'?'concrete':'stone':'box';}
  return treadAt(course,s,x)?'concrete':'';
}
/* Everything your boots notice about the ground, for the sound of a step. `plants(s, x)` says whether dry grass stands there, `fires` where the snow has
   melted, `cold` that it is night. Wind and frost lay a crust on open, ungroomed snow, in patches that are always in the same place. */
const hash=(a,b)=>{const v=Math.sin(a*127.1+b*311.7)*43758.5453;return v-Math.floor(v);}, patch=(a,b)=>{const i=Math.floor(a), j=Math.floor(b), u=ease(a-i), v=ease(b-j);return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);};
export function underfoot(course,s,x,y,{cold=false,fires=[],plants=null}={}){
  const floor=floorKind(course,s,x,y);if(floor||course.decor?.indoor)return {floor};
  const melt=fires.reduce((m,f)=>Math.max(m,1-ease((Math.hypot(f.s-s,f.x-x)-1.2)/1.8)),0), wild=course.snow(s,x)>.18;
  return {floor,melt,cold,grass:wild&&!!plants?.(s,x),crust:wild&&!(course.woods?.(s,x)>.2)&&patch(s/19,x/19)>(cold?.5:.62)};
}
// The floor under your feet: the snow, or the top of whatever low thing you can step up on from where you are (`y`).
export function floorAt(course,s,x,y){const g=course.height(s,x), t=topAt(course,s,x);return t!==null&&t>g&&t<=y+STEP?t:g;}
// Where a boot goes down: on a tread, on a ledge or on the snow.
export function footing(course,s,x,y){const t=treadAt(course,s,x);if(t){const k=topAt(course,s,x);return k!==null&&k<=y+STEP&&k>t.y?k:t.y;}return floorAt(course,s,x,y);}

/* ---------- what is in the way ---------- */
/* The first thing you would walk into within `far` metres: a rail, a ledge too high to step on, or a wall. `d` is how far away it is,
   `top` how high, `deep` how thick it is the way you are going, and `land` the ground on the other side. */
export function ahead(p,course,way,far=1.6){
  const c=Math.cos(way), n=Math.sin(way);let best=null;
  for(const f of steel(course,p.s,p.x)){
    // Along its own axes the way you go is (cu, cw): how soon does that line come through its sides or its ends?
    const [u,w]=local(f,p.s,p.x), k=f.c??1, m=f.n||0, cu=c*k+n*m, cw=n*k-c*m, half=f.w/2;
    if(u<f.on-far-1||u>f.off+far+1||Math.abs(w)>half+far+1)continue;
    let a=-1e9, b=1e9;for(const [at,v,lo,hi] of [[u,cu,f.on,f.off],[w,cw,-half,half]]){if(Math.abs(v)<1e-4){if(at<lo||at>hi){a=1e9;}continue;}const q=(lo-at)/v, r=(hi-at)/v;a=Math.max(a,Math.min(q,r));b=Math.min(b,Math.max(q,r));}
    if(a>b||a>far||b<0||a<-.05&&broad(f)&&course.railY(f,f.s+clamp(u,f.on,f.off))<=p.y+STEP)continue;
    const mid=clamp(u+cu*(a+b)/2,f.on,f.off), top=course.railY(f,f.s+mid), high=top-p.y;
    if(high<=STEP||high>UNDER&&!broad(f))continue; // flat enough to walk on, or high enough to get under
    if(!best||a<best.d)best={d:Math.max(0,a),deep:Math.max(0,b-Math.max(a,0)),top,feature:f,round:!broad(f)};
  }
  // A wall of the ground itself: the loading dock from below, or the snow ramp beside a flight of stairs.
  for(let d=.15;d<=far;d+=.15){
    const s=p.s+c*d, x=p.x+n*d, y=course.height(s,x);if(best&&best.d<=d)break;
    if(y-p.y-Math.max(0,p.grade||0)*d<STEP)continue;
    let top=y, at=0;for(let e=.15;e<=.6;e+=.15){const h=course.height(s+c*e,x+n*e);if(h>top+.04)top=h,at=e;}
    const flat=Math.abs(course.height(s+c*(at+.45),x+n*(at+.45))-top)<.22;if(top-p.y<=WALL&&flat&&at<=.45)best={d,deep:at,top,wall:true};
    break;
  }
  if(!best)return null;
  const out=best.d+best.deep+(best.wall?.35:.75), s=p.s+c*out, x=p.x+n*out;
  best.high=best.top-p.y;best.land=best.wall?best.top:floorAt(course,s,x,p.y);best.at=[p.s+c*best.d,p.x+n*best.d];return best;
}

/* ---------- walking and running ---------- */
/* How the legs go at `v` m/s. Read off footage of people: a step is about .73 m long at 1.4 m/s and grows with speed, and a runner's boot is on
   the ground for only a third of the time. On stairs a step is one tread at a walk and two at a run. A boot that stands has to stay where it is
   while you pass over it, so how far ahead it lands (`reach`) comes from the other three. */
export function strides(v,o={}){
  const wade=o.wade||0, on=Math.abs(o.stepping||0), run=ease((v-2.4)/1.1)*(1-wade)*(1-on*.4), flat=v<2.4?.5+.19*v:.956+(v-2.4)*.27;
  const tread=(o.run?2:1)*.356/Math.max(.6,Math.abs(Math.cos(o.way||0))), steep=(1-run)*Math.min(.32,.95*Math.abs(o.grade||0)), step=mix(flat*mix(1,.84,wade)*(1-steep),tread,on);
  const share=mix(mix(.625,.33-.05*clamp((v-3.4)/2),run),.64,wade), beat=pi*v/step;
  return {step,share,beat,run,reach:share*step};
}
/* When each boot touches: the angles of `p.stride` at which the LEFT heel lands, the left sole is flat and the left boot leaves. The right boot is half a
   round (pi) later. sound.js plays the heel and the toe from these. */
heard.falls=footfalls;
const CLEAR=.055, HEEL=-.1, TOE=.14, RISE=1.05; // m: how far a boot passes over what is below it, and where it rolls: over the heel as it lands, over the toe as it leaves
const legLong=H=>(.2425+.82*.249)*H-.012;
/* Where a boot that comes down at s, x really goes: the middle of a tread, and never on top of a thin rail. Gives how far to move it, along s and x. */
function settle(course,s,x,y,way){
  const t=treadAt(course,s,x);if(t)return [(t.s-s)*ease((Math.abs(Math.cos(way))-.35)/.3),0];
  for(const f of steel(course,s,x)){
    if(broad(f))continue;const [u,w]=local(f,s,x);if(u<f.on-.15||u>f.off+.15||Math.abs(w)>.24)continue;
    if(course.railY(f,f.s+clamp(u,f.on,f.off))-y>STEP+.1)continue;const by=(Math.sign(w)||1)*.24-w;return [-(f.n||0)*by,(f.c??1)*by];
  }
  return [0,0];
}
// Boots stay on your side of a rail or wall you are not getting over.
function near_(course,p,s,x){
  for(const f of steel(course,p.s,p.x)){
    const [u,w]=local(f,s,x), [u0,w0]=local(f,p.s,p.x);if(u<f.on-.1||u>f.off+.1||u0<f.on-.1||u0>f.off+.1)continue;
    const high=course.railY(f,f.s+clamp(u,f.on,f.off))-p.y, side=Math.sign(w0), room=f.w/2+.19;if(high<=STEP||high>UNDER||w*side>=room||Math.abs(w0)<f.w/2+.1)continue;
    const by=side*room-w;return [-(f.n||0)*by,(f.c??1)*by];
  }
  return null;
}
// How high a boot has to be over s, x to pass whatever is there.
function clearing(course,s,x,y){
  let top=footing(course,s,x,y);
  for(const f of steel(course,s,x)){const [u,w]=local(f,s,x);if(u<f.on-.1||u>f.off+.1)continue;const r=course.railY(f,f.s+clamp(u,f.on,f.off));if(r-y>STEP+.1)continue;const near=1-ease((Math.abs(w)-f.w/2-.1)/.22);if(near>0)top=Math.max(top,mix(top,r+.06,near));}
  return top;
}
/* What a real person's body does with each step, from recordings (walks.js). No two strides are the same: every one is another of the nine, and
   each melts into the next. It only depends on how many steps you have taken, so friends see the same walk. `u` counts strides from a left heel landing. */
const HOW=15, SIZE=1+2*WAVES, one=n=>WALKS[Math.floor(((Math.sin(n*12.9898+4.1)*43758.5453)%1+1)%1*WALKS.length)];
export function humanStep(u,out=[]){
  const n=Math.floor(u), t=(u-n)*2*pi, a=one(n), b=one(n+1), k=ease(u-n);
  for(let i=0;i<HOW;i++){const o=i*SIZE;let v=mix(a[o],b[o],k);for(let w=1;w<=WAVES;w++)v+=mix(a[o+2*w-1],b[o+2*w-1],k)*Math.cos(w*t)+mix(a[o+2*w],b[o+2*w],k)*Math.sin(w*t);out[i]=v/1e4;}
  return out;
}
/* When a boot touches down, for the sounds: angles of p.stride for the LEFT boot (the right one is half a turn later). Heel first, then the sole
   slaps flat, then the toe leaves. */
export function footfalls(p){const G=strides(Math.max(p.v||0,.2),{...p,way:p.yaw}), heel=(1-G.share)*pi;return {heel,toe:heel+2*pi*G.share*mix(.17,.12,G.run),off:2*pi-heel};}
/* The boots, hips and arms of someone walking, running or standing, in metres, in the body's own space: x left, y up from p.y, z ahead.
   Every boot stands on its own bit of ground. The hips ride as high as the straight standing leg lets them. */
function stride(p,course,H){
  const G=strides(Math.max(p.v,.2),{...p,way:p.yaw}), go=ease(p.v/.5), run=G.run, k=H/1.75, way=p.yaw+(p.base||0), c=Math.cos(way), n=Math.sin(way), long=legLong(H), half=(1-G.share)*pi, on=Math.abs(p.stepping), up=Math.max(0,p.stepping), dn=Math.max(0,-p.stepping);
  const world=(z,x)=>[p.s+z*c-x*n,p.x+z*n+x*c], body=(ds,dx)=>[dx*c-ds*n,ds*c+dx*n], time=2*pi/G.beat, back=(mix(.055,.14,run)-.1*Math.max(0,-p.haste))*(1-on); // boots land nearer than they leave
  const pitchAt=(s,x)=>treadAt(course,s,x)?0:Math.atan(clamp((footing(course,s+.12*c,x+.12*n,p.y)-footing(course,s-.12*c,x-.12*n,p.y))/.24,-.7,.7));
  // A ski boot hardly lets the ankle move, so the heel leaves late and low. A snowboard boot gives a little more.
  const off=mix(p.board?.3:.22,.5,on), wide=(mix(mix(.088,.045,run),.07,on)+.055*clamp((p.duck||0)*3))*k, load=[0,0], caps=[];
  const feet=[0,1].map(i=>{
    const side=i?-1:1, a=wrap(p.stride+i*pi), x=side*mix(.11*k,wide,go);
    let z,y,tip,X=x;
    const plant=zz=>{const [s,q]=world(zz,x), by=settle(course,s,q,p.y,way), [bx,bz]=body(...by);return {z:zz+bz,x:x+bx,y:clamp(footing(course,s+by[0],q+by[1],p.y)-p.y,-.34,.6),slope:pitchAt(s+by[0],q+by[1])};};
    if(Math.abs(a)<half){ // through the air, from where it stood to where it will stand
      const u=(a/half+1)/2, T=time*(1-G.share), from=plant(-G.reach-back-p.v*T*u), to=plant(G.reach-back+p.v*T*(1-u)), q0=u**mix(1.3,1,Math.max(run,on)), m=mix(ease(u**1.15),ease(mix(q0,ease(q0),.55)),Math.max(run,on)); // in the recordings a strolling foot leaves and lands just as gently
      // Off the toe the heel comes up behind you: a little when you walk, up towards your seat when you run.
      z=mix(from.z,to.z,m);X=mix(from.x,to.x,m);
      const climb=to.y-from.y, h=mix(from.y,to.y,climb>.05?ease(u*1.7):climb<-.05?ease((u-.35)/.65):mix(m,u,Math.max(run,on))), [s,q]=world(z,X), arc=Math.sin(pi*u**mix(.7,1,Math.max(run,on)))**.9; // walking, the boot is highest just after it leaves and skims in low
      y=Math.max(h,(clearing(course,s,q,p.y)-p.y)*Math.min(1,arc*2.5)+h*(1-Math.min(1,arc*2.5)))+arc*mix(CLEAR,.1,run)*k+run*.24*k*Math.sin(pi*u**.72)*(1-.4*on);
      const kick=mix(mix(p.board?.68:.6,.55,on),1.15,run), land=mix(mix(-.3,-.1,run),up?.02:.32,on);
      const top=mix(mix(.33,.3,on),.3,run);tip=u<top?mix(mix(off,.75,run),kick,ease(u/top)):mix(kick,land,ease((u-top)/.6));
      if(up>.5)tip=mix(tip,mix(.5,-.12,ease(u*2.2)),up);
      load[i]=0;tip+=mix(from.slope,to.slope,u)*-1;
      const near=Math.min(u,1-u);caps.push(limit({x:X,y,z,tip},i,.02+ease(near*5)*.4));
    }else{
      const t=((a<0?a+2*pi:a)-half)/(2*pi*G.share), f=plant(G.reach*(1-2*t)-back);z=f.z;X=f.x;y=f.y;
      tip=mix(mix(-.3,-.1,run),up?.02:.32,on)*(1-ease(t/mix(.17,.12,run)))+mix(off,.75,run)*ease((t-mix(mix(.75,.6,on),.5,run))/mix(mix(.25,.4,on),.5,run))-f.slope;
      load[i]=ease(t/.2)*ease((1-t)/.15);caps.push(limit({x:X,y,z,tip},i,run*.03));
    }
    {const [s,q]=world(z,X), by=near_(course,p,s,q);if(by){const [bx,bz]=body(...by);z+=bz;X+=bx;}}
    if(go<1){const [s,q]=world(side*.045*k,side*.11*k), f=footing(course,s,q,p.y)-p.y, r=-pitchAt(s,q);z=mix(side*.045*k,z,go);y=mix(f,y,go);tip=mix(r,tip,go);}
    return {x:X,y,z,tip,out:mix(mix(.16,.05,run),.2,1-go)};
  });
  // How high the hips can be over a boot before that leg is straight.
  function limit(f,i,slack){if(f.z<-.06)f={...f,tip:f.tip+Math.max(0,RISE-f.tip)*(1-run)*(1-on)*go*ease((-.06-f.z)/.3)};const [,ay,az]=ankle(f), dx=f.x-(i?-1:1)*.052*H;return ay+Math.sqrt(Math.max(.04,(long*.99)**2-(az-hipZ())**2-dx*dx))+slack;}
  function hipZ(){return mix(0,.02,run);}
  const phase=Math.cos(2*p.stride), stand=(p.board?.24:.235)+long, tall=mix(stand-.012,long+.125-.03*phase,run), low=Math.min(...feet.map(f=>f.y));
  let cap=Math.min(...caps);{const q=.011*go*(1-run)+1e-4;cap-=q*Math.log(caps.reduce((n,c)=>n+Math.exp((cap-c)/q),0));} // the knee gives a little as the weight goes over, so the hips never turn a corner
  if(go<1)cap=mix(low+stand-.015,cap,go);
  /* Walking, the body is a recorded one: it rolls over the standing leg, sinks as a boot takes your weight and lets the arms go late. The leg you stand
     on is nearly straight: walking on bent knees is what makes it look like marching or creeping. In stiff boots you rock a little more from side to side. */
  const human=go*(1-run)*(1-on), M=humanStep((p.stride-half)/(2*pi)), much=clamp((p.v-.15)/1.15,.3,1), stiff=p.board?1:1.3, soft=-.01*k*(p.board?1.2:1);
  const c1=Math.cos(p.stride), beat=Math.sin(p.stride), idle=1-go, carry=p.haul?1:0, puff=p.puff||0, wob=Math.sin(p.sway*1.7)*.5+Math.sin(p.sway*.93+1)*.5; // no two steps are quite the same
  /* Standing, your weight goes over to one leg and stays there a while, that hip comes up and the shoulder over it drops. */
  const rest=idle*Math.tanh(3.2*Math.sin(p.sway*.23+.8)), bank=(p.bank||0)*go;
  /* On a hill one boot is always lower than the other, and the hips may only go as high as the leg that reaches down to it. They stay about that low for the
     whole step, with soft knees, and rise and sink a few centimeters. Without this the body drops 15 cm at every step down a slope. */
  const hill=clamp(p.grade||0,-.6,.6), F=G.reach-back, R=G.reach+back, most=(y,z,tip)=>{const [,ay,az]=ankle({x:0,y,z,tip:tip-Math.atan(hill)});return ay+Math.sqrt(Math.max(.04,(long*.985)**2-az*az));}, reached=Math.min(most(hill*F,F,-.3),most(-hill*R,-R,RISE+Math.atan(hill))-.02*k), rise=Math.min(.052*k,Math.max(0,tall-soft-reached));
  /* Lowest just after a heel lands, when both boots are out, highest over the standing leg, like the people in the recordings: about 5 cm, as one soft wave. */
  const calmly=human>0?reached+rise*(.5-.5*Math.cos(2*(p.stride-half)-.55)):0;
  const high=mix(tall+(on?mix(0,.02,up):0),calmly,human), lowest=Math.min(cap,high), melted=human>0?lowest-.012*human*Math.log(Math.exp((lowest-cap)/(.012*human))+Math.exp((lowest-high)/(.012*human))):lowest;
  const hip=[mix(-.024*c1*go*(1-run*.7)*k,M[0]*H*1.15*stiff,human)+(.05*rest+bank*.34)*k,melted-.006*Math.abs(rest),hipZ()+M[2]*H*human];
  /* The leg behind you is as long as it is, so the heel comes up just as much as it takes to let the hips ride on level. That is what a heel is for: without
     it the body sank into every step and popped up again as the boot left. */
  for(const [i,f] of feet.entries())if(human>0&&f.z<-.06&&f.tip<RISE){
    const far=tip=>{const [,ay,az]=ankle({...f,tip});return Math.hypot(hip[1]-ay,az-hip[2],f.x-hip[0]-(i?-1:1)*.052*H);}, max=long*.985;if(far(f.tip)<=max)continue;
    let lo=f.tip, hi=RISE;for(let n=0;n<9;n++){const mid=(lo+hi)/2;if(far(mid)>max)lo=mid;else hi=mid;}
    f.tip=mix(f.tip,hi,human);
  }
  const lean=mix(mix(.025,.055,go),.15+.05*clamp((p.v-3.4)/2),run)+.32*Math.max(0,p.haste)*(1-on*.5)-.24*Math.max(0,-p.haste)*go+up*mix(.06,.2,p.run?1:0)-dn*.05+clamp(p.grade*.45,-.08,.3)*(1-on)+puff*mix(.1,.05,go);
  const jog=Math.max(run,on*(p.run?.85:0)), breath=(.012+.03*puff)*Math.sin(p.sway*(1+puff)), calm=carry?.45:1;
  const twist=mix((mix(.115,.17,run)+.015*wob)*beat*go*calm*(1-.45*on*(p.run?0:1)),M[7]*.9*much*mix(.7,1,calm),human)+idle*.07*Math.sin(p.sway*.4), tilt=mix(.03*c1*go*(1-run*.5),M[6]*much,human)+.045*rest-bank*.62;
  // The pelvis goes the other way: ahead with the leg that swings, and down on that side.
  const hips=mix(-(mix(.1,.13,run)*beat*go)*(1-on*.4),M[3]*much,human)+idle*.04*Math.sin(p.sway*.4+1), drop=mix(mix(.075,.05,run)*c1*go*(1-on*.5),M[4]*much*stiff,human)-.075*rest;
  const spread=dn*(p.run?.55:.12)+up*(p.run?.15:0);
  /* Arms hang from the shoulders and swing against the legs, a moment late. Walking, the one behind is nearly straight and the one in front bent. Running,
     the elbows keep their right angle and the shoulders do the work: hands from the hip to the chest. */
  const late=Math.sin(p.stride-.22), fast=clamp((p.v-3)/2.4);
  const arms=[0,1].map(i=>{const side=i?-1:1, s=-side*late*go, big=mix(.27,.4,clamp((p.v-.8)/1.2));return {up:mix(mix(.02+.02*side*idle,-.03+big*s+.02*wob,go),-.42+(.5+.2*fast)*s,jog*(1-spread*.6)),out:mix(.11,.2,jog)+(p.haul&&!p.board&&freeHand(p)===side?.1:0)+spread*.75+breath+Math.max(0,side*bank)*.3,bend:mix(.2+.1*go+.3*Math.max(0,s)*go+.03*side,1.62+.16*s-.25*Math.max(0,-s),Math.max(jog,spread*.8)),in_:mix(.14,.42,Math.max(jog,.55*Math.max(0,s)*go))*(1-spread)};});
  // Your eyes stay on where you are going: the head gives back what the shoulders do, and looks into a bend before the rest of you gets there.
  const swing=human*(1-spread)*(1-clamp((p.duck||0)*2)), reach=swing>0?[0,1].map(i=>{const o=9+3*i, s=i?-1:1;return [s*(.03*H+.012*H)+M[o]*H+s*Math.max(0,s*bank)*.1,M[o+1]*H*mix(1.05,1,much),(M[o+2]*much*(p.board?1:.9)+.012)*H];}):null;
  const after=p.glance-clamp(p.glance,-.45,.45); // you turn your head first, and the shoulders only come when it can't go further
  return {reach,swing,hip,lean:lean+breath*.5+M[5]*.8*much*human,twist:twist+after*.55*(1-idle*.5),tilt,hips,drop,look:-.85*twist*go+idle*.3*Math.sin(p.sway*.31)*(1-puff)+p.glance*(.5+.5*go)+clamp(bank*1.3,-.45,.45),nod:on*.22+(p.run?0:.02)+.06*human+M[8]*.6*much*human+idle*(.05+.05*Math.sin(p.sway*.17))+puff*idle*.15,arms,feet};
}
// The ankle of a boot rolled over its heel or toe.
function ankle(f){const c=Math.cos(f.tip), n=Math.sin(f.tip);const [oy,oz]=rolled(f);return [f.x,f.y+oy+.245*c+.035*n,f.z+oz+.245*n-.035*c];}
// Rolling over the toe or the heel moves the rest of the boot: how far up and ahead.
function rolled(f){const at=f.tip>0?TOE:HEEL, c=Math.cos(f.tip), n=Math.sin(f.tip);return [-.042*c+at*n,at-.042*n-at*c];}

/* ---------- from joints to a pose ---------- */
// x left, y up, z ahead, turned the way the trunk is: twist about y, then lean about x, then tilt about z.
function trunk(b,x,y,z){const cz=Math.cos(b.tilt), sz=Math.sin(b.tilt), cx=Math.cos(b.lean), sx=Math.sin(b.lean), cy=Math.cos(b.twist), sy=Math.sin(b.twist);[x,y]=[x*cz-y*sz,x*sz+y*cz];[y,z]=[y*cx-z*sx,y*sx+z*cx];return [x*cy+z*sy,y,z*cy-x*sy];}
const shoulder=(b,i,H)=>{const v=trunk(b,(i?-1:1)*.109*H,.28*H,0);return v.map((q,k)=>q+b.hip[k]);};
// The hand at the end of an arm: `up` is the swing of the upper arm ahead of straight down, `out` away from the ribs, `bend` the elbow, `in_` the forearm towards the middle.
function handOf(b,i,a,H){
  const s=i?-1:1, sh=shoulder(b,i,H), cy=Math.cos(b.twist), sy=Math.sin(b.twist), u=a.up, f=u+a.bend;
  const x=.162*H*Math.sin(a.out)*s+.154*H*(Math.sin(a.out)-a.in_*Math.sin(clamp(a.bend,0,pi/2)))*s, y=-.162*H*Math.cos(u)*Math.cos(a.out)-.154*H*Math.cos(f)*Math.cos(a.out*.5), z=.162*H*Math.sin(u)+.154*H*Math.sin(f)*(1-.25*a.in_);
  return [sh[0]+x*cy+z*sy,sh[1]+y,sh[2]+z*cy-x*sy];
}
// The pose rider.js draws, in shares of your height. No leg is ever pulled longer than it is.
function posed(b,H,w=1){
  const long=legLong(H)+.004, sway=b.hip, hc=Math.cos(b.hips||0), hs=Math.sin(b.hips||0), hd=Math.sin(b.drop||0);
  const feet=b.feet.map((f,i)=>{const [oy,oz]=rolled(f), a=ankle(f), m=(i?-1:1)*.052*H, d=[a[0]-sway[0]-m*hc,a[1]-sway[1]+m*hd,a[2]-sway[2]+m*hs], far=Math.hypot(...d), k=far>long?long/far-1:0;return [(f.x+d[0]*k)/H,(f.y+oy+d[1]*k)/H,(f.z+oz+d[2]*k)/H,f.tip,(i?-1:1)*(f.out??.09),0];});
  const hands=b.hands||b.arms.map((a,i)=>handOf(b,i,a,H));
  return {hip:b.hip.map(v=>v/H),lean:b.lean,twist:b.twist,tilt:b.tilt,look:b.look||0,nod:b.nod||0,lay:0,roll:0,sink:0,knee:0,swing:1+(b.fold||0),over:b.over||0,hips:b.hips||0,drop:b.drop||0,hands:hands.map(h=>h.map(v=>v/H)),feet,w};
}
const blended=(a,b,k)=>{if(k<=0)return a;if(k>=1)return b;const out={fold:a.fold||0};for(const n of ['lean','twist','tilt','look','nod','hips','drop'])out[n]=mix(a[n]||0,b[n]||0,k);
  out.hip=a.hip.map((v,i)=>mix(v,b.hip[i],k));out.hands=a.hands.map((h,i)=>h.map((v,j)=>mix(v,b.hands[i][j],k)));out.feet=a.feet.map((f,i)=>{const g=b.feet[i];return {x:mix(f.x,g.x,k),y:mix(f.y,g.y,k),z:mix(f.z,g.z,k),tip:mix(f.tip,g.tip,k),out:mix(f.out??.09,g.out??.09,k)};});return out;};

/* ---------- vaulting and climbing ---------- */
// A value that goes through [when, what] points and eases into and out of each.
const track=(u,pts)=>{if(u<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(u<pts[i][0]){const [a,v]=pts[i-1],[b,w]=pts[i], before=pts[i-2], after=pts[i+1], d=b-a, t=(u-a)/d, m0=before&&(v-before[1])*(w-v)>0?(w-before[1])/(b-before[0])*d:0, m1=after&&(after[1]-w)*(w-v)>0?(after[1]-v)/(after[0]-a)*d:0;return v+(3*(w-v)-2*m0-m1)*t*t+m0*t+(2*(v-w)+m0+m1)*t*t*t;}return pts[pts.length-1][1];};
const xyz=(u,...pts)=>[1,2,3].map(n=>track(u,pts.map(p=>[p[0],p[n]])));
/* The body during an act. The edge is where the hands go, so everything near it is placed from the edge and the rest from you. Heights are over p.y. */
function acting(p,H,walk){
  const u=p.actT, k=H/1.75, way=p.yaw+(p.base||0), e=(p.actS-p.s)*Math.cos(way)+(p.actX-p.x)*Math.sin(way), top=p.actY-p.y, from=top-p.actH, to=from+p.actEnd, S=.2+legLong(H)-.02, h=p.actHand, W=p.actW, hi=h>0?0:1, lo=1-hi;
  const b={hip:[0,0,0],lean:0,twist:0,tilt:0,look:0,nod:.1,feet:[],hands:[]}, F=(i,at,tip,out)=>{b.feet[i]={x:at[0],y:at[1],z:at[2],tip,out};}, rest=i=>walk.hands[i];
  const hold=(i,on,off,x,z)=>{const g=ease(on)*(1-ease(off)), w=rest(i);return [mix(w[0],x,g),mix(w[1],top+.025,g),mix(w[2],z,g)];};
  if(p.act===VAULT){ // hand, lead leg over the outside, the other leg folded through behind it, and run on
    const peak=Math.max(top+.42*k,from+S+.05), far=e+W;
    b.hip=[-h*.13*k*track(u,[[0,0],[.45,1],[.8,.2],[1,0]]),track(u,[[0,from+S-.05],[.14,from+S],[.46,peak],[.6,peak-.03],[.86,to+S-.06],[1,to+S-.08]]),0];
    b.lean=track(u,[[0,.22],[.25,.36],[.5,.1],[.66,.06],[.82,.18],[1,.2]]);b.tilt=-h*track(u,[[0,0],[.2,.15],[.47,.95],[.66,.5],[.86,0],[1,0]]);b.twist=-h*track(u,[[0,0],[.3,.25],[.6,-.1],[.85,-.15],[1,0]]);
    const out=-h*track(u,[[0,.06],[.3,.3],[.5,.42],[.7,.26],[.88,.06],[1,.06]])*k;
    F(lo,[out,track(u,[[0,from+.22],[.16,from+.5],[.32,top+.1],[.5,top+.13],[.66,Math.max(top-.05,to+.3)],[.86,to],[1,to]]),track(u,[[0,-.25],[.16,.22],[.34,.42],[.55,.42],[.72,.42],[.86,.2],[1,-.16]])],track(u,[[0,.5],[.2,.1],[.5,-.1],[.86,-.1],[.92,0],[1,.05]]),.12);
    F(hi,[-h*track(u,[[0,-.05],[.35,.02],[.55,.2],[.75,.05],[1,-.05]])*k,track(u,[[0,from],[.08,from],[.3,from+.62],[.45,top+.06],[.58,top+.1],[.72,top+.06],[.88,to+.32],[1,to+.12]]),track(u,[[0,.02],[.08,-.12],[.3,-.52],[.48,-.34],[.62,.05],[.8,.2],[1,.42]])],track(u,[[0,0],[.12,.7],[.35,.9],[.55,.35],[.8,.2],[1,-.1]]),.1);
    // With gear in the other hand there is nothing to fold a leg through: both knees come up and pass together on the one side.
    if(p.haul){const f=b.feet[hi], g=b.feet[lo], m=track(u,[[0,0],[.08,0],[.42,1],[.6,1],[.94,0],[1,0]]), q=(a,c)=>mix(a,c,m);f.x=q(f.x,g.x+h*.12*k);f.y=q(f.y,g.y+.07);f.z=q(f.z,g.z-.0);f.tip=q(f.tip,g.tip+.25);}
    // Starting close to it, the leading boot comes up on this side and only then goes across.
    {const f=b.feet[lo], on=e-.13;if(e>0&&f.z>on)f.z=mix(on,f.z,ease((f.y-top+.12)/.26));}
    b.hands[hi]=hold(hi,(u-.06)/.16,(u-.6)/.14,h*.33*k,e+W/2);
    const w=rest(lo), f=track(u,[[0,0],[.3,1],[.62,1],[1,0]]), sh=shoulder(b,lo,H);b.hands[lo]=[mix(w[0],sh[0]-h*.34*k,f),mix(w[1],sh[1]+.02,f),mix(w[2],sh[2]-.16,f)];
    b.look=h*.1*Math.sin(pi*u);
  }else if(p.act===CLIMB){ // a hand on it, one leg over, stand astride, bring the other
    const over_=Math.max(from+S-.01,top+.04), m=(a)=>a*k;
    b.hip=[h*track(u,[[0,0],[.3,.07],[.5,0],[.72,-.09],[1,0]])*k,track(u,[[0,from+S],[.2,from+S],[.36,from+S+.045],[.5,over_],[.76,to+S+.045],[.92,to+S],[1,to+S-.01]]),0];
    b.lean=track(u,[[0,.05],[.14,.32],[.34,.2],[.5,.24],[.72,.3],[.9,.1],[1,.05]]);b.tilt=h*track(u,[[0,0],[.32,-.2],[.5,0],[.74,.2],[1,0]]);b.twist=h*track(u,[[0,0],[.32,-.25],[.5,.1],[.74,.3],[1,0]]);b.nod=track(u,[[0,.1],[.15,.4],[.8,.35],[1,.05]]);
    F(lo,[-h*track(u,[[0,.1],[.18,.12],[.36,.26],[.55,.13],[1,.1]])*k,track(u,[[0,from],[.12,from],[.26,Math.min(from+.55,top)],[.36,top+.05],[.44,top+.03],[.58,to],[1,to]]),track(u,[[0,.05],[.12,e-.3],[.26,e-.22],[.36,e+W/2],[.45,e+W+.24],[.58,e+W+.3],[1,e+W+.3]])],track(u,[[0,0],[.12,0],[.24,.5],[.38,.1],[.52,.3],[.6,0],[.68,0],[.76,.3],[.88,0],[1,.1]]),.2);
    F(hi,[h*track(u,[[0,.1],[.6,.1],[.76,.17],[.92,.1],[1,.1]])*k,track(u,[[0,from],[.52,from],[.66,Math.min(from+.55,top)],[.76,top+.05],[.84,top+.02],[.98,to],[1,to]]),track(u,[[0,-.05],[.1,e-.32],[.52,e-.32],[.66,e-.24],[.76,e+W/2],[.85,e+W+.3],[.98,e+W+.5],[1,e+W+.5]])],track(u,[[0,0],[.24,0],[.36,.3],[.54,.6],[.7,.6],[.8,.2],[.98,0],[1,0]]),.2);
    b.hands[hi]=hold(hi,u/.12,(u-.74)/.14,h*mix(.32,.46,ease((u-.45)/.15))*k,e+W/2);b.hands[lo]=hold(lo,(u-.05)/.1,(u-.15)/.1,-h*.2*k,e+W/2);
    const again=ease((u-.44)/.1)*(1-ease((u-.82)/.12)), sh=shoulder(b,lo,H), wing=ease((u-.13)/.09)*(1-ease((u-.38)/.1));b.hands[lo]=b.hands[lo].map((v,i)=>mix(v,[sh[0]-h*.42*k,sh[1]-.1*k,sh[2]-.12*k][i],wing)); // out of the way of the leg that swings over
    b.hands[lo]=b.hands[lo].map((v,i)=>mix(v,[sh[0]-h*.2,sh[1]-.36*k,sh[2]+.2][i],again*.8));
  }else{ // up a wall: jump, press until the hips are over the edge, a foot up, and stand
    const g=ease((p.actH-.65)/.45);
    b.hip=[-h*.05*k*Math.sin(pi*u),track(u,[[0,from+S-.03],[.1,from+S-.03-.14*g],[.28,mix(from+S+.03,Math.min(top-.02,from+S+.32),g)],[.46,mix(top+.5,top+.235,g)],[.62,mix(top+.62,top+.44,g)],[.8,top+S-.2],[1,top+S-.02]]),track(u,[[0,0],[.3,.0],[.5,-.06],[.7,-.1],[1,0]])];
    b.lean=track(u,[[0,.1],[.12,.4],[.28,.25],[.48,mix(.7,1.15,g)],[.66,mix(.65,1.05,g)],[.84,.45],[1,.06]]);b.tilt=h*.1*Math.sin(pi*u);b.twist=-h*track(u,[[0,0],[.5,.2],[.8,-.1],[1,0]]);b.nod=track(u,[[0,.05],[.5,-.2],[.8,.2],[1,.05]]);
    F(lo,[-h*track(u,[[0,.1],[.3,.14],[.5,.34],[.62,.26],[.8,.13],[1,.1]])*k,track(u,[[0,from],[.14,from],[.3,mix(from+.4,from+.34,g)],[.48,top+.03],[.55,top+.1],[.62,top],[1,top]]),track(u,[[0,.03],[.14,.0],[.3,e-.2],[.48,e-.05],[.56,e+.1],[.62,e+.2],[1,e+.2]])],track(u,[[0,0],[.14,.35],[.24,.5],[.5,.35],[.62,0],[1,0]]),.2);
    F(hi,[h*track(u,[[0,.1],[1,.1]])*k,track(u,[[0,from],[.16,from],[.34,mix(from+.1,from+.22,g)],[.55,Math.max(from+.1,top-.72)],[.7,top-.3],[.8,top+.09],[.92,top],[1,top]]),track(u,[[0,-.05],[.16,-.05],[.34,e-.22],[.55,e-.24],[.7,e-.26],[.8,e+.05],[.92,e+.38],[1,e+.4]])],track(u,[[0,0],[.12,.2],[.2,.6],[.5,.7],[.74,.6],[.9,0],[1,0]]),.12);
    b.hands=[0,1].map(i=>hold(i,(u-.02)/.16,(u-(i===hi?.74:.62))/.12,(i?-1:1)*mix(.25,i===lo?.24:.36,ease((u-.2)/.2))*k,e+.07));
  }
  return b;
}
const SWITCH={[VAULT]:.24,[CLIMB]:.09,[UP]:.13}; // share of an act that melts out of and back into your walk
/* The whole pose of someone on their feet. `w` is how much of it you see: bent over the bindings or wading, freeride.js draws the rest. */
export function onFoot(p,course,H,hopped=[0,0]){
  let walk=stride(p,course,H);const k=H/1.75;walk.hands=walk.arms.map((a,i)=>{const h=handOf(walk,i,a,H);if(!walk.reach)return h;const s=shoulder(walk,i,H), g=walk.reach[i];return h.map((v,j)=>mix(v,s[j]+g[j],walk.swing));});walk=handled(walk,p,H,b=>[0,1].map(i=>shoulder(b,i,H)));let b=walk;
  if(p.act){const u=p.actT, edge=ease(Math.min(u,1-u)/SWITCH[p.act]);b=blended(walk,acting(p,H,walk),edge);b.fold=edge;b.over=p.act===VAULT?1:0;}
  if(p.fly){ // in the air the legs stay apart, then both reach for the ground, with the arms out for balance
    const over=p.y-floorAt(course,p.s,p.x,p.y+.2), late=p.fly<0?1:ease(1-(over-.15)/.6)*ease((p.fly-.12)/.2), on=p.fly>0?ease(p.fly/.14):ease(-p.fly/.14), lead=Math.sin(p.stride)>0?0:1, S=.2+legLong(H), quick=ease(p.v/3);
    const a={hip:[0,S-.1,-.06*late],lean:mix(.2*mix(.7,1,quick),.28,late),twist:0,tilt:0,look:0,nod:.3,feet:[]};
    a.feet[lead]={x:(lead?-1:1)*.09*k,y:mix(.24,.03,late),z:mix(.12+.3*quick,.17,late),tip:mix(-.1,.12,late)};a.feet[1-lead]={x:(lead?1:-1)*.09*k,y:mix(.18+.12*quick,.05,late),z:mix(-.12-.36*quick,.05,late),tip:mix(.5+.4*quick,.18,late)};
    a.hands=[0,1].map(i=>{const s=i?-1:1, sh=shoulder(a,i,H);return [sh[0]+s*mix(.26,.32,late)*k,sh[1]-mix(.16,.2,late),sh[2]+(i===lead?-.12:.14)*(1-late)+.12*late];});b=blended(b,a,on);
  }
  const dip=Math.max(p.soak,.42*hopped[1]*(hopped[0]?0:1));
  if(dip>0){ // legs first, then the back folds and the arms come down to help
    const low=b.feet.reduce((n,f)=>Math.min(n,f.y),9), deep=dip*.5*k, q=ease(dip*1.15);b={...b,hip:[b.hip[0],Math.max(low+.36*k,b.hip[1]-deep),b.hip[2]-.16*dip],lean:b.lean+.7*dip,nod:(b.nod||0)-.25*dip};
    // A hard one is taken on both feet.
    const both=ease((dip-.25)/.25);b.feet=b.feet.map((f,i)=>({...f,x:mix(f.x,(i?-1:1)*.13*k,both),y:mix(f.y,low,both),z:mix(f.z,i?-.08:.08,both),tip:mix(f.tip,.1*dip,both),out:mix(f.out??.09,.2,both)}));
    const hands=ease((dip-.62)/.3);b.hands=b.hands.map((h,i)=>{const s=i?-1:1, sh=shoulder(b,i,H), out=[sh[0]+s*.27*k,sh[1]-.3*k,sh[2]+.2*k], g=[s*.36*k,low+.06,b.hip[2]+.5*k];return h.map((v,j)=>mix(mix(v,out[j],q*.8),g[j],hands));});
  }
  if(hopped[0]){const u=ease(hopped[0]/.2);b={...b,hip:[b.hip[0],b.hip[1]-.03*u,b.hip[2]],hands:b.hands.map((h,i)=>[h[0]+(i?-1:1)*.12*u,h[1]+.22*u,h[2]+.1*u]),feet:b.feet.map(f=>({...f,tip:mix(f.tip,.45,u)}))};}
  return posed(b,H);
}

/* ---------- moving ---------- */
/* What you do about the thing in front of you. Gives true when you start over it or up it. */
function meet(p,course,way,early){
  const fast=p.v>3.1, o=ahead(p,course,way,early?1.5:1.35);if(!o)return false;
  const c=Math.cos(way), n=Math.sin(way), f=o.feature, along=f?Math.abs(c*(f.c??1)+n*(f.n||0)):0;
  if(along>.92)return false; // you are walking along it, not at it
  const wall=o.wall||broad(f)&&o.high>STEP&&o.deep>.9, act=wall?UP:fast?VAULT:CLIMB;
  if(wall?o.high>WALL:o.high>REACH)return false;
  if(act===VAULT?o.d>(early?1.35:1.2):o.d>(early?.7:BODY+.16))return false;
  if(act!==VAULT&&!early&&p.pushing<.12)return false;
  // You leave the ground off one foot, so the vault waits for that foot to be down. With skis on your right shoulder only the left hand is free.
  const left=Math.cos(p.stride)>0, free=freeHand(p), h=free===2?left?-1:1:free||1, good=(h>0?-1:1)*Math.cos(p.stride-.25);if(act===VAULT&&!early&&o.d>.72&&good<.55)return false;
  if(o.land-p.y>.9&&!wall||o.land-p.y<-1.9)return false;
  const past=act===VAULT?.95:act===CLIMB?.42:.32, near=Math.max(o.d,act===VAULT?.6:.3), far=o.d+o.deep*(wall?0:1)+past, v=act===VAULT?Math.max(3,p.v*.72):0;
  const time=act===VAULT?clamp(far/v,.58,.9):act===CLIMB?1.75+.35*clamp((o.high-.5)/.6):.85+.75*clamp((o.high-.5)/1), s=p.s+c*far, x=p.x+n*far;
  Object.assign(p,{act,actT:1e-4,actS:o.at[0],actX:o.at[1],actY:o.top,actH:o.high,actW:wall?0:Math.max(.05,o.deep),actEnd:(wall?o.top:floorAt(course,s,x,p.y))-p.y,actHand:h});
  p.path={s:p.s,x:p.x,y:p.y,ds:c*far,dx:n*far,back:0,near,time:time*(p.haul?1.2:1),v:p.v,far};
  p.hop=p.fly=0;p.pushing=0;return true;
}
const NAMES={[VAULT]:'Vault',[CLIMB]:'Over the rail',[UP]:'Climb up'};
/* One step of an act: along a straight line, over it and down. `say` tells the player. Gives true while it lasts. */
export function busy(p,course,dt,say){
  if(!p.act)return false;const a=p.path;if(!a){p.act=p.actT=0;return false;}
  if(p.actT<=1e-4)say?.(NAMES[p.act]);
  p.actT=Math.min(1,p.actT+dt/a.time);const u=p.actT;
  // Climbing over, you stand still on each leg in turn. Vaulting, you only slow a little over the top.
  const go=p.act===VAULT?u-.045*Math.sin(2*pi*u)*-1*.6:p.act===CLIMB?track(u,[[0,0],[.14,.12],[.32,.2],[.56,.62],[.8,.8],[1,1]]):track(u,[[0,0],[.25,.3],[.45,.42],[.7,.75],[1,1]]);
  const was=[p.s,p.x];p.s=a.s+a.ds*go;p.x=a.x+a.dx*go;
  p.y=a.y+p.actEnd*(p.act===UP?ease((u-.25)/.55):ease((u-.35)/.5));
  p.v=mix(p.v,p.act===VAULT?a.far/a.time:Math.hypot(p.s-was[0],p.x-was[1])/dt,.3);p.grade=0;p.vy=0;
  if(u>.5)p.stride=pi*(p.actHand>0?1:0)+pi*(p.act===VAULT?1.2:1.1); // so that the leg that lands first is the one that is standing when you walk on
  if(u<1)return true;
  if(p.act===VAULT){p.v=Math.min(a.v,a.far/a.time*1.05);p.soaked=0;p.soakBy=.16;}
  p.act=p.actT=0;p.path=null;return false;
}
// The Jump button while you move: over what is in front of you, or a running leap.
export function leap(p){if(p.act||p.fly>0)return true;if(p.v<1.2)return false;p.leap=.12;return true;}
/* The ground under someone on foot. Down a drop you fall, over the edge of a wall too, and a landing is taken with the legs. */
export function ground(p,course,dt,way){
  const c=Math.cos(way), n=Math.sin(way);
  if(p.leap>0){p.leap-=dt;if(meet(p,course,way,true)){p.leap=0;return;}if(p.leap<=0){p.vy=2.1+.12*p.v;p.fly=1e-4;p.y+=.001;p.leap=0;}}
  const floor=floorAt(course,p.s,p.x,p.y+(p.fly>0?-.25:0));
  if(p.fly<0)p.fly=Math.min(0,p.fly+dt);
  if(p.fly<=0){
    const on=floorAt(course,p.s+.4*c,p.x+.4*n,p.y), drop=p.y-floor;
    if(drop>.3||p.v>.5&&p.y-on>.42&&drop>.02){p.fly=1e-4;p.vy=Math.min(0,.2);}
    else{const to=floor;p.y=Math.abs(to-p.y)<.03?to:to>p.y&&topAt(course,p.s,p.x)!==null||to<p.y-.1?follow(p.y,to,14,dt):to;p.vy=0;}
  }
  if(p.fly>0){
    p.fly+=dt;p.y+=p.vy*dt-4.905*dt*dt;p.vy-=9.81*dt;
    if(p.y<=floor&&p.vy<=0){const hit=-p.vy;p.y=floor;p.fly=-.14*ease(p.fly/.14);p.vy=0;p.soaked=0;p.soakBy=clamp((hit-1)/4.2,.12,1);p.v*=1-.93*clamp((hit-2.6)/1.8);p.stride=pi*(Math.sin(p.stride)>0?.8:1.8);}
  }
  // A landing: down in .3 s for a big one, and back up more slowly.
  if(p.soaked<2){p.soaked+=dt;const deep=.12+.18*p.soakBy, t=p.soaked;p.soak=p.soakBy*(t<deep?Math.sin(pi/2*t/deep):1-ease((t-deep)/(.2+.42*p.soakBy)));if(p.soak<=0){p.soak=0;p.soaked=9;}}
}
/* What you can't walk through: rails you haven't climbed, and ledges and walls too high to step onto. */
function block(p,course,was,y){
  for(const f of steel(course,p.s,p.x)){
    const [u,w]=local(f,p.s,p.x), c=f.c??1, n=f.n||0, half=f.w/2+BODY;if(u<f.on-BODY||u>f.off+BODY||Math.abs(w)>=half)continue;
    const high=course.railY(f,f.s+clamp(u,f.on,f.off))-y;if(high<=(p.fly>0?.12:STEP)||high>UNDER&&!broad(f))continue;
    const [u0,w0]=local(f,...was), side=Math.sign(w0)||1, ends=u0<=f.on-BODY?f.on-BODY:u0>=f.off+BODY?f.off+BODY:null, U=ends??u, V=(ends===null?side*half:w)+(f.side?.(U)||0);
    p.s=f.s+U*c-V*n;p.x=f.x+U*n+V*c;
  }
  if(course.city&&course.height(p.s,p.x)-y>STEP&&(topAt(course,p.s,p.x)??-1e9)<y)[p.s,p.x]=was;
}
/* Called by walk() with where you were: keeps you out of things, starts you over them, and keeps your steps on the stairs. */
export function city(p,course,dt,was,way,size){
  const wants=size>.4, s0=p.s, x0=p.x;block(p,course,was,p.y);
  const held=Math.hypot(p.s-s0,p.x-x0)>1e-5;p.pushing=wants&&(held||p.pushing>0&&p.v<1)?p.pushing+dt:Math.max(0,p.pushing-dt*3);
  if(wants&&!(p.fly>0)&&!p.leap&&meet(p,course,way,false))return true;
  if(held)p.v=Math.min(p.v,Math.hypot(p.s-was[0],p.x-was[1])/dt+.6);
  // Steps come out even with the treads: hurry or hold back a touch until the next boot lands in the middle of one.
  const c=Math.cos(way), t=treadAt(course,p.s,p.x)||treadAt(course,p.s+.35*c,p.x+.35*Math.sin(way)), to=t&&Math.abs(c)>.35?(c<0?1:-1):0;
  p.stepping=follow(p.stepping,to,10,dt);if(!to&&Math.abs(p.stepping)<.02)p.stepping=0;
  if(to&&p.v>.2){
    const G=strides(p.v,{...p,way:p.yaw}), a=wrap(p.stride)>0?wrap(p.stride):wrap(p.stride)+pi, half=(1-G.share)*pi, left=((half-a)%pi+pi)%pi, land=p.s+c*(p.v*left/G.beat+G.reach), T=treadAt(course,land,p.x);
    if(T){const off=(land-T.s)*Math.sign(c);p.stride+=clamp(off/G.step*pi*4,-2.5,2.5)*dt;}
  }
  return false;
}
// How much rails and stairs in your way take off your pace.
export function slowed(p,course,way){
  const on=Math.abs(p.stepping), pace=p.run?p.stepping>0?2.2:2.7:p.stepping>0?.95:1;let k=1;
  const c=Math.cos(way), n=Math.sin(way);for(const f of steel(course,p.s,p.x)){if(broad(f))continue;const [u,w]=local(f,p.s,p.x), x=n*(f.c??1)-c*(f.n||0);if(u<f.on||u>f.off||Math.abs(w)>.8||Math.abs(x)<.3)continue;const h=course.railY(f,f.s+u)-p.y;if(h>.08&&h<=STEP)k=Math.min(k,mix(.62,1,clamp(1-h/.45)));}
  return {pace:on?pace:0,on,k};
}
