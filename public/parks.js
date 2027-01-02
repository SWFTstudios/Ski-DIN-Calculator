/* Parks people build themselves. No graphics in here.
   A park is a hill of ours, bare, with pieces from PIECES set out on it. Its whole layout is written in the name of its run ('own1' and then letters and
   digits), so anything that knows the run knows the park: a link, a saved ghost, a replay, a friend in your group. Nothing is kept on a server.
   To offer a new obstacle, add a line to PIECES with a letter nobody has used. Never change or reuse a letter: old links are written with them. */
import {JIBS,CURVES,KNUCKLES,buildPiece,leadOf} from './course.js';
import {put,dressing} from './urban.js';
import * as BEND from './bend.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const MOST=140, TOP=46, SIDE=30; // pieces in one park, metres kept clear under the start hut, and the furthest a piece can be from the middle
const DIGITS='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', BASE=62;
export const OWN=/^own1[0-9A-Za-z]{1,701}$/;
export const COLOURS=[['Red','#e8452b'],['Blue','#1b7fd1'],['Yellow','#f2b21d'],['Green','#23a36b'],['Pink','#d53b7a'],['Steel','#51657f']];

/* ---------- the hills ---------- */
const hill=(name,note,degrees,finish)=>({name,note,finish,length:finish+90,width:46,
  grade:[[-60,3],[4,6],[34,degrees],[finish-50,degrees],[finish-10,4],[finish+16,1],[finish+90,0]]});
export const HILLS={
  a:hill('Mellow hill','Easy speed. Good for boxes and first jumps.',8.5,760),
  b:hill('Park hill','Fast enough for medium and large jumps.',10.5,960),
  c:hill('Big hill','Steep and long, for the big stuff.',13,1160),
  // A closed-off street in the city, with barriers down both sides. Made for packing things close together.
  d:{...hill('City street','A closed-off street. Pack it with rails, ledges and stairs.',4.7,400),width:26,street:true}
};
// The street is packed from closer to the start.
export const topOf=id=>HILLS[id].street?28:TOP;

/* ---------- the pieces ---------- */
const steel=(s,x,colour,parts,more)=>({kind:'rail',s,x,colour,...(typeof parts[0][0]==='string'?{parts}:{path:parts}),...more});
const bow=(long,rise,h=.45)=>Array.from({length:11},(_,i)=>[long*i/10,h+rise*Math.sin(Math.PI*i/10)]);
const jump=(size,h,angle,table,land,width,step)=>({kind:'jump',size,h,angle,table,land,width,step});
const TABLES=[jump('XS',.6,11,3,18,6,3),jump('S',1.05,15.5,7,24,5,5),jump('M',2,22,12,34,5.4,12),jump('L',3.3,27.5,18,38,6.4,12),jump('XL',4.1,29,23,44,7.4,12)];
const DROPS=[{h:.8,angle:12,table:6,land:24,deck:.3,width:6,step:6},{h:1.6,angle:17,table:11,land:34,deck:.5,width:7,step:12},{h:2.4,angle:21,table:16,land:40,deck:.8,width:7.4,step:14}];
/* Street steel has no ramp. You pop onto it from the side or off a small lip of snow in front, and there is a lip only where nothing else stands. */
const bare=(s,x,colour,parts,more)=>steel(s,x,colour,parts,{bare:true,street:true,w:.08,lead:.3,...more});
/* A set of stairs with a handrail down one side and a wide stone ledge down the other. Between them there is room to jump the lot. */
function stairs(s,x,flights,colour){
  const flat=4.5, f={kind:'stairs',s,x,flights,flat,width:7}, b=buildPiece({...f}), a=b.edge, over=(from,h,on)=>[[0,b.line(from)+h],...b.tops.slice(2).map(([d,y])=>[d-from,y+h]),[b.end-from+on,h]];
  const rail=a-2.6, ledge=a-3;f.lips=[[-2,rail-.35,.62]];
  return [{...f,name:'Stairs'},{kind:'rail',name:'Handrail',s:s+rail-.6,x:x-2,colour,path:over(rail,.84,.45),w:.07,bare:true,street:true,h:.84},
    {kind:'rail',name:'Stair ledge',s:s+ledge-.6,x:x+2,colour:'#9b9a96',path:over(ledge,.36,.9),w:.55,box:true,solid:true,bare:true,ledge:true,h:.36}];
}
const TITLES={twin:'Twin rail',stacked:'High and low,',closeout:'Kick-up rail',twist:'Twist rail',gaps:'Gap',plinko:'Plinko',battleship:'Battleship',barrier:'Barrier',table:'Picnic table',bin:'Skip',wallride:'Wall ride',container:'Container wall',tomb:'Round-top rail',roof:'Wooden roof',updown:'Up-flat-down',train:'Buried train',cabs:'Taxis',serpent:'Serpent',bigski:'Giant ski',piano:'Piano',record:'Record',beam:'Crane beam'};
const FINDS=['tomb','roof','updown','train','cabs'], GIANTS=['serpent','bigski','piano','record','beam'], titled=list=>list.map(k=>TITLES[k]);
function city(kind,s,x,size,colour){const list=put(kind,TITLES[kind],0,0,size,colour), up=-Math.min(0,...list.map(f=>f.s));return list.map(f=>({...f,s:f.s+up+s,x:f.x+x}));}
const metres=(...list)=>list.map(n=>n+' m'), THICK=[.22,.4,.6,.9,1.2], cm=w=>Math.round(w*100)+' cm';
const SIDES=(a,b)=>[a,b].flatMap(m=>[m+' m left',m+' m right']), sided=(z,a,b)=>[z>1?b:a,z%2?-1:1];
/* `make(s,x,size,colour)` gives back what course.js builds from, the first one named after the piece. `paint` is for pieces that come in colours. */
export const PIECES=[
  {id:'a',group:'Jumps',name:'Table',sizes:['XS','S','M','L','XL'],usual:2,make:(s,x,z)=>[{...TABLES[z],s,x}]},
  {id:'b',group:'Jumps',name:'Step-down',sizes:['S','M','L'],usual:1,make:(s,x,z)=>[{kind:'jump',size:'SML'[z],...DROPS[z],s,x}]},
  {id:'c',group:'Jumps',name:'Side hit',sizes:['S','M'],usual:0,make:(s,x,z)=>[z?{kind:'jump',size:'M',s,x,h:1.6,angle:22,table:9,land:32,width:3.6}:{kind:'jump',size:'S',s,x,h:1,angle:17,table:5,land:24,width:3.2}]},
  {id:'d',group:'Rails',name:'Flat rail',sizes:metres(6,9,12,18,24),usual:1,paint:0,make:(s,x,z,c)=>[steel(s,x,c,[['down',[6,9,12,18,24][z]]],{h:.4})]},
  {id:'e',group:'Rails',name:'Down-flat-down',sizes:metres(9,12,15),usual:1,paint:4,make:(s,x,z,c)=>[steel(s,x,c,[['down',3.5+z],['flat',2+z],['down',3.5+z]])]},
  {id:'f',group:'Rails',name:'Kinked rail',sizes:metres(14,18),usual:0,paint:2,make:(s,x,z,c)=>[steel(s,x,c,[['down',3+z],['flat',2.5+z*.5],['down',3+z],['flat',2.5+z*.5],['down',3+z]])]},
  {id:'g',group:'Rails',name:'Close-out',sizes:metres(7,9),usual:0,paint:0,make:(s,x,z,c)=>[steel(s,x,c,[['down',7+2*z,-4]],{h:.4})]},
  {id:'h',group:'Rails',name:'Gap rail',sizes:metres(8,11),usual:1,paint:0,make:(s,x,z,c)=>JIBS.gap('Gap rail',s,x,c,[['down',z?11:8]])},
  {id:'i',group:'Boxes',name:'Box',sizes:metres(6,9,12),usual:1,paint:1,make:(s,x,z,c)=>[steel(s,x,c,[['down',6+3*z]],{w:.6,box:true})]},
  {id:'j',group:'Boxes',name:'Butter box',sizes:metres(6,9),usual:1,paint:1,make:(s,x,z,c)=>[steel(s,x,c,[['down',6+3*z]],{w:1.8,box:true,h:.35})]},
  {id:'k',group:'Boxes',name:'Rainbow box',sizes:metres(8,10),usual:0,paint:3,make:(s,x,z,c)=>[steel(s,x,c,bow(8+2*z,.7+.2*z),{w:.5,box:true})]},
  {id:'l',group:'Boxes',name:'Down-flat box',sizes:metres(9,12),usual:0,paint:3,make:(s,x,z,c)=>[steel(s,x,c,[['down',5+z*2],['flat',4+z]],{w:.6,box:true})]},
  {id:'m',group:'Boxes',name:'Up box',sizes:metres(10),usual:0,paint:2,make:(s,x,z,c)=>[steel(s,x,c,[[0,.4],[3,.4],[8,1.15],[10,1.15]],{w:.7,box:true})]},
  {id:'n',group:'Jibs',name:'Tube',sizes:metres(6,10,16),usual:1,paint:5,make:(s,x,z,c)=>[steel(s,x,c,[['down',[6,10,16][z]]],{w:.4,tube:true})]},
  {id:'o',group:'Jibs',name:'Ledge',sizes:metres(10,14,20),usual:1,make:(s,x,z)=>[JIBS.ledge('Ledge',s,x,[10,14,20][z])]},
  {id:'p',group:'Jibs',name:'Pole jam',sizes:metres(6,8),usual:0,paint:0,make:(s,x,z,c)=>[JIBS.jam('Pole jam',s,x,6.5+1.5*z,1.05+.25*z,{colour:c})]},
  {id:'q',group:'Jibs',name:'Log',sizes:metres(9,14),usual:0,make:(s,x,z)=>[JIBS.log('Log',s,x,9+5*z)]},
  {id:'r',group:'Jibs',name:'Stump',sizes:['One size'],usual:0,make:(s,x)=>[JIBS.stump('Stump',s,x)]},
  {id:'s',group:'Snow',name:'Rollers',sizes:['1 bump','2 bumps','3 bumps'],usual:1,make:(s,x,z)=>[{kind:'roller',s,x,h:.75,long:15,count:z+1,width:12,soft:3}]},
  {id:'t',group:'Snow',name:'Volcano',sizes:['S','M'],usual:1,make:(s,x,z)=>[{kind:'mound',s,x,h:z?1.1:.7,r:z?6:5}]},
  {id:'u',group:'Snow',name:'Dragon’s back',sizes:metres(28,42),usual:0,make:(s,x,z)=>[{kind:'spine',s,x,h:1.15,long:28+14*z,width:9}]},
  {id:'v',group:'Snow',name:'Banked turns',sizes:['3 turns','5 turns'],usual:0,make:(s,x,z)=>[{kind:'banks',s,x,h:1,long:27,count:1.5+z,width:12,swing:2.6}]},
  {id:'w',group:'Snow',name:'Halfpipe',sizes:['13 ft','22 ft'],usual:0,alone:true,make:(s,x,z)=>[{kind:'pipe',s,x:0,long:z?190:140,k:z?1:.59}]},
  // Barrels are sized by how thick they are.
  {id:'x',group:'Jibs',name:'Barrel',sizes:THICK.map(cm),usual:2,paint:5,make:(s,x,z,c)=>[JIBS.barrel('Barrel',s,x,8,THICK[z],{colour:c})]},
  {id:'y',group:'Jibs',name:'Long barrel',sizes:THICK.map(cm),usual:2,paint:1,make:(s,x,z,c)=>[JIBS.barrel('Long barrel',s,x,14,THICK[z],{colour:c})]},
  {id:'z',group:'Rails',name:'Short down-flat-down',sizes:metres(5,7),usual:1,paint:4,make:(s,x,z,c)=>[steel(s,x,c,JIBS.kinks(...[[1.75,1.5],[2.5,2]][z]))]},
  {id:'A',group:'Rails',name:'Big down-flat-down',sizes:metres(18,21,24),usual:0,paint:4,make:(s,x,z,c)=>[steel(s,x,c,JIBS.kinks(...[[6.5,5],[7.5,6],[8.5,7]][z]))]},
  {id:'B',group:'Rails',name:'Down-long flat-down',sizes:metres(10,14,18),usual:1,paint:2,make:(s,x,z,c)=>[steel(s,x,c,JIBS.kinks(...[[2.5,5],[3.5,7],[4.5,9]][z]))]},
  {id:'C',group:'Rails',name:'Flat-down rail',sizes:metres(8,11),usual:0,paint:0,make:(s,x,z,c)=>[steel(s,x,c,[['flat',3+z],['down',5+2*z]],{h:.4})]},
  {id:'D',group:'Rails',name:'C-rail',sizes:SIDES(9,13),usual:0,paint:1,make:(s,x,z,c)=>{const [m,k]=sided(z,9,13);return [steel(s,x,c,[['down',m]],{curve:CURVES.c(m,k)})];}},
  {id:'E',group:'Rails',name:'S-rail',sizes:metres(10,14,18),usual:1,paint:3,make:(s,x,z,c)=>{const m=10+4*z;return [steel(s,x,c,[['down',m]],{curve:CURVES.s(m,z%2?-1:1)})];}},
  {id:'F',group:'Rails',name:'Elbow rail',sizes:SIDES(8,12),usual:0,paint:2,make:(s,x,z,c)=>{const [m,k]=sided(z,8,12);return [steel(s,x,c,[['down',m]],{curve:CURVES.elbow(m,k,m>8?25:15)})];}},
  {id:'G',group:'Rails',name:'Rainbow rail',sizes:metres(8,11,14),usual:0,paint:4,make:(s,x,z,c)=>[steel(s,x,c,bow(8+3*z,.7+.2*z))]},
  {id:'H',group:'Rails',name:'Banana rail',sizes:metres(8,11),usual:0,paint:2,make:(s,x,z,c)=>[steel(s,x,c,JIBS.sag(8+3*z,.4+.1*z))]},
  {id:'I',group:'Rails',name:'Wave rail',sizes:metres(14,21),usual:0,paint:1,make:(s,x,z,c)=>[steel(s,x,c,JIBS.wave(14+7*z,2+z))]},
  {id:'J',group:'Snow',name:'Knuckle',sizes:['S','M','L'],usual:1,make:(s,x,z)=>[{kind:'knuckle',size:'SML'[z],...KNUCKLES['SML'[z]],s,x}]},
  {id:'K',group:'Street',name:'Street rail',sizes:metres(4,6,9,12),usual:1,paint:5,make:(s,x,z,c)=>[bare(s,x,c,[['down',[4,6,9,12][z]]],{h:.4})]},
  {id:'L',group:'Street',name:'Street kink',sizes:metres(7,10,13),usual:0,paint:5,make:(s,x,z,c)=>[bare(s,x,c,JIBS.kinks(2.5+z,2+z))]},
  {id:'M',group:'Street',name:'Manual pad',sizes:metres(4,7),usual:0,make:(s,x,z)=>[{kind:'rail',s,x,colour:'#9b9a96',parts:[['down',4+3*z]],w:2.2,box:true,solid:true,bare:true,ledge:true,h:.28}]},
  {id:'N',group:'Street',name:'Stairs',sizes:['5 steps','10 steps','8 and 8'],usual:1,paint:5,make:(s,x,z,c)=>stairs(s,x,[[5],[10],[8,8]][z],c)},
  // The shapes of urban.js. They are set down so that nothing of them stands above `s`.
  {id:'O',group:'Street',name:'Twin rails',sizes:metres(5,7,10),usual:1,paint:0,make:(s,x,z,c)=>city('twin',s,x,{long:[5,7,10][z]},c)},
  {id:'P',group:'Street',name:'High and low',sizes:SIDES(8,11),usual:0,paint:1,make:(s,x,z,c)=>{const [long,side]=sided(z,8,11);return city('stacked',s,x,{long,side},c);}},
  {id:'Q',group:'Street',name:'Kick-up rail',sizes:metres(5,7),usual:0,paint:4,make:(s,x,z,c)=>city('closeout',s,x,{long:5+2*z},c)},
  {id:'R',group:'Street',name:'Twist rails',sizes:metres(11,15),usual:0,paint:2,make:(s,x,z,c)=>city('twist',s,x,{long:11+4*z,by:11-3*z},c)},
  {id:'S',group:'Street',name:'Rail gaps',sizes:['2 rails','3 rails'],usual:0,paint:3,make:(s,x,z,c)=>city('gaps',s,x,{n:2+z},c)},
  {id:'T',group:'Street',name:'Plinko',sizes:['3 rows','4 rows','5 rows'],usual:0,paint:2,make:(s,x,z,c)=>city('plinko',s,x,{rows:3+z,apart:2.8},c)},
  {id:'U',group:'City',name:'Battleship',sizes:metres(9,12),usual:0,paint:3,make:(s,x,z,c)=>city('battleship',s,x,{long:9+3*z},c)},
  {id:'V',group:'City',name:'Barrier',sizes:metres(4,7),usual:0,make:(s,x,z)=>city('barrier',s,x,{long:4+3*z})},
  {id:'W',group:'City',name:'Picnic tables',sizes:['1 table','2 tables','3 tables'],usual:1,make:(s,x,z)=>city('table',s,x,{n:1+z})},
  {id:'X',group:'City',name:'Skip',sizes:['One size'],usual:0,paint:3,make:(s,x,z,c)=>city('bin',s,x,{},c)},
  {id:'Y',group:'City',name:'Wall ride',sizes:['Left','Right','Left, tall','Right, tall'],usual:0,paint:1,make:(s,x,z,c)=>city('wallride',s,x,{side:z%2?-1:1,h:z>1?3.8:2.8,long:z>1?9:7},c)},
  {id:'0',group:'City',name:'Container',sizes:['Left','Right'],usual:0,paint:0,make:(s,x,z,c)=>city('container',s,x,{side:z?-1:1},c)},
  /* Steel you bend yourself, see bend.js. `sizes` is what it is made of. `kinds` marks pieces whose sizes are different things and not bigger ones. */
  {id:'1',group:'Your own',name:'Your own rail',sizes:['Rail','Tube','Box','Ledge'],usual:0,paint:4,kinds:true,bend:true,make:(s,x,z,c,bend=BEND.FIRST)=>[steel(s,x,z===3?'#9b9a96':c,BEND.pathOf(bend),{curve:BEND.curveOf(bend),h:BEND.HEAD,...[{},{w:.4,tube:true},{w:.6,box:true},{w:.6,box:true,solid:true,ledge:true}][z]})]},
  // '2' is taken: it writes down one section of the bent rail in front of it.
  {id:'3',group:'City',name:'City finds',sizes:titled(FINDS),usual:1,paint:2,kinds:true,make:(s,x,z,c)=>city(FINDS[z],s,x,{},c)},
  {id:'4',group:'City',name:'Giant things',sizes:titled(GIANTS),usual:0,paint:3,kinds:true,make:(s,x,z,c)=>city(GIANTS[z],s,x,{},c)}
];
const SECTION='2';
export const GROUPS=[...new Set(PIECES.map(p=>p.group))];
const BY=Object.fromEntries(PIECES.map(p=>[p.id,p]));
export const pieceOf=o=>BY[o.id];
/* An item in a park: {id, s, x, size, paint}. Its measurements come from the same code that builds it. */
export const item=(id,s,x,size=BY[id].usual,paint=BY[id].paint??0)=>({id,s,x:BY[id].alone?0:x,size,paint,...BY[id].bend?{bend:BEND.FIRST}:{}});
// Two items with the same key have the same shape. And how many of a park's MOST places it has used: every section of a bent rail takes one too.
export const shapeKey=o=>o.id+o.size+(o.bend?':'+o.bend.join(';'):'');
export const placesOf=o=>1+(o.bend?.length||0), used=park=>park.items.reduce((n,o)=>n+placesOf(o),0);
const featuresOf=o=>BY[o.id].make(o.s,o.x,o.size,COLOURS[o.paint]?.[1],o.bend).map(f=>({...f,name:f.name||BY[o.id].name}));
const sizes=new Map();
// How far it reaches: `long` metres down the hill and `half` metres to each side.
export function reach(o){
  const key=shapeKey(o);let r=sizes.get(key);
  if(!r){r={long:0,half:0};for(const f of featuresOf({...o,s:0,x:0})){const b=buildPiece({...(f.kind==='rail'?{ramp:RAMP}:{}),...f});if(f.kind==='wall'||f.kind==='stand')continue;r.long=Math.max(r.long,f.s+b.end);r.half=Math.max(r.half,f.kind==='pipe'?b.half+5:f.kind==='rail'?Math.abs(f.x)+Math.max(b.street?.6:1.2,b.w/2+.7)+(b.sweep||0):b.width/2+(f.kind==='jump'?1:f.kind==='stairs'?.6:0));}if(strips(o)?.some(p=>p[0]==='solid'))for(const p of strips(o)){r.long=Math.max(r.long,p[2]);r.half=Math.max(r.half,-p[3],p[4]);}sizes.set(key,r);}
  return r;
}
/* What a rail, box, jib or city shape stands on, piece by piece, so that two of them can stand close enough to swap across: [kind, from, to, right, left],
   metres down the hill from its top and across from its middle. Kinds are 'steel', 'ramp' (snow up to it) and 'solid'. Null for things made of snow. */
const SLIM=['Rails','Boxes','Jibs','Street','City','Your own'], CLOSE=.3, RAMP=7, parts=new Map();
function strips(o){
  const key=shapeKey(o);let r=parts.get(key);
  if(r===undefined){
    r=SLIM.includes(BY[o.id].group)?[]:null;
    if(r)for(const f of featuresOf({...o,s:0,x:0})){
      if(f.kind==='stand')continue; // behind its wall, and counted there
      const b=buildPiece({...(f.kind==='rail'&&!f.bare?{ramp:RAMP}:{}),...f});
      if(f.kind==='wall'){ // from the foot to the back of its scaffolding, or of the container
        const deep=BY[o.id].name==='Container'?5:b.deep+2, all=[[0,-.4],[b.long,-.4],[0,deep],[b.long,deep]].map(([u,v])=>b.put(u,v));
        r.push(['solid',...[0,1].flatMap(i=>[Math.min(...all.map(p=>p[i])),Math.max(...all.map(p=>p[i]))])]);continue;
      }
      if(f.kind!=='rail'){r=null;break;} // stairs and towers take up their whole outline
      const bend=b.sweep||0, w=Math.max(.35,b.w/2+.15)+bend, m=Math.max(1.2,b.w/2+.7);
      r.push(['steel',f.s+b.on,f.s+b.off,f.x-w,f.x+w]);if(!b.bare)r.push(['ramp',f.s,f.s+b.on,f.x-m,f.x+m]);
    }
    if(r)r=r.map(p=>[p[0],Math.max(0,p[1]),...p.slice(2)]);
    parts.set(key,r);
  }
  return r;
}
// Can these two stand like this? Ramps may run into each other, but none may lie under somebody else's steel. A lip in front of street steel gives way.
function beside(a,b){
  const p=strips(a), q=strips(b);
  return !p.some(m=>q.some(n=>{if(m[0]==='ramp'&&n[0]==='ramp')return false;const ramp=m[0]==='ramp'||n[0]==='ramp', gap=ramp?0:1.5, room=ramp?.1:CLOSE;
    return a.s+m[1]<b.s+n[2]+gap&&b.s+n[1]<a.s+m[2]+gap&&a.x+m[3]<b.x+n[4]+room&&b.x+n[3]<a.x+m[4]+room;}));
}

/* ---------- where a piece may stand ---------- */
const GAP=2; // metres of plain snow between one piece and the next down the hill
export function clash(park,o,skip){
  const r=reach(o), finish=HILLS[park.hill].finish;
  // A wall ride only needs room behind it, so it can stand right at the edge.
  const wall=strips(o)?.find(p=>p[0]==='solid'), half=BY[o.id].alone?SIDE+4:HILLS[park.hill].width/2+(wall?2.5:0);
  if(o.s<topOf(park.hill)||o.s+r.long>finish-34||(wall?Math.max(-o.x-wall[3],o.x+wall[4]):Math.abs(o.x)+r.half)>half)return 'edge';
  return park.items.find(q=>{if(q===skip||q===o)return false;const t=reach(q);
    if(strips(o)&&strips(q))return !beside(o,q);
    return o.s<q.s+t.long+GAP&&q.s<o.s+r.long+GAP&&(Math.abs(o.x-q.x)<r.half+t.half+.3||BY[o.id].alone||BY[q.id].alone);})?'taken':'';
}
// The nearest place it fits to where you want it, looking down the hill before up it. Null when the park is full there.
export function nearest(park,o,skip){
  const top=HILLS[park.hill].finish, half=HILLS[park.hill].width/2-(strips(o)?.some(p=>p[0]==='solid')?1:reach(o).half), xs=BY[o.id].alone?[0]:(HILLS[park.hill].street?[0,1,-1,1.5,-1.5,2.5,-2.5,4,-4,6,-6,8,-8,11,-11,14,-14,18,-18]:[0,3,-3,6,-6,9,-9,12,-12,15,-15,18,-18]).map(d=>clamp(Math.round((o.x+d)*2)/2,-Math.floor(half*2)/2,Math.floor(half*2)/2));
  let best=null, least=1e9;
  for(let d=0;d<top&&d<least;d+=2)for(const k of d?[1,-1]:[1])for(const x of xs){
    const q={...o,s:clamp(Math.round(o.s+k*d),topOf(park.hill),top),x}, far=Math.abs(q.s-o.s)*(q.s<o.s?1.3:1)+Math.abs(x-o.x)*2.2;
    if(far<least&&!clash(park,q,skip)){least=far;best=q;}
  }
  return best;
}

/* ---------- a park as the name of a run ---------- */
const two2=n=>two(Math.floor(n/BASE/BASE))+two(n%(BASE*BASE)), two=n=>DIGITS[Math.floor(n/BASE)]+DIGITS[n%BASE], back=t=>DIGITS.indexOf(t[0])*BASE+DIGITS.indexOf(t[1]);
export const encode=park=>'own1'+park.hill+[...park.items].sort((a,b)=>a.s-b.s||a.x-b.x).map(o=>o.id+two(Math.round(o.s*2))+two(Math.round((o.x+SIDE)*2)+121*(o.size+5*o.paint))+(o.bend||[]).map(p=>SECTION+two2(BEND.pack(p))).join('')).join('');
// Anyone can type a name, so every number is checked. Null if it isn't a park that could have been built here.
export function decode(run){
  if(!OWN.test(run)||(run.length-5)%5)return null;
  const park={hill:run[4],items:[]};if(!Object.hasOwn(HILLS,park.hill))return null;
  for(let i=5;i<run.length;i+=5){
    if(run[i]===SECTION)return null; // a section with no rail in front of it
    const id=run[i], n=back(run.slice(i+3,i+5)), look=Math.floor(n/121);if(!Object.hasOwn(BY,id))return null;
    const o={id,s:back(run.slice(i+1,i+3))/2,x:n%121/2-SIDE,size:look%5,paint:Math.floor(look/5)};
    if(o.size>=BY[id].sizes.length||o.paint>=COLOURS.length||BY[id].alone&&o.x)return null;
    if(BY[id].bend){o.bend=[];while(run[i+5]===SECTION){i+=5;const p=BEND.unpack(back(run.slice(i+1,i+3))*BASE*BASE+back(run.slice(i+3,i+5)));if(!p)return null;o.bend.push(p);}if(!o.bend.length||!BEND.same(BEND.settle(o.bend),o.bend))return null;}
    if(clash(park,o))return null;
    park.items.push(o);
  }
  return used(park)<=MOST?park:null;
}

/* ---------- a park as a run ---------- */
const names=new Map(), made=new Map(); // the names this device has given its parks: they are not part of the run
export function nameParks(list){names.clear();for(const p of list)names.set(p.run,p.name);made.clear();}
const lent=new Map(), heard=new Map();export function lendParks(list){lent.clear();for(const o of list)if(o.run.startsWith('own1'))lent.set(o.run,o.name);made.clear();} // from your library (mylibrary.js)
export function callPark(run,name){heard.set(run,tidyName(name));made.delete(run);} // what a park from the gallery is called, when you only ride it
export const named=()=>[...new Map([...lent,...names])];
// Is the snow in front of street steel free for a lip?
const lipFits=(park,o)=>{const from=o.s-.5, to=o.s+strips(o)[0][1];return !park.items.some(q=>{if(q===o)return false;const t=reach(q);return (strips(q)||[['',0,t.long,-t.half,t.half]]).some(([,a,b,l,m])=>q.s+a<to&&q.s+b>from&&q.x+l<o.x+1.15&&q.x+m>o.x-1.15);});};
export function ownRun(run){
  if(typeof run!=='string'||!run.startsWith('own1'))return undefined;if(made.has(run))return made.get(run);
  const park=decode(run);if(!park)return undefined;
  const h=HILLS[park.hill], seen={}, name=names.get(run)||lent.get(run)||heard.get(run)||'A friend’s park', pipes=park.items.filter(o=>BY[o.id].alone).map(o=>({a:o.s,b:o.s+reach(o).long,wide:2*(reach(o).half+2)}));
  const items=[...park.items].sort((a,b)=>a.s-b.s||b.x-a.x), features=items.flatMap(o=>{const n=seen[o.id]=(seen[o.id]||0)+1;return featuresOf(o).map(f=>{if(n>1)f={...f,name:f.name+' '+n};return f.lead&&!lipFits(park,o)?{...f,s:f.s+leadOf(f),lead:0}:f;});});
  // A halfpipe needs a steeper and wider piece of hill, so the hill makes room for it.
  const stretch=(list,at,to)=>{if(!pipes.length)return list;const out=[];for(let s=list[0][0];s<=h.length;s+=6)out.push([s,pipes.reduce((v,p)=>v+Math.max(0,to(p)-v)*ease(Math.min((s-p.a+26)/26,(p.b+30-s)/30)),at(s))]);return out;};
  const grade=s=>{const g=h.grade;let i=1;while(i<g.length-1&&s>g[i][0])i++;const [a,b]=[g[i-1],g[i]];return a[1]+(b[1]-a[1])*ease((s-a[0])/(b[0]-a[0]));}, width=[[0,34],[30,h.width],[h.finish,h.width],[h.finish+30,h.width+16]];
  const wide=s=>s<30?34+(h.width-34)*ease(s/30):h.width+16*ease((s-h.finish)/30);
  // The street has its crowd, and nobody stands in or behind a wall ride at the edge.
  const walls=h.street?features.filter(f=>f.kind==='wall'):[];let crowd=null;
  const dress=()=>crowd||=dressing({length:h.length,width:h.width,finish:h.finish,rows:3,packed:.7,stepped:true,edge:(s,side)=>walls.some(f=>f.x*side>h.width/2-5&&s>f.s-1.6&&s<f.s+f.long+1)?null:h.width/2});
  const out={name,own:true,credit:`A park built in SWFT SNOW on the ${h.name.toLowerCase()}. Made-up ground.`,length:h.length,finish:h.finish,roughness:.3,ramp:RAMP,
    grade:stretch(h.grade,grade,()=>17.5),width:h.street?[[0,h.width],[h.length,h.width]]:stretch(width,wide,p=>p.wide),features,
    decor:h.street?{street:true,get dress(){return dress();},title:name.toUpperCase().slice(0,18),lodge:'',signs:[],guns:[],nets:[]}:{firstLight:true,title:name.toUpperCase().slice(0,18),lodge:'BASE LODGE',signs:[[24,15,name.toUpperCase().slice(0,18),h.name,'#1f7a43'],[h.finish-28,19,'TO THE LODGE','Slow zone ahead','#1f7a43']],guns:[60,Math.round(h.finish*.4),Math.round(h.finish*.75)],nets:[]}};
  if(made.size>12)made.delete(made.keys().next().value);made.set(run,out);return out;
}

/* ---------- parks to start from ---------- */
const set=(hill,...list)=>({hill,items:list.map(a=>item(...a))});
export const STARTERS=[
  {name:'Empty hill',note:'Just snow. Start from nothing.',park:null},
  {name:'First park',note:'Small jumps and easy boxes.',park:set('a',['j',90,0],['i',130,6],['n',130,-6,0],['a',180,0,1],['s',250,0,1],['i',310,6,2],['d',310,-6],['a',370,0,1],['t',450,8],['k',446,-6],['a',500,0,2],['l',610,0])},
  {name:'Street jam',note:'A city street packed with rails, ledges, wall rides and stairs.',get park(){return decode('own1do0W2PM0Y2Vo100DK10eOo101jo1414L14GcK16qaK1e4Do1o0XK1stSV1w1lK1ADHV1A15W1A19K1UNAK1UaWT1WeDY22vQY22uBK2oRqK2qRUo2u0Eo2w1iK2CNWK2Gu4O2WauN34mro3e2BK3e6EL3eI5o3g3fK3iq6K3kyoP40klR40NLP40wlV423gX44DFQ46PtQ46mGo4u0DK4uNuK4EqzK4GzSO4G2NU4GFXO4MG504UuA04WPnK54DVK58ukK5oTDo5q2JK5qJQp5qEbM5u3hL5w31L5y2PK5A0FK5ARpK5CypK5Ub2o5Y0BK621lS6iwcO6kPrM6k36O6mPZS6q2QS6smwM6w2KV6w1kV6y0CK6O17K6O1bW6S0LK6SNCK6W1fK70kPM7c0DK7gE7n7k2Kx7o6Pi7ownM7o1ko7s0DL7wFHK7y58K7CRAK7EeIK7MuyK7Ub6W7Y0NW821bV860BK8g0FK8gNBK8gaJK8gEaK8guyK8skgK8skpK8saOK8sNZo8C0BK8C0FK8CDQK8CaJK8CupK8CkNK8GkRV962VW984MK98aGW984YK98TNK9cTrY9ceYY9i6uQ9y2VK9A2QK9CcLO9MNWK9M1hV9Q0BK9QO0o9U0FK9UDNNa64Soai5coam4yKamqaLaoRqKaogLLaoeSKb4ElWb80DWb80JVb81f');}} /* read when asked for: course.js and this file import each other */,
  {name:'Jump line',note:'Four jumps in a row, each bigger.',park:set('b',['a',110,0,1],['a',200,0,2],['a',310,0,3],['a',430,0,4],['b',560,0,2],['d',690,6,2],['e',690,-6],['n',750,0,2])},
  {name:'Jib garden',note:'Rails, ledges and gaps side by side.',park:set('b',['i',90,7],['d',90,-7],['o',130,7],['o',130,-7,0],['h',170,6],['p',176,-6],['e',220,6],['f',220,-7],['t',270,0],['u',310,0],['g',370,7],['m',370,-7],['n',410,0,2],['q',460,7],['r',466,0],['r',474,-7],['d',510,0,4],['k',570,7],['j',570,-7],['a',620,0,2]) }
];
// A link holds the park and its name. It takes nothing from a server, so it never runs out.
export const toHash=(run,name)=>`#park-${run.slice(3)}${name?'.'+encodeURIComponent(name).replace(/[.!~*'()]/g,c=>'%'+c.charCodeAt(0).toString(16)):''}`;
export function fromHash(hash){
  const m=/^#park-(1[0-9A-Za-z]+)(?:\.(.*))?$/.exec(hash);if(!m||!decode('own'+m[1]))return null;
  let name='';try{name=decodeURIComponent(m[2]||'');}catch{}
  return {run:'own'+m[1],name:tidyName(name)||'A friend’s park'};
}
export const tidyName=n=>String(n).replace(/[\p{C}\p{Zl}\p{Zp}]/gu,'').replace(/\s+/g,' ').trim().slice(0,24);
