/* Arms with nothing to do. Between tricks nobody holds a pose: the elbows are loose, the hands rest on whatever is nearest, and the snow does the moving.
   Crouched without poles they lie on the thighs. With poles, or when you lean in for speed (`ready`), the elbows hang by the ribs, bent about square, hands in front. Let go of the controls and both arms
   drop to your sides, and after a while the hands meet behind your back, riding along or waiting at the top.
   calmDown() keeps the clocks in the ride, so replays, ghosts and other screens show the same thing. easyArms() only touches the arms. */
import {drift} from './alive.js';
import {follow} from './fluid.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const EASY={chill:0,clasp:0,calm:0}; // chill: arms let go, clasp: hands behind the back, calm: seconds since you last asked for anything
const WAIT=.7, FOLD=4.5, STAY=7, REST=9; // seconds: before the arms drop, before the hands go behind, how long they stay there, and down again in between
export function calmDown(p,dt){
  const quiet=p.surface==='snow'&&!p.rail&&!p.foot&&!p.tumble&&!p.fix&&!p.held&&!p.low&&!p.windup&&!(p.down>0)&&!(p.wallHold>0)&&Math.abs(p.gas||0)<.06&&Math.abs(p.move||0)<.06&&Math.abs(p.edge)<.22&&Math.abs(p.slash||0)<.12&&!(p.crouch>.25)&&!(p.shock>.3);
  p.calm=quiet?(p.calm||0)+dt:0;
  const back=p.calm>FOLD&&(p.calm-FOLD)%(STAY+REST)<STAY&&p.v<18&&(!p.idle||p.clasp>.5), to=(k,v,up,down)=>{const x=p[k]||0, n=x+(v-x)*(1-Math.exp(-dt*(v>x?up:down)));p[k]=n<.001?0:n;};
  to('chill',p.calm>WAIT?1:0,2.4,6);to('clasp',back?1:0,2.6,7);
}
/* `free` is 1 when no hand is needed, `deep` how far over in a turn, `back` riding backwards, `poles` whether the hands carry any. Backwards on skis one arm opens with the shoulder you look over, so most of this stays out of it. */
export function easyArms(p,pose,{free,deep,back,poles,board,full,seed,ready=0},kept,dt){
  const w=full||p.rail||p.surface==='air'?0:clamp(free)*(1-ease((deep-.28)/.42))*(1-(board?.2:.88)*back);
  kept.w??={x:w,v:0};kept.f??={x:0,v:0};
  follow(kept.w,w,13,dt);const k=clamp(kept.w.x);if(k<.004)return;
  const chill=ease(p.chill||0), behind=ease(p.clasp||0)*chill;
  follow(kept.f,ease((pose.crouch-.2)/.22),9,dt);
  const down=chill, set=1-down, thigh=poles?0:set*clamp(kept.f.x)*(1-ready), square=poles?set:set*ready, hang=1-thigh-square;
  const t=p.sway+seed*7, loose=.35+.65*clamp((p.v-2)/8), n=j=>drift(t,j)*loose, jolt=clamp((p.ripple||0)*8,-.8,.8);
  pose.crouch=Math.max(0,pose.crouch-.08*down*k);pose.lean+=(.06*down-.05*behind)*k;
  pose.easy={w:k,thigh:thigh*(1-behind),square:square*(1-behind),hang:hang*(1-behind),behind,
    sway:[1,-1].map((s,i)=>[.012*n(i+7),.012*n(i+9)-.02*jolt,.022*n(i+11)+.012*n(3)])};
}
