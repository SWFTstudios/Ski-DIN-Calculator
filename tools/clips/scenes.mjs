/* The night film, scene by scene: every shot is a move from the library (public/movelist.js) or the player's own controls, on a named feature of a
   real run, seen from a tripod (spot) or a film angle. F and T are seconds into the ride. Film it with LIST=scenes, see film.mjs. */
const wine={kit:'stealth',wear:{hat:'helmet',jacket:'#6a2a45',pants:'#4a2636'}},ski={kit:'stealth',wear:{hat:'helmet',jacket:'#33303a',pants:'#25262b'}};
const L=(move,on,v,o={})=>({drive:null,line:[{move,on,v}],...o}), B={board:1,poles:false,...wine}, K={board:0,poles:true,...ski}, R={run:'rukapark'};
const ang=(id,from,to,o={})=>[{from,to,rate:o.rate||1,cam:'angle',look:[0,0],size:o.size||0,shake:.4,hits:[],angle:{id,side:o.side||'auto',near:o.near||1,high:o.high||1}}];
const chase=(from,to,o={})=>[{from,to,rate:1,cam:'follow',filmer:{who:'buddy'},look:[0,-.06],size:1,shake:.4,hits:[],...o}];
const J=(F,T,o)=>({F,T,...o});
const S={
 s1:{...B,run:'rukapark',level:'intermediate',start:430,x:3.5,v:10.5,ride:5,F:1.55,T:3.55,drive:[[0,{move:0}],[.6,{move:1}],[1.6,{move:0}],[1.8,{move:-1}],[3.3,{move:0}]],spot:{s:446,x:-9,up:1.2,at:[446.5,11,2.2],turn:0,fov:24}},
 s2:{...B,...{run:'ruka15',helmet:1,fx:'sodium',time:'night',drive:null,line:[{move:'b-grab-indy',on:'Forest medium',v:13,lead:1.4}],start:100,ride:6,F:2.35,T:3.82,spot:{s:399,x:5,up:.6,at:[384,7,3.2],turn:1,fov:23},lamp:1}},
 s7:{...B,...{helmet:0,F:4.35,T:5.55,start:368,x:7,v:11.5,ride:6.5,drive:[[0,{to:7}],[1395.5,{hand:[0,0]}],[1398.6,{hand:null,to:null,move:.6}],[1401.5,{move:0,gas:-.9}],[1408.6,{gas:0}]],spot:{s:410.6,x:9.4,up:.3,at:[404,7,1.3],turn:.8,fov:46}}},
 s8:{...B,...{helmet:0,fx:"red",F:1.55,T:3.7,start:300,x:4,v:13.5,ride:5,drive:[[0,{to:4}],[1.5,{to:null,gas:-.15}],[2.35,{move:.3,gas:-1}],[2.8,{move:-1,gas:0}],[3.6,{move:0}]],clips:[{from:1.55,to:3.7,rate:1,cam:"chase",look:[0,-.12],shake:.4,hits:[]}]}},
 s9:{...B,...{helmet:0,fx:"red",F:2.75,T:5.15,start:440,x:-8,v:14,ride:6.5,drive:[[0,{to:-8}],[1478,{hand:[0,0]}],[1486.5,{hand:null,to:null,gas:-1}],[1488.4,{hand:[0,.7]}],[1490.6,{gas:0}],[1512,{hand:null}],[1522,{move:.85}]],spot:{s:507,x:-15,up:.8,at:[495,-8,2.5],turn:1,fov:27}}},
 s14:{...B,...{run:'rukapark',helmet:0,drive:null,line:[{move:'b-270-out',on:'Down tube',v:9}],start:400,ride:6,F:1.9,T:4.1,spot:{s:440,x:3.6,up:.6,at:[424,6,1.3],turn:1,fov:44}}},
 s16:{...B,...{run:'ruka15',helmet:1,fx:null,time:'night',sky:'cloud',drive:null,line:[{move:'b-grab-method-tweaked',on:'Forest medium',v:13,lead:1.4}],start:100,ride:6,F:2.45,T:3.95,spot:{s:400,x:8.4,up:.6,at:[384,7,3.2],turn:1,fov:24},lamp:1}},
 s18:{...B,...{run:'ruka15',helmet:1,drive:null,time:'night',sky:'cloud',lamp:1,line:[{move:'b-front-flip',on:'Forest medium',v:13,lead:1.4}],start:100,ride:6,F:2.4,T:4.6,clips:[{from:2.4,to:4.6,rate:1,cam:'angle',look:[0,0],size:1,shake:.4,hits:[],angle:{id:'against',side:'auto',near:.7,high:1}}]}},
 s20:{...B,...{run:'rukapark',board:1,helmet:0,time:'night',drive:null,line:[{move:'b-cork-540-indy',on:'Last booter',v:15}],start:440,ride:7,F:3.35,T:5.9,spot:{s:530,x:12.5,up:1.2,at:[505,7,4],turn:1,fov:9.5},lamp:1}},
 s22:{...K,...{run:'rukapark',helmet:0,board:0,poles:true,drive:null,line:[{move:'front-swap',on:'Down tube',v:9}],start:400,ride:6,F:1.9,T:4.1,spot:{s:440,x:3.6,up:.6,at:[424,6,1.3],turn:1,fov:44}}},
 s27:{...K,...{run:'rukapark',board:0,poles:true,helmet:0,time:'night',drive:null,line:[{move:'backflip',on:'Last booter',v:15}],start:440,ride:7,F:3.25,T:4.3,spot:{s:512,x:9,up:.6,at:[500,2,5],turn:1,fov:13},lamp:1}},
 s28:{...K,...{run:'rukapark',board:0,poles:true,helmet:0,time:'night',weather:'snow',drive:null,line:[{move:'cork-540-mute',on:'Last booter',v:15}],start:440,ride:7,F:3.45,T:5.6,spot:{s:510,x:4.6,up:1,at:[500,7,4],turn:1,fov:34},lamp:1}},
 s29:{...K,...{run:'rukapark',helmet:0,board:0,poles:true,drive:null,line:[{move:'tube-heels',on:'Down tube',v:9}],start:400,ride:6,F:1.6,T:3.4,spot:{s:434,x:7.2,up:.7,at:[424,6,1.3],turn:1,fov:58}}},
 s30:{...K,...{run:'rukapark',helmet:0,board:0,poles:true,drive:null,line:[{move:'tube-270-out',on:'Down tube',v:9}],start:400,ride:7,F:2.35,T:4.2,spot:{s:442.5,x:2.2,up:.3,at:[437,6,1.6],turn:1,fov:44}}},
 s32:{...K,...{run:'rukapark',board:0,poles:true,helmet:0,fx:null,time:'evening',sky:'cloud',drive:null,line:[{move:'scratch-180',on:'Second medium',v:12}],start:100,ride:7,F:2.6,T:4.7,spot:{s:273,x:-14.5,up:.9,at:[262,-8,2.6],turn:1,fov:34}}},
 s33:{...K,...{run:'rukapark',board:0,poles:true,helmet:0,fx:'sunset',time:'evening',sky:'clear',drive:null,line:[{move:'mute-180',on:'Last booter',v:15}],start:440,ride:7,F:3.4,T:4.75,spot:{s:520,x:14,up:3,at:[505,8,6],turn:1,fov:14}}},
 s3:J(3.3,4.5,{run:'ruka15',...B,...L('b-grab-shifty','Side hit',12),ride:6,clips:ang('ahead',3.3,4.5,{near:.7})}),
 s6:J(1.0,2.0,{run:'jibline',time:'night',...B,start:512,x:-1,v:9,drive:[[0,{move:0}],[.5,{move:-.9}],[1.6,{move:.6}]],ride:4,clips:ang('glued',1,2)}),
 s10:J(1.4,2.5,{...R,...B,drive:null,line:[{move:'b-carry-wait',on:341,x:15}],fx:'red',lamp:0,helmet:0,ride:5,clips:ang('low',1.4,2.5,{near:.8})}),
 s11:J(4,5.7,{run:'knuckle',time:'night',...B,...L('b-tripod','The knuckle',12.4),fx:'deep',ride:7,clips:ang('against',4,5.7,{near:.6,size:1})}),
 s12:J(8.1,9.2,{run:'rukavuosseli',...B,start:170,x:0,v:13,drive:[[0,{move:0}],[4,{gas:.5}],[8.1,{gas:-1}],[9,{gas:.4}]],fx:'deep',ride:11,clips:ang('burst',8.1,9.2,{near:.6,size:1})}),
 s13:J(2,3.5,{...R,...B,...L('b-rail-tail','Butter box',8.5),ride:5,spot:{s:351.5,x:-4.2,up:.8,at:[347,0,1.6],turn:1,fov:44}}),
 s15:J(2.6,3.6,{...R,...B,...L('b-tube-tail-press','Long tube',9),ride:5,spot:{s:364,x:8.4,up:.7,at:[354,7,1.3],turn:1,fov:52}}),
 s17:J(.6,2.7,{run:'jibline',time:'night',...B,start:520,x:0,v:9,drive:[[0,{move:0}],[.8,{move:.5}],[1.5,{move:-.6}],[2.4,{move:.4}]],ride:5,clips:ang('glued',.6,2.7,{near:1.1})}),
 s19:J(2.3,3.5,{...R,...B,start:326,x:15,v:9.2,drive:[[0,{to:15}],[1346.2,{hand:[0,0]}],[1346.8,{hand:null}],[1347.8,{hand:[0,0],gas:-.9}],[1352.3,{hand:null}],[1353.8,{gas:0}]],ride:5,clips:ang('against',2.3,3.5)}),
 s21:J(4.4,5.6,{...R,...K,...L('land-switch','Second booter',13),ride:7,spot:{s:290,x:6.2,up:.5,at:[284,7.7,1.3],turn:1,fov:50}}),
 s23:J(1.1,2.9,{run:'jibline',time:'night',...K,start:512,x:0,v:10,drive:[[0,{to:0,hand:[0,-.3]}],[1.6,{hand:null,move:.4}],[2.2,{move:-.8}]],ride:5,spot:{s:531,x:.7,up:.3,at:[524,0,1.2],turn:1,fov:60}}),
 s24:J(8.1,9.1,{run:'rukavuosseli',...K,start:170,x:0,v:13,drive:[[0,{move:0}],[4,{gas:.5}],[8.1,{gas:-1}],[9,{gas:.4}]],ride:11,clips:ang('burst',8.1,9.1,{near:.6,size:1})}),
 s25:J(2.3,3.6,{...R,...K,...L('railslide','Down tube',9),ride:6,spot:{s:439.5,x:6.8,up:.5,at:[430,6,1.6],turn:1,fov:46}}),
 s26:J(.8,2,{...R,...K,drive:null,line:[{move:'carry-walk',on:335,x:13}],helmet:0,ride:5,clips:ang('front',.8,2,{near:.55,high:1})}),
 s31:J(1.8,4.3,{...R,...K,...L('one-ski','Rainbow',8),ride:6,spot:{s:431.5,x:-10.6,up:.6,at:[425,-6,1.7],turn:1,fov:46}}),
 s34:J(2.3,4.7,{...R,...K,...L('270-out','Long tube',9),helmet:0,ride:7,spot:{s:366,x:-1,up:.9,at:[354,7,1.5],turn:1,fov:32}}),
 s35:J(1.8,3.8,{...R,...K,...L('kinked','Kinked box',9),helmet:0,ride:6,spot:{s:402.5,x:-1.5,up:.8,at:[389,7,1.4],turn:1,fov:30}}),
 s36:J(2.2,3.8,{...R,...K,...L('front-swap','Down tube',9),ride:6,spot:{s:438.5,x:4.4,up:.5,at:[427,6,1.4],turn:1,fov:54}}),
 s37:J(.8,2.1,{...R,...K,drive:null,line:[{move:'carry-wait',on:341,x:15}],fx:'sodium',lamp:0,helmet:0,ride:5,clips:ang('front',.8,2.1,{near:.8,high:.7})}),
 s38:J(.7,2.1,{...R,...K,drive:null,line:[{move:'idle-goggles',on:341,x:15}],lamp:0,helmet:0,ride:4,clips:ang('face',.7,2.1)}),
 c3a:J(3.3,5.1,{...R,...K,...L('grab-japan-tweaked','Last medium',15.5),ride:7,clips:ang('against',3.3,5.1,{near:.7,size:1})}),
 c3b:J(1,3.4,{run:'rukavuosseli',...K,poles:false,start:170,x:0,v:12,drive:[[0,{move:0}],[.6,{move:1}],[2.1,{move:-1}]],ride:5,clips:ang('glued',1,3.4)}),
 c4:J(3.2,5.1,{...R,...B,...L('b-spin-360-indy','Last booter',16),ride:7,clips:ang('against',3.2,5.1,{near:.6,size:1,rate:.5})}),
};
// The order of the film: snowboards, skis, two in slow motion, and last light at the end.
const ORDER=('s1 s2 s3 s6 s7 s8 s9 s10 s11 s12 s13 s14 s15 s16 s17 s18 s19 s20 s26 s21 s22 s23 s24 s25 s27 s28 s29 s30 s31 s34 s35 s36 s37 s38 c3b c3a c4 s32 s33').split(' ');
const film=({F,T,spot,clips,...o})=>({run:'rukapark',level:'intermediate',seed:7,...o,clips:clips||[{from:F,to:T,rate:1,cam:'angle',look:[0,0],shake:.4,spot,hits:[]}],lamp:o.lamp??0,fx:o.fx===undefined?'flood':o.fx||undefined,grade:'film',clean:1});
export const CUT=ORDER.map(id=>({id,job:film(S[id]),long:(S[id].T-S[id].F)/(S[id].clips?.[0].rate||1)}));
export const W={};
