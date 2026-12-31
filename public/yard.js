/* Gear coming off. Two ways: a binding lets one ski go because it was twisted or pulled harder than its DIN allows, or you hit something so
   hard that everything flies: a yard sale.
   `p.lost` says what isn't on you, one bit for each piece. Where it all went is kept as three throws, `p.off0` and `p.off1` for the skis and
   `p.yard` for the rest: a place, a speed and a number to vary them by. The flight of every piece follows from that alone, so replays show
   the same mess every time. */
export const PIECES=['ski','ski','pole','pole','goggles','glove','glove','hat'];
export const SKIS=3, POLES=12, SOFT=240, NAMES=['a ski','a ski','a pole','a pole','your goggles','a glove','a glove','your hat'];
const G=9.81, pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dice=(seed,n)=>{const v=Math.sin(seed*12.9898+n*78.233)*43758.5453;return v-Math.floor(v);};
export const has=(p,i)=>!!(p.lost&1<<i);
export const missing=p=>PIECES.map((_,i)=>i).filter(i=>has(p,i));

/* ---------- bindings ---------- */
/* What the shop chart gives for your body and boots, when the player has filled those in. Otherwise a fair guess from weight and how you ride.
   In the game a DIN is only this: how much knock a binding takes. Real bindings are set by a shop. */
export const guessDin=(kg,level)=>Math.round(clamp((kg-10)/12*({beginner:.82,intermediate:1}[level]||1.2),.75,12)*4)/4;
export const DINS=[1,16];
// How much of the strain from a landing, a pop or a hard turn reaches each ski, against what your own setting is made to hold: 1 is right at it.
export const strain={
  landing:(hit,twist,pitch,side)=>{const s=Math.hypot(hit/17,Math.abs(Math.sin(twist))*hit/8,Math.abs(Math.sin(pitch))*hit/9);return [s*(1+.22*side),s*(1-.22*side)];},
  pop:(vy,rate)=>.16+.055*vy+.035*Math.abs(rate),
  turn:(load,edge)=>.1*load+.12*Math.abs(edge)*load,
  wrench:k=>k/6.2 // metres a second a tumbling ski is knocked away from its boot
};
// The skis that let go under these two strains, as bits.
export const letGo=(p,[l,r])=>{if(p.board||p.foot||p.keeps)return 0;if(p.mono)l=r=Math.max(l,r)*.9; /* both boots on one board: it goes as one, and comes off as the first ski */const k=p.din/(p.dinFit||p.din)*(p.elastic||1);return (l>k&&!(p.lost&1)?1:0)|(r>k&&!p.mono&&!(p.lost&2)?2:0);};
export const YARD=5.1; // metres a second taken off you in a tenth of a second
/* A trunk stops you dead at any speed, so against trees, towers and people it is how fast you came that counts. Slower than this, 45 km/h, you
   only go down. Your skis stay on below `HOLD`, 30 km/h, whatever your DIN. */
export const POST=12.5, HOLD=8.4;

/* ---------- throwing ---------- */
const throwOf=(at,vel)=>({t:0,s:at[2],x:at[0],y:at[1],vs:vel[2],vx:vel[0],vy:vel[1],k:Math.random()*97});
export function throwSki(p,i,at,vel){if(p.mono&&i)return;p.lost|=1<<i;p['off'+i]=throwOf(at,vel);}
export function yardSale(p,at,vel,{poles}){
  if(p.din>50)return false; // in a lesson everything stays on
  let bits=SOFT|(poles?POLES:0);if(!(bits&~p.lost))return false;
  p.lost|=bits;p.yard=throwOf(at,vel);return true;
}
export const throwFor=(p,i)=>i<2?p['off'+i]:p.yard;
export function tickThrows(p,dt){for(const o of [p.off0,p.off1,p.yard])if(o)o.t+=dt;}
export function gather(p){p.lost=0;p.off0=p.off1=p.yard=null;}

/* Where piece `i` is `o.t` seconds after it was thrown: [x, y, s, yaw, pitch, roll, lying still]. Worked out in small steps from the throw
   and remembered, so asking again a moment later is quick and going back in a replay starts over. */
const SIZE=[.05,.05,.02,.02,.05,.03,.03,.09], HOLDS=[.42,.42,.4,.4,.55,.8,.8,.7], DRAG=[.05,.05,.03,.03,.25,.7,.7,.5];
const flights=new Map(), H=1/60;
export function pieceAt(o,i,ground){
  const key=[o.k,o.s,o.x,i].join();let f=flights.get(key);
  if(!f||f.t>o.t+H){
    const r=n=>dice(o.k,i*7+n), fast=Math.hypot(o.vs,o.vx,o.vy), out=.7+.16*fast, way=r(0)*2*pi, ski=i<2;
    f={t:0,x:o.x,y:o.y,s:o.s,vx:o.vx*(.55+.4*r(1))+Math.cos(way)*out*(ski?.55:1),vs:o.vs*(.5+.5*r(2))+Math.sin(way)*out*(ski?.55:1),vy:Math.max(0,o.vy*.3)+(ski?1.1:1.5)+(1.2+.16*fast)*r(3),
      yaw:r(4)*2*pi,pitch:ski?(r(5)-.5):r(5)*2*pi,roll:r(6)*pi,wy:(r(4)-.5)*14,wp:(r(5)-.5)*(ski?9:16),wr:(r(6)-.5)*(ski?7:18),down:false};
    if(flights.size>120)flights.clear();flights.set(key,f);
  }
  while(!f.rest&&f.t+H<=Math.min(o.t,12)+1e-6){
    f.t+=H;f.vy-=G*H;const air=Math.exp(-DRAG[i]*H);f.vx*=air;f.vs*=air;f.vy*=air;
    f.x+=f.vx*H;f.y+=f.vy*H;f.s+=f.vs*H;f.yaw+=f.wy*H;f.pitch+=f.wp*H;f.roll+=f.wr*H;
    const g=ground(f.s,f.x)+SIZE[i];
    if(f.y<=g){
      const e=.3, gs=(ground(f.s+e,f.x)-ground(f.s-e,f.x))/(2*e), gx=(ground(f.s,f.x+e)-ground(f.s,f.x-e))/(2*e), n=1/Math.hypot(gs,1,gx), into=(f.vs*gs+f.vx*gx-f.vy)*n;
      f.y=g;if(into>0){const b=into*(into>1.2?1.28:1);f.vs-=gs*n*b;f.vx-=gx*n*b;f.vy+=n*b;}
      const l=Math.hypot(f.vs,f.vx,f.vy)||1, less=Math.max(0,1-(HOLDS[i]*G*n*H+(into>1.2?into*.25:0))/l);f.vs*=less;f.vx*=less;f.vy*=less;f.down=true;
      const flat=Math.exp(-11*H);f.pitch=(f.pitch-Math.round(f.pitch/pi)*pi)*flat;f.roll=(f.roll-Math.round(f.roll/(i<2?2*pi:pi))*(i<2?2*pi:pi))*flat;f.wp*=.7;f.wr*=.7;f.wy*=.93;
      if(l<.25&&Math.abs(f.pitch)<.03&&HOLDS[i]>Math.hypot(gs,gx)*.8||f.t>9)f.rest=true;
    }
  }
  return f;
}
// Everything that lies within `far` metres, as bits.
export function within(p,ground,far){let bits=0;for(const i of missing(p)){const o=throwFor(p,i);if(!o){bits|=1<<i;continue;}const f=pieceAt(o,i,ground);if(o.t>.6&&Math.hypot(f.s-p.s,f.x-p.x)<far)bits|=1<<i;}return bits;}
export const count=bits=>PIECES.reduce((n,_,i)=>n+(bits>>i&1),0);
