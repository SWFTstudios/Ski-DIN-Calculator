/* Catching yourself. Most mistakes don't end with you flat on the snow: your skis slide sideways and you stand on them, a foot goes out, and then the
   other, or a pole goes in and you lean on it. You lose your speed and your trick, and you are still up. What decides is how hard it was, in metres a
   second: how fast your feet were stopped, how hard you came down, how fast you were turning and how far over you already are. Past these limits
   it is a real crash, and moves.js has you. Skis letting go at your DIN is always one of those.
     stum      1 while you are at it, down to 0
     stumKind  1 skidding sideways, 2 quick steps, 3 leaning on a pole, 4 a board skidding with your back down the hill
     stumSide  the side you are falling to, + for your left. stumT how long it has been, seconds. stumHold: how far round a skidding board stays */
import { hard, grade } from './help.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const CATCH={stum:0,stumKind:0,stumSide:1,stumT:0,stumHold:0};
export const SKID=1, STEPS=2, POLE=3, BACK=4;
const ABLE=[1.35,1.2,1.1,1,.9]; // the less help you ask for, the sooner you are down
export const able=p=>!!p.own&&!p.taught&&!p.foot&&!p.tumble&&!p.fix&&!p.pipe&&!p.wall&&!(p.lost&3);
const room=p=>grade(ABLE,hard(p,'air'))*(p.stum>.5?.7:1); // twice in a row is harder
// Feet stopped by something `tall` metres high while the rest of you keeps going, `into` it. Over something at your knees you can hop. A tall one you meet with your hands.
export const canTrip=(p,into,tall=.5)=>able(p)&&into<room(p)*(tall<.75?5.6:4.6);
// Down with your skis or board across the way you are going. Flat bases slide. Coming in still spinning fast, or hard, the edge catches.
export const canSkid=(p,{v,hit,spin,lean})=>able(p)&&v<15*room(p)&&hit<7*room(p)&&Math.abs(spin)<4.2*room(p)&&Math.abs(lean)<.6;
// Down on your feet but leaning too far forward or back.
export const canStep=(p,{v,hit,lean,most})=>able(p)&&v<11*room(p)&&hit<6*room(p)&&Math.abs(lean)<most*1.3;
// Off the side of something `tall` metres high that you couldn't just step off. `far` and `can` are from comeOff in save.js.
export const canLandIt=(p,{tall,far,can,v})=>able(p)&&tall<1.05&&v<12*room(p)&&far<can+.55*room(p);
// Tipped over on the snow.
export const canStagger=(p,v)=>able(p)&&v<9.5*room(p);

/* A trick you are still learning. `sure` is 0 for somebody new and 1 for the best there is, and `size` is how much of a trick it was: half turns, with a flip
   as good as two and a half of them. `off` is how far from square you came down, 1 being all that can be ridden away. The bigger the trick for you, the squarer it
   has to be. Square is square, though: inside PERFECT it never matters who you are or what you threw. */
export const PERFECT=.2, KNOWN=2.6; // what you can already do on your first day in the park: a 180, a 360, one flip either way, 270s on and off a rail
export const sizeOf=(spun,flips)=>Math.abs(spun)/180+2.5*Math.abs(flips);
// How well a flip was timed: you let go with the last quarter or so to go, spot the snow and open up. Too early and you hope for the best, too late and you are still tucked.
export function letGoOf(at,pitch,still){
  const full=2*Math.PI, n=Math.abs(Math.round(pitch/full));if(!n)return 0;if(still)return .6;
  const r=clamp(n-Math.abs(at)/full,0,1);return r>.45?1.1*(r-.45):r<.06?5*(.06-r):0;
}
export function learning(sure,size,off){
  const strain=(1-clamp(sure))*(size<=KNOWN?.11*size:.3+1.3*(size-KNOWN)), room=PERFECT+(1-PERFECT)*Math.exp(-.32*strain), much=strain<.3||off<=PERFECT?0:clamp((off-room)/(1-PERFECT));
  return {room,much,perfect:off<=PERFECT,down:strain>4&&much>.62}; // far past what you can do and badly out: that one gets you
}

export function start(p,kind,side,hold=0){
  p.stum=1;p.stumT=0;p.stumKind=kind;p.stumSide=Math.sign(side)||1;p.stumHold=hold;
  p.stats.caught=(p.stats.caught||0)+1;p.impact=Math.max(p.impact,.45);
}
// Which way to stay up: a pole if you have one and aren't going too fast to lean on it, or else your feet.
export const how=p=>!p.board&&p.poles&&p.v<8?POLE:STEPS;
export const SAYS={1:'Skidded it out',2:'Stumbled, still up',3:'Caught it on a pole',4:'Skidded it out'};
export const skidding=p=>p.stum>0&&(p.stumKind===SKID||p.stumKind===BACK);
export function catching(p,dt){
  if(!p.stum)return;
  if(p.tumble||p.foot||p.rail){p.stum=0;return;}
  p.stumT+=dt;
  if(skidding(p)){if(p.surface==='air'||p.v<2.2||p.stumT>1.5)p.stum=Math.max(0,p.stum-dt/.4);}
  else{p.stum=Math.max(0,p.stum-dt/(p.stumKind===POLE?1:1.25));if(p.surface!=='air')p.v=Math.max(Math.min(p.v,1.2),p.v-(p.stumKind===POLE?4.5:3)*p.stum*dt);}
  if(p.stum<.004)p.stum=0;
}
/* On top of the way you ride. Steps: quick feet, one and then the other, each put down further out to the side you are falling, arms going round to
   get you back over them. A pole: that hand goes down and out on it, the hips hang over it, and you push yourself back up. */
export function caught(p,pose,board){
  const k=ease(Math.min(1,p.stum*1.6)), on=k*ease(p.stumT/.09), s=p.stumSide*(Math.cos(p.yaw-p.turn)<0?-1:1);if(!on)return;
  if(p.stumKind===SKID||p.stumKind===BACK){pose.arms+=.35*on;pose.crouch+=.12*on;return;}
  const t=p.stumT, over=Math.exp(-2.6*t);
  if(board){ // both feet are in it, so it hops round under you
    const h=Math.abs(Math.sin(t*9))*over;pose.heave=(pose.heave||0)+.09*h*on;pose.crouch+=.2*on-.12*h;pose.arms+=.6*on;pose.twist+=.3*Math.sin(t*9)*over*on;return;
  }
  if(p.stumKind===POLE){
    const i=s>0?0:1, w=on*ease(1.25-t);
    pose.plant=pose.plant||[0,0];pose.plant[i]=Math.max(pose.plant[i]||0,w);
    pose.tilt-=s*.3*w;pose.lean+=.26*w;pose.crouch+=.2*w;pose.hipX+=s*.05*w;pose.arms+=.3*on;pose.wide+=.8*on;
    if(pose.lift){pose.lift[1-i]+=.15*w*Math.max(0,Math.sin(Math.min(pi,t*5)));pose.footZ[1-i]+=.07*w;}
    return;
  }
  const beat=t*13, a=Math.max(0,Math.sin(beat)), b=Math.max(0,-Math.sin(beat)), out=s>0?0:1; // the foot on the side you are falling goes first
  if(pose.lift){
    pose.lift[out]+=.17*a*on;pose.lift[1-out]+=.14*b*on;
    pose.footZ[out]+=.13*Math.cos(beat)*over*on;pose.footZ[1-out]-=.13*Math.cos(beat)*over*on;
  }
  pose.wide+=1.3*on*(.6+.4*over);pose.tilt-=s*.34*on*over*Math.cos(t*5);pose.lean+=.24*on*over;pose.crouch+=.16*on;
  pose.arms+=.75*on;pose.twist+=.35*Math.sin(beat*.5)*over*on;pose.hipX+=s*.04*on*over;
}
