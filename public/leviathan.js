/* Leviathan Peak: three peaks stacked down one hill, on the bones of something enormous. You start on its skull, come down past its ribs and finish at the
   end of its tail, and there is a station between each. Every peak has a race down the middle, a freestyle side (slopestyle, then a superpipe, then one huge
   jump) and a wild side. level.js turns this plan into ground. Distances are metres; s runs down the hill and x to the left of it. */
import {level, noise} from './level.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const TOP=170, NECK=3430, BELLY=6660, END=9960, LONG=10500;
const HOT='#ff3d81', GOLD='#ffb000', ICE='#22d3ee', MINT='#3ddc84', PLUM='#a855f7', BONE='#efe6d2';

/* ---------- the ways down ----------
   Every way starts at a station and ends at the next one. `m` is 1 or -1: which side of the mountain is the freestyle side. Shapes along a way:
   w half its width, l and r how high the land beside it stands (less than 0 drops away). */
const flip=(knots,m)=>m>0?knots:knots.map(([s,x,o])=>[s,-x,o&&{...o,l:o.r,r:o.l,...(o.a===undefined?{}:{a:-o.a})}]).map(([s,x,o])=>{if(o)for(const k in o)if(o[k]===undefined)delete o[k];return [s,x,o];});
const from=(b,knots)=>knots.map(([s,x,o])=>[b+s,x,o]);
const freestyle=(b,m,peak,[slope,pipe,air],[A,B,C],level)=>[
  {id:slope,title:A,level,kind:'piste',course:'slope',peak,ink:HOT,knots:from(b,flip([[0,30,{w:30,l:5,r:5}],[170,130,{w:24,l:16,r:8}],[420,425,{w:34,l:12,r:12,a:0}],[900,445,{l:9}],[1380,425],[1750,430,{w:30,a:0}]],m))},
  {id:pipe,title:B,level,kind:'pipe',course:'pipe',peak,ink:ICE,flat:true,knots:from(b,flip([[1745,430,{w:30,l:6,r:6,a:0}],[2180,430,{a:0}]],m))},
  {id:air,title:C,level:'double',kind:'piste',course:'air',peak,ink:GOLD,knots:from(b,flip([[2175,430,{w:30,l:8,r:8,a:0}],[2640,430,{a:0,w:32,l:16,r:16}],[2830,360,{l:8,r:8}],[3130,70,{w:28}],[3300,20,{w:36}]],m))}];
const WAYS=[
  /* The Skull. The hardest: steep, narrow and full of teeth. */
  {id:'levrace3',title:'Crown Run',level:'double',kind:'piste',course:'race',peak:'The Skull',ink:PLUM,knots:from(TOP,[[0,0,{w:34,l:4,r:4,a:0}],[190,-55,{w:30,l:10,r:10}],[400,95,{w:26,l:-20,r:22}],[610,-85,{w:22,l:26,r:26}],[800,70,{w:18,l:34,r:34}],[985,-20,{w:18,l:34,r:34}],[1160,15,{w:34,l:8,r:8,a:0}],
    [1330,-70,{w:28}],[1540,-190,{w:24,l:20,r:-24}],[1760,-165,{w:22,l:24,r:-24}],[1960,-10,{w:32,l:8,r:8}],[2130,120,{w:26,r:14,l:26}],[2350,-105,{w:24,l:16,r:26}],[2570,115,{w:24,l:26,r:16}],[2770,0,{w:20,l:30,r:30,a:0}],[2960,0,{w:36,l:10,r:10,a:0}],[3260,0,{w:42,l:5,r:5,a:0}]])},
  ...freestyle(TOP,1,'The Skull',['levslope3','levpipe3','levair3'],['Brainstorm','The Windpipe','Head Rush'],'black'),
  {id:'levwild3',title:'Loose Teeth',level:'double',kind:'bowl',course:'wild',peak:'The Skull',ink:MINT,knots:from(TOP,[[0,-30,{w:26,l:4,r:4}],[230,-220,{w:24,l:10,r:4}],[480,-470,{w:30,l:-14,r:14}],[800,-430,{w:26,l:14,r:-20}],[1120,-560,{w:24,l:20,r:12}],[1500,-430,{w:32,l:-16,r:18}],[1850,-520,{w:22,l:26,r:26}],[2200,-420,{w:34,l:10,r:-22}],[2600,-480,{w:26,l:18,r:14}],[2950,-270,{w:26,l:8,r:8}],[3250,-40,{w:32}]])},
  // The Ribs. Faster and wider, through a cage of bone.
  {id:'levrace2',title:'Ribcage',level:'black',kind:'piste',course:'race',peak:'The Ribs',ink:PLUM,knots:from(NECK,[[0,0,{w:40,l:4,r:4,a:0}],[260,90,{w:32,l:12,r:8}],[520,-120,{w:28,l:10,r:22}],[790,105,{w:28,l:24,r:-18}],[1010,20,{w:21,l:24,r:24}],[1230,40,{w:21,l:24,r:24,a:0}],[1420,30,{w:36,l:8,r:8,a:0}],
    [1640,175,{w:26,l:22,r:16}],[1880,185,{w:24,l:24,r:20}],[2090,20,{w:34,l:8,r:8}],[2330,-135,{w:26,l:8,r:26}],[2560,95,{w:26,l:26,r:8}],[2760,-60,{w:24,l:14,r:22}],[2940,0,{w:34,l:8,r:8,a:0}],[3230,0,{w:44,l:5,r:5,a:0}]])},
  ...freestyle(NECK,-1,'The Ribs',['levslope2','levpipe2','levair2'],['Wishbone','The Marrow','Heartbeat'],'black'),
  {id:'levwild2',title:'Lost Marrow',level:'black',kind:'bowl',course:'wild',peak:'The Ribs',ink:MINT,knots:from(NECK,[[0,40,{w:28,l:4,r:4}],[260,250,{w:26,l:6,r:12}],[560,450,{w:36,l:16,r:-10}],[950,400,{w:28,l:-18,r:16}],[1300,540,{w:26,l:22,r:14}],[1700,430,{w:38,l:8,r:-16}],[2100,540,{w:24,l:26,r:22}],[2500,420,{w:34,l:-16,r:10}],[2900,280,{w:28,l:8,r:8}],[3200,40,{w:34}]])},
  // The Tail. Wide and kind, with the longest swings of all.
  {id:'levrace1',title:'Tailspin',level:'blue',kind:'piste',course:'race',peak:'The Tail',ink:PLUM,knots:from(BELLY,[[0,0,{w:40,l:4,r:4,a:0}],[270,-100,{w:36,l:8,r:12}],[540,115,{w:34,l:18,r:8}],[800,-80,{w:30,l:10,r:20}],[1010,20,{w:24,l:22,r:22}],[1210,10,{w:24,l:22,r:22,a:0}],[1400,0,{w:38,l:8,r:8,a:0}],
    [1620,-165,{w:30,l:14,r:18}],[1850,-170,{w:28,l:18,r:18}],[2060,0,{w:36,l:8,r:8}],[2290,150,{w:30,l:24,r:6}],[2530,-110,{w:30,l:6,r:24}],[2740,40,{w:32,l:12,r:10}],[2880,0,{w:40,l:8,r:8,a:0}],[3300,0,{w:44,l:6,r:6,a:0}]])},
  ...freestyle(BELLY,1,'The Tail',['levslope1','levpipe1','levair1'],['Boneyard','Tailpipe','Whiplash'],'blue'),
  {id:'levwild1',title:'The Long Shadow',level:'black',kind:'bowl',course:'wild',peak:'The Tail',ink:MINT,knots:from(BELLY,[[0,-40,{w:30,l:4,r:4}],[260,-250,{w:28,l:12,r:6}],[600,-460,{w:38,l:-10,r:14}],[1000,-400,{w:32,l:12,r:-14}],[1400,-540,{w:30,l:12,r:20}],[1800,-430,{w:40,l:-12,r:8}],[2250,-530,{w:28,l:20,r:16}],[2650,-420,{w:36,l:8,r:8}],[2980,-230,{w:32}],[3250,-40,{w:36}]])},
  // The easy way, all the way round the outside: nothing on it you have to jump.
  {id:'levlong',title:'Long Way Down',level:'green',kind:'piste',peak:'',ink:MINT,knots:[[TOP,60,{w:28,l:6,r:6}],[TOP+260,300,{w:26,l:14,r:-10}],[TOP+620,690,{w:26,l:20,r:6}],[TOP+880,570,{l:10,r:12}],[TOP+1140,715,{l:20,r:8}],[TOP+1420,575],[TOP+1700,715],[TOP+1980,575],[TOP+2260,715],[TOP+2540,600],[TOP+2850,470,{l:8,r:8}],[NECK-110,90,{w:30,l:6,r:6}],[NECK+60,-40],[NECK+330,-310,{w:26,l:4,r:16}],[NECK+640,-690,{l:6,r:20}],[NECK+900,-575,{l:12,r:10}],[NECK+1170,-715,{l:8,r:20}],[NECK+1450,-575],[NECK+1730,-715],[NECK+2010,-575],[NECK+2290,-715],[NECK+2570,-600],[NECK+2860,-460,{l:8,r:8}],[BELLY-110,-90,{w:30,l:6,r:6}],
    [BELLY+60,40],[BELLY+330,310,{w:28,l:16,r:4}],[BELLY+640,690,{l:20,r:6}],[BELLY+900,575,{l:10,r:12}],[BELLY+1170,715,{l:20,r:8}],[BELLY+1450,575],[BELLY+1730,715],[BELLY+2010,575],[BELLY+2290,715],[BELLY+2570,590],[BELLY+2850,440,{l:8,r:8}],[END-30,90,{w:36}]]},

  /* Shortcuts and the other halves of forks. They have no names on the map: you find them. */
  // 3: an ice gully inside the first swing, the ledge above the canyon, the high road round the horn, and a drop straight through the teeth.
  {id:'x3ledge',knots:from(TOP,[[600,-80,{w:9,l:14,r:3}],[690,-95],[820,-30,{w:8,l:8,r:8}],[940,-75],[1080,-20,{w:9}],[1170,5,{w:14}]])},
  {id:'x3horn',knots:from(TOP,[[1200,20,{w:20,l:10,r:10}],[1380,95,{w:20,l:12,r:22}],[1600,110,{w:18,l:12,r:26}],[1800,95,{w:18}],[1980,15,{w:20,l:6,r:6}]])},
  {id:'x3teeth',knots:from(TOP,[[2190,95,{w:12,l:14,r:10}],[2310,75,{w:9,l:16,r:16}],[2450,70,{w:9}],[2560,95,{w:12,l:8,r:8}]])},
  {id:'x3root',kind:'bowl',knots:from(TOP,[[500,-460,{w:18,l:10,r:16}],[760,-600,{w:18,l:16,r:20}],[1100,-650,{w:16,l:20,r:20}],[1420,-590],[1600,-450,{w:20}]])},
  {id:'x3gum',kind:'bowl',knots:from(TOP,[[1560,-440,{w:18,l:12,r:16}],[1800,-370,{w:16,l:14,r:18}],[2050,-350],[2300,-420,{w:20}]])},
  // 2: over the shoulder blade, the heart chamber, and a chute.
  {id:'x2blade',knots:from(NECK,[[560,-110,{w:12,l:4,r:14}],[700,-95,{w:9,l:12,r:12}],[860,-60],[1010,-5,{w:12,l:10,r:14}]])},
  {id:'x2heart',knots:from(NECK,[[1440,24,{w:20,l:10,r:10}],[1660,-60,{w:20,l:26,r:16}],[1880,-55,{w:18,l:26,r:16}],[2085,22,{w:20,l:6,r:6}]])},
  {id:'x2chute',knots:from(NECK,[[2380,-120,{w:13,l:8,r:16}],[2500,-95,{w:9,l:16,r:16}],[2640,-75,{w:9}],[2770,-58,{w:13}]])},
  {id:'x2deep',kind:'bowl',knots:from(NECK,[[600,450,{w:18,l:16,r:12}],[880,570,{w:16,l:20,r:16}],[1150,610],[1320,540,{w:20}]])},
  {id:'x2creek',kind:'bowl',knots:from(NECK,[[1720,430,{w:18,l:14,r:14}],[1960,350,{w:16,l:20,r:16}],[2280,340],[2480,415,{w:20}]])},
  // 1: a high wall ride, the far side of the hip bone, and the ravine.
  {id:'x1wall',knots:from(BELLY,[[600,105,{w:14,l:16,r:6}],[740,90,{w:10,l:16,r:12}],[900,80],[1030,28,{w:14}]])},
  {id:'x1hip',knots:from(BELLY,[[1440,-5,{w:22,l:10,r:10}],[1640,85,{w:22,l:14,r:24}],[1860,85,{w:20,l:14,r:24}],[2050,10,{w:22,l:6,r:6}]])},
  {id:'x1ravine',knots:from(BELLY,[[2330,135,{w:14,l:14,r:8}],[2450,85,{w:10,l:18,r:16}],[2600,65,{w:10}],[2730,42,{w:14}]])},
  {id:'x1shade',kind:'bowl',knots:from(BELLY,[[640,-455,{w:20,l:10,r:14}],[950,-590,{w:18,l:14,r:18}],[1240,-620],[1430,-540,{w:22}]])},
  {id:'x1dusk',kind:'bowl',knots:from(BELLY,[[1830,-430,{w:20,l:12,r:12}],[2060,-360,{w:18,l:16,r:16}],[2350,-370],[2600,-425,{w:22}]])}
];

/* ---------- what stands on them ---------- */
function plan({at,of,kick,span,rail,pad,pane,pipe,edge,clear,stand,sights,blocks,roll}){
  const T=TOP, N=NECK, B=BELLY;
  /* Freestyle side. Slopestyle: three lanes, steel then jump all the way, and one last big one. `k` makes the lower peaks smaller. */
  const slope=(id,b,m,z,names)=>{
    const lane=[-19,0,19], big=['S','M','L','XL'], up=n=>big[clamp(n+z,0,3)];
    for(const [i,off] of lane.entries())rail(id,b+470,80,{off,name:['Down tube','Wide box','Curl'][i],...(i===1?{tube:false,box:true,w:1.4,h:.4}:{w:.5}),rise:i*1.2});
    for(const [i,off] of lane.entries())kick(id,b+665,[up(0),up(1),up(0)][i],{off:off*1.02});
    rail(id,b+830,110,{off:-17,name:'Left rib',colour:BONE,bone:true,w:.6,rise:3});rail(id,b+830,110,{off:17,name:'Right rib',colour:BONE,bone:true,w:.6,rise:3});rail(id,b+845,70,{off:0,name:'Middle slab',tube:false,box:true,w:1.6,h:.4});
    kick(id,b+1030,up(1),{off:-13});kick(id,b+1030,up(1),{off:13,ring:z>1?0:1});
    rail(id,b+1190,130,{off:-16,name:names[0],colour:HOT,w:.55,rise:5,out:2});rail(id,b+1190,130,{off:16,name:names[1],colour:ICE,glass:true,w:.65,rise:4,out:2});
    kick(id,b+1450,up(2),{off:0,name:names[2],ring:2});
  };
  const show=(id,b,z,name,o)=>{kick(id,b+2420,z,{name,ring:3,...o});};
  slope('levslope3',T,1,1,['Synapse','Cold snap','The big idea']);slope('levslope2',N,-1,1,['Wish','Bone china','Make a wish']);slope('levslope1',B,1,0,['Funny bone','Knuckle ice','Last rites']);
  pipe('levpipe3',T+1840,230,{name:'The Windpipe'});pipe('levpipe2',N+1840,230,{name:'The Marrow'});pipe('levpipe1',B+1840,230,{name:'Tailpipe'});
  show('levair3',T,'XXL','Head rush');show('levair2',N,'XXL','Heartbeat');show('levair1',B,'XL','Whiplash');

  /* Crown Run. */
  kick('levrace3',T+120,'M',{name:'Off the brow'});
  rail('levrace3',T+400,64,{off:-11,name:'Brow ridge',colour:BONE,bone:true,w:.6,rise:3});
  span(at('levrace3',T+520,-12),at('x3ledge',T+660,0),{name:'Loose wire',colour:PLUM,span:true,rise:2});
  kick('x3ledge',T+880,'S',{name:'Ledge hop'});
  rail('levrace3',T+850,120,{off:6,name:'Canyon pipe',colour:ICE,glass:true,w:.65,rise:5});
  kick('levrace3',T+1130,'L',{off:-11,name:'Out of the throat',ring:1});kick('levrace3',T+1130,'M',{off:15});
  rail('levrace3',T+1590,150,{off:14,name:'Cliff rail',colour:HOT,rise:3});kick('x3horn',T+1560,'L',{name:'Over the horn',ring:2});rail('x3horn',T+1700,90,{off:0,name:'Horn slide',colour:BONE,bone:true,w:.6,rise:2});
  kick('levrace3',T+1990,'M',{off:-14});rail('levrace3',T+2230,110,{off:-8,name:'Hairpin',colour:ICE,rise:3});kick('x3teeth',T+2380,'M',{name:'Between the teeth'});
  rail('levrace3',T+2700,130,{off:0,name:'The bite',colour:BONE,bone:true,w:.65,rise:6,out:3});kick('levrace3',T+2965,'XL',{name:'Out of the jaws',ring:2});
  // Loose Teeth and the gullies beside it: cliffs, and jumps the snow made.
  for(const [w,s,z,o,n] of [['levwild3',470,'M',0,'Overhang'],['levwild3',1090,'L',0,'Wisdom tooth'],['levwild3',1490,'M',10,'Chipped'],['levwild3',2190,'L',0,'Extraction'],['x3root',1060,'M',0,'Root canal'],['x3gum',2020,'S',0,'Gum line']])kick(w,T+s,z,{off:o,name:n,wild:true,colour:MINT});

  /* Ribcage. */
  kick('levrace2',N+190,'L',{name:'First breath',ring:1});rail('levrace2',N+390,130,{off:14,name:'Collar bone',colour:BONE,bone:true,w:.65,rise:4});
  span(at('levrace2',N+560,-14),at('x2blade',N+690,0),{name:'Blade edge',colour:PLUM,span:true,rise:1.5});kick('x2blade',N+850,'M',{name:'Shoulder blade'});
  kick('levrace2',N+720,'M',{off:12});rail('levrace2',N+1010,240,{off:0,name:'The spine',colour:BONE,bone:true,w:.75,rise:8});kick('levrace2',N+1410,'L',{off:12,name:'Out of the cage',ring:1});kick('levrace2',N+1410,'M',{off:-14});
  rail('levrace2',N+1700,170,{off:-10,name:'Long rib',colour:GOLD,rise:4});kick('x2heart',N+1690,'M',{name:'Skipped beat',ring:1});rail('x2heart',N+1810,120,{off:0,name:'Aorta',colour:HOT,glass:true,w:.7,rise:5});
  kick('levrace2',N+2090,'L',{name:'Second breath',ring:2});rail('levrace2',N+2400,120,{off:12,name:'Swing rail',colour:ICE,rise:3});kick('x2chute',N+2590,'S',{name:'Pinch'});
  rail('levrace2',N+2740,130,{off:-4,name:'Last rib',colour:BONE,bone:true,w:.65,rise:5,out:3});kick('levrace2',N+2990,'XL',{name:'Breathe out',ring:3});
  for(const [w,s,z,o,n] of [['levwild2',560,'L',0,'Hollow'],['levwild2',1290,'M',0,'Drip'],['levwild2',1700,'L',14,'Cave in'],['levwild2',2490,'M',0,'Floater'],['x2deep',1130,'M',0,'Deep cut'],['x2creek',2260,'M',0,'Creek gap']])kick(w,N+s,z,{off:o,name:n,wild:true,colour:MINT});

  /* Tailspin. */
  kick('levrace1',B+190,'M',{name:'Wag'});kick('levrace1',B+440,'M',{off:-14});rail('levrace1',B+395,120,{off:14,name:'Swish',colour:HOT,rise:3});
  span(at('levrace1',B+560,16),at('x1wall',B+700,0),{name:'Tendon',colour:PLUM,span:true,rise:1.5});rail('x1wall',B+840,90,{off:0,name:'High wire',colour:ICE,rise:2});
  rail('levrace1',B+1010,170,{off:8,name:'Tail bone',colour:BONE,bone:true,w:.7,rise:5});kick('levrace1',B+1400,'L',{off:-12,name:'Crack the whip',ring:2});kick('levrace1',B+1400,'M',{off:16});
  rail('levrace1',B+1670,180,{off:10,name:'Hip rail',colour:GOLD,rise:4});kick('x1hip',B+1660,'M',{name:'Hip check',ring:1});rail('x1hip',B+1790,130,{off:0,name:'Socket',colour:ICE,glass:true,w:.7,rise:5});
  kick('levrace1',B+2060,'L',{name:'Halfway home',ring:1});kick('x1ravine',B+2540,'M',{name:'Ravine gap'});rail('levrace1',B+2360,130,{off:-12,name:'Swing low',colour:HOT,rise:3});
  rail('levrace1',B+2650,100,{off:-14,name:'Left tendon',colour:BONE,bone:true,w:.6,rise:4});rail('levrace1',B+2650,100,{off:14,name:'Right tendon',colour:BONE,bone:true,w:.6,rise:4});
  kick('levrace1',B+2985,'XL',{name:'The Leviathan',ring:3});kick('levrace1',B+2985,'M',{off:-26});kick('levrace1',B+2985,'M',{off:26});
  for(const [w,s,z,o,n] of [['levwild1',590,'M',0,'Dusk drop'],['levwild1',1390,'L',0,'Umbra'],['levwild1',1800,'M',-14,'Long hop'],['levwild1',2640,'L',0,'Night fall'],['x1shade',1220,'M',0,'Shade'],['x1dusk',2330,'S',0,'Twilight']])kick(w,B+s,z,{off:o,name:n,wild:true,colour:MINT});
  // The easy way has only small things, off to one side.
  for(const [i,b] of [T,N,B].entries())for(const [d,o] of [[760,9],[1450,-9],[2150,9]])if(i!==1||d<2000){if(d===1450)rail('levlong',b+d,70,{off:o,name:'Wide slide',tube:false,box:true,w:1.6,h:.4});else kick('levlong',b+d,'S',{off:o,name:'Easy kicker'});}

  /* Doors: boards and ice across the way in to a shortcut. You go straight through them. */
  for(const [w,s,k,c] of [['x3teeth',T+2225,'closed',HOT],['x2chute',N+2415,'closed',HOT],['x1ravine',B+2365,'closed',HOT],['x3horn',T+1330,'glass',ICE],['x2heart',N+1580,'glass',HOT],['x1hip',B+1560,'glass',ICE],['x3gum',T+1600,'closed',HOT],['x2creek',N+1760,'closed',HOT],['x1dusk',B+1870,'closed',HOT]])
    pane(w,s,0,k==='glass'?{kind:k,colour:c,w:26,h:9,name:'Broke through',pay:150}:{kind:k,colour:c,w:16,h:3.2,name:'Trail closed? Not to you',pay:200});
  // Strips that push you on where a race runs flat out.
  for(const [w,s,o] of [['levrace3',T+1030,0],['levrace3',T+2880,0],['levrace2',N+1330,0],['levrace2',N+2890,0],['levrace1',B+1310,0],['levrace1',B+2860,0],['levair3',T+2270,0],['levair2',N+2270,0],['levair1',B+2280,0]])pad(w,s,o,{kind:'boost',w:9,l:30,push:9,to:27});

  /* ---------- landmarks ---------- */
  // Bones over a stretch of a way, the biggest in the middle.
  const ribs=(id,s,d,out,tall,every=15)=>{const n=Math.round(d/every), frames=[];for(let i=0;i<=n;i++){const u=i/n, big=.62+.38*Math.sin(Math.PI*u)**.7, q=s+d*u, [a,b,way]=at(id,q), w=(of(id).w(q)+out)*big;frames.push([a,b,way,w,tall*big]);for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*w,b+k*Math.cos(way)*w,1.05,14]);}const [a,b]=at(id,s+d/2);sights.push({kind:'ribs',s:a,x:b,frames,n});};
  ribs('levrace2',N+985,270,12,31);ribs('levrace1',B+985,180,10,20,18);ribs('levslope2',N+800,150,24,34,25);
  {const [s,x]=at('levrace3',T+2790);sights.push({kind:'skull',s,x});for(const k of [-1,1])for(const [z,w,h] of [[0,17,16],[-6,17.6,3],[-12,17.4,3],[-18,16.6,3],[-24,14.8,3]])blocks.push([s+z,x+k*w,1.1,h]);}
  for(const [id,s] of [['levrace3',T+700],['levrace3',T+905],['x3horn',T+1470],['x2heart',N+1770],['levwild3',T+1850],['levwild1',B+2240],['x1hip',B+1750],['levwild2',N+2100]]){const [a,b,way]=at(id,s), w=of(id).w(s)+9;sights.push({kind:'arch',s:a,x:b,way,wide:w,tall:w*.9,seed:s%97});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*w,b+k*Math.cos(way)*w,1.2,16]);}
  // A gate with its name at the start of every course, and boards that say where a fork goes.
  for(const w of [...NAMES]){const o=of(w), s=o.s0+(o.course==='pipe'||o.course==='air'?22:o.course==='race'?52:o.course?205:235), [a,b,way]=at(w,s), wide=2*o.w(s)+8;sights.push({kind:'gate',s:a,x:b,way,wide,tall:o.course==='race'?17:13,text:o.title.toUpperCase(),colour:o.ink});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*wide/2,b+k*Math.cos(way)*wide/2,1,17]);}
  const board=(id,s,side,text,sub,colour)=>{const o=of(id), [a,b,way]=at(id,s,side*(o.w(s)+3));stand({kind:'board',s:a,x:b,way,text,sub,colour,turn:0},.5,5,'Sign');};
  board('levrace3',T+20,1,'THE SKULL','Peak 3 · 3.6 km to the Neck',PLUM);board('levrace2',N+60,1,'THE RIBS','Peak 2 · 3.6 km to the Belly',PLUM);board('levrace1',B+60,1,'THE TAIL','Peak 1 · 3.5 km to the village',PLUM);
  for(const [id,s,l,r] of [['levrace3',T+1215,'THE HORN','THE CLIFF'],['levrace2',N+1450,'LONG RIB','THE HEART'],['levrace1',B+1430,'THE HIP','THE WALL']]){board(id,s,1,'← '+l,'',ICE);board(id,s,-1,r+' →','',GOLD);}
  sights.push({kind:'stadium',s:B+3190,x:0});
  // Rock and ice. Big towers fill the middle of a fork, so you can't see the other side, and stand all over the open ground.
  const spire=(s,x,r,seed,far=6)=>{if(!clear(s,x,r+far))return false;stand({kind:'spire',s,x,r,seed,tall:r*(3.6+3*roll(seed,2,54))},r*.92,r*4,'Rock tower');return true;};
  let i=0;for(const [s,x] of [[T+1480,-30],[T+1600,-40],[T+1720,-30],[N+1660,60],[N+1780,65],[N+1900,65],[B+1640,-40],[B+1760,-45],[B+1880,-35]])for(const r of [17,13,9])if(spire(s,x,r,++i,3))break;
  for(let s=260;s<LONG-420;s+=58)for(let j=0;j<4;j++){const S=s+50*roll(s,j,51), x=(roll(s,j,52)*2-1)*820, r=7+15*roll(s,j,53)**1.7;spire(S,x,r,++i,j?8:14);}
  const crystal=(s,x,tall,seed)=>stand({kind:'crystal',s,x,tall,r:0,seed,hue:roll(seed,3,8)},1.1,tall*.8,'Ice');
  for(const [id,a,b] of [['levrace3',T+560,T+1080],['x3horn',T+1260,T+1900],['x2heart',N+1540,N+1980],['levslope3',T+430,T+1700],['x1hip',B+1520,B+1980],['levair3',T+2300,T+2800],['levair2',N+2300,N+2800],['levwild3',T+500,T+2900]])for(let s=a;s<b;s+=44)for(const k of [-1,1]){const r=roll(s,k+2,7);if(r<.35)continue;const o=of(id), q=s+16*r, [u,v]=at(id,q,k*(o.w(q)+5+7*r));if(edge(u,v)>3.5&&clear(u,v,3.5))crystal(u,v,6+15*r**2,Math.round(s*2+k));}
}
const NAMES=WAYS.filter(w=>w.title).map(w=>w.id);

const LIFTS=[['Tail Gondola','gondola',END+110,-30,BELLY+10,-140],['Rib Gondola','gondola',BELLY-40,120,NECK-5,120],['Skull Gondola','gondola',NECK-90,-40,TOP+10,-140]];
const wild=(s,x)=>{ // shoulders and gullies between the ways, and high walls along the outside
  const a=noise(s/260,x/170,1), b=noise(s/105+9,x/85,2), in_=ease((s-60)/400)*(1-.7*ease((s-END+250)/300));
  return (-16+74*a**1.3+20*(b-.5)+140*ease((Math.abs(x)-735)/150)*(.7+.6*noise(s/230,3,4)))*in_;
};
const woods=(s,x)=>ease((noise(s/150,x/130,5)*.7+noise(s/46,x/46,6)*.3-.47)*5)*(.12+.88*ease((s-1500)/3500))*(1-ease((s-END-60)/120));
// Steep at the top and kinder lower down, nearly level at the stations.
const HILL=[[0,6],[TOP-20,8],[TOP+150,18.5],[2900,18.5],[NECK-230,15],[NECK-60,5],[NECK+30,6],[NECK+190,17],[BELLY-420,16.5],[BELLY-230,14],[BELLY-60,5],[BELLY+30,6],[BELLY+200,15.5],[END-420,15.5],[END-230,13],[END-20,4],[END+200,3],[LONG+1200,4]];
export const leviathan=()=>level({long:LONG,wide:900,hill:HILL,ways:WAYS,lifts:LIFTS,homes:[['THE NECK',NECK,-62,-Math.PI/2],['THE BELLY',BELLY+6,84,Math.PI/2]],wild,woods,plan});
