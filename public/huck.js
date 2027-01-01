/* Knuckle hucks: low, slow tricks over the rounded edge of a landing, or off a roller. Read off film of contests and local parks (docs/knuckles.md).
   Nothing here makes you float. Past a knuckle the snow drops away almost as fast as you do, so a small pop stays low for a second or more.
   What a rider does with that second:
     trail   -1 to 1   the end you were pressing stays tipped down to the snow, + the nose
     skim     0 to 1   that end is scraping
     hands    0 to 1   laid back with a hand on the snow on skis, both hands down in front on a board
     handSide -1 to 1   which hand, + the left (0 on a board is both)
     tips     0 to 1    thrown back to one side on skis: both tips stood up, the tails on the snow, one arm high
     handFront -1 to 1  reaching in front or thrown back, on both hands on skis
     cork    -1 to 1    tipped off to the inside of a butter that is turning
     pike     0 to 1    folded over the end you just drove into the snow, legs still long
     furl     0 to 1    rolled up in a ball
   These are plain numbers, so replays, ghosts and friends' screens draw the same thing. `huck` keeps the tally until you land. */
import { hard } from './help.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt));
export const HUCK={over:false,crest:null,trail:0,skim:0,hands:0,handSide:0,handFront:0,tips:0,cork:0,thrown:null,face:1,furl:0,pike:0,huck:null,lastHuck:null};
export const SOFT=.72;     // share of a full pop used here: legs only, no ramp to push against
export const LOW=1.15;     // metres over the snow a hand can still get down from
const STEEP=.6, GRAZE=.07; // most an end tips down, in radians, and how near the snow counts as touching
// The knuckle or roller you are on, from where it starts to climb.
// A mound as big as this rolls over like a knuckle. Smaller ones are still bumps you pop off any way you like.
const WHALE=1.6;
export const lipOf=f=>f.kind==='mound'?f.r*.85:f.lip;
export const crestAt=(p,course)=>course.open?null:course.features.find(f=>(f.kind==='knuckle'?p.s>f.s+f.lip*.35:f.kind==='mound'?f.h>=WHALE&&p.s>f.s+f.r*.4&&Math.abs(p.x-f.x)<f.r*.6:f.kind==='roller'&&p.s>f.s)&&p.s<f.s+f.end&&Math.abs(p.x-f.x)<f.width/2+1)||null;
// Called as you leave the snow, while the press is still there to read.
export function leave(p,popped){
  p.over=!!p.crest;p.trail=p.over&&p.loaded?p.loaded:0;p.skim=0;
  p.thrown=null;p.face=1;p.furl=p.pike=0;
  p.huck=p.over?{name:p.crest.name||'',from:p.yaw-(p.loaded?p.pivotTurn:0),butter:p.loaded,first:Math.round(p.pivotTurn/Math.PI)*180,popped,skim:0,end:0,drag:0,high:0,pushed:false}:null;
}
export const reaching=p=>p.over&&!p.thrown&&p.held&&!p.carry&&(p.sector===null||p.sector==='rest')&&!p.slip&&p.airTime>.1&&p.left>.3&&Math.abs(p.flip)<4&&Math.abs(p.pitch)<1;
// One step in the air. `clear` is how far the feet are over the snow.
export function floatOver(p,clear,dt){
  const h=p.huck;if(!h||p.slip){p.trail=p.skim=0;p.hands=follow(p.hands,0,12,dt);p.cork=follow(p.cork,0,12,dt);return;}
  h.high=Math.max(h.high,clear);
  if(p.thrown){ // the tips are the last thing to leave the snow
    const on=p.airTime<.4&&clear-p.skiHalf*Math.abs(Math.sin(p.pitch))<GRAZE;p.skim=follow(p.skim,on?1:0,on?30:14,dt);p.trail=follow(p.trail,0,12,dt);p.hands=p.cork=0;return;
  }
  const down=reaching(p)&&clear<LOW&&(h.drag<.75||p.hands<.1); // arms only hold you up for so long
  // How long that takes goes by how much air there is: nobody rushes a hand down over a long knuckle. Coming up, you are upright in time to land.
  const air=p.airTime+p.left;p.hands=clamp(p.hands+(down?dt/clamp(air*.34,.24,.48):-dt*Math.max(1/clamp(air*.34,.26,.46),p.hands/Math.max(.1,p.left-.05))),0,1);
  // The left stick says which hand, and whether it goes down in front of you or behind. Where the stick was as you reached is what counts.
  if(down&&(p.hands<.75||Math.abs(p.gas)>.4&&!h.butter)){
    const out=Math.hypot(p.move,p.gas)>.35, front=out&&Math.abs(p.gas)>.35?Math.sign(p.gas):0, side=out&&Math.abs(p.move)>.35?Math.sign(p.move):p.board&&front>=0?0:Math.sign(p.handSide)||1;
    const up=!p.board&&front<0&&Math.abs(p.move)>.35?1:0;p.tips=p.hands<.05?up:follow(p.tips,up,12,dt);
    if(p.hands<.05){p.handSide=side;p.handFront=front;}else{p.handSide=follow(p.handSide,side,12,dt);p.handFront=follow(p.handFront,front,12,dt);}
  }
  // A butter that keeps turning rolls a little off axis to the inside, and comes back up to land.
  p.cork=follow(p.cork,h.butter&&!down&&p.left>.38&&Math.abs(p.spin)>2.5?Math.sign(p.spin):0,p.left>.38?5:9,dt);
  if(p.hands>.7&&clear<.95){h.drag+=dt;h.hand=handName(p);p.v=Math.max(0,p.v-.9*dt);}
  else if(!down&&h.drag>.15&&!h.pushed){h.pushed=true;p.vy+=.45;} // the push off the hand is what brings you upright again
  // The stick forward or back keeps that end down. Let go and it comes up by itself.
  const ask=!down&&Math.abs(p.gas)>.25&&Math.abs(p.move)<.8*Math.abs(p.gas)&&(p.dipFree||h.butter)?Math.sign(p.gas):0;
  // Out of a turning butter it stays down for the first half turn, then the body closes up and the ends level out.
  p.trail=follow(p.trail,p.left<.16&&!ask?0:ask,ask?9:p.airTime<(h.butter?.5:.3)&&p.left>.2?1:6,dt);
  const end=clear-p.skiHalf*Math.abs(Math.sin(p.pitch));
  const on=Math.abs(p.trail)>.25&&end<GRAZE&&clear<p.skiHalf*Math.sin(STEEP)+GRAZE;
  p.skim=follow(p.skim,on?1:0,on?30:14,dt);
  if(on){h.skim+=dt;h.end=Math.sign(p.trail);p.v=Math.max(0,p.v-.5*dt);}
}
/* ---------- going over ----------
   A press is a lever. Drive into the loaded end as you pop and your body carries on over it, so you leave the snow already turning.
   What you left with is all you get: you spend it by rolling up small to turn quickly or opening out to turn slowly.
     stick still pushed into the end you loaded   over that end: a front flip off the nose, a back flip off the tail
     ... and out to a side as well                the same, off axis: a misty off the nose, a rodeo off the tail
     stick pulled the other way                   away from that end: corks and back flips off the nose, bios off the tail
     stick eased off, or no pop                   you stay low, with that end hanging to the snow
   All of it counts from which way you face, so after half a turn on the noses "forward" is still over your toes, up the hill. */
const FULL=2*Math.PI, QUICK=10.6, wrapPi=a=>a-Math.PI*Math.round(a/Math.PI);
export const ROOM=.74;      // seconds of air it takes to go over once
const HOLD=.3;              // keep driving this long and you go round twice, if there is air for it
const fits=(p,n)=>(n*FULL-Math.abs(p.pitch))/Math.max(.05,p.left-.16)<QUICK;
const SHOVE=.72; // all the way: a held key leans you .74 in a press
export function heave(p,room){
  const h=p.huck, end=p.loadedAs||0, out=Math.hypot(p.move,p.gas), into=p.gas*end;
  if(!h||!p.popped||!end||out<SHOVE||out>1.1||Math.abs(p.gas)<.45)return; // two keys at once reach past a stick's edge: that is the plain turning butter
  p.face=Math.cos(p.yaw-p.turn)<0?-1:1;
  if(into<0){if(room<.8)return;p.trail=0;p.flipReady=p.spinReady=true;p.flip=p.gas*p.face*3;h.away=true;return;}
  if(room<ROOM)return;
  const dir=end*p.face, side=Math.abs(p.move)>.42?Math.sign(p.move):0;
  p.thrown={dir,side,n:1,held:0,from:-wrapPi(p.yaw-p.turn),face:Math.round((p.yaw-p.turn)/Math.PI)};p.trail=0;p.flip=dir*4.5;p.axis=p.thrown.from;p.axisGoal=0;p.shoulder=false;
}
// Snowboarders have their own words for going straight over the end you pressed.
export const overName=(board,low,flips,sw)=>board&&!low.first&&!low.turned&&Math.abs(flips)===1&&flips*(sw?-1:1)===low.butter?(low.butter>0?'Tamedog':'Wildcat'):'';
// One step of it. The turn is spread over the air you have, so you open out just before the snow comes up.
export function goOver(p,dt,able=1){
  const T=p.thrown, out=Math.hypot(p.move,p.gas)>.45, free=hard(p,'air')>=2;
  if(T.held>=0)T.held=out&&p.gas*p.face*T.dir>.3?T.held+dt:-1;
  if(!free&&T.n===1&&T.held>HOLD&&p.pitch*T.dir<4.4&&fits(p,2))T.n=2;
  if(T.side===0&&Math.abs(p.move)>.42&&Math.abs(p.pitch)<1.4)T.side=Math.sign(p.move);
  const rem=T.n*FULL-p.pitch*T.dir, time=Math.max(.05,p.left-.16);
  const rate=free?(out&&p.airTime<p.left+p.airTime-.1?9.8:5.4):rem<.3?rem*9:clamp(rem/time,3,QUICK);
  p.flip=follow(p.flip,T.dir*rate,p.airTime<.25?16:9,dt);p.pitch+=p.flip*dt;
  // Twist comes from the shoulders and the arms, and only while there is still air under you.
  // A shoulder dropped to one side carries you round half a turn at least.
  const at=Math.round((p.yaw-p.turn+p.spin*.12)/Math.PI), to=T.side&&(at-T.face)*T.side<1?T.face+T.side:at, home=clamp((to*Math.PI-(p.yaw-p.turn))*(to===at?11:4),-12,12);
  p.spin=follow(p.spin,Math.abs(p.move)>.2&&p.left>.32?p.move*6.4*able:free&&p.left>.2?p.spin:home,Math.abs(p.move)>.2?6:p.left<.35?14:9,dt);p.yaw+=p.spin*dt;
  const over=rem>.9;p.axis=follow(p.axis,over?.55*T.side*-T.dir:0,over?5:9,dt);
  // Folded over the end first, then small, then long again to land.
  const done=clamp(1-rem/(T.n*FULL),0,1);
  p.pike=follow(p.pike,done<.34&&p.airTime<.45?1:0,p.airTime<.2?16:9,dt);
  p.furl=follow(p.furl,done<.2||p.left<.1?0:p.left>.3&&rem>1.1?(rate>7?1:.8):.42,done>.6?8:11,dt);
}
const handName=p=>p.tips>.5?'Tips up':p.board?p.handFront<-.5?'Layback':Math.abs(p.handSide)>.5?'One-hand drag':'Tripod':p.handFront>.5?'Front hand drag':p.handFront<-.5?'Two-hand drag':'Hand drag';
/* How far off straight you can come down and still ride it out, in radians. Low and gentle, the edges just slide round under you. */
export const FORGIVE=1.5;
export const kindly=(p,hit)=>p.over&&hit<3.6&&(!p.huck||p.huck.high<1.3);
// How far to tip, so the end only just reaches the snow.
export const tipTo=(p,clear)=>Math.sign(p.trail)*Math.min(STEEP*Math.min(1,Math.abs(p.trail)*1.5),Math.asin(clamp((clear+.03)/p.skiHalf,0,.95)));
/* What it was called and what it earned, or null when there was nothing to it. `yaw` is which way you face as you touch down.
   A butter and the spin after it count as one trick, the way riders count them. */
export function tally(p,yaw){
  const h=p.huck;if(!h)return null;
  const sw=Math.cos(h.from)<0, turned=Math.round((yaw-h.from)/Math.PI)*180, parts=[];let points=0;
  const end=h.butter||h.skim>.2&&h.end, say=(end>0?'nose':'tail')+(turned&&h.butter?' butter '+Math.abs(turned)+'°':h.skim>.2?' drag':' press');
  if(end)parts.push((sw?'Switch ':'')+say);
  if(h.drag>.12){parts.push(h.hand);points+=140+Math.round(Math.min(.7,h.drag)*300);}
  if(h.skim>.12)points+=Math.round(Math.min(1.2,h.skim)*150);
  const low=h.popped&&!p.thrown&&p.airTime>.6&&h.high<1.1;if(low)points+=Math.round(p.airTime*80);
  if(parts.length)parts[0]=parts[0][0].toUpperCase()+parts[0].slice(1);
  return {name:h.name,parts,points,butter:h.butter,first:h.first,turned,float:p.airTime,high:h.high,drag:h.drag,hand:h.hand||'',skim:h.skim,low};
}

/* ---------- the poses ----------
   Written like the ones in moves.js: shares of the rider's height, x left, y up from the soles, z the way the chest faces, a foot is
   [x, y, z, pitch, yaw, roll]. `lay` then tips the whole body, back on skis and forward on a board. */
const base={twist:0,tilt:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0};
// Sat deep and thrown back, almost flat, knees folded, one hand on the snow behind the shoulder and the other out for balance. Eyes on the hand.
const LAID={...base,hip:[0,.47,-.02],lean:.12,twist:.3,tilt:.1,look:.55,nod:-.1,lay:-1.2,hands:[[.33,.63,-.32],[-.36,.72,.12]],feet:[[.05,.17,.13,.72,0,0],[-.05,.15,.1,.72,0,0]],reach:.25,most:.54};
// Folded forward off the toes, both hands down in front, the board swinging round above them.
const TRIPOD={...base,hip:[0,.44,.0],lean:.5,nod:-.35,lay:.86,hands:[[.17,.55,.42],[-.17,.55,.42]],feet:[[0,.1,-.1,.3,0,0],[0,.1,-.1,.3,0,0]],reach:.34,most:.5};
// Skis: thrown right back on both hands, chest to the sky.
const BOTH={...LAID,lean:.02,twist:0,tilt:0,look:0,nod:.3,lay:-1.3,hands:[[.3,.64,-.33],[-.3,.64,-.33]],reach:.25};
// Skis: folded over the tips, both hands down in front, tails coming up behind.
const FRONT={...base,hip:[0,.45,-.04],lean:.62,nod:-.4,lay:.8,hands:[[.2,.5,.44],[-.2,.5,.44]],feet:[[.05,.13,-.14,-.3,0,0],[-.05,.13,-.14,-.3,0,0]],reach:.41,most:.5};
// Board: one hand down off the toes, the other arm thrown up and back.
const ONE={...TRIPOD,twist:.35,tilt:.15,look:.3,hands:[[.16,.54,.42],[-.46,.98,-.12]]};
// Board: sat back off the heels, laid out over the snow on one hand like a surfer.
const LAYBACK={...base,hip:[0,.46,-.04],lean:.08,twist:.35,tilt:.12,look:.5,nod:.05,lay:-1.12,hands:[[.32,.62,-.34],[-.3,.86,.3]],feet:[[0,.13,.13,.5,0,0],[0,.13,.13,.5,0,0]],reach:.26,most:.52};
/* Skis: both tips stood up side by side with the tails on the snow, sat back against them with the legs out ahead. One pole trails low, the other
   hand goes high. The knees are a little apart, the way no two legs are ever the same. */
const TIPS={...base,hip:[.03,.46,-.03],lean:.72,twist:.28,tilt:.34,look:-.1,nod:.2,lay:-.92,hands:[[.4,.5,-.16],[-.3,.98,.5]],feet:[[.045,.15,.2,-.4,0,0],[-.045,.17,.18,-.4,0,0]],reach:0,most:.5,tails:1};
const flip=k=>({...k,twist:-k.twist,tilt:-k.tilt,look:-k.look,hip:[-k.hip[0],k.hip[1],k.hip[2]],hands:[k.hands[1],k.hands[0]].map(([x,y,z])=>[-x,y,z]),feet:[k.feet[1],k.feet[0]].map(([x,y,z,a,b,c])=>[-x,y,z,a,-b,-c])});
const mix=(a,b,t)=>typeof a==='number'?a+(b-a)*t:Array.isArray(a)?a.map((v,i)=>mix(v,b[i],t)):Object.fromEntries(Object.keys(a).map(k=>[k,mix(a[k],b[k],t)]));
const LAID_R=flip(LAID), TIPS_R=flip(TIPS), ONE_R=flip(ONE), LAYBACK_R=flip(LAYBACK);
function handsDown(p){
  const s=clamp(p.handSide||0,-1,1), f=clamp(p.handFront||0,-1,1);
  if(!p.board){const k=s>.99?LAID:mix(LAID_R,LAID,(s+1)/2), g=f?mix(k,f>0?FRONT:BOTH,Math.abs(f)):k, t=clamp(p.tips||0,0,1);return t?{...mix({...g,tails:0},s>.99?TIPS:mix(TIPS_R,TIPS,(s+1)/2),t)}:g;}
  const k=s?mix(TRIPOD,s>0?ONE:ONE_R,Math.abs(s)):TRIPOD;return f<0?mix(k,mix(LAYBACK_R,LAYBACK,(s+1)/2),-f):k;
}
// `clear` is how far the feet are over the snow. The body comes down until the hands are on it, as far as a deep crouch goes.
export function dragging(p,clear,H,pivot){
  if(!(p.hands>.001))return null;
  // One thing after another, never all at once: the body folds first, the arm reaches as it comes down, and the hand is the last to arrive.
  const h=p.hands, k=handsDown(p), w=h*h*h*(h*(h*6-15)+10), late=clamp((h-.22)/.78,0,1), r=late*late*(3-2*late), by=[[.27,.5,.16],[-.27,.5,.16]];
  if(k.tails){ // the tails are what stands on the snow: as steep as there is room for, and the body no lower than that
    const c=Math.cos(k.lay), n=-Math.sin(k.lay), pv=pivot/H, half=(p.skiHalf||.85)/H, f=k.feet[0], boots=clear/H+pv+(f[1]-pv)*c+f[2]*n, sit=Math.max(-k.most,Math.min(0,half*.98-boots)), up=Math.asin(clamp((boots+sit-.01)/half,0,.97)), to=-(up+k.lay);
    const low={...k,feet:k.feet.map((v,i)=>v.map((q,j)=>j===3?q+(to-q)*k.tails:q)),w};low.sink=-Math.min(k.most,Math.max(0,(clear+pivot)/H-k.reach))*(1-k.tails)+sit*k.tails;
    low.hands=k.hands.map((v,i)=>v.map((q,j)=>by[i][j]+(q-by[i][j])*r));return low;
  }
  return {...k,hands:k.hands.map((v,i)=>v[1]>.8?v:v.map((q,j)=>by[i][j]+(q-by[i][j])*r)),w,sink:-Math.min(k.most,Math.max(0,(clear+pivot)/H-k.reach))};
}
/* Going over, seen from the side in film: chest flat along the thighs with the legs still long and the hands down by the snow, then knees to
   the chest and the hands low outside the shins, then long again. The hands never go up. */
const PIKE={...base,hip:[0,.5,-.13],lean:1.35,nod:.15,hands:[[.21,.2,.3],[-.2,.24,.27]],feet:[[.055,.03,.03,-.1,.03,0],[-.055,.03,-.03,-.1,-.03,0]]};
const BALL={...base,hip:[0,.47,-.12],lean:1.0,twist:.08,nod:.35,hands:[[.24,.33,.2],[-.25,.38,.16]],feet:[[.075,.2,.1,-.05,.1,.05],[-.075,.16,.02,.12,-.1,-.05]]};
export function balled(p){
  const a=clamp(p.pike,0,1), b=clamp(p.furl,0,1), w=Math.min(1,a+b);if(w<.001)return null;
  const s=w*w*(3-2*w);return {...mix(PIKE,BALL,b/(a+b)),lay:0,sink:0,w:s};
}
