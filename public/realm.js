/* Worlds people build themselves: a whole made-up mountain, its ways down and the giant pieces on it. No graphics in here.
   Like a park (parks.js), a world is written out in full in the name of its run: 'own2' and then letters and digits. So a link, a ghost, a replay or a
   friend in your group brings the whole mountain along, and nothing is kept on a server. planOf() turns it into the kind of plan peaks.js raises
   mountains from, the same way as Leviathan Peak and the rest.
   To offer a new piece, add a line to PIECES with a letter nobody has used. Never change or reuse a letter or a list's order: old links are written with them. */
import {roll} from './roam.js';
import {towersOf} from './liftline.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return mix(mix(roll(i,j,k),roll(i+1,j,k),u),mix(roll(i,j+1,k),roll(i+1,j+1,k),u),v);};
const DIGITS='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', BASE=62;
export const REALM=/^own2[0-9A-Za-z]{20,900}$/;
export const MOST=120, FIRST=440, LAST=5000, GAP=540, WIDE=800, OUT=940; // pieces in a world; where the first and last drop may be, and how far apart; how far out a route and a piece can go
export const DROPS=[3,8], HALF=28; // fewest and most drops, and half the width of a route
export const INKS=[['Pink','#ff3d81'],['Orange','#ffb000'],['Blue','#22d3ee'],['Green','#3ddc84'],['Purple','#a855f7'],['White','#eef2f8']];

/* ---------- the look of a world ---------- */
const FEEL={float:.85,cushion:3};
export const THEMES=[
  {name:'Big snow',note:'Clear sky, firs and dark rock.',ground:'#f3f7ff',rock:'#5d6273',sky:'#9cc4ec',woods:1,far:'spire',...FEEL,decor:{time:'morning'}},
  {name:'Sundown',note:'The last light on jagged towers.',ground:'#f7e7ea',rock:'#5a4a66',sky:'#e8a48e',woods:1,far:'spire',...FEEL,decor:{time:'evening'}},
  {name:'Volcano',note:'Ash, basalt and a red sky.',ground:'#a79aa2',rock:'#2c2329',sky:'#7a3238',woods:.25,far:'basalt',...FEEL,decor:{time:'ember',look:'ash'}},
  {name:'Pinball',note:'Neon at night.',ground:'#6f5fe0',rock:'#231b4a',sky:'#0f0a2a',woods:0,far:'post',...FEEL,decor:{night:true,look:'felt'}},
  {name:'Moon',note:'You fall slowly, so everything goes far.',ground:'#9a9aa4',rock:'#55565f',sky:'#07080f',woods:0,far:'boulder',float:.38,cushion:4,decor:{time:'space',look:'dust'}},
  {name:'Sweets',note:'Icing, ice cream and pink light.',ground:'#ffe0ee',rock:'#c58a8f',sky:'#ffb3dc',woods:0,far:'cone',...FEEL,decor:{time:'candy',look:'icing'}}
];
export const STEEP=['Mellow','Steep','Very steep'], WILD=['Smooth','Rolling','Rugged','Wild','Extreme'], SOME=['None','Some','Lots'];
const SHELF=[12.5,14.5,16.5], ROUGH=[.2,.6,1,1.5,2.1];
export const FACES=[['Small drop',10,140],['Big drop',15,215],['Giant drop',18.5,290]]; // name, how much steeper than the rest in degrees, and how long
export const LEVELS=[['green','Easy'],['blue','Medium'],['black','Hard'],['double','Expert']];
/* What a route can be called: picked from here, never typed, so a link can't bring rude words onto the mountain. Its place in the list is in the link. */
export const NAMES=['Sky Ladder','Long Way Down','Thunder Run','Moonshot','The Chute','Snowblind','Wild Goose','Avalanche Alley','Free Fall','Lost Compass','Rocket Road','Cloud Nine','Switchback','The Big Easy','Frostbite','Night Owl','Lightning','Ghost Line','Dragon Tail','Gravity Lane','Echo Canyon','Hang Time','Slingshot','The Spine','White Rabbit','Jet Stream','Tumbleweed','Snow Angel','Overdrive','Lucky Seven','Polar Express Lane','High Noon','The Plunge','Zigzag','Boomerang','Yeti Track','Hocus Pocus','Powder Keg','Roller Coaster','Blue Comet','Icebreaker','Sidewinder','Top Secret','The Shortcut','Whiteout','Daredevil','Paper Plane','Kingfisher','Falling Star','Bigfoot','Magic Carpet','Hot Cocoa','Tiptoe','Northern Lights','Wolf Pack','Runaway Train','Marshmallow','Shooting Star','The Detour','Backflip Bend','Cannonball','Home Stretch'];

/* ---------- the pieces ----------
   `box(size)` is the ground it takes along its own line: [metres before its spot, metres after, half its width]. `posts` are parts you can ride into, as
   [metres down, metres to the left, radius, height, what]. `put(t,o)` sets it out, with the tools of peaks.js in t. */
const metres=(...l)=>l.map(n=>n+' m');
const KICK=['S','M','L','XL'], WIDTH=[10,11,14,17], RISE=[17,23,28,36]; // of the kickers in peaks.js, and how long their ramps are
const kicker=(sizes,more)=>({group:'Jumps',paint:0,lip:true,box:z=>{const i=KICK.indexOf(sizes[z]);return [RISE[i]+14,34,WIDTH[i]/2+1];},put:(t,o)=>t.kick(sizes[o.size],o,more(o.size,o)),sizes});
const rail=(longs,more,o={})=>({group:'Rails',paint:2,sizes:metres(...longs),box:z=>{const m=more(z);return [4,longs[z]+34,(m.w||.5)/2+1.6+Math.abs(m.sway||0)];},put:(t,p)=>t.rail(longs[p.size],p,more(p.size)),...o});
const flat=(wide,long)=>z=>[long[z]/2+2,long[z]/2+2,wide[z]/2+1], disc=r=>()=>[r+1,r+1,r+.5];
const tower=(r,tall)=>z=>[[0,0,r[z]*.92,tall?tall[z]:r[z]*4]];
export const PIECES=[
  {id:'a',name:'Giant kicker',usual:2,...kicker(KICK,()=>({}))},
  {id:'b',name:'Ring kicker',usual:2,...kicker(KICK,z=>({ring:[1,2,2,3][z]}))},
  {id:'c',name:'Smash kicker',usual:1,...kicker(['M','L','XL'],(z,o)=>({pane:2.3,glass:{name:'Smash',kind:'glass',colour:INKS[o.paint][1]}}))},
  {id:'d',name:'Long rail',usual:1,...rail([90,150,220,280],z=>({rise:[2,4,6,8][z]}))},
  {id:'e',name:'Snake rail',usual:1,...rail([120,180,250],z=>({rise:[3,4,6][z],sway:[4,6,9][z],waves:[1,1,1.5][z]}))},
  {id:'f',name:'Sky rail',usual:0,...rail([150,220,300],z=>({rise:[7,9,12][z],w:.6}))},
  {id:'g',name:'Wide slide',usual:1,...rail([60,90,120],()=>({tube:false,box:true,w:1.6,h:.4}))},
  {id:'h',name:'Glass pipe',usual:0,...rail([150,220],z=>({rise:3+3*z,w:.7,glass:true}))},
  {id:'i',name:'Backbone',usual:0,...rail([150,250],z=>({rise:4+4*z,w:.7,bone:true,colour:'#efe6d2',sway:6+2*z,waves:1+z/2}),{paint:undefined})},
  {id:'j',name:'Wire ramp',usual:0,...rail([150,240],z=>({rise:5+z,w:.7,wire:true,sway:6+z*3,waves:1}))},
  {id:'k',name:'Candy cane',usual:0,...rail([150,230],z=>({rise:4+2*z,w:.62,cane:'#e02235',colour:'#fffaf5'}),{paint:undefined})},
  {id:'l',name:'Rocket',usual:0,...rail([220],()=>({rise:4,w:.8,hull:'rocket',colour:'#eef2f8'}),{paint:undefined})},
  {id:'m',group:'Boosts',name:'Speed strip',sizes:['Short','Long'],usual:0,paint:1,box:flat([11,11],[70,150]),put:(t,o)=>t.pad(o,{kind:'boost',w:11,l:[70,150][o.size],to:[25,30][o.size],push:16})},
  {id:'n',group:'Boosts',name:'Blast hole',sizes:['S','M','L'],usual:1,box:disc(4),put:(t,o)=>t.pad(o,{kind:'vent',r:3.4,up:[11,14,17][o.size],tall:11})},
  {id:'o',group:'Boosts',name:'Bumper',sizes:['One size'],usual:0,paint:0,box:disc(3.5),put:(t,o)=>t.pad(o,{kind:'bumper',r:3.3,up:9.5,high:2.6})},
  {id:'p',group:'Boosts',name:'Jelly',sizes:metres(40,80,130),usual:1,paint:0,box:flat([15,18,22],[40,80,130]),put:(t,o)=>t.pad(o,{kind:'jelly',w:[15,18,22][o.size],l:[40,80,130][o.size],up:11+o.size,high:.7})},
  {id:'q',group:'Boosts',name:'Cannon',sizes:['S','L'],usual:0,paint:0,box:()=>[6,22,8],put:(t,o)=>t.pad(o,{kind:'cannon',r:3.4,v:[29,34][o.size],angle:.55,pay:300})},
  {id:'r',group:'Boosts',name:'Air jet',sizes:['S','L'],usual:0,box:disc(4),put:(t,o)=>t.pad(o,{kind:'jet',r:3.2,up:[7,10][o.size],tall:16,name:'Air jet'})},
  {id:'s',group:'Boosts',name:'Targets',sizes:['3','5','7'],usual:1,paint:0,box:z=>[2,3,(3+2*z)*2.7+1],put:(t,o)=>{const n=3+2*o.size;for(let i=0;i<n;i++)t.pane(o,(i-(n-1)/2)*5.4,0,{kind:'target',w:4.6,h:3.4,name:'Target',pay:100,colour:INKS[(o.paint+i)%5][1]});}},
  {id:'t',group:'Boosts',name:'Wafer walls',sizes:['2','4'],usual:0,box:z=>[2,12+18*z,5.5],put:(t,o)=>{for(let i=0;i<2+2*o.size;i++)t.pane(o,0,i*9,{kind:'wafer',w:9,h:6,name:'Wafer wall',colour:'#e8b877'});}},
  // The land itself: these push the mountain up or dig it out. Routes cut through whatever stands in their way.
  {id:'A',group:'Land',name:'Peak',sizes:['S','M','L'],usual:1,land:{r:[130,200,290],h:[70,130,200]}},
  {id:'B',group:'Land',name:'Ridge',sizes:['S','M','L'],usual:1,land:{r:[80,110,150],h:[45,75,120],long:[240,380,560]}},
  {id:'C',group:'Land',name:'Canyon',sizes:['S','M','L'],usual:1,land:{r:[70,95,130],h:[-40,-65,-95],long:[240,380,560]}},
  {id:'D',group:'Land',name:'Bowl',sizes:['S','M','L'],usual:1,land:{r:[120,170,240],h:[-35,-55,-80],rim:.3}},
  {id:'E',group:'Scenery',name:'Rock tower',sizes:['S','M','L'],usual:1,off:true,posts:tower([9,14,21]),put:(t,o)=>{const r=[9,14,21][o.size];t.sight(o,{kind:'spire',tower:true,r,tall:r*5});}},
  {id:'F',group:'Scenery',name:'Ice arch',sizes:['S','L'],usual:0,posts:z=>[-1,1].map(k=>[0,k*[24,35][z],1.2,16]),put:(t,o)=>t.sight(o,{kind:'arch',wide:[24,35][o.size],tall:[22,32][o.size]})},
  {id:'G',group:'Scenery',name:'Rib cage',sizes:['S','L'],usual:0,turnless:true,posts:z=>{const long=[120,210][z], n=Math.round(long/15), out=[];for(let i=0;i<=n;i++)for(const k of [-1,1])out.push([long*(i/n-.5),k*[25,27][z]*(.55+.45*Math.sin(Math.PI*i/n)**.7),1.05,14]);return out;},
    put:(t,o)=>{const long=[120,210][o.size];t.sight(o,{kind:'ribs',s0:o.s-long/2,long,n:Math.round(long/15),wide:[25,27][o.size],tall:[20,30][o.size]});}},
  {id:'H',group:'Scenery',name:'Giant skull',sizes:['One size'],usual:0,turnless:true,posts:()=>[-1,1].flatMap(k=>[[0,k*17,1.1,16],[-6,k*17.6,1,3],[-12,k*17.4,1,3],[-18,k*16.6,1,3],[-24,k*14.8,1,3]]),put:(t,o)=>t.sight(o,{kind:'skull'})},
  {id:'I',group:'Scenery',name:'Crystals',sizes:['S','M','L'],usual:1,off:true,posts:z=>[[0,0,1.1,[8,14,22][z]]],put:(t,o)=>t.sight(o,{kind:'crystal',tall:[9,16,26][o.size],hue:roll(o.s,o.x,8)})},
  {id:'J',group:'Scenery',name:'Giant donut',sizes:['One size'],usual:0,turnless:true,posts:()=>[-1,1].map(k=>[0,k*26,5.5,18,'Donut']),put:(t,o)=>t.sight(o,{kind:'donut',r:26})},
  {id:'K',group:'Scenery',name:'Fangs',sizes:['One size'],usual:0,turnless:true,posts:()=>[-1,1].map(k=>[0,k*34,2.4,18,'Fang']),put:(t,o)=>t.sight(o,{kind:'fang',wide:34,tall:30})},
  {id:'L',group:'Scenery',name:'Lollipop',sizes:['S','L'],usual:0,off:true,posts:()=>[[0,0,.8,11,'Lollipop']],put:(t,o)=>t.sight(o,{kind:'lolly',tall:[11,17][o.size],hue:roll(o.s,o.x,48)})},
  {id:'N',group:'Scenery',name:'Moon base',sizes:['One size'],usual:0,off:true,turnless:true,posts:()=>[[0,0,15,12,'Dome'],[4,24,9,8,'Dome']],put:(t,o)=>t.sight(o,{kind:'domes'})}
];
export const GROUPS=['Jumps','Rails','Boosts','Land','Scenery'];
const BY=Object.fromEntries(PIECES.map(p=>[p.id,p]));
export const pieceOf=o=>BY[o.id];
export const item=(id,s,x,size=BY[id].usual,paint=BY[id].paint??0)=>({id,s,x,size,paint});
export const rideable=o=>!!BY[o.id].box;

/* ---------- where things are ---------- */
// Where route `r` is at `s`, in metres left of the middle. It runs straight after each drop, so you take off and land in line, and moves across in between.
const HOLD=235, SET=95;
// Side by side at the top and again at the last drop, in the order they come in, so no two ever cross there.
const beside=(w,r,k,gap)=>{const x=w.routes[r].x[k];let n=0;for(let i=0;i<w.routes.length;i++){const y=w.routes[i].x[k];if(y<x||y===x&&i<r)n++;}return (n-(w.routes.length-1)/2)*gap;};
const topAt=(w,r)=>beside(w,r,0,64), endAt=(w,r)=>beside(w,r,w.drops.length-2,50);
export const crossAt=(w,r,k)=>k<w.drops.length-1?w.routes[r].x[k]:endAt(w,r); // every route comes together at the last drop
export function routeX(w,r,s){
  let a=130, at=topAt(w,r);for(let k=0;k<w.drops.length;k++){const l=w.drops[k].s, b=l-SET, x=crossAt(w,r,k);if(s<=b)return mix(at,x,ease((s-a)/(b-a)));if(s<=l+HOLD)return x;a=l+HOLD;at=x;}return at;
}
export const lastOf=w=>w.drops.at(-1).s, longOf=w=>Math.ceil((lastOf(w)+900)/32)*32;
// The route nearest to a spot: {r, off}. Past the last drop there is only the one way out, down the middle.
export function routeAt(w,s,x){
  if(s>lastOf(w)-40)return {r:-1,off:x};
  let best={r:0,off:1e9};for(let r=0;r<w.routes.length;r++){const off=x-routeX(w,r,s);if(Math.abs(off)<Math.abs(best.off))best={r,off};}return best;
}
// Which way a piece points: down the route it stands on, or straight down the hill. Radians to the left.
export function wayAt(w,o){if(BY[o.id].turnless||BY[o.id].land)return 0;const {r,off}=routeAt(w,o.s,o.x);return r<0||Math.abs(off)>HALF+8?0:Math.atan((routeX(w,r,o.s+14)-routeX(w,r,o.s-14))/28);}
// Points along the middle of a piece, each with how far it reaches from there.
function shadow(w,o){
  const p=BY[o.id], way=wayAt(w,o), c=Math.cos(way), n=Math.sin(way), at=(d,e,r)=>[o.s+d*c-e*n,o.x+d*n+e*c,r];
  if(p.posts)return p.posts(o.size).map(([d,e,r])=>at(d,e,r+1.5));
  const [a,b,half]=p.box(o.size), out=[];if(half>b+a){const m=Math.ceil(half*2/6);for(let i=0;i<=m;i++)out.push(at(0,-half+2*half*i/m,3));return out;} // a row across
  const step=Math.max(3,half), m=Math.max(1,Math.ceil((a+b-half)/step));for(let i=0;i<=m;i++)out.push(at(-a+half/2+(a+b-half)*i/m,0,half));return out;
}
const spread=w=>{const p=BY[w.id];if(p.posts)return 120;const [a,b,h]=p.box(w.size);return Math.max(a,b)+h;};
/* Why a piece can't stand where it is: 'edge', 'taken', 'route' (it would block a way down), or '' when it can. */
export function clash(w,o,skip){
  const p=BY[o.id], last=lastOf(w);if(Math.abs(o.x)>OUT||o.s<(p.land?100:210)||o.s>last+(p.land?300:480))return 'edge';
  if(p.land)return '';
  if(p.box&&o.s+p.box(o.size)[1]>last+560)return 'edge'; // the village starts here
  const mine=shadow(w,o);
  if(p.off&&mine.some(([s,x,r])=>s>last-40?Math.abs(x)<46+r:w.routes.some((_,i)=>Math.abs(x-routeX(w,i,s))<HALF+r)))return 'route';
  const far=spread(o);
  return w.items.some(q=>{const k=BY[q.id];if(q===skip||q===o||k.land||p.posts&&k.posts&&!(p.off&&k.off)||Math.abs(q.s-o.s)>far+spread(q)||Math.abs(q.x-o.x)>far+spread(q))return false;
    return shadow(w,q).some(([s,x,r])=>mine.some(([a,b,e])=>(s-a)**2+(x-b)**2<(r+e)**2));})?'taken':'';
}
// A big jump wants a drop to land on: near one, its lip goes right to the edge.
export function settle(w,o){const p=BY[o.id];o={...o,s:Math.round(o.s/2)*2,x:Math.round(o.x)||0};if(p.lip){const l=w.drops.find(d=>o.s>d.s-90&&o.s<d.s+60);if(l)o.s=l.s;}return o;}
// The nearest place it fits to where you want it. Null when there is none near by.
export function nearest(w,o,skip){
  o=settle(w,o);if(!clash(w,o,skip))return o;let best=null, least=1e9;
  for(let d=0;d<=420&&d<least;d+=12)for(const k of d?[1,-1]:[1])for(const e of [0,8,-8,16,-16,24,-24,40,-40,60,-60]){
    const q=settle(w,{...o,s:o.s+k*d,x:clamp(o.x+e,-OUT,OUT)}), far=Math.abs(q.s-o.s)+Math.abs(q.x-o.x)*2;if(far<least&&!clash(w,q,skip)){least=far;best=q;}}
  return best;
}

/* ---------- changing a world ----------
   Each of these gives back a new world, or null when it can't be done. Pieces go along with the route or the drop they stand on. */
export const copyOf=w=>({...w,drops:w.drops.map(d=>({...d})),routes:w.routes.map(r=>({...r,x:[...r.x]})),items:w.items.map(o=>({...o}))});
// Sets the pieces of `w` out again on `next`, whose routes or drops lie elsewhere. {world, lost}: how many found no room any more.
function carry(w,next,k=-1){
  const by=k<0?0:next.drops[k].s-w.drops[k].s, d=k<0?0:w.drops[k].s, a=k>0?w.drops[k-1].s+HOLD:130, b=k>=0&&k<w.drops.length-1?w.drops[k+1].s-SET:1e9, stay=[], move=[];
  for(const o of w.items){
    if(BY[o.id].land){stay.push({...o});continue;}
    const s=o.s+(!by?0:o.s<d-SET?by*clamp((o.s-a)/(d-SET-a),0,1):o.s<=d+HOLD?by:b>1e8?by:by*clamp((b-o.s)/(b-d-HOLD),0,1)), {r,off}=routeAt(w,o.s,o.x), x=r>=0&&Math.abs(off)<130&&next.routes[r]?o.x+routeX(next,r,s)-routeX(w,r,o.s):o.x;
    (Math.abs(s-o.s)+Math.abs(x-o.x)<.5?stay:move).push({...o,s:Math.round(s/2)*2,x:clamp(Math.round(x),-OUT,OUT)||0});
  }
  next.items=[];let lost=0;for(const o of [...stay,...move]){const q=clash(next,o)?nearest(next,o):o;if(q)next.items.push(q);else lost++;}
  return {world:next,lost};
}
export function moveWay(w,r,k,x){const n=copyOf(w);n.routes[r].x[k]=clamp(Math.round(x),-WIDE,WIDE)||0;return carry(w,n);}
export const dropRoom=(w,k)=>[k?w.drops[k-1].s+GAP:FIRST,k<w.drops.length-1?w.drops[k+1].s-GAP:LAST];
export function moveDrop(w,k,s){const n=copyOf(w), [a,b]=dropRoom(w,k);n.drops[k].s=Math.round(clamp(s,a,b)/10)*10;return carry(w,n,k);}
export function addDrop(w){
  if(w.drops.length>=DROPS[1])return null;let at=-1, room=GAP*2-1;for(let k=1;k<w.drops.length;k++){const gap=w.drops[k].s-w.drops[k-1].s;if(gap>room){room=gap;at=k;}}
  const n=copyOf(w);
  if(at>0){const s=Math.round((w.drops[at-1].s+w.drops[at].s)/20)*10;n.drops.splice(at,0,{s,face:1});n.routes.forEach((r,i)=>r.x.splice(at,0,Math.round(clamp(routeX(w,i,s),-WIDE,WIDE))||0));}
  else{const s=Math.min(LAST,lastOf(w)+640);if(s-lastOf(w)<GAP)return null;at=w.drops.length;n.drops.push({s,face:1});n.routes.forEach((r,i)=>r.x.push(endAt(w,i)));}
  return {...carry(w,n),at};
}
export function cutDrop(w,k){if(w.drops.length<=DROPS[0])return null;const n=copyOf(w), end=k===w.drops.length-1;n.drops.splice(k,1);n.routes.forEach(r=>r.x.splice(end?k-1:k,1));return carry(w,n);}
export function addRoute(w){
  const i=w.routes.length;if(i>=4)return null;const n=copyOf(w), used=w.routes.map(r=>r.name);let name=(w.seed*7+i*11)%NAMES.length;while(used.includes(name))name=(name+1)%NAMES.length;
  // Down the side with the most room.
  const x=w.drops.slice(0,-1).map((_,k)=>{const at=w.routes.map((_,r)=>crossAt(w,r,k));let best=0, far=-1;for(let q=-WIDE+60;q<=WIDE-60;q+=20){const d=Math.min(260,...at.map(a=>Math.abs(a-q)))-Math.abs(q)*.12;if(d>far){far=d;best=q;}}return best;});
  n.routes.push({level:1,gully:0,name,x});return carry(w,n);
}
// A route goes with everything that stands on it.
export function cutRoute(w,r){if(w.routes.length<2)return null;const n=copyOf(w);n.items=[];const on=o=>{if(BY[o.id].land||o.s>lastOf(w)-40)return false;const q=routeAt(w,o.s,o.x);return q.r===r&&Math.abs(q.off)<HALF+30;}, kept={...w,items:w.items.filter(o=>!on(o))};n.routes.splice(r,1);
  // The routes after it close up, and each brings its pieces from where it was.
  const out=[];for(const o of kept.items){const q=BY[o.id].land?{r:-1}:routeAt(w,o.s,o.x), j=q.r>r?q.r-1:q.r;out.push(q.r>r&&Math.abs(q.off)<130?{...o,x:clamp(Math.round(o.x+routeX(n,j,o.s)-routeX(w,q.r,o.s)),-OUT,OUT)||0}:{...o});}
  let lost=0;for(const o of out){const q=clash(n,o)?nearest(n,o):o;if(q)n.items.push(q);else lost++;}return {world:n,lost,gone:w.items.length-kept.items.length};
}

/* ---------- a world as the name of a run ---------- */
const two=n=>DIGITS[Math.floor(n/BASE)]+DIGITS[n%BASE], one=n=>DIGITS[n];
export function encode(w){
  const head=[w.theme,w.drops.length,w.steep,w.wild,w.woods+3*w.sights,w.seed].map(one).join('');
  return 'own2'+head+w.drops.map(d=>two(d.s/10)+one(d.face)).join('')+one(w.routes.length)+w.routes.map(r=>one(r.level+4*r.gully)+one(r.name)+r.x.slice(0,w.drops.length-1).map(x=>two(x+1000)).join('')).join('')
    +[...w.items].sort((a,b)=>a.s-b.s||a.x-b.x||(a.id<b.id?-1:1)).map(o=>o.id+two(o.s/2)+two(o.x+1000)+one(o.size*6+o.paint)).join('');
}
// Anyone can type a name, so every number is checked. Null if it isn't a world that could have been built here.
export function decode(run){
  if(typeof run!=='string'||!REALM.test(run))return null;let i=4, bad=false;
  const one=()=>{const n=i<run.length?DIGITS.indexOf(run[i++]):-1;if(n<0)bad=true;return n;}, two=()=>one()*BASE+one(), upTo=(n,most)=>{if(n<0||n>=most)bad=true;return n;};
  const w={theme:upTo(one(),THEMES.length)}, n=one();if(n<DROPS[0]||n>DROPS[1])return null;
  w.steep=upTo(one(),3);w.wild=upTo(one(),5);const g=upTo(one(),9);w.woods=g%3;w.sights=g/3|0;w.seed=one();
  w.drops=Array.from({length:n},()=>({s:two()*10,face:upTo(one(),3)}));
  if(bad||w.drops[0].s<FIRST||w.drops.at(-1).s>LAST||w.drops.some((d,k)=>k&&d.s-w.drops[k-1].s<GAP))return null;
  const m=one();if(m<1||m>4)return null;
  w.routes=Array.from({length:m},()=>{const l=upTo(one(),8), name=upTo(one(),NAMES.length), x=Array.from({length:n-1},()=>two()-1000);if(x.some(v=>Math.abs(v)>WIDE))bad=true;return {level:l%4,gully:l>>2,name,x};});
  if(bad||(run.length-i)%6||(run.length-i)/6>MOST)return null;w.items=[];
  while(i<run.length){
    const id=run[i++], s=two()*2, x=two()-1000, look=one(), o={id,s,x,size:look/6|0,paint:look%6};
    if(bad||!Object.hasOwn(BY,id)||o.size>=BY[id].sizes.length||BY[id].paint===undefined&&o.paint||clash(w,o))return null;w.items.push(o);
  }
  return w;
}

/* ---------- a world as a mountain ---------- */
const stampsOf=w=>w.items.filter(o=>BY[o.id].land).map(o=>{const l=BY[o.id].land;return {s:o.s,x:o.x,r:l.r[o.size],h:l.h[o.size],long:(l.long?.[o.size]||0)/2,rim:l.rim||0};});
// What the plans of peaks.js are made of. Every number comes from the world, so it is the same mountain on every phone.
export function planOf(w){
  const T=THEMES[w.theme], amp=ROUGH[w.wild], k=w.seed*3+100, stamps=stampsOf(w), lips=w.drops.map(d=>d.s), last=lips.at(-1), ink=INKS.map(i=>i[1]);
  const routes=w.routes.map((r,i)=>({id:'way'+(i+1),title:NAMES[r.name],level:LEVELS[r.level][0],kind:'piste',from:topAt(w,i),x:lips.map((_,d)=>crossAt(w,i,d))}));
  const W={long:longOf(w),lips,tracks:routes,finale:{id:'wayout',title:'The Way Out',level:'blue',kind:'piste'},ink,grade:[SHELF[w.steep],0,0,5],faces:w.drops.map(d=>FACES[d.face].slice(1)),cone:.2,woods:T.woods*[0,.6,1.25][w.woods],
    across:(t,s)=>routeX(w,Math.max(0,routes.indexOf(t)),s), lifts:[],
    wall:(s,x)=>{
      let y=-20+amp*(105*noise(s/310,x/190,k)**1.25-18+26*(noise(s/120+9,x/95,k+1)-.5))+150*ease((Math.abs(x)-860)/300);
      for(const o of stamps){const a=Math.max(0,Math.abs(s-o.s)-o.long), d=Math.hypot(a,x-o.x)/o.r;if(d>=1.4)continue;
        y+=o.h*(1-ease(d))*(o.h>0?1+.22*(noise(s/38,x/38,k+2)-.5):1);if(o.rim&&d>.7)y-=o.h*o.rim*Math.sin(Math.PI*clamp((d-.7)/.7,0,1));}
      return y;
    },
    dish:(t,s,d)=>w.routes[t]?.gully?9*Math.min(1.6,(d/30)**2)*ease((s-330)/120)*(1-ease((s-last+240)/160)):0,
    plan({kicks,steel,sights,blocks,pads,panes,KICKERS}){
      const tools={
        kick(size,o,more){const f=KICKERS[size], run=f.h/Math.tan(f.angle*Math.PI/360), way=wayAt(w,o);kicks.push({kind:'jump',name:BY[o.id].name,size,s:o.s-run*Math.cos(way),x:o.x-run*Math.sin(way),way,kick:0,giant:true,colour:ink[o.paint],ring:0,...f,...more});},
        rail(long,o,more){steel.push({kind:'rail',name:BY[o.id].name,s:o.s,x:o.x,way:wayAt(w,o),h:.5,ramp:24,parts:[['down',long]],flow:true,giant:true,colour:ink[o.paint],w:.5,tube:true,rise:0,out:0,...more});},
        pad(o,more){pads.push({s:o.s,x:o.x,colour:ink[o.paint],...more});},
        pane(o,off,d,more){const way=wayAt(w,o);panes.push({s:o.s+d*Math.cos(way)-off*Math.sin(way),x:o.x+d*Math.sin(way)+off*Math.cos(way),up:0,colour:ink[o.paint],...more});},
        sight(o,more){const way=wayAt(w,o);sights.push({s:o.s,x:o.x,way,seed:(o.s*7+o.x*3&1023)+1,...more});for(const [d,e,r,tall,what] of BY[o.id].posts(o.size))blocks.push([o.s+d*Math.cos(way)-e*Math.sin(way),o.x+d*Math.sin(way)+e*Math.cos(way),r,tall,what]);}
      };
      for(const o of w.items)if(BY[o.id].put)BY[o.id].put(tools,o);
      sights.push({kind:'gate',s:182,x:0,wide:64*w.routes.length+20,tall:17,text:'DROP IN',colour:ink[0]},{kind:'gate',s:last-175,x:0,wide:58+(w.routes.length>1?90:0),tall:24,text:'LAST DROP',colour:ink[4]});
      if(w.theme===4)sights.push({kind:'planet',s:0,x:0});if(w.theme===2)sights.push({kind:'crater',s:60,x:0});
      // Towers on the open ground between the routes, clear of everything else.
      if(w.sights){const got=[], taken=w.items.filter(o=>!BY[o.id].land).flatMap(o=>shadow(w,o));
        for(let s=420,i=0;s<last+150;s+=[0,120,62][w.sights],i++)for(let j=0;j<3;j++){
          const S=s+50*roll(i,j,k), x=(roll(i,j,k+1)*2-1)*1050, u=roll(i,j,k+2), r=w.theme===4?5+15*u*u:8+14*u**1.7, room=r+(j?34:46);
          if(w.routes.some((_,t)=>[-60,-30,0,30,60].some(d=>Math.abs(routeX(w,t,S+d)-x)<room))||S>last-300&&Math.abs(x)<190||W.lifts.some(l=>{const u=clamp((S-l[2])/(l[4]-l[2]),0,1);return Math.abs(mix(l[3],l[5],u)-x)<r+26;})||got.some(o=>Math.hypot(o[0]-S,o[1]-x)<r+o[2]+24)||taken.some(o=>Math.hypot(o[0]-S,o[1]-x)<r+o[2]+30))continue;
          got.push([S,x,r]);const v=roll(i,j,k+3), kind=T.far==='post'&&v<.4?'ball':T.far==='cone'&&v<.5?'scoop':T.far, low=kind==='boulder';
          sights.push({kind,tower:true,s:S,x,r,seed:i*3+j,hue:roll(i,j,k+4),tall:r*({spire:4.2,basalt:1.8,post:1.5,boulder:.8,cone:2.4,scoop:2.4}[kind]||2)*(1+.6*v)});blocks.push([S,x,r*(kind==='ball'?.8:.92),low?r:r*2.4,{spire:'Rock tower',basalt:'Basalt',post:'Rubber post',ball:'Pinball',boulder:'Moon rock'}[kind]||'Ice cream']);
        }}
    }};
  W.lifts=liftsOf(w);return W;
}
// How big it is, for sorting and filtering in the menu: metres of drop, and metres down its routes. Worked out from its slopes, without raising the ground.
export function sizeOf(w){const t=d=>Math.tan(d*Math.PI/180), g=SHELF[w.steep], long=lastOf(w);return [Math.round(long*t(g)+w.drops.reduce((n,d)=>{const [,more,far]=FACES[d.face];return n+far*(t(g+more)-t(g));},0)),long];}
/* One gondola from the village to the top. Its towers must stand clear of the routes and the pieces, so the line that does that best is picked. */
function liftsOf(w){
  const foot=lastOf(w)+690, top=300, long=foot-top, things=w.items.filter(o=>!BY[o.id].land).flatMap(o=>shadow(w,o));let best=null, least=1e9;
  for(const a of [-330,330,-420,420,-520,520,-620,620])for(let b=-900;b<=900;b+=60){
    if(Math.abs(b)<190)continue;const len=Math.hypot(long,b-a), posts=towersOf([foot,a],[top,b],len);let bad=Math.abs(b-a)/4000+Math.abs(a)/9000;
    for(const [s,x] of posts){if(s>lastOf(w)-60){if(Math.abs(x)<80)bad+=1;}else for(let r=0;r<w.routes.length;r++)if(Math.abs(routeX(w,r,s)-x)<HALF+6)bad+=1;if(things.some(o=>Math.abs(o[0]-s)<o[2]+9&&Math.abs(o[1]-x)<o[2]+9))bad+=3;}
    if(bad<least){least=bad;best=[a,b];}
  }
  return least<3?[['World Gondola','gondola',foot,best[0],top,best[1]]]:[];
}

/* ---------- a world as a run ---------- */
const names=new Map(), made=new Map(); // the names this device has given its worlds: they are not part of the run
export function nameRealms(list){names.clear();for(const p of list)names.set(p.run,p.name);made.clear();}
const lent=new Map();export function lendRealms(list){lent.clear();for(const o of list)if(o.run.startsWith('own2'))lent.set(o.run,o.name);made.clear();} // from your library (mylibrary.js)
export const realms=()=>[...new Map([...lent,...names])];
const heard=new Map();export function callRealm(run,name){heard.set(run,tidyName(name));made.delete(run);} // what a world from the gallery is called, when you only ride it
export function realmRun(run){
  if(made.has(run))return made.get(run);const w=decode(run);if(!w)return undefined;
  const T=THEMES[w.theme], name=names.get(run)||lent.get(run)||heard.get(run)||'A friend’s world', long=longOf(w), first=w.routes.length>1?w.routes.reduce((a,r,i)=>r.level<w.routes[a].level?i:a,0):0;
  const out={name,own:true,realm:true,land:run,open:true,start:'way'+(first+1),length:long,finish:long+1e3,float:T.float,cushion:T.cushion,credit:'A mountain built in SWFT SNOW by a player. Not a real place. You hang longer and land softer here than on real snow.',
    decor:{see:760,far:2300,made:true,title:name.toUpperCase().slice(0,18),lodge:'THE LODGE',signs:[],guns:[],nets:[],...T.decor}};
  if(made.size>6)made.delete(made.keys().next().value);made.set(run,out);return out;
}

/* ---------- worlds to start from ---------- */
export function bare(theme=0,n=5){
  const drops=Array.from({length:n},(_,k)=>({s:600+k*Math.min(640,Math.floor(440/(n-1))*10),face:1})), x=[[-60,60,-60,0,0,0,0],[260,440,400,240,240,200,150],[-260,-440,-400,-240,-240,-200,-150]];
  return {theme,steep:1,wild:2,woods:2,sights:1,seed:1+theme,drops,routes:[[2,0],[0,1],[2,2]].map(([level,name],i)=>({level,gully:0,name,x:x[i].slice(0,n-1)})),items:[]};
}
/* A whole world made up from one number: the same number gives the same world. Everything goes where it fits, on the drops and the flats of each route. */
export function dream(seed,theme=Math.floor(seed)%6){
  let i=0;const u=()=>roll(seed,i++,907), any=l=>l[Math.floor(u()*l.length)], within=(a,b)=>a+(b-a)*u();
  const n=5+Math.floor(u()*3), w={theme,steep:1,wild:1+Math.floor(u()*4),woods:any([1,2,2]),sights:any([1,2]),seed:Math.floor(u()*62),drops:[],routes:[],items:[]};
  for(let k=0,s=600;k<n;k++){w.drops.push({s,face:k===n-1?1:any([1,1,1,0,2])});s+=10*Math.round(within(58,72));}
  const lanes=[0,1,-1,2].slice(0,3+Math.floor(u()*2)), used=[];
  for(const [j,l] of lanes.entries()){let name;do name=Math.floor(u()*NAMES.length);while(used.includes(name));used.push(name);
    w.routes.push({level:[3,2,2,0][j],gully:l===-1&&u()<.6?1:0,name,x:Array.from({length:n-1},(_,k)=>{const out=Math.sin(Math.PI*(k+1.2)/(n+.6));return Math.round(clamp((l===2?330+400*out:l*(190+300*out))+within(-55,55),-WIDE,WIDE));})});}
  const add=(id,s,x,size,paint)=>{const o=settle(w,item(id,s,x,size,BY[id].paint===undefined?0:paint));if(w.items.length<MOST&&!clash(w,o)){w.items.push(o);return true;}return false;};
  const RAILS={0:'defh',1:'defi',2:'defh',3:'defj',4:'dfgl',5:'dekg'}[theme], THROW={0:'nmp',1:'nmo',2:'nnm',3:'ooo',4:'rrm',5:'ppo'}[theme];
  for(const [j,r] of w.routes.entries())for(let k=0;k<n;k++){
    const s=w.drops[k].s, last=k===n-1, x=last?0:crossAt(w,j,k), easy=r.level===0, ink=j%5;if(last&&j)continue;
    if(easy)k%2?add('g',s-40,x-9,1,3):add('a',s,x+(k%4?8:0),0,3);
    else if((k+j)%3===1&&!last){const id=any([...RAILS]);add(id,s-46,x-8,Math.min(BY[id].sizes.length-1,Math.floor(u()*3)),ink);if(id!=='e'&&id!=='i'&&id!=='j')add('a',s,x+11,1,(ink+1)%5);}
    else{const z=theme===4?Math.min(2,k%3):Math.min(3,1+Math.floor(u()*2)+(k>1&&j===0?1:0));add(u()<.55?'b':'a',s,x,last?3:z,ink);if(last){add('a',s,-22,2,1);add('a',s,24,1,2);}}
    // Something to throw you on the flat before the next drop.
    if(!last&&w.drops[k+1].s-s>600){const id=any([...THROW]);for(let q=0;q<(easy?1:id==='o'?3:2);q++)add(id,s+345+q*30,routeX(w,j,s+345+q*30)+(id==='m'||id==='p'?0:[0,-9,9][(q+k)%3]),0,(ink+q)%5);if(!easy&&u()<.4)add('s',s+300,routeX(w,j,s+300),1,ink);}
  }
  const big={0:'EFI',1:'GHE',2:'KE',3:'E',4:'N',5:'JL'}[theme];
  for(let k=1;k<n-1;k++){const id=any([...big]), j=1+Math.floor(u()*(w.routes.length-1)), s=w.drops[k].s+280, on=routeX(w,j,s), o=nearest(w,item(id,s,BY[id].off?on+(u()<.5?-1:1)*60:on));if(o)w.items.push(o);}
  for(let q=0;q<4;q++)add(any(['A','B','C','A','D']),within(700,lastOf(w)-200),within(-800,800),Math.floor(u()*3),0);
  return w;
}
export const STARTERS=[['First flight',3,0],['Lava run',4,2],['Bumper town',7,3],['Moon hop',11,4],['Sugar rush',5,5],['Bone yard',9,1]].map(([name,seed,theme])=>({name,theme,seed}));

/* ---------- links ---------- */
export const toHash=(run,name)=>`#world-${run.slice(3)}${name?'.'+encodeURIComponent(name).replace(/[.!~*'()]/g,c=>'%'+c.charCodeAt(0).toString(16)):''}`;
export function fromHash(hash){
  const m=/^#world-(2[0-9A-Za-z]+)(?:\.(.*))?$/.exec(hash);if(!m||!decode('own'+m[1]))return null;
  let name='';try{name=decodeURIComponent(m[2]||'');}catch{}
  return {run:'own'+m[1],name:tidyName(name)||'A friend’s world'};
}
export const tidyName=n=>String(n).replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim().slice(0,24);
