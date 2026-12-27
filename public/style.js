/* How somebody rides, learned from their own runs, and a computer rider who rides that way. makeStudy watches a player and adds up what they do.
   styleCard is that as a short list of numbers, small enough to send. guestOf turns a friend's card into a rider for crowd.js, who picks their own
   way down with the friend's speed, turns, tricks and habits. Nothing is replayed: ghosts (ghostline.js) do that. No graphics and no page in here. */
import {cancelTrick,loadPad,pop,release} from './freeride.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=a=>a-2*pi*Math.round(a/(2*pi));
export const ENOUGH=90, TRICKS=16, PLACES=12;     // seconds of riding before a style says anything, how many tricks and mountains go on a card
const BINS=17, LONG=1800, KEPT=40;                // speeds are counted in steps of 2 m/s. After half an hour the old riding counts half
const blank=()=>({t:0,dist:0,fast:Array(BINS).fill(0),turns:0,sweep:0,wide:0,secs:0,edge:0,side:0,back:0,tuck:0,woods:0,butters:0,nose:0,pops:0,jumps:0,rails:0,falls:0,bag:{}});
const SUMS=['t','dist','turns','sweep','wide','secs','edge','side','back','tuck','woods','butters','nose','pops','jumps','rails','falls'];
const good=v=>Number.isFinite(v)&&v>=-1e9&&v<=1e9?v:0;
function restored(o){
  const s=blank();if(!o||typeof o!=='object')return s;
  for(const k of SUMS)s[k]=good(o[k]);
  if(Array.isArray(o.fast))s.fast=s.fast.map((_,i)=>Math.max(0,good(o.fast[i])));
  for(const [k,v] of Object.entries(o.bag||{}).slice(0,KEPT))if(/^-?\d{1,2},-?\d{1,2},-?\d$/.test(k)&&Array.isArray(v))s.bag[k]=[Math.max(0,good(v[0])),clamp(good(v[1]),0,9)];
  return s;
}
/* `watch` is called for every moment of your own ride. `place` is a name for the mountain, kept so your rider only turns up where you have been. */
export function makeStudy(saved){
  const all={ski:restored(saved?.ski),board:restored(saved?.board)}, places=(Array.isArray(saved?.places)?saved.places:[]).filter(p=>typeof p==='string').slice(0,PLACES);
  let fall=null, air=null, press=null, rail=null, turn=null, look=0, lie=null, here=0, at='';
  const rest=()=>{air=press=rail=turn=null;};
  function halve(s){for(const k of SUMS)s[k]/=2;s.fast=s.fast.map(v=>v/2);for(const k in s.bag)if((s.bag[k][0]/=2)<.3)delete s.bag[k];}
  function landed(s,a){
    if(a.pop)s.pops++;if(a.time<.45)return;if(a.jump)s.jumps++; // rolling over the side of one doesn't count
    const half=Math.round(a.yaw/pi), flip=Math.round(a.pitch/(2*pi)), grab=a.grab;if(!half&&!flip&&grab<0)return;
    const key=[clamp(half,-8,8),grab,clamp(flip,-2,2)].join(), was=s.bag[key];s.bag[key]=[(was?.[0]||0)+1,Math.min(was?.[1]??9,a.time)];
    const names=Object.keys(s.bag);if(names.length>KEPT)delete s.bag[names.filter(k=>k!==key).sort((a,b)=>s.bag[a][0]-s.bag[b][0])[0]];
  }
  return {
    watch(p,course,dt,place=''){
      if(!(dt>0))return;const s=p.board?all.board:all.ski;
      if(fall===null||p.stats.falls<fall.n||fall.of!==p.stats)fall={of:p.stats,n:p.stats.falls};
      if(p.stats.falls>fall.n){s.falls+=p.stats.falls-fall.n;fall.n=p.stats.falls;rest();}
      if(p.foot||p.fix||p.tumble>0||p.seat>0||p.done||!p.going){rest();return;}
      if(p.surface==='air'){
        if(!air){air={time:0,yaw:0,pitch:0,grab:-1,kind:p.approach?'':'air'};if(!p.fromRail&&!p.pipe){const f=course.open?null:course.features.find(f=>f.kind==='jump'&&p.s>f.s-1&&p.s<f.s+f.lip+4&&Math.abs(p.x-f.x)<(f.width||f.w)/2+1);air.jump=!!f;air.pop=!f&&p.popped;}}
        air.time=p.airTime;air.yaw=p.yaw-p.startYaw;air.pitch=p.pitch;
        if(p.held&&p.grabs.length&&Number.isInteger(p.sector))air.grab=p.sector+(p.tweaked?8:0);
        turn=press=null;return;
      }
      if(air){if(!p.slip)landed(s,air);air=null;}
      if(p.rail){if(rail?.on!==p.rail)rail={on:p.rail,t:0};if(rail.t<.35&&(rail.t+=dt)>=.35)s.rails++;turn=press=null;return;}rail=null;
      if(p.pipe||p.v<1.5){turn=press=null;return;}
      s.t+=dt;s.dist+=p.v*dt;s.fast[clamp(Math.floor(p.v/2),0,BINS-1)]+=dt;
      if(place&&(here=place===at?here+dt:0,at=place,here>20)&&places[0]!==place){const i=places.indexOf(place);if(i>=0)places.splice(i,1);places.unshift(place);places.length=Math.min(places.length,PLACES);}
      if(Math.cos(p.heading)<0)s.back+=dt;if(p.gas>.35&&p.v>7&&!p.low)s.tuck+=dt;
      // Which way the trail goes, and how far from its middle you are. Off the trails there is no middle, only woods or open snow.
      if((look-=dt)<=0){
        look=.2;if(course.open){const n=course.near(p.s,p.x);lie=n&&n.edge<25?{way:n.t.dir[n.i],off:n.off/Math.max(1,n.half-2.2)}:null;if((course.woods?.(p.s,p.x)||0)>.3)s.woods+=.2;}
        else lie={way:p.base||0,off:p.x/Math.max(1,course.half(p.s)-2.2)};
      }
      if(p.press*(p.loaded||0)>.4){if(!press){press=true;s.butters++;if(p.loaded>0)s.nose++;}}else press=null;
      if(!lie){turn=null;return;}
      s.edge+=Math.min(1.3,Math.abs(lie.off))*dt;s.side+=clamp(lie.off,-1.3,1.3)*dt;
      const rel=wrap((p.base||0)+p.turn-lie.way);
      if(!turn||rel*turn.to<-.05){
        if(turn&&turn.t>.4&&turn.top>.06){s.turns+=turn.t;s.sweep+=turn.top*turn.t;s.wide+=Math.abs(turn.x)*turn.t;s.secs+=turn.t*turn.t;} // long turns count for as long as they take
        turn={to:Math.sign(rel)||1,t:0,x:0,top:0};
      }
      turn.t+=dt;turn.x+=p.v*Math.sin(rel)*dt;turn.top=Math.max(turn.top,Math.min(1.5,Math.abs(rel)));
      if(s.t>LONG)halve(s);
    },
    time:sport=>all[sport==='board'?'board':'ski'].t,
    card(sport){return styleCard(all[sport==='board'?'board':'ski'],places);},
    get data(){return {ski:all.ski,board:all.board,places};}
  };
}
const round=(v,n=2)=>+(+v||0).toFixed(n);
/* A trick's difficulty for the air it was done in, on the scale contests use: 0 is a first straight air, 1 is a final. */
const worth=([half,grab,flip],air)=>clamp(((Math.abs(half)+Math.abs(flip)*2+(grab>=0?.7:0))/Math.max(.35,air-.35)-1)/2.6,0,1);
// The style as a card, or null until there is enough riding to go by.
export function styleCard(s,places=[]){
  if(s.t<ENOUGH)return null;
  const share=(p)=>{let n=s.fast.reduce((a,b)=>a+b,0)*p;for(let i=0;i<BINS;i++){if(n<=s.fast[i])return 2*(i+n/Math.max(1e-6,s.fast[i]));n-=s.fast[i];}return 2*BINS;};
  const km=Math.max(.3,s.dist/1000), T=Math.max(1,s.turns), tricks=Object.entries(s.bag).map(([k,[n,air]])=>[...k.split(',').map(Number),round(n,1),round(air)]).sort((a,b)=>b[3]-a[3]);
  const hard=tricks.map(t=>worth(t,t[4])).sort((a,b)=>b-a).slice(0,5), tried=tricks.reduce((n,t)=>n+t[3],0);
  return {v:1,pace:round(share(.6),1),top:round(share(.95),1),sweep:round(s.sweep/T),wide:round(s.wide/T,1),secs:round(s.secs/T,1),edge:round(s.edge/s.t),side:round(s.side/s.t),back:round(s.back/s.t),tuck:round(s.tuck/s.t),woods:round(s.woods/s.t),
    butters:round(s.butters/km),nose:round(s.butters?s.nose/s.butters:0),pops:round(s.pops/km),steel:round((s.rails+.5)/(s.rails+s.jumps+1)),hits:round((s.rails+s.jumps)/km),falls:round(s.falls/km),
    miss:round(s.falls/Math.max(4,s.falls+tried+s.rails)),able:round((hard.length?hard.reduce((a,b)=>a+b,0)/Math.max(3,hard.length):0)*clamp(1.1-s.falls/Math.max(6,tried*2),.5,1)),
    bag:tricks.slice(0,TRICKS),places:places.slice(0,PLACES)};
}
/* What a card may hold: [least, most]. A card comes from someone else's phone, so everything outside this is brought back in. */
export const RANGE={pace:[3,26],top:[4,34],sweep:[.05,1.4],wide:[.5,40],secs:[.4,12],edge:[0,1.3],side:[-1.3,1.3],back:[0,1],tuck:[0,1],woods:[0,1],butters:[0,30],nose:[0,1],pops:[0,30],steel:[0,1],hits:[0,40],falls:[0,30],miss:[0,1],able:[0,1]};
export function cleanStyle(o){
  if(!o||o.v!==1)return null;const c={v:1};
  for(const [k,[a,b]] of Object.entries(RANGE)){if(!Number.isFinite(o[k]))return null;c[k]=clamp(o[k],a,b);}
  c.bag=(Array.isArray(o.bag)?o.bag:[]).filter(t=>Array.isArray(t)&&t.length===5&&t.every(Number.isFinite)).slice(0,TRICKS).map(([h,g,f,n,air])=>[clamp(Math.round(h),-8,8),clamp(Math.round(g),-1,15),clamp(Math.round(f),-2,2),clamp(n,0,1e4),clamp(air,.4,9)]);
  c.places=(Array.isArray(o.places)?o.places:[]).filter(p=>typeof p==='string'&&/^[a-z0-9]{1,20}$/i.test(p)).slice(0,PLACES);
  return c;
}
/* A trick they really do, that fits in this much air. Now and then one is held too long, as often as they fall. */
export function pickTrick(style,air,rnd=Math.random){
  const fits=style.bag.filter(t=>t[4]<=air+.1), all=fits.reduce((n,t)=>n+t[3],0);if(!all||air<.45)return {half:0,side:1,grab:undefined,flip:0,late:false};
  // What the air is big enough for counts more: nobody wastes the big jump.
  const by=fits.map(t=>t[3]*(.4+t[4]/air)), sum=by.reduce((a,b)=>a+b,0);let n=rnd()*sum, i=0;while(i<fits.length-1&&(n-=by[i])>0)i++;
  const [half,grab,flip]=fits[i];
  return {half:Math.abs(half),side:half<0?-1:1,grab:grab<0?undefined:grab%8,tweak:grab>7,flip,late:Math.abs(half)>1&&rnd()<style.miss*.6};
}
// Off the snow, a trick of theirs, flown the way you would with your thumbs.
export function flyOwn(b,course,dt=1/60){
  const p=b.p;p.quickKit=true;p.move=p.gas=0;
  if(p.airTime<.05)return;
  if(!b.flying){b.flying=true;b.trick=p.approach||p.fromRail?null:pickTrick(b.style,p.left+p.airTime);}
  const t=b.trick;if(!t||t.half===undefined)return;
  p.level=t.late?'advanced':'beginner';
  const turned=(p.yaw-p.startYaw)*t.side+p.spin*t.side*.12, goal=t.half*pi;
  if(t.half&&p.left>(t.late?.1:.3)&&(t.late||turned<goal-.25))p.move=t.side;
  if(t.flip&&p.airTime<.7*Math.abs(t.flip)&&Math.abs(p.pitch)+Math.abs(p.flip)*.14<2*pi*Math.abs(t.flip)-1.1)p.gas=Math.sign(t.flip);
  if(t.grab!==undefined){const on=p.airTime>.2&&p.left>.36;if(on&&!t.done)loadPad(p,Math.sin(t.grab*pi/4),Math.cos(t.grab*pi/4),course,t.tweak);else if(p.held){release(p);t.done=true;}} // let go once: a second grab would count as a double tap
}
/* What they do on plain snow besides turning: tuck, butter, and pop off nothing in particular. Runs after drive() in crowd.js has steered. */
export function flair(b,course,dt){
  const p=b.p, y=b.style, m=b.butter;b.flying=false;p.level='beginner';
  if(m){
    m.t+=dt;p.move=p.gas=0;
    if(m.t>m.long||p.v<2||p.surface!=='snow'||p.down){cancelTrick(p);b.butter=null;return;}
    loadPad(p,0,0,course);if(m.t>.12&&m.t<m.long-.35){p.gas=m.way*.62;p.move=m.t>.45?m.side*m.much:0;}
    return;
  }
  if(p.surface!=='snow'||p.windup||p.tumble>0||p.down||p.seat>0||b.resting>0||p.foot||p.fix)return;
  if(y.tuck>.15&&p.v<b.own.pace&&p.v>4&&p.gas>=0)p.gas=Math.max(p.gas,.7);
  if(p.v<4.5||b.shuffle>0)return;
  const free=course.open?course.jibsAt(p.s,p.x).length===0:!course.features.some(f=>!['roller','pipe','mound','spine','banks'].includes(f.kind)&&f.s>p.s-4&&f.s<p.s+30);if(!free)return;
  const roll=Math.random()*1000/(p.v*dt);
  if(roll<y.butters&&p.v<15&&Math.abs(p.grade)<.32)b.butter={t:0,long:1+Math.random()*1.1,way:Math.random()<y.nose?1:-1,side:Math.random()<.5?-1:1,much:.35+.65*y.able};
  else if(roll<y.butters+y.pops)pop(p,course);
}
// Jumps or rails, whichever they go for.
export const likes=style=>row=>{const by=row.map(f=>f.kind==='rail'?.1+style.steel:1.1-style.steel);let n=Math.random()*by.reduce((a,b)=>a+b,0), i=0;while(i<row.length-1&&(n-=by[i])>0)i++;return row[i];};
/* A friend's rider, ready for the list of computer riders. `card` is {name, sport, goofy, poles, style}. */
export function guestOf(id,card){
  const y=cleanStyle(card.style);if(!y)return null;
  const pace=clamp((y.pace+y.top)/2,4,24), wide=clamp(y.wide*.75,2.5,28), sweep=clamp(y.sweep*.92,.08,1.1), quick=clamp(4.2-y.secs*.42,1.5,3.6), park=y.hits>.6, woods=y.woods>.08;
  const skill=woods&&y.woods>.25?'trees':y.hits>1.2?'park':y.pace>18?'racer':y.pace>11.5?'carver':'cruiser';
  const own={pace,sweep,wide,round:quick,rest:[70+y.pace*3,190],steep:clamp(.36+y.pace*.022,.42,.85),level:'beginner',park,woods};
  const line=(of,m,k=1)=>({of,wide:.8,metres:wide*m,at:clamp(y.edge*1.1,.05,1),sweep:clamp(sweep*k,.06,1.2),pop:y.pops>1.5,soft:woods,over:woods?2:0,bend:y.tuck>.3?1:0});
  return {guest:id,name:card.name,sport:card.sport==='board'?'board':'ski',goofy:!!card.goofy,poles:!!card.poles,style:y,skill,own,lines:[line(4,1),line(2,1.35,1.1),line(1,.6,.8)],side_:y.side,pick:likes(y),air:[{}],
    contestant:()=>({able:y.able,pace:clamp(y.top,11,30.5),trick:(air,rnd)=>pickTrick(y,air,rnd)})};
}
/* The style in a few plain words. `grab(i)` gives the name of a grab on this rider's dial. */
export function inWords(style,grab=()=>''){
  const y=style, out=[y.pace<8?'Easy pace':y.pace<13?'Smooth cruiser':y.pace<18?'Rides fast':'Rides flat out'], says=(yes,w)=>{if(yes)out.push(w);};
  says(true,y.sweep<.22?'straight down the hill':y.wide>14?'big wide turns':y.secs<1.8?'quick short turns':'round turns');
  says(y.woods>.12,'loves the trees');says(y.back>.25,'rides switch a lot');says(y.butters>1.2,'butters everywhere');says(y.steel>.65&&y.hits>.8,'goes for the rails');
  const t=y.bag.find(t=>Math.abs(t[0])>1||t[2]||t[1]>=0);
  if(t){const spin=Math.abs(t[0])*180, g=t[1]<0?'':grab(t[1]);out.push('favorite trick: '+[t[2]?t[2]<0?'backflip':'front flip':'',spin?(t[0]<0?'right ':'left ')+spin:'',g].filter(Boolean).join(' '));}
  return out.join(', ')+'.';
}
