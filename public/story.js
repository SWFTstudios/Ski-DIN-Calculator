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

export const blank=()=>({skills:Object.fromEntries(keys.map(k=>[k,LOW])),done:{},log:{},over:0});
// Whatever was saved, made safe to use.
export function career(o){
  const c=blank(), obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  for(const k of keys)if(Number.isFinite(obj(o?.skills)[k]))c.skills[k]=clamp(o.skills[k],LOW,TOP);
  for(const [id,v] of Object.entries(obj(o?.done)))if(v)c.done[id]=v;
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
   this lap so far {top, falls, tricks}, and whether you have just reached the bottom. `far(x)` says how far along it is, in words. */
export const HOME={laps:'Steez Mountain',jibline:'The Jib Line',superpipe:'The superpipe'};
const butter=f=>/butter/i.test(f.name);
export const FILM=5;
export const CHAPTERS=[
  {id:'local',name:'The Local',place:'Steez Mountain',about:'Earn your spot in the local crew.',steps:[
    {id:'up',name:'Show up',who:'Pip',say:'New here? Take a lap with us. Nobody cares what you wear, just ride.',goals:[
      {id:'lap',title:'Ride to the bottom',how:'Start at the top of Steez Mountain and make it all the way down. Falling is fine.',run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top},
      {id:'jump',title:'Land a jump',how:'Any jump. Ride off it straight and come down on your feet.',run:'laps',met:x=>x.f?.air>.55},
      {id:'steel',title:'Slide a rail or box',how:'The wide box after the first jumps is the friendly one.',run:'laps',met:x=>x.f?.kind==='rail'}
    ]},
    {id:'style',name:'Find your style',who:'Juno',say:'You can ride. Now show us something that’s yours.',goals:[
      {id:'grab',title:'Land a grab',how:'In the air, push the pop pad any way and hold it, then land.',run:'laps',met:x=>!!x.f?.grab},
      {id:'half',title:'Land a 180 or more',how:'Spin off a jump and ride away.',run:'laps',met:x=>x.f?.kind==='air'&&x.f.spun>=180},
      {id:'butter',title:'Land a butter',how:'Hold pop, lean onto the nose or tail, then let it back down.',run:'laps',met:x=>!!x.f&&butter(x.f)}
    ]},
    {id:'crew',name:'Earn the crew',who:'Moss',say:'Not bad. Try the other two hills, that’s where the crew hangs out.',goals:[
      {id:'three',title:'Land a 360 with a grab',how:'A full turn or more, with a hand on your gear.',run:'laps',met:x=>x.f?.kind==='air'&&x.f.spun>=360&&!!x.f.grab},
      {id:'jib',title:'Slide something on the Jib Line',how:'A ledge, a rail or a log. Hop on, ride it out.',run:'jibline',met:x=>x.f?.kind==='rail'&&x.run==='jibline'},
      {id:'pipe',title:'Get out of the superpipe',how:'Ride up the wall, pop at the lip, and land back on it.',run:'superpipe',met:x=>!!x.f?.pipe&&x.f.air>.5},
      {id:'eight',title:'Land 8 different tricks',how:'Everything you have landed in the story counts, once each.',run:'laps',met:x=>known(x.c)>=8,far:x=>`${Math.min(8,known(x.c))} of 8`}
    ]},
    {id:'film',name:'The film lap',who:'Tuck',say:'Camera’s on. One lap, top to bottom. Make it count.',goals:[
      {id:'film',title:'Film lap',how:`Steez Mountain from the top in one go: ${FILM} different tricks, and no more than one fall.`,run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top&&x.lap.falls<2&&x.lap.tricks.size>=FILM,
        far:x=>x.run!=='laps'||!x.lap.top?'Start at the top':x.lap.falls>1?'Two falls. Start again from the top':`${Math.min(FILM,x.lap.tricks.size)} of ${FILM} tricks${x.lap.falls?', 1 fall':''}`}
    ]}
  ],end:{who:'Pip',say:'That’s the one. You ride with us now.'}},
  {id:'bib',name:'First Bib',place:'Killington and Big SNOW',about:'Your first contests, and your first sponsor.'},
  {id:'road',name:'On the Road',place:'Breckenridge, Park City, Mammoth and Ruka',about:'A season of contests against riders who do this for a living.'},
  {id:'invite',name:'The Invitational',place:'Buttermilk',about:'You can’t sign up for this one. You get asked.'},
  {id:'trial',name:'The Trial',place:'Worlds nobody has seen',about:'The best riders in the universe. One of them is you.'}
];
export const goalsOf=ch=>ch.steps.flatMap(s=>s.goals);
// Where you are: the first step with something left in it, or null once everything there is so far is done.
export function stepOf(c){for(const chapter of CHAPTERS)for(const step of chapter.steps||[])if(step.goals.some(g=>!c.done[g.id]))return {chapter,step,left:step.goals.filter(g=>!c.done[g.id])};return null;}

/* Watches one rider. `tick(p,run)` looks at the ride once a picture and says what happened: [{up:[skills]}, {goal}, {step}, {over}]. */
export function makeStory(c){
  let stats=null, feat=null, was=false, lap={top:false,falls:0,tricks:new Set()}, x={f:null,c,run:'',lap,down:false};
  function tick(p,run){
    // A new set of numbers means a new lap: from the top, or dropped in somewhere below it.
    if(p.stats!==stats||run!==x.run){stats=p.stats;feat=p.feat;was=p.done;lap={top:p.s<40&&!p.done,falls:0,tricks:new Set()};}
    const f=p.feat&&p.feat!==feat?p.feat:null, down=p.done&&!was;feat=p.feat;was=p.done;lap.falls=stats.falls;
    x={f,c,run,lap,down};if(!f&&!down)return [];
    const news=[];
    if(f){const up=learn(c,f);if(f.name)lap.tricks.add(nameOf(f));if(up.length)news.push({up});}
    // Finishing a step can finish something in the next one too, such as tricks you already have. What you just landed counts only once.
    for(let at=stepOf(c),same=x;at;){
      const now=at.left.filter(g=>g.met(same));if(!now.length)break;
      for(const g of now){c.done[g.id]=Date.now();news.push({goal:g});}
      const next=stepOf(c);if(next?.step===at.step)break;
      if(!next||next.chapter!==at.chapter){c.over++;news.push({over:at.chapter});break;}
      news.push({step:next.step});at=next;same={...x,f:null,down:false};
    }
    return news;
  }
  return {tick,get x(){return x;},far:g=>g.far?.(x)||''};
}
