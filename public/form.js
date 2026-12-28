/* The shape of a body in the air with no hand on the gear: a straight air, or a spin without a grab.
   Read off film frame by frame, a coach's first 360 and a mogul champion's, and what coaches write (docs/air-form.md):
   legs long and together, chest up and level with the horizon, arms out to the sides like a T, the arm on the side you turn to a little higher,
   and the head round over that shoulder. The knees only bend when the snow is about to arrive. Arms come in to turn faster, and open again to slow it down.
   On a board it is the same upper body over softer knees.
   Nothing here changes how fast anyone spins, flies or lands. It is only how the body looks while it does. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const OPEN=.46, SHUT=.5; // seconds from the lip until the shape is there, and before the snow when it starts to go
// How much of the shape there is right now, 0 to 1. Small hops get little of it, flips and halfpipe walls none.
export function shapely(p){
  if(p.surface!=='air'||p.foot||p.rail||p.pipe||p.wall||p.slip||p.float||p.fromRail||p.down>0||p.tumble)return 0;
  const T=p.airTime+p.left, over=Math.max(clamp(Math.abs(Math.atan2(Math.sin(p.pitch),Math.cos(p.pitch)))/.7),clamp(Math.abs(p.flip)/3));
  return ease((T-.55)/.7)*ease(p.airTime/OPEN)*ease((p.left-.06)/SHUT)*(1-over);
}
// How far the arms are pulled in, 0 to 1. A 360 is turned with open arms however hard it is thrown. Past that, a fast turn is a tight one.
export const pulled=(p,spin=p.spin)=>p.cinch>.02?ease((p.cinch-.45)/.45)*ease(Math.abs(spin)/3):ease((Math.abs(spin)-4.8)/4)*ease((Math.abs(p.yaw-p.startYaw)-4.6)/2.4);
/* Lays it over a finished pose. `lie` is how the skis lie against level, `body` which way the hips face from straight down the hill,
   and `free` is 1 with no hand on the gear. `kept` remembers how fast the arms think you turn from one picture to the next, `dt` seconds apart:
   a spin can stop in a blink, arms can't. The same goes for how fast the shape comes in after a cork. */
export function airForm(p,pose,board,lie,body,free,kept={},dt=1){
  const w=kept.w=Math.min(shapely(p)*free,(kept.w||0)+3.2*dt);if(w<.002){kept.spin=p.spin;return 0;}
  const spin=kept.spin=mix(kept.spin??p.spin,p.spin,1-Math.exp(-6*dt));
  const way=clamp(spin/3,-1,1), tight=pulled(p,spin), first=1-.6*ease((p.airTime-.5)/.8);
  const to=(k,v,n=w)=>{pose[k]=mix(pose[k]||0,v,n);};
  // Legs: long, but never locked.
  to('crouch',board?.3+.1*tight:.07+.1*tight);pose.long=w*(board?.5:1)*(1-.25*tight);
  if(!board){to('wide',.12);to('flare',.3);pose.footZ=pose.footZ.map((v,i)=>mix(v,(i?-1:1)*.022,.8*w));pose.lift=pose.lift.map(v=>v*(1-.8*w));}
  // Chest: upright against the horizon, not against the skis, whichever way they point just now.
  const level=(board?.62:.5)*w, fore=lie*Math.cos(body), aside=lie*Math.sin(body);
  to('lean',board?-.06:-.12);pose.lean-=level*fore;pose.nod=(pose.nod||0)-level*fore*.4+.1*w*ease((1.1-p.left)/.6);
  to('tilt',.05*way);pose.tilt-=level*aside;
  // Arms: a T, measured from the shoulder in body heights.
  pose.hands=[1,-1].map(s=>({x:mix(.29,.15,tight),y:mix(-.045+s*way*.07*first,-.17,tight),z:mix(.035-s*way*.05*first,.13,tight),w}));
  for(const k of ['hang','drape','sweep','throw','swing','balance','spread'])if(pose[k])pose[k]*=1-w;
  return w;
}
