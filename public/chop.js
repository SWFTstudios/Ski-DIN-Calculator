/* Riding somewhere steep and tight. Three things a body does there, on skis and on a board:
   - chop turns: short hard turns straight down the line. The edges bite and the legs fold, the pole goes in below you, you spring up off the
     snow and the feet whip round to the other side under a chest that never stops facing down the hill;
   - squeezing: between rock or trees the hands and poles come in and the feet close up;
   - a drop into deep snow: you go in to the hips, fold over it, and push back up out of the hole as you ride on.
   Nothing here turns the rider or the camera. You ask for chop turns by holding the stick a little back on steep ground, and steer as always. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), pi=Math.PI, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
/* chop: how much of the riding is chop turns, 0 to 1. chopT counts turns: the whole part says which side (even is left), the rest how far
   through it. steep: how steep the ground has been for the last second or so. squeeze: how tight it is, tightSide: which side is closer
   (+ left). gap: metres of room from side to side. plunge: how deep a landing went in, 0 to 1. */
export const TIGHT={chop:0,chopT:0,chopUp:0,steep:0,squeeze:0,tightSide:0,gap:9,tightIn:0,toGap:9,toTight:0,toTightSide:0,plunge:0};
export const STEEP=Math.tan(28*pi/180); // from here a speed check becomes a chop turn
const FULL=.8, FAST=13;                 // how far round the feet go, as a share of a full hockey stop, and the speed above which nobody hops, m/s
const HALF=.95;                         // half a ski and a hand's width
const TURN=(p,v)=>(p.board?1.08:.94)+.16*p.soft-.012*clamp(v,0,12); // seconds one turn takes
// Where in one turn everything happens, as shares of it.
const LEAVE=.46, LAND=.86;
export function beat(t){
  const n=Math.floor(t), u=t-n, side=((n%2)+2)%2?-1:1, late=(u+.14)%1;
  return {side,u,
    round:side*(1-2*ease((u-LEAVE+.04)/(LAND-LEAVE))),            // 1 the feet point left, -1 right
    up:u>LEAVE&&u<LAND?Math.sin(pi*(u-LEAVE)/(LAND-LEAVE)):0,     // off the snow
    set:late<.58?Math.sin(pi*late/.58)**.8:0,                     // edges in, legs folded
    push:Math.sin(pi*clamp((u-.3)/.3)),                           // springing up out of it
    plant:Math.sin(pi*clamp((u-.12)/.56))};                       // the pole below you, in the snow as you leave it
}
// Is there room to swing them round? The feet only turn as far as the walls let a ski's ends go.
const fits=p=>Math.asin(clamp((p.gap/2-.12)/HALF))/1.4;
export const choppy=(p,pull,course)=>!!course&&pull>.2&&pull<=.84&&p.steep>STEEP*(p.chop>.3?.86:1)&&p.v>.8&&p.v<FAST*(p.chop>.3?1.2:1)&&!p.pipe&&Math.abs(p.move)<.8&&Math.abs(p.turn)<1.05;
/* Once every step on the snow. `on` is whether chop turns are being asked for. Gives the slash and the brake they make, or nothing. */
export function chopping(p,on,pull,dt){
  if(on&&p.chop<.02){p.chopT=(p.move||p.turn||-p.slashSide)>0?0:1;}
  p.chop=follow(p.chop,on?1:0,on?9:6,dt);
  if(!on&&p.chop<.01){p.chop=p.chopUp=0;return null;}
  const was=beat(p.chopT);
  // Let go and the turn you are in still finishes, with the feet coming back under you.
  p.chopT+=dt/TURN(p,p.v);
  const b=beat(p.chopT), big=(.72+.5*(pull-.2))*FULL, k=Math.min(big,fits(p));
  p.chopUp=b.up*p.chop*(.13+.05*clamp(p.steep-STEEP,0,.5))*(1-.35*p.soft);
  if(was.u<LAND&&b.u>=LAND)p.touchForce=Math.max(.2,p.touchForce*Math.exp(-p.touchAge*4)),p.touchAge=0;
  p.slashSide=b.side;
  return {slash:b.round*k*p.chop,brake:p.chop*(.3+.7*k/big)*clamp(.3+.35*pull+.75*b.set-b.up)};
}
/* How close the rock and the trees are on each side of the line you are on, a little behind you to a moment ahead. */
export function tighten(p,course,way,dt){
  p.tightIn-=dt;
  if(p.tightIn<=0){
    p.tightIn=.06;let l=4.5, r=4.5;
    if(course.around&&!p.foot){
      const c=Math.cos(way), n=Math.sin(way), far=clamp(p.v*.35,.9,4);
      for(const o of course.around(p.s,p.x,Math.max(far,5.5))){
        const a=o.s-p.s, b=o.x-p.x, u=a*c+b*n, w=b*c-a*n;if(u<-.9||u>far)continue;
        const gap=Math.max(.05,Math.abs(w)-o.r);if(w>0)l=Math.min(l,gap);else r=Math.min(r,gap);
      }
    }
    p.toGap=l+r;p.toTight=clamp((3.4-l-r)/2)*clamp((2.4-Math.max(l,r))/.8);p.toTightSide=clamp((r-l)/(l+r)*2,-1,1);
  }
  p.gap=follow(p.gap,p.toGap,p.toGap<p.gap?14:5,dt);p.squeeze=follow(p.squeeze,p.toTight,p.toTight>p.squeeze?10:4,dt);p.tightSide=follow(p.tightSide,p.toTightSide,8,dt);
}
// Touching down in deep snow at `hit` m/s into it: how far in you go.
export function plunged(p,deep,hit){const k=deep*clamp((hit-1.2)/4.5);if(k>p.plunge)p.plunge=k;}
export function surfacing(p,dt){p.plunge=p.plunge<.004?0:p.plunge*Math.exp(-dt*1.9);}
export function calm(p,dt){if(p.chop||p.chopUp){p.chop=follow(p.chop,0,10,dt);p.chopUp*=Math.exp(-dt*12);if(p.chop<.01)p.chop=p.chopUp=0;}}

/* What the body does with it. `stop` is how far the feet are turned, `side` is 1 riding with the left foot in front (-1 goofy). */
export function tightBody(p,pose,board,side,sticks){
  const k=p.chop, q=p.squeeze, d=p.plunge;
  if(k>.001){
    pose.nod=(pose.nod||0)+.3*k;
    const b=beat(p.chopT), down=-b.side; // the hand below you is the one the feet point away from
    pose.crouch+=k*(.12*b.set-.24*b.push+.16*b.up);
    pose.arms+=k*(.08+.16*b.up);
    pose.lean+=k*(.02+.05*b.set-.1*b.push);
    if(board){
      // The front foot is the hinge and the back one kicks round. On the toes the knees press into the hill, on the heels you sit.
      const heel=b.round*side; // + sitting on the heels, - on the toes
      pose.drive=(pose.drive||0)+k*b.set*Math.max(0,-heel)*.8;pose.sit=(pose.sit||0)+k*b.set*Math.max(0,heel)*.8;
      if(heel<0)pose.twist-=.75*k*chopAngle(p); // backside to the valley, the front shoulder opens so you can still see down it
      pose.throw=(pose.throw||0)-k*.5*b.push*b.side;
      pose.pitch[0]-=k*.16*b.up;
    }else{
      const i=down>0?0:1;
      if(sticks)pose.plant[i]=Math.max(pose.plant[i],k*b.plant);
      // Heels come up under you as the feet go round, and the uphill boot stays ahead of the other.
      for(const j of [0,1]){pose.lift[j]+=k*.05*b.up*(j===i?.7:1.3);pose.pitch[j]+=k*.2*b.up;}
      pose.ready=Math.max(pose.ready||0,k*(sticks?.85:.3));pose.wide+=k*.12;pose.flare=(pose.flare||0)*(1-.7*k);
    }
  }
  if(q>.001){
    // Make yourself narrow: elbows in, hands up in front, boots together, a little lower, off the side that is closer.
    pose.arms*=1-.75*q;pose.flare=(pose.flare||0)*(1-q);pose.wide-=.5*q*(1-.5*k);pose.crouch+=.09*q;pose.lean+=.12*q;
    pose.hang*=1-q;if(sticks)pose.ready=Math.max(pose.ready||0,.7*q);else if(!board)pose.loose=Math.max(pose.loose||0,.5*q);
    pose.tilt+=.12*q*p.tightSide*(board?0:1);pose.spread=(pose.spread||0)*(1-.6*q);
  }
  if(d>.001){
    // In to the hips: sat back with the tips coming up, the chest tall and the hands high and out of it, then the legs push you back out.
    const age=p.touchAge, in_=d*ease(age/.16)*Math.exp(-age*1.1), rise=d*ease((age-.25)/.35)*(1-ease((age-.7)/.6));
    pose.crouch+=.1*in_-.3*rise;pose.lean-=.2*in_+.16*rise;pose.arms+=.75*in_+.25*rise;pose.hang*=1-in_;pose.wide-=.2*d;pose.spread=Math.max(pose.spread||0,.8*in_);
    if(!board){pose.footZ[0]+=.05*d;pose.footZ[1]-=.05*d;for(const j of [0,1])pose.pitch[j]-=.16*in_;}else pose.pitch[0]-=.1*in_;
  }
}
/* Which way round a board goes in a chop turn: heels, then toes, always with the nose coming through the bottom of the hill. */
export const chopAngle=p=>p.slash*1.3;
