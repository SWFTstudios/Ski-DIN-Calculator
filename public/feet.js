/* A stick for each foot. keys.js (footwork) turns two sticks into what both feet do together, which is the ordinary steering, and what they do
   against each other. That second half is here, as two numbers that ease in and are 0 for everyone who rides the ordinary way:
   splay:   skis: + tips apart, - tips together. Board: how far it is turned under you, + the nose to the right of where you are going.
   stagger: skis: + the left foot ahead. Board: + the weight on the front foot.
   In switch, left and right are as you see them from behind, like the rest of the steering. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), FREE=.5;
export const FEET={splay:0,stagger:0,toes:0,feet:null,ask:null};
// One stick alone reaches half way. Past that the feet are really working against each other.
export const past=v=>clamp((Math.abs(v)-FREE)/(1-FREE));
// What was asked for this frame counts once, so letting go of the controls, or changing them, never leaves a foot behind.
export function askFeet(p){p.ask=p.feet;p.feet=null;}
export function moveFeet(p,dt){
  const on=p.ask&&!p.mono&&!p.foot&&!p.fix&&!p.tumble&&!p.seated, ease=1-Math.exp(-15*dt);
  for(const k of ['splay','stagger']){p[k]+=((on?p.ask[k]:0)-p[k])*ease;if(!on&&Math.abs(p[k])<.001)p[k]=0;}
}
/* Tips together is a pizza, as strong as you make it. A board turned under you slides: on the heels one way, on the toes the other. */
export function wedging(p){
  const much=p.board?past(p.splay):p.splay<0?past(p.splay):0;
  if(much>.05&&p.board&&p.plow<.12)p.toes=-Math.sign(p.splay)*(p.goofy?-1:1)*(Math.cos(p.heading)<0?-1:1)<0?1:0;
  else if(p.plow<.02)p.toes=0;
  return much;
}
// Tips apart at speed, the inside edges drag, m/s².
export const straddle=p=>p.board||p.splay<=0?0:1.3*past(p.splay)*clamp((p.v-5)/4);
/* Legs that make a shape in the air, with no hand on the gear. */
export function legShape(p){
  if(p.held||p.left<.3||p.airTime<.08)return null;
  if(p.board)return past(p.splay)>.3?'shifty':null;
  return past(p.stagger)>.3&&Math.abs(p.stagger)>=Math.abs(p.splay)?'daffy':p.splay>0&&past(p.splay)>.3?'eagle':null;
}
/* Each ski where its stick put it. `way` is -1 riding backwards, where the tails lead. */
export function feetPose(p,pose,board,way,H,free){
  const w=p.splay*free, s=p.stagger*free;if(Math.abs(w)+Math.abs(s)<.002)return;
  if(board){if(p.surface==='air')pose.twist-=.35*w;return;}
  // Turning the skis against each other brings one pair of ends together, so the feet go wide and the skis turn only as far as those ends stay clear.
  const turn=-(p.surface==='air'?.1:.24)*w*way;
  if(Math.abs(turn)>Math.abs(pose.wedge)||turn*pose.wedge<0)pose.wedge=turn; // the pizza has already turned them in
  pose.wide+=(p.rail?.3:2)*Math.abs(w);
  pose.footZ[0]+=.17*s*H;pose.footZ[1]-=.17*s*H;
  pose.crouch+=.1*Math.abs(s);pose.arms+=.15*(Math.abs(w)+Math.abs(s));
}
