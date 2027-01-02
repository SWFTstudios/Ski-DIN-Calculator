/* What the ride sounds like. Wind and snow are made here from noise. Boots, rails and the air of the place come from one file, foley.mp3 (foley.js),
   and until that has loaded a plainer sound is made here instead.
   `mix` turns the rider's state into how loud and how bright each layer is, and `events` picks out the moments: a pop, a
   landing, a rail. Both are plain sums, so tests can read them. `makeDesk` is the audio graph and `makeSound` runs it live.

   Music from another app has to keep playing. Phones decide that from the page's audio session: "ambient" is the kind that
   mixes. An <audio> or <video> element can still take over, so everything here goes through Web Audio. */
import {STRAND} from './liftsound.js';
import {makeChimes} from './chimes.js';
import {KINDS as STUFF,railSound,stepOn,feet,ready,load,player} from './foley.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
const KINDS=['auto','packed','powder','ice','slush']; // named in the Sound page of the menu, in hub.js
const LOUD={off:0,low:.32,mid:.7,high:1.25};

/* How soft, wet and hard the snow under you is, 0 to 1. Left on automatic it is groomed in the middle, soft past the edge of
   the piste, and cold and dry all the way down: wet snow is only heard if you pick it. Indoors it is packed. */
/* `floor` is there when it isn't snow: wood, stone, box or metal. `sole` says your boots are hard, as ski boots are. */
export function snowUnder(p,env){return {...snowKind(p,env),...env.snow&&env.snow!=='auto'?{}:env.under,floor:env.under?.floor||env.floor||'',sole:!p.board};}
function snowKind(p,env){
  switch(env.snow){
    case 'packed':return {soft:0,wet:0,hard:.25};
    case 'powder':return {soft:1,wet:0,hard:0};
    case 'ice':return {soft:0,wet:0,hard:1};
    case 'slush':return {soft:.35,wet:1,hard:0};
  }
  if(env.indoor)return {soft:0,wet:0,hard:.4};
  const soft=clamp(env.soft??(env.off+1)/4);
  const ice=clamp(p.icy||0);return {soft,wet:0,hard:(.2+.8*ice)*(1-soft)};
}

/* env: {down: share of the run behind you, off: metres past the edge of the piste, soft: how deep the snow is there (course.snow), indoor, inside: seen through the rider's
   own eyes, snow, lift, gun, other: {near, pan, ...} for things you pass}. Gains are 0 to about 1, frequencies in Hz. */
export function mix(p,env){
  const v=Math.max(0,p.v), air=p.surface==='air', rail=!!p.rail, foot=!!p.foot, wall=!air&&!rail&&(p.wallHold||0)>.5, snow=!air&&!rail&&!foot&&!wall;
  const pace=air?Math.hypot(v,p.vy||0):v, {soft,wet,hard}=snowUnder(p,env);
  const near=env.inside?1.25:1, under=env.inside?.85:1;
  // Contact comes from how hard you press on the snow, so it fades over a roller and swells in a compression.
  const touch=snow?clamp(p.load??1,0,2.2)**.6*under:0, go=clamp(v/22,0,1.3);
  const edge=clamp(Math.abs(p.edge||0)), low=air?.55*clamp((p.skim||0)+.5*(p.hands||0))*clamp(v/9):0, sliding=clamp((p.brake||0)*1.1+Math.abs(p.slash||0)*.4+(p.skid||0)*.8+Math.abs(Math.sin(p.pivotTurn||0))*.8+(p.down||0)*.7)*clamp(v/5);
  const out={
    air:env.indoor?.02:.1+.13*clamp(env.storm||0,0,2), hum:env.indoor?.09:0,
    wind:near*.85*clamp(pace/26,0,1.3)**1.6*(env.indoor?.8:1), windHz:240+pace*26,
    rush:near*.34*clamp((pace-6)/24,0,1.2)**2, rushHz:900+pace*46,
    glide:touch*.46*go**.8*(1-.45*soft)*(1-.35*wet), glideHz:(p.board?1050:1650)*lerp(1,.45,soft)*lerp(1,.55,wet)*(1+.35*hard)*(.75+.35*go),
    grit:touch*.5*go*(.08+.85*hard*hard+.12*edge)*(1-.9*soft)*(1-.9*wet), gritRate:.55+v/26,
    carve:touch*.88*edge**1.3*clamp(v/14,0,1.25)*(1-.5*soft)*(1-.4*wet), carveHz:(p.board?1850:2550)*(.68+.36*edge+.24*go+.12*touch)*lerp(1,.5,Math.max(soft,wet))*(1+.4*hard),
    scrape:(touch*.95*sliding*(1-.35*soft)+under*low)*(1+.35*hard), scrapeHz:(p.board?800:1150)*lerp(1,.55,Math.max(soft,wet))*(1+.7*hard),
    plume:touch*.6*soft*go*(.45+.55*edge+.4*sliding),
    slush:touch*.95*wet*clamp(v/12,0,1.2)**.7*(.5+.4*edge+.5*sliding), slushRate:.7+v/40,
    steel:rail&&!p.rail.box&&!p.rail.log?1.25*clamp(v/13,0,1.2)*(1+.35*Math.abs(p.press||0)):0,
    plastic:rail&&(p.rail.box||p.rail.log)?.95*clamp(v/13,0,1.2)*(1+.35*Math.abs(p.press||0)):0, railRate:.8+v/45,
    rub:0, rubKind:0, rubRate:1, rubHz:16000, pines:0, ridge:0, town:0, base:env.indoor?0:clamp(env.base||0), rasp:0
  };
  // What you slide on, by what it is made of. Slow is quiet and dull, fast is loud and bright.
  if(rail||wall){const r=rail?railSound(p.rail):{kind:1+STUFF.indexOf('wall'),rate:1};out.rubKind=r.kind;out.rubRate=r.rate*(.86+.24*clamp(v/16,0,1.3));out.rub=clamp(v/11,0,1.25)**.8*(1+.35*Math.abs(p.press||0))*under;out.rubHz=1400+v*900;}
  // The air of the place: wind in the firs, open ground up high, or streets not far off.
  if(!env.indoor){const calm=(1+.5*clamp(env.storm||0,0,2))*(env.den?.25:1), w=clamp(env.woods??.7);if(env.town)out.town=.8*calm;out.pines=(env.town?.15:w)*calm;out.ridge=(env.town?.25:1-.75*w)*calm;}
  if(env.heli?.inside)out.wind*=.6;
  // The dry, scratchy side of skiing: steel edges chattering on cold snow. Without it a turn is a smooth hiss, like a wave.
  out.rasp=(out.carve*.6+out.scrape*.5+out.glide*.45)*(1-.85*soft)*(1-.8*wet);out.raspRate=(p.board?.72:.9)+.3*go;
  out.heat=clamp(env.crowd?.heat||0);
  // Lifts near you (liftsound.js), and the ride up on one: the wind on the chair, the quiet inside a cabin, the snow under you as you glide off.
  const l=env.lifts, up=env.seat, in_=up?.inside?1:0;
  out.cable=l?clamp(l.cable)*(in_?.5:1):0;out.cablePan=l?.pan||0;out.cableRate=(l?.speed||5)/5;out.cableHz=in_?520:2600;
  out.wheels=l?clamp(l.wheels)*(in_?.6:1):0;out.wheelsPan=l?.wheelsPan||0;out.motor=l?clamp(l.motor)*(in_?.6:1):0;
  if(up){out.wind+=in_?.05:.2;out.windHz=in_?230:360;out.air*=in_?.4:1;out.glide+=.2*up.slide;}
  // The lift beside a made course has no moving chairs to listen to, so its cable and wheels are worked out from how near a tower is.
  if(env.lift&&!l){const n=clamp(env.lift.near);out.cable=.4*Math.sqrt(n);out.wheels=.45*n;out.cablePan=out.wheelsPan=clamp(env.lift.pan,-1,1);}
  // A snowmobile: yours, or else the nearest one of a friend. Under its noise you hear little of the wind.
  {const own=p.sled>0, o=own?sledSound(p):env.sled?.p?sledSound(env.sled.p):null, near=own?1:clamp(env.sled?.near||0);out.sled=o?o.gain*near:0;out.sledRate=o?.rate||1;out.sledHz=(o?.hz||800)*(own?1:.25+.75*near);out.sledPan=own?0:clamp(env.sled?.pan||0,-1,1);out.sledTrack=o?o.track*near:0;out.sledTrackRate=o?.trackRate||1;if(own){out.wind*=.6;out.rush*=.6;}}
  for(const k of ['lift','gun','other','party','fire','heli','crowd']){const o=env[k];out[k]=o?clamp(o.near):0;out[k+'Pan']=o?clamp(o.pan,-1,1):0;}
  return out;
}

/* The moments of a ride up: the bar swinging up before you get off, and a cabin's doors. */
export function liftEvents(was,seat){
  if(!was||!seat)return [];const out=[];
  if(was.bar<.5&&seat.bar>=.5)out.push(['bar',1]);
  if(seat.cabin&&!was.open&&seat.open)out.push(['door',1]);
  return out;
}

// How many times each part of each boot has come down so far: left heel, left toe, right heel, right toe.
const landed=p=>{const f=feet.falls?.(p);if(!f)return null;return [0,Math.PI].flatMap(o=>[f.heel,f.toe].map(a=>Math.floor(((p.stride||0)+o-a)/(2*Math.PI))));};
/* The moments between two pictures: [name, how hard, more]. `was` is what `keep` saved from the last one. `more` goes in with the snow when it is played. */
export const keep=p=>({surface:p.surface,rail:p.rail||null,wall:(p.wallHold||0)>.5,down:p.down||0,box:!!(p.rail?.box||p.rail?.log),foot:!!p.foot,falls:p.foot?landed(p):null,fix:p.fix?.what||'',fly:p.fly||0,hop:p.hop||0,pin:p.pinL??-9,thuds:Math.round(p.thuds||0),flings:p.flings||0,smashed:p.stats?.smashed||0,splats:p.splats||0});
export function events(was,p){
  if(!was)return [];
  const now=keep(p), out=[], slid=s=>s==='rail'||s==='box';
  // In a real fall every part that hits the snow is heard when it hits.
  if(now.thuds>(was.thuds||0)&&p.tumble>0)out.push(['slam',clamp(.25+.75*(p.thud||0))]);
  if((p.down||0)>was.down+.3&&!(p.tumble>0&&p.thuds!==undefined)||p.hop>0&&was.hop>0&&was.hop<.64&&p.hop>=.64)out.push(['fall',clamp(p.v/12,.4,1)]);
  if(was.surface==='air'&&now.surface==='snow'&&p.airTime>.1)out.push(['land',clamp((p.impact||0)*clamp(p.airTime/.5,.3,1),.08,1)]);
  const on=f=>f?{rail:railSound(f)}:{};
  if(slid(now.surface)&&(!slid(was.surface)||p.rail&&was.rail&&was.rail!==p.rail))out.push([now.box?'box':'rail',clamp(((p.load||1)-1)*.6+.4,.35,1),on(p.rail)]);
  if(now.wall&&!was.wall)out.push(['wall',clamp(.35+.5*(p.impact||0)*(was.surface==='air'?1:.4),.3,1)]);
  if(slid(was.surface)&&!slid(now.surface)){
    const kick=now.surface==='air'&&p.popped?clamp((p.vy||0)/5)*.42:0;
    out.push([was.box?'boxOff':'railOff',clamp(.27+p.v/55+kick),on(was.rail)]);
  }else if(now.surface==='air'&&was.surface!=='air'&&p.airTime<.2){
    if(p.popped)out.push(['pop',clamp((p.vy||0)/5,.35,1)]);
  }
  if(now.flings>(was.flings||0))out.push(['fling',1]);
  if(now.smashed>(was.smashed||0))out.push(['smash',1]);
  if(now.splats>(was.splats||0))out.push(['ball',clamp(p.splatK||.5,.1,1)]);
  /* Boots: a stroll is quiet, a run is loud and comes down nearly flat, and nothing is heard of a foot in the air. */
  if(now.falls&&was.falls&&!(p.sled>0)&&p.v>.12&&!(p.fly>0)&&!(p.prone>.5))now.falls.forEach((n,i)=>{if(n!==was.falls[i]+1)return;const toe=i%2, k=clamp(.2+.17*p.v,.2,1);out.push([toe?'toe':'heel',k*(toe?.78:1),{left:i<2}]);});
  if(now.foot&&was.foot&&was.fly>0&&!(p.fly>0))for(const left of [true,false])out.push(['heel',left?.95:.8,{left}]);
  if(!now.foot&&now.surface==='snow'&&now.pin>was.pin+.3)out.push(['pole',.45]); // the poles bite
  if(was.fix&&!now.fix)out.push(['click',.7]);
  return out;
}

/* ---------- the audio graph ---------- */
const seeded=n=>()=>(n=(n*16807)%2147483647)/2147483647;
// A loop of samples, faded into its own start so the join can't be heard, and set to one loudness.
function loop(ctx,seconds,fill){return bufferOf(ctx,knit(ctx.sampleRate,seconds,fill));}
const bufferOf=(ctx,a,rate=ctx.sampleRate)=>{const b=ctx.createBuffer(1,a.length,rate);b.getChannelData(0).set(a);return b;};
function knit(rate,seconds,fill){
  const n=Math.round(seconds*rate), fade=Math.round(.12*rate), raw=new Float32Array(n+fade);fill(raw,rate);
  for(let i=0;i<fade;i++){const u=i/fade;raw[i]=raw[i]*Math.sqrt(u)+raw[n+i]*Math.sqrt(1-u);}
  let sum=0;for(let i=0;i<n;i++)sum+=raw[i]*raw[i];
  const k=.25/Math.sqrt(sum/n||1), to=new Float32Array(n);
  for(let i=0;i<n;i++)to[i]=clamp(raw[i]*k,-1,1);
  return to;
}
const white=R=>a=>{for(let i=0;i<a.length;i++)a[i]=R()*2-1;};
const pink=R=>a=>{let b0=0,b1=0,b2=0;for(let i=0;i<a.length;i++){const w=R()*2-1;b0=.99765*b0+w*.099046;b1=.963*b1+w*.2965164;b2=.57*b2+w*1.0526913;a[i]=b0+b1+b2+w*.1848;}};
// Snow crystals breaking: thousands of tiny ticks, none alike.
const crackle=R=>(a,rate)=>{for(let k=0;k<a.length/rate*900;k++){const at=R()*a.length|0, size=R()**4*(R()<.5?-1:1), len=rate*(.0004+.0022*R());for(let i=0;i<len*4&&at+i<a.length;i++)a[at+i]+=size*(R()*2-1)*Math.exp(-i/len);}};
// Wet snow: heavy, dull slaps. No falling notes in them, because those are bubbles.
const splats=R=>(a,rate)=>{
  for(let k=0;k<a.length/rate*70;k++){
    const at=R()*a.length|0, size=.25+R()**2, len=rate*(.008+.03*R());let low=0;
    for(let i=0;i<len*4&&at+i<a.length;i++){const e=Math.exp(-i/len)*Math.min(1,i/40);low+=((R()*2-1)-low)*.32;a[at+i]+=size*e*low;}
  }
};

// A helicopter: three blades beating the air nearly twenty times a second, each beat a low thump with a rush of air behind it, and a turbine over the top.
const rotor=R=>(a,rate)=>{
  const beat=rate/19.7;let low=0, mid=0;
  for(let i=0;i<a.length;i++){const u=i%beat/beat, w=R()*2-1, hit=Math.exp(-u*7)*Math.min(1,u*30), t=i/rate;low+=(w-low)*.05;mid+=(w-mid)*.35;
    a[i]=hit*(1.5*Math.sin(6.2832*62*u*beat/rate)+3*low+.5*mid)+.35*low+.06*mid+.022*Math.sin(6.2832*1180*t)+.012*Math.sin(6.2832*1771*t);}
};

/* People at a contest, in two loops: talk and clapping all the time, then shouts and cowbells on top when somebody lands something. The ends run on
   into the start, so the join can't be heard. */
const ring=(rate,secs)=>{const out=new Float32Array(Math.round(rate*secs));return [out,(at,len,f)=>{const a=Math.round(at*rate), m=Math.round(len*rate);for(let i=0;i<m;i++)out[(a+i)%out.length]+=f(i/rate,i/m);}];};
export function murmur(rate,secs){
  const R=seeded(2024), [out,put]=ring(rate,secs);
  for(let n=0;n<secs*16;n++){const hz=110+R()*150, form=450+R()*900, up=.8+R()*.5;let x=0,y=0,ph=0;const v=.05+R()*.05;put(R()*secs,.12+R()*.3,(t,u)=>{ph+=hz*(1+(up-1)*u)/rate;const s=2*(ph%1)-1, w=6.2832*form/rate;x+=w*(s-x-y*.35);y+=w*x;return v*y*Math.sin(Math.PI*u);});}
  for(let n=0;n<secs*16;n++){const v=.05+R()**3*.24, f=700+R()*1500;let l=0;put(R()*secs,.035,t=>{const w=R()*2-1;l+=(w-l)*f/rate*3;return v*(w-l*.5)*Math.exp(-t*(120+f*.05));});}
  return out;
}
export function whoops(rate,secs){
  const R=seeded(88), [out,put]=ring(rate,secs);
  for(let n=0;n<secs*7;n++){const lo=280+R()*320, hi=lo*(1.35+R()*.5), v=.05+R()*.07, rasp=R()*.5;let ph=0;put(R()*secs,.35+R()*.7,(t,u)=>{ph+=(lo+(hi-lo)*Math.sin(Math.PI*Math.min(1,u*1.15))**.7+6*Math.sin(t*34))/rate;const a=6.2832*ph;return v*Math.min(1,u*9)*(1-u)**.6*(Math.sin(a)+.45*Math.sin(2*a)+.2*Math.sin(3*a)+rasp*.3*(R()*2-1));});}
  for(let n=0;n<3;n++){const from=R()*secs, k=1+R()*.25, v=.05+R()*.04;for(let i=0;i<9;i++)put((from+i*.19+R()*.02)%secs,.22,t=>v*Math.exp(-t*19)*(Math.sign(Math.sin(6.2832*562*k*t))*.5+Math.sin(6.2832*845*k*t)+.4*Math.sin(6.2832*2240*k*t)*Math.exp(-t*40)));}
  return out;
}
/* A snowmobile's engine: two cylinders that fire in turn, 90 times a second here, never quite alike. Each bang rings in the pipe, and the track clatters
   under it. Played slower it idles, played faster it screams (sledSound below). */
const TWIN=90;
const twin=R=>(a,rate)=>{
  let ph=0, n=0, k=1, other=1, x=0, v=0, low=0;
  for(let i=0;i<a.length;i++){
    ph+=TWIN/rate*(1+.012*Math.sin(6.2832*2.7*i/rate));if(ph>=1){ph-=1;n++;other=n%2?1:.8;k=other*(.86+.28*R());}
    const bang=k*Math.exp(-ph*5.5)*Math.min(1,ph*26), w=R()*2-1;low+=(w-low)*.2;
    v+=(bang*(1+.5*w)-x*.055-v*.16);x+=v*.22; // the pipe
    a[i]=Math.tanh(1.5*x)+.5*bang*Math.sin(6.2832*ph*2)+.16*low*(.4+bang)+.07*Math.sin(6.2832*ph*5+w*.3)*k;
  }
};
/* What it plays at: the belt lets the engine run up at once with the throttle, and then the speed catches up with it. */
export function sledSound(p){
  const on=p.sled>=1?1:0, gas=clamp(p.sledGas||0), v=clamp(Math.abs(p.sledV||0)/30,0,1.2), air=p.sledAir>0?.25*gas:0, rev=clamp(.14*gas+.5*gas*Math.min(1,.45+v)+.36*v+air,0,1.15);
  return {gain:on*(.3+.42*gas+.2*v), rate:.62+2.05*rev, hz:420+2600*rev+2400*gas, track:on*(p.sledAir>0?.25:1)*clamp(v*1.5), trackRate:.6+1.3*v};
}
// A lift cable: a low, buzzing note from the strands going over the wheels, never quite steady. 106 a second at 5 metres a second. Slower lifts play it slower.
const strands=R=>(a,rate)=>{
  const f=5/STRAND, part=Array.from({length:9},(_,i)=>({h:i+1,k:1/(i+1)**.9*(.6+.7*R()),w:.13+.5*R(),o:R()*6.28}));let low=0;
  for(let i=0;i<a.length;i++){const t=i/rate;let x=0;for(const p of part)x+=p.k*(.7+.3*Math.sin(6.2832*p.w*t+p.o))*Math.sin(6.2832*f*p.h*t+.5*Math.sin(6.2832*.31*t)+p.o);low+=((R()*2-1)-low)*.12;a[i]=x+1.6*low;}
};
// The motor in a station: a steady low drone with a gear's whine over it.
const drone=R=>(a,rate)=>{let low=0;for(let i=0;i<a.length;i++){const t=i/rate;low+=((R()*2-1)-low)*.06;
  a[i]=Math.sin(6.2832*49*t)+.7*Math.sin(6.2832*98*t+.4)+.45*Math.sin(6.2832*147.4*t)+.2*Math.sin(6.2832*588*t+.6*Math.sin(6.2832*3.1*t))+.09*Math.sin(6.2832*882*t)+2.4*low;}};

/* The music at the stage by the lodge: sixteen seconds of house, made here like everything else, so nobody has to be paid for it. `beat` is village.js's BEAT. */
export function song(rate,beat=60/118){
  const R=seeded(118), n=Math.round(beat*32*rate), out=new Float32Array(n);
  const note=(at,len,f)=>{const a=Math.round(at*beat*rate), m=Math.round(len*rate);for(let i=0;i<m;i++)out[(a+i)%n]+=f(i/rate);}; // tails run on into the start, so the join can't be heard
  const hz=k=>55*2**(k/12), CHORDS=[[0,3,7,10],[-4,0,3,7],[3,7,10,14],[-2,2,5,9]], saw=(f,t)=>2*((f*t)%1)-1;
  for(let b=0;b<32;b++){
    const c=CHORDS[b>>3], drop=b>=28&&b<31; // the drum stops for a moment before it all comes round again
    if(!drop)note(b,.32,t=>.95*Math.sin(6.2832*(48*t+9*(1-Math.exp(-t*34))))*Math.exp(-t*9));
    if(b%2)note(b,.2,t=>.34*(R()*2-1)*Math.exp(-t*22));
    note(b+.5,.09,t=>.2*(R()*2-1)*Math.exp(-t*50));for(const q of [.25,.75])note(b+q,.04,t=>.08*(R()*2-1)*Math.exp(-t*90));
    for(const [q,k] of b%2?[[.5,0],[.75,12]]:[[.25,0],[.5,0],[.75,7]])note(b+q,.2,t=>.3*Math.tanh(2*Math.sin(6.2832*hz(c[0])*t))*Math.exp(-t*8)*Math.min(1,t*300));
    if(b%4===0||b%4===2)for(const [i,k] of c.entries())note(b+(b%4?.75:.0),.42,t=>.075*(saw(hz(k+24),t)+saw(hz(k+24)*1.006,t))*Math.exp(-t*6)*Math.min(1,t*200)*(i?1:.7));
    if(b>=16)note(b+(b%3?.5:.25),.3,t=>.1*Math.sin(6.2832*hz(c[(b*3)%4]+36)*t)*Math.exp(-t*7)*Math.min(1,t*300));
  }
  for(let i=0;i<n;i++)out[i]=Math.tanh(out[i]*.8);return out;
}

/* The long sounds take up to a sixth of a second each to work out, which stopped the game a moment after your first touch. So a worker, which is this same
   file, makes them on the side. A saved video, and a browser without such workers, makes them on the spot. */
const LONG={song:()=>song(22050),crowd:()=>murmur(22050,6.1),whoops:()=>whoops(22050,5.3),rotor:rate=>knit(rate,3.046,rotor(seeded(41))),twin:rate=>knit(rate,2.5,twin(seeded(59))),strands:rate=>knit(rate,5.2,strands(seeded(43))),drone:rate=>knit(rate,4.1,drone(seeded(47)))};
let helper, asks=0;const waiting=new Map();
function made(ctx,names,then){
  const here=()=>then(names.map(n=>LONG[n](ctx.sampleRate))), off=/Offline/.test(ctx.constructor?.name)||typeof ctx.startRendering==='function';
  if(off||typeof Worker==='undefined'||helper===null)return here();
  try{helper??=Object.assign(new Worker(new URL('./sound.js',import.meta.url),{type:'module',name:'sounds'}),{onmessage:({data:[id,list]})=>{const w=waiting.get(id);waiting.delete(id);w?.[0](list);},
    onerror(e){e.preventDefault?.();helper=null;const all=[...waiting.values()];waiting.clear();for(const w of all)w[1]();}});}catch{helper=null;return here();}
  waiting.set(++asks,[then,here]);helper.postMessage([asks,names,ctx.sampleRate]);
}
if(typeof WorkerGlobalScope!=='undefined'&&globalThis instanceof WorkerGlobalScope&&globalThis.name==='sounds')globalThis.onmessage=({data:[id,names,rate]})=>{const list=names.map(n=>LONG[n](rate));globalThis.postMessage([id,list],list.map(a=>a.buffer));};

export function makeDesk(ctx,out=ctx.destination){
  const R=seeded(4711), LOOPS={white:loop(ctx,3.1,white(R)),pink:loop(ctx,7.3,pink(R)),crackle:loop(ctx,4.7,crackle(R)),splats:loop(ctx,5.3,splats(R))};
  const node=(kind,o={})=>{const n=ctx['create'+kind]();for(const k in o)n[k] instanceof AudioParam?n[k].value=o[k]:n[k]=o[k];return n;};
  const chain=(...n)=>{n.reduce((a,b)=>(a.connect(b),b));return n.at(-1);};
  const filter=(type,frequency,Q=.7)=>node('BiquadFilter',{type,frequency,Q});
  // Rumble too low for a phone or earbuds is cut, to leave room for the rest. Slow motion darkens everything. The compressor keeps a hard landing at top speed from clipping.
  const bus=node('Gain'), dull=filter('lowpass',18000,.5), squash=node('DynamicsCompressor',{threshold:-14,knee:12,ratio:5,attack:.004,release:.18}), master=node('Gain',{gain:0});
  chain(bus,filter('highpass',45),dull,squash,master,out);
  const L={}, playing=[], foley=player(ctx,bus,R);
  function layer(name,sound,filters,{pan=0,rate=1}={}){
    const src=node('BufferSource',{buffer:LOOPS[sound],loop:true,playbackRate:rate}), gain=node('Gain',{gain:0}), side=ctx.createStereoPanner?node('StereoPanner',{pan}):null;
    chain(src,...filters,gain,...(side?[side]:[]),bus);src.start(0,R()*LOOPS[sound].duration);playing.push(src);
    return L[name]={src,f:filters[0],gain,side,rate};
  }
  layer('air','pink',[filter('lowpass',420)]);
  layer('hum','pink',[filter('lowpass',160,2)]);
  // Two winds, one in each ear, so it has width and the gusts wander.
  for(const [n,pan,rate] of [['windL',-.75,1],['windR',.75,.93]])layer(n,'pink',[filter('bandpass',400,.6),filter('lowpass',2600)],{pan,rate});
  for(const [n,pan,rate] of [['rushL',-.85,1],['rushR',.85,1.07]])layer(n,'white',[filter('bandpass',1500,1.6)],{pan,rate});
  layer('glide','white',[filter('bandpass',1500,.55),filter('lowpass',5200)]);
  layer('grit','crackle',[filter('highpass',900)]);
  layer('carve','white',[filter('bandpass',3000,.9),filter('highpass',900)]);
  layer('scrape','pink',[filter('bandpass',1100,.6)]);
  layer('plume','pink',[filter('lowpass',620)],{rate:.8});
  layer('slush','splats',[filter('lowpass',2400)]);
  layer('steel','white',[filter('bandpass',1240,9)]);layer('ring','white',[filter('bandpass',3150,16)]);
  layer('plastic','pink',[filter('bandpass',520,1.1)]);
  layer('gun','white',[filter('highpass',1800)]);
  layer('other','white',[filter('bandpass',1900,.6)]);
  // The song takes a moment to make, so it is made a few seconds in, not while the game starts.
  const tune=()=>{if(!L.party)made(ctx,['song'],([a])=>{LOOPS.song=bufferOf(ctx,a,22050);layer('party','song',[filter('lowpass',300)]);});};setTimeout(tune,4000);
  layer('fire','crackle',[filter('bandpass',1500,.5)],{rate:.55});layer('blaze','pink',[filter('lowpass',260)]);
  const asked=new Set(), once=(id,names,then)=>{if(asked.has(id))return;asked.add(id);made(ctx,names,list=>then(...list));};
  // Made for the first contest you are in.
  const fans=()=>once('fans',['crowd','whoops'],(a,b)=>{LOOPS.crowd=bufferOf(ctx,a,22050);LOOPS.whoops=bufferOf(ctx,b,22050);layer('crowd','crowd',[filter('lowpass',2400)]);layer('whoops','whoops',[filter('lowpass',3000)]);});
  // Made the first time a helicopter comes near.
  const chopper=()=>once('heli',['rotor'],a=>{LOOPS.rotor=bufferOf(ctx,a);layer('heli','rotor',[filter('lowpass',300)]);});
  // Made the first time a real lift comes near.
  // Somebody starts a snowmobile.
  const motor=()=>once('sled',['twin'],a=>{LOOPS.twin=bufferOf(ctx,a);layer('sled','twin',[filter('lowpass',900)]);layer('sledTrack','crackle',[filter('bandpass',620,.6)]);});
  const cable=()=>once('cable',['strands','drone'],(a,b)=>{LOOPS.strands=bufferOf(ctx,a);LOOPS.drone=bufferOf(ctx,b);layer('cable','strands',[filter('lowpass',2600)]);layer('wheels','pink',[filter('bandpass',330,1.1)]);layer('motor','drone',[filter('lowpass',1100)]);});
  // Old phones feel every change to the graph, so a layer that has hardly moved is left alone.
  const told=new Map(), to=(param,x,t,k=.05)=>{const old=told.get(param);if(old!==undefined&&Math.abs(old-x)<=Math.max(Math.abs(old)*.012,1e-4))return;told.set(param,x);param.setTargetAtTime(x,t,k);}, set=(n,g,t,o={})=>{const l=L[n];to(l.gain.gain,g,t,o.k);if(o.hz)to(l.f.frequency,Math.min(o.hz,ctx.sampleRate*.45),t,.06);if(o.rate)to(l.src.playbackRate,o.rate,t,.06);if(o.pan!==undefined&&l.side)to(l.side.pan,o.pan,t,.08);};

  // One short burst of noise, and one short falling tone. Every knock, crunch and clang is made of these.
  function puff(t,{sound='white',type='lowpass',hz=800,q=.7,gain=.5,rise=.003,fall=.12,rate=1,end}){
    const s=node('BufferSource',{buffer:LOOPS[sound],loop:true,playbackRate:rate}), f=filter(type,hz,q), g=node('Gain',{gain:0});
    chain(s,f,g,bus);if(end)f.frequency.exponentialRampToValueAtTime(end,t+rise+fall*2);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+rise);g.gain.setTargetAtTime(0,t+rise,fall/2.5);
    s.start(t,R()*LOOPS[sound].duration);s.stop(t+rise+fall*3);
  }
  function tone(t,{hz=90,end=hz,gain=.5,fall=.12,type='sine',pan=0}){
    const s=node('Oscillator',{type}), g=node('Gain',{gain:0});chain(s,g,...(pan&&ctx.createStereoPanner?[node('StereoPanner',{pan:clamp(pan,-1,1)})]:[]),bus);
    s.frequency.setValueAtTime(hz,t);s.frequency.exponentialRampToValueAtTime(end,t+fall*2);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(gain,t+.002);g.gain.setTargetAtTime(0,t+.002,fall/2.5);
    s.start(t);s.stop(t+fall*3);
  }
  const bars=(t,k,list)=>list.forEach(([hz,g,fall])=>tone(t,{hz,gain:g*k,fall}));
  // Struck or left: what it is made of, in the file. False when there is no file yet.
  const struck=(t,k,s,soft=1,rate=1)=>{const o=s?.rail||{kind:1,rate:1};return foley.one('hit_'+STUFF[o.kind-1],t,{gain:(.35+1.25*k)*soft,rate:o.rate*rate*(.97+.06*R()),hz:2200+9000*k});};
  function boot(part,t,k,s){
    const on=stepOn(s), hard=!!s.floor, rate=(.92+.16*R())*(s.left?1:1.025), gain=(.3+k)*(.82+.36*R())*(hard?.8:on==='powder'?.75:.9)*(s.sole?1:.8);
    if(foley.one(part+'_'+on,t,{gain,rate,hz:s.sole?3200+8000*k:hard?1300:2400,pan:s.left?-.1:.1}))return;
    const q=part==='toe'?.6:1;if(hard){tone(t,{hz:on==='wood'?105:160,end:70,gain:.5*k*q,fall:.05});puff(t,{sound:'pink',hz:1400,gain:.8*k*q,fall:.04});}
    else puff(t,{sound:'pink',type:'bandpass',hz:420+120*R(),q:.7,gain:1.6*k*q,rise:.02,fall:.12});
  }
  const HIT={
    // A snowmobile: the starter turns it over and it catches. Switched off, it coughs once and is still.
    sledStart(t,k){for(let i=0;i<4;i++)puff(t+i*.075,{sound:'pink',type:'bandpass',hz:330+40*i,q:2,gain:.7*k,rise:.01,fall:.05});for(const [d,g] of [[.34,.7],[.43,1],[.5,.8],[.56,.7]]){tone(t+d,{hz:96,end:52,gain:.6*k*g,fall:.05,type:'triangle'});puff(t+d,{sound:'pink',hz:900,gain:.9*k*g,fall:.05});}},
    // A whistle through the fingers: up, and up again. And the beep of one that goes backwards.
    whistle(t,k){for(const [d,a,b,f] of [[0,1750,2500,.13],[.2,1900,3100,.22]]){tone(t+d,{hz:a,end:b,gain:.3*k,fall:f});puff(t+d,{hz:b,gain:.1*k,fall:f});}},
    sledBack(t,k){tone(t,{hz:1180,end:1180,gain:.1*k,fall:.14});},
    sledStop(t,k){for(const [d,g] of [[0,.9],[.1,.6],[.24,.35]]){tone(t+d,{hz:70-60*d,end:38,gain:.5*k*g,fall:.06,type:'triangle'});puff(t+d,{sound:'pink',hz:600,gain:.6*k*g,fall:.06});}},
    pop(t,k){tone(t,{hz:170,end:80,gain:.32*k,fall:.06});puff(t,{hz:2600,gain:.42*k,fall:.09,end:700});},
    land(t,k,s){
      tone(t,{hz:lerp(95,70,k),end:38,gain:.95*k,fall:.09+.1*k});
      puff(t,{sound:'pink',hz:lerp(900,420,s.soft),gain:1.5*k,fall:.12+.12*k,end:160});
      puff(t+.01,{hz:lerp(4200,1500,Math.max(s.soft,s.wet)),gain:.42*k*(1+.5*s.hard),fall:.16+.2*k,end:900});
      if(s.wet>.3)puff(t+.02,{sound:'splats',hz:1700,gain:1.6*k*s.wet,fall:.3});
      if(k>.45)bars(t,.05*k,[[1480,1,.05],[2230,.7,.04]]); // bindings rattle
    },
    fall(t,k,s){for(let i=0;i<5;i++){const at=t+i*(.1+.05*R()),g=k*.8**i;tone(at,{hz:80,end:45,gain:.55*g,fall:.1});puff(at,{sound:'pink',hz:900*(1-.4*s.soft),gain:1.1*g,fall:.2,end:260});}for(let i=0;i<4;i++)if(!foley.one('heel_powder',t+i*.13,{gain:.9*k*.8**i,rate:.7+.1*R()})){puff(t,{sound:'pink',type:'bandpass',hz:700,gain:.7*k,fall:.8});break;}},
    // A body on snow: a deep, short thump you feel, the crunch of the snow giving way under it, and loose snow falling back.
    slam(t,k,s){
      tone(t,{hz:lerp(78,58,k),end:34,gain:1.15*k,fall:.1+.09*k});
      puff(t,{sound:'pink',hz:lerp(620,300,s.soft),gain:1.7*k,rise:.004,fall:.1+.1*k,end:130});
      puff(t+.012,{sound:'crackle',type:'bandpass',hz:lerp(1500,800,s.soft),q:.5,gain:1.2*k*(1-.4*s.soft),fall:.16+.16*k});
      if(k>.5)puff(t+.07,{hz:lerp(3000,1300,s.soft),gain:.2*k,rise:.05,fall:.4,end:700});
    },
    rail(t,k,s){if(struck(t,k,s))return;bars(t,k*.2,[[416,1,.22],[1127,.8,.3],[2183,.55,.22],[3541,.3,.14]]);puff(t,{hz:3800,gain:.5*k,fall:.05});tone(t,{hz:140,end:80,gain:.4*k,fall:.06});},
    box(t,k,s){if(struck(t,k,s))return;tone(t,{hz:150,end:88,gain:.75*k,fall:.11});puff(t,{sound:'pink',type:'bandpass',hz:620,q:1.4,gain:1.3*k,fall:.09});},
    railOff(t,k,s){if(struck(t,k*.55,s,.6,1.06))return;puff(t,{type:"bandpass",hz:3200,q:1.1,gain:.68*k,fall:.047,end:950});tone(t,{hz:210,end:95,gain:.34*k,fall:.055});bars(t,k*.13,[[416,1,.4],[1127,.7,.45],[2183,.4,.3]]);},
    boxOff(t,k,s){if(struck(t,k*.55,s,.6,1.06))return;tone(t,{hz:130,end:95,gain:.4*k,fall:.07});},
    wall(t,k){if(!struck(t,k,{rail:{kind:1+STUFF.indexOf('wall'),rate:1}}))this.box(t,k);},
    /* One boot coming down, heel first and then the toe. Ski boots are stiff: on a floor the toe is a second knock, and the cuff creaks as you roll over it.
       Snowboard boots are soft, so everything about them is duller. No two are played at quite the same pitch or strength. */
    heel(t,k,s){boot('heel',t,k,s||{});},
    toe(t,k,s){boot('toe',t,k,s||{});if(s?.sole&&R()<.5)foley.one('boot_flex',t+.01+.04*R(),{gain:(.1+.12*R())*(.4+k),rate:.88+.24*R(),pan:s.left?-.1:.1});},
    pole(t,k,s){if(!foley.one('toe_'+stepOn({...s,floor:''}),t,{gain:.5*k,rate:1.45+.1*R(),hz:3500}))puff(t,{sound:'pink',hz:900,gain:.9*k,fall:.05});},
    // Thrown into the air by a bumper, a vent or a cannon: a springy note going up, and the rush of air.
    fling(t,k){tone(t,{hz:150,end:520,gain:.30*k,fall:.34,type:'triangle'});tone(t,{hz:70,end:46,gain:.5*k,fall:.16});puff(t,{type:'bandpass',hz:900,gain:.4*k,fall:.4});},
    // A shovel: the blade bites in with a crunch, and then the snow lands on the pile and is patted down.
    bite(t,k){puff(t,{sound:'crackle',type:'bandpass',hz:1900,q:.6,gain:1.1*k,rise:.03,fall:.13});puff(t+.02,{type:'bandpass',hz:3300,q:1.3,gain:.2*k,rise:.05,fall:.09,end:2100});bars(t+.01,.02*k,[[1240,1,.06],[2690,.6,.05]]);},
    scoop(t,k){puff(t,{sound:'pink',hz:900,gain:1.1*k,rise:.03,fall:.16,end:260});puff(t+.05,{sound:'crackle',type:'bandpass',hz:1300,q:.5,gain:.7*k,rise:.02,fall:.2});tone(t,{hz:120,end:62,gain:.28*k,fall:.06});},
    ball(t,k){tone(t,{hz:150,end:60,gain:.4*k,fall:.05});puff(t,{sound:'pink',hz:1500,gain:1.3*k,rise:.003,fall:.09,end:300});puff(t+.03,{sound:'splats',hz:2200,gain:.8*k,fall:.16});}, // a snowball lands
    smash(t,k){for(const [d,g] of [[0,1],[.05,.7],[.12,.5],[.21,.3]]){bars(t+d,.12*k*g,[[3120+d*2600,1,.06],[4730-d*3000,.7,.05]]);puff(t+d,{type:'highpass',hz:3200,gain:.4*k*g,fall:.07});}},
    // A chair's steel grip over one wheel with a rubber tyre: a dull knock with a little ring.
    knock(t,k){tone(t,{hz:205+R()*30,end:120,gain:.5*k,fall:.035});puff(t,{sound:'pink',type:'bandpass',hz:820+R()*260,q:1.2,gain:.9*k,fall:.035});bars(t,.05*k,[[690,1,.05],[1610,.6,.03]]);},
    // The safety bar hits its stop.
    bar(t,k){puff(t-0,{type:'bandpass',hz:1900,q:2,gain:.12*k,rise:.12,fall:.05});for(const [d,g] of [[.16,1],[.25,.35]]){tone(t+d,{hz:150,end:85,gain:.5*k*g,fall:.06});bars(t+d,.13*k*g,[[372,1,.2],[905,.8,.16],[1730,.45,.1]]);}},
    // Cabin doors slide open: air, a rumble along the rail, a soft stop.
    door(t,k){puff(t,{type:'highpass',hz:2400,gain:.16*k,rise:.05,fall:.3});puff(t+.05,{sound:'pink',type:'bandpass',hz:380,gain:.8*k,rise:.2,fall:.4});tone(t+.75,{hz:115,end:62,gain:.6*k,fall:.08});puff(t+.75,{sound:'pink',hz:700,gain:.7*k,fall:.08});},
    click(t,k){for(const [d,g] of [[0,.7],[.07,1]]){bars(t+d,.16*k*g,[[1720,1,.03],[2960,.8,.025]]);puff(t+d,{type:'highpass',hz:1800,gain:.35*k*g,fall:.025});}},
    ...makeChimes({tone,puff,R})
  };
  let gust=0, aim=0, shift=0, due=0, rub=null, next=1, chair=2;const airs={}, spots={};
  // The rail under you. Each one starts its own sound, so going from one to the next changes it.
  function slide(m,t,slow){
    if(rub&&rub.kind!==m.rubKind){rub.stop(t);rub=null;}
    if(!rub&&m.rubKind){rub=foley.loop('rub_'+STUFF[m.rubKind-1],t,{rate:m.rubRate*slow});if(rub)rub.kind=m.rubKind;}
    if(rub){rub.gain.gain.setTargetAtTime(m.rub*.62,t,.015);rub.src.playbackRate.setTargetAtTime(m.rubRate*slow,t,.05);rub.f.frequency.setTargetAtTime(m.rubHz*slow,t,.05);}
  }
  // The air, one copy in each ear so that it is wide.
  function around(name,g,t){
    if(!airs[name]){if(g<.02||!ready())return;const a=foley.loop('air_'+name,t,{from:.1,pan:-.8}), b=foley.loop('air_'+name,t,{from:.57,rate:.96,pan:.8});if(!a)return;airs[name]=[a,b];playing.push(a.src,b.src);}
    airs[name].forEach((a,i)=>to(a.gain.gain,g*(i?.95:1),t,.5));
  }
  // A loop that is somewhere: a fire, somebody skiing past, your own edges. `me` tells two of the same apart.
  function placed(me,name,g,t,{pan=0,rate=1,hz=16000,k=.08}={}){
    let a=spots[me];if(!a){if(g<.01||!ready())return;a=spots[me]=foley.loop(name,t,{pan});if(!a)return;playing.push(a.src);}
    to(a.gain.gain,g,t,k);to(a.src.playbackRate,rate,t,.06);to(a.f.frequency,hz,t,.06);if(a.side)to(a.side.pan,pan,t,.08);
  }
  /* The bottom of a ski hill, one small thing at a time: ski boots walking by, skis knocked together, buckles, a binding shutting, somebody stopping.
     Snow swallows sound, so all of it is dull and close, with quiet in between. */
  function life(near,t){
    const far=R(), g=near**.7*(.34-.2*far), hz=3600-2300*far, pan=R()*1.8-.9, what=R();
    if(what<.42){const n=4+Math.floor(R()*5), beat=.52+.12*R(), way=(R()<.5?-1:1)*.5/n;for(let i=0;i<n;i++)for(const [part,d,q] of [['heel_',0,1],['toe_',.13,.75]])foley.one(part+'groomed',t+i*beat*(.97+.06*R())+d,{gain:g*q*(1-.5*Math.abs(2*i/n-1)),hz:hz*.7,rate:.93+.1*R(),pan:clamp(pan+way*i,-1,1)});return n*beat*.6;}
    foley.one('life_'+(what<.6?'clack':what<.76?'buckle':what<.88?'bind':'stop'),t,{gain:g*(what<.88?.8:.6),hz,rate:.93+.14*R(),pan});return 0;
  }
  return {
    /* Bring every layer to where `m` says it should be. `rate` is how fast time runs: 1, or less in slow motion. */
    set(m,t,dt,rate=1){
      // Wind never blows evenly. A new strength every second or so, eased into, and a side it leans to.
      if((due-=dt)<0){due=.5+R()*1.7;aim=R()*2-1;shift=R()*2-1;}
      gust+=(aim-gust)*(1-Math.exp(-dt*1.6));const slow=rate<1?Math.sqrt(Math.max(.1,rate)):1, w=1+.12*gust; // small, because wind that swells and dies as one sounds like surf
      const have=!!ready();set('air',m.air*(1+.12*gust)*(have&&!m.hum?.3:1),t,{hz:360+60*gust,k:.3});around('pines',m.pines*.13,t);around('ridge',m.ridge*.15,t);around('town',m.town*.2,t);slide(m,t,slow);if(have)m={...m,steel:0,plastic:0};set('hum',m.hum,t,{k:.3});
      set('windL',m.wind*w*(1+.12*shift),t,{hz:m.windHz*(1+.14*gust)*slow});set('windR',m.wind*w*(1-.12*shift),t,{hz:m.windHz*1.09*(1+.14*gust)*slow});
      set('rushL',m.rush*w*(1+.3*shift),t,{hz:m.rushHz*slow});set('rushR',m.rush*w*(1-.3*shift),t,{hz:m.rushHz*1.12*slow});
      set('glide',m.glide,t,{hz:m.glideHz*slow,k:.03});set('grit',m.grit,t,{rate:m.gritRate*slow,k:.03});
      if(have&&m.base>.05&&rate>.6&&(next-=dt)<0)next=.5+2.4*R()+life(m.base,t+.02);
      if(have)placed('me','air_skis',m.rasp*.95,t,{rate:m.raspRate*slow,hz:(3600+m.carveHz)*slow,k:.03});
      set('carve',m.carve*(have?.6:1),t,{hz:m.carveHz*slow,k:.04});set('scrape',m.scrape,t,{hz:m.scrapeHz*slow,k:.03});
      set('plume',m.plume,t);set('slush',m.slush,t,{rate:m.slushRate*slow,k:.03});
      set('steel',m.steel,t,{hz:1240*m.railRate*slow,k:.015});set('ring',m.steel*.7,t,{hz:3150*m.railRate*slow,k:.015});set('plastic',m.plastic,t,{hz:520*m.railRate*slow,k:.015});
      if(!L.cable&&(m.cable>.01||m.motor>.01))cable();
      if(L.cable){set('cable',m.cable*.22,t,{hz:m.cableHz*slow,rate:m.cableRate*slow,pan:m.cablePan,k:.12});set('wheels',m.wheels*.55,t,{hz:(230+20*m.cableRate*5)*slow,pan:m.wheelsPan,k:.12});set('motor',m.motor*.42,t,{pan:m.cablePan,k:.2});}
      set('gun',m.gun*.3,t,{pan:m.gunPan,k:.1});if(have)placed('other','air_skis',m.other*.75,t,{pan:m.otherPan,rate:.95*slow,hz:(1500+7000*m.other)*slow});set('other',have?0:m.other*.35,t,{pan:m.otherPan,k:.08});
      if(m.lift>.12&&(chair-=dt)<0){chair=6.5;for(let i=0;i<8;i++)HIT.knock(t+.02+i*.11,m.lift*.4);} // a chair's grip going over the wheels of the tower
      // From far off you only hear the bass of the music. The rest comes in as you get close.
      if(L.party)set('party',m.party**.8*.8,t,{hz:(160+9000*m.party**1.4)*slow,pan:m.partyPan,k:.2});if(m.crowd>.01&&!L.crowd)fans();if(L.crowd){set('crowd',m.crowd*(.16+.5*m.heat),t,{hz:(900+3600*m.crowd)*slow,pan:m.crowdPan,k:.15});set('whoops',m.crowd*Math.max(0,m.heat-.2)*.85,t,{hz:(1100+4200*m.crowd)*slow,pan:m.crowdPan,k:.12});}if(m.sled>.01&&!L.sled)motor();if(L.sled){set('sled',m.sled*.62,t,{hz:m.sledHz*slow,rate:m.sledRate*slow,pan:m.sledPan,k:.05});set('sledTrack',m.sledTrack*.5,t,{rate:m.sledTrackRate*slow,pan:m.sledPan,k:.06});}if(m.heli>.01&&!L.heli)chopper();if(L.heli)set('heli',m.heli**.9*1.5,t,{hz:(260+5200*m.heli**1.5)*slow,pan:m.heliPan,k:.12});if(have)placed('fire','air_fire',m.fire*.9,t,{pan:m.firePan,hz:3000+13000*m.fire,k:.15});set('fire',have?0:m.fire*.5,t,{pan:m.firePan,k:.15});set('blaze',have?0:m.fire*.45,t,{pan:m.firePan,k:.15});
      to(dull.frequency,rate<1?Math.max(1400,18000*rate**1.6):18000,t,.08);
    },
    hit(name,k,snow,t){HIT[name]?.(t,k,snow);},
    level(x,t,k=.08){master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(x,t,k);},
    stop(){playing.forEach(s=>s.stop());}
  };
}

/* The live one. `hear` is called once a picture while you ride. When the pictures stop, for a pause, a menu or another tab,
   the sound fades and the phone's audio is given back. Browsers only allow sound after a tap or a key, which is `wake`. */
export function makeSound({volume='mid',snow='auto'}={}){
  const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext, session=globalThis.navigator?.audioSession;
  let ctx=null, desk=null, was=null, sat=null, timer=0, last=0, up=false, tried=0, under=1; // `under`: how much of the ride is left beneath music
  // "ambient" plays along with music from other apps. It is only claimed while you ride, so clips you watch are not changed.
  const claim=on=>{const to=on?'ambient':'auto';if(session&&session.type!==to)try{session.type=to;}catch{}};
  function rest(now=false){
    clearTimeout(timer);timer=0;was=null;if(!ctx)return;
    if(up)desk.level(0,ctx.currentTime,now?.005:.05);up=false;
    timer=setTimeout(()=>{timer=0;if(!up)ctx.suspend().then(()=>{if(!up)claim(false);},()=>{});},now?30:260);
  }
  function wake(){
    if(!Ctx||!LOUD[volume])return;
    if(!ctx){claim(true);try{ctx=new Ctx({latencyHint:'interactive'});desk=makeDesk(ctx);setTimeout(()=>load(ctx),600);}catch(e){console.warn(e);ctx=desk=null;return;}}
    if(ctx.state!=='running')resume();
    if(!up){clearTimeout(timer);timer=setTimeout(rest,1500);} // a tap in a menu: nothing to hear, so let go again
  }
  function resume(){tried=performance.now();claim(true);ctx.resume().catch(()=>{});}
  return {
    wake, rest, get on(){return !!LOUD[volume];}, get state(){return ctx?ctx.state:'none';},
    set(o){if(o.volume in LOUD)volume=o.volume;if(KINDS.includes(o.snow))snow=o.snow;if(!LOUD[volume])rest();else if(up)desk.level(LOUD[volume]*under,ctx.currentTime);},
    under(v){if(v===under)return;under=v;if(up)desk.level(LOUD[volume]*under,ctx.currentTime);},
    hear(p,env){
      if(!ctx||!LOUD[volume])return;
      clearTimeout(timer);timer=setTimeout(rest,320);
      if(ctx.state!=='running'){up=false;was=null;if(performance.now()-tried>700)resume();return;} // a phone call or an alarm can stop it
      const t=ctx.currentTime, e={...env,snow};
      if(!up){up=true;last=t;desk.level(LOUD[volume]*under,t,.12);}
      desk.set(mix(p,e),t,clamp(t-last,0,.1),env.rate);last=t;
      if(env.cut)was=null;
      if(e.lifts)for(let i=0;i<e.lifts.knocks;i++)desk.hit('knock',Math.min(1,e.lifts.wheels*1.2)*(e.seat?.inside?.6:1),null,t+.005+i*e.lifts.every);
      for(const [name,k] of liftEvents(sat,e.seat))desk.hit(name,k,null,t+.005);
      sat=e.seat?{...e.seat}:null;
      for(const [name,k,more] of events(was,p))desk.hit(name,k,{...snowUnder(p,e),...more},t+.005);
      if(e.cheers)for(const [name,k,x] of e.cheers)desk.hit(name,k,x,t+.005); // finds.js
      was=keep(p);
    }
  };
}

/* The sound of a saved video. Each picture tells `hear` what there is to hear at `t` seconds, and `make` turns all of it into
   one recording at the end, with `more(ctx, out)` laid over it. `talk` lists when somebody speaks, as [from, to] in seconds. The slope fades at `over`, before a closing card. */
export function makeFilmSound(snow='auto'){
  const steps=[], hits=[];let was=null, last=-1;
  return {
    hear(p,env,t){
      const e={...env,snow};
      if(env.cut)was=null;
      for(const [name,k,under] of events(was,p))hits.push([t,name,k,{...snowUnder(p,e),...under}]);
      was=keep(p);
      if(t-last>.03||t<last||env.cut){steps.push([t,mix(p,e),env.rate]);last=t;}
    },
    async make(seconds,more,talk=[],over=seconds,under=1){
      const Off=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext, ctx=new Off(2,Math.ceil(seconds*48000),48000);
      await load(ctx); // or a video made before the first ride has the plain sounds
      const desk=makeDesk(ctx);
      const loud=LOUD.mid*under;desk.level(loud,0,.02);
      // The slope steps back while somebody talks, so the words come through the snow.
      talk.forEach(([from,to],i)=>{desk.level(loud*.32,Math.max(.03,from-.12),.05);if(!(talk[i+1]?.[0]-to<.5))desk.level(loud,to+.05,.12);});
      desk.level(0,Math.max(0,over-.12),.04);
      let before=0;for(const [t,m,rate] of steps){desk.set(m,t,clamp(t-before,0,.1),rate);before=t;}
      for(const [t,name,k,s] of hits)desk.hit(name,k,s,t+.005);
      more?.(ctx,ctx.destination);const b=await ctx.startRendering();
      // Ride, voice and music together can be too much for a file. Then all of it comes down a little.
      let top=0;for(let c=0;c<b.numberOfChannels;c++)for(const v of b.getChannelData(c))if(v>top)top=v;else if(-v>top)top=-v;
      if(top>.97)for(let c=0;c<b.numberOfChannels;c++){const d=b.getChannelData(c);for(let i=0;i<d.length;i++)d[i]*=.97/top;}
      return b;
    }
  };
}
