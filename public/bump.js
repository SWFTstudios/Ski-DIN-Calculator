/* People are solid. Two riders who meet push each other the way two bodies do: a brush at walking pace, a stagger at a jog, and at real speed whoever
   can't hold it goes down. Come down out of the air onto somebody and you both crash. Only the numbers are in here; freeride.js (bumped) puts them on a rider.
   Nobody is steered by any of this. It is a knock, like a tree, and it only comes from touching. */
import {grade} from './help.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const REACH=.62, TALL=1.6, LOW=.8; // metres: middle to middle when two people touch, how high somebody is, and how high when they sit or lie
export const NUDGE=.8, FALLS=[5.9,5.2,4.5,3.8,3.1]; // m/s: below this you only touch, and what each step of riding help keeps upright
export const low=p=>p.tumble>0||p.seated||p.seat>.5||p.prone>.5||p.fell>0;
// A rider as something that moves: [down the hill, across, up] in m/s.
export const motion=p=>{const w=(p.base||0)+p.turn;return [p.v*Math.cos(w),p.v*Math.sin(w),p.vy||0];};
/* Do `a` and `b` touch, now or at any moment of the last `dt` seconds? Null, or {hard, ns, nx, over, gap}: how fast they meet, the way from a to b,
   who came down on whom ('a', 'b' or ''), and how far apart they are. `hard` is 0 while they only stand too close. */
export function contact(a,b,dt=0,va=motion(a),vb=motion(b)){
  const ds=b.s-a.s, dx=b.x-a.x;if(Math.abs(ds)>4||Math.abs(dx)>4)return null;
  const us=vb[0]-va[0], ux=vb[1]-va[1], uu=us*us+ux*ux;
  // The closest they came since the last picture, so nobody slips through anybody at speed.
  const t=uu>.01?clamp((ds*us+dx*ux)/uu,0,dt):0, cs=ds-us*t, cx=dx-ux*t, near=Math.hypot(cs,cx);if(near>=REACH)return null;
  const up=(a.y-(va[2])*t)-(b.y-vb[2]*t), under=up>0?b:a;if(Math.abs(up)>(low(under)?LOW:TALL))return null;
  // Which way the knock goes: from where they first touched, not from where they are now.
  let ns=cs, nx=cx;if(uu>.01){const back=Math.sqrt(Math.max(0,REACH*REACH-near*near)/uu);ns-=us*back;nx-=ux*back;}
  const far=Math.hypot(ns,nx)||1;ns/=far;nx/=far;const meet=Math.max(0,-(us*ns+ux*nx)), flying=o=>o.surface==='air'&&!(o.tumble>0);
  const over=up>.35&&flying(a)?'a':up<-.35&&flying(b)?'b':'', drop=over?Math.max(0,over==='a'?vb[2]-va[2]:va[2]-vb[2]):0;
  return {hard:Math.hypot(meet,drop),meet,drop,ns,nx,over,gap:Math.hypot(ds,dx)};
}
/* What it does to one of them: 'touch', 'stagger' or 'down'. `limit` is how much they can take (FALLS). Sitting down you can't step out of the way,
   and nobody stays up with a rider landing on them. `soft` is a race, where shoulders rub and nobody goes down for it. */
export function takes(p,hit,limit,{soft=false}={}){
  if(hit.hard<NUDGE)return 'touch';
  if(hit.over)return hit.hard>1.6?'down':'stagger';
  if(soft)return 'stagger';
  return hit.hard>=limit*(low(p)?.6:1)?'down':'stagger';
}
export const limitOf=level=>grade(FALLS,level);
