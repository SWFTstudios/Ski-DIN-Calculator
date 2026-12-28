/* New York under deep snow: a piece of city with no set way through it. Five ways lie side by side and every crossing joins them all, so you choose again each time:
   the avenue, a block of buildings you ride straight through, Stoop Street behind it, a plaza over a subway station on one side, and a bus depot under a hidden park on the
   roofs on the other. Only numbers in here; newyorkview.js draws it. A dream of the city, not a map: everything in it is made up. Rooms come from rooms.js.
   Across, from your right to your left: plaza and station (EDGE to WEST), the avenue (WEST to WALL), the buildings (WALL to EAST), Stoop Street (EAST to BACK), depot and roofs (BACK to HALF). */
import {along,office,hallStairs,stairwell,lobby,carPark,bridge,shed,station,roofs,boxed,overStairs,lipsFor} from './rooms.js';
import {RISE,TREAD} from './city.js';
import {put} from './urban.js';
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const HALF=68, EAST=24, WEST=-24, WALL=-8, BACK=36, MID=(EAST+WALL)/2, WIDE=(EAST-WALL)/2; // half the width of it all, the edges of the blocks, and the middle and half width of a building

function lay(){
  const rooms=[], spots=[], crossings=[], features=[], towers=[], add=(kind,r)=>(rooms.push({kind,...r}),r);
  const down=(m,deg)=>m*Math.tan(deg*rad), line=[[-60,60*Math.tan(4*rad)],[0,0]];let s=0, y=0;const road=(m,deg)=>{s+=m;y-=down(m,deg);line.push([s,y]);};
  const spot=(name,sub,from,x,to)=>spots.push({name,sub,s:Math.max(4,from),x,to});
  road(40,8);road(32,6);
  const gaps=[], lamps=[], houses=[];
  /* The tower: in through the broken window on the third floor, down through the middle of it or down its fire stairs, out of the front door. */
  const T={s,y};spot('The Tower','In at the broken window',s-34,6,s);
  const a=add('office',office({s,x:MID,y,half:WIDE,door:18,at:-2}));let q=s+a.long, h=y-a.drop;const roof=y+3.7;
  const cut=15; // the hall is on this side of it, the fire stairs beyond
  const hx=(WALL+cut)/2, hw=(cut-WALL)/2, g1=add('hallStairs',hallStairs({s:q,x:hx,y:h,half:hw,ceiling:roof,name:'Upper hall',rail:-3.5,ledge:6.8}));
  const m0=q+g1.long, my=h-g1.drop, M=20, m1=m0+M, my1=my-.5;
  rooms.push({kind:'mezzanine',long:M,half:hw,drop:.5,headroom:7.6,lanes:[{x0:WALL,x1:cut,s0:m0,s1:m1,line:[[m0,my],[m1,my1]]}],flights:[],
    features:[{kind:'rail',name:'Office sofa',s:m0+5.4,x:hx-5,colour:'#7c4a5a',parts:[['down',6]],w:1,h:.4,box:true,solid:true,bare:true,ledge:true},...put('flatbar','Queue rail',m0+6,hx+7,{long:7},'#c9a227')],
    solids:[{s0:m0,s1:m1,x0:WALL,x1:cut,y0:roof,y1:roof+.4,look:'ceiling',what:'Ceiling'}],lights:[6,14].map(d=>({s:m0+d,x:hx,y:roof-2.6,ball:true})),gaps:[[m0+6,m0+15,WALL]]});
  const g2=add('hallStairs',hallStairs({s:m1,x:hx,y:my1,half:hw,ceiling:roof,name:'Grand stairs',rail:3,ledge:-4.5}));
  const l0=m1+g2.long, ly=my1-g2.drop, deep=l0-q, W=4*13*TREAD+3*2.6, side=(deep-W)/2;
  const f=stairwell({s:q,x:(cut+EAST)/2,y:h,half:(EAST-cut)/2,before:side,after:side});add('stairwell',f);
  const L=add('lobby',lobby({s:l0,x:MID,y:ly,half:WIDE,ceiling:roof,above:roof,at:-3,door:15}));
  // The wall between the hall and the fire stairs, and the outer wall to the avenue with one window gone.
  const inner=[], wall=(s0,s1,x,y0,y1,look='wall')=>inner.push({s0,s1,x0:x-.18,x1:x+.18,y0,y1,look,what:'Wall'});
  wall(q,l0,cut,ly-1,roof);inner.push({s0:q-.2,s1:q+.15,x0:cut+6.6,x1:EAST,y0:h-1,y1:roof,look:'wall',what:'Wall'},{s0:q-.2,s1:q+.15,x0:cut,x1:cut+1.4,y0:h-1,y1:roof,look:'wall',what:'Wall'},{s0:q-.2,s1:q+.15,x0:cut,x1:EAST,y0:h+2.75,y1:roof,look:'wall',what:'Wall'});
  const E=l0+L.long, ye=ly-L.drop;wall(T.s,m0+6,WALL,ye-2,roof,'glazed');wall(m0+15,E,WALL,ye-2,roof,'glazed');inner.push({s0:m0+6,s1:m0+15,x0:WALL-.18,x1:WALL+.18,y0:my+3.3,y1:roof,look:'glazed',what:'Wall'});
  rooms.push({kind:'walls',lanes:[],flights:[],features:[],lights:[],gaps:[],solids:inner});
  spot('Fire stairs','52 steps, no more lock',q-26,19,q);spot('Grand stairs','Two flights into the lobby',m0+1,hx+3,m1);
  towers.push({s0:T.s,s1:E,x0:WALL,x1:EAST,base:ye,floor:T.y,roof,storeys:16,kind:'glass',open:'hall'});
  inner.push({s0:T.s,s1:E,x0:EAST,x1:EAST+.4,y0:ye-2,y1:roof+.4,look:'brick',what:'Wall'});
  s=E;y=ye;line.push([s,y]);
  road(8,1.5);crossings.push(s+7);road(14,3);road(16,5);
  /* The car park: onto its roof, down four storeys, out past the barrier. */
  const P={s,y};spot('Car park','Five storeys, ramp or edge',s-34,8,s);
  const c=add('carPark',carPark({s,x:MID,y,half:WIDE}));s+=c.long;y-=c.drop;line.push([s,y]);
  inner.push({s0:P.s,s1:s,x0:EAST,x1:EAST+.4,y0:y-3,y1:P.y+1.1,look:'soffit',what:'Wall',cap:true});
  towers.push({s0:P.s,s1:s,x0:WALL,x1:EAST,base:y,floor:P.y,kind:'carPark'});
  road(8,2);crossings.push(s+7);road(14,3);road(8,1);
  /* The park: terrace stairs with a slope of snow on each side, a lawn with trees, a stone bridge, and the frozen pond. */
  const park=s;spot('Park terrace','20 stairs or the snow',s-26,-3,s+8);
  road(8,1.5);const top=s, ty=y, bend=[[s,y]], stairs=[];for(const n of [10,10]){if(stairs.length){s+=3.4;bend.push([s,y]);}stairs.push({s,y,n,x0:-9,x1:9});s+=n*TREAD;y-=n*RISE;bend.push([s,y]);}
  rooms.push({kind:'terrace',lanes:[{x0:-9,x1:9,s0:top,s1:s,line:bend}],flights:stairs,features:[overStairs('Terrace handrail',bend,-3),overStairs('Terrace ledge',bend,4,{ledge:true})],lights:[],gaps:[],
    solids:[-1,1].flatMap(k=>[0,1,2,3].map(i=>{const p=top+(s-top)*i/4, e=top+(s-top)*(i+1)/4;return {s0:p,s1:e,x0:k*9.3-.3,x1:k*9.3+.3,y0:y-2,y1:along([[top,ty],[s,y]],p)+.75,look:'stone',what:'Stone wall',cap:true};}))});
  line.push([s,y]);road(10,1.5);road(34,7);
  const bs=s+2;road(12,5);add('bridge',bridge({s:bs,x:0,y:along(line,bs+3)}));spot('Stone bridge','Under it, then the big rock',bs-30,0,bs);
  road(50,8);road(56,7.5);road(26,3);
  const boulder=bs+38;features.push({kind:'jump',name:'Buried boulder',size:'S',s:boulder,x:5,h:1.1,angle:20,table:2.5,land:15,width:6,kick:0});
  features.push(...put('ledge','Park bench',bs+14,-7,{long:7},'#5b4630'),{kind:'rail',name:'Fallen elm',s:bs+42,x:-9,colour:'#6f4a30',parts:[['down',10]],w:.42,h:.5,ramp:2.8,tube:true,log:true,jib:true},...put('ledge','Pond wall',bs+92,6,{long:10}));
  const lawn=bs-30;features.push({kind:'jump',name:'Toboggan heap',size:'S',s:lawn,x:-44,h:1,angle:20,table:3,land:15,width:7,kick:0},{kind:'jump',name:'Playground heap',size:'S',s:lawn+4,x:46,h:1,angle:20,table:3,land:15,width:7,kick:0},...put('ledge','Lawn wall',bs+20,-46,{long:10}),...put('roof','Bandstand roof',bs+52,44,{long:7}),
    ...put('gaps','Zoo railings',bs+62,-40,{n:3,long:6},'#1f3a30'),...put('ledge','Chess tables',bs+18,40,{long:8,w:.9}),...put('serpent','Boating lake serpent',bs+86,40,{long:16}),...put('piano','Lost piano',bs+100,-44,{}));
  /* The square at the top: what the snow ploughs and the street sellers left. The middle and both ways in stay clear. */
  features.push(...put('ledge','Newsstand counter',17,11,{long:6},'#2f6b4f'),...put('flatbar','Bike rack',15,-6,{long:6},'#2a5f9e'),...put('ledge','Subway entrance',42,15,{long:8}),{kind:'jump',name:'Snow plough pile',size:'S',s:34,x:-6,h:.8,angle:18,table:2,land:11,width:5,kick:0});
  /* Down the avenue: things the city left standing about. */
  const A=(WALL+WEST)/2, on=p=>along(line,p);
  features.push(...put('flatbar','Street works bar',T.s+14,A+2,{long:7},'#e0742a'),...put('barrier','Concrete barrier',T.s+30,A-2.5,{long:7}),...put('ledge','Subway wall',T.s+50,A+3,{long:9}),...put('twin','Queue rails',T.s+66,A-1,{long:7},'#c9a227'),
    ...put('ledge','Stoop',P.s+12,A-3,{long:8},'#7a4a3a'),...put('stacked','Scaffold rails',P.s+34,A+.5,{long:9,gap:2.9},'#d8a21b'),...put('gaps','Pipe gap',P.s+62,A-2,{n:2,long:6}),...put('flatbar','Bus stop bench',P.s+88,A+2.5,{long:6},'#2a5f9e'),...put('barrier','Roadworks barrier',P.s+108,A-1.5,{long:8}),...put('jam','Bent sign post',P.s+136,A+1,{},'#c4392b'));
  spot('The avenue','Down the street, past the tower',T.s-34,-14,T.s+10);
  /* Parked cars, bumper to bumper and drifted over at the back: up the snow, over the boot, the roof and the bonnet of each. */
  const PAINT=['#a8322a','#27507d','#3a3f46','#c7cbd0','#5b6b4a','#7a4d8a','#f2b61d'], row=(s,x,n,tint)=>features.push(...put('cabs',n>1?'Row of parked cars':'Parked car',s,x,{n},PAINT[tint%7]));
  const shelter=(s,x,long=6)=>features.push(...put('shelter','Bus stop roof',s,x,{long}));
  const porch=(s,x,side,tint=0)=>features.push(...put('porch','Porch',s,x,{side},['#7b4a35','#54616b','#8a7a58','#4d6350'][tint%4]));
  for(const [d,n,c] of [[20,2,0],[74,3,6]])row(T.s+d,WEST+1.6,n,c);for(const [d,n,c] of [[20,2,1],[52,3,3],[96,2,6],[126,3,2]])row(P.s+d,WEST+1.6,n,c);
  shelter(P.s+78,WEST+3.1);
  /* Stoop Street: porches down the far side, parked cars along the near one, and a bus stop with a bank of snow up to its roof. */
  const B=(EAST+BACK)/2+.4, Y=EAST+1.9;spot('Stoop Street','Porches, cars and a bus stop',T.s-30,B,T.s+6);
  [[12,0],[40,1],[68,2]].forEach(([d,n])=>{porch(T.s+d,BACK-2,1,n);const a=T.s+d-1.5, b=a+11;houses.push({s0:a,s1:b,x0:BACK-.05,x1:BACK+4.6,y0:on(b)-2,y1:on(a)+9+n});});for(const [d,n,c] of [[8,2,3],[36,3,6],[70,2,4]])row(T.s+d,Y,n,c);
  features.push(...put('flatbar','Garden rail',T.s+27,B,{long:7},'#26303a'),...put('ledge','Coal chute',T.s+55,B,{long:7},'#7a4a3a'));
  [[8,3],[44,0],[94,1]].forEach(([d,n])=>porch(P.s+d,BACK-2,1,n));for(const [d,n,c] of [[12,3,1],[62,2,6],[112,3,5],[142,2,0]])row(P.s+d,Y,n,c);
  shelter(P.s+34,B-1.4);features.push(...put('twin','Cellar rails',P.s+64,B,{long:7},'#26303a'),...put('table','Pavement tables',P.s+84,B-.4,{n:3}),...put('gaps','Step railings',P.s+112,B,{n:2,long:6},'#c4392b'),...put('bin','Skip',P.s+146,B,{long:4},'#2f6b4f'));
  /* The bus depot: buses parked for the winter, buried deep enough to ride up on. */
  const D=(BACK+HALF)/2;spot('Bus depot','Up the bank, along the roofs',T.s-30,D-6,T.s+8);
  features.push(...put('bus','Night bus',T.s+12,D-6,{long:11}),...put('bus','Airport bus',T.s+22,D+3,{long:11},'#c4392b'),...put('bus','School bus',T.s+52,D-7,{long:10},'#e0a21b'),...put('ledge','Loading dock',T.s+44,D+11,{long:12,w:1.6,h:.42}),...put('pipe','Exhaust pipe',T.s+52,D+1,{long:9}),
    ...put('flatbar','Wash hall rail',T.s+16,D+11,{long:9},'#2a5f9e'),...put('container','Lost property',T.s+68,D+6,{side:1}));
  /* The square at the top, right across: a winter market on one side and a playground on the other. */
  for(const [p,x,n,c] of [[8,-34,3,2],[30,52,2,4]])row(p,x,n,c);shelter(30,33,7);
  features.push(...put('table','Market tables',14,-46,{n:4}),...put('ledge','Market counter',34,-40,{long:9,w:1},'#8a5a34'),...put('roof','Market stall',36,-56,{long:7}),...put('rainbow','Climbing frame',34,44,{long:8}),...put('ledge','Sandpit edge',16,50,{long:9}),...put('updown','Seesaw',44,60,{long:8}),{kind:'jump',name:'Heap by the swings',size:'S',s:20,x:60,h:.9,angle:19,table:2,land:12,width:6,kick:0});
  features.push(...put('bus','Tour bus',20,-21,{long:11},'#c4392b'),...put('roof','Toll booth',50,-14,{long:7}),...put('flatbar','Queue bar',56,55,{long:8},'#c9a227'),...put('barrier','Barrier by the market',52,-50,{long:8}));row(44,-33,2,0);row(50,22.5,2,5);
  // Little wooden huts selling something hot, each with a light on.
  const huts=[[12,18],[26,-29],[30,-52],[14,38],[24,24],[56,-38],[54,48],[T.s+20,-64],[T.s+40,-29],[T.s+70,-64],[T.s+88,-30],[T.s+33,66],[T.s+92,48]];for(const [p,x] of huts)inner.push({s0:p-1.1,s1:p+1.1,x0:x-1.6,x1:x+1.6,y0:on(p)-1.5,y1:p>T.s&&x<WEST?on(p)+3.4:on(p)+2.7,look:'none',what:'Hut'});
  spot('Bus stop','Up the bank and onto its roof',4,33,30);
  /* The plaza: three terraces of stairs with ledges, rails and long benches. It runs out onto the avenue along its whole side. */
  {
    const x0=-HALF, x1=WEST, m=(x0+x1)/2, sets=[8,12,9], all=E-T.s, fall=T.y-ye, flat_=(all-sets.reduce((n,k)=>n+k*TREAD,0))/4, k=(fall-sets.reduce((n,k)=>n+k*RISE,0))/4;
    let q=T.s, h=T.y;const pts=[[q,h]], flights=[], F=[], names=['First','Second','Last'];
    sets.forEach((n,i)=>{q+=flat_;h-=k;pts.push([q,h]);const bend=[[q,h],[q+n*TREAD,h-n*RISE]];flights.push({s:q,y:h,n,x0,x1});
      F.push(overStairs(names[i]+' set handrail',bend,m-3+i*3),overStairs(names[i]+' set ledge',bend,m+9+i%2,{ledge:true}),overStairs(names[i]+' set far ledge',bend,m-13+i,{ledge:true,w:.7}));q+=n*TREAD;h-=n*RISE;pts.push([q,h]);});pts.push([E,ye]);
    F.push(...put('ledge','Long marble bench',T.s+6,m+1,{long:9}),...put('pad','Fountain rim',pts[2][0]+8,m+5.6,{long:5,w:3.4,h:.34}),...put('ledge','Planter',pts[2][0]+7,m-10,{long:7,w:1.4,h:.42}),...put('ledge','Planter wall',pts[4][0]+7,m+6,{long:8,w:.9}),...put('flatbar','Plaza flat bar',pts[4][0]+8,m-6,{long:7},'#2a5f9e'),...put('barrier','Taxi rank wall',pts[6][0]+4,m-12,{long:7}));
    rooms.push({kind:'plaza',lanes:[{x0,x1,s0:T.s,s1:E,line:pts}],flights,features:F,lights:[],gaps:[],solids:[]});gaps.push([T.s+4,E-4,x1]);spot('The plaza','Three sets of stairs',T.s-28,m-1,T.s+5);
  }
  /* The subway: down off the street, along the platform beside a train, and out where the hill has caught up with it. */
  const S=add('station',station({s:P.s,x:(WEST-HALF)/2,y:P.y,half:(WEST+HALF)/2,long:c.long,drop:P.y-along(line,P.s+c.long)}));spot('The subway','Down to the platform and the train',P.s-26,(WEST-HALF)/2+3,P.s+6);
  towers.push({s0:P.s,s1:P.s+c.long,x0:-HALF,x1:WEST,base:on(P.s+c.long),floor:P.y,roof:P.y+S.headroom,kind:'station'});
  /* The roofs: behind the hoarding there is a way up. Nobody has put a sign on it. */
  const U=add('roofs',roofs({s:P.s,x:D,y:P.y,half:(HALF-BACK)/2,long:c.long,street:on}));spot('Way up to the roofs','Behind the hoarding',P.s-24,D+9,P.s+4);
  towers.push({s0:P.s,s1:P.s+U.edge,x0:BACK,x1:HALF,base:on(P.s+U.edge),floor:P.y,kind:'roofs'});
  // Below the edge of the roofs, where everybody lands: a last few things before the park.
  features.push({kind:'jump',name:'Shovelled heap',size:'S',s:P.s+136,x:62.5,h:1,angle:20,table:3,land:15,width:6,kick:0},...put('flatbar','Alley rail',P.s+138,49,{long:9},'#c4392b'),...put('ledge','Loading bay ledge',P.s+140,42,{long:9}));row(P.s+142,54,3,1);
  add('shed',shed({s:T.s+44,x:WALL-1.9,y:on,long:24,half:1.6}));add('shed',shed({s:P.s+70,x:WALL-1.9,y:on,long:18,half:1.6}));
  for(const h of houses)inner.push({...h,look:'none',what:'House'});
  // Traffic lights on two corners of each crossing, and the ends of the bridge coming down in steps.
  const signals=crossings.flatMap(c=>[[WEST-.35,c-7,-1],[BACK+.35,c-7,1]]);for(const [x,p] of signals)inner.push({s0:p-.1,s1:p+.1,x0:x-.1,x1:x+.1,y0:on(p)-3,y1:on(p)+6.4,look:'none',what:'Traffic light'});
  for(const k of [-1,1])[4.6,2.9,1.4].forEach((h,i)=>{const a=k*(24+i*1.2), b=k*(25.2+i*1.2), y0=along(line,bs+3);inner.push({s0:bs,s1:bs+6,x0:Math.min(a,b),x1:Math.max(a,b),y0:y0-3,y1:y0+h,look:'stone',what:'Bridge',cap:true});});
  const finish=Math.round(s-8);line.push([finish+110,y-down(finish+110-s,.6)],[finish+400,y-4]);
  spots.sort((a,b)=>a.s-b.s);
  for(const r of rooms)features.push(...r.features);
  // Street lamps stand on the kerbs, clear of everything you ride.
  for(let p=8;p<park;p+=22)if(!crossings.some(k=>Math.abs(k-p)<9))for(const [x,k] of [[WEST+.35,-1],...(p>T.s&&p<T.s+E-T.s||p>P.s?[[BACK-.35,1]]:[[EAST+3,1]])])if(!features.some(f=>p>f.s-5&&p<f.s+(f.parts?.[0][1]||(f.level||f.path)?.at(-1)[0]||12)+5&&Math.abs(f.x-x)<(f.w||f.width||1)/2+.9)){lamps.push([x,p,k]);rooms[0].solids.push({s0:p-.08,s1:p+.08,x0:x-.08,x1:x+.08,y0:on(p)-.5,y1:on(p)+7,look:'none',what:'Lamp post'});}
  return {line,rooms,spots,crossings,features,towers,finish,park,bridge:bs,lanes:rooms.flatMap(r=>r.lanes),flights:rooms.flatMap(r=>r.flights),solids:rooms.flatMap(r=>r.solids),lights:rooms.flatMap(r=>r.lights),gaps:[...gaps,...rooms.flatMap(r=>r.gaps)],lamps,houses,signals,huts};
}
export const PLAN=lay();

/* The ground: the avenue, and on it the floors of the rooms, each a little softened where it bends. Where a side wall has a hole the two run into each other. */
export function streets(plan=PLAN){
  const HALF_=plan.half??HALF;
  const STEP=.25, soft=line=>{
    const from=line[0][0], to=line.at(-1)[0], n=Math.ceil((to-from)/STEP), raw=new Float64Array(n+1), H=new Float64Array(n+1);let k=1;
    for(let i=0;i<=n;i++){const s=from+i*STEP;while(k<line.length-1&&s>line[k][0])k++;const [a,b]=[line[k-1],line[k]];raw[i]=a[1]+(b[1]-a[1])*clamp((s-a[0])/(b[0]-a[0]),0,1);}
    // An edge you ride off stays sharp.
    for(let i=0;i<=n;i++){const lip=Math.max(...[-2,-1,0,1,2].map(j=>Math.abs(raw[clamp(i+j,0,n)]-raw[clamp(i+j-1,0,n)])))>.4;if(lip){H[i]=raw[i];continue;}let sum=0;for(let j=-2;j<=2;j++)sum+=raw[clamp(i+j,0,n)]*(3-Math.abs(j));H[i]=sum/9;}
    return s=>{const q=clamp((s-from)/STEP,0,n-.001), i=q|0;return H[i]+(H[i+1]-H[i])*(q-i);};
  };
  const main=soft(plan.line), lanes=plan.lanes.map(l=>({...l,y:soft(l.line)})), BIN=8, bins=[];
  for(const l of lanes)for(let k=Math.floor(l.s0/BIN);k<=l.s1/BIN;k++)(bins[k]||=[]).push(l);
  const bare=(s,x)=>{for(const l of bins[Math.floor(s/BIN)]||[])if(s>=l.s0&&s<l.s1&&x>=l.x0&&x<l.x1)return l.y(s);return main(s);};
  const BLEND=3.2, lips=lipsFor(plan.features), gapAt=(s,x)=>plan.gaps.find(g=>s>g[0]-1.5&&s<g[1]+1.5&&Math.abs(x-g[2])<=BLEND);
  const at=(s,_,x)=>{
    const g=gapAt(s,x), y=bare(s,x)+lips.bump(s,x);if(!g)return y;
    const k=ease(Math.min(s-g[0]+1.5,g[1]+1.5-s)/1.5), t=ease((x-g[2]+BLEND)/2/BLEND);return y+(bare(s,g[2]-.01)*(1-t)+bare(s,g[2]+.01)*t-y)*k;
  };
  const boxes=boxed(plan.solids,(s,x)=>at(s,0,x)), STEPUP=.45;
  const real={at,lips:lips.list,centre:()=>0,exact:true,...boxes,solids:plan.solids,flights:plan.flights,stairsFrom:-1e9,tread:TREAD,rise:RISE,
    room(s,x,was=x,y=at(s,0,was)){x=clamp(x,-HALF_+.6,HALF_-.6);return x!==was&&at(s,0,x)>y+STEPUP?was:x;}, // nobody rides up onto a deck from below
    stepsAt:(s,x)=>plan.flights.find(f=>s>f.s-.1&&s<f.s+f.n*TREAD&&x>f.x0&&x<f.x1),
    sunk(s,x){const f=real.stepsAt(s,x);return f?.2*ease(Math.min((s-f.s+.1)/.25,(f.s+f.n*TREAD-s)/.3)):0;},
    // Where the snow ends at a wall and starts again at another height, for the drawing.
    seams:s=>{const out=new Set();for(const l of bins[Math.floor(s/BIN)]||[])if(s>=l.s0-.6&&s<=l.s1+.6)for(const x of [l.x0,l.x1])if(Math.abs(x)<HALF_-.5)out.add(x);return [...out].sort((a,b)=>a-b);},
    // How light the snow is: darker the further in you are, with a pool under every lamp. 1 is outside.
    shade(s,x){const h=boxes.roof(s,x,at(s,0,x)+.6);if(h===Infinity)return 1;let sum=0;for(const l of lampsAt[Math.floor(s/BIN)]||[]){const y=l.y-at(s,0,x);if(y<0||y>13)continue;sum+=(l.ball?1.5:1)/(1+((l.s-s)**2+(l.x-x)**2)/(l.ball?22:9));}return .62+.38*(1-Math.exp(-1.1*sum));}
  };
  const lampsAt=[];for(const l of plan.lights)for(let k=Math.floor(l.s/BIN)-1;k<=Math.floor(l.s/BIN)+1;k++)(lampsAt[k]||=[]).push(l);
  return real;
}
export const REAL=streets();
/* How fast somebody who just stands there comes to each spot's run-in. Down the avenue, which is about as fast as the way through the buildings. */
{let v2=1, i=0;for(let s=4;i<PLAN.spots.length&&s<PLAN.finish;s++){while(i<PLAN.spots.length&&s>=PLAN.spots[i].s)PLAN.spots[i++].v=clamp(Math.round(Math.sqrt(v2)*10)/10,2,10);v2=Math.max(4,v2+2*(9.81*(REAL.at(s,0,-14)-REAL.at(s+1,0,-14))-.045*9.81-.00357*v2));}}
export const NEWYORK={
  name:'New York, snowed in',
  credit:'A dream of New York under snow. The hill, the buildings and every name on them are made up. No real building, company or logo.',
  land:{along:true},real:REAL,length:PLAN.finish+90,finish:PLAN.finish,roughness:.1,ramp:0,
  width:[[0,HALF*2],[PLAN.finish+90,HALF*2]],features:PLAN.features,spots:PLAN.spots,
  // Trees in the park: a few to steer between in the middle, and little woods out on both lawns.
  groves:[[PLAN.park+32,PLAN.bridge-6,-22,-12,7],[PLAN.park+32,PLAN.bridge-6,12,22,7],[PLAN.bridge+12,PLAN.finish-16,-23,-13,7.5],[PLAN.bridge+12,PLAN.finish-16,12,23,7.5],...[-1,1].flatMap(k=>[[PLAN.park+26,PLAN.bridge-2,...(k>0?[52,66]:[-66,-52]),7],[PLAN.bridge+10,PLAN.finish-10,...(k>0?[50,66]:[-66,-50]),7.5]]),[PLAN.bridge+10,PLAN.finish-10,-35,-27,8],[PLAN.finish+20,PLAN.finish+80,-66,-30,6.5],[PLAN.finish+20,PLAN.finish+80,30,66,6.5]],
  decor:{city:true,newyork:true,time:'morning',title:'NEW YORK',lodge:'',signs:[],guns:[],nets:[]}
};
