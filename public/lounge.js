/* How you look while you hang out at the base: in a chair, warming your hands, dancing, holding a drink, waving. Only poses in here, and hangout.js
   says when. The state is plain numbers on the rider, so recordings and friends' screens show the same thing:
   `hang` what you are doing, `hangK` how far you are into it (0 to 1), `hangH` how high the seat is in metres, `hangA` which dance, `hangT` where the
   music is in beats, `mood` which face you chose (0 is whatever fits what you do) and `say` how much you are talking, both for feelings.js, `item` what is in your hand, `itemK` how toasted it is, `sip` 0 to 1 on its way to your mouth, `gest` and `gestT` a greeting
   or any other gesture from gestures.js.
   `hang`, `item`, `gest` and `mood` are names, not amounts: the first three only change while the amount next to them is 0, so nothing is ever drawn halfway between two. */
import {STEPS,acting} from './gestures.js';
export const LOUNGE={hang:0,hangK:0,hangH:0,hangA:0,hangT:0,item:0,itemK:0,itemIn:0,sip:0,gest:0,gestT:0,mood:0,say:0};
import {freeHand} from './handling.js';
export const SIT=1, WARM=2, DANCE=3;                 // hang
export const MUG=1, FOOD=2, TOAST=3, CAN=4;                 // item
export const WAVE=1, FIVE=2, CHEER=3, PULL=90, PUSH=91; // gest: a greeting, or a hand on a door (inside.js). gestures.js counts up from 4
export const DANCES=['Two step','Hands up','Rail slide','Fist pump',...STEPS.map(d=>d.name)];
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);}, mix=(a,b,k)=>a+(b-a)*k, S=Math.sin, pi=Math.PI;
const TALL=1.75, one=(a,b,k)=>a.map((v,i)=>mix(v,b[i],k));
// The hand that is free: the other one carries your skis or board, and a camera pole keeps its own hand busy.
export const handFor=p=>p.haul?freeHand(p)<0?1:0:p.pole&&p.poleHand<0?0:1;
const able=(p,i)=>!p.haul||freeHand(p)===(i?-1:1);
const greeting=p=>p.gestT>0&&p.gest<=CHEER?ease(Math.min(p.gestT/.18,(1-p.gestT)/.2)):0;

/* In a chair, in the measures moves.js uses: shares of your height, x left, y up, z ahead, from the ground under you. */
export function chair(p){
  if(p.hang!==SIT||!(p.hangK>0))return null;
  const k=ease(p.hangK), w=S(p.sway*.4), seat=(p.hangH||.45)/TALL+.07, hip=mix(.42,seat,k), lean=mix(.62,.1+.03*w,k)+.14*(p.item===TOAST?p.itemIn:0);
  const hands=[[.1,seat+.1,.17],[-.1,seat+.1,.17]], n=handFor(p), side=n?-1:1, g=greeting(p);
  if(p.item){const held=p.item===TOAST?[side*.1,seat+.27,.3]:one([side*.11,seat+.19,.21],[side*.045,seat+.42,.15],ease(p.sip));hands[n]=one(hands[n],held,ease(p.itemIn));}
  const o=acting(p.gest,p.gestT);if(o){const m=p.item&&!p.haul?1-n:n;for(const j of [m,1-m]){const at=j===m?o.a:o.b;if(!at||j!==m&&(p.item||p.haul))continue;hands[j]=one(hands[j],[(j?-1:1)*(.103+at[0]),Math.max(seat+.06,seat+.268+at[1]),.03+at[2]],o.w);}}
  if(g){const m=p.item?1-n:n, s=m?-1:1;hands[m]=one(hands[m],p.gest===FIVE?[s*.12,seat+.52,.25]:[s*(.24+.04*S(p.gestT*30)),seat+.56,.1],g);}
  return {hip:[.004*w,hip,mix(-.05,0,k)],lean,hands,feet:[[.075,0,.25,0,.12,0],[-.08,0,.27,0,-.1,0]],twist:.05*w+.6*(o?.twist||0)*(o?.w||0),tilt:.6*(o?.tilt||0)*(o?.w||0),look:.3*S(p.sway*.21)*k*(o?1-o.w:1)+(o?.look||0)*(o?.w||0),nod:.02-.16*p.sip+(o?.nod||0)*(o?.w||0),cock:(o?.cock||0)*(o?.w||0),...(o?{fold:folded(o,p),palm:palms(o,p)}:{}),lay:0,roll:0,sink:0,knee:0,w:k};
}

// How far the fingers close and the palms turn up, left and right.
const sided=(o,p,x,y)=>{const n=handFor(p), m=p.item&&!p.haul?1-n:n, f=[0,0];f[m]=(x||0)*o.w;f[1-m]=(y||0)*o.w;return f;}, folded=(o,p)=>sided(o,p,o.fa,o.fb), palms=(o,p)=>sided(o,p,o.pa,o.pb);
/* Dancing: every number of one style at beat `b`. The first four live here, the rest in gestures.js, turned into the same numbers. */
function dance(style,b){
  const o=STEPS[style-4];if(o){const d=o.do(b), xyz=h=>h?{x:h[0],y:h[1],z:h[2]}:{x:.03,y:-.25,z:.08};
    return {crouch:d.crouch||0,lean:d.lean||0,tilt:-(d.tilt||0),twist:-(d.twist||0),look:-(d.look||0),nod:d.nod||0,cock:-(d.cock||0),sway:0,hip:-(d.hip?.[0]||0),back:d.hip?.[1]||0,up:d.up||0,lift:[0,0],hands:[xyz(d.b),xyz(d.a)],feet:[d.feet?.[1]||FLAT,d.feet?.[0]||FLAT],fold:[d.fb||0,d.fa||0]};}
  return {lean:0,cock:0,back:0,up:0,feet:[FLAT,FLAT],fold:[0,0],...danced(style,b)};
}
const FLAT=[0,0,0,0,0];
function danced(style,b){
  const a=b*pi, k=Math.abs(S(a)), s=S(a), half=S(a/2), slow=S(a/4);
  const base={crouch:.12+.16*k,tilt:.07*s,twist:.22*half,look:.25*slow,nod:.05+.13*k,sway:-.1*s,hip:.035*s,lift:[.05*Math.max(0,s),.05*Math.max(0,-s)]};
  const low=y=>({x:.1,y:-.2+y,z:.2});
  if(style===0)return {...base,hands:[low(.05*s),low(-.05*s)]};
  if(style===1)return {...base,crouch:.08+.2*k,hands:[{x:.1,y:.27+.05*k,z:.07},{x:.1,y:.27+.05*k,z:.07}]};
  // Arms out like on a rail, sliding from one end to the other.
  if(style===2)return {...base,crouch:.3+.1*k,tilt:.16*half,twist:.5*half,hip:.07*half,hands:[{x:.29,y:-.02+.1*half,z:.05},{x:.29,y:-.02-.1*half,z:.05}]};
  return {...base,hands:[low(0),{x:.05,y:.16+.13*k,z:.17}]};
}
// One foot moved on from where it stands: out, up, ahead, heel up, toe out. A heel that comes up leaves the ball of the foot on the snow.
const stepping=(foot,j,[x,y,z,heel,toe],w)=>{const s=j?-1:1;foot[0]+=s*x*w;foot[1]+=(y+.055*S(Math.max(0,heel)))*w;foot[2]+=z*w;foot[3]+=heel*w;foot[4]+=s*toe*w;};
/* Adds all of it to someone standing on their own feet. `b` is the body onfoot.js gives, in shares of your height, and you get a changed copy.
   The hands below are measured from the shoulder: out, up and ahead. */
export function lounging(p,b){
  const k=ease(p.hangK), n=handFor(p), g=greeting(p), hands=[{x:0,y:0,z:0,w:0},{x:0,y:0,z:0,w:0}], still=1-clamp(p.v/.8), out={...b,hip:[...b.hip],feet:b.feet.map(f=>[...f])};
  const reach=(i,to,w)=>{const h=hands[i];if(w<=0)return;const all=Math.max(h.w,w), q=h.w?w:1;for(const a of ['x','y','z'])h[a]=mix(h[a],to[a],q);h.w=all;};
  if(p.hang===WARM&&k){const rub=.015*S(p.sway*4.6)*Math.max(0,S(p.sway*.5));for(const i of [0,1])reach(i,{x:-.06,y:-.13+(i?rub:-rub),z:.23},k);out.lean+=.09*k;out.nod+=.12*k;}
  if(p.hang===DANCE&&k){
    const at=clamp(p.hangA,0,DANCES.length-1), i=Math.floor(at), f=at-i, a=dance(i,p.hangT), c=f>.001?dance(i+1,p.hangT):a, m=q=>mix(a[q],c[q],f)*k*still, low=m('crouch');
    out.hip[0]+=m('hip');out.hip[1]-=.17*low;out.hip[1]+=m('up');out.hip[2]+=m('back')-.05*low;out.lean+=.3*low+m('lean');out.cock=m('cock');out.fold=[0,1].map(j=>mix(a.fold[j],c.fold[j],f)*k*still);out.tilt+=m('tilt')+.3*m('sway');out.twist+=m('twist');out.look+=m('look');out.nod+=m('nod');
    for(const j of [0,1]){const up=mix(a.lift[j],c.lift[j],f)*k*still;out.feet[j][1]+=up+m('up');out.feet[j][3]+=2.2*up;stepping(out.feet[j],j,a.feet[j].map((v,q)=>mix(v,c.feet[j][q],f)),k*still);}
    for(const j of [0,1])if(able(p,j))reach(j,{x:mix(a.hands[j].x,c.hands[j].x,f),y:mix(a.hands[j].y,c.hands[j].y,f),z:mix(a.hands[j].z,c.hands[j].z,f)},k*still);
  }
  if(p.item){const s=ease(p.sip);reach(n,p.item===TOAST?{x:-.05,y:-.16,z:.25}:{x:mix(-.02,-.085,s),y:mix(-.17,.015,s),z:mix(.2,.13,s)},ease(p.itemIn));out.nod-=.14*s;}
  if(g){const i=p.item&&!p.haul?1-n:n;
    if(p.gest===CHEER)for(const j of [0,1]){if(able(p,j)&&!(p.item&&j===n))reach(j,{x:.09,y:.28+.02*S(p.gestT*26),z:.05},g);}
    else if(!able(p,i));
    // Leaning on a door, or back and away with its handle in your hand.
    else if(p.gest===PULL||p.gest===PUSH){const u=ease((p.gestT-.22)/.45), pull=p.gest===PULL;out.lean+=g*(pull?-.1*u:.05+.12*u);out.nod+=.1*g;reach(i,pull?{x:-.02+.05*u,y:-.17,z:mix(.29,.13,u)}:{x:-.02,y:-.13,z:mix(.22,.31,u)},g);}
    else if(p.gest===FIVE)reach(i,{x:.02,y:.17,z:.09},g);else reach(i,{x:.13+.045*S(p.gestT*30),y:.23,z:.07},g);}
  const o=acting(p.gest,p.gestT);if(o){
    const i=p.item&&!p.haul?1-n:n, s=i?-1:1, w=o.w, w_=w*still, q=v=>(v||0)*w, low=q(o.crouch);
    for(const [j,h] of [[i,o.a],[1-i,o.b]])if(h&&able(p,j)&&!(p.item&&j===n))reach(j,{x:h[0],y:h[1],z:h[2]},w);
    out.hip[0]+=s*(o.hip?.[0]||0)*w_;out.hip[1]+=(o.up||0)*w_-.17*low*still;out.hip[2]+=(o.hip?.[1]||0)*w_-.05*low*still;out.lean+=q(o.lean)+.12*low;out.tilt+=s*q(o.tilt);out.twist=mix(out.twist,s*(o.twist||0),w);out.look=mix(out.look,s*(o.look||0),w);out.nod+=q(o.nod);out.cock=(out.cock||0)+s*q(o.cock);out.fold=folded(o,p);out.palm=palms(o,p);
    for(const j of [0,1]){out.feet[j][1]+=(o.up||0)*w_;if(o.feet)stepping(out.feet[j],j,o.feet[j===i?0:1],w_);}
  }
  const c=Math.cos(out.twist), t=S(out.twist), up=.268*Math.cos(out.lean), fore=.268*S(out.lean);
  out.hands=b.hands.map((was,i)=>{const h=hands[i], s=i?-1:1, x=s*(.103+h.x), z=fore+h.z, moved=was.map((v,j)=>v+out.hip[j]-b.hip[j]);return h.w>0?one(moved,[out.hip[0]+x*c+z*t,out.hip[1]+up+h.y,out.hip[2]+z*c-x*t],h.w):moved;});
  return out;
}
