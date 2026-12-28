/* Over the top: up the face of a big mound, laid right out along the snow at the crest with the board above your head, and down the far side.
   Read picture by picture off night park film. How it goes, from the first lean to standing again, takes about a second and a half:
     you ride up crouched, the front hand reaches for the snow and the other arm goes up behind,
     the board swings past above you while the body goes long and flat, chest to the snow (or back to it, on the heel edge),
     the arm that was up comes down slowly, and the board comes round under you as you slide off the crest.
   Nothing here steers. You hold the stick all the way over on snow this steep, the hill pulls you round, and the body does the rest.
     sweep     0 to 1    how far laid out
     sweepT    seconds   since it began, for what the arms do
     sweepSide -1, 1     which way you are turning, + is the way the trail is measured (your left as you ride down)
     sweepWall radians   how steep the snow is across the hill, so the board lies flat on it
     sweepFall radians   how much further the snow falls away under your chest: a round mound does
   Plain numbers, so replays, ghosts and friends draw the same thing. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const SWEEP={sweep:0,sweepV:0,sweepT:0,sweepSide:0,sweepWall:0,sweepFall:0};
export const STEEP=.42;                 // m per m: flatter than this you just carve
const IN=5.2, OUT=4.2, REACH=1.15;      // how strong the lean in and the way back up are (a second and a half together), and how far out the chest lies
const slopes=(p,course)=>{const h=(a,b)=>course.height(p.s+a,p.x+b), e=.35;return [(h(e,0)-h(-e,0))/(2*e),(h(0,e)-h(0,-e))/(2*e)];};
/* How much harder than on the flat you can turn here, m/s²: leaning down a face, the hill pulls you round. */
export function pull(p,course){
  if(!p.board||p.foot||p.surface!=='snow'||p.rail||course.open||Math.abs(p.move)<.85)return 0;
  const [a,b]=slopes(p,course), way=p.turn+p.base, side=Math.sign(p.move), down=(a*Math.sin(way)-b*Math.cos(way))*side; // the slope to the inside of the turn, + is down
  return 9.81*clamp(down-.12,0,1)*clamp((Math.hypot(a,b)-.25)/.2);
}
export function sweeping(p,course,dt){
  const on=p.board&&!p.foot&&p.surface==='snow'&&!p.rail&&!p.tumble&&!p.down&&!p.pipe&&!p.windup;let want=0;
  if(on&&(p.sweep>.002||Math.abs(p.move)>.85&&p.v>2.5)){
    const [a,b]=slopes(p,course), steep=Math.hypot(a,b), way=p.turn+p.base, side=p.sweep>.05?p.sweepSide:Math.sign(p.move), mine=Math.abs(p.move)>.6&&Math.sign(p.move)===side;
    const turning=Math.sign(p.rate)===side&&Math.abs(p.rate)>.5;
    want=mine&&turning&&p.v>2&&p.v<15?ease((steep-STEEP*(p.sweep>.3?.6:1))/.16):0;
    if(p.sweep<.05&&want>0){if(p.sweepT>0&&p.sweep<.01)p.sweepT=0;p.sweepSide=side;}
    const nx=Math.cos(way)*side, ns=-Math.sin(way)*side, here=course.height(p.s,p.x), chord=(here-course.height(p.s+ns*REACH,p.x+nx*REACH))/REACH, tangent=-(a*ns+b*nx), near=1-Math.exp(-9*dt);
    p.sweepWall+=(Math.atan(b*Math.cos(p.base)-a*Math.sin(p.base))-p.sweepWall)*near;
    p.sweepFall+=(clamp(Math.atan(chord)-Math.atan(tangent),-.35,.5)-p.sweepFall)*near;
  }
  const w=want>p.sweep?IN:OUT;p.sweepV+=(w*w*(want-p.sweep)-2*w*p.sweepV)*dt;p.sweep=clamp(p.sweep+p.sweepV*dt,0,1);
  if(p.sweep>.002)p.sweepT+=dt;else if(!want){p.sweep=p.sweepV=0;p.sweepT=0;}
}
/* The body, in shares of its height: x to its left, y from the soles to the head, z the way the chest faces. `lay` then tips it over from standing square
   on the snow. The hands go where the snow is. `side` is +1 for a rider whose left foot is in front. */
const LAY=1.04, SHOULDER=.77, ARM=.29;
export function swept(p,side,H){
  const w=ease(p.sweep);if(w<.001)return null;
  const toes=p.sweepSide*side*Math.cos(p.yaw-p.turn)<0, t=p.sweepT, going=ease((t-.75)/.8), first=ease(t/.45), breath=.012*Math.sin(p.sway*1.3);
  const lay=((toes?LAY:1.22)+clamp(p.sweepFall,-.25,.4))*(toes?1:-1), flat=LAY*.98, sn=Math.sin(flat), cs=Math.cos(flat);
  // Where on the snow a hand `far` out from the board is, seen from the body: along it and off its chest.
  const down=(far,x)=>[x,far*sn,far*cs*(toes?1:-1)+(toes?.012:.07)], lead=side; // the hand in front is on the side you are going
  const front=down((toes?.8:.7)-.05*going,lead*(.2-.05*going)), up=[-lead*(.42-.04*first),SHOULDER+.2+.05*first,(toes?.12-.15*first:.1)], low=toes?down(.72,-lead*.2):[-lead*.3,.6,.12];
  const back=up.map((v,i)=>v+(low[i]-v)*going);back[1]+=.07*Math.sin(Math.PI*going);
  const hands=lead>0?[front,back]:[back,front], bent=1-first*.75+.35*going;
  return {hip:[-lead*.015,.53-.06*bent-.13*Math.sin(Math.PI*w)*(1-.5*going),(toes?.035:-.05)*first],lean:toes?.52*first+.2*bent:.12*bent-.1*first+.3*Math.sin(Math.PI*w)*(1-.5*going),twist:lead*(toes?-.22:.3)*(1-.6*going),tilt:lead*.1+breath,look:lead*(.75-.2*going),nod:toes?-.3:-.05,
    lay,roll:0,low:true,sink:.03*Math.abs(Math.sin(lay)),knee:0,hands,feet:[0,1].map(i=>[0,.012,0,toes?.2:-.2,0,0]),w};
}
