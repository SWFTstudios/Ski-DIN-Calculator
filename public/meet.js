/* Two people whose hands really meet: a high five, a high ten, a fist bump, a handshake, or holding hands to dance. Only numbers in here, so a replay
   or a friend's screen works out the same thing. gestures.js and lounge.js bring each hand most of the way, and the last bit comes from here: both hands
   go to one spot between the two people, palm to palm, however tall each of them is.

   A person is {s, x, y, H, turn, gest, gestT, hang, hangK, hangA, hangT}: where they stand (y is the snow under them), their height in metres and which way they face, in radians.
   `join(a, b)` gives [for a, for b], and each is [left hand, right hand]: null, or {at, palm, tips, w}: the spot, which way the palm faces, which way the
   fingers point (all as [across, up, down the hill]) and how much of the way there, 0 to 1. `fist` means the knuckles meet instead of the palms. */
import {gestOf} from './gestures.js';
import {DANCE,DANCES,FIVE} from './lounge.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);}, S=Math.sin, C=Math.cos, pi=Math.PI;
const TEN=gestOf('both-hands'), BUMP=gestOf('fist-bump'), SHAKE=gestOf('handshake'), SWING=DANCES.indexOf('Swing dance');
/* `gap` is how far apart two people stand for it, as a share of both heights together. `when` is when the hands set off, meet, part and are back, as a share of the gesture. */
const WAYS={
  [FIVE]:{gap:.232,when:[.22,.42,.5,.72]}, [TEN]:{gap:.255,when:[.24,.38,.47,.68]},
  [BUMP]:{gap:.292,when:[.2,.38,.47,.7]}, [SHAKE]:{gap:.232,when:[.08,.26,.76,.94]}
};
export const meets=g=>!!WAYS[g];
export const gapFor=(g,a,b)=>(WAYS[g]?.gap??.25)*(a+b);
export const HOLDING={gap:.25}; // the swing dance
const reach=p=>{const w=WAYS[p.gest]?.when;if(!w||!(p.gestT>0))return 0;const t=p.gestT;return ease((t-w[0])/(w[1]-w[0]))*(1-ease((t-w[2])/(w[3]-w[2])));};
/* A rider as `join` wants it: `p` is the rider's numbers, `H` how tall, and `centre` the line the course follows. */
export const standing=(p,H,centre=0)=>({s:p.s,x:centre+p.x,y:p.y,H,turn:p.yaw+(p.base||0),gest:p.gest,gestT:p.gestT,hang:p.hang,hangK:p.hangK,hangA:p.hangA,hangT:p.hangT});
const wrap=a=>a-Math.round(a/(2*pi))*2*pi;
/* Where the other one's eyes are, from where `a` stands: [to the left, up], in radians. It goes on the rider as `eyes`, and feelings.js turns the head and the eyes to it. */
export function eyeTo(a,b){const ds=b.s-a.s, dx=b.x-a.x, far=Math.hypot(ds,dx), way=wrap(Math.atan2(dx,ds)-a.turn);return far<.2||far>5||Math.abs(way)>1.6?null:[way,Math.atan2(b.y+.925*b.H*(b.low??1)-a.y-.925*a.H*(a.low??1),far)];}
export function join(a,b){
  const ds=b.s-a.s, dx=b.x-a.x, far=Math.hypot(ds,dx), tall=(a.H+b.H)/2, none=[null,null];
  if(far<.2||far>.44*(a.H+b.H)||Math.abs(a.y-b.y)>.5)return [none,none];
  const way=Math.atan2(dx,ds);if(Math.abs(wrap(way-a.turn))>.9||Math.abs(wrap(way+pi-b.turn))>.9)return [none,none]; // face to face
  // Along from a to b, and across to the left of a. All as [x, up, s].
  const n=[dx/far,0,ds/far], l=[n[2],0,-n[0]], minus=v=>v.map(q=>-q), y=(a.y+b.y)/2, spot=(side,up,on=0)=>[a.x+dx/2+l[0]*side*tall+n[0]*on,y+up*tall,a.s+ds/2+l[2]*side*tall+n[2]*on];
  const swing=p=>p.hang===DANCE&&SWING>=0?p.hangK*Math.max(0,1-Math.abs(p.hangA-SWING)):0, dance=Math.min(swing(a),swing(b));
  if(dance>.01){
    // Hands low and held, pushing out and coming back on the beat. One has the palms up and the other lays theirs on top.
    const beat=a.hangT*pi, out=.135+.03*S(beat/2), up=side=>.575+.02*Math.abs(S(beat))+.045*side*S(beat/2), w=ease(dance), tips=[n[0],-.15,n[2]], back=[-n[0],-.15,-n[2]];
    const hand=(side,palm,tip)=>({at:spot(side*out,up(side)),palm,tips:tip,w,fold:.3});
    return [[hand(1,[0,1,0],tips),hand(-1,[0,1,0],tips)],[hand(-1,[0,-1,0],back),hand(1,[0,-1,0],back)]];
  }
  if(a.gest!==b.gest||!WAYS[a.gest])return [none,none];
  const w=Math.min(reach(a),reach(b));if(w<.001)return [none,none];
  if(a.gest===FIVE){const at=spot(0,.97);return [[null,{at,palm:n,tips:[l[0]*.12,1,l[2]*.12],w}],[null,{at,palm:minus(n),tips:[-l[0]*.12,1,-l[2]*.12],w}]];}
  if(a.gest===TEN){const one=side=>spot(side*.115,.96), up=side=>[l[0]*side*.1,1,l[2]*side*.1];return [[{at:one(1),palm:n,tips:up(1),w},{at:one(-1),palm:n,tips:up(-1),w}],[{at:one(-1),palm:minus(n),tips:up(-1),w},{at:one(1),palm:minus(n),tips:up(1),w}]];}
  if(a.gest===BUMP){const at=spot(0,.7);return [[null,{at,palm:[0,-1,0],tips:n,w,fist:true}],[null,{at,palm:[0,-1,0],tips:minus(n),w,fist:true}]];}
  const t=(a.gestT+b.gestT)/2, at=spot(0,.575+.016*S((t-.26)*26)*ease((t-.26)/.08)*(1-ease((t-.68)/.08))), tip=v=>[v[0],.12,v[2]];
  return [[null,{at,palm:l,tips:tip(n),w,fold:.42}],[null,{at,palm:minus(l),tips:tip(minus(n)),w,fold:.42}]];
}
