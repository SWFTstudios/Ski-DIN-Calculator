/* The base of every mountain as plain numbers: which buildings, food, fires and stage stand there, and every spot where a person can sit, stand,
   dance or queue. No graphics in here; villageview.js draws it and the people at the base (another file) take the spots.
   Each base is in the spirit of the real one, from what the resorts say about their own villages. Nothing is measured and no real brand is shown. */
import {DOOR,shell} from './inside.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const roll=(i,k=0)=>{let h=Math.imul(i+1,374761393)+Math.imul(k+7,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
export const BEAT=60/118; // seconds between two beats of the music at the stage, so dancers can keep time

/* ---------- the pieces ----------
   Every piece stands at `u` metres into the village and `v` metres to the left, and its front looks along `turn`. In its own measures z is forwards and
   x to the left. `spots` are where people go, as [x, z, facing, do, more]; `size` is [width, depth] of what nobody can walk through. */
const ring=(n,r,what,more={},from=0,part=1)=>Array.from({length:n},(_,i)=>{const a=from+2*pi*part*i/n;return [Math.sin(a)*r,Math.cos(a)*r,a+pi,what,more];});
export const KIT={
  // Buildings. People come and go through the door.
  lodge:p=>({size:[p.w,p.d],spots:(p.w>18?[-1.6,1.6]:[0]).map(x=>[x,p.d/2+(p.deck||0)+1.2,0,'door',{}])}),
  hotel:p=>({size:[p.w,p.d],spots:[[0,p.d/2+1.2,0,'door',{}]]}),
  gondola:p=>({size:[11,15],spots:[[0,8.7,0,'door',{}]]}),
  tower:()=>({size:[3.6,3.6]}), church:()=>({size:[6,9]}), kota:p=>({size:[5.6,5.6],spots:[[0,3.6,0,'door',{}]]}),
  // A round fire with low wooden chairs, and room to stand and warm your hands.
  fire:()=>({size:[2,2],spots:[...ring(5,2.5,'sit',{h:.36},.55,.72),...ring(3,1.75,'warm',{},-1.25,.36)]}),
  // A picnic table for four, and a tall one to stand at.
  table:()=>({size:[1.9,.8],spots:[[-.45,.72,pi,'eat',{h:.45}],[.45,.72,pi,'eat',{h:.45}],[-.45,-.72,0,'eat',{h:.45}],[.45,-.72,0,'eat',{h:.45}]]}),
  tall:p=>({size:[.8,.8],spots:ring(3,.95,'stand',{},p.u)}),
  // Things going on out in the open: two by two throwing snow, friends having their picture taken, a snowman being built, and places people walk to and look round.
  snowfight:p=>({spots:Array.from({length:(p.n||2)*2},(_,i)=>{const k=i%2, r=i>>1;return [(r-((p.n||2)-1)/2)*2.1+(k?.4:0),k?3.1:-3.1,k?pi:0,'throw',{n:i}];})}),
  picture:p=>({spots:[...Array.from({length:p.n||4},(_,i)=>{const x=i-((p.n||4)-1)/2;return [x*.66,-1.4+.09*x*x,-x*.12,'pose',{n:i}];}),[0,1.7,pi,'photo',{n:9}]]}),
  snowman:()=>({size:[1.1,1.1],spots:ring(3,1.22,'build',{},.7)}),
  stroll:p=>({spots:[[0,0,p.u*2.3,'stroll',{}]]}),
  chat:p=>({spots:ring(p.n||3,.72+.06*(p.n||3),'stand',{},p.u*1.7)}),
  bench:()=>({size:[1.7,.4],spots:[[-.42,0,0,'sit',{h:.45}],[.42,0,0,'sit',{h:.45}]]}),
  hut:p=>({size:[3.6,2.6],spots:[[-.7,.35,0,'serve',{y:.15}],...Array.from({length:6},(_,i)=>[.7+.12*Math.sin(i*2),2.1+.95*i,pi,'queue',{n:i}])]}),
  bar:()=>({size:[4.4,4.4],spots:[...ring(2,1.05,'serve',{},0).map(s=>[s[0],s[1],s[2]+pi,s[3],s[4]]),...ring(9,2.95,'stand',{},.2)]}),
  stage:()=>({size:[9.4,5.4],spots:[[0,-.55,0,'dj',{y:1}],...Array.from({length:28},(_,i)=>{const row=i/7|0;return [(i%7-3)*1.45+(row%2)*.6+(roll(i)-.5)*.6,5+row*1.6+(roll(i,1)-.5)*.6,pi+(roll(i,2)-.5)*.5,'dance',{}];})]}),
  vending:()=>({size:[1.05,.85]}), // a machine with drinks and snacks (patrolui.js)
  rack:()=>({size:[4.2,.5],spots:Array.from({length:4},(_,i)=>[-1.5+i,.95,pi,'rack',{}])}),
  lift:p=>({size:[4.6,3.4],spots:[-1.1,1.1].flatMap((x,k)=>Array.from({length:7},(_,i)=>[x,4.6+1.35*i,pi,'queue',{n:i,line:k}]))}),
  // In the woods (hoods.js): a cabin, a low one you can ride over, a tent and a stack of logs.
  cabin:p=>({size:[p.w,p.d],spots:[[0,p.d/2+2.3,0,'door',{}]]}), den:()=>({}), tent:()=>({size:[2.8,3.6]}), logs:()=>({size:[3.2,1]}),
  // Only to look at.
  flags:()=>({}), statue:()=>({size:[2.4,2.4]}), cat:()=>({size:[4,6.4]}), pile:()=>({size:[3,3]}), tree:()=>({size:[1.4,1.4]}), lights:()=>({})
};

/* ---------- what each base is like ---------- */
// wall: what the buildings are clad in, and the colours they come in. pitch: how steep the roofs are.
export const STYLES={
  timber:{wall:'wood',cols:['#a87a4f','#b98a5c','#8f6845'],trim:'#3f2c20',roof:'#454b52',stone:'#8d877e',pitch:.62},
  chalet:{wall:'wood',cols:['#b98452','#efe7d8','#a3713f'],trim:'#4a2f1e',roof:'#6a3a2a',stone:'#a7a196',pitch:.46},
  quebec:{wall:'clap',cols:['#c9583f','#e2b04a','#4f7da3','#6f9a6b','#d9cdb8','#a94a58'],trim:'#f1ece0',roof:'#8c2f27',stone:'#9b968c',pitch:.95,roofs:['#8c2f27','#2f5f86','#3f7a5c','#6b6f78']},
  victorian:{wall:'clap',cols:['#7c4a3a','#3f6474','#b9853f','#5d7355'],trim:'#efe6d4',roof:'#3f444c',stone:'#8f8a80',pitch:.78},
  log:{wall:'log',cols:['#94694a','#a87a52','#7d5840'],trim:'#2c1f16',roof:'#2f343b',stone:'#77736c',pitch:.6},
  modern:{wall:'wood',cols:['#77716a','#ad8158','#565b64'],trim:'#1f2226',roof:'#26292e',stone:'#8a8a8a',pitch:.2}
};
export const FOODS_AT=['TACOS','WAFFLES','HOT COCOA','BURGERS','RAMEN','PIZZA'];
/* big: how much village there is: 3 is a resort town, 2 a base lodge with a plaza, 1 a day lodge, 0 a warming hut far from anywhere.
   dj: music and dancing. extra: what you know this place by. */
const base=(style,big,o={})=>({style,big,dj:big>1,food:[0,2],extra:[],...o});
const BASES={
  'SUMMIT LODGE':base('timber',3,{extra:['tower'],food:[0,1,2]}),
  'BASE LODGE':base('timber',2,{food:[3,2]}), 'PIPE LODGE':base('modern',1,{dj:true,food:[0,2]}),
  'MAIN LODGE':base('chalet',3,{extra:['gondola','mammoth'],food:[3,4,2]}), 'CANYON & EAGLE':base('chalet',2,{food:[0,3],flip:true}),
  'CENTER VILLAGE':base('timber',3,{extra:['gondola','globe'],food:[0,3,2]}), 'EAST VILLAGE':base('timber',2,{food:[5,2],flip:true}), 'WEST VILLAGE':base('modern',2,{food:[1,2]}),
  'PEAK 8':base('victorian',3,{extra:['gondola','tower'],food:[1,3,2]}), 'PEAK 9':base('victorian',3,{extra:['bear'],food:[0,5,2],flip:true}), 'PEAK 7':base('victorian',2,{food:[2,3]}),
  'DERCUM MOUNTAIN':base('timber',3,{extra:['gondola','tower'],food:[1,0,2],flip:true}),
  'PARK CITY VILLAGE':base('victorian',3,{extra:['tower'],food:[3,0,2]}), 'CANYONS VILLAGE':base('modern',3,{extra:['gondola','moose'],food:[4,0,2],flip:true}),
  'SNOW SUMMIT':base('modern',2,{food:[0,3]}), 'BEAR MOUNTAIN':base('modern',2,{extra:['bear'],food:[3,0,2],flip:true}),
  'MAIN BUTTERMILK':base('modern',2,{food:[3,2]}), 'TIEHACK':base('timber',1), 'WEST BUTTERMILK':base('timber',1),
  'TREMBLANT VILLAGE':base('quebec',3,{extra:['gondola','church'],food:[1,2,5]}), 'VERSANT SOLEIL':base('quebec',2,{food:[1,2],flip:true}), 'NORTH SIDE':base('log',1),
  'RUKA VILLAGE':base('log',3,{extra:['gondola','kota','reindeer'],food:[1,2,3]}), 'RUKA VALLEY':base('log',2,{extra:['kota'],food:[1,2],flip:true}), 'RUKA MASTO':base('log',1,{extra:['kota']}),
  // The made-up mountains (peaks.js, worlds.js), and the worlds people build (realm.js).
  'THE LODGE':base('timber',2,{extra:['gondola'],food:[0,3,5]}),
  'CUSTOMER SERVICE':base('modern',2,{extra:['gondola'],food:[0,1,3]}), 'THE CHECKOUT':base('quebec',2,{extra:['gondola'],food:[1,2,5]}), 'TAIL END':base('log',3,{extra:['gondola'],food:[4,0,2]}), 'THE BELLY':base('log',2,{food:[4,0,2]}), 'THE NECK':base('log',1,{food:[2,3]}), 'THE FURNACE':base('timber',2,{extra:['gondola'],food:[0,3,4]}), 'THE DRAIN':base('modern',2,{extra:['gondola'],food:[5,3,0],flip:true}), 'SILENT SEA':base('modern',2,{extra:['gondola'],food:[4,2]}), 'THE COOKIE JAR':base('quebec',2,{extra:['gondola'],food:[1,2,5]}),
  'THE HANGAR':base('log',1,{food:[2,0]}), // where the helicopter waits (cloudbreak.js)
  'EAGLE LODGE':base('chalet',2,{food:[5,2]}), 'CANYON LODGE':base('chalet',2,{food:[0,3],flip:true}), 'RIVER RUN':base('timber',3,{extra:['gondola','tower'],food:[1,0,2],flip:true}), 'MOUNTAIN HOUSE':base('timber',2,{food:[5,2]})
};
const REMOTE=base('timber',0,{food:[2]}); // every other place is up on the mountain, far from the village
// In free roam a resort has all its bases at once, each at the foot of the lift that really leaves from there.
const ROAM={
  'THE HANGAR':[['','THE HANGAR']],
  'THE LODGE':[['World Gondola','THE LODGE']],
  'CUSTOMER SERVICE':[['Glass Lift','CUSTOMER SERVICE']], 'THE CHECKOUT':[['Toy Crane','THE CHECKOUT']], 'TAIL END':[['Tail Gondola','TAIL END'],['Rib Gondola','THE BELLY'],['Skull Gondola','THE NECK']], 'THE FURNACE':[['Cinder Gondola','THE FURNACE']], 'THE DRAIN':[['Coin Slot Gondola','THE DRAIN']], 'SILENT SEA':[['Shuttle Gondola','SILENT SEA']], 'THE COOKIE JAR':[['Gumball Gondola','THE COOKIE JAR']],
  COPPER:[['American Eagle','CENTER VILLAGE'],['Super Bee','EAST VILLAGE'],['Kokomo Express','WEST VILLAGE'],['Timberline Express','TIMBERLINE']],
  BRECKENRIDGE:[['QuickSilver SuperChair','PEAK 9'],['Colorado SuperChair','PEAK 8'],['Independence SuperChair','PEAK 7']],
  KEYSTONE:[['River Run Gondola','RIVER RUN'],['Peru Express','MOUNTAIN HOUSE'],['Santiago Express','NORTH PEAK'],['Outback Express','THE OUTBACK']],
  'PARK CITY':[['Payday Hi-Speed Six-Pack','PARK CITY VILLAGE'],['Orange Bubble Express','CANYONS VILLAGE'],['Tombstone Express','TOMBSTONE']],
  'BIG BEAR':[['Chair 2 All-Mountain Xpress','SNOW SUMMIT'],['Bear Mountain Xpress','BEAR MOUNTAIN']],
  MAMMOTH:[['Stump Alley Express','MAIN LODGE'],['Canyon Express','CANYON LODGE'],['Eagle Express','EAGLE LODGE'],['Cloud Nine Express','CLOUD NINE']],
  TREMBLANT:[['Télécabine Express','TREMBLANT VILLAGE'],['Soleil Express','VERSANT SOLEIL'],['Duncan Express','NORTH SIDE'],['Edge','THE EDGE']],
  RUKA:[['Village Express','RUKA VILLAGE'],['Vuosseli Express','RUKA VALLEY'],['Masto Express','RUKA MASTO']],
  BUTTERMILK:[['Summit Express','MAIN BUTTERMILK'],['Tiehack Express','TIEHACK'],['West Buttermilk Express','WEST BUTTERMILK']]
};
export const styleOf=name=>BASES[name]||REMOTE;

/* ---------- filling it with people ----------
   What is laid out above leaves gaps, and a village is only alive when those are full of people too. Each of these goes to the first open place that is
   clear of everything else. The middle stays free, so that you can ride in and come to a stop. */
const ROOM={snowfight:4.3,picture:2.5,snowman:2,chat:1.15,stroll:.45};
function fill(out,big,side,f,lodge){
  const spots=[], walls=[], add=p=>{const k=KIT[p.kind](p), c=Math.cos(p.turn), n=Math.sin(p.turn);if(k.size)walls.push([p.u,p.v,c,n,k.size[1]/2,k.size[0]/2]);for(const [x,z] of k.spots||[])spots.push([p.u+z*c-x*n,p.v+z*n+x*c]);if(p.deck)walls.push([p.u+(p.d+p.deck)/2*c,p.v+(p.d+p.deck)/2*n,c,n,p.deck/2+1.4,p.w/2+.6]);};
  for(const p of out)add(p);
  const clear=(u,v,r)=>spots.every(([a,b])=>Math.hypot(a-u,b-v)>r+.75)&&walls.every(([a,b,c,n,d,w])=>{const s=u-a, x=v-b;return Math.hypot(Math.max(0,Math.abs(s*c+x*n)-d),Math.max(0,Math.abs(x*c-s*n)-w))>r+.6;});
  const want=[['snowfight',1,1,2,2],['picture',0,1,2,2],['snowman',1,1,1,1],['chat',2,9,18,26],['stroll',3,10,20,28]];let i=0;
  for(const [kind,...n] of want)for(let k=0;k<n[big];k++)for(let t=0;t<70;t++){
    const r=ROOM[kind]+(kind==='chat'?.12*(k%3):0), u=(big?37:50)+(big?47:22)*roll(++i,11), v=(roll(i,12)*2-1)*(big?side-2:18);
    if(Math.abs(v)<(u<58?3.4:1.1)+r||u>78&&Math.abs(v)<lodge/2+1||!clear(u,v,r))continue;
    const p={kind,u,v,turn:kind==='picture'||kind==='snowfight'?2*pi*roll(i,13):0,n:kind==='chat'?2+(k*7)%4:kind==='snowfight'?big>1&&!k?3:2:kind==='picture'?3+k:0};out.push(p);add(p);break;
  }
  return out;
}

/* ---------- laying one out ----------
   You arrive at u=0 heading along u, with the lodge straight ahead. The middle stays open for riders to come to a stop. `side` is how far out the edge of
   the snow is, so buildings along the sides stand clear of it. `lift` is where the lift leaves from, if the village has to draw one. */
function plan(b,name,{side=36,lift=null}={}){
  const out=[], f=b.flip?-1:1, put=(kind,u,v,turn=pi,o={})=>out.push({kind,u,v:v*f,turn:turn*f,...o}), S=STYLES[b.style], col=i=>S.cols[i%S.cols.length], top=i=>S.roofs?S.roofs[i%S.roofs.length]:S.roof;
  const L=-pi/2, R=pi/2; // on the left looking at the middle, and on the right
  if(lift)out.push({kind:'lift',u:lift[0],v:lift[1],turn:0});
  if(!b.big){
    put('lodge',74,0,pi,{w:12,d:8,floors:1,col:col(0),roof:top(0),name,deck:2.4});put('fire',62,-11,.6);put('table',64,9,pi/2,{shade:0});put('table',66,13.5,pi/2,{shade:0});put('rack',68,-6.6,pi);put('rack',68,6.6,pi);put('chat',57,10,0,{n:3});put('bench',69,-13,pi);put('pile',78,14,0);put('pile',72,-20,1);put('tree',82,-15,0);put('tree',80,18,0);put('vending',66.9,3.7,pi);
    return fill(out,0,side,f,12);
  }
  const town=b.big>2, w=town?34:b.big>1?28:20, floors=town?3:2;
  put('lodge',101,0,pi,{w,d:14,floors,col:col(0),roof:top(0),name,deck:6});
  // On its deck: tables under umbrellas.
  for(let i=0,n=b.big>1?6:4;i<n;i++){const v=(i-(n-1)/2)*(w-6)/n;if(Math.abs(v)>1.4)put('table',90.9,v+Math.sign(v)*1.4,pi/2,{y:.5,shade:1,ink:i});}
  for(const v of [-8.2,8.2,13.6])put('rack',84.4,v,pi);
  // Fires on both sides of the way in, with people about.
  put('fire',74,-14,.7);put('fire',60,-15.5,2.2);if(b.big>1)put('fire',77,14,-.6);if(town)put('fire',45,-22,1.5);
  for(const v of [4.2,5.4])put('vending',87.2,v,pi,{ink:v>5?1:0});
  put('chat',67,-9.6,0,{n:3});put('chat',80,8.6,0,{n:4});put('chat',66,11.5,0,{n:2});put('chat',52,-10.5,0,{n:4});
  put('bench',84.6,-13.4,pi);if(town){put('bench',84.6,19,pi);put('chat',44,13,0,{n:3});}
  // Food down the right, with places to eat in front of it.
  b.food.forEach((d,i)=>put('hut',52+i*12,-side-1,R,{food:FOODS_AT[d],col:['#c8452f','#1f6f78','#d99a1e'][i%3]}));
  for(const [i,[u,v]] of [[58,-22.5],[58.4,-27],[69,-23.5],[69.6,-28],[80,-24],[80,-28.4]].slice(0,b.big*2).entries())put('table',u,v,.15*(i%3-1),{shade:i%2?0:1,ink:i});
  // Music down the left. Smaller bases have a bar there and nothing else.
  if(b.dj){put('stage',58,side+4.4,L,{});put('bar',79,side-7.5,L);put('tall',70.5,17,0);put('tall',72.5,side-10,0);put('tall',47,18,0);}
  else if(b.big>1)put('bar',70,side-8,L);else{put('tall',66,18,0);put('tall',70,22,0);}
  const store=(u,v,turn,i)=>put('lodge',u,v,turn,{store:true,w:14,d:10,floors:1,col:col(i),roof:top(i),name:'SECOND CHAIR',deck:2.4}); // Sal's shop, a room of its own (inside.js)
  // Lodgings and shops behind, further apart in a small place.
  if(town){
    for(const [i,u] of [46,84].entries())put('hotel',u,side+17+i*2,L,{w:20-2*i,d:12,floors:3+i,col:col(i+1),roof:top(i+1),shop:1});
    for(const [i,u] of [44,66,88].entries())put('hotel',u,-side-17-i,R,{w:18,d:12,floors:[3,4,3][i],col:col(i+3),roof:top(i+2),shop:1});
    put('hotel',107,31,pi,{w:20,d:11,floors:4,col:col(2),roof:top(3)});store(104,-29,pi,4);
  }else if(b.big>1){put('hotel',97,29,pi-.5,{w:16,d:10,floors:2,col:col(1),roof:top(1),shop:1});store(95,-30,pi+.45,2);}
  else store(94,-28.5,pi+.5,1);
  const more={gondola:()=>put('gondola',town?103:84,town?53:side+16,pi-.25,{col:col(0),roof:top(0)}),tower:()=>put('tower',88,-22.5,pi,{col:col(0),roof:top(0)}),church:()=>put('church',88,-24,pi,{col:'#efe9da',roof:top(0)}),
    kota:()=>{put('kota',46,24,L);if(town)put('kota',87,-25,pi);}};
  for(const e of b.extra)more[e]?more[e]():put('statue',86.5,24.5,pi,{what:e});
  put('flags',40,-side+2.5,R);put('cat',29,side+7,2.6);put('pile',31,-side-9,0);if(b.big>1)put('pile',92,town?23:-20,1);
  for(const [u,v] of [[86,-17.5],[94,19.5],b.big>1?[94,-19.5]:[80,-29],[50,side+1],[67,side+1]])put('tree',u,v,0,{lit:1});
  // Woods come in between the buildings.
  for(let i=0;i<(town?26:34);i++){const e=i%2?1:-1, u=34+82*roll(i,5), v=e*(side+(town?33:20)+22*roll(i,6));put('tree',u,v*f,0,{k:.95+.85*roll(i,7)});}
  // Strings of bulbs over the dance floor and the tables, as pairs of ends from one side to the other.
  put('lights',0,0,0,{lines:b.dj?[[48,side+1,48,14],[48,14,68,14],[68,14,68,side+1],[48,14,68,side+1],[68,14,48,side+1],[54,-20,54,-side+1],[54,-20,76,-19],[76,-19,76,-side+1],[54,-side+1,76,-19],[76,-side+1,54,-20]]:[[56,-19,56,-32],[56,-19,74,-19],[74,-19,74,-32],[56,-32,74,-19]]});
  return fill(out,b.big,side,f,w);
}

/* Puts a plan on the ground. `s`, `x` and `way` are where u and v start from and which way u goes. */
const SOLID=['lodge','hotel','gondola','tower','church','hut','stage','kota','cabin'];
export function setDown(pieces,name,at,mid=()=>0){
  const c=Math.cos(at.way), n=Math.sin(at.way), to=(u,v)=>({s:at.s+u*c-v*n,x:at.x+u*n+v*c}), spots=[], walls=[];
  pieces.forEach((p,i)=>{
    Object.assign(p,to(p.u,p.v),{way:at.way+p.turn});if(p.y){const l=pieces.find(q=>q.kind==='lodge');p.x+=mid(to(l.u,l.v).s)-mid(p.s);} // on the lodge's own deck, which is straight
    const k=KIT[p.kind](p), a=Math.cos(p.way), e=Math.sin(p.way), id=name+' '+p.kind+' '+i;
    if(k.size&&!['tree','rack','bench'].includes(p.kind))walls.push({s:p.s,x:p.x,way:p.way,w:k.size[0],d:k.size[1],solid:SOLID.includes(p.kind)});
    if(p.lines)p.lines=p.lines.map(([a,b,c,d])=>{const f=at.flip;return [to(a,b*f),to(c,d*f)];});
    p.own=(k.spots||[]).map(([x,z,face,what,more])=>{const {line=0,...rest}=more, s={s:p.s+z*a-x*e,x:p.x+z*e+x*a,way:p.way+face,do:what,group:id+(line?' b':''),...rest};if(p.y)s.y=(s.y||0)+p.y;spots.push(s);return [x,z,face,what,more];});
  });
  return {pieces,spots,walls};
}
const lay=(b,name,at,o,mid)=>{const c=Math.cos(at.way), n=Math.sin(at.way);return {name,style:b.style,big:b.big,at,...setDown(plan(b,name,o),name,at,mid),s:at.s+70*c,x:at.x+70*n,beat:BEAT};};

/* Where a base fits near the foot of its lift: the flattest open ground around it that no lift crosses, looking up at the hill. */
function fit(course,l){
  let best=null, least=1e9;const inLine=(s,x)=>course.lifts.some(o=>{const a=s-o.foot[0], b=x-o.foot[1], c=Math.cos(o.way), n=Math.sin(o.way), u=a*c+b*n;return u>-9&&u<o.long+9&&Math.abs(b*c-a*n)<7;});
  for(let k=0;k<24;k++)for(const far of [38,50,64,80,100]){
    const a=l.way+pi+(k%2?1:-1)*Math.ceil(k/2)*pi/12, s=l.foot[0]+Math.cos(a)*far, x=l.foot[1]+Math.sin(a)*far;if(s<200||s>course.length-200||Math.abs(x)>course.wide-200)continue;
    // The lodge looks at the lift. The plaza's middle is 70 metres into the plan.
    const c=Math.cos(a), n=Math.sin(a);let low=1e9, high=-1e9, bad=0;
    for(let u=-30;u<=40;u+=14)for(let v=-52;v<=52;v+=13){const p=s+u*c-v*n, q=x+u*n+v*c, y=course.ground(p,q);low=Math.min(low,y);high=Math.max(high,y);if(inLine(p,q))bad+=3;bad+=course.woods(p,q)*.25;const t=course.near(p,q);if(t&&t.edge<0&&Math.abs(v)>14)bad+=.35;}
    const score=(high-low)*1.6+bad+far*.03+Math.abs(a-l.way-pi)*1.1;if(score<least){least=score;best={s:s-70*c,x:x-70*n,way:a,mid:[s,x],high:course.ground(s,x),rise:clamp((course.ground(s+30*c,x+30*n)-course.ground(s-30*c,x-30*n))/60,-.04,.04)};}
  }
  return best;
}

/* The way in to a lodge: people stop at its door, up on the deck, and walk round the bay and the railing. A lodge is straight even where the trail bends,
   so these places are worked out in the world. */
function wayIn(b,course){
  for(const [i,p] of b.pieces.entries()){
    if(p.kind!=='lodge')continue;const S=shell(p), c=Math.cos(p.way), n=Math.sin(p.way), mid=s=>course.centre?.(s)??0, home=mid(p.s)+p.x, id=b.name+' lodge '+i, front=p.d/2+S.deck;
    const out=(x,z)=>{const s=p.s+z*c-x*n;return {s,x:home+z*n+x*c-mid(s)};}, wall=(x,z,w,d)=>b.walls.push({...out(x,z),way:p.way,w,d,solid:false});
    for(const o of b.spots)if(o.group===id&&o.do==='door'){const k=b.spots.filter(q=>q.group===id&&q.do==='door').indexOf(o), two=p.w>18;Object.assign(o,out(two?k?.55:-.75:-.3,S.door+(two?1.15+.5*k:1)),{y:S.floor});}
    if(S.big){ // the bay beside the door, and the railing with nothing in it but the steps
      const post=S.g/2+.45, half=(post-DOOR.half-.15)/2;for(const k of [-1,1]){wall(k*(DOOR.half+.15+half),p.d/2+1.02,half*2,1.9);wall(k*(2.9+p.w/2-.5)/2,front-.05,p.w/2-3.4,.12);}
    }
  }
}
// A made-up mountain can say where a village goes: [name, s, x, way], where you ride in and which way that is.
function home(course,name){
  const h=course.homes?.find(h=>h[0]===name);if(!h)return null;const [,s,x,way]=h, c=Math.cos(way), n=Math.sin(way);
  return {s,x,way,mid:[s+70*c,x+70*n],high:course.ground(s,x),rise:0};
}

const known=new WeakMap();
/* Everything at the foot of this mountain, or null where there is no base. `bases` has one entry for each village, `spots` and `walls` are of all of them.
   A spot is {s, x, way, do, group, h, y, n}: `way` is where a person there looks, 0 along s and growing towards +x. `y` is only there above the snow. */
export function villageOf(course){
  if(course.village!==undefined)return course.village; // free roam works it out while the ground is made (roam.js)
  if(known.has(course))return known.get(course);
  let bases=[];const d=course.decor;
  if(d&&!d.indoor&&d.lodge&&course.finish<1e6){
    if(course.open)bases=(ROAM[d.lodge]||[]).flatMap(([lift,name])=>{const l=course.lifts.find(l=>l.name===lift), at=home(course,name)||l&&fit(course,l), b=styleOf(name);return at?[lay(b,name,{...at,flip:b.flip?-1:1},{})]:[];});
    else{const b=styleOf(d.lodge), half=course.half(course.finish+60);bases=[lay(b,d.lodge,{s:course.finish,x:0,way:0,flip:b.flip?-1:1},{side:clamp(half+6,30,40),lift:[24,-(course.half(course.finish+22)+9.5)]},s=>course.centre?.(s)??0)];}
  }
  for(const b of bases)wayIn(b,course);
  const v=bases.length?{bases,spots:bases.flatMap(b=>b.spots),walls:bases.flatMap(b=>b.walls),beat:BEAT}:null;known.set(course,v);return v;
}
// The nearest base to a place, and how many metres to the middle of its plaza.
/* Crews level the ground a village stands on. How high it should be here, and how much that counts, 0 to 1, or null away from any base. */
export function level(bases,s,x){
  for(const b of bases){const {mid,way,high,rise}=b.at, a=s-mid[0], c=x-mid[1], R=b.big?76:40, d=Math.hypot(a,c);if(d>=R)continue;
    const k=clamp((R-d)/24,0,1);return [high+rise*(a*Math.cos(way)+c*Math.sin(way)),k*k*(3-2*k)*.94];}
  return null;
}
// Open plaza or a building: no tree, side hit or rail belongs here.
export const built=(bases,s,x,room=4)=>bases.some(b=>Math.hypot(b.at.mid[0]-s,b.at.mid[1]-x)<(b.room||(b.big?36:16))+room||[...b.walls,...b.keep||[]].some(w=>{const a=s-w.s, e=x-w.x, c=Math.cos(w.way), n=Math.sin(w.way);return Math.abs(a*c+e*n)<w.d/2+room&&Math.abs(e*c-a*n)<w.w/2+room;}));
export const nearest=(village,s,x)=>[...village?.bases||[],...village?.hoods||[]].reduce((a,b)=>{const far=Math.hypot(b.s-s,b.x-x);return !a||far<a.far?{base:b,far}:a;},null);
/* On skis nobody goes through a building: you are put back beside the nearest wall, and riding straight at it slows you down. */
export function keepOut(walls,p,room=.45){
  for(const w of walls||[]){
    const a=p.s-w.s, e=p.x-w.x;if(Math.abs(a)+Math.abs(e)>w.w+w.d+2)continue;
    const c=Math.cos(w.way), n=Math.sin(w.way), u=a*c+e*n, v=e*c-a*n, pu=w.d/2+room-Math.abs(u), pv=w.w/2+room-Math.abs(v);if(pu<=0||pv<=0)continue;
    const [du,dv]=pu<pv?[Math.sign(u)||1,0]:[0,Math.sign(v)||1], out=pu<pv?pu:pv, s=du*c-dv*n, x=du*n+dv*c;
    p.s+=s*out;p.x+=x*out;const into=-(Math.cos(p.turn)*s+Math.sin(p.turn)*x);if(into>0)p.v*=Math.max(0,1-.25*into);
  }
}
