/* Almost falling. When you slip off a rail or land a bit off, whether you stay up is worked out from what your body is doing: how far over it
   leans and how fast it is going over, how long it is till your feet reach the snow, and how far they still have to come round by then.
   Low steel gives you no time to tip, so you just step off it. High steel gives you plenty. A spin that is bringing your feet round under you
   buys some of that back. freeride.js asks, and moves.js takes over when the answer is a fall. */
import { hard, grade } from './help.js';
const G=9.81, pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=(a,unit)=>a-Math.round(a/unit)*unit;
/* save: how much of a wobble you are in, 1 down to 0. saveSide: + for your left. saveHand: how far a hand is down on the snow.
   astride: legs apart over a rail, 0 to 1. twirl: the turn you came onto the steel with, radians a second, dying away. */
export const SAVE={save:0,saveSide:1,saveHand:0,saveTo:0,astride:0,twirl:0,slipOff:null,straddle:null};
const LEG=.47*1.78, ROOM=.1; // metres from the snow to where a rail would hurt, and what bent knees need of that
const TILT=.34;              // radians of real lean at the edge of saving a slide
const HOLD=[1.2,1.1,1,.92,.85]; // radians over that a step can still catch
const TURN=3;                // radians a second the legs can bring the feet round by themselves

// How high your seat is above a rail this wide and this far off the snow, with a foot down on each side of it. Below nothing, it gets there first.
export const roomOver=(p,f,tall)=>{const leg=LEG*(p.tall||1), out=f.w/2+.1;return Math.sqrt(Math.max(0,leg*leg-out*out))-ROOM-tall;};
/* What happens when you come off `f`, `tall` metres over the snow, tipping `rate` radians a second to `side` with the skis or board `across`
   radians off the way you are going. 'astride': a foot going down on each side. 'step': off to one side and riding on. 'fall': neither.
   `much` is how close it was, 0 easy to 1 the very edge. */
export function comeOff(p,f,{tall,lean=TILT,rate=0,across=0,spin=0,hit=0}){
  const yaw=wrap(across,pi), t=Math.sqrt(2*Math.max(.02,tall)/G), on=Math.min(6,Math.abs(spin)), with_=Math.sign(spin)===-Math.sign(yaw)?Math.abs(yaw):pi-Math.abs(yaw);
  // Skis pointing backward are as good as forward, so there are two ways round: on with the spin you have, or back against it.
  const left=clamp(Math.min(with_-(TURN+on)*t,pi-with_-(TURN-Math.min(2,on))*t),0,pi/2), far=lean+rate*t+.25*Math.max(0,left-.35)+.03*Math.max(0,hit-2)+.5*Math.max(0,tall-.55)+.008*Math.max(0,p.v-8), can=grade(HOLD,hard(p,'air'))-(p.board?.06:0);
  if(!p.board&&f.w<.36&&Math.abs(yaw)<.6&&rate<2.4)return {how:'astride',much:.4}; // and if the steel is too tall for that, it gets to you on the way down
  return {how:far<can?'step':'fall',much:clamp((far-.6)/(can-.6)),far,can};
}
/* A landing, or a stumble, that you only just hold: `much` 0 to 1. Past half a hand goes down. */
export function wobble(p,much,side){
  if(much<=0)return;p.save=Math.max(p.save,clamp(.35+.65*much));p.saveSide=Math.sign(side)||1;p.saveTo=much>.5?1:0;
  p.pushS+=p.saveSide*(1+2.6*much);p.pushF+=1.6*much;p.pushA+=1.5+2*much;
}
export function saving(p,dt){
  p.twirl*=Math.exp(-2.2*dt);
  const riding=p.surface!=='air'&&!p.tumble&&!p.foot;
  if(p.save>0)p.save=riding||p.save<.2?Math.max(0,p.save-dt/1.05):p.save;if(p.tumble)p.save=0;
  const down=p.saveTo&&riding&&p.save>.35&&!p.rail?1:0;if(p.save<=.35)p.saveTo=0;
  p.saveHand+=(down-p.saveHand)*(1-Math.exp(-(down?14:7)*dt));if(p.saveHand<.004)p.saveHand=0;
  if(down)p.v=Math.max(0,p.v-1.6*p.saveHand*dt); // a glove in the snow is a brake
  const apart=p.slipOff?.how==='astride'||p.straddle&&!p.straddle.out?1:0;p.astride+=(apart-p.astride)*(1-Math.exp(-(apart?16:9)*dt));if(p.astride<.004)p.astride=0;
}
/* The body with one hand on the snow: low over bent legs, the far arm up for balance. Lengths are shares of your height, as in moves.js. */
const foot=(x,y,z)=>[x,y,z,0,0,0];
export function handDown(p){
  const w=.85*ease(p.saveHand);if(!w)return null;const s=p.saveSide, side=(x,y,z)=>[x*s,y,z], low=p.board?side(.06,.26,-.06):side(.05,.25,-.08), down=side(p.board?.33:.36,.025,p.board?.02:.05), up=side(-.36,.62,.12);
  return {w,hip:low,lean:.55,hands:s>0?[down,up]:[up,down],feet:[foot(p.board?.14:.075,0,.02),foot(p.board?-.14:-.075,0,-.02)],twist:-.15*s,tilt:-.62*s,look:0,nod:-.35,lay:0,roll:0,sink:0,knee:0};
}
// Everything else a wobble does goes on top of the way you ride: legs reaching out for the snow, arms out wide.
export function shaken(p,pose){
  const k=p.save*(1-p.saveHand), u=1-p.save, step=Math.sin(Math.min(1,u*2.2)*pi)*p.save;
  if(k>0){
    pose.arms+=.5*k;pose.crouch+=.18*k;pose.wide+=.9*k;pose.tilt+=p.saveSide*.3*k*Math.cos(u*9);pose.lean+=.12*k;
    if(!p.board&&pose.lift){const i=p.saveSide>0?1:0;pose.lift[i]+=.13*step;pose.footZ[i]+=.08*step;} // the light ski comes up and is put down again further out
  }
  if(p.astride>0){pose.wide+=2.2*p.astride;pose.arms+=.45*p.astride;pose.crouch+=.12*p.astride;}
}
