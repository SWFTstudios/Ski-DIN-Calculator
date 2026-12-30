/* How a skier gets going with poles and skating. Numbers only, no pictures: freeride.js runs the clock and rider.js draws the result.
   A pole works because its tip stays put. It goes in beside the boots, bites, and you pull yourself up to it and push yourself past it. So
   the tip is pinned to one spot on the snow (`pinL`, `pinR`: metres ahead of the boots) and the hands go wherever a pole of that length
   lets them. From a stop the tips go in behind the boots, already leaning, because there is no speed yet to carry you over them.
   The stomach folds first, then the shoulders pull, and the arms straighten last. On the way back up the legs and hips stand tall again. */
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const DRIVE=.44; // the part of each stroke the poles can be in the snow. The rest swings them forward again
const LEN=1.175, FRONT=.12, BACK=-1.22, OUT=-9; // pole length of a rider 1.78 m tall, and how far ahead and behind the boots the tips work
const turn=x=>((x%1)+1)%1;
export const stroke=(phase,half=0)=>turn((phase-pi/2)/(2*pi)+half); // 0 as the poles go in
const spell=(p,rate)=>2*pi/Math.max(3,rate); // seconds for one whole stroke
// Where the tips go in: far enough ahead that you finish the push with them well behind you, never further than you can reach.
export const aim=(v,rate)=>{const t=DRIVE*spell(0,rate);return clamp(v*t+1.6*t*t+BACK+.1,-.5,FRONT);};
/* Moves the pins on by one step of the ride. Call after the clock has moved from `was` to p.phase. */
export function pin(p,was,rate,dt,on){
  for(const [k,half] of [['pinL',0],['pinR',.5]]){
    if(!on){p[k]=OUT;continue;}
    p[k]=stroke(p.phase,half)<stroke(was,half)?aim(p.v,rate):Math.max(OUT,p[k]-p.v*dt);
  }
}
// Hands on a planted pole: up by the chin as it goes in, down past the hip as it comes out. Metres from the snow and ahead of the boots.
const onPole=(tip,deep)=>{const q=clamp((FRONT-tip)/(FRONT-BACK)), y=mix(1.13,.76,q**.8), up=y-deep;return [y,tip+Math.sqrt(LEN*LEN-up*up)];};
// The way back: hands thrown behind, then low past the hips and up in front. Time, height, ahead, and how far the pole leans back.
const HOME=[[0,.84,-.46,1.2],[.18,.86,-.42,1.2],[.55,.86,.1,.98],[.84,1.08,.44,.66]];
function home(r,end){
  const k=[...HOME,[1,...end]];let i=0;while(i<k.length-2&&r>k[i+1][0])i++;
  const a=k[i], b=k[i+1], w=b[0]-a[0], t=clamp((r-a[0])/w), slope=(j,n)=>j<=0||j>=k.length-1?0:(k[j+1][n]-k[j-1][n])/(k[j+1][0]-k[j-1][0]);
  return [1,2,3].map(n=>{const t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*a[n]+(t3-2*t2+t)*w*slope(i,n)+(3*t2-2*t3)*b[n]+(t3-t2)*w*slope(i+1,n);});
}
/* One arm at one moment: {y,z} of the hand, {ty,tz} of the pole tip and `on`, how firmly it is in the snow.
   `deep` is the height the tip stops at: a little into firm snow, and held up by its basket in powder. */
export function arm(u,tip,v,rate,deep){
  const go=aim(v,rate), [py,pz]=onPole(go,deep), [y1,z1,lean]=home((u-DRIVE)/(1-DRIVE),[py,pz,Math.asin(clamp((pz-go)/LEN,-1,1))]);
  const on=u<DRIVE+.05&&tip>OUT+1?ease((tip-BACK)/.14+.5)*ease((DRIVE+.05-u)/.06):0;
  let y=y1, z=z1, ty=y1-LEN*Math.cos(lean), tz=z1-LEN*Math.sin(lean);
  if(u<DRIVE&&on<1){ // the stroke has begun and the pole isn't in yet: the arm starts down without it, instead of being thrown back for a moment
    const at=mix(go,BACK,u/DRIVE), [a,b]=onPole(at,deep), w=1-ease((u/DRIVE-.12)/.3);y=mix(y,a,w);z=mix(z,b,w);ty=mix(ty,deep,w);tz=z-Math.sqrt(LEN*LEN-(y-ty)**2);
  }
  if(on){const [a,b]=onPole(clamp(tip,BACK-.1,FRONT),deep);y=mix(y,a,on);z=mix(z,b,on);ty=mix(ty,deep,on);tz=mix(tz,tip,on);}
  return {y,z,ty,tz,on};
}
// How far the body is folded onto the poles, 0 standing tall to 1. It leads the arms going down and is back up before the next plant.
export const crunch=u=>u<DRIVE?ease(u/(DRIVE*.72)):1-ease((u-DRIVE*1.12)/((1-DRIVE)*.72));
// Tall and tipped forward from the ankles, just before and as the poles go in.
export const tall=u=>Math.max(ease((u-.8)/.17),1-ease(u/.12));

/* Skating. Each ski lands under you, carries you while you are over it, then pushes out off its inside edge and comes home through the
   air. `w` is how far that leg is through its own turn: 0 as it lands. The poles go in as the left ski lands, one push for every two skis. */
const HOLD=.6, SPREAD=.36;
export function leg(w,v,rate){
  w=turn(w);
  const down=w<HOLD, a=clamp(w/HOLD), b=clamp((w-HOLD)/(1-HOLD)), back=ease(b), lift=down?0:Math.sin(pi*b)**.8;
  // The ski slides the way it points, so how far it opens follows from how fast you go: wide off the mark, narrow at speed.
  const open=clamp(Math.atan(.75*SPREAD/(Math.max(.1,v)*HOLD*spell(0,rate))),.15,.36), drive=down?ease((a-.4)/.5):1-ease(b*3);
  return {x:down?SPREAD*a:SPREAD*(1-back),z:down?mix(.12,-.22,a):mix(-.22,.12,back),lift:.13*lift,yaw:open,edge:drive,load:down?Math.sin(pi*a):0,pitch:.05*lift};
}
export const over=u=>Math.cos(2*pi*(u-.14)); // which ski carries you: +1 the left, -1 the right

/* A hard push. Push, let go and push again (or keep tapping) and the next stroke is a hard one: the whole body goes into it, and it still works at
   speeds where an easy push no longer catches the snow. Tapping faster than you can move your arms only asks for the next one. Every hard push costs
   breath, and it comes back while you glide, so the first few are the strongest.
   Strapped in on a board, or too fast for poles, your legs do it instead: sink, then spring up and forward. On the flat that is a small scoot.
   Coming out of a dip or a hard turn, where the snow is already pushing back at you, standing up against it is real speed. That is pumping. */
export const HARD={surge:0,strap:0,pumpT:0,hard:0,hardOn:0,wind:1,easedAt:9,easedOff:false,feltLoad:1,pumpMore:0,pumpS:0,gained:0};
export const POLED=11.5; // m/s: past this the snow runs away under a pole faster than an arm can push it
const AGAIN=.7, BUMPS=1.8, SINK=.42, RISE=.78, PUMP=.66; // the longest gap between two taps (from one roller to the next is longer), when the legs start and stop pushing, and seconds for one pump
export const low=t=>t<=0?0:ease(t/SINK)*(1-ease((t-SINK)/(RISE-SINK))); // how far the legs are bent for it
export const high=t=>t<=0?0:ease((t-SINK)/(RISE-SINK))*(1-ease((t-RISE)/(1-RISE)));
/* Listens for the second tap. `can`: on the snow with the hands and feet free for it. */
export function listen(p,gas,can,board,dt){
  p.wind=Math.min(1,p.wind+.16*dt);p.easedAt+=dt;
  if(gas<.25){if(!p.easedOff){p.easedOff=true;p.easedAt=0;}}
  else if(gas>.6&&p.easedOff){
    p.easedOff=false;
    const legs=board||p.v>POLED;
    if(can&&p.easedAt<(legs?BUMPS:AGAIN)){if(legs)p.pumpMore=1;else p.hard=1;}
  }
  if(!can)p.hard=p.hardOn=p.pumpMore=0;
}
const spend=p=>{const s=.4+.6*p.wind;p.wind=Math.max(0,p.wind-.22);return s;};
/* One step of poling or skating hard, called once the clock has moved from `was`. */
export function strokeOn(p,was,dt){
  if(stroke(p.phase)<stroke(was)){p.hardOn=p.hard?spend(p):0;p.hard=0;}
  p.surge+=((p.hard||p.hardOn&&stroke(p.phase)<.8?1:0)-p.surge)*(1-Math.exp(-11*dt));if(p.surge<.001)p.surge=0;
}
// m/s² on top of an easy push: with poles while they are in the snow, without them off each ski in turn.
export function extra(p,rate,poles){
  if(!p.hardOn)return 0;
  const u=stroke(p.phase), shape=poles?u<DRIVE?(1-Math.cos(2*pi*u/DRIVE))/DRIVE:0:1-.4*Math.cos(2*p.phase);
  return p.hardOn*(poles?2.7:2.2)*(p.mono?.4:1)*clamp((14-p.v)/5)*shape*rate/(2*pi);
}
/* One step of a pump, m/s². `load` is how hard the snow pushes back, 1 standing still. The legs work against whatever is more than that. */
export function pumping(p,load,dt){
  p.feltLoad=Math.max(load,p.feltLoad+(1-p.feltLoad)*(1-Math.exp(-6*dt))); // a moment late still counts
  if(p.pumpMore&&!p.pumpT){p.pumpT=1e-4;p.pumpMore=0;p.pumpS=spend(p);p.gained=0;}
  p.strap+=((p.pumpT?1:0)-p.strap)*(1-Math.exp(-(p.pumpT?12:1.6)*dt));if(p.strap<.001)p.strap=0;
  if(!p.pumpT)return 0;
  const t=p.pumpT;p.pumpT+=dt/PUMP;if(p.pumpT>=1)p.pumpT=0;
  if(t<SINK||t>RISE)return 0;
  const long=(RISE-SINK)*PUMP, shape=(1-Math.cos(2*pi*(t-SINK)/(RISE-SINK)))/long, LEGS=.8; // metres: the legs, and the arms thrown up with them
  const swing=9.81*clamp(p.feltLoad-1.12,0,1.6)*LEGS/Math.max(4,p.v), scoot=1.25*clamp((11-p.v)/5);
  p.gained+=swing*p.pumpS*shape*dt;
  return p.pumpS*(swing+scoot)*shape;
}
