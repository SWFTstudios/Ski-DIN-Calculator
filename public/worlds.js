/* Four more made-up mountains, each built round one way of moving that is found nowhere else in the game. peaks.js turns these numbers into ground, and
   says what kick, rail, pad, pane and scatter do. worldsview.js draws what is odd about them.
   Cinderhead: a volcano. Vents blow you into the sky and cracks of lava are too hot to stand on.
   Tilt: a pinball table the size of a mountain, at night. A plunger, bumpers, flippers and targets to knock down.
   Low Moon: a third of the pull. Small kickers go a very long way, and jets push you higher.
   Sugarfall: sweets. Fields of jelly throw you back up any way you land, and a cannon does the rest. */
import {roll} from './roam.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return mix(mix(roll(i,j,k),roll(i+1,j,k),u),mix(roll(i,j+1,k),roll(i+1,j+1,k),u),v);};
const steps=(first,every,n)=>Array.from({length:n},(_,k)=>first+k*every);
const track=(id,title,level,from,x)=>({id,title,level,kind:'piste',from,x});
const edge=x=>150*ease((Math.abs(x)-860)/300); // the walls at the two sides of every made-up mountain
const curl=(sway,waves)=>({sway,waves});

/* ---------- the volcano ---------- */
const cinder={lips:steps(560,700,6),long:4960,cone:.33,woods:.25,grade:[14,16,225,6],ink:['#ff4d1f','#ffb21a','#ff2d55','#8bd450','#ff7a1a'],
  tracks:[track('cinerupt','Eruption','double',0,[0,-40,40,-30,20,0]),track('cinglass','Obsidian','black',70,[230,420,540,440,250,50]),track('cinthroat','Dragon’s Throat','black',-70,[-230,-430,-560,-470,-240,-50]),track('cinash','Ash Road','green',130,[440,690,830,720,520,320])],
  finale:{id:'cinfurnace',title:'The Furnace',level:'black',kind:'piste'},
  wall:(s,x)=>-30+120*Math.abs(2*noise(s/420,x/150,11)-1)**.8+22*(noise(s/90,x/80,12)-.5)+edge(x), // sharp ridges of old lava
  dish:(t,s,d)=>t===2?9*Math.min(1.6,(d/30)**2)*ease((s-330)/120)*(1-ease((s-3800)/120)):0, // the throat is a gully with walls to ride up
  lifts:[['Cinder Gondola','gondola',4710,-180,125,-120],['Ember Chair','chair_lift',3290,-940,1660,-960]],
  plan({lips,tracks,across,place,kick,rail,pad,pane,scatter,sights,blocks,pads}){
    const vent=(t,k,d,off,up=15)=>pad(t,k,d,off,{kind:'vent',r:3.4,up,tall:11}), rock={colour:'#2a2733',glass:true,w:.62};
    // Eruption: every flat between two jumps has holes that blow.
    kick(0,0,'L',0,'First tremor',1);for(const [i,o] of [-9,0,9].entries())vent(0,0,330+i*34,o,14);kick(0,1,'L',-10);kick(0,1,'M',10);vent(0,1,330,0,18);kick(0,2,'XL',0,'Pyroclast',2);for(const o of [-10,10])vent(0,2,350,o);
    kick(0,3,'XL',0,'Over the fissure',3);for(let i=0;i<4;i++)vent(0,3,300+i*42,i%2?7:-7,15+i);kick(0,4,'XL',9,'Magnitude nine',3);rail(0,4,-60,-18,200,{name:'Fault line',rise:6,colour:'#ff4d1f',ember:true,...curl(6,1)});
    // Obsidian: black glass bridges over the lava.
    rail(1,0,-40,0,170,{name:'Black glass',rise:4,...rock,...curl(5,1)});kick(1,1,'L',9);rail(1,1,-45,-9,190,{name:'Cooling crust',rise:5,...rock,...curl(-5,1)});rail(1,2,-60,0,260,{name:'Bridge of glass',rise:9,...rock,...curl(8,1.5)});vent(1,2,370,0);
    kick(1,3,'XL',0,'Shatterpoint',1,{pane:2.3,glass:{name:'Obsidian window',kind:'glass',colour:'#ff7a1a'}});for(const [i,o] of [-7,7].entries())rail(1,4,-50+i*12,o,170,{name:i?'Ember rail':'Cinder rail',rise:4,colour:i?'#ffb21a':'#ff4d1f',ember:true,...curl(i?3:-3,1)});
    // Dragon's Throat: a gully with teeth, breathing fire from below.
    kick(2,0,'M',0,'Into the throat');for(let k=0;k<4;k++){for(let i=0;i<3;i++)vent(2,k,290+i*48,[-8,8,0][(i+k)%3],13+k);kick(2,k+1,k%2?'XL':'L',0,['Swallow','Fire breath','Tonsils','Coughed up'][k],1+k%2);}
    // Ash Road: a first visit. The lava stops short of it.
    for(const k of [0,1,3,4])kick(3,k,'S',k%2?8:-8,'Cinder cone');vent(3,1,340,9,10);vent(3,3,340,-9,10);rail(3,2,-40,0,90,{name:'Pumice slab',tube:false,box:true,w:1.6,h:.4,colour:'#7b7480'});
    // The Furnace: the lake at the bottom, and one last way over it.
    kick(4,5,'XL',0,'The Furnace',3);kick(4,5,'L',-21);kick(4,5,'M',21);for(const o of [-14,0,14])vent(4,5,350+Math.abs(o),o,17);
    // Cracks across the faces, just past the lips: jump them, or get your feet warm. They stop either side of Ash Road.
    for(const k of [1,2,3,4,5]){const s=lips[k]+36, gap=place(3,s), mid=x=>s+9*Math.sin(x/47+k*2)+5*Math.sin(x/19+k);for(const [from,to] of [[-760,gap-44],[gap+44,1000]])if(to-from>40&&!(k===5&&from>0))pads.push({kind:'lava',s,x:(from+to)/2,mid,across:true,from,to:k===5?70:to,w:13,up:8,colour:'#ff5a1f'});}
    // Rivers run down between the tracks from the crater.
    for(const [a,b,k] of [[2,0,0],[0,1,1],[1,3,2]]){const mid=s=>(place(a,s)+place(b,s))/2+10*Math.sin(s/60+k)+5*Math.sin(s/23);let from=0;for(let s=420;s<=3900;s+=20){const room=Math.abs(place(a,s)-place(b,s))>120;if(room&&!from)from=s;if(from&&(!room||s===3900)){if(s-from>200)pads.push({kind:'lava',s:(from+s)/2,x:mid((from+s)/2),mid,from,to:s,w:17,up:8,colour:'#ff5a1f'});from=0;}}}
    for(const k of [0,1,2,3]){const s=lips[k]+262, x=place(2,s);sights.push({kind:'fang',s,x,wide:34,tall:30,seed:k});for(const o of [-1,1])blocks.push([s,x+o*34,2.4,18,'Fang']);}
    scatter(58,u=>7+13*u**1.6,(r,i,j)=>({kind:'basalt',tall:r*(1.8+2.4*roll(i,j,54))}));for(const o of sights)if(o.tower)blocks.push([o.s,o.x,o.r*.95,o.r*3,'Basalt']);
    sights.push({kind:'crater',s:60,x:0},{kind:'gate',s:200,x:0,wide:58,tall:17,text:'CINDERHEAD',colour:'#ff4d1f'},{kind:'gate',s:lips[5]-175,x:0,wide:44,tall:24,text:'THE FURNACE',colour:'#ffb21a'});
  }};

/* ---------- the pinball table ---------- */
const tilt={lips:steps(620,600,7),long:5120,cone:.1,woods:0,grade:[14.5,14,205,6],ink:['#ff2bd6','#19e3ff','#ffe14d','#4dff88','#ff5a3c'],
  tracks:[track('tilttable','Main Table','double',0,[0,0,-40,40,-20,20,0]),track('tiltleft','Left Orbit','black',90,[200,330,400,430,330,220,50]),track('tiltright','Right Orbit','black',-90,[-190,-215,-225,-215,-210,-200,-50]),track('tiltout','Outlane','green',170,[420,600,680,700,610,500,310])],
  finale:{id:'tiltdrain',title:'The Drain',level:'black',kind:'piste'},
  wall:(s,x)=>-6+16*noise(s/300,x/200,21)+edge(x)*1.4, // a table: nearly flat from side to side, with a high rim
  dish:(t,s,d)=>t===1||t===2?7*Math.min(1.5,(d/30)**2)*ease((s-300)/100)*(1-ease((s-4000)/140)):0, // the orbits are banked lanes
  lifts:[['Coin Slot Gondola','gondola',4840,200,155,50],['Extra Ball Chair','chair_lift',3410,-840,1700,-840]],
  plan({lips,place,kick,rail,pad,pane,scatter,sights,blocks}){
    const bump=(t,k,d,off,i=0)=>pad(t,k,d,off,{kind:'bumper',r:3.3,up:9.5,high:2.6,colour:['#ff2bd6','#19e3ff','#ffe14d'][i%3]}), wire={wire:true,w:.7}, down=(t,k,d,n,name='Drop target')=>{for(let i=0;i<n;i++)pane(t,k,d,(i-(n-1)/2)*5.4,{kind:'target',w:4.6,h:3.4,name,pay:100,colour:['#ff2bd6','#ffe14d','#19e3ff','#4dff88','#ff5a3c'][i%5]});};
    const nest=(t,k,d,wide=10)=>{for(const [i,[a,b]] of [[0,0],[26,-wide],[26,wide],[54,0]].entries())bump(t,k,d+a,b,i);};
    // Everybody starts on the plunger.
    pad(0,0,-300,0,{kind:'boost',w:15,l:150,to:27,push:16,plunger:true});
    kick(0,0,'L',0,'Skill shot',2,{pane:2.5,glass:{name:'Skill shot',kind:'target',pay:500}});nest(0,0,290);kick(0,1,'L',-10);kick(0,1,'L',10);down(0,1,300,5);nest(0,1,345);kick(0,2,'XL',0,'Ramp shot',2);nest(0,2,290,12);nest(0,2,390,8);
    kick(0,3,'XL',-10,'Left flipper',2,{flipper:1});kick(0,3,'XL',10,'Right flipper',0,{flipper:-1});down(0,3,320,7);kick(0,4,'XL',0,'Multiball',3);nest(0,4,300);nest(0,4,395);kick(0,5,'XL',0,'Jackpot',1,{pane:2.4,glass:{name:'Jackpot',kind:'target',pay:1000}});down(0,5,310,5,'Bonus target');
    // The orbits: long wires that swing right round the lane.
    rail(1,0,-50,0,200,{name:'Wire ramp',rise:5,...wire,...curl(9,1)});nest(1,0,300,8);kick(1,1,'L',0,'Spinner lane',1);bump(1,1,320,0);rail(1,2,-60,0,280,{name:'Habitrail',rise:8,...wire,...curl(12,1.5)});kick(1,3,'XL',0,'Orbit shot',2);nest(1,3,300,8);rail(1,4,-60,16,240,{name:'Return wire',rise:6,...wire,...curl(-7,1)});kick(1,4,'L',-10);kick(1,5,'L',0);
    kick(2,0,'L',0,'Slingshot',1);bump(2,0,310,-7,1);bump(2,0,330,7,2);rail(2,1,-60,0,240,{name:'Corkscrew wire',rise:6,...wire,...curl(-11,1.5)});kick(2,2,'XL',0,'Loop shot',2);down(2,2,320,4);rail(2,3,-60,0,270,{name:'Upper wire',rise:9,...wire,...curl(9,2)});nest(2,3,330,8);kick(2,4,'XL',0,'Kickback',1);rail(2,5,-50,0,170,{name:'Last wire',rise:4,...wire,...curl(4,1)});
    // The Outlane: easy targets and one bumper at a time.
    for(const k of [0,2,4,5])kick(3,k,'S',k%4?8:0,'Easy ramp');for(const k of [0,1,3])down(3,k,300,3,'Easy target');bump(3,2,320,10);bump(3,4,320,-10);rail(3,1,-40,-9,90,{name:'Chrome slide',tube:false,box:true,w:1.6,h:.4,colour:'#b9c4d6'});rail(3,3,-40,0,90,{name:'Chrome slide',tube:false,box:true,w:1.6,h:.4,colour:'#b9c4d6'});
    // The Drain: between the two last flippers.
    kick(4,6,'XL',0,'Between the flippers',3);kick(4,6,'L',-21,'Left flipper',0,{flipper:1});kick(4,6,'L',21,'Right flipper',0,{flipper:-1});nest(4,6,320,14);down(4,6,410,9,'Last ball');
    scatter(70,u=>9+13*u**1.5,(r,i,j)=>roll(i,j,55)<.4?{kind:'ball'}:{kind:'post',tall:r*1.5,hue:roll(i,j,56)});for(const o of sights)if(o.tower)blocks.push([o.s,o.x,o.r*(o.kind==='ball'?.8:1),o.r*2,o.kind==='ball'?'Pinball':'Rubber post']);
    sights.push({kind:'gate',s:200,x:0,wide:58,tall:17,text:'TILT',colour:'#ff2bd6'},{kind:'gate',s:lips[6]-175,x:0,wide:44,tall:24,text:'THE DRAIN',colour:'#ff5a3c'},{kind:'score',s:lips[6]+640,x:60});
    for(const t of [1,2,3])for(const k of [0,2,4])sights.push({kind:'chevrons',s:lips[k]-150,x:place(t,lips[k]-150),colour:['','#19e3ff','#ffe14d','#4dff88'][t]});
  }};

/* ---------- the moon ---------- */
const holes=(()=>{const out=[];for(let i=0;i<46;i++)for(let j=0;j<11;j++){const u=roll(i,j,31), r=16+44*u**2.2;if(roll(i,j,32)<.62)out.push([250+i*106+60*roll(i,j,33),-1100+j*210+130*roll(i,j,34),r]);}return out;})();
let row=-1, close=[];
const crater=(s,x)=>{if(s!==row){row=s;close=holes.filter(([a,,r])=>Math.abs(s-a)<r*1.6);}let y=0;for(const [a,b,r] of close){const e=s-a, f=x-b;if(Math.abs(e)>r*1.6||Math.abs(f)>r*1.6)continue;const d=Math.hypot(e,f)/r;if(d<1.6)y+=r*(d<1?-.2+.3*d**3:.1*(1-ease((d-1)/.6)));}return y;};
const moon={lips:steps(700,1000,5),long:5600,cone:.14,woods:0,hold:430,grade:[12,14,330,4],ink:['#5ee0ff','#ffd34d','#ff6b8b','#7dffb0','#c9a7ff'],
  tracks:[track('moonorbit','Orbit','double',0,[0,-60,50,-40,0]),track('moonrocket','Rocket Road','black',80,[270,480,540,360,55]),track('moondark','Dark Side','black',-80,[-270,-500,-570,-380,-55]),track('moonwalk','Small Step','green',150,[480,740,830,640,330])],
  finale:{id:'moonsea',title:'Silent Sea',level:'black',kind:'piste'},
  wall:(s,x)=>-14+50*noise(s/380,x/260,35)+9*(noise(s/90,x/90,36)-.5)+edge(x),
  dents:(s,x)=>s<240||s>4950?0:crater(s,x),
  lifts:[['Shuttle Gondola','gondola',5350,-280,132,-150],['Crater Chair','chair_lift',3970,-840,1760,-840]],
  plan({lips,across,tracks,place,kick,rail,pad,pane,scatter,sights,blocks}){
    const jet=(t,k,d,off,up=9)=>pad(t,k,d,off,{kind:'jet',r:3.2,up,tall:16,name:'Air jet'}), white={colour:'#eef2f8',w:.8};
    // Orbit: medium kickers that go for a quarter of a kilometre.
    kick(0,0,'M',0,'Lift-off',2);kick(0,1,'L',0,'Low orbit',3);jet(0,1,560,0);jet(0,1,640,8);pad(0,2,-250,0,{kind:'boost',w:11,l:150,to:33,push:14,name:'Mass driver'});kick(0,2,'L',0,'Mass driver',4);jet(0,2,600,-7);kick(0,3,'XL',0,'Escape velocity',4);
    // Rocket Road: ride the hull of a rocket that never left.
    rail(1,0,-50,0,220,{name:'The rocket',rise:4,...white,hull:'rocket'});kick(1,1,'M',10);rail(1,1,-50,-10,220,{name:'Fuel line',rise:4,colour:'#ffd34d',...curl(5,1)});for(const i of [0,1,2])jet(1,1,560+i*60,[-7,7,0][i]);rail(1,2,-60,0,300,{name:'Launch tower',rise:12,colour:'#ff6b3d',...curl(6,1)});kick(1,3,'M',0,'Stage two',2,{pane:3,glass:{name:'Solar panel',kind:'solar',colour:'#2f62ff'}});
    // Dark Side: from crater to crater on jets of air.
    for(let k=0;k<4;k++){kick(2,k,k%2?'M':'S',0,['One hop','Blackout','No signal','Far side'][k],1+k%2);for(let i=0;i<3;i++)jet(2,k,500+i*66,[0,-8,8][(i+k)%3],8+k);}
    // Small Step: low and slow for a first visit.
    for(const k of [0,2])kick(3,k,'S',0,'Small step');rail(3,1,-40,0,110,{name:'Solar wing',tube:false,box:true,w:2.2,h:.45,colour:'#2f62ff'});jet(3,1,580,0,6);rail(3,3,-40,0,110,{name:'Solar wing',tube:false,box:true,w:2.2,h:.45,colour:'#2f62ff'});
    kick(4,4,'XL',0,'One giant leap',5);kick(4,4,'M',-20);kick(4,4,'S',20);
    for(const [i,k] of [0,1,2,3].entries()){const s=lips[k]+500, x=place(1,s)-60;sights.push({kind:'lander',s,x,seed:i});blocks.push([s,x,3.4,7,'Lander']);}
    for(const [k,t,o] of [[1,3,-70],[2,2,-75],[3,0,95]]){const s=lips[k]+520, x=place(t,s)+o;sights.push({kind:'domes',s,x,seed:k});blocks.push([s,x,15,12,'Dome'],[s+4,x+24,9,8,'Dome']);}
    scatter(96,u=>5+15*u**2,(r,i,j)=>({kind:'boulder',tall:r*(.8+.8*roll(i,j,54))}));for(const o of sights)if(o.tower)blocks.push([o.s,o.x,o.r*.9,o.r,'Moon rock']);
    sights.push({kind:'planet',s:0,x:0},{kind:'gate',s:200,x:0,wide:58,tall:17,text:'LOW MOON',colour:'#5ee0ff'},{kind:'gate',s:lips[4]-175,x:0,wide:44,tall:24,text:'SILENT SEA',colour:'#c9a7ff'});
  }};

/* ---------- the sweets ---------- */
const sugar={lips:steps(600,620,7),long:5224,cone:.2,woods:0,grade:[14.5,14.5,215,6],ink:['#ff4fa0','#ff3344','#7c5cff','#25c39a','#ff9a2e'],
  tracks:[track('sugrush','Jelly Drop','double',0,[0,-50,30,-60,30,-30,0]),track('sugcane','Candy Cane Lane','black',80,[220,380,460,420,330,210,50]),track('sugpop','Popping Candy','black',-80,[-220,-400,-520,-470,-350,-200,-50]),track('sugmilk','Milk Run','green',150,[430,620,720,690,590,480,310])],
  finale:{id:'sugjar',title:'The Cookie Jar',level:'black',kind:'piste'},
  wall:(s,x)=>-26+92*Math.sin(Math.PI*noise(s/330,x/210,41))**1.4*noise(s/520,x/420,42)*1.5+edge(x), // round scoops
  lifts:[['Gumball Gondola','gondola',4990,-160,125,-150],['Lollipop Chair','chair_lift',3550,-840,1700,-860]],
  plan({lips,place,kick,rail,pad,pane,scatter,sights,blocks}){
    const jelly=(t,k,d,off,l,w=15,up=11,i=0)=>pad(t,k,d,off,{kind:'jelly',l,w,up,high:.7,colour:['#ff3d7f','#ffa31a','#5fd14b','#9a5cff','#ff5a3c'][i%5]}), wafer=(t,k,d,off,n=3)=>{for(let i=0;i<n;i++)pane(t,k,d+i*9,off,{kind:'wafer',w:9,h:6,name:'Wafer wall',colour:'#e8b877'});};
    const cane={cane:'#e02235',colour:'#fffaf5',w:.62}, mint={cane:'#25a06a',colour:'#fffaf5',w:.62}, lace={colour:'#d41f3f',w:.5};
    // Jelly Drop: the landing throws you up again.
    kick(0,0,'L',0,'Sugar rush',1);jelly(0,0,72,0,110,20,11,0);jelly(0,0,330,0,34,15,12,1);kick(0,1,'XL',0,'Double dip',2);jelly(0,1,80,0,130,22,12,2);wafer(0,1,330,0);kick(0,2,'L',-10);kick(0,2,'L',10);jelly(0,2,76,-10,110,16,12,3);jelly(0,2,76,10,110,16,12,4);jelly(0,2,340,0,40,16,13,0);
    kick(0,3,'XL',0,'Triple scoop',2);jelly(0,3,80,0,150,22,13,1);pad(0,4,-46,0,{kind:'cannon',r:3.4,v:33,angle:.55,colour:'#ff4fa0',pay:300});jelly(0,4,300,0,50,20,12,2);kick(0,5,'XL',0,'Brain freeze',3);jelly(0,5,84,0,140,22,13,3);
    // Candy Cane Lane.
    rail(1,0,-40,0,170,{name:'Candy cane',rise:4,...cane,...curl(6,1)});kick(1,1,'L',9);rail(1,1,-45,-9,180,{name:'Peppermint stick',rise:5,...mint,...curl(-4,1)});for(const [i,o] of [-8,0,8].entries())rail(1,2,-55+i*14,o,160,{name:['Red cane','Lace','Green cane'][i],rise:3+i,...[cane,lace,mint][i]});wafer(1,2,320,0);rail(1,3,-60,0,280,{name:'The long cane',rise:9,...cane,...curl(10,1.5)});kick(1,4,'XL',0,'Snap it off',2,{pane:2.4,glass:{name:'Wafer wall',kind:'wafer',colour:'#e8b877'}});rail(1,5,-60,0,230,{name:'Strawberry lace',rise:6,...lace,...curl(-12,2)});
    // Popping Candy: gumdrops that spring, close together.
    const drop=(t,k,d,off,i)=>pad(t,k,d,off,{kind:'bumper',drop:true,name:'Gumdrop',r:3.2,up:9,high:2.4,colour:['#ff3d7f','#ffa31a','#5fd14b','#9a5cff','#33c7e8'][i%5]});
    for(let k=0;k<6;k++){if(k===3)pad(2,3,-46,0,{kind:'cannon',r:3.4,v:35,angle:.6,colour:'#7c5cff',pay:300});else kick(2,k,['M','L','L','','XL','XL'][k],0,['Fizz','Crackle','Pop rock','','Sherbet','Sour'][k],k%3);for(let i=0;i<5;i++)drop(2,k,285+i*(k<5?33:25),[0,-9,9,-5,6][(i+k)%5],i+k);}
    // Milk Run: the soft way.
    for(const k of [0,2,4])kick(3,k,'S',0,'Marshmallow');jelly(3,1,310,9,24,9,7,1);jelly(3,3,310,-9,24,9,7,2);wafer(3,2,320,8,2);for(const k of [1,3,5])rail(3,k,-40,0,90,{name:'Chocolate bar',tube:false,box:true,w:1.7,h:.45,colour:'#5a3020',choc:true});
    // The Cookie Jar.
    kick(4,6,'XL',0,'Hand in the jar',3);jelly(4,6,84,0,140,30,13,0);kick(4,6,'L',-23);kick(4,6,'M',23);wafer(4,6,350,0,4);for(const o of [-17,17])jelly(4,6,360,o,40,13,12,o>0?2:3);
    for(let s=300,i=0;s<4300;s+=64,i++)for(const side of [-1,1]){const t=i%2?1:0, r=roll(i,side+2,47);if(r<.35)continue;const S=s+24*r, x=place(t,S)+side*(33+9*roll(i,side+5,47));if([0,1,2,3].some(o=>o!==t&&Math.abs(place(o,S)-x)<33))continue;sights.push({kind:'lolly',s:S,x,tall:9+7*r,hue:roll(i,3,48),seed:i});blocks.push([S,x,.8,11,'Lollipop']);}
    for(const [t,k] of [[0,1],[0,3],[2,2],[1,4]])sights.push({kind:'donut',s:lips[k]+262,x:place(t,lips[k]+262),r:26,seed:k+t});for(const o of sights)if(o.kind==='donut')for(const side of [-1,1])blocks.push([o.s,o.x+side*o.r,5.5,18,'Donut']);
    scatter(66,u=>9+12*u**1.6,(r,i,j)=>({kind:roll(i,j,55)<.5?'cone':'scoop',tall:r*2.4,hue:roll(i,j,56)}));for(const o of sights)if(o.tower)blocks.push([o.s,o.x,o.r*.95,o.r*2,'Ice cream']);
    sights.push({kind:'gate',s:200,x:0,wide:58,tall:17,text:'SUGARFALL',colour:'#ff4fa0'},{kind:'gate',s:lips[6]-175,x:0,wide:44,tall:24,text:'THE COOKIE JAR',colour:'#ff9a2e'});
  }};
export const WORLDS={cinder,tilt,moon,sugar};
