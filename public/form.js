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
/* Laid out: over in one long flip, like Superman. One line from the hands to the feet: both arms long past the head, chest open, hips forward and the
   legs long and a little apart. Then the tuck that finishes it: knees to the chest, hands down to the shins.
   Going back the head is back, looking for the snow. Going forward it looks along the arms. */
export function laidOut(p,pose,board,free,kept={},dt=1){
  for(const k in p.holds)free=Math.min(free,1-p.holds[k]); // a hand on the gear has its own shape
  let w=p.surface==='air'?ease(p.layout||0)*free:0, in_=p.surface==='air'&&p.longFlip?ease(p.pullIn)*free*(1-w):0;
  const most=(kept.w||0)+5*dt, less=Math.min(1,most/Math.max(1e-6,w,in_));w*=less;in_*=less;const all=kept.w=Math.max(w,in_);if(all<.004)return 0; // fresh off a grab the arms take a moment to get there
  const back=(p.flip<0)!==(Math.cos(p.yaw-p.turn)<0), to=(k,v,n=w)=>{pose[k]=mix(pose[k]||0,v,n);};
  to('crouch',board?.12:.03);to('float',0);pose.long=Math.max(pose.long||0,w*(board?.8:1));to('lean',board?-.24:back?-.36:-.2);
  to('nod',back?-.34:-.18);if(!board){to('wide',.75);to('flare',.35);pose.footZ=pose.footZ.map((v,i)=>mix(v,(i?-1:1)*.03,w));pose.lift=pose.lift.map(v=>v*(1-w));}
  to('crouch',board?.85:.95,in_);to('lean',.3,in_);to('nod',.2,in_);
  const k=in_/(w+in_);pose.hands=[1,-1].map(()=>({x:mix(.13,.1,k),y:mix(.36,-.26,k),z:mix(back?-.02:.05,.2,k),w:all}));
  if(pose.fling)pose.fling=pose.fling.map(v=>v&&{...v,w:(v.w||0)*(1-all)});
  for(const k of ['hang','drape','sweep','throw','swing','balance','spread'])if(pose[k])pose[k]*=1-all;
  return all;
}
/* Coming off a rail for good. From film of a 270 off a tube: the legs hang long and close together, and the hands drop in beside the hips
   while the body goes round. They open again before the snow. A hop to the next rail keeps its own shape. */
export function offSteel(p,pose,board,free,kept,dt){
  const goes=p.surface==='air'&&Math.abs(p.turnDir)===2&&!p.slip&&!p.float&&!(p.down>0)&&!p.tumble&&!p.foot;
  const w=goes?ease(p.airTime/.24)*ease((p.left-.02)/.24)*free*clamp((p.airTime+p.left-.3)/.25)*(board?.5:1):0;
  kept.w=(kept.w||0)+(w-(kept.w||0))*(1-Math.exp(-14*dt));if(kept.w<.004)return 0;
  const k=kept.w, round=ease(Math.abs(p.spin)/4), to=(n,v,a=k)=>{pose[n]=mix(pose[n]||0,v,a);};
  to('crouch',board?.3:.1);to('float',0,.85*k);pose.long=Math.max(pose.long||0,.8*k);
  if(!board){to('wide',.05);to('flare',0);pose.footZ=pose.footZ.map(v=>v*(1-.8*k));pose.lift=pose.lift.map(v=>v*(1-.8*k));}
  const h=k*round*.8;pose.hands=[1,-1].map((s,i)=>{const had=pose.hands?.[i], a={x:.13,y:-.2,z:.11,w:h};
    if(!had?.w)return a;const sum=1-(1-had.w)*(1-h), n=h/sum;return {x:mix(had.x,a.x,n),y:mix(had.y,a.y,n),z:mix(had.z,a.z,n),w:sum};});
  for(const j of ['hang','drape','sweep','throw','swing','balance','spread'])if(pose[j])pose[j]*=1-h;
  if(pose.fling)pose.fling=pose.fling.map(v=>v&&{...v,w:(v.w||0)*(1-h)});
  return k;
}
