/* The mountain as plain numbers: one run from the start hut to the lodge. No graphics in here.
   s is metres downhill on the map, x is metres across the trail (positive is camera left), heights are metres.
   The rider and the snow you see both read height(), so what you ride is what you see. */
import {NEEDLE} from './needle.js';
import {pipe} from './pipe.js';
import {wall} from './wallride.js';
import {solids} from './urban.js';
import {edgesOf,nearList} from './edges.js';
import {SLOPES} from './ruka.js';
import {TRAILS} from './tremblant.js';
import {JOINS as OLD_JOINS,SKIP as OLD_SKIP} from './joins.js';
import {FORKS} from './forks.js';
import {RESORTS} from './resorts.js';
import {openCourse,roll} from './roam.js';
import {CITY,RISE,TREAD} from './city.js';
import {NEWYORK} from './newyork.js';
import {TOWN} from './town.js';
import {ownRun} from './parks.js';
import {decode,planOf,realmRun} from './realm.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const rad=Math.PI/180, mix=(a,b,t)=>a+(b-a)*t;

/* ---------- snow shapes, measured from the feature's start ---------- */
/* A takeoff is a true circular arc, so the lip angle and the squeeze on the way up belong together.
   `angle` is what the jump was drawn with and sets where everything stands. The snow is then cut `kick` degrees steeper: it starts to
   rise a little later and points you up at the lip. See kicks() for how much. */
function jump(f){
  const run=f.h/Math.tan(f.angle*rad/2), steep=Math.min(38,f.angle+(f.kick||0))*rad, R=f.h/(1-Math.cos(steep)), late=run-R*Math.sin(steep);
  const knuckle=run+f.table, deck=f.deck??f.h*.8;
  const a=.16,b=.34,peak=1/(1-(a+b)/2); // landing: round knuckle, straight pitch, soft runout
  return Object.assign(f,{lip:run,knuckle,end:knuckle+f.land,R,late,shape(d){
    if(d<=late||d>=f.end)return 0;
    if(d<=run)return R-Math.sqrt(R*R-(d-late)**2);
    if(d<knuckle)return f.deck===undefined?deck+(f.h-deck)*Math.max(0,1-(d-run)/.45):deck; // cut away behind the lip, then a flat deck
    const u=(d-knuckle)/f.land, g=u<a?peak*u*u/(2*a):u<1-b?peak*(u-a/2):1-peak*(1-u)**2/(2*b);
    return deck*(1-g);
  }});
}
/* The crew cuts each lip as steep as the hill allows, up to 5 degrees more than drawn. `base` is the hill. They let somebody stand up straight
   from the top, see how fast they get to the jump, and stop where that rider would come down past the steep part of the landing. */
const STEEPEST=5, HARD=8; // degrees, and m/s into the snow
function kicks(list,base){
  const jumps=list.filter(f=>f.kind==='jump'&&f.kick===undefined);if(!jumps.length)return;
  // Every landing on the way costs some of it.
  const v2=[4];for(let s=5,end=Math.max(...jumps.map(f=>f.s))+1;s<=end;s++){const fall=base(s-1)-base(s), v=v2.at(-1)*(jumps.some((f,i)=>Math.round(f.s+20)===s&&!jumps.slice(0,i).some(o=>Math.abs(o.s-f.s)<20))?.93:1);v2.push(Math.max(4,v+2*(9.81*fall-.045*9.81-.00357*v)));}
  for(const f of jumps){
    for(let kick=STEEPEST;kick>=0;kick-=.5){
      const j=jump({...f,kick}), way=(Math.min(38,f.angle+kick))*rad, y0=base(f.s+j.lip)+f.h, g=Math.tan(way)-(base(f.s+j.lip-.5)-base(f.s+j.lip+.5)), c=1/Math.hypot(1,g);
      const at=(v2[Math.max(0,Math.round(f.s)-4)]??4)+2*9.81*(base(f.s)-y0)-4*j.lip, v=Math.sqrt(Math.max(4,at));
      // `pop` in m/s, off the ramp. Where that comes down, as a share of the landing, or 1 if it hits too hard.
      const into=pop=>{const vx=v*c-pop*g*c, vy=v*c*g+pop*c;let t=.1;while(t<4){const d=j.lip+vx*t-.0018*vx*vx*t*t;if(d>=j.end||y0+vy*t-4.905*t*t<=base(f.s+d)+j.shape(d)){
        const down=(base(f.s+d-.5)+j.shape(d-.5)-base(f.s+d+.5)-j.shape(d+.5));return vx*-down-vy+9.81*t>HARD*Math.hypot(1,down)?1:(d-j.knuckle)/f.land;}t+=.02;}return 1;};
      f.kick=kick;if(into(0)<.5&&into(1.5)<.7)break;
    }
  }
}
function roller(f){return Object.assign(f,{end:f.long*f.count,shape:d=>d<=0||d>=f.end?0:f.h*(1-Math.cos(2*Math.PI*d/f.long))/2});}
/* What holds a rail or box up, for drawing it and for hitting it. Each post runs from `y` high and `x` metres left of the middle down to `g` and `out`, with
   `d` how far along it stands. `top(d)` is the steel and `floor(d,x)` the snow. A bent rail is left to whoever asks: these are measured from its middle. */
export function postsOf(f,top,floor){
  if(f.bonk||f.log||f.ledge)return [];const out=[], mix=(a,b,k)=>a+(b-a)*k;
  if(f.street){ // a handrail in the street stands on single posts
    const n=Math.max(2,Math.round((f.off-f.on)/1.5)+1);for(let i=0;i<n;i++){const d=mix(f.on+.06,f.off-.06,i/(n-1)), y=top(d)-.02;out.push({d,x:0,out:0,y,g:Math.min(y,floor(d,0))-.3,w:.05,l:.05});}
    return out;
  }
  // Pairs under a box, a splayed pair under a rail or tube, more of them where kinks take the hits.
  const n=Math.max(2,Math.round((f.off-f.on)/(f.giant?9:2.4))+1), thick=f.giant?3:1;
  for(let i=0;i<n;i++){
    const d=mix(f.on+.35,f.off-.35,i/(n-1)), y=top(d)-(f.box?.28:f.tube?f.w*.8:.04), g=Math.min(floor(d,0),y)-.3, tall=y-g, x=f.box?f.w*.36:f.tube?f.w*.22:.02;
    if(f.jam&&tall<.55)continue; // still in the snow there
    for(const k of [-1,1])out.push({d,x:k*x,out:k*(f.box?x:x+.24*tall),y,g,w:.06*thick,l:.08*thick});
  }
  return out;
}
/* Rails and boxes. Steel is straight: it doesn't follow the bumps in the snow under it. `parts` lists its sections, [kind, metres]:
   'down' runs with the hill and 'flat' is truly level, so a down-flat-down climbs away from the snow in the middle and kinks twice.
   `path` instead lists [metres along, height above a straight line down the hill]. Corners are rounded like bent steel.
   `level` gives [metres along, height above the ground where it starts] in true heights, for steel put up over stairs.
   `ground` says how high the snow is along the middle, once the hill is known. */
const LEAD=3.6; // metres of raked snow in front of street steel. `lead` is how high it kicks up at the end, .35 m short of the steel
export const leadOf=f=>f.lead?LEAD:0;
function rail(f){
  const long=f.parts?f.parts.reduce((n,[,m])=>n+m,0):(f.path||f.level).at(-1)[0], lip=f.bare?.6+(f.lead?LEAD:0):f.ramp||7, on=f.bare||f.ramp?lip:7.5, off=on+long;
  let P=f.path||[[0,f.h||.45],[long,f.h||.45]], from=0, fall=0;
  const raw=d=>{d=Math.max(d,P[0][0]);let i=1;while(i<P.length-1&&d>P[i][0])i++;const [a,b]=[P[i-1],P[i]];return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]);};
  const top=d=>{const u=d-on;return (raw(u-.7)+raw(u-.35)+2*raw(u)+raw(u+.35)+raw(u+.7))/6;};
  Object.assign(f,{on,off,lip,end:off,w:f.w||.12,top,
    steel:s=>from+fall*(s-f.s-on)+top(s-f.s),
    set(ground){
      const y=d=>ground(f.s+d);from=y(on);fall=(y(off)-from)/long;
      if(f.flow){
        /* A giant rail runs with the shape of the hill, smoothed out, `rise` metres higher half way along and `out` metres higher at its end.
           One that is a `span` goes straight across instead, whatever drops away under it. */
        const n=Math.round(long/2), soft=d=>{const w=Math.min(14,d-on,off-d);if(w<.5)return y(d);let a=0;for(let i=-4;i<=4;i++)a+=y(d+i*w/4);return a/9;};
        const line=d=>from+fall*(d-on), hang=u=>f.h+f.rise*Math.sin(Math.PI*u)**2+f.out*ease((u-.55)/.45);
        P=Array.from({length:n+1},(_,i)=>{const u=i/n, d=on+u*long;return [u*long,Math.max((f.span?line(d):soft(d))+hang(u),y(d)+.3)-line(d)];});return;
      }
      if(f.parts){P=[[0,f.h||.45]];for(const [kind,m,more=0] of f.parts){const [d,h]=P.at(-1);P.push([d+m,h+(kind==='flat'?-fall*m:-Math.tan(more*rad)*m)]);}}
      if(f.level)P=f.level.map(([d,h])=>[d,h-fall*d]);
      // Where the hill bulges up under it, the crew sets the whole thing higher so it never touches the snow.
      let low=1;for(let d=on+1;d<=off;d+=.5)low=Math.min(low,from+fall*(d-on)+top(d)-y(d));
      if(low<.28&&!f.jam)P=P.map(([d,h])=>[d,h+.28-low]);
    },
    // Groom the approach flush to the steel. A short snow apron falls away underneath it.
    shape:d=>{if(f.bare)return f.lead&&d>0&&d<LEAD+.25?f.lead*(d<LEAD?(d/LEAD)**2:1-(d-LEAD)/.25):0;const lift=f.ramp?top(on):P[0][1]-.03;return d<=0?0:f.ramp?lift*ease(d/lip)*(1-ease((d-lip)/1.1)):d>lip?0:lift*(d/lip)**1.35;}});
  // `curve` lists how it bends on the way down, [metres, degrees it turns to the left over them]. `side` is how far left of straight it then is, `slant` which way it points.
  if(f.curve){
    const STEP=.25, n=Math.ceil(long/STEP), way=u=>{let a=0;for(const [m,by] of f.curve){if(u<=m)return (a+by*Math.max(0,u)/m)*rad;u-=m;a+=by;}return a*rad;}, X=[0];
    for(let i=1;i<=n+1;i++)X[i]=X[i-1]+Math.tan(way((i-.5)*STEP))*STEP;
    f.slant=d=>way(clamp(d-on,0,long));f.side=d=>{const q=clamp(d-on,0,long)/STEP, i=q|0;return X[i]+(X[i+1]-X[i])*(q-i);};
    f.sweep=Math.max(...X.map(Math.abs));
  }
  return f;
}
/* A slalom of banked turns for learners: an S-shaped channel with a soft wall of snow on the outside of every bend. */
function banks(f){const wave=2*Math.PI/f.long;return Object.assign(f,{end:f.long*f.count,shape(d,dx){
  if(d<=0||d>=this.end||Math.abs(dx)>=f.width/2)return 0;
  const off=Math.abs(dx-f.swing*Math.sin(d*wave))/Math.hypot(1,f.swing*wave*Math.cos(d*wave));
  return f.h*ease((off-1.5)/2.8)*(1-ease((off-4.4)/2.6))*ease(Math.min(d,this.end-d)/9)*ease((f.width/2-Math.abs(dx))/1.6);}});}
/* Snow the crew piles up to play on. A mound is a round bump you pop off in any direction, `full` over 1 a rounder one with steeper sides. A spine is a long ridge down the hill: ride along it,
   or cross over from one side to the other. */
function mound(f){return Object.assign(f,{end:2*f.r,width:2*f.r,shape(d,dx=0){const q=Math.hypot(d-f.r,dx)/f.r;return q>=1?0:f.h*(1+Math.cos(Math.PI*(f.full?q**f.full:q)))/2;}});}
function spine(f){return Object.assign(f,{end:f.long,shape(d,dx=0){const q=Math.abs(dx)*2/f.width;return q>=1||d<=0||d>=f.long?0:f.h*(1+Math.cos(Math.PI*q))/2*ease(Math.min(d,f.long-d)/8);}});}
/* A knuckle: a wide smooth deck that climbs a little, rounds over and becomes a long landing. Beside a big jump it is the ground you ride past the
   ramp on. `h` is how much higher than the hill it gets, `up` how many metres that takes, `roll` how many it takes to round over, `fall` how steep it
   then is and `step` how much the hill itself drops away under it, in degrees. At `lip` it starts to round over: pop there and, at `pace` m/s, the snow
   falls away almost as fast as you do, so a small pop floats a long way low over it. */
function knuckle(f){
  const up=f.up, a=up*.45, m=f.h/(up-a/2), n=Math.tan(f.fall*rad), top=up+f.roll*m/(m+n), peak=f.h+m*(top-up)/2;
  const low=peak-n*(up+f.roll-top)/2, flat=Math.min(14,1.7*low/n), straight=low/n-flat/2, end=up+f.roll+straight+flat, k=(m+n)/f.roll;
  return Object.assign(f,{lip:up,knuckle:top,end,land:end-top,top:peak,shape(d){
    if(d<=0||d>=end)return 0;
    if(d<a)return m*d*d/(2*a);
    if(d<up)return m*(d-a/2);
    if(d<up+f.roll)return f.h+m*(d-up)-k*(d-up)**2/2;
    if(d<end-flat)return low-n*(d-up-f.roll);
    return n*(end-d)**2/(2*flat);
  }});
}
/* A set of stairs that stands on the hill by itself, the way city contests build them: a ramp up, a deck to set up on, and steps down the far side.
   `flights` lists the steps in each flight, with `flat` metres of level landing between them. The deck runs with the hill. Steps are the size of
   Foundry Hill's. `tops` is its line over the edges of the steps, [metres along, metres above the hill], made for a hill of STREET degrees. */
export const STREET=5;
function stairs(f){
  const g=Math.tan(STREET*rad), deck=f.deck??7, fall=RISE/TREAD-g, n=f.flights.reduce((a,b)=>a+b,0), h=n*TREAD*fall-(f.flights.length-1)*(f.flat||0)*g, up=Math.max(6,h*8), tops=[[0,0],[up,h],[up+deck,h]], steps=[];
  f.flights.forEach((k,i)=>{let [d,y]=tops.at(-1);if(i){d+=f.flat;y+=f.flat*g;tops.push([d,y]);}steps.push({d,n:k});tops.push([d+k*TREAD,y-k*TREAD*fall]);});
  const end=tops.at(-1)[0], half=f.width/2, line=d=>{let i=1;while(i<tops.length-1&&d>tops[i][0])i++;const [a,b]=[tops[i-1],tops[i]];return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]);};
  return Object.assign(f,{end,h,up,edge:up+deck,tops,steps,line,shape(d,dx=0){
    if(d<=0||d>=end)return 0;const y=d<up?h*ease(d/up):line(d), side=(Math.abs(dx)-half)/(.25+y*.4);let more=0;
    for(const [x,at,k] of f.lips||[]){const u=d-at+LEAD;if(u>0&&u<LEAD+.25)more=Math.max(more,k*(u<LEAD?(u/LEAD)**2:1-(u-LEAD)/.25)*(1-ease((Math.abs(dx-x)-.7)/.45)));}
    return side>=1?0:(y+more)*(1-ease(side));
  }});
}
/* A drop-in tower: a deck on scaffolding, `h` metres over the snow, and a ramp down from it. `deck` is how long the flat part is. */
function tower(f){const run=f.run||f.h*3.4, deck=f.deck||3;return Object.assign(f,{end:deck+run,shape:d=>d<=0||d>=deck+run?0:d<deck?f.h-.05*(d-deck):f.h*(1-ease((d-deck)/run))});}
const build={jump,roller,rail,pipe,banks,mound,spine,knuckle,stairs,wall,tower,stand:f=>Object.assign(f,{end:f.long,width:f.wide,shape:()=>0})};
export const makeRail=rail, buildPiece=f=>build[f.kind](f);
// Snow features taper at the sides instead of ending in a wall.
export function snow(f,d,dx){
  if(f.bare){if(!f.lead)return 0;const h=f.shape(d);return h?h*(1-ease((Math.abs(dx)-.7)/.45)):0;}
  if(f.kind==='stairs'||f.kind==='pipe'||f.kind==='banks'||f.kind==='mound'||f.kind==='spine')return f.shape(d,dx);
  if(d<=0||d>=(f.kind==='rail'?f.lip+(f.ramp?1.1:0):f.end))return 0;
  const h=f.shape(d);if(!h)return 0;
  if(f.kind==='tower')return Math.abs(dx)<f.width/2?h:0; // planks, not snow: straight sides
  if(f.kind==='knuckle'){const e=(Math.abs(dx)-f.width/2)/(1.2+h*1.1);return e<=0?h:e>=1?0:h*(1-ease(e));} // pushed out soft on both sides
  const half=(f.kind==='rail'?Math.max(1.15,f.w/2+.7):f.width/2+(f.kind==='jump'?2.4*ease((d-f.knuckle+5)/9):0));
  // Takeoffs are cut with steep, clean sides. Landings are pushed out wide and soft.
  const side=(Math.abs(dx)-half)/(f.kind==='jump'?mix(.25+h*.55,.6+h*1.3,ease((d-f.knuckle+5)/9)):.35+h*(f.soft||.85));
  return side<=0?h:side>=1?0:h*(1-ease(side));
}

/* ---------- real ground ---------- */
// Measured heights every few metres, joined by a cubic spline: no creases, so nothing throws the rider that isn't really there.
// Most trails are measured `along` their own middle line. Freeway is measured on a straight map, so its bends are added back here.
export function survey(d){
  // Each character is how far a height is from what its neighbours suggest, in centimetres. See pack() in tools/terrain.py.
  const raw=d.heights, n=d.rows*d.cols, Z=d.H?null:new Int32Array(n), H=d.H||new Float32Array(n);let at=0;
  const next=()=>{const c=raw.charCodeAt(at++);return c>92?c-36:c-35;}, C=d.cols;
  if(!d.H)for(let i=0;i<n;i++){
    let u=next();if(u===90)u=(next()*90+next())*90+next();
    const j=i%C, up=i>=C?Z[i-C]:0, left=j?Z[i-1]:0;
    Z[i]=(u&1?-(u+1)/2:u/2)+up+left-(i>=C&&j?Z[i-C-1]:0);H[i]=(Z[i]+(d.mid||0))/(d.unit||100);
  }
  const cubic=t=>{const u=1-t;return [u*u*u/6,(3*t*t*t-6*t*t+4)/6,(3*u*u*u-6*u*u+4)/6,t*t*t/6];};
  return {H,
    at(s,c,x){
      const a=clamp((s-d.s0)/d.step,0,d.rows-1.001), b=clamp(((d.along?x:c+x)-d.x0)/d.step,0,d.cols-1.001), i=a|0, j=b|0, p=cubic(a-i), q=cubic(b-j);
      let y=0;
      for(let m=0;m<4;m++){const r=clamp(i+m-1,0,d.rows-1)*d.cols;let z=0;for(let k=0;k<4;k++)z+=q[k]*H[r+clamp(j+k-1,0,d.cols-1)];y+=p[m]*z;}
      return y;
    },
    centre(s){
      const L=d.line, a=clamp((s-d.s0)/d.lineStep,0,L.length-1.001), i=a|0, p=cubic(a-i);
      return p.reduce((x,w,m)=>x+w*L[clamp(i+m-1,0,L.length-1)],0);
    }
  };
}

/* ---------- a run ---------- */
// A run with real ground names its file in land/. Fetch that with loadRun() before making the course.
const LAND=new Map();
export const landsOf=name=>{const run=wayOf(name);return run?.legs?run.legs.map(l=>l.id):typeof run?.land==='string'?run.around?[run.land,run.around]:[run.land]:[];};
export const hasRun=name=>landsOf(name).every(l=>LAND.has(l));
// For the tools: what was just set out on a trail, without reading its file again.
export const landOf=name=>LAND.get(name);
export const forget=(land,put)=>LAND.set(land,{...LAND.get(land),...put});
export async function loadRun(name){
  await Promise.all(landsOf(name).filter(l=>!LAND.get(l)).map(async land=>{
    const peak=PEAKS.find(p=>p.run===land);if(peak){LAND.set(land,(await import('./peaks.js')).buildPeak(peak.id));return;} // made up on the spot
    if(land.startsWith('own2')){for(const k of [...LAND.keys()].filter(k=>k.startsWith('own2')).slice(0,-1))LAND.delete(k);LAND.set(land,(await import('./peaks.js')).raise(planOf(decode(land))));return;} // a world someone built: only the last two are kept
    const path=`./land/${land}.js`;
    // Some browsers remember a failed import, so the second try has a new address.
    const got=import(path).catch(()=>import(path+'?again='+Date.now())).then(m=>m.default);
    // The land around a mountain is extra: without it you can still ride the mountain itself, up to its edge.
    LAND.set(land,await(land.startsWith('wild')?got.catch(e=>{console.warn(e);return null;}):got));
  }));
}
/* ---------- several trails in a row ----------
   Where a trail ends on another one, you ride on down that one. Each trail keeps its own ground, jumps, rails, powder and trees, moved to
   where it now is on the way down. Over the last MEET metres before the join, one trail's steepness, sideways tilt and bend turn into the next one's. */
const SETTLE=40; // metres to find your line on a new trail before anything is built on it
const OPEN=210; // and this far before the first jump on a trail you turned off onto, because you can come in faster than it was built for
const MEET=32, EARLY=8; // a trail's own ground starts to flatten for a finish area EARLY metres before its end
// Follows one rate of change into another. Always goes down by at least `least`, if given.
function hand(a,b,from,y0,least){
  const N=MEET*2, rate=Array.from({length:N+1},(_,i)=>{const s=from+i/2,k=ease(i/N),g=a(s)*(1-k)+b(s)*k;return least?g+Math.min(0,-least-g)*ease(4*k*(1-k)):g;}), Y=[y0];
  for(let i=1;i<=N;i++)Y[i]=Y[i-1]+(rate[i]+rate[i-1])/4;
  return {end:Y[N],at(s){const q=clamp((s-from)*2,0,N-1e-6),i=q|0,t=q-i,u=1-t;return Y[i]*u*u*(1+2*t)+Y[i+1]*t*t*(3-2*t)+.5*(rate[i]*t*u*u-rate[i+1]*t*t*u);}};
}
// You can come onto a trail slower than from its own start. A hump that would then stop you is shaved into the dip above it: metres up or down at each metre.
function rake(y,a,b){
  const D=4, n=Math.max(4,Math.ceil((b-a)/D)+1), was=Array.from({length:n},(_,i)=>y(a+i*D)), runs=[], least=.045*D;
  for(const [i,h] of was.entries()){runs.push([h+least*i,1]);while(runs.length>1&&runs.at(-2)[0]<runs.at(-1)[0]){const [v,m]=runs.pop(), q=runs.at(-1);q[0]=(q[0]*q[1]+v*m)/(q[1]+m);q[1]+=m;}}
  const by=runs.flatMap(([v,m])=>Array(m).fill(v)).map((v,i)=>v-least*i-was[i]);
  if(by.every(v=>Math.abs(v)<.01))return ()=>0;
  return s=>{const q=clamp((s-a)/D,0,n-1.001),i=q|0,u=q-i,v=1-u,g=k=>by[clamp(k,0,n-1)];return (v*v*v*g(i-1)+(3*u*u*u-6*u*u+4)*g(i)+(3*v*v*v-6*v*v+4)*g(i+1)+u*u*u*g(i+2))/6;};
}
function chain(legs){
  const parts=legs.map(l=>({...l,real:survey(LAND.get(l.id))})), slope=(f,s)=>(f(s+.25)-f(s-.25))/.5;
  let high=0, across=0;
  for(const [i,p] of parts.entries()){
    const own=s=>p.real.at(p.at+s-p.s,0,0), rise=p.rise=i?rake(own,p.s,p.s+TRAIL[p.id].finish-p.at-EARLY):()=>0;
    p.y=s=>own(s)+rise(s);p.c=s=>p.real.centre(p.at+s-p.s);
    p.up=i?high-p.y(p.s):0;p.over=i?across-p.c(p.s):0;
    const n=parts[i+1];if(!n)break;
    const y=s=>n.real.at(n.at+s-n.s,0,0), c=s=>n.real.centre(n.at+s-n.s), a=n.s-MEET;
    p.fall=hand(s=>slope(p.y,s),s=>slope(y,s),a,p.y(a)+p.up,.05);p.swing=hand(s=>slope(p.c,s),s=>slope(c,s),a,p.c(a)+p.over);
    high=p.fall.end;across=p.swing.end;
  }
  const on=s=>{let i=0;while(i<parts.length-1&&s>=parts[i+1].s)i++;return i;};
  return {
    at(s,_,x){
      const i=on(s), p=parts[i], n=parts[i+1], l=p.at+s-p.s;
      if(!n||s<=n.s-MEET)return p.real.at(l,0,x)+p.rise(s)+p.up;
      const k=ease((s-n.s+MEET)/MEET), m=n.at+s-n.s, y=p.fall.at(s);
      return x?y+(p.real.at(l,0,x)-p.real.at(l,0,0))*(1-k)+(n.real.at(m,0,x)-n.real.at(m,0,0))*k:y;
    },
    centre(s){const i=on(s), p=parts[i], n=parts[i+1];return !n||s<=n.s-MEET?p.c(s)+p.over:p.swing.at(s);}
  };
}
// The part of a list of [metres, value] between two places, moved to where that part now is.
const part=(list,a,b,by)=>[[a,lerp(list,a)],...list.filter(([s])=>s>a&&s<b),[b,lerp(list,b)]].map(([s,v])=>[s+by,v]);
function join(run){
  const width=[], roughness=[], features=[], powder=[], ice=[];
  for(const [i,leg] of run.legs.entries()){
    const own=TRAIL[leg.id], land=LAND.get(leg.id), last=i===run.legs.length-1, by=leg.s-leg.at, to=last?own.length:run.legs[i+1].s-by;
    const from=i?leg.at:-60, first=i?leg.at+SETTLE:0, open=leg.turn?leg.at+OPEN:0, stop=last?own.length:to-MEET, {features:mine=[],powder:deep=[],width:wide}={...land,features:vary(land.features,leg.id),...own};
    width.push(...part(wide,from,to-(last?0:MEET),by));roughness.push([from+by,own.roughness],[stop+by,own.roughness]);if(own.ice)ice.push([from+by,stop+by,own.ice]);
    const skip=run.skip||SKIP[run.id]||[];
    for(let f of [...mine,...wild(leg.id)]){
      if(f.s<open&&f.kind==='jump')continue;
      // A long field of moguls stops where you turn off, instead of being left out.
      if(!last&&run.legs[i+1].turn&&f.kind==='roller'&&f.s+f.long*f.count+12>stop&&f.s+f.long*2+12<stop)f={...f,count:Math.floor((stop-12-f.s)/f.long)};
      const f2={...f,s:f.s+by};if(f.s<first||f.s+build[f.kind]({...(f.kind==='rail'?{ramp:0}:{}),...f}).end+12>stop||skip.includes(f2.s+','+f.x))continue;
      if(features.some(o=>o.name===f.name&&o.leg!==i))f2.name+=' · '+leg.title;features.push(Object.assign(f2,{leg:i}));
    }
    for(const [a,b,...rest] of deep){const p=Math.max(a,first), q=Math.min(b,stop);if(q-p>25)powder.push([p+by,q+by,...rest]);}
  }
  return {features,width,powder,roughness,ice:ice.length?ice:0};
}
// Before each turn-off, a sign on the side it goes off to.
const LEVEL={green:'#1c9a55',blue:'#1f63e0',red:'#dd2c1c',black:'#1b1f2a',double:'#1b1f2a',free:'#c98a00',park:'#e07a12'};
export function makeCourse(way){
  const turns=way.id||typeof way.land==='string'?turnsOf(way.id||way.land):[], run=turns.length?{...way,decor:{...way.decor,signs:[...way.decor.signs,
    ...turns.map(t=>[t.s-80,t.side*12,(t.side>0?'← ':'')+t.title.toUpperCase()+(t.side>0?'':' →'),'Keep '+(t.side>0?'left':'right')+' to turn off',LEVEL[t.level]])]}}:way;
  if(run.legs){
    for(const l of run.legs)if(!LAND.has(l.id))throw new Error(l.id+' is not loaded');
    return course({...run,...join(run),...run.only,land:{along:true},real:chain(run.legs)});
  }
  if(typeof run.land!=='string')return course(run);
  const land=LAND.get(run.land);if(!land)throw new Error(run.land+' is not loaded');
  if(run.open)return openCourse(run,land,{survey,jump,bump:snow,rail,pipe,wild:run.around&&LAND.get(run.around)});
  return Object.assign(course({features:[...vary(land.features,run.land)||[],...wild(run.land)],powder:land.powder,width:land.width,...run,land}),{id:run.land});
}
const lerp=(t,s)=>{let i=1,j=t.length-1;while(i<j){const m=(i+j)>>1;if(s>t[m][0])i=m+1;else j=m;}const a=t[i-1]||t[0],b=t[i]||a;return a===b?a[1]:a[1]+(b[1]-a[1])*ease((s-a[0])/(b[0]-a[0]));};
function course({land,spots,legs=[],real=land&&survey(land),decor,grade=[[0,0]],roughness=0,ramp=0,bends=[],width=[[0,40]],features=[],powder=[],ice=0,groves=[],walls=[],length=400,finish=length+1e6}){
  const STEP=.5, from=-60, n=Math.ceil((length+260)/STEP)+1, H=new Float64Array(n), G=new Float64Array(n);
  // Every jump is dug into its own step: the hill itself falls away under the landing, so you meet it at a slant, not flat.
  const steps=features.filter(f=>f.step).map(f=>{const j=build[f.kind]({...f}), a=f.s+j.knuckle-1, b=f.s+j.end-j.land*.3, soft=f.roll?f.roll+4:5;return s=>f.step*(ease((s-a+(f.roll||0)/2)/soft)-ease((s-b)/(j.land*.45)));});
  for(let i=0;i<n;i++){const s=from+i*STEP;G[i]=-Math.tan((lerp(grade,s)+Math.max(0,...steps.map(f=>f(s))))*rad);}
  for(let i=1;i<n;i++)H[i]=H[i-1]+(G[i]+G[i-1])/2*STEP;
  const zero=H[Math.round(-from/STEP)], rough=typeof roughness==='number'?()=>roughness:s=>lerp(roughness,s);
  const base=real?s=>real.at(s,land.along?0:real.centre(s),0):s=>{const q=clamp((s-from)/STEP,0,n-1.001),i=q|0,t=q-i,u=1-t;
    return H[i]*u*u*(1+2*t)+H[i+1]*t*t*(3-2*t)+STEP*(G[i]*t*u*u-G[i+1]*t*t*u)-zero;};
  /* How steep it is. In a city the ground beside you can be stairs while yours is a street, so there it is measured where you are, `x`, and evened out over a few metres:
     cameras lean with it, and must not nod at every step or edge. */
  const lean=(s,x)=>{let up=0;for(let d=.5;d<7;d++)up+=real.at(s+d,0,x)-real.at(s-d,0,x);return Math.max(-.5,Math.min(.5,up/49));};
  const pitch=real?.exact?(s,x)=>x===undefined?(base(s+.25)-base(s-.25))/.5:lean(s,x):real?s=>(base(s+.25)-base(s-.25))/.5:s=>{const q=clamp((s-from)/STEP,0,n-1.001),i=q|0;return G[i]+(G[i+1]-G[i])*(q-i);};
  // Bends slide the whole trail sideways between two points. Feature sections stay straight.
  const centre=real?real.centre:s=>bends.reduce((x,[a,b,dx])=>x+dx*ease((s-a)/(b-a)),0);
  const bend=s=>(centre(s+.5)-centre(s-.5));
  const curve=s=>(centre(s+2)+centre(s-2)-2*centre(s))/4;
  const half=s=>lerp(width,s)/2;
  const plans=features.map(f=>({...(f.kind==='rail'?{ramp}:{}),...f}));kicks(plans,base);
  const list=plans.map(f=>build[f.kind](f)).sort((a,b)=>a.s-b.s);
  /* Real ground tips sideways too. Crews build a feature level across, so near one the snow is raked flat to its middle line. */
  // Below the finish stands the village (village.js), and crews keep that ground level from side to side.
  const plaza=s=>decor?.indoor||decor?.street?0:ease((s-finish-4)/32);
  const bed=(s,x)=>{
    if(!real)return base(s);if(real.exact)return real.at(s,0,x);
    const c=centre(s), k=plaza(s), y0=real.at(s,c,x), y=k?y0+(real.at(s,c,0)-y0)*k*.94:y0;let sum=0, all=0;
    for(const f of list){
      if(f.s-24>s)break;
      const a=ease(Math.min((s-f.s+24)/20,(f.s+f.end+20-s)/20)), b=a&&1-ease((Math.abs(x-f.x)-(f.width||f.w)/2-(f.sweep||0)-1)/6);
      if(b>0){sum+=a*b*(real.at(s,c,f.x)-y);all+=a*b;}
    }
    return y+sum/Math.max(1,all);
  };
  // A packed park has a hundred things in it, and only the few around a spot shape the snow there.
  const CELL=8, cells=[], near=list.length<40?()=>list:s=>{const i=Math.floor(s/CELL);if(i<0)return list;return cells[i]||=list.filter(f=>f.s<=(i+1)*CELL+6&&f.s+f.end+6>=i*CELL);};
  const height=(s,x)=>{
    let h=0, wear=rough(s);
    for(const f of near(s)){if(f.s>s+6)break;
      // Park crews smooth the run-ins and landings. Fade the ripples out before the lip.
      if(wear && s<f.s+f.end+6)wear*=ease(Math.max(f.s-s,s-f.s-f.end)/6);
      if(s>f.s&&s<f.s+f.end){const g=snow(f,s-f.s,x-f.x);if(g>h)h=g;}}
    const e=Math.abs(x)-half(s);
    const ruts=wear?wear*(.045*Math.sin(.48*s+.78*x)+.012*Math.sin(.87*s-1.9*x+.6*Math.sin(s*.32))):0;
    return bed(s,x)+h+ruts+(e>0&&!real&&!decor?.street?(e<8?.02*e*e:1.28+.32*(e-8))*(1-plaza(s)):0);
  };
  /* How soft the snow is: 0 is groomed, about .5 is off piste and cut up, 1 is deep powder. The groomer stops at the edge of the trail,
     and it gets deeper towards the trees. `powder` lists places on the run it leaves alone: [from s, to s, from x, to x, how deep].
     Near a jump or a rail it is always groomed. */
  const snow_=(s,x)=>{
    if(decor?.indoor||decor?.city||decor?.street)return 0;
    let soft=clamp((Math.abs(x)-half(s)+1)/4.5,0,1);
    for(const [a,b,l,r,deep] of powder)if(s>a&&s<b&&x>l&&x<r)soft=Math.max(soft,deep*ease(Math.min((s-a)/10,(b-s)/10))*ease(Math.min(x-l,r-x)/2.5));
    if(s>finish)soft*=1-plaza(s)*(1-ease((Math.abs(x)-58)/12)); // groomed and walked flat between the buildings
    if(soft>0)for(const f of list){
      if(f.s-30>s)break;if(f.wild)continue; // nobody grooms around that one
      if(s<f.s+f.end+12)soft*=1-ease(Math.min((s-f.s+30)/10,(f.s+f.end+12-s)/10))*(1-ease((Math.abs(x-f.x)-(f.width||f.w)/2-(f.sweep||0)-.8)/2));
    }
    return soft;
  };
  /* How icy: `ice` is how much of it there is on the run, 0 to 1, or a list: [from s, to s, how much], or a place [from s, to s, from x, to x, how icy]. Left to itself it lies in patches
     on the steeper parts, in the middle where everybody rides and scrapes the snow off. Never in soft snow, and crews keep it off jumps and rails. */
  const lattice=(i,j)=>{const n=Math.sin(i*127.1+j*311.7+finish)*43758.5453;return n-Math.floor(n);}, blot=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=ease(a-i),v=ease(b-j);return (lattice(i,j)*(1-u)+lattice(i+1,j)*u)*(1-v)+(lattice(i,j+1)*(1-u)+lattice(i+1,j+1)*u)*v;};
  const icy_=(s,x)=>{
    let k=0;
    const much=Array.isArray(ice)?ice.find(o=>o.length===3&&s>=o[0]&&s<o[1])?.[2]||0:ice;
    if(Array.isArray(ice))for(const [a,b,l,r,hard] of ice)if(hard&&s>a&&s<b&&x>l&&x<r)k=Math.max(k,hard*ease(Math.min(s-a,b-s)/3)*ease(Math.min(x-l,r-x)/1.5));
    if(much&&s>30&&s<finish-20)k=Math.max(k,ease((blot(s/19,x/5.5)-(1-.55*much))/.16)*ease((-pitch(s)-.14)/.12)*(1-ease((Math.abs(x)/half(s)-.55)/.35)));
    if(!k)return 0;
    for(const f of list){if(f.s-30>s)break;if(s<f.s+f.end+14&&Math.abs(x-f.x)<(f.width||f.w)/2+3)k*=1-ease(Math.min((s-f.s+30)/8,(f.s+f.end+14-s)/8));}
    return k*clamp(1-snow_(s,x)*5,0,1);
  };
  /* How far sideways a rider can go. Outdoors it is a few metres past the edge. Indoors there are walls, and nets nobody rides through:
     `was` is where the rider came from, so a net keeps them on their own side. */
  // Where the snow ends at rock on one side (1 left, -1 right), or far away where there is none.
  const wallAt=(s,side)=>{for(const w of walls)if(s>=w.from&&s<=w.to)return lerp(w.line.map(l=>[l[0],l[side>0?1:2]]),s);return side*99;};
  const hall=decor?.hall, room=(s,x,was=x,y)=>{
    if(real?.room)return real.room(s,x,was,y);
    if(decor?.street)return clamp(x,.6-half(s),half(s)-.6); // the barriers hold you in
    let b=half(s)+6;if(!hall&&s>finish)b=Math.max(b,b+(44-b)*ease((s-finish-14)/22)); // the village has room to walk about in
    let a=-b;
    if(hall){
      b=half(s)-.7;a=s<hall.step?hall.left+.7:-b;
      for(const [from,to,at] of hall.nets)if(s>from&&s<to){if(was<at)b=Math.min(b,at-.5);else a=Math.max(a,at+.5);}
    }
    if(walls.length){const l=wallAt(s,1), r=wallAt(s,-1);if(l<99){b=Math.min(b,l-.2);a=Math.max(a,r+.2);}}
    return clamp(x,a,b);
  };
  const rails=list.filter(f=>f.kind==='rail');rails.forEach(f=>f.set(s=>bed(s,f.x)));
  const railY=(f,s)=>f.steel(s);let grove=solids(list.filter(f=>f.kind==='stand'),groves.length||walls.length?plant(groves,list,boulders(walls,wallAt,half)):null);
  // Rooms you ride through (rooms.js) bring walls, columns and ceilings of their own.
  if(real?.solids){const trees=grove?.block;grove={trees:[],around:()=>[],woods:()=>0,...grove,block:(s,x)=>real.block(s,x)||trees?.(s,x)||null};}
  // How far below the skis the snow is drawn, so that steps show.
  const flights=list.filter(f=>f.kind==='stairs'), sunk=(s,x)=>{let h=0;for(const f of flights)if(Math.abs(x-f.x)<f.width/2+.1)for(const o of f.steps){const d=s-f.s-o.d;if(d>-.1&&d<o.n*TREAD)h=.2*ease(Math.min((d+.1)/.25,(o.n*TREAD-d)/.3));}return h;};
  // Every wall, sill and roof edge can be ridden too (edges.js). `grinds` is all of it, the features first, so that a number always means the same thing.
  const edges=real?.solids?edgesOf(real.solids,height):[];
  return {real:!!real,...(edges.length?{edges,grinds:[...list,...edges],jibsAt:nearList(rails,edges)}:{}),city:real?.exact?real:null,street:!!decor?.street,...(flights.length?{sunk,treads:(s,x)=>sunk(s,x)>.03?TREAD:0}:{}),spots,decor,length,finish,legs,roughness:rough,features:list,rails,pipes:list.filter(f=>f.kind==='pipe'),wallrides:list.filter(f=>f.kind==='wall'),stands:list.filter(f=>f.kind==='stand'),base,pitch,centre,bend,turned:s=>Math.atan(bend(s)),curve,half,room,height,bare:bed,snow:snow_,...(ice?{ice:icy_}:{}),railY,...(walls.length?{walls,wallAt}:{}),...grove};
}
// A plain even slope, for tests and practice.
export const plainSlope=(degrees=10,features=[],length=1200)=>makeCourse({grade:[[-60,degrees],[length,degrees]],features,length,width:[[0,60],[length,60]]});

/* Rails, boxes and tubes at the sizes parks really use: 6 to 14 m long and knee high, with an 18 to 24 m one now and then (tubes of 22 to
   60 cm and 6.5 to 12 m down-flat-downs are in the Schneestern park equipment catalogue). Short ones leave room for two sets in a row. */
const bar=(name,s,x,colour,parts,more)=>({kind:'rail',name,s,x,colour,...(Array.isArray(parts[0])&&typeof parts[0][0]==='string'?{parts}:{path:parts}),...more});
const bow=(long,rise,h=.45)=>Array.from({length:11},(_,i)=>[long*i/10,h+rise*Math.sin(Math.PI*i/10)]);

/* ---------- ledges, gaps and jibs ---------- */
// A ledge is a long low block with steel edges and no ramp: ride beside it and hop on, slide it, hop off either side.
const ledge=(name,s,x,long,more)=>bar(name,s,x,'#8d99a8',[['down',long]],{w:1,box:true,solid:true,bare:true,ledge:true,h:.38,...more});
// A gap rail: a small kicker, then air, then steel that starts by itself.
const gap=(name,s,x,colour,parts,more={})=>[{kind:'jump',name:name+' kicker',size:'S',s,x,h:.75,angle:17,table:.1,land:1,deck:0,width:2.6,kick:0},bar(name,s+5+(more.air||3.2),x,colour,parts,{bare:true,gap:true,h:.75,...more})];
// A pole jam comes up out of the snow, so you ride straight onto it and off the high end.
const jam=(name,s,x,long,rise,more)=>bar(name,s,x,'#e8452b',[[0,.04],[long*.35,rise*.24+.04],[long,rise]],{w:.2,bare:true,jam:true,...more});
const BARK='#6f4a30', wooden={tube:true,log:true,jib:true};
const log=(name,s,x,long,more)=>bar(name,s,x,BARK,[['down',long]],{w:.42,h:.5,...wooden,...more});
const stump=(name,s,x,h=.55)=>bar(name,s,x,BARK,[[0,h],[.5,h]],{w:.5,bare:true,bonk:true,...wooden});
/* Steel in more shapes. Catalogues list all of these (straight, down-flat-down, flat-down, wave, S, curved, rainbow, banana) but publish few sizes,
   so lengths follow the ones they do give: 3 to 24 m, thin rails 6 cm across, tubes from 22 cm up, and angle pieces of 15 and 25 degrees.
   `side` is 1 for left, -1 for right. */
const barrel=(name,s,x,long,w,more)=>bar(name,s,x,'#51657f',[['down',long]],{w,tube:true,h:Math.round(100*Math.max(.45,w*.62+.1))/100,...more}); // a fat one sits a third of the way down in the snow
const kinks=(a,b,c=a)=>[['down',a],['flat',b],['down',c]];
export const CURVES={
  c:(long,side=1,by=22)=>[[long*.15,0],[long*.85,side*by]],
  s:(long,side=1,by=20)=>[[long*.06,0],[long*.44,side*by],[long*.44,-side*by],[long*.06,0]],
  elbow:(long,side=1,by=15)=>[[long*.45,0],[1.4,side*by],[long*.55-1.4,0]]
};
const sag=(long,dip,h=.95)=>bow(long,-dip,h), wave=(long,n,rise=.24,h=.45)=>Array.from({length:n*10+1},(_,i)=>[long*i/(n*10),h+rise*(1-Math.cos(2*Math.PI*i/10))/2]);
export const JIBS={ledge,gap,jam,log,stump,barrel,kinks,sag,wave,bow};
/* The crews of the resorts we measured all got the same few rails from tools/features.mjs. Here each place gets its own thickness, length or bend instead,
   the same for everyone and never longer than there is room for. Parks laid out by hand stay as they are. */
const THICK=[[.22,'Skinny tube'],[.3,'Skinny tube'],[.4,'Long tube'],[.6,'Barrel'],[.9,'Fat barrel'],[1.2,'Giant barrel']];
const KINKS=[[2.5,2,2.5],[3,4.5,3],[4.5,3.5,4.5],[3.5,2.5,5],[5.5,4.5,5.5]], FLATS=['','short','long','s','c','elbow','rainbow'];
function vary(list,id){
  if(!list||LAID[id])return list;const seed=[...id].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,11);
  return list.map(f=>{
    if(f.kind!=='rail'||!['Long tube','Down-flat-down','Flat rail'].includes(f.name))return f;
    const pick=a=>a[Math.floor(roll(seed,Math.round(f.s),Math.round(f.x)+40)*a.length)%a.length], next=Math.min(1e9,...list.filter(o=>o.s>f.s+3).map(o=>o.s)), room=next-f.s>58, inward=-Math.sign(f.x)||1;
    if(f.name==='Long tube'){const [w,name]=pick(THICK), long=[9,12,16][Math.floor(roll(seed,Math.round(f.s),7)*3)];return {...barrel(name,f.s,f.x,long,w),colour:f.colour};}
    if(f.name==='Down-flat-down'){const k=pick(room?KINKS:KINKS.slice(0,4));return {...f,parts:kinks(...k)};}
    const kind=pick(FLATS), as=(name,more)=>({...f,name,...more});
    return kind==='short'?as('Short rail',{parts:[['down',6]]}):kind==='long'&&room?as('Long rail',{parts:[['down',15]]}):kind==='s'?as('S-rail',{curve:CURVES.s(10,inward)}):kind==='c'?as('C-rail',{curve:CURVES.c(10,inward)})
      :kind==='elbow'?as('Elbow rail',{curve:CURVES.elbow(10,inward)}):kind==='rainbow'?as('Rainbow rail',{parts:undefined,path:bow(9,.7)}):f;
  });
}
/* Trees that stand inside a run. `groves` lists where: [from s, to s, from x, to x, metres apart]. They stay clear of everything you can ride,
   and of the way up to it. The same ones for everyone. */
function plant(groves,list,rocks=[]){
  const BIN=8, bins=new Map(), trees=[];
  groves.forEach(([a,b,l,r,gap],n)=>{for(let i=0;i<(b-a)/gap;i++)for(let j=0;j<(r-l)/gap;j++){
    const s=a+(i+.5+(roll(i,j,n*9+1)-.5)*.6)*gap, x=l+(j+.5+(roll(i,j,n*9+2)-.5)*.6)*gap;
    if(roll(i,j,n*9+3)>.86||list.some(f=>s>f.s-16&&s<f.s+f.end+13&&Math.abs(x-f.x)<(f.width||f.w)/2+(f.sweep||0)+1.9))continue;
    const t={s,x,k:.8+.7*roll(i,j,n*9+4),a:3*roll(i,j,n*9+5),r:.3}, k=Math.floor(s/BIN);trees.push(t);if(bins.has(k))bins.get(k).push(t);else bins.set(k,[t]);
  }});
  for(const t of rocks){const k=Math.floor(t.s/BIN);if(bins.has(k))bins.get(k).push(t);else bins.set(k,[t]);}
  const around=(s,x,far)=>{const out=[];for(let k=Math.floor((s-far)/BIN);k<=(s+far)/BIN;k++)for(const t of bins.get(k)||[])if(Math.abs(t.x-x)<=far)out.push(t);return out;};
  return {trees,around,woods:(s,x)=>groves.some(([a,b,l,r])=>s>a-8&&s<b&&x>l&&x<r)?.5:0,
    block:(s,x)=>{let best=null, least=1.4;for(const t of around(s,x,1.4)){const d=Math.hypot(t.s-s,t.x-x);if(d<least){least=d;best=t;}}return best;}};
}
// The rock along a chute, as the ride meets it: round boulders whose near side is where the snow ends, and a row across the front of the face.
const boulders=(walls,wallAt,half)=>walls.flatMap(w=>[1,-1].flatMap(side=>{
  const out=[], r=.9, add=(s,x)=>out.push({s,x:side*x,r,k:1.6,rock:true});
  for(let s=w.from;s<=w.to;s+=.6)add(s,Math.abs(wallAt(s,side))+r);
  for(let x=Math.abs(wallAt(w.from,side))+r*2;x<half(w.from)+7;x+=1.2)add(w.from+.9,x);
  return out;
}));
/* Jibs nobody built: a fallen log or a stump at the edge of the trees, here and there down every trail of the big mountains. They keep away from the
   jumps and rails, stand where the ground is even, and are always the same. */
const wilds=new Map();
function wild(id){
  if(wilds.has(id))return wilds.get(id);
  const own=TRAIL[id], land=LAND.get(id), t=LAST.get(id), out=[];
  if(!own||!t||!land?.along||LAID[id]||t[11]||t[9]==='glade'||own.decor.indoor){wilds.set(id,out);return out;}
  const real=survey(land), mine=(own.features||land.features||[]).map(f=>[f.s,f.s+build[f.kind]({...(f.kind==='rail'?{ramp:9}:{}),...f}).end]), seed=[...id].reduce((n,c)=>Math.imul(n,31)+c.charCodeAt(0)|0,7), width=own.width||land.width;
  for(let s=150+90*roll(seed,0);s<own.finish-150;s+=130+130*roll(seed,Math.round(s))){
    const at=Math.round(s), k=roll(seed,at,1)<.5?1:-1, half=lerp(width,at)/2, x=Math.round(10*k*(half-1.1))/10, long=9+Math.round(5*roll(seed,at,2)), y=d=>real.at(at+d,0,x), fall=(y(9)-y(9+long))/long;
    if(half<6||fall<.09||fall>.42||(y(-12)-y(0))/12>fall+.06||mine.some(([a,b])=>at<b+34&&at+long+45>a))continue;
    // Even ground from the run-in to the runout, and a trail that isn't bending.
    let rough=0;for(let d=-6;d<long+22;d+=3)rough=Math.max(rough,Math.abs(y(d)-2*y(d+3)+y(d+6)));
    if(rough>.7||Math.abs(real.centre(at-12)+real.centre(at+36)-2*real.centre(at+12))>3)continue;
    out.push(roll(seed,at,3)<.3?stump('Tree stump',at,x):log('Fallen log',at,x,long,{ramp:9}));
  }
  wilds.set(id,out);return out;
}

/* ---------- SWFT Mountain: about a kilometre, green cruise to big park to the lodge ---------- */
const S=(s,x)=>({kind:'jump',name:'Small table',size:'S',s,x,h:1,angle:15,table:7,land:20,width:4.6,step:5});
const M=(s,x)=>({kind:'jump',name:'Medium table',size:'M',s,x,h:2,angle:22,table:12,land:34,width:5.4,step:12});
const L=(s,x)=>({kind:'jump',name:'Large table',size:'L',s,x,h:3.3,angle:27.5,table:18,land:38,width:6.4,step:12});
export const MOUNTAIN={
  name:'SWFT Mountain',
  decor:{
    title:'SWFT MOUNTAIN',lodge:'SUMMIT LODGE',
    signs:[[26,12,'TOP TO BOTTOM','1 km · 190 m down','#1f7a43'],[140,-15.5,'SMALL PARK','Look before you leap','#e07a12'],[400,14.5,'THE FACE','Steep. Make big turns','#1b46d1'],[406,-20,'POWDER STASH','Soft, deep, slower','#1b7fd1'],[528,15.5,'JIB GARDEN','Hold your balance','#e07a12'],[795,17,'BIG AIR','Speed + clean lip','#1c2433'],[912,16.5,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[66,212,372,470,636,780,872],
    nets:[[300,336,1],[812,884,1],[812,884,-1],[404,520,1]]
  },
  length:1090,finish:1004,roughness:1,ramp:7,
  grade:[[-60,3],[4,5],[30,9],[70,12],[118,10],[150,8.5],[395,8.5],[430,14],[495,15.5],[540,9],[650,8.5],[705,12],[735,8.5],[880,8.5],[930,13],[965,9],[1010,2.5],[1100,0]],
  bends:[[24,140,20],[392,470,-26],[470,540,18],[884,985,-14]],
  powder:[[404,530,-15,-3.5,1],[88,140,-18,-9,.55]],
  width:[[0,26],[40,30],[140,34],[390,36],[430,27],[515,27],[550,36],[870,38],[960,40],[1010,62],[1100,70]],
  features:[
    {kind:'roller',name:'Rollers',s:78,x:0,h:.75,long:15,count:3,width:15,soft:3},
    S(156,5.6),{...S(156,-5.6),angle:17,h:1.15},
    bar('Wide box',206,0,'#1b7fd1',[['down',9]],{w:1.1,box:true}),bar('Flat rail',206,8,'#e8452b',[['down',10]],{h:.4}),bar('Flat box',206,-8,'#f2b21d',[['down',8]],{w:.6,box:true}),
    bar('First tube',240,0,'#51657f',[['down',10]],{w:.4,tube:true}),bar('Down-flat box',240,8,'#23a36b',[['down',5],['flat',4]],{w:.6,box:true}),bar('Close-out rail',240,-8,'#d53b7a',[['down',7,-4]],{h:.4}),
    M(288,0),{...S(290,12.4),name:'Side hit',width:3.6,h:1.6,angle:22,table:9,land:32,step:0},
    bar('Long tube',544,0,'#51657f',[['down',18]],{w:.4,tube:true}),bar('Down-flat-down',546,7.4,'#d53b7a',[['down',4.5],['flat',3.5],['down',4.5]]),bar('Rainbow',546,-7.4,'#23a36b',bow(9,.8),{w:.5,box:true}),
    bar('Down-flat-down box',584,7.4,'#1b7fd1',[['down',4],['flat',3],['down',4]],{w:.6,box:true}),bar('Down rail',584,-7.4,'#e8452b',[['down',12]]),
    {kind:'roller',name:'Roller',s:616,x:0,h:1.1,long:19,count:1,width:20,soft:3},
    {kind:'jump',name:'Step-down',size:'M',s:652,x:0,h:1.6,angle:17,table:11,land:34,deck:.5,width:7,step:12},
    bar('The long one',738,-8,'#e8452b',[['down',24]]),bar('Kinked rail',738,8,'#8e44ad',[['down',4],['flat',3],['down',4],['flat',3],['down',4]]),bar('Butter box',738,0,'#1b7fd1',[['down',9]],{w:1.8,box:true,h:.35}),
    L(812,3.2),{...S(816,-9.5),name:'Medium line',size:'M',h:1.8,angle:20,table:12,land:36,width:5.4,step:0},
    {kind:'roller',name:'Last roller',s:900,x:0,h:.8,long:16,count:1,width:18,soft:3}
  ]
};

/* ---------- The Jib Line: ledges, gaps, snow shapes, then a line through the trees ----------
   Everything here is ours. Each row has an easy way on one side and a harder one on the other, with the middle open to ride past. */
export const JIBLINE={
  name:'The Jib Line · ledges and tree jibs',
  credit:'A made-up park for ledges, gap rails, snow shapes and tree jibs.',
  length:960,finish:870,roughness:.35,ramp:8,
  grade:[[-60,3],[4,6],[30,10],[70,9],[450,9],[500,10.5],[790,10.5],[850,6],[880,2],[960,0]],
  width:[[0,30],[50,38],[450,40],[510,44],[800,44],[870,50],[960,64]],
  powder:[[505,800,12,24,1],[505,800,-24,-12,1]],
  groves:[[512,792,-20.5,-2.6,4.6],[512,792,2.6,20.5,4.6]],
  features:[
    ledge('First ledge',62,5,14),ledge('Second ledge',84,1.6,14),ledge('Third ledge',106,5,14),
    ledge('Low ledge',62,-8,10,{h:.28,w:1.4}),ledge('Long ledge',84,-8,24,{h:.45}),
    ...gap('Gap rail',150,6,'#e8452b',[['down',11]]),...gap('Gap box',150,-6,'#1b7fd1',[['down',9]],{w:.7,box:true}),
    bar('Transfer left',196,7.2,'#f2b21d',[['down',14]],{h:.5}),bar('Transfer right',206,5,'#d53b7a',[['down',14]],{h:.5,bare:true}),
    jam('Pole jam',204,-6,6.5,1.05),
    {kind:'mound',name:'Volcano',s:248,x:7,h:1.1,r:6},{kind:'mound',name:'Little volcano',s:250,x:-7,h:.7,r:5},
    {kind:'spine',name:'Dragon’s back',s:276,x:0,h:1.15,long:42,width:9},
    bar('Up box',338,7,'#23a36b',[[0,.4],[3,.4],[8,1.15],[10,1.15]],{w:.7,box:true}),bar('Close-out gap rail',336,-7,'#8e44ad',[['down',4],['flat',2],['down',5]],{h:.5}),
    ...gap('Gap to down-flat-down',384,7,'#d53b7a',[['down',4],['flat',3],['down',4]],{air:3.6}),ledge('Steel ledge',388,-7,16,{w:.7,h:.4}),
    bar('Last tube',430,5,'#51657f',[['down',12]],{w:.4,tube:true}),{kind:'mound',name:'Hip bump',s:432,x:-7,h:.9,r:5.5},
    log('Log slide',524,0,9),stump('First stump',560,3.6),stump('Second stump',574,-3.6),
    log('Left log',596,-6.5,11),jam('Leaning trunk',600,6.5,7,1.2,{colour:BARK,w:.36,...wooden}),
    log('Long log',644,0,16),stump('Third stump',684,-5,.6),log('Bent log',688,5.5,0,{parts:undefined,path:bow(8,.55,.5)}),
    ...gap('Log gap',724,-5,BARK,[['down',10]],{w:.42,...wooden}),log('Last log',756,5,12),stump('Last stump',778,-1)
  ],
  decor:{title:'THE JIB LINE',lodge:'BASE LODGE',
    signs:[[22,13,'THE JIB LINE','870 m · hop, slide, bonk','#e07a12'],[44,16,'LEDGES','Ride beside one. Hop on, hop off','#1b46d1'],[136,16,'GAPS','Pop off the lip, land on steel','#1c2433'],[234,17,'SNOW SHAPES','Bumps and a dragon’s back','#1f7a43'],[372,17,'GAPS AGAIN','A little further','#1c2433'],[500,17,'TREE JIBS','Orange tape marks each one','#e07a12'],[826,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[60,230,410],nets:[]}
};

/* ---------- The Steel Yard: every shape of rail and barrel ----------
   Rows from thin to fat, from short to long and from straight to bent, so you can feel what each one changes. All ours. */
const IN_RED='#e8452b', IN_BLUE='#1b7fd1', IN_GOLD='#f2b21d', IN_GREEN='#23a36b', IN_PINK='#d53b7a';
export const STEELYARD={
  name:'The Steel Yard · rails and barrels',
  credit:'A made-up park with rails and barrels in every length, thickness and bend.',
  length:830,finish:740,roughness:.3,ramp:8,
  grade:[[-60,3],[4,6],[30,9.5],[690,9.5],[720,6],[750,2],[830,0]],
  width:[[0,32],[50,44],[700,44],[740,50],[830,64]],
  powder:[[648,738,9,25,1],[648,738,-25,-9,1]],
  features:[
    barrel('Skinny tube',66,-14,8,.22),barrel('Tube',66,-7,8,.4),barrel('Barrel',66,0,8,.6,{colour:IN_BLUE}),barrel('Fat barrel',66,7,8,.9,{colour:IN_GOLD}),barrel('Giant barrel',66,14,8,1.2,{colour:IN_RED}),
    barrel('Long skinny tube',118,-10,16,.3),barrel('Long barrel',118,0,16,.6,{colour:IN_BLUE}),barrel('Long giant barrel',118,10,16,1.2,{colour:IN_GREEN}),
    bar('Short down-flat-down',178,-12,IN_PINK,kinks(2.5,2)),bar('Down-flat-down',178,-4,IN_PINK,kinks(4,3.5)),bar('Long flat-down',178,4,IN_GOLD,kinks(3.5,7)),bar('Big down-flat-down',178,12,IN_RED,kinks(6.5,5)),
    bar('C-rail right',246,7,IN_BLUE,[['down',11]],{curve:CURVES.c(11,-1)}),bar('S-rail',246,0,IN_GREEN,[['down',12]],{curve:CURVES.s(12)}),bar('C-rail left',246,-7,IN_BLUE,[['down',11]],{curve:CURVES.c(11,1)}),
    bar('Small elbow',300,-8,IN_GOLD,[['down',8]],{curve:CURVES.elbow(8,1)}),bar('Big elbow',300,8,IN_GOLD,[['down',12]],{curve:CURVES.elbow(12,-1,25)}),bar('Long S-rail',300,0,IN_PINK,[['down',18]],{curve:CURVES.s(18,-1)}),
    bar('Rainbow rail',362,-10,IN_PINK,bow(9,.75)),bar('Banana rail',362,-3,IN_GOLD,sag(9,.4)),bar('Wave rail',362,4,IN_BLUE,wave(14,2)),bar('Flat-down rail',362,11,IN_RED,[['flat',4],['down',7]],{h:.4}),
    bar('Four kinks',424,-9,IN_RED,[['down',3.5],['flat',3],['down',3.5],['flat',3],['down',3.5],['flat',3],['down',3.5]]),bar('Giant down-flat-down',424,0,IN_PINK,kinks(8.5,7)),bar('Long wave rail',424,9,IN_BLUE,wave(21,3)),
    ...gap('Gap to barrel',492,-8,IN_BLUE,[['down',9]],{w:.6,tube:true}),jam('Barrel jam',496,0,7,1.05,{w:.6,tube:true,colour:IN_GOLD}),...gap('Gap to rail',492,8,IN_RED,[['down',11]]),
    bar('Barrel rainbow',548,-8,IN_GREEN,bow(10,.7,.65),{w:.6,tube:true}),bar('Barrel down-flat-down',548,0,IN_BLUE,kinks(4,3.5),{w:.6,tube:true,h:.6}),bar('Barrel S',548,8,IN_PINK,[['down',12]],{w:.6,tube:true,h:.6,curve:CURVES.s(12,-1)}),
    barrel('Last long barrel',610,-6,22,.4),bar('Last long rail',610,6,IN_RED,[['down',24]])
  ],
  decor:{title:'THE STEEL YARD',lodge:'BASE LODGE',
    signs:[[24,16,'THE STEEL YARD','740 m · rails and barrels','#1c2433'],[50,19,'THIN TO FAT','Barrels from 22 cm to 1.2 m','#1b46d1'],[164,19,'KINKS','From 7 m to 18 m','#e07a12'],[232,19,'BENDS','Lean into the curve','#1f7a43'],[348,19,'WAVES','Rainbow, banana, wave','#1b46d1'],[410,19,'THE LONG ONES','Speed, then balance','#1c2433'],[480,19,'BARREL JIBS','Gap, jam, slide','#e07a12'],[704,20,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[60,300,540],nets:[]}
};

/* ---------- SWFT SNOW Academy: a wide, gentle nursery slope ----------
   The first 330 m are bare on purpose. Below them is one small jump, one bigger one, then two boxes and a rail, each with room to try again.
   The lessons in academy.js know these places by name. */
export const ACADEMY={
  name:'SWFT SNOW Academy',
  credit:'A made-up nursery slope for the lessons.',
  length:820,finish:730,roughness:.25,ramp:8,
  grade:[[-60,3],[4,6],[30,7.5],[660,7.5],[700,4],[735,1],[820,0]],
  width:[[0,40],[60,46],[700,46],[740,60],[820,64]],
  features:[
    {kind:'jump',name:'First jump',size:'XS',s:360,x:0,h:.55,angle:10.5,table:3,land:18,width:8,step:3},
    {kind:'jump',name:'Practice jump',size:'S',s:450,x:0,h:1.25,angle:18,table:7,land:28,width:7,step:7},
    bar('Learner box',560,0,'#1b7fd1',[['down',8]],{w:1.4,box:true,h:.3}),
    bar('Practice box',560,9,'#f2b21d',[['down',8]],{w:.6,box:true,h:.35}),bar('Practice rail',560,-9,'#e8452b',[['down',9]],{h:.4})
  ],
  decor:{title:'SWFT SNOW ACADEMY',lodge:'BASE LODGE',
    signs:[[24,17,'ACADEMY','Go at your own pace','#1f7a43'],[338,14,'FIRST JUMP','Small and soft','#e07a12'],[430,14,'SPINS AND GRABS','A little more air','#1b46d1'],[540,16,'BOXES AND RAILS','Hold your balance','#e07a12'],[690,17,'SLOW DOWN','The end is just below','#1f7a43']],
    guns:[80,300,520],nets:[]}
};

/* ---------- the trick runs: one jump after another, and one rail after another ----------
   Ridden from trickrun.js, which asks for a trick at each `name`. The hill gets a little steeper on the way down, so every jump is bigger than the last at the
   speed you already have, with room in between to breathe and set up. */
const hitAt=(name,size,s,[h,angle,table,land,width],step)=>({kind:'jump',name,size,s,x:0,h,angle,table,land,width,step});
const HIT={S:[1.3,19,7,28,9],M:[2,21,13,36,9],L:[2.8,24,19,42,10],XL:[3.5,26,26,52,11]};
export const JUMPRUN={school:true, // no card among the places to ride: the trick runs open it
  name:'The Jump Line',
  credit:'A made-up jump line for the trick runs.',
  length:1330,finish:1240,roughness:.2,ramp:8,
  grade:[[-60,6],[4,8],[120,8],[330,8.8],[600,10],[1100,11],[1190,6],[1230,2],[1330,0]],
  width:[[0,30],[60,34],[1180,36],[1240,52],[1330,60]],
  features:[
    hitAt('Jump 1','S',95,HIT.S,7),hitAt('Jump 2','S',200,HIT.S,7),hitAt('Jump 3','M',310,HIT.M,10),hitAt('Jump 4','M',435,HIT.M,10),
    hitAt('Jump 5','L',570,HIT.L,14),hitAt('Jump 6','L',720,HIT.L,14),hitAt('Jump 7','XL',875,HIT.XL,18),hitAt('Jump 8','XL',1040,HIT.XL,18)
  ],
  decor:{title:'THE JUMP LINE',lodge:'BASE LODGE',
    signs:[[24,15,'THE JUMP LINE','8 jumps, small to XL','#1c2433'],[76,14,'SMALL','Easy air','#1f7a43'],[290,14,'MEDIUM','More time','#1b46d1'],[545,15,'LARGE','Go big','#e07a12'],[850,15,'XL','All the time in the world','#1c2433'],[1180,16,'SLOW DOWN','The end is just below','#1f7a43']],
    guns:[150,480,820],nets:[]}
};
export const JIBRUN={school:true,
  name:'The Rail Line',
  credit:'A made-up rail line for the trick runs.',
  length:800,finish:715,roughness:.2,ramp:8,
  grade:[[-60,4],[4,6],[60,6.5],[640,6.5],[690,3],[715,1],[800,0]],
  width:[[0,30],[60,34],[680,36],[720,52],[800,60]],
  features:[
    bar('Jib 1',70,0,'#1b7fd1',[['down',10]],{w:1.4,box:true,h:.32}),bar('Jib 2',145,0,'#f2b21d',[['down',10]],{w:.6,box:true,h:.38}),
    bar('Jib 3',220,0,'#e8452b',[['down',11]],{h:.42}),barrel('Jib 4',297,0,11,.55),
    bar('Jib 5',375,0,'#1b7fd1',[['down',14]],{h:.45}),bar('Jib 6',457,0,'#e8452b',kinks(6,5),{h:.45}),
    bar('Jib 7',545,0,'#f2b21d',bow(13,.7),{w:.3,box:true})
  ],
  decor:{title:'THE RAIL LINE',lodge:'BASE LODGE',
    signs:[[24,15,'THE RAIL LINE','Boxes, rails and a tube','#1c2433'],[52,14,'BOXES','Wide and easy','#1f7a43'],[202,14,'STEEL','Stay centered','#1b46d1'],[436,14,'KINKS AND BOWS','Knees soft','#e07a12'],[668,16,'SLOW DOWN','The end is just below','#1f7a43']],
    guns:[180,420],nets:[]}
};

/* ---------- Freeway, Peak 8, Breckenridge: real ground, real metres ----------
   The hill, its bends and the halfpipe are measured (see tools/terrain.py). The jumps and rails are ours: nobody publishes the
   park crew's plans, so each one is sized for the speed this hill gives a rider who stands up and lets it run. */
export const BRECK={
  name:'Freeway, Breckenridge',land:'freeway',
  credit:'Real ground at true scale: USGS 3D Elevation Program lidar. Trail line © OpenStreetMap contributors. Jumps and rails are our own. Not affiliated with the resort.',
  length:860,finish:770,roughness:.6,ramp:9,
  powder:[[92,222,10,24,1]],
  width:[[0,30],[60,40],[110,46],[250,46],[300,40],[430,36],[600,36],[700,42],[770,60],[860,70]],
  features:[
    {kind:'jump',name:'Warm-up left',size:'S',s:58,x:5.5,h:1,angle:15,table:7,land:30,width:5},
    {kind:'jump',name:'Warm-up right',size:'S',s:58,x:-5.5,h:1,angle:15,table:7,land:30,width:5},
    {kind:'jump',name:'First booter',size:'L',s:266,x:8.5,h:2.3,angle:20,table:18,land:30,width:7},
    {kind:'jump',name:'First medium',size:'M',s:270,x:-9,h:1.8,angle:18.5,table:16,land:36,width:6},
    {kind:'jump',name:'Second booter',size:'L',s:343,x:8.5,h:3.2,angle:25,table:26,land:30,width:7},
    {kind:'jump',name:'Second medium',size:'M',s:349,x:-9,h:1.8,angle:18.5,table:16,land:48,width:6},
    bar('Down rail',458,4.5,'#e8452b',[['down',10]]),bar('Down box',458,-4.5,'#1b7fd1',[['down',9]],{w:.6,box:true}),
    bar('Down-flat-down',492,4.5,'#d53b7a',[['down',4],['flat',3],['down',4]]),bar('Wide box',492,-4.5,'#f2b21d',[['down',8]],{w:1.1,box:true}),
    bar('Long tube',528,4.5,'#51657f',[['down',16]],{w:.4,tube:true}),bar('Butter box',528,-4.5,'#23a36b',[['down',9]],{w:1.8,box:true,h:.35}),
    bar('Rainbow',570,-4.5,'#8e44ad',bow(8,.7),{w:.5,box:true}),bar('Last rail',570,4.5,'#e8452b',[['down',12]]),
    {kind:'jump',name:'Last hit',size:'M',s:648,x:0,h:1.1,angle:10.5,table:9,land:36,width:8}
  ],
  decor:{
    title:'FREEWAY',lodge:'BASE LODGE',
    signs:[[22,13,'FREEWAY','184 m down, true scale','#1f7a43'],[100,-21,'HALFPIPE','Real walls, up to 7 m','#1b46d1'],[252,19,'JUMP LINE','Speed + clean lip','#1c2433'],[428,16,'RAILS','Hold your balance','#e07a12'],[715,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[50,260,340,440,560,660],
    nets:[[8,40,-1],[270,420,1],[270,420,-1]]
  }
};

/* ---------- Superpipe: a full-size contest halfpipe, cut to the FIS rules ---------- */
export const SUPERPIPE={
  name:'Superpipe · 22 ft halfpipe',
  credit:'Built to the FIS halfpipe rules: 6.7 m (22 ft) walls, 20 m from lip to lip, 18 degrees of fall and more than 150 m of wall to ride. Not a real place.',
  length:440,finish:330,roughness:.25,
  powder:[[8,64,14,30,1],[8,64,-30,-14,1],[270,318,-24,-14,.95],[270,318,14,24,.95]],
  grade:[[-60,3],[4,6],[24,14],[62,15],[78,18],[258,18],[282,9],[322,3],[440,0]],
  width:[[0,30],[40,44],[66,66],[260,66],[300,52],[440,64]],
  features:[{kind:'pipe',name:'Superpipe',s:66,x:0,long:188}],
  decor:{title:'SUPERPIPE',lodge:'PIPE LODGE',
    signs:[[20,13,'SUPERPIPE','22 ft walls, 18 degrees','#1b46d1'],[50,17,'DROP IN','Steer at a wall, then let it run','#1c2433'],[292,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[30,120,220,300],nets:[[262,312,1],[262,312,-1]]}
};

/* ---------- Knuckle Hill: knuckles to ride and float over ----------
   Built the way it is done beside a contest big air: the ground next to the ramp is smoothed, and you ride past the jump and over the edge of its
   landing. The first two stand alone, like the rollers of a local park. How they were measured from film: docs/knuckles.md. */
export const KNUCKLES={S:{h:.9,up:11,roll:8,fall:7,step:13,width:13,pace:10},M:{h:1.3,up:14,roll:10,fall:8,step:17,width:14,pace:11},L:{h:1.7,up:17,roll:11.5,fall:9,step:20,width:13,pace:12}};
const huck=(name,s,x,size,more)=>({kind:'knuckle',name,s,x,size,...KNUCKLES[size],...more});
const beside=(name,s,x)=>({kind:'jump',name,size:'M',s,x,h:1.9,angle:21,table:10,land:36,width:5.6,step:14});
export const KNUCKLE={
  name:'Knuckle Hill · low and floaty',
  credit:'A made-up hill for knuckle hucks. The shapes come from watching contest and local park footage. Not a real place.',
  length:650,finish:560,roughness:.2,ramp:7,
  grade:[[-60,3],[4,9],[22,14],[52,12],[84,5],[120,5],[235,4.5],[300,3.4],[360,2.2],[470,1.6],[545,3],[575,1],[650,0]],
  width:[[0,30],[50,40],[470,42],[560,52],[650,60]],powder:[[96,150,9,19,.95],[290,356,14,20,.95],[400,456,-20,-9,.95]],
  features:[huck('First knuckle',82,0,'S'),huck('Wide knuckle',160,0,'M',{width:20}),
    huck('The knuckle',260,6.5,'L'),beside('Big air',262,-8),
    huck('Second knuckle',368,-6.5,'L'),beside('Second big air',370,8),
    huck('Last knuckle',470,0,'M',{width:20})],
  decor:{title:'KNUCKLE HILL',lodge:'BASE LODGE',
    signs:[[22,13,'KNUCKLE HILL','Low, slow and floaty','#e07a12'],[60,16,'FIRST KNUCKLE','Pop just before it rolls over','#1b46d1'],[236,18,'THE KNUCKLE','Left past the ramp, or hit the jump','#1c2433'],[526,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[60,220,340,450],nets:[[236,318,1],[236,318,-1],[344,426,1],[344,426,-1]]}
};

/* Big SNOW American Dream, New Jersey. The drop, the length and the steepest and flattest parts are the venue's own figures. Where things
   are follows its park map: Northern Lights park down the wall under the quad, Switchback beside it, and half way down the hall opens out
   for the two learner slopes. The obstacles are ours, at real sizes. See docs/indoor-park.md for sources and what is estimated. */
const percent=p=>Math.atan(p/100)/rad;
const BLUE='#1668c4', NAVY='#1d3f7a';
export const INDOOR={
  name:'Big SNOW · New Jersey',
  credit:'Indoor snow, 49 m (160 ft) down in 300 m. Laid out from the venue’s park map and photos; the steepness between top and bottom is estimated and the obstacles are our own. Not affiliated with the venue.',
  length:380,finish:300,roughness:.14,ramp:8,lanes:[['Park · flow',10],['Park · steel',17],['Switchback',-3]],
  width:[[0,46],[380,46]],
  grade:[[-60,3],[0,percent(8)],[26,percent(26)],[67.24,percent(26)],[168,percent(14)],[264,percent(9.5)],[300,percent(3)],[315,0],[380,0]],
  features:[
    bar('Welcome box',36,10,BLUE,[['down',8]],{w:.6,box:true,solid:true,h:.4}),
    {kind:'jump',name:'Two-way jump',s:84,x:10,size:'S',h:1.1,angle:16,table:6,land:24,width:5},
    bar('The wedge',146,10,BLUE,[[0,1],[5.5,.42],[8.5,.42]],{w:.6,box:true,solid:true}),
    bar('Butter box',192,10,NAVY,[['down',8]],{w:1.8,box:true,solid:true,h:.35}),
    bar('Last tube',238,10,BLUE,[['down',9]],{w:.4,tube:true}),
    bar('Down bar',36,17,BLUE,[['down',9]]),
    bar('Down-flat-down',84,17,NAVY,[['down',4],['flat',3],['down',4]]),
    bar('Rainbow box',134,17,BLUE,bow(8,.7),{w:.5,box:true}),
    bar('Long rail',184,17,'#23272d',[['down',12]]),
    bar('Down-flat box',236,17,NAVY,[['down',5],['flat',3]],{w:.6,box:true,solid:true}),
    {kind:'banks',name:"Lil’ Dipper",s:184,x:-15.6,h:1,long:27,count:3.5,width:12,swing:2.6}
  ],
  decor:{indoor:true,title:'BIG SNOW',lodge:'WARM UP LODGE',see:430,
    // The hall is narrow at the top. At `step` its left wall moves out from `left` to the full width. Nets are [from, to, across].
    hall:{step:166,left:-9,lift:4.5,quad:{from:-7,to:312},nets:[[176,292,-8.6]],belts:[[178,292,-21.7],[178,290,-7.6]]},
    signs:[[16,20.6,'◆ NORTHERN LIGHTS','Jumps and rails','#17191d'],[16,-7.2,'■ SWITCHBACK','Open slope','#1d5fb8'],[174,-12,'● LIL’ DIPPER','Banked turns','#23804a'],[180,-5.6,'● PERFECT SLOPE','Easy does it','#23804a']],
    guns:[],nets:[]}
};

/* ---------- full mountain runs: top of the lift to the base, real ground, real metres ----------
   Same rule as Freeway: the hill is measured, the jumps and rails are ours, and each jump is sized for the speed the hill gives
   there. At Killington the halfpipe walls and the rolls you fly off on Dream Maker are in the survey, so nothing is built on them. */
const SURVEY='Real ground at true length, drop and steepness: USGS 3D Elevation Program lidar. Big turns are drawn gentler than they are. Trail line © OpenStreetMap contributors. Jumps and rails are our own. Not affiliated with the resort.';
const hit=(name,size,s,x,h,angle,table,land,width)=>({kind:'jump',name,size,s,x,h,angle,table,land,width});
export const PARKCITY={
  name:'PayDay, Park City',land:'payday',credit:SURVEY,
  length:1915,finish:1822,roughness:.6,ramp:9,
  powder:[[760,975,4,24,1],[760,975,-24,-13,.55]],
  width:[[0,30],[60,36],[400,40],[620,46],[960,46],[1120,40],[1500,38],[1640,34],[1720,30],[1822,44],[1915,60]],
  features:[
    {kind:'roller',name:'Morning rollers',s:70,x:0,h:.6,long:14,count:3,width:14,soft:3},
    hit('Warm-up left','S',168,5.5,.7,13,4,17,5),hit('Warm-up right','S',168,-5.5,.85,15,4.5,18,5),
    bar('Flat box',318,5,'#1b7fd1',[['down',8]],{w:.6,box:true}),bar('First rail',318,-5,'#e8452b',[['down',9]]),
    bar('First tube',352,5,'#51657f',[['down',10]],{w:.4,tube:true}),bar('Down-flat box',352,-5,'#f2b21d',[['down',5],['flat',3]],{w:.6,box:true}),
    hit('Silver medium','M',470,-9,2,20,16,42,6),hit('Silver booter','L',470,8,2.9,23,26,30,7),
    hit('Second medium','M',560,-9,1.6,17,16,48,6),hit('Second booter','L',560,8,2.3,20,26,30,7),
    {kind:'roller',name:'Big roller',s:690,x:0,h:1,long:22,count:1,width:20,soft:3},
    bar('Long tube',1012,6.5,'#51657f',[['down',18]],{w:.4,tube:true}),bar('Butter box',1012,0,'#23a36b',[['down',9]],{w:1.8,box:true,h:.35}),bar('Kinked rail',1012,-6.5,'#8e44ad',[['down',4],['flat',3],['down',4],['flat',3],['down',4]]),
    bar('Down-flat-down',1056,6.5,'#d53b7a',[['down',4.5],['flat',3.5],['down',4.5]]),bar('Rainbow',1056,0,'#1b7fd1',bow(8,.7),{w:.5,box:true}),bar('Garden rail',1056,-6.5,'#e8452b',[['down',12]]),
    hit('Creek medium','M',1215,-7,2,20,16,48,6),hit('Creek booter','L',1215,7.5,2.6,21.5,24,36,7),
    hit('Town booter','L',1318,5,2.4,18,16,44,8),
    bar('Down rail',1430,5,'#e8452b',[['down',12]]),bar('Down box',1430,-5,'#f2b21d',[['down',9]],{w:.6,box:true}),
    bar('Town tube',1468,5,'#51657f',[['down',12]],{w:.4,tube:true}),bar('Town box',1468,-5,'#1b7fd1',[['down',4],['flat',3],['down',4]],{w:.6,box:true}),
    hit('Last hit','M',1545,2,1.6,17,16,48,8)
  ],
  decor:{
    see:1050,title:'PAYDAY',lodge:'BASE LODGE',
    signs:[[24,13,'PAYDAY','1.8 km · 382 m down','#1f7a43'],[150,16,'WARM UP','Look before you leap','#e07a12'],[452,18,'JUMP LINE','Speed + clean lip','#1c2433'],[780,21,'THE FACE','Wide open. Big turns','#1b46d1'],[995,19,'JIB GARDEN','Hold your balance','#e07a12'],[1195,18,'CREEK LINE','Steep landings','#1c2433'],[1700,15,'TO TOWN','Slow zone ahead','#1f7a43']],
    guns:[60,280,440,640,900,1080,1290,1500,1660],
    nets:[[1150,1500,-1],[1640,1800,1]]
  }
};
export const KILLINGTON={
  name:'Dream Maker and superpipe, Killington',land:'dreammaker',credit:SURVEY,
  length:1780,finish:1690,roughness:.6,ice:.55,ramp:9,
  powder:[[64,250,-18,-5,1],[1470,1640,8,21,.6]],
  width:[[0,30],[60,34],[260,34],[320,26],[480,28],[560,30],[1000,32],[1400,32],[1480,40],[1650,40],[1690,46],[1780,60]],
  features:[
    bar('Top rail',462,4.5,'#e8452b',[['down',10]]),bar('Top box',462,-4.5,'#1b7fd1',[['down',9]],{w:.6,box:true}),
    bar('Second tube',498,4.5,'#51657f',[['down',10]],{w:.4,tube:true}),bar('Second box',498,-4.5,'#f2b21d',[['down',8]],{w:1.1,box:true}),
    hit('Dream medium','M',590,-6,2,20,16,30,5),hit('Dream booter','L',590,6,2.9,23,18,30,6),
    bar('Long tube',668,5,'#51657f',[['down',18]],{w:.4,tube:true}),bar('Butter box',668,-5,'#23a36b',[['down',9]],{w:1.8,box:true,h:.35}),
    hit('Bear hit','M',744,0,2,20,16,42,8),
    hit('Bear medium','M',862,-6,2,20,16,48,5),hit('Bear booter','L',862,6,3.2,25,20,30,6),
    bar('Rainbow',1016,5,'#8e44ad',bow(9,.8),{w:.5,box:true}),bar('Down-flat-down',1016,-5,'#d53b7a',[['down',4.5],['flat',3.5],['down',4.5]]),
    bar('Down rail',1056,5,'#e8452b',[['down',12]]),bar('Kinked box',1056,-5,'#1b7fd1',[['down',4],['flat',3],['down',4]],{w:.6,box:true}),
    hit('Pipe side','S',1192,-5.5,1,15,9,36,5),hit('Pipe side big','M',1192,5.5,2,20,14,30,5),
    hit('Last booter','L',1266,0,1.9,17,12,40,8)
  ],
  decor:{
    see:1050,title:'DREAM MAKER',lodge:'BASE LODGE',
    signs:[[22,13,'SKYE PEAK','1.7 km · 442 m down','#1f7a43'],[70,16,'HEADWALL','Steep. Make big turns','#1c2433'],[280,14,'CAT TRACK','The ground drops away','#e07a12'],[575,15,'DREAM MAKER','Jumps and rails','#1b46d1'],[1095,16,'NATURAL KICKER','It is in the hill','#e07a12'],[1445,18,'SUPERPIPE','Real walls','#1b46d1'],[1655,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[50,200,380,560,720,900,1080,1240,1400,1660],
    nets:[[300,460,1],[300,460,-1],[1300,1440,-1]]
  }
};
export const STEEP={
  name:'Superstar, Killington',land:'superstar',credit:SURVEY,
  length:1030,finish:940,roughness:.6,ice:.8,ramp:9,
  powder:[[590,850,-20,-3,1],[60,165,6,19,.55]],
  width:[[0,30],[60,36],[500,38],[700,36],[880,36],[940,50],[1030,60]],
  features:[
    hit('First drop','M',196,7,1.4,12,12,42,6),hit('First roll','S',196,-7,0.8,13,9,48,6),
    {...hit('Star booter','L',396,0,3.8,18,28,34,8),deck:3.8,kick:1.5}, // about 2.1 s in the air with a clean pop, like the big jumps in our reference footage
    {kind:'roller',name:'Headwall roller',s:540,x:0,h:.7,long:26,count:1,width:20,soft:3}
  ],
  decor:{
    see:1050,title:'SUPERSTAR',lodge:'BASE LODGE',
    signs:[[22,13,'SUPERSTAR','361 m down in 940 m','#1c2433'],[176,17,'FIRST DROP','You will be fast','#e07a12'],[374,17,'STAR BOOTER','Speed + clean lip','#1c2433'],[600,17,'THE HEADWALL','27 degrees. Make turns','#1b46d1'],[890,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],
    guns:[40,140,300,460,620,780,900],
    nets:[[60,360,1],[580,860,1],[580,860,-1]]
  }
};
/* ---------- Ruka, Kuusamo, Finland: floodlit night runs from the top of the fell, real ground, real metres ----------
   Same rule again: the hill is measured, the jumps and rails are ours. The real slope 14 is Ruka Park, so that is where most of them are.
   `night` turns on the floodlights and the dark sky, `laden` gives the narrow spruces of the north their heavy winter snow. */
const RUKA='Real ground at true length, drop and steepness: ArcticDEM (CC BY 4.0), DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976 and 2129685. Big turns are drawn gentler than they are. Trail lines © OpenStreetMap contributors. Jumps, rails and light poles are our own. Not affiliated with the resort.';
const north={see:760,night:true,laden:true,lodge:'RUKA VALLEY'};
export const RUKAFIS={
  name:'Ruka by night · FIS slope',land:'rukafis',credit:RUKA,
  length:730,finish:640,roughness:.4,ramp:9,
  powder:[[70,190,8,18,.6],[300,410,-18,-9,1]],
  width:[[0,30],[60,36],[200,40],[380,36],[430,32],[560,34],[640,46],[730,60]],
  features:[
    hit('Summit hit','S',84,-6,1,15,5,30,5),
    hit('Shelf jump','M',442,0,1.3,12,10,38,8)
  ],
  decor:{...north,title:'RUKA 492 m',lodge:'RUKA VILLAGE',
    signs:[[22,13,'SLOPE 4 · FIS','170 m down in 640 m','#1c2433'],[96,17,'THE FACE','26 degrees. Make turns','#1c2433'],[420,17,'SHELF JUMP','Speed + clean lip','#e07a12'],[590,19,'TO THE VILLAGE','Slow zone ahead','#1f7a43']],
    guns:[40,130,220,320,420,520,600],nets:[[110,330,1],[110,330,-1],[440,600,-1]]}
};
export const RUKAVUOSSELI={
  name:'Ruka by night · Vuosseli',land:'rukavuosseli',credit:RUKA,
  length:1040,finish:950,roughness:.5,ramp:9,
  powder:[[60,240,12,22,1],[560,680,-22,-13,.6]],
  width:[[0,32],[60,44],[400,46],[640,42],[860,42],[950,50],[1040,66]],
  features:[
    hit('Left table','M',138,-8,2,20,12,30,6),hit('Right table','S',138,8,1,15,7,36,5),
    hit('Vuosseli medium','M',326,-8,1.6,17,16,48,6),hit('Vuosseli booter','L',326,8,1.9,17,13,40,7),
    {kind:'roller',name:'Midway rollers',s:470,x:0,h:.8,long:18,count:3,width:18,soft:3},
    bar('Flat box',628,5,'#1b7fd1',[['down',8]],{w:.6,box:true}),bar('Flat rail',628,-5,'#e8452b',[['down',10]]),
    bar('Down-flat-down',664,5,'#d53b7a',[['down',4],['flat',3],['down',4]]),bar('Tube',664,-5,'#51657f',[['down',12]],{w:.4,tube:true}),
    hit('Valley hit','M',806,0,2,20,12,30,8)
  ],
  decor:{...north,title:'RUKA 492 m',
    signs:[[22,14,'SLOPE 24 · VUOSSELI','950 m · 168 m down','#1b46d1'],[118,21,'WARM UP','Look before you leap','#e07a12'],[306,21,'JUMP LINE','Speed + clean lip','#1c2433'],[610,20,'JIB GARDEN','Hold your balance','#e07a12'],[895,20,'TO THE VALLEY','Slow zone ahead','#1f7a43']],
    guns:[60,220,400,560,720,880],nets:[[880,930,1]]}
};
// Black steel and black boxes, buried up to the shoulders in snow. One rainbow is the only colour in the park.
export const RUKAPARK={
  name:'Ruka by night · Ruka Park',land:'rukapark',credit:RUKA,
  length:708,finish:618,roughness:.35,ramp:9,
  powder:[[180,300,-22,-15,1],[420,560,-22,-15,.6]],
  width:[[0,30],[50,38],[120,44],[560,44],[618,50],[708,62]],
  features:[
    bar('Top box',40,5,'#15171a',[['down',8]],{w:.9,box:true,bank:true}),bar('Top rail',40,-5,'#17191c',[['down',9]],{h:.4}),
    hit('Park medium','M',132,-8,2,20,8,30,6),hit('Park booter','L',132,8,1.4,18,7,30,7),
    hit('Second medium','M',252,-8,1.05,12.5,8,34,6),hit('Second booter','L',252,8,1.8,18,11,34,7),
    {kind:'mound',name:'Whale',s:342,x:15,h:2.1,r:6.5,lamp:true},{kind:'mound',name:'Big whale',s:438,x:14.3,h:4.3,r:7.6,full:1.25,lamp:[-3,17,8.5]},
    bar('Long tube',338,7,'#101113',[['down',16]],{w:.5,tube:true,bank:true}),bar('Butter box',338,0,'#15171a',[['down',9]],{w:1.8,box:true,h:.35,bank:true}),bar('Down-flat-down',338,-7,'#17191c',[['down',4.5],['flat',3.5],['down',4.5]]),
    bar('Kinked box',380,7,'#15171a',[['down',4],['flat',3],['down',4]],{w:.6,box:true,bank:true}),bar('Second rail',380,-7,'#17191c',[['down',10]]),
    bar('Rainbow',416,-6,'#8e44ad',bow(9,.8),{w:.5,box:true}),bar('Down tube',416,6,'#101113',[['down',12]],{w:.6,tube:true,bank:true}),
    hit('Last medium','M',476,-8,2,20,14,30,6),hit('Last booter','L',476,8,3.2,25,18,30,7),
    hit('Money hit','M',552,0,1.1,13,7,30,8)
  ],
  decor:{...north,title:'RUKA PARK',
    signs:[[20,13,'SLOPE 14 · RUKA PARK','618 m · 112 m down','#1c2433'],[114,20,'JUMP LINE','Speed + clean lip','#e07a12'],[322,20,'JIB GARDEN','Hold your balance','#1b46d1'],[458,20,'LAST SET','Go big','#e07a12'],[590,21,'TO THE LIFT','Slow zone ahead','#1f7a43']],
    guns:[70,200,310,440,540],nets:[[120,300,-1],[470,580,-1]]}
};
export const RUKALONG={
  name:'Ruka by night · Ahonlaita',land:'rukalong',credit:RUKA,
  length:1270,finish:1180,roughness:.5,ramp:9,
  powder:[[90,260,9,17,.6],[500,640,-17,-8,1],[840,960,8,17,1]],
  width:[[0,30],[60,34],[420,36],[700,36],[1100,36],[1180,48],[1270,62]],
  features:[
    {kind:'roller',name:'Fell rollers',s:60,x:0,h:.6,long:15,count:3,width:14,soft:3},
    hit('First side hit','S',196,-6,1,15,9,36,5),
    {kind:'roller',name:'Big roller',s:300,x:0,h:.9,long:22,count:1,width:18,soft:3},
    bar('Butter box',430,-4,'#23a36b',[['down',9]],{w:1.8,box:true,h:.35}),bar('Forest tube',430,4,'#51657f',[['down',12]],{w:.4,tube:true}),
    hit('Forest medium','M',530,5,2,20,12,36,6),
    {kind:'roller',name:'Low rollers',s:660,x:0,h:.7,long:17,count:2,width:18,soft:3},
    hit('Forest table','M',746,0,2,20,12,30,7),
    bar('Lonely rail',905,-4,'#e8452b',[['down',14]]),bar('Lonely box',905,4,'#1b7fd1',[['down',4],['flat',3],['down',4]],{w:.6,box:true}),
    hit('Valley hit','S',1050,3,1,15,5,30,6)
  ],
  decor:{...north,title:'RUKA 492 m',
    signs:[[22,13,'SLOPE 27 · AHONLAITA','1.2 km · 167 m down','#1f7a43'],[410,17,'BUTTER BOX','Hold your balance','#e07a12'],[512,17,'FOREST LINE','Speed + clean lip','#1c2433'],[1125,18,'TO THE VALLEY','Slow zone ahead','#1f7a43']],
    guns:[50,240,460,640,840,1020],nets:[[330,420,1],[960,1040,1]]}
};
/* Every other slope on Ruka's map. Its ground, jumps, rails and powder are in its own file in land/, set out by tools/features.mjs. */
const WIDE={green:46,blue:36,red:40,black:36,free:34,park:42}, INK={green:'#1f7a43',blue:'#1b46d1',red:'#c9281c',black:'#1c2433',free:'#a86400',park:'#7a35bb'};
const slope=([id,no,title,level,finish,fall,top])=>{
  const w=/^The way|^Talvi/.test(title)?28:WIDE[level], sign=(no?`SLOPE ${no} · `:'')+title.toUpperCase();
  return {name:'Ruka by night · '+title,land:id,credit:RUKA,length:finish+90,finish,ramp:9,
    roughness:level==='free'?1:level==='black'?.6:.45,width:[[0,Math.min(w,32)],[50,w],[finish-50,w],[finish,w+10],[finish+90,62]],
    decor:{...north,title:`RUKA ${top} m`,lodge:['ruka1','ruka2','ruka3','ruka4b','ruka5','ruka7','ruka8','ruka8b','ruka9'].includes(id)?'RUKA VILLAGE':/3[1-79]/.test(id)?'RUKA MASTO':'RUKA VALLEY',
      signs:[[22,13,sign,`${finish} m · ${fall} m down`,INK[level]],[finish-55,w/2+1,'SLOW DOWN','The lift is just below','#1f7a43']],
      guns:level==='free'?[]:Array.from({length:Math.floor((finish-60)/150)},(_,i)=>60+i*150),nets:[]}};
};
/* ---------- Tremblant, Quebec, Canada: every named trail on all four sides, real ground, real metres ----------
   The lidar shows the trees too, so the width of each trail is measured as well. It is in the trail's own file in land/, as are the jumps,
   rails, moguls and powder set out by tools/features.mjs. Those are ours, but the four snowparks are on the trails where they really are. */
const TREMBLANT='Real ground at true length, drop, steepness and width: HRDEM Mosaic. Contains information licensed under the Open Government Licence – Canada (Natural Resources Canada). Big turns are drawn gentler than they are.\nTrail lines: © OpenStreetMap contributors (ODbL). Jumps and rails are our own. Not made by or with the resort.';
const FOOT={South:'TREMBLANT VILLAGE',North:'NORTH SIDE',Edge:'THE EDGE',Soleil:'VERSANT SOLEIL'}, SHADE={green:'#1f7a43',blue:'#1b46d1',black:'#1c2433',double:'#1c2433'};
const trail=([id,no,title,level,finish,fall,top,,side,kind])=>({name:'Tremblant · '+title,land:id,credit:TREMBLANT,length:finish+90,finish,ramp:9,roughness:kind==='glade'?1:level==='double'?.6:.45,ice:kind==='glade'?0:.6,
  decor:{see:760,title:`TREMBLANT ${top} m`,lodge:FOOT[side],
    signs:[[Math.min(22,finish/4),11,(no?no+' · ':'')+title.toUpperCase(),`${finish} m · ${fall} m down`,kind==='park'?'#e07a12':SHADE[level]],...(finish>200?[[finish-55,14,'SLOW DOWN','The end is just below','#1f7a43']]:[])],
    guns:kind==='glade'?[]:Array.from({length:Math.max(0,Math.floor((finish-60)/150))},(_,i)=>60+i*150),nets:[]}});
/* ---------- resorts made by tools/resort.mjs ----------
   Adding one takes an entry in tools/resorts.json and one command. See docs/adding-a-resort.md. */
const GROUND={usgs:'U.S. Geological Survey, 3D Elevation Program.',canada:'HRDEM Mosaic. Contains information licensed under the Open Government Licence – Canada (Natural Resources Canada).'};
const SIZE={S:'Small park',M:'Medium park',L:'Large park',XL:'Expert park',pipe:'22 ft halfpipe'};
// The parks laid out by hand in tools/venues.mjs, and what we know about each. Contests at Buttermilk ride big air and the pipe under lights.
const LAID={
  bttrslopestyle:'Laid out like the January contests held here: three rail sections, then three jumps. Its length and the 23 m (75 ft) last gap are published; the other sizes are ours.',
  bttrbigair:'The last jump of the contest course by itself, with its published 23 m (75 ft) gap.',
  bttrsuperpipe:'In the trench the real pipe is cut into, at its published 173 m (567 ft) and 6.7 m (22 ft) walls.',
  copppipedream:'The park says small and medium jumps, rails and a 13 ft halfpipe. Where it runs is our estimate.',
  copppeacepark:'Where it runs and what is in it are our estimate.',
  copploverlylane:'A rail park on Loverly Lane, right after Central Park. The rails are ours.'
}, LIT=['bttrbigair','bttrsuperpipe'];
const resort=r=>([id,,title,level,finish,fall,top,,side,kind,,size])=>({name:r.name+' · '+title,land:id,length:finish+90,finish,ramp:9,roughness:kind==='glade'||kind==='bowl'?1:level==='double'?.6:.45,
  credit:`Real ground at true length, drop and steepness: ${GROUND[r.ground]} Tree lines: Meta and World Resources Institute (CC BY 4.0). Big turns are drawn gentler than they are.\nTrail lines: © OpenStreetMap contributors (ODbL). Jumps, rails and pipes are our own. Not made by or with the resort${LAID[id]?' or any contest':''}.${LAID[id]?'\n'+LAID[id]:''}`,
  decor:{see:760,...(LIT.includes(id)?{night:true}:{}),title:`${r.name.toUpperCase()} ${top} m`,lodge:(r.sides[side]||side).toUpperCase(),
    signs:[[Math.min(22,finish/4),11,title.toUpperCase(),size?SIZE[size]:`${finish} m · ${fall} m down`,size?'#e07a12':SHADE[level]],...(finish>200?[[finish-55,14,'SLOW DOWN','The end is just below','#1f7a43']]:[])],
    guns:kind==='glade'||kind==='bowl'?[]:Array.from({length:Math.max(0,Math.floor((finish-60)/150))},(_,i)=>60+i*150),nets:[]}});
const JOINS=Object.assign({},OLD_JOINS,...RESORTS.map(r=>r.joins)), SKIP=Object.assign({},OLD_SKIP,...RESORTS.map(r=>r.skip));
const OWN={rukafis:RUKAFIS,rukavuosseli:RUKAVUOSSELI,rukapark:RUKAPARK,rukalong:RUKALONG};
// Every trail by itself, from its own start to its own end.
// Whole mountains you can ride anywhere, made by tools/roam.py: the resort, and the trail you start on.
const ROAM={copper:'coppandysencore',buttermilk:'bttrridgetrail',bigbear:'bigbsummitrun',mammoth:'mammstumpalley',breckenridge:'brec4oclock',keystone:'keysschoolmarm',parkcity:'pctyhomerun',tremblant:'trembeauvallonhaut',ruka:'rukavuosseli'};
const WILDS=' The paths through the woods and the cabins are made up.\nThe land around: Terrain Tiles on AWS. Peak names: © OpenStreetMap contributors (ODbL).';
// The land around each mountain, made by tools/wild.py. Neighbours share one piece, so you can go from one to the other.
export const AROUND={copper:'wildsummit',breckenridge:'wildsummit',keystone:'wildsummit',buttermilk:'wildaspen',bigbear:'wildbigbear',mammoth:'wildmammoth',parkcity:'wildparkcity',tremblant:'wildtremblant',ruka:'wildruka'};
const roam=([id,start])=>{const r=RESORTS.find(r=>r.id===id);if(!r)return whole[id](start);return [r.prefix+'roam',{name:r.name+' · Free roam',land:r.prefix+'roam',around:AROUND[id],open:true,start,length:r.size[1],finish:r.size[1]+1e3,
  credit:`Real ground at true height, distance and steepness: ${GROUND[r.ground]} Tree cover: Meta and World Resources Institute (CC BY 4.0).\nTrails and lifts: © OpenStreetMap contributors (ODbL). Side hits are our own.${WILDS} Not made by or with the resort.`,
  decor:{see:950,title:r.name.toUpperCase(),lodge:r.name.toUpperCase(),signs:[],guns:[],nets:[]}}];};
// Tremblant and Ruka were built before the others, from files of their own.
const whole={
  tremblant:start=>['tremroam',{name:'Tremblant · Free roam',land:'tremroam',around:AROUND.tremblant,open:true,start,length:4688,finish:5688,
    credit:`Real ground and trees at true height, distance and steepness: HRDEM Mosaic. Contains information licensed under the Open Government Licence – Canada (Natural Resources Canada).\nTrails and lifts: © OpenStreetMap contributors (ODbL). Side hits are our own.${WILDS} Not made by or with the resort.`,
    decor:{see:950,title:'TREMBLANT',lodge:'TREMBLANT',signs:[],guns:[],nets:[]}}],
  ruka:start=>['rukaroam',{name:'Ruka by night · Free roam',land:'rukaroam',around:AROUND.ruka,open:true,start,length:2872,finish:3872,
    credit:`Real ground at true height, distance and steepness: ArcticDEM (CC BY 4.0), DEMs provided by the Polar Geospatial Center under NSF-OPP awards 1043681, 1559691, 1542736, 1810976 and 2129685. Tree cover: Meta and World Resources Institute (CC BY 4.0).\nTrails and lifts: © OpenStreetMap contributors (ODbL). Side hits and light poles are our own.${WILDS} Not affiliated with the resort.`,
    decor:{see:950,night:true,laden:true,title:'RUKA',lodge:'RUKA',signs:[],guns:[],nets:[]}}]
};
export const TRAIL={laps:MOUNTAIN,jibline:JIBLINE,steelyard:STEELYARD,foundry:CITY,newyork:NEWYORK,hollow:TOWN,needle:NEEDLE,academy:ACADEMY,jumprun:JUMPRUN,jibrun:JIBRUN,superpipe:SUPERPIPE,knuckle:KNUCKLE,freeway:BRECK,payday:PARKCITY,dreammaker:KILLINGTON,superstar:STEEP,...Object.fromEntries(SLOPES.map(t=>[t[0],OWN[t[0]]||slope(t)])),...Object.fromEntries(TRAILS.map(t=>[t[0],trail(t)])),...Object.fromEntries(RESORTS.flatMap(r=>r.trails.map(t=>[t[0],resort(r)(t)]))),...Object.fromEntries(Object.entries(ROAM).map(roam)),bigsnow:INDOOR};

/* Made-up mountains, worked out in peaks.js. You ride them anywhere, like free roam. Being made up, they can be kinder than real snow: `float` is
   how much of the real pull of gravity there is in the air, and `cushion` how many times harder you can come down. */
export const PEAKS=[
  {id:'heli',name:'Cloudbreak',place:'made-up backcountry, by helicopter',run:'heliroam',about:'Nothing but snow, rock and trees. Fly up above the clouds with your crew, pick a line and drop in.'},
  {id:'mall',name:'The Mall',place:'made up: seven floors, all downhill',run:'mallroam',about:'Closing time. Ride from the rooftop car park to the way out, through the food court, round the fountain and past the arcade. One wing has been shut for years, and there is something behind the walls.'},
  {id:'toys',name:'The Toy Store',place:'made up: you are toy size',run:'toyroam',about:'You are as small as a toy. Ride from the top shelf to the shop window, under the train, past the bears and through Santa’s workshop.'},
  {id:'leviathan',name:'Leviathan Peak',place:'a made-up giant',run:'levroam',about:'Three peaks on one hill, on the bones of something enormous. Each has a race with hidden shortcuts, a slopestyle, a superpipe, one huge jump and a wild side.'},
  {id:'cinder',name:'Cinderhead',place:'a made-up volcano',run:'cinroam',about:'Ride over a vent and it blows you into the sky. Jump the cracks of lava, or get hot feet.'},
  {id:'tilt',name:'Tilt',place:'a made-up pinball mountain',run:'tiltroam',about:'A pinball table you ride down at night. Bumpers throw you, wires carry you, and the targets are there to be smashed.'},
  {id:'moon',name:'Low Moon',place:'made up, a third of the pull',run:'moonroam',about:'Everything floats. The big jumps carry you well over a hundred metres, and jets push you higher on the way.'},
  {id:'sugar',name:'Sugarfall',place:'a made-up mountain of sweets',run:'sugroam',about:'Land on the jelly any way up and it throws you back into the air. Then try the cannon.'}
];
// `events` are the races you can enter here (contest.js): `trail` is the title of the way they run down.
TRAIL.levroam={name:'Leviathan Peak · Ride anywhere',events:[
    {id:'crown-run',title:'Crown Run',about:'The Skull, top to bottom. Steep, narrow and full of teeth.',trail:'Crown Run'},
    {id:'ribcage',title:'Ribcage',about:'The Ribs, flat out through a cage of bone.',trail:'Ribcage'},
    {id:'tailspin',title:'Tailspin',about:'The Tail. Wide swings and one huge jump into the village.',trail:'Tailspin'}],
  land:'levroam',open:true,start:'levrace3',length:10500,finish:11500,float:.85,cushion:2.6,
  credit:'A made-up mountain: 10 km long and 2,800 m down. Jumps this big would hurt you on real snow, so here the landings are softer and you hang a little longer.',
  decor:{see:760,far:2300,made:true,time:'evening',title:'LEVIATHAN PEAK',lodge:'TAIL END',signs:[],guns:[],nets:[]}};
{
  const made=(run,name,start,length,feel,credit,decor)=>{TRAIL[run]={name:name+' · Ride anywhere',land:run,open:true,start,length,finish:length+1000,...feel,credit:'A made-up mountain. '+credit,decor:{see:760,far:2300,made:true,title:name.toUpperCase(),signs:[],guns:[],nets:[],...decor}};};
  made('cinroam','Cinderhead','cinerupt',4960,{float:.85,cushion:3},'Real lava is not for riding on.',{time:'ember',look:'ash',lodge:'THE FURNACE'});
  made('tiltroam','Tilt','tilttable',5120,{float:.85,cushion:3},'Bumpers, wires and targets, lit up all night.',{night:true,look:'felt',lodge:'THE DRAIN'});
  made('moonroam','Low Moon','moonorbit',5600,{float:.38,cushion:4},'Things fall at a little over a third of the speed they do at home, which is still twice as fast as on the real moon.',{time:'space',look:'dust',lodge:'SILENT SEA'});
  made('sugroam','Sugarfall','sugrush',5224,{float:.85,cushion:3},'Please don’t lick the rails.',{time:'candy',look:'icing',lodge:'THE COOKIE JAR'});
}

// Backcountry: nothing is built up here, the snow and the pull are the real ones, and a helicopter takes you up (`heli`, heliski.js).
TRAIL.heliroam={name:'Cloudbreak · Ride anywhere',heli:true,land:'heliroam',open:true,start:'heliglacier',length:4200,finish:5200,float:1,cushion:1,
  credit:'A made-up mountain, about 1,450 m from top to bottom. On a real one you need a guide, avalanche gear and the training to use it.',
  decor:{see:760,far:2300,made:true,wild:true,time:'morning',title:'CLOUDBREAK',lodge:'THE HANGAR',signs:[],guns:[],nets:[]}};

TRAIL.mallroam={name:'The Mall · Ride anywhere',events:[{id:'black-friday',title:'Black Friday',about:'Rooftop to the way out. First one there gets the bargain.',trail:'Black Friday'}],
  land:'mallroam',open:true,start:'mallrace',length:4338,finish:5338,float:.85,cushion:3,credit:'A made-up world. No refunds.',
  decor:{see:760,far:2300,made:true,time:'mall',look:'mall',title:'THE MALL',lodge:'CUSTOMER SERVICE',signs:[],guns:[],nets:[]}};
TRAIL.toyroam={name:'The Toy Store · Ride anywhere',events:[{id:'big-dash',title:'The Big Dash',about:'Top shelf to shop window, through every department.',trail:'The Big Dash'}],
  land:'toyroam',open:true,start:'toyrace',length:4338,finish:5338,float:.85,cushion:3,credit:'A made-up world. No toys were harmed: they get up again.',
  decor:{see:760,far:2300,made:true,time:'toys',look:'toys',title:'THE TOY STORE',lodge:'THE CHECKOUT',signs:[],guns:[],nets:[]}};

/* What you ride: from the top of the trail you pick, on through every trail below it, to the one finish at the foot of the mountain. */
const LAST=new Map([...SLOPES,...TRAILS,...RESORTS.flatMap(r=>r.trails)].map(t=>[t[0],t]));
function descent(id,legs=[{id,at:0,s:0}],more){
  for(let to;to=JOINS[legs.at(-1).id];){const l=legs.at(-1);legs.push({id:to[0],at:to[1],s:l.s+TRAIL[l.id].finish-EARLY-l.at});}
  if(legs.length<2)return TRAIL[id];
  for(const l of legs)Object.assign(l,{title:LAST.get(l.id)[2],no:LAST.get(l.id)[1]});
  const last=legs.at(-1), top=TRAIL[id], finish=last.s+TRAIL[last.id].finish-last.at, km=m=>m<1000?m+' m':(m/1000).toFixed(1)+' km';
  const all=pick=>legs.flatMap((l,i)=>pick(TRAIL[l.id].decor,l,i));
  const between=(s,i)=>s>(i?legs[i].at+30:-1)&&(i===legs.length-1||s<legs[i+1].s-legs[i].s+legs[i].at-MEET-8);
  return {...top,...more,id,legs,finish,length:finish+90,decor:{...top.decor,lodge:TRAIL[last.id].decor.lodge,
    // Each trail's own signs, one with its name where you come onto it, and only the last tells you to slow down.
    signs:all((d,l,i)=>{const [s,x,name,,ink]=d.signs[0], by=l.s-l.at;return [i?[l.s+12,x,name,km(finish-l.s)+' to the bottom',ink]:[s,x,name,km(finish)+' to the bottom',ink],...d.signs.slice(1).filter(g=>between(g[0],i)&&(i===legs.length-1||!/^SLOW|^TO THE/.test(g[2]))).map(([s,...r])=>[s+by,...r])];}),
    guns:all((d,l,i)=>d.guns.filter(s=>between(s,i)).map(s=>s+l.s-l.at)),nets:all((d,l,i)=>d.nets.filter(n=>between(n[0],i)&&between(n[1],i)).map(([a,b,k])=>[a+l.s-l.at,b+l.s-l.at,k]))}};
}
export const RUNS=Object.fromEntries(Object.keys(TRAIL).map(id=>[id,JOINS[id]?descent(id):TRAIL[id]]));
/* ---------- turning off onto another trail ----------
   Where another trail goes off to one side you can take it, and ride on down that one. The way you then have gets a name of its own: the run you
   started on, then ~metres~trail~metres down that trail for each turn you took. Up to the turn it is the same hill, so the ride goes on without a break. */
const legsOf=run=>run.legs||(FORKS[run.land]?[{id:run.land,at:0,s:0}]:[]);
// Everything you can turn off onto along a run: {s, id, at, side, title, level, to}, where `side` is 1 for the left (+x), and `to` the run it makes.
export function turnsOf(name){
  const run=wayOf(name), legs=run?legsOf(run):[], out=[];
  legs.forEach((l,i)=>{for(const [m,id,at,right] of FORKS[l.id]||[]){
    const s=m+l.s-l.at;
    // Not before you have found your line on this trail, not past its end, and never back onto a trail you came down.
    if(m<l.at+120||s>(legs[i+1]?.s??1e9)+1||s<(out.at(-1)?.s||0)+120||legs.some(o=>o.id===id)||!TRAIL[id])continue;
    const t=LAST.get(id);out.push({s,id,at,side:-right,title:t[2],level:t[11]?'park':t[3],to:`${name}~${Math.round(s*10)/10}~${id}~${at}`});
  }});
  return out;
}
// Where you change from one course to the other at a turn: the last spot before it where both are still the same hill, jumps and all.
export function partAt(from,to,s){
  let at=s-MEET-14;
  for(const f of from.features){
    if(f.s>s)break;const g=to.features.find(g=>g.kind===f.kind&&g.s===f.s&&g.x===f.x);
    if(!g)at=Math.min(at,f.s-38);else if(g.end<f.end)at=Math.min(at,g.s+g.end-24);
  }
  return at;
}
// Features that proved too fast to ride on a trail you come onto from another one, as metres down that trail and metres across.
let fast=null;
const fastOn=id=>{
  if(!fast){fast={};for(const [way,list] of Object.entries(SKIP))for(const f of list){const [s,x]=f.split(','), l=RUNS[way]?.legs?.findLast(l=>l.s<=+s);if(l)(fast[l.id]??=[]).push([+s-l.s+l.at,x]);}}
  return fast[id]||[];
};
const made=new Map();
// How hard a trail is, the way its signs are colored: green, blue, black, double, red, free or park. Empty for a run that is not on a trail map.
export const levelOf=id=>{const t=LAST.get(id);return t?t[11]?'park':t[3]:'';};
export const rootOf=name=>String(name).split('~')[0];
// Any run by its name, also one with turns in it. Undefined if there is no such run.
export function wayOf(name){
  if(Object.hasOwn(RUNS,name))return RUNS[name];if(made.has(name))return made.get(name);
  if(String(name).startsWith('own1'))return ownRun(name);if(String(name).startsWith('own2'))return realmRun(name);
  const [id,...turns]=String(name).split('~');let run=Object.hasOwn(RUNS,id)?RUNS[id]:undefined;if(!run||!turns.length||turns.length%3||turns.length>60)return undefined;
  let skip=[...SKIP[id]||[]];
  for(let i=0;i<turns.length;i+=3){
    const s=+turns[i], to=turns[i+1], at=+turns[i+2], legs=legsOf(run).filter(l=>l.s<s).map(({id,at,s,turn})=>({id,at,s,turn}));
    if(!legs.length||!(s>0)||!(at>=0)||!Object.hasOwn(TRAIL,to)||!LAST.has(to)||at>TRAIL[to].finish-60)return undefined;
    const kept=legs.length;legs.push({id:to,at,s,turn:true});run=descent(id,legs);
    skip=[...skip.filter(f=>+f.split(',')[0]<s),...run.legs.slice(kept).flatMap(l=>fastOn(l.id).map(([m,x])=>(m+l.s-l.at)+','+x))];run.skip=skip;
  }
  run={...run,id:name,name:RUNS[id].name};made.set(name,run);return run;
}
// The mountains with a trail map, in the order they are listed. Every other run stands by itself.
export const MOUNTAINS=[...PEAKS.map(({id,name,place})=>({id,name,place,made:true})),...RESORTS.map(r=>({id:r.id,name:r.name,place:r.place})),{id:'tremblant',name:'Tremblant',place:'Quebec, Canada'},{id:'ruka',name:'Ruka',place:'Finland, by night'}];
// The free roam of a mountain, or ''.
export const roamOf=id=>{const p=PEAKS.find(p=>p.id===id);if(p)return p.run;const r=RESORTS.find(r=>r.id===id);return ROAM[id]?(r?.prefix||{tremblant:'trem',ruka:'ruka'}[id])+'roam':'';};
export const mountainOf=name=>mountain(rootOf(name));
const mountain=run=>PEAKS.find(p=>p.run===run)?.id||(run.startsWith('ruka')?'ruka':run.startsWith('trem')?'tremblant':RESORTS.find(r=>run.startsWith(r.prefix)&&run in TRAIL)?.id||'');
// The trails of a mountain in groups, as [title, [[run, name], ...]].
export function trailsOf(id){
  const r=RESORTS.find(r=>r.id===id), label=t=>[t[0],(t[1]?t[1]+' · ':'')+t[2]+(t[11]?' · '+SIZE[t[11]]:'')];
  const peak=PEAKS.find(p=>p.id===id);if(peak)return [['The whole mountain',[[peak.run,'Ride anywhere']]]];
  const all=ROAM[id]?[['The whole mountain',[[roamOf(id),'Free roam · ride anywhere']]]]:[];
  if(id==='ruka')return [...all,['Every slope',SLOPES.map(label)]];
  if(!r)return [...all,['Top to bottom',TRAILS.filter(t=>t[9]==='top').map(label)],...Object.entries({South:'South Side',Soleil:'Versant Soleil',North:'North Side',Edge:'The Edge'}).map(([k,n])=>[n,TRAILS.filter(t=>t[9]!=='top'&&t[8]===k).map(label)])];
  return [...all,['Terrain parks and pipes',r.trails.filter(t=>t[11]).map(label)],...Object.keys(r.sides).map(s=>[s,r.trails.filter(t=>t[8]===s&&!t[11]).map(label)])].filter(g=>g[1].length);
}
