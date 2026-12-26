/* Everything a rider does that isn't riding: falling, sliding to a stop and getting up, sitting in the snow, crawling, hopping, stepping
   into bindings, and noticing what is in the way. The ride itself is in freeride.js, which calls this.
   The state is plain numbers on the rider (`p.tumble`, `p.rise`, `p.seat`, `p.prone`, ...), so replays and friends get it by themselves.
   `bodyOf` turns those numbers into a whole pose. Its lengths are shares of the rider's height, in the body's own space: x is left, y is up
   from the snow, z is the way the chest faces. A foot is [x, y, z, pitch, yaw, roll]. */
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=a=>a-Math.round(a/(2*pi))*2*pi, follow=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
const frontOf=p=>p.board&&!p.foot?(p.goofy?1:-1)*pi/2:0;

export const MOVES={tumble:0,slideFor:0,slideV:0,hurt:0,rolls:0,fallSide:1,rise:0,seat:0,seated:false,prone:0,crawling:false,hop:0,wade:0,guard:0,guardSide:0,glance:0,seen:0,toGlance:0,toGuard:0,toSide:0};

/* ---------- falling and getting up ---------- */
const HARD=5; // m/s of trouble: below this you stumble and ride on, above it you go down
/* `v` is how fast you were going and `hit` how hard you met the ground, m/s. Gives false when it is only a stumble. */
export function fall(p,v,hit=0,side=0){
  if(p.foot||p.fix||p.wall||p.pipe)return false;
  const bad=v*.7+hit*.6;if(bad<HARD)return false;
  p.hurt=clamp((bad-HARD)/11);p.tumble=1e-4;p.rise=0;
  p.slideV=Math.max(.5,p.v);p.slideFor=clamp(p.slideV/3.6,.55,2.3);
  p.rolls=p.slideV>3.4&&p.hurt>.72?2:p.slideV>2.6&&p.hurt>.34?1:0;
  p.fallSide=Math.sign(side||p.downSide)||1;p.seated=false;p.seat=0;
  return true;
}
// Lying still for a breath, longer after a hard one. Any push or pop gets you up sooner.
const breath=p=>.3+.55*p.hurt, UP=[1.55,1.75];
// Where the skis or board end up: across the hill with you above them, which is the only way to stand up without sliding off.
function restYaw(p){return p.turn+(p.board?(p.fallSide>0?0:pi)-frontOf(p):p.fallSide*1.42);}
/* One step of a fall. The snow stops you, you turn so the skis are below you, then you get up. Gives true while it lasts. */
export function tumbling(p,course,dt){
  p.tumble+=dt;const u=clamp(p.tumble/p.slideFor);
  p.v=p.slideV*(1-u)**1.15;
  const to=wrap(restYaw(p)-p.yaw);
  if(!p.rise)p.yaw+=to*(1-Math.exp(-(u<1?2.6:7)*dt));
  p.down=u<1?.95:Math.min(p.down,.6);
  if(u>=1&&p.tumble>p.slideFor+breath(p)){
    const quick=p.held||Math.hypot(p.move,p.gas)>.4?1.7:1;
    p.rise=Math.min(1,p.rise+dt*quick/UP[+p.board]);
    // Standing again, the skis swing round to point where you will ride.
    if(p.rise>.78)p.yaw+=wrap(p.turn-p.yaw)*(1-Math.exp(-9*dt));
  }
  if(p.rise<1)return true;
  p.heading=Math.round((p.yaw-p.turn)/(2*pi))*2*pi;p.settleYaw=wrap(p.yaw-p.turn);p.yaw=p.heading+p.turn;
  p.tumble=p.rise=p.down=p.v=0;p.going=false;return false;
}

/* ---------- sitting, crawling, hopping ---------- */
export function sit(p){
  if(p.tumble||p.fix||p.hop||p.pipe)return;
  if(!p.foot&&!(p.surface==='snow'&&p.v<1.2))return;
  p.crawling=false;p.seated=!p.seated;if(p.seated){p.v=0;p.going=false;p.windup=null;p.seatAt=p.yaw;}
}
export function crawl(p){if(!p.foot||p.fix||p.hop||p.haul)return;p.seated=false;p.crawling=!p.crawling;p.jog=p.run=false;}
const DIP=.13, LEAP=2.5, FLY=2*LEAP/9.81, SOFT=.28;
export function hop(p){if(!p.foot||p.fix||p.hop||p.seat>.05||p.prone>.05)return;p.hop=1e-4;}
// How high a hop has you, and how far the knees are bent for it.
export function hopping(p){const t=p.hop-DIP;return !p.hop?[0,0]:t<0?[0,Math.sin(pi/2*p.hop/DIP)]:t<FLY?[LEAP*t-4.905*t*t,mix(1,.35,clamp(t*9))*(1-.6*clamp(t*6))+.4*Math.sin(pi*t/FLY)]:[0,Math.sin(pi*clamp((t-FLY)/SOFT))*.8];}
// Steering stands you up from sitting. Everything here only moves the body, never the ride.
export function posture(p,dt){
  if(p.seated&&!p.fix&&Math.hypot(p.move,p.gas)>.5&&p.seat>.95)p.seated=false;
  const to=+(p.seated),d=dt/1.15;p.seat=clamp(p.seat+Math.max(-d,Math.min(d,to-p.seat)));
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
        const k=f.c??1, m=f.n||0, at=(p.s-f.s)*k+(p.x-f.x)*m, d=clamp(at,f.on,f.off);if(at<f.off&&f.on-at<far)see(f.s+d*k,f.x+d*m,f.w/2,true);
      }
      for(const o of p.others||[])if(o!==p)see(o.s,o.x,.3);
    }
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
  ball:key([0,.42,-.05],.95,[[.24,.55,.28],[-.27,.7,.12]],[foot(.12,.22,.1,-.3,.22,.1),foot(-.13,.17,-.08,.25,-.25,-.12)],{sink:-.2,nod:.35}),
  seat:key([.27,.1,-.04],.18,[[.45,.03,-.02],[.02,.24,.2]],[foot(.06,.02,.05,0,0,-.42),foot(-.05,0,-.02,0,0,-.42)],{tilt:-.3,look:-.35}),
  push:key([.17,.25,.03],.85,[[.4,.03,.2],[.22,.05,.34]],[foot(.07,.015,.02,0,0,-.3),foot(-.05,0,0,0,0,-.3)],{tilt:-.35,twist:.35,look:-.2}),
  squat:key([.02,.26,-.1],.95,[[.22,.28,.3],[-.17,.3,.3]],[foot(.07,0,.02),foot(-.07,0,-.02)],{nod:-.1})
};
const mirror=k=>({...k,hip:[-k.hip[0],k.hip[1],k.hip[2]],hands:[k.hands[1],k.hands[0]].map(([x,y,z])=>[-x,y,z]),feet:[k.feet[1],k.feet[0]].map(([x,y,z,a,b,c])=>[-x,y,z,a,-b,-c]),twist:-k.twist,tilt:-k.tilt,look:-k.look,roll:-k.roll});
const LEFT=SKI, RIGHT=Object.fromEntries(Object.entries(SKI).map(([k,v])=>[k,mirror(v)]));
// Strapped to a board you end up on your back or bottom above it, or on your knees and hands.
const HEEL={
  flat:key([0,.47,-.03],-.05,[[.3,.72,-.1],[-.33,.62,.02]],pair(0,.08,.12,-.1),{lay:-1.38,sink:-.4,nod:.3}),
  ball:key([0,.42,-.08],1,[[.25,.6,.2],[-.28,.5,.25]],pair(0,.2,.08),{sink:-.2,nod:.3}),
  seat:key([0,.085,-.36],.42,[[.17,.27,-.1],[-.2,.03,-.5]],pair(0,.035,.04,-.38),{knee:1}),
  push:key([0,.15,-.25],.8,[[.1,.2,.12],[-.2,.03,-.4]],pair(0,.012,.02,-.14),{knee:.6}),
  squat:key([0,.24,-.11],.95,[[.24,.25,.2],[-.24,.27,.14]],pair(0,0,0))
};
const TOE={
  flat:key([0,.47,.02],-.08,[[.24,.98,.14],[-.27,.94,.16]],pair(0,.06,-.1,.25),{lay:1.42,sink:-.4,nod:-.35}),
  ball:HEEL.ball,
  seat:key([0,.27,.08],1.05,[[.2,.03,.5],[-.19,.03,.46]],pair(0,.085,-.2,.75),{nod:-.3}),
  push:key([0,.36,.02],1.25,[[.19,.03,.4],[-.19,.03,.36]],pair(0,.02,-.05,.22)),
  squat:HEEL.squat
};
// In boots.
const BOOTS={
  seat:key([0,.075,-.24],.22,[[.15,.27,.07],[-.21,.02,-.42]],[foot(.09,0,.13,0,.18),foot(-.1,0,.09,0,-.22)],{look:.15,knee:1}),
  push:key([0,.15,-.17],.75,[[.13,.26,.16],[-.2,.02,-.3]],[foot(.09,0,.08,0,.1),foot(-.1,0,-.02,0,-.1)],{knee:.6}),
  squat:key([0,.25,-.09],.95,[[.13,.28,.2],[-.13,.28,.2]],[foot(.08,0,.04),foot(-.08,0,-.04)])
};
const blend=(a,b,k)=>{
  if(k<=0)return a;if(k>=1)return b;const n=(x,y)=>mix(x,y,k), v=(x,y)=>x.map((q,i)=>mix(q,y[i],k)), out={};
  for(const i of ['lean','twist','tilt','look','nod','lay','roll','sink','knee'])out[i]=n(a[i],b[i]);
  out.hip=v(a.hip,b.hip);out.hands=a.hands.map((h,i)=>v(h,b.hands[i]));out.feet=a.feet.map((f,i)=>v(f,b.feet[i]));return out;
};
// From standing (0) down to sitting (1), through a squat and a hand on the snow. Up is the same way back.
function down(set,k){return k<.4?{...set.squat,w:ease(k/.4)}:{...(k<.7?blend(set.squat,set.push,ease((k-.4)/.3)):blend(set.push,set.seat,ease((k-.7)/.3))),w:1};}
const shift=(k,y)=>({...k,hip:[k.hip[0],k.hip[1]+y,k.hip[2]]});

const round=p=>p.rolls?ease(clamp(p.tumble/p.slideFor/.86)**.8):0;
// How far head over heels a fall has you right now, for the view from your own eyes.
export const over=p=>p.tumble>0&&!p.rise?round(p)*p.rolls*2*pi:0;
/* The whole pose for falling, sitting, crawling or stepping in, or null when the rider is just riding or walking.
   `w` is how much of it you see, `over` how far a tumble has gone round, head over heels. */
export function bodyOf(p){
  const board=p.board&&!p.foot;
  if(p.tumble>0){
    const set=board?p.fallSide>0?HEEL:TOE:p.fallSide>0?LEFT:RIGHT;
    if(p.rise>.32)return {...down(set,1-(p.rise-.32)/.68),over:0};
    if(p.rise>0)return {...blend(set.flat,set.seat,ease(p.rise/.32)),w:1,over:0};
    const u=clamp(p.tumble/p.slideFor), t=p.tumble, going=1-u;
    const curl=p.rolls?Math.sin(pi*clamp(u/.86))**.6:0;
    let k=blend(set.flat,set.ball,curl);
    // Nothing is held: arms and legs swing about for as long as you are moving, each on its own clock.
    const f=going*(.35+.65*p.hurt), wag=(rate,o)=>Math.sin(t*rate+o)*f;
    k={...k,lean:k.lean+.22*wag(9,1),twist:k.twist+.3*wag(7,2),look:k.look+.3*wag(6,0),
      hands:k.hands.map((h,i)=>[h[0]+.09*wag(11,i*2.1),h[1]+.12*wag(9.3,1+i*2.6),h[2]+.1*wag(8.1,i*1.7)]),
      feet:k.feet.map((q,i)=>board?[q[0],q[1]+.03*wag(8,0),q[2]+.05*wag(7,1),q[3]+.12*wag(8,2),q[4],q[5]]:[q[0],q[1]+.05*wag(8.4,i*2.4),q[2]+.08*wag(7.2,1+i*2.9),q[3]+.3*wag(8,i*2),q[4]+.2*wag(6.6,i*2.7),q[5]+.2*wag(7.7,i)])};
    // The bumps throw you clear of the snow for a moment while you roll.
    k.sink+=.09*Math.abs(Math.sin(over(p)))*going;
    return {...k,w:ease(t/.2),over:over(p)};
  }
  if(p.fix?.what==='bindings'&&p.board){ // strapping in, or out: sit down, front foot, back foot, up again
    const u=p.fix.t/p.fix.time, k=Math.max(p.seat,ease(Math.min(u/.26,(1-u)/.26))), front=p.goofy?1:0, side=ease((u-.44)/.12), work=ease(Math.min((u-.2)/.08,(.8-u)/.08))*k;
    const set=down(HEEL,k), at=mix(front?-1:1,front?1:-1,p.foot?side:1-side)*.14, tug=.018*Math.sin(p.fix.t*16);
    const hands=set.hands.map((h,i)=>h.map((v,n)=>mix(v,[at+(i?-.045:.045),.14+tug*(i?1:-1),.015][n],work)));
    // Out of the straps the boots still stand apart, one on each binding.
    return {...set,feet:p.foot?[foot(.14,.035*set.w,.04,-.3*set.w,.18),foot(-.14,.035*set.w,.04,-.3*set.w,-.18)]:set.feet,hands,lean:set.lean+.32*work,look:at*2*work,over:0};
  }
  if(p.prone>0){
    const a=Math.sin(p.stride)*clamp(p.v/.5), up=Math.cos(p.stride)*clamp(p.v/.5), k=ease(p.prone);
    const knees=key([.012*a,.285,-.02],1.28,[[.12,.02+.05*Math.max(0,up),.44+.1*a],[-.12,.02+.05*Math.max(0,-up),.44-.1*a]],
      [foot(.075,.1+.012*Math.max(0,-up),-.26-.075*a,1.2),foot(-.075,.1+.012*Math.max(0,up),-.26+.075*a,1.2)],{twist:.1*a,tilt:.05*up,nod:-.45,look:.12*a});
    return {...(k<.5?BOOTS.squat:blend(BOOTS.squat,knees,ease(k*2-1))),w:clamp(k*2),over:0};
  }
  if(p.seat>0){const s=down(board?HEEL:p.foot?BOOTS:LEFT,p.seat), b=.004*Math.sin(p.sway);return {...shift(s,b),look:s.look+.3*Math.sin(p.sway*.21)*p.seat,over:0};}
  return null;
}
