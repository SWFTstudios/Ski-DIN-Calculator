/* What a lift sounds like from where you are, in plain numbers. sound.js makes the noise from this.

   Three things are heard. The cable hums, because its twisted strands roll over the wheels. At a tower the wheels rumble, and every chair's
   grip knocks over them one by one: a run of knocks, then quiet until the next chair. The stations have a motor.
   The knocks come from the chairs you see: `phase(line)` says how far round the first chair is, as in roamview.js. */
export const WHEELS=8, APART=.55; // how many wheels carry the cable at a tower, and metres between them
export const STRAND=.047; // metres from one strand of the cable to the next, for a rope about 40 mm thick
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), REACH=170;
/* How many wheels the grips have gone over at the place `a` metres along the loop. It only ever grows while the lift runs. */
export function knocks(line,a,phase){const u=(phase-a)/line.gap, n=Math.floor(u);return n*WHEELS+clamp(Math.floor((u-n)*line.gap/APART)+1,0,WHEELS);}
const gap=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2]);
/* `ear` is where you listen from, `side` points to your right. Called once a picture. */
export function makeLiftEar(){
  let was=null;
  return {step(lines,phase,ear,side){
    let best=null, least=REACH, near=null;
    for(const l of lines||[]){
      const foot=l.pts[0], u=(ear[0]-foot[0])*l.on[0]+(ear[2]-foot[2])*l.on[2], off=Math.abs((ear[0]-foot[0])*l.wide[0]+(ear[2]-foot[2])*l.wide[2]);
      if(off>REACH||u<-REACH||u>l.long+REACH)continue;const p=l.at(u,0), d=gap(p,ear);if(d<least){least=d;best=l;near=p;}
    }
    if(!best){was=null;return null;}
    const pan=(p,d)=>clamp(((p[0]-ear[0])*side.x+(p[1]-ear[1])*side.y+(p[2]-ear[2])*side.z)/(d+3),-1,1);
    let tower=1,far=1e9;for(let i=1;i<best.pts.length-1;i++){const d=gap(best.pts[i],ear);if(d<far){far=d;tower=i;}}
    const end=Math.min(gap(best.pts[0],ear),gap(best.pts.at(-1),ear)), a=best.along[tower], first=phase(best);
    const total=knocks(best,a,first)+knocks(best,best.long*2+best.turn-a,first), fresh=was&&was.line===best&&was.tower===tower?total-was.total:0;was={line:best,tower,total};
    const fade=clamp((REACH-least)/40);
    return {cable:fade/(1+(least/9)**1.7),pan:pan(near,least),speed:best.speed,wheels:fade/(1+(far/13)**1.8),wheelsPan:pan(best.pts[tower],far),motor:fade/(1+(end/17)**2),
      // A jump in the count is a cut to another place, not a chair going by.
      knocks:fresh>0&&fresh<=4?fresh:0,every:APART/best.speed};
  }};
}
