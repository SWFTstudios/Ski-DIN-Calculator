/* Real motion under the rider. A take (takes.js) is a real person moving, and it is played with one hand on the tape: the ride decides where on it
   you are and how big it gets, so nothing is ever simply played back.
     bending down   how deep your legs are bent says how far into the take's own bend you are
     the push       the take's push, in the time your legs need for theirs
     in the air     the take's flight, stretched or squeezed to the one you are really in
     the landing    the take's landing in its own time, as deep as the snow hit you
   The legs, the skis, the balance and the ground stay with the physics. The take only has the chest and the arms, which is where a body made of
   formulas looks like one. Spins, grabs, rails, flips and falls have their own shapes, and the take steps aside for them. */
import {HZ,TAKES} from './takes.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const N=9, PUSH=.13, STOOD=.42, // seconds to straighten the legs, and how far the chest leans just standing ready
  now=new Float64Array(N);
/* One moment of a piece, `at` seconds in. `flip` swaps left and right: the same jump, by somebody who favours the other side. */
export function look(piece,at,flip,out=now){
  const f=clamp(at*HZ,0,piece.n-1.0001), i=Math.floor(f), u=f-i, d=piece.d, a=i*N, b=a+N;
  for(let k=0;k<N;k++)out[k]=mix(d[a+k],d[b+k],u)/1000;
  if(flip){out[1]*=-1;out[2]*=-1;for(let k=3;k<6;k++){const l=out[k];out[k]=out[k+3];out[k+3]=l;}out[3]*=-1;out[6]*=-1;}
  return out;
}
export const lasts=piece=>(piece.n-1)/HZ;
// Which take you get depends on where on the hill you are, so a replay and a friend's screen pick the same one.
export const picked=p=>Math.abs(Math.floor(p.s/7))%4;
const plain=p=>!p.foot&&!p.rail&&!p.pipe&&!p.wall&&!p.slip&&!p.tumble&&!(p.down>0)&&!p.cross&&!(p.decked>.002)&&!p.fix;
/* Lays it over a finished pose. A friend's screen runs this too, so it may only read what net.js sends: no p.fromRail or p.flip here. `free` is 1 with no hand on the gear, `kept` is remembered from picture to picture, `dt` seconds apart. */
export function realMotion(p,pose,board,free,kept,dt){
  const T=TAKES.pop, air=p.surface==='air';let w=0, big=1, piece=null, at=0; // `big`: how much of the take's bend from standing you get
  if(p.rail)kept.steel=true;else if(!air)kept.steel=false;
  if(!plain(p)){kept.since=9;kept.full=0;}                                 // the skis touch steel: it lets go over a few pictures, never in one
  else if(air){
    if(kept.was!=='air'){kept.pick=picked(p);kept.hit=0;}
    const whole=p.airTime+p.left, turning=Math.max(clamp(Math.abs(p.spin)/2.5),clamp(Math.abs(Math.atan2(Math.sin(p.pitch),Math.cos(p.pitch)))/.45));
    piece=T.air[(kept.pick>>1)%T.air.length];big=.6;
    at=p.airTime<PUSH?piece.off*p.airTime/PUSH:mix(piece.off,lasts(piece),clamp((p.airTime-PUSH)/Math.max(.1,whole-PUSH)));
    // Long flights have time for the T of form.js. This is the pop you do with nothing but your legs.
    w=kept.steel?0:(1-ease((whole-.7)/.55))*(1-turning);kept.since=0;kept.full=ease((whole-.18)/.25);w*=kept.full;
  }else{
    if(kept.was==='air'&&kept.since===0)kept.since=1e-6;else kept.since=Math.min(9,(kept.since??9)+dt);
    kept.hit=Math.max(kept.hit||0,p.absorb||0);
    const land=kept.hit>.16?T.deep[0]:T.soft[((kept.pick||0)>>1)%T.soft.length], long=lasts(land);
    if(kept.since<long){piece=land;at=kept.since;big=clamp(.2+kept.hit*.7,.2,.55);w=clamp(.5+kept.hit*1.7,.5,.9)*(1-ease((at-.45*long)/(.55*long)))*(kept.full??1);}
    else if(p.held&&p.flex>.31){if(kept.was!=='air'&&!kept.low)kept.pick=picked(p);piece=T.bend[0];const d=clamp((p.flex-.3)/.3);at=lasts(piece)*d;w=ease(d*1.6)*.8;big=.45;}
    kept.low=!!p.held;
  }
  kept.was=p.surface;
  w*=free*(1-clamp(Math.abs(p.press||0)*3))*(1-clamp(Math.abs(p.slash||0)*1.5))*(1-clamp(Math.abs(p.set||0)*3));
  kept.w=dt>0?mix(kept.w||0,w,1-Math.exp(-(w>(kept.w||0)?22:9)*dt)):w;
  if(kept.w<.004){kept.now=null;return 0;}
  if(piece){look(piece,at,(kept.pick||0)&1);if(!kept.now)kept.now=Float64Array.from(now);const k=dt>0?1-Math.exp(-26*dt):1;for(let i=0;i<N;i++)kept.now[i]+=(now[i]-kept.now[i])*k;} // from one piece into the next without a seam
  const q=kept.now;if(!q)return 0;if(piece)kept.big=mix(kept.big??big,big,dt>0?1-Math.exp(-12*dt):1);
  pose.real={w:kept.w,lean:(STOOD+(q[0]-STOOD)*(q[0]>STOOD?kept.big:.55))*(board?.6:1)+.3*(p.fold||0)};
  pose.tilt=(pose.tilt||0)+q[1]*kept.w;pose.twist=(pose.twist||0)+q[2]*kept.w;
  // A jacket is thicker than the skin the recording was made on, so the arms hang a little further out. When the snow hits harder they go wider still, on a board clear of the knees.
  const out=.045+.16*(p.absorb||0)+(board?.07:0)*clamp((p.absorb||0)*4);
  pose.hands=[0,1].map(i=>{const s=i?-1:1, had=pose.hands?.[i], a={x:Math.max(.02,s*q[3+3*i])+out,y:q[4+3*i],z:q[5+3*i],w:kept.w*.9};
    if(!had?.w)return a;const sum=1-(1-had.w)*(1-a.w), k=a.w/sum;return {x:mix(had.x,a.x,k),y:mix(had.y,a.y,k),z:mix(had.z,a.z,k),w:sum};});
  return kept.w;
}
