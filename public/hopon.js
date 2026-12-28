/* How a snowboarder gets onto a rail or box: getting ready, the pop, and putting the board where it has to go. Read off a real backside lipslide frame by
   frame (youtube pfkiK_RBsNc, 0.09 s apart) and older notes on slides (docs/snowboard-rails.md):
     getting ready  knees about 120, chest folded over them, eyes already on the steel. The front hand hangs low by the front knee and the back one behind
                    the hip. The shoulders are wound a little away from the turn and the board is held on the edge it will leave from.
     the pop        about a third of a second before the steel the front arm swings up to shoulder height, pointing down the rail. The weight goes to the back boot, the
                    front leg straightens, the nose comes up 10 to 20 degrees and the tail is the last thing to leave the snow.
     in the air     the knees come up to the chest. The shoulders go first and the board follows: on a lipslide the back foot lifts the tail over,
                    on a boardslide the front foot takes the nose over. By then the shoulders are already turning back down the rail.
     the steel      both legs reach down for it. From there `deckPose` in steel.js has it.
   The edge matters: a turn to your chest side goes off the toes, a turn to your back off the heels, the same as off a jump (takeoff.js).
   Kept as plain numbers on the rider, so replays, ghosts and friends' screens draw the same thing:
     onReady 0 to 1  getting ready        onSet  -1 to 1  which way the board will turn, + to the left
     onPush  0 to 1  legs driving down    onAir  0 to 1   on the way to steel        onK  0 to 1  how far along that flight
     onBy, onTo      where the start of the steel is: metres to the left, and ahead
   `onWay` is for clips and computer riders, who know which way they will turn before they push the stick. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt)), ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const HOPON={onWay:0,onReady:0,onSet:0,onPush:0,onAir:0,onK:0,onBy:0,onTo:9};
const DRIVE=.08; // seconds into the pop that the legs are still pushing and the tail is still down by the snow
const bump=(k,a,b,c)=>k<b?ease((k-a)/(b-a)):1-ease((k-b)/(c-b));
/* `by` and `to` are where the steel starts from here, or null when there is none to pop onto. */
export function getOn(p,by,to,dt){
  const a=p.approach, air=p.surface==='air'&&!!a&&!p.slip, push=air&&!a.hop&&p.airTime<DRIVE, near=p.surface==='snow'&&p.board&&!p.foot&&by!==null;
  if(!p.board){if(p.onReady||p.onAir)Object.assign(p,HOPON);return;}
  if(near){p.onBy=follow(p.onBy,by,30,dt);p.onTo=Math.max(.3,to);}
  // Holding pop you mean it. Without it you only get a little lower and look.
  p.onReady=follow(p.onReady,near?(p.low||p.windup?1:.35):0,near?(p.low||p.windup?8:5):9,dt);
  const pushed=p.low||p.windup?p.onWay||p.move:p.onWay, want=air?a.dir||p.onWay||p.onSet:near?(Math.abs(pushed)>.3?Math.sign(pushed):Math.abs(by)>.35?.45*Math.sign(by):0):0;
  p.onSet=follow(p.onSet,want,air?14:want?9:6,dt);
  p.onPush=follow(p.onPush,push?1:0,push?40:14,dt);
  p.onAir=follow(p.onAir,air&&!a.hop?1:0,air?24:12,dt);
  if(air&&!a.hop)p.onK=Math.max(p.airTime<.03?0:p.onK,clamp(p.airTime/(p.airTime+Math.max(0,a.left??.4)+.001)));else if(p.onAir<.01)p.onK=0;
}
// Which edge the board is held on, as a share of a full lean, + the way a left turn leans.
export const edgeOn=p=>p.onSet*.34*Math.max(p.onReady,p.onPush)*(1-p.onAir)*(1-Math.min(1,Math.abs(p.edge)*1.3));
// Where the shoulders are turned against the hips, + to the left. `open` is how they are held once across the steel.
export function shouldersOn(p,open){
  const wound=-.62*p.onSet*p.onReady, lead=p.onSet*(.5*bump(p.onK,-.2,.16,.55)), back=open*ease((p.onK-.3)/.5);
  return mix(wound+.3*p.onSet*p.onPush,lead+back,p.onAir);
}
/* Laid over a finished pose. `face` is 1 with the left foot in front, -1 goofy. */
export function hopPose(p,pose,face,free){
  const r=p.onReady*free*(1-p.onAir), push=p.onPush*free, w=p.onAir*free*(1-p.onPush), k=p.onK;
  if(r+push+w<.004)return;
  const toe=-p.onSet*face; // + leaves off the toes
  // Down into it: knees bent, chest over them, hands low.
  pose.crouch=mix(pose.crouch,.84,r*.9);pose.lean+=(.26+.12*clamp(toe)-.1*clamp(-toe))*r;pose.hipX-=.045*face*r;
  // Off the back boot: the front leg straightens and lifts the nose.
  pose.hipX-=.13*face*push;pose.pitch[0]-=.24*push;pose.heave=(pose.heave||0)+.11*push;pose.crouch=mix(pose.crouch,.16,push);pose.tilt+=.1*face*push;
  if(w>.002){
    // Which end goes over first. The turn lifts the back foot when the steel is on the other side of it.
    const turned=Math.abs(p.onSet), lip=p.onBy*p.onSet<0?1:0;
    const tuck=bump(k,-.1,.42,1.02), nose=-.36*bump(k,-.16,.13,.5), feet=turned*(lip?.2*bump(k,.3,.62,1):-.17*bump(k,.25,.6,1));
    pose.crouch=mix(pose.crouch,.16+.78*tuck,w*(1-.55*ease((k-.78)/.22)));
    pose.pitch[0]+=(nose+feet)*w;
    pose.lean+=(.1+.24*tuck)*w;pose.float=mix(pose.float||0,.9,w*tuck);
    pose.hipX+=face*w*(-.1*bump(k,-.2,.1,.45)+turned*(lip?.07:-.05)*bump(k,.3,.6,1));
    pose.flare=Math.max(pose.flare||0,.6*w);
  }
  const all=Math.min(1,r+push+w);
  for(const n of ['hang','swing','throw','drape','sweep','glide','balance'])if(pose[n])pose[n]*=1-all;
  const up=ease(Math.max(push,clamp(k*6)*p.onAir)), late=ease((k-.35)/.5);
  pose.hands=[1,-1].map((s,i)=>{
    const front=s===face, had=pose.hands?.[i];
    // [out to its own side, up, ahead of the chest] from the shoulder, in body heights
    const low=front?[.1,-.25,.13]:[.17,-.22,-.1], high=front?[.27,.045,.03]:[.21,-.15,-.09], wide=front?[.25,-.03,.07]:[.23,.03,-.04];
    const at=low.map((v,j)=>mix(mix(v,high[j],up),wide[j],late)), W=.93*all;
    if(!had?.w)return {x:at[0],y:at[1],z:at[2],w:W};
    const sum=1-(1-had.w)*(1-W), q=W*(1-.7*had.w*ease((k-.8)/.2))/sum;return {x:mix(had.x,at[0],q),y:mix(had.y,at[1],q),z:mix(had.z,at[2],q),w:sum};
  });
}
/* The eyes find the start of the steel before the pop, then run on down it. Only the picture of the head: the helmet view is left alone. */
export function lookOn(p,pose,free){
  const r=Math.max(p.onReady,p.onPush)*(1-p.onAir)*free, w=p.onAir*free;if(r+w<.004)return;
  const to=clamp(Math.atan2(p.onBy,p.onTo),-.75,.75), there=ease((p.onTo-.8)/1.5);
  // Down at the start of it, up to the far end, and back: a quick check on the way in.
  const check=.5+.5*Math.sin(p.onTo*.6);
  pose.look=clamp(pose.look+to*(.45+.55*check)*r*there,-1.35,1.35);
  pose.nod=(pose.nod||0)+(.08+.2*check)*r+.22*bump(p.onK,.15,.55,1)*w;
}
