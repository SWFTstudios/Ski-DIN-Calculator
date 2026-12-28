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

// The snowed-in stone along both sides of a flight, against the walls: every staircase has a pair.
const edging=(name,bend,x0,x1,w=.5)=>[[x0+w/2+.2,-1],[x1-w/2-.2,1]].map(([x,back])=>overStairs(name,bend,x,{ledge:true,lead:2.5,w,back}));
/* Window sills and stone mouldings along a wall, for hopping onto from the snow. `face` is which way the wall looks, 1 to your left, `y(s)` the snow at its foot and
   `clear(a, b)` whether that bit of wall is free. A low sill, a second one a hop higher, and from that onto a long moulding: the way
   up to a high ledge is over the lower ones. Gives back boxes, `sill` for the drawing: 'low', 'step' or 'belt'. */
export function sills({s0,s1,x,face,y,clear=()=>true,deep=.42,hop=.4,from=0}){
  const out=[], KINDS=['low','step','belt','low'], AIR=1.5, side=[Math.min(x,x+face*deep),Math.max(x,x+face*deep)];let s=s0+1, n=from*3%4, top=0;
  const piece=(a,b,h,kind)=>out.push({s0:a,s1:b,x0:side[0],x1:side[1],y0:h-.16,y1:h,look:'sill',what:'Window sill',edge:kind==='belt'?'Stone moulding':'Window sill',sill:kind,face,cap:true});
  while(s<s1-3){
    const kind=KINDS[n], long=kind==='belt'?10:kind==='step'?4.6:5.2;if(!clear(s,s+long)||s+long>s1-.5){s+=2;n=0;continue;}
    if(kind==='low'){top=y(s)+hop;piece(s,s+long,top,kind);}
    else if(kind==='step'){top=Math.min(top+.34,y(s)+1.9);piece(s,s+long,top,kind);}
    else{top=Math.min(top+.3,y(s)+2.3);for(let a=s;a<s+long-.1;a+=2){top=Math.min(top,y(a+1)+2.3);piece(a,a+2,top,kind);}}
    s+=long+(kind==='belt'?6:AIR);n=(n+1)%4;
  }
  return out;
}
/* A handrail is too high to hop on from flat snow, so in front of each one somebody has shaped a small lip, as at Foundry Hill. Tall things say how big a `bank`
   they need, {h, run, w, gap}: a bus or a bus stop has snow piled up behind it nearly to its roof, and throws you the last bit. `bump(s,x)` is the snow it adds. */
export function lipsFor(features,h=.8,run=4,w=1.1,more=[]){
  const list=features.flatMap(f=>f.bank?[{to:f.s+.6-(f.bank.gap??.5),x:f.x,h:f.bank.h,run:f.bank.run,w:f.bank.w??f.w/2+.5}]:f.level&&!f.ledge?[{to:f.s-.05,x:f.x,h,run,w}]:[]);list.push(...more);
  const bins=[];for(const l of list)for(let k=Math.floor((l.to-l.run)/8);k<=(l.to+.3)/8;k++)(bins[k]||=[]).push(l);
  return {list,bump:(s,x)=>{let up=0;for(const l of bins[Math.floor(s/8)]||[]){const d=s-l.to+l.run, e=(Math.abs(x-l.x)-l.w)/Math.max(.45,l.h*.6);if(d<=0||d>l.run+.3||e>=1)continue;const t=Math.max(0,e);up=Math.max(up,(d<l.run?l.h*(d/l.run)**2:l.h*(1-(d-l.run)/.3))*(1-t*t*(3-2*t)));}return up;}};
}

/* An open office floor. `door` is how wide the front stands open, `desks` rows of desks snow has blown over up to the last 40 cm. */
export function office({s,x,y,long=34,half=16,high=5.4,fall=1.2,door=16,at=0,desks=3}){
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
export function hallStairs({s,x,y,half=10,flights=[13,13],rest=3,ceiling=y+5.4,rail=-3,ledge=4,name='Hall'}){
  const t=treads(s,y,flights,rest), long=t.s-s, x0=x-half, x1=x+half;
  return {long,half,drop:y-t.y,headroom:3.7,lanes:[{x0,x1,s0:s,s1:t.s,line:t.bend}],flights:t.steps.map(f=>({...f,x0,x1})),
    features:[...(rail===null?[]:[overStairs(name+' handrail',t.bend,x+rail)]),...(ledge===null?[]:[overStairs(name+' ledge',t.bend,x+ledge,{ledge:true})]),...edging('Snowy stair ledge',t.bend,x0,x1)],
    solids:[box(s,t.s,x0,x1,ceiling,ceiling+.4,'ceiling','Ceiling')],lights:[],gaps:[]};
}
/* The stairs behind the door that is always locked: narrow, bare concrete, straight down. Its ceiling comes down with it. */
export function stairwell({s,x,y,half=4,flights=[13,13,13,13],rest=2.6,before=8,after=8,high=4.1,rail=1.3,name='Fire stairs'}){
  const top=s+before, t=treads(top,y-.25,flights,rest), end=t.s+after, x0=x-half, x1=x+half, solids=[], lights=[];
  solids.push(box(s,top,x0,x1,y+high,y+high+.35,'soffit','Ceiling'));lights.push({s:s+before*.6,x,y:y+high-.05,long:1.2});
  t.steps.forEach((f,i)=>{const to=t.steps[i+1]?.s??t.s;solids.push(box(f.s,to,x0,x1,f.y+high,f.y+high+2.4,'soffit','Ceiling'));lights.push({s:to-rest/2-(i===t.steps.length-1?1:0),x,y:f.y+high-.05,long:1.2});});
  solids.push(box(t.s,end,x0,x1,t.y+high,t.y+high+.35,'soffit','Ceiling'));lights.push({s:t.s+after*.5,x,y:t.y+high-.05,long:1.2});
  return {long:end-s,half,drop:y-t.y+.2,headroom:high,lanes:[{x0,x1,s0:s,s1:end,line:[[s,y],...t.bend,[end,t.y-.2]]}],flights:t.steps.map(f=>({...f,x0,x1})),
    features:[overStairs(name+' rail',t.bend,x+rail),...edging('Snowy stair ledge',t.bend,x0,x1,.42)],solids,lights,gaps:[]};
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
export function carPark({s,x,y,levels=5,half=16,storey=4.8,deck=20,ramp=18,first=22,slab=.32,open=-1,seed=0}){
  const x0=x-half, x1=x+half, lanes=[], solids=[], features=[], lights=[], gaps=[], end=s+first+(levels-1)*(ramp+deck), EDGE=8, PILE=storey-1.7;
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
    if(i)for(const [d,k] of [[3.2,-.8*way],[13.4,.8*way]])if(open*k<.2||i%2)features.push({kind:'rail',name:'Snowed-in car',s:a+d-3.2,x:x+k*(half-1.6),colour:['#a8322a','#27507d','#c7cbd0','#5b6b4a'][(i+(d|0))%4],path:[[0,.66],[.5,.66],[1.35,1],[2.75,1],[3.6,.66],[4.6,.66]],h:.66,w:1.7,box:true,solid:true,street:true,ramp:3.4,look:'cabs',cars:1});
    if(i===levels-1){a=b;break;}
    // Down a storey.
    const c=b+ramp, d0=h, d1=h-storey, L=(m,n,line)=>lanes.push({x0:m,x1:n,s0:b,s1:c,line});
    const slope=[[b,d0],[c,d1]], cliff=[[b,d0],[b+EDGE,d0],[b+EDGE+.05,d1+PILE],[c-1,d1]], put=(k,line)=>k>0?L(x,x1,line):L(x0,x,line);
    put(way,slope);put(-way,cliff);
    solids.push(box(b+EDGE-.4,b+EDGE-.02,way>0?x0:x,way>0?x:x1,d1-1,d0-.16,'slab','Deck edge'));
    // A low wall between the two, stepping down with the ramp.
    for(let k=b+1.5;k<c-1.5;k+=3){const e=Math.min(c-1.5,k+3), t=Math.max(along(slope,k),along(cliff,k));solids.push(box(k,e,x-.16,x+.16,d1-1,t+.7,'parapet','Wall',{cap:true}));}
    features.push({kind:'rail',name:['Roof ramp rail','Third floor rail','Second floor rail','Last ramp rail'][i]||'Ramp rail',s:b+2,x:down+way*.4,colour:YELLOW,parts:[['down',11]],w:.08,bare:true,street:true,h:.5,bank:{h:.36,run:2.4,w:1.1,gap:.35}});
    a=c;h=d1;
  }
  return {long:end-s,half,drop:y-low,headroom:storey-slab,lanes,flights:[],features,solids,lights,gaps,levels};
}
/* A subway station. Stairs go down off the street in two goes, then there is a long platform with a train standing at it, and a last flight down to where the hill
   has caught up. `drop` is how far the street falls beside it. */
export function station({s,x,y,long=158,half=22,drop=13.6,high=6}){
  const x0=x-half, x1=x+half, FLAT=16, REST=4, n=[13,13,12], stairs=n.reduce((a,k)=>a+k,0)*RISE, run=n.reduce((a,k)=>a+k,0)*TREAD, plat=long-FLAT-REST-run-24, left=drop-stairs, tilt=left/(FLAT+REST+plat+24);
  const line=[[s,y]], flights=[], sets=[];let a=s, h=y;const go=m=>{a+=m;h-=m*tilt;line.push([a,h]);}, down=k=>{const from=[a,h];flights.push({s:a,y:h,n:k,x0,x1});a+=k*TREAD;h-=k*RISE;line.push([a,h]);sets.push([from,[a,h]]);};
  go(FLAT);down(n[0]);go(REST);down(n[1]);const p=a, py=h;go(plat);down(n[2]);go(24);
  const top=y+high, end=s+long, first=[...sets[0],...sets[1]], solids=[box(s-.2,end,x0,x1,top,top+.4,'ceiling','Ceiling')], lights=[], at=d=>along(line,d);
  // Walls: the front with its wide mouth, the street side all the way along, and the back with the way out.
  for(const [c,e] of [[x0,x-13],[x+13,x1]])solids.push(box(s,s+.35,c,e,y-2,top,'stone','Wall'),box(end-.35,end,c,e,h-1.5,top,'stone','Wall'));
  solids.push(box(end-.35,end,x-13,x+13,h+4.4,top,'stone','Wall'));
  for(let d=s;d<end-.1;d+=long/8)for(const c of [x0-.18,x1-.18])solids.push(box(d,Math.min(end,d+long/8),c,c+.36,at(d+long/8)-2,top,'stone','Wall'));
  for(let d=p+8;d<p+plat-6;d+=14)for(const c of [-.46,.3])solids.push(box(d-.35,d+.35,x+c*half-.35,x+c*half+.35,at(d)-.8,top,'marble','Column'));
  for(let d=s+7;d<end;d+=12)for(const c of [-.6,0,.6])lights.push(d<p?{s:d,x:x+c*half,y:top-.06,long:3}:{s:d,x:x+c*half,y:Math.min(top-.5,at(d)+5.4),ball:true});
  const T=(name,d,u,long,more,colour)=>flat(name,p+d,x+u,long,{colour,...more}), last=sets[2], thin={box:false,solid:false,ledge:false,street:true};
  return {long,half,drop:y-h,headroom:high,lanes:[{x0,x1,s0:s,s1:end,line}],flights,platform:[p,p+plat],lights,gaps:[],solids,features:[
    overStairs('Station handrail',first,x+3),overStairs('Escalator',first,x-6,{ledge:true,w:.8}),overStairs('Station ledge',first,x+12,{ledge:true}),...edging('Snowy stair ledge',first,x0,x1),...edging('Snowy stair ledge',last,x0,x1),
    ...[-3,0].map((u,i)=>flat('Turnstile '+(i+1),s+5.5,x+u,6,{h:.4,w:.24,colour:'#8d99a4'})),
    {kind:'rail',name:'The last train',s:p+12,x:x-15.5,colour:'#b9c1ca',parts:[['down',24]],h:1.5,w:2.5,box:true,solid:true,street:true,ramp:7,look:'train'},
    T('Platform bench',8,4,8,{colour:WOOD}),T('Platform edge',26,-9.5,12,{h:.36,w:.7}),T('Yellow bar',30,3,9,{...thin,w:.07,colour:YELLOW}),T('Newspaper stand',46,14,7,{h:.42,w:1.1}),T('Long bench',50,-1,9,{colour:WOOD}),T('Ticket counter',60,8,8,{w:.9,look:'desk',colour:'#4a3a33'}),
    overStairs('Way out handrail',last,x+1),overStairs('Way out ledge',last,x-7,{ledge:true})]};
}
/* A park on the roofs that somebody built and told nobody about. A bank of snow goes up behind a hoarding, the roofs run nearly level while the street falls away beside them,
   and at the end you drop off the edge onto a long slope of snow somebody shovelled. `street(s)` is how high the street is, `edge` where the roofs stop. */
export function roofs({s,x,y,long=158,half=16,street,up=2.2}){
  const x0=x-half, x1=x+half, A=s+3, B=A+13, STEP=s+66, EDGE=s+112, OUT=s+long, G=.056, line=[[s,y],[A,y],[B,y+up]];
  const h1=y+up-(STEP-B)*G, h2=h1-1.1, h3=h2-(EDGE-STEP)*G, foot=Math.min(OUT-6,EDGE+(h3-street(EDGE+16))/.5);
  line.push([STEP,h1],[STEP+.05,h2+.35],[STEP+5,h2-5*G],[EDGE,h3],[EDGE+.05,h3-.5],[foot,street(foot)],[OUT,street(OUT)]);
  const at=d=>along(line,d), solids=[], lights=[];
  // The hoarding, with the one board that was never nailed down.
  solids.push(box(s,s+.25,x0,x+5,y-1,y+4.6,'hoarding','Hoarding'),box(s,s+.25,x+13,x1,y-1,y+4.6,'hoarding','Hoarding'));
  // The walls of the houses, from the street to a low wall round the roof, on the street side and at the back.
  for(let d=s;d<EDGE-.1;d+=6)for(const c of [x0-.25,x1-.05]){const e=Math.min(EDGE,d+6);solids.push(box(d,e,c,c+.3,street(e)-2,Math.max(at(d),at(e))+1,'brick','Wall',{cap:true}));}
  for(const [d,u,w,l,tall] of [[30,-11,3,4,2.6],[58,10,4,5,2.9],[84,-12,3.4,3.4,2.4]])solids.push(box(s+d,s+d+l,x+u-w/2,x+u+w/2,at(s+d+l)-.8,at(s+d)+tall,'brick','Stair head',{cap:true}));
  for(let d=20;d<112;d+=15)for(const c of [-.93,.93])lights.push({s:s+d,x:x+c*half,y:at(s+d)+3.4,ball:true,low:true});
  const jump=(name,d,u,o)=>({kind:'jump',name,size:'S',s:s+d,x:x+u,h:.9,angle:20,table:3,land:12,width:5,kick:0,...o});
  return {long,half,drop:y-street(OUT),headroom:9,edge:EDGE-s,lanes:[{x0,x1,s0:s,s1:OUT,line}],flights:[],lights,gaps:[],solids,features:[
    flat('Skylight ledge',s+22,x-5,9,{w:.9,h:.4}),flat('Chimney rail',s+22,x+2,9,{box:false,solid:false,ledge:false,street:true,w:.07,colour:RED}),jump('Rooftop kicker',30,9,{h:1}),
    flat('Air duct',s+42,x-3,10,{w:.8,h:.42,colour:'#9aa6b0'}),flat('Laundry pole',s+44,x+3,8,{box:false,solid:false,ledge:false,street:true,w:.09,colour:YELLOW}),
    {kind:'rail',name:'Water pipe',s:s+72,x:x-6,bare:true,street:true,tube:true,w:.32,h:.4,colour:'#2a5f9e',curve:[[3,0],[3,9],[3,-9],[2,0]],parts:[['down',11]]},flat('Pigeon loft',s+76,x+1,8,{w:1.3,h:.4,colour:WOOD}),flat('Pool edge',s+74,x+8,10,{w:.7}),
    jump('Off the roof',98,-2,{h:.9,table:3.2,land:14,width:6}),flat('Gutter',s+92,x+11,10,{w:.5,h:.4,colour:'#8d99a4'})]};
}
/* A stone bridge to ride under: `wide` is the opening, `deep` how far it is through. */
export function bridge({s,x,y,wide=12,deep=6,high=5.4,half=24,rise=1.2}){
  const solids=[box(s,s+deep,x-half,x-wide/2,y-3,y+high+rise,'stone','Bridge',{cap:true}),box(s,s+deep,x+wide/2,x+half,y-3,y+high+rise,'stone','Bridge',{cap:true}),box(s,s+deep,x-wide/2,x+wide/2,y+high,y+high+rise,'arch','Bridge',{cap:true})];
  return {long:deep,half,drop:0,headroom:high,lanes:[],flights:[],features:[],solids,lights:[{s:s+deep/2,x,y:y+high-.2,ball:true}],gaps:[]};
}
/* The wooden roof builders put over a pavement, on steel legs. */
export function shed({s,x,y=()=>0,long=18,half=1.7,high=4}){
  const solids=[];for(let d=0;d<long;d+=6){const e=Math.min(long,d+6), h=y(s+d);solids.push(box(s+d,s+e,x-half,x+half,h+high,h+high+.9,'shed','Roof',{cap:true}));for(const k of [-1,1])solids.push(box(s+d+.4,s+d+.52,x+k*(half-.15)-.06,x+k*(half-.15)+.06,h-.6,h+high,'pole','Post'));}
  return {long,half,drop:0,headroom:high,lanes:[],flights:[],features:[],solids,lights:[],gaps:[]};
}
export const ROOMS={office,hallStairs,stairwell,lobby,carPark,station,roofs,bridge,shed};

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
      if(b.sill){ // you never run into the end of a sill: it turns you out along the wall, a little more with every step
        if(s<=b.s0||s>=b.s1||b.y0>height(s,x)+LOW||b.y1<height(s,x)+.12)continue;const wall=b.face>0?b.x0:b.x1, out=(b.x1-b.x0)*Math.min(1,(s-b.s0)/1.4), u=(x-wall)*b.face;
        if(u<-.05||u>=out+.2)continue;return {s,x:wall+b.face*(out-.02),r:.02,k:(b.y1-height(s,x))/8.4,what:b.what,tough:99,box:b};
      }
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
/* Keeps a camera out of walls and ceilings. Posts, columns and window sills don't count: they pass through the picture in a moment, and a camera that jumps at each of them
   is worse. `free` is how far along the line from your head to where it wants to be it can see, 0 to 1. All places are [x, y, s] of the course. */
const slim=b=>b.sill||Math.max(b.s1-b.s0,b.x1-b.x0)<1.3;
function free(city,a,b,m=.22){
  const N=24;for(let i=1;i<=N;i++){const u=i/N, x=a[0]+(b[0]-a[0])*u, y=a[1]+(b[1]-a[1])*u, s=a[2]+(b[2]-a[2])*u;for(const o of city.near(s))if(!slim(o)&&s>o.s0-m&&s<o.s1+m&&x>o.x0-m&&x<o.x1+m&&y>o.y0-m&&y<o.y1+m)return (i-1)/N;}
  return 1;
}
// The same, at once and by itself: for a camera that has to be right this very moment.
export function clipBoxes(city,height,head,eye){
  const k=free(city,head,eye);
  if(k<1){
    const flat=Math.hypot(eye[0]-head[0],eye[2]-head[2]), rise=(eye[1]-head[1])*k, room=city.roof(head[2],head[0],head[1]-1.2)-.3-head[1], lift=Math.max(rise,Math.min(room,Math.sqrt(Math.max(0,1.5**2-(flat*k)**2))));
    eye[0]=head[0]+(eye[0]-head[0])*k;eye[1]=head[1]+lift;eye[2]=head[2]+(eye[2]-head[2])*k;
  }
  eye[1]=Math.max(eye[1],height(eye[2],eye[0])+.35);return k;
}
/* The one that rides along. It looks a moment ahead, so it is already coming closer or rising when the wall arrives, and drifts back out slowly.
   `going` is how fast you move, [x, y, s] a second. */
export function makeClip(){
  const SOON=.35, LIFTS=[0,.5,1,1.5,2.2,3];let k=1, up=0, fresh=true;
  const best=(city,height,head,eye)=>{
    let most=-1, at=0;const snow=height(eye[2],eye[0])+.45;
    for(const u of LIFTS){const e=[eye[0],Math.max(eye[1]+u,snow),eye[2]], f=free(city,head,e);if(f>most+.04){most=f;at=e[1]-eye[1];}if(f===1)break;}
    return [most,at];
  };
  return {
    reset(){fresh=true;},
    step(city,height,head,eye,going,dt){
      const ahead=p=>p.map((v,i)=>v+going[i]*SOON), a=best(city,height,head,eye), b=best(city,height,ahead(head),ahead(eye)), wk=Math.max(.16,Math.min(a[0],b[0])), wu=a[0]<b[0]?a[1]:b[1], ease=r=>fresh?1:1-Math.exp(-dt*r);
      k+=(wk-k)*ease(wk<k?7:1.8);up+=(wu-up)*ease(Math.abs(wu)>Math.abs(up)?6:1.8);fresh=false;
      const far=Math.hypot(eye[0]-head[0],eye[2]-head[2])*k, y=head[1]+(eye[1]+up-head[1])*k, lift=Math.sqrt(Math.max(0,1.5**2-far**2)); // close behind, it looks over your shoulder
      eye[0]=head[0]+(eye[0]-head[0])*k;eye[2]=head[2]+(eye[2]-head[2])*k;
      const top=city.roof(eye[2],eye[0],Math.min(y,head[1])-1.2)-.3;eye[1]=Math.max(Math.min(Math.max(y,head[1]+lift*(1-k)),top),height(eye[2],eye[0])+.35);return k;
    }
  };
}
