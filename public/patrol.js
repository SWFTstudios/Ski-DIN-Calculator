/* Ski patrol: which trails are closed and when, who stops you, what they let slide, what it costs, and what losing your pass comes to.
   Plain rules and words. No DOM and no graphics in here, so tests can use all of it. patrolui.js puts it on screen, patrolview.js on the snow. */
const num=v=>Number.isFinite(+v)&&+v>0?+v:0, obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{}, five=n=>Math.max(5,Math.round(n/5)*5);
const dice=n=>{let a=n|0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};};
const seed=t=>[...t].reduce((h,c)=>Math.imul(h,31)+c.charCodeAt(0)|0,7);

/* ---------- closed trails ---------- */
export const SLOT=360; // game minutes a closure lasts: a quarter of a day
export const WHY=['Avalanche control','Snowmaking','Grooming','Thin snow','Rocks showing','High wind','Fallen tree','Race training'];
export const slotOf=now=>Math.floor(now/SLOT);
/* The trails a mountain can close, in its own sections: [[section, [run, …]], …]. Never one that other runs lead onto, or you would ride into it
   without a choice, and never the one a mountain starts you on. Places with fewer than four of them stay open. */
export function closable(hill,course){
  if(!hill||course.MOUNTAINS.find(m=>m.id===hill)?.made)return [];const R=course.RUNS, groups=course.trailsOf(hill).map(([name,l])=>[name,l.map(t=>t[0]).filter(r=>R[r]&&!R[r].open)]), all=groups.flatMap(g=>g[1]);
  const under=new Set(all.flatMap(r=>course.landsOf(r).slice(1))), first=R[course.roamOf(hill)]?.start, seen=new Set();
  const out=groups.map(([n,l])=>[n,l.filter(r=>!under.has(r)&&r!==first&&!seen.has(r)&&seen.add(r))]).filter(g=>g[1].length);return out.reduce((n,g)=>n+g[1].length,0)<4?[]:out;
}
/* What is closed there in this part of the day, as a Map from run to reason. Everybody sees the same. Most of it is in one section of the mountain. `keep` stays open: where you are, and where somebody waits for you. */
export function closures(hill,groups,slot,keep=[]){
  const out=new Map(), all=groups.flatMap(g=>g[1]);if(!all.length)return out;const r=dice(seed(hill)+Math.imul(slot,7919)), most=Math.max(1,Math.min(7,Math.round(all.length*.05))), home=groups[Math.floor(r()*groups.length)], why=WHY[Math.floor(r()*WHY.length)];
  for(let i=0;i<60&&out.size<most;i++){const near=r()<.7, l=near?home[1]:all, id=l[Math.floor(r()*l.length)], w=near?why:WHY[Math.floor(r()*WHY.length)];if(!out.has(id))out.set(id,w);}
  for(const k of keep)out.delete(k);return out;
}

/* ---------- the patrol ---------- */
/* cool: easy to talk to. fair: by the book, but they listen. strict: no favors. `top` is how fast they ride, in metres a second. */
export const MOODS={cool:{name:'Easygoing',top:13},fair:{name:'Fair',top:14.5},strict:{name:'Strict',top:16.5}};
export const PATROL=[{name:'Bodhi',mood:'cool',sport:'board'},{name:'Tamsin',mood:'cool',sport:'ski'},{name:'Oakley',mood:'fair',sport:'ski'},{name:'Quill',mood:'fair',sport:'board'},{name:'Rowe',mood:'fair',sport:'ski'},{name:'Captain Frost',mood:'strict',sport:'ski'},{name:'Greer',mood:'strict',sport:'ski'}];
// Who is on duty at a closed trail in this part of the day.
export const onDuty=(run,slot)=>PATROL[Math.floor(dice(seed('duty'+run)+Math.imul(slot,104729))()*PATROL.length)];
export const STRIKES=5; // stopped this often in one day, and the pass goes whatever you have
export const LEAST=15, POCKET=3;
/* About a third of what you have, so it always stings and never cleans you out at once: $150 makes $50. It climbs each time you are stopped the same day, and running away makes it half as much again. */
export const fine=(cash,{stops=0,fled=false,cut=1}={})=>Math.max(LEAST,five(cash/3*(1+.25*stops)*(fled?1.5:1)*cut));
export const bribe=f=>five(f*.4);
// Whatever was saved, made safe to use.
export function patrol(o){
  o=obj(o);const h=obj(o.held);
  return {day:Math.floor(num(o.day)),stops:Math.floor(num(o.stops)),favors:Array.isArray(o.favors)?o.favors.filter(x=>typeof x==='string').slice(-20):[],pocket:Array.isArray(o.pocket)?o.pocket.filter(k=>GOODS[k]).slice(0,POCKET):[],
    held:num(h.fine)?{fine:num(h.fine),by:String(h.by||'')}:null,caught:Math.floor(num(o.caught)),away:Math.floor(num(o.away)),shifts:Math.floor(num(o.shifts)),told:!!o.told};
}
export function dayOf(c,day){if(c.day!==day){c.day=day;c.stops=0;c.favors=[];}return c;}

/* ---------- when they stop you ---------- */
export const HELLO={
  cool:['Whoa, whoa. You know that rope wasn’t a finish line, right?','Hey, you. Nice turns. Wrong trail.'],
  fair:['Hold up. This trail is closed, and you rode past the sign.','Stop there for me, please. We closed this for a reason.'],
  strict:['Stop. Closed means closed.','That’s far enough. Pass, please.']};
export const FLED=['You done? Good. That just got more expensive.','I ride here every day. Did you think I wouldn’t catch you?'];
export const HURT='You all right? Take a breath first. Then we need to talk about that rope.';
/* What you can say, and how each kind of patroller takes it. `off` lets you go, `cut` changes the fine. */
export const SAYS=[['own','“My fault. I should have turned back.”'],['joke','“The snow was calling my name.”'],['blind','“What rope?”']];
export function talk(mood,how,stops=0){
  if(mood==='cool')return stops>1?{off:false,cut:.75,say:'I like you, but I’ve heard it from you before today. I’ll make it a small one.'}:how==='own'?{off:true,say:'Respect for saying so. Head down, and stay on the open side of the rope.'}:how==='joke'?{off:true,say:'Ha! It does that. Go on, get out of here before my boss sees you.'}:stops?{off:false,cut:1,say:'Come on. You rode right through it.'}:{off:true,say:'The bright orange one! Okay, okay. This one time.'};
  if(mood==='fair')return how==='own'?stops?{off:false,cut:.75,say:'Thanks for being straight with me. It’s still the second time, so I’ll go easy, but I’m writing it.'}:{off:true,say:'All right. That’s the right answer. Finish this run and don’t come back up here.'}:how==='joke'?{off:false,cut:1,say:'Funny. The answer is still the same.'}:{off:false,cut:1.25,say:'The one with the flags on it. Don’t make it worse.'};
  return how==='own'?{off:false,cut:.75,say:'Good. Then you’ll understand the fine. I’ll take a bit off for honesty.'}:{off:false,cut:1.25,say:how==='joke'?'Do I look like I’m laughing?':'Now you’re just wasting my time.'};
}
// A trick, right now. `need` is how good it has to be, on the scale in favors.js.
export const TRICK={cool:{need:1,say:'Tell you what. Show me something and I never saw you. Anything clean.'},fair:{need:2,say:'Hm. A 360 with a grab, a flip, something real. Land it and you can go.'},strict:{need:0,say:'This isn’t a contest. No.'}};
export const TRICK_SECS=45, LANDED=['Okay! That was worth the climb. Go on, get out of here.','Ha! Fine. I never saw you.'], MISSED='That’s time. Nice try, but a deal is a deal.';
export const drinkLine=(mood,what)=>mood==='strict'?'I’m on duty. Keep it.':`Is that ${what}? You have no idea how long I’ve been standing here. Go on, then. I didn’t see a thing.`;
export const cashLine=mood=>mood==='strict'?{off:false,cut:1.25,say:'Put that away. That just went on the ticket.'}:mood==='cool'?{off:true,say:'For the lunch jar? The whole hut thanks you. Off you go.'}:{off:true,say:'I’ll put it in the hut’s lunch jar. Don’t make this a habit.'};
export const TWICE='You already did that today. It works once.';
export const PAID='Thanks. Finish this run, and stay on the open trails after that.', TAKEN='Then I need your pass. Come on, we’re going down to the lodge.', TOO_MANY='That’s too many times for one day. I need your pass. Come on, we’re going down to the lodge.';
/* A strict one also takes points off the run you are on. */
export const dock=(mood,points)=>Math.min(points,mood==='strict'?300:100);

/* ---------- your pass ---------- */
// What you owe the resort when it goes wrong: at most a good handful of shifts.
export const debt=f=>Math.max(40,Math.min(120,five(f)+20));
export const SHIFT=20, HOURS=2; // dollars a mopping shift takes off, and the hours of the day it takes
export const ASK=6, NEED=5, SECS=15;
/* Who has the right of way? Each is a little picture from above, uphill at the top: `who` are riders as [colour, x, y, way they go, name, down?], from 0 to 100 across and down.
   `more` is what else is in it. The first answer is the right one; they are mixed before you see them. From Your Responsibility Code (NSAA, 2022) and what parks ask of riders, in our own words. */
export const QUIZ=[
  {id:'ahead',ask:'Blue is catching up with Red. Who has to stay clear?',who:[['#d8362c',50,66,.3,'Red'],['#1f63e0',46,22,0,'Blue']],say:['Blue','Red'],why:'The rider ahead has the right of way. They can’t see you coming.'},
  {id:'merge',ask:'Green comes in from a side trail. Who goes first?',more:['merge'],who:[['#1c9a55',16,46,1.1,'Green'],['#d8362c',56,34,0,'Red']],say:['Red, who is already on the trail','Green, who is coming in'],why:'Look uphill and let people pass before you join a trail.'},
  {id:'drop',ask:'Red waited, put a hand up and called “Dropping!” Blue just got here. Who hits the jump?',more:['jump'],who:[['#d8362c',42,18,0,'Red'],['#1f63e0',64,12,0,'Blue']],say:['Red','Blue','Both at once'],why:'One at a time, in the order you got there. Call it, then go.'},
  {id:'hurt',ask:'Red is hurt on the landing. You are next at the top. What do you do?',more:['jump'],who:[['#d8362c',50,80,1.6,'Red',true],['#1f63e0',50,14,0,'You']],say:['Stay up, cross your arms over your head and stop the others','Jump over them','Go around the jump and ride on'],why:'Nobody can see the landing from the top. Crossed arms means stop.'},
  {id:'sit',ask:'You want to rest and wait for a friend. Where do you stop?',more:['jump','spots'],who:[],say:['A: at the side, where people above can see you','B: right under the jump'],why:'Nobody up there can see you under a jump. That’s how people get hurt.'},
  {id:'rope',ask:'Your friend ducks under a rope with a CLOSED sign. What do you do?',more:['rope'],who:[['#1f63e0',62,70,0,'Friend'],['#d8362c',40,24,0,'You']],say:['Stay on your side of the rope','Follow them, it’s just a rope'],why:'You can’t see why it’s closed. Patrol can.'},
  {id:'snake',ask:'Somebody cuts across your line. Nobody got hurt. Now what?',who:[['#1f63e0',62,58,-1,'Them'],['#d8362c',44,26,0,'You']],say:['Brush it off and ride on','Chase them and cut them off too'],why:'It happens to everybody. Give each other room and keep riding.'},
  {id:'pass',ask:'You are faster than Red and want to get by. How?',who:[['#d8362c',50,60,.4,'Red'],['#1f63e0',50,20,0,'You']],say:['Leave plenty of room and say which side','Squeeze past, they’ll move'],why:'They may turn any moment. Passing safely is up to you.'},
  {id:'crash',ask:'You ran into somebody. They say they’re fine. What next?',who:[['#d8362c',42,58,1.4,'Them',true],['#1f63e0',62,52,-1.4,'You']],say:['Stay, swap names and tell patrol','Ride off, they said they’re fine'],why:'Sometimes it only starts to hurt later. Never leave without a word.'},
  {id:'start',ask:'You stopped halfway down. What do you do before you go again?',who:[['#1f63e0',26,62,.9,'You'],['#d8362c',56,20,0,'Red']],say:['Look up the hill and wait for a gap','Just go, they’ll go around'],why:'Whoever starts again gives way to everyone already moving.'}
];
export function quiz(rand=Math.random){
  const l=[...QUIZ], out=[], mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  while(out.length<ASK){const q=l.splice(Math.floor(rand()*l.length),1)[0];out.push({...q,right:q.say[0],say:q.id==='sit'?q.say:mix(q.say)});}return out;
}
/* The unwritten rules, for the page in the menu. */
export const CODE=[
  ['The rider ahead goes first','They can’t see you, so you stay clear of them. In the park that counts for the next jump too.'],
  ['Call your drop','One at a time, in the order you got there. Hand up, say “Dropping!”, then go.'],
  ['Never sit in a landing','Nobody at the top can see you there. Rest at the side, where people can.'],
  ['Hurt? That’s different','If somebody is down in the landing, stop the line: arms crossed over your head. Then get help.'],
  ['Don’t snake people','Don’t cut across somebody’s line. If it happens, brush it off. It happens to everybody.'],
  ['Look uphill','Before you start, before you join another trail.'],
  ['Closed means closed','Red on the map, a rope on the snow. Patrol knows something you don’t.'],
  ['Hit somebody? Stay','Ask if they’re all right, swap names and tell patrol.']
];
// Somebody sits in a landing: what people say, and what they say when that person just fell.
export const LOITER=['Hey! You’re sitting in the landing!','Move to the side! Nobody can see you there!','Heads up! People are about to drop in on you!'], RESTING=['Take your time! We’re holding the jump for you.','You okay down there? Nobody’s dropping till you’re up.'];

/* ---------- the machines by the lodge ---------- */
// What it is called, dollars, energy, how it is held, and whether you can keep it for somebody.
export const GOODS={rootbeer:['root beer',3,8,'can'],cola:['cola',3,8,'can'],water:['water',1,5,'can'],cocoa:['hot cocoa',2,10,'cup'],chips:['chips',2,10,'snack'],bar:['chocolate bar',2,12,'snack'],mix:['trail mix',3,15,'snack']};
export const DRINKS=['rootbeer','cola','cocoa','water'];

/* One circuit per closed trail. Follow the centreline in both directions.
   Advance even distant routes without building extra rider models. */
export function patrolRoutes(course,ropes){
  const routes=[];
  for(const r of ropes){
    const path=course.open?course.trails.find(t=>t.id===r.id)?.p:
      [[r.s+4,0],[(course.legs?.[1]?.s||course.finish)-2,0]];
    if(!path?.length)continue;
    const points=[];
    let length=0;
    for(const [s,x] of path){
      const prev=points.at(-1);
      if(prev){
        const d=Math.hypot(s-prev.s,x-prev.x);
        if(!d)continue;
        length+=d;
      }
      points.push({s,x,at:length});
    }
    if(length<2)continue;
    let phase=Math.min(42,length*.65), i=1;
    const q={id:r.id,v:5};
    routes.push(dt=>{
      phase=(phase+dt*5)%(2*length);
      const back=phase>=length, at=back?2*length-phase:phase;
      while(i>1&&points[i-1].at>at)i--;
      while(i<points.length-1&&points[i].at<at)i++;
      const a=points[i-1], b=points[i], k=(at-a.at)/(b.at-a.at);
      q.s=a.s+(b.s-a.s)*k;q.x=a.x+(b.x-a.x)*k;
      q.way=Math.atan2(b.x-a.x,b.s-a.s)+(back?Math.PI:0);
      return q;
    });
  }
  return routes;
}
const distance=(a,b)=>Math.hypot(a.s-b.s,a.x-b.x);
export function seesRider(c,q,p,chasing=false){
  const d=distance(q,p);
  if(d>(chasing?105:65))return false;
  if(!chasing&&d>10&&(p.s-q.s)*Math.cos(q.way)+(p.x-q.x)*Math.sin(q.way)<.34*d)return false;
  const eye=c.height(q.s,q.x)+1.65, target=(p.y??c.height(p.s,p.x))+1.2;
  for(let i=1;i<d-1;i+=1.5){
    const k=i/d,s=q.s+(p.s-q.s)*k,x=q.x+(p.x-q.x)*k;
    if(c.height(s,x)>eye+(target-eye)*k||c.block?.(s,x))return false;
  }
  return true;
}
// Only update the destination while the rider is visible.
export function pursuit(start,p){
  const q={...start};
  let goal={s:p.s,x:p.x}, unseen=0, check=0, visible=true;
  return {
    q,get unseen(){return unseen;},get visible(){return visible;},
    step(c,p,dt,top){
      check-=dt;
      if(check<=0){
        visible=seesRider(c,q,p,true);check=.1;
        if(visible)goal={s:p.s,x:p.x};
      }
      unseen=visible?0:unseen+dt;
      const d=distance(q,goal), way=Math.atan2(goal.x-q.x,goal.s-q.s);
      const speed=Math.min(top,q.v+4*dt), move=Math.min(speed*dt,Math.max(0,d-(visible?2.2:0)));
      q.v=0;
      if(move>.001){
        for(const offset of [0,.65,-.65,1.2,-1.2]){
          const s=q.s+move*Math.cos(way+offset),x=q.x+move*Math.sin(way+offset);
          if(c.block?.(s,x))continue;
          q.s=s;q.x=x;q.way=way+offset;q.v=move/dt;break;
        }
      }
      return q;
    }
  };
}
/* ---------- where the ropes go ---------- */
export const ROPE=34; // metres down a run of its own, where the rope is
/* One rope across the top of each closed trail here, and crossed poles down both its edges: {id, title, why, s, x, way, l, r, edges:[[s,x],…]}. */
export function ropesOf(run,course,why){
  const out=[];
  if(!course.open){const id=course.legs?.[0]?.id||run.split('~')[0];if(!why(id))return out;const end=course.legs?.[1]?.s||course.finish, edges=[];for(let s=ROPE+50;s<end-20&&s<1500;s+=60)for(const k of [-1,1])edges.push([s,k*(course.half(s)-1)]);
    return [{id,why:why(id),s:ROPE,x:0,way:0,l:course.half(ROPE),r:course.half(ROPE),edges}];}
  for(const t of course.trails){if(!t.id||!why(t.id))continue;let i=1, gone=0, next=70;while(i<t.p.length-2&&gone<16){gone+=Math.hypot(t.p[i][0]-t.p[i-1][0],t.p[i][1]-t.p[i-1][1]);i++;}
    const edges=[];let far=0;for(let j=i+1;j<t.p.length-1;j++){far+=Math.hypot(t.p[j][0]-t.p[j-1][0],t.p[j][1]-t.p[j-1][1]);if(far<next)continue;next+=70;const [s,x]=t.p[j], a=t.dir[j];for(const [k,w] of [[1,t.l[j]],[-1,t.r[j]]])edges.push([s-Math.sin(a)*k*w,x+Math.cos(a)*k*w]);if(edges.length>70)break;}
    out.push({id:t.id,title:t.title,why:why(t.id),s:t.p[i][0],x:t.p[i][1],way:t.dir[i],l:t.l[i],r:t.r[i],edges});}
  return out;
}
/* Are you inside a closed trail? Its id, or ''. */
export function inside(p,run,course,why){
  if(course.open){const n=course.near(p.s,p.x);return n&&n.edge<-.5&&n.t.id&&why(n.t.id)?n.t.id:'';}
  const id=course.legs?.[0]?.id||run.split('~')[0];return why(id)&&p.s>ROPE&&p.s<(course.legs?.[1]?.s||course.finish)?id:'';
}
// The landing of a jump you are in, or null. On a run of its own only: that is where the jumps are.
export const landingAt=(p,course)=>course.open||p.surface!=='snow'?null:course.features?.find(f=>f.kind==='jump'&&f.end>f.lip+4&&p.s>f.s+f.lip+1&&p.s<f.s+f.end&&Math.abs(p.x-f.x)<(f.width||4)/2+1)||null;
