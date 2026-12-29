/* What you ride on, and what it makes your body do. Sources, and which numbers are chosen here: docs/snow-and-surfaces.md.
     powder   you float. Feet close and evenly loaded, hips a touch behind the boots, tips up. Each turn presses you in, the snow pushes back, and you
              rise over the top of it with the hips coming forward. A snowboarder stands further back, with the nose well up.
     crud     lumps. Each leg folds and stretches over its own while the chest stays where it is.
     ice      feet apart, low, hands up in front, chest over the outside ski. The edge chatters instead of holding.
     groomed  the turns as they always were.
     steel and plastic slide in silence, concrete rattles, and bark is rough and now and then a knot holds you back for a moment.
   Going from one to another you feel the change: deep snow holds the skis while the body carries on, and coming out of it they shoot ahead.
   Nothing in here changes speed, line, balance or where you look.
     icy    how icy the snow under you is, 0 to 1
     lurch  the change just now: + the snow grabbed the skis, - it let them go */
import {madeOf} from './foley.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t);return t*t*(3-2*t);}, follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const UNDER={icy:0,lurch:0,deepWas:0};
const deepness=soft=>ease((soft-.3)/.6);
/* Cut-up snow is what lies between groomed and untouched. */
export const crudOf=soft=>ease((soft-.12)/.25)*(1-ease((soft-.6)/.3));
/* The wind leaves deep snow in pillows some eight to fifteen metres long. Riding over them lifts you and lets you down, -1 to 1. */
export const pillow=(s,x)=>.6*Math.sin(s*.47+.35*x)+.4*Math.sin(s*.83-.5*x+1.7);
/* The lumps under one foot in cut-up snow, -1 to 1, a metre and a half to four metres apart. */
export const lump=(s,x)=>.55*Math.sin(s*1.55+2.1*x)+.45*Math.sin(s*3.7-1.3*x+.9);
/* How rough what you slide on is: 1 is what every rail used to feel like. */
export const GRAIN={rail:.3,tube:.3,box:.25,handrail:.5,barrel:.45,edge:.6,bin:.8,wall:1.3,stone:1.5,wood:1.7};
export const grainOf=f=>f?GRAIN[madeOf(f)]??1:1;
/* A knot in the bark or a chip in the concrete: it holds you for a moment and lets go, 0 to 1. They lie where they lie, so a log is the same every time. */
export function snag(f,s){
  const g=grainOf(f);if(g<1.4||f.box&&!f.solid&&!f.ledge)return 0;
  const step=f.log?1.7:2.6, u=s/step, n=Math.floor(u), r=Math.abs(Math.sin((n+(f.s||0))*12.9898)*43758.5453)%1, at=(u-n-.6*r)*step; // metres past it
  return at<0||r<.25?0:(.5+.5*r)*clamp(at/.12)*Math.exp(-Math.max(0,at-.12)*4);
}
/* Loose arms are for easy snow. In deep or cut-up snow and on ice the hands stay up, 0 to 1. */
export const handsUp=p=>p.surface==='snow'?Math.max(deepness(p.soft||0),crudOf(p.soft||0),p.icy||0)*clamp((p.v-1)/4):0;
export function feelUnder(p,course,dt){
  const snow=p.surface==='snow'&&!p.foot&&!p.pipe, deep=snow?deepness(p.soft||0):0;
  p.icy=follow(p.icy,snow&&course.ice?course.ice(p.s,p.x):0,p.surface==='air'?20:9,dt);if(p.icy<.001)p.icy=0;
  if(!snow||p.tumble>0){p.deepWas=deep;p.lurch=follow(p.lurch,0,8,dt);}
  else{p.deepWas=follow(p.deepWas,deep,2.4,dt);p.lurch=(deep-p.deepWas)*clamp((p.v-2)/10);}
  if(Math.abs(p.lurch)<.001)p.lurch=0;
}
/* On top of the finished pose. `m` is what this keeps from picture to picture. `side` is 1 with the left foot in front, `calm` 0 while something else has the body. */
export function surfacePose(p,pose,{board,side,sticks,calm,lean=0,way=1},m,dt){
  const snow=p.surface==='snow'&&!p.pipe, across=Math.abs(p.slash||0);
  if(p.rail){
    const g=grainOf(p.rail), rough=clamp(g-1), k=calm*snag(p.rail,p.s)*clamp(p.v/5);
    // Rough: sink into it, arms out, ready for it to grab. The body goes on for a moment when it does.
    pose.crouch+=calm*.09*rough+.07*k;pose.arms+=calm*.1*rough+.14*k;pose.lean+=.1*k;
    m.sink=null;return;
  }
  if(!snow){m.sink=null;return;}
  // How fast you are being lifted, + up. Worked out from where you are, so replays and friends' screens agree.
  const v=m.sink==null||!dt||dt>.09?0:clamp((m.sink-p.sink)/dt/.45,-1,1);if(dt||m.sink==null)m.sink=p.sink;
  m.rise=m.rise==null?0:follow(m.rise,v,11,dt);
  const on=calm*(1-across)*(1-clamp((p.chop||0)*2))*(1-clamp((p.plunge||0)*2))*clamp((p.v-1)/3), deep=deepness(p.soft||0)*on, crud=crudOf(p.soft||0)*on*clamp(p.v/9), ice=(p.icy||0)*calm;
  if(deep>.001){
    // `trim` is how far your own setup keeps the tips up by itself (shapes.js). The more it does, the more centred you can stand.
    const slow=1-clamp(p.v/13), back=1-.6*clamp(p.gear?.trim??0,-1,1), up=Math.max(0,m.rise), press=clamp((p.sink-.02)/.2);
    // Down and folded in the belly of the turn, long and light as the snow brings you up.
    pose.crouch+=deep*((board?.13:.11)*press-(board?.15:.13)*up);
    pose.arms+=deep*(board?-.12:.05+.1*up);
    if(board){
      // Over the back foot, the nose well clear, the shoulders still in line with the board.
      const nose=deep*(.2+.05*slow+.12*clamp(p.sink,0,.24)+.32*up); // it breaks the surface as you rise and goes back under in the turn
      pose.pitch[0]-=nose;pose.hipX-=side*deep*(.042+.02*slow-.018*up)*back;pose.tilt+=side*nose*.3*back;
    }else{
      // Seen from your own eyes the tips come up through the snow at every change of turn and are gone again in the belly of it, one a little before the other.
      const tips=deep*(.13+.04*slow+.32*up), first=.035*deep*clamp(lean*3,-1,1);
      for(const i of [0,1]){pose.pitch[i]-=tips+(i?-first:first);pose.footZ[i]*=1-.6*deep;} // both skis do the same thing, or one of them dives
      pose.shift-=deep*((.038+.03*slow)*back-.045*up);pose.lean-=deep*(.13*back-.05*up);
      if(sticks)pose.ready=Math.max(pose.ready||0,.85*deep);
      pose.plant=pose.plant.map(k=>Math.min(1,k*(1+.6*deep)));
    }
  }
  if(crud>.001){
    const a=lump(p.s,p.x), b=board?a:lump(p.s+.7,p.x-.6);
    pose.crouch+=crud*(.07+.1*(a+b)/2);pose.lean+=crud*(.03+.03*lump(p.s-.5,p.x));pose.arms+=crud*.09;
    if(board){pose.heave=(pose.heave||0)+.022*crud*a;pose.pitch[0]-=.04*crud*lump(p.s+.6,p.x);}
    else{pose.lift[0]+=.04*crud*a;pose.lift[1]+=.04*crud*b;pose.pitch[0]-=.06*crud*lump(p.s+.6,p.x);pose.pitch[1]-=.06*crud*lump(p.s+1.3,p.x-.6);if(sticks)pose.ready=Math.max(pose.ready||0,.6*crud);}
  }
  if(ice>.001){
    pose.crouch+=.09*ice;pose.arms+=.12*ice;
    if(!board){pose.wide+=.4*ice*(1-across);pose.tilt+=.16*lean*way*ice;if(sticks)pose.ready=Math.max(pose.ready||0,.8*ice*(1-across));}
  }
  const l=(p.lurch||0)*calm;
  if(l){pose.lean+=(l>0?.3:.16)*l;pose.crouch+=.16*Math.abs(l);pose.arms+=.35*Math.abs(l);pose.nod=(pose.nod||0)+.12*l;if(!board)pose.shift-=.05*l;else pose.hipX+=side*.03*l;}
}
