/* What a face shows. A mood is a list of small movements and how much of each (face.js knows the movements), plus how the head and shoulders go with it.
   On top of the mood come the things a face does by itself: it blinks, the eyes wander, and the mouth moves while somebody talks.
   Everything is worked out from the clock, so a replay or a friend's screen shows the same face. `node --test test/feelings.test.mjs` checks this file. */
import {actOf} from './gestures.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);}, S=Math.sin;
const chance=(n,seed=0)=>{const x=S(n*127.1+seed*311.7+17)*43758.5453;return x-Math.floor(x);};
/* The movements, by short names. A letter L or R at the end means one side only: L is the person's own left. */
export const PARTS={shut:'eye-*-closure',wide:'eye-*-opened-up',squint:'eye-*-slit',frown:'eyebrows-*-down',outer:'eyebrows-*-extern-up',inner:'eyebrows-*-inner-up',brows:'eyebrows-*-up',sneer:'nose-*-elevation',flare:'nose-*-dilatation',
  press:'mouth-compression',smile:'mouth-corner-puller',sad:'mouth-depression',grim:'mouth-depression-retraction',lift:'mouth-elevation',lips:'mouth-eversion',open:'mouth-open',teeth:'mouth-parling',part:'mouth-part-later',pout:'mouth-protusion',round:'mouth-pursing',stretch:'mouth-retraction',grin:'mouth-upward-retraction',neck:'neck-platysma',wrinkle:'nose-compression'};
/* `face` is the movements. `nod` (+ is down), `tilt` and `look` turn the head, `slump` lets the chest sink (- lifts it), `tremble` shakes, `gaze` is where the eyes go: [left, up].
   `busy` is how much the face keeps moving. The order is the number that recordings and friends' screens carry, so add new ones at the end. */
export const MOODS=[
  {id:'calm',name:'Calm',note:'Nothing going on. Eyes wander, blinks come and go.',face:{}},
  {id:'happy',name:'Happy',note:'Corners of the mouth up, and the eyes smile with it.',face:{smile:.75,squint:.35,brows:.15},slump:-.1},
  {id:'laughing',name:'Laughing',note:'Mouth open, eyes nearly shut, shoulders going.',face:{smile:.9,open:.42,grin:.25,squint:.8,brows:.25},nod:-.12,slump:-.1,laugh:1},
  {id:'stoked',name:'Stoked',note:'Just stomped it. Big open grin and brows up high.',face:{smile:.95,open:.34,brows:.8,outer:.3,wide:.35},nod:-.08,slump:-.4},
  {id:'proud',name:'Proud',note:'Chin up, chest out, a small smile.',face:{smile:.5,press:.2,brows:.3},nod:-.14,slump:-.55},
  {id:'focused',name:'Focused',note:'Brows down, lips together, eyes on the lip of the jump.',face:{frown:.5,squint:.5,press:.45},still:1},
  {id:'surprised',name:'Surprised',note:'Brows shoot up, eyes wide, jaw drops.',face:{brows:1,inner:.5,outer:.5,wide:1,open:.42,round:.2},nod:-.06,still:1},
  {id:'nervous',name:'Nervous',note:'Top of a drop that is bigger than it looked.',face:{inner:.8,frown:.15,stretch:.45,press:.25,wide:.4},darting:1,slump:.15,nod:.04},
  {id:'scared',name:'Scared',note:'Eyes wide, brows pulled up in the middle, teeth showing.',face:{inner:1,brows:.45,wide:1,stretch:.8,open:.2,neck:.6,teeth:.4},darting:.4,nod:-.05,slump:.2,tremble:.3},
  {id:'sad',name:'Sad',note:'Last chair is gone. Mouth corners down, eyes on the snow.',face:{inner:.9,sad:.7,squint:.3,lift:.2},gaze:[0,-.35],nod:.22,slump:.6},
  {id:'crying',name:'Crying',note:'Face screwed up and shoulders shaking.',face:{inner:1,grim:.55,squint:.85,open:.16,lift:.3,sneer:.3},nod:.25,slump:.7,sob:1},
  {id:'tired',name:'Tired',note:'Heavy eyelids after a full day.',face:{shut:.38,inner:.35,sad:.2,open:.06},nod:.14,slump:.6,slow:1},
  {id:'sleepy',name:'Yawning',note:'A big yawn, then a long blink.',face:{shut:.3,inner:.2},yawn:1,nod:.06,slump:.45,slow:1},
  {id:'bored',name:'Bored',note:'Still waiting for the others. Eyes drift off, one long sigh.',face:{shut:.26,sad:.22,press:.1},gaze:[.45,.1],nod:.05,tilt:.14,slump:.4,slow:1},
  {id:'annoyed',name:'Annoyed',note:'Somebody cut the lift line. One brow down, mouth tight.',face:{frown:.6,squint:.4,press:.55,sneerR:.35,sad:.2},tilt:-.06,gaze:[-.25,.05]},
  {id:'angry',name:'Angry',note:'Brows hard down, nostrils wide, jaw set.',face:{frown:1,squint:.45,wide:.35,sneer:.5,flare:1,press:.5,grim:.25},nod:.08,slump:-.2,still:1},
  {id:'confused',name:'Confused',note:'One brow up, one down, head to the side.',face:{browsL:1,outerL:.5,frownR:.7,squintR:.35,press:.25,sad:.2},tilt:.2,nod:.02},
  {id:'doubtful',name:'Not buying it',note:'You landed a what? One brow up and half a smile.',face:{browsR:1,outerR:.6,squintL:.5,frownL:.35,press:.4,sad:.3},tilt:-.08,nod:-.05,look:.12},
  {id:'grossed',name:'Grossed out',note:'That is what a week-old boot liner smells like.',face:{sneer:1,frown:.55,squint:.6,lift:.5,wrinkle:1,grim:.2},nod:-.1,look:-.22},
  {id:'hurt',name:'Ouch',note:'Eyes squeezed shut, teeth together.',face:{shut:.85,squint:.7,frown:.8,stretch:.7,grin:.45,teeth:.8,neck:.5},nod:.12,slump:.3},
  {id:'cold',name:'Freezing',note:'Shivering, with the lips pulled in.',face:{inner:.45,squint:.5,press:.7,stretch:.3},slump:.45,nod:.12,tremble:1},
  {id:'shy',name:'Shy',note:'Looks down, smiles, looks up again.',face:{smile:.42,press:.25,inner:.35},shy:1,nod:.16,tilt:.12,slump:.15},
  {id:'flirty',name:'Flirting',note:'Head tilted, a slow smile, and one wink.',face:{smile:.5,browsL:.35,outerL:.25,squint:.25},wink:1,tilt:.16,nod:.04,look:-.1},
  {id:'smug',name:'Smug',note:'Called it. Landed it.',face:{smile:.38,press:.35,shut:.18,browsR:.6},nod:-.1,tilt:-.1,slump:-.25},
  {id:'silly',name:'Silly face',note:'Cheeks in, eyes crossed, for the camera.',face:{round:.9,browsL:1,frownR:.5,wide:.5},cross:1,tilt:.14},
  {id:'touched',name:'Touched',note:'That was a really kind thing to say.',face:{inner:.85,smile:.45,squint:.2,press:.15},tilt:.12,nod:.03},
  {id:'relieved',name:'Relieved',note:'Eyes close, a long breath out, then a smile.',face:{smile:.35,inner:.4},sigh:1,slump:.2},
  {id:'hyped',name:'Yelling for a friend',note:'Shouting them in from the side of the jump.',face:{smile:.5,open:.75,brows:.6,frown:.15,squint:.2},yell:1,nod:-.1,slump:-.3}
];
export const moodAt=id=>Math.max(0,MOODS.findIndex(m=>m.id===id));
/* How shut the eyes are at `t`: a quick blink every three or four seconds, each person on their own clock. Slow blinks when tired. */
export function blink(t,seed=0,slow=0){const every=3.4+slow*.6, i=Math.floor(t/every), at=(i+.15+.7*chance(i,seed))*every, d=t-at, long=.09+.35*slow;let k=d>-.07&&d<long+.12?Math.min(ease((d+.07)/.07),1-ease((d-long*.4)/(long*.6+.1))):0;
  if(!slow&&chance(i,seed+4)<.2){const e=d-.28;k=Math.max(k,e>-.07&&e<.16?Math.min(ease((e+.07)/.07),1-ease((e-.02)/.12)):0);}return clamp(k);}
// Where the eyes rest: they jump, and then stay for a while.
export function wander(t,seed=0,dart=0){const every=1.7-1.1*dart, u=t/every+chance(0,seed), i=Math.floor(u), k=ease((u-i)*every/.06), a=n=>[(chance(n,seed+1)-.5)*(.34+.8*dart),(chance(n,seed+2)-.55)*(.16+.12*dart)], p=a(i-1), q=a(i);return [p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];}
/* The mouth while talking: about five shapes a second, in runs of words with a breath in between. Gives how open, how round, how wide and how closed. */
export function speech(t,seed=0){
  const line=t/2.9+chance(3,seed), w=line-Math.floor(line), on=ease(w/.06)*(1-ease((w-.8)/.07)), u=t*5.4, i=Math.floor(u), k=ease((u-i)*1.25);
  const shape=n=>{const r=chance(n,seed+5), a=.35+.65*chance(n,seed+6);return r<.2?[0,0,.1,1]:r<.45?[.34*a,0,.35,0]:r<.65?[.16*a,.75*a,0,0]:r<.85?[.46*a,.1,0,0]:[.12*a,0,.7*a,0];}, p=shape(i-1), q=shape(i), at=j=>(p[j]+(q[j]-p[j])*k)*on;
  return {open:at(0),round:at(1),wide:at(2),shut:at(3),on,beat:on*S(t*5.1+seed)};
}
/* Everything the face and head do at one moment. `mood` is a number in MOODS, `amount` how strong, `talk` 0 to 1, `seed` tells people apart.
   Gives {face:{movement: amount}, gaze:[left, up], cross, nod, tilt, look, slump, shake}: angles in radians, `slump` 0 to 1. */
export function feel(mood=0,t=0,{amount=1,talk=0,seed=0}={}){
  const m=MOODS[mood]||MOODS[0], f={}, k=clamp(amount), o={face:f,gaze:[0,0],cross:(m.cross||0)*k,nod:(m.nod||0)*k,tilt:(m.tilt||0)*k,look:(m.look||0)*k,slump:(m.slump||0)*k,shake:0};
  const add=(n,v)=>{f[n]=(f[n]||0)+v;}, life=.88+.12*S(t*.9+seed*5);for(const n in m.face)add(n,m.face[n]*k*(m.still?1:life));
  const away=wander(t,seed,(m.darting||0)*k), steady=1-.7*(m.still||0)*k;o.gaze=[(m.gaze?.[0]||0)*k+away[0]*steady,(m.gaze?.[1]||0)*k+away[1]*steady];
  let lid=blink(t,seed,(m.slow||0)*k);
  if(m.laugh){const go=.55+.45*S(t*.9+seed), ha=Math.max(0,S(t*21))*go*k;add('open',.16*ha);o.nod-=.05*ha+.06*go*k;o.shake+=.9*ha;o.look+=.05*S(t*1.7)*k;}
  if(m.sob){const h=Math.max(0,S(t*8.5))*(.5+.5*S(t*.8))*k;add('open',.1*h);o.shake+=.8*h;o.nod+=.05*h;}
  if(m.yawn){const c=t%6, y=ease(c/1.1)*(1-ease((c-2.5)/.9))*k;add('smile',-.2*y);add('open',.74*y);add('shut',.62*y);add('brows',.6*y);add('frown',.2*y);o.nod-=.26*y;o.slump-=.7*y;lid*=1-y;}
  if(m.sigh){const c=t%6, y=ease(c/.6)*(1-ease((c-2.4)/.7))*k, out=ease((c-.9)/.4)*(1-ease((c-2.2)/.5))*k;add('shut',y);add('round',.45*out);add('open',.1*out);add('smile',-.3*y);o.nod+=.12*y;o.slump+=.5*out-.5*ease(c/.8)*(1-ease((c-.9)/.4))*k;lid*=1-y;}
  if(m.shy){const c=t%5, up=ease((c-2)/.5)*(1-ease((c-3.6)/.5))*k;o.gaze[1]+=-.42*(k-up)+.18*up;o.nod-=.02*up;o.look+=.24*(k-up);add('smile',.3*up);}
  if(m.wink){const c=t%5, w=Math.min(ease((c-1.9)/.09),1-ease((c-2.25)/.16))*k;add('shutL',w);add('squintL',.4*w);add('smile',.35*ease((c-1.4)/.6)*(1-ease((c-3.6)/.8))*k);add('brows',.4*Math.min(ease((c-2.6)/.12),1-ease((c-2.9)/.2))*k);o.tilt+=.05*w;if(w)lid*=1-w;}
  if(m.yell){const w=Math.max(0,S(t*5.2))*Math.max(0,S(t*.9+1));add('open',-.35*(1-w)*k);o.nod-=.08*w*k;}
  if(m.tremble)o.shake+=.35*S(t*61)*(.6+.4*S(t*2.1))*m.tremble*k;
  if(talk>0){const s=speech(t,seed), q=talk*s.on;for(const n of ['press','round','lift'])if(f[n])f[n]*=1-.7*q;if(f.open)f.open*=1-.6*q;
    add('open',s.open*talk);add('round',s.round*talk*.7);add('stretch',s.wide*talk*.4);add('press',s.shut*talk*.35);add('teeth',s.wide*talk*.3);
    const stress=Math.max(0,S(t*2.3+seed*3))*q;add('brows',.32*stress);o.nod+=.05*s.beat*talk;o.look+=.07*S(t*1.3+seed)*talk;o.tilt+=.04*S(t*.8+seed*2)*talk;}
  // A blink closes what is still open, so a sleepy eye doesn't shut twice.
  for(const side of ['L','R']){const now=(f.shut||0)+(f['shut'+side]||0);f['shut'+side]=(f['shut'+side]||0)+lid*Math.max(0,1-now);}
  return o;
}
/* The mood that goes with what a rider is doing, when nobody chose one. Only looks at the numbers that recordings keep. */
export function moodOf(p){
  if(p.mood>0&&!(p.gestT>0))return p.mood; // a gesture brings its own face
  if(p.tumble>0)return moodAt(p.rise>0?'hurt':'scared');
  if(p.gestT>0)return moodAt(actOf(p.gest)?.mood||'happy');
  if(p.foot)return p.hang===3||p.say>0?moodAt('happy'):p.fly>.25?moodAt('surprised'):0;
  if(p.done)return moodAt('happy');
  if(p.surface==='air'||p.rail)return moodAt('focused');
  return p.v>19?moodAt('focused'):0;
}
/* The whole face of a rider this frame. It eases from one mood into the next, and a gesture runs on its own clock, so a wink comes when it should.
   `keep` is a box this may use to remember the last frame in. */
export function faceOf(p,keep,seed=0){
  const mood=moodOf(p), act=p.gestT>0?actOf(p.gest):null, now=p.sway/2.8, gone=now-(keep.at??-9), t=act?p.gestT*act.secs+(act.from||0):now;keep.at=now;
  if(gone<0||gone>.5||keep.mood===undefined)Object.assign(keep,{mood,act,was:null,k:1});
  if(keep.mood!==mood||keep.act!==act){keep.was=keep.last;keep.k=0;keep.mood=mood;keep.act=act;}
  keep.k=Math.min(1,keep.k+Math.max(0,gone)/.28);
  const talk=Math.max(clamp(p.say||0),act?.talk?act.talk*Math.min(1,p.gestT*act.secs/.3,(1-p.gestT)*act.secs/.3):0), o=feel(mood,t,{talk,seed}), k=ease(keep.k);
  if(keep.was&&k<1){const w=keep.was, mix=(a,b)=>(a||0)+((b||0)-(a||0))*k;for(const n of new Set([...Object.keys(w.face),...Object.keys(o.face)]))o.face[n]=mix(w.face[n],o.face[n]);o.gaze=o.gaze.map((v,i)=>mix(w.gaze[i],v));for(const n of ['cross','nod','tilt','look','slump','shake'])o[n]=mix(w[n],o[n]);}
  else keep.last=o;
  return o;
}
