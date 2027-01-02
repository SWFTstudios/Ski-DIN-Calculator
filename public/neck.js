/* Where a rider's head points in Free Ride. One answer, kept on the rider as `p.neck`, that the body and the helmet view both
   read, so the picture is always what that head on those shoulders could see.
   A neck, with the shoulders opened to help it, reaches about 140° from where the hips face. Past that the skis take the
   head with them. Riding backwards you look down the hill over one shoulder, and it stays that shoulder until a spin
   takes you round to the other one. */
import {gaze} from './rider.js';
const TAU=2*Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), round=a=>a-Math.round(a/TAU)*TAU;
export const REACH=2.44;           // neck, shoulders and eyes together, from where the hips face
const SPIN=.5;                     // how much of that a fast spin takes away: arms are in and shoulders stay with the hips
const FAST=13, KEEP=1.2;           // quickest a head turns, rad/s, and how far past one shoulder before you try the other
// Which way the front of the body faces, measured from the skis or board. Boarders stand sideways.
export const front=(p,board=p.board)=>board&&!p.foot?(p.goofy?1:-1)*Math.PI/2:0;
// Which way the head points in the world, before the bend of the piste is added.
export const facing=p=>p.yaw+front(p)+(p.neck||0);

// Time for a look back up the hill (p.peek is the button): not on steel, and not in the middle of a spin.
const glancing=(p,air)=>!!p.peek&&!p.foot&&!p.rail&&!p.fix&&!(p.tumble>0)&&!(air&&Math.abs(p.spin)+Math.abs(p.flip||0)>1);
// What the rider wants to see: down the line on snow, or the next landing in the air.
function goal(p,h,air){
  if(p.foot)return p.yaw;
  if(glancing(p,air))return p.turn+Math.PI;
  if(!air)return p.turn+clamp(p.rate*.4,-.45,.45);
  const from=p.startYaw/TAU, guess=(p.turnTo??p.yaw+p.spin*Math.max(0,p.left-.1))/TAU; // once the turn has an end, the eyes go there
  if(!h.air||Math.abs(guess-h.end)>.34)h.end=Math.round(guess*2)/2; // change your mind only when the guess is clearly off
  const whole=p.turnTo!=null&&Math.abs(h.end-from)>.9?.02*Math.sign(h.end-from):0; // all the way round, the head goes round too, also when you started backwards
  return gaze(p.yaw/TAU,from,h.end+whole)*TAU;
}
export function turnHead(p,dt){
  const fresh=!p.head, h=p.head||={air:false,end:0,sight:0,on:''}, air=p.surface==='air'&&!p.slip, on=p.surface+p.foot;
  const base=p.yaw+front(p), to=round(goal(p,h,air)-base);
  if(fresh)p.neck=0;
  // Landing squares up the skis in one step, and stepping into a binding turns the hips. The head does not jump with them.
  else if(on!==h.on)p.neck=clamp(p.neck+round(h.sight-base-p.neck),-REACH,REACH);
  // Skis swung across the hill to stop bring the hips round, and the head goes the rest of the way with them.
  const reach=REACH-(air?SPIN*clamp(Math.abs(p.spin)/4,0,1):0)+(!air&&!p.board&&p.slash*p.neck>0&&Math.abs(p.neck)>1.6?Math.min(.7,Math.abs(p.slash)):0);
  let side=to;
  for(const t of [to-TAU,to+TAU]){
    const cost=a=>Math.max(0,Math.abs(a)-reach)+(a*p.neck<0&&Math.abs(p.neck)>.9?KEEP:0);
    if(cost(t)<cost(side)-1e-6)side=t;
  }
  const want=clamp(side,-reach,reach);
  if(fresh)p.neck=want;
  else{
    const step=(want-p.neck)*(1-Math.exp(-(air?16:9)*dt)), help=Math.max(0,(air?p.spin:p.pivotRate)*Math.sign(step));
    const most=Math.max(6,FAST-help)*dt;
    p.neck+=clamp(step,-most,most);
  }
  h.air=air;h.on=on;h.sight=p.yaw+front(p)+p.neck;
  h.goal=side;                     // where the eyes would go if the neck could follow, on the same side
}
/* Hands the same head to the body. `pose.back` riders already open their left shoulder; this opens whichever one they look over. */
export function poseHead(p,pose,board,stop=0){
  if(!p.head)turnHead(p,0);
  if(p.foot)return;
  const over=clamp((Math.abs(p.neck)-1.6)/.6,0,1)*Math.sign(p.neck);
  pose.twist+=.5*(over-(pose.back||0));
  // Folded over the front of the skis, a neck gets you less far round, so the shoulders open more to help it.
  if(!board)pose.twist+=.24*over*clamp(pose.press||0,0,1)*(1-(pose.crossRail||0));
  const drift=.02*Math.sin((p.sway||0)*.3);
  pose.look=clamp(p.neck-stop-pose.twist,-1.35,1.35)+drift;
  pose.over=Math.sign(p.neck)||1;
}
