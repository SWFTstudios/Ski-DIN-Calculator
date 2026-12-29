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
/* The timing comes from footage of real riders, measured frame by frame (docs/backcountry-lines.md). Skis: about a second and a half a turn on
   open steep snow and nearer one between rock, a third of a second in the air, half a second to come round. Boards: a bit over a second, and
   they don't leave the snow. They skid, and the arm goes before the board does. */
const TURN=(p,v)=>(p.board?1.1:1.36)+.12*(p.firm??p.soft)-.012*clamp(v,0,12)-(p.board?.1:.28)*p.squeeze; // seconds one turn takes
// Where in one turn everything happens, as shares of it.
const LEAVE=.5, LAND=.74, SKI=[.44,.8], BOARD=[.4,.84], hump=(u,a,b)=>Math.sin(pi*clamp((u-a)/(b-a)));
export const landings=t=>Math.floor(t+1-LAND); // how many turns have come down
export function beat(t,board=false){
  const n=Math.floor(t), u=t-n, side=((n%2)+2)%2?-1:1, q=(u-LAND+1)%1, w=board?BOARD:SKI;
  return {side,u,
    round:side*(1-2*ease((u-w[0])/(w[1]-w[0]))),                  // 1 the feet point left, -1 right
    up:!board&&u>LEAVE&&u<LAND?hump(u,LEAVE,LAND):0,              // off the snow
    set:ease(q/.2)*(1-ease((q-.6)/.2)),                           // knees and hips fold as it lands, and stay down until the next push
    push:hump(u,.34,.64),                                         // springing up out of it
    plant:hump(u,.14,.62),                                        // the pole below you is in the snow a quarter second before the skis move
    fan:hump(u,.42,.62),                                          // the tails come apart first, one ski a moment before the other
    open:hump(u<.3?u+1:u,.5,1.12),                                // arms go out wide in the air and stay out through the landing
    whip:hump(u,.02,.46)};                                        // a boarder's back arm, up and over before the board comes round
}
// Is there room to swing them round? The feet only turn as far as the walls let a ski's ends go.
const fits=p=>Math.asin(clamp((p.gap/2-.12)/HALF))/1.4;
export const choppy=(p,pull,course)=>!!course&&pull>.2&&pull<=.84&&p.steep>STEEP*(p.chop>.3?.86:1)&&p.v>.8&&p.v<FAST*(p.chop>.3?1.2:1)&&!p.pipe&&Math.abs(p.move)<.8&&Math.abs(p.turn)<1.05;
/* Once every step on the snow. `on` is whether chop turns are being asked for. Gives the slash and the brake they make, or nothing. */
export function chopping(p,on,pull,dt){
  if(on&&p.chop<.02){p.chopT=(p.move||p.turn||-p.slashSide)>0?0:1;}
  p.chop=follow(p.chop,on?1:0,on?9:6,dt);
  if(!on&&p.chop<.01){p.chop=p.chopUp=0;return null;}
  const was=landings(p.chopT);
  // Let go and the turn you are in still finishes, with the feet coming back under you.
  p.chopT+=dt/TURN(p,p.v);
  const b=beat(p.chopT,p.board), big=(.72+.5*(pull-.2))*FULL, k=Math.min(big,fits(p));
  p.chopUp=b.up*p.chop*(.13+.05*clamp(p.steep-STEEP,0,.5))*(1-.35*p.soft);
  if(landings(p.chopT)>was)p.touchForce=Math.max(.2,p.touchForce*Math.exp(-p.touchAge*4)),p.touchAge=0;
  p.slashSide=b.side;
  return {slash:b.round*k*p.chop,brake:p.chop*(.3+.7*k/big)*clamp((p.board?.27:.22)+.35*pull+.4*b.set-b.up-(p.board?.5*b.push:0))};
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
    const b=beat(p.chopT,board), down=-b.side; // the hand below you is the one the feet point away from
    pose.crouch+=k*(.2*b.set-(board?.16:.26)*b.push+.12*b.up);
    pose.arms+=k*(.08+(board?.1:.34)*b.open);
    pose.lean+=k*(board?.05+.05*b.set:-.02+.1*b.set-.1*b.push);
    if(board){
      // The front foot is the hinge and the back one kicks round. On the toes the knees press into the hill, on the heels you sit.
      const heel=b.round*side; // + sitting on the heels, - on the toes
      pose.drive=(pose.drive||0)+k*b.set*Math.max(0,-heel)*.8;pose.sit=(pose.sit||0)+k*b.set*Math.max(0,heel)*.8;
      if(heel<0){pose.twist-=.5*k*chopAngle(p);pose.arms+=.3*k*-heel;} // backside to the valley, the front shoulder opens so you can still see down it
      // The back arm goes up over the shoulder and comes down across you, and the chest and then the board follow it. Steeper, higher.
      const back=side>0?1:0, high=k*(.4+.55*clamp((p.steep-.54)*4))*(1-.6*q);
      pose.whip=[0,0];pose.whip[back]=high*b.whip;pose.twist-=.22*high*hump(b.u,.22,.62)*b.side;
    }else{
      const i=down>0?0:1;
      if(sticks)pose.plant[i]=Math.max(pose.plant[i],k*b.plant);
      // Heels come up under you as the feet go round, and the uphill boot stays ahead of the other.
      for(const j of [0,1]){pose.lift[j]+=k*.08*(j===i?b.up:hump(b.u,LEAVE-.07,LAND));pose.pitch[j]+=k*(.3*b.fan+.12*b.up-.17*p.soft*(1-b.fan)*(1-b.up));pose.footZ[j]+=(j?-1:1)*.035*b.round*k;}
      pose.wedge=(pose.wedge||0)+.13*k*b.fan;
      pose.ready=Math.max(pose.ready||0,k*(sticks?.85:.3)*(1-.9*b.open));pose.wide+=k*.42*(1-.7*q);pose.flare=(pose.flare||0)*(1-.7*k);
    }
  }
  if(q>.001){
    // Make yourself narrow: elbows in, hands up in front, boots together, a little lower, off the side that is closer.
    pose.arms*=1-.75*q;pose.flare=(pose.flare||0)*(1-q);pose.wide-=.5*q*(1-.5*k);pose.crouch+=.09*q;pose.lean+=.12*q;
    pose.hang*=1-q;if(sticks)pose.ready=Math.max(pose.ready||0,.7*q);else if(!board)pose.loose=Math.max(pose.loose||0,.5*q);
    pose.tilt+=.12*q*p.tightSide*(board?0:1);pose.spread=(pose.spread||0)*(1-.6*q);
  }
  if(d>.001){
    // In to the hips on long legs, which give; the chest folds down over them with the arms out ahead and a hand near the snow, and it is a
    // good half second before you push back up out of the hole. Nobody lands these leaning back.
    const age=p.touchAge, in_=d*ease(age/.2)*(1-ease((age-.55)/.6)), rise=d*ease((age-.7)/.35)*(1-ease((age-1.15)/.6));
    pose.crouch-=.06*in_+.2*rise;pose.lean+=.08*in_-.08*rise;pose.nod=(pose.nod||0)-.25*in_;pose.arms+=.5*in_+.2*rise;pose.hang*=1-in_;pose.wide-=.1*d;pose.spread=Math.max(pose.spread||0,.8*in_);
    if(!board){pose.footZ[0]+=.05*d;pose.footZ[1]-=.05*d;}
  }
}
/* Which way round a board goes in a chop turn: heels, then toes, always with the nose coming through the bottom of the hill. */
export const chopAngle=p=>p.slash*1.3;
