/* Everything a rider does that isn't riding: falling, sliding to a stop and getting up, sitting in the snow, crawling, hopping, stepping
   into bindings, and noticing what is in the way. The ride itself is in freeride.js, which calls this.
   The state is plain numbers on the rider (`p.tumble`, `p.rise`, `p.seat`, `p.prone`, ...), so replays and friends get it by themselves.
   `bodyOf` turns those numbers into a whole pose. Its lengths are shares of the rider's height, in the body's own space: x is left, y is up
   from the snow, z is the way the chest faces. A foot is [x, y, z, pitch, yaw, roll]. */
import {makeDoll,stepDoll,standing,still,write,read,trunk,unclip,speedOf,HL,HR,KL,TL,FL,POINTS} from './ragdoll.js';
import {postsOf} from './course.js';
import {LOUNGE,chair} from './lounge.js';
import {SPADE} from './dig.js';
import {SLED} from './sled.js';
import {strain,letGo,throwSki,yardSale,YARD,POST,HOLD} from './yard.js';
import {FOOT,leap} from './onfoot.js';
import {sideOf} from './handling.js';
import {bodies} from './urban.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=a=>a-Math.round(a/(2*pi))*2*pi, follow=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
const frontOf=p=>p.board&&!p.foot&&!p.flung?(p.goofy?1:-1)*pi/2:0;

export const MOVES={...FOOT,...LOUNGE,...SPADE,...SLED,tumble:0,hurt:0,fallSide:1,rise:0,seat:0,seated:false,prone:0,crawling:false,hop:0,wade:0,guard:0,guardSide:0,glance:0,seen:0,sim:null,doll:null,thuds:0,thud:0,far:1,sale:false,sold:false,lost:0,off0:null,off1:null,yard:null,din:6,dinFit:6,toGlance:0,toGuard:0,toSide:0};

/* ---------- falling and getting up ---------- */
const HARD=5; // m/s of trouble: below this you stumble and ride on, above it you go down
/* `v` is how fast you were going and `hit` how hard you met the ground, m/s. Gives false when it is only a stumble.
   From here physics has the body: `how` is the speed it had, [across, up, downhill], and how it was turning about those three. */
export function fall(p,v,hit=0,side=0,course=null,how=null){
  if(p.foot||p.fix||p.wall||p.pipe)return false;
  const bad=v*.7+hit*.6;if(bad<HARD)return false;
  p.hurt=clamp((bad-HARD)/11);p.tumble=1e-4;p.rise=0;
  p.fallSide=Math.sign(side||p.downSide)||1;p.seated=false;p.seat=0;
  const way=p.turn+(course?.turned?.(p.s)||0), s=Math.sin(way), c=Math.cos(way), lean=p.fallSide*(1.2+2*p.hurt), trip=1+2.2*p.hurt;
  const {vel=[p.v*s,p.vy,p.v*c],turn=[0,0,0],tripped=1,pushed=[0,0,0]}=how||{};
  /* Something always gives first: you go over the way you were heading, and towards the side you were falling. `tripped` is how much of that
     there is: none when steel is in the way, for then the steel does it, and less than none when your feet shot out in front of you. */
  const spin=[turn[0]+trip*tripped*c+lean*s*.5*Math.abs(tripped),turn[1],turn[2]-trip*tripped*s+lean*c*.5*Math.abs(tripped)], z=centre(p,course);
  const at=p.joints?.()||standing().map(([x,y,q])=>{const f=p.yaw+frontOf(p)+(course?.turned?.(p.s)||0);return [x*Math.cos(f)+q*Math.sin(f),y,q*Math.cos(f)-x*Math.sin(f)];});
  p.sim=makeDoll(at.map(q=>[q[0]+z,q[1]+p.y,q[2]+p.s]),vel,spin,{board:p.board&&!p.flung});
  if(p.flung)for(const i of [0,1])unclip(p.sim,i); // off a snowmobile: nothing on your feet
  // Legs that went down on either side of a rail.
  if(pushed.some(Boolean))for(const [i,k] of [[KL,1],[KL+1,-1],[FL,1.4],[FL+1,-1.4]])for(let n=0;n<3;n++)p.sim.v[i][n]+=pushed[n]*k;
  for(const i of [0,1])if(!p.flung&&p.lost>>(p.mono?0:i)&1)unclip(p.sim,i);
  p.sale=false;p.pinL=p.pinR=-9;show(p,course);return true;
}
const centre=(p,course)=>(course?.centre?.(p.s)||0)+p.x;
const show=(p,course)=>{p.doll=write(p.sim,{},[centre(p,course),p.y,p.s]);};
/* What there is to hit within a few metres. Trees and towers are posts, people are thinner ones, boxes are blocks with an edge along each side,
   and rails, logs and everything that stands under them are round rods you can hang over, slide along or get a ski caught behind. */
function around(p,course){
  const s=p.s, x=p.x, posts=[], bars=[], rods=[];
  for(const o of course.around?.(s,x,4)||[])posts.push({z:o.s,x:course.centre(o.s)+o.x,r:o.r,top:course.height(o.s,o.x)+8.4*(o.k||1)});
  for(const o of p.others||[])if(o!==p&&Math.hypot(o.s-s,o.x-x)<4)posts.push({z:o.s,x:course.centre(o.s)+o.x,r:.2,top:o.y+1.6});
  if(course.stands?.length||course.wallrides?.length||course.city?.near)bars.push(...bodies(course,s,x));
  for(const f of course.jibsAt?.(s,x)||course.rails||[]){
    const c=f.c??1, n=f.n||0, d=(s-f.s)*c+(x-f.x)*n, b=(x-f.x)*c-(s-f.s)*n-(f.side?.(d)||0);if(d<f.on-3||d>f.off+3||Math.abs(b)>f.w/2+3)continue;
    const z=course.centre(s), top=u=>course.railY(f,f.s+u), side=u=>f.side?.(u)||0, from=clamp(d-3,f.on,f.off), to=clamp(d+3,f.on,f.off);
    // A place `u` along, `w` left of the middle and `y` high, in the world.
    const at=(u,w,y)=>{w+=side(u);return [z+f.x+u*n+w*c,y,f.s+u*c-w*n];};
    const line=(w,drop,r)=>{const k=Math.max(1,Math.ceil((to-from)/.6));for(let i=0;i<k;i++){const [a,b]=[from+(to-from)*i/k,from+(to-from)*(i+1)/k];rods.push({a:at(a,w,top(a)-drop),b:at(b,w,top(b)-drop),r});}};
    if(to-from>.05){
      if(f.box){
        for(const e of [-1,1])line(e*(f.w/2-.03),.03,.03);
        bars.push({hit:(q,fat)=>{
          const u=(q[2]-f.s)*c+(q[0]-z-f.x)*n, w=(q[0]-z-f.x)*c-(q[2]-f.s)*n-side(u);if(u<f.on||u>f.off)return null;
          const up=top(u)+fat-q[1], out=f.w/2+fat-Math.abs(w), under=f.solid?9:q[1]-(top(u)-.3-fat);if(up<=0||out<=0||under<=0)return null;
          if(under<up&&under<out){q[1]-=under;return [0,-1,0,under];}
          if(up<out+.03){q[1]+=up;return [0,1,0,up];}
          const e=Math.sign(w)||1;q[0]+=e*c*out;q[2]-=e*n*out;return [e*c,0,-e*n,out];
        }});
      }else{line(0,f.w/2,f.w/2);if(!f.tube&&!f.log&&!f.bonk)line(0,(f.street?.4:.27)+.025,.025);}
    }
    if(f.bonk){const u=(f.on+f.off)/2;rods.push({a:at(u,0,top(u)-f.w/2),b:at(u,0,course.height(s,p.x)-.5),r:f.w/2});}
    f.stood||=postsOf(f,top,(u,w)=>{const [X,,S]=at(u,w,0);return course.height(S,X-course.centre(S));});
    for(const o of f.stood)if(Math.abs(o.d-d)<3)rods.push({a:at(o.d,o.x,o.y),b:at(o.d,o.out,o.g),r:o.w*.6});
  }
  return {ground:(z,X)=>course.height(z,X-course.centre(z)),soft:(z,X)=>clamp((course.snow(z,X-course.centre(z))-.3)/.6),posts,bars,rods};
}
/* One step of a fall. The body goes where physics takes it and the ride state follows its hips, so the cameras do too. Bindings and gear let go
   when the knocks are too much for them. Once it lies still you get up. Gives true while it lasts. */
export function tumbling(p,course,dt){
  p.tumble+=dt;const d=p.sim;
  if(d&&!p.rise){
    const before=speedOf(d);if(d.jolt<2||!d.fast)d.fast=before; // the speed gear flies off with is what you had before the hit
    stepDoll(d,around(p,course),dt);
    // Each separate knock is counted, with how hard it was (0 to 1), for the sound, the snow it throws up, the camera and your hands.
    d.felt=(d.felt||0)*Math.exp(-dt/.25);const knock=clamp(Math.max((d.jolt-1.2)/6.5,(d.slap-1.4)/6.5));d.slap=0;
    if(knock>.1&&knock>d.felt*1.4){p.thuds=(p.thuds||0)+1;p.thud=knock;}d.felt=Math.max(d.felt,knock);
    const h=[0,1,2].map(k=>(d.x[HL][k]+d.x[HR][k])/2), v=speedOf(d);
    p.s=h[2];p.x=h[0]-course.centre(h[2]);p.v=Math.hypot(v[0],v[2]);p.vy=v[1];p.down=.95;
    const post=d.t-d.post<.3, came=Math.hypot(...(d.fast||v));if(post&&came<POST)d.hit=Math.min(d.hit,YARD); // a slow walk into a tree is no yard sale
    if(post&&came<HOLD)d.wrench.fill(0);
    const free=p.flung?0:letGo(p,d.wrench.map(k=>strain.wrench(k)));
    for(const i of [0,1])if(free>>(p.mono?0:i)&1){throwSki(p,i,d.x[FL+i],d.v[TL+i]);unclip(d,i);}
    if(d.hit>YARD&&!p.sale&&!p.keeps&&!p.flung){p.sale=true;const fast=d.fast||v;
      if(!p.board)for(const i of [0,1])if(!(p.lost>>i&1)&&p.din<(p.dinFit||p.din)*1.9){throwSki(p,i,d.x[FL+i],fast);unclip(d,i);}
      p.sold=yardSale(p,d.x[POINTS.indexOf('head')],fast,{poles:!p.board&&p.poles});}
    return true;
  }
  const quick=p.held||Math.hypot(p.move,p.gas)>.4?1.7:1;
  p.v=0;p.down=Math.min(p.down,.6);
  p.rise=Math.min(1,p.rise+dt*quick/(p.foot?1.7:UP[+p.board])*(p.rise<.32?1/p.far:1));
  if(p.rise>=.32)p.doll=null;
  // Standing again, the skis swing round to point where you will ride.
  if(p.rise>.78&&!p.foot)p.yaw+=wrap(p.turn-p.yaw)*(1-Math.exp(-9*dt));
  if(p.rise<1)return true;
  if(p.foot)p.turn=p.yaw;else{p.heading=Math.round((p.yaw-p.turn)/(2*pi))*2*pi;p.settleYaw=wrap(p.yaw-p.turn);p.yaw=p.heading+p.turn;}
  p.tumble=p.rise=p.down=p.v=0;p.sim=p.doll=null;p.going=false;return false;
}
// The ride state has moved to its final place for this step: carry the body along if the edge of the run held it back, then lay it out for drawing.
export function placed(p,course,by,to){
  const d=p.sim;if(!d||p.rise)return;
  const [s,x]=by, ds=p.s-s, dx=p.x-x+course.centre(p.s)-course.centre(s);
  if(Math.abs(ds)+Math.abs(dx)>1e-6)d.x.forEach((q,i)=>{q[0]+=dx;q[2]+=ds;if(dx*d.v[i][0]<0)d.v[i][0]*=-.2;if(ds*d.v[i][2]<0)d.v[i][2]*=-.2;});
  p.y=Math.max(to,(d.x[HL][1]+d.x[HR][1])/2-1);show(p,course);
  const push=p.held||Math.hypot(p.move,p.gas)>.4;
  // A body that keeps twitching, with a leg caught under it for example, is let up after eight seconds, once it is no longer sliding.
  if(p.tumble>.5&&(d.calm>(push?.45:.45+breath(p))||still(d)&&p.v<1))settle(p,course);
}
// Lying still for a breath, longer after a hard one. Any push or pop gets you up sooner.
const breath=p=>.1+.5*p.hurt, UP=[1.55,1.75];
/* How to get up from the way you ended up. On skis or a board they first have to come round across the hill below you, which is the only way to
   stand up without sliding off. With a ski gone you get up in your boots, whichever way you lie. */
function settle(p,course){
  const t=trunk(p.sim.x), bend=course.turned(p.s), flat=v=>Math.atan2(v[0],v[2])-bend, turned=(a,b)=>Math.abs(wrap(a-b));
  if(p.flung||!p.board&&p.lost&3){ // one ski is no use to walk on, so the other comes off too
    if(!p.flung)for(const i of [0,1])if(!(p.lost>>i&1))throwSki(p,i,p.sim.x[FL+i],[0,0,0]);
    const back=t.front[1]>-.25;p.fallSide=back?1:-1;p.yaw=p.yaw+wrap(flat(back?t.up.map(n=>-n):t.up)-p.yaw);
    p.foot=true;p.haul=p.jog=p.run=p.crawling=false;p.prone=0;p.surface='foot';p.kit={s:p.s,x:p.x,turn:clamp(p.turn,-1.3,1.3),heading:0};p.rate=p.edge=p.brake=p.press=0;p.far=1;p.flung=0;
  }else{
    if(p.board)p.fallSide=t.front[1]>0?1:-1;else{const f=flat(t.front)-p.turn;p.fallSide=Math.sin(f)>=0?1:-1;}
    const yaw=p.turn+(p.board?(p.fallSide>0?0:pi)-frontOf(p):p.fallSide*1.42), lies=flat(p.board?t.up.map(n=>-n*p.fallSide):t.front);
    p.far=1+turned(lies,p.board?p.turn+(p.fallSide>0?0:pi):yaw)/pi*.9;p.yaw+=wrap(yaw-p.yaw);
  }
  p.rise=1e-4;p.v=0;
}

/* ---------- sitting, crawling, hopping ---------- */
export function sit(p){
  if(p.sled>0||p.tumble||p.fix||p.hop||p.pipe)return;
  if(!p.foot&&!(p.surface==='snow'&&p.v<1.2)||p.foot&&p.seat>0&&p.seat<1)return; // one thing at a time: up goes another way than down
  p.crawling=false;p.seated=!p.seated;if(p.seated){p.v=0;p.going=false;p.windup=null;p.seatAt=p.yaw;}
}
export function crawl(p){if(p.sled>0||!p.foot||p.fix||p.hop||p.haul||p.seat>0)return;p.seated=false;p.crawling=!p.crawling;p.jog=p.run=false;}
const DIP=.13, LEAP=2.5, FLY=2*LEAP/9.81, SOFT=.28;
export function hop(p){if(p.sled>0||!p.foot||p.fix||p.hop||p.seat>.05||p.prone>.05||leap(p))return;p.hop=1e-4;}
// How high a hop has you, and how far the knees are bent for it.
export function hopping(p){const t=p.hop-DIP;return !p.hop?[0,0]:t<0?[0,Math.sin(pi/2*p.hop/DIP)]:t<FLY?[LEAP*t-4.905*t*t,mix(1,.35,clamp(t*9))*(1-.6*clamp(t*6))+.4*Math.sin(pi*t/FLY)]:[0,Math.sin(pi*clamp((t-FLY)/SOFT))*.8];}
// Steering stands you up from sitting. Everything here only moves the body, never the ride.
export function posture(p,dt){
  if(p.seated&&!p.fix&&Math.hypot(p.move,p.gas)>.5&&p.seat>=1)p.seated=false;
  const to=+(p.seated),d=dt/(p.foot&&!p.seated?1.9:1.15);p.seat=clamp(p.seat+Math.max(-d,Math.min(d,to-p.seat)));
  const c=+(p.crawling&&p.foot);p.prone=clamp(p.prone+Math.max(-dt/.75,Math.min(dt/.75,c-p.prone)));
  if(p.hop&&(p.hop+=dt)>DIP+FLY+SOFT)p.hop=0;
  if(!p.foot&&p.seat>0){ // on skis or a board you sit down with them across the hill
    const across=p.turn+(p.board?-frontOf(p):1.42);p.fallSide=1;
    p.yaw+=wrap((p.seated?across:p.heading+p.turn)-p.yaw)*(1-Math.exp(-(p.seated?4:6)*dt));
    if(p.seat>0&&!p.seated&&p.seat<=d*1.01){p.heading=Math.round((p.yaw-p.turn)/pi)*pi;p.settleYaw=wrap(p.yaw-p.turn-p.heading);p.yaw=p.heading+p.turn;p.seat=0;}
    p.v=0;return true;
  }
  return false;
}

/* ---------- noticing what is in the way ---------- */
/* Ten times a second the rider takes in what is near: trees, towers, rails and people (`p.others`, from world.js). The nearest one coming up
   gets a look, and one about to brush past gets an arm up and the body leant away from it. Straight ahead, both arms come up. */
export function notice(p,course,dt,way){
  p.seen-=dt;
  if(p.seen<=0){
    p.seen=.1;let look=0, near=1e9, arm=0, side=0;
    const c=Math.cos(way), n=Math.sin(way), v=Math.max(p.v,p.foot?1:0), far=clamp(v*1.5,3,20);
    const see=(s,x,r,low=false)=>{
      const a=s-p.s, b=x-p.x, u=a*c+b*n, w=b*c-a*n;if(u<-.6||u>far||Math.abs(w)>r+2.4)return;
      if(u>1&&u<near){near=u;look=clamp(Math.atan2(w,u),-.75,.75);}
      if(low)return; // a rail is something to look at and ride, not to fend off
      const gap=Math.abs(w)-r, soon=clamp(1.25-Math.max(0,u-.3)/Math.max(1.2,v*.55)), k=soon*clamp(1.35-gap);
      if(k>arm){arm=k;side=clamp(w/(r+.25),-1,1);}
    };
    if(v>.8&&p.surface!=='air'&&!p.rail){
      if(course.around)for(const o of course.around(p.s,p.x,far))see(o.s,o.x,o.r);
      for(const f of course.jibsAt?.(p.s,p.x)||course.rails){ // in free roam a rail points its own way
        const k=f.c??1, m=f.n||0, at=(p.s-f.s)*k+(p.x-f.x)*m, d=clamp(at,f.on,f.off);if(at<f.off&&f.on-at<far){const y=f.side?.(d)||0;see(f.s+d*k-y*m,f.x+d*m+y*k,f.w/2,true);}
      }
      for(const o of p.others||[])if(o!==p)see(o.s,o.x,.3);
    }
    if(p.foot&&p.haul&&p.v>.5&&p.grade>.1&&!arm&&p.sway%23<4.2)look=-1.3*sideOf(p.gripB||p.grip||0); // walking back up you look back down the line you just rode, away from what you carry
    p.toGlance=look;p.toGuard=arm*clamp((v-.6)/2);if(arm)p.toSide=side;
  }
  p.glance=follow(p.glance,p.toGlance,5,dt);p.guard=follow(p.guard,p.toGuard,p.toGuard>p.guard?11:4,dt);p.guardSide=follow(p.guardSide,p.toSide,10,dt);
}

/* ---------- the poses ---------- */
const foot=(x,y,z,pitch=0,yaw=0,roll=0)=>[x,y,z,pitch,yaw,roll];
const key=(hip,lean,hands,feet,o={})=>({hip,lean,hands,feet,twist:0,tilt:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0,...o});
const pair=(x,...f)=>[foot(x,...f),foot(-x,...f)];
const both=(x,y,z)=>[[x,y,z],[-x,y,z]];
// On skis, lying on or sitting beside the left hip. The other side is the mirror image.
const SKI={
  flat:key([0,.47,-.02],.32,[[.17,.86,.16],[-.14,.5,.24]],[foot(.05,.06,.1,-.12,.1,.05),foot(-.13,.03,-.07,.1,-.12,.1)],{roll:-1.42,sink:-.39,tilt:.12,nod:.15}),
  seat:key([.27,.1,-.04],.18,[[.45,.03,-.02],[.02,.24,.2]],[foot(.06,.02,.05,0,0,-.42),foot(-.05,0,-.02,0,0,-.42)],{tilt:-.3,look:-.35}),
  push:key([.17,.25,.03],.85,[[.4,.03,.2],[.22,.05,.34]],[foot(.07,.015,.02,0,0,-.3),foot(-.05,0,0,0,0,-.3)],{tilt:-.35,twist:.35,look:-.2}),
  squat:key([.02,.26,-.1],.95,[[.22,.28,.3],[-.17,.3,.3]],[foot(.07,0,.02),foot(-.07,0,-.02)],{nod:-.1})
};
const mirror=k=>({...k,hip:[-k.hip[0],k.hip[1],k.hip[2]],hands:[k.hands[1],k.hands[0]].map(([x,y,z])=>[-x,y,z]),feet:[k.feet[1],k.feet[0]].map(([x,y,z,a,b,c])=>[-x,y,z,a,-b,-c]),twist:-k.twist,tilt:-k.tilt,look:-k.look,roll:-k.roll});
const LEFT=SKI, RIGHT=Object.fromEntries(Object.entries(SKI).map(([k,v])=>[k,mirror(v)]));
// Strapped to a board you end up on your back or bottom above it, or on your knees and hands.
const HEEL={
  flat:key([0,.47,-.03],-.05,[[.3,.72,-.1],[-.33,.62,.02]],pair(0,.08,.12,-.1),{lay:-1.38,sink:-.4,nod:.3}),
  seat:key([0,.085,-.36],.42,[[.17,.27,-.1],[-.2,.03,-.5]],pair(0,.035,.04,-.38),{knee:1}),
  push:key([0,.15,-.25],.8,[[.1,.2,.12],[-.2,.03,-.4]],pair(0,.012,.02,-.14),{knee:.6}),
  squat:key([0,.24,-.11],.95,[[.24,.25,.2],[-.24,.27,.14]],pair(0,0,0))
};
const TOE={
  flat:key([0,.47,.02],-.08,[[.24,.98,.14],[-.27,.94,.16]],pair(0,.06,-.1,.25),{lay:1.42,sink:-.4,nod:-.35}),
  seat:key([0,.27,.08],1.05,[[.2,.03,.5],[-.19,.03,.46]],pair(0,.085,-.2,.75),{nod:-.3}),
  push:key([0,.36,.02],1.25,[[.19,.03,.4],[-.19,.03,.36]],pair(0,.02,-.05,.22)),
  squat:HEEL.squat
};
// In boots.
const BOOTS={
  flat:key([0,.47,-.03],-.05,[[.3,.72,-.1],[-.33,.62,.02]],[foot(.09,.05,.1,-.1,.15),foot(-.1,.05,.06,-.1,-.15)],{lay:-1.38,sink:-.42,nod:.3}),
  belly:key([0,.47,.02],-.08,[[.24,.98,.14],[-.27,.94,.16]],[foot(.08,.05,-.1,.5),foot(-.08,.05,-.13,.5)],{lay:1.42,sink:-.42,nod:-.35}),
  knees:key([0,.285,-.02],1.28,[[.12,.02,.44],[-.12,.02,.44]],[foot(.075,.1,-.26,1.2),foot(-.075,.1,-.26,1.2)],{nod:-.45}),
  seat:key([0,.075,-.24],-.05,[[.16,.26,.09],[-.2,.02,-.46]],[foot(.1,0,.17,0,.18),foot(-.11,0,.12,0,-.22)],{look:.15,nod:.1,knee:1}),
  push:key([0,.15,-.2],.35,[[.17,.24,.16],[-.3,.02,-.34]],[foot(.1,0,.12,0,.2),foot(-.11,0,.05,0,-.2)],{knee:.6}),
  squat:key([0,.25,-.11],.6,[[.17,.27,.2],[-.17,.27,.2]],[foot(.095,0,.06,0,.2),foot(-.095,0,0,0,-.2)]),
  // Getting up in boots: a hand behind you, one leg folded under, up onto that knee, then a push off the other one.
  tuck:key([-.02,.115,-.2],.3,[[.15,.26,.1],[-.23,.02,-.3]],[foot(.1,0,.15,0,.15),foot(-.03,.03,-.02,.4,-.5)],{tilt:-.1,twist:-.15,knee:.5,splay:[0,1]}),
  kneel:key([-.01,.275,-.05],.42,[[.115,.31,.13],[-.14,.27,.09]],[foot(.075,0,.15,0,.1),foot(-.075,.085,-.27,1.15)],{nod:.05}),
  lunge:key([.01,.385,.0],.72,[[.115,.325,.16],[-.125,.31,.12]],[foot(.075,0,.12,0,.1),foot(-.075,.035,-.17,.65)],{nod:-.15})
};
export const blend=(a,b,k)=>{
  if(k<=0)return a;if(k>=1)return b;const n=(x,y)=>mix(x,y,k), v=(x,y)=>x.map((q,i)=>mix(q,y[i],k)), out={};
  for(const i of ['lean','twist','tilt','look','nod','cock','lay','roll','sink','knee','swing'])out[i]=n(a[i]||0,b[i]||0);
  for(const i of ['fold','palm'])if(a[i]||b[i])out[i]=v(a[i]||[0,0],b[i]||[0,0]);
  if(a.splay||b.splay)out.splay=[0,1].map(i=>n(a.splay?.[i]||0,b.splay?.[i]||0));
  out.hip=v(a.hip,b.hip);out.hands=a.hands.map((h,i)=>v(h,b.hands[i]));out.feet=a.feet.map((f,i)=>v(f,b.feet[i]));return out;
};
// From standing (0) down to sitting (1), through a squat and a hand on the snow. Up is the same way back.
function down(set,k){return k<.4?{...set.squat,w:ease(k/.4)}:{...(k<.7?blend(set.squat,set.push,ease((k-.4)/.3)):blend(set.push,set.seat,ease((k-.7)/.3))),w:1};}
function up(k){const q=1-k, [a,b,u]=q<.27?[BOOTS.seat,BOOTS.tuck,q/.27]:q<.52?[BOOTS.tuck,BOOTS.kneel,(q-.27)/.25]:[BOOTS.kneel,BOOTS.lunge,(q-.52)/.22];return {...blend(a,b,ease(u)),w:1-ease((q-.7)/.3)};}
const shift=(k,y)=>({...k,hip:[k.hip[0],k.hip[1]+y,k.hip[2]]});

// How far over a fall has you right now, 0 upright and pi upside down, for the view from your own eyes.
export const over=p=>p.tumble>0&&p.doll?Math.acos(clamp(trunk(read(p.doll)).up[1],-1,1))*(1-ease(p.rise/.32)):0;
/* The whole pose for falling, sitting, crawling or stepping in, or null when the rider is just riding or walking.
   `w` is how much of it you see, and `limp` how much of the body physics still has: rider.js draws that part from `p.doll`. */
export function bodyOf(p){
  if(p.perch)return p.perch; // sitting on a lift (rideup.js)
  const board=p.board&&!p.foot&&!p.flung;
  if(p.tumble>0){
    const k=p.rise/.32;
    if(p.foot&&p.fallSide<0)return {...(k<1?blend(BOOTS.belly,BOOTS.knees,ease(k)):blend(BOOTS.knees,BOOTS.squat,ease((p.rise-.32)/.34))),w:k<1?1:ease((1-p.rise)/.34),limp:1-ease(k)};
    const set=p.foot?BOOTS:board?p.fallSide>0?HEEL:TOE:p.fallSide>0?LEFT:RIGHT;
    // Limp while physics has you, then each part finds its place as you push yourself up.
    return p.rise>.32?{...(p.foot?up:k=>down(set,k))(1-(p.rise-.32)/.68),limp:0}:{...blend(set.flat,set.seat,ease(k)),w:1,limp:p.doll?1-ease(k):0};
  }
  if(p.fix?.what==='bindings'&&p.board&&!p.clicks){ // strapping in, or out: sit down, front foot, back foot, up again
    const u=p.fix.t/p.fix.time, k=Math.max(p.seat,ease(Math.min(u/.26,(1-u)/.26))), front=p.goofy?1:0, side=ease((u-.44)/.12), work=ease(Math.min((u-.2)/.08,(.8-u)/.08))*k;
    const set={...down(BOOTS,k),feet:down(HEEL,k).feet}, at=mix(front?-1:1,front?1:-1,p.foot?side:1-side)*.14, tug=.018*Math.sin(p.fix.t*16);
    const hands=set.hands.map((h,i)=>h.map((v,n)=>mix(mix(v,[i?-.07:.07,.22,.02][n],k),[at+(i?-.045:.045),.17+tug*(i?1:-1),.07][n],work)));
    // Out of the straps the boots still stand apart, one on each binding.
    return {...set,feet:p.foot?[foot(.14,.035*set.w,.04,-.3*set.w,.18),foot(-.14,.035*set.w,.04,-.3*set.w,-.18)]:set.feet,hands,lean:set.lean+.3*work,look:at*2*work,splay:[.45*work,.45*work],hold:.3*work}; // knees out to the sides, both hands on the straps between them
  }
  if(p.prone>0){
    const a=Math.sin(p.stride)*clamp(p.v/.5), up=Math.cos(p.stride)*clamp(p.v/.5), k=ease(p.prone);
    const knees=key([.012*a,.285,-.02],1.28,[[.12,.02+.05*Math.max(0,up),.44+.1*a],[-.12,.02+.05*Math.max(0,-up),.44-.1*a]],
      [foot(.075,.1+.012*Math.max(0,-up),-.26-.075*a,1.2),foot(-.075,.1+.012*Math.max(0,up),-.26+.075*a,1.2)],{twist:.1*a,tilt:.05*up,nod:-.45,look:.12*a});
    return {...(k<.5?BOOTS.squat:blend(BOOTS.squat,knees,ease(k*2-1))),w:clamp(k*2)};
  }
  if(p.foot&&p.hangK>0){const c=chair(p);if(c)return c;} // in a chair at the base (lounge.js)
  if(p.seat>0){const s=p.foot&&!p.seated?up(p.seat):down(board?HEEL:p.foot?BOOTS:LEFT,p.seat), b=.004*Math.sin(p.sway);return {...shift(s,b),look:s.look+.3*Math.sin(p.sway*.21)*p.seat};}
  return null;
}
