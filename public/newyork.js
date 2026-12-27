/* New York under deep snow, the first stretch: one avenue, one block of buildings you ride straight through, and the park at the end of it. Only numbers in here;
   newyorkview.js draws it. It is a dream of the city, not a map: the hill, the buildings and every name on them are made up. Rooms come from rooms.js.
   The avenue is on your right (x < WALL), the buildings on your left. Both end at every crossing, so you choose again each time. */
import {along,office,hallStairs,stairwell,lobby,carPark,bridge,shed,boxed,overStairs,lipsFor} from './rooms.js';
import {RISE,TREAD} from './city.js';
import {put} from './urban.js';
const rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const HALF=24, WALL=-8, MID=(HALF+WALL)/2, WIDE=(HALF-WALL)/2; // half the width of it all, where the avenue meets the buildings, and the middle and half width of a building

function lay(){
  const rooms=[], spots=[], crossings=[], features=[], towers=[], add=(kind,r)=>(rooms.push({kind,...r}),r);
  const down=(m,deg)=>m*Math.tan(deg*rad), line=[[-60,60*Math.tan(4*rad)],[0,0]];let s=0, y=0;const road=(m,deg)=>{s+=m;y-=down(m,deg);line.push([s,y]);};
  const spot=(name,sub,from,x,to)=>spots.push({name,sub,s:Math.max(4,from),x,to});
  road(40,8);road(32,6);
  /* The tower: in through the broken window on the third floor, down through the middle of it or down its fire stairs, out of the front door. */
  const T={s,y};spot('The Tower','Through the window, out of the lobby',s-34,6,s);
  const a=add('office',office({s,x:MID,y,half:WIDE,door:18,at:-2}));let q=s+a.long, h=y-a.drop;const roof=y+3.7;
  const cut=15; // the hall is on this side of it, the fire stairs beyond
  const hx=(WALL+cut)/2, hw=(cut-WALL)/2, g1=add('hallStairs',hallStairs({s:q,x:hx,y:h,half:hw,ceiling:roof,name:'Upper hall',rail:-3.5,ledge:6.8}));
  const m0=q+g1.long, my=h-g1.drop, M=20, m1=m0+M, my1=my-.5;
  rooms.push({kind:'mezzanine',long:M,half:hw,drop:.5,headroom:7.6,lanes:[{x0:WALL,x1:cut,s0:m0,s1:m1,line:[[m0,my],[m1,my1]]}],flights:[],
    features:[{kind:'rail',name:'Office sofa',s:m0+5.4,x:hx-5,colour:'#7c4a5a',parts:[['down',6]],w:1,h:.4,box:true,solid:true,bare:true,ledge:true},...put('flatbar','Queue rail',m0+6,hx+7,{long:7},'#c9a227')],
    solids:[{s0:m0,s1:m1,x0:WALL,x1:cut,y0:roof,y1:roof+.4,look:'ceiling',what:'Ceiling'}],lights:[6,14].map(d=>({s:m0+d,x:hx,y:roof-2.6,ball:true})),gaps:[[m0+6,m0+15,WALL]]});
  const g2=add('hallStairs',hallStairs({s:m1,x:hx,y:my1,half:hw,ceiling:roof,name:'Grand stairs',rail:3,ledge:-4.5}));
  const l0=m1+g2.long, ly=my1-g2.drop, deep=l0-q, W=4*13*TREAD+3*2.6, side=(deep-W)/2;
  const f=stairwell({s:q,x:(cut+HALF)/2,y:h,half:(HALF-cut)/2,before:side,after:side});add('stairwell',f);
  const L=add('lobby',lobby({s:l0,x:MID,y:ly,half:WIDE,ceiling:roof,above:roof,at:-3,door:15}));
  // The wall between the hall and the fire stairs, and the outer wall to the avenue with one window gone.
  const inner=[], wall=(s0,s1,x,y0,y1,look='wall')=>inner.push({s0,s1,x0:x-.18,x1:x+.18,y0,y1,look,what:'Wall'});
  wall(q,l0,cut,ly-1,roof);inner.push({s0:q-.2,s1:q+.15,x0:cut+6.6,x1:HALF,y0:h-1,y1:roof,look:'wall',what:'Wall'},{s0:q-.2,s1:q+.15,x0:cut,x1:cut+1.4,y0:h-1,y1:roof,look:'wall',what:'Wall'},{s0:q-.2,s1:q+.15,x0:cut,x1:HALF,y0:h+2.75,y1:roof,look:'wall',what:'Wall'});
  const E=l0+L.long, ye=ly-L.drop;wall(T.s,m0+6,WALL,ye-2,roof,'glazed');wall(m0+15,E,WALL,ye-2,roof,'glazed');inner.push({s0:m0+6,s1:m0+15,x0:WALL-.18,x1:WALL+.18,y0:my+3.3,y1:roof,look:'glazed',what:'Wall'});
  rooms.push({kind:'walls',lanes:[],flights:[],features:[],lights:[],gaps:[],solids:inner});
  spot('Fire stairs','52 stairs behind the locked door',q-26,19,q);spot('Grand stairs','Two flights into the lobby',m0+1,hx+3,m1);
  towers.push({s0:T.s,s1:E,x0:WALL,x1:HALF,base:ye,floor:T.y,roof,storeys:16,kind:'glass',open:'hall'});
  inner.push({s0:T.s,s1:E,x0:HALF,x1:HALF+.4,y0:ye-2,y1:roof+.4,look:'wall',what:'Wall'});
  s=E;y=ye;line.push([s,y]);
  road(8,1.5);crossings.push(s+7);road(14,3);road(16,5);
  /* The car park: onto its roof, down four storeys, out past the barrier. */
  const P={s,y};spot('Car park','Five storeys, ramp or edge',s-34,8,s);
  const c=add('carPark',carPark({s,x:MID,y,half:WIDE}));s+=c.long;y-=c.drop;line.push([s,y]);
  inner.push({s0:P.s,s1:s,x0:HALF,x1:HALF+.4,y0:y-3,y1:P.y+1.1,look:'soffit',what:'Wall',cap:true});
  towers.push({s0:P.s,s1:s,x0:WALL,x1:HALF,base:y,floor:P.y,kind:'carPark'});
  road(8,2);crossings.push(s+7);road(14,3);road(8,1);
  /* The park: terrace stairs with a slope of snow on each side, a lawn with trees, a stone bridge, and the frozen pond. */
  const park=s;spot('Park terrace','20 stairs, or the snow beside them',s-26,-3,s+8);
  road(8,1.5);const top=s, ty=y, bend=[[s,y]], stairs=[];for(const n of [10,10]){if(stairs.length){s+=3.4;bend.push([s,y]);}stairs.push({s,y,n,x0:-9,x1:9});s+=n*TREAD;y-=n*RISE;bend.push([s,y]);}
  rooms.push({kind:'terrace',lanes:[{x0:-9,x1:9,s0:top,s1:s,line:bend}],flights:stairs,features:[overStairs('Terrace handrail',bend,-3),overStairs('Terrace ledge',bend,4,{ledge:true})],lights:[],gaps:[],
    solids:[-1,1].flatMap(k=>[0,1,2,3].map(i=>{const p=top+(s-top)*i/4, e=top+(s-top)*(i+1)/4;return {s0:p,s1:e,x0:k*9.3-.3,x1:k*9.3+.3,y0:y-2,y1:along([[top,ty],[s,y]],p)+.75,look:'stone',what:'Stone wall',cap:true};}))});
  line.push([s,y]);road(10,1.5);road(34,7);
  const bs=s+2;road(12,5);add('bridge',bridge({s:bs,x:0,y:along(line,bs+3)}));spot('Stone bridge','Under it, then the big rock',bs-30,0,bs);
  road(50,8);road(56,7.5);road(26,3);
  const boulder=bs+38;features.push({kind:'jump',name:'Buried boulder',size:'S',s:boulder,x:5,h:1.1,angle:20,table:2.5,land:15,width:6,kick:0});
  features.push(...put('ledge','Park bench',bs+14,-7,{long:7},'#5b4630'),{kind:'rail',name:'Fallen elm',s:bs+42,x:-9,colour:'#6f4a30',parts:[['down',10]],w:.42,h:.5,ramp:2.8,tube:true,log:true,jib:true},...put('ledge','Pond wall',bs+92,6,{long:10}));
  /* The square at the top: what the snow ploughs and the street sellers left. The middle and both ways in stay clear. */
  features.push(...put('ledge','Newsstand counter',17,11,{long:6},'#2f6b4f'),...put('flatbar','Bike rack',15,-6,{long:6},'#2a5f9e'),...put('ledge','Subway entrance',42,15,{long:8}),{kind:'jump',name:'Snow plough pile',size:'S',s:34,x:-6,h:.8,angle:18,table:2,land:11,width:5,kick:0});
  /* Down the avenue: things the city left standing about. */
  const A=(WALL-HALF)/2, on=p=>along(line,p);
  features.push(...put('flatbar','Street works bar',T.s+14,A+2,{long:7},'#e0742a'),...put('barrier','Concrete barrier',T.s+30,A-2.5,{long:7}),...put('ledge','Subway wall',T.s+50,A+3,{long:9}),...put('twin','Queue rails',T.s+66,A-1,{long:7},'#c9a227'),
    ...put('ledge','Stoop',P.s+12,A-3,{long:8},'#7a4a3a'),...put('stacked','Scaffold rails',P.s+34,A+.5,{long:9,gap:2.9},'#d8a21b'),...put('gaps','Pipe gap',P.s+62,A-2,{n:2,long:6}),...put('flatbar','Bus stop bench',P.s+88,A+2.5,{long:6},'#2a5f9e'),...put('barrier','Roadworks barrier',P.s+108,A-1.5,{long:8}),...put('jam','Bent sign post',P.s+136,A+1,{},'#c4392b'));
  spot('The avenue','Down the street, past the tower',T.s-34,-14,T.s+10);
  const cars=[];for(let p=-34,i=0;p<56;p+=6.5+((i*31)%4),i++)for(const k of [-1,1]){if((i+k)%4===2)continue;const yy=on(p+2), c=k*(HALF-1.6);cars.push({s0:p,s1:p+4.4,x0:c-.95,x1:c+.95,y0:yy-.8,y1:yy+1.4,look:'car',what:'Parked car',tint:(i*5+k+1)%6,cab:(i+k)%3===0});}
  for(let p=T.s+6,i=0;p<park-14;p+=9+((i*37)%5),i++){if(crossings.some(k=>Math.abs(k-p-2)<11)||i%5===3)continue;const yy=on(p+2);cars.push({s0:p,s1:p+4.4,x0:-HALF+.6,x1:-HALF+2.5,y0:yy-.8,y1:yy+1.4,look:'car',what:'Parked car',tint:(i*3)%6,cab:i%3===1});}
  rooms.push({kind:'cars',lanes:[],flights:[],features:[],lights:[],gaps:[],solids:cars});
  add('shed',shed({s:T.s+40,x:-HALF+4.4,y:on,long:24,half:1.6}));add('shed',shed({s:P.s+70,x:-HALF+4.4,y:on,long:18,half:1.6}));
  const finish=Math.round(s-8);line.push([finish+110,y-down(finish+110-s,.6)],[finish+400,y-4]);
  spots.sort((a,b)=>a.s-b.s);
  for(const r of rooms)features.push(...r.features);
  return {line,rooms,spots,crossings,features,towers,finish,park,bridge:bs,lanes:rooms.flatMap(r=>r.lanes),flights:rooms.flatMap(r=>r.flights),solids:rooms.flatMap(r=>r.solids),lights:rooms.flatMap(r=>r.lights),gaps:rooms.flatMap(r=>r.gaps)};
}
export const PLAN=lay();

/* The ground: the avenue, and on it the floors of the rooms, each a little softened where it bends. Where a side wall has a hole the two run into each other. */
export function streets(plan=PLAN){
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
  const BLEND=3.2, lips=lipsFor(plan.features), gapAt=s=>plan.gaps.find(g=>s>g[0]-1.5&&s<g[1]+1.5);
  const at=(s,_,x)=>{
    const g=gapAt(s), y=bare(s,x)+lips.bump(s,x);if(!g||Math.abs(x-g[2])>BLEND)return y;
    const k=ease(Math.min(s-g[0]+1.5,g[1]+1.5-s)/1.5), t=ease((x-g[2]+BLEND)/2/BLEND);return y+(bare(s,g[2]-.01)*(1-t)+bare(s,g[2]+.01)*t-y)*k;
  };
  const boxes=boxed(plan.solids,(s,x)=>at(s,0,x)), STEPUP=.45;
  const real={at,lips:lips.list,centre:()=>0,exact:true,...boxes,solids:plan.solids,flights:plan.flights,stairsFrom:-1e9,tread:TREAD,rise:RISE,
    room(s,x,was=x,y=at(s,0,was)){x=clamp(x,-HALF+.6,HALF-.6);return x!==was&&at(s,0,x)>y+STEPUP?was:x;}, // nobody rides up onto a deck from below
    stepsAt:(s,x)=>plan.flights.find(f=>s>f.s-.1&&s<f.s+f.n*TREAD&&x>f.x0&&x<f.x1),
    sunk(s,x){const f=real.stepsAt(s,x);return f?.2*ease(Math.min((s-f.s+.1)/.25,(f.s+f.n*TREAD-s)/.3)):0;},
    // Where the snow ends at a wall and starts again at another height, for the drawing.
    seams:s=>{const out=new Set();for(const l of bins[Math.floor(s/BIN)]||[])if(s>=l.s0-.6&&s<=l.s1+.6)for(const x of [l.x0,l.x1])if(Math.abs(x)<HALF-.5)out.add(x);return [...out].sort((a,b)=>a-b);},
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
  // Trees in the park: a few to steer between, and woods outside its walls.
  groves:[[PLAN.park+32,PLAN.bridge-6,-22,-12,7],[PLAN.park+32,PLAN.bridge-6,12,22,7],[PLAN.bridge+12,PLAN.finish-16,-23,-13,7.5],[PLAN.bridge+12,PLAN.finish-16,12,23,7.5],[PLAN.park+16,PLAN.finish+80,-62,-27,6.5],[PLAN.park+16,PLAN.finish+80,27,62,6.5]],
  decor:{city:true,newyork:true,time:'morning',title:'NEW YORK',lodge:'',signs:[],guns:[],nets:[]}
};
