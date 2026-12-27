/* Contests: slopestyle, halfpipe and races against computer riders. They really ride the course, on the same snow, with the same legs and the
   same judges as you. No DOM and no graphics in here: contestui.js shows it, world.js draws the riders, and tests ride whole events.
   Slopestyle and halfpipe: two runs each, everyone on the course at once a few seconds apart, and your best run counts.
   Race: side by side out of the gate, first over the line. Nobody is slowed down or sped up to keep it close, and you ride through each other. */
import {advance,loadPad,pilot,pop,release,spawn} from './freeride.js';
import {SKILLS,around} from './crowd.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* The events. `from` and `to` are metres down the run. A judged event's `par` is what a run worth 50 points adds up to. */
export const EVENTS=[
  {id:'bttrslopestyle',kind:'slopestyle',run:'bttrslopestyle',title:'Buttermilk Slopestyle',about:'Three rail sections, then three big jumps',from:4,to:564,par:1700},
  {id:'steezslope',kind:'slopestyle',run:'laps',title:'Steez Mountain Slopestyle',about:'Small and medium jumps, good for a first contest',from:4,to:1004,par:1700},
  {id:'rukaslope',kind:'slopestyle',run:'rukapark',title:'Ruka Night Slopestyle',about:'Three jump lines and rails under the floodlights',from:4,to:618,par:1800},
  {id:'bttrpipe',kind:'pipe',run:'bttrsuperpipe',title:'Buttermilk Superpipe',about:'22 ft walls, 173 m long',from:4,to:316,par:1600},
  {id:'steezpipe',kind:'pipe',run:'superpipe',title:'Steez Superpipe',about:'22 ft walls, room for one more hit',from:4,to:330,par:2200},
  {id:'superstar',kind:'race',run:'superstar',title:'Superstar Sprint',about:'Steep and fast, 361 m down',from:4,to:940},
  {id:'rukafis',kind:'race',run:'rukafis',title:'Ruka Night Race',about:'Short and steep, under the floodlights',from:4,to:640},
  {id:'payday',kind:'race',run:'payday',title:'PayDay Top to Bottom',about:'1.8 km down to town',from:4,to:1822},
  // Down one trail of an open mountain, between flags. Cut a corner through the trees if you dare: what counts is getting to the line.
  {id:'imperial',kind:'race',run:'brecroam',title:'Imperial Ridge Dash',about:'Breckenridge, 590 m and very steep',trail:'Imperial Ridge',from:0,to:0},
  {id:'javelin',kind:'race',run:'bttrroam',title:'Javelin Race',about:'Buttermilk, 1 km between the trees',trail:'Javelin',from:0,to:0},
  {id:'encore',kind:'race',run:'copproam',title:'Copper Long Race',about:'2.4 km of Andy’s Encore',trail:"Andy's Encore",from:0,to:0}
];
/* Where a rider is in an event, in metres from its start. On a normal run that is how far down it they are. On an open mountain the event follows
   one trail (`trail`, its title), and you may cut any corner you like: what counts is how far along the trail the nearest part of it is. */
export function route(event,course){
  if(!course.open)return {long:event.to-event.from,at:p=>p.s-event.from,gate:x=>({s:event.from,x,base:0}),half:course.half(event.from),
    line:d=>{const s=event.from+d;return {s,x:0,way:0,half:course.half(s)};}};
  const t=course.trails.find(t=>t.title===event.trail);if(!t)return null;
  const sum=[0];for(let i=1;i<t.p.length;i++)sum.push(sum[i-1]+Math.hypot(t.p[i][0]-t.p[i-1][0],t.p[i][1]-t.p[i-1][1]));
  const first=1, last=t.p.length-4, long=sum[last]-sum[first];
  const spot=d=>{let i=first;while(i<last&&sum[i+1]-sum[first]<d)i++;const k=clamp((d+sum[first]-sum[i])/Math.max(.1,sum[i+1]-sum[i]),0,1), a=t.p[i], b=t.p[i+1];return {s:a[0]+(b[0]-a[0])*k,x:a[1]+(b[1]-a[1])*k,way:t.dir[i],half:Math.min(t.l[i],t.r[i])};};
  return {trail:t,long,half:spot(0).half,line:spot,gate:x=>{const g=spot(0);return {s:g.s-Math.sin(g.way)*x,x:g.x+Math.cos(g.way)*x,base:g.way};},
    at(p,was=0){ // the nearest part of the trail that is not far from where you just were, so a bend back beside itself is no short cut
      let best=was,least=1e9;for(let i=first;i<last;i++){const d=sum[i]-sum[first];if(d<was-60||d>was+160)continue;const a=t.p[i], b=t.p[i+1], c=b[0]-a[0], n=b[1]-a[1], l=Math.hypot(c,n), u=((p.s-a[0])*c+(p.x-a[1])*n)/l, far=Math.hypot(p.s-a[0]-c*clamp(u/l,0,1),p.x-a[1]-n*clamp(u/l,0,1));if(far<least){least=far;best=d+clamp(u,i===first?-20:0,i===last-1?l+20:l);}}
      return least<130?best:was;
    }};
}
export const KINDS={slopestyle:'Slopestyle',pipe:'Halfpipe',race:'Race'};
/* Every event there is on these mountains. A made-up mountain can bring its own races: `events` in its run is a list of {id, title, about, trail},
   where `trail` is the title of one of its trails. */
export const eventsIn=runs=>[...EVENTS.filter(e=>runs[e.run]),...Object.entries(runs).flatMap(([run,r])=>(r.events||[]).filter(e=>(e.kind||'race')==='race'&&e.id&&e.trail).map(e=>({kind:'race',about:'',...e,run,from:0,to:0})))];
export const eventOf=(id,runs)=>(runs?eventsIn(runs):EVENTS).find(e=>e.id===id)||null;
export const LEVELS={easy:'Easy',medium:'Medium',hard:'Hard'};
export const RUNS_EACH=2, RIVALS=5;

/* Who you are up against: riders you also meet on the hill, by their place in the list of computer riders (BOTS in hub.js, then CAST in crowd.js).
   Names are looked up there, so a list with other people in it still works. `pace` is metres a second, `skill` 0 to 1. */
const FIELD={slopestyle:['Juno','Cade','Moss','Pip','Dez'],pipe:['Juno','Dez','Moss','Cade','Pip'],race:['Rook','Wren','Dez','Bram','Mika']};
export const field=(kind,bots)=>FIELD[kind].map(n=>bots.findIndex(b=>b.name===n)).filter(i=>i>=0);
const ABLE={easy:[.06,.3],medium:[.36,.62],hard:[.7,1]}, PACE={easy:[11,14.5],medium:[15.5,19.5],hard:[21,30.5]};
const between=([a,b],k)=>a+(b-a)*k;
// The best rider of a level comes first in its list.
export const talent=(level,place,of=RIVALS)=>({skill:between(ABLE[level]||ABLE.easy,1-place/Math.max(1,of-1)),pace:between(PACE[level]||PACE.easy,1-place/Math.max(1,of-1))});

/* ---------- the judges ----------
   They watch a rider and write down every trick that is ridden away. A run is worth its tricks, less for one they have already seen, a little
   more for height and a clean landing, and a fall costs a good part of all of it. */
const REPEAT=[1,.55,.3,.15], FALL=.68;
export function judge(){
  let was=null, falls=0, tricks=[], seen={}, high=0;
  return {
    get tricks(){return tricks;}, get falls(){return falls;},
    watch(p){
      if(!was||was.stats!==p.stats){was={stats:p.stats,points:p.points,falls:p.stats.falls};tricks=[];seen={};falls=high=0;return null;}
      if(p.surface==='air')high=Math.max(high,p.airTime);
      if(p.stats.falls>was.falls){falls+=p.stats.falls-was.falls;was.falls=p.stats.falls;high=0;}
      const got=p.points-was.points;was.points=p.points;if(got<=0)return null;
      const name=(p.msg||'').split('  ')[0].trim()||'Clean landing', key=name.replace(/\b(Left|Right|Switch|Perfect pop|Good pop)\b ?/g,'').trim(), n=seen[key]=(seen[key]||0)+1;
      const rough=p.surface==='snow'&&p.review&&p.reviewTime>3.9?clamp((p.review.error-14)/60+Math.max(0,p.review.hit-8)/20,0,.35):0;
      const t={name,pts:got,repeat:n>1,rough:rough>.12,air:high,worth:got*REPEAT[Math.min(n-1,3)]*(1-rough)*(1+clamp((high-1)*.12,0,.25))};
      high=0;tricks.push(t);return t;
    },
    score:par=>grade(tricks.reduce((n,t)=>n+t.worth,0),falls,par),
    // What the judges say, in one line.
    words(){
      const best=tricks.reduce((a,t)=>!a||t.worth>a.worth?t:a,null), out=[];
      if(best)out.push('Best trick: '+best.name+'.');
      if(falls)out.push(falls>1?falls+' falls cost you the most.':'The fall cost you the most.');
      else if(tricks.filter(t=>t.repeat).length)out.push('Repeated tricks count for less. Mix them up.');
      else if(tricks.some(t=>t.rough))out.push('Cleaner landings would score higher.');
      else if(best)out.push('Clean run. Bigger spins and longer grabs add the most.');
      return out.join(' ')||'Nothing for the judges yet. Try a grab on each jump.';
    }
  };
}
export const grade=(worth,falls,par)=>Math.round(1000*(1-2**(-Math.max(0,worth)/par))*FALL**falls)/10;

/* ---------- how a contest rider rides ---------- */
const spins=[0,1,2,3,4], GRABS=[2,6,3,4,7,1];
// A trick for this much air, by how good they are: half turns, a grab, sometimes a flip. The bold ones now and then ask for more than fits.
export function chooseTrick(b,air,rnd=Math.random){
  const k=b.able, most=Math.max(0,Math.min(6,Math.floor((air-.35)*(1+k*2.6)))), n=clamp(Math.round(most*(.55+.45*rnd())*(.35+.65*k)),0,most);
  const fresh=GRABS.filter(g=>!b.used?.includes(g)), bag=fresh.length?fresh:GRABS, side=b.lead||=rnd()<.5?1:-1;
  const flip=k>.55&&air>1.35&&rnd()<(k-.5)*.6?-1:0, grab=air>.75&&rnd()<.35+k*.65?bag[Math.floor(rnd()*Math.min(bag.length,1+Math.round(k*5)))]:undefined;
  if(grab!==undefined)(b.used||=[]).push(grab);
  return {half:flip?Math.min(n,3):Math.min(n,5),side:rnd()<k*.35?-side:side,grab,flip,late:n>1&&rnd()<.12};
}
function fly(p,b,course,racing){
  if(p.airTime<.05){p.move=p.gas=0;return;} // a moment, until it is clear how long this one lasts
  if(!b.air_){b.air_=true;b.trick=racing||p.approach||p.fromRail?null:chooseTrick(b,p.left);}
  const t=b.trick;p.move=p.gas=0;if(!t)return;
  // A spin held too long is a mistake the snow judges, as it does yours.
  p.level=t.late?'advanced':'beginner';
  const turned=Math.abs(p.yaw-p.startYaw)+Math.abs(p.spin)*.12, goal=t.half*pi;
  if(t.half&&p.airTime>.05&&p.left>(t.late?.1:.3)&&(t.late||turned<goal-.25))p.move=t.side;
  if(t.flip&&p.airTime>.05&&p.airTime<.7&&Math.abs(p.pitch)+Math.abs(p.flip)*.14<5.2)p.gas=t.flip;
  if(t.grab!==undefined){const on=p.airTime>.2&&p.left>.36;if(on&&!p.held)loadPad(p,Math.sin(t.grab*pi/4),Math.cos(t.grab*pi/4),course);else if(!on&&p.held)release(p);}
}
const plain=f=>['roller','pipe','mound','spine','banks'].includes(f.kind);
const ground={
  slopestyle(p,b,course,dt,people){
    // Good riders pick the big line, the others whatever they fancy.
    if(!b.goal||b.goal.s+(b.goal.lip||0)<p.s){
      const next=course.features.filter(f=>f.s>p.s+14&&!plain(f)&&!f.jib), row=next.filter(f=>f.s<next[0].s+16).sort((a,b)=>(b.table||0)-(a.table||0));
      b.goal=row.length?row[0].kind==='jump'&&Math.random()<b.able*1.4?row[0]:row[Math.floor(Math.random()*row.length)]:null;b.swing=Math.random()*6;
    }
    b.bag=[null];pilot(p,course,b,dt,people);
  },
  pipe(p,b,course,dt,people){
    b.goal=null;b.bag=[null];
    if(p.pipe){pilot(p,course,b,dt,people);p.gas=b.able*.2;return;}
    // Out of the gate and into the pipe a little to one side, then on down to the finish.
    const f=course.pipes.find(f=>f.s+f.end>p.s), x=f&&p.s<f.s+20?b.lane*.5:b.lane;
    p.going=true;p.move=clamp((x-p.x)*.1-p.turn*.5,-.6,.6);p.gas=p.v<(f?11:9)?.8:p.v>15?-.3:0;if(p.held)release(p);
  },
  race(p,b,course){
    // Cut the inside of each bend, past whatever is built on the trail, in as deep a tuck as they dare.
    const half=course.half(p.s), bend=course.bend(p.s+20+p.v*2)-course.bend(p.s), x=clamp(b.lane*.7+clamp(bend*60,-1,1)*half*.45*(.4+.6*b.able),-half+2,half-2);
    const past=around(b,course,{half,rel:p.turn}), want=past??clamp((x-p.x)/(12+p.v*1.2),-.5,.5);
    b.want+=(want-b.want)*(1-Math.exp(-(past!==null?8:2.2)*dt_));p.going=true;p.move=clamp(b.want/1.05,-1,1);
    p.gas=p.v<b.pace?p.v<6?1:clamp((b.pace-p.v)*.6,.1,1):p.v>b.pace+1.5?-.35:0;if(p.held)release(p);
  }
};
let dt_=1/60;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
/* A race down one trail of an open mountain: look a little way down the trail and ride there, brake for a bend that is too tight for the speed,
   and keep clear of trees and rails. Someone who has come to a standstill in the woods steps back onto the trail, and has lost the time. */
function openRace(p,b,course,dt){
  const w=b.way, v=p.v, look=10+v*(.95-.25*b.able), here=w.line(b.went), to=w.line(b.went+look), room=Math.max(0,to.half-3), lane=clamp(b.lane,-room,room), way=p.base+p.turn;
  const s=to.s-Math.sin(to.way)*lane, x=to.x+Math.cos(to.way)*lane, off=Math.abs((p.x-here.x)*Math.cos(here.way)-(p.s-here.s)*Math.sin(here.way)), lost=off>here.half+3;
  let want=wrap(Math.atan2(x-p.x,s-p.s)-way), top=b.pace, slow=0;
  for(let d=8;d<v*2.4+10;d+=9){const k=Math.abs(wrap(w.line(b.went+d+18).way-w.line(b.went+d).way))/18;if(k>.004)top=Math.min(top,Math.sqrt((4.5+3*b.able)/k+d*5));}
  if(lost)top=Math.min(top,9+3*b.able);
  const C=Math.cos(way), N=Math.sin(way);let near=8+v*.9;
  for(const o of course.around(p.s,p.x,near)){const a=o.s-p.s, e=o.x-p.x, u=a*C+e*N, q=e*C-a*N;if(u>0&&u<near&&Math.abs(q)<1.7+o.r){near=u;want=(q>0?-1:1)*clamp(8/(u+2),.3,1.1);if(v>10)slow=.4;}}
  for(const f of course.jibsAt(p.s,p.x)){const a=f.s-p.s, e=f.x-p.x, u=a*C+e*N, q=e*C-a*N;if(u>-4&&u<26&&Math.abs(q)<f.w/2+1.4)want=q>0?-.45:.45;}
  b.want+=(want-b.want)*(1-Math.exp(-7*dt));p.going=true;p.move=clamp(b.want*2,-1,1);
  p.gas=slow&&v>8?-slow:v>top+1?-clamp((v-top)*.15,.35,.9):v<top?1:0;if(p.held)release(p);
  if((b.stood=v<1&&b.went>5?b.stood+dt:0)>2.5){b.stood=0;Object.assign(p,{s:here.s,x:here.x,base:here.way,turn:0,heading:0,yaw:0,v:3});course.at(p);p.y=course.height(p.s,p.x);}
}
export function drive(b,event,course,dt,people=[]){
  const p=b.p, over=b.went>=b.way.long;dt_=dt;
  if(over||p.tumble||p.foot||p.fix){p.move=over?p.move*.9:0;p.gas=over&&p.v>2?-.6:0;if(p.held)release(p);p.quickKit=true;}
  else if(p.surface==='air')fly(p,b,course,event.kind==='race');
  else{
    b.air_=false;p.level='beginner';
    if(p.rail)pilot(p,course,b,dt,people);
    else if(course.open)openRace(p,b,course,dt);
    else ground[event.kind](p,b,course,dt,people);
  }
  advance(p,course,dt,b.sport==='board',!!b.poles);b.went=b.way.at(p,b.went);
}
// Put a rival in the gate, `x` metres from the middle of it.
export function enter(b,event,course,x,level,place,way=route(event,course)){
  const {skill,pace}=talent(level,place), at=way.gate(x), p=spawn(course,at.s,at.x);
  Object.assign(p,{base:at.base,keeps:true,quickKit:true,level:'beginner',goofy:!!b.goofy,board:b.sport==='board',kg:(b.kg||74)+10,tall:((b.cm||175)/175)**2});course.at?.(p);p.y=course.height(p.s,p.x);p.grade=course.pitch(p.s);
  return Object.assign(b,{p,way,went:0,able:skill,pace:event.kind==='race'?pace:13+skill*1.5,lane:x,want:0,goal:null,trick:null,bag:[null],used:[],air_:false,swing:Math.random()*6,
    racing:event.kind==='race'?{...SKILLS.racer,pace,rest:[1e9,1e9],steep:9}:null,side:x<0?-1:1,resting:0,stood:0,over:0,onto:way.trail||null,plan:null,shuffle:0,restIn:1e9,into:0,line:0});
}

/* ---------- a whole event ----------
   makeMatch puts everyone in the gate, lets them go, watches, and keeps the standings. `me` is your rider's state, `bots` the computer riders.
   step(dt) moves everyone but you. The clock starts below zero for the countdown and the gate opens at 0. `alone` is an event among friends:
   nobody else is in it, and `hold` keeps the clock at 0 until they all go. */
export const COUNT=3.6;
const HEAD=[4,8,12,-8,-4], TURN=1/60; // seconds before or after you that each place drops in: the best ones ride last, as in a final
export function makeMatch({event,level='easy',bots=[],course,me,alone=false,x=null,rnd=Math.random}){
  const way=route(event,course);if(!way)return null;
  const race=event.kind==='race', runs=race||alone?1:RUNS_EACH, room=Math.min(1,(way.half-1.2)/4.4);
  const order=alone?[]:field(event.kind,bots).slice(0,RIVALS).map((i,n)=>[i,n+rnd()*1.3]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]); // mostly the same people in front, never quite the same order
  const rivals=order.map((i,place)=>({i,b:bots[i],name:bots[i].name,place,runs:[],over:true,wait:0,time:0,judge:null}));
  const mine={you:true,name:'You',runs:[],over:true,time:0,judge:null,went:0,lane:0};
  let t=0, run=0, since=0, news=[];
  const close=(r,p,went)=>{ // over the line, to a hundredth of a second
    r.over=true;r.time=Math.max(0,r.time-Math.max(0,went-way.long)/Math.max(3,p.v));
    const done={time:r.time,falls:r.judge.falls,...race?{}:{score:r.judge.score(event.par),words:r.judge.words(),tricks:r.judge.tricks.length}};r.runs.push(done);news.push({who:r,...done});
  };
  // A trick still in the air at the line counts once it is landed.
  const crossed=(p,went)=>went>=way.long&&(race||p.surface!=='air'||went>way.long+45);
  const best=r=>race?r.runs[0]?.time??null:r.runs.length?Math.max(...r.runs.map(o=>o.score)):null;
  function ride(r,dt){
    if(t<r.wait)return;
    const d=r.over?dt:Math.min(dt,t-r.wait);drive(r.b,event,course,dt);
    if(r.over)return;r.judge.watch(r.b.p);r.time+=d;
    if(crossed(r.b.p,r.b.went))close(r,r.b.p,r.b.went);
    else if(r.time>420){r.over=true;r.runs.push(race?{time:null,falls:r.judge.falls}:{score:0,time:null,falls:r.judge.falls,words:''});}
  }
  const api={
    event,level,way,race,runs,rivals,me:mine,alone,
    get t(){return t;}, get run(){return run;}, get last(){return run>=runs;},
    get over(){return mine.over&&run>0;}, get settled(){return api.over&&rivals.every(r=>r.over);},
    // The next run: everyone back to the top. Where you stand is `gate`.
    line(){
      if(run>=runs)return null;run++;since=0;news=[];
      const n=rivals.length+1, spots=Array.from({length:n},(_,i)=>(i-(n-1)/2)*1.75*room);
      let slot=0;
      if(race&&!alone){const at=Math.floor(n/2)-(rnd()<.5?1:0);mine.lane=spots.splice(at,1)[0];}else mine.lane=x??0;
      for(const r of rivals){
        r.wait=race?.05+rnd()*.3*(1-r.place/9):HEAD[r.place]+rnd()*.8;
        const lane=race?spots[slot++]:(r.place%2?-1:1)*(1.9+1.7*(r.place>>1))*Math.min(1,(way.half-1)/5);
        enter(r.b,event,course,lane,level,r.place,way);r.over=false;r.time=0;r.judge=judge();
      }
      mine.over=false;mine.time=0;mine.went=0;mine.judge=judge();
      t=alone?0:-COUNT;
      // Whoever drops in well before you is already on the way down when the countdown starts.
      const from=Math.min(t,...rivals.map(r=>r.wait));if(from<t){const to=t;for(t=from;t<to;t+=TURN)rivals.forEach(r=>ride(r,TURN));t=to;}
      return api.gate=way.gate(mine.lane);
    },
    gate:null,
    step(dt,p=me){
      if(!run)return;t+=dt;
      for(const r of rivals)ride(r,dt);
      if(t>0&&!mine.over){
        mine.time+=Math.min(dt,t);mine.went=way.at(p,mine.went);mine.judge.watch(p);
        if(p.done||crossed(p,mine.went)){close(mine,p,Math.max(mine.went,way.long));p.done=true;}
      }else if(mine.over)since+=dt;
    },
    // Once you have finished, the rest of the field is ridden to the end a slice at a time, faster than you could watch. True when all are down.
    settle(ms=6,now=()=>performance.now()){
      const end=now()+ms;while(!api.settled&&now()<end)for(let i=0;i<20;i++){t+=TURN;for(const r of rivals)if(!r.over)ride(r,TURN);}
      return api.settled;
    },
    get since(){return since;},
    // What just happened, once: riders over the line since you last asked.
    news(){const n=news;news=[];return n;},
    /* Everyone, best first: {name, you, best, now, out}. `best` is the time or the best score so far, `out` is still riding. */
    table(){
      const all=[mine,...rivals].map(r=>({r,name:r.name,you:!!r.you,best:best(r),runs:r.runs,out:!r.over,went:r.you?mine.went:r.b.went||0}));
      return all.sort((a,b)=>race?(a.best===null?1e6-a.went:a.best)-(b.best===null?1e6-b.went:b.best):(b.best??-1)-(a.best??-1));
    },
    // Where you are in it right now. In a race `gap` is metres to `to`: the rider ahead, or the one behind while you lead.
    standing(){
      const list=api.table(), at=list.findIndex(o=>o.you), to=list[at?at-1:1]||null;
      return {place:at+1,of:list.length,lead:at===0,to:to?.name||'',best:list[at].best,top:list[0].best===null?null:{name:list[0].name,you:list[0].you,best:list[0].best},gap:race&&to?Math.max(0,Math.round(Math.abs(Math.min(way.long,to.went)-mine.went))):0};
    }
  };
  return api;
}
export const clock=s=>s==null?'Did not finish':(s>=60?Math.floor(s/60)+':'+(s%60).toFixed(2).padStart(5,'0'):s.toFixed(2)+' s');
export const nth=n=>n+(n%100>10&&n%100<14?'th':['th','st','nd','rd'][n%10]||'th');
export const pointsText=v=>v==null?'–':v.toFixed(1);
// Game cash for the first three, more against harder riders. It buys gear at the lodge (wallet.js), never real money.
const PRIZES={easy:[40,20,10],medium:[80,40,20],hard:[150,75,35]};
export const prize=(level,place)=>PRIZES[level]?.[place-1]||0;

/* Better than what is saved? `was` and the answer are {place, best, level} for one event. A harder level beats an easier one in `place`. */
export function keepBest(was,{race,best,place,level}){
  const better=best!=null&&(was?.best==null||(race?best<was.best:best>was.best)), rank=Object.keys(LEVELS).indexOf(level), won={...was?.won};
  if(place)won[level]=Math.min(won[level]||99,place);
  return {best:better?best:was?.best??null,won,better:better&&was?.best!=null,first:was?.best==null,rank};
}
