/* Free tricks: a body in the air can't push on anything. All the turn it will ever have is given to it as it leaves the snow: by how it was wound up, how
   clean the pop was, how fast it was already turning and what the stick asks for. A full push later on still winds you round with the arms and shoulders, as
   long as there is room to finish it. After the throw you only change its shape. Pull in and the same turn goes faster, open up and it goes slower. So nothing stops by itself, a spin can come up short or go too far, and
   letting go early, checking it late or poking a grab all change where you end up.
   A half push up there is a shifty: with the chest holding still the legs can be turned a little way under it, and they come back when you let go.
     spinH flipH   the turn you left with, radians a second in an ordinary shape
     cinch curl    how far the arms, and the knees, are pulled in, 0 to 1
     shifty        radians the legs are turned against the chest                                                                                  */
import { hard, grade } from './help.js';
import { LEAST, fill, whipped } from './whip.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)), pi=Math.PI, full=2*pi;
export const SPIN={free:false,sinceThrow:-1,spinH:0,flipH:0,cinch:0,curl:0,shifty:0,crisp:.94,settleV:0,offLean:0};
export const rate=k=>.55+.85*k;                 // how fast a shape turns: about two and a half times as fast shut tight as wide open
const REST=.42, LONG=.12, LATEST=.42, SURE=.12;  // an ordinary shape, stretched out, and until when the stick can still throw a turn, in seconds
export const freeing=p=>p.free&&p.own&&!p.plain&&!p.taught&&!p.pipe&&!p.approach&&!p.fromRail&&!p.railFlight&&!p.over&&!p.thrown&&!p.slip;
// The push counts from when you give it, not from the lip: the arms and shoulders can start a turn any time there is still room to finish one, a little weaker up there.
const ROOM=.28, windowOf=t=>clamp((LATEST-t)/(LATEST-SURE)), throwable=p=>p.left<ROOM&&p.airTime>LATEST?0:windowOf(p.sinceThrow<0?p.airTime:p.sinceThrow);
const weaker=p=>1-.3*clamp((p.airTime-.25)/.8);
// Turns a second that bring you round `n` times in the air you have.
const flipFor=(p,n,y=1)=>clamp(n*full/Math.max(.35,p.left-.1)/rate(REST)*(.86+.14*Math.abs(y)),2.4,12.5);
// A pushed flip: one, stretched out, as slow as the flight allows.
const longFor=(p,y=1)=>clamp(fill(p)/rate(LONG)*(.9+.1*Math.abs(y)),1.8,10.5);
export function leaveFree(p){ // the first moment in the air
  const wound=Math.abs(p.set)>.2?p.set:0;
  p.spinH=p.spin*.9;if(wound&&p.spinReady)p.spinH=2.6*wound*p.crisp+p.spinH*.8;
  p.sinceThrow=-1;p.flipH=0;p.cinch=p.curl=.2;p.shifty=0;p.offLean=clamp(p.edge,-1,1)*.24; // leave off an edge and you hang a little off your axis
  if(p.flip){p.flipH=Math.sign(p.flip)*(p.whip?whipped(p,4,12.5):longFor(p,p.gas))*p.crisp;p.longFlip=!p.whip;p.flip=p.flipH*rate(LONG);}
}
export function throwStyle(p,st,able){ // a trick picked with a stick move
  if(st.n){p.longFlip=false;p.flipH=st.dir*Math.max(flipFor(p,st.n),p.whip?whipped(p,4,12.5):0)*p.crisp;p.spinH=follow(p.spinH,st.turn*5.6*p.crisp*able,1,.8);}
}
// The shape that brings `at` to a whole number of `step`s just as you land. A rider who knows the trick does this without thinking.
function shapeFor(at,h,left,step,from=0,like=REST){
  let best=like, miss=9;const t=Math.max(.05,left-.03), go=h*t;if(Math.abs(h)<.6)return like;
  const a=(at-from+go*rate(0))/step, b=(at-from+go*rate(1))/step, lo=Math.ceil(Math.min(a,b)-.001), hi=Math.floor(Math.max(a,b)+.001);
  if(lo>hi){const n=Math.round((at-from+go*rate(like))/step);return clamp(((from+n*step-at)/go-.55)/.85);}
  for(let n=lo;n<=hi;n++){const k=((from+n*step-at)/go-.55)/.85, d=Math.abs(k-like);if(d<miss){miss=d;best=k;}}
  return clamp(best);
}
export function freeSpin(p,dt,able=1){
  const aid=clamp(2-hard(p,'air')), helped=aid>0, st=p.style, out=Math.hypot(p.move,p.gas)>.3, end=p.left<.24;
  const x=st&&!st.n?out?st.turn:0:p.spinReady?p.move:0, y=st&&!st.n?out?-.55:0:p.flipReady?p.gas*p.face:0;
  const size=Math.hypot(x,y), tilt=size>.3?Math.atan2(Math.abs(y),Math.abs(x)):0, dir=Math.sign(y), turn=Math.sign(x);
  if(p.sinceThrow>=0)p.sinceThrow+=dt;
  if(size>(p.airTime<.2?.25:.7)&&p.sinceThrow<0&&p.left>ROOM)p.sinceThrow=0;else if(size<.1&&Math.abs(p.spinH)<1.2&&Math.abs(p.flipH)<1)p.sinceThrow=-1; // nearly still again: you can throw another
  const can=throwable(p), room=p.airTime<LATEST||p.left>.7; // room: enough of it left to go right over
  const flipping=Math.abs(p.flipH)>1, corked=!flipping&&size>.3&&tilt>.42&&tilt<=.87&&Math.abs(x)>.06;
  if(can&&!st?.n){
    // The feet still have something to push on. A push the other way takes turn off just as well.
    let want=x*7.8*p.crisp*able*weaker(p);
    // With help a full push is always enough for the next half turn, as fast as anyone can whip one round, so a small hop off flat snow still gives you a 180.
    if(aid&&Math.abs(x)>.7&&size<1.1&&tilt<.42&&!p.held){
      const w=turn*(p.yaw-p.shifty-p.turn), go=(Math.floor((w+.5)/pi)+1)*pi-w;
      want=turn*Math.max(Math.abs(want),Math.min(1,aid)*Math.min(12,go/Math.max(.1,p.left-.09)/rate(.8)));
    }
    if(Math.abs(x)>.06&&tilt<1.36&&(want*p.spinH<=0||Math.abs(want)>Math.abs(p.spinH)))p.spinH=follow(p.spinH,want,11*can,dt);
    if(size>.3&&tilt>.87&&room&&(flipping||p.whip||p.left>LEAST)){
      if(!flipping){p.shoulder=dir<0&&Math.abs(p.yaw-p.startYaw)>pi/2;p.axisGoal=(tilt>1.36?0:p.shoulder?1.05:.5)*(turn||0)*-dir;}
      if(!flipping)p.longFlip=!p.whip;
      const need=dir*(p.longFlip?longFor(p,y):flipFor(p,1,y))*p.crisp;if(need*p.flipH<=0||Math.abs(need)>Math.abs(p.flipH))p.flipH=follow(p.flipH,need,16*can,dt);
    }
  }
  // A flick, now or in the middle of a flip: arms, chest and knees all thrown the same way at once.
  if(p.whip&&p.whipAge<.2&&p.left>.35&&p.flipReady&&!st?.n){
    const need=p.whipDir*p.face*Math.max(whipped(p,4,12.5)*p.crisp,Math.abs(p.flipH));p.longFlip=false;p.flipH=follow(p.flipH,need,22*weaker(p),dt);
  }
  // What was still missing when you let go, for the notes on your hands (help.js). With help, the shape below makes up for it.
  if(Math.abs(x)>.25)p.turning=true;
  else if(p.turning){p.turning=false;const to=p.yaw-p.turn+p.spinH*rate(REST)*p.left;p.aided=helped?(Math.round(to/pi)*pi-to)*(Math.sign(p.spinH)||1):0;}
  // Shape. The way you are turning pulls in, the other way opens, and letting go is an ordinary shape, or the right one if you have help.
  const half=pi, held=p.tucked||0, open=p.stretch||0;
  const shape=(push,h,auto)=>end?0:Math.abs(push)>.25&&Math.abs(h)>.8?push*h>0?.5+.5*Math.abs(push):0:auto;
  const like=p.longFlip?LONG:REST; // a long flip stays long while you hold it. Pushing the other way opens it all the way
  let arms=shape(st?.n&&out?0:x,p.spinH,REST+aid*(shapeFor(p.yaw,p.spinH,p.left,half,p.turn)-REST)), knees=shape(st?.n||p.longFlip&&y*p.flipH>0?0:y,p.flipH,like+(st?.n?1:aid)*(shapeFor(p.pitch,p.flipH,p.left,full,0,like)-like));
  if(held)arms=Math.max(arms,REST+.1*held),knees=Math.max(knees,p.longFlip?LONG+.12*held*(1-Math.min(1,aid)):REST+.22*held);if(open)arms*=1-.5*open,knees*=1-.7*open;
  p.cinch=follow(p.cinch,arms,end?14:8,dt);p.curl=follow(p.curl,knees,end?14:8,dt);
  if(p.laid&&p.curl>.55)p.laid=follow(p.laid,0,7,dt); // pull the knees in and a laid-out flip is a tuck
  // Checking it: the arms go round the other way and take a little more off.
  if(x*p.spinH<0&&!can)p.spinH*=Math.exp(-1.7*Math.abs(x)*dt);
  // The legs under the chest. A small turn left over dies in the hips, and the last of a spin can be finished, or held back, with the feet.
  const still=Math.abs(p.spinH)<1.4&&!flipping, late=p.left<.42&&!flipping;
  if(still&&!can)p.spinH=follow(p.spinH,0,2.2,dt);
  let to=!can&&(still||late)&&Math.abs(x)>.1?still?clamp(x*1.9,-1.05,1.05):x*.6:0;
  if(helped&&late&&!to){const off=Math.round((p.yaw-p.turn)/half)*half+p.turn-(p.yaw-p.shifty), soon=p.spinH*rate(p.cinch)*p.left;to=clamp(off-soon,-.75,.75);if(still)to=clamp(off,-.75,.75);to*=aid;}
  const was=p.shifty;p.shifty=follow(p.shifty,to,end&&!helped&&!to?2:8,dt);
  p.spin=p.spinH*rate(p.cinch)+(p.shifty-was)/dt;p.yaw+=p.spin*dt;
  if(flipping){
    p.flip=follow(p.flip,p.flipH*rate(p.curl),16,dt);
    if(helped&&p.left<.3)p.flip+=clamp((Math.round(p.pitch/full)*full-p.pitch-p.flip*p.left)*9,-3.2,3.2)*(1-p.left/.3)*aid;
  }else{
    // Off your axis but not over: it leans while you hold it and stands up in time for the snow.
    const upright=Math.round(p.pitch/full)*full, lean=corked?dir*1.2:p.offLean*Math.min(1,Math.abs(p.spinH)/4), goal=upright+lean*clamp((p.left-.12)*3.2);
    if(corked&&Math.abs(p.pitch)<.3)p.axisGoal=.62*turn*-dir;else if(!corked&&p.offLean&&!p.lean)p.axisGoal=.62*Math.sign(p.spinH||1);
    p.flip=follow(p.flip,clamp((goal-p.pitch)*7,-7,7),12,dt);
    if(corked){const l=p.pitch-upright;if(Math.abs(l)>Math.abs(p.lean))p.lean=l;}
  }
  p.axis=follow(p.axis,p.axisGoal||0,9,dt);p.pitch+=p.flip*dt;
}
/* Down again with the feet not quite straight. They don't snap round: what is left of the spin carries them on, the edges bite and the snow pulls them
   back in line. `settleYaw` is how far they still are from the way you are going. */
export function comeRound(p,dt){
  const riding=p.surface==='snow'&&!p.foot&&!p.tumble;if(!riding){p.settleV=0;p.settleYaw*=Math.exp(-14*dt);return;}
  const hold=p.stum&&p.stumHold?p.stumHold*p.stum:0;p.settleV+=(-70*(p.settleYaw-hold)-11*p.settleV)*dt;p.settleYaw+=p.settleV*dt;if(p.stum)return; // skidding brakes by itself (catch.js)
  const across=Math.abs(Math.sin(p.settleYaw));if(across>.12){p.v=Math.max(0,p.v-9*across*across*dt);p.brake=Math.max(p.brake,.7*across);}
  if(Math.abs(p.settleYaw)<.003&&Math.abs(p.settleV)<.05)p.settleYaw=p.settleV=0;
}
export const landFree=(p,error,spin)=>{p.settleV=clamp(spin*.45,-4,4);};
// Over the finished pose: the chest stays where it was while the legs swing under it, and the arms show how tight you are.
export function freePose(p,pose){if(p.shifty){pose.twist-=.85*p.shifty;pose.look-=.5*p.shifty;pose.arms+=.2*Math.min(1,Math.abs(p.shifty));}}
