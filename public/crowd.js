/* Everyone else on the mountain: computer riders who each ski or ride their own way. A first-timer wedges from side to side, a carver fills the
   whole trail, a park rider looks for the next jump, a tree rider disappears into the woods. No graphics in here; crowdview.js draws them.
   They use the same snow and the same legs as you do. None of them ever steers you. You can touch, bump and land on each other: bump.js and crowdlife.js. */
import { fly } from './contest.js';
import {advance,along,beside,pilot,pop,spawn} from './freeride.js';
import {fall,sit} from './moves.js';
import {EASY,cellAt} from './population.js';
import {levelOf} from './course.js';
import {flair,flyOwn} from './style.js';
import {PLACES,KEEP,cuts,laneOf,clearOf,gapOf,onSled,outOfWay,seen,standing,theirs,turnUp} from './convoy.js';
export {PLACES,turnUp};
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=a=>a-2*pi*Math.round(a/(2*pi)), any=(a,b)=>a+(b-a)*Math.random();

/* How each kind of rider goes down the hill. pace: metres a second they are happy at. sweep: how far across the hill they point in a turn.
   wide: metres from side to side. round: how quickly one turn becomes the next. rest: seconds between stops. steep: the steepest they'll go. */
export const SKILLS={
  first:{pace:4.8,sweep:.95,wide:13,round:1.6,rest:[18,40],steep:.3,level:'beginner',trails:['green','blue']},
  cruiser:{pace:9.5,sweep:.62,wide:9,round:2.6,rest:[45,110],steep:.42,level:'beginner',trails:['green','blue']},
  carver:{pace:15,sweep:.8,wide:19,round:2.2,rest:[80,160],steep:.6,level:'advanced'},
  racer:{pace:21,sweep:.34,wide:9,round:2.4,rest:[90,200],steep:.8,level:'advanced'},
  park:{pace:13.5,sweep:.42,wide:8,round:3,rest:[60,140],steep:.7,level:'beginner',park:true},
  trees:{pace:10,sweep:.4,wide:6,round:3.4,rest:[70,150],steep:.8,level:'beginner',park:true,woods:true}
};
/* Ten more riders, on top of the four in hub.js. `kit` is an outfit from the wardrobe. `with` rides along behind the one before. */
export const CAST=[
  {name:'Wren',sport:'ski',skill:'carver',kit:'retro',cm:170,kg:64,skin:'#c98d62',head:'five',poles:true},
  {name:'Otis',sport:'board',skill:'first',kit:'lumber',cm:178,kg:84,skin:'#f0cbb0',head:'one'},
  {name:'Mika',sport:'ski',skill:'cruiser',kit:'yeti',cm:165,kg:60,skin:'#e0ac86',head:'four',poles:true},
  {name:'Dez',sport:'board',skill:'carver',kit:'blackout',cm:183,kg:82,skin:'#54331f',head:'three',goofy:true},
  {name:'Lark',sport:'ski',skill:'first',kit:'swirl',cm:162,kg:58,skin:'#a06a45',head:'six',poles:true},
  {name:'Rook',sport:'ski',skill:'racer',kit:'track',cm:180,kg:80,skin:'#e8bd9c',head:'two',poles:true},
  {name:'Fern',sport:'board',skill:'trees',kit:'olive',cm:168,kg:62,skin:'#7b4d32',head:'five'},
  {name:'Bram',sport:'ski',skill:'cruiser',kit:'crew',cm:185,kg:90,skin:'#f0cbb0',head:'one',poles:true},
  {name:'Suki',sport:'ski',skill:'cruiser',with:true,kit:'cream',cm:160,kg:54,skin:'#e0ac86',head:'four',poles:true},
  {name:'Cade',sport:'board',skill:'park',kit:'staten',cm:176,kg:74,skin:'#6d4630',head:'three',goofy:true,air:[{grab:2},{spin:1,grab:2},{spin:-1},{grab:6}]}
];
// The most a device can have out at once. How many there really are comes from population.js: it depends on the resort and the spot you are at.
export const howMany=(want,{phone=false,step=3}={})=>want==='off'?0:Math.min(phone?9:14,step<2?6:99);
// How well this kind of rider suits a trail of this color. A first-timer is hardly ever on a black run.
export const suits=(b,level)=>(EASY[b.skill]||EASY.park)[level||'']??.08;
// What kind of place you are at, for population.js.
export function spotOf(course,P){
  if(course.open){
    const n=course.near(P.s,P.x), lift=Math.min(1e4,...course.lifts.flatMap(l=>[l.foot,l.top]).map(([s,x])=>Math.hypot(s-P.s,x-P.x)));
    return {level:n?n.t.kind==='park'||n.t.kind==='pipe'?'park':n.t.kind==='glade'||n.t.kind==='bowl'?n.t.kind:n.t.level:'free',half:n?n.half:17,lift,off:n?n.edge:80,cell:cellAt(n?.t.n??'',P.s,P.x)};
  }
  const leg=course.legs?.findLast?.(l=>l.s<=P.s)?.id||course.id||'';
  return {level:levelOf(leg)||(course.features.some(f=>f.kind==='jump')?'park':''),half:course.half(P.s),down:clamp(P.s/course.finish,0,1),cell:cellAt(leg,P.s)};
}
// And how many of them get a full body. The rest are simple figures, so far off that you can't tell.
export const bodies=({phone=false,step=3}={})=>Math.min([2,3,3,4,6,8,8][step],phone?4:8);

// `racing` is set on a rider in a contest (contest.js): in a race they ride like a racer at their own pace, and never stop for a rest.
// `own` is set on a friend's rider, who goes down the hill the way that friend does (style.js).
const skillOf=b=>b.racing||b.own||SKILLS[b.skill]||SKILLS.park;
const heading=p=>p.base+p.turn, LEVELS=new WeakMap(), PLAIN=['roller','pipe','mound','spine','banks','knuckle'];
const steepness=(course,s,x,way=0)=>{const f=course.open?(a)=>course.ground(s+a*Math.cos(way),x+a*Math.sin(way)):a=>course.base(s+a);return (f(0)-f(60))/60;};
const clear=(course,s,x)=>!course.block?.(s,x)&&!course.features.some(f=>course.open?Math.hypot(f.s-s,f.x-x)<f.end+8:!['roller','pipe'].includes(f.kind)&&s>f.s-16&&s<f.s+f.end+3&&Math.abs(x-f.x)<(f.width||f.w)/2+2.2);

/* Right behind you and out of sight, for a crew member who lost you, or beside you while you stand still. Null if there is no room just now. */
export function rejoin(b,i,course,P,hidden){
  if(course.city||course.street)return null;const w=(P.base||0)+P.turn, room=(s,x)=>!course.block?.(s,x)&&(course.open||Math.abs(x)<course.half(Math.max(0,s))-1&&s<course.finish+30)&&clear(course,s,x);
  const at=(u,v)=>({s:P.s+u*Math.cos(w)-v*Math.sin(w),x:P.x+u*Math.sin(w)+v*Math.cos(w),base:P.base||0});
  if(b.first&&P.v<1&&!P.foot){const [u,v]=[[1.2,3.4],[.3,-3.2],[2.4,-5.4],[-1,5.8]][i%4];for(const [a,c] of [[u,v],[u,-v*1.9],[u-3,v*1.9],[u+2,v*2.6]]){const o=at(a,c);if(!course.block?.(o.s,o.x)&&(course.open||Math.abs(o.x)<course.half(Math.max(0,o.s))-.8))return {...o,v:0};}}
  for(let n=0;n<10;n++){const o=at(-any(P.v<1?9:15,34),any(-1,1)*7);if(room(o.s,o.x)&&hidden(o.s,o.x))return {...o,v:P.v<1||P.foot&&!(P.sled>0)?0:P.v+2};}
  return null;
}
/* Somewhere for this rider to come from: up the hill behind you, or a good way down it. `hidden(s,x)` says whether you could see them appear.
   `first` is when you have just arrived yourself, and everyone is already on the hill. Null if there is nowhere good just now. */
export function place(b,course,P,hidden,first=false){
  const k=skillOf(b);
  if(course.city||course.street)return null; // nobody else rides the stairs. People stand on the pavement and watch
  if(course.open){
    const all=[], least=first?24:55, mine=course.near(P.s,P.x)?.t, seldom=t=>Math.random()>suits(b,t.kind==='park'?'park':t.kind==='glade'||t.kind==='bowl'?t.kind:t.level);
    for(const t of course.trails){
      if(!t.title||t.kind==='pipe'||t.p.length<10||k.trails&&!k.trails.includes(t.level)||t.kind==='glade'&&!k.woods||t!==mine&&seldom(t))continue;
      for(let i=1;i<t.p.length-6;i++){
        const [s,x]=t.p[i], far=Math.hypot(s-P.s,x-P.x);if(far<least||far>260||!first&&far<210&&!hidden(s,x))continue;
        all.push([t,i]);
      }
    }
    // Nearly always on the trail you are on yourself, so you have company.
    const here=all.filter(([t])=>t===mine), from=here.length>3&&Math.random()<.85?here:all;
    for(let n=0;n<8&&from.length;n++){
      const [t,i]=from[Math.random()*from.length|0], half=Math.min(t.l[i],t.r[i]), off=any(-.6,.6)*half, way=t.dir[i], s=t.p[i][0]-Math.sin(way)*off, x=t.p[i][1]+Math.cos(way)*off;
      if(clear(course,s,x)&&steepness(course,s,x,way)<k.steep)return {s,x,base:way};
    }
    return null;
  }
  // At the top of a run they come from just above it, past you and away.
  const top=P.s<70, behind=!first&&!(top&&course.decor.indoor)&&Math.random()<(P.v<2?.9:k.pace>Math.max(6,P.v)?.8:.25), s=P.s+(behind?-(top?any(14,30):any(48,66)):first?any(16,280):any(200,300)), x=any(-.65,.65)*course.half(Math.max(0,s));
  if(s<(behind?-34:8)||s>course.finish-70||behind&&!hidden(s,x)||!clear(course,s,x)||steepness(course,s,x)>k.steep)return null;
  return {s,x,base:0};
}
// They tumble like you do, but keep all their gear on (`keeps`), so nobody is left hunting for a ski in your way.
export function begin(b,course,at,first=false){
  const p=spawn(course,at.s,at.x), k=skillOf(b);
  Object.assign(p,{base:at.base,keeps:true,level:k.level,goofy:!!b.goofy,board:b.sport==='board',kg:(b.kg||74)+10,tall:((b.cm||175)/175)**2,going:true,v:k.pace*.7});course.at?.(p);
  p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  if(b.own&&Math.random()<b.style.back)p.heading=p.yaw=pi; // switch, as often as they do
  Object.assign(b,{butter:null,flying:false});
  Object.assign(b,{p,side:Math.random()<.5?-1:1,want:0,line:any(-.45,.45),restIn:any(...k.rest),resting:0,stood:0,over:0,goal:null,onto:null,plan:null,trick:null,swing:any(0,6),into:0,way:undefined,wing:undefined,sway:0,band:0,u:0,w:0,step_:null,wait_:undefined,aim:null,stuck:0,back:0,turns:0});
  // Some are standing about when you get there, and set off when they are ready.
  if(first&&!k.park&&Math.random()<.4){b.resting=any(3,14);p.v=0;p.vy=0;}
  return p;
}
// Too far away to matter, or finished.
export function gone(b,course,P,hidden){
  const p=b.p, far=Math.hypot(p.s-P.s,p.x-P.x);if(b.over>3&&(far>120||hidden(p.s,p.x))||b.over>25||b.stood>40)return true;
  return course.open?far>340||far>150&&hidden(p.s,p.x)&&P.v>4&&b.stood>6:p.s-P.s>(P.v<2?230:340)||p.s-P.s<-95;
}

/* Turns, one after the other, in a lane down the trail. The hill is described the same way on a trail and in free roam: `off` metres left of
   the middle, `half` metres to the edge, `dir` the way the trail goes, and `rel` how far across it they point. */
function lie(b,course){
  const p=b.p;if(!course.open)return {off:p.x,half:course.half(p.s),dir:p.base,rel:p.turn};
  let n=b.onto&&course.near(p.s,p.x,null,false,b.onto.n)||course.near(p.s,p.x,heading(p));if(!n)return null;
  // At the end of a trail, carry on down whichever one it runs into.
  if(n.i>=n.t.p.length-3){const a=heading(p), next=[14,30,50].map(d=>course.near(p.s+Math.cos(a)*d,p.x+Math.sin(a)*d,a)).find(o=>o&&o.t!==n.t&&o.edge<8&&o.i<o.t.p.length-4&&Math.cos(o.t.dir[o.i]-a)>-.2);if(next){b.onto=next.t;n=course.near(p.s,p.x,null,false,next.t.n)||n;}}
  const a=n.t.dir[n.i-1], dir=a+wrap(n.t.dir[n.i]-a)*n.k;return {off:n.off,half:n.half,dir,rel:wrap(heading(p)-dir),n};
}
// Side hits by trail, so a park rider can look along the one they are on.
const hitsOn=(course,t)=>{let m=LEVELS.get(course);if(!m){m=new Map();for(const h of course.hits)m.has(h.t)?m.get(h.t).push(h):m.set(h.t,[h]);LEVELS.set(course,m);}return m.get(t)||[];};
// The clearest way past whatever stands on this trail: jumps and rails are left to those who want them.
export function around(b,course,at){
  const p=b.p, reach=12+p.v*2.2, row=course.features.filter(f=>!PLAIN.includes(f.kind)&&f.s+(f.end||0)>p.s-1&&f.s-p.s<reach);if(!row.length)return null;
  const need=1.6, hits=x=>row.some(f=>Math.abs(x-f.x)<(f.width||f.w)/2+need), edge=at.half-1.2, ahead=p.x+Math.sin(at.rel)*8;
  if(!hits(p.x)&&!hits(ahead))return null;
  let best=null;for(const x of [p.x,...row.flatMap(f=>[-1,1].map(k=>f.x+k*((f.width||f.w)/2+need+.3)))])if(Math.abs(x)<edge&&!hits(x)&&(best===null||Math.abs(x-p.x)<Math.abs(best-p.x)))best=x;
  if(best===null)return null;
  const gap=Math.max(0,Math.min(...row.map(f=>f.s))-p.s);return clamp(Math.atan2(best-p.x,gap*.55+3),-.85,.85);
}
/* The line somebody picks. Nobody makes the same turn all the way down: they carve the whole trail for a while, then make short turns down one
   side, then let it run through a bend. Each stretch lasts 60 to 200 metres, and then they choose again.
   wide: metres from side to side. at: which lane, -1 to 1. sweep: how far across the hill they point. bend: how much they cut the inside of bends.
   pop: hop off the bank at the edge. soft: go where the snow is deep. over: metres past the edge they will go. */
const LINES={
  first:[{of:3,wide:.95,at:.1},{of:2,wide:.55,at:.8},{of:1,wide:.4,at:.9,sweep:.75}],
  cruiser:[{of:3,wide:.5,at:.5},{of:2,wide:.95,at:.1,sweep:.75},{of:2,wide:.28,at:.9,sweep:.45},{of:1,wide:.35,at:.5,sweep:.3,bend:1}],
  carver:[{of:4,wide:1.75,at:0,sweep:.95},{of:2,wide:.85,at:.9},{of:2,wide:.45,at:.8,sweep:.6},{of:1,wide:1.2,at:.5,sweep:1.1}],
  racer:[{of:3,wide:.75,at:.6,bend:1},{of:2,wide:.2,at:.4,sweep:.16,bend:1.4},{of:1,wide:1.2,at:.2,sweep:.5,bend:.6}],
  park:[{of:4,wide:1.75,at:0,sweep:.62,pop:true},{of:2,wide:.5,at:1,sweep:.5,pop:true},{of:1,wide:.4,at:.4,sweep:.3}],
  trees:[{of:4,wide:.35,at:1,soft:true,over:3},{of:2,wide:.4,at:1,soft:true,over:2,sweep:.55},{of:1,wide:1,at:0}]
};
function plan(b,course,at,dt){
  const p=b.p;let l=b.plan;
  if(!l||(l.left-=p.v*dt)<0){
    const list=(b.racing?LINES.racer:b.lines||LINES[b.skill]||LINES.park).filter(o=>o!==l?.of), all=list.reduce((n,o)=>n+o.of,0);let n=Math.random()*all, of=list[0];for(const o of list)if((n-=o.of)<0){of=o;break;}
    l=b.plan={of,left:any(60,200),lane_:(Math.random()<.5?-1:1)*of.at*any(.75,1.05)+any(-.12,.12),k:any(.85,1.15),sweep:of.sweep&&of.sweep*any(.9,1.1),pop:of.pop,over:of.over||0,to:0,bend:0,
      wide(room){return Math.max(3.5,(of.metres||of.wide*room)*this.k);},lane(room){return clamp(this.lane_+this.bend,-1.1,1.1)*room+this.to;}};
  }
  // Look ahead: which way the trail bends, and where the soft snow is.
  if(l.of.bend){let bend=0;if(course.open){const t=at.n.t, j=Math.min(t.dir.length-1,at.n.i+4);bend=wrap(t.dir[j]-t.dir[at.n.i]);}else bend=Math.atan(course.bend(p.s+45)/1)-Math.atan(course.bend(p.s+5)/1);l.bend+=(clamp(bend*3.5,-.9,.9)*l.of.bend-l.bend)*(1-Math.exp(-1.2*dt));}
  if(l.of.soft&&!course.open&&(l.look=(l.look||0)-dt)<0){
    l.look=.7;const half=course.half(p.s+22);let best=null,most=.2;for(let x=-half-2;x<=half+2;x+=1.5){const v=course.snow(p.s+22,x)-Math.abs(x-p.x)*.012;if(v>most&&!course.block?.(p.s+22,x)){most=v;best=x;}}
    l.seek=best;
  }
  if(l.of.soft){const room=Math.max(1,at.half-2.2);l.to+=((l.seek==null?0:l.seek-l.lane_*room)-l.to)*(1-Math.exp(-1.5*dt));}
  return l;
}
/* Your story crew (squad.js) ride with you. `lead` is whom they are with: {p, gap, lane}, a few metres ahead of you or behind, each in a place of their own.
   They go as fast as it takes to stay there, stop when you stop, and wait below if you are slow. You are never slowed down or steered by them. */
function keepUp(b,course,dt,k){
  const p=b.p, q=b.lead.p, a=p.s-q.s, e=p.x-q.x, far=Math.hypot(a,e), way=q.base+q.turn, still=standing(q)||b.care>0&&q.v<3, below=p.y<q.y-.4, gap=gapOf(b), ontop=!clearOf(b)&&b.u>-1;
  b.care=q.tumble>0?4:Math.max(0,(b.care||0)-dt); // you went down: nobody rides on until you do
  const rel=course.open?a*Math.cos(way)+e*Math.sin(way):a;b.rel=b.rel===undefined||still?rel:b.rel+(rel-b.rel)*(1-Math.exp(-2*dt));
  b.hold=still&&(far<9||below)&&!(ontop&&b.u<8&&p.v>1)||!still&&b.rel>b.lead.gap+45;
  b.pace=b.hold?0:still?ontop&&b.u<8?3:clamp(far*.3,2.5,9):clamp(q.v+clamp((gap-b.rel)*.28,-6,7),2.5,Math.max(k.pace,q.v)+7);if(ontop&&!still&&!b.hold&&b.u<40)b.pace=Math.max(b.pace,q.v+1.5); // on your line they get off it, and never slow down in front of you
  b.restIn=99;b.held=b.hold?(b.held||0)+dt:0;
  // Off the marked trails they come your way instead of keeping to theirs.
  if(course.open&&(b.look2=(b.look2||0)-dt)<0){b.look2=.4;const n=course.near(q.s,q.x), m=course.near(p.s,p.x);b.yours=n?n.off:0;b.strip=n&&n.edge<0?{half:n.half,off:n.off}:null;b.astray=!n||!m||n.edge>12||m.edge>12||n.t!==m.t||far>45;}
}
// The way to a point on your line a little further on than they are, with a few turns on the way.
function astray(b,dt){
  const p=b.p, q=b.lead.p, way=b.way, lane=laneOf(b), on=(q.v<1?0:Math.max(b.rel,gapOf(b))+12), s=q.s+on*Math.cos(way)-lane*Math.sin(way), x=q.x+on*Math.sin(way)+lane*Math.cos(way);
  b.swing=(b.swing||0)+dt*1.7;const dir=Math.atan2(x-p.x,s-p.s);return {off:0,half:30,dir,rel:wrap(heading(p)-dir),free:q.v>4?.38*Math.sin(b.swing):0};
}
function drive(b,course,dt,people){
  const p=b.p, k=skillOf(b);p.move=p.gas=0;
  if(p.tumble>0)return;
  // Waiting for you: skiers stand, snowboarders sit down after a while.
  if(b.lead&&b.hold){p.going=true;b.stood=0;if(p.v>.3)p.gas=-1;else if(p.board&&!p.seated&&p.seat<.01&&b.held>9)sit(p);return;}
  // A rest at the side: skiers stand, snowboarders sit down in the snow.
  if(b.resting>0){
    if(p.v>.3){p.gas=-1;return;}
    b.resting-=dt;b.stood+=dt;if(p.board&&!p.seated&&p.seat<.01&&b.resting>4)sit(p);
    if(b.resting<=0){if(p.seated)sit(p);b.restIn=any(...k.rest);b.stood=0;}return;
  }
  if(p.seated){sit(p);return;}if(p.seat>0)return;
  // Beginners sit down without meaning to now and then.
  if(b.skill==='first'&&p.v>2.6&&Math.random()<dt/80){p.down=1;p.stats.falls++;fall(p,p.v,p.v*.4,b.side);return;}
  p.going=true;const at=b.lead&&course.open&&b.astray?astray(b,dt):lie(b,course);
  if(!at||at.n&&(at.n.edge>45||at.n.i>=at.n.t.p.length-2)||p.s>course.finish-8||course.liftAt?.(p.s,p.x)){b.over+=dt;p.gas=-1;return;}
  b.over=Math.max(0,b.over-dt);b.stood=p.v<.6?b.stood+dt:0;
  // Come to a stop against the front of a jump or a rail, and they shuffle back and sideways until they are past it.
  if(b.stood>2.5&&!course.open&&p.grade>.05){
    const h=(x)=>course.height(p.s+.3,x)-course.height(p.s,x);let to=1;for(let d=.5;d<9;d+=.5){const k=[1,-1].find(k=>Math.abs(p.x+k*d)<at.half-1&&h(p.x+k*d)<0);if(k){to=k;break;}}
    p.x+=to*1.3*dt;p.s-=.5*dt;b.shuffle=1.2;b.side=to;
  }
  // Bogged down in deep snow on the open mountain, they wade back to the trail, round whatever tree is in the way.
  if(b.stood>6&&course.open){
    const to=at.dir+clamp(-at.off*.08,-1.2,1.2), way=[0,.7,-.7,1.4,-1.4].map(a=>to+a).find(a=>!course.around(p.s+Math.cos(a)*1.4,p.x+Math.sin(a)*1.4,.9).length)??to;
    p.s+=Math.cos(way)*1.1*dt;p.x+=Math.sin(way)*1.1*dt;p.turn=way;p.yaw=way;p.y=course.height(p.s,p.x);return;
  }
  if((b.shuffle=(b.shuffle||0)-dt)>0){p.x+=b.side*1.3*dt;p.y=course.height(p.s,p.x);return;}
  // Two who ride together: the second keeps a few metres behind the first, and stops when they stop.
  const mate=b.mate&&!b.mate.out&&b.mate.p, by=mate?Math.hypot(mate.s-p.s,mate.x-p.x):99, pair=by<45&&mate, pace=b.lead?b.pace:pair?clamp(mate.v+(by-7)*.45,1,k.pace+5):k.pace;
  if(pair&&b.mate.resting>2&&by<12){b.resting=b.mate.resting;return;}
  let want=null, quick=k.round, tight=false, sweep=k.sweep;
  if(at.free!==undefined){want=at.free;quick=5;}else
  /* Where the turn goes next. */
  if((b.restIn-=dt)<0&&p.v>1){ // off to one side first, out of everybody's way
    const to=(at.off<0?-1:1)*(at.half-1.6);want=clamp((to-at.off)/9,-.8,.8);quick=3;
    if(Math.abs(to-at.off)<1.4||b.restIn<-9){b.resting=any(6,15);return;}
  }
  else{
    if(k.woods&&course.open){b.into-=dt;if(b.into<-any(8,20)){b.into=any(6,12);b.line=(Math.random()<.5?-1:1);}}
    const deep=b.into>0, room=Math.max(1,at.half-2.2), line=plan(b,course,at,dt), wide=Math.min(line.wide(room),b.lead?2*(Math.abs(b.lead.lane)-KEEP):99,room*1.8), lane=b.lead?clamp((course.open?b.yours||0:b.lead.p.x)+(Math.cos(b.way-at.dir)<0?-1:1)*laneOf(b),-room,room):deep?b.line*(at.half+9):pair?clamp(at.off,-room,room)*.5:clamp(line.lane(room),-(room-wide/2)-line.over,room-wide/2+line.over), x=at.off-lane;
    if(!deep&&!pair)sweep=line.sweep||sweep;if(b.lead)sweep*=clamp(1+(b.u+15)/35,.25,1); // left behind, they point it down the hill
    if(x*b.side>wide/2){
      b.side=-b.side;
      // At the bank along the edge, a park rider pops off it before coming back across.
      if(line.pop&&p.v>7&&p.surface==='snow'&&Math.abs(at.off)>at.half*.55&&Math.random()<.6){b.trick=Math.random()<.5?{}:{grab:[2,3,6][Math.random()*3|0]};pop(p,course);}
    }
    const fast=clamp((p.v-pace)/6,0,.5);want=b.side*sweep*(1+fast*.7)*(b.skill==='first'?1:.42+.7*Math.sqrt(Math.max(0,1-(2*x/wide)**2))); // round turns: most across the hill in the middle of each one
    if(Math.abs(x)>wide*.8)want=clamp(-x*.09,-1,1);
  }
  if(k.park&&course.open&&at.n){ // a side hit to pop off
    const h=b.goal;if(h&&(along(h,p)>h.lip||Math.abs(beside(h,p))>22))b.goal=null;
    if(!b.goal&&at.n.edge<3){b.goal=hitsOn(course,at.n.t).find(h=>{const u=along(h,p);return u<-16&&u>-62&&Math.abs(beside(h,p))<-u*.5;})||null;if(b.goal){const bag=b.air||[{}];b.trick=bag[Math.random()*bag.length|0];}}
    if(b.goal){const u=-along(b.goal,p);want=clamp(wrap(b.goal.way-clamp(Math.atan2(beside(b.goal,p),Math.max(3,u*.5)),-.9,.9)-at.dir),-1.2,1.2);quick=6;const lip=course.kicker(p.s,p.x);if(lip&&lip.left<.09*p.v)pop(p,course);}
  }
  if(!course.open){const w=around(b,course,at);if(w!==null){want=w;tight=true;}}
  let slow=0;
  // Whoever is uphill keeps clear of those below them.
  const way=heading(p), C=Math.cos(way), N=Math.sin(way);
  for(const o of people)if(o!==p&&o!==mate&&o.surface!=='air'){const a=o.s-p.s, e=o.x-p.x, u=a*C+e*N, w=e*C-a*N;if(u>-.5&&u<p.v*1.3+3&&Math.abs(w)<1.9){want=clamp(at.rel+(w>0?-.6:.6),-1.2,1.2);tight=true;if(o.v<p.v-1)slow=.45;}}
  if(course.open){
    for(const f of course.jibsAt(p.s,p.x)){const u=along(f,p), w=beside(f,p);if(u<f.end&&u>-26&&Math.abs(w)<f.w/2+1.4){want=clamp(wrap(f.way+(w<0?-.5:.5)-at.dir),-1.2,1.2);tight=true;}}
    let near=9+p.v*.9;for(const o of course.around(p.s,p.x,near)){const a=o.s-p.s, e=o.x-p.x, u=a*C+e*N, w=e*C-a*N;if(u>0&&u<near&&Math.abs(w)<1.6+o.r){near=u;want=at.rel+(w>0?-1:1)*clamp(7/(u+2),.35,1.1);tight=true;if(p.v>9)slow=Math.max(slow,.35);}}
  }
  // Your line is yours: with a tree on the other side they slow down and go round it there.
  if(b.lead){const d=outOfWay(b,at.dir+want), by=wrap(d-at.dir-want);if(Math.abs(by)>.01){const tree=tight&&course.open&&slow>0;want=tree?at.rel+Math.sign(by)*.8:want+by;if(tree)slow=.8;else if(Math.abs(by)>.15)tight=true;}
    if(cuts(b,at.dir+want)){want=clamp(wrap(b.lead.p.base+b.lead.p.turn-at.dir),-1.2,1.2);tight=true;}if(cuts(b,heading(p)))slow=1;}
  b.want+=(want-b.want)*(1-Math.exp(-(tight?9:quick)*dt));
  const off=b.want-at.rel;p.move=course.open?clamp(off*2.1,-1,1):clamp(b.want/1.05,-1,1);
  p.gas=slow&&p.v>4?-slow:b.lead?p.v>pace+3?-.45:p.v<pace-.6?.7:0:b.skill==='first'?p.v>pace+.4?-.6:p.v>pace*.6?-.25:p.v<2?.4:0:p.v>pace+4?-.4:p.v<Math.min(4,pace*.6)?.45:b.racing&&p.v<pace?1:b.skill==='racer'&&p.v<pace?.7:0;
}
/* Your crew throw their own tricks (`mind`, from squad.js: how good they are next to you, and what they go for). Which trick, how it is thrown and now and
   then held too long is the same as in a contest (contest.js), so each has a way of riding you can tell them by. */
function throwDown(b,course,dt){
  const p=b.p, m=b.mind;
  if(p.surface==='air'){
    // On a small hop there is time for half a turn, or legs turned a little and back.
    if(m.hop&&!m.air_&&p.airTime>.05){m.air_=true;m.trick={half:m.hop,side:Math.random()<.5?1:-1};m.hop=0;}
    fly(p,m,course);return;
  }
  m.air_=false;if(p.held)release(p);p.level='beginner';b.pick||=all=>{
    const row=all.filter(f=>theirs(b,f));if(!row.length)return null;
    const rails=row.filter(f=>f.kind==='rail'), jumps=row.filter(f=>f.kind!=='rail').sort((a,c)=>(c.table||0)-(a.table||0)), some=rails.length&&(!jumps.length||Math.random()<m.rails)?rails:jumps;
    return some===jumps&&Math.random()<m.able*1.3?some[0]:some[Math.floor(Math.random()*some.length)];
  };
  if(p.surface!=='snow'||p.rail||p.pipe||p.tumble||b.hold||p.v<6.5||p.lipIn!=null&&p.lipIn<1.5)return;
  if((m.next=(m.next??any(3,8))-dt)>0)return;m.next=any(6,16)-5*m.able;m.hop=Math.random()<.75?1:0;p.crouch=.7;pop(p,course);
}
/* One rider, one moment. `people` is everyone they should keep clear of. */
export function step(b,course,dt,people){
  const p=b.p, k=skillOf(b), onSnow=p.surface==='snow'&&!p.rail&&!p.pipe;
  if(b.lead){
    seen(b,course,dt);const sled=onSled(b,course,dt,people);if(sled){advance(p,course,dt,b.sport==='board',!!b.poles);return;}
    keepUp(b,course,dt,k);
  }
  // On a run with a park, those who came for it pick their own jumps and rails (freeride.js), until it is time for a rest.
  const park=onSnow&&!course.open&&k.park&&course.features.some(f=>f.s>p.s-4&&f.s<p.s+95&&!PLAIN.includes(f.kind)&&!f.jib)&&!(b.resting>0)&&!(b.lead&&(b.hold||b.pace<4))&&b.restIn>0&&!(p.tumble>0||p.seated||p.seat>0)&&p.s<course.finish-8;
  const mine=b.mind&&!b.own&&b.lead;if(mine){if(p.surface!=='air'){if(park||!onSnow)b.bag=[null];}throwDown(b,course,dt);}
  if(b.own&&p.surface==='air')flyOwn(b,course,dt);
  else if(mine&&p.surface==='air');
  else if(!onSnow||park){
    b.bag||=mine?[null]:b.air||[{}];b.pace||=k.pace;if(park){b.restIn-=dt;b.stood=p.v<.6?b.stood+dt:0;}
    if(b.lead&&b.goal&&b.goal.s-p.s>p.v*.8&&!theirs(b,b.goal))b.goal=null;
    b.keepTo=b.lead&&clamp(b.lead.p.x+laneOf(b),1.5-course.half(p.s),course.half(p.s)-1.5);pilot(p,course,b,dt,people);
    if(b.lead&&p.surface==='snow'&&!p.rail&&!p.pipe){p.move=clamp(wrap(outOfWay(b,p.base+p.move*1.05)-p.base)/1.05,-1,1);if(cuts(b,heading(p))){p.move=clamp((b.lead.p.base+b.lead.p.turn-p.base)/1.05,-1,1);p.gas=-1;}}
  }else{drive(b,course,dt,people);if(b.own)flair(b,course,dt);}
  advance(p,course,dt,b.sport==='board',!!b.poles);
}
