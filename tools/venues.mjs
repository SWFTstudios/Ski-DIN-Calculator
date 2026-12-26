/* Parks laid out by hand, by run name. tools/features.mjs uses these in place of its own plan.
   What is known about the real ones, and what is our own guess, is in docs/contest-parks.md. s is metres down the trail, x metres across. */
export const VENUES={
  // three rail sections, then three jumps, the last with the 75 ft (23 m) gap of the big air
  bttrslopestyle:{features:[
    {kind:"rail",name:"Down rail",s:44,x:-9,colour:"#e8452b",parts:[["down",12]]},
    {kind:"rail",name:"Butter box",s:44,x:0,colour:"#1b7fd1",parts:[["down",9]],w:1.8,box:true,h:0.35},
    {kind:"rail",name:"Down-flat-down",s:44,x:9,colour:"#d53b7a",parts:[["down",4.5],["flat",3.5],["down",4.5]]},
    {kind:"rail",name:"Long tube",s:90,x:-9,colour:"#51657f",parts:[["down",16]],w:0.4,tube:true},
    {kind:"rail",name:"Rainbow",s:90,x:0,colour:"#8e44ad",path:[[0,0.45],[0.9,0.697],[1.8,0.92],[2.7,1.097],[3.6,1.211],[4.5,1.25],[5.4,1.211],[6.3,1.097],[7.2,0.92],[8.1,0.697],[9,0.45]],w:0.5,box:true},
    {kind:"rail",name:"Kinked rail",s:90,x:9,colour:"#e8452b",parts:[["down",4],["flat",3],["down",4],["flat",3],["down",4]]},
    {kind:"rail",name:"Last kink",s:152,x:-9,colour:"#d53b7a",parts:[["down",5],["flat",4],["down",5]]},
    {kind:"rail",name:"Wide tube",s:152,x:0,colour:"#51657f",parts:[["down",14]],w:0.6,tube:true},
    {kind:"rail",name:"Long rail",s:152,x:9,colour:"#f2b21d",parts:[["down",18]]},
    {kind:"jump",name:"Jump one",size:"XL",s:206,x:0,table:21,land:38,width:10,h:3.8,angle:27},
    {kind:"jump",name:"Jump one, side line",size:"M",s:210,x:-14,table:17,land:38,width:6,h:2.6,angle:24},
    {kind:"jump",name:"Jump two",size:"XL",s:310,x:0,table:22,land:46,width:10,h:3.8,angle:25,deck:3.6},
    {kind:"jump",name:"Jump two, side line",size:"M",s:314,x:-14,table:18,land:46,width:6,h:2,angle:22},
    {kind:"jump",name:"Big air jump",size:"XL",s:412,x:0,table:23,land:38,width:11,h:3.2,angle:22},
    {kind:"jump",name:"Jump three, side line",size:"M",s:418,x:-14,table:18,land:46,width:6,h:3.2,angle:22,deck:3}
  ]},
  // that last jump by itself
  bttrbigair:{features:[
    {kind:"jump",name:"Big air jump",size:"XL",s:122,x:0,table:23,land:38,width:12,h:3.8,angle:27,deck:3.6}
  ]},
  // 173 m (567 ft) of 22 ft walls, in the trench that is really there
  bttrsuperpipe:{features:[
    {kind:"pipe",name:"Superpipe",s:42,x:0,long:173}
  ]},
  // small and medium jumps, rails and a 13 ft halfpipe
  copppipedream:{features:[
    {kind:"rail",name:"Flat box",s:40,x:5.5,colour:"#1b7fd1",parts:[["down",8]],w:0.6,box:true},
    {kind:"rail",name:"Flat rail",s:40,x:-5.5,colour:"#e8452b",parts:[["down",10]]},
    {kind:"jump",name:"Small table",size:"S",s:88,x:-6.5,table:6,land:26,width:5,h:1.5,angle:17},
    {kind:"jump",name:"Medium table",size:"M",s:88,x:6.5,table:9,land:30,width:6,h:2.6,angle:23},
    {kind:"pipe",name:"13 ft halfpipe",s:196,x:0,long:118,k:0.59},
    {kind:"rail",name:"Dream tube",s:352,x:5,colour:"#51657f",parts:[["down",12]],w:0.4,tube:true},
    {kind:"rail",name:"Dream box",s:352,x:-5,colour:"#23a36b",parts:[["down",5],["flat",3]],w:0.6,box:true},
    {kind:"jump",name:"Lower small",size:"S",s:400,x:-5.5,table:9,land:34,width:5,h:1.5,angle:17},
    {kind:"jump",name:"Lower medium",size:"M",s:400,x:5.5,table:12,land:38,width:6,h:2.6,angle:23}
  ]},
  // a flowing line: banked turns, rollers and small to medium jumps
  copppeacepark:{features:[
    {kind:"banks",name:"Snake run",s:34,x:0,h:1.1,long:30,count:3,width:16,swing:3},
    {kind:"jump",name:"Side hit left",size:"S",s:160,x:12,table:9,land:32,width:6,h:1.2,angle:15},
    {kind:"jump",name:"Side hit right",size:"M",s:160,x:-9,table:12,land:38,width:7,h:2.6,angle:23},
    {kind:"roller",name:"Pump rollers",s:232,x:0,h:0.8,long:17,count:2,width:20,soft:3},
    {kind:"jump",name:"Middle medium",size:"M",s:300,x:7,table:11,land:38,width:6,h:2.6,angle:21},
    {kind:"jump",name:"Middle small",size:"S",s:300,x:-7,table:8,land:32,width:5,h:1.5,angle:17},
    {kind:"rail",name:"Peace tube",s:392,x:-7,colour:"#51657f",parts:[["down",12]],w:0.4,tube:true},
    {kind:"rail",name:"Butter box",s:392,x:7,colour:"#23a36b",parts:[["down",9]],w:1.8,box:true,h:0.35},
    {kind:"jump",name:"Meadow medium",size:"M",s:446,x:-9,table:11,land:38,width:7,h:2.2,angle:17},
    {kind:"jump",name:"Meadow small",size:"S",s:446,x:9,table:7,land:32,width:6,h:1.2,angle:11},
    {kind:"roller",name:"Low rollers",s:540,x:0,h:0.7,long:17,count:2,width:22,soft:3},
    {kind:"jump",name:"Last hit",size:"S",s:606,x:0,table:7,land:32,width:8,h:1.5,angle:17}
  ]},
  // rails and boxes only, for every level
  copploverlylane:{features:[
    {kind:"rail",name:"Gate box",s:22,x:0,colour:"#1b7fd1",parts:[["down",8]],w:1.1,box:true,h:0.35},
    {kind:"rail",name:"Low rail",s:22,x:6.5,colour:"#e8452b",parts:[["down",8]],h:0.35},
    {kind:"rail",name:"Low tube",s:22,x:-6.5,colour:"#51657f",parts:[["down",8]],w:0.4,tube:true,h:0.35},
    {kind:"rail",name:"Rainbow box",s:54,x:0,colour:"#8e44ad",path:[[0,0.45],[0.8,0.635],[1.6,0.803],[2.4,0.935],[3.2,1.021],[4,1.05],[4.8,1.021],[5.6,0.935],[6.4,0.803],[7.2,0.635],[8,0.45]],w:0.5,box:true},
    {kind:"rail",name:"Down-flat-down",s:54,x:6.5,colour:"#d53b7a",parts:[["down",4],["flat",3],["down",4]]},
    {kind:"rail",name:"Flat box",s:54,x:-6.5,colour:"#f2b21d",parts:[["down",8]],w:0.6,box:true},
    {kind:"rail",name:"Yard tube",s:86,x:0,colour:"#51657f",parts:[["down",12]],w:0.4,tube:true},
    {kind:"rail",name:"Down-flat box",s:86,x:6.5,colour:"#1b7fd1",parts:[["down",5],["flat",3]],w:0.6,box:true},
    {kind:"rail",name:"Down rail",s:86,x:-6.5,colour:"#e8452b",parts:[["down",10]]},
    {kind:"rail",name:"Butter box",s:118,x:0,colour:"#23a36b",parts:[["down",8]],w:1.8,box:true,h:0.35},
    {kind:"rail",name:"Close-out rail",s:118,x:6.5,colour:"#d53b7a",parts:[["down",7,-3]],h:0.4},
    {kind:"rail",name:"Last kink",s:118,x:-6.5,colour:"#8e44ad",parts:[["down",4],["flat",3],["down",4]]}
  ]}
};
