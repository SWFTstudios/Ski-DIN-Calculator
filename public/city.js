/* Foundry Hill: a made-up city district for street skiing and snowboarding, built up the way crews build a street for an event. Only numbers in here:
   the street, stairs, rails, walls and what stands on them. cityview.js draws the houses, urbanview.js the rest. The place is ours, no real city,
   building, event or logo. What real events do, with sources, is in docs/city-streets.md: a new row every 12 to 20 metres, five or more lines side by
   side, neighbours 1.2 to 3.2 m apart so you can swap between them, no two next to each other alike, and the biggest thing last with everybody round it.
   The stairs are the easy, broad kind in front of public buildings: steps 15.2 cm (6 in) high and 35.6 cm (14 in) deep, about 23 degrees. The usual
   building rule allows up to 17.8 cm (7 in) high and asks for at least 27.9 cm (11 in) deep, but on those a rider at street speed only flies past the rail.
   Handrails stand 86 to 92 cm (34 to 36 in) over the edge of the steps and start level, on the ground above. The streets between fall 3 to 5 degrees,
   which brings a rider who just stands there to each spot at 6 to 8.5 m/s, 13 to 19 mph. Nothing in here changes how fast you go. */
import {put,dressing} from './urban.js';
export const RISE=.152, TREAD=.356, HALF=13, STEEP=Math.atan(RISE/TREAD)*180/Math.PI;
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const PUSH=.5; // degrees more than drawn, so that somebody who hits everything on the way still carries their speed into the next thing
export const RUNUP=12, WAY=-8, SLANT=11; // metres before a spot where you set off for it, where the way round the stairs begins, and how steep that is
export const ALLEY=[-10.7,-8.5];         // the lane down the side that stays open from top to bottom
const STEEL='#59636f', PAINT='#26303a', GRANITE='#9b9a96', RED='#c4392b', BLUE='#2a5f9e', YELLOW='#d8a21b', GREEN='#2f7d5b', PINK='#d5447f';
// How wide each shape is, for setting them out in a row.
const WIDE={flatbar:.1,deck:.5,ledge:.6,pad:2.2,pipe:.32,twin:1.4,stacked:1.6,closeout:.1,twist:2.6,rainbow:.2,gaps:.1,jam:.2,battleship:2.3,barrier:.6,table:1.5,bin:1.3,tomb:.1,roof:1.5,updown:.1,train:2.5,cabs:1.7,serpent:1.4,bigski:1,piano:2,record:4.6,beam:.4};

function lay(){
  const line=[[-60,60*Math.tan(4*rad)],[0,0]], stairs=[], ways=[], lips=[], features=[], spots=[], crossings=[], blocks=[], shut=[];let s=0, y=0;
  const road=(m,deg)=>{if(deg<6)deg+=PUSH;s+=m;y-=m*Math.tan(deg*rad);line.push([s,y]);};
  const rail=(name,from,x,pts,more={})=>features.push({kind:'rail',name,s:from-.6,x,bare:true,street:true,w:.07,colour:STEEL,level:pts,...more});
  const lip=(to,x,h=.5)=>lips.push({to,x,h,run:3.6,w:.62});
  const spot=(name,sub,to,x)=>spots.push({name,sub,s:Math.max(4,to-RUNUP),x,to});
  const add=(kind,name,at,x,size,colour)=>features.push(...put(kind,name,at,x,size,colour));
  /* One row across the street: [shape, name, size, colour] from the right side to the left, spread evenly between `from` and `to`. Every second one starts
     a little later, so what you see from above is a zigzag and not a grid. */
  function row(at,list,from=-7.2,to=8.6,shift=3.6){
    const room=(to-from-list.reduce((n,[k])=>n+WIDE[k],0))/(list.length-1);let x=from;
    list.forEach(([kind,name,size,colour],i)=>{add(kind,name,at+(i%2?shift:0),Math.round(100*(x+WIDE[kind]/2))/100,size,colour);x+=WIDE[kind]+room;});
  }
  // A wall ride against the houses on the left, and one on a container out in the street that faces the other way.
  const wall=(name,at,{x=11,...size}={},colour)=>add('wallride',name,at,x,{side:1,close:14,long:8,h:3.4,...size},colour);
  /* A set of stairs. `flights` lists how many steps in each, with `flat` metres of landing between. `on` lists what goes down it, from the right to the left:
     [what, name, x, how high, more]. Every rail follows the edge of the steps, level over the landings. `past` is how far it goes on, level, after the
     last step, `up` how far it kicks up at the very end and `before` how early it starts. */
  function steps(name,sub,flights,flat,on){
    const top=s, high=y, mine=[], bend=[[top,high]];
    flights.forEach((n,i)=>{if(i){s+=flat;line.push([s,y]);bend.push([s,y]);}mine.push({s,y,n});s+=n*TREAD;y-=n*RISE;line.push([s,y]);bend.push([s,y]);});
    stairs.push({name,top,end:s,high,low:y,flights:mine,from:WAY,to:HALF});
    ways.push({s:top,y:high,from:-HALF,to:WAY});
    for(const [what,title,x,h,{past,up=0,before,...more}={}] of on){
      const ledge=what==='ledge', a=top-(before??(ledge?3:2.6)), over=past??(ledge?.9:.45), end=s-a+over, low=y-high+h;
      const pts=[[0,h],...bend.map(([p,q])=>[p-a,q-high+h]),...(up?[[end-1.3,low],[end-.3,low+up*.75],[end,low+up]]:[[end,low]])];
      rail(title,a,x,pts,ledge?{w:.55,box:true,solid:true,ledge:true,h,colour:GRANITE,...more}:{colour:PAINT,h,...(what==='tube'?{w:.2,tube:true}:what==='deck'?{w:.42,box:true}:{}),...more});
      if(!ledge)lip(a-.45,x,h-.06);
    }
    spot(name,sub,top,on.find(o=>o[0]==='rail')[2]);
    line.push([s+=9,y]); // level ground to land on
  }
  const cross=()=>{crossings.push(s+6);road(12,3.2);};

  // The drop-in: down a ramp from a tower, into the first rows.
  road(18,3);features.push(...put('tower','The tower',-3,0,{h:2.3,width:8.4,deck:9,run:8.5}));
  { const a=s;spot('Rail Garden','Two rows of six',a+3,-2.9);
    row(a+3,[['twin','Garden twins',{long:7},RED],['flatbar','Red bar',{long:7}],['ledge','Garden ledge',{long:6}],['stacked','Garden stack',{long:8},BLUE],['pad','Garden pad',{long:4.4}],['pipe','Yellow pipe',{long:6}]]);
    row(a+17,[['closeout','Garden closeout',{long:6}],['ledge','Bench',{long:6}],['twist','The twist',{long:10}],['flatbar','Green bar',{long:7},GREEN],['rainbow','Rainbow',{long:8}],['deck','Blue box',{long:7}]],-7.2,7.2);
    wall('Garden wall',a+16);road(36,4.7); }
  line.push([s+=5,y]);
  steps('Corner Five','5 stairs, 7 ways down',[5],0,[['ledge','Corner hubba',-6.9,.36],['rail','Corner handrail',-4.8,.86],['rail','Corner low bar',-3,.6,{colour:RED,past:3.5}],['ledge','Corner ledge',-.6,.36,{past:3}],['rail','Corner twin right',1.7,.62,{colour:YELLOW}],['rail','Corner twin left',3,.62,{colour:YELLOW}],['deck','Corner box',5.4,.42,{colour:BLUE,past:4}],['rail','Corner closeout',7.6,.7,{colour:PINK,past:2.5,up:.45}]]);
  { const a=s;road(15,4.4);row(a+1,[['flatbar','Kerb bar',{long:6}],['gaps','Gap to gap',{long:4.2,n:2,air:2.1}],['table','Picnic tables',{n:2}],['updown','Kerb up and over',{long:7.5},GREEN],['ledge','Planter',{long:6,w:.9}],['pipe','Drain pipe',{long:6}]]);}
  cross();
  { // Sound check: play your way over a piano, spin on a record.
    const a=s+.5;spot('Sound Check','A piano and a record',a+1,-4.2);
    row(a+1,[['flatbar','Mic stand',{long:7},RED],['piano','The piano'],['pipe','Tone arm',{long:7}],['record','The record'],['closeout','Speaker cable',{long:6}]],-6.4,8.4,2);road(20,4.6); }
  { // The square in front of the bank: short rails in rows, each row between the last one's.
    const a=s+.5;spot('Bank Plaza','Swap your way through',a,-7);
    const kinds=[['flatbar',{long:4.6},RED],['ledge',{long:4.6}],['flatbar',{long:4.6},YELLOW],['deck',{long:4.6},BLUE],['pipe',{long:4.6},GREEN]];
    for(let r=0;r<4;r++)for(let i=0;i<6;i++){const [k,size,c]=kinds[(i*2+r*3)%5];add(k,`Plaza ${r+1}.${i+1}`,a+r*7.4,-7+(r%2)*1.35+i*2.7,{...size,h:[.38,.34,.4][(i+r)%3]},c);}
    wall('Bank wall',a+12,{x:11.4,close:9,h:3.8});road(35.5,3.8); }
  { const a=s;add('container','Red container',a+3,-.6,{side:-1,close:20},RED);
    row(a+2,[['barrier','Road barrier',{long:6}],['flatbar','Lane bar',{long:7},GREEN]],-7.2,-4.9);row(a+2,[['closeout','Kicker bar',{long:6}],['ledge','Loading ledge',{long:7}],['flatbar','Yard bar',{long:7},YELLOW],['bin','Bin',{long:2.4}]],3.7,11);
    road(20,4.4); }
  { // Rush hour: taxis you ride over, and a ski for somebody very tall.
    const a=s;spot('Traffic Jam','Over three taxis',a+4,-2.1);
    row(a+4,[['ledge','Bus lane',{long:7}],['cabs','Traffic jam'],['flatbar','Lane divider',{long:8},YELLOW],['bigski','The big ski'],['pipe','Exhaust pipe',{long:7},GREEN]],-6.8,7.4,1.5);road(29,4.6); }
  line.push([s+=5,y]);
  steps('Library Ten','10 stairs, 8 ways down',[10],0,[['rail','Library low bar',-6.8,.6,{colour:YELLOW}],['rail','Library handrail',-5,.88],['ledge','Library hubba',-2.8,.36],['tube','Library pipe',-.6,.62,{colour:GREEN,past:3}],['rail','Library twin right',1.4,.86,{colour:RED}],['rail','Library twin left',2.7,.86,{colour:RED}],['ledge','Library ledge',5,.36,{past:4}],['rail','Library closeout',7.1,.7,{colour:PINK,past:2.6,up:.5}]]);
  { const a=s;road(26,4.3);wall('Library wall',a-4,{x:11.2,close:14});
    row(a+2,[['stacked','Up or down',{long:7},BLUE],['jam','Bent bollard',{long:4}],['battleship','Battleship',{long:10}],['flatbar','Kiosk bar',{long:7},RED],['ledge','Kiosk ledge',{long:7}]],-7.2,7);
    row(a+16,[['ledge','Low wall',{long:6}],['twin','Bus stop twins',{long:7},YELLOW],['closeout','Bus stop closeout',{long:6}],['roof','Cafe roof'],['flatbar','Cafe bar',{long:7},GREEN],['pipe','Cafe pipe',{long:7}],['deck','Blue plank',{long:6}]]);}
  cross();
  { const a=s;road(21,3.4);
    row(a+1,[['barrier','Works barrier',{long:6}],['flatbar','Works bar',{long:7}],['tomb','Works tombstone',{long:7}],['ledge','Works ledge',{long:6}],['twist','Snake eyes',{long:10}],['bin','Green bin',{long:2.4}]],-7.2,9.6);}
  line.push([s+=5,y]);
  steps('The Sixteen','8 stairs, landing, 8 stairs',[8,8],4.5,[['ledge','Sixteen hubba',-7,.36],['rail','Down-flat-down',-4.8,.9],['rail','Low down-flat-down',-3.2,.62,{colour:RED}],['ledge','Double ledge',-1,.36,{past:3}],['rail','Sixteen twin right',1.3,.88,{colour:YELLOW}],['rail','Sixteen twin left',2.7,.88,{colour:YELLOW}],['tube','Sixteen pipe',4.8,.62,{colour:GREEN}],['deck','Sixteen box',6.9,.5,{colour:BLUE,past:3}],['rail','Sixteen closeout',9,.8,{colour:PINK,past:2.5,up:.5}]]);
  { const a=s;road(37,4);wall('Mural wall',a+2,{x:11.6,close:15,h:4});
    add('container','Blue container',a+4.5,-3.4,{side:-1,close:22},BLUE);row(a+4,[['twin','Yard twins',{long:7},RED],['ledge','Yard ledge',{long:7}],['closeout','Yard closeout',{long:6}]],2.4,7.4);
    row(a+24.5,[['flatbar','Chain bar',{long:7},YELLOW],['deck','Chain box',{long:7}],['gaps','Two steps',{long:4.4,n:2,air:2.2}],['pad','Yard pad',{long:4.4}],['stacked','Chain stack',{long:8},GREEN],['pipe','Chain pipe',{long:7}]]);}
  { // Loading dock: a flat deck, a wall 1.2 m high, and a pile of snow pushed up against it to land on.
    line.push([s+=8,y]);const edge=s, high=y;spot('Loading Dock','A drop, or one of six rails',edge-3,-3);
    s+=.25;y-=1.2;line.push([s,y]);ways.push({s:edge,y:high,from:-HALF,to:WAY});blocks.push({s:edge,y:high,low:y,from:WAY,to:HALF});road(11,9);
    const a=edge-3, drop=m=>-Math.tan(9*rad)*m, dock=(name,x,h,long,more)=>{rail(name,a,x,[[0,h],[4,h],[long,h+drop(long-4)]],{colour:YELLOW,h,w:.08,...more});if(h>.45)lip(a-.9,x,.35);};
    dock('Dock low bar',-6.6,.38,8,{colour:RED});dock('Dock rail',-3.4,.6,9);dock('Dock twin right',-.9,.6,9,{colour:GREEN});dock('Dock twin left',.5,.6,9,{colour:GREEN});dock('Dock box',3.4,.4,8,{w:.45,box:true,colour:BLUE});dock('Dock high rail',6,.72,10);dock('Dock pipe',8.4,.4,8,{w:.3,tube:true,colour:PINK}); }
  line.push([s+=6,y]);
  { const a=s;road(24,3.2);
    row(a+3,[['ledge','Alley ledge',{long:8}],['stacked','Alley stack',{long:8},BLUE],['barrier','Alley barrier',{long:6}],['twin','Alley twins',{long:8},RED],['closeout','Alley closeout',{long:6}],['battleship','Second battleship',{long:10}]]); }
  { // The night train never left. Up the snow onto its roof, or down the back of the serpent.
    const a=s;spot('Night Train','Ride the roof',a+8,.4);
    row(a+8,[['flatbar','Platform edge',{long:9},YELLOW],['serpent','The serpent'],['train','The night train'],['bigski','Second ski',{long:11},PINK],['ledge','Platform bench',{long:8}]],-7,7.6,0);road(38,4.3); }
  { const a=s+1;spot('Garage Ramp','Long and fast',a,-7); // down the ramp of a car park
    row(a,[['pipe','Garage pipe',{long:12}],['ledge','Garage ledge',{long:13}],['twist','Garage twist',{long:12}],['flatbar','Garage rail',{long:13},YELLOW],['twin','Garage twins',{long:12},GREEN],['deck','Garage box',{long:12}]],-7.2,7.2);
    wall('Garage wall',a+8,{x:11.2,close:11});road(24,4.6); }
  line.push([s+=8,y]);
  { const a=s-6;road(12,2.6);row(a,[['table','Lunch tables',{n:2}],['flatbar','Kerb rail',{long:7},RED],['updown','Up and over',{long:8},PINK],['ledge','Kerb ledge',{long:7}],['gaps','Hop along',{long:4.4,n:2,air:2.2}],['jam','Lamp post',{long:4}]]); }
  cross();
  { const a=s-1.5;road(26,2.8);add('container','Green container',a+6,5.6,{side:1,close:24},GREEN);
    row(a+2,[['stacked','Metro stack',{long:8},PINK],['flatbar','Metro bar',{long:7}],['closeout','Metro closeout',{long:6}],['ledge','Metro bench',{long:7}]],-7.2,1.4);
    row(a+15,[['ledge','Ticket ledge',{long:6}],['twin','Ticket twins',{long:7},YELLOW],['deck','Ticket box',{long:6}]],-7.2,.4,1);
    row(a+17.4,[['flatbar','Ticket rail',{long:5.4},PINK]],3,3,0); }
  line.push([s+=5,y]);
  steps('Metro Stairs','7, 7 and 7 stairs',[7,7,7],2.6,[['ledge','Metro hubba',-7,.36],['rail','Metro kink rail',-4.8,.9],['rail','Metro low kink',-3.2,.62,{colour:RED}],['ledge','Metro ledge',-1,.36,{past:3}],['tube','Metro pipe',1.2,.62,{colour:GREEN}],['rail','Metro twin right',3.3,.88,{colour:YELLOW}],['rail','Metro twin left',4.7,.88,{colour:YELLOW}],['deck','Metro box',7,.5,{colour:BLUE,past:3}]]);
  { const a=s;road(22,3);wall('Metro wall',a-2,{x:11.4,close:14,h:4});
    row(a+3,[['twin','Square twins',{long:7},RED],['ledge','Square ledge',{long:7}],['flatbar','Square bar',{long:7},BLUE],['roof','Shed roof'],['closeout','Square closeout',{long:6}]],-7.2,6.6); }
  { // A beam on a crane, and two walls that lean in on you from both sides.
    const a=s;spot('Crane Yard','A hanging beam and the squeeze',a+6,-3.2);
    row(a+6,[['flatbar','Site bar',{long:8},RED],['beam','Crane beam'],['deck','Site plank',{long:8}]],-6.6,.6,0);
    add('wallride','The squeeze right',a+7,3.4,{side:-1,close:9,long:9,h:3.2},PINK);add('wallride','The squeeze left',a+7,9.6,{side:1,close:9,long:9,h:3.2},GREEN);add('flatbar','Between the walls',a+8,6.5,{long:7},YELLOW);road(32,4); }
  { // The last square: everything at once, inside the crowd.
    const a=s+4;spot('Fountain Square','The last row',a,-7);
    row(a,[['closeout','Fountain closeout',{long:7}],['twin','Fountain twins',{long:9},PINK],['battleship','Flagship',{long:12,w:1.7}],['tomb','Fountain tombstone',{long:9,rise:1.3},PINK],['stacked','Fountain stack',{long:9},YELLOW],['ledge','Fountain ledge',{long:10}]],-7.2,7.4);
    wall('Fountain wall',a+3,{x:11.8,close:15,h:4.2});
    add('container','Last container',a+17,-.8,{side:-1,close:24,h:3.3},PINK);row(a+19,[['jam','Last bollard',{long:4}],['flatbar','Last bar',{long:8},RED]],-7.2,-5);
    row(a+17,[['pad','Manual pad',{long:6}],['flatbar','Last rail',{long:8},GREEN],['ledge','Last ledge',{long:9}]],3.8,8);road(38,2.8); }
  { // The finale: down between the houses to two snow jumps side by side, over a gap, in front of everybody. The hill does the work, so nobody has to push.
    const a=s;road(8,4);road(24,9);const at=s;spot('Rooftop Gap','Two jumps to finish on',at,-2.6);
    const jump=(name,size,x,h,angle,table,land,width)=>features.push({kind:'jump',name,size,s:at,x,h,angle,table,land,width,kick:3,soft:1});
    jump('Rooftop Gap small','S',-4.2,1.1,20,4.5,17,5);jump('Rooftop Gap big','M',3.6,1.7,23,7,17,6.4);
    shut.push([a-2,at+40]);road(10,6);road(24,9);road(8,3); }
  /* What is still open gets short, low things of its own: at least 1.15 m beside whatever stands there and 5.4 m of snow, enough to get ready, before and after it in the same
     line, never on stairs, their run-in, a crossing or where a spot starts. */
  { const taken=features.filter(f=>f.kind!=='jump').map(f=>{const rail=f.kind==='rail', from=f.s+(rail&&!f.ramp?.6:0), long=!rail?f.long||f.deck+f.run||0:f.parts?f.parts.reduce((n,[,m])=>n+m,0):(f.path||f.level).at(-1)[0];
      return rail?[from,f.s+(f.ramp||.6)+long,f.x,(f.look==='twist'||f.curve?.8:0)+f.w/2]:f.kind==='wall'&&f.x>8?[f.s-1,f.s+f.long+1,14,5.4]:f.kind==='tower'?[-9,22,0,20]:[f.s-8,f.s+f.long+9,f.x+1,3.6];});
    shut.push(...stairs.map(f=>[f.top-9.5,f.end+4]),...crossings.map(c=>[c-3.4,c+3.4]),...blocks.map(b=>[b.s-8,b.s+13]));const kinds=[['flatbar',RED,4.8],['ledge',undefined,4.6],['pipe',GREEN,4.8],['flatbar',YELLOW,5.4],['deck',BLUE,4.6],['closeout',PINK,5],['ledge',undefined,5.4],['flatbar',BLUE,4.8]];let n=0;
    for(let at=24;at<s-6;at+=.8)for(let i=0;i<19;i++){const x=Math.round(100*(-7.3+((i*7+Math.round(at/.8)*5)%19)*.9))/100, [kind,colour,long]=kinds[n%kinds.length], w=WIDE[kind]/2, to=at+long;
      if(shut.some(([a,b])=>to>a&&at<b)||spots.some(o=>o.s>at-3&&o.s<to+1&&Math.abs(o.x-x)<w+1)||taken.some(([a,b,y,v])=>{const side=Math.abs(y-x)-v-w;return side<.75?to+5.4>a&&at-5.4<b:side<1.15&&to+.3>a&&at-.3<b;}))continue;
      add(kind,'Street '+({flatbar:'bar',ledge:'ledge',pipe:'pipe',deck:'box',closeout:'kicker'})[kind]+' '+(++n),at,x,{long,h:[.36,.38,.4][n%3]},colour);taken.push([at,to,x,w]);}
  }
  /* Snow shovelled up to the end of every low bar, as crews do, so that a pop that comes a bit early or late still puts you on. It is only as wide as the
     bar, buries nothing beside it, and is left out where the gap to the bar before is the trick. */
  { const rails=features.filter(f=>f.kind==='rail').map(f=>({f,x:f.x,w:f.w/2,a:f.s+(f.ramp||.6),b:f.s+(f.ramp||.6)+(f.parts?f.parts.reduce((n,[,m])=>n+m,0):(f.path||f.level).at(-1)[0]),from:f.s+(f.ramp?0:.6)}));
    for(const o of rails){const h=o.f.h;if(o.f.ramp||o.f.jam||!(h>.2&&h<.5)||lips.some(l=>l.x===o.x&&l.to<=o.a&&l.to>o.a-2))continue;
      const w=o.w+.12, soft=.22, wide=w+soft;let run=2.8;
      for(const q of rails)if(q!==o){const side=Math.abs(q.x-o.x)-q.w;if(side<wide&&q.from<o.a&&q.b>o.a-run-.6)run=Math.min(run,q.b<o.a?o.a-q.b-.6:0);}
      if(run>=1.8)lips.push({to:o.a-.36,x:o.x,h:h+.01,run:run-.36,w,soft});}
  }
  // Half of the thin rails wear a printed board from the steel down to the snow, as at contests, and the tall ones on the stairs are real handrails with bars.
  features.filter(f=>f.kind==='rail'&&!f.box&&!f.tube&&!f.jam&&!f.curve).forEach((f,i)=>{if(f.level){if(f.h>.8)f.bars=true;}else if(i%2)f.skirt=true;});
  const finish=Math.round(s+8);line.push([finish+110,y-(finish+110-s)*Math.tan(.6*rad)],[finish+400,y-4]);
  return {line,stairs,ways,lips,features,spots,crossings,blocks,finish,arches:[19,spots.at(-1).to-26]};
}
export const PLAN=lay();
let kerbs=false;
/* The ground. `line` is the middle of the street with its stairs. Beside every drop a snowed-in ramp goes round it, held up by a wall.
   What you ride on the stairs is the line over the edges of the steps, because skis and boards span two or three of them. */
export function streets(plan=PLAN){
  const STEP=.25, from=-60, n=Math.ceil((plan.finish+400-from)/STEP), raw=new Float64Array(n+1), H=new Float64Array(n+1);let k=1;
  for(let i=0;i<=n;i++){const s=from+i*STEP;while(k<plan.line.length-1&&s>plan.line[k][0])k++;const [a,b]=[plan.line[k-1],plan.line[k]];raw[i]=a[1]+(b[1]-a[1])*clamp((s-a[0])/(b[0]-a[0]),0,1);}
  // Snow fills the corners a little.
  for(let i=0;i<=n;i++){let sum=0;for(let j=-2;j<=2;j++)sum+=raw[clamp(i+j,0,n)]*(3-Math.abs(j));H[i]=sum/9;}
  const main=s=>{const q=clamp((s-from)/STEP,0,n-1.001), i=q|0, t=q-i, a=H[Math.max(0,i-1)], b=H[i], c=H[i+1], d=H[Math.min(n,i+2)];return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));};
  const slant=Math.tan(SLANT*rad);
  const side=(s,x)=>{if(x>WAY)return -1e9;let y=-1e9;for(const w of plan.ways){if(s<=w.s-1||s>w.s+60)continue;y=Math.max(y,w.y-slant*Math.max(0,s-w.s)-.02);}return y;};
  const bump=(s,x)=>{let h=0;for(const l of plan.lips){const d=s-l.to+l.run;if(d<=0||d>l.run+.3)continue;const up=d<l.run?l.h*(d/l.run)**2:l.h*(1-(d-l.run)/.3), e=(Math.abs(x-l.x)-l.w)/(l.soft||.45);h=Math.max(h,up*(1-ease(e)));}return h;};
  const ground=(s,x)=>Math.max(main(s),side(s,x))+bump(s,x);
  return {at:(s,_,x)=>ground(s,x),centre:()=>0,exact:true,
    flights:plan.stairs.flatMap(f=>f.flights),stairsFrom:WAY,tread:TREAD,rise:RISE, // every step for itself, for boots (onfoot.js)
    // Fronts of houses hold you in, and so does a wall that stands higher than you are. You can always ride or fall off the top of one.
    room(s,x,was=x,y=ground(s,was)){
      x=plan===PLAN&&kerbs?clamp(x,-kerb(s,-1)+.4,kerb(s,1)-.4):clamp(x,-HALF+.6,HALF-.6);
      if(x<=WAY+.25&&was>x-1&&side(s,WAY-.01)>Math.max(y,main(s))+.35)return Math.max(x,WAY+.25);
      return x;
    },
    // The walls that hold a ramp up: how high they stand over the stairs at s.
    wall:s=>Math.max(0,side(s,WAY-.01)-main(s)),
    // How far below the skis the snow is drawn, so that the steps show.
    sunk:(s,x)=>{if(x<WAY)return 0;for(const f of plan.stairs)if(s>f.top-.1&&s<f.end)return .2*ease(Math.min((s-f.top+.1)/.25,(f.end-s)/.3));return 0;}
  };
}
/* The event round the course: barriers along both kerbs and across the side streets, people behind them, scaffolding, lights. A wall ride takes the place
   of the barrier. */
export const LAMPS=[];for(let s=-14,i=0;s<PLAN.finish+84;s+=28,i++)for(const k of [-1,1])if(!PLAN.crossings.some(c=>Math.abs(c-s)<9))LAMPS.push([k*(HALF+.7),s+(k>0?0:7),k]);
/* Where the barrier on the left stands: as close to what you ride as it can, further out beside a wall ride. The one on the
   right leaves the lane open, and goes right out to the houses where a ramp leads round some stairs. */
const smooth=out=>out.map((_,i)=>{let n=0,m=0;for(let j=-2;j<=2;j++){const v=out[i+j];if(v!==undefined){n+=v;m++;}}return n/m;});
const NEAR=(()=>{const out=[], wide=f=>f.kind==='rail'?f.w/2:f.wide/2||0;for(let s=-60;s<PLAN.finish+140;s+=2){let x=10;for(const f of PLAN.features){const long=f.kind==='rail'?f.level?.at(-1)[0]??9:f.long||0;if(f.kind==='tower'||s<f.s-7||s>f.s+long+7)continue;x=Math.max(x,f.kind==='wall'&&f.x>8?HALF-.12:f.x+wide(f)+1.5);}out.push(Math.min(HALF-.12,s>PLAN.finish-2?HALF-.12:x));}return smooth(out);})();
const FAR=(()=>{const real=streets(PLAN), out=[];for(let s=-60;s<PLAN.finish+140;s+=2){let open=s<24||s>PLAN.finish-2;for(let d=-6;d<=6;d+=2)if(real.wall(s+d)>.02)open=true;out.push(open?HALF-.12:11.3);}return smooth(out);})();
export const kerb=(s,side)=>{const list=side<0?FAR:NEAR, q=clamp((s+60)/2,0,list.length-1.001), i=q|0;return list[i]+(list[i+1]-list[i])*(q-i);};
kerbs=true;
{ const walls=PLAN.features.filter(f=>f.kind==='wall'&&f.x>8), mid=n=>(PLAN.crossings[n]+PLAN.spots.find(o=>o.s>PLAN.crossings[n]).to)/2;
  const d=PLAN.dress=dressing({length:PLAN.finish+80,width:HALF*2,finish:PLAN.finish,from:12,rows:7,packed:.8,stepped:true,edge:(s,side)=>side>0&&walls.some(f=>s>f.s-1.6&&s<f.s+f.long+1)?null:kerb(s,side),keep:LAMPS.map(([x,s])=>[s,x,.45]),bridges:[[PLAN.crossings[0]-9,5.4],[mid(2),5.8]]});
  for(const t of [...d.towers,...d.speakers])t.x+=t.side*.95;
  d.people=d.people.filter(p=>p.on!==undefined||!(p.row>2&&d.decks.some(o=>o.side===Math.sign(p.x)&&p.s>o.from-.6&&p.s<o.to+.6))&&(Math.abs(p.x)<HALF+2.2||PLAN.crossings.some(c=>Math.abs(c-p.s)<5))&&!d.towers.some(t=>Math.hypot(t.s-p.s,t.x-p.x)<.75)&&!d.speakers.some(t=>Math.hypot(t.s-p.s,t.x-p.x)<.9));
  // People fill the closed side streets too.
  for(const c of PLAN.crossings)for(const side of [-1,1])for(let r=0;r<5;r++)for(let i=0;i<14;i++){const k=Math.sin(c+side*31+r*17+i*7.3)*1e4, u=k-Math.floor(k);if(u<.72)d.people.push({s:c-5+i*.75+u*.3,x:side*(HALF+2.7+r*.8),up:0,face:{s:c-3+4*u,x:0},row:1,way:u,kind:Math.floor(u*97)%5});}
  d.people.sort((a,b)=>a.s-b.s);d.screen.s=PLAN.finish+48;d.deep=HALF+2.4; }

// The spot whose run-in, or whose rails, you are at, so you can try it again.
export const spotAt=(spots,s)=>spots&&spots.findLast(o=>s>=o.s-1)||null;

/* How fast somebody who just stands there comes to each spot's run-in, so a second try starts the way the first one did. */
for(const real=streets(), spots=PLAN.spots, o={v2:1};!o.done;){
  let i=0;for(let s=4;i<spots.length;s++){if(s>=spots[i].s)spots[i++].v=Math.max(2,Math.round(Math.sqrt(o.v2)*10)/10);o.v2=Math.max(4,o.v2+2*(9.81*(real.at(s,0,9)-real.at(s+1,0,9))-.045*9.81-.00357*o.v2));}
  o.done=true;
}
export const CITY={
  name:'Foundry Hill · city streets',
  credit:'A made-up city district. Stairs and handrails are the size of everyday ones. No real city, building or logo.',
  land:{along:true},real:streets(),length:PLAN.finish+90,finish:PLAN.finish,roughness:.12,ramp:0,
  width:[[0,HALF*2],[PLAN.finish+90,HALF*2]],features:PLAN.features,spots:PLAN.spots,
  decor:{city:true,time:'evening',title:'FOUNDRY HILL',lodge:'',signs:[],guns:[],nets:[],dress:PLAN.dress}
};
