/* The Toy Store: you are as small as a toy, and the store is a hill that goes from the top shelf down to the shop window. Every 450 metres or so is
   another department, with a floor, toys and landmarks of its own, and something stands beside you all the way: that is what keeps it from looking bare.
   level.js turns this plan into ground, toyview.js draws it. Distances are metres; s runs down the hill and x to the left of it. */
import {level, noise} from './level.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const T=170, END=T+3640, LONG=4338, WALL=378; // WALL: where the shelves along both sides stand
const RED='#ff3b4e', GOLD='#ffc21a', SKY='#29b6ff', MINT='#28d17c', PINK='#ff6fb5', PLUM='#9b5cff', ORANGE='#ff7a1a';
/* The departments, top to bottom: where each begins, its sign, the small toys lined up along the runs and the big ones standing between them. */
export const ROOMS=[
  {from:0,name:'GIFT WRAP',colour:RED,small:['gift','cane','snowman','penguin'],big:['gift','tree','gift','cane']},
  {from:T+430,name:'BUILDING BLOCKS',colour:SKY,small:['ball','duck','rings','soldier'],big:['blocks','blocks','rings','crayon']},
  {from:T+960,name:'TRAIN HALL',colour:MINT,small:['soldier','car','tree','robot'],big:['tree','blocks','house','house']},
  {from:T+1500,name:'SOFT TOYS',colour:PINK,small:['teddy','bunny','duck','penguin'],big:['teddy','bunny','ball','teddy']},
  {from:T+2060,name:'CARS AND ROBOTS',colour:ORANGE,small:['car','robot','cone','car'],big:['robot','rocket','car','cone']},
  {from:T+2640,name:'THE WORKSHOP',colour:GOLD,small:['elf','gift','elf','top'],big:['crayon','gift','drum','rocket']},
  {from:T+3140,name:'THE SHOP WINDOW',colour:PLUM,small:['gift','teddy','soldier','snowman'],big:['tree','gift','drum','tree']}
];
export const roomAt=s=>{let i=0;while(i<ROOMS.length-1&&s>=ROOMS[i+1].from)i++;return i;};
const from=knots=>knots.map(([s,x,o])=>[T+s,x,o]);
const WAYS=[
  {id:'toyrace',title:'The Big Dash',level:'blue',kind:'piste',course:'race',peak:'',ink:RED,knots:from([[0,0,{w:38,l:4,r:4,a:0}],[200,-60,{w:30,l:8,r:8}],[420,70,{w:28,l:10,r:10}],[620,-70,{w:24,l:16,r:16}],[820,60,{w:24,l:16,r:16}],[1000,0,{w:34,l:6,r:6}],
    [1200,-85,{w:28,l:8,r:10}],[1400,75,{w:28,l:10,r:8}],[1570,0,{w:32,l:6,r:6}],[1760,70,{w:30,l:10,r:10}],[1960,-60,{w:30,l:10,r:10}],[2130,0,{w:34,l:6,r:6}],[2330,-85,{w:28,l:12,r:12}],[2520,80,{w:28,l:12,r:12}],[2690,0,{w:30,l:8,r:8}],
    [2870,-60,{w:24,l:14,r:14}],[3040,-55,{w:24,l:14,r:14}],[3190,0,{w:36,l:6,r:6,a:0}],[3420,0,{w:40,l:5,r:5,a:0}],[3640,0,{w:44,l:4,r:4,a:0}]])},
  {id:'toyslope',title:'Playroom',level:'blue',kind:'piste',course:'slope',peak:'',ink:PINK,knots:from([[0,30,{w:30,l:4,r:4}],[190,135,{w:24,l:8,r:8}],[430,205,{w:34,l:7,r:7,a:0}],[900,208],[1380,203],[1750,205,{w:30,a:0}]])},
  {id:'toypipe',title:'Marble Run',level:'blue',kind:'pipe',course:'pipe',peak:'',ink:SKY,flat:true,knots:from([[1745,205,{w:30,l:6,r:6,a:0}],[2180,205,{a:0}]])},
  {id:'toyair',title:'Jack in the Box',level:'black',kind:'piste',course:'air',peak:'',ink:GOLD,knots:from([[2175,205,{w:30,l:7,r:7,a:0}],[2700,205,{w:32,a:0}],[2900,185,{w:28}],[3220,130,{w:28,l:5,r:5}],[3520,25,{w:34}]])},
  {id:'toywild',title:'Lost Toys',level:'black',kind:'bowl',course:'wild',peak:'',ink:MINT,knots:from([[0,-30,{w:28,l:4,r:4}],[230,-150,{w:24,l:8,r:6}],[480,-205,{w:30,l:-5,r:10}],[800,-180,{w:26,l:10,r:-6}],[1120,-245,{w:26,l:10,r:10}],[1500,-180,{w:32,l:-5,r:12}],[1850,-240,{w:24,l:14,r:14}],[2200,-190,{w:32,l:8,r:-6}],[2600,-235,{w:26,l:12,r:12}],[2950,-195,{w:28,l:6,r:6}],[3280,-130,{w:28}],[3560,-20,{w:34}]])},
  {id:'toykids',title:'Kids’ Aisle',level:'green',kind:'piste',peak:'',ink:MINT,knots:from([[0,64,{w:24,l:4,r:4}],[190,222,{w:20,l:6,r:3}],[430,318,{w:19,l:8,r:5}],[780,302],[1100,326],[1450,302],[1800,326],[2150,302],[2500,326],[2850,300],[3180,250],[3440,110,{w:26}],[3600,45,{w:32}]])},
  // Shortcuts. They have no names on the map: you find them.
  {id:'xshelf',knots:from([[450,64,{w:14,l:6,r:8}],[590,88,{w:11,l:8,r:8}],[720,96],[835,62,{w:15,l:6,r:6}]])},
  {id:'xtrack',knots:from([[1040,-14,{w:16,l:5,r:5}],[1180,22,{w:12,l:8,r:8}],[1300,48],[1400,74,{w:16}]])},
  {id:'xlap',knots:from([[1590,8,{w:16,l:5,r:5}],[1740,-34,{w:13,l:8,r:8}],[1870,-58],[1965,-60,{w:16}]])},
  {id:'xloop',knots:from([[2350,-84,{w:16,l:8,r:8}],[2480,-56,{w:12,l:9,r:9}],[2600,-22],[2700,-2,{w:16}]])},
  {id:'xbelt',knots:from([[2705,2,{w:16,l:6,r:6}],[2850,52,{w:13,l:10,r:10}],[3010,56],[3170,6,{w:18}]])},
  {id:'xlost',kind:'bowl',knots:from([[520,-203,{w:16,l:8,r:10}],[720,-278,{w:15,l:10,r:10}],[950,-300],[1130,-246,{w:18}]])}
];
const NAMES=WAYS.filter(w=>w.title).map(w=>w.id);

function plan({at,of,kick,span,rail,pad,pane,pipe,edge,clear,free,stand,sights,blocks,roll}){
  /* ---------- what you ride ---------- */
  const three=[-19,0,19], S='toyslope', R='toyrace';
  for(const [i,off] of three.entries())rail(S,T+470,80,{off,name:['Pencil','Ruler','Crayon'][i],colour:[GOLD,SKY,RED][i],...(i===1?{tube:false,box:true,w:1.4,h:.4}:{}),rise:i*1.2});
  for(const [i,off] of three.entries())kick(S,T+665,['S','M','S'][i],{off:off*1.02,colour:[SKY,PINK,MINT][i]});
  rail(S,T+830,110,{off:-17,name:'Candy cane',colour:RED,cane:true,w:.6,rise:3});rail(S,T+830,110,{off:17,name:'Skipping rope',colour:MINT,rise:3});rail(S,T+845,70,{off:0,name:'Toy box',tube:false,box:true,w:1.6,h:.4,colour:GOLD});
  kick(S,T+1030,'M',{off:-13,colour:GOLD});kick(S,T+1030,'M',{off:13,colour:SKY,ring:1});
  rail(S,T+1190,130,{off:-16,name:'Slip and slide',colour:SKY,glass:true,w:.65,rise:5,out:2});rail(S,T+1190,130,{off:16,name:'Zebra crossing',colour:PINK,cane:true,w:.6,rise:4,out:2});
  kick(S,T+1450,'L',{name:'Bounce the bed',colour:PINK,ring:2});
  pipe('toypipe',T+1840,230,{name:'Marble Run'});
  kick('toyair',T+2420,'XL',{name:'Pop goes the weasel',ring:3});kick('toyair',T+3010,'M',{name:'One more go',ring:1});

  kick(R,T+150,'M',{name:'Off the top shelf',ring:1});rail(R,T+330,84,{off:12,name:'Ribbon',colour:RED,cane:true,w:.6,rise:3});
  kick(R,T+505,'M',{off:-8,name:'Alphabet soup',colour:SKY});kick('xshelf',T+640,'S',{name:'Mind the gap'});rail(R,T+650,96,{off:-8,name:'Domino line',colour:GOLD,rise:3});
  kick(R,T+960,'L',{off:-11,name:'All aboard',ring:2,colour:MINT});kick(R,T+960,'M',{off:15,colour:SKY});
  rail(R,T+1110,110,{off:-12,name:'Main line',colour:'#8a97ad',tube:false,box:true,w:1.2,h:.5,rise:2});kick('xtrack',T+1190,'M',{name:'Next stop',colour:MINT});rail(R,T+1330,90,{off:10,name:'Branch line',colour:GOLD,rise:3});
  kick(R,T+1560,'L',{name:'Pillow fight',ring:1,colour:PINK});rail(R,T+1700,100,{off:12,name:'Shoelace',colour:PINK,rise:4});kick('xlap',T+1760,'M',{name:'Bear hug',ring:1,colour:PINK});
  kick(R,T+2100,'L',{off:-10,name:'Start your engines',ring:2,colour:ORANGE});kick(R,T+2100,'M',{off:16,colour:GOLD});
  rail(R,T+2270,94,{off:-10,name:'Pit lane',colour:ORANGE,rise:3});kick('xloop',T+2500,'M',{name:'Loop the loop',colour:ORANGE});rail(R,T+2460,96,{off:10,name:'Chequered flag',colour:SKY,rise:3});
  kick(R,T+2700,'M',{off:-14,name:'Clock in',colour:GOLD});rail(R,T+2880,130,{off:0,name:'Assembly line',colour:GOLD,glass:true,w:.65,rise:5,out:2});kick('xbelt',T+2960,'S',{name:'Quality check'});
  kick(R,T+3290,'XL',{name:'Through the window',ring:3,colour:PLUM});kick(R,T+3290,'M',{off:-26,colour:RED});kick(R,T+3290,'M',{off:26,colour:MINT});
  for(const [w,s,z,o,n] of [['toywild',470,'M',0,'Lost property'],['toywild',1200,'L',0,'Odd sock'],['toywild',1490,'M',10,'Down the sofa'],['toywild',2190,'L',0,'Missing piece'],['toywild',2620,'M',0,'Last year’s model'],['xlost',900,'M',0,'Under the bed']])kick(w,T+s,z,{off:o,name:n,wild:true,colour:MINT});
  for(const [d,o] of [[560,7],[1280,-7],[1960,7],[2660,-7]])kick('toykids',T+d,'S',{off:o,name:'First jump',colour:[PINK,SKY,GOLD,MINT][d/700|0]});for(const [d,o] of [[900,-7],[2300,7]])rail('toykids',T+d,60,{off:o,name:'Wide ruler',tube:false,box:true,w:1.6,h:.4,colour:GOLD});
  // Trampolines and drums throw you up, and the conveyor belts push you on.
  for(const [w,s,o,c] of [['toywild',930,8,PINK],['toywild',1780,-6,SKY],['xlost',760,0,GOLD],[R,1880,-14,PINK],['toywild',2420,8,ORANGE]])pad(w,T+s,o,{kind:'jelly',w:13,l:17,up:10,most:15,high:1.1,colour:c,name:'Trampoline'});
  for(const [w,s,o] of [[R,3110,18],['toywild',2860,-8],['xtrack',1300,6]])pad(w,T+s,o,{kind:'bumper',r:3.4,up:9,most:13,high:2.4,colour:RED,name:'Drum roll'});
  for(const [w,s,l,to] of [['xbelt',2790,30,19],['xbelt',2880,30,19],['xbelt',3060,30,22],[R,3130,30,26],['toyair',2330,34,26]])pad(w,T+s,0,{kind:'boost',w:9,l,push:9,to});
  // Paper stretched across the way, and boards that only pretend a way is shut.
  for(const [w,s,c] of [[R,280,RED],['toyair',2230,GOLD],['xlap',1660,PINK],[R,3500,MINT],['toyslope',330,SKY]])pane(w,T+s,0,{kind:'paper',colour:c,w:w===R?22:20,h:9,name:'Unwrapped it',pay:150});
  for(const [w,s] of [['xshelf',480],['xloop',2380],['xbelt',2730],['xtrack',1070],['xlost',560]])pane(w,T+s,0,{kind:'closed',colour:RED,w:16,h:3.2,name:'Staff only? Not today',pay:200});

  /* ---------- landmarks: one or two for every department ---------- */
  // If a way runs there, it moves to the nearest free ground beside it.
  const big=(kind,s,x0,r,tall,o={})=>{for(let d=0;d<90;d+=3)for(const k of [1,-1]){const x=x0+k*d;if(edge(s,x)>r+1.5)return stand({kind,s,x,r,tall,...o},r*.85,tall,'Toy');}};
  // Something on both sides of a way that you ride through: castle towers, or a pair of nutcrackers.
  const pair=(kind,id,s,tall,out,o={})=>{const [a,b,way]=at(id,T+s), wide=of(id).w(T+s)+out;sights.push({kind,s:a,x:b,way,wide:2*wide,tall,...o});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*wide,b+k*Math.cos(way)*wide,o.foot||4,tall,'Toy']);};
  pair('castle',R,585,30,8,{foot:6});pair('castle','toywild',650,24,8,{foot:6});pair('crackers',R,2780,36,9,{foot:5});pair('crackers','toykids',300,20,6,{foot:3,small:true});pair('loop',R,2415,34,12,{foot:3});pair('loop','toywild',2320,30,12,{foot:3});
  big('bear',T+1905,52,17,48,{hue:0});big('bear',T+1620,-96,14,38,{hue:1});big('bear',T+1690,262,10,26,{hue:2});
  big('jack',T+2475,262,11,40);big('jack',T+3080,132,8,30);big('gears',T+2760,-122,12,34);big('gears',T+2990,8,10,28);big('gears',T+2930,-126,10,28);
  big('bigtree',T+3330,-132,18,64);big('bigtree',T+60,-150,12,40);big('rocker',T+3400,150,13,30);big('rocker',T+1010,112,10,24);
  // The train goes round the Train Hall on a bridge, over every run. Its legs stand between them.
  {const N=96, path=[], legs=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI, c=Math.cos(a), n=Math.sin(a), s=T+1235+215*Math.sign(c)*Math.abs(c)**.6, x=338*Math.sign(n)*Math.abs(n)**.6;path.push([s,x]);if(i%2===0&&edge(s,x)>3.4&&clear(s,x,2)){legs.push([s,x]);blocks.push([s,x,1.3,16,'Bridge']);}}sights.push({kind:'train',s:T+1235,x:0,path,legs});}
  // Signs over the runs with the name of the department you ride into.
  for(const [i,o] of ROOMS.entries())if(i)for(const id of [R,'toywild','toyslope','toypipe','toyair']){const w=of(id);if(o.from<w.s0+40||o.from>w.s1-40)continue;
    // Further down if a post would stand on another way that joins here.
    let q=o.from, s, x, way, wide, n=0;do{[s,x,way]=at(id,q);wide=2*w.w(q)+10;q+=20;}while(n++<8&&[-1,1].some(k=>edge(s-k*Math.sin(way)*wide/2,x+k*Math.cos(way)*wide/2)<2.5));if(n>8)continue;sights.push({kind:'gate',s,x,way,wide,tall:15,text:o.name,colour:o.colour});for(const k of [-1,1])blocks.push([s-k*Math.sin(way)*wide/2,x+k*Math.cos(way)*wide/2,1,17,'Sign']);}
  for(const id of NAMES){const o=of(id);let s=o.s0+(o.course==='race'?52:o.course==='pipe'||o.course==='air'?22:o.course?205:235), a, b, way, wide, n=0;do{[a,b,way]=at(id,s);wide=2*o.w(s)+8;s+=20;}while(n++<20&&[-1,1].some(k=>edge(a-k*Math.sin(way)*wide/2,b+k*Math.cos(way)*wide/2)<2));sights.push({kind:'gate',s:a,x:b,way,wide,tall:o.course==='race'?17:12,text:o.title.toUpperCase(),colour:o.ink});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*wide/2,b+k*Math.cos(way)*wide/2,1,17,'Sign']);}
  // Strings of lights and flags across the runs, and things that hang from the ceiling and turn.
  for(const id of NAMES)for(let s=of(id).s0+130;s<of(id).s1-20;s+=id===R?74:96){const [a,b,way]=at(id,s), w=of(id).w(s)+5, ends=[-1,1].map(k=>[a-k*Math.sin(way)*w,b+k*Math.cos(way)*w]);if(!ends.every(([p,q])=>edge(p,q)>2&&clear(p,q,1)))continue;sights.push({kind:'string',s:a,x:b,way,ends,tall:15,flags:Math.round(s/74)%2,seed:s|0});for(const [p,q] of ends)blocks.push([p,q,.5,14,'Candy cane']);}
  for(let i=0,s=T+90;s<END+120;s+=62,i++)for(const j of [0,1]){const x=(j?1:-1)*(40+270*roll(i,j,11));sights.push({kind:['plane','balloon','star','kite'][(i+2*j)%4],s:s+40*roll(i,j,12),x,up:34+26*roll(i,j,13),seed:i*2+j});}
  // The shelves along both sides, 120 metres at a time.
  for(let s=-60;s<LONG;s+=120)for(const k of [-1,1])sights.push({kind:'shelf',s:s+60,x:k*WALL,side:k,seed:s/60|0});
  for(const [s,x,r,tall] of [[T+250,40,9,20]])if(clear(s,x,r))big('rocker',s,x,r,tall);

  /* ---------- toys everywhere else ---------- */
  // Big ones fill the ground between the runs. Each stretch of 100 metres is drawn as one piece.
  const heap=new Map(), put=(o,solid)=>{const k=Math.floor(o.s/100);if(!heap.has(k))heap.set(k,[]);heap.get(k).push(o);if(solid)blocks.push([o.s,o.x,o.r*.8,o.tall,'Toy']);}, near=new Map(), room=(s,x,r)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of near.get(((s/40|0)+a)*64+((x+500)/40|0)+b)||[])if(Math.hypot(o[0]-s,o[1]-x)<o[2]+r+1.5)return false;return true;}, take=(s,x,r)=>{const k=(s/40|0)*64+((x+500)/40|0);if(!near.has(k))near.set(k,[]);near.get(k).push([s,x,r]);};
  for(let round=0;round<3;round++)for(let s=T-70,i=0;s<LONG-150;s+=[27,17,11][round],i++)for(let j=0;j<9;j++){
    const S=s+20*roll(i,j,21+round), x=-352+704*(j+roll(i,j,31+round))/9, r=[11,6.5,3.6][round]*(.75+.5*roll(i,j,41+round)), kinds=ROOMS[roomAt(S)].big;
    if(edge(S,x)<r+3||WAYS.some(o=>{const w=of(o.id);return Math.hypot(S-w.s0,x-w.x(w.s0))<w.w(w.s0)+r+4;})||!room(S,x,r)||!clear(S,x,r+1.5))continue;take(S,x,r);put({kind:kinds[Math.floor(roll(i,j,51+round)*kinds.length)],s:S,x,r,tall:r*2.1,turn:roll(i,j,61)*6.3,seed:i*9+j+round*5000},true);
  }
  for(const [k,list] of heap)sights.push({kind:'heap',s:k*100+50,x:0,list});
  // Small ones line the runs like a crowd. They are soft: ride into one and it goes flying (toyview.js).
  const line=[];for(const id of [...WAYS.map(w=>w.id)])for(const k of [-1,1]){const w=of(id);let i=0;for(let s=w.s0+12;s<w.s1-6;s+=id===R?6.5:9,i++){const q=s+4*roll(i,k+2,71), off=w.w(q)+2.6+3.4*roll(i,k+2,72), [a,b,way]=at(id,q,k*off);if(edge(a,b)<2||!room(a,b,1)||!clear(a,b,.6))continue;take(a,b,1);const kinds=ROOMS[roomAt(a)].small;line.push([a,b,kinds[Math.floor(roll(i,k+2,73)*kinds.length)],1.7+1.5*roll(i,k+2,74),way-k*Math.PI/2,i]);}}
  // And out on the runs themselves, wherever there is room: triangles to bowl over, rows to smash through, rings to ride into the middle of.
  const SETS=[[[0,0],[3,-1.7],[3,1.7],[6,-3.4],[6,0],[6,3.4],[9,-5.1],[9,-1.7],[9,1.7],[9,5.1]],[-9,-6,-3,0,3,6,9].map(b=>[0,b]),Array.from({length:9},(_,i)=>[6+6*Math.cos(i*.7),6*Math.sin(i*.7)]),[0,1,2,3,4,5,6].map(i=>[i*5,4.5*Math.sin(i*1.1)])];
  for(const w of WAYS.map(o=>of(o.id)))for(let s=w.s0+70,i=0;s<w.s1-40;s+=30+16*roll(i,w.s0|0,81),i++)for(const j of [0,1,2]){const off=((j+roll(i*3+j,w.s0|0,82))/3-.5)*1.7*w.w(s), kinds=ROOMS[roomAt(s)].small, kind=kinds[Math.floor(roll(i,w.s0|0,83)*kinds.length)], set=SETS[(i+j)%4].map(([a,b])=>at(w.id,s+a,off+b));
    if(set.every(([a,b])=>free(a,b,1.5))){for(const [a,b,way] of set)line.push([a,b,kind,2.1,way+Math.PI,i]);break;}}
  sights.push({kind:'crowd',s:LONG/2,x:0,line});
}
const wild=(s,x)=>{const in_=ease((s-60)/300)*(1-.8*ease((s-END+150)/250));return (4+16*noise(s/120,x/90,1)**1.3+7*(noise(s/50+9,x/45,2)-.5)-6*ease((Math.abs(x)-330)/40))*in_;};
const HILL=[[0,6],[T-20,8],[T+150,15],[T+900,16.5],[T+1000,14],[T+2600,16],[T+3150,15],[T+3400,12],[END-60,6],[END+120,3],[LONG+1200,4]];
export const toystore=()=>level({long:LONG,wide:456,hill:HILL,ways:WAYS,lifts:[['Toy Crane','gondola',3600,-300,200,-330],['Ladder Lift','gondola',3160,80,1950,110]],wild,woods:()=>0,plan});
