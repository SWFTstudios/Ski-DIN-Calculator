/* The Mall: closing time at the biggest shopping centre in the world, all downhill, from the rooftop car park to the way out. Seven floors with a steep
   escalator slope between each. The whole right side was shut years ago, and behind it, for whoever breaks a wall, are the back rooms.
   level.js turns this plan into ground, stock.js fills it, mallview.js draws it. Distances are metres; s runs down the hill and x to the left of it. */
import {level, noise} from './level.js';
import {stock} from './stock.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const T=170, END=T+3640, LONG=4338, WALL=378; // WALL: where the shop fronts along both sides stand
const RED='#ff3b4e', GOLD='#ffc21a', SKY='#29b6ff', MINT='#28d17c', PINK='#ff4fa3', PLUM='#9b5cff', ORANGE='#ff7a1a', DUST='#7fa39a', YELLOW='#e6d36a';
/* The floors, top to bottom, then the two places you find by themselves: the closed wing and the back rooms. */
export const ROOMS=[
  {from:0,name:'ROOFTOP PARKING',colour:ORANGE,small:['cone','trolley','wet','trolley'],big:['cars','cars','crate','cars']},
  {from:T+430,name:'FASHION FLOOR',colour:PINK,small:['bag','mannequin','sneaker','bag'],big:['sneaker','lipstick','bag','perfume']},
  {from:T+960,name:'FOOD COURT',colour:RED,small:['cup','burger','donut','fries'],big:['burger','cup','icecream','donut','fries','pizza']},
  {from:T+1430,name:'FOUNTAIN HALL',colour:SKY,small:['duck','coin','plant','bag'],big:['plant','gumball','sofa','plant']},
  {from:T+2060,name:'THE ARCADE',colour:PLUM,small:['pin','coin','dice','pin'],big:['cabinet','claw','joystick','cabinet','gumball']},
  {from:T+2640,name:'EVERYTHING MUST GO',colour:GOLD,small:['bag','tv','mannequin','trolley'],big:['tv','sofa','bag','washer']},
  {from:T+3140,name:'THE WAY OUT',colour:MINT,small:['trolley','bag','cup','coin'],big:['plant','gumball','bag','cars']},
  {name:'THE CLOSED WING',colour:DUST,small:['mannequin','wet','crate','mannequin'],big:['crate','deadplant','sofa','cabinet','crate']},
  {name:'THE BACK ROOMS',colour:YELLOW,small:['chair','wet','chair','phone'],big:['crate']}
];
export const CLOSED=7, BACK=8;
const from=knots=>knots.map(([s,x,o])=>[T+s,x,o]);
const WAYS=[
  {id:'mallrace',title:'Black Friday',level:'blue',kind:'piste',course:'race',peak:'',ink:RED,knots:from([[0,0,{w:38,l:4,r:4,a:0}],[210,68,{w:30,l:8,r:8}],[440,-55,{w:28,l:10,r:10}],[650,-84,{w:24,l:14,r:14}],[860,30,{w:26,l:14,r:14}],[1060,82,{w:28,l:8,r:8}],
    [1250,10,{w:32,l:6,r:6}],[1420,54,{w:30,l:6,r:8}],[1580,98,{w:28,l:8,r:8}],[1750,62,{w:28,l:8,r:8}],[1910,-10,{w:30,l:8,r:8}],[2090,-80,{w:28,l:12,r:12}],[2270,10,{w:28,l:10,r:10}],[2440,86,{w:28,l:12,r:12}],[2640,30,{w:30,l:8,r:8}],
    [2820,-60,{w:24,l:14,r:14}],[3000,-66,{w:24,l:14,r:14}],[3170,0,{w:36,l:6,r:6,a:0}],[3420,0,{w:42,l:5,r:5,a:0}],[3640,0,{w:46,l:4,r:4,a:0}]])},
  {id:'mallslope',title:'Window Shopping',level:'blue',kind:'piste',course:'slope',peak:'',ink:PINK,knots:from([[0,-30,{w:30,l:4,r:4}],[190,-135,{w:24,l:8,r:8}],[430,-205,{w:34,l:7,r:7,a:0}],[900,-208],[1380,-203],[1750,-205,{w:30,a:0}]])},
  {id:'mallpipe',title:'Down the Drain',level:'blue',kind:'pipe',course:'pipe',peak:'',ink:SKY,flat:true,knots:from([[1745,-205,{w:30,l:6,r:6,a:0}],[2180,-205,{a:0}]])},
  {id:'mallair',title:'Escalator to Nowhere',level:'black',kind:'piste',course:'air',peak:'',ink:GOLD,knots:from([[2175,-205,{w:30,l:7,r:7,a:0}],[2700,-205,{w:32,a:0}],[2900,-185,{w:28}],[3220,-130,{w:28,l:5,r:5}],[3520,-25,{w:34}]])},
  {id:'mallwild',title:'The Closed Wing',level:'black',kind:'bowl',course:'wild',peak:'',ink:DUST,knots:from([[0,30,{w:28,l:4,r:4}],[230,150,{w:24,l:6,r:8}],[480,205,{w:30,l:10,r:-5}],[800,185,{w:26,l:-6,r:10}],[1120,235,{w:26,l:10,r:10}],[1500,195,{w:32,l:12,r:-5}],[1850,240,{w:24,l:14,r:14}],[2200,190,{w:32,l:-6,r:8}],[2600,235,{w:26,l:12,r:12}],[2950,195,{w:28,l:6,r:6}],[3280,130,{w:28}],[3560,20,{w:34}]])},
  {id:'mallkids',title:'Stroller Lane',level:'green',kind:'piste',peak:'',ink:MINT,knots:from([[0,-64,{w:24,l:4,r:4}],[190,-222,{w:20,l:3,r:6}],[430,-318,{w:19,l:5,r:8}],[780,-302],[1100,-326],[1450,-302],[1800,-326],[2150,-302],[2500,-326],[2850,-300],[3180,-250],[3440,-110,{w:26}],[3600,-45,{w:32}]])},
  // Shortcuts. They have no names on the map: you find them.
  {id:'xvent',ink:GOLD,knots:from([[470,-62,{w:14,l:7,r:7}],[600,-26,{w:11,l:8,r:8}],[730,-14],[850,24,{w:15,l:6,r:6}]])},
  {id:'xfount',ink:GOLD,knots:from([[1330,28,{w:16,l:5,r:5}],[1450,-36,{w:13,l:6,r:6}],[1580,-58],[1710,-44],[1880,2,{w:16}]])},
  {id:'xclaw',ink:GOLD,knots:from([[2080,-78,{w:15,l:8,r:8}],[2210,-94,{w:12,l:9,r:9}],[2350,-58],[2510,12],[2650,28,{w:16}]])},
  {id:'xsale',ink:GOLD,knots:from([[2655,28,{w:16,l:6,r:6}],[2800,50,{w:13,l:9,r:9}],[2960,42],[3120,2,{w:18}]])},
  // The back rooms: yellow walls, humming lamps, and nobody there. One long way round behind the closed wing, one from the race into it.
  {id:'xback',back:true,ink:GOLD,knots:from([[470,205,{w:13,l:5,r:5}],[610,268,{w:9,l:5,r:5}],[760,302],[1000,304],[1240,304],[1440,270],[1590,212,{w:15}]])},
  {id:'xwrong',back:true,ink:GOLD,knots:from([[1080,82,{w:13,l:5,r:5}],[1200,124,{w:9,l:5,r:5}],[1330,164],[1450,192,{w:15}]])}
];
// How far a spot is from the middle of the back rooms.
const BEHIND=WAYS.filter(w=>w.back).map(w=>w.knots);
const behind=(s,x)=>Math.min(...BEHIND.map(k=>{let e=1e9;for(let i=1;i<k.length;i++){const [a,b]=[k[i-1],k[i]], c=b[0]-a[0], d=b[1]-a[1], u=clamp(((s-a[0])*c+(x-a[1])*d)/(c*c+d*d),0,1);e=Math.min(e,Math.hypot(a[0]+c*u-s,a[1]+d*u-x));}return e;}));
export const roomAt=(s,x=0)=>{
  if(s>T+500&&s<T+1590&&x>70&&behind(s,x)<13)return BACK;
  if(x>140&&s>T+400&&s<T+3060)return CLOSED;
  let i=0;while(i<6&&s>=ROOMS[i+1].from)i++;return i;
};

function plan(tools){
  const {at,of,kick,rail,pad,pane,pipe,edge,clear,sights,blocks,lights,dark}=tools, R='mallrace', S='mallslope', W='mallwild', K='mallkids';
  const {big,pair,signs,strings,hang,walls,fill}=stock(tools,{WAYS,ROOMS,roomAt,RACE:R,T,END,LONG,WALL,skip:(s,x)=>roomAt(s,x)>=CLOSED});
  /* ---------- what you ride ---------- */
  const three=[-19,0,19];
  for(const [i,off] of three.entries())rail(S,T+500,80,{off,name:['Clothes rail','Catwalk','Coat hanger'][i],colour:['#c6cedb',PINK,GOLD][i],...(i===1?{tube:false,box:true,w:1.6,h:.4}:{}),rise:i*1.2});
  for(const [i,off] of three.entries())kick(S,T+690,['S','M','S'][i],{off:off*1.02,colour:[SKY,PINK,GOLD][i]});
  rail(S,T+850,96,{off:-17,name:'Lunch counter',colour:RED,tube:false,box:true,w:1.6,h:.4});rail(S,T+850,96,{off:17,name:'Drinking straw',colour:RED,cane:true,w:.6,rise:3});rail(S,T+865,70,{off:0,name:'Baguette',tube:false,box:true,w:1.4,h:.5,colour:ORANGE});
  kick(S,T+1050,'M',{off:-13,colour:GOLD});kick(S,T+1050,'M',{off:13,colour:RED,ring:1});
  rail(S,T+1210,120,{off:-16,name:'Shop window',colour:SKY,glass:true,w:.65,rise:5,out:2});rail(S,T+1210,120,{off:16,name:'Balcony rail',colour:'#c6cedb',rise:4,out:2});
  kick(S,T+1450,'L',{name:'Bed department',colour:PINK,ring:2});
  pipe('mallpipe',T+1840,230,{name:'Down the Drain'});
  kick('mallair',T+2420,'XL',{name:'Escalator to nowhere',ring:3});kick('mallair',T+3010,'M',{name:'Mind the step',ring:1});

  kick(R,T+140,'M',{name:'Barrier up',ring:1,colour:ORANGE});rail(R,T+290,70,{off:12,name:'Trolley park',colour:'#c6cedb',rise:2});
  kick(R,T+418,'L',{off:-8,name:'Down the escalator',ring:2,colour:PINK});kick('xvent',T+650,'S',{name:'Air vent'});rail(R,T+640,96,{off:8,name:'Catwalk',colour:PINK,tube:false,box:true,w:1.4,h:.4,rise:2});
  kick(R,T+945,'L',{off:-11,name:'Food fight',ring:2,colour:RED});kick(R,T+945,'M',{off:14,colour:GOLD});
  rail(R,T+1120,90,{off:-10,name:'Hot dog',colour:ORANGE,rise:3});rail(R,T+1290,80,{off:12,name:'Ketchup line',colour:RED,rise:3});
  kick(R,T+1428,'M',{off:-8,name:'Make a wish',ring:1,colour:SKY});kick('xfount',T+1520,'M',{name:'Behind the fountain',ring:1,colour:SKY});
  rail(R,T+1620,96,{off:-9,name:'Balcony rail',colour:'#c6cedb',glass:true,w:.65,rise:4});
  kick(R,T+2045,'L',{off:-8,name:'Insert coin',ring:2,colour:PLUM});kick(R,T+2045,'M',{off:16,colour:MINT});
  rail(R,T+2230,84,{off:10,name:'High score',colour:MINT,rise:3});kick('xclaw',T+2400,'M',{name:'The claw',colour:PLUM});rail(R,T+2440,86,{off:-9,name:'Bowling lane',colour:GOLD,tube:false,box:true,w:1.6,h:.4,rise:2});
  kick(R,T+2630,'L',{off:-10,name:'Half price',ring:1,colour:GOLD});rail(R,T+2870,90,{off:0,name:'The queue',colour:GOLD,rise:4});kick('xsale',T+2900,'S',{name:'Jump the queue'});
  kick(R,T+3290,'XL',{name:'No refunds',ring:3,colour:MINT});kick(R,T+3290,'M',{off:-27,colour:RED});kick(R,T+3290,'M',{off:27,colour:SKY});
  for(const [w,s,z,o,n] of [[W,420,'M',0,'Under the shutter'],[W,900,'L',0,'Dead escalator'],[W,1330,'M',-8,'Lights out'],[W,1990,'L',0,'Nobody’s home'],[W,2420,'M',0,'Lost and found'],[W,2790,'M',0,'Fire exit']])kick(w,T+s,z,{off:o,name:n,wild:true,colour:DUST});
  for(const [w,s,d,o,n] of [[W,690,90,8,'Dead rail'],[W,1690,90,-8,'Hanging pipe'],[W,2230,84,9,'Dust rail']])rail(w,T+s,d,{off:o,name:n,colour:DUST,rise:3});
  for(const [d,o] of [[560,-7],[1280,7],[1960,-7],[2660,7]])kick(K,T+d,'S',{off:o,name:'First jump',colour:[PINK,RED,PLUM,GOLD][d/700|0]});for(const [d,o] of [[900,7],[2300,-7]])rail(K,T+d,60,{off:o,name:'Wide bench',tube:false,box:true,w:1.6,h:.4,colour:GOLD});
  // Beds throw you up, arcade bumpers too, and the moving walkways push you on.
  for(const [w,s,o,c] of [[W,1160,8,DUST],[R,1880,14,PINK],[R,780,0,PINK],[W,2090,-6,DUST],['xfount',1660,0,SKY]])pad(w,T+s,o,{kind:'jelly',w:13,l:17,up:10,most:15,high:1.1,colour:c,name:'Trampoline'});
  for(const [w,s,o] of [[R,2170,8],[R,2380,-10],['xclaw',2280,3],[R,3110,-18]])pad(w,T+s,o,{kind:'bumper',r:3.4,up:9,most:13,high:2.4,colour:PLUM,name:'Bonus'});
  for(const [w,s,l,to] of [['xsale',2740,30,19],['xsale',2830,30,19],['xsale',3010,30,22],[R,3135,30,26],['mallair',2330,34,26]])pad(w,T+s,0,{kind:'boost',w:9,l,push:9,to});
  // Sale banners and shop windows to go through, and walls that only look like walls.
  for(const [w,s,c] of [[R,270,ORANGE],['mallair',2230,GOLD],[R,2740,GOLD],[R,3500,MINT],[S,330,PINK]])pane(w,T+s,0,{kind:'sale',colour:c,w:w===R?22:20,h:9,name:'Everything must go',pay:150});
  for(const [w,s] of [[R,560],[W,600],['xfount',1400],[W,1560]])pane(w,T+s,0,{kind:'glass',colour:w===W?'#9db8b0':SKY,w:18,h:8,name:'Shop window',pay:150});
  for(const [w,s] of [['xvent',500],['xclaw',2115],['xsale',2690]])pane(w,T+s,0,{kind:'closed',colour:RED,w:16,h:3.2,name:'Staff only? Not today',pay:200});
  for(const [w,s] of [['xback',528],['xback',1545],['xwrong',1125],['xwrong',1410]])pane(w,T+s,0,{kind:'wall',colour:YELLOW,w:20,h:8.6,name:s<1200?'Wrong door':'You got out',pay:300});

  /* ---------- landmarks ---------- */
  // The back rooms are closed in, 24 metres at a time.
  for(const [id,a,b] of [['xback',530,1545],['xwrong',1127,1410]])for(let s=a;s<b;s+=24){const list=[];for(let q=s;q<=Math.min(b,s+24)+.01;q+=6){const [p,x,way]=at(id,T+Math.min(q,b));const w=of(id).w(T+q)+1.6;list.push([p,x,way,w,[-1,1].map(k=>edge(p-k*Math.sin(way)*(w+1),x+k*Math.cos(way)*(w+1))>1.2)]);}sights.push({kind:'corridor',s:list[list.length>>1][0],x:list[list.length>>1][1],list,seed:s-a});for(const [p,x,way,w,open] of list)for(const k of [-1,1])if(open[k>0?1:0])for(const d of [0,3])blocks.push([p-k*Math.sin(way)*(w+1.3)+d*Math.cos(way),x+k*Math.cos(way)*(w+1.3)+d*Math.sin(way),1.2,9,'Wall']);
    for(let q=s+3;q<Math.min(b,s+24);q+=6){const [p,x]=at(id,T+q);if((q-a-3)/6%9!==3)lights.push({s:p,x,up:8.6,colour:'#fff3b0',power:1,reach:14,kind:'strip'});}}
  // Over the closed wing hangs what is left of its low ceiling.
  for(let q=T+430;q<T+3040;q+=40){const list=[];for(let u=q;u<=q+40.1;u+=10){const [p,x,way]=at(W,u);list.push([p,x,way,of(W).w(u)+32]);}sights.push({kind:'canopy',s:list[2][0],x:list[2][1],list,seed:q});if(q/40%3<1)lights.push({s:list[2][0],x:list[2][1],up:22,colour:'#b8ffe6',power:.8,reach:34,kind:'strip'});}
  // Boards all along the wing, wherever no way comes through: closed for a refit that never happened.
  for(let q=T+430;q<T+3040;q+=60){const list=[];for(let s=q;s<q+60;s+=12){const x=138+6*Math.sin(s/70), c=[-6,-3,0,3,6];if(c.every(d=>edge(s+d,x)>3&&clear(s+d,x,1.2))&&behind(s,x)>16){list.push([s,x]);for(const d of c)blocks.push([s+d,x,.9,11,'Wall']);}}if(list.length)sights.push({kind:'boards',s:q+30,x:138,list,seed:q});}
  // Escalators beside the runs wherever the floor drops.
  for(const o of ROOMS.slice(1,7))for(const x of [-262,-152,-24,128,300]){const s=o.from+18;if([-44,-20,0,20,44].every(d=>edge(s+d,x)>5.5&&clear(s+d,x,5))&&behind(s,x)>22){sights.push({kind:'escalator',s,x,r:5,tall:10,dead:roomAt(s,x)===CLOSED});for(let d=-40;d<=40;d+=10)blocks.push([s+d,x,4,5,'Escalator']);}}
  sights.push({kind:'fountain',s:T+1580,x:18,r:24,tall:40});blocks.push([T+1580,18,23,30,'Fountain']);
  pair('models',R,700,34,9,{foot:4});pair('models',W,1250,19,8,{foot:3,dead:true});pair('scanner',R,3560,20,4,{foot:2});pair('scanner',K,330,14,4,{foot:2});pair('neon',R,2330,34,10,{foot:3});pair('neon','mallair',2260,28,8,{foot:3});
  big('tower',T+1180,-120,11,46,{of:'burger'});big('tower',T+1100,-20,10,38,{of:'donut'});big('tower',T+1330,120,9,34,{of:'icecream'});big('carousel',T+1770,-110,18,24);big('elevator',T+1450,118,9,58);big('elevator',T+1700,-120,9,58);
  big('ferris',T+2300,-128,24,54);big('ferris',T+2560,130,20,46);big('bowling',T+2130,104,14,28);big('elevator',T+2900,110,9,50);big('carousel',T+3380,-150,17,22);big('tower',T+3330,140,10,40,{of:'bag'});big('tower',T+600,60,9,34,{of:'sneaker'});big('tower',T+740,120,9,32,{of:'bag'});
  /* ---------- light: every lamp there is, for whoever draws light and shade ---------- */
  const lamp=(s,x,up,colour,power,reach,kind)=>lights.push({s,x,up,colour,power,reach,kind});
  for(let s=T-150;s<LONG-40;s+=60)for(const k of [-1,1])if(roomAt(s,k*365)===CLOSED){if(Math.round(s/60)%3===0)lamp(s,k*(WALL-14),14,'#a8ffe0',.5,40,'broken');}else lamp(s,k*(WALL-12),8,['#ffe7b8','#ffd3e6','#d3ecff'][Math.abs(Math.round(s/60))%3],1.2,70,'window');
  lamp(T+1580,18,14,'#7fe0ff',2,80,'fountain');for(const [s,x] of [[2330,17],[2330,-17],[2260,-205],[2300,-128],[2560,130],[2130,104]])lamp(T+s,x,14,s%20?PINK:PLUM,1.6,60,'neon');
  // The closed wing is dim, and the back rooms have only their own lamps.
  dark.push({s0:T+400,s1:T+3060,x0:140,x1:WALL+20,level:.45});
  signs();strings('Lamp post');hang(['balloon','banner','star','lamp']);walls('shops');
  for(const o of sights)if(o.kind==='string'&&!o.flags)for(const [s,x] of o.ends)if(roomAt(s,x)<CLOSED)lamp(s,x,15,'#fff0cf',.9,34,'post');else;else if(o.kind==='lamp'&&roomAt(o.s,o.x)<CLOSED)lamp(o.s,o.x,o.up,'#ffe9b8',1.4,60,'chandelier');
  fill();
}
const wild=(s,x)=>{const in_=ease((s-60)/300)*(1-.8*ease((s-END+150)/250));return (3+12*noise(s/120,x/90,31)**1.3+5*(noise(s/50+9,x/45,32)-.5)-5*ease((Math.abs(x)-330)/40))*in_;};
// Every floor is gentle, and drops to the next one.
const HILL=[[0,6],[T-20,8],[T+130,14],...ROOMS.slice(1,7).flatMap(({from:s},i)=>[[s-50,14],[s-14,25],[s+52,25],[s+96,i===5?13:13.5]]),[T+3400,12],[END-60,6],[END+120,3],[LONG+1200,4]];
export const mall=()=>level({long:LONG,wide:456,hill:HILL,ways:WAYS,lifts:[['Glass Lift','gondola',3600,300,200,340],['Bargain Lift','gondola',3180,-130,1960,90]],wild,woods:()=>0,plan});
