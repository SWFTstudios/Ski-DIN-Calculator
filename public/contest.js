/* Contests: slopestyle, halfpipe and races against computer riders. They really ride the course, on the same snow, with the same legs and the
   same judges as you. No DOM and no graphics in here: contestui.js shows it, world.js draws the riders, and tests ride whole events.
   Slopestyle and halfpipe: two runs each, one rider on the course at a time, and your best run counts.
   Big air: one big jump, one rider at a time, three tries, and your two best different tricks are added up, the way it is judged at the Olympics.
   Best trick: a jam. Ten people drop in one after the other, one jump, four tries, and only your single best trick counts.
   Knuckle huck: a jam too, with no ramp, only the rounded edge of a landing. Four tries, and what counts is the float and the style, off that knuckle and nothing else.
   Slalom: a race through gates, three side by side at most, each through their own. Whoever doesn't fit goes after. A missed gate adds two seconds.
   Race: side by side out of the gate, first over the line. You alone against the clock, one rival, four of you or seven (FORMATS). Nobody is slowed down or sped up to keep it close, and you can touch: shoulders rub, and a hard hit costs you both (crowdlife.js). */
import {advance,loadPad,pilot,pop,release,spawn} from './freeride.js';
import {SKILLS,around} from './crowd.js';
const pi=Math.PI, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));

/* The competition in the story: Steez Mountain down to its last jump, against five people who live here. It is only ridden from the story, so no list has it. */
export const JAM={event:{id:'jam',kind:'slopestyle',run:'laps',title:'Open Jam',about:'',from:4,to:1004,par:1700,big:812},names:['Rook','Cade','Dez','Wren','Fern']};
/* The events. `from` and `to` are metres down the run. A judged event's `par` is what a run worth 50 points adds up to. */
export const EVENTS=[
  {id:'bttrslopestyle',kind:'slopestyle',run:'bttrslopestyle',title:'Buttermilk Slopestyle',about:'Three rail sections, then three big jumps',from:4,to:564,par:1700},
  {id:'steezslope',kind:'slopestyle',run:'laps',title:'Steez Mountain Slopestyle',about:'Small and medium jumps, good for a first contest',from:4,to:1004,par:1700},
  {id:'rukaslope',kind:'slopestyle',run:'rukapark',title:'Ruka Night Slopestyle',about:'Three jump lines and rails under the floodlights',from:4,to:618,par:1800},
  // One jump. `jump` is where its ramp begins, `par` is what a trick worth 50 points adds up to.
  {id:'dreamair',kind:'bigair',run:'dreammaker',title:'Bear Booter Big Air',about:'Breckenridge, a 20 m jump',jump:862,from:752,to:962,par:620},
  {id:'freewayair',kind:'bigair',run:'freeway',title:'Freeway Big Air',about:'Breckenridge, a 26 m jump',jump:343,from:225,to:450,par:620},
  {id:'bttrair',kind:'bigair',run:'bttrbigair',title:'Buttermilk Big Air',about:'The biggest jump of all, more than two seconds in the air',jump:122,from:4,to:236,par:900},
  {id:'steezbest',kind:'trick',run:'laps',title:'Steez Mountain Best Trick',about:'The last big jump, 18 m long',jump:812,from:690,to:912,par:620},
  {id:'rukabest',kind:'trick',run:'rukapark',title:'Ruka Night Best Trick',about:'The last jump under the floodlights',jump:476,from:360,to:572,par:620},
  {id:'bttrbest',kind:'trick',run:'bttrslopestyle',title:'Buttermilk Best Trick',about:'The last jump of the slopestyle course',jump:412,from:300,to:524,par:700},
  // Off the knuckle, past the big jump. These three need the Knuckle Hill run, and are only listed where it exists.
  {id:'knucklewide',kind:'knuckle',run:'knuckle',title:'Wide Knuckle Huck',about:'Knuckle Hill, wide and easy',jump:160,from:40,to:232,par:420},
  {id:'knucklebig',kind:'knuckle',run:'knuckle',title:'Knuckle Huck',about:'Knuckle Hill, the big one beside the jump',jump:260,from:168,to:338,par:420},
  {id:'knucklelast',kind:'knuckle',run:'knuckle',title:'Last Knuckle Huck',about:'Knuckle Hill, right above the crowd at the finish',jump:470,from:378,to:545,par:420},
  {id:'bttrpipe',kind:'pipe',run:'bttrsuperpipe',title:'Buttermilk Superpipe',about:'22 ft walls, 173 m long',from:4,to:316,par:1600},
  {id:'steezpipe',kind:'pipe',run:'superpipe',title:'Steez Superpipe',about:'22 ft walls, room for one more hit',from:4,to:330,par:2200},
  {id:'superstar',kind:'race',run:'superstar',title:'Superstar Sprint',about:'Steep and fast, 361 m down',from:4,to:940},
  {id:'rukafis',kind:'race',run:'rukafis',title:'Ruka Night Race',about:'Short and steep, under the floodlights',from:4,to:640},
  {id:'mileslalom',kind:'slalom',run:'tremflyingmile',title:'Flying Mile Slalom',about:'Tremblant, eleven gates down to the village',from:560,to:926},
  {id:'rukaslalom',kind:'slalom',run:'rukafis',title:'Ruka Night Slalom',about:'Short, steep and under the floodlights',from:128,to:434},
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
export const KINDS={slopestyle:'Slopestyle',bigair:'Big air',trick:'Best trick',knuckle:'Knuckle huck',pipe:'Halfpipe',race:'Race',slalom:'Slalom'};
// How many times you go, and what counts. One jump at a time is called a try.
const TRIES={race:1,slalom:1,bigair:3,trick:4,knuckle:4}, single=e=>['bigair','trick','knuckle'].includes(e.kind);
// One rider at a time has the course to themselves. The others wait at the gate, or stand at the bottom once they have ridden.
export const inTurn=e=>['slopestyle','pipe','bigair'].includes(e.kind);
export const timed=e=>e.kind==='race'||e.kind==='slalom', jammed=e=>e.kind==='trick'||e.kind==='knuckle';
/* How many people a race has, you included. Judged events have a size of their own: a jam session is for everybody who turned up. */
export const FORMATS={attack:{name:'Alone',riders:1,about:'A time attack: only you and the clock.'},duel:{name:'1 rival',riders:2,about:'You and one other rider.'},race:{name:'4 riders',riders:4,about:'You and three others.'},final:{name:'7 riders',riders:7,about:'The big one, seven across the gate.'}};
export const ridersIn=(e,format='race')=>timed(e)?(FORMATS[format]||FORMATS.race).riders:jammed(e)?JAMMERS+1:RIVALS+1;
export const runsOf=e=>TRIES[e.kind]||RUNS_EACH, turnName=e=>single(e)?'try':'run';
export const jumpOf=(e,course)=>e.jump?course.features.filter(f=>f.kind===(e.kind==='knuckle'?'knuckle':'jump')&&Math.abs(f.s-e.jump)<1).sort((a,b)=>(b.table||0)-(a.table||0))[0]||null:null;
/* Every event there is on these mountains. A made-up mountain can bring its own races: `events` in its run is a list of {id, title, about, trail},
   where `trail` is the title of one of its trails. */
export const eventsIn=runs=>[...EVENTS.filter(e=>runs[e.run]),...Object.entries(runs).flatMap(([run,r])=>(r.events||[]).filter(e=>(e.kind||'race')==='race'&&e.id&&e.trail).map(e=>({kind:'race',about:'',...e,run,from:0,to:0})))];
export const eventOf=(id,runs)=>(runs?eventsIn(runs):EVENTS).find(e=>e.id===id)||null;
export const LEVELS={easy:'Easy',medium:'Medium',hard:'Hard'};
export const RUNS_EACH=2, RIVALS=5, JAMMERS=9;

/* Who you are up against: riders you also meet on the hill, by their place in the list of computer riders (BOTS in hub.js, then CAST in crowd.js).
   Names are looked up there, so a list with other people in it still works. `pace` is metres a second, `skill` 0 to 1. */
export const FIELD={slopestyle:['Juno','Cade','Moss','Pip','Dez'],bigair:['Dez','Juno','Cade','Fern','Moss'],trick:['Cade','Moss','Juno','Tuck','Pip','Dez','Fern','Wren','Mika'],knuckle:['Moss','Tuck','Cade','Juno','Pip','Fern','Dez','Bram','Wren'],pipe:['Juno','Dez','Moss','Cade','Pip'],race:['Rook','Wren','Dez','Bram','Mika','Juno'],slalom:['Wren','Rook','Mika','Dez','Juno','Bram']};
/* Everybody has a way of riding, and you can tell who it is from the trick. `spin` and `flip` make more or less of either, `grabs` are the ones
   they love (pad directions, 0 to 7), `wild` is how often they hold on too long, and `at` is what they are best at. `bib` is their number.
   `low` is what they do over a knuckle: how much they turn, how often a hand goes down, and how often an end stays on the snow. */
export const STYLES={
  Juno:{bib:7,low:{turn:1.1,drag:.5,end:.4},say:'Smooth spins, long grabs',spin:1.05,flip:.6,grabs:[2,7,4],wild:.5,at:{slopestyle:9,bigair:8,trick:7,knuckle:7,pipe:9,race:5}},
  Cade:{bib:23,low:{turn:.7,drag:.9,end:.2},say:'Grabs every single jump',spin:.95,flip:.3,grabs:[2,6],wild:.8,at:{slopestyle:8,bigair:7,trick:9,knuckle:6,pipe:6,race:3}},
  Moss:{bib:41,low:{turn:.8,drag:.6,end:.7},say:'Floats it, never in a hurry',spin:.6,flip:.5,grabs:[6,3],wild:.3,at:{slopestyle:7,bigair:5,trick:8,knuckle:10,pipe:7,race:4}},
  Pip:{bib:12,low:{turn:.5,drag:.2,end:.6},say:'Small, neat and hardly ever falls',spin:.75,flip:0,grabs:[2],wild:.1,at:{slopestyle:6,bigair:3,trick:5,knuckle:3,pipe:5,race:2}},
  Dez:{bib:88,low:{turn:1.6,drag:.3,end:.2},say:'All or nothing',spin:1.3,flip:1.6,grabs:[1,3],wild:2.6,at:{slopestyle:5,bigair:9,trick:6,knuckle:2,pipe:8,race:7}},
  Tuck:{bib:5,low:{turn:.5,drag:.9,end:.8},say:'Late and lazy, on purpose',spin:.7,flip:.2,grabs:[3,6],wild:.9,at:{slopestyle:4,bigair:4,trick:6,knuckle:9,pipe:4,race:4}},
  Fern:{bib:64,low:{turn:1,drag:.4,end:.3},say:'Flips first, asks later',spin:.7,flip:2.4,grabs:[6,2],wild:1.3,at:{slopestyle:5,bigair:6,trick:5,knuckle:4,pipe:5,race:5}},
  Rook:{bib:1,say:'Tucks everything',at:{race:9,slalom:8,slopestyle:2,bigair:3,trick:2,pipe:2}}, Wren:{bib:16,say:'Long clean carves',at:{race:8,slalom:9}}, Bram:{bib:30,say:'Heavy and hard to stop',at:{race:6}}, Mika:{bib:52,say:'Never brakes, never hurries',at:{race:5}}
};
export const styleOf=b=>STYLES[b?.name]||null;
export const nameOf=b=>b.guest?b.name+'’s rider':b.name;
/* Who rides an event, best first. Now and then a friend's rider is one of them: a computer rider with that friend's own way of riding
   (`guest`, and `contestant()` gives how good they are and what they do). `names` picks them yourself, and `most` is how many there is room for. */
export function field(kind,bots,{names=FIELD[kind],guests=0,most=99,rnd=Math.random}={}){
  const at=n=>styleOf(bots[n])?.at?.[kind]??5, list=names.map(n=>typeof n==='number'?n:bots.findIndex(b=>b.name===n&&!b.guest)).filter(i=>i>=0&&bots[i]&&!bots[i].vacant).slice(0,most).sort((a,b)=>at(b)-at(a));
  if(guests){const free=bots.map((b,i)=>i).filter(i=>bots[i].guest&&!bots[i].vacant&&bots[i].contestant);for(let n=0;n<guests&&free.length;n++)if(list.length-1-n*2>=0&&rnd()<.45)list[list.length-1-n*2]=free.splice(Math.floor(rnd()*free.length),1)[0];}
  return list;
}

/* ---------- a series ----------
   Several contests against the same people, with points for every place. Most points at the end wins it. */
export const POINTS=[100,80,60,50,45,40,36,32,29,26];
export const SERIES=[
  {id:'air',title:'Big Air Series',about:'Three jumps, each bigger than the last',events:['dreamair','freewayair','bttrair'],names:FIELD.bigair},
  {id:'best',title:'Best Trick Series',about:'Three jumps, one great trick on each',events:['steezbest','rukabest','bttrbest'],names:FIELD.trick},
  {id:'knuckle',title:'Knuckle Huck Series',about:'Three knuckles, all float and style',events:['knucklewide','knucklebig','knucklelast'],names:FIELD.knuckle},
  {id:'slope',title:'Slopestyle Series',about:'Steez Mountain, Ruka and Buttermilk',events:['steezslope','rukaslope','bttrslopestyle'],names:FIELD.slopestyle},
  {id:'races',title:'Race Series',about:'Two sprints and the long way to town',events:['superstar','rukafis','payday'],names:FIELD.race},
  {id:'cup',title:'STEEZ! Cup',about:'One of everything. Who is the best all-round rider?',events:['rukaslope','steezpipe','superstar','steezbest','freewayair'],names:['Juno','Cade','Moss','Dez','Rook']}
];
export const seriesOf=id=>SERIES.find(s=>s.id===id)||null;
export const newSeries=(id,level)=>({id,level,at:0,results:[]});
// Is this saved one something we can go on with?
export const goodSeries=(o,has=()=>true)=>{const s=seriesOf(o?.id);return !!(s&&LEVELS[o.level]&&Array.isArray(o.results)&&Number.isInteger(o.at)&&o.at>=0&&o.at<=s.events.length&&o.results.length===o.at&&o.results.every(r=>Array.isArray(r)&&r.every(n=>typeof n==='string'))&&s.events.every(has));};
// `table` is a finished contest's. A place is kept as a name, '' for you.
export function addResult(o,table){const s=seriesOf(o.id);if(!s||o.at>=s.events.length)return o;return {...o,at:o.at+1,results:[...o.results,table.map(t=>t.you?'':t.name)]};}
export function seriesTable(o){
  const all=new Map();o.results.forEach((r,n)=>r.forEach((name,i)=>{const t=all.get(name)||{name:name||'You',you:!name,points:0,places:[]};t.points+=POINTS[i]||0;t.places[n]=i+1;all.set(name,t);}));
  const firsts=t=>t.places.filter(p=>p===1).length;
  return [...all.values()].sort((a,b)=>b.points-a.points||firsts(b)-firsts(a)||(a.places.at(-1)||99)-(b.places.at(-1)||99));
}
const ABLE={easy:[.06,.3],medium:[.36,.62],hard:[.7,1]}, PACE={easy:[11,14.5],medium:[15.5,19.5],hard:[21,30.5]};
const between=([a,b],k)=>a+(b-a)*k;
// The best rider of a level comes first in its list.
export const talent=(level,place,of=RIVALS)=>{const k=of<2?.6:1-Math.min(place,of-1)/(of-1);return {skill:between(ABLE[level]||ABLE.easy,k),pace:between(PACE[level]||PACE.easy,k)};}; // a single rival is somewhere in the middle
/* The gates of a slalom, one line of them for each lane: pass between the two poles, on one side and then the other. `s` and `x` are the middle. */
export const LANE=7.5, SIDE=2.5, OPEN=1.6, EVERY=30, LATE=2; // metres between lanes, from a lane to its gates, half a gate, from gate to gate, and seconds for a missed one
export const lanesFor=n=>n<2?[0]:n<3?[-LANE/2,LANE/2]:[-LANE,0,LANE];
export const poles=(event,lane)=>{const out=[];for(let s=event.from+34,i=0;s<event.to-22;s+=EVERY,i++){const side=i%2?-1:1;out.push({s,x:lane+side*SIDE,side,i});}return out;};

/* ---------- the judges ----------
   They watch a rider and write down every trick that is ridden away. A run is worth its tricks, less for one they have already seen, a little
   more for height and a clean landing, and a fall costs a good part of all of it. */
const REPEAT=[1,.55,.3,.15], FALL=.68;
// What makes a trick a different one: which way it turns and how far, whatever the grab.
export const trickKey=name=>name.replace(/\b(Perfect pop|Good pop)\b ?/g,'').split(' · ')[0].trim();
// `only` is the name of a knuckle: then nothing counts but what is done over that one, and it is scored on the float too.
export function judge(only=null){
  let was=null, huck=null, falls=0, tricks=[], seen={}, high=0;
  return {
    get tricks(){return tricks;}, get falls(){return falls;},
    watch(p){
      if(!was||was.stats!==p.stats){was={stats:p.stats,points:p.points,falls:p.stats.falls};tricks=[];seen={};falls=high=0;huck=p.lastHuck;return null;}
      if(p.surface==='air')high=Math.max(high,p.airTime);
      if(p.stats.falls>was.falls){falls+=p.stats.falls-was.falls;was.falls=p.stats.falls;high=0;}
      const got=p.points-was.points;was.points=p.points;if(got<=0)return null;
      if(only!==null){const h=p.lastHuck;if(h===huck||!h||h.fell||h.at!==only)return null;huck=h;}
      const name=(p.msg||'').split('  ')[0].trim()||'Clean landing', key=name.replace(/\b(Left|Right|Switch|Perfect pop|Good pop)\b ?/g,'').trim(), n=seen[key]=(seen[key]||0)+1;
      const rough=p.surface==='snow'&&p.review&&p.reviewTime>3.9?clamp((p.review.error-14)/60+Math.max(0,p.review.hit-8)/20,0,.35):0;
      const t={name,pts:got,repeat:n>1,rough:rough>.12,air:high,worth:got*REPEAT[Math.min(n-1,3)]*(1-rough)*(1+clamp((high-1)*.12,0,.25))};
      high=0;tricks.push(t);return t;
    },
    score:par=>grade(tricks.reduce((n,t)=>n+t.worth,0),falls,par),
    get top(){return tricks.reduce((a,t)=>!a||t.worth>a.worth?t:a,null);},
    // One jump: the trick alone. Landing on your back still gets you a little for trying.
    single(par){const t=this.top;return falls?only!==null?Math.round(100+80*Math.min(1,high))/10:Math.min(24,Math.round(80*Math.max(high,1.2))/10):t?grade(t.worth,0,par):0;},
    one(){const t=this.top;return falls?'You fell, so the judges give little more than the try.':t?`${t.name}.${t.rough?' A cleaner landing would score higher.':''}`:only!==null?'Nothing for the judges there. Pop off the edge of the knuckle and float.':'Nothing for the judges there. Try a spin or a grab.';},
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
  const k=b.able, own=styleOf(b)||{}, bold=b.bold||1, most=Math.max(0,Math.min(6,Math.floor((air-.35)*(1+k*2.6)*bold))), n=clamp(Math.round(most*(.55+.45*rnd())*(.35+.65*k)*(own.spin??1)),0,most);
  const loved=own.grabs||[], all=[...loved,...GRABS.filter(g=>!loved.includes(g))], fresh=all.filter(g=>!b.used?.includes(g)), bag=fresh.length?fresh:all, side=b.fav||=rnd()<.5?1:-1;
  const flip=k>.55&&air>1.35&&rnd()<(k-.5)*.6*(own.flip??1)?-1:0, grab=air>.75&&rnd()<.35+k*.65?bag[Math.floor(rnd()*Math.min(bag.length,Math.max(loved.length,1+Math.round(k*3))))]:undefined;
  if(grab!==undefined)(b.used||=[]).push(grab);
  return {half:flip?Math.min(n,3):Math.min(n,5),side:rnd()<k*.35&&!b.bold?-side:side,grab,flip,late:n>1&&k>.3&&rnd()<.12*(own.wild??1)};
}
/* Over a knuckle there is a second or so, low down: half a turn or a whole one, a hand on the snow, or an end left trailing. */
export function chooseHuck(b,rnd=Math.random){
  const k=b.able, own=styleOf(b)?.low||{turn:.8,drag:.5,end:.4}, side=b.fav||=rnd()<.5?1:-1, half=clamp(Math.round((.4+1.9*k*rnd()+.5*rnd())*own.turn),0,k>.6?3:2);
  const drag=rnd()<own.drag*(.35+.65*k), end=rnd()<own.end*(.4+.6*k)||!half&&!drag?rnd()<.6?-1:1:0;
  return {half,side,drag,end,late:half>1&&rnd()<.1};
}
function huck(p,b,course){
  if(!b.air_){b.air_=true;b.trick=chooseHuck(b);}
  const t=b.trick, turned=Math.abs(p.yaw-p.startYaw)+Math.abs(p.spin)*.12;p.level=t.late?'advanced':'beginner';p.move=p.gas=0;
  if(t.half&&p.airTime>.04&&p.left>(t.late?.1:.25)&&(t.late||turned<t.half*pi-.25))p.move=t.side;
  else if(t.end&&!t.drag&&p.airTime>.12&&Math.abs(p.spin)<3)p.gas=t.end; // an end down, never a flip
  const on=t.drag&&p.airTime>.13&&p.left>.4;if(on&&!p.held)loadPad(p,0,0,course);else if(!on&&p.held)release(p);
}
export function fly(p,b,course,racing){
  if(p.huck&&b.huck&&b.jump&&p.huck.name===b.jump.name)return huck(p,b,course);
  if(p.airTime<.05){p.move=p.gas=0;return;} // a moment, until it is clear how long this one lasts
  if(!b.air_){b.air_=true;b.trick=racing||p.approach||p.fromRail?null:b.enters?b.enters.trick(p.left,Math.random):chooseTrick(b,p.left);}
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
  // Straight at the one jump, as fast as the run-in gives, then away down the middle.
  jump(p,b,course,dt,people){
    const f=b.jump;b.bag=[null];if(!f||p.s>f.s+f.lip){b.goal=null;p.going=true;p.move=clamp((b.lane*.5-p.x)*.06-p.turn*.5,-.5,.5);p.gas=0;if(p.held)release(p);return;}
    b.goal=f;pilot(p,course,b,dt,people);if((f.kind==='knuckle'?f.s+f.lip-p.s>p.v*.25:f.s-p.s>4)&&p.v<b.pace)p.gas=p.v<8?1:.8;
    if((b.stood=p.v<.8&&b.went>1?b.stood+dt:0)>1.5){b.stood=0;p.turn=p.heading=p.yaw=0;p.v=4;} // stuck sideways on the flat: point it downhill again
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
  },
  // Close past the inner pole of each gate, and already looking at the next one.
  slalom(p,b,course){
    const g=b.poles.find(g=>g.s>p.s+.5), x=g?g.x-g.side*.75:b.lane, d=Math.max(5,g?g.s-p.s:22);
    p.going=true;p.move=clamp(Math.atan2(x-p.x,d)*1.5,-.75,.75);
    p.gas=p.v<b.pace?p.v<6?1:clamp((b.pace-p.v)*.6,.1,1):p.v>b.pace+1?-.45:0;if(p.held)release(p);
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
  else if(p.surface==='air')fly(p,b,course,timed(event));
  else{
    b.air_=false;p.level='beginner';
    if(p.rail)pilot(p,course,b,dt,people);
    else if(course.open)openRace(p,b,course,dt);
    else ground[event.jump?'jump':event.kind](p,b,course,dt,people);
  }
  advance(p,course,dt,b.sport==='board',!!b.poles);b.went=b.way.at(p,b.went);
}
// Put a rival in the gate, `x` metres from the middle of it.
export function enter(b,event,course,x,level,place,way=route(event,course),of=RIVALS){
  const own=b.guest&&b.contestant?.(), {skill,pace}=own?{skill:own.able,pace:own.pace}:talent(level,place,of), at=way.gate(x), p=spawn(course,at.s,at.x);
  Object.assign(p,{base:at.base,keeps:true,quickKit:true,level:'beginner',goofy:!!b.goofy,board:b.sport==='board',kg:(b.kg||74)+10,tall:((b.cm||175)/175)**2});course.at?.(p);p.y=course.height(p.s,p.x);p.grade=course.pitch(p.s);
  // `racing` stays set for the whole event: it also tells world.js that this rider is taken.
  return Object.assign(b,{p,way,went:0,able:skill,enters:own||null,jump:jumpOf(event,course),huck:event.kind==='knuckle',bold:single(event)?1.25:0,poles:event.kind==='slalom'?poles(event,x):null,pace:event.kind==='race'?pace:event.kind==='slalom'?Math.min(pace,12+7*skill):event.kind==='knuckle'?11+skill*2.5:event.jump?40:13+skill*1.5,lane:x,want:0,goal:null,trick:null,bag:[null],used:[],air_:false,swing:Math.random()*6,
    racing:timed(event)?{...SKILLS.racer,pace,rest:[1e9,1e9],steep:9}:{...SKILLS.park,pace,rest:[1e9,1e9]},side:x<0?-1:1,resting:0,stood:0,over:0,onto:way.trail||null,plan:null,shuffle:0,restIn:1e9,into:0,line:0});
}

/* ---------- a whole event ----------
   makeMatch puts everyone in the gate, lets them go, watches, and keeps the standings. `me` is your rider's state, `bots` the computer riders.
   step(dt) moves everyone but you. The clock starts below zero for the countdown and the gate opens at 0. `alone` is an event among friends:
   nobody else is in it, and `hold` keeps the clock at 0 until they all go. */
export const COUNT=3.6;
const HEAD=[4,8,12,-8,-4,-12,16,20,24], TURN=1/60; // seconds before or after you that each place drops in: the best ones ride last, as in a final
export function makeMatch({event,level='easy',bots=[],course,me,alone=false,x=null,who=null,passed=false,runs:most=0,rnd=Math.random}){
  const way=route(event,course);if(!way)return null;
  const slalom=event.kind==='slalom', race=timed(event), one=single(event), only=event.kind==='knuckle'?jumpOf(event,course)?.name||'':null, runs=alone?1:most||runsOf(event), turns=!alone&&inTurn(event);
  const order=alone?[]:(who||field(event.kind,bots,{most:ridersIn(event)-1})).slice(0,JAMMERS).map((i,n)=>[i,n+rnd()*1.3]).sort((a,b)=>a[1]-b[1]).map(a=>a[0]); // mostly the same people in front, never quite the same order
  const lanes=lanesFor(alone?3:order.length+1), all=slalom?lanes.flatMap((x,lane)=>poles(event,x).map(g=>({...g,lane:x}))):[];
  const rivals=order.map((i,place)=>({i,b:bots[i],name:nameOf(bots[i]),place,lead:rnd()<.5?1:-1,runs:[],over:true,wait:0,time:0,judge:null}));
  const mine={you:true,name:'You',runs:[],over:true,time:0,judge:null,went:0,lane:0,missed:0};
  let t=0, run=0, since=0, news=[], roars=[], before=[], after=[], down=0, passing=[];
  const watch=(r,p)=>{const was=r.judge.falls, got=r.judge.watch(p);if(turns&&!r.you)return;if(got)roars.push({p,worth:got.worth});else if(r.judge.falls>was)roars.push({p,worth:0,fell:true});};
  // Past a gate, between its poles or not.
  const gate=(r,p,lane)=>{if(!slalom)return;const list=r.poles||=poles(event,lane);while(r.next<list.length&&p.s>=list[r.next].s){if(Math.abs(p.x-list[r.next].x)>OPEN+.35)r.missed++;r.next++;}};
  const enters=(r,x)=>enter(r.b,event,course,x,level,r.place,way,rivals.length);
  const close=(r,p,went)=>{ // over the line, to a hundredth of a second
    r.over=true;r.time=Math.max(0,r.time-Math.max(0,went-way.long)/Math.max(3,p.v))+(r.missed||0)*LATE;
    const done={time:r.time,falls:r.judge.falls,...race?{missed:r.missed||0}:one?{score:r.judge.single(event.par),trick:r.judge.falls?'':r.judge.top?.name||'',words:r.judge.one(),tricks:r.judge.tricks.length}:{score:r.judge.score(event.par),words:r.judge.words(),tricks:r.judge.tricks.length}};
    // In the story the three best of the others all find a better run than yours at the end (`passed`).
    const k=passing.indexOf(r), mark=k<0?0:best(mine)||0;if(k>=0&&Math.max(best(r)||0,done.score)<=mark){done.score=Math.min(99.9,Math.round((mark+Math.min([1.2,2.7,4.4][k],(100-mark)*[.3,.5,.7][k]))*10)/10);done.falls=0;}
    r.runs.push(done);news.push({who:r,...done});
  };
  // A trick still in the air at the line counts once it is landed.
  const crossed=(p,went)=>went>=way.long&&(race||p.surface!=='air'||went>way.long+45);
  // Big air adds up the two best tricks that are not the same one twice.
  const pair=r=>{const a=r.runs.map((o,n)=>({n,v:o.score,k:o.trick&&trickKey(o.trick)})).sort((x,y)=>y.v-x.v), two=a[0]&&a.slice(1).find(o=>!o.k||o.k!==a[0].k);return a.length?[a[0],...two?[two]:[]]:[];};
  const counts=r=>event.kind==='bigair'?pair(r).map(o=>o.n):r.runs.map((o,n)=>n).filter(n=>r.runs[n].score===best(r)).slice(0,1);
  const best=r=>race?r.runs[0]?.time??null:!r.runs.length?null:event.kind==='bigair'?Math.round(pair(r).reduce((n,o)=>n+o.v,0)*10)/10:Math.max(...r.runs.map(o=>o.score));
  // Standing about: behind the gate until it is their turn, or at the bottom, looking back up the hill.
  function stand(r,n,done){
    enters(r,0);const p=r.b.p, side=n%2?-1:1, k=n>>1, d=done?way.long+3+k*1.7:-.4-k*.6;r.stands=true;
    if(!course.open){p.s=event.from+d;p.x=side*(done?Math.min(course.half(p.s)-1.6,6.5):4.1+k*1.5);}else{const at=way.line(done?way.long:0), off=side*(done?Math.min(at.half-1.5,6):4.1+k*1.5);p.s=at.s+Math.cos(at.way)*(done?d-way.long:d)-Math.sin(at.way)*off;p.x=at.x+Math.sin(at.way)*(done?d-way.long:d)+Math.cos(at.way)*off;course.at?.(p);}
    p.y=course.height(p.s,p.x);p.grade=course.pitch(p.s,p.x);if(done){p.yaw=p.heading=Math.PI-side*.5;r.b.went=way.long;}
  }
  // Rides a list of people down one after the other, for as long as there is time.
  function work(list,ms,now){
    const end=now()+ms;while(list.length&&now()<end){const r=list[0];if(r.stands){r.stands=false;r.poles=null;r.next=r.missed=0;enters(r,0);if(one)r.b.fav=r.lead*=-1;}
      for(let i=0;i<20&&!r.over;i++)ride(r,TURN);if(r.over){list.shift();stand(r,down++,true);}}
  }
  function ride(r,dt){
    if(!turns&&t<r.wait)return;
    const d=r.over||turns?dt:Math.min(dt,t-r.wait);drive(r.b,event,course,dt);
    if(r.over)return;watch(r,r.b.p);gate(r,r.b.p,r.b.lane);r.time+=d;
    if(crossed(r.b.p,r.b.went))close(r,r.b.p,r.b.went);
    else if(r.time>420){r.over=true;r.runs.push(race?{time:null,falls:r.judge.falls}:{score:0,time:null,falls:r.judge.falls,words:''});}
  }
  const api={
    event,level,way,race,runs,rivals,me:mine,alone,solo:!alone&&!rivals.length,poles:all,
    get t(){return t;}, get run(){return run;}, turns, get waiting(){return before[0]?.name||'';}, get last(){return run>=runs;},
    get over(){return mine.over&&run>0;}, get settled(){return api.over&&!after.length&&rivals.every(r=>r.over);},
    // The next run: everyone back to the top. Where you stand is `gate`.
    line(){
      if(run>=runs)return null;run++;since=0;news=[];roars=[];
      const n=rivals.length+1, live=slalom?Math.min(n,lanes.length):n, room=Math.min(1,(way.half-1.2)/((live-1)*.875||1)), spots=slalom?(alone?lanes:[...lanes]):Array.from({length:n},(_,i)=>(i-(n-1)/2)*1.75*room);
      if(turns){
        // First the ones nobody expects much of, later on the leader last.
        mine.lane=0;down=0;after=[];before=run>1?api.table().reverse().map(o=>o.you?mine:rivals.find(r=>r.i===o.i)):[...rivals].reverse();
        if(passed&&run===runs){before=before.filter(r=>r!==mine);passing=before.slice(-3);before.push(mine);}
        if(run===1)before.splice(Math.floor(rnd()*(before.length+1)),0,mine);const at=before.indexOf(mine);after=before.splice(at).slice(1);[...before,...after].forEach((r,n)=>{stand(r,n,false);r.over=false;r.time=0;r.judge=judge(only);});
        mine.over=false;mine.time=mine.went=0;mine.judge=judge(only);t=-COUNT;return api.gate=way.gate(0);
      }
      let slot=0;
      if(race&&!alone){const at=live<2?0:Math.min(live-1,Math.floor(live/2)-(rnd()<.5?1:0));mine.lane=spots.splice(Math.max(0,at),1)[0];}else mine.lane=slalom?lanes.reduce((a,l)=>Math.abs(l-(x??0)*4)<Math.abs(a-(x??0)*4)?l:a,0):x??0;
      mine.poles=null;mine.next=mine.missed=0;after=[];down=0;
      rivals.forEach((r,at)=>{
        r.poles=null;r.next=r.missed=0;r.stands=false;
        if(slalom&&at>=live-1){stand(r,at,false);r.wait=0;r.over=false;r.time=0;r.judge=judge(only);after.push(r);return;} // no lane left: their go is after yours
        const k=r.place>>1, back=!race&&r.place>5;r.wait=race?.05+rnd()*.3*(1-r.place/9):HEAD[r.place]+rnd()*.8;
        const lane=race?spots[slot++]:(r.place%2?-1:1)*(1.9+1.7*(back?k-3:k))*Math.min(1,(way.half-1)/5);
        enters(r,lane);if(back){const p=r.b.p;p.s-=2.3;p.y=course.height(p.s,p.x);p.grade=course.pitch(p.s);} // a second row, behind the first
        if(one)r.b.fav=r.lead*=-1;r.over=false;r.time=0;r.judge=judge(only);
      });
      mine.over=false;mine.time=0;mine.went=0;mine.judge=judge(only);
      t=alone?0:-COUNT;
      // Whoever drops in well before you is already on the way down when the countdown starts.
      const from=Math.min(t,...rivals.map(r=>r.wait));if(from<t){const to=t;for(t=from;t<to;t+=TURN)rivals.forEach(r=>ride(r,TURN));t=to;}
      return api.gate=way.gate(mine.lane);
    },
    gate:null,
    step(dt,p=me){
      if(!run)return;if(before.length){work(before,8,()=>performance.now());return;} // the gate stays shut until the course is clear
      t+=dt;if(!turns)for(const r of rivals)if(!r.stands)ride(r,dt);
      if(t>0&&!mine.over){
        mine.time+=Math.min(dt,t);mine.went=way.at(p,mine.went);watch(mine,p);gate(mine,p,mine.lane);
        if(p.done||crossed(p,mine.went)){close(mine,p,Math.max(mine.went,way.long));p.done=true;}
      }else if(mine.over)since+=dt;
    },
    // Once you have finished, the rest of the field is ridden to the end a slice at a time, faster than you could watch. True when all are down.
    settle(ms=6,now=()=>performance.now()){
      if(turns){if(api.over)work(after,ms,now);return api.settled;}
      const end=now()+ms, on=()=>rivals.some(r=>!r.over&&!after.includes(r));while(on()&&now()<end)for(let i=0;i<20;i++){t+=TURN;for(const r of rivals)if(!r.over&&!after.includes(r))ride(r,TURN);}
      if(!on()&&api.over)work(after,ms,now);
      return api.settled;
    },
    get since(){return since;},
    // What just happened, once: riders over the line since you last asked.
    news(){const n=news;news=[];return n;},
    // The same for tricks landed and falls, for the crowd: {p, worth, fell}.
    roars(){const n=roars;roars=[];return n;},
    /* Everyone, best first: {name, you, best, now, out}. `best` is the time or the best score so far, `out` is still riding. */
    table(){
      const all=[mine,...rivals].map(r=>({r,name:r.name,you:!!r.you,i:r.i,best:best(r),counts:race?[]:counts(r),runs:r.runs,out:!r.over,went:r.you?mine.went:r.b.went||0}));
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
const PRIZES={easy:[2500,1500,750],medium:[10000,6000,3000],hard:[50000,30000,15000]};
export const prize=(level,place)=>PRIZES[level]?.[place-1]||0;

/* Better than what is saved? `was` and the answer are {place, best, level} for one event. A harder level beats an easier one in `place`. */
export function keepBest(was,{race,best,place,level}){
  const better=best!=null&&(was?.best==null||(race?best<was.best:best>was.best)), rank=Object.keys(LEVELS).indexOf(level), won={...was?.won};
  if(place)won[level]=Math.min(won[level]||99,place);
  return {best:better?best:was?.best??null,won,better:better&&was?.best!=null,first:was?.best==null,rank};
}
