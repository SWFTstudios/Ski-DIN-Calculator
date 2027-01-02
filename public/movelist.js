/* Every move in the motion library, and how each one is performed.
   Nothing here is a recording. Each move is a small piece of hill and a script for the two thumbs, and the same code that runs the game
   (freeride.js) rides it. Change how the game moves and every clip in the library changes with it.

   TO ADD A MOVE, add one line to MOVES at the bottom with one of these:
     snow(...)   riding, turning, pressing, stopping     hit(...)   off a jump: takeoffs, spins, flips, grabs
     steel(...)  onto a rail or box and off it           boots(...) on foot, with or without the gear
     fell(...)   going down                              ground(...) anything else: bring your own hill, start and script
   A move has an `id` for its link (library.html#id), a `name`, a `group` from GROUPS, a `sport` ('ski' or 'board') and a `note` that says what
   to look for. `says` is what the game must call it: test/library.test.mjs rides every move and fails if the game says something else. */
import {IDLES} from './handling.js';
import {HABITS} from './habits.js';
import {MOODS} from './feelings.js';
import {ACTS,FIRST,STEPS,gestOf,secsOf} from './gestures.js';
import {CHEER,DANCE,DANCES,FIVE,WAVE} from './lounge.js';
import {HOLDING,gapFor} from './meet.js';
import {spawn,advance,pop,loadPad,release,haul,bindings,sit,crawl,hop} from './freeride.js';
import {fall} from './moves.js';
import {track} from './replay.js';
import {plainSlope,makeCourse,KNUCKLES} from './course.js';
import {RISE,TREAD} from './city.js';
import {grabIds,grabInfo,dial} from './rider.js';

export const GROUPS=[['snow','Powder, ice and crud'],['rails','Rails and boxes'],['street','Street and rail jams'],['takeoffs','Takeoffs'],['knuckle','Knuckle hucks'],['air','Spins and flips'],['grabs','Grabs'],['landings','Landings and falls'],['turns','Turns, stops and presses'],['foot','On foot'],['riding','Small things while riding'],['waiting','Waiting on skis or a board'],['standing','Standing around'],['walks','Ways to walk'],['about','Getting about and standing around'],['carry','Carrying gear'],
  ['faces','Faces and moods'],['hello','Waving and greeting'],['talk','Talking'],['shy','A crush'],['moods','Moods in the whole body'],['dance','Dancing'],['together','Two people']];
const STEP=1/120, pi=Math.PI, rad=pi/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* ---------- hills ---------- */
const kept=new Map(), keep=(k,make)=>{if(!kept.has(k))kept.set(k,make());return kept.get(k);};
const slope=(deg,soft=0)=>keep(`s${deg},${soft}`,()=>soft?{...plainSlope(deg),snow:()=>soft}:plainSlope(deg));
const BIG={kind:'jump',name:'Big jump',s:120,x:0,h:3.2,angle:28,table:14,land:34,width:7,step:14}, MID={kind:'jump',name:'Jump',s:120,x:0,h:2,angle:25,table:8,land:26,width:6,step:9};
const jumpHill=size=>keep('j'+size,()=>plainSlope(12,[{...(size==='big'?BIG:MID)}]));
const RAILS={
  rail:{path:[[0,.5],[14,.5]],colour:'#e2492f'},
  long:{path:[[0,.5],[22,.5]],colour:'#e2492f'},
  pair:{path:[[0,.5],[22,.5]],colour:'#e2492f',beside:[-.55,.55]},
  box:{path:[[0,.42],[12,.42]],w:.6,box:true,colour:'#2f6fd0'},
  barrel:{path:[[0,.6],[14,.6]],w:.4,tube:true,colour:'#51657f'},
  ledge:{path:[[0,.42],[14,.42]],w:.8,box:true,solid:true,ledge:true,colour:'#8d99a8'},
  log:{path:[[0,.5],[14,.5]],w:.42,tube:true,log:true,jib:true,colour:'#6f4a30'},
  kink:{parts:[['down',5],['flat',5],['down',5]],colour:'#e9a21c'}
};
/* One hill with every kind of snow, one after the other: groomed, ice, cut-up snow, deep powder and groomed again. */
const SNOWS=[[82,'ice'],[108,'crud'],[132,'deep'],[172,'groomed']];
const everySnow=()=>keep('every',()=>({...plainSlope(13),ice:s=>s>SNOWS[0][0]&&s<SNOWS[1][0]?1:0,snow:s=>s<SNOWS[1][0]||s>SNOWS[3][0]?0:s<SNOWS[2][0]?.48:1}));
const iceHill=()=>keep('ice',()=>({...plainSlope(13),ice:()=>1}));
const railHill=kind=>keep('r'+kind,()=>plainSlope(9,(RAILS[kind].beside||[0]).map(x=>({kind:'rail',name:'Rail',s:100,x,...RAILS[kind]}))));

// Something to get over on foot: a handrail along the hill, or a wall wide enough to stand on. You come at it from the side.
const barHill=(h,w)=>keep(`b${h},${w}`,()=>plainSlope(0,[{kind:'rail',name:w>1?'Wall':'Handrail',s:59.4,x:0,w,h,bare:true,street:true,colour:w>1?'#7d868f':'#e2492f',parts:[['down',9]],...(w>1?{box:true,solid:true,ledge:true}:{})}]));
// A flight of twelve steps, the size of the ones in the city, with level ground above and below.
const STAIRS={s:62,n:12};
// Two walls with a gap you only fit through sideways, and a bar at head height.
const gapHill=()=>keep('gap',()=>plainSlope(0,[-.92,.92].map((x,i)=>({kind:'rail',name:'Wall',s:63.4,x,w:1.1,h:1.25,bare:true,street:true,colour:'#7d868f',parts:[['flat',1.2]],box:true,solid:true,ledge:true}))));
const lowHill=h=>keep('low'+h,()=>plainSlope(0,[{kind:'rail',name:'Bar',s:59.4,x:0,w:.07,h,bare:true,street:true,colour:'#e2492f',parts:[['down',9]]}]));
const stairHill=()=>keep('stairs',()=>{
  const c=plainSlope(0), end=STAIRS.s+STAIRS.n*TREAD, y=c.height(STAIRS.s,0), fall=RISE/TREAD, on=s=>s>STAIRS.s&&s<end;
  return {...c,height:s=>y-fall*clamp(s-STAIRS.s,0,end-STAIRS.s),pitch:s=>on(s)?-fall:0,room:(s,x)=>x,city:{sunk:s=>on(s)?.2*Math.min(1,(s-STAIRS.s)/.25,(end-s)/.25):0,flights:[{...STAIRS,y}],stairsFrom:-1e9,tread:TREAD,rise:RISE}};
});
// Backcountry: a jump that lands in untouched snow, and a steep strip between two low rocks, a body and a half wide in the middle.
const softLanding=()=>keep('soft',()=>({...plainSlope(12,[{...MID}]),snow:s=>clamp((s-124)/3,0,1)}));
const chute=()=>keep('chute',()=>makeCourse({grade:[[-60,36],[400,36]],length:400,width:[[0,40],[400,40]],powder:[[-60,400,-20,20,.8]],
  walls:[{from:58,to:92,high:1.3,line:[[58,3.4,-3.4],[66,1.7,-1.7],[74,.85,-.85],[79,.85,-.85],[86,1.8,-1.8],[92,3.4,-3.4]]}]}));

// Four long, low waves in a row, to pump.
const rollers=()=>keep('rollers',()=>plainSlope(3,[{kind:'roller',name:'Rollers',s:60,x:0,h:.75,long:15,count:4,width:15,soft:3}]));
const knuckleHill=()=>keep('knuckle',()=>plainSlope(3.5,[{kind:'knuckle',name:'Knuckle',s:120,x:0,size:'M',...KNUCKLES.M,width:20}]));

// One big mound of snow on an even hill, to ride up and over: the one in Ruka Park.
const mound=()=>keep('mound',()=>plainSlope(9,[{kind:'mound',name:'Mound',s:100,x:0,h:4.3,r:7.6,full:1.25}]));

/* ---------- riding a script ---------- */
// The same start every time, so a move is the same each time you see it.
function dice(seed){let a=seed|0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
function begin(c,board,o){
  const p=Object.assign(spawn(c,o.s??60,o.x??0),{own:true,going:true,level:'intermediate',board,poles:!board},o);
  p.grade=c.pitch(p.s);p.y=c.height(p.s,p.x);if(!p.foot)p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;
}
/* Rides a move and keeps every moment of it. Gives {course, tape, length, said, falls, p}: `tape` plays back through replay.js makePlayer, and
   `said` is everything the game called out on the way. */
export function rideMove(m){
  const chance=Math.random;Math.random=dice(m.seed||7);
  try{
    const c=m.hill(), p=begin(c,m.sport==='board',m.start?.()||{}), mem={}, said=[], reel=track(1/60);
    let t=0, on=null, off=null, msg='';
    for(let i=0;t<(m.most||16);i++){
      m.act?.(p,c,t,mem);
      advance(p,c,STEP,p.board,!p.board&&m.poles!==false);
      t+=STEP;
      if(p.msg&&p.msg!==msg)said.push(msg=p.msg);
      if(on===null&&(!m.from||m.from(p,t,mem,c)))on=t;
      if(on!==null){if(i%2)reel.add(t-on,p,c);if(off===null&&m.to(p,t-on,mem,c))off=t;if(off!==null&&t>=off+(m.tail||0))break;}
    }
    if(on===null)throw Error(m.id+' never gets going');
    const tape=reel.done();return {course:c,tape,length:tape.time.at(-1),said,falls:p.stats.falls,p};
  }finally{Math.random=chance;}
}

/* ---------- kinds of move ---------- */
const word=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const make=(group,sport,name,note,rest)=>({id:(sport==='board'?'b-':'')+word(rest.key||name),name,group,sport,note,...rest});
const ground=make;
// On the snow for `secs` seconds. `act(p, t)` moves the stick: p.move is sideways (+ is the rider's left), p.gas is forward and back.
const snow=(sport,name,note,{deg=9,soft=0,v=10,secs=4,lead=1,act,start,...more})=>make('turns',sport,name,note,{hill:()=>slope(deg,soft),start:()=>({v,soft,...start}),
  act:(p,c,t,mem)=>act?.(p,t-lead,c,mem),from:(p,t)=>t>lead,to:(p,t)=>t>=secs,...more});
/* Up one wall of a halfpipe. `v` is the speed at the bottom of it. Held all the way over the lip, a hold puts the hand down there. */
const pipeHill=()=>keep('pipe',()=>plainSlope(18,[{kind:'pipe',name:'Superpipe',s:20,x:0,long:200}]));
const wallUp=(sport,name,note,{v=12.6,hold=true,...more})=>make('air',sport,name,note,{hill:pipeHill,start:()=>({s:80,x:-4,v,turn:1.2,yaw:1.2}),
  act(p,c,t,mem){p.move=p.surface==='air'?0:mem.up?-.2:1;p.gas=0;if(p.surface==='air')mem.up=true;if(hold&&p.pipe&&!mem.up&&p.toLip!=null&&p.toLip<.5&&!p.held)loadPad(p,0,0,c);if(mem.up&&p.held&&p.plantT>.3)release(p,c);if(mem.up&&p.surface==='snow')mem.landed??=t;},
  from:p=>p.surface==='air'||p.toLip!=null&&p.toLip<.9,to:(p,t,mem)=>mem.landed!==undefined,tail:.7,...more});
/* Over a knuckle. `press` loads the nose (1) or tail (-1) on the way up and `turn` pushes it round, `drag` puts a hand down once in the air, and
   `keep` holds the stick that way to leave the end trailing on the snow. `stop` is how long before touching down the stick lets go.
   `over` is where the stick is pushed as you pop, to go over the end you pressed, and `push` how long it stays there in the air. */
const huck=(sport,name,note,{v=12.4,press=0,turn=0,round=.45,drag=false,hand=[0,0],keep=0,stop=.3,over=null,push=.2,...more})=>make('knuckle',sport,name,note,{hill:knuckleHill,start:()=>({s:134-v*1.6,v}),
  act(p,c,t,mem){
    p.move=p.gas=0;
    if(p.surface==='snow'&&!mem.flew){const left=p.lipIn??9;
      if(left<(press?1:.6)&&!mem.let&&!p.held&&!p.windup){loadPad(p,0,0,c);mem.low=t;}
      if(press&&mem.low!==undefined&&!mem.let){p.gas=left>round||!turn?press*.7:press*.3;if(turn&&left<=round)p.move=turn;}
      else if(turn&&!press&&left<.6)p.move=turn;
      if(over&&left<.18)[p.move,p.gas]=over;
      if(p.held&&left<.1){release(p,c);mem.let=true;}
    }else if(p.surface==='air'){mem.flew=true;if(over){if(p.airTime<push)[p.move,p.gas]=over;}else if(turn&&p.left>stop)p.move=turn;if(keep&&p.left>.2)p.gas=keep;
      if(drag&&p.airTime>.13&&!mem.hand){mem.hand=true;loadPad(p,0,0,c);}if(mem.hand&&p.left>.34&&(hand[0]||hand[1])){p.move=hand[0];p.gas=hand[1];}if(mem.hand&&p.held&&p.left<.36)release(p,c);}
    else mem.landed??=t;
  },
  from:p=>p.surface==='air'||p.lipIn!==null&&p.lipIn<1,to:(p,t,mem)=>mem.landed!==undefined,tail:.9,...more});
/* Off a jump. `wind(p, left)` has the stick on the way up, `left` seconds before the lip. `turn` is how many degrees to spin, + to the left,
   and `air(p, t)` has the stick in the air. `grab` is a place on the grab dial, and `second` its double tap. */
const hit=(group,sport,name,note,{size='big',v=size==='mid'?12:15,lead=.9,tail=.9,wind,turn=0,air,grab,second,far=.7,load=.5,pops=true,start,...more})=>make(group,sport,name,note,{hill:()=>jumpHill(size),
  start:()=>({s:120-Math.max(24,v*(lead+1.2)),v,...start}),
  act(p,c,t,mem){
    if(p.surface==='snow'&&!mem.flew){
      p.move=p.gas=0;const left=p.lipIn??9;wind?.(p,left,mem,c);
      if(pops&&left<load&&!p.held&&!p.windup&&!mem.let){loadPad(p,0,0,c);}
      if(p.popNow&&p.held){release(p,c);mem.let=true;}
    }else if(p.surface==='air'){
      mem.flew=true;p.move=p.gas=0;
      if(turn){const done=Math.abs(p.yaw-p.startYaw), need=Math.abs(turn)*rad;if(done+Math.abs(p.spin)*.16<need-.45)p.move=Math.sign(turn)*(p.airTime<.12?clamp(need/8,.35,1):clamp((need-done)/Math.max(.3,p.left-.45)/8.5,.12,1));} // only as fast as the flight asks for, so it comes round as the snow does
      air?.(p,p.airTime,mem);
      if(grab!==undefined){const on=p.airTime>.22&&p.left>(more.hold??(size==='big'?.56:.42))&&!mem.off;if(!on&&p.held)mem.off=true;if(on)loadPad(p,far*Math.sin(grab*pi/4),far*Math.cos(grab*pi/4),c,!!second);else if(p.held)release(p,c);}
    }else{p.move=p.gas=0;if(p.held)release(p,c);mem.landed??=t;}
  },
  from:p=>p.surface==='air'||p.lipIn!==null&&p.lipIn<lead,to:(p,t,mem)=>mem.landed!==undefined,tail,...more});
/* Onto a rail. `side` comes at it from beside, in metres (+ is from the left). `on`, `swap` and `out` have the stick while you are in the air on
   the way onto it, for a hop along it, and coming off the end. `slide(p, t, c, mem, end)` rides it once you are on: leave it out and the rider just balances. */
// Turns this many degrees in the air on the way to steel or off it, only as fast as the flight asks for.
const toward=turn=>p=>clamp((turn*rad-(p.yaw-p.startYaw))*2.6-p.spin*.2,-1,1);
const balance=p=>clamp(-p.tip*1.4-p.tipV*.46,-1,1);
const steel=(sport,name,note,{kind='rail',v=8.5,side=0,on=0,swaps=[],out,slide,ready=.3,hold=.25,tail=.8,start,...more})=>make('rails',sport,name,note,{hill:()=>railHill(kind),
  start:()=>({s:84,x:sport==='board'&&side?Math.sign(side)*2.25:side,v,...start}),
  act(p,c,t,mem){
    const f=c.rails[0], end=(f.s+f.off-p.s)/Math.max(1,p.v);p.move=p.gas=0;
    if(sport==='board'&&p.surface==='snow'&&!mem.pops&&p.s<f.s+f.on){
      // A snowboarder rides in at an angle on an edge, gets low about three quarters of a second out, and pops.
      const left=(f.s+f.on-p.s)/Math.max(1,p.v), go=side?.52:.5;mem.up=1;p.onWay=typeof on==='function'?0:Math.sign(on);
      const to=side?left<1.7?-Math.atan2(p.x-side*.3,Math.max(3,f.s+f.on-p.s)):0:((kind==='pair'?0:f.x)-p.x)*.15;
      p.move=clamp((to-p.turn-p.rate*.15)*5,-1,1)*(left<go+.2?.4:1);
      if(left<go+.42&&!p.held&&!mem.low){loadPad(p,0,0,c);mem.low=1;}
      if(left<go&&p.nextRail){release(p,c);if(p.surface==='snow')pop(p,c);mem.pops=1;p.move=0;}
    }else if(p.surface==='snow'){
      if(p.s<f.s+f.on){mem.up=1;p.move=side?0:clamp((((kind==='pair'?0:f.x)-p.x)*.15-p.turn-p.rate*.15)*5,-1,1);if(!mem.pops&&(p.nextRail===f||kind==='pair'&&p.nextRail)&&p.s>f.s+f.on-p.v*ready){pop(p,c);mem.pops=1;}}
      else mem.landed??=t;
    }else if(p.rail){
      if(mem.air){mem.air=false;mem.sat=t;mem.hops=(mem.hops??-1)+1;}mem.sat??=t;
      const sat=t-mem.sat;p.move=balance(p);slide?.(p,sat,c,mem,end);
      if(mem.hops<swaps.length&&sat>hold){p.move=swaps[mem.hops](Object.create(p,{startYaw:{value:p.yaw}}));pop(p,c);} // the stick goes over with the pop: a last nudge for balance could turn you the other way
      else if(out&&end<.3&&!mem.out){mem.out=true;p.move=typeof out==='function'?out(p):out;pop(p,c);}
    }else{mem.air=true;const n=mem.hops??-1;p.move=mem.out?(typeof out==='function'?out(p):out):n<0?(typeof on==='function'?on(p):on):swaps[n]?swaps[n](p):0;}
  },
  from:(p,t,mem,c)=>p.s>100+c.rails[0].on-p.v*(sport==='board'?1.35:.75),to:(p,t,mem)=>mem.landed!==undefined,tail,...more});
const offBox=()=>steel(BOARD,'Off a box onto the tail','Half a turn off the end, one arm up over the head, and the tail touches first. The nose stays high, then comes down slowly.',{key:'box-off-tail',kind:'box',v:10,out:.62,tail:2});
// Off a small kicker and across a gap onto the rail: room to turn more than a quarter, or to grab, before the steel. `spin` is in degrees, + to the left.
const gapRail=()=>keep('ontogap',()=>plainSlope(9,[{kind:'jump',name:'Kicker',size:'S',s:94,x:0,h:1.1,angle:25,table:.1,land:1,deck:0,width:3,kick:0},{kind:'rail',name:'Rail',s:106.5,x:0,colour:'#e2492f',path:[[0,.8],[20,.8]],bare:true,gap:true}]));
const onto=(sport,name,note,{spin=0,grab,swap,...more})=>make('rails',sport,name,note,{hill:gapRail,start:()=>({s:78,v:10.5}),
  act(p,c,t,mem){
    const f=c.rails[0], end=(f.s+f.off-p.s)/Math.max(1,p.v);p.move=p.gas=0;
    if(p.rail){mem.sat??=t;p.level='intermediate';p.move=balance(p);if(swap&&!mem.swap&&t-mem.sat>.18&&end>.5){p.move=mem.swap=swap(p);pop(p,c);}else if(end<.3&&!mem.out){mem.out=true;pop(p,c);}return;}
    if(p.surface==='air'){
      mem.flew=true;if(mem.sat){if(mem.swap&&!mem.out)p.move=mem.swap;return;}p.level='advanced';p.move=clamp((spin*rad-(p.yaw-p.startYaw))*2.6-p.spin*.2,-1,1);
      if(grab!==undefined){if(p.airTime>.12&&p.left>.45&&!mem.let)loadPad(p,.7*Math.sin(grab*pi/4),.7*Math.cos(grab*pi/4),c,false);else if(p.held){release(p,c);mem.let=true;}}
      return;
    }
    if(mem.sat){mem.landed??=t;return;}
    p.level='advanced';if(p.lipIn!==null&&p.lipIn<.5&&!mem.held&&!mem.flew){loadPad(p,0,0,c);mem.held=true;}if(mem.held&&p.popNow){release(p,c);mem.held=false;}
  },
  from:p=>p.surface==='air'||p.lipIn!==null&&p.lipIn<1.1,to:(p,t,mem)=>mem.landed!==undefined,tail:1.1,...more});
const boots=(group,sport,name,note,{deg=4,soft=0,secs=3,lead=1,act,start,...more})=>make(group,sport,name,note,{hill:()=>slope(deg,soft),
  start:()=>({foot:true,surface:'foot',v:0,kit:group==='about'?{s:30,x:9,turn:0,heading:0}:{s:60,x:0,turn:0,heading:0},...start}),act:(p,c,t,mem)=>act?.(p,t-lead,c,mem),from:(p,t)=>t>lead,to:(p,t)=>t>=secs,...more});
/* Street jams. Several things to ride in a row or side by side. `each(p, t, n, c, mem)` has the stick on the n-th of them (0 first), `t` seconds in,
   and gives true to pop. `fly(p, t, n)` has it in the air after the n-th, and -1 is the way onto the first. */
const bars=(...list)=>keep('u'+list.join('|'),()=>plainSlope(8,list.map(([s,x,len,h=.4],i)=>({kind:'rail',name:'Rail '+(i+1),s:100+s,x,w:.08,h,bare:true,street:true,colour:['#e2492f','#2f6fd0','#e9a21c'][i%3],parts:[['down',len]]}))));
const ledgeHill=()=>keep('ledge',()=>plainSlope(6,[{kind:'rail',name:'Ledge',s:100,x:0,w:.6,h:.4,bare:true,street:true,box:true,solid:true,ledge:true,colour:'#7d868f',parts:[['down',11]]}]));
const street=(sport,name,note,{hill,v=7,on=1,each,fly,last=1,tail=.9,start,...more})=>make('street',sport,name,note,{hill,start:()=>({s:100-v*1.6,v,...start}),
  act(p,c,t,mem){
    p.move=p.gas=0;const n=mem.n??-1;
    if(p.rail){if(p.rail!==mem.at||mem.flew){mem.n=n+(p.rail!==mem.at);mem.at=p.rail;mem.sat=t;mem.flew=false;mem.done=false;}
      p.move=balance(p);if(each?.(p,t-mem.sat,mem.n,c,mem)&&!mem.done){mem.done=true;pop(p,c);}}
    else if(p.surface==='air'){mem.flew=true;p.move=n<0?on:fly?.(p,p.airTime,n)||0;}
    else{const f=c.rails.find(f=>f.s>p.s);if(f&&p.nextRail===f&&p.s>f.s-p.v*.33)pop(p,c);if(n+1>=last)mem.landed??=t;}
  },from:p=>p.s>100-p.v*.7,to:(p,t,mem)=>mem.landed!==undefined,tail,...more});
const leaning=way=>p=>{p.move=clamp((.36*way-p.tip)*2.6-p.tipV*.6,-1,1);}; // a little to one side, so that ski carries you
// Standing on the foot on that side first, so you see the change of feet, then across. And from both skis, once they are on.
const stepping=side=>(p,t,n)=>{if(!n&&t<.2)p.move=side;else leaning(side)(p);if(n===0&&t>.6)p.move=side;if(n===0&&t>.6)p.low=true;return n===0&&t>.84;};
const level=side=>(p,t,n)=>{if(n===0&&t>.95)p.move=side;return n===0&&t>1.02&&p.sideTime>.13;};
const across=side=>(p,t,n)=>{if(n===0&&t>.5)p.move=side;return n===0&&t>.65&&p.sideTime>.13;}; // held over to that side, then a pop
// On the stairs, down or up. At a handrail or a wall, `away` metres from it.
const SIDE=pi/2, stairs=(group,sport,name,note,up,{start,...more})=>boots(group,sport,name,note,{hill:stairHill,view:up?2.2:.95,lead:.9,start:{s:up?STAIRS.s+STAIRS.n*TREAD+(more.fast?4:2):STAIRS.s-(more.fast?4:2),...(up?{turn:pi,yaw:pi,view:pi}:{}),...start},act:p=>{p.gas=1;p.run=!!more.fast;},...more});
const over=(group,sport,name,note,{h=.9,w=.07,away=2.2,fast,start,...more})=>boots(group,sport,name,note,{hill:()=>barHill(h,w),view:2.3,lead:.3,start:{s:64,x:-away-w/2,turn:SIDE,yaw:SIDE,view:SIDE,...start},act:p=>{p.gas=1;p.run=!!fast;},...more});
const once=(mem,k,go)=>{if(!mem[k]){mem[k]=true;go();}};
// Down in the snow. `hard` is how hard the ground was met, m/s, and `side` which way over. Lasts until the rider is up again.
const fell=(sport,name,note,{deg=10,v=10,hard=4,side=1,turn=0,yaw=turn,lead=.5,how,most=14,...more})=>make('landings',sport,name,note,{hill:()=>slope(deg),start:()=>({v,turn,yaw}),
  act(p,c,t,mem){if(t>lead+.5)once(mem,'fell',()=>{const s=Math.sin(p.turn),d=Math.cos(p.turn);p.joints=undefined;fall(p,Math.max(p.v,v),hard,side,c,how&&{vel:[p.v*s,1,p.v*d],turn:how});});},
  from:(p,t)=>t>.5,to:(p,t,mem)=>mem.fell&&!p.tumble&&t>lead+.3,tail:.4,most,...more});

/* ---------- the moves ---------- */
const SKI='ski', BOARD='board', both=f=>[SKI,BOARD].flatMap(f);
/* People: standing in boots, nothing in the way of the face. `who` is one of the six in library.js; the first three wear ski boots and the others snowboard boots. */
const person=(group,who,id,name,note,{start,...more})=>({...boots(group,who%6<3?SKI:BOARD,name,note,{deg:0,lead:.5,start:{base:0,sway:who*1.7,...start},...more}),id,who:who%6});
const gesture=g=>({secs:secsOf(g)+.35,act:(p,t)=>{const at=(t-.12)/secsOf(g);p.gest=at>0&&at<1?g:0;p.gestT=p.gest?at:0;}});
const dancing=(i,secs=4)=>({secs,start:{hang:DANCE,hangK:1,hangA:i},act:(p,t)=>{p.hangT=Math.max(0,t)*2;}}); // 120 beats a minute, and eight of them come round again
const TALL=[1.78,1.78,1.66,1.78,1.7,1.68]; // the six people in library.js, in metres
const duo=(id,name,note,one,two,{gap,who,wait=0,dance,side})=>{
  const num=g=>typeof g==='number'?g:gestOf(g), all=dance?4:Math.max(secsOf(num(one)),wait+secsOf(num(two)))+.35, part=(g,i)=>{const o=dance?dancing(g):gesture(num(g)), [a,b]=who.map(w=>TALL[w]), d=(i?1:-1)*(gap??(dance?HOLDING.gap*(a+b):gapFor(num(one),a,b)))/2;
    return person('together',who[i],id+(i?'+':''),name,note,{...o,secs:all,act:(p,t)=>o.act(p,t-(i?wait:0)),start:{...o.start,s:60+(side?0:d),x:side?d:0,kit:null,...(i&&!side?{turn:pi,yaw:pi,view:pi}:{})}});};
  return {...part(one,0),view:side?.35:pi/2,mate:part(two,1)};
};
// Soft or icy snow, one kind at a time. `inSnow` puts a move in that section.
const inSnow=(sport,name,note,o)=>snow(sport,name,note,{group:'snow',...o});
const weave=(wide,every)=>(p,t)=>{p.move=wide*Math.sin(t*2*pi/every);p.gas=0;};
const aim=(p,a,k=1)=>{p.move=k*Math.sin(a*rad);p.gas=k*Math.cos(a*rad);};
// Rolls the stick round the edge from one side to another just before the lip. This is what picks a cork, a misty or a flatspin.
const rollStick=(from,to)=>({wind:(p,left)=>{if(left<.45)aim(p,from+(to-from)*clamp((.2-left)/.16,0,1));},air:(p,t)=>{if(p.left>.5&&t<.6)aim(p,to);}});
// One flip on a big jump takes the whole jump: the longer the flight, the softer the stick, and then you stretch out and wait for the snow.
const turning=(p,way)=>Math.abs(p.pitch)<2&&p.flipTo==null?way*clamp(p.airTime+p.left<1.8?.7/(p.airTime+p.left-.35):1/(p.airTime+p.left-.5),.42,1):0;
const flip=way=>({wind:(p,left)=>{if(left<.45)p.gas=way;},air:p=>{p.gas=turning(p,way);}});
// A straight flip with the board turned across: the grab thumb held in the middle on the way over, and the stick a little to one `side` for back first.
const squared=(way,side=0)=>({wind:(p,left)=>{if(left<.45)p.gas=way;},air(p,t,mem){const c=jumpHill('big');p.gas=turning(p,way);
  if(t>.05&&p.left>.4){p.move=t>.1?side*.4:0;loadPad(p,0,0,c);}else if(p.held)release(p,c);}});
const held=(s,id)=>{const {ring}=dial(s==='board'), at=ring.findIndex(r=>r.includes(id));return {name:grabInfo(s==='board',id).name,how:{grab:at,second:ring[at][0]!==id}};};
const tap=way=>p=>Math.abs(p.yaw-p.startYaw)<2.2?way:0;

/* Real riders doing each grab: a video, where in it the grab comes, and who made it. The poses in rider.js were checked against these. */
const ALL=['rYpWluhUHMs','All Ski Grabs, by Pete'], TEN=['CA5bURVJ5zk','10 Snowboard Grabs, by SnowboardProCamp'], OLD=['IV4RNV8JbWw','Nelson Carmichael explains old-school tricks, by J skis'];
const REAL={
  'grab-eagle':[ALL,187],'grab-daffy':[OLD,31],'grab-scratch':[['N2Qy0nVQ2o0','Old school ski trick Backscratcher, on YouTube'],0],'grab-seaman':[['yw_Uoa4ksO8','How To Screamin’ & Grab Variations, by Ski Addiction'],12],'grab-genie':[['yw_Uoa4ksO8','How To Screamin’ & Grab Variations, by Ski Addiction'],98],
  'grab-safety':[ALL,13],'grab-liukang':[ALL,57],'grab-mute':[ALL,21],'grab-octo':[['0zoWPZ3fBlM','How To Tony & Octo, by Ski Addiction'],88],'grab-japan':[ALL,18],'grab-critical':[ALL,37],'grab-nose':[ALL,28],'grab-truck':[ALL,207],
  'grab-tail':[ALL,97],'grab-dubtail':[ALL,236],'grab-blunt':[ALL,110],'grab-dubblunt':[ALL,241],'grab-cuban':[ALL,125],'grab-stale':[ALL,121],
  'b-grab-shifty':[['6yVkW1v6ewg','How To Shifty On A Snowboard, by Snowboard Addiction'],5],'b-grab-nose':[TEN,76],'b-grab-rocket':[TEN,92],'b-grab-crail':[['rB9lOfv0oPQ','How to Grab Backside Crail, by Snowboarder Magazine'],7],'b-grab-indy':[TEN,32],
  'b-grab-truck':[['3HneYxmwD4Y','Truck driver in slow motion, by RippersUK'],48],'b-grab-stale':[TEN,134],'b-grab-tail':[TEN,20],'b-grab-method':[TEN,121],'b-grab-melon':[TEN,106],'b-grab-mute':[TEN,45]
};
export const realOf=id=>{const r=REAL[id.replace('-tweaked','')];return r?{url:`https://www.youtube.com/watch?v=${r[0][0]}&t=${r[1]}s`,by:r[0][1]}:null;};

export const MOVES=[
  // Deep powder: deep-snow turns, a straight line over the pillows, and big slow turns. Then ice, cut-up snow, and every kind on one hill.
  inSnow(SKI,'Deep powder','Boots close and both skis loaded the same. Press down through the turn, then let the snow push you up and over the top of it.',{key:'powder',v:13,deg:18,soft:1,secs:5,lead:1.6,act:weave(.5,2.5)}),
  inSnow(SKI,'Floating over pillows','Straight down. Hips a touch back, tips up, hands in front, and the soft bumps lift you and let you down.',{key:'powder-float',v:12,deg:15,soft:1,secs:4.5}),
  inSnow(SKI,'Big slow powder turns','Long round turns. Sink into each one and rise out of it, with the arms opening at the top.',{key:'powder-wide',v:14,deg:20,soft:1,secs:7,lead:1.6,act:weave(.62,4.2)}),
  inSnow(SKI,'Turns on ice','Feet apart, low, hands up, chest over the outside ski. The edge chatters because it cannot bite.',{key:'ice',v:12,hill:iceHill,secs:5,lead:1.6,act:weave(.5,2.5)}),
  inSnow(SKI,'Turns in crud','Cut-up snow. Each leg folds and stretches over its own lump, and the chest stays where it is.',{key:'crud',v:12,deg:13,soft:.45,secs:5,lead:1.6,act:weave(.45,2.5)}),
  inSnow(SKI,'Groomer, ice, crud, powder','The same turns through all of it. Watch the feet spread on the ice, the knees work in the crud, and the body come up in the powder.',{key:'every-snow',v:11.5,hill:everySnow,secs:9,lead:.4,act:weave(.4,2.4)}),
  inSnow(BOARD,'Deep powder','More weight on the back foot and the nose up. Lean, sink in, and let the snow lift you into the next turn, like surfing.',{key:'powder',v:13,deg:18,soft:1,secs:5,lead:1.6,act:weave(.5,2.5)}),
  inSnow(BOARD,'Floating over pillows','Straight down. Hips over the back foot, nose clear of the snow, and the soft bumps lift you and let you down.',{key:'powder-float',v:12,deg:15,soft:1,secs:4.5}),
  inSnow(BOARD,'Big slow powder turns','Long round surf turns on a low edge, deep in the middle and light at the top.',{key:'powder-wide',v:14,deg:20,soft:1,secs:7,lead:1.6,act:weave(.62,4.2)}),
  inSnow(BOARD,'Turns on ice','Low over the edge with the arms out. The board chatters because the edge cannot bite.',{key:'ice',v:12,hill:iceHill,secs:5,lead:1.6,act:weave(.5,2.5)}),
  inSnow(BOARD,'Turns in crud','Cut-up snow. Soft knees take the lumps while the head stays level.',{key:'crud',v:12,deg:13,soft:.45,secs:5,lead:1.6,act:weave(.45,2.5)}),
  inSnow(BOARD,'Groomer, ice, crud, powder','The same turns through all of it. Low on the ice, busy knees in the crud, then back and floating in the powder.',{key:'every-snow',v:11.5,hill:everySnow,secs:9,lead:.4,act:weave(.4,2.4)}),
  huck(SKI,'Knuckle float','A small pop just before the edge, then nothing but quiet knees while the snow falls away.',{key:'knuckle-float',says:/Low and floaty/}),
  huck(SKI,'Nose drag','Off the noses, and the tips stay down to scrape the snow the whole way over.',{key:'nose-drag',press:1,keep:.8,says:/Nose drag/}),
  huck(SKI,'Nose butter 360','Carve in, roll onto the noses, tails swing round, and the arms close up after the first half turn.',{key:'knuckle-nose-butter',press:1,turn:1,stop:.62,says:/Nose butter 360/}),
  huck(SKI,'Tail butter 360','Sat back over the tails on the way up, then the same slow turn.',{key:'knuckle-tail-butter',press:-1,turn:-1,stop:.5,says:/Tail butter 360/}),
  huck(SKI,'Hand drag','Hips up, laid back almost flat, one hand on the snow behind the shoulder. The push stands you up again.',{key:'hand-drag',drag:true,says:/Hand drag/}),
  huck(SKI,'Two-hand drag','Stick back as you reach: thrown right back on both hands, chest to the sky.',{key:'two-hand-drag',drag:true,hand:[0,-.9],says:/Two-hand drag/}),
  huck(SKI,'Tips up','Stick back and out to one side as you reach: both tips stand up together, tails on the snow, one pole trailing and the other hand high.',{key:'tips-up',v:13,drag:true,hand:[.75,-.75],says:/Tips up/}),
  huck(SKI,'Front hand drag','Stick forward as you reach: folded over the tips, both hands down in front, tails coming up behind.',{key:'front-hand-drag',drag:true,hand:[0,.9],says:/Front hand drag/}),
  huck(SKI,'Hand drag 180','The hand on the inside goes down and you turn slowly round it.',{key:'hand-drag-180',v:13,drag:true,hand:[-.9,0],says:/180.*Hand drag/}),
  huck(SKI,'Nose butter to hand drag','Off the noses, round, and a hand down on the way.',{key:'nose-butter-hand-drag',v:13,press:1,turn:1,stop:.75,drag:true,hand:[.9,0],says:/Nose butter \d+°.*Hand drag/}),
  huck(SKI,'Nose butter 180 front flip','Tips driven into the snow, half a turn on the noses, then folded right over them with the hands down by the snow. Lands backwards.',{who:6,key:'nose-butter-front',v:15,press:1,turn:1,round:.62,over:[0,1],says:/Nose butter 180° · Switch Front flip/}),
  huck(SKI,'Nose butter 180 double front','The same, driven harder: rolled up small and round twice before the snow comes up.',{who:6,key:'nose-butter-double-front',v:16.5,press:1,turn:1,round:.62,over:[0,1],push:.5,says:/Nose butter 180° · Switch Double front flip/}),
  huck(SKI,'Nose butter front flip','No turn first. Straight over the tips.',{who:6,key:'nose-press-front',v:15,press:1,over:[0,1],says:/Nose butter · Front flip/}),
  huck(SKI,'Nose butter misty 540','Over the noses and out to the side, so the flip tips into a spin.',{who:6,key:'nose-butter-misty',v:15,press:1,turn:1,round:.62,over:[.71,.71],push:.28,says:/Nose butter 180° · Switch Left misty/}),
  huck(SKI,'Nose butter flatspin','Off the noses, then thrown back and away from them.',{who:6,key:'nose-butter-flat',v:15,press:1,turn:1,round:.62,over:[.71,-.71],push:.5,says:/Nose butter 180° · .*(flatspin|rodeo|cork)/}),
  huck(SKI,'Tail butter 180 backflip','Half a turn on the tails, then back over them.',{who:6,key:'tail-butter-back',v:15,press:-1,turn:1,round:.62,over:[0,-1],says:/Tail butter 180° · Switch Backflip/}),
  huck(SKI,'Tail butter rodeo 540','Back over the tails with the shoulder dropped to the inside.',{who:6,key:'tail-butter-rodeo',v:15,press:-1,turn:1,round:.62,over:[.71,-.71],push:.28,says:/Tail butter 180° · Switch Left rodeo/}),
  huck(BOARD,'Tripod','Off the toes with both hands down in front, the board floating over behind.',{key:'tripod',drag:true,says:/Tripod/}),
  huck(BOARD,'One-hand drag 180','One hand down off the toes, the other arm up and back, the board swinging round.',{key:'one-hand-drag',v:13,drag:true,hand:[.9,0],says:/One-hand drag/}),
  huck(BOARD,'Layback','Sat back off the heels and laid out over the snow on one hand, like a surfer.',{key:'layback',drag:true,hand:[0,-.9],says:/Layback/}),
  wallUp(BOARD,'Hand on the lip','Up the wall with just enough speed. The back hand goes flat on the lip, the arm goes straight and the board swings over your head. It turns round the palm and drops back in.',{key:'handplant',says:/Handplant/}),
  huck(BOARD,'Nose butter 360','Over the front foot, tail swinging round low over the edge.',{key:'knuckle-nose-butter',press:1,turn:1,stop:.62,says:/Nose butter 360/}),
  huck(BOARD,'Tamedog','Pressed over the nose, then a front flip straight over it.',{key:'tamedog',v:15,press:1,over:[0,1],says:/Tamedog/}),
  huck(BOARD,'Wildcat','Sat over the tail, then straight back over it like a cartwheel seen from the side.',{key:'wildcat',v:15,press:-1,over:[0,-1],says:/Wildcat/}),
  huck(BOARD,'Tail butter 180 double back','Half a turn on the tail, then round twice.',{key:'tail-butter-double',v:16.5,press:-1,turn:1,round:.62,over:[0,-1],push:.5,says:/Tail butter 180° · Switch Double backflip/}),
  huck(BOARD,'Tail drag','Over the back foot, the tail left trailing on the snow.',{key:'tail-drag',press:-1,keep:-.8,says:/Tail drag/}),
  /* rails */
  steel(SKI,'50-50 on a rail','One ski on the steel, the other one hanging beside it.',{key:'rail-straight',kind:'long',slide:leaning(1),says:/Straight|50-50/i}),
  steel(SKI,'Perfect 50-50','Dead level, so both skis are on: pressed together like a roof over the rail.',{key:'rail-perfect',kind:'long',says:/both skis on/i}),
  steel(SKI,'50-50 on a box','Both skis flat on top, boots almost touching.',{key:'box-straight',kind:'box',says:/Straight|50-50/i}),
  steel(SKI,'Railslide','A quarter turn onto the rail, feet either side of it, eyes on the end.',{key:'railslide',kind:'long',on:1,says:/90°|slide/i}),
  steel(SKI,'Sideways onto a tube','Popped high and set down on the heels: the tips flick up, the arms fly up, and then the feet settle wide.',{key:'tube-heels',kind:'barrel',v:9,on:1,says:/90°|slide/i}),
  steel(SKI,'270 out of a tube','Down on the heels, feet wide, then the feet come together and the shoulders take you three quarters of a turn off the end.',{key:'tube-270-out',kind:'barrel',v:9,on:1,out:p=>Math.sin(p.startYaw)>0?1:-1,says:/270|450/}),
  steel(SKI,'Pedaling','The front ski does it, heel down one way, tip down the other.',{key:'pedaling',kind:'long',on:1,start:{level:'beginner'},slide:(p,t)=>{p.move=clamp(balance(p)+.8*Math.sin(t*9),-1,1);}}),
  steel(SKI,'One ski','Leaning until only one ski is on the rail.',{key:'one-ski',kind:'long',start:{level:'beginner'},slide:(p,t)=>{const to=t<1.5?.55:0;p.move=clamp((to-p.tip)*2.2-p.tipV*.6-(t<1.5?.35:0),-1,1);},says:/One ski/}),
  steel(SKI,'Front swap','Sideways on the rail, then a hop half way round the way you are facing.',{key:'front-swap',kind:'long',on:1,swaps:[p=>Math.sin(p.startYaw)>0?-1:1],says:/Front swap/}),
  steel(SKI,'Blind swap','The same hop with your back leading, so you lose sight of the rail for a moment.',{key:'blind-swap',kind:'long',on:1,swaps:[p=>Math.sin(p.startYaw)>0?1:-1],says:/Blind swap/}),
  steel(SKI,'Across two rails','Sideways between two rails, tips on one and tails on the other.',{key:'two-rails',kind:'pair',on:1,says:/Across both/}),
  steel(SKI,'Swap across two rails','Lying across both, a hop half way round, and down on both again.',{key:'two-rails-swap',kind:'pair',on:1,hold:.7,swaps:[p=>Math.sin(p.startYaw)>0?-1:1],says:/Across both.*Front swap/}),
  steel(SKI,'Two swaps in a row','Front swap, settle, and swap again.',{key:'double-swap',kind:'long',on:1,hold:.3,swaps:[p=>Math.sin(p.startYaw)>0?-1:1,p=>Math.sin(p.startYaw)>0?-1:1],says:/swap.*swap/i}),
  steel(SKI,'K-Fed','Front swap, then 270 out the other way.',{key:'k-fed',kind:'long',on:1,slide:(p,t,c,mem,end)=>{if(mem.hops>0&&end<.6&&end>.3){p.low=true;p.move=p.swap?.dir>0?-.5:.5;}},swaps:[p=>Math.sin(p.startYaw)>0?-1:1],out:p=>p.swap?.dir>0?-1:1,says:/K-Fed/}),
  steel(SKI,'270 out','Sideways on the rail, then three quarters of a turn off the end.',{key:'270-out',kind:'long',on:1,out:p=>Math.sin(p.startYaw)>0?1:-1,says:/270|450/}),
  steel(SKI,'Pretzel 270 out','Sideways on the rail, then three quarters of a turn back against the way you came on.',{key:'pretzel-270',kind:'long',on:1,out:toward(-270),says:/Pretzel 270/}),
  steel(SKI,'One ski up, then a swap','The front ski kicked up high while the other one slides, and then a hop half way round.',{key:'one-ski-swap',kind:'long',on:1,hold:.62,slide:(p,t,c,mem)=>{if(!(mem.hops>0)&&t<.5)p.move=clamp((.55-p.tip)*2.2-p.tipV*.6,-1,1);},swaps:[p=>Math.sin(p.startYaw)>0?-1:1],start:{level:'beginner'},says:/swap/i}),
  steel(SKI,'360 off the end with a tail grab','Both skis straight down the rail, then all the way round off the end with a hand behind on the tail.',{key:'rail-360-tail',kind:'long',slide:p=>{p.level='advanced';},out:p=>{if(p.fromRail&&p.surface==='air'&&p.left>.24){const {grab,second}=held(SKI,'tail').how;loadPad(p,.7*Math.sin(grab*pi/4),.7*Math.cos(grab*pi/4),null,second);};return toward(360)(p);},says:/360/}),
  steel(SKI,'Nose press on a rail','Up over the tips until the tails lift.',{key:'rail-nose-press',kind:'long',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(SKI,'Tail press on a rail','Sat back until the tips lift.',{key:'rail-tail-press',kind:'long',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(SKI,'Nose press on a barrel','Up over the tips until the tails lift.',{key:'tube-nose-press',kind:'barrel',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(SKI,'Tail press on a barrel','Sat back until the tips lift.',{key:'tube-tail-press',kind:'barrel',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(SKI,'Nose press on a ledge','Up over the tips until the tails lift.',{key:'ledge-nose-press',kind:'ledge',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(SKI,'Tail press on a ledge','Sat back until the tips lift.',{key:'ledge-tail-press',kind:'ledge',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(SKI,'Sliding a polished rail','Smooth steel. Nothing shakes, so the body stays quiet.',{key:'slide-steel',on:1}),
  steel(SKI,'Sliding a concrete ledge','Rough. It rattles up the legs, the knees stay soft, and a chip tugs at your feet now and then.',{key:'slide-concrete',kind:'ledge',on:1}),
  steel(SKI,'Sliding tree bark','The roughest. Lower, arms out, and every knot holds you back for a moment.',{key:'slide-bark',kind:'log',on:1}),
  steel(SKI,'Nose press on a log','Up over the tips until the tails lift.',{key:'log-nose-press',kind:'log',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(SKI,'Tail press on a log','Sat back until the tips lift.',{key:'log-tail-press',kind:'log',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(SKI,'Nose press on a box','Weight on the tips, tails off the box.',{key:'rail-nose',kind:'box',slide:(p,t)=>{p.gas=t>.15?1:0;}}),
  steel(SKI,'Tail press on a box','Sitting back until the tips come up.',{key:'rail-tail',kind:'box',slide:(p,t)=>{p.gas=t>.15?-1:0;}}),
  steel(SKI,'Down-flat-down','The legs stretch over each kink to keep the skis on.',{key:'kinked',kind:'kink'}),
  /* street */
  street(SKI,'Rail to rail','Sideways on one, a hop across, and still sideways on the next. One foot reaches while the other is leaving.',{key:'transfer',last:2,hill:()=>bars([0,0,11],[3,2,13]),each:across(1),says:/Transfer/}),
  street(SKI,'Rail to rail from a 50-50','Hop onto the other foot, so the near one is free to reach, then step across onto it.',{key:'transfer-straight',last:2,on:0,hill:()=>bars([0,0,11],[3,2,16]),each:stepping(1),says:/Transfer/}),
  street(SKI,'Rail to rail to the right','The same step the other way: off the left foot, onto the right one.',{key:'transfer-straight-right',last:2,on:0,hill:()=>bars([0,0,11],[3,-2,16]),each:stepping(-1),says:/Transfer/}),
  street(SKI,'Rail to rail off both skis','From a perfect 50-50: one quick, even push, the leading leg shoots out and the other one follows.',{key:'transfer-both',last:2,on:0,hill:()=>bars([0,0,11],[3,2,16]),each:level(1),says:/both skis on.*Transfer/}),
  street(SKI,'Off both skis to the right','The same quick hop the other way, right leg first.',{key:'transfer-both-right',last:2,on:0,hill:()=>bars([0,0,11],[3,-2,16]),each:level(-1),says:/both skis on.*Transfer/}),
  street(SKI,'Swap to the next rail','The hop across and a half turn in one: you land facing the other way.',{key:'swap-transfer',last:2,hill:()=>bars([0,0,11],[3,2,13]),each:across(1),fly:(p,t,n)=>n===0?-1:0,says:/Front swap transfer/}),
  street(SKI,'There and back','Across to the second rail, and across again to the third.',{key:'there-and-back',last:3,hill:()=>bars([0,0,9],[3,2,11],[9,0,11]),each:(p,t,n)=>{if(n<2&&t>.35)p.move=n?-1:1;return n<2&&p.sideTime>.18;},says:/Transfer · Transfer/}),
  street(SKI,'Rail gap','Off the end of one and onto the start of the next, with nothing under you.',{key:'rail-gap',last:2,hill:()=>bars([0,0,7],[9.5,0,9,.3]),each:(p,t,n,c)=>n===0&&p.s>106,says:/Rail gap/}),
  street(SKI,'Swap over the gap','The same gap, with a half turn on the way.',{key:'rail-gap-swap',last:2,hill:()=>bars([0,0,7],[9.5,0,9,.3]),each:(p,t,n,c)=>n===0&&p.s>105.8,fly:(p,t,n)=>n===0?-1:0,says:/Rail gap . Front swap/}),
  street(SKI,'Stop on a ledge','Edges set until you stand still on top, a moment there, then a hop off to the side.',{key:'ledge-stall',v:6.5,hill:ledgeHill,each:(p,t)=>{if(t>.3&&t<2.6)p.gas=-1;if(t>2.7)p.move=1;return t>2.7&&p.sideTime>.2;},says:/Stall/}),
  street(SKI,'Down the stairs','Skis across two or three steps at a time, legs soft, head still.',{key:'ski-stairs',hill:stairHill,start:{s:STAIRS.s-9,x:0,v:6},from:p=>p.s>STAIRS.s-4,to:p=>p.s>STAIRS.s+STAIRS.n*TREAD+1,says:/Down the stairs/}),
  steel(BOARD,'50-50','Board along the rail, weight over both feet.',{key:'fifty',kind:'long',says:/50-50/}),
  steel(BOARD,'Backside boardslide','Nose over first, chest to the end of the rail. Long legs onto it, sink into it, then the weight rocks from boot to boot.',{key:'boardslide',kind:'long',side:-1.1,on:1,start:{level:'beginner'},says:/Backside Boardslide/}),
  steel(BOARD,'Frontside boardslide','The rail in front of you, so you slide with your back to where you are going and look over the front shoulder.',{key:'boardslide-front',kind:'long',side:1.1,on:-1,start:{level:'beginner'},says:/Frontside Boardslide/}),
  steel(BOARD,'Frontside lipslide','Tail over first, so the back boot is the one that lands hard.',{key:'lipslide',kind:'long',side:1.1,on:1,start:{level:'beginner'},says:/Frontside Lipslide/}),
  steel(BOARD,'Backside lipslide','Tail over first with the rail behind you, sliding with your back to the end.',{key:'lipslide-back',kind:'long',side:-1.1,on:-1,start:{level:'beginner'},says:/Backside Lipslide/}),
  steel(BOARD,'Rocking on the rail','Working it on purpose: down on one boot, down on the other, like a seesaw.',{key:'seesaw',kind:'long',side:-1.1,on:1,start:{level:'beginner'},slide:(p,t)=>{p.move=clamp(balance(p)+.75*Math.sin(t*8.7),-1,1);}}),
  steel(BOARD,'Blunt slide','All the way across the rail and down on just the tail, nose up.',{key:'blunt',kind:'long',side:-1.1,on:1,start:{level:'beginner'},slide:(p,t)=>{p.gas=t>.1?-1:0;},says:/Blunt slide/}),
  steel(BOARD,'Noseslide','Across the rail over the front boot, tail up.',{key:'noseslide',kind:'long',side:-1.1,on:1,start:{level:'beginner'},slide:(p,t)=>{p.gas=t>.1?1:0;},says:/Noseslide/}),
  steel(BOARD,'Tailslide','Tail over first and stood on, the nose left behind.',{key:'tailslide',kind:'long',side:-1.1,on:-1,start:{level:'beginner'},slide:(p,t)=>{p.gas=t>.1?-1:0;},says:/Tailslide/}),
  steel(BOARD,'Noseblunt slide','Tail over first and all the way across, down on just the nose with the tail bent up behind.',{key:'noseblunt',kind:'long',side:-1.1,on:-1,start:{level:'beginner'},slide:(p,t)=>{p.gas=t>.1?1:0;},says:/Noseblunt slide/}),
  steel(BOARD,'Swap','Across the rail, then a hop half way round.',{key:'swap',kind:'long',on:1,swaps:[p=>Math.sin(p.startYaw)>0?-1:1],says:/swap/i}),
  onto(SKI,'270 on over a gap','Off the kicker, three quarters of a turn, eyes over the shoulder until the rail comes back into view, and down with it between the boots.',{key:'gap-270-on',spin:270,says:/270/}),
  onto(SKI,'270 on over a gap, and a swap','Three quarters of a turn on, settle, then a hop half way round.',{key:'gap-270-swap',spin:270,swap:p=>Math.sin(p.yaw)>0?-1:1,says:/270.*swap/i}),
  onto(SKI,'270 on over a gap, to the right','The same turn the other way round.',{key:'gap-270-on-right',spin:-270,says:/270/}),
  onto(BOARD,'270 on, to the left','Three quarters of a turn, eyes over the shoulder until the rail comes back into view, and down with it between the boots.',{key:'270-on',spin:270,says:/270/}),
  onto(BOARD,'270 on, to the right','The same turn the other way round.',{key:'270-on-right',spin:-270,says:/270/}),
  onto(BOARD,'180 on','Half a turn over the gap and onto the rail riding switch.',{key:'180-on',spin:180,says:/180/}),
  onto(BOARD,'Grab onto the rail','Indy over the gap, let go, then the legs reach down long for the steel.',{key:'indy-on',spin:90,grab:dial(true).ring.findIndex(x=>x[0]==='indy'),says:/Indy/}),
  steel(BOARD,'270 out','Boardslide, then three quarters of a turn off the end. The shoulders go first and the board follows.',{key:'270-out',kind:'long',on:1,out:p=>Math.sin(p.startYaw)>0?1:-1,says:/270|450/}),
  steel(BOARD,'270 out the other way','The same off the end, turning back against the way you came on.',{key:'270-out-back',kind:'long',on:1,out:p=>Math.sin(p.startYaw)>0?-1:1,says:/270|450/}),
  street(BOARD,'Rail to rail','Across the first rail, a hop to the side, and across the next.',{key:'transfer',last:2,hill:()=>bars([0,0,11],[3,2,13]),each:across(1),says:/Transfer/}),
  street(BOARD,'Rail to rail from a 50-50','A one, two: front boot up while the back one pops, and the front one down first.',{key:'transfer-straight',last:2,on:0,hill:()=>bars([0,0,11],[3,2,16]),each:across(1),says:/Transfer/}),
  street(BOARD,'Rail gap','Off the end of one and onto the start of the next.',{key:'rail-gap',last:2,hill:()=>bars([0,0,7],[9.5,0,9,.3]),each:(p,t,n,c)=>n===0&&p.s>106,says:/Rail gap/}),
  /* one trick into the next on the same rail. The thumb only shifts your weight, so each one grows out of the last. */
  ...[['blunt-boardslide','Blunt slide into a boardslide','Off the tail and down onto the middle of the board.',1,[-1,0],/Blunt slide/],
    ['boardslide-blunt','Boardslide into a blunt slide','Flat and quiet first, then all the way back onto the tail.',1,[0,-1],/Blunt slide/],
    ['blunt-noseslide','Blunt slide into a noseslide','From the tail through the middle and up onto the nose.',1,[-1,1],/Blunt slide · Noseslide/],
    ['noseslide-blunt','Noseslide into a blunt slide','The other way: off the front boot and back onto the tail.',1,[1,-1],/Noseslide · Blunt slide/],
    ['tailslide-noseblunt','Tailslide into a noseblunt','The weight crosses the board from the back boot to the front one.',-1,[-1,1],/Tailslide · Noseblunt slide/],
    ['noseblunt-tailslide','Noseblunt into a tailslide','Off the nose, through the middle, and sat down on the tail.',-1,[1,-1],/Noseblunt slide · Tailslide/],
    ['noseblunt-lipslide','Noseblunt into a lipslide','Down off the nose until the board lies flat across the rail.',-1,[1,0],/Lipslide · Noseblunt slide/],
    ['nose-tail-press','Nose press into a tail press','Along the rail like a seesaw: over the front boot, then all the way back.',0,[1,-1],/Nose press · Tail press/],
    ['tail-nose-press','Tail press into a nose press','Sat back, then up and over the front boot.',0,[-1,1],/Tail press · Nose press/]].map(([key,name,note,on,[a,b],says])=>
      steel(BOARD,name,note,{key,kind:'long',v:7.6,...(on?{side:-1.1,on,start:{level:'beginner'}}:{}),slide:(p,t)=>{p.gas=t<.1?0:t<1.1?a:b;},says})),
  ...[['blunt-swap','Blunt slide, swap, tailslide','Pop off the tail, half way round, and down across the rail the other way.',1,-1,-1,p=>Math.sin(p.startYaw)>0?-1:1,/Blunt slide.*swap.*Tailslide/],
    ['tailslide-swap','Tailslide, swap, noseslide','Half a turn between them, off the back boot and onto the front one.',-1,-1,1,p=>Math.sin(p.startYaw)>0?-1:1,/Tailslide.*swap.*Noseslide/]].map(([key,name,note,on,a,b,turn,says])=>
      steel(BOARD,name,note,{key,kind:'long',v:6.4,side:-1.1,on,hold:.85,swaps:[turn],start:{level:'beginner'},slide:(p,t,c,mem)=>{p.gas=mem.hops?b:t>.05&&t<.75?a:0;},says})),
  steel(BOARD,'Tail press, then across','Pressed along the rail, a small hop, and a quarter turn into a boardslide.',{key:'press-boardslide',kind:'long',v:7.6,hold:1.05,swaps:[()=>1],slide:(p,t,c,mem)=>{p.gas=!mem.hops&&t>.1&&t<.95?-1:0;},says:/Tail press/}),
  steel(BOARD,'Blunt slide, 270 out','Held on the tail to the end, then three quarters of a turn off it.',{key:'blunt-270',kind:'long',side:-1.1,on:1,start:{level:'beginner'},out:p=>Math.sin(p.startYaw)>0?1:-1,slide:(p,t,c,mem,end)=>{p.gas=t>.1&&end>.5?-1:0;},says:/Blunt slide.*(270|450)/}),
  steel(BOARD,'Nose press on a rail','Weight on the front boot, the tail bent up behind.',{key:'rail-nose-press',kind:'long',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(BOARD,'Tail press on a rail','Weight on the back boot, the nose bent up in front.',{key:'rail-tail-press',kind:'long',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(BOARD,'Across two rails','Sideways between two rails, nose on one and tail on the other.',{key:'two-rails',kind:'pair',on:1,says:/Across both/}),
  steel(BOARD,'Swap across two rails','Lying across both, a hop half way round, and down on both again.',{key:'two-rails-swap',kind:'pair',on:1,hold:.7,swaps:[p=>Math.sin(p.startYaw)>0?-1:1],says:/Across both.*swap/i}),
  steel(BOARD,'Nose press on a barrel','Weight on the front boot, the tail bent up behind.',{key:'tube-nose-press',kind:'barrel',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(BOARD,'Tail press on a barrel','Weight on the back boot, the nose bent up in front.',{key:'tube-tail-press',kind:'barrel',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(BOARD,'Nose press on a ledge','Weight on the front boot, the tail bent up behind.',{key:'ledge-nose-press',kind:'ledge',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(BOARD,'Tail press on a ledge','Weight on the back boot, the nose bent up in front.',{key:'ledge-tail-press',kind:'ledge',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(BOARD,'Sliding a polished rail','Smooth steel. Nothing shakes, so the body stays quiet.',{key:'slide-steel',on:1}),
  steel(BOARD,'Sliding a concrete ledge','Rough. It rattles up the legs, the knees stay soft, and a chip tugs at your feet now and then.',{key:'slide-concrete',kind:'ledge',on:1}),
  steel(BOARD,'Sliding tree bark','The roughest. Lower, arms out, and every knot holds you back for a moment.',{key:'slide-bark',kind:'log',on:1}),
  steel(BOARD,'Nose press on a log','Weight on the front boot, the tail bent up behind.',{key:'log-nose-press',kind:'log',slide:(p,t)=>{p.gas=t>.15?1:0;},says:/Nose press/}),
  steel(BOARD,'Tail press on a log','Weight on the back boot, the nose bent up in front.',{key:'log-tail-press',kind:'log',slide:(p,t)=>{p.gas=t>.15?-1:0;},says:/Tail press/}),
  steel(BOARD,'Nose press on a box','Front leg bent, tail in the air.',{key:'rail-nose',kind:'box',slide:(p,t)=>{p.gas=t>.15?1:0;}}),
  steel(BOARD,'Tail press on a box','Back leg bent, nose in the air.',{key:'rail-tail',kind:'box',slide:(p,t)=>{p.gas=t>.15?-1:0;}}),
  {...offBox(),act(p,c,t,mem){
    offBox().act(p,c,t,mem);if(!mem.out||p.rail)return;
    if(p.surface==='air'&&p.left<.42){p.move=0;p.gas=-.9;}else if(p.surface==='snow'){mem.down??=t;p.move=0;p.gas=t-mem.down<.75?-.9:0;}
  }},

  /* takeoffs */
  ...both(s=>[
    hit('takeoffs',s,'Straight pop','Bend on the way up, stand tall right at the lip.',{key:'pop',size:'mid',lead:1.3,tail:.7}),
    hit('takeoffs',s,'Rolling off','No pop at all: the legs let the lip pass under them.',{key:'roll-off',size:'mid',lead:1.3,pops:false}),
    hit('takeoffs',s,'Winding up for a 1080','Shoulders wound up and the spin thrown off the lip.',{key:'wind-up',lead:1.6,turn:1080,load:.7,wind:(p,left)=>{p.move=left<.75?1:0;}}),
    ...(s==='board'?[hit('takeoffs',s,'Backside 720 off the toe edge','Knees over the toes and hands in front of the chest, the edge holding right to the lip.',{key:'toe-takeoff',lead:1.6,turn:-720,load:.8,wind:(p,left)=>{p.move=left<.75?-1:0;}}),
    hit('takeoffs',s,'Frontside 720 off the heel edge','Sat behind the heels, back arm wound far behind, then both arms thrown open.',{key:'heel-takeoff',lead:1.6,turn:720,load:.8,wind:(p,left)=>{p.move=left<.75?1:0;}})]:[]),
    hit('takeoffs',s,'Carving into the jump','Set an edge one way, roll to the other and leave the lip still turning.',{key:'carved-takeoff',lead:2.1,turn:360,start:{x:.9},wind:(p,left)=>{const to=left>2.2?0:left>1.15?-.2:.24;p.move=left<.7?1:clamp((to-p.turn)*4-p.rate*.5,-.7,.7);}}),
    snow(s,s==='ski'?'Pop off the flat':'Ollie','A pop with nothing but your own legs.',{group:'takeoffs',key:'ollie',deg:7,v:9,secs:2.2,act:(p,t,c,mem)=>{if(t>.2)once(mem,'low',()=>loadPad(p,0,0,c));if(t>.75)once(mem,'up',()=>release(p,c));}})
  ]),

  /* spins and flips */
  ...both(s=>[
    ...[180,360,540,720,900,1080].map(n=>hit('air',s,`${s==='board'?'Frontside':'Left'} ${n}`,n<540?'Head and shoulders lead, the feet follow.':'Tight in the middle, opening up to spot the landing.',{key:'spin-'+n,turn:n,size:n<360?'mid':'big',says:new RegExp(n+'°')})),
    hit('air',s,'180 with a mute grab','One slow half turn that lasts the whole jump, with the hand on all the way.',{key:'mute-180',turn:180,grab:7,far:1,says:/180°/}),
    hit('air',s,'1080 with a mute grab','Whipped round three times: eyes over the shoulder, the grab on early and pulled in hard.',{key:'mute-1080',turn:1080,grab:7,far:1,says:/1080°/}),
    hit('air',s,`${s==='board'?'Backside':'Right'} 360`,'The same spin the other way, looking over the other shoulder.',{key:'spin-back-360',turn:-360,says:/360°/}),
    ...(s==='ski'?[hit('air',s,'Backflip','Head back, hips up, laid out until the snow comes into view.',{key:'backflip',size:'mid',...flip(-1),says:/Backflip/}),
    hit('air',s,'Front flip','Chest down over the tips and round.',{key:'front-flip',size:'mid',...flip(1),says:/Front flip/})]:[
    hit('air',s,'Wildcat','Straight back over the tail, like a cartwheel, with the board pointing the way you ride.',{key:'air-wildcat',size:'mid',...flip(-1),says:/Wildcat/}),
    hit('air',s,'Tamedog','Straight over the nose, the wildcat the other way.',{key:'air-tamedog',size:'mid',...flip(1),says:/Tamedog/}),
    hit('air',s,'Backflip','The board turns across and the chest looks down the hill, then back over the heels. It comes straight again to land.',{key:'backflip',size:'mid',...squared(-1),says:/Backflip/}),
    hit('air',s,'Front flip','The board turns across, the chest leads and folds down over the toes.',{key:'front-flip',size:'mid',...squared(1),says:/Front flip/}),
    hit('air',s,'Backflip, back first','Turned the other way, with your back down the hill: over the heels, the way you are flying.',{key:'backflip-back',size:'mid',...squared(1,-1),says:/Backflip/}),
    hit('air',s,'Front flip, back first','Your back down the hill, and over the toes against the way you are flying.',{key:'front-flip-back',size:'mid',...squared(-1,-1),says:/Front flip/})]),
    hit('air',s,'Cork','Off axis: back and round at the same time.',{key:'cork',...rollStick(180,90),says:/cork/i}),
    hit('air',s,'Misty','Forward over the shoulder with a spin.',{key:'misty',...rollStick(0,90),says:/misty/i}),
    hit('air',s,'Flatspin','Laid flat on the back while spinning.',{key:'flatspin',...rollStick(90,180),says:/flatspin/i}),
    hit('air',s,'Underflip','Over the front shoulder, the other way up.',{key:'underflip',...rollStick(90,0),says:/underflip/i})
  ]),

  /* up a big mound, laid out over the top and down again: public/sweep.js */
  ...[1,-1].map(k=>make('turns',BOARD,k>0?'Laid-out carve over a mound':'Laid-out carve over a mound, heel side',k>0?'Up the face, a hand down, the board swings over the top while the body lies along the snow, and back down.':'The same line the other way round, with your back to the snow.',
    {key:k>0?'over-the-top':'over-the-top-heel',hill:mound,view:-.2*k,start:()=>({s:92,x:-12*k,v:10.5}),act:(p,c,t)=>{p.move=k*(t<.6?0:t<1.6?1:t<1.8?0:t<2.75?-1:0);},from:(p,t)=>t>.35,to:(p,t)=>t>3.6})),

  /* grabs: every one on the dial, held and then tweaked */
  ...both(s=>{const board=s==='board', {rest,ring}=dial(board);return grabIds(board).flatMap(id=>{
    let at=ring.findIndex(r=>r.includes(id)), second=at>=0&&ring[at][0]!==id, free=at<0;if(free)second=rest.indexOf(id);
    const g=grabInfo(board,id), name=g.name, says=new RegExp(name.replace(/[^\w ]/g,'.'),'i');
    if(free)return [hit('grabs',s,name,'No hand on the gear: the shape comes from the legs.',{key:'grab-'+id,air:(p,t)=>{const c=jumpHill('big');if(t>.22&&p.left>.42)loadPad(p,0,0,c,second);else if(p.held)release(p,c);},says})];
    return [hit('grabs',s,name,'Knees come up to the hand, and the hand closes round the edge.',{key:'grab-'+id,grab:at,second,says}),
      ...(g.tw?[hit('grabs',s,name+', tweaked','The same grab pushed as far as the body goes.',{key:'grab-'+id+'-tweaked',grab:at,second,far:1,says:new RegExp('Tweaked '+says.source,'i')})]:[])];
  });}),

  hit('air',BOARD,'Wildcat with a nose grab','Round over the tail with the front hand on the nose and the other arm thrown long past the head. The grab stays on until the snow comes into view.',{key:'nose-backflip',...flip(-1),
    air:(p,t,mem)=>{const c=jumpHill('big');flip(-1).air(p);if(t>.3&&p.left>.55&&!mem.off)loadPad(p,0,.7,c);else if(p.held){release(p,c);mem.off=true;}},says:/Wildcat.*Nose|Nose.*Wildcat/i}),
  hit('air',SKI,'Cork 540 with a mute','One and a half turns off axis with the skis crossed and the free arm high. The feet come back under you late, and you land backwards.',{key:'cork-540-mute',turn:540,grab:7,far:.7,air:p=>{if(p.move)p.gas=-.7*Math.abs(p.move);},says:/540°/}),
  // The long corks of a jump line: laid over as they leave the lip, the hand on early and held, and the feet back under late.
  ...[['Cork 900 with a mute','mute',900,-.55],['Cork 900 with a safety','safety',900,-.55],['Cork 1080 with a mute','mute',1080,-.5],['Cork 720 with a tail grab','tail',720,-.6],['Cork 720 with a japan','japan',720,-.6],['Misty 540 with a safety','safety',540,.7],['Rodeo 540 with a mute','mute',-540,-.8]].map(([name,id,turn,lay])=>hit('air',SKI,name,'Off axis from the lip, the hand on the whole way, and the feet come back under you late.',
    {key:word(name.replace(/ with an? | grab/g,' ')),turn,...held(SKI,id).how,far:.7,air:p=>{if(p.move)p.gas=lay*Math.abs(p.move);},says:new RegExp(Math.abs(turn)+'°')})),
  hit('air',BOARD,'Cork 540 with an indy','One and a half turns off axis, slow, with the hand on nearly the whole way. It opens up late, lands backwards and sinks.',{key:'cork-540-indy',hold:.4,turn:540,grab:2,far:.7,air:p=>{if(p.move)p.gas=-.7*Math.abs(p.move);},says:/540°/}),
  hit('air',SKI,'Backscratcher 180','A slow half turn with both heels kicked up behind you, one arm high. The feet come back under you just before you land backwards.',{key:'scratch-180',size:'mid',v:13,turn:180,
    air:(p,t)=>{const c=jumpHill('mid');if(t>.12&&p.left>.4)loadPad(p,0,0,c,2);else if(p.held)release(p,c);},says:/180°.*Backscratcher|Backscratcher.*180°/i,tail:1.6}),
  /* spins and flips with a grab: thrown first, grabbed once the legs are up, and let go to spot the landing */
  ...[[SKI,360,'safety'],[SKI,-360,'mute'],[SKI,540,'mute'],[SKI,720,'japan'],[SKI,-720,'tail'],[SKI,900,'safety'],[SKI,1080,'mute'],
    [BOARD,180,'indy'],[BOARD,-180,'method'],[BOARD,360,'indy'],[BOARD,-360,'mute'],[BOARD,540,'melon'],[BOARD,-540,'mute'],[BOARD,720,'indy'],[BOARD,-720,'melon'],[BOARD,900,'tail'],[BOARD,-1080,'mute']].map(([s,turn,id])=>{const g=held(s,id);
      return hit('air',s,`${s===BOARD?turn>0?'Frontside':'Backside':turn>0?'Left':'Right'} ${Math.abs(turn)} ${g.name.toLowerCase()}`,'The shoulders throw it, the knees come up to the hand, and letting go opens you up for the snow.',{key:`spin-${turn>0?'':'back-'}${Math.abs(turn)}-${id}`,turn,size:Math.abs(turn)<360?'mid':'big',...g.how,says:new RegExp(Math.abs(turn)+'°.*'+g.name,'i')});}),
  ...[[SKI,'Cork',180,90,'mute'],[SKI,'Misty',0,90,'safety'],[BOARD,'Cork',180,90,'indy'],[BOARD,'Misty',0,90,'mute']].map(([s,name,from,to,id])=>{const g=held(s,id);
    return hit('air',s,`${name} ${g.name.toLowerCase()}`,'Off axis with a hand on the edge the whole way round.',{key:word(name)+'-'+id,...rollStick(from,to),...g.how,says:new RegExp(name+'.*'+g.name,'i')});}),
  ...[[SKI,'Backflip','backflip',-1,'mute'],[SKI,'Front flip','front-flip',1,'safety'],[BOARD,'Wildcat','wildcat',-1,'melon'],[BOARD,'Tamedog','tamedog',1,'indy']].map(([s,name,key,way,id])=>{const g=held(s,id);
    return hit('air',s,`${name} ${g.name.toLowerCase()}`,'Over once, with the grab held until the snow comes into view.',{key:key+'-'+id,...flip(way),...g.how,says:new RegExp(name+'.*'+g.name,'i')});}),

  /* landings and falls */
  ...both(s=>[
    hit('landings',s,'Clean landing','Legs reach for the snow, then ankles, knees and hips soak it up in turn.',{key:'stomp',size:'big',lead:-1,from:p=>p.surface==='air'&&p.left<.6,tail:1.6}),
    hit('landings',s,'Landing backwards','Half a turn, and riding away the other way round.',{key:'land-switch',turn:180,from:p=>p.surface==='air'&&p.left<.8,tail:1.8}),
    hit('landings',s,'Landing into a tail press','The tails touch first and the press carries on.',{key:'land-press',size:'mid',from:p=>p.surface==='air'&&p.left<.6,tail:1.8,act:pressLanding})
  ]),
  fell(SKI,'Going over the tips','The skis stop and the body does not.',{key:'fall-front',hard:7,v:12,how:[7,0,0]}),
  fell(SKI,'Sliding out sideways','Down on the hip, a slide, and back up across the hill.',{key:'fall-side',hard:4,v:9,turn:.4}),
  fell(BOARD,'Catching the toe edge','Forward onto hands and chest.',{key:'fall-toe',hard:5,v:10,side:-1,how:[2,0,-6]}),
  fell(BOARD,'Catching the heel edge','Straight back, the hardest one there is.',{key:'fall-heel',hard:6,v:10,side:1,how:[-2,0,6]}),

  /* turns, stops and presses */
  snow(SKI,'Linked carves','The skis roll over first, the chest and hands follow.',{key:'carves',v:13,secs:4.2,act:weave(.62,2.1)}),
  snow(SKI,'Hard carves','Deep on the edge, the inside knee comes up.',{key:'hard-carves',v:16,deg:12,secs:4.8,act:weave(1,2.4)}),
  snow(SKI,'Cruising','Standing easy between tricks.',{key:'cruise',v:11,secs:4}),
  snow(SKI,'Riding switch','Backwards, looking over one shoulder.',{key:'switch',v:10,secs:4.2,start:{heading:pi,yaw:pi},act:weave(.35,2.1)}),
  snow(SKI,'Hockey stop','Skis thrown across the hill, chest still facing down it.',{key:'hockey-stop',v:14,secs:3,act:(p,t)=>{p.gas=t>.4&&p.v>.3?-1:0;}}),
  snow(SKI,'Pizza','Tips together, tails pushed out.',{key:'pizza',v:9,secs:3.2,act:(p,t)=>{p.gas=t>.3?-.65:0;}}),
  snow(SKI,'Speed checks','Quick skids from side to side.',{key:'speed-checks',v:15,secs:3,act:(p,t)=>{p.gas=t>.2?-.35:0;}}),
  snow(SKI,'Tuck','Low and narrow, hands together in front.',{key:'tuck',v:16,secs:3,act:p=>{p.gas=1;}}),
  snow(SKI,'Pushing with poles','Both poles plant ahead and drive back past the hips.',{key:'poling',v:0,deg:0,lead:.05,secs:3.4,act:p=>{p.gas=1;}}),
  snow(SKI,'Hard pole push','A tap for each push: the whole body folds onto the poles, and it still works at speed.',{key:'hard-poling',v:4,deg:0,lead:.7,secs:3.8,act:(p,t)=>{p.gas=(t+3)%.9<.5?1:0;}}),
  snow(SKI,'Hard skating','No poles: long, wide pushes from ski to ski.',{key:'hard-skating',poles:false,v:4,deg:0,lead:.7,secs:3.8,act:(p,t)=>{p.gas=(t+3)%.9<.5?1:0;}}),
  snow(SKI,'Marching uphill','One ski lifted and set down ahead of the other.',{key:'march',v:0,deg:-14,secs:3.4,act:p=>{p.gas=1;}}),
  snow(SKI,'Nose butter','Weight over the tips, tails swinging round.',{key:'nose-butter',v:9,deg:6,secs:3,act:butter(1)}),
  snow(SKI,'Tail butter','Sitting back on the tails and turning.',{key:'tail-butter',v:9,deg:6,secs:3,act:butter(-1)}),
  snow(BOARD,'Linked carves','From toes to heels: the knees drive over one edge, the hips sit behind the other.',{key:'carves',v:13,secs:4.8,act:weave(.62,2.4)}),
  snow(BOARD,'Toe side carve','Knees and hips press forward over the edge.',{key:'toe-carve',v:14,secs:1.6,lead:1.2,act:(p,t)=>{p.move=t>-.5?-.85:.2;}}),
  snow(BOARD,'Heel side carve','Sitting down behind the edge with the chest up.',{key:'heel-carve',v:14,secs:1.6,lead:1.2,act:(p,t)=>{p.move=t>-.5?.85:-.2;}}),
  snow(BOARD,'Heel slash into a laid-out toe carve','Tall with both arms up, then everything drops: the hips sink, the board slashes, and it runs straight into a long toe carve with an arm out.',{key:'slash-carve',v:14,secs:2.9,act:(p,t)=>{p.gas=t<.35?0:t<.95?-.15:t<1.4?-1:0;p.move=t<.95?0:t<1.4?.3:t<2.3?-1:0;}}),
  snow(BOARD,'Cruising','Standing easy, looking over the front shoulder.',{key:'cruise',v:11,secs:4}),
  snow(BOARD,'Riding switch','The other foot in front.',{key:'switch',v:10,secs:4.2,start:{heading:pi,yaw:pi},act:weave(.35,2.1)}),
  snow(BOARD,'Heel stop','Board across the hill, weight on the heels.',{key:'heel-stop',v:13,secs:3,act:(p,t)=>{p.gas=t>.4&&p.v>.3?-1:0;}}),
  snow(BOARD,'Skating','Back foot out, pushing beside the board.',{key:'skating',v:0,deg:0,lead:.05,secs:3.4,act:p=>{p.gas=1;}}),
  snow(BOARD,'Scooting, strapped in','Both feet in. Sink, then spring up and forward to skip the board along the flat.',{key:'scoot',v:1.5,deg:0,lead:.8,secs:3.4,act:(p,t)=>{p.gas=(t+3)%.8<.45?1:0;}}),
  snow(BOARD,'Pumping rollers','Bent into each dip, then standing up against it as the snow pushes back.',{key:'pump',v:11,lead:.5,secs:4.6,hill:rollers,start:()=>({s:56,v:11}),act:p=>{const d=((p.s-60)/15+.25)%1;p.gas=p.s>56&&d<.45?1:0;}}),
  snow(BOARD,'Nose butter','Over the front foot, tail swinging round.',{key:'nose-butter',v:9,deg:6,secs:3,act:butter(1)}),
  snow(BOARD,'Tail butter','Over the back foot, nose swinging round.',{key:'tail-butter',v:9,deg:6,secs:3,act:butter(-1)}),

  /* steep and tight: chop.js, fitted to film of real riders (docs/backcountry-lines.md) */
  snow(SKI,'Chop turns','The pole goes in, the tails split, and the skis hop round under a chest that stays facing down the hill.',{key:'chop',v:4,deg:38,soft:.6,lead:4,secs:4.4,act:p=>{p.gas=-.45;}}),
  snow(BOARD,'Chop turns','The board never leaves the snow. The back arm goes over first and the board follows it round.',{key:'chop',v:4,deg:38,soft:.6,lead:4,secs:4.4,act:p=>{p.gas=-.45;}}),
  ...both(s=>[
    ground('turns',s,'Squeezing through a chute','Arms in and shoulders narrow. The feet only swing as far as the rock lets them.',{key:'chute',hill:chute,start:()=>({s:50,v:4,soft:.8}),act:p=>{p.gas=-.45;},from:p=>p.s>62,to:p=>p.s>88,most:20}),
    hit('landings',s,'Landing in deep snow','Long legs reach for it, then in to the hips, chest folding down, and back up on top.',{key:'land-deep',size:'mid',hill:softLanding,from:p=>p.surface==='air'&&p.left<.7,tail:2.2})
  ]),

  /* on foot */
  boots('foot',SKI,'Walking','Ski boots don’t bend: heel, roll, toe.',{key:'walk',secs:3.2,act:p=>{p.gas=1;}}),
  boots('foot',SKI,'Running','Longer steps, arms working.',{key:'run',secs:2.4,lead:3,act:p=>{p.gas=1;p.run=true;}}),
  boots('foot',SKI,'Jumping','Knees bend, arms swing, and land soft.',{key:'jump',secs:1.4,act:(p,t,c,mem)=>{if(t>.15)once(mem,'up',()=>hop(p));}}),
  boots('foot',SKI,'Walking uphill','Short steps, leaning into the hill.',{key:'walk-uphill',deg:-14,secs:3.2,act:p=>{p.gas=1;}}),
  boots('foot',SKI,'Wading through deep snow','Each boot comes right out of its hole before it goes forward.',{key:'wade',soft:1,secs:3.6,act:p=>{p.gas=1;}}),
  boots('foot',SKI,'Crawling','Hands and knees.',{key:'crawl',start:{kit:{s:61,x:2,turn:0,heading:0}},secs:4.6,act:(p,t,c,mem)=>{if(t>.2)once(mem,'down',()=>crawl(p));p.gas=t>.9?1:0;}}),
  boots('foot',SKI,'Sitting down and getting up','A hand on the snow and down. Up over one knee.',{key:'sit',start:{kit:{s:61,x:2,turn:0,heading:0}},secs:5,act:(p,t,c,mem)=>{if(t>.2)once(mem,'down',()=>sit(p));if(t>2.6)once(mem,'up',()=>sit(p));}}),
  stairs('foot',SKI,'Down the stairs','The ball of the boot finds the middle of every step.',false,{key:'stairs-down',secs:4}),
  stairs('foot',SKI,'Up the stairs','The whole boot goes on the step, and you lean into it.',true,{key:'stairs-up',secs:4}),
  stairs('foot',SKI,'Running down the stairs','Two steps at a time, arms out for balance.',false,{key:'stairs-down-run',fast:true,secs:2.4}),
  stairs('foot',SKI,'Running up the stairs','Two steps at a time, knees high.',true,{key:'stairs-up-run',fast:true,secs:2.6}),
  over('foot',SKI,'Vault','One hand on the rail, the first leg over, the other folded through behind it.',{key:'vault',says:/Vault/,fast:true,away:4.4,secs:2}),
  over('foot',SKI,'Climbing over a rail','Hands on it, one leg over, then the other.',{key:'climb-over',says:/Over the rail/,away:1.4,secs:3.4}),
  over('foot',SKI,'Climbing up a wall','Jump, press until the hips are over the edge, a foot up, and stand.',{key:'climb-up',says:/Climb up/,view:3.1,h:1.2,w:5,away:1.6,secs:3.2}),
  over('foot',SKI,'Dropping off a wall','Both boots reach for the ground and the legs fold to take it.',{key:'wall-drop',h:1.2,w:5,away:-4,secs:2.2,act:(p,t,c,mem)=>{once(mem,'up',()=>{p.y=1.2;});p.gas=1;}}),
  boots('foot',SKI,'Running leap','Off one foot, legs apart, and back into the run.',{key:'leap',deg:0,lead:.9,secs:1.8,act:(p,t,c,mem)=>{p.gas=1;p.run=true;if(t>.35)once(mem,'up',()=>hop(p));}}),
  boots('foot',BOARD,'Walking','Soft boots.',{key:'walk',secs:3.2,act:p=>{p.gas=1;}}),
  boots('foot',BOARD,'Running','Longer steps, arms working.',{key:'run',secs:2.4,lead:3,act:p=>{p.gas=1;p.run=true;}}),

  boots('foot',SKI,'Jogging','Easy steps before it turns into a sprint.',{key:'jog',secs:2.4,lead:.9,act:p=>{p.gas=1;p.run=true;p.sprint=0;}}),
  boots('foot',SKI,'Strolling','Slow, with nowhere to be.',{key:'stroll',secs:3.4,act:p=>{p.gas=.55;}}),
  boots('foot',SKI,'Stopping from a sprint','Heels in front, weight back, and three short steps.',{key:'stop',secs:2.2,lead:2.6,act:(p,t)=>{p.gas=t<.35?1:0;p.run=t<.35;}}),
  boots('foot',SKI,'Turning back at a run','Brake first, then round and away again.',{key:'turn-back',deg:0,secs:2.8,lead:2.2,act:(p,t)=>{p.gas=t<.4?1:-1;p.run=true;}}),
  boots('foot',SKI,'Weaving at a run','The whole body leans into each bend, and the head goes first.',{key:'weave',deg:0,secs:3.6,lead:2.2,act:(p,t)=>{p.gas=1;p.run=true;p.move=Math.sin(t*2*pi/1.8)*1.1;}}),
  boots('foot',SKI,'Out of breath','Hands on the knees until it comes back.',{key:'puffed',secs:3,lead:.4,start:{puff:1},act:p=>{p.puff=.9;}}),

  /* getting about, and standing around */
  boots('about',SKI,'Hands in the pockets','Shoulders do the walking.',{key:'pockets',secs:3.2,start:{pockets:true},act:p=>{p.gas=.8;}}),
  boots('about',SKI,'A hand on the rail','It slides along as you go.',{key:'rail-hand',hill:()=>barHill(.92,.07),view:-.6,lead:.6,start:{s:59.6,x:-.42},secs:2.6,act:p=>{p.gas=.8;}}),
  boots('about',SKI,'Ducking under a bar','Knees first, then the back, eyes ahead.',{key:'duck',hill:()=>lowHill(1.42),view:2.2,lead:.3,secs:2.4,start:{s:64,x:-1.9,turn:SIDE,yaw:SIDE,view:SIDE},act:p=>{p.gas=1;}}),
  boots('about',SKI,'Squeezing through a gap','One shoulder first, arms in.',{key:'gap',hill:gapHill,view:.5,lead:.3,secs:3,start:{s:61.3},act:p=>{p.gas=1;}}),
  boots('about',SKI,'Waiting','Weight on one leg, then the other.',{key:'wait',secs:5,lead:.5,act:p=>{p.idleAt=9;}}),
  ...[['Fixing the goggles','One hand up to the lens.','goggles'],['Warming the hands','Blow, and rub them together.','warm'],['Stretching','Arms up, back arched.','stretch'],['Stamping snow off the boots','One, then the other.','stomp'],['Looking about','The shoulders go with the eyes.','about'],['Checking the time','Sleeve up, head down.','wrist'],['Zipping up','From the hem to the chin.','zip'],['Rolling the shoulders','Side to side, neck loose.','roll']].map(([name,note,what])=>{
    const i=IDLES.findIndex(o=>o?.name===what);return boots('about',SKI,name,note,{key:'idle-'+what,secs:IDLES[i].time+.5,lead:.5,act:(p,t,c,mem)=>{p.idleAt=9;if(t>.1)once(mem,'go',()=>{p.idle=i;p.idleT=1e-4;});}});}),

  // The small things the body does by itself (habits.js). A new one there shows up here by itself, where it is most at home.
  ...HABITS.map(h=>{
    const sport=h.sport||(HABITS.indexOf(h)%3===2&&h.poles===undefined?BOARD:SKI), i=IDLES.findIndex(o=>o?.habit===h), ride=/[rdlm]/.test(h.when), way=h.when.includes('w')?'walks':h.when.includes('s')&&!h.when.startsWith('q')?'standing':ride?'riding':'waiting', rest={key:'habit-'+h.id,poles:h.poles===false?false:undefined,habit:h.id,view:.6};
    const act=(p,t,c,mem)=>{p.idleAt=9;p.habitAt=99;if(t>.1)once(mem,'go',()=>{p.idle=i;p.idleT=1e-4;});if(way==='walks')p.gas=.8;};
    return way==='walks'||way==='standing'?boots(way,sport,h.name,h.note,{...rest,secs:h.time+.5,lead:.6,act,...(way==='walks'?{}:{start:{kit:{s:30,x:9,turn:0,heading:0}}})}):{...snow(sport,h.name,h.note,{...rest,deg:way==='riding'?8:0,v:way==='riding'?8:0,secs:h.time+.5,lead:.6,act}),group:way};}),

  /* carrying */
  boots('carry',SKI,'Skis on the shoulder','One hand on the front of the skis, poles in the other.',{key:'carry-walk',start:{haul:true},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',SKI,'Running with skis','Skis held down on the shoulder.',{key:'carry-run',start:{haul:true},secs:2.4,act:p=>{p.gas=1;p.run=true;}}),
  stairs('carry',SKI,'Down the stairs with skis','The hand holds the skis still while the legs work.',false,{key:'carry-stairs',start:{haul:true},secs:4}),
  over('carry',SKI,'Vault with skis','The free hand does it all.',{key:'carry-vault',says:/Vault/,fast:true,away:4.4,start:{haul:true},secs:2.2}),
  boots('carry',SKI,'Picking up the skis','Bend, lift, and up on the shoulder.',{key:'pick-up',secs:2,act:(p,t,c,mem)=>{if(t>.3)once(mem,'lift',()=>haul(p,c));}}),
  boots('carry',SKI,'Skis low in one hand','Level, arm long, the way you carry a suitcase.',{key:'carry-low',start:{haul:true,grip:2},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',SKI,'Skis upright against the chest','For a crowd: tips up, out of everyone’s face.',{key:'carry-chest',start:{haul:true,grip:4},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',SKI,'Skis to the other shoulder','Across the front. The new hand has them before the old one lets go.',{key:'carry-swap',start:{haul:true},secs:3,act:(p,t,c,mem)=>{p.gas=1;if(t>.5)once(mem,'swap',()=>{p.grip=1;});}}),
  boots('carry',SKI,'Shoulder to hand','Down off the shoulder and into one hand.',{key:'carry-down',start:{haul:true},secs:3,act:(p,t,c,mem)=>{p.gas=1;if(t>.5)once(mem,'swap',()=>{p.grip=2;});}}),
  boots('carry',SKI,'Waiting with skis','They stand on their tails, one hand on them.',{key:'carry-wait',start:{haul:true,waits:2.8},secs:3.6,lead:.2,act:p=>{p.idleAt=9;}}),
  boots('carry',SKI,'Standing the skis in the snow','Off the shoulder and in, tails first.',{key:'stand-up',start:{haul:true},secs:2,act:(p,t,c,mem)=>{if(t>.3)once(mem,'drop',()=>haul(p,c));}}),
  boots('carry',SKI,'Pulling them out again','No need to bend: they are right there.',{key:'pull-out',start:{kit:{s:60.42,x:0,turn:0,heading:0,up:1,over:0,lean:.07,wall:0}},secs:2.2,act:(p,t,c,mem)=>{if(t>.4)once(mem,'lift',()=>haul(p,c));}}),
  boots('carry',SKI,'Leaning the skis on a wall','Tails on the ground, tips on the wall.',{key:'lean-wall',hill:()=>barHill(1.25,3),view:2.5,lead:.3,start:{s:64,x:-2.2,turn:SIDE,yaw:SIDE,view:SIDE,haul:true},secs:2.2,act:(p,t,c,mem)=>{if(t>.3)once(mem,'drop',()=>haul(p,c));}}),
  boots('carry',SKI,'Clicking in','Toe down into the binding, then the heel stamped home.',{key:'click-in',secs:2.6,act:(p,t,c,mem)=>{if(t>.3)once(mem,'in',()=>bindings(p));}}),
  boots('carry',BOARD,'Board under the arm','Base to the ribs, hand under the edge.',{key:'carry-walk',start:{haul:true},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',BOARD,'Running with a board','The free arm does the work.',{key:'carry-run',start:{haul:true},secs:2.4,act:p=>{p.gas=1;p.run=true;}}),
  over('carry',BOARD,'Vault with a board','Board under one arm, over on the other hand.',{key:'carry-vault',says:/Vault/,fast:true,away:4.4,start:{haul:true},secs:2.2}),
  boots('carry',BOARD,'Picking up the board','Bend, lift, and under the arm.',{key:'pick-up',secs:2,act:(p,t,c,mem)=>{if(t>.3)once(mem,'lift',()=>haul(p,c));}}),
  boots('carry',BOARD,'Board low in one hand','Arm long, board by the leg.',{key:'carry-low',start:{haul:true,grip:2},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',BOARD,'Walk back up','Board low on a long arm, its nose up and its tail clear of the legs. The head turns to look back down first, and the shoulders come after it.',{key:'carry-up',deg:-12,start:{haul:true,grip:2,sway:-3},secs:4,act:p=>{p.gas=1;}}),
  boots('carry',BOARD,'Board behind the back','Both hands under it, for a long walk up.',{key:'carry-back',deg:-10,start:{haul:true,grip:4},secs:3.2,act:p=>{p.gas=1;}}),
  boots('carry',BOARD,'Board to the other arm','Across the front, hand to hand.',{key:'carry-swap',start:{haul:true},secs:3,act:(p,t,c,mem)=>{p.gas=1;if(t>.5)once(mem,'swap',()=>{p.grip=1;});}}),
  boots('carry',BOARD,'Waiting with a board','Stood on its tail, a hand on the nose.',{key:'carry-wait',start:{haul:true,waits:2.8},secs:3.6,lead:.2,act:p=>{p.idleAt=9;}}),
  boots('carry',BOARD,'Laying the board down','Bindings down, so it stays where it is.',{key:'lay-down',start:{haul:true},secs:2,act:(p,t,c,mem)=>{if(t>.3)once(mem,'drop',()=>haul(p,c));}}),
  boots('carry',BOARD,'Strapping in','Sitting down, front foot, then back foot.',{key:'strap-in',secs:3.4,act:(p,t,c,mem)=>{if(t>.3)once(mem,'in',()=>bindings(p));}}),
  // People. Faces come from feelings.js, gestures and dances from gestures.js: a new one there shows up here by itself.
  ...MOODS.map((m,i)=>person('faces',i,'mood-'+m.id,m.name,m.note,{secs:m.yawn||m.sigh?6:m.wink||m.shy?5:4,act:p=>{p.mood=i;}})),
  person('hello',1,'wave','Wave','A hand up and side to side.',gesture(WAVE)),person('hello',4,'high-five','High five','One hand up to meet theirs.',gesture(FIVE)),person('hello',2,'cheer','Cheer','Both arms up.',gesture(CHEER)),
  ...ACTS.map((a,i)=>person(a.group,i+2,a.id,a.name,a.note,gesture(i+FIRST))),
  ...DANCES.map((name,i)=>person('dance',i+1,'dance-'+word(name),name,STEPS[i-4]?.note||['Side to side, easy.','Both hands in the air.','Arms out, like on a rail.','One fist on every beat.'][i],dancing(i))),
  // Two at a time. They stand `gap` metres apart, face to face, or side by side.
  duo('two-high-five','High five','Palms meet in the middle.',FIVE,FIVE,{who:[0,5]}),
  duo('two-high-ten','High ten','Both hands, both of you.','both-hands','both-hands',{who:[1,4]}),
  duo('two-fist-bump','Fist bump','Knuckles, and done.','fist-bump','fist-bump',{who:[2,3]}),
  duo('two-handshake','Handshake','Nice to meet you.','handshake','handshake',{who:[4,0]}),
  duo('two-chat','A chat','One talks, the other nods along.','explaining','listening',{gap:1.25,who:[5,1]}),
  duo('two-story','The big story','And they can’t believe it.','big-story','mind-blown',{gap:1.35,who:[0,4],wait:3}),
  duo('two-joke','A good joke','One tells it, both lose it.','so-so','laughing',{gap:1.2,who:[3,2],wait:.8}),
  duo('two-secret','A secret','Leaning in close.','secret','listening',{gap:.95,who:[4,5]}),
  duo('two-shy','A shy hello','A little wave, and eyes down.','big-smile','shy-look',{gap:1.35,who:[1,5]}),
  duo('two-compliment','A compliment','You were great out there.','compliment','look-away',{gap:1.25,who:[5,0],wait:.6}),
  duo('two-argument','An argument','One has a lot of points. The other isn’t having it.','arguing','arms-crossed',{gap:1.25,who:[2,4]}),
  duo('two-bow','A bow and applause','Best run of the day.','bow','clapping',{gap:1.6,who:[3,1],wait:.3}),
  duo('two-twist','Twisting together','Face to face on the snow.',4,4,{gap:1.35,who:[4,2],dance:true}),
  duo('two-dance-off','Dance-off','Robot against running man.',5,6,{gap:1.5,who:[0,3],dance:true}),
  duo('two-swing','Swing dance','Holding hands, rocking back and stepping in.',DANCES.length-1,DANCES.length-1,{who:[3,2],dance:true}),
  duo('two-side','Dancing side by side','The same steps on the same beat.',13,13,{gap:1.05,who:[5,1],dance:true,side:true})
];
function butter(way){return (p,t,c,mem)=>{
  if(t>.1)once(mem,'low',()=>loadPad(p,0,0,c));
  p.gas=t>.15&&t<2.3?way*.62:0;p.move=t>.7&&t<1.7?.85:0;if(t>.7&&t<1.7)p.gas=way*.35;
  if(t>2.4)once(mem,'up',()=>{p.held=p.low=p.flick=false;});
};}
function pressLanding(p,c,t,mem){
  if(p.surface==='snow'&&!mem.flew){p.move=p.gas=0;if((p.lipIn??9)<.5&&!p.held&&!p.windup&&!mem.let)loadPad(p,0,0,c);if(p.popNow&&p.held){release(p,c);mem.let=true;}}
  else if(p.surface==='air'){mem.flew=true;p.gas=p.left<.45?p.board?-.9:-.62:0;}
  else{mem.landed??=t;p.gas=t-mem.landed<(p.board?.8:1.2)?p.board?-.9:-.62:0;}
}
export const moveById=id=>MOVES.find(m=>m.id===id);
// The builders, for trickmoves.js, which makes a move out of any trick in the trick library.
export {make,snow,steel,slope,keep,balance,weave};
