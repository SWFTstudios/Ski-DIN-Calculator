/* How richly to draw. Seven steps, from a plain picture any old phone can keep up with to the full one for a strong computer.
   `guess` picks the first step from what the browser says about the device. After that only the measured frame rate counts, so a hot laptop,
   a TV with four times the pixels or a screen shared over the air all end up on a step that runs smoothly. */
export const STEPS=[
  // Pixels cost the most: on an M3 MacBook, High at 1.8 million takes no longer than the plain picture did at 2.4 million. So each step has a budget.
  // sharp: most pixels per point of the screen. most: most pixels in all. shade: shadow picture size, and how far out it reaches in metres. rich: soft contact shadows, glare and fine snow. firs: how far out the trees are solid. grass: how far out grass and bushes grow, and how many at most.
  {name:'Lightest',sharp:.75,most:9e5,shade:0,reach:24,rich:0,firs:0,grass:[0,1]},
  {name:'Light',sharp:1,most:14e5,shade:0,reach:24,rich:0,firs:0,grass:[18,80]},
  {name:'Medium',sharp:1,most:16e5,shade:1024,reach:24,rich:0,firs:0,grass:[24,140]},
  {name:'Standard',sharp:1.75,most:21e5,shade:1024,reach:24,rich:0,firs:0,grass:[30,220]},
  {name:'High',sharp:1.75,most:18e5,shade:2048,reach:44,rich:1,firs:16,grass:[42,420]},
  {name:'Very high',sharp:2,most:3e6,shade:2048,reach:44,rich:1,firs:20,grass:[52,650]},
  {name:'Full',sharp:2,most:5e6,shade:4096,reach:80,rich:2,firs:26,grass:[64,900]}
];
export const PLAIN=3, TOP=STEPS.length-1;
// What a player can pick in the menu. Each is a floor and a ceiling for the steps.
export const CHOICES={auto:[0,TOP],best:[4,TOP],light:[0,2]};

/* `device`: {gpu, phone, memory, cores}, as far as the browser tells. */
export function guess({gpu='',phone=false,memory=8,cores=8}={}){
  if(/swiftshader|llvmpipe|software|basic render/i.test(gpu))return 1;
  if(phone||memory<=4||cores<=2)return PLAIN;
  if(/Apple M\d+ (Pro|Max|Ultra)|\bRTX\b|Radeon (RX|Pro) ?\d{4}|\bArc\b.*[AB]\d{3}/i.test(gpu))return 5;
  if(/Apple M\d|Apple GPU|\bGTX\b|GeForce|Radeon (RX|Pro)/i.test(gpu))return 4;
  return PLAIN; // shared graphics in most laptops: the plain picture first, and up from there if it runs well
}
// The most a device goes up to by itself. A phone stays at the plain picture, which is kinder to its battery.
export const roof=device=>device.phone?PLAIN:TOP;
export const pixels=(step,ratio,w,h)=>{const o=STEPS[step];return Math.max(.5,Math.min(ratio,o.sharp,Math.sqrt(o.most/(w*h||1))));};

/* Watches the frame rate and says which step to be on.
   Down: as soon as the picture is slow, two steps at once if it is very slow. The rich steps are extras, so they have to keep up a good 50 pictures a second.
   Up: only after a good stretch of smooth riding, and only when `calm` (standing still), because a new step can take a moment to get ready.
   A step that turned out too much is left alone until the ride has been smooth for well over a minute, and longer each time it fails: something else
   on the computer may have been in the way.
   A phone in Low Power Mode or a TV on an old cable shows 30 pictures a second whatever the game does. If going down changes nothing and it still sits
   at 30, that is the screen's limit, so the plain picture comes back and only a slower ride eases it again. */
export function makeTuner({start=PLAIN,top=TOP,floor=0}={}){
  let level=Math.min(Math.max(start,floor),top), ceiling=top, limit=27, total=0, count=0, skip=30, good=0, bad=0, patience=60, ms=0;
  const go=to=>{level=to;good=bad=0;skip=30;};
  return {
    get level(){return level;}, get ceiling(){return ceiling;}, get fps(){return ms?Math.round(1000/ms):0;},
    get held(){return limit>27;},
    // One picture, `dt` milliseconds after the last one.
    frame(dt,calm=false){
      if(skip>0){skip--;return level;} // a new step, or a ride that has just begun, stutters for a moment
      total+=dt;count++;
      if(count<80&&(total<1600||count<16))return level;
      ms=total/count;total=count=0;
      const slow=limit===27&&level>PLAIN?20:limit;
      if(limit===27&&level<=Math.max(floor,1)&&start>=2&&ms>32&&ms<35){limit=36;ceiling=Math.min(top,Math.max(floor,PLAIN));go(ceiling);}
      else if(ms>slow){good=0;const far=ms>slow*1.7;if(level>floor&&(far||level<=PLAIN||++bad>1)){if(ceiling<top)patience*=2;ceiling=level-1;go(Math.max(floor,level-(far?2:1)));}} // one short stutter doesn't cost a rich step
      else if(ms<18){good++;bad=0;if(good>=patience&&ceiling<top){ceiling++;patience*=2;}if(calm&&good>=4&&level<ceiling)go(level+1);}
      else good=0;
      return level;
    },
    rest(){total=count=0;skip=30;} // the ride was paused
  };
}
