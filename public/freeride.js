/* The ride itself, in real units: metres, seconds, kilograms and 9.81 m/s².
   s runs down the hill, x across it (positive is camera left), y is height. A rider on snow has a speed v along the
   skis and a direction `turn` away from straight down. In the air v is the level part of the speed and vy the rest.
   Small fixed steps (120 a second) keep contact with thin rails and sharp lips predictable. */
import './selfie.js';
import './cell.js';
import {HOPON,getOn,edgeOn,shouldersOn,hopPose,lookOn} from './hopon.js';
import { moveBody, applyBody } from './motion.js';
import { alive } from './alive.js';
import { EASY, calmDown, easyArms } from './easy.js';
import { PARKSKI, parkStance, parkSki, polesOnSteel } from './parkski.js';
import { HABIT, habits, habitOnSnow } from './habits.js';
import { IDLES } from './handling.js';
import {fluid,follow as follow_} from './fluid.js';
import { lounging } from './lounge.js';
import { shovelling } from './dig.js';
import { drive, sledding } from './sled.js';
import { deckAt } from './inside.js';
import { villageOf } from './village.js';
import { faceOf } from './feelings.js';
import { onFoot, busy, ground, city, slowed, strides, treadAt } from './onfoot.js';
import { handle, gripName, nextGrip, freeHand, sideOf, restingPlace, BESIDE, INFRONT } from './handling.js';
import { MOVES, blend, fall, tumbling, placed, posture, notice, bodyOf, hopping } from './moves.js';
import { PIECES, NAMES, SKIS, guessDin, strain, letGo, throwSki, tickThrows, gather, within, count } from './yard.js';
import { recoil, GIVE, THICK } from './ragdoll.js';
export { sit, crawl, hop } from './moves.js';
import { dial, grabInfo, orient, lay, laid, footed as stoodUp, limp, tipped, corked } from './rider.js';
import { turnHead, poseHead, front } from './neck.js';
import { moment, carry } from './steez.js';
import { realMotion } from './real.js';
import { HOPUP } from './edges.js';
import { FRESH, WIDE, legs, prepare, winding, twistOf, edgeOf, taller, windUp } from './takeoff.js';
import { RECOIL, unbend, recoilPose } from './recoil.js';
import { TREMOR, tremble, tremorPose } from './tremor.js';
import { UNDER, feelUnder, surfacePose, handsUp, pillow, grainOf } from './surfaces.js';
import { WHIP, LEAST, LONG, GLIDE, rate as turned, tuckNow, feelWhip, startWhip, fill, whipped } from './whip.js';
import { SIDEFLIP, startFlip, sideFlip, turnedAcross, squareYaw, flipName, many as lots } from './sideflip.js';
import { hard, grade, timing, levelNumber, AIM } from './help.js';
import { HUCK, SOFT, LOW, crestAt, lipOf, leave as leaveCrest, reaching, kindly, FORGIVE, floatOver, dragging, tipTo, tally, heave, goOver, balled, overName } from './huck.js';
import { wallRide, wallPop, wallPose } from './wallride.js';
import { HOP as HOP_ROUND, OFF, STAND, STEEL, skiGap, steelFeet, steelGap, steelPose, deckPose } from './steel.js';
import { JAM, stall, canStall, pushOff, jamClocks, link, jamPose } from './jam.js';
import { airForm, offSteel, laidOut } from './form.js';
import * as POLE from './poling.js';
import { SWEEP, pull, sweeping, swept } from './sweep.js';
import {FEET,askFeet,moveFeet,wedging,straddle,legShape,feetPose} from './feet.js';
import { SAVE, comeOff, roomOver, wobble, saving, handDown, shaken } from './save.js';
import { CATCH as CAUGHT, SKID, BACK, SAYS, start as catchIt, how as byWhat, skidding, catching, caught, canTrip, canSkid, canStep, canLandIt, canStagger, learning, sizeOf, letGoOf } from './catch.js';
import { FEET as GROUND, WIDE as LEDGE, feel, meet, rescued, lost as overGone, halves, hanging, footed } from './footing.js';
import { SPIN, rate, freeing, leaveFree, throwStyle, freeSpin, comeRound, landFree, freePose } from './freespin.js';
import { touching } from './roam.js';
import { TIGHT, STEEP, choppy, chopping, tighten, plunged, surfacing, calm, tightBody, chopAngle } from './chop.js';
import { pipeAt, enter, leave, ride, fly, takeoff, airName, PLANT, plantable, plant, planted, overHand } from './pipe.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const pi=Math.PI, deg=180/pi;
const wrap=(a,unit)=>a-Math.round(a/unit)*unit;
/* Snow and air. Drag areas are for a 1.75 m rider: about 0.6 m² standing tall and 0.33 m² in a tuck, close to published
   wind-tunnel ranges. Air is thinner at resort height. Friction is waxed bases on groomed snow, and plastic or steel underfoot. */
const G=9.81;let FALL=G; // what pulls you down in the air: less on a made-up mountain, see advance()
const AIR=1.0, TALL=.6, TUCK=.33, SNOW=.045, SLICK={rail:.07,box:.09};
const LEAN=.92; // a body can hold about 53° of lean, which is what limits how tightly you can turn at speed
const REACH=4;  // m/s² the legs can add by stretching to stay on the snow over a roller
const SPRING=26, PRESS=45; // m/s² the snow can push a body up with: bumps, and the smooth face of a jump. Anything sharper the legs take
const LAYOVER=-1.35; // how far a method lays you over, in radians
const KERB=1.5; // m/s: the most a touchdown against something rising sends you back up. From there the snow has to push
const FACE=.65; // share of a pop left at the end of a ramp, where the legs are already holding you up against it
/* Over a kink the steel drops away and the body flies on, so the legs stretch to keep the feet on it. LEGS is how far they reach, in metres, and SINK
   how fast a rider who sees the kink coming is already sinking into it, in m/s. Out of leg, you float. */
const LEGS=[.7,.6,.52,.4,.34], SINK=[1.6,1.5,1.3,.8,.7]; // full help, Beginner, Medium, Expert, none: see help.js
const ONTIME=1.45, SLOWEST=6.5, QUICKEST=9; // seconds a rider wants on a rail, and the speeds they come at it with, m/s: 23 to 32 km/h
const SCRUB=.1; // share of the speed into the ground that a landing also takes off your speed along it
const BODY=.5;  // metres either side of the feet that skis and legs smooth out
const QUICK=5.5; // m/s, about 20 km/h: below this skis stop in a wedge, above it they can be thrown sideways
const SWISH=.42, PAUSE=.3; // seconds one speed check takes, and the rest before the next while you keep the stick there
const ACROSS=1.4; // how far round the skis go in a full hockey stop: 80°
const LETGO=.45; // seconds after touching down that a stick still held back from the air is not yet a brake
const ahead=f=>f.s+f.off;
/* Rails usually point straight down the run. In free roam each has its own `way`. These say where someone is on a rail's own line: metres along
   from its start and metres to its left, and `spot` is the same as `along` but counted the way railY wants it. */
export const along=(f,p)=>f.way===undefined?p.s-f.s:(p.s-f.s)*f.c+(p.x-f.x)*f.n;
export const beside=(f,p)=>(f.way===undefined?p.x-f.x:(p.x-f.x)*f.c-(p.s-f.s)*f.n)-(f.side?f.side(along(f,p)):0);
const spot=(f,p)=>f.s+along(f,p);
function put(f,p,d,x){if(f.side)x+=f.side(d);if(f.way===undefined){p.s=f.s+d;p.x=f.x+x;}else{p.s=f.s+d*f.c-x*f.n;p.x=f.x+d*f.n+x*f.c;}}
function nudgeOff(f,p,dx){if(f.way===undefined)p.x+=dx;else{p.x+=dx*f.c;p.s-=dx*f.n;}}
const steels=(p,course)=>course.jibsAt?course.jibsAt(p.s,p.x):course.rails;
// How far you are heading to the left of a rail's own line, and turning `base` onto that line so that 0 is straight along it.
const askew=(f,p)=>(f.way===undefined?p.turn:wrap(p.turn+p.base-f.way,2*Math.PI))-slant(f,p);
// A curved rail bends away from that line: this is how far round to the left it points where you are. On it, `turn` follows the steel.
const slant=(f,p)=>f.slant?f.slant(along(f,p)):0;
// How far the skis or board are turned across the steel itself, on it or hopping over it.
const acrossSteel=p=>p.yaw-(p.rail?p.turn:p.railFlight?.way||0);
function lineUp(f,p){if(f.way===undefined)return;const by=wrap(f.way-p.base,2*Math.PI);p.base+=by;p.turn-=by;p.yaw-=by;p.startYaw-=by;}

export function spawn(course,s=0,x=0){
  return {level:'advanced',board:false,goofy:false,kg:84,tall:1,flick:false,gripTimer:0,approach:null,flex:.26,reach:0,airTime:0,sway:0,arm:.35,
    s,x,y:course?course.height(s,x):0,v:0,vy:0,turn:0,rate:0,grade:0,load:1,lie:0,going:false,heading:0,yaw:0,pitch:0,spin:0,flip:0,
    surface:'snow',rail:null,slideTime:0,centerTime:0,slid:0,review:null,reviewTime:0,settleYaw:0,settlePitch:0,layout:0,pressure:0,padPressure:0,pressV:0,sitBack:0,pressTime:0,loaded:0,
    pivotTurn:0,pivotRate:0,railFlight:null,float:false,drop:0,dropV:0,pedal:0,pedalV:0,shoulders:0,...FRESH,...HUCK,...SIDEFLIP,...WHIP,steered:false,...HOPON,...SAVE,...GROUND,...SPIN,...CAUGHT,...SWEEP,kick:0,steeled:0,stand:0,footL:.5,footR:.5,ball:0,setting:false,swap:null,...STEEL,...RECOIL,...TREMOR,...UNDER,...JAM,buzz:0,ripple:0,shock:0,
    soft:0,sink:0,sinkV:0,stopping:'',slash:0,plow:0,slashSide:1,check:0,pullTime:0,pullMost:0,
    touchAge:2,touchForce:0,absorb:0,fold:0,prepare:0,balanceArm:0,
    skiFlex:{left:0,right:0},skiHalf:.83,skiWidth:.088,edgeBias:0,skid:0,laid:0,railSupport:0,twin:null,
    runners:[{y:0,v:0},{y:0,v:0}],neck:0,head:null,spring:0,press:0,impact:0,phase:0,edge:0,brake:0,down:0,downSide:1,
    startYaw:0,fromRail:false,entry:0,chain:[],points:0,msg:'',ttl:0,sideTime:0,sideWay:0,oneSki:0,tapped:-1,crossing:0,leg:Math.max(0,(course?.legs||[]).findLastIndex(l=>l.s<=s)),buffer:0,cue:'',
    help:null,skins:0,goes:[],aided:0,turning:false,tucking:false,letGo:0, // help: which of the seven steps of help each skill is on (help.js). goes: goes at a skill nobody has read yet
    own:false,rooms:false,behind:0, // own: a person is steering, so nothing else may. rooms: the lodge doors work (inside.js). behind: which way their camera looks, measured from the trail
    base:0,swing:0,woods:0,on:-1, // free roam: which way the camera looks, how fast that turns, metres ridden through trees, and which trail you are on
    move:0,gas:0,weight:0,hand:0,held:false,grabbed:'',bank:0,tip:0,tipV:0,wob:0,missed:null,
    pipe:0,wall:0,u:0,goS:0,goX:0,goY:0,push:1,poling:false,pinL:-9,pinR:-9,...POLE.HARD,bite:0,offLip:0,heldTurn:0,toLip:null,...PLANT,
    axis:0,lean:0,stretch:0,tweaked:false,loose:false,foot:false,kit:null,haul:false,jog:false,fix:null,run:false,view:0,stride:0,spinReady:true,flipReady:true,gasReady:true,gasWait:0,settling:false,left:1,tickN:0,popped:true,slip:false,windup:null,
    grip:null,holds:{},grabs:[],bone:0,boned:[],sector:null,again:false,liftAt:-9,restFor:0,spent:false,carry:false,slide:0,
    low:false,lowTime:0,crouch:0,way:0,combo:0,noseReady:true,resume:false,from:[0,0],
    cell:'', // which phone is in that hand instead of the pole, if any
    pole:0,poleHand:0,poleTo:1,poleLen:1.2,poleX:0,poleY:0,poleZ:1, // a 360 camera on a pole: held by the left (1) or right (-1) hand, how long, and which way it points in body space
    ...MOVES, ...EASY, ...PARKSKI, ...HABIT, ...GIVE, ...TIGHT, ...FEET, knew:0, poles:true, // falling, sitting, crawling, hopping and noticing things: moves.js
    trace:null,style:null,dip:0,dipFree:false,manual:0,poise:0,poiseV:0,laid:0,fresh:false,wayWas:0,plain:false, // stick moves, landing into a press and holding it
    charge:0,popNow:false,balance:0, // for the screen and for vibration: how loaded the pop is, the best moment to let go, and how far off balance (past 1 you fall)
    done:false,time:0,stats:{top:0,air:0,drop:0,tricks:0,rails:0,best:0,bestName:'',falls:0}};
}
// A system gesture can take just the trick thumb. Never spring on cancel.
export function cancelTrick(p){
  Object.assign(p,{padPressure:0,flick:false,gripTimer:0,weight:0,hand:0,held:false,buffer:0,grip:null,sector:null,spent:false,carry:false,low:false,way:0,manual:0,combo:0,resume:false});
}
export function neutral(p){
  cancelTrick(p);Object.assign(p,{windup:null,pressure:0,move:0,gas:0});
}
// Track the approach separately from spin. A goofy rider faces camera left.
// Frontside/backside describes the approach, including when riding switch.
export function entryName(board,goofy,side,rotation,sw=false){
  const stance=sw?'Switch ':'';
  const face=board && side ? (side===(goofy?1:-1)*(sw?-1:1)?'Frontside ':'Backside '):'';
  if(rotation%180===0) return stance+face+(rotation?Math.abs(rotation)+'° on':'50-50');
  if(Math.abs(rotation)>90) return stance+face+(rotation>0?'Left ':'Right ')+Math.abs(rotation)+'° on';
  const tailFirst=side && Math.sign(rotation)!==side;
  return stance+face+(tailFirst?'Lipslide':board?'Boardslide':'Railslide');
}
/* How fast you can come at a rail and still slide all of it: long enough on it to do something, and slow enough for the legs to follow its kinks. */
const paces=new WeakMap();
export function paceFor(f,how='beginner'){
  const level=levelNumber(how);
  const kept=paces.get(f)||{};if(kept[level])return kept[level];
  let v=clamp((f.off-f.on)/ONTIME,SLOWEST,QUICKEST);
  for(;v>5;v-=.25){let gap=0, by=0, most=0;
    for(let d=f.on+BODY;d<f.off-BODY;d+=v/120){const g=(f.steel(f.s+d+.12)-f.steel(f.s+d-.12))/.24, c=1/Math.hypot(1,g), push=(v*c)**2*(f.steel(f.s+d+BODY)+f.steel(f.s+d-BODY)-2*f.steel(f.s+d))/BODY**2*c;[gap,by]=stretch(gap,by,push,c,grade(SINK,level),1/120);most=Math.max(most,gap);}
    if(most<grade(LEGS,level)*.85)break;}
  kept[level]=v;paces.set(f,kept);return v;
}
/* How far the body is above where the legs would like it (below it when they are folded), and how fast that grows, a moment later. `push` is how
   hard the steel would have to push: once that is less than nothing the body is flying, and the rider was already sinking when it began. */
function stretch(gap,by,push,c,sink,dt){
  const away=-(push+G*c);
  if(away<=0&&gap<=0&&by<=0)return [Math.min(0,gap+1.2*dt),0];
  if(!gap&&!by)by=-sink;
  by+=away*dt;gap+=by*dt;
  return gap<=0&&by<=0&&away<=0?[0,by]:[Math.max(-.22,gap),by];
}
/* Riding straight at a rail you slow down for it first, the way people do in a park: a speed check or two, then let them run for the last half second.
   It only touches your speed, never your line. Holding a tuck says you want the speed, and without help it is all yours. Gives m/s² of slowing. */
function settingUp(p,course){
  if(!p.own||hard(p,'rails')>1||p.gas>.35||p.v<5||p.surface!=='snow'||p.pipe||p.windup)return 0;
  let best=null, near=45; // up a bank of snow to a roof you need the speed for the climb as well
  for(const f of steels(p,course)){
    if(f.bonk||f.giant||f.edge||f===p.missed)continue; // nobody brakes for a window sill, and the giant rails of a made-up mountain are there to be taken flat out
    const d=f.on-along(f,p), way=askew(f,p);if(d<.5||d>near||Math.abs(way)>.25||Math.abs(beside(f,p)+Math.sin(way)*d)>f.w/2+(p.setting?1.6:.8))continue;
    near=d;best=f;
  }
  if(!best)return 0;
  if(p.board&&p.low&&near<p.v)return 0; // crouched for the pop, the board runs straight: a swish now would have you leaving the snow sideways
  if(course.features.some(f=>f.kind==='jump'&&f.s>p.s-1&&f.s+f.end<best.s+best.on&&!best.gap&&Math.abs(f.x-p.x)<f.width/2))return 0; // a jump comes first
  const flat=Math.max(paceFor(best,hard(p,'rails')),best.gap?9:0), want=best.bank?Math.sqrt(flat**2+2.4*G*best.bank.h):flat, left=Math.max(1,near-p.v*.5), need=(p.v**2-want**2)/2/left;
  if(p.v<=want||!p.setting&&need<1.8)return 0;
  return Math.min(need,7);
}
// The rail or box a pop would reach right now.
export function nearby(p,course){
  if(p.surface!=='snow')return null;
  let best=null;
  for(const f of steels(p,course)){
    const v=p.v*Math.cos(askew(f,p)), d=along(f,p), dx=Math.abs(beside(f,p));if(f.edge){const up=course.railY(f,Math.max(spot(f,p),f.s+f.on))-p.y;if(up>HOPUP||up<.12)continue;} // too high from here, or no step at all
    if(dx<1.85+f.w/2 && d>=f.on-v*(f.bonk||dx<.5&&p.own?.65:.55)-.3 && d<(f.bonk?f.on-v*.2:f.off-.3-v*.42) && (!best||dx<Math.abs(beside(best,p))))best=f;
  }
  return best;
}
function targetEntry(p,course){
  const f=nearby(p,course);
  if(!f||p.v<.6)return null;
  lineUp(f,p);
  const dx=-beside(f,p),side=Math.abs(dx)>.3+f.w/3?Math.sign(dx):0, how=hard(p,'rails'), catches=p.own?grade(AIM,how):how<=0?9:1.3; // a person is only helped onto steel they popped right next to
  return {f,side,x:-dx,dir:0,age:0,heading:p.heading,assisted:how<2&&Math.abs(dx)<catches+f.w/2};
}
// Assisted riders are steered onto the feature while they are in the air.
function guide(p,course,dt){
  const a=p.approach;
  if(!a)return;
  a.age+=dt;
  const f=a.f, top=course.railY(f,Math.max(spot(f,p),f.s+f.on));
  if(spot(f,p)>ahead(f)){p.approach=null;return;}
  if(!a.assisted)return;
  if(!a.dir && (a.hop?a.age>.13&&a.age<.32&&Math.abs(p.move)>.5:Math.abs(p.move)>.24)){a.dir=Math.sign(p.move);a.late=a.hop||p.board&&(hard(p,'rails')>0||p.own);}
  const remaining=(p.vy+Math.sqrt(Math.max(0,p.vy*p.vy+2*FALL*(p.y-top))))/FALL;
  // Stay on the approach side until the base clears the top.
  if(p.y>=top && a.clearAt===undefined)a.clearAt=a.age;
  const since=a.age-(a.clearAt??a.age), pops=p.board&&!a.hop&&p.vy*p.vy+2*FALL*(p.y-top)>0;
  a.skew??=p.turn-slant(f,p);a.across??=p.v*Math.sin(a.skew);
  const k=pops?clamp(a.age/Math.max(.001,a.age+remaining),0,1):a.clearAt!==undefined?clamp(since/Math.max(.001,since+remaining),0,1):0;
  /* A snowboarder goes sideways from the moment the board leaves the snow, at the speed the edge sent him off with, and only the last bit is
     feet reaching for the steel. Below the top there is steel in the way, so the board stays beside it until it is high enough. */
  let u=k*k*(3-2*k);
  if(pops){
    const far=(a.to||0)-a.x, m0=clamp(far?a.across*(a.age+remaining)/far:1,.8,2.2), m1=.55;u=clamp(m0*(k*k*k-2*k*k+k)+u+m1*(k*k*k-k*k),0,1);
    if(a.clearAt===undefined&&far)u=Math.min(u,Math.max(0,(Math.abs(a.x)-f.w/2-.24-.7*Math.abs(Math.sin(p.yaw-p.turn)))/Math.abs(far)));
  }
  // Turning across with a second one in reach, you come down on both, so there is no need to be over the middle of one.
  const across=(hard(p,'rails')<=0&&!p.own||a.dir)&&!f.bonk&&Math.abs(Math.sin(a.heading-(a.hop?0:pi/2)))>.8;
  const g=across&&!a.gap&&Math.abs(a.x)>f.w/2+.15&&other(p,course,f,pi/2,4,1);if(g){a.gap=true;a.to=resting(p,f,g,a.x);}
  put(f,p,along(f,p),a.x+((a.to||0)-a.x)*u);p.turn=slant(f,p);
  if(a.hop&&!a.dir){p.yaw=a.heading+p.turn;p.spin=0;}
  else if(!f.bonk&&(hard(p,'rails')<=0&&!p.own||a.dir)){
    const turn=a.dir||((p.board||f.box)?0:a.side||1);if(a.late){a.from=k;a.late=false;}
    // From one rail to the next: straight on it you turn a quarter, across it you swap right round.
    const w=a.hop||a.from?clamp((k-(a.from||0))/(1-(a.from||0)||1),0,1):k, e=w*w*(3-2*w);
    p.yaw=a.heading+p.turn+(pops?a.skew*(1-ease_(k*1.8)):0)+turn*pi*(a.hop&&Math.abs(Math.sin(a.heading))>.8?1:.5)*e;
    // Tap that way and then press it again and you carry on all the way round to a 270.
    if(a.dir&&!a.hop&&!a.more){if(Math.abs(p.move)<.24)a.tapped=true;else if(a.tapped&&p.move*a.dir>.24&&k<.7)a.more={k,left:turn*1.5*pi-turn*pi*.5*e};}
    if(a.more){const w=clamp((k-a.more.k)/(1-a.more.k),0,1);p.yaw=a.heading+p.turn+turn*1.5*pi-a.more.left*(1-w*(1.6-.6*w));}
    p.spin=0;
  }
}
/* Steel is solid. Come at the side or the end of it with your feet below the top and what counts is how fast you go into it, not how fast you go:
   brushing along it only turns you, but skis driven under it, into it or against a post stop dead while the rest of you keeps going. */
const TUCKED=.3; // m your knees can still lift your skis when the end of a rail comes at you
const TRIP=9.5; // m/s, and faster than this no foot is quick enough
const HEAD=2; // metres of room it takes to ride underneath
const CLIP=[4.4,3.6,3,2.5,2.2], ENDS=[.05,.08,.2,.2,.2]; // m/s into the steel
function clip(p,course,f,side,front){
  if(!p.own||p.missed===f&&p.save>0||p.din>50||p.slip||p.slipOff||p.straddle||p.tumble||p.foot||p.done)return false;
  const off=askew(f,p), into=p.v*(front?Math.cos(off):Math.max(0,-side*Math.sin(off)))/(course.cushion||1); // made-up mountains are kinder
  if(into<grade(CLIP,hard(p,'rails'))||f.giant&&course.railY(f,f.s+clamp(along(f,p),f.on,f.off))-course.height(p.s,p.x)<.6)return false; // skis glance off the ends of giant rails, which lie across the trails half in the snow
  // The end of a low one only trips you: a foot goes out, you lose half your speed and carry on beside it.
  if(front&&p.surface!=='air'&&into<TRIP&&course.railY(f,f.s+f.on)-course.height(p.s,p.x)<.5){
    p.missed=f;wobble(p,.8,side);p.v*=.5;p.chain=[];p.bank=p.entry=0;p.impact=Math.max(p.impact,.5);announce(p,'Tripped on the end');did(p,'rails',false,0);return false;
  }
  if(p.surface!=='air'&&canTrip(p,into,course.railY(f,f.s+clamp(along(f,p),f.on,f.off))-course.height(p.s,p.x))){ // slow enough: a hand or a pole on it, a few quick steps, and on along it
    p.missed=f;if(!front)p.turn-=off*.8;keepUp(p,byWhat(p),front?Math.sign(beside(f,p))||1:side,front?.4:.4+.35*Math.cos(off));return true;
  }
  const came=motionOf(p,course);came.tripped=.12;
  did(p,'rails',false,0);
  const v=p.v, air=p.surface==='air';p.missed=f;if(!fall(p,Math.max(v,7.2),into*.8,front?Math.sign(beside(f,p))||1:side,course,came)){wobble(p,.8,side);p.v*=.6;return false;}
  if(!air)finishButter(p,true);
  p.v=v;p.stats.falls++;p.chain=[];p.bank=p.entry=0;p.impact=1;p.approach=p.railFlight=null;p.float=false;down_(p,course);
  announce(p,front?'Into the end of it':p.board?'Clipped your board':'Clipped your skis');return true;
}
// A hop on a curved rail follows the bend, because you jump the way it goes. Not once you are leaving it.
function round_(p,s,x){
  const F=p.railFlight, f=F.rail, d=along(f,p);if(F.exit||F.off||p.slip||p.approach||d>f.off)return;
  put(f,p,d,beside(f,{s,x}));const by=f.slant(d)-F.way;F.way+=by;p.turn+=by;p.yaw+=by;p.startYaw+=by;
}
// Skis and boards can't pass through the side of a feature.
function guardEdges(p,course,oldX,oldS){
  if(p.rail||p.straddle)return;
  const span=Math.abs(Math.sin(p.yaw))*.7+(p.board?.14:.19)*Math.abs(Math.cos(p.yaw));
  for(const f of steels(p,course)){
    if(f.edge)continue; // the wall under it does that, see boxed() in rooms.js
    const d=along(f,p);
    if(d<f.on||d>f.off+.2||p.y>=course.railY(f,f.s+d)-.04||!f.solid&&!f.ledge&&course.railY(f,f.s+d)-(f.box?.3:f.w)-p.y>HEAD)continue; // over it, or under it
    if(p.fromRail && p.surface==='air' && d>=f.off-.1)continue;
    const at=beside(f,p), side=Math.sign(beside(f,{s:oldS,x:oldX}))||Math.sign(at)||1, limit=f.w/2+.05+span;
    if(at*side>=limit)continue;
    const front=along(f,{s:oldS,x:oldX})<f.on;
    // Nearly high enough: the knees come up and you scrape on over the end of it.
    const short=course.railY(f,f.s+d)-p.y;
    if(front&&!f.bonk&&p.surface==='air'&&!p.slip&&short<TUCKED/2&&p.vy>-1.2&&Math.abs(at)<grip(f)/2+.3&&Math.abs(askew(f,p))<.5){
      p.y=course.railY(f,spot(f,p));p.v*=1-.35*short;contact(p,course,f);if(p.rail){p.tipV+=(Math.sign(p.tip)||1)*short;p.impact=Math.max(p.impact,.3+short);return;}
    }
    if((!front||Math.abs(at)<f.w/2+grade(ENDS,hard(p,'rails')))&&clip(p,course,f,side,front))return;
    const off=askew(f,p);put(f,p,d,side*limit);const by=side*Math.max(.03,off*side)-off;p.turn+=by;p.yaw+=by;p.startYaw+=by; // skis and all
    if(p.surface==='snow' && !p.missed && d<f.off-3 && !p.slip){announce(p,f.bonk?'Pop to tap it':'Pop to get on');p.missed=f;if(!f.bonk)did(p,'rails',false,0);}
  }
}
/* The pop pad. On snow and steel, holding it bends the legs and lifting it pops: a quick tap is a quick pop, a longer hold
   springs higher. While it is held, the steering stick loads an end: back is a tail press, forward a nose press, and
   sideways then turns you around that end. Slide the thumb out and it pops straight into that grab. In the air the pad is
   a dial seen from above. A thumb on glass can also press with this pad alone, see thumbPad. */
// A press this close to landing, in seconds, is meant for the snow: it pops as you touch down, or crouches if you are still holding.
export const SOON=.3;
// Letting go this many seconds before the lip is a perfect pop, or still a good one.
export const PERFECT=.13, GOOD=.26;
const LATE=.13; // and this long after it, there is still something to push off
// Riders on a help step have a window of their own, wider or narrower. Everyone else has the one above.
const PLAIN={perfect:PERFECT,good:GOOD,late:LATE}, clockOf=p=>p.help?timing(hard(p,'pop')):PLAIN;
// One go at a skill, for whoever is learning from it (help.js). Only noted for a person on a help step.
function did(p,skill,ok,by,aided=false){if(p.own&&p.help&&p.goes.length<20)p.goes.push({skill,ok,by,aided});}
export function loadPad(p,x,y,course,tweak=false){
  if(p.foot||p.fix||p.seated)return;
  const sliding=p.held, far=Math.hypot(x,y);
  if(p.surface!=='air'){
    if(p.spent)return;
    p.hand=x;p.weight=y;
    if(!sliding){p.held=p.flick=true;crouch(p);p.from=[x,y];}
    else if(p.low&&far>.42&&Math.hypot(x-p.from[0],y-p.from[1])>.4)spring(p,course);
    return;
  }
  if(!sliding){
    p.carry=false;p.again=p.airTime-p.liftAt<.38;p.sector=null;p.restFor=0;
    if(p.float)p.buffer=.4; // over a kink, a pop waits for the steel
    else if(!p.popped && p.airTime<clockOf(p).late && !p.fromRail){ // a hair late off the lip still helps a little
      latePop(p);p.carry=true;
    } else if(p.left<SOON && p.airTime>.1 && far<.42)p.buffer=SOON;
  }
  p.held=true;p.hand=x;p.weight=y;
  if(far>.42)aimGrab(p,Math.round(Math.atan2(x,y)/(pi/4)+8)%8,tweak);
  else p.tweak=tweak;
}
/* The pop pad under a real thumb. The middle pops. Up or down is a press: touch Nose or Tail, or put the thumb down anywhere and push
   it straight up or down. Lifting out there lets the end back down and never pops. Back in the middle it is a held pop again.
   Sideways still pops into a grab, and in the air it is the same dial as for everyone. */
const NOSETAIL=.5, PUSHED=.42, MIDDLE=.25, UPRIGHT=1.2;
export function thumbPad(p,x,y,course){
  if(p.foot||p.fix||p.seated)return;
  const snow=p.surface!=='air', far=Math.abs(y), first=!p.held;
  if(p.padPressure){
    if(!snow||Math.hypot(x,y)>MIDDLE){if(far>MIDDLE)p.padPressure=Math.sign(y)*Math.max(.8,far);return;}
    p.padPressure=0;
  }else if(snow&&!p.plain&&!p.spent&&(first||p.low)&&far>UPRIGHT*Math.abs(x)){
    if(far>(first?NOSETAIL:PUSHED)&&(first||Math.hypot(x-p.from[0],y-p.from[1])>.3)){
      Object.assign(p,{held:false,flick:false,low:false,hand:0,weight:0,padPressure:Math.sign(y)*Math.max(.8,far)});return;
    }
    if(!first){p.hand=x;p.weight=y;return;} // on its way up or down, and not there yet
  }
  loadPad(p,x,y,course);
}
function latePop(p){did(p,'pop',false,-p.airTime);p.popped=true;p.vy+=power(p)*.55;announce(p,'Late pop');}
// Rolled off the end of a rail a moment before you let go: there is still a push in it, enough to reach the next one if it is close.
function lateHop(p,course){
  const f=onward(p,course,p.railFlight.rail), t=p.airTime;p.railFlight.auto=false;
  p.vy+=f&&hard(p,'rails')<3?clamp(reachFor(p,course,f,power(p),Math.max(1.6,p.v))-p.vy+p.v*p.grade,0,SPRUNG):power(p)*.55;p.resume=false;p.airTime=t;announce(p,'Late pop');
}
function crouch(p){p.low=true;p.lowTime=0;p.noseReady=p.gas<.3;}
function spring(p,course){
  if(p.way)p.gasReady=false; // the stick was loading the tail, so it must not brake until it has been let go
  p.low=false;p.way=p.combo=0;pop(p,course);
}
// `tweak` goes straight to the bigger version, the one a double tap gives.
function aimGrab(p,sector,tweak=false){
  if(sector===p.sector && (!tweak||p.tweaked))return;
  const both=tweak || p.again && sector===p.lastSector;
  if(sector!=='rest')p.buffer=0; // it was a grab after all
  p.tweaked=both;
  p.sector=p.lastSector=sector;p.again=false;
  const {rest,ring}=dial(p.board), pair=sector==='rest'?rest:ring[sector], third=pair[2]&&(tweak===2||!tweak&&both&&p.lastGrip===pair[1]);
  p.grip=p.lastGrip=SELFIE.free(p,pair[third?2:+both]);p.gripTimer=.3;
  // The first tap of a double tap isn't a grab of its own.
  const first=SELFIE.free(p,pair[0]);
  if(both && first!==p.grip && p.grabs.at(-1)===grabInfo(p.board,first))p.grabs.pop();
  if(third && p.grabs.at(-1)===grabInfo(p.board,pair[1]))p.grabs.pop();
}
// Names the grab a second tap would give, for the on-screen hint.
export function doubleTap(p){
  if(p.sector===null||!p.grip)return '';
  const {rest,ring}=dial(p.board), next=SELFIE.free(p,(p.sector==='rest'?rest:ring[p.sector])[p.sector==='rest'&&p.grip===rest[1]&&rest[2]?2:1]);
  return next===p.grip?'':grabInfo(p.board,next).name;
}


// Which way you are going on the map. In free roam `base` is the way down from where you are, and `turn` is measured from it.
const going=p=>p.turn+p.base;
function announce(p,msg){p.msg=msg;p.ttl=1.65;}
/* The story (story.js) can hold its rider back a little: `p.knack` has a share of 1 for each skill, where 1 is the ride as it always is.
   Nobody else has one. `p.feat` is the last thing landed, a new object each time, for whoever keeps count. */
// `p.gear` is the same for the skis or board someone rides (feel in shapes.js). It goes a little either side of 1, and is missing without a setup.
const knack=(p,k)=>(p.knack?.[k]??1)*(p.gear?.[k]??1);
// You stay up (catch.js): the trick is gone and so is a good part of your speed.
function keepUp(p,kind,side,keep,hold){p.v*=keep;p.chain=[];p.bank=p.entry=0;p.windup=null;catchIt(p,kind,side,hold);if(!skidding(p))wobble(p,p.board?.85:.4,side);announce(p,SAYS[kind]);}
const WALL={launch:(...a)=>launch(...a),contact:(...a)=>contact(...a),power:p=>power(p),say:(p,t)=>announce(p,t),trickName:(...a)=>trickName(...a)}; // what wallride.js needs from here
const power=p=>knack(p,'pop')*(2.25+.95*clamp(p.spring+.85*p.crouch,0,1.2)+.42*Math.abs(p.press)+(p.board?0:.25*p.sitBack))*(p.loose?.65:1);
// How long until the skis touch down, and how steep it is there.
export function landing(p,course){
  const vs=p.v*Math.cos(going(p)), vx=p.v*Math.sin(going(p)), cb=Math.cos(p.base)*.4, sb=Math.sin(p.base)*.4;
  let t=0;const g=G*(course.float||1), most=course.made?9:4;
  for(;t<most;t+=.05){const y=p.y+p.vy*t-g*t*t/2;if(t>.02&&y<=course.height(p.s+vs*t,p.x+vx*t))break;}
  const s=p.s+vs*t;
  return {left:Math.max(0,t-.025),grade:(course.height(s+cb,p.x+vx*t+sb)-course.height(s-cb,p.x+vx*t-sb))/.8};
}
/* How far you pull the stick down picks the stop. A little is a speed check: a quick swish across the hill and back, again and again
   while you hold it. Half way is a slow pizza. All the way at speed throws the skis sideways into a hockey stop. A quick flick is one
   speed check. Pulling a little while you steer hard only skids the turn. */
function chooseStop(p,dt,course){
  if(skidding(p)){p.stopping='';p.check=p.pullTime=p.pullMost=0;const k=p.stum;p.slash=follow(p.slash,p.stumKind===SKID?p.stumSide*k:0,14,dt);p.plow=follow(p.plow,0,9,dt);p.brake=follow(p.brake,.85*k,14,dt);return;}
  let pull=p.gasReady&&!p.way?Math.max(0,-p.gas):0;const was=p.stopping, feet=wedging(p);
  let to='';
  if(pull>.2){
    p.pullTime+=dt;p.pullMost=Math.max(p.pullMost,pull);
    if(was!=='hockey'&&choppy(p,pull,course))to='chop'; // steep: short hard turns straight down it
    else if(was==='hockey'?pull>.66:pull>.84&&p.v>(p.steep>STEEP?1.2:QUICK))to='hockey';
    else if(p.v<QUICK*(was==='check'?.7:1)||pull>(was==='check'?.55:.48))to=p.mono?'hockey':'pizza'; // no wedge on one board
    else if(Math.abs(p.move)>pull)to='skid';
    else to=p.pullTime>.1?'check':'';
  }else{
    if(p.pullMost>.42&&p.pullTime<.28&&was!=='hockey'&&p.v>4&&p.check<=0)swish(p);
    p.pullTime=p.pullMost=0;
  }
  if(feet>.05&&to!=='hockey'&&to!=='chop'){to='pizza';pull=Math.max(pull,feet);} // the feet turned against each other, see feet.js
  if(to==='check'&&p.check<=-PAUSE)swish(p);
  if(to==='hockey'&&was!=='hockey')p.slashSide=sideways(p);
  if(to==='hockey')p.check=0;
  p.check=Math.max(-PAUSE,p.check-dt);
  p.stopping=to||(p.check>0?'check':'');
  const chop=chopping(p,to==='chop',pull,dt);
  if(chop&&to!=='hockey'){p.check=Math.min(p.check,-PAUSE*.5);p.slash=follow(p.slash,chop.slash,26,dt);p.plow=follow(p.plow,to==='pizza'?pull:0,7,dt);p.brake=follow(p.brake,chop.brake,18,dt);return;}
  const wave=p.check>0?Math.sin(pi*p.check/SWISH):0, deep=1-.22*ridden(p);
  const across=to==='hockey'?1:wave*.72, fast=to==='hockey'?10:16;
  p.slash=follow(p.slash,p.slashSide*across*deep,across?fast:9,dt);
  p.plow=follow(p.plow,to==='pizza'?pull:0,7,dt);
  p.brake=follow(p.brake,to==='hockey'?1:Math.max(wave*.85,to==='check'?.12:pull),to==='hockey'||wave?11:7,dt);
}
function swish(p){p.check=SWISH;p.slashSide=sideways(p);}
// Steer to pick the side. Carry on round if you are already turning. Otherwise it is the other side from last time.
// Riding backwards on skis, you swing them round to the side you are already looking over, so your eyes never leave the hill.
const sideways=p=>!p.board&&Math.cos(p.heading)<0&&p.neck&&!p.peek?Math.sign(p.neck):Math.abs(p.move)>.2?Math.sign(p.move):Math.abs(p.turn)>.15?Math.sign(p.turn):-p.slashSide;
// In the air, on steel or on foot there is nothing to brake against.
function endStop(p,dt){p.stopping='';p.check=p.pullTime=p.pullMost=0;p.slash=follow(p.slash,0,12,dt);p.plow=follow(p.plow,0,12,dt);p.sink=follow(p.sink,0,9,dt);p.sinkV=0;p.soft=follow(p.soft,0,4,dt);calm(p,dt);}
// Which way the equipment points, measured from where it would be if you let it run. Boards always stop on the heels, facing down the hill.
export const stopAngle=(p,board=p.board)=>p.surface==='air'||p.rail||p.foot?0:board?p.chop>.02?chopAngle(p):
  1.35*clamp(Math.abs(p.slash)+p.plow,0,1)*(p.toes?-1:1)*(p.goofy?-1:1)*(Math.cos(p.heading)<0?-1:1)*clamp(p.v/2+Math.abs(p.slash),0,1):p.slash*ACROSS;
// A butter turns around the weighted end. Let the bases settle in the nearest
// direction of travel on release. Popping carries the angular momentum away.
function finishButter(p,popping){
  if(p.loaded){
    p.hold={end:p.loaded,time:p.pressTime}; // for anyone timing presses
    const turns=Math.round(p.pivotTurn/pi), name=(p.loaded>0?'Nose':'Tail')+' butter'+(turns?' '+Math.abs(turns)*180+'°':'');
    const pts=60+Math.round(Math.min(2,p.pressTime)*45)+Math.abs(turns)*150;
    if(popping){p.chain.push(name);p.bank+=pts;}
    else {
      p.feat={kind:'butter',name,score:pts,spun:Math.abs(turns)*180,flips:0,grab:'',air:0,off:0,centre:null,pipe:false};
      p.points+=pts;p.stats.tricks++;announce(p,name+'  +'+pts);
      if(pts>p.stats.best){p.stats.best=pts;p.stats.bestName=name;}
    }
  }
  p.pressTime=0;p.loaded=0;p.pivotTurn=p.pivotRate=0;
}
// A finished run brakes by itself, unless you may ride on into the village (`onward`, set by world.js). `halt` brakes you to a stop because you asked to step out.
const stopped=p=>p.done&&(!p.onward||p.halt);
// Pop held plus the stick: back loads the tail, forward the nose. Once an end is loaded the stick can swing round to the
// side to turn, and centring it lets the end back down. Someone already tucking when they press pop stays in their tuck
// until they let the stick go, so a crouch before a jump never turns into a nose press.
function stance(p,dt){
  const on=p.low&&p.held&&p.surface!=='air'&&!p.foot&&!p.fix&&!p.down&&!stopped(p);
  p.crouch=follow(p.crouch,on?1:0,on?7:9,dt);
  if(on)p.lowTime+=dt;
  if(p.gas<.25)p.noseReady=true;
  const size=Math.min(1,Math.hypot(p.move,p.gas)), was=p.way;
  // Landing with the stick a little forward or back carries on into a press, with no need to hold pop.
  const manual=p.manual&&p.surface==='snow'&&!p.foot&&!p.fix&&!p.down&&!stopped(p);
  if(!on&&!manual||p.windup||p.v<1.2)p.way=0;
  else if(!p.way){if(p.gas<-.35||p.gas>.35&&p.noseReady)p.way=Math.sign(p.gas);}
  else if(size<.22)p.way=0;
  else if(p.gas*p.way<-.45&&Math.abs(p.pivotTurn)<.5)p.way=-p.way;
  if(was&&!p.way)p.gasReady=Math.abs(p.gas)<.25;
  p.manual=manual?p.way:0;
  p.combo=p.way*clamp((size-.1)/.6,0,1);
}
/* Holding a press by hand, the way you hold a manual. The sweet spot is a little past half way on the stick. Further out you tip over
   the end, less and you sink back down. Flat snow steadies you. The steeper it gets, the more it wants to throw you. */
const SWEET=.62;
function poise(p,dt){
  const by=p.combo?p.way:Math.sign(p.padPressure||p.pressure), up=by&&p.surface==='snow'&&!p.down&&p.press*by>.45;
  if(!up){p.poise=follow(p.poise,0,9,dt);p.poiseV=0;return;}
  const out=p.combo?Math.max(p.gas*by,Math.abs(p.move)>.35?SWEET*Math.min(1,Math.abs(p.move)):0):clamp(SWEET+.38*p.gas*by,0,1);
  const hard=clamp((Math.abs(p.grade)-.05)/.25,0,1), turning=1-.6*Math.min(1,Math.abs(p.pivotRate)/4);
  const shake=hard*(1.1*Math.sin(p.sway*1.7)+.7*Math.sin(p.sway*2.9+1));
  p.poiseV+=dt*((out-SWEET)*7*turning+shake-5*(1-1.25*hard)*p.poise-3.2*p.poiseV);
  p.poise=Math.max(-1,p.poise+p.poiseV*dt);
  if(p.poise<=1)return;
  if(p.plain){p.poise=.95;p.poiseV=Math.min(0,p.poiseV);return;}
  // Too far over the end: it digs in and down you go.
  const nose=by>0;
  p.heading+=Math.round(p.pivotTurn/pi)*pi;
  Object.assign(p,{pressTime:0,loaded:0,pivotTurn:0,pivotRate:0,way:0,manual:0,combo:0,low:false,poise:0,poiseV:0,chain:[],bank:0,down:1,downSide:Math.sign(p.tip||p.move)||1,impact:1,padPressure:0});
  if(p.held){p.held=false;p.spent=true;}
  if(canStagger(p,p.v)){p.down=0;keepUp(p,byWhat(p),p.downSide,.55);return;}
  const v=p.v;p.v*=.45;p.stats.falls++;fall(p,v,0,p.downSide);announce(p,nose?'Nose dug in':'Tail dug in');
}
/* Stick moves. Roll the stick round the edge as you pop, or just after, and the shape picks the trick:
   back then round to a side is a cork, forward then round to a side a misty. From a side round to the back is a flatspin, from a side
   round to the front an underflip. All the way round is a double. Holding the stick out keeps you spinning. */
function trace(p,dt){
  const air=p.surface==='air', x=p.move, y=p.gas, t=p.trace;
  const mine=!p.plain&&!p.foot&&(air?p.airTime<.7&&(p.flipReady||p.fresh||y<.3)&&(p.spinReady||p.fresh||!p.pipe):(p.low||p.windup)&&!(y>.3&&!p.noseReady));
  if(!mine){p.trace=null;return;}
  if(Math.hypot(x,y)<.5){if(t&&(t.out+=dt)>.1)p.trace=null;return;}
  const a=Math.atan2(x,y);
  if(!t){p.trace={start:a,last:a,sweep:0,age:0,still:0,out:0};return;}
  const d=wrap(a-t.last,2*pi);
  t.out=0;t.last=a;t.sweep+=d;t.still=Math.abs(d)<.004?t.still+dt:0;
  if(Math.abs(t.sweep)>.15)t.age+=dt;
  if(t.still>(Math.abs(t.sweep)<.6?.12:.3)||t.age>.8)Object.assign(t,{start:a,sweep:0,age:0,still:0});
}
export function gesture(t){
  if(!t||Math.abs(t.sweep)<1.05)return null;
  const fore=Math.cos(t.start), way=Math.sign(t.sweep), first=Math.sign(Math.sin(t.start+way*.9))||1;
  if(Math.abs(t.sweep)>4.4)return {kind:'double',dir:fore>.7?1:-1,turn:Math.abs(fore)>.7?first:Math.sign(Math.sin(t.start)),n:2};
  if(fore<-.7)return {kind:'cork',dir:-1,turn:first,n:0};
  if(fore>.7)return {kind:'misty',dir:1,turn:first,n:1};
  const end=Math.cos(t.last);
  return Math.abs(end)<.5?null:{kind:end>0?'under':'flat',dir:Math.sign(end),turn:Math.sign(Math.sin(t.start)),n:1};
}
const AIRY=.82; // seconds of air a whole flip needs. With less, a stick held out at the pop does nothing
function setStyle(p,g){
  if(!g)return;
  if(p.style&&(p.style.kind===g.kind||g.n<2))return;
  p.style=g;p.laid=0;p.settling=false;
  if(g.n){
    p.shoulder=g.kind==='flat'?true:g.kind==='under'?'under':false;
    p.axisGoal=(g.kind==='flat'?1.05:g.kind==='under'?-.8:.5)*g.turn*-g.dir;
  }
}
// The first moment in the air. Whatever the stick was already doing on purpose carries straight on into the trick.
function carryOver(p){
  const room=p.pipe?2*p.vy/G:p.left, press=p.wayWas?0:p.pressure||p.padPressure, g=p.approach||p.plain?null:gesture(p.trace);
  p.fresh=false;
  if(p.approach||p.plain)return;
  if(freeing(p))leaveFree(p);
  if(p.huck?.butter){heave(p,room);return;} // out of a press over a knuckle, how hard you are still driving the stick says whether you stay low or go over
  if(g&&room>(g.n?AIRY*(g.n>1?1.7:1):.6)){p.flipReady=p.spinReady=true;setStyle(p,g);return;}
  if(room<AIRY)return;
  // Back always means a backflip. Forward does too, unless you were already tucked when you pressed pop.
  if((p.popped||p.wayWas)&&(p.gas<-.35||p.gas>.35&&p.noseReady)){
    p.flipReady=true;if(!p.pipe)p.spinReady=true;
    p.flip=(p.own||p.steered)&&!p.whip?Math.sign(p.gas)*Math.min(5,fill(p)):p.gas*5;if(freeing(p))leaveFree(p);p.laid=p.gas<0&&Math.abs(p.move)<.3?1:0;
  }else if(Math.abs(press)>.4)setStyle(p,{kind:'flip',dir:Math.sign(press),turn:0,n:1});
}
/* Turning around a loaded end. The stick asks for a rate, and the shoulders can only throw the rest of you so far.
   Speed gives the turn something to work with, though going very fast the snow grabs the tip and slows it.
   The snow also drags on the end that is down. Ahead of your weight, as in a nose butter, that drag whips you round.
   Behind it, it pulls you straight again, until you are past sideways. Steeper ground pulls harder. */
function pivot(p,dt,active,unit){
  const steep=Math.min(.7,Math.abs(p.grade)), snow=!p.rail;
  const goal=Math.round((p.pivotTurn+p.pivotRate*.085)/unit)*unit;
  if(active){
    const lively=clamp(.45+p.v/14,.45,1.1)*(1-.3*clamp((p.v-15)/15,0,1));
    const reach=Math.min(2*pi,pi*(.95+.05*p.v+1.4*steep));
    const left=clamp((reach-p.pivotTurn*Math.sign(p.move))/.7,0,1);
    const want=p.move*knack(p,'butters')*(p.board?5.4:4.9)*Math.abs(p.press)*lively*left;
    const pull=snow?Math.sign(p.press)*Math.sin(p.heading+p.pivotTurn)*(2+14*steep)*clamp(p.v/9,0,1.3):0;
    p.pivotRate+=((want-p.pivotRate)*8+pull)*dt;
  }else p.pivotRate=follow(p.pivotRate,clamp((goal-p.pivotTurn)*10,-6,6),21,dt);
  p.pivotTurn+=p.pivotRate*dt;
  if(active&&Math.abs(p.pivotTurn)>2*pi){p.pivotTurn=Math.sign(p.pivotTurn)*2*pi;p.pivotRate=0;}
  return goal;
}
// A press turned on the steel counts in quarters: 50-50 to boardslide is 90, all the way to switch is 180.
function railButter(p,turn){
  const n=Math.round(Math.abs(turn)/(pi/2))*90;
  if(n){p.chain.push('Butter '+n+'°');p.bank+=n;announce(p,p.chain.join(' · '));}
}
/* Standing on one end with the board across the rail has its own names. Nose over first: noseslide on the nose, and all the way across onto the tail is a
   blunt slide. Tail over first: tailslide on the tail, noseblunt all the way across onto the nose. */
function pressName(p){
  const nose=p.loaded>0;
  if(!p.board||p.rail.w>1||Math.abs(Math.sin(acrossSteel(p)))<.75)return nose?'Nose press':'Tail press';
  return p.lip?(nose?'Noseblunt slide':'Tailslide'):nose?'Noseslide':'Blunt slide';
}
// On steel half the thumb's travel is already a press you can see and that counts: the same thumb is keeping you balanced.
const leant=gas=>Math.sign(gas)*clamp((Math.abs(gas)-.1)/.55,0,1);
function pressure(p,dt){
  const input=p.combo||p.padPressure||p.pressure||(p.rail&&Math.abs(p.gas)>.28&&!(p.gas<0&&!p.low&&canStall(p,acrossSteel(p)))?leant(p.gas):0);
  let target=p.foot||p.fix||p.down||stopped(p)||p.surface==='air'||p.twin?0:input*clamp((p.v-1)/2,0,1), limber=1;
  /* Your own skis or board: soft ends come round fast, stiff ones or an end far from your feet only give a little. Lean all the way and stay there, and you slowly get more out of them. */
  if(p.gear?.nose){const e=input>0?p.gear.nose:p.gear.tail, most=Math.min(1,e**1.1);p.effort=follow(p.effort||0,Math.abs(target)>.9&&most<1?1:0,1.1,dt);target*=most+(1-most)*.4*p.effort;limber=clamp(e,.35,1.5);}
  if(p.cling>0&&p.surface==='air'){p.pressV=0;return;} // the bent end still lies on the edge you slid off (recoil.js)
  // A damped transfer from boot pressure to the loaded edge.
  p.pressV+=dt*(165*limber*(target-p.press)-21*Math.sqrt(limber)*p.pressV);
  p.press=clamp(p.press+dt*p.pressV,-1,1);
  // On the tail, the last of the stick's travel sits you further back and bends the skis more, whichever way the press was started.
  p.sitBack=follow(p.sitBack,p.board?(Math.abs(target)>.2||p.surface==='air'&&p.dip?clamp((Math.abs(p.gas)-.5)/.35,0,1):0):target<-.2&&p.press<-.3?clamp((-p.gas-.5)/.45,0,1):0,p.board?(Math.abs(target)>.2||p.dip?9:6):target<0?6:12,dt);
  if(p.surface==='air')return;
  // While an end is loaded the stick moves your weight and never brakes. Still back when the press is over, it gets a moment before it does.
  if(!stopped(p)&&(Math.abs(target)>.2||Math.abs(p.press)>.3||Math.abs(p.pivotTurn)>.05)&&p.gas<=-.25){p.gasReady=false;p.gasWait=0;}
  if(p.rail){
    if(Math.abs(p.press)>.64){
      p.pressTime+=dt;
      if(p.pressTime>.2&&!p.loaded){
        p.loaded=Math.sign(p.press);
        const label=pressName(p);
        if(!p.chain.includes(label)){p.chain.push(label);p.bank+=80;announce(p,p.chain.join(' · '));}
      }
    }else{p.pressTime=0;p.loaded=0;}
    // With pop held the stick turns you. Without it the stick is your balance.
    const turning=!!p.combo;
    if(turning||p.pivotTurn||p.pivotRate){
      const goal=pivot(p,dt,turning,pi/2);
      if(!turning&&Math.abs(p.pivotTurn-goal)<.035){p.heading+=goal;p.pivotTurn=p.pivotRate=0;railButter(p,goal);}
    }
    return;
  }
  if(Math.abs(p.press)>.55){
    p.pressTime+=dt;
    if(p.pressTime>.2&&!p.loaded)p.loaded=Math.sign(p.press);
  }
  const active=Math.abs(target)>.2, goal=pivot(p,dt,active,pi);
  if(!active&&Math.abs(p.press)<.18&&Math.abs(p.pivotTurn-goal)<.035){
    p.heading+=goal;
    finishButter(p,false);
  }else if(p.loaded&&Math.sign(p.press)!==p.loaded&&Math.abs(p.press)>.1){
    // Changing directly from nose to tail maintains the current orientation.
    const angle=p.pivotTurn, rate=p.pivotRate, settled=angle-wrap(angle,pi);
    finishButter(p,false);p.heading+=settled;p.pivotTurn=angle-settled;p.pivotRate=rate;
  }
}
// Short corrugations shake the two skis independently. The board spans
// both contact patches. The suspension rings down when the load comes off.
// Project the running surfaces across the feature. Leave the rockered
// ends unsupported. Bit 1 is the positive local X ski, bit 2 its partner.
// Only the top of a fat barrel is any good to stand on: further out it falls away.
const grip=f=>f.tube?Math.min(f.w,.5):f.w;
function across_(p){if(!p.chain.includes(BOTH)){p.chain.push(BOTH);p.bank+=200;announce(p,p.chain.join(' · '));}}
export function railSupport(p,f){
  const yaw=(f.way===undefined?p.yaw:p.yaw+p.base-f.way)-slant(f,p), sin=Math.sin(yaw), cos=Math.cos(yaw);
  if(p.mono)return Math.abs(beside(f,p))<=grip(f)/2+p.skiWidth*.5*Math.abs(cos)+p.skiHalf*.78*Math.abs(sin)?3:0; // one board under both feet: it is on, or it isn't
  const tall=Math.sqrt(p.tall), near=skiGap(yaw)*tall*Math.abs(cos), wide=STAND*tall*Math.abs(cos), way=Math.sign(cos)||1; // boots together, or one leg reaching out to the side for it
  const span=grip(f)/2+p.skiWidth*.5*Math.abs(cos)+p.skiHalf*.78*Math.abs(sin);
  const x=beside(f,p);
  const off=side=>{const at=-side*x*way;return Math.max(0,near-at,at-wide);};
  return (off(1)<=span?1:0)|(off(-1)<=span?2:0);
}
/* Two at once. Turned sideways, skis or a board are long enough to lie across two rails, boxes or ledges side by side: tips on one, tails on the other and
   you in between. That holds by itself for as long as both ends have something under them. Gives the other one, or nothing. */
const BOTH='Across both', SAME=.14, BEARS=.97, TIPS=.02; // m one may be higher than the other, how much of the length can carry you, and m of ski that has to be over the steel
function other(p,course,f,yaw=(f.way===undefined?p.yaw:p.yaw+p.base-f.way)-slant(f,p),soon=0,near=0){
  const reach=p.skiHalf*BEARS*Math.abs(Math.sin(yaw))*(1+near), x=beside(f,p);
  if(f.bonk||Math.abs(Math.sin(yaw))<.66||Math.abs(x)-grip(f)/2>reach-TIPS)return null;
  const top=course.railY(f,clamp(spot(f,p),f.s+f.on,ahead(f)));let best=null, far=9;
  for(const g of steels(p,course)){
    if(g===f||g.bonk)continue;
    const d=along(g,p), by=(g.way||0)-(f.way||0)+slant(g,p)-slant(f,p), y=beside(g,p)*(Math.cos(by)<0?-1:1), off=Math.abs(y)-grip(g)/2;
    if(d<g.on-soon||d>g.off||Math.abs(Math.sin(by))>.3||x*y>0&&Math.min(Math.abs(x),Math.abs(y))>.05||off>reach-TIPS||off>=far||Math.abs(course.railY(g,g.s+Math.max(d,g.on))-top)>SAME)continue;
    if(near&&Math.abs(y-x)-(grip(f)+grip(g))/2>2*(reach/(1+near)-TIPS))continue; // the gap itself is too wide
    best=g;far=off;
  }
  return best;
}
// The nearest place beside `f` from where both are within reach, as metres to its left.
function resting(p,f,g,x){const wide=x-beside(g,p)*(Math.cos((g.way||0)-(f.way||0))<0?-1:1), most=p.skiHalf*BEARS-TIPS-.04, a=most+grip(f)/2, b=most+grip(g)/2;return Math.max(-a,wide-b)>Math.min(a,wide+b)?wide/2:clamp(x,Math.max(-a,wide-b),Math.min(a,wide+b));}
const between=(p,course,f)=>Math.abs(beside(f,p))>grip(f)/2+.15&&!!other(p,course,f,pi/2,9); // riding up to the gap, not to one of them
/* What the upper body and the feet do on steel, as plain numbers, so the picture, replays and the coach all read the same thing. The shoulders keep facing
   down the rail while the feet go across it, wind up toward a swap before the hop, lead it, and turn back against it to stop it. */
// On a board the shoulders come part of the way round to where you are going, whichever way the chest faces.
function boardOpen(p,yaw){const side=p.goofy?-1:1, to=wrap(side*pi/2-yaw,2*pi), over=Math.abs(p.neck)>.5?Math.sign(p.neck):side, way=Math.abs(to)>2.2?over*Math.abs(to):to;return .62*clamp(way/2.2,-1,1)*Math.abs(Math.sin(yaw))+.2*Math.sign(way)*Math.abs(Math.cos(yaw));} // back to it, they follow the shoulder you look over
function steelBody(p,dt){
  const flight=!p.rail&&p.railFlight&&p.surface==='air'&&!p.slip, on=!!p.rail||!!flight, yaw=p.rail||flight?acrossSteel(p):p.yaw-p.turn, side=Math.sin(yaw), ahead_=Math.cos(yaw);
  steelFeet(p,dt);unbend(p,dt);
  p.steeled=follow(p.steeled,on?1:0,on?14:7,dt);
  if(!p.rail&&!p.float){p.pedal=follow(p.pedal,0,14,dt);p.pedalV=0;} // in the air the feet come back under you
  if(!on){p.drop=follow(p.drop,0,12,dt);p.dropV=0;}
  const off=flight&&p.railFlight.exit, k=flight?clamp(p.airTime/(off?OFF:HOP_ROUND),0,1):0, open=p.board?boardOpen(p,yaw)*(off?.5:1):-.78*side*(off?.5:1), wind=p.rail&&p.low&&Math.abs(p.move)>.3?(p.swap?.75:.42)*p.move:0;
  const lead=flight&&p.railFlight.dir?p.railFlight.dir*(off?.75:.45)*Math.cos(pi*Math.min(1,k*1.15)):0;
  // Coming up to a lip with a spin on your mind, the shoulders wind up the other way first, and swing through as the legs push (takeoff.js).
  prepare(p,dt);parkStance(p,dt);
  const hopping=p.onReady>.02||p.onPush>.02||p.onAir>.02;
  p.shoulders=follow(p.shoulders,on?clamp(open+wind+lead-.34*p.pedal,-1.15,1.15):twistOf(p)+(hopping?shouldersOn(p,boardOpen(p,yaw)):0),on?15:hopping?13:Math.abs(p.set)>.05?30:8,dt);
  // Standing up hard and tall on the lip, then the legs come back up under you.
  const push=!!p.windup||p.surface==='air'&&p.popped&&!p.fromRail&&p.airTime<.13;p.kick=push?p.kick+dt:0;p.stand=follow(p.stand,push?1:0,push?legs(p.kick):9,dt);
  // Weight on each foot. Sideways the front foot has a little more, less when a kink pushes it up. Straight, it goes to the side you tip to.
  const light=p.surface==='air'?0:p.rail?clamp(p.load,.2,1):1, left=clamp(.5+(p.rail?.42*p.tip*ahead_-side*(.08-.05*clamp(p.load-1,0,1))+.1*p.pedal*Math.abs(side):.5*p.edgeBias),0,1);
  p.footL=follow(p.footL,left*light,18,dt);p.footR=follow(p.footR,(1-left)*light,18,dt);
  p.ball=follow(p.ball,p.rail?clamp(side*(p.tip-.6*p.pedal)+.5*p.press*Math.abs(ahead_),-1,1):p.surface==='air'?0:clamp(.8*p.press-.3*p.brake,-1,1),14,dt);
}
function suspension(p,course,dt){
  const snow=p.surface==='snow', moving=clamp(p.v/16,0,1.35);
  // Outside ski takes the turn. Reverse the anatomical side in switch.
  const bias=snow?-p.edge*Math.cos(p.yaw-p.turn)*.78:
    p.rail?(p.railSupport===1?1:p.railSupport===2?-1:-p.tip*.65):0;
  p.edgeBias=follow(p.edgeBias,p.board?0:bias,16,dt);
  const grip=clamp(.34+.52*Math.abs(p.edge)+.4*p.brake+.16*Math.abs(p.load-1),0,1.25);
  const chop=4*p.soft*(1-p.soft); // skied-out snow is lumpy. Untouched deep snow is the smoothest ride of all
  const texture=snow?(course.roughness(p.s)*(1-.8*p.soft)+.9*chop)*(.7+.3*Math.sin(.57*p.s+1.8*p.x)):p.rail?.48*(.35+.65*grainOf(p.rail)):0;
  p.buzz=follow(p.buzz,moving*texture*(p.rail?.65:grip),p.surface==='air'?32:17,dt);
  for(let i=0;i<2;i++){
    const a=p.runners[i], u=p.s*(p.rail?4.05:5.1)+p.x*2.8+i*1.85;
    if(!p.board){
      const side=i?'right':'left', share=1+(i?-1:1)*p.edgeBias;
      const load=(snow||p.rail)&&!p.foot?share*p.kg/84:0;
      const bend=load*(.014*Math.abs(p.edge)+.02*Math.max(0,p.load-1)+.024*p.impact+.008*Math.abs(p.press));
      p.skiFlex[side]=follow(p.skiFlex[side],clamp(bend,0,.058),bend>p.skiFlex[side]?32:13,dt);
    }
    const excitation=p.buzz*(Math.sin(u)+.55*Math.sin(1.63*u+i)+.28*Math.sin(.58*u));
    const w=p.board?68:83+i*4, loose=p.rattle*(p.board||(p.rattleOn>0)===!i?1:.25)*clamp(p.v/5,.3,1.4);
    a.v+=dt*(w*w*(excitation*.008+loose*.03*(Math.sin(u*2.7)+.7*Math.sin(u*4.3+i))-a.y)-w*.62*a.v);
    {const most=.022+.028*loose;a.y=clamp(a.y+a.v*dt,-most,most);}
  }
  p.ripple=(p.runners[0].y+p.runners[1].y)*.5;
  p.shock=follow(p.shock,clamp(p.load-1,-.65,1.9),12,dt);
}
function launch(p,impulse,approach=null){
  const spin=p.pivotRate, turning=Math.abs(spin)>1;p.loadedAs=p.loaded;p.crisp=impulse>1?.94:.84;p.half=0;
  if(p.rail||p.pipe)p.crest=null;leaveCrest(p,impulse>1);
  if(!p.rail)finishButter(p,true);
  else{railButter(p,p.pivotTurn);p.pressTime=0;p.loaded=0;p.pivotTurn=p.pivotRate=0;}
  // Rolling off something with pop still held is not a pop: the thumb keeps its crouch and carries on when you touch down.
  p.resume=p.low&&impulse<=1;
  p.railFlight=p.rail?{rail:p.rail,way:p.turn,dir:0,exit:false,auto:impulse===0}:null;p.float=false;
  const g=p.grade, c=1/Math.hypot(1,g), along=p.v;
  p.v=Math.max(.2,along*c-impulse*g*c);p.vy=along*c*g+impulse*c;
  p.approach=approach;p.airTime=0;p.takeoff={s:p.s,x:p.x,y:p.y};p.tickN=0;
  p.fromRail=!!p.rail;p.rail=p.twin=null;p.surface='air';p.startYaw=p.yaw;p.turnTo=p.flipTo=null;p.popped=impulse>1;p.slidOff=impulse<=1;
  p.aided=0;p.turning=p.tucking=false;p.letGo=0;
  p.spin=spin;p.flip=0;p.pitch=0;p.axis=0;p.lean=0;p.settling=false;p.slip=false;
  startFlip(p);startWhip(p);p.fresh=true;p.style=null;p.laid=0;p.shoulder=false;p.axisGoal=0;p.threw=null;p.shifty=0;p.dip=0;p.wayWas=p.way;p.dipFree=!!p.way;p.manual=0;p.poise=p.poiseV=0;
  p.grabbed='';p.buffer=0;p.grip=null;p.sector=null;p.grabs=[];p.boned=[];p.liftAt=-9;p.restFor=0;p.left=1;p.carry=p.resume;p.low=false;p.way=p.combo=0;p.rate=0;
  // Riding over a bump, a tuck or a brake never carries into a flip, and a gentle steer never carries into a spin.
  // Popping with the stick held out is different, see carryOver.
  // A full sideways hold is a wind-up, and rail turns stay direct.
  p.flipReady=Math.abs(p.gas)<.3;
  p.spinReady=turning||p.fromRail||!!approach||Math.abs(p.move)<.2||Math.abs(p.move)>.72;
  // Shoulders wound up on the snow throw the spin off the lip. That push is only there while the skis still have the ground to push on.
  if(!turning&&!p.fromRail&&!approach&&Math.abs(p.move)>.72)p.spin+=p.move*3.4;
  // A thumb that slid out to pop is already asking for its grab.
  if(p.held&&!p.spent&&impulse>1&&Math.hypot(p.hand,p.weight)>.42&&Math.hypot(p.hand-p.from[0],p.weight-p.from[1])>.4)aimGrab(p,Math.round(Math.atan2(p.hand,p.weight)/(pi/4)+8)%8);
}
// Leaves the lip with whatever the legs had ready.
function lift(p,impulse=0,approach=null){
  const w=p.windup, held=p.held&&!p.spent;
  launch(p,w?w.impulse:impulse,approach);p.windup=null;
  if(w){p.crisp=w.perfect?1.04:.92;p.carry=held;if(w.perfect)p.bank+=50;announce(p,w.perfect?'Perfect pop':'Good pop');}
}
// The jump whose ramp you are on.
const ramp=(p,course)=>course.features.find(f=>f.kind==='jump'&&p.s>f.s+f.lip*.35&&p.s<=f.s+f.lip&&Math.abs(p.x-f.x)<f.width/2+.4);
// With full help a pop let go before the ramp waits for its lip as well, unless a rail is nearer.
const soon=(p,course,good)=>hard(p,'pop')<0&&p.help&&!nearby(p,course)?course.features.find(f=>f.kind==='jump'&&p.s<=f.s+f.lip*.35&&(f.s+f.lip-p.s)/Math.max(.5,p.v)<good&&Math.abs(p.x-f.x)<f.width/2):null;
const face=(p,course)=>{const hit=course.kicker?.(p.s,p.x);return hit?hit.left<hit.h.lip:course.features.some(f=>f.kind==='jump'&&p.s>f.s&&p.s<=f.s+f.lip&&Math.abs(p.x-f.x)<=f.width/2);};
// Up and over the lip of a halfpipe, or a hop from somewhere on its wall.
function offPipe(p,course,f,impulse,lip){
  const w=p.windup, held=p.held&&!p.spent, spin=p.pivotRate;
  if(w)impulse=w.impulse;
  const hand=lip&&!w&&plantable(p,f);
  p.grade=0;launch(p,impulse);p.windup=null;takeoff(p,course,f,impulse,lip);
  if(hand){plant(p,course,f);p.carry=p.resume=false;p.spin=0;p.stats.plants=(p.stats.plants||0)+1;p.spinReady=p.flipReady=false;announce(p,'Hand on the lip');}
  // The stick was pointing you up the wall. It has to come back to the middle before it can ask for a spin.
  if(lip){p.spinReady=Math.abs(p.move)<.2;p.spin=Math.abs(spin)>1?spin:0;p.toLip=null;}
  if(w){p.carry=held;if(w.perfect)p.bank+=50;announce(p,w.perfect?'Perfect pop':'Good pop');}
}
function pipeAir(p,course,f,dt){
  if(p.planting){if(!planted(p,course,f,dt)){p.bank+=260;p.chain.push('Handplant');}return;}
  const met=fly(p,course,f,dt,drag(p,.35));
  if(!met)return;
  if(met.deck){contact(p,course,null);return;}
  p.v=met.along;contact(p,course,null,false,met);
  if(Math.abs(p.move)>.2)p.heldTurn=Math.sign(p.move);
}
/* Getting going from a stop: poling and skating, m/s². The thumb only has to say "push": halfway up the pad is already full effort, and a
   gentle touch is a gentle push. It comes in strokes, strongest as the hands drive back past the hips, and fades once you outrun your own arms. */
const effort=gas=>Math.sin(pi/2*clamp((gas-.05)/.45,0,1)), reachable=v=>clamp((10-v)/4.5,0,1);
function shove(p,drive,board,poles){
  const work=Math.max(effort(drive),board?p.pumpT&&p.v>4?1:0:p.surge)*reachable(p.v)*(board?1-p.strap*clamp((5-p.v)/2,0,1):1); // slow with both feet strapped in, there is no loose foot to push with
  // The first stroke starts with the hands already forward, so a push works the moment you ask for it.
  if(work<.02&&!p.hard&&!p.hardOn&&!p.surge)p.poling=false;else if(!p.poling){p.poling=true;p.phase=board?1.5:1.2;}
  return (board?0:POLE.extra(p,cadence(p),poles))+work*(board?3.2*(1-.55*Math.cos(p.phase)):poles?5.6*(1-.6*Math.cos(p.phase)):(p.mono?1.9:4.6)*(1-.4*Math.cos(2*p.phase)));
}
/* Climbing skins: fabric strips under the skis that slide forwards and hold when you slide back. You stride straight up what you could never pole
   up, until it is about as steep as skins hold in real life, near 35 degrees. The pace is a fast tourer's several times over, or a peak would take all day. */
export const CLIMB=1.5, HOLDS_=.7;
function skinned(p,drive,g,dt){
  const c=1/Math.hypot(1,g), work=effort(Math.max(0,drive)), up=Math.max(0,g*c), pace=Math.min(3.4,CLIMB/Math.max(.05,up))*clamp(1-(g-HOLDS_)/.12,0,1)*(1-.25*p.soft);
  p.poling=work>.02;if(p.poling&&!p.phase)p.phase=1.2;
  // Downhill they glide a little, slowly: most of what gravity gives goes into the fabric.
  const glide=g<-.12?Math.min(7,(-g-.12)*16):0, want=p.going?Math.max(pace*work,glide):0;
  p.v+=clamp(follow(p.v,want,want>p.v?3:4,dt)-p.v,-7*dt,3*dt);
}
// Poling up a mountain is hard work: about a metre and a half of height a second is all anyone has, however gentle it looks.
const uphill=p=>clamp((1.9-p.v*Math.max(0,p.grade))/.7,0,1);
/* On with the skins, or off. Only on skis that stand still on snow. */
export function skin(p){
  if(p.board||p.foot||p.surface!=='snow'||p.rail||p.v>.6||p.fix||p.down)return false;
  p.skins=p.skins?0:1;p.going=true;p.v=0;announce(p,p.skins?'Skins on: push to climb':'Skins off');return true;
}
// How fast the arms and legs go round. Short quick strokes get you off the line, longer ones keep you rolling.
const strokes=p=>(7.3-.22*Math.min(p.v,8))*(p.v<2&&(p.grade>.1||ridden(p)>.7)?.72:1), cadence=p=>p.skins?2.2+p.v*1.5:p.poling?strokes(p):5+p.v*.3;
function pump(p,dt,poles){const was=p.phase, rate=cadence(p)*(p.hard&&!p.hardOn?1.35:1);p.phase+=dt*rate;POLE.strokeOn(p,was,dt);POLE.pin(p,was,rate,dt,p.poling&&poles);}
function pipeSnow(p,course,f,dt,board,poles,drive,tuck){
  if(!p.gasReady&&!p.way&&(p.gasWait+=dt)>=LETGO)p.gasReady=true;
  if(p.gasReady||p.way)p.gasWait=0;
  p.soft=follow(p.soft,0,9,dt);p.sink=follow(p.sink,0,9,dt);p.sinkV=0;
  chooseStop(p,dt);
  p.spring=follow(p.spring,drive,drive>p.spring?5:2.2,dt);
  const push=shove(p,drive,board,poles), across=Math.abs(p.slash);
  p.toLip=ride(p,course,f,dt,(weight,edge)=>push-(SNOW+.018*Math.abs(p.press))*Math.hypot(weight,edge)-drag(p,tuck)*p.v*p.v-stopping(p)*(p.v>.1?1:0)-.4*across);
  p.v=Math.min(p.v,34);pump(p,dt,poles&&!board);
  p.edge=follow(p.edge,clamp(p.bite/LEAN,-1,1),11,dt);
  p.load=follow(p.load,clamp(p.push,0,3.6),14,dt);
  p.yaw=p.heading+p.turn+p.pivotTurn;p.pitch=0;
  if(p.toLip!==0)return;
  offPipe(p,course,f,.9,true);
}
export function pop(p,course){
  if(p.surface==='air'||p.windup||p.foot||p.fix)return;
  p.going=true;
  if(p.onWall){wallPop(p,course,WALL);return;}
  let impulse=power(p);const {perfect:PERFECT,good:GOOD}=clockOf(p);
  if(p.pipe){
    // Coming up to the lip, a pop waits for it, the same as on a jump. Anywhere else on the wall it is a hop off the snow.
    const f=pipeAt(p,course), t=p.toLip;
    if(t!==null&&t<.36)p.windup={s:1e9,impulse:impulse*(t<.16?.95:.75),perfect:t<.16};
    else if(f)offPipe(p,course,f,impulse,false);
    return;
  }
  const vs=Math.max(.5,p.v*Math.cos(p.turn)), kicker=!p.rail&&(ramp(p,course)||soon(p,course,GOOD)), hit=course.kicker?.(p.s,p.x);
  if(hit?.on){ // a side hit in free roam: the same timing, by the clock
    const t=hit.left/Math.max(.5,p.v);
    if(t<GOOD){p.windup={s:1e9,wait:Math.max(0,t-.12/Math.max(1,p.v)),impulse:impulse*FACE*(t<PERFECT?.95:.75),perfect:t<PERFECT};return;}
    launch(p,impulse*.45);announce(p,'Popped early');return;
  }
  const crest=!p.rail&&!kicker?p.crest=crestAt(p,course):null;
  if(crest){
    // A small pop is all it takes. A press lets go at once, a crouch waits for the edge, and early or late costs nothing.
    const edge=lipOf(crest), t=edge?(crest.s+edge-p.s)/vs:-9, perfect=Math.abs(t)<PERFECT;impulse*=SOFT;
    if(t>0&&t<GOOD&&!p.loaded){p.windup={s:crest.s+edge-.12,impulse,perfect};return;}
    if(perfect)p.bank+=50;
    launch(p,impulse);if(perfect)announce(p,'Perfect pop');return;
  }
  if(kicker){
    // The legs are already pushing against the squeeze of the ramp, so timing decides how much of the pop you keep.
    const t=(kicker.lip+kicker.s-p.s)/vs;did(p,'pop',t<GOOD,t);
    // Standing up takes about a quarter of a second, so a tap just before the lip leaves the snow right on it.
    if(t<GOOD){p.windup={s:kicker.s+kicker.lip-.12,impulse:impulse*FACE*(t<PERFECT?.95:.75),perfect:t<PERFECT};return;}
    launch(p,impulse*.45);announce(p,'Popped early');
    return;
  }
  const next=p.rail&&onward(p,course,p.rail);
  if(p.rail&&!p.combo&&p.sideTime>(next&&!acrossFrom(p,course,p.sideWay)?.34:.12)){hopOff(p,course,impulse);return;} // with a rail right ahead, a short push is only for balance
  if(next&&hard(p,'rails')<3){const need=reachFor(p,course,next,impulse,Math.max(1.6,p.v));if(need<SPRUNG)impulse=need;}
  if(p.rail&&p.parked)p.v=Math.max(p.v,.6);
  // With full help a pop for a rail straight ahead waits until you are close enough to come down on it.
  if(!p.rail&&p.help&&hard(p,'rails')<0){const f=tooSoon(p,course,vs);if(f){p.windup={s:1e9,wait:f,impulse,rail:true};return;}}
  const a=targetEntry(p,course);
  if(a&&hard(p,'rails')<3&&(a.assisted||!a.f.bonk&&Math.abs(a.x)<.6+a.f.w/2)){ // you jump as hard as it takes, whoever does the aiming
    impulse=reachFor(p,course,a.f,impulse,vs);
  }
  launch(p,impulse,a);
}
// On a board you pop it clear of the steel and come down on it: this much higher than the top, and how many seconds that takes for one `high` above the snow.
const CLEAR=.2, popTime=high=>(Math.sqrt(2*FALL*Math.max(0,high+CLEAR))+Math.sqrt(2*FALL*CLEAR))/FALL;
// The start of the steel a snowboarder is riding at, from a second and a bit away: something to look at and get ready for. Nothing here touches the ride.
function coming(p,course){
  if(!p.board||p.surface!=='snow'||p.foot||p.pipe||p.way||p.v<3||p.lipIn!==null)return null;
  let best=null;
  for(const f of steels(p,course)){
    if(f.bonk||f===p.missed)continue;
    const d=f.on-along(f,p), off=askew(f,p), x=beside(f,p);
    if(d<-1||d>p.v*1.3||Math.abs(off)>.6||Math.abs(x)>3+f.w/2||Math.abs(x+Math.sin(off)*Math.max(0,d-p.v*.5))>1.85+f.w/2)continue;
    if(!best||Math.abs(x)<Math.abs(best.x))best={x,to:Math.max(.3,d)};
  }
  return best;
}
// Seconds to hold back a pop for the next rail in your line, or 0 when there is none, or it is near enough.
function tooSoon(p,course,vs){
  if(nearby(p,course))return 0;let best=0;
  for(const f of steels(p,course)){if(f.bonk||Math.abs(askew(f,p))>.3||Math.abs(beside(f,p))>1.85+f.w/2)continue;const t=(f.on-along(f,p))/vs;if(t>.4&&t<1.2&&(!best||t<best))best=t;}
  return best?best-.4:0;
}
// As strong a pop as it takes to come down on a rail, and no stronger.
function reachFor(p,course,f,impulse,vs){
  const at=spot(f,p), near=Math.max(p.board&&!p.rail&&!f.bonk?Math.min(popTime(course.railY(f,Math.max(at,f.s+f.on))-course.height(Math.max(at,f.s+f.on),p.x)),(ahead(f)-at)/vs-.3):0,.34,(f.s+f.on-at)/vs+.03), far=Math.max(near,Math.min(.47,(ahead(f)-at)/vs-.03));
  const c=1/Math.hypot(1,p.grade), rise=t=>((course.railY(f,at+vs*t)+.01-p.y)/t+FALL*t/2)/c-p.v*p.grade;
  if(f.bonk)return clamp(rise(Math.max(.24,(f.s+f.on+.1-at)/vs)),.7,5);
  // Popped late, right in front of it: a short, hard jump, as hard as legs can.
  const left=(f.s+f.on-at)/vs, quick=left>.06&&left<.31?Math.min(4.2,rise(left+.02)):0;
  return Math.max(.7,quick,clamp(impulse,rise(near),Math.max(rise(near),rise(far))));
}
// Seconds until you come down to the height of a rail that is beside you or ahead.
const airLeft=(p,course,f)=>{const top=course.railY(f,Math.max(spot(f,p),f.s+f.on));return (p.vy+Math.sqrt(Math.max(0,p.vy*p.vy+2*FALL*(p.y-top))))/FALL;};
/* The next rail in the same line, if the end of this one is close enough to jump to it. `most` is how many seconds of air you could have. */
const GAP=.95, SPRUNG=4.3; // seconds, and the hardest the legs can push off steel, m/s
function onward(p,course,from){
  const vs=Math.max(1.6,p.v);let best=null, near=vs*GAP;
  for(const f of steels(p,course)){
    if(f===from||f.bonk||Math.abs(askew(f,p))>.2||Math.abs(beside(f,p))>.4+f.w/2)continue;
    const d=f.on-along(f,p);if(d>.1&&d<near){near=d;best=f;}
  }
  return best;
}
/* Hold the stick to one side and pop: you hop off a rail, box or ledge to that side. If another one runs beside it there, you land on that instead. */
const HOP=2.3; // m/s sideways
function acrossFrom(p,course,side){
  const vs=Math.max(1.6,p.v);let to=null, least=3.4;
  for(const f of steels(p,course)){
    if(f===p.rail||f.bonk||Math.abs(askew(f,p))>.2)continue;
    const d=along(f,p), dx=beside(f,p)*-side;
    if(dx>.5&&dx<least&&d>=f.on-vs*.55-.3&&d<f.off-.3-vs*.42){least=dx;to=f;}
  }
  return to;
}
// The rail runs downhill under you while you are in the air, so it takes longer than on the flat.
// Without a rail it is the snow you are going to.
const crossTime=(p,course,f)=>{const at=f?clamp(spot(f,p),f.s+f.on,ahead(f)):p.s, top=s=>f?course.railY(f,s):course.height(s,p.x+p.cross*.8), up=p.vy-p.v*(top(at+.5)-top(at-.5));return (up+Math.sqrt(Math.max(0,up*up+2*FALL*(p.y-top(at)))))/FALL;};
function hopOff(p,course,impulse){
  const from=p.rail, side=p.sideWay||Math.sign(p.move);pushOff(p);const vs=Math.max(1.6,p.v);const to=acrossFrom(p,course,side), least=to?beside(to,p)*-side:3.4;
  // Riders who ride without help jump across by themselves, and have to land it.
  const helped=to&&hard(p,'rails')<2;
  if(helped)impulse=reachFor(p,course,to,impulse,vs);
  launch(p,impulse);p.missed=from;p.spinReady=false;p.sideTime=0;
  if(helped){lineUp(to,p);p.approach={f:to,side,x:beside(to,p),dir:0,age:0,hop:true,heading:p.heading,assisted:true};p.railFlight=null;p.fromRail=false;p.crossing=2;}
  else{p.turn+=side*Math.min(vs<3.5?.95:.5,Math.atan2(to?Math.max(HOP,least/.6):HOP,vs));p.railFlight.exit=p.railFlight.off=true;p.crossing=to?1:0;}
  p.cross=side;p.crossK=0;p.crossD=to?least:0;p.crossFor=clamp(crossTime(p,course,to),.3,.9);
  announce(p,to?'Across!':'Hop off');
}
/* A stump is only there to be tapped. The skis or board knock on its top on the way over, and it kicks you up a little. */
function tap(p,course,f){
  p.tapped=f.s;p.y=Math.max(p.y,course.railY(f,f.s+f.on)+.01);p.vy=Math.max(p.vy,1.7);p.impact=Math.max(p.impact,.35);p.approach=null;p.touchForce=.3;
  p.chain.push('Stump bonk');p.bank+=150;announce(p,p.chain.join(' · '));
}
// Lifting the thumb lets go of the grab. A second quick push in the same direction is the double tap.
export function release(p,course){
  if(p.padPressure){p.padPressure=0;p.held=p.flick=false;return;} // out of a press the thumb pad was holding: the end comes down, no pop
  // `spent` counts too: a press held through a landing still has to be let go, or every later pop is ignored.
  if(!p.held&&!p.flick&&!p.spent)return;
  const spent=p.spent, low=p.low;
  p.spent=p.flick=false;p.held=false;p.weight=p.hand=0;
  if(low&&!spent&&p.surface!=='air'){spring(p,course);return;}
  if(spent||p.surface!=='air')return;
  // Only letting go pops. Held past the lip you just roll off it, and letting go a hair late still helps a little.
  if(p.resume&&!p.popped&&!p.fromRail&&p.airTime<clockOf(p).late){latePop(p);p.fresh=true;}
  else if(p.resume&&p.railFlight?.auto&&!p.float&&p.airTime<clockOf(p).late)lateHop(p,course);
  p.resume=false;
  p.liftAt=p.airTime;p.again=false;p.sector=null;p.carry=false;
}
// Spins are counted the way riders count them: a flip adds a full turn, so a
// front flip with a half spin is a misty 540. Names follow the rider, not the hill.
export function trickName(rotation,flips,lean,sw,shoulder=false){
  if(sw){flips=-flips;lean=-lean;}
  const n=Math.abs(flips), many=lots(n), tag=sw?'Switch ':'';
  if(!rotation)return n?tag+(n>1?many:'')+(n>1?(flips<0?'backflip':'front flip'):flips<0?'Backflip':'Front flip'):'';
  const spin=Math.abs(rotation)+360*n, off=Math.abs(lean)>.62;
  const style=n?many.toLowerCase()+(flips>0?shoulder?'underflip ':'misty ':n>1?'cork ':shoulder?'flatspin ':'rodeo '):off?(lean>0?'bio ':'cork '):'';
  return tag+(rotation>0?'Left ':'Right ')+style+spin+'°';
}
// What the pop thumb is doing as you touch down. A press meant for the snow, or one held since before a bump, bends the legs.
// Any other thumb was on a grab, and has to be let go before it does something new.
function touchdown(p,again){
  if(!p.held||p.low)return;
  if(again||p.resume&&p.carry&&p.airTime<.6){crouch(p);p.from=[p.hand,p.weight];p.spent=false;}
  else{p.held=false;p.spent=true;p.weight=p.hand=0;}
  p.resume=p.carry=false;
}
// Back on the steel after floating over a kink. It is still the same slide: same balance, only shaken by the drop.
function settle(p,course,rail){
  const at=spot(rail,p), g=(course.railY(rail,at+.2)-course.railY(rail,at-.2))/.4, c=1/Math.hypot(1,g), hit=Math.max(0,(p.v*g-p.vy)*c);
  p.v=Math.max(0,p.v*c+p.vy*g*c-SLICK[rail.box?'box':'rail']*hit);p.vy=p.v*c*g;p.grade=g;
  p.float=false;p.railFlight=null;p.rail=rail;p.surface=rail.box?'box':'rail';p.popped=true;
  p.load=clamp(1+hit*.28,1,4);p.impact=Math.max(p.impact,clamp(hit/7,0,1));jolt(p,hit);
  const again=p.buffer>0;p.buffer=0;
  touchdown(p,again);
  p.flick=false;p.grip=null;p.sector=null;p.gripTimer=0;
  if(again&&!p.low)pop(p,course);
}
// A knock from below throws you further the way you were already leaning.
const JOLT=[.02,.05,.12,.2,.24];
function jolt(p,hit){p.tipV+=(Math.sign(p.tip)||1)*hit*grade(JOLT,hard(p,'balance'));}
/* How the whole body moves just now, for handing it over to physics: speed [across, up, downhill] and how it turns about those three. */
function motionOf(p,course){
  const way=going(p)+(course.open?0:course.turned(p.s)), y=p.yaw+course.turned(p.s), air=p.surface==='air';
  return {vel:[p.v*Math.sin(way),p.vy,p.v*Math.cos(way)],turn:air?[Math.cos(y)*p.flip,p.spin,-Math.sin(y)*p.flip]:[0,p.rate,0]};
}
const popped=(bits,p)=>p?.mono?'Your board popped off':bits===SKIS?'Both skis popped off':bits===1?'Left ski popped off':'Right ski popped off';
// These skis let go and carry on by themselves.
function shed(p,course,bits,came){
  for(const i of [0,1])if(bits>>i&1){const s=i?-.14:.14, y=p.yaw;throwSki(p,i,[course.centre(p.s)+p.x+s*Math.cos(y),p.y+.05,p.s-s*Math.sin(y)],came.vel.map((v,k)=>k===1?Math.max(v,-1)*.3:v*.9));}
}
/* Your things lie where they stopped. Walk up to a piece, or ride slowly past, and you have it back. Both skis found, you carry them until you
   click in. Leave the rest far behind and someone brings it down to you. */
function collect(p,course,dt){
  tickThrows(p,dt);if(!p.lost||p.tumble||p.surface==='air')return;
  const skis=p.lost&SKIS, y=p.yard;if(skis&&p.foot&&p.quickKit&&!p.fix&&(p.off0||p.off1||p).t>5){bindings(p);return;}let got=within(p,course.height,p.foot?1.5:2.2);
  if(!got&&y&&!skis&&y.t>3&&Math.hypot(y.s-p.s,y.x-p.x)>70){gather(p);announce(p,'Your gear caught up with you');return;}
  if(!got)return;
  p.lost&=~got;if(skis&&!(p.lost&SKIS)&&p.foot)p.haul=true;
  const left=count(p.lost), n=count(got), one=p.mono&&got===1?'your board':NAMES[Math.log2(got)]||(got===SKIS?'both skis':n+' pieces');
  announce(p,left?`Got ${one} · ${left} to find`:n>1||y?'Got everything back':'Got '+one);
  if(!left)gather(p);
}
// Off your feet: from here the body falls by itself.
function down_(p,course){p.surface='snow';p.slip=false;p.rail=p.twin=p.slipOff=p.straddle=null;p.windup=null;p.held=p.low=false;p.pitch=p.spin=p.flip=p.lean=p.axis=0;p.holds={};p.grabs=[];p.down=1;}
/* What a landing puts up with on each step of help: radians your feet may be off a rail (SKEW) or off your way on snow (TURNED), radians you may be tipped
   over (TILTED), and m/s into the snow (SLAM). */
const SKEW=[1.17,1.17,.77,.9,.62], TURNED=[1.59,1.59,1.04,.82,.62], TILTED=[1.3,1.05,1.05,.75,.6], SLAM=[16,13,13,9.5,8.5];
const CATCH=1.22, CATCHES=[.3,.2,.08,.12,0]; // m a leg reaches further out for steel than where your feet hang
// The ski that is on it, or the nearer one if you came down just beside it and a leg went out for it.
const footing_=(p,f)=>railSupport(p,f)||(beside(f,p)*Math.cos(p.yaw-slant(f,p))<0?1:2);
function contact(p,course,rail,rideOn=false,tube=null,twin=null){
  if(rail&&p.float){settle(p,course,rail);return;}
  const came=Object.assign(motionOf(p,course),{yaw:p.yaw,pitch:p.pitch,spin:p.spin}), last=p.fromRail&&p.railFlight?.rail, gapped=rail&&last&&last!==rail&&!p.crossing;p.railFlight=null;p.float=false;p.tapped=-1;p.sideTime=p.oneSki=0;
  if(rail){const y=p.yaw;lineUp(rail,p);came.yaw+=p.yaw-y;p.twirl=p.spin;}const at=rail?spot(rail,p):0;
  const slope=tube?0:rail?(course.railY(rail,at+.2)-course.railY(rail,at-.2))/.4:(course.height(p.s,p.x)-(course.open?course.height(p.s-.15*Math.cos(going(p)),p.x-.15*Math.sin(going(p))):course.height(p.s-.15,p.x)))/.15;
  p.railSupport=rail&&!p.board&&hard(p,'balance')>=2?footing_(p,rail):0;
  if(twin)p.railSupport=3;
  const single=p.railSupport===1||p.railSupport===2;
  const bent=rail?slant(rail,p):0, drift=rail?p.v*Math.sin(p.turn-bent):0, level=rail?p.v*Math.cos(p.turn-bent):p.v; // only the part of your speed that points down the rail carries on along it
  const c=1/Math.hypot(1,slope), hit=(tube?tube.hit:Math.max(0,(level*slope-p.vy)*c))/(course.cushion||1); // speed into the snow
  const along=Math.max(0,(tube?tube.along:level*c+p.vy*slope*c)-(rail?SLICK[rail.box?'box':'rail']:SCRUB)*hit); // and speed along it
  const way=rail?bent:p.turn, turn=p.yaw-p.startYaw;
  const snap=Math.round((p.yaw-way)/(rail?pi/2:pi))*(rail?pi/2:pi)+way;
  const able=hard(p,'air'), slam=grade(SLAM,able);
  const allowed=!rail&&kindly(p,hit)?FORGIVE*Math.min(1,knack(p,'landing')):(rail?grade(SKEW,hard(p,'rails')):able>=2&&p.fromRail&&hit<4?grade([0,0,0,1.15,.95],able):grade(TURNED,able))*(p.loose&&able>0?.75:1)*(rail?1:knack(p,'landing')*(p.gear?.back&&Math.cos(snap-way)<0?p.gear.back:1)); // tails that don't turn up, or feet far back, forgive less backwards
  // Measure before the simulation aligns the bases to the landing.
  const error=p.yaw-snap;
  const flat=!rail && hit>slam;
  // Each ski lets go by itself when the landing twists or slams it harder than its DIN holds. On one ski, or none, there is no riding away.
  const freed=rail||rideOn||p.slip?0:letGo(p,strain.landing(hit,wrap(error,pi),wrap(p.pitch,2*pi),clamp(Math.sign(error)*Math.abs(Math.sin(error))*2+p.edge,-1,1)));
  const gone=!p.board&&!p.slip&&!!((p.lost|freed)&SKIS), lean_=wrap(p.pitch,2*pi), most=grade(TILTED,able);
  /* How far out you are, with 1 the point where riding it out stops working. Just past that, or not far short of it, you can still catch yourself
     with a step or a hand on the snow. Past that you go down, and which way is up to how you came in. */
  const over=Math.max(Math.abs(error)/allowed,Math.abs(lean_)/most,rail?0:hit/slam), saved=!rail&&!gone&&!p.slip&&over>1&&over<CATCH;
  // Earning your tricks: what the help put straight for you counts too, because it was you who let go too early or too late.
  const green=p.knack?.sure<1&&p.own&&!rail&&!tube&&!rideOn&&!p.slip&&!p.fromRail?learning(p.knack.sure,sizeOf(turn*deg,p.pitch/(2*pi)),Math.max(Math.abs(error)/allowed,Math.abs(lean_)/most,.85*Math.abs(p.aided)/allowed,letGoOf(p.letGo,p.pitch,p.tucking))):null;
  const miss=!p.slip&&!saved&&(green?.down||gone||flat||Math.abs(error)>allowed||Math.abs(lean_)>most);
  if(!rail&&!p.slip&&!miss&&!rideOn&&!tube&&p.airTime>.25&&over>.72)wobble(p,clamp((over-.72)/(CATCH-.72),0,1),Math.sign(Math.sin(error)*Math.cos(error))||(Math.random()<.5?-1:1));
  const base=p.startYaw, rotation=Math.round((snap-base)*deg/90)*90, sw=Math.cos(tube?p.heading:base)<0, flips=Math.round(p.pitch/(2*pi));
  const st=p.stats;
  if(!rail){st.air=Math.max(st.air,p.airTime);if(p.takeoff)st.drop=Math.max(st.drop,course.open?Math.hypot(p.s-p.takeoff.s,p.x-p.takeoff.x):p.s-p.takeoff.s);}
  if(rail){
    if(!p.fromRail&&!rideOn)did(p,'rails',true,p.approach?.x??beside(rail,p));
    if(!p.fromRail)p.slideTime=p.centerTime=p.slid=0;
    p.reviewTime=0;
  }else if(p.fromRail||p.airTime>.35){
    if(p.fromRail){if(p.slideTime>.5&&!p.slip)did(p,'balance',true,100*p.centerTime/p.slideTime);}
    else if(p.approach&&!p.approach.f.bonk&&!p.approach.hop)did(p,'rails',false,0);
    if(!p.slip&&!p.fromRail&&Math.abs(turn)>1.2&&!rideOn)did(p,'air',!miss,miss?error:p.aided||error,!miss&&!!p.aided);
    p.review={center:p.fromRail&&p.slideTime>0?Math.round(100*p.centerTime/p.slideTime):null,
      error:Math.round(Math.abs(error)*deg),hit,miss:miss||p.slip};
    p.reviewTime=4;
    p.slideTime=p.centerTime=0;
  }
  p.touchAge=0;p.touchForce=miss||p.slip||rideOn?0:clamp(Math.max(hit/5,rail?0:.72*clamp((p.airTime-.5)/.6,0,1)),.08,1.25); // a long flight is sat down into, however softly it meets the slope
  p.settleYaw=miss||p.slip?0:error;p.settlePitch=p.board&&p.dip&&!rail&&!miss&&!p.slip?clamp(wrap(p.pitch,2*pi),-.8,.8):0;if(!rail&&p.free&&p.own&&!miss&&!p.slip)landFree(p,error,came.spin); // down on one end first: the rest of you comes round after
  // Scrubbing across the travel direction sheds speed before alignment.
  const scrub=!rail&&!p.board&&p.level==='advanced'&&!miss&&!p.slip?
    Math.sin(error)**2*clamp(.15+hit*.045,.15,.55):0;
  const retained=along*(1-scrub-(single ? .035 : 0))*(saved?.8:1);
  p.v=retained;p.grade=rail||tube?slope:Math.min(slope,KERB/Math.max(KERB*2,retained));p.vy=retained*p.grade/Math.hypot(1,p.grade);p.load=clamp(1+hit*.28,1,4);
  const flown=wrap(p.pitch,2*pi), off_=wrap(error,pi), slid=miss&&!rail&&!gone&&!flat&&Math.abs(error)>allowed&&canSkid(p,{v:retained,hit,spin:freeing(p)?p.spinH*rate(p.cinch):came.spin,lean:flown});
  if(slid||miss&&!rail&&!gone&&!flat&&Math.abs(error)<=allowed&&canStep(p,{v:retained,hit,lean:flown,most})){
    p.pitch=p.flip=p.spin=0;p.yaw=snap;p.impact=clamp(hit/7,.3,.9);p.touchForce=clamp(hit/5,.2,1);p.settleV=0;p.settleYaw=error;p.heading=snap-p.turn;
    if(!slid)keepUp(p,byWhat(p),Math.random()<.5?-1:1,.6);
    else{ // straight into a skid the way you already point
      const turnTo=p.board?1.35*(p.goofy?-1:1)*(Math.cos(p.heading)<0?-1:1):ACROSS*Math.sign(off_), heels=turnTo*off_>0;
      if(heels){p.slash=p.board?Math.sign(off_):clamp(off_/ACROSS,-1,1);p.settleYaw=off_-turnTo*Math.abs(p.slash);keepUp(p,SKID,Math.sign(off_),.9,0);}
      else{p.settleYaw=off_;keepUp(p,BACK,Math.sign(off_),.9,Math.sign(off_)*1.4);}
    }
  }else if(miss){
    p.chain=[];p.bank=0;p.entry=0;p.v*=.45;p.impact=1;st.falls++;
    announce(p,rail?'Missed the rail':freed?popped(freed):gone?'Down on one ski':flat?'Landed flat':'Off balance');shed(p,course,freed,came);
    p.downSide=Math.sign(Math.sin(p.yaw-way))||1;p.yaw=Math.round((p.yaw-way)/pi)*pi+way;p.pitch=p.flip=p.spin=0;
    if(rail){
      // Skis too far round to hold the steel. On a low one your feet still beat you to the snow.
      const side=Math.sign(beside(rail,p))||p.downSide, went=p.v;p.v=retained;p.yaw=came.yaw;p.railFlight=null;
      if(comeDown(p,course,rail,side,{rate:.8+.09*hit+.5*Math.abs(drift),lean:.3+.4*Math.abs(wrap(came.pitch,2*pi)),spin:came.spin,hit})===true){st.falls--;p.impact=.4;p.vy=Math.max(p.vy,0);return;}
      p.v=went;p.yaw=Math.round((p.yaw-way)/pi)*pi+way;}
    if(rail){p.missed=rail;p.grabbed='';p.approach=null;p.slip=true;p.vy=.5;p.crossing=0;if(fall(p,level,hit,0,course,came)){down_(p,course);return;}nudgeOff(rail,p,(Math.sign(beside(rail,p))||1)*(rail.w/2+.35));return;}
    /* Skis or a board across the way you are going catch their edges and throw you over them. Tipped back, your feet run away from under you
       and you go down on your back. Tipped forward, you go over the front. */
    came.tripped=clamp(Math.abs(Math.sin(error))*1.5+1.3*Math.sin(lean_)*(Math.cos(p.yaw-way)<0?-1:1)+(flat?.25:0),-1.1,1.8);
    p.down=1;if(!fall(p,along,hit,0,course,came)&&gone)fall(p,9,0,0,course,came);
  } else {
    const grabScore=p.grabs.reduce((n,g)=>n+g.pts*(p.boned.includes(g)?1.5:1),0)*Math.max(1,p.grabs.length);
    const offAxis=Math.abs(p.lean)>.62 && !flips && Math.abs(rotation)>=180?120:0;
    const airScore=Math.round(grabScore)+450*Math.abs(flips)+offAxis;
    if(rail){
      if(flips)p.chain.push(p.board?flipName(p,flips):trickName(0,flips,0,sw));
      if(gapped){const far=Math.hypot(p.s-p.takeoff.s,p.x-p.takeoff.x);p.chain.push('Rail gap');p.bank+=80+Math.round(40*far);}
      const sideOn=Math.abs(Math.sin(base-(p.crossing?0:way)))>.8;
      if(p.crossing&&last!==rail&&(sideOn||p.fromRail)){
        // From one rail to the one beside it.
        const front=Math.sin(base)*rotation<0, round=Math.abs(rotation);
        p.swap=round===180&&sideOn?{front,dir:Math.sign(rotation)}:null;
        p.chain.push(p.swap?(front?'Front':'Blind')+' swap transfer':'Transfer'+(round?' '+round+'°':''));p.bank+=p.swap?260:150;
      }else if(p.fromRail && rotation) {
        const front=Math.sin(base)*rotation<0;
        p.swap=Math.abs(rotation)===180 && Math.abs(Math.sin(base))>.9 ? {front,dir:Math.sign(rotation)}:null;
        p.chain.push(Math.abs(rotation)===180?(front?'Front swap':'Blind swap'):Math.abs(rotation)+'° swap');
      }
      else if(!p.fromRail){
        p.swap=null;p.entry=0;
        if(p.crossing){p.chain.push('Transfer');p.bank+=150;}
        p.chain.push((rideOn?'Ride-on · ':'')+entryName(p.board,p.goofy,p.approach?.side||0,rotation,sw));
      }
      if(!p.fromRail){const by=p.approach?.side||0;p.lip=by&&rotation&&Math.sign(rotation)!==by?1:0;}else if(Math.abs(rotation)%360===180)p.lip=1-p.lip;
      if(rotation) p.entry=Math.sign(rotation);
      if(!p.fromRail&&!(p.crossing&&sideOn))p.before=Math.round((base-p.turn)/pi)*pi;
      // Where you land on the feature decides how steady the slide starts.
      const off=twin?clamp((beside(rail,p)+beside(twin,p))*.6,-.3,.3):clamp(beside(rail,p)/(rail.w/2+.3),-1,1);
      if(hard(p,'balance')>=2){
        // Repeatable entry. Lateral momentum and residual rotation disturb
        // balance most when the feet land away from the rail centre.
        p.tip=off*.4;
        if(single)p.tip+=.1*(p.railSupport===1?-1:1)*Math.cos(p.yaw-bent);
        p.tipV=clamp(drift*(p.crossing?.12:.3)+off*hit*.06+Math.sin(error)*Math.abs(p.spin)*.05,-1.4,1.4);
        p.wob=(at-rail.s)*.45;
      }else{
        const kept=p.fromRail?p.tip*.6:0;p.tip=kept+(p.approach?.assisted?(p.approach.side||(Math.random()<.5?-1:1))*.12:off*.5+(Math.random()<.5?-.06:.06));p.tipV=p.approach?.assisted?0:clamp(drift*.45,-1.6,1.6);p.wob=Math.random()*6;
      }
      // A swap doesn't stop by itself. The shoulders have to turn back against it, and what is left over tips you the way you were turning.
      if(p.fromRail&&rotation)p.tipV+=Math.sign(rotation)*Math.min(1,Math.abs(rotation)/180)*grade(THROW,hard(p,'balance'));
      p.rail=rail;p.twin=twin;p.steady=0;p.drop=p.dropV=0;if(!p.fromRail)st.rails++;
      p.half=p.own&&!twin&&!rail.bonk&&rail.w>=LEDGE&&!rideOn&&!p.taught&&!p.approach?.assisted?halves(p,rail.w,beside(rail,p),snap-bent).side:0;if(p.half===rail.back)p.half=0;if(p.half)p.tipV+=p.half*.09*hit;
      if(p.grabbed)p.chain.push(p.grabbed);
      p.bank+=Math.abs(rotation)+airScore;
      announce(p,p.chain.join(' · '));
    }else if(!p.slip){
      if(p.fromRail && flips)p.chain.push(p.board?flipName(p,flips):trickName(0,flips,0,sw));
      const low=tally(p,snap), pressed=low?.butter&&!flips; // over a knuckle the butter and the spin after it are one trick
      if(pressed&&/butter/.test(p.chain.at(-1)||''))p.chain.pop();
      let turned=Math.abs(rotation), spun=pressed?Math.abs(low.turned):turned;
      if(low){if(low.butter&&flips)p.chain.push(overName(p.board,low,flips,sw)||trickName(low.turned-low.first,flips,p.lean,sw,p.shoulder));else if(!pressed&&(rotation||flips))p.chain.push(trickName(rotation,flips,p.lean,sw,p.shoulder));p.chain.push(...low.parts.slice(low.butter&&flips?1:0));p.bank+=low.points;}
      else if(tube&&!p.fromRail){
        if(p.airTime>.4&&p.chain.at(-1)!=='Handplant'){ // a hand on the lip has its own name already
          const a=airName(rotation,tube.side,flips,p.board,p.goofy,sw);
          p.chain.push(a.name||(a.alley?'Alley-oop ':'')+trickName(a.total,flips,p.lean,sw,p.shoulder));
          spun=Math.abs(a.total||0);turned=Math.round(p.airTime*120)+(a.name?0:Math.abs(a.total));
        }
      }
      else if(!p.fromRail&&!rotation&&!flips&&sw&&!p.board&&p.popped&&p.airTime>.55)p.chain.push('Zero spin');
      else if(!p.fromRail && (rotation||flips))p.chain.push(p.board&&!rotation?flipName(p,flips):trickName(rotation,flips,p.lean,sw,p.shoulder));
      else if(rotation&&!low) {
        const pretzel=p.fromRail && Math.abs(rotation)>=270 && Math.sign(turn)===-p.entry;
        const kfed=pretzel&&!p.board&&p.swap?.front&&p.swap.dir===-Math.sign(rotation)&&Math.abs(rotation)===270&&!flips;
        if(kfed){p.chain.push('K-Fed · 270° off');p.bank+=240;}
        else p.chain.push((rotation>0?'Left ':'Right ')+(pretzel?'Pretzel ':'')+Math.abs(rotation)+'° off');
      }
      if(p.grabbed)p.chain.push(p.grabbed);
      const score=Math.round((Math.round(p.bank)+turned+airScore)*(saved||green?.much?.7:1)); // a hand on the snow costs you
      if(low)p.lastHuck={...low,score,hit,error:Math.abs(error),name:p.chain.join(' · '),at:low.name};
      if(p.chain.length||p.airTime>.55)p.feat={kind:p.fromRail?'rail':'air',name:p.chain.join(' · '),score,spun,flips:Math.abs(flips),grab:p.grabbed||'',air:p.fromRail?0:p.airTime,off:Math.abs(error)*deg,centre:p.fromRail?p.review?.center??null:null,slid:p.fromRail?p.slid:0,pipe:!!tube,...green&&{perfect:green.perfect,shaky:!!green.much}};
      if(p.chain.length){
        const extra=link(p,score), name=p.chain.join(' · ')+(p.linked>1?` · Line of ${p.linked}`:'');if(p.feat)p.feat.line=p.linked;
        p.points+=score+extra;st.tricks++;if(score>st.best){st.best=score;st.bestName=name;}
        announce(p,name+(saved?' · Saved it':green?.much?' · Stumbled':green?.perfect&&Math.abs(turned)+360*Math.abs(flips)>=360?' · Perfect landing':'')+'  +'+(score+extra));
      }
      else if(p.airTime>.55) {p.points+=score;announce(p,(saved?'Saved it':hit>7?'Heavy landing':low?.low?'Low and floaty':'Clean landing')+'  '+p.airTime.toFixed(1)+' s');}
      p.entry=0;p.chain=[];p.bank=0;
      if(green?.much&&!saved){p.v*=1-.3*green.much;if(green.much<.12||!canStep(p,{v:0,hit:0,lean:0,most:1}))wobble(p,.45+2*green.much,Math.sign(error||p.aided)||1);else{catchIt(p,byWhat(p),Math.sign(error||p.aided)||1);wobble(p,.4,p.stumSide);}}
    } else if(p.slipOff){
      const o=p.slipOff;p.v=along*(.97-.12*o.much);if(o.late)keepUp(p,byWhat(p),o.side,.6);else wobble(p,.15+.75*o.much,o.side);
      if(o.how==='astride')p.straddle={f:o.f,side:o.side,t:0,out:0};
      if(!o.late)announce(p,o.how==='astride'?'A foot each side':o.much>.6?'Saved it':'Stepped off');
    } else if(canStep(p,{v:along,hit,lean:p.pitch,most})&&!(p.lost&SKIS))keepUp(p,byWhat(p),p.saveSide||1,.7);
    else {p.v*=.8;p.down=Math.max(p.down,.55);if(!fall(p,along*1.1,hit,0,course,came)&&p.lost&SKIS)fall(p,9,0,0,course,came);}
    if(p.own&&!tube&&!rideOn&&!p.slip&&!p.taught&&p.airTime>.12&&meet(p,course,hit)>.45&&!p.chain.length)announce(p,'Landed half on');
    p.yaw=snap;p.impact=clamp(hit/7,.12,1);{const soft=course.snow(p.s,p.x), d=depthOf(soft);plunged(p,course.firm?depthOf(course.firm(p.s,p.x)):d,hit);if(p.plunge>.05){p.soft=Math.max(p.soft,soft);if(course.firm)p.firm=Math.max(p.firm??0,course.firm(p.s,p.x));}p.sinkV+=d*Math.min(3,.5*hit)*(1+.5*p.plunge);}
  }
  if(!rail)p.swap=null;
  if((miss||p.slip)&&p.huck)p.lastHuck={at:p.huck.name,fell:true,score:0,parts:[]};
  p.over=false;p.huck=null;p.trail=p.skim=p.cork=p.furl=p.pike=0;p.thrown=null;p.face=1;
  p.approach=null;p.gripTimer=0;p.grip=null;p.sector=null;p.settling=false;p.crossing=0;if(miss||p.slip)p.cross=p.crossK=0;
  // A thumb still resting on the grab must not pop on landing, and a flip must not brake. A brake held since before the bump was never a flip.
  const again=p.buffer>(rail?SOON-.17:0) && !miss && !p.slip;p.buffer=0;
  if(miss||p.slip)p.resume=p.low=false;
  touchdown(p,again);
  p.flick=false;p.gasReady=p.gas>-.3||p.gasReady&&!p.flipReady;p.gasWait=0;p.slide=.32;p.popped=true;
  p.surface=rail?(rail.box?'box':'rail'):'snow';
  p.turn=way;p.heading=Math.round((p.yaw-way)/(rail?pi/2:pi))*(rail?pi/2:pi);p.pitch=p.spin=p.flip=p.lean=p.axis=0;
  if(p.dip&&!rail&&!tube&&!miss&&!p.slip&&!p.done&&p.v>1.2&&Math.abs(p.gas)<.92){p.manual=p.way=p.dip;p.press=.5*p.dip;p.gasReady=false;}
  p.style=null;p.laid=p.dip=0;p.trace=null;
  p.slip=false;p.slipOff=null;
  if(again)p.noseReady=p.gas<.3;
  if(again&&!p.low){if(!tube)p.y=rail?course.railY(rail,spot(rail,p)):course.height(p.s,p.x);pop(p,course);}
}
// Left thumb in the air. Sideways spins, up and down flips, and the diagonals in
// between go off axis: a little lean corks it, more takes it right round.
// Predict whether this pop will return to the steel or clear the end.
// A sideways flick chooses the direction. Assisted riders spot a swap or
// a 270 out, advanced riders keep direct control of rotation.
function spotRail(p,course,dt){
  const flight=p.railFlight;
  if(!flight||p.slip)return false;
  if(hard(p,'air')>=2){ // the turn is yours. All it needs to know is what is coming, for the feet to square up to
    if(p.airTime<=dt*1.1){const f=flight.rail, over=t=>p.y+p.vy*t-FALL*t*t/2, v=Math.max(.1,p.v), time=(ahead(f)-spot(f,p))/v, n=onward(p,course,f), t=n&&(n.on-along(n,p))/v;
      flight.steel=!!p.crossing||!flight.off&&time>0&&over(time)<=course.railY(f,ahead(f))||!!n&&over(t)>course.railY(n,n.s+n.on)-.3;}
    return false;
  }
  if(Math.abs(p.gas)>.4&&p.flipReady){p.railFlight=null;return false;}
  // Popped halfway round a butter: finish on the nearest quarter.
  const w=flight.way||0, square=Math.round((p.startYaw-w)/(pi/2))*pi/2+w, start=p.startYaw;
  const f=flight.rail, end=ahead(f), time=(end-spot(f,p))/Math.max(.1,p.v);
  if(!flight.off&&p.airTime<=dt*1.1){
    flight.exit=time<=0||p.y+p.vy*time-FALL*time*time/2>course.railY(f,end);
    // Off the end, but with another one there to land on: you turn as you would for a hop along the same rail.
    const n=flight.exit&&onward(p,course,f), reach=n&&(n.on-along(n,p))/Math.max(.1,p.v);
    if(n&&p.y+p.vy*reach-FALL*reach*reach/2>course.railY(n,n.s+n.on)-.02){flight.exit=false;flight.gap=clamp(airLeft(p,course,n),.3,.9);}
  }
  if(!flight.off&&!flight.dir&&Math.abs(p.move)>.42&&p.airTime<(flight.auto?.07:.19)){
    flight.dir=Math.sign(p.move);flight.at=p.airTime-dt;flight.offset=p.yaw-p.startYaw;
  }
  const sideways=Math.abs(Math.sin(square-w))>.8;
  const home=wrap((p.before||0)+w-square,2*pi);
  const delta=square-start+(flight.dir?(flight.exit?(sideways?1.5:1):(sideways?1:.5))*pi*flight.dir:
    flight.exit&&sideways?Math.sign(home)*pi/2:0);
  const duration=flight.exit?(flight.auto?.28:.49):flight.gap?Math.min(.55,flight.gap*.92):.41;
  const t=clamp((p.airTime-(flight.at||0))/(duration-(flight.at||0)),0,1);
  const offset=flight.offset||0, next=p.startYaw+offset+(delta-offset)*t*t*(3-2*t);
  p.spin=(next-p.yaw)/dt;p.yaw=next;
  return true;
}
// A flip picked with a stick move is a promise: it goes all the way round by itself. The stick decides how long you spin.
function styled(p,st,out,dt){
  const goal=st.dir*2*pi*st.n, left=goal-p.pitch, quick=(1+.12*(p.tucked||0)-.12*(p.stretch||0))*(st.n>1?1.12:1);
  // Flatspins and underflips turn first and tip over after.
  const wait=(st.kind==='flat'||st.kind==='under')&&Math.abs(p.yaw-p.startYaw)<.9&&p.airTime<.25;
  p.flip=follow(p.flip,wait?st.dir*2:st.kind==='flip'&&(p.own||p.steered)&&!p.whip?st.dir*clamp(fill(p),1.2,9.8):clamp(left*8,-9.8,9.8)*quick,wait?6:8,dt);
  const over=Math.abs(left)>.9;
  let want=out?st.turn*(over?wait?9:5.6:8)*quick*knack(p,'spin'):0;
  if(!out&&hard(p,'air')<2||p.left<.24){const at=p.yaw-p.turn+p.spin*.1;want=st.turn||Math.abs(p.spin)>.5?clamp((Math.round(at/pi)*pi-(p.yaw-p.turn))*11,-12,12):0;if(hard(p,'air')>=2)want=0;}
  p.spin=follow(p.spin,want,9,dt);
  p.yaw+=p.spin*dt;p.pitch+=p.flip*dt;
  p.axis=follow(p.axis,over?p.axisGoal:0,9,dt);
}
function rotate(p,dt){
  sideFlip(p,dt);if(turnedAcross(p)&&p.move){const x=p.move;p.move=0;turnOver(p,dt);p.move=x;}else turnOver(p,dt);
}
function turnOver(p,dt){
  const how=hard(p,'air'), helped=how<2, much=how>1?1-.7*(how-1):1; // from Medium to Expert the help at the end of a spin fades out
  if(p.over&&!p.slip&&!p.style&&(Math.abs(p.trail)>.08||p.hands>.05||reaching(p)&&p.clear<LOW)&&Math.abs(p.flip)<4&&Math.abs(p.pitch)<1){
    // Low over a knuckle: the spin is yours as always, and the loaded end hangs down to the snow whichever way it points.
    const free=Math.abs(p.move)>.06&&p.left>.2, square=(Math.round((p.yaw-p.turn+p.spin*.13)/pi)*pi+p.turn-p.yaw)*11;
    p.spin=follow(p.spin,free?p.move*9*(1-.45*p.hands)*knack(p,'spin'):helped||p.left<.2?clamp(square,-12,12)*(helped?1:.35):0,free?5:helped?16:3,dt);p.yaw+=p.spin*dt;
    p.dip=p.left<.5&&Math.abs(p.gas)>.25&&Math.abs(p.trail)>.3?Math.sign(p.trail):0;
    const goal=tipTo(p,p.clear)*(1-p.hands), was=p.pitch;p.pitch=follow(p.pitch,goal,16,dt);p.flip=(p.pitch-was)/dt;p.axis=-(p.yaw);
    return;
  }
  if(p.thrown&&!p.slip){goOver(p,dt,knack(p,'spin'));return;}
  if(p.slip){p.yaw=follow(p.yaw,Math.round(p.yaw/pi)*pi,9,dt);p.pitch=follow(p.pitch,0,9,dt);return;}
  // Close to the snow and the right way up there is no time for a flip: the stick tips your ends instead, ready to land in a press.
  const level=wrap(p.pitch,2*pi), low=!p.pipe&&!p.plain&&!(p.whip&&p.whipAge<.3)&&!p.approach&&p.left<.5&&p.airTime>.15&&Math.abs(level)<(p.board&&p.dip?1.2:.5)&&Math.abs(p.flip)<(p.board&&p.dip?5:3);
  p.dip=low&&p.dipFree&&Math.abs(p.gas)>.25&&Math.abs(p.move)<.8*Math.abs(p.gas)?Math.sign(p.gas):0;
  if(p.dip){
    p.spin=follow(p.spin,helped?clamp((Math.round((p.yaw-p.turn)/pi)*pi+p.turn-p.yaw)*11,-12,12):0,helped?16:8,dt);p.yaw+=p.spin*dt;
    // A board is tipped right up at first, base to the world, and comes back to meet the snow.
    if(p.board)p.flip=follow(p.flip,clamp((clamp(p.gas,-.8,.8)*(.5+.75*clamp((p.left-.16)*4,0,1))-level)*9,-4.5,4.5),18,dt);
    else p.flip=clamp((clamp(p.gas,-.8,.8)*.5-level)*9,-3,3);
    p.pitch+=p.flip*dt;p.axis=follow(p.axis,0,9,dt);
    return;
  }
  if(!p.settling&&p.airTime<.7&&Math.abs(p.pitch)<1.2&&!p.approach&&!p.fromRail){const g=gesture(p.trace);if(g&&p.left>(g.n?AIRY*.8*(g.n>1?1.6:1):.45))setStyle(p,{...g,dir:g.dir*p.face});}
  if(p.flipReady&&Math.abs(p.gas)>.3){if(Math.abs(p.flip)>1.5)p.tucking=true;}else if(p.tucking){p.tucking=false;p.letGo=p.pitch;} // how far round you let go of a flip
  if(freeing(p)){if(p.style?.n&&p.threw!==p.style){p.threw=p.style;throwStyle(p,p.style,knack(p,'spin'));}freeSpin(p,dt,knack(p,'spin'));return;}
  const st=p.settling&&!p.style?.n?null:p.style, out=Math.hypot(p.move,p.gas)>.3;
  if(st?.n){styled(p,st,out,dt);return;}
  // A cork picked with a stick move keeps its tilt for as long as the stick is out, whichever way that is.
  const x=st?out?st.turn:0:p.spinReady?p.move:0, y=st?out?-.55:0:p.flipReady?p.gas*p.face:0, size=Math.hypot(x,y);
  const tilt=size>.3?Math.atan2(Math.abs(y),Math.abs(x)):0; // 0 flat, 90° straight over
  const full=2*pi, half=pi, dir=Math.sign(y), turn=Math.sign(x);
  // Yours to ride: a push is one long flip that takes the flight, a flick goes as fast as it was thrown (whip.js).
  const mine=(p.own||p.steered)&&!p.approach, pushed=mine&&!p.whip&&!p.pipe&&tilt>1.2; // off to a side you need the rest of the flight to spin, so those stay as quick as they were
  // Upright is either back the way you came or on round to the next one. Assisted
  // riders commit to one while there is still time to reach it.
  const under=full*Math.floor(p.pitch/full), away=(goal)=>{const d=goal-p.pitch;return Math.abs(d)/10.5+(d*p.flip<0?.1+Math.abs(p.flip)*.017:.09);};
  const slack=[under,under+full].map(g=>p.left-away(g));
  let upright=full*Math.round((p.pitch+(helped?p.flip*.2:0))/full);
  if(helped && !p.settling && !p.approach && (Math.max(...slack)<.09||p.left<.27)){p.settling=true;p.goal=slack[0]>slack[1]?under:under+full;}
  if(p.settling)upright=p.goal;
  else if(helped && slack[+(upright>under)]<.05 && slack[+(upright<=under)]>.05)upright=upright>under?under:under+full;
  // Once you let go of a flip that is well on its way, you are going round, however slowly.
  if(size>.3&&Math.abs(y)>.2||!helped||p.approach)p.flipTo=null;
  else if(p.flipTo==null&&!p.settling&&Math.abs(p.flip)>1.5){
    const way=Math.sign(p.flip), done=wrap(p.pitch,full)*way, past=done<0?done+full:done, next=p.pitch+way*(full-past); // how far round since you were last upright
    if(past>(p.longFlip?.3:1.2)&&(full-past)/Math.max(.05,p.left-.3)<9||(full*Math.round((p.pitch+p.flip*.2)/full)-p.pitch)*way>0)p.flipTo=next+(p.whip&&mine?way*full*Math.max(0,Math.floor((Math.abs(p.flip)*.8*(p.left-.3)-full+past)/full)):0);
  }
  if(p.flipTo!=null&&!p.settling)upright=p.flipTo;
  // A tight tuck turns faster, open legs slower.
  const quick=1+.16*(p.tucked||0)-.24*(p.stretch||0);
  const free=!p.settling;
  const spinning=free && Math.abs(x)>.06 && tilt<1.36, inverted=free && size>.3 && tilt>.87 && (!pushed||p.longFlip||p.left>LEAST), corked=free && spinning && tilt>.42 && !inverted;
  // Stretched first, then a tuck to finish it. Once you are going the way you push, the turn you threw is what you have.
  const back=p.longFlip&&pushed&&p.pitch*dir<0&&Math.abs(p.pitch)>.6, over=back?-dir:dir; // pulling against it only stretches you, it never turns you back
  const own=pushed&&inverted&&(back||p.pitch*dir>=0)||p.longFlip&&!p.whip&&mine&&p.flipTo!=null;
  if(own&&(!p.longW||p.airTime<.3))p.longW=clamp(GLIDE*fill(p),1.2,9.6);
  const ball=own&&p.longW?tuckNow(p,y,(size>.3?over:Math.sign(p.flip))*p.longW,dt,helped):p.pullIn=0, gone=(ball?p.longW*=p.zipped:p.longW)*turned(LONG+(1-LONG)*ball)/turned(LONG);
  const pace=pushed?own?gone:6:(p.whip&&mine?whipped(p,9.6,16):9.6)*Math.min(1,Math.abs(y)*1.15)*quick*(1-.05*p.laid); // how fast over
  // With nothing to push against, a body can only build on the turn it left the ground with: quickly at first, then less and less.
  const throwing=4+4*Math.exp(-p.airTime*2.5);
  if(spinning){p.spin=follow(p.spin,x*(inverted?6.2:9)*quick*(p.approach?Math.max(1,knack(p,'spin')):knack(p,'spin')),throwing,dt);p.turnTo=null;p.turning=true;}
  else if(helped && !p.approach && !p.fromRail){
    // Coming off a sideways slide with no input, turn back the way you were facing.
    const home=p.fromRail&&Math.abs(p.spin)<1?p.before||0:0, away=p.yaw-p.turn-home+p.spin*.13;
    p.turnTo??=p.turn+home+half*Math.round(away/half*(p.fromRail?.96:1));
    if(p.turning){const way=Math.sign(p.yaw-p.startYaw)||1;p.aided=(p.turnTo-p.yaw-p.spin/8)*way;p.turning=false;} // what was still missing when you let go, past what the spin itself would have carried you
    // What is left of the turn takes what is left of the flight, so a 180 comes round slowly all the way down to the snow.
    const need=p.turnTo-p.yaw, rate=Math.min(Math.abs(need)*11*much,Math.max(Math.abs(need)/Math.max(.05,p.left-.3),.9)*much,12);
    p.spin=follow(p.spin,Math.sign(need)*rate,(p.left<.35?16:7)*much,dt);
  } else if(how<3&&(p.railFlight||p.approach)&&(p.airTime>.04||p.railFlight?.auto)){
    // With the stick let go your feet square up by themselves, the short way: to the steel you are about to land on, or back under you.
    const steel=p.railFlight?p.railFlight.steel:true, step=steel?half/2:half, home=steel?0:p.before||0, away=p.yaw-p.turn-home+p.spin*.13;
    p.spin=follow(p.spin,clamp((home+step*Math.round(away/step*(steel?1:.96))+p.turn-p.yaw)*13,-13,13),p.railFlight?.auto?26:16,dt);
  } else p.spin=follow(p.spin,0,8,dt);
  p.yaw+=p.spin*dt;
  if(inverted){
    // Which shoulder leads: over the back is a rodeo or misty, late over the side is a flatspin.
    if(Math.abs(p.pitch)<.5 && !p.lean){
      p.shoulder=dir<0 && Math.abs(p.yaw-p.startYaw)>half/2;
      p.axisGoal=(tilt>1.36?0:p.shoulder?1.05:.5)*(turn||0)*-dir;
    }
    p.longFlip=pushed;p.flip=follow(p.flip,over*pace,7,dt);
  } else if(corked){
    const goal=upright+dir*1.28*clamp((p.left-.12)*4,0,1);
    if(Math.abs(p.pitch)<.3)p.axisGoal=.62*turn*-dir;
    p.flip=follow(p.flip,clamp((goal-p.pitch)*7,-7,7),14,dt);
  } else if(helped||Math.abs(wrap(p.pitch,full))<1.3 && Math.abs(p.flip)<4.5)
{
    // Stretched out long a body turns slowly, so what is left of the flip takes what is left of the flight.
    const need=upright-p.pitch, long=p.flipTo!=null&&!p.settling&&need*p.flip>0, rate=long&&own&&p.longW?Math.min(Math.abs(need)*9,gone):long?Math.min(Math.abs(need)*9,Math.max(Math.abs(need)/Math.max(.05,p.left-.3),1.2),12):Math.min(Math.abs(need)*9,12);
    p.flip=follow(p.flip,Math.sign(need)*rate,long&&Math.abs(p.flip)>rate?6:14,dt);
  }
  else p.flip*=Math.exp(-.24*dt);
  p.axis=follow(p.axis,p.axisGoal||0,9,dt);
  p.pitch+=p.flip*dt;
  if(corked){const l=p.pitch-upright;if(Math.abs(l)>Math.abs(p.lean))p.lean=l;}
}
const named=p=>{p.grabbed=p.grabs.map(g=>(p.boned.includes(g)?'Tweaked ':'')+g.name).join(' to ');};
const HAND_ON=.36, HAND_OFF=.36, BONE_ON=.42, BONE_OFF=.26; // seconds
// Right thumb in the air. Grabs melt into each other, and each new one that
// really connects joins the trick.
function grab(p,dt){
  p.gripTimer=Math.max(0,p.gripTimer-dt);
  if(p.held && p.sector===null && !p.carry && !(p.hands>0||p.huck?.drag||reaching(p)&&p.clear<LOW)){p.restFor+=dt;if(p.restFor>.16)aimGrab(p,'rest',p.tweak);}
  if(!p.held && !p.gripTimer)p.grip=null;
  if(!p.held){const legs_=legShape(p);if(legs_)p.grip=legs_;}
  const on=p.left>.22&&!((p.squareTo||p.squared)&&p.grip==='shifty')?p.grip:null, offTime=clamp(p.left+.12,HAND_OFF,.62); // let go in time to land, and with time to spare the hand drifts home
  // One grab over a big jump is an unhurried thing. A small jump, or three times round, whips it in.
  const reachTime=HAND_ON*clamp((p.airTime+p.left)/1.3,.9,1.6)*(Math.abs(p.spin)>7||Math.abs(p.flip)>6?.8:1);
  if(on && !(on in p.holds))p.holds[on]=0;
  for(const id in p.holds){
    // A hand starts slowly, flies, and settles on the edge, and comes off the same way.
    const n=.5-Math.sin(Math.asin(1-2*clamp(p.holds[id],0,1))/3)+(id===on?dt/reachTime:-dt/offTime);
    if(id!==on && n<.03)delete p.holds[id];else p.holds[id]=n>=1?1:Math.max(0,n*n*(3-2*n));
  }
  // Counts from when the hand is surely on its way, so a slower, softer reach does not make a grab any harder to land.
  const got=on && p.holds[on]>.4 && grabInfo(p.board,on);
  if(got && !p.grabs.includes(got)){p.grabs.push(got);named(p);}
  // Once the hand has settled, keep pushing and the grab is poked out as far as the body goes. Ease off, or run out of air, and it comes back.
  const info=got && p.holds[on]>.75 && got, poke=info && info.tw && p.held && p.sector!=='rest' && p.left>.36 && Math.hypot(p.hand,p.weight)>.8;
  p.bone=clamp(p.bone+(poke?dt/BONE_ON:-dt/BONE_OFF),0,1);
  if(poke && p.bone>.7 && !p.boned.includes(info)){p.boned.push(info);named(p);}
  p.tucked=p.stretch=0;
  for(const id in p.holds)p[grabInfo(p.board,id).free?'stretch':'tucked']+=p.holds[id];
}
/* How a slide stays up: a body on a rail is a pole balanced on a fingertip. Any lean grows by itself until you push back. You push back by pedaling:
   one foot shoves forward and the other pulls back, and the shoulders turn the other way against them. The shove is what saves you, and the legs are
   only so long, so quick small pushes work and one long hold runs out. */
const GROW=[1.2,4.6,7,7.4,8.6], DAMP=[2.6,1.7,1.5,1.7,1.6], SHAKE=[.35,.9,1.4,1.35,1.6], TEETER=.5, HANG=[.1,.25,.3,.35,.45], SHOVE=.3, PUSH=7; // SHOVE: m/s of tipping one full pedal stroke takes off, PUSH: what holding it does
const THROW=[.4,.9,1.7,1.8,2.1]; // how hard a swap wants to carry on past where you stopped it
const OUTWARD=[.03,.07,.12,.2,.24]; // how much of the push a curved rail gives you tips you towards the outside of the bend
function balance(p,dt){
  const f=p.rail||p.railFlight.rail, how=hard(p,'balance'), [grow,damp,shake]=[GROW,DAMP,SHAKE].map(t=>grade(t,how)), thin=f.w>1.4?.35:f.w>.4?.8:1.15;
  if(p.rail){
    p.slideTime+=dt;p.slid+=p.v*dt;
    if(Math.abs(p.tip)<.3)p.centerTime+=dt;
  }
  p.wob+=dt;
  // Leaning a long way out, your arms go round and your hips swing back in: it still tips you, but slowly enough to do something about it.
  const out=Math.abs(p.tip), leans=out<TEETER?p.tip:Math.sign(p.tip)*(TEETER+(out-TEETER)*grade(HANG,how));
  // Loading an end with pop held, the stick is busy turning you, so your hips do the balancing. The faster you spin, the harder that gets.
  const busy=!!p.combo, easy=busy?.3:1;
  const nudge=easy/knack(p,'rails')**2*(1+.22*Math.abs(p.pivotRate))*shake*clamp(.7+.025*p.v,.75,1.3)*(1+.24*Math.abs(p.press))*(Math.sin(p.wob*2.3)+.6*Math.sin(p.wob*5.1+1));
  // Pop held with the stick right over to one side is getting ready to hop off, so it hardly tips you.
  const ready=p.low&&!busy&&Math.abs(p.move)>.55&&p.tip*p.move>-.1?.15:1, set=p.low&&!busy&&p.lowTime<.7?ready<1?.35:.75:1; // knees bent for a hop, you are steadier for a moment
  // A push that is only saving your balance is not a wish to hop off.
  // With pop held it is one, and a thumb that shakes a little is still holding.
  const wish=p.rail&&!busy&&Math.abs(p.move)>(p.tip*p.move<-.15?p.low?.9:9:p.low?.55:.72);
  if(wish&&p.move*p.sideWay<0)p.sideTime=0;
  if(wish){p.sideTime=Math.min(.45,p.sideTime+dt);p.sideWay=Math.sign(p.move);}else p.sideTime=p.rail&&p.low?Math.max(0,p.sideTime-1.5*dt):0;
  // Light on a kink there is little to push against.
  const grip=clamp(p.load,.45,1), shove=busy?0:p.move*ready, was=p.pedal;
  p.pedalV+=dt*(260*(shove-p.pedal)-27*p.pedalV);p.pedal=clamp(p.pedal+p.pedalV*dt,-1.1,1.1);
  // With an end on each of two rails you can't tip over by yourself. Only a long push does it.
  const rest=!!p.twin&&!!p.rail;
  p.tipV+=dt*((rest?-3.2*p.tip:easy*set*grow*thin*leans)-(busy?3*p.tip:0)-(f.slant&&p.rail?grade(OUTWARD,how)*p.v*p.v*(f.slant(along(f,p)+.4)-f.slant(along(f,p)-.4))/.8:0)+nudge*thin*(rest?.5:1)+shove*PUSH*grip*(rest?.55:1)-damp*p.tipV)+SHOVE*grip*(p.pedal-was);
  p.tip+=p.tipV*dt;
  // Lean that far on skis and only one of them is still down. Hold it there and it counts.
  p.oneSki=!p.board&&!p.mono&&p.rail&&Math.abs(p.tip)>.42&&Math.abs(Math.cos(acrossSteel(p)))>.7?p.oneSki+dt:0;
  if(p.oneSki>.45&&!p.chain.includes('One ski')){p.chain.push('One ski');p.bank+=140;announce(p,p.chain.join(' · '));}
  p.steady+=dt*(Math.abs(p.tip)<.3?1:0);
  if(p.pair>.9&&p.rail&&p.rail!==p.paired){p.paired=p.rail;p.bank+=120;announce(p,'Perfect balance: both skis on');}
  return Math.abs(p.tip)>1;
}
/* Boots and bindings. Both need you standing still, and both take a moment bent down over your feet.
   Loose boots walk fine but steer late, hold less edge and pop lower. */
const still=p=>(p.surface==='snow'&&p.v<1.2||p.foot)&&!p.fix&&!p.down&&!p.tumble&&!p.hop;
/* Down in the snow with your skis or board on: tumbling, getting up, or sitting. Nothing you steer moves you, only the slide does. */
function down(p,course,dt,oldX,oldS){
  p.sway+=dt*2.8;p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-5*dt);p.buffer-=dt;endStop(p,dt);if(p.going)p.time+=dt;
  p.edge=follow(p.edge,0,8,dt);p.brake=follow(p.brake,0,8,dt);p.press=follow(p.press,0,9,dt);p.rate=p.edgeBias=p.pitch=0;p.windup=null;p.low=false;
  if(p.held&&p.spent)p.held=false;
  if(p.fix)fixing(p,dt);
  const fell=p.tumble>0;
  if(p.foot&&!fell){walk(p,course,dt);return;}
  if(fell)tumbling(p,course,dt);else posture(p,dt);
  const limp=p.sim&&!p.rise, now=[p.s,p.x], c=1/Math.hypot(1,p.grade), was=p.x;
  if(limp){p.s=course.open?p.s:clamp(p.s,-40,course.length);tickSale(p);}else{p.s=Math.min(course.open?1e9:course.length,p.s+p.v*c*Math.cos(going(p))*dt);p.x+=p.v*c*Math.sin(going(p))*dt;}
  if(course.open)hem(p,course,dt);else p.x=course.room(p.s,p.x,was,p.y);
  const h=(s,x)=>course.height(s,x), n=.25;
  if(!limp){const t=p.turn;guardEdges(p,course,oldX,oldS);p.turn=t;p.y=h(p.s,p.x);}else placed(p,course,now,h(p.s,p.x));
  p.grade=(h(p.s+n*Math.cos(p.base),p.x+n*Math.sin(p.base))-h(p.s-n*Math.cos(p.base),p.x-n*Math.sin(p.base)))/n/2;
  p.lie=follow(p.lie,-Math.atan(p.grade),16,dt);if(!limp)p.vy=p.v*p.grade*c;p.load=1;
}
function tickSale(p){if(p.sold){p.sold=false;p.stats.yards=(p.stats.yards||0)+1;announce(p,'Yard sale!');}else if(p.lost&SKIS&&p.knew!==(p.lost&SKIS)){if(!p.yard)announce(p,popped(p.lost&SKIS,p));}p.knew=p.lost&SKIS;}
function bend(p,what,time){p.fix={what,t:0,time};p.v=0;p.going=false;p.windup=null;}
export function buckle(p){
  if(p.fix||p.sled>0)return;
  if(!still(p)){announce(p,'Stop first to reach your boots');return;}
  bend(p,'boots',1.1);
}
export function bindings(p){
  if(p.fix||p.sled>0)return;
  const kit=p.board?'board':'skis';
  if(!still(p)){announce(p,p.board?'Stop first to unstrap':'Stop first to step out');return;}
  if(p.foot){
    if(p.lost&SKIS){gather(p);p.haul=true;} // no need to hunt for it all: everything is back and you click in where you stand
    if(!p.haul&&away(p)){announce(p,'Walk back to your '+kit);return;}
    if(p.haul)setDown(p,true);else if(p.kit.up||p.kit.over)Object.assign(p.kit,{up:0,over:0,turn:clamp(wrap(p.turn,2*pi),-1.35,1.35)}); // laid flat, bindings up, before you step in
  }
  p.seated=p.crawling=false;bend(p,'bindings',p.board&&!p.clicks?p.foot?2.1:1.4:p.foot?1.4:.8);
}
/* On foot you can take the skis or board with you: `haul` is true while you carry them, `kit` is where they lie or will lie.
   They change hands halfway through bending down. */
export const NEARBY=2.2;
const away=p=>Math.hypot(p.s-p.kit.s,p.x-p.kit.x)>NEARBY;
// Skis go down the way you face, but never pointing uphill, or they would slide off backwards once you are in them.
function setDown(p,ride,course){const face=wrap(p.turn,2*pi);p.kit=ride?{s:p.s,x:p.x,turn:clamp(face,-1.35,1.35),heading:0}:{...restingPlace(p,course,face),heading:0};}
// Hold it another way, or in the other hand. With nothing to carry, your hands go in your pockets.
export function regrip(p){
  if(p.sled>0||!p.foot||p.fix||p.tumble||p.seated||p.crawling)return;
  if(p.haul)announce(p,(p.board?'Board ':'Skis ')+nextGrip(p));else{p.pockets=!p.pockets;announce(p,p.pockets?'Hands in your pockets':'Hands out');}
}
export function haul(p,course){
  if(p.sled>0||!p.foot||p.fix)return;
  if(p.lost&SKIS){announce(p,'Walk to each ski to pick it up');return;}
  if(!p.haul&&away(p)){announce(p,'Walk back to your '+(p.board?'board':'skis'));return;}
  if(p.haul)setDown(p,false,course);
  p.pockets=false;bend(p,p.haul?'drop':'lift',p.kit.up?.95:1.25); // stood up it is in reach, and nobody has to bend down for it
}
function fixing(p,dt){
  const f=p.fix;f.t+=dt;
  if(p.foot&&f.what!=='boots'){
    if(f.t>f.time/2&&p.haul===(f.what!=='lift'))p.haul=!p.haul&&f.what==='lift';
    const k=1-Math.exp(-9*dt);if(p.kit.up){ // you face them, and they turn with you as you twist them in or out of the snow
      const a=p.kit.s-p.s, b=p.kit.x-p.x, far=Math.hypot(a,b)||1, way=far>.1?Math.atan2(b,a):p.turn+p.base;p.turn+=wrap(way-p.base-p.turn,2*pi)*k;if(!p.kit.wall)p.kit.turn+=wrap(p.turn-p.kit.turn,2*pi)*k;
      p.s+=(p.kit.s-Math.cos(way)*INFRONT-p.s)*k;p.x+=(p.kit.x-Math.sin(way)*INFRONT-p.x)*k;p.yaw=p.turn;
    }else if(f.what==='bindings'){p.s+=(p.kit.s-p.s)*k;p.x+=(p.kit.x-p.x)*k;} // step up to them, and turn the way they point
    else{ // lying down: you stand beside them, on the side that leaves them by the hand you carry them with
      const lies=p.kit.heading+p.kit.turn, way=lies+(Math.abs(wrap(lies-p.turn,2*pi))>pi/2?pi:0), b=BESIDE*sideOf(p.grip||0), a=way+(p.base||0), ds=p.kit.s+b*Math.sin(a)-p.s, dx=p.kit.x-b*Math.cos(a)-p.x, far=Math.hypot(ds,dx), go=Math.min(far,1.3*dt,far*9*dt);
      p.turn+=wrap(way-p.turn,2*pi)*k;p.yaw=p.turn;if(far>.002){p.s+=ds/far*go;p.x+=dx/far*go;p.stride+=go*4;}
    }
    if(f.what==='bindings')p.turn+=wrap(p.kit.heading+p.kit.turn-p.turn,2*pi)*k;
  }
  if(f.t<f.time)return;
  p.fix=null;
  if(f.what==='boots'){p.loose=!p.loose;announce(p,p.loose?'Boots loose':'Boots buckled');}
  else if(f.what==='lift')announce(p,(p.board?'Board ':'Skis ')+gripName(p));
  else if(f.what==='drop')announce(p,p.board?'Board down':'Skis down');
  else if(p.foot){p.foot=p.haul=false;p.surface='snow';p.heading=p.kit.heading;p.s=p.kit.s;p.x=p.kit.x;p.turn=p.kit.turn;p.yaw=p.heading+p.turn;p.kit=null;p.jog=p.run=false;p.rate=p.edge=p.vy=0;p.flex=Math.min(p.flex,.36);announce(p,p.board?'Strapped in':'Clicked in');}
  else {p.foot=true;p.haul=false;p.move=p.gas=0; /* you stand there until you walk */ p.surface='foot';p.kit={s:p.s,x:p.x,turn:p.turn,heading:p.heading};p.turn=p.yaw;p.rate=p.edge=p.brake=p.press=0;p.spring=0;announce(p,p.board?'Unstrapped':'Out of your skis');}
}
// Nobody walks straight into a trunk: a step before it you turn just enough to pass.
function sidestep(p,course,way){
  if(!course.around||p.prone>.5&&p.v<.1||deckAt(course,p.s,p.x)!==null)return 0;const c=Math.cos(way), n=Math.sin(way);let near=1.9, by=0;
  for(const o of course.around(p.s,p.x,2)){const a=o.s-p.s, b=o.x-p.x, u=a*c+b*n, w=b*c-a*n, room=o.r+.42;if(u>0&&u<near&&Math.abs(w)<room){near=u;by=-(Math.sign(w)||1)*Math.atan2(room-Math.abs(w),Math.max(.15,u-o.r));}}
  return by;
}
/* Your walk right now: how fast, how quickly the legs go round (rad/s), what `share` of the time each boot stands on the snow, and how far
   ahead of the hips it lands. A boot that stands has to stay where it is while you pass over it, so its reach comes from the other three. */
// Uphill every step is shorter. Somebody in a hurry still gains about a metre of height a second, kicking steps.
const climbing=(p,run)=>{const g=Math.max(0,p.grade||0), k=clamp(1-1.3*g,.35,1);return run&&g>.2?Math.max(k,Math.min(.9,1.1*Math.hypot(1,g)/g/(5*(1-.52*(p.wade||0))))):k;};
export function gait(p){
  const low=p.prone, run=p.run&&!low, wade=p.wade||0;
  const pace=mix((run?mix(3.5,5.6,p.sprint||0):1.45)*(p.loose?1.1:1)*(p.haul?.92:1)*(1-.52*wade),.75,low)*climbing(p,run);
  const v=clamp(p.v||pace,.2,pace), g=strides(v,p), beat=mix(g.beat,5.4*v/pace,low), share=mix(g.share,.64,low);
  return {pace,beat,share,reach:share*pi*v/beat};
}
/* One leg, once round. At 0 it is halfway through the air, at pi it stands under you. `z` runs from 1, just landed, to -1, about to leave.
   `up` is how high the boot is lifted, `tip` how far it is rolled (heel first, then up on the toe) and `in_` how much of your weight is on it. */
export function legAt(a,share,wade=0){
  a=wrap(a,2*pi);const half=(1-share)*pi;
  if(Math.abs(a)<half){
    const u=(a/half+1)/2, k=clamp(mix(u,(u-.2)/.74,wade),0,1), m=Math.max(-1.3,-2*(1-share)/share), q=k*k, c=q*k; // out of deep snow it comes straight up first
    return {z:-(2*c-3*q+1)+(c-2*q+k)*m+(3*q-2*c)+(c-q)*m,up:Math.sin(pi*u)**mix(.9,.7,wade),tip:.5*(1-ease_(u*1.5))-.26*ease_((u-.5)*2),in_:0};
  }
  const t=((a<0?a+2*pi:a)-half)/(2*pi*share);
  return {z:1-2*t,up:0,tip:-.26*(1-ease_(t/.15))+.5*ease_((t-.64)/.36),in_:ease_(t/.24)};
}
const PLUNGE=.15; // on foot all your weight is on one boot, so it goes this much deeper than the firm snow skis float on
/* What running costs. A run starts as a jog and grows into a sprint over two seconds. Sprinting leaves you out of breath, which shows once you stop, and never slows you. */
function effortful(p,dt,size){
  const runs=p.run&&size>.7&&!p.prone&&p.v>2;p.sprint=follow(p.sprint,runs?1:0,runs?1.1:3,dt);if(p.sprint<.001)p.sprint=0;
  p.puff=clamp(p.puff+dt*(runs&&p.v>4.2?1/22:-1/14),0,1);
}
// Walking in boots: a brisk 1.9 m/s, or a jog that grows to 5.6. Forward is away from the camera, uphill is slower, and nothing slides.
function walk(p,course,dt){
  if(p.sled>0){drive(p,course,dt,{tell:t=>announce(p,t),edge:()=>{const v=p.v;p.v=Math.abs(p.sledV);hem(p,course,dt);if(p.v<Math.abs(p.sledV))p.sledV=Math.sign(p.sledV)*p.v;else p.v=v;},off:(v,hit,side,says)=>thrown(p,course,v,hit,side,says)});return;}
  if(busy(p,course,dt,t=>announce(p,t))){p.yaw=p.turn;p.load=1;return;}
  const sat=p.seat>0||p.seated;posture(p,dt);
  const size=p.fix||sat?0:Math.min(1,Math.hypot(p.move,p.gas)), way=p.view+(p.own&&!course.open?p.behind:0)+Math.atan2(p.move,p.gas);
  /* You turn as fast as your feet can: on the spot in about half a second, in a wide bend at a run. Asked to go back the way you came, a runner brakes first. */
  const by=size>.05?wrap(way+sidestep(p,course,way+p.base)-p.turn,2*pi):0, cut=Math.abs(by)>2&&p.v>2.4, most=p.fly>0?1.5:cut?1.6:mix(7.5,3.6,clamp((p.v-.8)/4,0,1)), rate=clamp(by*(p.fly>0?1.5:9),-most,most);
  p.turn+=rate*dt;p.bank=follow(p.bank,p.fly>0?0:clamp(p.v*rate/9.81,-.42,.42),7,dt);
  const cs=Math.cos(going(p)), sn=Math.sin(going(p)), g=(course.height(p.s+.4*cs,p.x+.4*sn)-course.height(p.s-.4*cs,p.x-.4*sn))/.8;
  if(p.jog)p.run=true; // the Run button stays on, Shift is only while held
  // Deep snow comes up to the knee: every step has to be lifted out and pushed in again, so you wade.
  p.wade=follow(p.wade,p.hop?0:depthOf((course.firm||course.snow)(p.s,p.x)),5,dt);
  p.grade=g;const slow=slowed(p,course,going(p));let {pace}=gait(p);pace=mix(pace,slow.pace*(p.haul?.9:1),slow.on)*slow.k*Math.max(0,1-.6*p.soak-.8*Math.max(0,p.soak-.3));
  // Nobody is at full speed, or stopped, from one step to the next. In the air you keep the speed you left with.
  const want=size>.05?cut?.6:pace*size*(1-.35*Math.min(1,Math.abs(by)))*(1-.62*clamp(p.duck/.6,0,1))*(1-.25*Math.abs(p.past)):0;effortful(p,dt,size);p.haste=follow(p.haste,p.fly>0||p.prone?0:clamp((want-p.v)/2.6,-1,1),7,dt);
  if(!(p.fly>0))p.v+=clamp(follow(p.v,want,want>p.v?5:6,dt)-p.v,-6.5*dt,(p.v<2?5.5:3.2)*dt);
  if(p.v>.02)p.stride+=dt*gait(p).beat*(p.fly>0?.15:Math.min(1,p.v/.2));
  const was=p.x, at=[p.s,p.x];p.s=course.open?p.s+p.v*cs*dt:clamp(p.s+p.v*cs*dt,0,course.decor?.indoor?course.length:course.city||course.street||!p.rooms||!villageOf(course)?Math.min(course.length,course.finish+84):course.finish+109);p.x+=p.v*sn*dt;
  if(course.open)hem(p,course,dt);else p.x=course.room(p.s,p.x,was,p.y);
  if(course.block&&!(p.rooms&&deckAt(course,p.s,p.x)!==null)){const t=p.turn;crash(p,course);p.turn=t;} // a building has its own doors and walls, see inside.js
  for(const o of p.others||[]){const a=p.s-o.s,b=p.x-o.x,far=Math.hypot(a,b);if(far<.75&&far>.01&&o.surface!=='air'){p.s=o.s+a/far*.75;p.x=o.x+b/far*.75;}} // step round people
  for(const o of p.folk||[]){const a=p.s-o.s,b=p.x-o.x,far=Math.hypot(a,b);if(far<.46&&far>.01){p.s=o.s+a/far*.46;p.x=o.x+b/far*.46;}} // in a crowd you come closer, with a shoulder turned
  if(!city(p,course,dt,at,going(p),size))ground(p,course,dt,going(p));
  // Up against something you stop: nobody keeps marching into a wall.
  if(!p.act&&!(p.fly>0)){const got=Math.max(0,((p.s-at[0])*cs+(p.x-at[1])*sn)/dt);if(got<p.v*.7)p.v=Math.max(got,p.v-14*dt);}
  p.yaw=p.turn;p.grade=g;p.load=1;p.lie=0;p.pitch=0;
  handle(p,course,dt,going(p),size);
}
/* Deep snow lies COVER metres thick on the firm hill the ride runs on, and is only drawn on top of it (powder.js). `sink` is how much further
   down you press. `depthOf` turns softness into how much of all that there is: none on the trail, all of it in untouched snow. */
export const COVER=.24, depthOf=soft=>{const t=clamp((soft-.3)/.6,0,1);return t*t*(3-2*t);};
/* You ride deep snow like a slow spring. Speed lifts you towards the top, and the pillows the wind left lift you and
   let you down. Leaning into a turn or landing presses you down, and letting go
   at the end of the turn floats you back up, a little higher than you started. */
/* How soft the snow is to ride on. Nearly always that is how soft it is (`soft`). On the heli-ski lines it lies deep but carries you fast, so there
   it is less (`firm`, from course.firm). Speed, turning and landings go by this one; the trench, the float and the body go by `soft`. */
export const ridden=p=>p.firm??p.soft;
function floating(p,dt){
  const d=depthOf(p.soft)*clamp(sinks(p),.5,1.5), to=d*(.24-.36*clamp(p.v/15,0,1)+.1*pillow(p.s,p.x)*clamp(p.v/8,0,1)+.33*p.edge*p.edge+.07*clamp(p.load-1,-1,2)+.12*Math.abs(p.slash)*(1-.8*p.chop)-.05*p.chop+.34*p.plunge);
  p.sinkV+=((to-p.sink)*62-p.sinkV*6.4)*dt;p.sink=clamp(p.sink+p.sinkV*dt,-.17*d,(.44+.3*p.plunge)*d);
  if(d<.01)p.sink=p.sinkV=0;else if(p.sink<=-.17*d||p.sink>=(.44+.3*p.plunge)*d)p.sinkV=0;
}
/* Off the snowmobile, by a tree, a hard landing or a hill that is too steep to cross. The machine stays where it is, and your gear lies by you when you are up. */
function thrown(p,course,v,hit,side,says){
  const way=going(p), c=Math.cos(way), n=Math.sin(way), solid=says.startsWith('Into');
  Object.assign(p,{sledS:p.s,sledX:p.x,sledW:way,sled:0,sledV:0,sledSlip:0,sledAir:0,sledP:0,sledR:0,sledLean:0,foot:false,flung:1,surface:'snow',lost:0,knew:0,kit:null});
  // Over the bars you carry on the way you were going, a little to the side when something solid stopped the machine.
  const go=Math.max(6.5,v*.8), push=solid?side*(1.5+.12*v):side*2.4;
  const ok=fall(p,Math.max(9,v),hit,side,course,{vel:[go*n+push*c,Math.max(1.6,p.vy*.3+1.8),go*c-push*n],turn:[1.2*c,0,-1.2*n]});
  if(!ok){Object.assign(p,{foot:true,flung:0,lost:0,knew:0,surface:'foot',kit:{s:p.s,x:p.x,turn:clamp(p.turn,-1.3,1.3),heading:0}});p.v=0;announce(p,says);return;}
  p.v=go;p.impact=1;p.downSide=side;p.swing=0;p.rate=0;p.stats.falls++;down_(p,course);announce(p,says);
}
// The end of a free roam map. You are held a good way inside it, on snow, on foot or in the air, and lose the speed that was taking you out.
function hem(p,course,dt){
  const s=clamp(p.s,...course.span), x=course.room(p.s,p.x);if(s===p.s&&x===p.x)return;
  p.s=s;p.x=x;p.v*=Math.max(0,1-dt*2.5);if(!p.ttl)announce(p,'Edge of the map');
}
/* Free roam. Nothing but your own steering turns you, and no trail or slope ever does. `base` is what the camera looks along: it comes round
   behind the way you are going, and the skis keep pointing where they point. */
function heading(p,course,dt){
  const by=p.turn*(1-Math.exp(-2.6*dt));p.base+=by;p.turn-=by;p.yaw-=by;p.swing=0;
  // Standing still you can step round on the spot, so you are never stuck facing up the hill.
  if(p.v<1.2&&Math.abs(p.move)>.2&&!p.pressure&&!p.padPressure)p.turn+=p.move*1.5*(1-p.v/1.2)*dt;
  // Metres through the trees are counted, and called out when you come back out onto a trail.
  if(!p.foot&&course.woods(p.s,p.x)>.3&&p.soft>.3)p.woods+=p.v*dt;
  if((p.tickN=(p.tickN+1)%12)||p.ttl>0)return;
  const t=course.onTrail(p.s,p.x,p.on);if(!t){if(!course.near(p.s,p.x))p.on=-1;return;}
  const m=Math.round(p.woods);p.woods=0;
  if(m>=40){p.points+=m;p.stats.woods=Math.max(p.stats.woods||0,m);announce(p,'Tree line '+m+' m  +'+m);p.on=-1;}
  else if(p.on!==t.n){p.on=t.n;announce(p,t.title);}
}
/* On a trail, `turn` is measured from the trail, which bends. When a person steers, a bend must not carry them or their camera round with it:
   they keep pointing the way they pointed on the hill, and have to turn to follow the trail. */
function straighten(p,course,from){
  const by=course.turned(p.s)-course.turned(from);
  if(Math.abs(by)>.2)return; // moved somewhere else
  p.behind-=by;if(!p.pipe&&!p.rail){p.turn-=by;p.yaw-=by;p.startYaw-=by;}
}
// The camera comes round behind the way you are going, as quickly as in free roam. Over a jump and on foot it stays where it was.
function follows(p,dt){if(p.surface!=='air'&&!p.foot)p.behind+=((p.pipe?0:p.onWall?p.base:p.turn)-p.behind)*(1-Math.exp(-2.6*dt));}
// The stick on a trail turns you for as long as you hold it, until you are crossing the hill. Let go and you go straight on.
const crossing=p=>p.move*p.turn>0?p.move*clamp((1.45-Math.abs(p.turn))/.35,0,1):p.move;
// The stick in free roam. Held on a slope it brings you round until you cross the hill, not on up it. At walking pace you can turn any way.
function roaming(p,course){
  const fall=p.v>2.5&&course.fall?.(p.s,p.x);if(fall==null||fall===false)return p.move;
  const off=wrap(going(p)-fall,2*pi);return p.move*off>0?p.move*clamp((1.8-Math.abs(off))/.4,0,1):p.move;
}
// Help for riders who asked for it: a small lean round the next tree. Steering for yourself always wins.
function dodge(p,course){
  if(p.level==='advanced'||course.woods(p.s,p.x)<.12)return 0;
  const way=going(p), c=Math.cos(way), n=Math.sin(way), far=clamp(p.v*1.15,6,16), wide=p.level==='beginner'?1.5:1.1;let near=far, by=0;
  for(const o of course.around(p.s,p.x,far)){const a=o.s-p.s, b=o.x-p.x, u=a*c+b*n, w=b*c-a*n;if(u>.4&&u<near&&Math.abs(w)<wide){near=u;by=-(Math.sign(w)||1)*(wide-Math.abs(w)*.5)/(u*.45+1.5);}}
  return clamp(by,-.5,.5);
}
/* Trees and lift towers stand still. Meet one squarely with any speed and you go down. Brush past and you only lose some speed. */
function crash(p,course){
  const o=course.block(p.s,p.x);if(!o)return false;
  const ds=p.s-o.s, dx=p.x-o.x, far=Math.hypot(ds,dx)||.01, r=o.r+.2, over=p.y-course.height(o.s,o.x);if(far>=r||over>8.4*o.k)return false;
  const way=going(p), square=-(ds*Math.cos(way)+dx*Math.sin(way))/far, side=Math.sign(Math.cos(way)*dx-Math.sin(way)*ds)||1, air=p.surface==='air';
  const came=motionOf(p,course), soft_=!o.tough&&!air&&canTrip(p,square*p.v,1), hits=!p.foot&&square*p.v>=(o.tough||3.2)&&p.down<=.4&&!soft_;
  if(!hits||o.tough){p.s=o.s+ds/far*r;p.x=o.x+dx/far*r;}
  if(square<=0)return false;
  p.turn+=side*Math.min(.6,square*.5);
  if(soft_&&square*p.v>=3.2&&!(p.stum>.5)){keepUp(p,2,side,.35);p.yaw=p.heading+p.turn+p.pivotTurn;return false;}
  if(!hits){p.v*=1-.5*square;if(!air)p.yaw=p.heading+p.turn+p.pivotTurn;return false;}
  if(!air)finishButter(p,true);
  const v=p.v;p.v=Math.max(.6,p.v*.12);p.woods=0;p.windup=null;p.chain=[];p.bank=0;p.impact=1;p.downSide=side;p.stats.falls++;p.swing=0;
  p.rate=0;fall(p,v,v*square+3,side,course,came);down_(p,course);
  announce(p,o.what?'Into the '+o.what.toLowerCase():o.rock?'Into the rock':o.k===1.1&&o.r>.5?'Into a lift tower':'Into a tree');return true;
}
/* Somebody ran into you, or you into them (bump.js). `hit` is how they met and `sign` which side of it you are on: 1 is pushed along it, -1 back.
   Both weigh about the same, so each takes half. `what` is 'stagger' or 'down', and `says` goes on screen. */
export function bumped(p,course,hit,sign,what,says=''){
  if(p.tumble>0||p.fix)return false;
  const got=hit.meet*.5*sign, ps=hit.ns*got, px=hit.nx*got, way=going(p), c=Math.cos(way), n=Math.sin(way), side=Math.sign(px*c-ps*n)||1, much=clamp(hit.hard/7,0,1);
  if(p.foot){p.v=Math.max(0,p.v*(1-.7*much));p.s+=ps*.08;p.x=clampX(p,course,p.x+px*.08);if(says)announce(p,says);return true;}
  if(what==='down'&&!p.wall&&!p.pipe){
    const came=motionOf(p,course), v=p.v;came.vel=[came.vel[0]+px,came.vel[1]+.12*hit.hard,came.vel[2]+ps];finishButter(p,true);
    if(fall(p,Math.max(v,5),hit.hard+3,side,course,came)){p.v=Math.max(.6,Math.hypot(v*c+ps,v*n+px)*.6);p.windup=null;p.chain=[];p.bank=0;p.impact=1;p.downSide=side;p.swing=0;p.rate=0;p.stats.falls++;down_(p,course);if(says)announce(p,says);return true;}
  }
  if(p.seated||p.seat>0)return true;
  const along=p.v+ps*c+px*n, off=px*c-ps*n;p.v=Math.max(0,along);
  if(p.surface==='snow'&&!p.rail){const by=clamp(off/Math.max(4,p.v),-.3,.3);p.turn+=by;p.yaw=p.heading+p.turn+p.pivotTurn;wobble(p,.15+.6*much,side);}
  if(says)announce(p,says);return true;
}
const clampX=(p,course,x)=>course.open?x:course.room?course.room(p.s,x,p.x,p.y):x;
// An edge catches on flat snow and you go straight over it. Only the story asks for this.
export function catchEdge(p,course){
  if(p.foot||p.tumble||p.surface!=='snow'||p.v<3)return false;
  const came=motionOf(p,course), v=p.v;finishButter(p,true);p.windup=null;p.chain=[];p.bank=0;p.impact=1;p.downSide=1;p.stats.falls++;
  announce(p,'Caught an edge');if(!fall(p,Math.max(12,v),4,1,course,came))return false;p.v*=.5;down_(p,course);return true;
}
// Deep snow has to be pushed out of the way, which costs more the faster you go. Wide skis and boards ride higher in it.
/* What your own skis or board do to a turn. On firm snow narrow ones go from edge to edge faster and bite harder. In deep snow the edge has nothing to bite: there it is all about
   how high you ride (`deep`), so wide ones come round easily and skinny ones plough. Riding backwards on ones that only like going forward is slower work. */
const turnsIn=(p,soft)=>((p.gear.quick??1)*(1-.6*soft)+.6*soft)*(1+soft*((p.gear.deep??1)-1))*(Math.cos(p.heading)<0?.5+.5*(p.gear.back??1):1);
const bites=(p,soft)=>((p.gear.hold??1)*(1-.7*soft)+.7*soft)*(1+.6*soft*((p.gear.deep??1)-1));
const PLOUGH=.011, float=p=>p.board?.78:clamp(1-(p.skiWidth-.088)*7,.75,1.2), sinks=p=>p.gear?.float?(p.board?.78:.95)/p.gear.float:float(p);
/* How hard the snow stops you, m/s². Edges set across firm snow bite hardest. In deep snow a wedge hardly works, while sideways skis
   push up a pile that stops you faster the faster you hit it. */
function stopping(p){
  const across=Math.abs(p.slash), soft=ridden(p);
  return p.brake*(5.3*(1-across)*(1-.5*soft)+across*(8.4-1.6*soft+.014*soft*p.v*p.v)+p.chop*(1.5+.45*p.v)); // chop turns dig in harder the faster you come at them, and settle at a jog
}
function drag(p,tuck){return .5*AIR*(TALL+(TUCK-TALL)*tuck)*p.tall/p.kg;}
/* Off the side of the steel. Your body decides how it goes (save.js): one foot down on each side, a step off to one side, or a real fall. */
function comeDown(p,course,f,side,{rate=Math.abs(p.tipV)*.42+.45,lean,spin=p.twirl+p.pivotRate,hit=0}={}){
  const d=clamp(along(f,p),f.on,f.off), top=course.railY(f,f.s+d), spot_={s:0,x:0};put(f,spot_,d,side*(f.w/2+.3));
  const tall=Math.max(0,top-course.height(spot_.s,spot_.x)), end=comeOff(p,f,{tall,lean,rate,spin,hit,across:p.yaw-p.turn});
  if(end.how==='fall'&&canLandIt(p,{tall,far:end.far,can:end.can,v:p.v})){end.how='step';end.late=true;}
  p.missed=f;p.chain=[];p.bank=p.entry=0;p.float=false;p.approach=null;p.crossing=0;
  if(end.how!=='fall'){
    if(p.rail)launch(p,0);
    p.fromRail=true;p.slip=true;p.windup=null;p.resume=p.low=false;p.slipOff={...end,f,side};
    if(end.how==='step')p.turn+=side*Math.atan2(1.5+.35*Math.abs(p.tipV),Math.max(p.v,1.5));
    p.saveSide=side;return true;
  }
  return end;
}
// Stepped over it with a foot on each side, you ride on like that until there is room to bring one leg across. If it comes up under you, it hurts.
function straddling(p,course,dt){
  const o=p.straddle, f=o.f, d=along(f,p);
  if(p.tumble||p.foot||p.surface!=='snow'||d>f.off+.1){p.straddle=null;return;}
  const tall=course.railY(f,f.s+d)-course.height(p.s,p.x), step=tall<.5&&(o.t>.16||o.out);
  if(roomOver(p,f,tall)<-.02){racked(p,course,f);return;}
  o.t+=dt;if(step)o.out=Math.min(1,(o.out||0)+dt/.42);
  const u=o.out||0, x=o.side*(f.w/2+.3)*u*u*(3-2*u);put(f,p,d,x);p.turn-=askew(f,p)*(1-Math.exp(-9*dt));
  if(u>=1){p.straddle=null;p.missed=f;}
}
// A foot went down on each side and the steel was too high for that.
function racked(p,course,f){
  p.slipOff=p.straddle=null;p.railFlight=null;
  const how=motionOf(p,course), y=p.yaw+course.turned(p.s);how.tripped=.25;how.pushed=[.9*Math.cos(y),0,-.9*Math.sin(y)];
  p.stats.falls++;p.missed=f;p.chain=[];p.bank=0;announce(p,'Racked it');if(fall(p,Math.max(7.2,p.v),2,p.saveSide,course,how))down_(p,course);
}
// Fly through a glowing ring and it counts towards the trick you are doing.
function through(p,course,s,x){
  for(const o of course.rings){
    const a=(p.s-o.s)*o.c+(p.x-o.x)*o.n;if(a<0||a>2||(s-o.s)*o.c+(x-o.x)*o.n>=0)continue;
    if(Math.hypot((p.x-o.x)*o.c-(p.s-o.s)*o.n,p.y+1-o.y)<o.r){p.bank+=250;p.stats.rings=(p.stats.rings||0)+1;p.chain.push('Ring');announce(p,p.chain.join(' · '));}
  }
}
/* The odd things on the made-up mountains: vents, lava, trampolines, bumpers, speed strips and cannons. They throw you up, or on along the line you are
   already riding, and never turn you. In the air they only add to the trick you are in the middle of, so you can land on a trampoline any way up. */
const FLING={vent:'Eruption',lava:'Hot feet',jelly:'Bounce',bumper:'Bumper',cannon:'Human cannonball',jet:'Air jet'};
function wonders(p,course,dt){
  p.flung=Math.max(0,(p.flung||0)-dt);if(p.foot||p.fix||p.tumble>0||p.seat>0||p.seated||p.rail||p.float||p.slip||!p.going)return;
  const air=p.surface==='air';
  for(const o of course.pads){
    if(!o.mid&&Math.abs(o.s-p.s)>80||!touching(o,p.s,p.x))continue;
    if(o.kind==='boost'){if(!air&&p.v<o.to){if(p.boost!==o){p.boost=o;o.hits++;}p.v=Math.min(o.to,p.v+o.push*dt);}continue;}
    const up=p.y-course.height(p.s,p.x), hill=(course.height(p.s+.5*Math.cos(going(p)),p.x+.5*Math.sin(going(p)))-course.height(p.s-.5*Math.cos(going(p)),p.x-.5*Math.sin(going(p)))), rise=p.vy-p.v*hill; // speed away from the snow
    if(o.tall&&air&&up<o.tall){if(rise<o.up)p.vy+=34*dt;if(p.flung<=0&&p.airTime>.2){o.hits++;p.flung=1.5;p.bank+=100;p.chain.push(o.name||FLING[o.kind]);announce(p,p.chain.join(' · '));}continue;} // it keeps blowing above the hole
    if(p.flung>0||air&&(rise>0||up+rise*dt>(o.high||.05)))continue;
    if(o.kind==='cannon'&&Math.abs(Math.sin(going(p)))>.5)continue; // you have to ride into the mouth of it
    const hit=air?Math.max(0,-rise):0, name=o.name||FLING[o.kind];
    if(!air){launch(p,.5);p.popped=false;}
    o.hits++;p.flings=(p.flings||0)+1;p.flung=o.tall?1.5:.35;p.impact=Math.max(p.impact,clamp(hit/14,.25,.8));
    if(o.kind==='cannon'){p.v=o.v*Math.cos(o.angle);p.vy=o.v*Math.sin(o.angle);}
    else{if(air&&o.kind==='jelly')p.v+=clamp(17-p.v,0,3); // springy enough to keep you going
      p.vy=p.v*hill+clamp(hit*.92,o.up,Math.max(o.up,o.most||16));}
    p.y=Math.max(p.y,course.height(p.s,p.x)+.06);p.left=1;p.bank+=o.pay||100;p.chain.push(name);announce(p,p.chain.join(' · '));
  }
}
// Ride or fly through a pane and it goes to pieces. It is whole again some seconds later.
function smash(p,course,s,y){
  if(p.foot||p.s<=s)return;
  for(const o of course.panes)if(s<o.s&&p.s>=o.s&&Math.abs(p.x-o.x)<o.w/2+.3&&Math.min(y,p.y)<o.y+o.h&&Math.max(y,p.y)+1.7>o.y&&!(o.by===p&&p.time<o.until&&p.time>o.until-7)){
    o.by=p;o.until=p.time+7;o.hits++;p.stats.smashed=(p.stats.smashed||0)+1;p.impact=Math.max(p.impact,.35);const name=o.name||'Smash';
    if(p.surface==='snow'&&!p.rail){p.points+=o.pay||100;announce(p,name+'  +'+(o.pay||100));}else{p.bank+=o.pay||150;p.chain.push(name);announce(p,p.chain.join(' · '));}
  }
}
// Floated off the end, or tipped over in the air above it: from here it is an ordinary fall.
function drop(p,course){
  p.float=false;
  if(Math.abs(p.tip)>1){const side=Math.sign(p.tip);if(p.railFlight&&comeDown(p,course,p.railFlight.rail,side)===true)return;p.slip=true;p.turn=(p.railFlight.way||0)+side*.32;nudgeOff(p.railFlight.rail,p,side*(p.railFlight.rail.w/2+.12));p.missed=p.railFlight.rail;p.chain=[];p.bank=p.entry=0;p.stats.falls++;announce(p,'Slipped off');topple(p,course,side);}
}
// Tipped past saving on a feature with some speed: you go over that side as a body, against the steel if it is in the way.
function topple(p,course,side){const how=motionOf(p,course), y=p.yaw+course.turned(p.s), over=side*(1.6+Math.abs(p.tipV));how.turn[0]+=over*Math.sin(p.turn);how.turn[2]-=over*Math.cos(p.turn);if(fall(p,p.v*1.15,2.5,side,course,how))down_(p,course);}
function tick(p,course,dt,board,poles){
  const oldX=p.x, oldS=p.s, air=p.surface==='air', rail=p.rail;
  p.board=board;
  // A practice drop starts at speed. Initialise from the actual snow under
  // the boots so a rut on frame one cannot look like a sudden takeoff.
  if(!air&&!rail&&!p.foot&&p.time===0&&p.v>0){
    p.grade=(p.y-course.height(p.s-.15*Math.cos(going(p)),p.x-.15*Math.sin(going(p))))/.15;
    p.vy=p.v*p.grade/Math.hypot(1,p.grade);
    p.lie=-Math.atan(p.grade);
  }
  if(p.pipe&&p.foot)p.pipe=p.wall=0;
  const tube=!rail&&!p.foot&&!p.fix?pipeAt(p,course):null;
  if(tube&&!p.pipe){if(course.open){const by=wrap(p.base,2*pi);p.base=0;p.turn+=by;p.yaw+=by;p.startYaw+=by;course.at(p);}enter(p,course,tube);}else if(p.pipe&&!tube&&!p.fix)leave(p,course);
  if(!p.pipe)p.toLip=null;
  if(air||rail||p.foot||p.fix)endStop(p,dt);
  if(p.tumble>0||p.seat>0||p.seated){down(p,course,dt,oldX,oldS);return;}
  if(p.fix)fixing(p,dt);
  if(p.foot||p.fix){p.move*=p.foot?1:0;p.sway+=dt*2.8;p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-5*dt);if(p.foot)walk(p,course,dt);return;}
  trace(p,dt);feelWhip(p,dt);
  stance(p,dt);
  pressure(p,dt);
  poise(p,dt);
  p.sway+=dt*(2.8+p.v*.15);
  if(Math.abs(p.gas)<.25){p.gasReady=p.flipReady=true;if(air&&!p.style)p.dipFree=true;if(p.airTime>.2)p.laid=0;}
  // A steer you were already holding doesn't become a spin when you roll over a bump. After a pop a full push always does: the key often goes down a hair before you leave the snow.
  if(Math.abs(p.move)<.2||air&&p.popped&&!p.pipe&&Math.abs(p.move)>.72)p.spinReady=true;
  if(stopped(p)&&!air){p.move*=.98;p.gas=Math.min(p.gas,p.v>QUICK||p.stopping==='hockey'?-1:-.55);p.gasReady=true;}
  const gas=p.way?0:p.gas; // a stick loading an end is not a tuck or a brake
  const drive=Math.max(0,gas), tuck=Math.min(1,drive*clamp((p.v-5)/4,0,1)*(1-p.surge)+.6*p.crouch); // you have to stand up out of a tuck to push
  if(!p.done&&(p.going||drive>.05)){p.going=true;p.time+=dt;}
  p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-5*dt);p.buffer-=dt;p.slide=Math.max(0,p.slide-dt);p.down=Math.max(0,p.down-dt*.8);
  p.stats.top=Math.max(p.stats.top,Math.hypot(p.v,air?p.vy:0));
  if(p.held && p.spent && !air)p.held=false;
  if(course.wallrides?.length&&wallRide(p,course,dt,WALL)){} // up a wall, see wallride.js
  else if(p.surface==='air'){
    if(p.popped&&!p.airTime&&!board){const k=strain.pop(Math.max(0,p.vy),p.spin), f=letGo(p,[k,k*.96]);if(f){shed(p,course,f,motionOf(p,course));announce(p,popped(f,p));}}
    p.airTime+=dt;
    if(p.pipe){if(p.fresh)carryOver(p);if(!p.slip&&!p.planting)rotate(p,dt);if(!p.planting)grab(p,dt);p.edge=follow(p.edge,0,6,dt);p.brake=follow(p.brake,0,8,dt);pipeAir(p,course,tube,dt);}
    else{
    if(p.tickN++%4===0){const l=landing(p,course);p.left=l.left;p.lieTo=-Math.atan(l.grade);}else p.left=Math.max(0,p.left-dt);
    if(p.over||p.hands){p.clear=Math.max(0,p.y-course.height(p.s,p.x));floatOver(p,p.clear,dt);}
    if(p.fresh)carryOver(p);
    p.lie=follow(p.lie,p.lieTo||0,2.2/Math.max(.35,p.left),dt);
    p.edge=follow(p.edge,0,6,dt);p.brake=follow(p.brake,0,8,dt);
    if(p.float){p.spin=0;if(balance(p,dt)||spot(p.railFlight.rail,p)>ahead(p.railFlight.rail))drop(p,course);}
    else if(!spotRail(p,course,dt))rotate(p,dt);
    grab(p,dt);
    const speed=Math.hypot(p.v,p.vy), k=drag(p,.35)*speed*dt, prev=p.y, was=p.s, side=p.x;
    p.v-=k*p.v;p.vy-=k*p.vy+FALL*dt;
    p.y+=p.vy*dt+FALL*dt*dt/2;
    p.s+=p.v*Math.cos(going(p))*dt;p.x+=p.v*Math.sin(going(p))*dt;
    guide(p,course,dt);
    if(p.railFlight?.rail.slant)round_(p,was,side);
    if(course.decor?.indoor||course.city||course.street){p.x=course.room(p.s,p.x,side,p.y); // the walls are there in the air too
      // So is a ceiling: your head stops there and you come down again.
      if(course.city?.roof){const top=course.city.roof(p.s,p.x,p.y)-1.72*Math.sqrt(p.tall||1);if(p.y>top){p.y=Math.max(course.height(p.s,p.x),top);p.vy=Math.min(p.vy,-.2);}}}
    else if(course.open)hem(p,course,dt);
    if(course.rings?.length)through(p,course,was,side);
    if(course.block&&crash(p,course))return;
    if(!p.slip)for(const f of steels(p,course)){
      const at=spot(f,p), before=spot(f,{s:was,x:side}), off=Math.abs(beside(f,p));
      {const gap=f.s+f.on-at, t=gap/Math.max(1,p.v);if(gap>0&&t<.1&&!f.bonk&&off<grip(f)/2+.3&&Math.abs(askew(f,p))<.5){ // the knees are already coming up for it
        const short=course.railY(f,f.s+f.on)+.01-p.y-p.vy*t+FALL*t*t/2;if(short>0&&short<TUCKED)p.y+=short*Math.min(1,dt/t);}}
      if(at<f.s+f.on-.25||at>ahead(f)+(f.bonk?.3:0)||course.open&&Math.abs(askew(f,p))>1)continue;
      if(f.bonk){const top=course.railY(f,at);if(p.tapped!==f.s&&off<f.w/2+.3&&p.y<top+.1&&p.y>top-.3)tap(p,course,f);continue;}
      const top=course.railY(f,at), catchAt=grip(f)/2+.3+grade(CATCHES,hard(p,'rails'));
      if(p.y<=top && prev>=course.railY(f,before)-.03 && off<catchAt && p.vy<p.v*(top-course.railY(f,at-.2))/.2+.02){p.y=top;contact(p,course,f);if(p.rail)return;break;}
      // Between two of them, with the skis or board across: the ends come down on both.
      if(p.y<=top&&prev>=course.railY(f,before)-.03-SAME&&off>=catchAt&&p.vy<p.v*(top-course.railY(f,at-.2))/.2+.02){
        const g=Math.abs(Math.sin(p.yaw-p.turn))>.66&&other(p,course,f,pi/2);if(g){const first=p.railFlight?.rail===g||off>Math.abs(beside(g,p))?g:f;p.y=course.railY(first,spot(first,p));contact(p,course,first,false,null,first===f?g:f);if(p.rail)return;break;}
      }
    }
    const astride=p.slipOff?.how==='astride'&&p.slipOff.f, on=astride&&along(astride,p);
    if(astride&&on<astride.off&&roomOver(p,astride,course.railY(astride,astride.s+on)-p.y)<-.02){racked(p,course,astride);return;}
    const h=course.height(p.s,p.x);
    if(p.surface==='air' && p.y<=h){
      const g=(h-course.height(p.s-.15*Math.cos(going(p)),p.x-.15*Math.sin(going(p))))/.15;
      if(p.vy<=p.v*g+.05){p.y=h;contact(p,course,null);}
    }
    }
  } else if(rail){
    let d=along(rail,p), at=rail.s+d, x=beside(rail,p);
    const g=(course.railY(rail,at+.12)-course.railY(rail,at-.12))/.24, c=1/Math.hypot(1,g);
    p.grade=g;p.phase+=dt*4;p.edge=follow(p.edge,0,9,dt);p.brake=0;p.rate=0;
    p.spring=follow(p.spring,.75*Math.abs(p.press),7,dt);
    // How hard the steel pushes back: your weight, plus speed squared times the bend. Dips press you down and drag more, humps let go.
    const bend=(course.railY(rail,at+BODY)+course.railY(rail,at-BODY)-2*course.railY(rail,at))/BODY**2, push=(p.v*c)**2*bend*c;
    p.v+=dt*(-G*g*c-SLICK[rail.box?'box':'rail']*Math.max(0,G*c+push)-drag(p,0)*p.v*p.v);
    let line=0;const had=p.twin, twin=p.twin=other(p,course,rail);
    if(twin)line=x; // you stay in between, where you came down
    else if(!board&&hard(p,'balance')>=2){
      // Keep a supporting ski over narrow steel as the feet rotate.
      const offset=skiGap(p.yaw-p.turn)*Math.sqrt(p.tall)*Math.cos(p.yaw-p.turn);
      if(Math.abs(offset)>rail.w/2+p.skiWidth/2){
        const side=p.railSupport===1?1:p.railSupport===2?-1:
          x*offset>0?-1:1;
        line-=side*offset;
      }
    }
    if(rail.back)line-=rail.back*.42*Math.abs(Math.sin(p.yaw-p.turn)); // turned across against a wall, you slide on your tails or tips and stay out of the wall
    let hung='', to=follow(x,line,9,dt);
    if(twin)p.half=0; // with an end on each, neither is hanging
    if(p.half){
      const spot_={s:0,x:0};put(rail,spot_,d,p.half*(rail.w/2+.2));
      const h=hanging(p,rail.w,x,acrossSteel(p),p.y-course.height(spot_.s,spot_.x),dt);to=h.x;hung=h.end;
    }
    d+=p.v*c*(rail.slant?Math.cos(rail.slant(d)):1)*dt;at=rail.s+d;put(rail,p,d,to);if(rail.slant)p.turn=rail.slant(d);
    if(twin)across_(p);
    if(!board&&hard(p,'balance')>=2)p.railSupport=twin?3:footing_(p,rail);
    p.y=course.railY(rail,Math.min(at,ahead(rail)));p.vy=p.v*c*g;
    if(push>G*.3)jolt(p,(push-G*.3)*dt);
    {const was=p.drop;[p.drop,p.dropV]=stretch(p.drop,p.dropV,push,c,grade(SINK,hard(p,'balance')),dt);
      if(was>.02&&p.drop<=0){p.impact=Math.max(p.impact,clamp(-p.dropV/7,0,1));jolt(p,-p.dropV*.6);p.dropV=0;}}
    p.load=follow(p.load,push<-G*.9||p.drop>0?.3:clamp(1+push/G,.2,3.4),14,dt);p.lie=follow(p.lie,-Math.atan(g),10,dt);
    p.bank+=p.v*dt*12*(1.35-Math.min(1,Math.abs(p.tip)));
    // One of the two ends, or you turn along them, and there is nothing under your middle: down you go on that side.
    if(had&&!twin&&Math.abs(x)>grip(rail)/2+.12&&at<ahead(rail)-.6)p.tip=1.01*Math.sign(x);
    else if(twin&&at>=ahead(rail)&&along(twin,p)<twin.off-.6){p.rail=twin;p.twin=rail;lineUp(twin,p);p.yaw=p.heading+p.turn+p.pivotTurn;return;}
    const fell=balance(p,dt), off_=hung==='down'&&p.half;if(fell)did(p,'balance',false,p.tip);
    if(hung){p.half=0;if(hung==='up'){p.bank+=60;p.chain.push('Pulled it up');announce(p,p.chain.join(' · '));}}
    if(off_&&!fell){p.tip=.3*off_;if(comeDown(p,course,rail,off_,{rate:.3,lean:.2})===true)return;}
    stall(p,dt,acrossSteel(p),t=>announce(p,t));
    if(fell||!p.parked&&p.stall<.1&&p.v<(rail.w>.55?.7:1.6)){ // on something wide you can creep along, or stop
      const side=Math.sign(p.tip)||1, end=fell?comeDown(p,course,rail,side):null;if(end===true)return;
      p.v=Math.max(p.v,2);launch(p,1.1);p.fromRail=true;p.slip=true;p.turn+=side*.32;nudgeOff(rail,p,side*(rail.w/2+.12));
      p.missed=rail;p.chain=[];p.bank=0;p.entry=0;if(fell)p.stats.falls++;announce(p,fell?'Slipped off':'Out of speed');
      if(fell)topple(p,course,side);
    } else if(p.drop>grade(LEGS,hard(p,'balance'))&&at<ahead(rail)-BODY){
      // Too fast for this kink: the steel drops away quicker than you can fall, so you float until it comes back up to meet you.
      launch(p,0);p.popped=true;
      const time=(ahead(rail)-at)/Math.max(.1,p.v);
      p.float=p.y+p.vy*time-FALL*time*time/2<course.railY(rail,ahead(rail));
    } else if(at>=ahead(rail)){
      if(p.steady>1&&Math.abs(p.tip)<.45){p.bank+=100;if(!p.chain.includes('Locked in'))p.chain.push('Locked in');}
      launch(p,0);p.popped=true;
    }
    p.yaw=p.surface==='air'?p.yaw:p.heading+p.turn+p.pivotTurn;
  } else if(p.pipe)pipeSnow(p,course,tube,dt,board,poles,drive,tuck);
  else {
    // A stick still back from a flip or a press gets a moment to let go. Held longer than that, it is asking to stop.
    if(!p.gasReady&&!p.way&&(p.gasWait+=dt)>=LETGO)p.gasReady=true;
    if(p.gasReady||p.way)p.gasWait=0;
    p.firm=course.firm?follow(p.firm??0,course.firm(p.s,p.x),9,dt):null;p.soft=follow(p.soft,course.snow(p.s,p.x),9,dt);
    const soft=ridden(p), across=Math.abs(p.slash);
    if(course.open)heading(p,course,dt);
    const slower=settingUp(p,course);p.setting=slower>0;
    {const c=Math.cos(going(p))*5, n=Math.sin(going(p))*5;p.steep=follow(p.steep,(course.height(p.s-c,p.x-n)-course.height(p.s+c,p.x+n))/10,1.4,dt);}
    chooseStop(p,dt,course);surfacing(p,dt);
    if(slower>1.2&&!p.stopping&&Math.abs(p.move)<.25&&p.check<=-PAUSE)swish(p);
    floating(p,dt);
    p.spring=follow(p.spring,drive,drive>p.spring?5:2.2,dt);
    const pivoting=p.combo||p.pressure||p.padPressure||Math.abs(p.pivotTurn)>.01;
    // Steering asks for a direction. How fast the skis can come round is set by how hard you can lean at this speed.
    // Whoever rides asks for a turn, and hands off they go straight on. Robots ask for a direction, and are helped towards jumps and round trees.
    const mine=p.own||course.open;let aim=mine?p.turn+(winding(p)?0:course.open?roaming(p,course):crossing(p))*(1-p.slide/.4)*.45:p.move*1.05*(1-p.slide/.4);
    if(!mine&&p.level!=='advanced'&&Math.abs(p.move)<.22&&p.v>3){
      const f=course.features.find(f=>f.kind!=='roller'&&!f.bonk&&f.s+(f.on||f.lip)>p.s&&f.s-p.s<34&&Math.abs(f.x-p.x)<(p.level==='beginner'?2.4:1.4)+(f.width||f.w)/4);
      if(f&&f!==p.missed)aim=clamp((f.x-p.x)/(Math.max(0,f.s-p.s)*.5+3),-.3,.3);
    }
    if(mine&&hard(p,'rails')<2&&Math.abs(p.move)<.22&&p.v>3)for(const f of steels(p,course)){
      const d=along(f,p), x=beside(f,p);if(f===p.missed||f.bonk||d>f.on||d<-8||Math.abs(x)>.7||Math.abs(askew(f,p))>.25||between(p,course,f))continue; // you are only trued up when you are already riding straight at the rail, not in between two
      aim=clamp(-x/(Math.max(0,-d)*.5+3),-.3,.3)+(f.way===undefined?0:f.way-p.base)+slant(f,p);aim=p.turn+wrap(aim-p.turn,2*pi);
    }
    if(!mine&&course.block&&!pivoting&&Math.abs(p.move)<.45&&p.v>3&&!steels(p,course).some(f=>f.s-p.s<34&&ahead(f)>p.s&&Math.abs(beside(f,p))<1.6))aim+=dodge(p,course);
    if(pivoting)aim=p.turn;
    // Reduced normal force over a crest limits edge grip. Loading the
    // outside ski builds support again over several physics steps.
    const carving=!board&&p.level==='advanced'&&!pivoting;
    // Groomed snow holds an edge. Cut-up snow lets go sooner, and deep snow has nothing hard under it: the turn comes round slower and rounder.
    const traction=(carving?clamp((.91+.15*Math.abs(p.edgeBias))*p.load,.28,1.08):1)*(1-.22*soft);
    const hold=traction*(p.gear?bites(p,soft):1)*(G*Math.tan(LEAN*(p.loose?.6:1))+(mine?pull(p,course):0))/Math.max(p.v,3.2), quick=4.2*(p.gear?turnsIn(p,soft):1), loose=p.gear?Math.sqrt(p.gear.quick??1)*(1+soft*((p.gear.deep??1)-1)):1;
    const slip=carving?clamp((Math.abs(aim-p.turn)*quick-hold)*p.v/32,0,1):0;
    p.skid=follow(p.skid,slip,10,dt);
    const want=clamp((aim-p.turn)*quick,-hold,hold)*(p.v>.3?1:0)*(1-.75*across);
    p.rate=follow(p.rate,want,p.loose?3.5:(8-4*soft)*loose,dt);p.turn+=p.rate*dt;
    const force=p.v*(p.rate+p.swing+(mine?0:course.curve(p.s)*p.v)); // sideways push of the turn, and of the bend for a robot that is carried round it
    p.edge=follow(p.edge,clamp(Math.atan(force/G)/LEAN,-1,1),11,dt);
    p.laid=follow(p.laid,mine?clamp((Math.abs(p.move)-.88)/.1,0,1)*clamp((Math.abs(p.edge)-.86)/.12,0,1)*Math.max(0,Math.sign(p.move*p.edge)):0,4.5,dt); // the stick held all the way over: laid right out, a hand on the snow
    const g=p.grade,c=1/Math.hypot(1,g);
    if(!board){const k=strain.turn(p.load,p.edge), f=letGo(p,[k*(1+.15*p.edge),k*(1-.15*p.edge)]);if(f){const how=motionOf(p,course);shed(p,course,f,how);p.stats.falls++;p.chain=[];p.bank=0;announce(p,popped(f,p));fall(p,Math.max(9,p.v),0,f===1?1:-1,course,how);down_(p,course);return;}}
    // Skating and poling get you going, then gravity does the work.
    POLE.listen(p,p.gas,p.own&&!p.held&&!p.low&&!p.way&&Math.abs(p.press)<.25&&p.brake<.2&&!stopped(p),board,dt);
    const push=(p.skins?0:shove(p,drive,board,poles)*(course.land?uphill(p):1))+POLE.pumping(p,Math.hypot(p.load,force/G),dt);
    if(p.gained>.3&&!p.pumpT){p.gained=0;if(p.ttl<=0)announce(p,'Good pump');}
    const grip=Math.hypot(G*c*Math.max(0,p.load),force);
    const before=p.v;
    if(p.skins)skinned(p,drive,g,dt);
    else if(p.going)p.v+=dt*(-G*g*c-(SNOW+.03*soft+.018*Math.abs(p.press)+.07*Math.abs(Math.sin(p.pivotTurn)))*grip-drag(p,tuck)*p.v*p.v-.07*(1-.45*(p.gear?.carve||0)*(1-soft))*Math.abs(force)-(carving?p.skid*grip*.11:0)-stopping(p)*(p.v>.1?1:0)-straddle(p)-PLOUGH*soft*soft*sinks(p)*p.v*p.v+push);
    if(slower)p.v=Math.min(p.v,before-slower*dt);
    p.v=clamp(p.v,0,34);
    if(p.v<.35&&p.brake>.2)p.v=0;
    pump(p,dt,poles&&!board);
    const vh=p.v*c, cs=Math.cos(going(p)), sn=Math.sin(going(p));
    const was=p.x;p.s+=vh*cs*dt;p.x+=vh*sn*dt;
    const room=course.open?p.x:course.room(p.s,p.x,was,p.y);
    if(room!==p.x){if((p.x-room)*p.turn>0)p.turn*=p.own?.985:.92;p.x=room;p.v*=1-dt*.8;}
    if(!course.open&&p.s>course.length){p.s=course.length;p.v=0;}
    // Riding on past the finish: the snow gets heavy before the end of the village, so you glide to a stop instead of hitting an edge.
    if(p.onward&&p.done&&!course.open&&cs>0){const left=Math.min(course.length,course.finish+84)-p.s;p.v=Math.min(p.v,Math.sqrt(Math.max(0,2*3.2*(left-1))/cs));}
    if(course.open)hem(p,course,dt);
    if(course.block&&crash(p,course))return;
    const h=course.height(p.s,p.x), g2=(h-course.height(p.s-.15*cs,p.x-.15*sn))/.15, c2=1/Math.hypot(1,g2), vy=p.v*c2*g2, a=(vy-p.vy)/dt;
    const flush=steels(p,course).find(f=>(f.ramp&&!f.bare||f.jam)&&along(f,p)>=f.on&&along(f,{s:oldS,x:oldX})<f.on&&Math.abs(beside(f,p))<f.w/2+.08);
    if(flush&&p.v>1.6&&Math.abs(askew(flush,p))<.28&&(board||hard(p,'rails')<2||railSupport(p,flush))){
      lineUp(flush,p);p.y=course.railY(flush,spot(flush,p));p.startYaw=p.heading;p.fromRail=false;
      p.grabs=[];p.boned=[];p.grabbed='';p.takeoff=null;p.airTime=0;
      finishButter(p,true);contact(p,course,flush,true);
    }else if(a<-(G+REACH+7*p.strap)*(1+3*p.sweep) && p.v>2.2 && h<p.y+p.vy*dt-G*dt*dt/2){
      // The ground fell away faster than you can fall. That is what a takeoff is. Pumping, your knees come up over the top of a roller and keep you on the snow.
      const y=p.y+p.vy*dt, a=Math.abs(p.turn)<.5?targetEntry(p,course):null;
      lift(p,0,a&&Math.abs(beside(a.f,p))<.6+a.f.w/2&&along(a.f,p)>a.f.lip-(a.f.bare?5:1)?a:null);p.y=Math.max(y,h);
    } else {
      /* Snow can only push a body up so hard. The side wall of a jump, or its back edge, comes up under the skis far quicker than that: the
         knees fold, it costs speed, and the body keeps most of the way it was going instead of being thrown up the wall. */
      let up=vy, slope=g2;
      if(a>SPRING){
        const most=p.vy+Math.min(a,face(p,course)?PRESS:SPRING)*dt;
        if(most<vy){up=most;const k=clamp(up/Math.max(.5,p.v),-.95,.95);slope=k/Math.sqrt(1-k*k);p.v*=1-dt*Math.min(3,(vy-up)*.35);}
      }
      p.y=h;p.vy=up;p.grade=slope;
      p.load=follow(p.load,clamp(1+a/G,0,3.6),14,dt);
      p.lie=follow(p.lie,-Math.atan((h-course.height(p.s-.15*Math.cos(p.base),p.x-.15*Math.sin(p.base)))/.15),16,dt); // skis stay flat on the hill whichever way they point
      p.yaw=p.heading+p.turn+p.pivotTurn;
      if(p.windup&&(p.s>=p.windup.s||p.windup.wait!==undefined&&(p.windup.wait-=dt)<=0)){if(p.windup.rail){p.windup=null;pop(p,course);}else lift(p);}
    }
    p.pitch=0;
  }
  if(p.straddle)straddling(p,course,dt);
  guardEdges(p,course,oldX,oldS);
  if(p.missed && (spot(p.missed,p)>=ahead(p.missed)||course.open&&Math.abs(beside(p.missed,p))>8))p.missed=null;
  if(!p.done && !course.open && p.s>=course.finish){p.done=true;p.finished=true;}
  // Riding from one trail onto the next, its name comes up once you are on the snow and nothing else is being called out.
  if(p.leg<course.legs.length-1&&p.s>=course.legs[p.leg+1].s){if(p.ttl<=0&&p.surface==='snow'&&!p.done){p.leg=course.legs.findLastIndex(l=>l.s<=p.s);announce(p,course.legs[p.leg].title);}}
}
/* The 360 camera on its pole. Changing hands takes a moment and waits for a grab to end: both hands meet in front of the chest and one lets go. */
function shoulderPole(p,dt){
  const to=p.poleTo<0?-1:1;
  if(!p.poleHand)p.poleHand=to;
  else if(p.poleHand!==to&&!(p.tucked>.03)&&!p.grip&&!p.fix)p.poleHand=clamp(p.poleHand+to*dt/.28,-1,1)||to*.001;
  const front=p.goofy?-1:1, {way}=p.cell?CELL:SELFIE, l=way(p.poleHold,1,p.board&&!p.foot,front), r=way(p.poleHold,-1,p.board&&!p.foot,front), k=(p.poleHand+1)/2, mid=1-Math.abs(p.poleHand);
  const x=l[0]*k+r[0]*(1-k), y=l[1]*k+r[1]*(1-k)+.25*mid, z=l[2]*k+r[2]*(1-k)+.8*mid, n=Math.hypot(x,y,z)||1, first=!p.poleX&&!p.poleY&&p.poleZ===1, ease=first?1:1-Math.exp(-dt*9);
  p.poleX+=(x/n-p.poleX)*ease;p.poleY+=(y/n-p.poleY)*ease;p.poleZ+=(z/n-p.poleZ)*ease;p.poleLen+=((p.poleWant||1.2)-p.poleLen)*(first?1:1-Math.exp(-dt*4));
}
// What the rider wears decides it: `worn` is the cleaned SELFIE settings, the cleaned CELL settings, or nothing. A phone's `poleLen` is how far the arm is stretched, 0 to 1.
export function wield(p,worn){
  if(!worn?.on){p.pole=0;p.cell='';return;}
  p.pole=1;p.poleTo=worn.hand;p.cell=worn.model||'';
  if(p.cell){p.poleHold=worn.shot;p.poleWant=CELL.SHOTS[worn.shot].reach;}else{p.poleHold=worn.hold;p.poleWant=worn.len;}
}
// Seconds until the next lip ahead of you, 99 when there is none near.
function nextJump(p,course){
  let t=99;if(p.v<3)return t;for(const f of course.features||[])if((f.kind==='jump'||f.kind==='knuckle'||f.kind==='rail')&&Math.abs(p.x-f.x)<(f.width||2)/2+2){const d=(f.s+(f.lip||0)-p.s)/p.v;if(d>0&&d<t)t=d;}
  const k=course.kicker?.(p.s,p.x);return k&&k.left>0?Math.min(t,k.left/p.v):t;
}
export function advance(p,course,seconds,board=false,poles=false){
  FALL=G*(course.float||1);askFeet(p);
  const n=Math.ceil(seconds*120);poles=p.poles=!!poles&&!(p.lost&12);
  for(let i=0;i<n;i++){
    const dt=seconds/n;
    p.reviewTime=Math.max(0,p.reviewTime-dt);
    if(p.free&&p.own||p.stum)comeRound(p,dt);else p.settleYaw*=Math.exp(-dt*14);p.settlePitch*=Math.exp(-dt*7);moveFeet(p,dt);
    const from=p.s, high=p.y;if(course.pads?.length)wonders(p,course,dt);tick(p,course,dt,board,poles);if(course.panes?.length)smash(p,course,from,high);if(p.own&&!course.open){straighten(p,course,from);follows(p,dt);}
    jamClocks(p,dt,!p.foot&&(course.city?.flights?treadAt(course,p.s,p.x)?.deep:course.treads?.(p.s,p.x)),t=>announce(p,t));
    {const c=coming(p,course);getOn(p,c&&-c.x,c&&c.to,dt);}
    steelBody(p,dt);
    if(p.own){feel(p,course,dt);if(rescued(p)){p.points+=120;announce(p,'Saved it  +120');}if(overGone(p)){const side=Math.sign(p.teeter);p.teeter=p.teeterV=0;if(canStagger(p,p.v))keepUp(p,byWhat(p),side,.55);else{p.stats.falls++;p.chain=[];p.bank=0;p.impact=1;announce(p,'Lost it');p.tipV=side*1.2;topple(p,course,side);}}}
    suspension(p,course,dt);sweeping(p,course,dt);feelUnder(p,course,dt);tremble(p,dt);
    moveBody(p,dt);
    if(p.foot||p.tumble||p.pipe)Object.assign(p,GIVE);else{const m=motionOf(p,course);recoil(p,dt,m.vel,p.yaw+course.turned(p.s),p.surface==='air'?p.spin:p.rate+p.pivotRate);}
    collect(p,course,dt);saving(p,dt);catching(p,dt);calmDown(p,dt);habits(p,IDLES,dt,()=>nextJump(p,course),poles);
    const air=p.surface==='air', tuck=p.way?0:Math.max(0,p.gas)*clamp((p.v-4)/5,0,1)*(1-p.surge);
    // Legs: long just after the pop, folded in the middle of the air, reaching for the snow, then soaking up the hit.
    const bend=air?(p.popped&&p.airTime<.14?.04:.16+.34*clamp((p.airTime-.1)*4,0,1)*clamp(p.left*4,0,1)+(freeing(p)&&p.airTime>.1?.62*Math.max(0,p.curl-.35)+(Math.abs(p.flip)>3?.12:0):Math.abs(p.flip)>3?.3:0)+(freeing(p)?0:.4*p.pullIn))*(1-(p.tucked?0:Math.max(.75*p.laid,.95*p.layout))):
      .3+.36*tuck+.34*p.crouch*(1-.35*tuck)+.22*clamp(p.load-1,-.6,1.6)+.08*p.shock+.21*Math.abs(p.press)+.14*p.impact+p.absorb+.14*Math.abs(p.edge)+(p.rail?.16:0)+.12*p.brake+.2*Math.abs(p.slash)+.35*p.down+.42*POLE.low(p.pumpT)-.24*POLE.high(p.pumpT);
    p.flex=follow(p.flex,clamp(p.fix?(p.fix.what==='bindings'&&(!p.board||p.clicks)&&p.foot?.36:.98):p.foot?.1:p.windup?.06:bend-.095*p.prepare,.05,.98),p.fix||p.foot?7:p.kick>0?legs(p.kick):air||p.windup?17:13,dt);
    p.arm=follow(p.arm,air||p.rail?.77:.35-.22*tuck,8,dt);
    if(!air)for(const id in p.holds)if((p.holds[id]=follow(p.holds[id],0,22,dt))<.004)delete p.holds[id];
    // Legs fold up under the hips in the air and reach down again to land.
    // Let go of a flip with time to spare and you stretch right out while it comes round (the turning is in rotate).
    p.layout=follow(p.layout||0,air&&p.left>.3&&!p.grip&&(p.flipTo!=null&&Math.abs(wrap(p.pitch,2*pi))>.5||p.longFlip&&Math.abs(p.flip)>.8&&Math.abs(p.pitch)>.2)?freeing(p)?clamp((.6-p.curl)/.3,0,1):1-p.pullIn:0,air?4.5:9,dt);
    p.reach=follow(p.reach,air?clamp(p.airTime*5,0,1)*clamp((p.left-.06)*4.5,0,1)*(1-.7*Math.max(p.laid,p.layout)):0,20,dt);
    turnHead(p,dt);notice(p,course,dt,going(p));tighten(p,course,going(p),dt);
    if(p.pole)shoulderPole(p,dt);
  }
  // What a good moment to pop looks like, for the on-screen cue.
  const vs=Math.max(1,p.v*Math.cos(p.turn));
  p.nextRail=nearby(p,course);
  p.lipIn=p.pipe&&p.surface==='snow'&&p.toLip?p.toLip:null;
  if(course.kicker&&p.surface==='snow'&&p.v>3){const k=course.kicker(p.s,p.x);if(k&&k.left/p.v<2.4)p.lipIn=k.left/p.v;}
  if(p.surface==='snow'&&p.v>3)for(const f of course.features)if((f.kind==='jump'||f.kind==='knuckle')&&Math.abs(p.x-f.x)<f.width/2+.3){const t=(f.s+f.lip-p.s)/vs;if(t>0&&t<2.4)p.lipIn=t;}
  if(p.surface==='snow')p.crest=p.v>2?crestAt(p,course):null;
  const end=p.rail?(ahead(p.rail)-spot(p.rail,p))/Math.max(1,p.v):1;
  p.charge=p.low&&p.surface!=='air'?clamp(p.crouch*1.05,0,1):0;
  p.popNow=p.rail?end<.2:p.surface==='snow'&&p.lipIn!==null&&p.lipIn<Math.min(.2,clockOf(p).perfect);
  p.balance=p.rail||p.float?p.tip:p.surface==='snow'&&!p.tumble&&!p.seated?p.poise:0;
}
/* Robot riders use the same snow, the same legs and the same two thumbs as you do. */
export function pilot(p,course,mind,dt,avoid=[]){
  p.quickKit=true;if(p.done||p.foot||p.fix||p.tumble){p.move=p.gas=0;return;}
  p.going=true;
  const air=p.surface==='air';
  // In a halfpipe: point it at a wall once, then let it run from one wall to the other.
  if(p.pipe&&!air){p.gas=0;p.move=Math.abs(p.turn)<.4?Math.sign(Math.sin(mind.swing)||1)*.95:0;if(p.held)release(p);p.spent=false;if(p.toLip!==null&&p.toLip<.12&&!p.windup)pop(p,course);return;}
  if(p.rail){p.move=clamp(-p.tip*1.5-p.tipV*.4,-1,1);p.gas=0;return;}
  if(air){
    const t=mind.trick;
    if(!t){p.move=p.gas=0;return;}
    // Over a knuckle there is time for one slow turn, or a hand on the snow.
    if(p.huck){p.move=t.spin&&p.airTime>.04&&p.left>.4?Math.sign(t.spin):0;if(t.grab!==undefined){const on=p.airTime>.13&&p.left>.4;if(on&&!p.held)loadPad(p,0,0,course);else if(!on&&p.held)release(p);}return;}
    p.move=t.spin&&p.airTime>.06&&!p.approach&&p.left>.42*Math.min(1,Math.abs(t.spin))?Math.sign(t.spin):0;
    if(t.grab!==undefined){const on=p.airTime>.18&&p.left>.34;if(on&&!p.held){loadPad(p,Math.sin(t.grab*pi/4),Math.cos(t.grab*pi/4),course);}else if(!on&&p.held)release(p);}
    return;
  }
  if(p.held)release(p);p.spent=false;
  if(!mind.goal||mind.goal.s+(mind.goal.lip||0)<p.s){
    const next=course.features.filter(f=>f.s>p.s+14&&!['roller','pipe','mound','spine'].includes(f.kind)&&!f.jib);
    const row=next.filter(f=>f.s<next[0].s+16);
    mind.goal=row.length?mind.pick?mind.pick(row):row[Math.floor(Math.random()*row.length)]:null;
    mind.trick=mind.bag[Math.floor(Math.random()*mind.bag.length)];mind.swing=Math.random()*6;
  }
  const f=mind.goal, gap=f?f.s-p.s:99;
  let tx=f&&gap<62?f.x:mind.keepTo??Math.sin(p.s*.045+mind.swing)*course.half(p.s)*.45, brake=0;
  for(const o of avoid)if(o!==p&&o.s>p.s-1&&o.s-p.s<p.v*1.1+3&&Math.abs(o.x-p.x)<1.5&&o.surface!=='air'){if(gap>18)tx=p.x+(p.x>=o.x?3:-3);if(o.v<p.v)brake=.4;}
  p.move=clamp((tx-p.x)*(gap<62?.16:.09)-p.turn*.5,-.75,.75);
  const pace=f?.kind==='rail'&&gap<62?Math.min(mind.pace,10):f?.kind==='knuckle'&&gap<62?Math.min(mind.pace,12.5):mind.pace; // rails are short: come at them slower
  p.gas=brake?-brake:p.v<pace?.35:p.v>pace+2?-.3:0;
  if(f&&Math.abs(p.x-f.x)<(f.w||f.width)/2+.6){
    const t=(f.s+f.lip-p.s)/Math.max(2,p.v);
    // Popping onto a short one would clear it, so ride straight on.
    if(t<.09&&t>-.02&&(f.kind!=='rail'||f.off-f.on>p.v*1.3&&nearby(p,course)===f))pop(p,course);
  }
}
const mix=(a,b,k)=>a+(b-a)*k, ease_=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
/* Something close by: the arm on that side comes up and the body leans off it. Straight ahead, both do. */
// Throwing a snowball: `p.toss` runs from 0 to 1. The hand goes back past the ear, comes over the top and follows through.
const ARM=[[0,.12,.5,.2],[.34,.24,1.25,-.17],[.5,.2,1.62,.1],[.66,.06,1.05,.3],[1,.1,.5,.18]];
function tossing(p,pose){
  const t=p.toss;if(!(t>0&&t<1))return;let i=1;while(t>ARM[i][0])i++;const a=ARM[i-1], b=ARM[i], k=ease_((t-a[0])/(b[0]-a[0])), s=p.tossHand||-1;
  pose.toss={s,w:ease_(Math.min(t/.14,(1-t)/.24)),at:[1,2,3].map(n=>mix(a[n],b[n],k))};pose.twist=(pose.twist||0)+s*(t<.34?.35*ease_(t/.34):.35-.7*ease_((t-.34)/.3))*Math.min(1,(1-t)/.3);
}
// Hit by a snowball: `p.ouch` runs from 0 to 1. In the face the head snaps away and a hand comes up, on the body you fold round it for a moment.
function flinching(p,pose){
  const t=p.ouch;if(!(t>0&&t<1))return;const k=ease_(Math.min(t/.1,1))*(1-ease_(clamp((t-.22)/.78,0,1))), s=p.ouchSide||0, f=p.ouchFront||1, head=p.ouchAt;
  pose.twist=(pose.twist||0)-.4*s*k;pose.tilt=(pose.tilt||0)-(head?.16:.1)*s*k;pose.lean=(pose.lean||0)+(head?-.2*f:.3*f)*k;pose.nod=(pose.nod||0)+(head?-.55*f:.25)*k;pose.look=(pose.look||0)-(head?.6:.2)*s*k;
  if(pose.crouch!==undefined)pose.crouch+=.18*k;const hand=.8*k*(head?1:.55);pose.guard=(s>0?[hand,.35*hand]:[.35*hand,hand]).map((g,i)=>Math.max(g,pose.guard?.[i]||0));
}
function guarded(p,pose,much=1){
  tossing(p,pose);  const g=p.guard*much;if(g<.01)return flinching(p,pose);const side=clamp(p.guardSide,-1,1), board=p.board&&!p.foot, turned=board?Math.sin(front(p)):0;
  if(board){pose.guard=[1,-1].map(s=>g*clamp(.35+.65*Math.max(0,1-Math.abs(side))+.3*s*turned,0,.9));pose.lean+=.2*g*side*turned;}
  else{pose.guard=[1,-1].map(s=>.92*g*clamp(1-Math.max(0,-s*side)*2.2,0,1));pose.tilt+=.2*g*side;pose.lean-=.1*g*(1-Math.abs(side));}
  flinching(p,pose);
}
const AWAY=p=>Math.exp(-p.airTime*5); // the lean you leave the lip with goes on into the air and fades there
const HAND_DOWN={toe:{x:0,y:-.24,z:.26},heel:{x:.06,y:-.31,z:-.05},ski:{x:.25,y:-.26,z:.04}}; // where a hand on the snow goes, from its shoulder, in body heights: in front of you on your toes, straight down beside you on your heels, where the chest is folded over the board
const ROLL=10; // how quickly a body rolls from edge to edge, rad/s
/* While physics has the body, the joints it left are what you see. They are kept measured from where the rider is, and so are the ones a fall starts from. */
export function animateRide(p,r,course){r.spin.position.set(0,r.pivot,0);
  r.afoot=p.foot;let put=bodyOf(p);
  if(p.foot&&!p.tumble&&course?.height){ // on your feet, onfoot.js has the whole body. Bent over your boots or wading, the old way shows through.
    const own=onFoot(p,course,r.H,hopping(p)), idle_=p.hangK||p.item||p.gestT?lounging(p,own):own, mine=p.sled>0?sledding(p,own,r.H):p.spade>0?shovelling(p,idle_):idle_, w=Math.max(1-p.wade,p.spadeK||0,p.sled||0)*(1-(p.fix?ease_(Math.sin(Math.min(1,p.fix.t/p.fix.time)*pi)*1.6)*bendOf(p):0));put=put?{...blend(mine,put,put.w),w:1-(1-w)*(1-put.w),limp:put.limp}:w>.001?{...mine,w}:null;
  }const mine=faceOf(p,r.mood_||={},r.o.cm%7*.31+(r.board?.5:0));if(put&&p.foot&&!p.tumble){const o=mine;put={...put,nod:put.nod+o.nod+.16*o.slump,look:put.look+.7*o.look,cock:(put.cock||0)+o.tilt,lean:put.lean+.09*o.slump+.02*o.shake,twist:put.twist+.03*o.shake};}
  const held=p.doll&&put?.limp?limp(r,p.doll,put,put.limp):null;
  ride_(p,r,course,held?held.put:put);r.feel?.(mine);
  if(put&&!held&&p.foot&&p.meet?.some(Boolean)){const meet=r.meeting(p.meet);ride_(p,r,course,{...put,meet});} // hands that meet (meet.js): once to know where the body is, once to reach from there
  const at=[(course?course.centre(p.s):0)+p.x,p.y,p.s];held?.settle(at);r.strip?.((p.lost||0)|(p.foot&&!p.haul&&!p.tumble?12:0)); // on foot the poles stay with the skis until you pick those up
  if(held&&p.rise&&course){ // pushing yourself up, nothing passes through the snow
    let up=0;r.bones15().forEach(([x,y,s],i)=>{if(i<5||i===7||i===8||i===11||i===12)up=Math.max(up,course.height(s,p.x+x-at[0])+THICK[i]*.8-y);});
    const was=r.heave, gone=was?p.rise-was[0]:-1;if(gone>=0&&gone<.05)up=Math.min(up,was[1]+gone*3.5); // never in one jerk, even if a leg swings through
    r.heave=[p.rise,up];r.root.position.y+=up;
  }else r.heave=null;
  if(!p.joints||p.drawn!==r){Object.defineProperty(p,'drawn',{value:r,writable:true,configurable:true});Object.defineProperty(p,'joints',{configurable:true,writable:true,value:()=>r.bones15?.().map(q=>q.map((v,k)=>v-p.placed[k]))});}
  Object.defineProperty(p,'placed',{value:at,writable:true,configurable:true});
}
const bendOf=p=>p.foot&&p.fix.time<1&&p.fix.what!=='bindings'?.16:1; // how far down you go for it: hardly at all for skis stood in the snow
/* A film angle that asks for it gets a glove at the lens: the nearer free hand goes straight for the glass and your eyes go with it, once you are up
   and until the snow comes. Only the picture changes, never the ride. */
function forLens(p,r,pose,board,course){
  const b=course.turned(p.s)+(course.open?0:p.base||0);lay(r,b,p.lie,p.turn,0,0,p.wall||0);const q=r.root.quaternion.clone();orient(r,p.yaw+squareYaw(p),p.pitch,p.axis);q.multiply(r.spin.quaternion);orient(r,front(p,board),0);q.multiply(r.spin.quaternion);
  const l=r.spin.position.clone().set(p.lens[0]-p.x-course.centre(p.s),p.lens[1]-p.y,p.lens[2]-p.s).applyQuaternion(q.invert()), far=l.length(), H=r.H, w=.95*ease_((p.airTime-.08)/.35)*ease_((p.left-.08)/.35)*clamp((3.2-far)/.8,0,1);if(w<.003)return;
  const busy=Object.values(p.holds).some(v=>v>.1); // the one with the grab stays on the board
  pose.glove=[1,-1].map((s,k)=>{if(!busy&&(l.x>0?0:1)!==k)return null;const to=[l.x+s*.1*H,l.y-.64*H,l.z], n=Math.hypot(...to)||1;return {x:s*to[0]/n*.33,y:to[1]/n*.33,z:to[2]/n*.33,w};});
  pose.look=mix(pose.look||0,clamp(Math.atan2(l.x,l.z)-(pose.twist||0),-1.2,1.2),w);pose.nod=(pose.nod||0)+.25*w;pose.lean=(pose.lean||0)+.22*w;
}
const FLOW={crouch:5,lean:4,tilt:4,twist:8}; // most a second, on and around steel
function ride_(p,r,course,put){const sticks=r.o.poles&&!(p.lost&12); // poles, unless they flew off
  course?.at?.(p);
  const kitting=p.fix?.what==='bindings', step_=kitting&&(!p.board||p.clicks); // step-in bindings: a snowboarder stands up for it too
  const over=p.fix&&!(kitting&&!step_)?Math.sin(Math.min(1,p.fix.t/p.fix.time)*pi)*(step_&&p.foot?.25:bendOf(p)):0; // bent down over the boots
  if(p.foot){
    const go=ease_(p.v/.6), G=gait(p), legs=[0,pi].map(o=>legAt(p.stride+o,G.share,p.wade)), step=(legs[0].z-legs[1].z)/2*go, up=Math.cos(p.stride)*go, b=.018*Math.sin(p.sway), run=p.run?1-p.wade:0, wade=p.wade, march=wade*go, [air_,dip]=hopping(p);
    // Hard boots don't bend, so you roll from heel to toe, rock over the standing foot and let the arms swing against the legs.
    const roll=legs.map(l=>l.tip*go*(1-.5*wade)), idle=(1-go)*(1-over), reach=Math.min(G.reach,.27*r.H)*go, deep=PLUNGE*wade*(1-(put?.w||0)), stance=.06*(1-go);
    // Each boot stands on its own bit of hill: higher or lower than the middle of you, and tipped the way the snow is there.
    const cy=Math.cos(p.yaw+(p.base||0)), sy=Math.sin(p.yaw+(p.base||0)), apart=.13*r.H/1.75, hill=(z,x)=>course?.height?clamp(course.height(p.s+z*cy-x*sy,p.x+z*sy+x*cy)-p.y,-.5,.5):0;
    const along=clamp((hill(.2,0)-hill(-.2,0))/.4,-.7,.7), across=clamp((hill(0,.2)-hill(0,-.2))/.4,-.7,.7), ground=air_?0:1;
    const footZ=legs.map((l,i)=>l.z*reach+(i?-1:1)*stance*.4);
    const foot={foot:true,stowed:!!(p.act||p.prone||p.crawling||p.haul&&(p.item||p.gestT>0)),crouch:p.flex+b+.1*Math.abs(step)+.14*march+.62*dip,arms:.1+b+.12*run*go+.42*march+.5*clamp(air_*4,0,1),wide:.45+.5*wade,haul:p.haul?p.fix?ease_(Math.abs(2*p.fix.t/p.fix.time-1)):1:null,carry:p.haul?p:null,pocket:p.pocket&&freeHand(p)===2?ease_(p.pocket):0,skate:.32,footZ,pitch:roll.map((a,i)=>a-ground*Math.atan(along)*(1-.6*legs[i].up*go)),cant:Math.atan(across)*ground,march:go,
      // Wading, each knee comes up high enough to lift the boot out of the snow before it goes forward.
      lift:legs.map((l,i)=>go*(l.up*(.09+.13*run+.33*wade)+(1-l.in_)*(1-l.up)*deep*.8)+4*go*(1-go)*.03+Math.abs(Math.sin(roll[i]))*.14+ground*hill(footZ[i],i?-apart:apart)),lean:.08*go+.17*run*go+.3*over+.16*march+.1*dip,twist:(-step*(.2+.12*march)+idle*.12*Math.sin(p.sway*.4))*(p.haul?.35:1),tilt:up*(.07+.05*march)+idle*.05*Math.sin(p.sway*.45),
      sway:-up*(.09+.05*march),hipX:-up*(.02+.02*march)+idle*.022*Math.sin(p.sway*.45),look:step*.12+idle*.35*Math.sin(p.sway*.31)+p.glance*(1-idle*.5),reach:over,float:0,swing:air_>0?.5:-.6*dip*(air_?0:1),stick:p.pole?p:null,put,up:air_};
    if(step_){ // stepping into skis: one boot at a time, toe down into the front, then the heel stamped home
      const u=p.fix.t/p.fix.time, one=i=>clamp((u-.12-i*.4)/.4,0,1);
      [0,1].forEach(i=>{const k=one(i), h=Math.sin(pi*Math.min(1,k*1.5));foot.lift[i]+=.15*h;foot.pitch[i]=.38*h-.18*Math.max(0,Math.sin(pi*clamp(k*3-2,0,1)));foot.footZ[i]=-.1*(1-ease_(k*1.5))*(1-Math.max(0,Math.cos(u*pi/.24)));foot.hipX+=(i?.05:-.05)*h;});
      foot.arms+=.45*Math.sin(pi*u);foot.lean+=.2*Math.sin(pi*u);foot.look=0;foot.nod=.3*Math.sin(pi*u);
    }
    guarded(p,foot,1-(put?.w||0));
    foot.lofty=p.idle&&IDLES[Math.abs(p.idle)]?.habit?1:0;r.pose(foot);
    r.spin.rotation.set(0,p.yaw+(p.board&&kitting?front(p,true)*(step_?ease_(p.fix.t/p.fix.time*4):put.w):0),0);
    if(p.sled>0){const k=ease_(p.sled);r.spin.rotation.set(-p.sledP*k,p.yaw,p.sledR*k);stoodUp(r);}else if(r.sat){r.spin.position.set(0,r.pivot,0);}r.sat=p.sled>0; // you and the machine tip together
    r.root.rotation.set(0,course?course.turned(p.s):0,0);
    if(put?.lay)laid(r,p.yaw,0,p.turn,put);
    r.root.position.set((course?course.centre(p.s):0)+p.x,p.y-.05*(1-(put?.w||0))-deep+(put?put.sink*put.w*r.H:0),p.s);
    return;
  }
  if(r.moved&&p.sway<r.moved.sway)r.moved=null; // back at the start: a new run, not the end of the old one
  const m=r.moved||={edge:p.edge,sway:p.sway,to:0,touch:0,flex:p.flex,lead:0,swing:0,tweak:0,up:0,open:0,hang:0,loose:0,late:p.edge,roll:p.edge,rolling:0,steer:0,back:!r.board&&!p.rail&&p.surface!=='air'&&Math.cos(p.heading)<0?1:0}, gone=p.sway-m.sway;
  /* What you see roll from edge to edge has weight. The skis answer the stick at once, and the body eases into the lean, swings through
     the middle and eases out again, so the hips never snap across. The ride itself, its speed and its line are the same. */
  if(gone>.6)m.roll=p.edge,m.rolling=0;
  else for(let left=gone/(2.8+p.v*.15);left>1e-6;left-=1/120){const dt=Math.min(left,1/120);m.rolling+=(ROLL*ROLL*(p.edge+edgeOf(p)+edgeOn(p)-m.roll)-2*ROLL*m.rolling)*dt;m.roll+=m.rolling*dt;}
  p.roll=m.roll;
  const air=p.surface==='air', rail=!!p.rail, board=r.board, side=r.o.goofy?-1:1;
  const drive=board||air||rail||stopped(p)||p.tumble||Math.abs(p.press)>.25?0:Math.max(0,p.gas);
  const surge=board||air||rail?0:p.surge, push=Math.max(clamp(effort(drive)*1.5,0,1)*clamp(reachable(p.v)*2.5,0,1),surge), mono=!!r.plank?.mono, carves=board||!air?p.gear?.carve||0:0, skate=mono?0:push*(sticks?Math.max(clamp((8-p.v)/2,0,1),surge*clamp((13-p.v)/2,0,1)):1);
  const beat=Math.sin(p.phase), beatAt=POLE.stroke(p.phase), haul=sticks?push*(1+.22*surge)*POLE.crunch(beatAt):0, high=sticks?push*POLE.tall(beatAt):0, carried=skate*POLE.over(beatAt), breath=.018*Math.sin(p.sway);
  // Leaning when you push off a rail, you straighten up on the way across, not all at once.
  const tipping=air&&p.cross&&p.crossK<.5?1-ease_(p.crossK/.5):0, leans=p.tip*(rail?1:tipping);
  const tuck=air||rail?0:Math.max(0,p.gas)*clamp((p.v-5)/4,0,1)*(1-push), lean=rail?0:m.roll*LEAN*.92*(board?1-.2*clamp(-m.roll*side*Math.cos(p.yaw),0,1)**2:1)*taller(p)*(air&&!p.pipe?AWAY(p):1+.14*carves), sit=p.down>0&&!p.tumble?Math.sin(Math.min(1,p.down*1.4)*pi/2):0;
  const toe=board&&!rail?air?-m.roll*side*Math.cos(p.startYaw)*AWAY(p):-m.roll*side*Math.cos(p.yaw)-p.brake*clamp(p.v/2,0,1)*(.7+.24*clamp(Math.abs(p.slash)*(p.v-6)/6,0,1))*(p.chop>.02?Math.sign(p.slash)*side:p.toes||p.stumKind===BACK&&p.stum?-1:1):0, stop=stopAngle(p,board), across=air||rail?0:Math.abs(p.slash); // + on the toe edge
  const wedge=board||air||rail?0:p.plow*clamp(p.v/2,0,1)*(1-across);
  // Nobody holds still: the weight drifts from foot to foot and the eyes wander, on clocks that never quite line up.
  const drift=(Math.sin(p.sway*.31)+.6*Math.sin(p.sway*.73+1.3))/1.6*(air||rail?0:1), gaze=(Math.sin(p.sway*.17+2)+.7*Math.sin(p.sway*.41))/1.7*(air||rail?0:1);
  // As one turn ends and the next begins, the pole on the new inside reaches forward and touches the snow.
  // Joints fire in order. Landing, the knees give first and the back folds after them. Popping, the chest rises first and the legs push last.
  // `snap` is how far the legs are ahead of the back: + while they fold, - while they push.
  if(gone>0){const dt=Math.min(.1,gone/(2.8+p.v*.15));m.flex+=(p.flex-m.flex)*(1-Math.exp(-6*dt));
    // Shoulders start a turn or a spin and the feet follow. They come back square in time to land.
    const want=air?clamp(p.spin*.05,-.45,.45)*clamp(p.left*3.5-.35,0,1):board&&!rail?clamp(p.rate*.22,-.24,.24):0;
    m.lead+=(want-m.lead)*(1-Math.exp(-9*dt));
    // The legs roll into a turn first. The chest and hands follow a moment later.
    m.late+=((air||rail?0:m.roll)-m.late)*(1-Math.exp(-7*dt));
    // The hands come up for a turn and stay there from one turn to the next. They only drop once you ride straight again.
    const steer=air||rail?0:clamp(Math.abs(m.roll)*2.2,0,1);m.steer+=(steer-m.steer)*(1-Math.exp(-(steer>m.steer?7:.9)*dt));
    const quick=p.flex-m.flex, arms=p.windup?-.5:clamp(-quick*(quick<0?4:1.6),-.5,1)*(1-tuck);
    // Once the hand is on, keep pushing the grab further. Let it back in when the ground comes up.
    const hold=Math.max(0,...Object.values(p.holds));m.tweak+=((hold>.7&&p.left>.3?1:0)-m.tweak)*(1-Math.exp(-(hold>.7&&p.left>.3?5:7)*dt));
    // Settling into riding backwards takes a moment: the body opens up instead of snapping round.
    const switched=!board&&!rail&&Math.cos(p.heading)<0?1:0;m.back+=((air?0:switched)-m.back)*(1-Math.exp(-7*dt));
    m.swing+=(arms-m.swing)*(1-Math.exp(-14*dt));
    // Leaving the lip, the arms fly out wide and the one leading the spin goes up. They come in again once the turn is going.
    m.up=air?m.up+dt:0;
    const open=air?clamp(m.up*5,0,1)*Math.exp(-Math.max(0,m.up-.3)*1.6):0;
    m.open+=(open-m.open)*(1-Math.exp(-8*dt));
    // On skis the hands come forward again to drive a hard turn, plant a pole, push or tuck.
    const hang=air||rail?0:clamp(1-Math.abs(p.press)*2-sit-over,0,1)*clamp(1-p.prepare,0,1)*(board?1:(1-m.back)*(1-tuck)*(1-push)*(1-wedge)*(1-across)*(1-.6*clamp(Math.abs(m.roll)*1.6-.3,0,1)));
    m.hang+=(hang-m.hang)*(1-Math.exp(-(hang>m.hang?6:8)*dt));
    m.loose+=((rail||!air&&hang<=0?0:air?.7:m.hang)-m.loose)*(1-Math.exp(-6*dt));}
  const dt_=gone>.6||gone<=0?0:Math.min(.1,gone/(2.8+p.v*.15));if(gone>.6||!dt_&&m.press_&&p.press!==m.press_.m)m.press_=null;
  const back=m.back, way=1-2*back; // riding backwards, and which way the body leans for it
  const snap=clamp(p.flex-m.flex,-.4,.4), tight=air?clamp(Math.abs(p.spin)/10,0,1)*clamp(p.left*4-.6,0,1):0;
  if(gone>0){const speed=clamp((m.roll-m.edge)/gone*2.8,-3,3);m.to+=(speed-m.to)*Math.min(1,gone*3);m.edge=m.roll;m.sway=p.sway;}
  const touch=sticks&&!board&&!air&&!rail&&back<.5&&!tuck?clamp(Math.abs(m.to)-.35,0,1)*Math.exp(-(((m.roll+Math.sign(m.to)*.12)/.3)**2))*clamp((p.v-3)/3,0,1):0;
  // Uphill or in deep snow there is no glide to push into, so you march: one ski lifted and set down ahead of the other, with the opposite pole.
  const slow=clamp((2.6-p.v)/1.2,0,1), stuck=air||rail||stopped(p)?0:slow*clamp(Math.max((p.grade-.03)*9,(p.soft-.45)*2.6),0,1), press_=push||board&&effort(Math.max(0,p.gas))*reachable(p.v)*(air||rail||stopped(p)||Math.abs(p.press)>.25||p.low?0:1);
  const march=board||mono?0:Math.max(press_*stuck*(1-back),p.skins?clamp(p.v/.6,0,1)*.8:0);
  const pose={
    crouch:p.flex+breath+.2*sit+.2*haul-.26*high, arms:p.arm+breath+.03*drift+(rail?.5*Math.abs(p.tip):0)+.4*sit-.4*tight,wide:rail?1:.42-.1*skate+wedge*1.5,
    edge:toe,back,sway:board?0:-carried*.12,plant:[m.to>0?touch:0,m.to<0?touch:0],hipX:board?.006*drift:carried*.07+.009*drift+leans*.05-lean*.03*way,wedge:wedge*.36*way, // going backwards the tails lead, so they come together and the tips open
   
    skate:carried,footZ:[0,0],lift:[0,0],
    push:sticks?push:0,march,beat,recover:Math.cos(p.phase),lean:.28*tuck*(1-.45*back)+.3*over+.24*high-.02*push+.56*haul-Math.min(.22,Math.abs(snap)*1.1),shift:.07*high-.03*haul,tuck,swing:m.swing,
    // The upper body stays taller than the skis in a turn and counters a wobble on a rail.
    tilt:rail||tipping?leans*.42*(board?side*Math.sin(p.yaw-p.turn):1):board?lean*.25*side:-carried*.1-.02*drift, twist:board?p.shoulders:mix(rail?0:(.5*back-p.turn*.45*(1-.25*back)+carried*(sticks?.13:-.16)*(1-back))+.035*drift*(1+back)+p.shoulders,p.shoulders,p.steeled),
    look:.09*gaze+(board?side*1.05:rail?-.72*Math.sin(p.yaw-p.turn):Math.cos(p.heading)<0?1.2:clamp(p.rate*.32,-.5,.5)),
    holds:p.holds,rightFirst:p.stagger<0,stick:p.pole?p:null,tweak:m.tweak,bone:p.bone*p.bone*(3-2*p.bone),float:p.reach,reach:over
  };
  if(!board)pose.wide+=WIDE*p.brace*(1-wedge);feetPose(p,pose,board,way,r.H/1.75,1-Math.max(0,...Object.values(p.holds)));const stance_=pose.wide;
  // Follow the slope at each boot, leaving the torso free to absorb the
  // difference. On a board the feet share a deck, never two separate lifts.
  const weight=m.press=follow_(m.press_||={on:0},p.press,40,dt_), point=p.yaw+(board?0:stop), lateral=Math.sin(point), forward=Math.cos(point);
  const counter=clamp(p.pivotRate*.09,-.48,.48);
  pose.press=weight;pose.crouch-=1.1*p.drop;pose.arms+=.3*Math.min(1,p.drop*2)+.1*Math.abs(p.pedal)*p.steeled; // legs long over a kink, arms out
  // A sideways press contacts the narrow steel directly under the loaded
  // foot. The lower tip can hang below the top, unlike a press on snow.
  pose.crossRail=rail?Math.abs(lateral)*clamp(1-p.rail.w/1.3,0,1):0;
  pose.sitBack=p.sitBack;
  const held=board?0:weight*(1-pose.crossRail); // standing on the bent end of the skis: + the nose, - the tail
  pose.arms+=.22*Math.abs(weight-held);
  // The upper body follows a correction more slowly than the feet.
  if(rail&&!board){
    const catchUp=clamp(p.tipV*.12,-.26,.26);
    pose.tilt-=catchUp;
    pose.arms+=Math.abs(catchUp)*.65;
    pose.hipX-=catchUp*.09;
  }
  // Between tricks the arms just hang, a little out from the body. A skier's hands end up by the knees with the poles trailing behind.
  const free=1-Math.max(0,...Object.values(p.holds)), spin=clamp(p.spin*.16,-1,1);
  pose.hang=m.hang;pose.spread=p.absorb;
  pose.arms+=.14*m.open*free;
  pose.throw=spin*m.open*free*(board?1:.6);
  /* Just riding along you stand the way people stand: knees soft, chest up over the hips, and only as much fold as keeps you over your feet. Asking for more speed
     you lean into it, hands ready in front, and only when it is really fast does that become a tuck. */
  {const calm=m.hang*(board?1:1-.8*(m.steer||0))*(1-clamp(p.fold*5,0,1))*(1-p.absorb)*(1-clamp((Math.abs(p.edge)-.3)/.5,0,1))*(1-clamp(Math.abs(p.press||0)*4,0,1))*(1-clamp((p.sweep||0)*3,0,1))*(1-clamp(depthOf(p.soft||0)*5,0,1)), fast=ease_(clamp((p.v-11)/7,0,1));pose.crouch-=(board?.1:.13)*calm+.26*tuck*(1-fast);pose.lean-=(board?.1:.01)*calm+.27*tuck*(1-fast)*(1-.45*back);}
  if(!board){
    // A park skier rides with the boots almost touching.
    pose.wide-=.75*m.loose*(1-wedge)*(1-Math.min(1,skate*2));
        // The poles swing out to the sides off the lip and as the landing hits.
    pose.arms+=.22*m.open*free;pose.flare=Math.min(1,.8*m.open+p.absorb+.35*Math.abs(p.fold));
  }
  // A spin is never flat: the shoulders dip into it while there is time, and level out for the landing.
  if(air)pose.tilt+=spin*free*.16*clamp(p.left*3-.6,0,1);
  // The ground comes up hard: hips drop, the chest folds over the knees and the arms catch the balance.
  const sat=clamp(follow_(m.sat||={on:1,x:0,m:0,v:0},air||rail||p.foot||p.tumble?0:p.absorb*clamp((p.airTime-.8)/.8,0,1),p.absorb>(m.sat.x||0)?14:3.2,dt_),0,1);
  pose.crouch+=.3*p.absorb;
  pose.lean+=.45*p.fold;
  pose.arms+=.2*p.absorb;
  pose.twist-=counter;
  pose.look+=counter*1.4+m.lead*.7;
  pose.twist+=m.lead;
  pose.hipX+=board?side*weight*.119:0;
  /* Right back on one end of a board: that end bends flat, the other stands up in the air, the hips hang over the back foot with that leg folded and the
     front one reaching up the board, and the arm on the high side goes up over the head to hold you there. It comes down slowly when you let go. */
  if(board){
    const l=m.loft||={side:-1,arm:{on:1,x:0,m:0,v:0}};if(Math.abs(p.press)>.3)l.side=Math.sign(p.press);
    const k_=rail||p.foot||p.tumble||p.twin?0:p.sitBack, still=board&&!air&&!rail?clamp(Math.abs(p.settlePitch||0)/.45,0,1):0, k=k_*(1-still);
    if(air&&p.dip)l.side=p.dip;
    pose.loft=l.side*(air?0:k-still*.76*Math.abs(weight));
    const over=clamp(follow_(l.arm,k_,k_>.5?26:6,dt_),0,1);
    if(!air){pose.hipX+=side*l.side*.085*k;pose.crouch-=.06*k;pose.tilt+=side*l.side*.2*k;}
    // Over the back with a hand on the nose: the other arm goes long past the head and stays there.
    {const g=board&&air&&Math.abs(p.flip)>.8&&Math.abs(wrap(p.pitch,2*pi))>.5&&p.left>.3&&p.holds.nose||0;m.past=follow_(m.past_||={on:1,x:0,m:0,v:0},g>.5?1:0,g>.5?7:9,dt_);
      pose.past=m.past*Math.min(1,(p.holds.nose||0)*2.5);} // and home again before the grab is gone
    if(p.layout>.002){const e=ease_(p.layout);pose.lean-=.22*e;pose.fling=[1,-1].map(s=>s*side<0?{x:.06,y:.4,z:-.02,w:e}:{x:.2,y:-.2,z:-.02,w:.6*e});} // laid out: one arm long past the head
    if(over>.002)pose.fling=[1,-1].map(s=>s*side*l.side<0?{x:.05+1.8*over*(1-over),y:.38,z:.02,w:over}:{x:.2,y:-.14,z:.03,w:.75*over});
  }
  pose.shift=board?0:(weight-held)*.15;
  // Holding it is a balancing act: the chest keeps rocking a little to stay over the bend in the skis.
  pose.lean+=board?0:(weight-held)*.12+held*(.035*Math.sin(p.sway*1.9)+.02*Math.sin(p.sway*3.1));
  pose.tilt-=board?side*weight*.21:0;
  if(!board&&p.skiFlex){
    pose.flexion=[p.skiFlex.left,p.skiFlex.right];
    if(!air)pose.hipX+=p.edgeBias*.036;
  }
  const gap=board?null:steelGap(p,lateral,forward);
  pose.hung=p.foot?1:air?clamp(p.airTime*9,0,1):rail?0:clamp(.8-(p.load??1),0,1); // no weight on them, so camber springs back (shapes.js)
  pose.vibration=board?[p.ripple]:p.runners.map(a=>a.y);
  pose.pitch=[0,0];
  /* A hockey stop: the skis go across the hill, the hips drop back over the uphill edges and the chest and hands stay facing down it. */
  const dig=across*(board?.4:.64)*clamp(p.v/7,.3,1), swim=p.sink*.12*Math.sin(p.sway*1.35)*clamp(p.v/8,0,1);
  if(!board&&across>.001){
    const round=Math.sign(p.slash)*(Math.cos(p.heading)<0?-1:1);
    pose.wide+=.18*across;pose.twist-=.62*stop*way;pose.lean+=.1*across;pose.arms+=.3*across;pose.flare=Math.max(pose.flare||0,.55*across);
    pose.footZ[0]+=.07*round*across;pose.footZ[1]-=.07*round*across; // the uphill ski leads
  }
  /* A slash on a board starts tall. The stick eased back a touch, or the board just starting to come round, floats both arms up over the head. Then it all
     drops: the hips sink, the chest folds down over the knees and the hands go to the snow. Laid deep in the turn that follows, the free arm reaches out long. */
  if(board&&!air&&!rail&&!p.foot&&!p.tumble){
    const fast=clamp((p.v-4)/4,0,1), was=m.slashed??across, hint=clamp((-p.gas-.05)/.06,0,1)*clamp((.25+p.gas)/.05,0,1), begun=across>was+.004?clamp(across/.12,0,1)*clamp((.7-across)/.3,0,1):0;m.slashed=across;
    const tall=clamp(follow_(m.tall||={on:1,x:0,m:0,v:0},fast*Math.max(hint,begun),15,dt_),0,1), fold=follow_(m.folded||={on:1,x:0,m:0,v:0},fast*ease_(clamp((across-.5)/.4,0,1)),12,dt_);
    pose.crouch+=.5*fold-.12*tall;pose.lean+=.6*fold-.08*tall;
    const hands=Math.max(tall,fold);
    if(hands>.002)pose.fling=[1,-1].map(s=>({x:.11+.12*fold,y:.33*tall-.27*fold,z:.05+.1*fold,w:Math.min(1,hands)}));
    // The long arm comes out with the turn and floats back in after it, never faster than an arm moves.
    const out=follow_(m.long||={on:1,x:0,m:0,v:0},Math.sign(p.edge)*ease_(clamp((Math.abs(p.edge)-.6)/.36,0,1))*fast*(1-clamp(Math.abs(p.press)*3,0,1))*(1-p.crouch),7,dt_);
    if(hands<=.002){const deep=Math.min(1,Math.abs(out)), low=out>0?1:0;
      if(deep>.002&&!pose.fling)pose.fling=[0,1].map(i=>i===low?null:(out*side<0?{x:.14,y:.03,z:.28,w:.85*deep}:{x:.3,y:.03,z:.05,w:.85*deep}));}
  }
  /* Laid right over in a turn, you sink low and one hand trails on the snow. */
  if(!air&&!rail&&!p.pipe&&!sticks&&!p.tumble){
    const k=ease_(p.laid*1.05)*clamp((p.v-5)/4,0,1)*(1-across)*(1-clamp(Math.abs(p.press)*3,0,1))*(1-p.crouch)*(board?1:clamp(Math.cos(p.yaw)*2,0,1)); // on skis not in switch, where you look back over that shoulder
    if(k>.001){const low=(p.edge>0)===board?1:0, hand=board?p.edge*side<0?HAND_DOWN.toe:HAND_DOWN.heel:HAND_DOWN.ski;pose.drag=[0,1].map(i=>i===low?{...hand,w:k}:null);pose.crouch+=(board?.2:.34)*k;}
  }
  /* On skis or a board made for carving you ride like it: lower, feet apart on skis, hips in to the turn and the chest kept up over the outside foot. With both boots pointing
     down the board, as racers have them, the chest faces the way you go. */
  if(carves>.02&&!air&&!rail&&!p.foot&&!p.tumble){
    const c=carves*Math.min(1,Math.abs(m.roll)*1.25)*clamp((p.v-4)/5,0,1)*(1-across)*(1-tuck)*(1-clamp(Math.abs(p.press)*3,0,1))*(1-.6*p.soft)*(board?1:1-back);
    pose.crouch+=.2*c;pose.lean+=.12*c;if(!board)pose.wide+=.55*c;
  }
  {const on=board&&!p.foot&&!p.tumble?r.plank?.turned:null, faced=on?clamp((on[0]+on[1])/2/.9,0,1)*(1-Math.max(0,...Object.values(p.holds))):0;if(faced>.02){pose.twist+=side*.7*faced;pose.look-=side*.6*faced;pose.lean-=.42*faced*clamp(pose.lean*2,0,1);}}
  if(!air&&course){
    const surface=(along,across)=>{
      const u=along*forward-across*lateral, w=along*lateral+across*forward, cb=Math.cos(p.base), sb=Math.sin(p.base), ds=u*cb-w*sb, dx=u*sb+w*cb;
      const h=rail?course.railY(p.rail,spot(p.rail,{s:p.s+ds,x:p.x+dx})):course.height(p.s+ds,p.x+dx);
      return h-p.y+u*Math.tan(p.lie);
    };
    const give=rail&&!board?.13:.07, near=(along,across)=>clamp(surface(along,across),-give,give); // each leg gives more on its own over a kink
    // Half a metre ahead of the foot. Past the end of a ramp there is nothing to stand on, and the ski runs straight on over the edge.
    const ahead=(z,off,mid,behind)=>{const b=surface(z+.5,off), on=2*mid-behind;return clamp(b<on-.03?on:b,-give,give);};
    /* Skis and boards are springs: the middle is pushed down and the ends come up until they lie along the snow, a ramp or a dip.
       How far each end [behind, in front] comes up, for something held `at` this height with this much `pitch`. */
    const ends=(z,off,at,pitch,more)=>{const [a,b]=[-1,1].map(way=>{const u=way*p.skiHalf*.8;return (surface(z+u,off)-at+pitch*u)/.47;});return [b>a&&a<-.1?b:a,a>b&&b<-.1?a:b].map(v=>clamp(v,0,.16)+more);}; // an end out over the edge keeps the bend of the other
    if(board){
      pose.heave=p.ripple*.4;
      pose.pitch[0]=0;{const mid=near(0,0), a=near(-.5,0), tip=clamp(a-ahead(0,0,mid,a),-.08,.08);pose.pitch[0]=tip+p.ripple*.54;
        if(!rail)pose.contour=[ends(0,0,0,tip,clamp(.018*(p.load-1),0,.035))];}
      pose.hipX+=side*(p.runners[0].y-p.runners[1].y)*.6;
    }else{
      for(let i=0;i<2;i++){
        const sign=i?-1:1, inside=sign*lean*way, buzz=p.runners[i].y;
        pose.footZ[i]+=.085*inside+sign*.032*weight;
        const offset=sign*(.112+.058*(pose.wide+.55*back)+(gap?.[i]||0))*r.H/1.75;
        const z=pose.footZ[i];
        const ground=near(z,offset), a=near(z-.5,offset), b=ahead(z,offset,ground,a);
        pose.pitch[i]=clamp(a-b,-.09,.09)+buzz*.7-clamp(p.sink*.95,-.04,.26)*(1-across); // the tips ride up out of deep snow
        const roll=rail?-p.tip*.34:-lean;
        const support=Math.max(ground,(a+b)*.5)-offset*(Math.sin(roll)*Math.cos(point-p.turn)-Math.sin(dig)*Math.sin(point-p.turn));
        if(!rail&&!p.foot)(pose.contour||=[])[i]=ends(z,offset,Math.max(ground,(a+b)*.5),clamp(a-b,-.09,.09),0).map(v=>v*(1-across)*(1-clamp(p.sink*8,0,1)));
        const free=rail&&p.railSupport&&!(p.railSupport&(1<<i));
        pose.lift[i]=support/(Math.cos(roll)*Math.cos(dig))+buzz*.42+(free ? .045*(1-p.slim*Math.abs(forward)) : 0);
        if(rail){
          /* Two skis, two legs. As you tip to one side the weight goes onto that ski, and the other comes up, swings out and drops its tip.
             Turned across the rail, the feet scissor back and forth under you instead. */
          const tipped=p.tip*forward, lifted=clamp((-sign*tipped-.1)*.24,0,.17)*(1-.75*p.slim*Math.abs(forward)), saves=clamp(p.tipV*.05,-.09,.09);
          pose.lift[i]+=lifted;pose.pitch[i]+=lifted*.9;
          pose.footZ[i]+=sign*(saves*forward+clamp(p.tip*.1,-.07,.07)*lateral)-lifted*.5;
          pose.footZ[i]+=sign*.06*p.rock;
          if(!i)pose.wide+=.5*Math.max(0,Math.abs(tipped)-.1);
        }
      }
    }
  }
  // In deep snow the feet stay close, so they float as one. What the legs do there is in surfaces.js.
  if(!rail&&!p.foot){const d=clamp(p.sink/.14,0,1)*(1-across);pose.wide-=.3*d*(board?.2:1);pose.arms+=.12*d;
    // Leaned into a deep turn, the arm on the outside trails wide and high, clear of the snow.
    const w=board||p.tumble||air?0:.7*d*ease_(clamp((Math.abs(p.edge)-.25)/.5,0,1))*clamp((p.v-4)/5,0,1)*(1-back);if(w>.002&&!pose.fling)pose.fling=[0,1].map(i=>i===(p.edge>0?1:0)?{x:.29,y:-.02,z:-.04,w}:null);}
  const bend=course?course.turned(p.s)+(course.open?0:p.base||0):0;
  // Let the legs carry the turn. The hands follow the change of edge a
  // little later. Use the existing turn, flex and reach signals so scrubbing
  // a replay doesn't start a second animation clock.
  const relaxed=free*(1-sit)*(1-over)*(1-p.prepare);
  const riding=relaxed*clamp((p.v-2)/7,0,1)*(1-push)*(1-tuck)*(1-wedge)*(1-across);
  const carve=rail?0:riding*(1-clamp(Math.abs(weight)*3,0,1))*(air?AWAY(p)*(p.pipe?0:1):1);
  const edge=m.roll*carve, late=m.late*carve, trail=clamp(m.to*.42,-1,1)*carve, deep=Math.abs(edge), change=clamp(Math.abs(m.to)-.3,0,1)*(1-deep)*carve;
  const fold=air?relaxed*p.reach*clamp((p.left-.08)*4,0,1):0;
  const stable=rail?clamp(1-Math.abs(p.tip)*1.6,0,1):0;
  m.lock??=stable;
  if(gone>0)m.lock=follow(m.lock,stable,rail?10:16,Math.min(.1,gone/(2.8+p.v*.15)));
  const lock=m.lock*relaxed;
  if(board){
    // Sit deeper on heels, drive the knees through toes. The front shoulder
    // stays open while the back hand sweeps around behind the hip.
    const face=side*forward;
    // Toe side, the knees and hips press forward over the edge and the back stays long. Heel side, you sit down behind it with the chest up.
    const toes=Math.max(0,toe)*carve, heels=Math.max(0,-toe)*carve;
    pose.crouch+=.05*heels-.03*toes-.12*change+.13*fold+.09*lock;
    pose.drive=toes;pose.sit=heels;pose.lean-=.16*heels;
    pose.hipX+=.03*face*deep-.032*side*fold;
    // The front shoulder opens on the heels and closes over the toes, and the head looks through the turn.
    pose.twist+=face*(.34*heels-.1*toes)-.12*trail+.16*side*fold;
    pose.tilt-=.08*face*deep;
    pose.glide=deep;
    pose.hang*=1-.8*deep;
    pose.drape=side*(.62*lock+.65*fold);
    pose.sweep=trail*.4;
  }else{
    // Inside knee comes forward while the outside leg stays long. In the
    // air bring one boot up first, with the shoulders quiet over the skis.
    const lead=.02*edge*way+.064*fold*(.55+.45*spin);
    pose.footZ[0]+=lead;pose.footZ[1]-=lead;
    pose.lift[0]+=.054*fold;
    // Boots together, the legs swing from side to side as one under a chest that stays upright and faces down the hill.
    // Backwards, the foot under the shoulder you look over sits back a little, which lets the hips and chest open that way.
    const open=Math.sign(p.neck||1)*back*(1-wedge)*(1-across)*free;
    {const step=(.085+.02*drift)*open*(1-.5*deep);pose.footZ[0]-=step;pose.footZ[1]+=step;}pose.twist+=.2*open;pose.arms+=(.3*deep+.45*wedge)*back;pose.turnBack=late*way;
    pose.hipX+=.05*edge*way*(1-.3*back);
    pose.lean-=(.14*Math.max(deep*.6,Math.min(1,Math.abs(m.to)))+.15*change)*(1-back)*carve;
    pose.wide+=.3*deep*(1-.4*back);
    pose.crouch+=.02*deep*(1-back)+.1*deep*back+.18*fold+.055*lock;
    pose.twist-=.13*(late+(edge-late)*back)*way+.09*fold;
    pose.drape=.4*fold-.54*lateral*lock;
    // Hands: with poles, both out in front and level with the hill. Without, low and loose, the inside one back and the outside one round in front.
    const steer=Math.max(m.steer,(sticks?.36:.3)*m.hang)*carve*(1-back);
    pose.ready=sticks?steer:0;pose.loose=sticks?0:steer;pose.turnSide=late*way;
    pose.hang*=1-steer;
    pose.sweep=sticks?.12*trail:.3*trail;
  }
  // Settle into a balanced slide, opening up again for a correction.
  pose.arms-=.22*lock+(board?.19:.28)*fold;
  pose.hang+=(1-pose.hang)*.36*lock;
  applyBody(p,pose);
  // The arms balance a slide or a flight one way and a carve another, so that habit rests while you turn.
  pose.balance*=1-.85*carve;
  // Style comes last: tall and loose on the snow, quiet in the air, deep and unhurried on the landing.
  pose.crouch=Math.max(0,pose.crouch-.34*p.stand);
  const now=moment(p);m.style??=now.w;
  if(gone>0)m.style+=(now.w-m.style)*(1-Math.exp(-12*Math.min(.1,gone/(2.8+p.v*.15))));
  carry(pose,board,now,m.style*(1-over),m.kept??={},Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  // Coming down from a big jump the arms float out wide to find the balance, the back one high, and stay out while the legs soak it up.
  if(!sticks){const down=!air&&!rail&&!p.foot&&!p.tumble&&!p.fallen, coming=air&&!rail&&p.airTime>.75&&p.left<.6&&(Math.abs(p.flip)<1.5||p.left<.3);
    const w=clamp(follow_(m.widen||={on:1,x:0,m:0,v:0},coming?free*ease_((.6-p.left)*3):down?Math.min(1,Math.max(p.absorb,sat)*1.9)*(1-clamp(Math.abs(p.press)*3,0,1)):0,air?10:7,dt_),0,1);
    if(w>.002)pose.fling=[1,-1].map((s,i)=>{const to=s*(board?side:1)<0?{x:.36,y:.2,z:-.04}:{x:.36,y:-.12,z:.05}, was=pose.fling?.[i], share=was?.w>.002?was.w:0, k=.95*w/Math.max(.001,.95*w+share*(1-w));
      return {x:mix(share?was.x:to.x,to.x,k),y:mix(share?was.y:to.y,to.y,k),z:mix(share?was.z:to.z,to.z,k),w:Math.max(.95*w,share)};});}
  pose.crouch+=(board?1.6:1)*sat*(1-pose.crouch*.6); // the longer the flight, the lower you sit into the landing and the longer you stay there
  if(board){if(p.decked>.002||p.cross)deckPose(p,pose,lateral,forward,side,r.H,free);}else{steelPose(p,pose,lateral,forward,gap,r.H,free);if(sticks)polesOnSteel(p,pose,free);}
  if(p.cross||p.stall>.002||p.treads)jamPose(p,pose,lateral,forward,r.H,free);
  if(air)airForm(p,pose,board,p.lie,p.yaw+front(p,board)-p.turn,1-over,m.form??={},Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));else if(m.form)m.form.w=0;
  offSteel(p,pose,board,1-over,m.offSteel??={},Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  realMotion(p,pose,board,free*(1-sit)*(1-over),m.real??={},Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  windUp(p,pose,board,stance_,toe,free*(1-sit)*(1-over));
  if(!board)parkSki(p,pose,{sticks,free:free*(1-sit)*(1-over)*(1-clamp(Math.abs(p.press||0)*3,0,1)),sat,back});
  if(board)hopPose(p,pose,side,free*(1-sit)*(1-over));
  recoilPose(p,pose,free);tremorPose(p,pose,free);
  // Touching the steel or leaving it, a snowboarder's legs and back flow on from how they were: nothing moves faster than muscles do.
  if(board){
    const dt=Math.max(0,gone/(2.8+p.v*.15)), was=m.flow, near=rail||p.decked>.002||p.railFlight||p.onReady+p.onPush+p.onAir>.01?1:0;
    const most=Math.min(dt,1/60); // a tape can hold still for a moment and then catch up as you touch
    for(const k in FLOW)if(was&&(near||was.near)&&dt<.1)pose[k]=clamp(pose[k],was[k]-FLOW[k]*most,was[k]+FLOW[k]*most);
    m.flow={near:near||(was&&Object.keys(FLOW).some(k=>Math.abs(pose[k]-was[k])>FLOW[k]*most*.98)?was.near:0)};for(const k in FLOW)m.flow[k]=pose[k];
    if(was&&dt<.1&&p.onPush+p.onAir>.01)pose.pitch[0]=clamp(pose.pitch[0],was.nose-5.5*most,was.nose+5.5*most);m.flow.nose=pose.pitch[0];
  }
  // Skating: the hips ride over whichever ski is gliding while the other one pushes off its edge and comes home. Each arm works a planted pole.
  if(skate*(1-march)>.001||march>.001&&p.grade>.05){
    const w=skate*(1-march), climb=march*clamp(p.grade*5-.2,0,1), way_=mix(1,-.8,back);
    pose.steps=[0,.5].map(half=>{const l=POLE.leg(beatAt+half,p.v,strokes(p));return {x:w*(l.x*(1+.22*surge)-.03)+.05*climb,z:w*l.z*(1-.6*back),lift:w*l.lift,yaw:(w*l.yaw+.3*climb)*way_,edge:w*.3*l.edge+.12*climb,pitch:w*l.pitch,load:l.load};}); // up a hill the tips open and the inside edges hold, like a fishbone
    pose.crouch+=w*(.04+.16*Math.max(pose.steps[0].load,pose.steps[1].load));
  }
  {const up=(skate+march*(1-skate))*clamp(p.grade*1.2,0,.5);pose.lean+=.7*up;pose.shift+=.12*up;} // climbing, you lean into the hill
  if(push>.001&&sticks&&!board){
    const deep=mix(-.03,.1,depthOf(p.soft)), rate=strokes(p), at=(half,tip)=>POLE.arm(POLE.stroke(p.phase,half),tip,p.v,rate,deep);
    pose.strokes=[at(0,p.pinL),at(0,p.pinL)];
    if(march>.001){const l=at(.5,p.pinR);for(const k in l)l[k]=mix(pose.strokes[0][k],l[k],march);pose.strokes[0]=l;} // marching, each pole goes with the opposite foot
  }
  if(march>.001){
    const up=Math.cos(p.phase), k=march, tall=.1+.13*clamp(p.soft,0,1), go=beat;
    pose.footZ[0]+=.2*k*go;pose.footZ[1]-=.2*k*go;pose.lift[0]+=tall*k*Math.max(0,up);pose.lift[1]+=tall*k*Math.max(0,-up);pose.skate*=1-k;pose.sway-=.1*k*up;pose.hipX-=.03*k*up;
    pose.pitch=[-.14*k*Math.max(0,up),-.14*k*Math.max(0,-up)];pose.lean+=k*(.16-.4*haul);pose.crouch-=.12*haul*k;pose.twist+=.2*k*beat;
  }
  if(board&&press_>.001){
    // On a board the back foot comes out and pushes beside the heel edge, a little behind the front one, then rides on the board against the binding.
    const out=press_*clamp((6.5-p.v)/2.5,0,1)*(1-stuck)*(1-p.strap)*(1-Math.min(1,Math.abs(p.turn-p.yaw+p.heading)*2)), lead=side, on=Math.max(0,-Math.cos(p.phase)), x=.03+.3*(.5-.5*Math.sin(p.phase));
    pose.free={w:out,x:.13-x*1.15,y:.075*Math.max(0,Math.cos(p.phase)),z:-.15,yaw:-.95};
    pose.hipX+=lead*.05*out;pose.twist+=lead*.62*out;pose.lean+=.1*out*on;pose.crouch+=(.1+.1*on)*out;pose.arms+=.25*out;pose.look-=lead*.62*out;
    // Where it won't slide, both feet stay in and you hop it forward.
    const jump=press_*stuck*(1-p.strap), h=Math.max(0,Math.sin(p.phase));pose.heave=.05*jump*h;pose.crouch+=jump*(.3*Math.max(0,-Math.sin(p.phase))-.05);pose.swing=mix(pose.swing,.9*Math.cos(p.phase),jump);pose.twist+=lead*.25*jump*Math.sin(p.phase);
    pose.up=.1*jump*h;
  }
  // A pump: hands sink back past the hips with the legs, then swing up and forward as you stand into it. On the flat a board skips ahead with them.
  if(p.pumpT&&!air&&!rail){
    const down=POLE.low(p.pumpT), up=POLE.high(p.pumpT), hop=clamp((6.5-p.v)/4,0,1);
    pose.swing=mix(pose.swing,-.8,down);pose.swing=mix(pose.swing,.9,up);pose.lean+=.1*down+(board?.05:.12)*up;pose.arms+=.2*up;pose.shift+=.05*up-.04*down;
    const w=.92*clamp((down+up)*1.6,0,1), k=up/Math.max(.001,down+up);
    if(!p.pole)pose.fling=[1,-1].map(()=>({x:mix(.13,.2,k),y:mix(-.25,-.03,k),z:mix(-.12,.22,k),w}));
    if(board){pose.up=(pose.up||0)+.05*up*hop;pose.heave=(pose.heave||0)+.035*up*hop;}
  }
  alive(p,pose,{board,rail,air,side,roll:edge,carve,ride:riding*(1-clamp(Math.abs(weight)*3,0,1))*(1-clamp(p.chop*2||0,0,1)),free:free*(1-clamp(p.wallHold||0,0,1)),toes:Math.max(0,toe)*carve,heels:Math.max(0,-toe)*carve,poles:sticks,back,seed:(r.o.cm||175)%7*.31,full:!!(p.pole||r.boom?.on||r.o.extras?.includes('boombox'))},gone>.6||!m.alive?m.alive={}:m.alive,Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  if(p.wallHold>.01)wallPose(p,pose,side);
  surfacePose(p,pose,{board,side,sticks,calm:free*(1-sit)*(1-over)*(1-tuck*.5)*(1-push)*(1-clamp(Math.abs(weight)*3,0,1)),lean,way},m.under||={},dt_);
  tightBody(p,pose,board,side,sticks);
  poseHead(p,pose,board,stop);if(board)lookOn(p,pose,free*(1-sit)*(1-over));
  pose.slope=air||rail||board?0:lean*way;
  if(!air&&!rail)pose.look=clamp(pose.look+p.glance*(1-.6*Math.abs(m.roll)),-1.35,1.35);
  {const g=1-(put?.w||0);pose.lean+=p.giveF*g;pose.tilt-=p.giveS*g;pose.twist+=p.giveT*g;pose.arms=Math.max(0,pose.arms+(Math.abs(p.giveF)*.5+Math.abs(p.giveS)*.8+p.giveA)*g);pose.nod=(pose.nod||0)+p.giveF*.35*g;}
  guarded(p,pose,1-(put?.w||0));
  // Low over a knuckle the loaded end hangs to the snow and the chest stays up over it. A hand drag takes over the whole body.
  if(air&&p.lens)forLens(p,r,pose,board,course);
  const nosed=air?Math.min(1,Math.abs(p.trail)*3):0;let drag=air&&p.hands>.001?dragging(p,course?Math.max(0,p.y-course.height(p.s,p.x)):.4,r.H,r.pivot):air&&p.furl+p.pike>.001?balled(p):null;
  if(air&&p.plant>.001&&course){ // where the palm is, seen from the body
    const b=course.turned(p.s)+(course.open?0:p.base||0);r.spin.quaternion.identity();lay(r,b,p.lie,p.turn,0,0,p.wall);const q=r.root.quaternion.clone();orient(r,p.yaw+front(p,board),0);
    q.multiply(r.spin.quaternion).invert();
    drag=overHand(p,r.spin.position.clone().set(p.plantX+course.centre(p.plantS)-p.x-course.centre(p.s),p.plantY-p.y,p.plantS-p.s).applyQuaternion(q).toArray().map(v=>v/r.H));
    drag.flat={down:r.spin.position.clone().set(0,-1,0).applyQuaternion(q),out:r.spin.position.clone().set(Math.sign(p.wall)||1,0,0).applyQuaternion(q)}; // the palm lies on the snow, fingers out over the deck
  }
  if(nosed){pose.lean-=p.pitch*.55*nosed;pose.arms+=.25*nosed;pose.float*=1-.45*nosed;}
  if(p.legA||p.legB||p.teeter)footed(p,pose,board,rail);freePose(p,pose);
  const idleRoom=put?0:free*(1-.85*handsUp(p))*(1-clamp(p.stum||0,0,1))*(1-clamp(Math.abs(p.teeter||0)*3,0,1))*(1-sit)*(1-over)*(1-tuck)*(1-push)*(1-clamp(pose.push||0,0,1))*(1-clamp(p.prepare||0,0,1))*(1-.7*across*clamp(p.v/6,0,1))*(1-.15*wedge)*(1-clamp(Math.abs(weight)*3,0,1))*(1-clamp(p.chop*2||0,0,1))*(1-clamp(p.stall||0,0,1))*(1-clamp(p.wallHold||0,0,1))*(1-(pose.wind?.w||0))*(1-Math.max(pose.fling?.[0]?.w||0,pose.fling?.[1]?.w||0))*(1-clamp((p.absorb||0)*1.6,0,1));
  if(!put)easyArms(p,pose,{free:idleRoom*(board?1:1-.85*m.steer*(1-back)),deep:Math.abs(edge),back,poles:sticks,board,ready:tuck,full:!!(p.pole||r.boom?.on||r.o.extras?.includes('boombox')),seed:(r.o.cm||175)%7*.31},gone>.6||!m.easy?m.easy={}:m.easy,Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  habitOnSnow(p,pose,IDLES,idleRoom*(1-Math.min(1,skate+march)),board,gone>.6||!m.habit?m.habit={}:m.habit,Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));
  m.long_||={};if(!put&&!drag&&!nosed)laidOut(p,pose,board,1-over,m.long_,Math.max(0,Math.min(.1,gone/(2.8+p.v*.15))));else m.long_.w=0;
  fluid(pose,gone>.6||!m.fluid?m.fluid={}:m.fluid,Math.max(0,Math.min(.1,gone/(2.8+p.v*.15)))); // no part of the body starts or stops at full speed
  /* In a turn on skis the legs lean most, the hips less and the shoulders least: the bend is shared from the hip joints up to the neck, not folded into the waist. The roll it
     answers is smooth already. Smoothed once more it came late, so the chest fell into the next turn before the legs had left the last one. */
  if(!board&&!rail&&!tipping){const up=lean*way;pose.tilt+=.56*up;pose.level=.25*up*(air?1-clamp(p.reach||0,0,1):1);}
  shaken(p,pose);if(p.stum&&!air&&!rail)caught(p,pose,board);if(p.saveHand&&!put&&!air&&!rail)put=handDown(p);
  if(drag&&!(p.hands>.001)&&!(p.plant>.001))drag.w*=ease_(p.left*5); // unrolled again by the time the snow comes
  if(drag)pose.float*=1-drag.w;
  // Coming down out of one of those, the body unfolds; only the boots are on the snow at once.
  if(!put&&!drag&&!air&&p.sweep>.002)put=swept(p,side,r.H);
  if(drag)m.drag={put:drag,w:drag.w};else if(m.drag){m.drag.w*=Math.exp(-(m.drag.k=Math.min(16,(m.drag.k||0)+300*dt_))*dt_);if(!dt_||put||m.drag.w<.004)m.drag=null;}
  pose.aloft=air?1:0;pose.put=put||drag||(m.drag?{...m.drag.put,w:m.drag.w,stood:!air}:null);if(put?.free)pose.free=put.free;pose.lofty=pose.habit||p.foot&&p.idle&&IDLES[Math.abs(p.idle)]?.habit?1:0;
  r.pose(pose);
  // A method pushed all the way lays the whole of you over in the air, until the board stands up beside you. You are back over it before the snow.
  const over_=clamp(follow_(m.laidOver||={on:1,x:0,m:0,v:0},air&&board&&!drag?(p.holds.method||0)*(.85+.15*ease_(p.bone))*(1-clamp(Math.abs(p.flip)-.6,0,1))*clamp((p.left-.12)*3.6,0,1):0,air?11:14,dt_),0,1);
  if(air){orient(r,p.yaw+squareYaw(p),p.pitch,p.axis);if(drag)tipped(r,front(p,board),drag.lay*drag.w);if(p.cork)corked(r,p.turn,-.42*p.cork);if(over_>.002)tipped(r,front(p,board),LAYOVER*over_);}else if(board&&!rail&&Math.abs(p.settlePitch||0)>.002)orient(r,p.yaw+stop+(p.settleYaw||0),p.settlePitch,0);else r.spin.rotation.set(0,p.yaw+stop+(p.settleYaw||0),0);
  const swung_=p.sweep>.002&&!air&&!rail&&!p.wall?ease_(p.sweep):0;
  lay(r,bend,p.lie,p.turn,(rail||tipping?-leans*.34:-lean*(1-swung_)*(1-(p.plant||0)))-1.15*sit*p.downSide,dig*(1-swung_)*(1-(p.plant||0)),(p.wall||0)+p.sweepWall*swung_);
  // On the ground the whole body turns: `lay` onto the back or front, `roll` onto a side, `over` head over heels the way you were going.
  if(put)laid(r,p.yaw,front(p,board),p.turn,put);
  // Slide the equipment under the hips toward the contact patch as it loads.
  const shift=(board?.31:.225)*(weight-held)+r.bite(pose);
  if(p.wall){ // on the wall of a halfpipe, up is off the wall
    const a=-shift*Math.sin(p.yaw), up=.22*sit-p.sink+swim+p.chopUp, z=-shift*Math.cos(p.yaw), cw=Math.cos(p.wall), sw=Math.sin(p.wall), h=a*sw+up*cw, cl=Math.cos(p.lie), sl=Math.sin(p.lie);
    const side_=a*cw-up*sw, on=h*sl+z*cl, b=p.base||0, cb=Math.cos(b), sb=Math.sin(b); // `base` is the way a wall ride runs
    r.root.position.set(p.x+(course?course.centre(p.s):0)+side_*cb+on*sb,p.y+h*cl-z*sl,p.s+on*cb-side_*sb);
  }else r.root.position.set((course?course.centre(p.s):0)+p.x-shift*Math.sin(p.yaw+bend),
    p.y+shift*forward*Math.sin(p.lie)+.22*sit-p.sink+swim+p.chopUp+(put?put.sink*put.w*r.H:drag?drag.sink*drag.w*r.H:0)-nosed*r.pivot*(1-Math.cos(p.pitch)),p.s-shift*Math.cos(p.yaw+bend)*Math.cos(p.lie));
  if(put?.low)stoodUp(r);
  // Tipped back over the tail, or over the nose, that end is what meets the snow.
  {const over=board&&!rail?air?p.dip?wrap(p.pitch,2*pi):0:p.settlePitch||0:0;if(Math.abs(over)>.002&&Math.abs(over)<1.3)r.root.position.y+=Math.max(0,.9*r.half*Math.sin(Math.abs(over))-r.pivot*(1-Math.cos(over))-(air&&course?Math.max(0,p.y-course.height(p.s,p.x)):0));}
  // Leaning turns the board about its middle, but across a rail it rests under one boot: keep that point on the steel.
  if(board&&rail)r.root.position.y-=shift*Math.sin(p.yaw+bend)*2*(r.root.quaternion.x*r.root.quaternion.y+r.root.quaternion.w*r.root.quaternion.z);
}
