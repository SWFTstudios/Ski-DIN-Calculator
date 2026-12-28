/* Everything the snow does to you comes in at the skis or the board and travels up: edge, boot, shin, knee, hip, back, neck, eyes. One knock or one rough patch
   goes in at the bottom, and each part passes on less of it, a little later and slower than the one below. So nothing up here shakes by itself.
   Measured on ski racers: the shin shakes 15 to 25 times a second and up to 15 g. The knee takes out about 75% at 8 to 12 a second, and over 90% of what is
   above 15 never reaches the hips. Hips, back and head move at 4 to 10, the head mostly below 6. Skidding shakes you more than carving. On a shaking plate,
   straight knees pass on more to the head than bent ones. Sources and what is chosen here: docs/tremor.md.
   Nothing in here changes speed, line or balance, or where you look: every number swings about nothing and dies away.
   Kept as sizes and seconds, never as the swinging number, so replays, slow motion, ghosts and friends' screens draw the same shake.
     shiv    how hard the snow is shaking the skis, 0 to 1      judder  an edge that bites and lets go in a skid, 0 to 1      shivT  its own clock, seconds
     supple    how well your legs take it, 0 (straight, or already folded up) to 1 (soft knees)
     hitK    the last knock, 0 to 1        hitT  seconds since      hitH  what your legs let through to the head
     ringK   a ski or board left ringing   ringT seconds since      ringUp 1 when it rings free in the air, 0 on the snow */
import {grainOf} from './surfaces.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt)), smooth=(x,a,b)=>{x=clamp((x-a)/(b-a));return x*x*(3-2*x);}, TAU=2*Math.PI;
export const TREMOR={shiv:0,judder:0,shivT:0,supple:.7,hitK:0,hitT:9,hitH:0,hitWas:0,ringK:0,ringT:9,ringUp:0,ringOn:false};
export const HZ={ski:[18,12],free:[12,16],judder:9,hips:5.2,back:4.4,head:3.6}; // a second. [skis, board]
const LAST=1.2;                                  // seconds until a knock is over
// How much bend is left to give, and whether the knees are bent at all. Standing straight and sitting folded up are both bad springs.
export const softness=flex=>smooth(flex,.06,.3)*(1-.75*smooth(flex,.62,.98));
// Their own boots and bindings (p.boots, 1 is the usual one): a soft boot lets the ankle give, a padded binding swallows some chatter.
const ankle=p=>clamp(1-.3*((p.boots?.stiff??1)-1),.85,1.15), pad=p=>1/(p.boots?.damp??1);
// What reaches the head, as a share: soft knees about a fifth, straight ones all of it and a little more.
export const through=supple=>mix(1.1,.2,clamp(supple));
const dies=(t,k)=>Math.exp(-k*t);
export function tremble(p,dt){
  const air=p.surface==='air', on=!p.foot&&!p.tumble&&!p.fix, snow=p.surface==='snow', soft=clamp(p.soft||0), go=clamp(p.v/14,0,1.4);
  p.shivT+=dt;p.hitT=Math.min(9,p.hitT+dt);p.ringT=Math.min(9,p.ringT+dt);
  // The knock, from the same number that folds the legs, so a rail, a log or the flat bottom of a jump all count. Deep snow takes the ring out of it.
  if(on&&p.impact>p.hitWas+.06){
    const left=p.hitT<LAST?p.hitK*dies(p.hitT,5):0, k=Math.min(1,Math.hypot(p.impact,left));
    p.hitK=k;p.hitT=0;p.hitH=k*through(ankle(p)*softness(p.flex)*(1-.45*smooth(k,.6,1))); // past what legs can hold, some gets through anyway
    p.ringK=k*(1-.8*soft);p.ringT=0;p.ringUp=0;
  }
  p.hitWas=p.impact;
  // Off a lip the weight comes off at once and the bent ski springs back. A press has its own, bigger one (recoil.js).
  if(air&&!p.ringOn&&on&&!(p.whipM>0)){const k=p.popped?.45+.3*clamp(p.loadedAs||0):.3*clamp(p.v/14);p.ringK=k*(1-.6*soft);p.ringT=0;p.ringUp=1;}
  p.ringOn=air;
  if(p.hitT>=LAST)p.hitK=p.hitH=0;if(p.ringT>=LAST)p.ringK=0;
  const edge=Math.abs(p.edge||0), skid=snow?Math.max(clamp(p.brake),Math.abs(p.slash||0),clamp((p.skid||0)*.8)):0;
  const rough=!on||air?0:snow?(1-.9*soft)*(.05+.3*edge*go+1.15*(p.buzz||0)+.25*skid+(p.icy||0)*(.14+.4*edge))*go:p.rail?.55*(p.buzz||0)+.1*go*grainOf(p.rail):.55*(p.buzz||0)+.1*go; // ice rattles an edge that groomed snow would hold
  p.shiv=follow(p.shiv,clamp(rough),air?26:12,dt);if(p.shiv<.001)p.shiv=0;
  p.judder=follow(p.judder,on&&snow?Math.max(skid,.45*(p.icy||0)*edge*edge)*(1-.85*soft)*clamp((p.v-2)/9):0,air?30:11,dt);if(p.judder<.001)p.judder=0;
  p.supple=follow(p.supple,clamp(ankle(p)*softness(p.flex)),9,dt);
}
/* How far each part is thrown, -1 to 1 for a full knock. `late`: seconds it takes to get there. */
const thrown=(t,late,hz,loss)=>t<=late?0:Math.sin(TAU*hz*(t-late))*dies(t-late,loss);
export const chain=t=>({knees:thrown(t,.015,2.7,7),back:thrown(t,.045,HZ.back*.8,7),head:thrown(t,.08,HZ.head,6.5)});
// One end of a ski on rough snow: two beats that never quite meet. It can only be knocked up, the snow is under it.
const beats=(p,i,way)=>{const u=p.s*5.2+p.x*2.9+i*1.9+way*1.3;return Math.max(0,.62*Math.sin(u)+.38*Math.sin(1.57*u+.8*i));};
/* On top of the finished pose. `give` is how soft each end of their own setup is: soft or rockered tips flap, a stiff cambered ski stays down. */
export function tremorPose(p,pose,free=1){
  const {shiv,judder}=p, air=p.surface==='air', b=p.board?1:0, n=b?1:2, t=p.shivT, soft=p.give||{}, ring=p.ringK*dies(p.ringT,p.ringUp?5.5:8);
  if(shiv<.002&&judder<.002&&ring<.003&&p.hitK<.003)return;
  if(shiv>.002||ring>.003){
    const hz=p.ringUp?HZ.free[b]:HZ.ski[b], was=pose.contour;
    pose.contour=Array.from({length:n},(_,i)=>[-1,1].map(way=>{
      const loose=clamp((way>0?soft.nose:soft.tail)??1,.55,1.6), longer=way>0?1:.6; // the tips have less weight on them than the tails
      const w=thrown(p.ringT+.012*(way>0?0:1),0,hz*(1+.05*i),0), kick=ring*(p.ringUp?w:Math.max(0,w))*.09;
      return (was?.[i]?.[way>0?1:0]||0)+longer*loose*((air?0:.045*shiv*beats(p,i,way))+kick);
    }));
  }
  const sj=Math.sin(TAU*HZ.judder*t), k=chain(p.hitT), up=through(p.supple)*pad(p), slow=Math.sin(TAU*HZ.hips*t)+.5*Math.sin(TAU*3.1*t+1);
  // Ankles and shins: the feet are shaken against a body that stays where it is.
  if(!b&&pose.lift&&!air)for(let i=0;i<2;i++){const u=p.s*5.2+p.x*2.9+i*2.3;pose.lift[i]+=.007*pad(p)*shiv*Math.sin(1.21*u)+.014*judder*Math.max(0,i?-sj:sj);if(pose.footZ)pose.footZ[i]+=.006*shiv*Math.sin(.83*u+1);}
  if(b&&!air)pose.heave=(pose.heave||0)+.004*shiv*Math.sin(p.s*6.3)+.01*judder*Math.max(0,sj);
  const f=free;
  // Knees and hips take it, and give a little back.
  pose.crouch+=f*(.3*p.hitK*k.knees+.016*shiv*slow+.02*judder*sj);
  pose.hipX=(pose.hipX||0)+f*.008*judder*sj;
  // The back folds after the knees, the arms drop and come up, and the head nods last.
  pose.lean+=f*(.2*mix(p.hitK*.4,p.hitH,.7)*k.back+.008*shiv*up*slow);
  pose.arms=Math.max(0,pose.arms-f*(.34*p.hitK*k.back-.02*shiv*Math.sin(TAU*4.1*t+2)));
  // Coming up out of a landing the hands wait before they hang again: straight down, they would go into thighs that are still folded.
  if(pose.hang)pose.hang*=1-f*.5*p.hitK*smooth(p.hitT,.2,.45)*(1-smooth(p.hitT,.8,1.15));
  pose.nod=(pose.nod||0)+f*(.3*p.hitH*k.head+.016*shiv*up*slow);
}
/* For the eyes. What reaches them: knocks and chatter, 1 being what the camera always did with ordinary legs. */
export const reaches=p=>({hit:clamp(.45+.8*through(ankle(p)*softness(p.flex)*(1-.45*smooth(p.impact,.6,1))),.5,1.35),buzz:clamp(.35+1.45*(through(p.supple)*pad(p)-.2),.35,1.6)});
