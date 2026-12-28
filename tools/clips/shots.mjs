/* The trailer, shot by shot. Every line is a move from the library (public/movelist.js) on a named feature of a real run, one camera angle and one
   look, all of it things a player can do. To make a new clip, copy a line, change the move and the place, and render it. Times are seconds into the ride. */
const R={run:'rukapark'},Q={run:'ruka15'},K={run:'knuckle',time:'night'},J={run:'jibline',time:'night'},V={run:'rukavuosseli'},F={run:'foundry',time:'night'};
export const W={wine:{kit:'stealth',wear:{hat:'helmet',jacket:'#6a2a38',pants:'#30333a'}},navy:{kit:'puffer',wear:{hat:'helmet',jacket:'#31466b',second:'#31466b',pants:'#26282e',lens:'#ff8a3a'}},
 olive:{kit:'olive',wear:{jacket:'#5b6348',pants:'#2b2c31'}},stone:{kit:'stealth',wear:{hat:'helmet',helmet:'#d8d5cc',jacket:'#8f8a7e',pants:'#25272c',lens:'#58b04a'}},black:{kit:'stealth',wear:{hat:'helmet',jacket:'#33363d',pants:'#3a3d44',lens:'#7fd0dc'}},rust:{kit:'redhood',wear:{hat:'beanie',jacket:'#a5532c',second:'#a5532c',pants:'#2e3036'}}};
const l=(move,on,o={})=>({line:[{move,on,...o}]});
const pal=(w,ds,x,o={})=>({...W[w],ds,x,...o});
const stand=(w,move,s,x,o={})=>pal(w,0,0,{line:[{move,on:s,x}],...o});
const c=(id,s,from,to,ang,o={})=>({id,s,from,to,ang,...o});
const slash={...V,start:170,x:0,v:13,drive:[[0,{move:0}],[4,{gas:.5}],[8.1,{gas:-1}],[9,{gas:.4}]],ride:11};
const forest={...J,start:520,x:0,v:9,drive:[[0,{move:0}],[.8,{move:.7}],[1.6,{move:-.8}],[2.7,{move:.7}],[3.6,{move:0}]],ride:6};
const red={...V,start:170,x:0,v:12,drive:[[0,{move:0}],[1.2,{move:1}],[2.2,{move:-1}],[3.4,{move:0,gas:-1}],[4.1,{gas:.4}]],ride:6};
const lay=o=>({run:'rukapark',start:326,x:15,v:9.2,drive:[[0,{to:15}],[1346.2,{hand:[0,0]}],[1346.8,{hand:null}],[1347.8,{hand:[0,0],gas:-.9}],[1352.3,{hand:null}],[1353.8,{gas:0}]],ride:5,...o});
const B={board:1};
export const CUT=[
 // standing about, before the first drop
 c('crew',{...R,...l('carry-walk',335,{x:13}),ride:6},.6,2,'front',{w:'olive',near:.95,high:.75,lamp:0,pals:[stand('navy','b-carry-walk',334,13.95,B),stand('wine','carry-low',333.6,11.8)],hit:'whip'}),
 c('goggles',{...R,...l('idle-goggles',341,{x:15}),ride:4},.75,1.85,'face',{w:'black',fx:'sodium',lamp:0}),
 c('slash',{...slash,...B},8.1,9.1,'burst',{w:'wine',near:.6,size:1,hit:'snow'}),
 // snowboards
 c('indy',{...Q,...B,...l('b-grab-indy-tweaked','Side hit',{v:12}),ride:5},2.75,4.1,'against',{w:'wine',rate:.85,size:1,near:.7}),
 c('forest',{...forest,...B},.9,1.9,'glued',{w:'olive',hit:'whip'}),
 c('layb',lay(B),2.4,3.7,'against',{w:'wine'}),
 c('bnose',{...K,...B,...l('b-knuckle-nose-butter','The knuckle',{v:12.4}),ride:5.5},3.45,4.95,'against',{w:'navy',near:.7,size:1}),
 c('red',{...red,...B},1.9,4.2,'glued',{w:'black',fx:'red'}),
 c('wildcat',{...K,...B,...l('b-wildcat','Second knuckle',{v:15}),ride:5.5},3.6,5,'against',{w:'black',fx:'red',near:.6,size:1,hit:'snow'}),
 c('stand',{...R,...B,...l('b-carry-wait',341,{x:15}),ride:6},1.4,2.5,'low',{w:'wine',near:.8,fx:'flood'}),
 c('deep',{...forest,...B},2.2,4.4,'glued',{w:'olive',fx:'deep',hit:'snow'}),
 c('b270',{...R,...B,...l('b-270-out','Down tube',{v:9}),ride:6},1.95,3.95,'steel',{w:'rust'}),
 c('bpress',{...R,...B,...l('b-rail-tail','Kinked box',{v:9}),ride:6},2.4,3.9,'steel',{w:'wine',hit:'whip'}),
 c('bmethod',{...Q,...B,...l('b-grab-method-tweaked','Forest medium',{v:14}),ride:5},2.8,3.95,'ahead',{w:'olive',near:.7}),
 c('bstreet',{...F,...B,...l('b-boardslide','Corner handrail',{v:8}),ride:5},1.6,3,'steel',{w:'rust'}),
 c('b720',{...R,...B,...l('b-spin-720','Last booter',{v:16.5}),ride:6.5},3.1,5.1,'glued',{w:'stone',hit:'snow'}),
 // skis
 c('hey',{...R,...l('carry-wait',341,{x:15}),ride:6},1.5,2.9,'front',{w:'stone',near:.9,high:.8,fx:'sodium',lamp:0,pals:[stand('navy','carry-wait',340.5,15.9),stand('rust','b-carry-wait',340.4,14,B)]}),
 c('landsw',{...R,...l('land-switch','Second booter',{v:13}),ride:6},3.2,4.7,'ahead',{w:'navy',near:.7}),
 c('dswap',{...R,...l('double-swap','Long tube',{v:8.5}),ride:6},1.95,3.9,'steel',{w:'stone',hit:'whip'}),
 c('misty',{...K,...l('nose-butter-misty','Second knuckle',{v:15}),ride:5.5},3.5,5.1,'against',{w:'olive',near:.6,size:1}),
 c('kfed',{...R,...l('k-fed','Down tube',{v:9}),ride:6},2.65,4,'exit',{w:'navy',near:.8,size:1}),
 c('oneski',{...J,...l('one-ski','Last tube',{v:9}),ride:6},2.1,3.7,'steel',{w:'black'}),
 c('pedal',{...R,...l('pedaling','Rainbow',{v:8}),ride:6},2.3,3.9,'steel',{w:'rust',fx:null,hit:'whip'}),
 c('double',{...R,start:430,x:8,v:14,drive:[[0,{to:8,gas:.6}],[1484,{gas:0,hand:[0,-.3],to:null}],[1490.1,{hand:null,gas:-1}],[1525,{gas:0}]],ride:9},4.2,6.3,'against',{w:'stone',rate:.9,size:1,near:.7}),
 c('hdrag',{...K,...l('hand-drag','The knuckle',{v:12.4}),ride:5.5},3.7,5.1,'against',{w:'olive',near:.6,size:1}),
 c('log',{...J,...l('front-swap','Long log',{v:8.5}),ride:6},1.9,3.7,'steel',{w:'rust',hit:'whip'}),
  c('transf',{...J,...l('swap-transfer','Transfer right',{v:7.5,lead:1.2}),ride:5.5},1.3,3,'steel',{w:'navy'}),
 c('rodeo',{...K,...l('tail-butter-rodeo','The knuckle',{v:15}),ride:5.5},3.3,5.1,'glued',{w:'black',fx:'deep',hit:'snow'}),
 c('japan',{...R,time:'evening',sky:'blue',...l('grab-japan-tweaked','Last medium',{v:15.5}),ride:6},3.3,4.9,'against',{w:'stone',rate:.5,fx:'sunset',size:1,near:.7}),
 // one long follow
 c('follow',{...R,line:[{move:'cork',on:'Second booter',v:15,drive:[[0,{gas:.1}],[.5,{move:.9}],[1.5,{move:-.9}],[2.4,{to:0}]]},{move:'k-fed',on:'Butter box',v:9.5,drive:[[0,{gas:0}],[.6,{gas:-1}],[1.6,{gas:.3}]]}],ride:14},2.6,13,'glued',{w:'wine',pals:[pal('navy',0,0,{line:[{move:'spin-360',on:'Second booter',v:15,run:1.1,dx:.3}]})]}),
 // the last jump of the day
 c('sunset',{...R,...B,time:'evening',sky:'blue',...l('b-grab-nose-tweaked','Last booter',{v:16.5}),ride:6.5},3.3,5.3,'against',{w:'wine',rate:.42,fx:'sunset',size:1,near:.7}),
 c('bye',{...R,time:'evening',sky:'blue',...B,...l('b-carry-walk',335,{x:13}),ride:6},.8,3,'street',{w:'wine',near:1.3,fx:'sunset',pals:[stand('stone','carry-walk',336.4,13.75),stand('navy','carry-low',335.6,12.1)],hit:'snow'}),
];
