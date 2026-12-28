/* Lantern Hollow: a mountain town under deep snow that you ride straight through. Nobody has drawn a line down it. Four rows of houses stand down the hill with a street
   across between each two, so you choose again every time: the main street, narrow lanes, alleys of steps, a lodge, an old cable house, a hotel and a cocoa works with their
   doors open, rows of roofs, warm pools and a frozen stream. Only numbers in here; townview.js draws it. Everything in it is made up.
   `x` counts to your left. The big rooms come from lodgerooms.js, the street furniture from urban.js, and everything a ski fits on has a name. */
import {along,overStairs,sills} from './rooms.js';
import {TREAD} from './city.js';
import {greatHall,stepAlley,roofLine,terraces,creek,box} from './lodgerooms.js';
import {put} from './urban.js';
import {streets} from './newyork.js';
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const HALF=52;
const WOOD='#8a5a34', DARK='#5b3a26', STONE='#8f8a82', RED='#a8322a', GREEN='#2f5a46', BLUE='#27507d', YELLOW='#d8a21b', IRON='#2b333d';

/* What leans on the front of a house. Each has how much room it needs before it (`lead`) and how long it is. `k` is 1 where the street is on the house's left.
   Low things you hop onto. High ones have snow blown up behind them that throws you the last bit, as it does behind the bus stops of New York. */
const rail=(name,s,x,long,h,w,colour,more)=>({kind:'rail',name,s:s-.6,x,colour,parts:[['down',long]],w,h,bare:true,box:true,solid:true,ledge:true,...more});
const banked=(h,run,w,gap=.7)=>({ledge:false,bank:{h:h+.05,run,w,gap}});
const FRONT={
  porch:{lead:5,long:8,make:(s,x,k)=>put('porch','Porch',s,x+k*1,{side:-k},DARK)},
  bench:{lead:3,long:5,make:(s,x,k)=>[rail('Long bench',s,x+k*.55,5,.42,.5,WOOD)]},
  logs:{lead:5,long:6,make:(s,x,k)=>[{...rail('Wood pile',s,x+k*.62,6,.85,.9,'#7b5636',{look:'logs'}),...banked(.85,5,.75,.5)}]},
  sill:{lead:7,long:6,make:(s,x,k)=>[{...rail('Window sills',s,x+k*.24,6,1.05,.4,STONE,{look:'sill',solid:false}),...banked(1.05,6,.7,.55)}]},
  boxes:{lead:3,long:6,make:(s,x,k)=>[rail('Flower boxes',s,x+k*.4,6,.42,.45,GREEN,{look:'sill',solid:false})]},
  balcony:{lead:12,long:8,make:(s,x,k)=>[{...rail('Balcony',s,x+k*.75,8,1.95,1.3,DARK,{look:'balcony',solid:false}),...banked(1.95,11,1.1,.8)}]},
  awning:{lead:13,long:6,make:(s,x,k)=>[{...rail('Shop awning',s,x+k*.8,6,2.25,1.4,RED,{look:'awning',solid:false}),...banked(2.25,12,1.1,.8)}]},
  rack:{lead:3,long:6,make:(s,x,k)=>put('flatbar','Ski rack',s,x+k*.9,{long:6},IRON)},
  car:{lead:5,long:4.6,make:(s,x,k,n)=>put('cabs','Parked car',s,x+k*1.25,{n:1},[RED,BLUE,'#5b6b4a','#c7cbd0'][n%4])},
  trough:{lead:3,long:6,make:(s,x,k)=>[rail('Stone trough',s,x+k*.7,6,.44,.7,STONE)]}
};
const TURN=[['porch','sill','bench','balcony','boxes','car','logs','awning'],['awning','trough','logs','porch','sill','rack','balcony','bench'],['logs','balcony','boxes','sill','porch','trough','car','rack'],['balcony','bench','porch','logs','awning','boxes','sill','trough']];

function lay(){
  const line=[[-60,60*Math.tan(4*rad)],[0,0]], rooms=[], spots=[], features=[], houses=[], halls=[], lamps=[], huts=[], extra=[], crossings=[], alleys=[], pools=[];let s=0, y=0;
  const road=(m,deg)=>{s+=m;y-=m*Math.tan(deg*rad);line.push([s,y]);return s;}, on=p=>along(line,p);
  const spot=(name,sub,from,x,to)=>spots.push({name,sub,s:Math.max(4,from),x,to}), add=(kind,r)=>(rooms.push({kind,...r}),r), F=(...f)=>features.push(...f.flat());
  const A0=road(46,6), A1=road(82,7.5);road(22,3);const B0=s, B1=road(86,7.5);road(22,3);const C0=s, C1=road(90,7.5);road(20,3);const D0=s, D1=road(80,7.5);const green=s;road(30,6);road(70,6.5);road(34,2.5);
  crossings.push([A1,B0],[B1,C0],[C1,D0]);
  const drop=(a,b)=>on(a)-on(b);

  /* A row of houses between x0 and x1, from a to b. `left` and `right` say which sides have a street to furnish. `cut` leaves a gap you can ride through between two of them. */
  let n=0;const row=(x0,x1,a,b,{left=true,right=true,cut=null,size=12.5}={})=>{
    const parts=cut?[[a,cut[0]],[cut[1],b]]:[[a,b]], mine=[];
    for(const [p,q] of parts){const m=Math.max(1,Math.round((q-p)/size));for(let i=0;i<m;i++){const s0=p+(q-p)*i/m, s1=p+(q-p)*(i+1)/m, h={s0,s1,x0,x1,y0:on(s1)-2.5,y1:on(s0)+6.2+2.6*((n*7+3)%5)/4,left,right,n:n++};houses.push(h);mine.push(h);}}
    if(cut)alleys.push([cut[0],cut[1],x0,x1]);
    for(const [k,yes] of [[1,left],[-1,right]]){if(!yes)continue;const face=k>0?x1:x0;let free=a+1, at=0;const used=[], list=TURN[(n+(k>0?0:2))%4], fits=(p,l)=>{for(const h of mine){const q=Math.max(p,h.s0+.4);if(q+l<=h.s1-.3)return [q,h];}return null;};
      // The next thing on the list that stands against one house and has its run-up clear. Something is skipped rather than left standing alone.
      for(let miss=0;miss<list.length;at++){const o=FRONT[list[at%list.length]], got=fits(free+o.lead,o.long);if(!got||got[0]-free-o.lead>6||cut&&got[0]-o.lead<cut[1]&&got[0]>cut[1]&&o.lead>5){miss++;continue;}
        F(o.make(got[0],face,k,got[1].n));used.push([got[0]-o.lead,got[0]+o.long+1]);free=got[0]+o.long+1.6;miss=0;}
      // Where a wall is still bare, the stone foot of the house sticks out far enough to slide.
      for(const h of mine){let p=h.s0+.3;for(const [u,v] of [...used.filter(([u,v])=>v>h.s0&&u<h.s1),[h.s1-.3]]){if(u-p>4.2)F(rail('House step',p+.6,face+k*.26,Math.min(9,u-p-1.2),.42,.42,STONE));p=Math.max(p,v||0);}}}
    return mine;
  };
  const hall=(kind,name,sub,o,spotAt)=>{const r=greatHall({...o,y:on(o.s),drop:drop(o.s,o.s+o.long)});add(kind,r);halls.push({kind,s0:o.s,s1:o.s+o.long,x0:o.x-o.half,x1:o.x+o.half,roofs:r.roofs,floor:r.floor,front:o.front,at:o.at||0});spot(name,sub,o.s-22,o.x+(o.at||0)+(spotAt||0),o.s+3);return r;};
  // Where the floor of a room comes level with the street beside it, so that a side door can stand open there.
  const level=(floor,from,to,long=8)=>{let best=null;for(let p=from;p<to-long;p+=.5){let m=0;for(let d=0;d<=long;d+=1)m=Math.max(m,Math.abs(floor(p+d)-on(p+d)));if(!best||m<best[1])best=[p,m];}return best;};
  const withDoors=(o,sides)=>{const r=greatHall({...o,y:on(o.s),drop:drop(o.s,o.s+o.long)}), doors=[];for(const k of sides){const a=level(r.floor,o.s+14,o.s+o.long-16);if(a[1]<1.3)doors.push([k,a[0],a[0]+8]);}return {...o,doors};};

  /* ---------- the square at the top, where the cable cars come in ---------- */
  F(put('ledge','Fountain rim',21,2,{long:6,w:3.6,h:.36},STONE),put('ledge','Market counter',14,-14,{long:8,w:.9},WOOD),put('table','Market tables',28,-22,{n:3}),put('flatbar','Ski rack by the lift',14,12,{long:7},IRON),put('twin','Queue rails',24,18,{long:8},YELLOW),
    put('ledge','Long bench',16,30,{long:8},WOOD),put('roof','Market stall',26,40,{long:7},RED),put('ledge','Statue steps',30,-36,{long:7,w:1.6,h:.4},STONE),put('barrier','Snow fence',16,-44,{long:7},WOOD),
    {kind:'jump',name:'Snow plough pile',size:'S',s:19,x:-6,h:.8,angle:18,table:2,land:11,width:5,kick:0},{kind:'jump',name:'Heap by the school',size:'S',s:27,x:29.5,h:.8,angle:18,table:2,land:10,width:5,kick:0});
  F(put('shelter','Bus stop roof',22,-30,{long:6},GREEN));
  huts.push([9,-20],[9,23],[9,38],[20,46],[37,-46]);

  /* ---------- first row ---------- */
  row(-52,-42,A0,A1,{right:false});row(-32,-20,A0,A1,{cut:[A0+38,A0+44]});row(24,33,A0,A1,{left:false,right:false});
  spot('Main Street','Porches, awnings and balconies',A0-26,-14,A0+4);spot("Baker's Lane",'Narrow, with things on both sides',A0-24,-37,A0+4);
  F(put('flatbar','Street bar',A0+14,-14,{long:8},RED),put('gaps','Railings',A0+34,-13.4,{n:2,long:6},IRON),put('serpent','Paper dragon',A0+58,-14,{long:14},RED));
  F(put('ledge','Kerb stones',A0+22,-37,{long:8},STONE),put('jam','Bent lamp post',A0+44,-37,{},IRON),put('twin','Cellar rails',A0+62,-37,{long:8},IRON));
  { // The Antler: hearth, dining room, bar and boot room, one below the other.
    const r=hall('antler','The Antler Lodge','Through the front doors, down past the fire',withDoors({s:A0,x:3,half:11,long:82,front:13,sets:[[.24,12],[.5,12],[.74,12],[.92,10]],glass:[-1]},[-1])), [a,b,c,d]=r.corners, X=3;
    F(put('table','Dining tables',A0+7,X-4,{n:3}),rail('Hearth stone',A0+8,X+5,7,.42,1,STONE),overStairs('Antler handrail',a,X),overStairs('Antler stair wall',a,X+8.7,{ledge:true}),
      {...rail('The long bar',a[1][0]+9,X-9,7,1.1,.8,DARK,{look:'bar'}),...banked(1.1,6,.8,.6)},rail('Sofa',a[1][0]+4,X+3.6,6,.44,.9,'#7c4a5a'),overStairs('Dining handrail',b,X+2.5),overStairs('Dining stair wall',b,X-6,{ledge:true}),
      rail('Boot bench',b[1][0]+3.5,X-3,7,.4,.6,WOOD),{...rail('Mantelpiece',b[1][0]+9,X+9.9,5,1.35,.5,STONE,{look:'sill',solid:false}),...banked(1.35,7,.7,.6)},overStairs('Boot room handrail',c,X-2),overStairs('Boot room stair wall',c,X+6,{ledge:true}),
      rail('Ski bench',c[1][0]+3.5,X-.6,5,.4,.6,WOOD),overStairs('Way out handrail',d,X+3),overStairs('Way out wall',d,X-5,{ledge:true}));
  }
  {add('alley',stepAlley({s:A0,x:19,y:on(A0),long:82,drop:drop(A0,A1),name:'Church steps'}));spot('Church steps','60 steps with a wall down each side',A0-24,19,A0+6);}
  const roofs=(name,sub,o)=>{const r=add('roofs',roofLine({...o,y:on(o.s),street:on}));spot(name,sub,o.s-22,o.x,o.s+2);return r;};
  const low=roofs('The low roofs','Up the snow and along the tops',{s:A0,x:42.5,half:9.5,cuts:[17,15],up:2.3,over:2.4});
  low.tops.forEach(([a,b],i)=>F(put('ledge',['Ridge board','Chimney ledge'][i],a+4,45,{long:8},WOOD),put('flatbar',['Washing line','Gutter bar'][i],a+5,39,{long:7},IRON)));

  F(put('cabs','Baker\'s vans',A0+66,45,{n:2},'#c7cbd0'),put('ledge','Yard wall',A0+64,38,{long:9},STONE));

  /* ---------- second row ---------- */
  row(-18,-6,B0,B1,{cut:[B0+40,B0+46]});row(6,18,B0,B1,{left:false});row(27,34,B0,B1,{left:false,right:false,size:11});
  { const r=hall('cable','The Cable House','Old cabins, wheels and work benches',withDoors({s:B0,x:-40,half:12,long:86,front:15,high:7.6,sets:[[.3,13],[.62,13],[.88,13]],glass:[]},[1])), [a,b,c]=r.corners, X=-40;
    F(put('bus','Old cable car',B0+7,X-5,{long:6,h:1.5,w:2.2},RED),rail('Work bench',B0+6,X+6,8,.42,.9,WOOD),put('pipe','Drive shaft',B0+17,X-1.4,{long:7},IRON),overStairs('Cable House handrail',a,X+2),overStairs('Cable House wall',a,X-5,{ledge:true}),overStairs('Cable House far wall',a,X+8,{ledge:true}),
      put('container','Spare parts',a[1][0]+6,X-8.6,{side:-1}),put('rainbow','Haul rope',a[1][0]+8,X+1.5,{long:8},YELLOW),overStairs('Workshop handrail',b,X-2),overStairs('Workshop wall',b,X+7,{ledge:true}),
      put('cabs','Row of snowmobiles',b[1][0]+9,X-4.6,{n:2,h:.6,w:1.2},BLUE),rail('Tool chest',b[1][0]+4,X+3,7,.42,.8,RED),overStairs('Loading handrail',c,X+1),overStairs('Loading ledge',c,X-9,{ledge:true}));
  }
  spot('Smithy Lane','Tight, all the way down',B0-14,-23,B0+4);F(put('ledge','Horse trough',B0+16,-23,{long:7},STONE),put('flatbar','Hitching rail',B0+38,-23.4,{long:8},WOOD),put('gaps','Smithy bars',B0+60,-23,{n:2,long:6},IRON));
  spot('Clock Street','Middle of town',B0-14,0,B0+4);F(put('ledge','Clock tower steps',B0+15,0,{long:7,w:1.4,h:.42},STONE),put('updown','Seesaw rail',B0+36,-.6,{long:8},BLUE),put('stacked','Festival rails',B0+58,0,{long:9,gap:2.6},RED));
  add('alley',stepAlley({s:B0,x:22.5,y:on(B0),long:86,drop:drop(B0,B1),half:4.5,name:'Goat steps',sets:[[.2,12],[.5,14],[.8,12]]}));spot('Goat steps','Three sets, one handrail each',B0-14,22.5,B0+8);
  { const r=add('pools',terraces({s:B0,x:43,y:on(B0),long:86,drop:drop(B0,B1),half:9,n:7}));spot('The warm pools','Seven pools, seven drops',B0-14,43,B0+4);
    r.steps.forEach(([p],i)=>{const g=r.floor(p-5);pools.push({s0:p-9.4,s1:p-1.6,x0:48.4,x1:51.7,y:r.floor(p-9.4)+.42});extra.push(box(p-9.4,p-1.6,48.4,51.7,g-1,r.floor(p-9.4)+.42,'none','Pool',{edge:'Pool rim'}));F(i%2?put('ledge','Pool wall',p-8,42+[-5,3,0][i%3],{long:6,w:.8},STONE):put(['pad','flatbar','ledge'][i/2|0]||'ledge',['Bath house step','Towel rail','Pool bench'][i/2|0]||'Pool wall',p-8,42+[3.5,-4,0][i%3],{long:6,...(i?{}:{w:2,h:.34})},i===2?IRON:STONE));});
  }

  /* ---------- third row ---------- */
  row(-21,-9,C0,C1,{cut:[C0+42,C0+48]});row(36,52,C0,C1,{left:false,size:15});
  { // The roof of the old Grand: up a bank behind the wood store. No sign says so.
    const r=roofs('Behind the wood store','Nobody will tell you what is up there',{s:C0,x:-41,half:11,cuts:[40],up:3.6,bank:16,over:4.5,lean:.075}), [a]=r.tops[0], X=-41;
    F({kind:'jump',name:'Skylight kicker',size:'S',s:a+13,x:X-1,h:.9,angle:20,table:3,land:11,width:5,kick:0},put('rainbow','Chimney rainbow',a+6,X+6,{long:8},YELLOW),put('flatbar','Aerial',a+20,X+6,{long:8},RED),put('ledge','Parapet',a+4,X-7,{long:9,w:.7},STONE),put('roof','Attic roof',a+20,X-7,{long:7},DARK),put('ledge','Last ledge',a+31,X+5,{long:7},STONE));
  }
  spot('Lamplighter Lane','Down behind the shops',C0-14,-25.5,C0+4);F(put('ledge','Coal chute',C0+18,-25.5,{long:7},STONE),put('jam','Bent signpost',C0+38,-25.5,{},RED),put('flatbar','Lane bar',C0+62,-25.5,{long:9},YELLOW));
  spot('Market Street','Tables, benches and a bus stop',C0-14,-3,C0+4);F(put('table','Cafe tables',C0+16,-3,{n:3}),put('piano','Street piano',C0+38,-3,{long:8}),put('twist','Ribbon rails',C0+62,-3,{},RED));
  { const r=hall('hotel','The Snowbound Hotel','Lobby, ballroom, winter garden',withDoors({s:C0,x:15,half:12,long:90,front:14,high:8,lower:5.5,sets:[[.26,13],[.56,13],[.86,13]],glass:[-1,1]},[-1,1])), [a,b,c]=r.corners, X=15;
    F({...rail('Front desk',C0+13,X-6.5,7,1.1,.9,DARK,{look:'bar'}),...banked(1.1,6,.85,.6)},rail('Luggage bench',C0+7,X+4,7,.42,.8,'#7c4a5a'),overStairs('Grand handrail',a,X-1.5),overStairs('Grand stair wall',a,X+5,{ledge:true}),overStairs('Grand far wall',a,X-8,{ledge:true}),
      put('piano','Ballroom piano',a[1][0]+6,X-5,{}),put('table','Banquet table',a[1][0]+8,X+4.5,{n:4}),overStairs('Ballroom handrail',b,X+2),overStairs('Ballroom wall',b,X-6,{ledge:true}),
      rail('Orange tree box',b[1][0]+4,X-5,8,.42,1,GREEN),put('serpent','Garden pipe',b[1][0]+6,X+4,{long:13},IRON),overStairs('Garden handrail',c,X-2),overStairs('Garden wall',c,X+6,{ledge:true}));
  }
  spot('Chapel Lane','Balconies on one side, glass on the other',C0-14,31,C0+4);F(put('gaps','Chapel railings',C0+18,30.6,{n:2,long:6},IRON),put('ledge','Fish pond wall',C0+44,30.4,{long:8},STONE),put('stacked','Trellis',C0+66,30.6,{long:9,gap:2.4},GREEN));

  /* ---------- fourth row ---------- */
  row(-52,-40,D0,D1,{right:false});row(-30,-19,D0,D1,{left:false});row(38,52,D0,D1,{left:false});
  spot('Tanner Lane','Wide enough for two',D0-12,-35,D0+4);F(put('flatbar','Tannery rail',D0+16,-35,{long:8},RED),put('ledge','Dye vat wall',D0+36,-35,{long:8,w:1},STONE),put('closeout','Bent rail',D0+58,-35,{long:7},YELLOW));
  { add('creek',creek({s:D0,x:-14,y:on(D0),long:80,street:on}));spot('The frozen stream','Down between the banks, under the bridges',D0-12,-14,D0+6);
    F(put('pipe','Mill pipe',D0+22,-14,{long:9},IRON),rail('Mooring wall',D0+18,-10.2,8,.42,.6,STONE),rail('Boat landing',D0+38,-17.4,8,.4,.8,WOOD),put('rainbow','Ice arch',D0+40,-12.6,{long:7},BLUE)); }
  spot('Quay Street','Beside the stream',D0-12,-2.5,D0+4);F(put('ledge','Quay wall',D0+14,-6.6,{long:10,w:.7},STONE),put('flatbar','Rope rail',D0+34,-2.6,{long:9},WOOD),put('ledge','Low quay wall',D0+42,-6.6,{long:10,w:.7},STONE),put('gaps','Harbour bars',D0+56,-2.4,{n:2,long:6},IRON));
  { const r=hall('cocoa','The Cocoa Works','Copper pans and long pipes',withDoors({s:D0,x:16,half:12,long:80,front:14,high:7.4,sets:[[.26,13],[.56,13],[.86,12]],glass:[]},[-1,1])), [a,b,c]=r.corners, X=16;
    F(put('pipe','Copper pipe',D0+6,X-4,{long:9},'#b06a3a'),rail('Mixing table',D0+6.5,X+4.5,8,.42,1,STONE),overStairs('Works handrail',a,X+1),overStairs('Works wall',a,X-6,{ledge:true}),put('twist','Twin pipes',a[1][0]+6,X+3,{long:10},'#b06a3a'),rail('Conveyor',a[1][0]+4,X-6,10,.42,.9,IRON),
      overStairs('Packing handrail',b,X-2),overStairs('Packing wall',b,X+6,{ledge:true}),put('table','Packing tables',b[1][0]+8,X-5,{n:3}),rail('Sugar sacks',b[1][0]+4,X+3,6,.44,1,'#c9b48a'),overStairs('Dispatch handrail',c,X+2),overStairs('Dispatch wall',c,X-6,{ledge:true}));
  }
  spot('Sledge Lane','Behind the works',D0-12,33,D0+4);F(put('updown','Sledge ramp',D0+16,32.4,{long:8},WOOD),put('ledge','Works wall',D0+36,31.6,{long:8},STONE),put('flatbar','Lane rail',D0+58,32.4,{long:9},IRON));

  /* ---------- streets across, and the green at the bottom ---------- */
  F(put('ledge','Tram stop bench',A1+4,-29,{long:6},WOOD),put('ledge','Crossing wall',B1+4,36,{long:7},STONE),put('ledge','Signpost bench',C1+3.5,-38,{long:6},WOOD));
  spot('The green','Heaps, pond and bandstand',green-12,-2.5,green+20);
  F({kind:'jump',name:'Sledge hill left',size:'S',s:green+16,x:24,h:1,angle:20,table:3,land:14,width:7,kick:0},{kind:'jump',name:'Sledge hill',size:'S',s:green+18,x:-4,h:1.1,angle:20,table:3,land:14,width:7,kick:0},{kind:'jump',name:'Sledge hill right',size:'S',s:green+16,x:-32,h:1,angle:20,table:3,land:14,width:7,kick:0},
    put('ledge','Park bench',green+20,10,{long:7},WOOD),put('ledge','Park wall',green+24,-18,{long:9},STONE),put('roof','Bandstand roof',green+54,14,{long:7},GREEN),put('serpent','Snow dragon',green+56,-16,{long:16},GREEN),put('twin','Pond rails',green+58,36,{long:9},IRON),put('ledge','Pond wall',green+60,-38,{long:10},STONE),
    put('bigski','Giant ski',green+84,2,{},RED),put('ledge','Curling wall',green+86,24,{long:9},STONE),put('flatbar','Last rail',green+86,-24,{long:9},YELLOW),
    {kind:'rail',name:'Fallen spruce',s:green+30,x:42,colour:'#6f4a30',parts:[['down',10]],w:.42,h:.5,ramp:2.8,tube:true,log:true,jib:true});

  const finish=Math.round(s-8);line.push([finish+110,on(s)-(finish+110-s)*Math.tan(.6*rad)],[finish+400,on(s)-4]);
  const finish_=Math.round(s-8);for(const r of rooms)features.push(...r.features);
  for(const f of features)if(f.kind==='rail')f.street=true; // short pieces on single posts, as in any street
  for(const f of features)if(f.kind==='rail'&&f.box&&f.solid&&!f.look)f.look=f.colour===STONE||f.level?'step':'bench';
  // The market: a stall wherever one fits without standing on anything you ride, or in anybody's way in.
  const clear=(p,x,r)=>!features.some(f=>p>f.s-(f.bank?.run||5)-r&&p<f.s+(f.kind==='rail'?f.parts?.[0][1]||9:17)+r+1&&Math.abs(f.x-x)<(f.w||f.width||1)/2+r+1)&&!huts.some(([a,b])=>Math.hypot(a-p,(b-x)*.8)<5.4)&&!spots.some(o=>Math.abs(o.x-x)<r+1.9&&p>o.s-3&&p<o.to+6);
  const tree=[25,9.5];huts.push(tree);const stall=(p,x)=>{if(clear(p,x,1.7))huts.push([p,x]);};for(let p=8;p<32;p+=5.5)for(let x=-46+3.5*((p|0)%3);x<48;x+=8)if(Math.abs(x)>5||p>12)stall(p,x);
  for(const [a,b] of crossings)for(let x=-44+a%9;x<48;x+=21)stall((a+b)/2+((x|0)%2?3:-3),x);for(let p=green+9;p<green+44;p+=7)for(const x of [-47,-39,39,47])stall(p,x+((p|0)%2));
  huts.splice(huts.indexOf(tree),1);extra.push(box(tree[0]-1.6,tree[0]+1.6,tree[1]-1.6,tree[1]+1.6,on(tree[0])-1,on(tree[0])+9,'none','Christmas tree',{edge:false}));
  for(const h of houses)extra.push({s0:h.s0,s1:h.s1,x0:h.x0,x1:h.x1,y0:h.y0,y1:h.y1,look:'none',what:'House',edge:false});
  for(const [p,x] of huts)extra.push(box(p-1.1,p+1.1,x-1.6,x+1.6,on(p)-1.5,on(p)+2.7,'none','Hut'));
  // Footbridges over the stream, high enough to ride under with your arms up.
  const bridges=[D0+31,D0+60].map(p=>({s0:p,s1:p+2.6,x0:-19,x1:-9,y:on(p)+2.1}));for(const b of bridges)extra.push(box(b.s0,b.s1,b.x0,b.x1,b.y,b.y+.35,'none','Footbridge'));
  // The low walls round the roofs, and the houses under them.
  const roofRooms=rooms.filter(r=>r.kind==='roofs');for(const r of roofRooms)for(const l of r.lanes)for(const [a,b] of r.tops)for(const c of [l.x0,l.x1]){if(Math.abs(c)>HALF-1)continue;for(let p=a;p<b-.1;p+=6){const q=Math.min(b,p+6);extra.push(box(p,q,c-.2,c+.2,on(q)-2,r.floor(p)+.5,'stone','Roof edge',{cap:true,edge:'Roof edge'}));}}
  rooms.push({kind:'town',lanes:[],flights:[],features:[],lights:[],gaps:[],solids:extra});
  /* Sills and mouldings along every bare wall, on snow that has drifted against it: low sill, higher sill, then a long moulding up by the first floor. */
  const DRIFT=.42, drifts=[], ground=(p,x)=>{for(const r of rooms)for(const l of r.lanes)if(p>=l.s0&&p<l.s1&&x>=l.x0&&x<l.x1)return along(l.line,p);return on(p);}, solids=rooms.flatMap(r=>r.solids), far=f=>f.parts?f.parts.reduce((m,[,l])=>m+l,0):(f.level||f.path)?.at(-1)[0]||(f.table||0)+(f.land||0)+4;
  [...halls.flatMap(h=>[[h.s0,h.s1,h.x0,-1],[h.s0,h.s1,h.x1,1]]),...houses.flatMap(h=>[...(h.left?[]:[[h.s0,h.s1,h.x1,1]]),...(h.right?[]:[[h.s0,h.s1,h.x0,-1]])])].filter(w=>Math.abs(w[2])<HALF-1).sort((a,b)=>a[2]-b[2]||a[0]-b[0])
    .reduce((all,w)=>{const l=all.at(-1);if(l&&l[2]===w[2]&&l[3]===w[3]&&w[0]-l[1]<.1)l[1]=w[1];else all.push([...w]);return all;},[]).forEach(([a,b,x,face],i)=>{
      const lo=Math.min(x,x+face), hi=Math.max(x,x+face), free=(p,q)=>ground(q,x+face*.8)<ground(p,x+face*.8)&&ground(p+3,x+face*.8)<ground(p,x+face*.8)&&!features.some(f=>q>f.s-(f.bank?.run||1)&&p<f.s+far(f)+2&&f.x+(f.w||f.width||1)/2>lo&&f.x-(f.w||f.width||1)/2<hi)&&!solids.some(o=>o.what!=='House'&&q>o.s0-1&&p<o.s1+3&&o.x1>lo+.3&&o.x0<hi-.05&&(face>0?o.x1>x+.35:o.x0<x-.35)&&o.y0<ground(p,x+face)+3)
        &&!rooms.some(r=>r.gaps.some(g=>q>g[0]-1&&p<g[1]+1&&Math.abs(g[2]-x)<1)||r.flights.some(l=>q>l.s-1&&p<l.s+l.n*TREAD+1&&x+face>l.x0&&x+face<l.x1));
      const mine=sills({s0:a,s1:b,x:x+face*.2,face,from:i%2,y:p=>ground(p,x+face*.8)+DRIFT,clear:free});extra.push(...mine);
      for(const w of mine){const d=drifts.at(-1);if(d&&d.n===i&&w.s0-d.s1<7)d.s1=w.s1;else drifts.push({n:i,x:x+face*.2,face,s0:w.s0,s1:w.s1,h:DRIFT,run:2.3});}
    });
  // Lamps on the corners of the streets, clear of everything you ride.
  const busy=(p,x)=>spots.some(o=>Math.abs(o.x-x)<1.8&&p>o.s-2&&p<o.to+8)||rooms.some(r=>r.gaps.some(g=>p>g[0]-4&&p<g[1]+6&&Math.abs(g[2]-x)<5))||features.some(f=>p>f.s-(f.bank?.run||4)-1&&p<f.s+20&&Math.abs(f.x-x)<(f.w||f.width||1)/2+1.4)||extra.some(b=>p>b.s0-1&&p<b.s1+1&&x>b.x0-.5&&x<b.x1+.5)||halls.some(h=>p>h.s0-1&&p<h.s1+1&&x>h.x0-.6&&x<h.x1+.6);
  for(let p=6;p<green;p+=13)for(const x of [-41,-33,-19,-9.2,-5,5,24,35])if(!busy(p,x)&&!rooms.some(r=>r.lanes.some(l=>p>l.s0-1&&p<l.s1+1&&x>l.x0-1&&x<l.x1+1))&&!lamps.some(l=>Math.hypot(l[0]-x,l[1]-p)<11)){lamps.push([x,p]);extra.push(box(p-.08,p+.08,x-.08,x+.08,on(p)-.5,on(p)+4.2,'none','Lamp post',{edge:false}));}
  spots.sort((a,b)=>a.s-b.s);
  return {half:HALF,line,rooms,spots,crossings,features,drifts,houses,halls,huts,lamps,alleys,pools,tree,bridges,finish,green,rowsAt:[[A0,A1],[B0,B1],[C0,C1],[D0,D1]],lanes:rooms.flatMap(r=>r.lanes),flights:rooms.flatMap(r=>r.flights),solids:rooms.flatMap(r=>r.solids),lights:rooms.flatMap(r=>r.lights),gaps:rooms.flatMap(r=>r.gaps)};
}
export const PLAN=lay();
export const REAL=streets(PLAN);
// How fast somebody who just stands there comes to each spot's run-in.
{let v2=1, i=0;for(let s=4;i<PLAN.spots.length&&s<PLAN.finish;s++){while(i<PLAN.spots.length&&s>=PLAN.spots[i].s)PLAN.spots[i++].v=clamp(Math.round(Math.sqrt(v2)*10)/10,2,9);v2=Math.max(4,v2+2*(9.81*(REAL.at(s,0,-3)-REAL.at(s+1,0,-3))-.045*9.81-.00357*v2));}}
export const TOWN={
  name:'Lantern Hollow',
  credit:'A mountain town that does not exist. The hill, the houses and every name on them are made up.',
  land:{along:true},real:REAL,length:PLAN.finish+90,finish:PLAN.finish,roughness:.1,ramp:0,
  width:[[0,HALF*2],[PLAN.finish+90,HALF*2]],features:PLAN.features,spots:PLAN.spots,
  groves:[[PLAN.green+8,PLAN.finish-10,40,51,7],[PLAN.green+8,PLAN.finish-10,-51,-42,7],[PLAN.green+36,PLAN.green+80,-31,-24,8],[PLAN.green+36,PLAN.green+80,22,30,8],[PLAN.finish+20,PLAN.finish+80,-50,-22,6.5],[PLAN.finish+20,PLAN.finish+80,22,50,6.5],[-40,PLAN.finish+70,78,118,9.5],[-40,PLAN.finish+70,-118,-78,9.5]],
  decor:{city:true,hollow:true,time:'evening',title:'LANTERN HOLLOW',lodge:'',signs:[],guns:[],nets:[]}
};
