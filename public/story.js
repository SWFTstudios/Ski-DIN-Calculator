/* The story: you start as a local and land your way up. The chapters, their goals and how skills grow. No DOM and no graphics in here.
   A career is one plain object per sport, kept with the rider: {skills, done, log, over}. storyui.js shows it, and the plan is in docs/story.md. */

// Six skills from 60 to 99. `knack` is what the ride (freeride.js) gets: a share of the real thing, 1 at 99 and never more.
export const LOW=60, TOP=99;
export const SKILLS={
  pop:{name:'Pop',about:'Big airs',least:.86},
  spin:{name:'Spin',about:'Spins and flips',least:.84},
  rails:{name:'Rails',about:'Rails and boxes',least:.84},
  butters:{name:'Butters',about:'Presses and butters',least:.8},
  landing:{name:'Landing',about:'Straight landings',least:.84},
  style:{name:'Style',about:'Grabs and new tricks',least:1}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), keys=Object.keys(SKILLS);
export const rating=(c,k)=>Math.floor(c.skills[k]);
export const overall=c=>Math.round(keys.reduce((n,k)=>n+c.skills[k],0)/keys.length);
export const knack=c=>Object.fromEntries(keys.map(k=>[k,SKILLS[k].least+(1-SKILLS[k].least)*(c.skills[k]-LOW)/(TOP-LOW)]));

export const blank=()=>({skills:Object.fromEntries(keys.map(k=>[k,LOW])),done:{},log:{},told:{},over:0});
// Whatever was saved, made safe to use.
export function career(o){
  const c=blank(), obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  for(const k of keys)if(Number.isFinite(obj(o?.skills)[k]))c.skills[k]=clamp(o.skills[k],LOW,TOP);
  for(const [id,v] of Object.entries(obj(o?.done)))if(v)c.done[id]=v;
  for(const [id,v] of Object.entries(obj(o?.told)))if(v)c.told[id]=1;
  for(const [n,v] of Object.entries(obj(o?.log)).slice(0,MOST))if(v>0)c.log[n]=v;
  c.over=+o?.over||0;return c;
}
const MOST=300; // different tricks remembered

/* What one landing teaches you. The first time you land something counts in full, and less each time after, so the way up is to learn the next trick.
   The closer to 99, the slower. */
const nameOf=f=>f.name.replace(/Ride-on · | · Locked in|Locked in · /g,'');
export function lesson(f,times=0){
  const n=Math.max(.12,1/(1+.6*times)), first=times?0:1, butter=/butter|press/i.test(f.name), clean=clamp(1-f.off/50,.2,1);
  return {
    pop:f.air>.6?n*clamp(f.air/1.4,.4,1.3):0,
    spin:n*Math.min(1.5,f.spun/360+.8*f.flips),
    rails:f.kind==='rail'?n*(.5+.6*(f.centre??50)/100):0,
    butters:butter?n*clamp(f.score/260,.5,1.3):0,
    landing:f.air>.6?n*clean**2:0,
    style:f.name?n*(f.grab?.8:0)+.5*first:0
  };
}
const PACE=1.5;
function learn(c,f){
  const name=nameOf(f), times=name?c.log[name]||0:4, got=lesson(f,times), up=[];
  for(const k of keys){const was=rating(c,k);c.skills[k]=Math.min(TOP,c.skills[k]+PACE*got[k]*Math.max(.15,(TOP-c.skills[k])/(TOP-LOW)));if(rating(c,k)>was)up.push(k);}
  if(name&&(c.log[name]||Object.keys(c.log).length<MOST))c.log[name]=(c.log[name]||0)+1;
  return up;
}
export const known=c=>Object.keys(c.log).length;

/* ---------- the chapters ----------
   A goal is {id, title, how, run, met(x)}, where x is {f, c, run, lap, down}: what you just landed (or null), your career, where you are,
   this lap so far {top, falls, tricks}, and whether you have just reached the bottom. `far(x)` says how far along it is, in words.
   A goal about something off the snow has `has(o)` instead of `met`, where o is what storyui.js looks up: {sponsor, job, lands, marks, met, contests}.
   `at(feature)` says which jumps and rails on the hill are good for it, so one can be pointed out. `event` or `page` is where its button goes.
   A step opens with `lines`, a short scene. Every line is one whole sentence with who says it, because lines get voices and translations. */
export const HOME={laps:'Steez Mountain',jibline:'The Jib Line',superpipe:'The superpipe'};
const butter=f=>/butter/i.test(f.name);
const jump=f=>f.kind==='jump', rail=f=>f.kind==='rail', any=f=>jump(f)||rail(f);
export const FILM=5;
export const CHAPTERS=[
  {id:'local',name:'The Local',place:'Steez Mountain',about:'Earn your spot in the local crew.',steps:[
    {id:'up',name:'Show up',who:'Pip',say:'New here? Take a lap with us. Nobody cares what you wear, just ride.',lines:[['pip','New here? Take a lap with us.'],['pip','Nobody cares what you wear, just ride.'],['juno','Hit a jump, slide something, get to the bottom. Then we’ll see.']],goals:[
      {id:'jump',title:'Land a jump',how:'Any jump. Ride off it straight and come down on your feet.',run:'laps',at:jump,met:x=>x.f?.air>.55},
      {id:'steel',title:'Slide a rail or box',how:'The wide box after the first jumps is the friendly one.',run:'laps',at:f=>rail(f)&&(f.box||f.s>300),met:x=>x.f?.kind==='rail'},
      {id:'lap',title:'Ride to the bottom',how:'Start at the top of Steez Mountain and make it all the way down. Falling is fine.',run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top}
    ]},
    {id:'style',name:'Find your style',who:'Juno',say:'You can ride. Now show us something that’s yours.',lines:[['juno','Okay. You can ride.'],['juno','Now show us something that’s yours.'],['tuck','A grab, a spin and a butter. I’ll be watching.']],goals:[
      {id:'grab',title:'Land a grab',how:'In the air, push the pop pad any way and hold it, then land.',run:'laps',at:jump,met:x=>!!x.f?.grab},
      {id:'half',title:'Land a 180 or more',how:'Spin off a jump and ride away.',run:'laps',at:jump,met:x=>x.f?.kind==='air'&&x.f.spun>=180},
      {id:'butter',title:'Land a butter',how:'Hold pop, lean onto the nose or tail, then let it back down.',run:'laps',met:x=>!!x.f&&butter(x.f)}
    ]},
    {id:'crew',name:'Earn the crew',who:'Moss',say:'Not bad. Try the other two hills, that’s where the crew hangs out.',lines:[['moss','Not bad.'],['moss','There’s two more hills back there. The Jib Line, and the pipe.'],['moss','That’s where we hang out. Come find us.']],goals:[
      {id:'three',title:'Land a 360 with a grab',how:'A full turn or more, with a hand on your gear.',run:'laps',at:f=>jump(f)&&f.s>250,met:x=>x.f?.kind==='air'&&x.f.spun>=360&&!!x.f.grab},
      {id:'jib',title:'Slide something on the Jib Line',how:'A ledge, a rail or a log. Hop on, ride it out.',run:'jibline',at:rail,met:x=>x.f?.kind==='rail'&&x.run==='jibline'},
      {id:'pipe',title:'Get out of the superpipe',how:'Ride up the wall, pop at the lip, and land back on it.',run:'superpipe',at:f=>f.kind==='pipe',met:x=>!!x.f?.pipe&&x.f.air>.5},
      {id:'eight',title:'Land 8 different tricks',how:'Everything you have landed in the story counts, once each.',run:'laps',at:any,met:x=>known(x.c)>=8,far:x=>`${Math.min(8,known(x.c))} of 8`}
    ]},
    {id:'film',name:'The film lap',who:'Tuck',say:'Camera’s on. One lap, top to bottom. Make it count.',lines:[['tuck','I’ve got battery for one lap.'],['tuck','Top to bottom, five different tricks. Fall once, that’s fine, it looks real.'],['pip','No pressure! Okay, a little pressure.']],goals:[
      {id:'film',title:'Film lap',how:`Steez Mountain from the top in one go: ${FILM} different tricks, and no more than one fall.`,run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top&&x.lap.falls<2&&x.lap.tricks.size>=FILM,
        far:x=>x.run!=='laps'||!x.lap.top?'Start at the top':x.lap.falls>1?'Two falls. Start again from the top':`${Math.min(FILM,x.lap.tricks.size)} of ${FILM} tricks${x.lap.falls?', 1 fall':''}`}
    ]}
  ],end:{who:'Pip',say:'That’s the one. You ride with us now.'}},
  {id:'bib',name:'First Bib',place:'Steez Mountain',about:'Your first sponsor and your first contests.',steps:[
    {id:'noticed',name:'Get noticed',who:'Sal',say:'I see the whole hill from the shop window. Keep giving me something to look at.',lines:[['moss','Sal’s been watching you from the shop.'],['juno','Sal never watches anybody.'],['pip','Keep landing stuff. And check your phone, bro.']],goals:[
      {id:'shop',title:'Get your first sponsor',how:'Keep landing tricks, on any hill. Sal texts you, gives you a job, and then calls. Answer.',page:'texts',go:'Your phone',has:o=>!!o.sponsor,far:o=>o.job==='paid'?'Sal is about to call':o.job?`${o.job.grabs.length} of 3 different grabs`:`${Math.min(30,o.lands)} of 30 landings`},
      {id:'mark',title:'Beat a mark',how:'Every local has one up: longest press, longest slide, biggest air. Pick one and ride.',page:'dares',go:'Pick one',has:o=>o.marks>0},
      {id:'meet',title:'Meet somebody at the base',how:'Ride out at the bottom, press Hang out, walk up to somebody and talk.',has:o=>o.met>0}
    ]},
    {id:'bib',name:'Bib on',who:'Juno',say:'I put your name down. Don’t make it weird.',lines:[['juno','There’s a contest on our hill.'],['juno','I put your name down. Don’t make it weird.'],['pip','You’re not riding, Juno?'],['juno','No.']],goals:[
      {id:'first',title:'Ride your first contest',how:'Two runs on Steez Mountain, and the better one counts. Start on Easy.',event:'steezslope',has:o=>!!o.contests.steezslope},
      {id:'podium',title:'Get on the podium',how:'Finish in the top three of any contest.',event:'steezslope',has:o=>Object.values(o.contests).some(n=>n<=3)},
      {id:'pipebib',title:'Take your bib to the pipe',how:'Ride the superpipe contest. Any place will do.',event:'steezpipe',has:o=>!!o.contests.steezpipe}
    ]}
  ],end:{who:'Sal',say:'That bib goes on the wall, right by the till.'}},
  {id:'road',name:'On the Road',place:'Breckenridge, Park City, Mammoth and Ruka',about:'A season of contests against riders who do this for a living.'},
  {id:'invite',name:'The Invitational',place:'Buttermilk',about:'You can’t sign up for this one. You get asked.'},
  {id:'trial',name:'The Trial',place:'Worlds nobody has seen',about:'The best riders in the universe. One of them is you.'}
];
export const goalsOf=ch=>ch.steps.flatMap(s=>s.goals);
/* The one thing to do now: a goal on this hill if there is one, otherwise the first one left. And how far down the chapter you are. */
export function nextGoal(c,run=''){const at=stepOf(c);if(!at)return null;const all=goalsOf(at.chapter), goal=at.left.find(g=>g.run===run)||at.left[0];return {...at,goal,n:all.filter(g=>c.done[g.id]).length+1,of:all.length};}
// The next jump or rail on the way down that is good for a goal, or null.
export const aimOf=(g,features,s)=>g?.at?features.filter(f=>!f.gap&&f.s-s>4&&g.at(f)).sort((a,b)=>a.s-b.s)[0]||null:null;
// Where you are: the first step with something left in it, or null once everything there is so far is done.
export function stepOf(c){for(const chapter of CHAPTERS)for(const step of chapter.steps||[])if(step.goals.some(g=>!c.done[g.id]))return {chapter,step,left:step.goals.filter(g=>!c.done[g.id])};return null;}

/* Watches one rider. `tick(p,run)` looks at the ride once a picture and says what happened: [{up:[skills]}, {goal}, {step}, {over}]. */
export function makeStory(c){
  let out={contests:{},lands:0,marks:0,met:0}, stats=null, feat=null, was=false, lap={top:false,falls:0,tricks:new Set()}, x={f:null,c,run:'',lap,down:false};
  const met=(g,x)=>g.has?g.has(out):g.met(x);
  function tick(p,run){
    // A new set of numbers means a new lap: from the top, or dropped in somewhere below it.
    if(p.stats!==stats||run!==x.run){stats=p.stats;feat=p.feat;was=p.done;lap={top:p.s<40&&!p.done,falls:0,tricks:new Set()};}
    const f=p.feat&&p.feat!==feat?p.feat:null, down=p.done&&!was;feat=p.feat;was=p.done;lap.falls=stats.falls;
    x={f,c,run,lap,down};if(!f&&!down)return [];
    const news=[];
    if(f){const up=learn(c,f);if(f.name)lap.tricks.add(nameOf(f));if(up.length)news.push({up});}
    return settle(news);
  }
  // Finishing a step can finish something in the next one too, such as tricks you already have. What you just landed counts only once.
  function settle(news){
    for(let at=stepOf(c),same=x;at;){
      const now=at.left.filter(g=>met(g,same));if(!now.length)break;
      for(const g of now){c.done[g.id]=Date.now();news.push({goal:g});}
      const next=stepOf(c);if(next?.step===at.step)break;
      if(!next||next.chapter!==at.chapter){c.over++;news.push({over:at.chapter});break;}
      news.push({step:next.step});at=next;same={...x,f:null,down:false};
    }
    return news;
  }
  // What happened off the snow, looked at now and then: a sponsor, a contest, somebody you met.
  function look(o){out=o;x={...x,f:null,down:false};return stepOf(c)?.left.some(g=>g.has?.(out))?settle([]):[];}
  return {tick,look,get x(){return x;},far:g=>g.far?.(g.has?out:x)||''};
}
