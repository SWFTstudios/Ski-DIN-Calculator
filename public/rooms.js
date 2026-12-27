/* Rooms you ride through: an office floor, stairs inside a tower, a lobby, a car park, a bridge. No graphics and nothing global in here: `roomsview.js` draws them.
   A room is a function of {s, x, y, ...size}: `s` metres down the course where it starts, `x` its middle across, `y` the height of its floor there. It gives back
     long, half, drop, headroom   its footprint, for anything that has to find out whether it fits
     lanes     the floor: [{x0, x1, s0, s1, line: [[s, y], ...]}]. More than one, because one side can be a ramp while the other is still the deck above
     flights   its stairs, step by step: {s, y, n, x0, x1}
     features  what you slide and jump, in the same form as everywhere else (course.js)
     solids    plain boxes {s0, s1, x0, x1, y0, y1, look, what}. One you can touch is a wall or a column. One over your head is a ceiling, with the next storey on it
     lights    lamps {s, x, y, long} for the drawing
     gaps      holes in a side wall, [s0, s1, x], where the floor and the street outside run into each other
   The ground is one height at every spot, so storeys step down the hill: you ride under floors, but never cross your own line on another level. */
import {RISE,TREAD} from './city.js';
const STEEL='#26303a', STONE='#9b9a96', WOOD='#8a5a34', YELLOW='#d8a21b', RED='#c4392b';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Height of a line of [s, y] at s.
export const along=(line,s)=>{let i=1;while(i<line.length-1&&s>line[i][0])i++;const [a,b]=[line[i-1],line[i]];return a[1]+(b[1]-a[1])*clamp((s-a[0])/(b[0]-a[0]||1),0,1);};
const flat=(name,s,x,long,more)=>({kind:'rail',name,s:s-.6,x,colour:STONE,parts:[['down',long]],w:.6,h:.38,box:true,solid:true,bare:true,ledge:true,...more});
// Steel at true heights over whatever is below: `pts` are [metres on, metres over the floor where it starts].
const steel=(name,s,x,pts,more)=>({kind:'rail',name,s:s-.6,x,bare:true,street:true,w:.07,colour:STEEL,level:pts,h:pts[0][1],...more});
const box=(s0,s1,x0,x1,y0,y1,look='wall',what='Wall',more)=>({s0,s1,x0,x1,y0,y1,look,what,...more});
export const HANDRAIL=.88, STRINGER=.36;

/* A line down flights of stairs, with level landings between. `bend` are its corners, for the rails over it. */
function treads(s,y,flights,rest){
  const bend=[[s,y]], steps=[];
  flights.forEach((n,i)=>{if(i){s+=rest;bend.push([s,y]);}steps.push({s,y,n});s+=n*TREAD;y-=n*RISE;bend.push([s,y]);});
  return {bend,steps,s,y};
}
// A rail or a ledge down the whole of it, starting on the floor above and ending on the floor below.
export function overStairs(name,bend,x,{ledge=false,lead=ledge?3:2.6,h=ledge?STRINGER:HANDRAIL,...more}={}){
  const a=bend[0][0]-lead, y=bend[0][1], end=bend.at(-1), over=ledge?.9:.45, pts=[[0,h],...bend.map(([p,q])=>[p-a,q-y+h]),[end[0]-a+over,end[1]-y+h]];
  return steel(name,a,x,pts,ledge?{w:.55,box:true,solid:true,ledge:true,colour:STONE,street:false,h}:{h,...more});
}

/* A handrail is too high to hop on from flat snow, so in front of each one somebody has shaped a small lip, as at Foundry Hill. `bump(s,x)` is the snow it adds. */
export function lipsFor(features,h=.5,run=3.6,w=1.1){
  const list=features.filter(f=>f.level&&!f.ledge).map(f=>({to:f.s-.35,x:f.x,h,run,w}));
  return {list,bump:(s,x)=>{let up=0;for(const l of list){const d=s-l.to+l.run, e=(Math.abs(x-l.x)-l.w)/.45;if(d<=0||d>l.run+.3||e>=1)continue;const t=Math.max(0,e);up=Math.max(up,(d<l.run?l.h*(d/l.run)**2:l.h*(1-(d-l.run)/.3))*(1-t*t*(3-2*t)));}return up;}};
}

/* An open office floor. `door` is how wide the front stands open, `desks` rows of desks snow has blown over up to the last 40 cm. */
export function office({s,x,y,long=34,half=16,high=3.7,fall=1.2,door=16,at=0,desks=3}){
  const end=s+long, x0=x-half, x1=x+half, line=[[s,y],[end,y-fall]], features=[], solids=[], lights=[], top=y+high;
  for(const [a,b] of [[x0,x+at-door/2],[x+at+door/2,x1]])if(b-a>.3)solids.push(box(s,s+.35,a,b,y-1.5,top,'wall'));
  solids.push(box(s-.2,end,x0,x1,top,top+.4,'ceiling','Ceiling'));
  for(const d of [11,25])for(const k of [-.5,.5])if(d<long-3)solids.push(box(s+d-.3,s+d+.3,x+k*half*1.06-.3,x+k*half*1.06+.3,along(line,s+d)-.5,top,'column','Column'));
  const names=['Copy room desks','Corner desks','The long meeting table'];
  for(let i=0;i<desks;i++)features.push(flat(names[i%3],s+9+i*6.5,x+[-4.5,4.2,-.6][i%3]*half/16,i%3===2?9:6,{w:i%3===2?1.3:.8,colour:WOOD,look:'desk'}));
  for(const [d,k,w] of [[5,.86,1.2],[16,-.84,1.4],[29,.84,1.2]])if(d<long-2)solids.push(box(s+d,s+d+w,x+k*half-.7,x+k*half+.7,along(line,s+d)-.3,along(line,s+d)+1.5,'cabinet','Filing cabinet'));
  for(let d=4;d<long;d+=6)for(const k of [-.55,0,.55])lights.push({s:s+d,x:x+k*half,y:top-.06,long:2.6});
  return {long,half,drop:fall,headroom:high,lanes:[{x0,x1,s0:s,s1:end,line}],flights:[],features,solids,lights,gaps:[]};
}
/* Broad stairs in the open middle of a tower. `ceiling` is the height of the roof over it, which stays where it was while the floor goes down. */
export function hallStairs({s,x,y,half=10,flights=[13,13],rest=3,ceiling=y+3.7,rail=-3,ledge=4,name='Hall'}){
  const t=treads(s,y,flights,rest), long=t.s-s, x0=x-half, x1=x+half;
  return {long,half,drop:y-t.y,headroom:3.7,lanes:[{x0,x1,s0:s,s1:t.s,line:t.bend}],flights:t.steps.map(f=>({...f,x0,x1})),
    features:[...(rail===null?[]:[overStairs(name+' handrail',t.bend,x+rail)]),...(ledge===null?[]:[overStairs(name+' ledge',t.bend,x+ledge,{ledge:true})])],
    solids:[box(s,t.s,x0,x1,ceiling,ceiling+.4,'ceiling','Ceiling')],lights:[],gaps:[]};
}
/* The stairs behind the door that is always locked: narrow, bare concrete, straight down. Its ceiling comes down with it. */
export function stairwell({s,x,y,half=4,flights=[13,13,13,13],rest=2.6,before=8,after=8,high=2.95,rail=1.3,name='Fire stairs'}){
  const top=s+before, t=treads(top,y-.25,flights,rest), end=t.s+after, x0=x-half, x1=x+half, solids=[], lights=[];
  solids.push(box(s,top,x0,x1,y+high,y+high+.35,'soffit','Ceiling'));lights.push({s:s+before*.6,x,y:y+high-.05,long:1.2});
  t.steps.forEach((f,i)=>{const to=t.steps[i+1]?.s??t.s;solids.push(box(f.s,to,x0,x1,f.y+high,f.y+high+2.3,'soffit','Ceiling'));lights.push({s:to-rest/2-(i===t.steps.length-1?1:0),x,y:f.y+high-.05,long:1.2});});
  solids.push(box(t.s,end,x0,x1,t.y+high,t.y+high+.35,'soffit','Ceiling'));lights.push({s:t.s+after*.5,x,y:t.y+high-.05,long:1.2});
  return {long:end-s,half,drop:y-t.y+.2,headroom:high,lanes:[{x0,x1,s0:s,s1:end,line:[[s,y],...t.bend,[end,t.y-.2]]}],flights:t.steps.map(f=>({...f,x0,x1})),
    features:[overStairs(name+' rail',t.bend,x+rail)],solids,lights,gaps:[]};
}
/* A lobby with a stone desk across from the way out. */
export function lobby({s,x,y,long=26,half=16,ceiling=y+12,fall=.4,door=14,at=0,above=ceiling}){
  const end=s+long, x0=x-half, x1=x+half, line=[[s,y],[end,y-fall]], solids=[box(s,end+.2,x0,x1,ceiling,ceiling+.4,'ceiling','Ceiling')], lights=[];
  for(const [a,b] of [[x0,x+at-door/2],[x+at+door/2,x1]])if(b-a>.3)solids.push(box(end-.35,end,a,b,y-fall-1,y+4,'wall'));
  solids.push(box(end-.35,end,x0,x1,y+4,above,'wall')); // over the door
  for(const d of [7,19])for(const k of [-.62,.4])if(d<long-3)solids.push(box(s+d-.45,s+d+.45,x+k*half-.45,x+k*half+.45,y-1.4,ceiling,'marble','Column'));
  for(const d of [6,18])for(const k of [-.3,.1])lights.push({s:s+d,x:x+k*half,y:ceiling-3.2,ball:true});
  return {long,half,drop:fall,headroom:4,lanes:[{x0,x1,s0:s,s1:end,line}],flights:[],
    features:[flat('Front desk',s+9,x-1,8,{h:.4,w:.9,look:'desk',colour:'#4a3a33'}),flat('Lobby bench',s+12,x+5.4,6,{h:.38,colour:WOOD})],solids,lights,gaps:[]};
}
/* A car park, `levels` storeys of it. You come in on the roof and leave on the ground floor. Between two decks one half is the ramp. The other half goes on
   as the deck and then stops: ride off its edge onto the snow that slid down there. The sides swap at every storey. */
export function carPark({s,x,y,levels=5,half=16,storey=3.4,deck=20,ramp=18,first=22,slab=.32,open=-1,seed=0}){
  const x0=x-half, x1=x+half, lanes=[], solids=[], features=[], lights=[], gaps=[], end=s+first+(levels-1)*(ramp+deck), EDGE=8, PILE=1.7;
  let a=s, h=y;const low=y-(levels-1)*storey;
  for(let i=0;i<levels;i++){
    const long=i?deck:first, b=a+long, over=i?h+storey-slab:null; // the deck, from a to b
    lanes.push({x0,x1,s0:a,s1:b,line:[[a,h],[b,h]]});
    if(i)solids.push(box(a,end,x0,x1,over,h+storey,'slab','Ceiling',{level:levels-i}));
    // The street side is open above a low wall, with one way through on every deck under the roof.
    const side=open<0?x0:x1, door=i?[a+7,a+15]:null, to=i<levels-1?b+ramp:end;
    for(const [p,q] of door?[[a,door[0]],[door[1],to]]:[[a,to]]){if(open)for(let k=p;k<q-.1;k+=6){const e=Math.min(q,k+6), top=k<b-.1?h:h-storey*clamp((k-b)/ramp,0,1);solids.push(box(k,e,side-.18,side+.18,top-storey-1,top+.95,'parapet','Wall',{cap:true}));}}
    if(door&&open)gaps.push([door[0],door[1],side]);
    if(i)for(const d of [1,deck/2,deck-1])for(const c of [x0+.7,x,x1-.7])if(c===x||Math.abs(c-side)>1||d!==deck/2)solids.push(box(a+d-.3,a+d+.3,c-.3,c+.3,h-.5,over,'column','Column',{stripe:h}));
    if(i)for(let d=4;d<deck;d+=8)for(const k of [-.5,.5])lights.push({s:a+d,x:x+k*half,y:over-.06,long:2.2});
    // Something to slide on every deck, and cars nobody came back for.
    const way=(i+seed)%2?1:-1, down=x+way*half/2, hop=x-way*half/2; // the ramp's side, and the side with the edge
    if(i===0)features.push(flat('Roof ledge',a+8,x-3.5*way,9,{h:.4}),flat('Roof bar',a+7,x+4.5*way,8,{w:.07,colour:RED,box:false,solid:false,ledge:false,street:true,h:.38}));
    else if(i<levels-1)features.push(flat(['','Painted kerb','Yellow bar','Long kerb'][i]||'Kerb',a+6,x+way*half*.24,8,i===2?{w:.09,colour:YELLOW,box:false,solid:false,ledge:false,street:true}:{colour:YELLOW,h:.34,w:.4}));
    if(i)for(const [d,k] of [[3.2,-.8*way],[13.4,.8*way]])if(open*k<.2||i%2)solids.push(box(a+d,a+d+4.3,x+k*half-.95,x+k*half+.95,h-.2,h+1.45,'car','Parked car',{tint:(i*3+d*2|0)%6,cab:(i+(d|0))%3===0}));
    if(i===levels-1){a=b;break;}
    // Down a storey.
    const c=b+ramp, d0=h, d1=h-storey, L=(m,n,line)=>lanes.push({x0:m,x1:n,s0:b,s1:c,line});
    const slope=[[b,d0],[c,d1]], cliff=[[b,d0],[b+EDGE,d0],[b+EDGE+.05,d1+PILE],[c-1,d1]], put=(k,line)=>k>0?L(x,x1,line):L(x0,x,line);
    put(way,slope);put(-way,cliff);
    solids.push(box(b+EDGE-.4,b+EDGE-.02,way>0?x0:x,way>0?x:x1,d1-1,d0-.16,'slab','Deck edge'));
    // A low wall between the two, stepping down with the ramp.
    for(let k=b+1.5;k<c-1.5;k+=3){const e=Math.min(c-1.5,k+3), t=Math.max(along(slope,k),along(cliff,k));solids.push(box(k,e,x-.16,x+.16,d1-1,t+.7,'parapet','Wall',{cap:true}));}
    features.push({kind:'rail',name:['Roof ramp rail','Third floor rail','Second floor rail','Last ramp rail'][i]||'Ramp rail',s:b+2,x:down+way*2.6,colour:YELLOW,parts:[['down',11]],w:.08,bare:true,street:true,h:.5});
    a=c;h=d1;
  }
  return {long:end-s,half,drop:y-low,headroom:storey-slab,lanes,flights:[],features,solids,lights,gaps,levels};
}
/* A stone bridge to ride under: `wide` is the opening, `deep` how far it is through. */
export function bridge({s,x,y,wide=12,deep=6,high=4.4,half=24,rise=2.2}){
  const solids=[box(s,s+deep,x-half,x-wide/2,y-3,y+high+rise,'stone','Bridge',{cap:true}),box(s,s+deep,x+wide/2,x+half,y-3,y+high+rise,'stone','Bridge',{cap:true}),box(s,s+deep,x-wide/2,x+wide/2,y+high,y+high+rise,'arch','Bridge',{cap:true})];
  return {long:deep,half,drop:0,headroom:high,lanes:[],flights:[],features:[],solids,lights:[{s:s+deep/2,x,y:y+high-.2,ball:true}],gaps:[]};
}
/* The wooden roof builders put over a pavement, on steel legs. */
export function shed({s,x,y=()=>0,long=18,half=1.7,high=3}){
  const solids=[];for(let d=0;d<long;d+=6){const e=Math.min(long,d+6), h=y(s+d);solids.push(box(s+d,s+e,x-half,x+half,h+high,h+high+.9,'shed','Roof',{cap:true}));for(const k of [-1,1])solids.push(box(s+d+.4,s+d+.52,x+k*(half-.15)-.06,x+k*(half-.15)+.06,h-.6,h+high,'pole','Post'));}
  return {long,half,drop:0,headroom:high,lanes:[],flights:[],features:[],solids,lights:[],gaps:[]};
}
export const ROOMS={office,hallStairs,stairwell,lobby,carPark,bridge,shed};

/* ---------- riding among boxes ----------
   `boxed(list, height)` answers three questions about solids, and is all that a course needs to have them:
     block(s, x)          what you are about to touch, the same way as for trees (crash() in freeride.js), or null
     roof(s, x, y)        how high the ceiling is over somebody at height y, or Infinity
     inside(s, x, y, m)   is this spot in the air inside one of them, `m` metres of margin included? For cameras */
export function boxed(list,height){
  const BIN=8, bins=new Map(), near=s=>bins.get(Math.floor(s/BIN))||[];
  for(const b of list)for(let k=Math.floor((b.s0-1)/BIN);k<=(b.s1+1)/BIN;k++){if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);}
  const LOW=1.5; // anything that begins lower than this over the snow is in your way
  const block=(s,x)=>{
    let best=null, least=.2;
    for(const b of near(s)){
      const a=clamp(s,b.s0,b.s1), c=clamp(x,b.x0,b.x1), d=Math.hypot(s-a,x-c);if(d>=least)continue;
      const h=height(s,x);if(b.y0>h+LOW||b.y1<h+.12)continue;
      if(d>0){least=d;best={s:a,x:c,r:.005,k:(b.y1-height(a,c))/8.4,what:b.what,tough:5,box:b};continue;}
      // Already in it: out through the nearest side.
      const out=[[s-b.s0,-1,0],[b.s1-s,1,0],[x-b.x0,0,-1],[b.x1-x,0,1]].sort((p,q)=>p[0]-q[0])[0], m=out[0];
      return {s:s-out[1]*.01,x:x-out[2]*.01,r:m+.02,k:(b.y1-height(s,x))/8.4,what:b.what,tough:5,box:b};
    }
    return best;
  };
  const roof=(s,x,y)=>{let h=Infinity;for(const b of near(s))if(s>b.s0&&s<b.s1&&x>b.x0&&x<b.x1&&b.y0>y+1&&b.y0<h)h=b.y0;return h;};
  const inside=(s,x,y,m=.15)=>{for(const b of near(s))if(s>b.s0-m&&s<b.s1+m&&x>b.x0-m&&x<b.x1+m&&y>b.y0-m&&y<b.y1+m)return b;return null;};
  return {block,roof,inside,near};
}
/* Keeps a camera out of walls and ceilings: as far along the line from your head to where it wants to be as it can see. `at` are [x, y, s] of the course. */
export function clipBoxes(city,height,head,eye){
  const N=24;let k=1;
  for(let i=1;i<=N;i++){const u=i/N, x=head[0]+(eye[0]-head[0])*u, y=head[1]+(eye[1]-head[1])*u, s=head[2]+(eye[2]-head[2])*u;if(city.inside(s,x,y,.22)||y<height(s,x)+.12){k=(i-1)/N;break;}}
  if(k===1)return 1;
  const flat=Math.hypot(eye[0]-head[0],eye[2]-head[2]), rise=(eye[1]-head[1])*k, room=city.roof(head[2],head[0],head[1]-1.2)-.3-head[1], lift=Math.max(rise,Math.min(room,Math.sqrt(Math.max(0,1.5**2-(flat*k)**2))));
  eye[0]=head[0]+(eye[0]-head[0])*k;eye[1]=head[1]+lift;eye[2]=head[2]+(eye[2]-head[2])*k;return k;
}
