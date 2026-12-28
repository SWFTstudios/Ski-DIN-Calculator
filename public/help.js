/* How much the game helps you ride. Seven steps, from "it does the hard part for you" to "nothing is done for you", and four skills that can each
   be on a step of their own. No DOM and no riding here: freeride.js asks hard() how much help there is, hub.js shows the page.
   Nothing here ever steers you towards a trail, a jump or a rail, on any step.
   Inside the ride a step is a number, `hard`: -1 full help, 0 Beginner, 1 Medium, 2 Expert, 3 none. Easy and Hard sit half way between.
   Robots, lessons and old tests have no `p.help`, and ride by the three words in `p.level`, which are the same as steps 2, 4 and 6. */
export const STEPS=[
  {id:1,name:'Full help',about:'Let go of the pop anywhere near a jump or a rail and it waits for the right moment. You hardly tip on rails, spins finish by themselves, and time slows down in the air so you can watch your hands do the trick.'},
  {id:2,name:'Beginner',about:'Pop right next to a rail and you are helped onto it. You slow down for a rail you ride straight at, unless you hold a tuck. Spins finish by themselves.'},
  {id:3,name:'Easy',about:'The same help, but you have to be closer to the rail, and you tip a little sooner.'},
  {id:4,name:'Medium',about:'Help onto rails only from close by, and balance is real work. Spins still finish by themselves, but land them cleaner.'},
  {id:5,name:'Hard',about:'You set your own speed for rails. Only a nudge is left to get you on, and spins get just a little help at the end.'},
  {id:6,name:'Expert',about:'Your speed, your line and your rotation. A pop a little early or late still gets you on.'},
  {id:7,name:'No help',about:'Nothing is done for you. Your legs decide how high you pop, a late pop is no pop, and you have to come down right on the rail.'}
];
export const SKILLS=[
  {id:'pop',name:'Popping off jumps',on:'pops'},
  {id:'rails',name:'Getting onto rails',on:'getting onto rails'},
  {id:'balance',name:'Balance on rails',on:'rail balance'},
  {id:'air',name:'Spins and landings',on:'spins and landings'}
];
const HARD=[0,-1,0,.5,1,1.5,2,3], WORDS={beginner:0,intermediate:1,advanced:2}, LAST=7;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), step=v=>Number.isInteger(+v)&&+v>=1&&+v<=LAST?+v:0;
/** How hard one skill is for this rider, -1 to 3. */
export const hard=(p,skill)=>p.help?HARD[p.help[skill]]??0:WORDS[p.level]??0;
/** A value from five, one each for -1, 0, 1, 2 and 3, blended in between. */
export function grade(five,d){const x=clamp(d+1,0,4), i=Math.min(3,Math.floor(x));return x===i?five[i]:five[i]+(five[i+1]-five[i])*(x-i);}
export const levelNumber=l=>typeof l==='number'?l:WORDS[l]??0;
// The three words, for everything in the ride that only knows those.
export const word=s=>s<=3?'beginner':s<=5?'intermediate':'advanced';
/** The steps a saved player rides on. Whoever chose one of the three old settings stays exactly where they were. */
export function helpOf(S){
  const old={beginner:2,intermediate:4,advanced:6}[S.assist]||2;
  return Object.fromEntries(SKILLS.map(k=>[k.id,step(S.help?.[k.id])||old]));
}
export const allOn=n=>Object.fromEntries(SKILLS.map(k=>[k.id,step(n)||2]));
/** The one step you are on, or 0 when the skills differ. */
export const overall=h=>new Set(SKILLS.map(k=>h[k.id])).size===1?h.pop:0;
export const nameOf=h=>{const n=overall(h);return n?`${n} of ${LAST} · ${STEPS[n-1].name}`:'Your own mix';};

/* ---------- how well you time and place things. Seconds, metres. ---------- */
const PERFECTS=[.9,.2,.16,.13,.08], GOODS=[.9,.36,.3,.26,.16], LATES=[.25,.2,.16,.13,0];
/** Letting go this long before the lip is perfect, or still good, and this long after it still counts. */
export const timing=d=>({perfect:grade(PERFECTS,d),good:grade(GOODS,d),late:grade(LATES,d)});
export const AIM=[1.85,1.2,.7,0,0]; // how far beside a rail you can pop and still be helped onto it

/* ---------- what your hands did ----------
   The ride notes down (freeride.js, `p.goes`) each time a skill was used. `by` is how far out you were: seconds before the lip for a pop, metres left
   of the rail, % of the time centred on it, or how much of a spin (radians) was left when you let go. */
const cm=m=>Math.round(Math.abs(m)*100), deg=r=>Math.round(Math.abs(r)*180/Math.PI);
export function say(e){
  if(e.skill==='pop')return e.by<0?`You let go ${(-e.by).toFixed(2)} s after the lip`:`You let go ${e.by.toFixed(2)} s before the lip`;
  if(e.skill==='rails')return e.ok?cm(e.by)<8?'Popped right in line with the rail':`Popped ${cm(e.by)} cm to the ${e.by>0?'left':'right'} of the rail`:'Missed the rail';
  if(e.skill==='balance')return e.ok?`Centered ${Math.round(e.by)}% of the slide`:`Slipped off to the ${e.by>0?'left':'right'}`;
  if(!e.ok)return `Landed ${deg(e.by)}° off`;
  return !e.aided?deg(e.by)<8?'Landed straight':`Landed ${deg(e.by)}° off`:deg(e.by)<12?'You stopped the spin yourself':e.by>0?`You stopped the spin ${deg(e.by)}° early`:`You stopped the spin ${deg(e.by)}° late`;
}
/* Would it have worked one step up? That, and not only whether it worked, is what says you are ready for less help. */
export function ready(e,now){
  const d=HARD[Math.min(LAST,now+1)];if(!e.ok)return false;
  if(e.skill==='pop')return e.by>=0&&e.by<=grade(PERFECTS,d);
  if(e.skill==='rails')return Math.abs(e.by)<=Math.max(.3,grade(AIM,d));
  if(e.skill==='balance')return e.by>=55;
  return Math.abs(e.by)<=(d>=2?.35:.7);
}
const LONG=8, NEED=6, SHORT=6, BAD=5;
/* Watches how each skill goes and says when a step up or down would suit you. It never changes anything by itself.
   `log` is what a player has kept: for each skill the last few goes, 1 ready for the next step, 0 fine, -1 it went wrong. */
export function makeTeacher(log={}){
  const of=k=>Array.isArray(log[k])?log[k]:log[k]=[];
  return {
    log,
    see(e,help){const l=of(e.skill);l.push(ready(e,help[e.skill])?1:e.ok?0:-1);if(l.length>LONG)l.shift();},
    advice(help){
      for(const {id} of SKILLS){const l=of(id).slice(-SHORT);if(l.length===SHORT&&l.filter(v=>v<0).length>=BAD&&help[id]>1)return {skill:id,to:help[id]-1,up:false};}
      for(const {id} of SKILLS){const l=of(id);if(l.length===LONG&&l.filter(v=>v>0).length>=NEED&&l.at(-1)>=0&&help[id]<LAST)return {skill:id,to:help[id]+1,up:true};}
      return null;
    },
    // Taken, or not now: either way it starts counting again.
    clear(k){if(k)log[k]=[];else for(const s of SKILLS)log[s.id]=[];}
  };
}
export const offer=a=>{const s=SKILLS.find(k=>k.id===a.skill);return a.up?`You’re ready for less help with ${s.on}`:`Want more help with ${s.on}?`;};
