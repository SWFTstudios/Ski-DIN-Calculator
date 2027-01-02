/* What your hands and shoulders do while you are on your feet: how skis or a board are carried and passed from one hand to the other, hands in
   pockets, a hand on the rail or wall beside you, a shoulder turned to slip past someone, going down to get under a bar, and the small things
   people do when they stand about. onfoot.js has the legs. Everything is plain numbers on the rider, so replays and friends show it too.
   docs/on-foot.md says which of it was read from footage. */
import {HABITS,habitOnFoot,fits,choose} from './habits.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const wrap=a=>a-Math.round(a/(2*pi))*2*pi, follow=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));

/* Some numbers are names: which move it is, or which grip. Nothing lies between two of them, so while the name changes these are never blended (net.js, replay.js). */
export const NAMED={hang:'hang',item:'item',gest:'gest',gestT:'gest',mood:'mood',idle:'idle',idleT:'idle',gripA:'gripB',gripB:'gripB',gripT:'gripB',...Object.fromEntries(['act','actT','actS','actX','actY','actHand','actH','actEnd','actW'].map(k=>[k,'act']))};

/* ---------- carrying ---------- */
/* Ways to hold your gear. A grip is a number: twice the way, plus 1 when it is on your left. `sh` and `at` say where the bindings are, from the
   neck end of the spine: shares of half your shoulders, then of your height. `turn` is how it lies (0,0,0 is flat, pointing ahead), `own` and
   `other` where each hand is along it, `roll` whether it is up on its edge, `with` how much it follows when your back bends. */
export const REST=3;
export const GRIPS={
  ski:[
    {name:'on your # shoulder',sh:1.2,at:[0,.08,0],turn:[.3,-.07,0],slide:-.13,own:[.012,-.064,.33],roll:1,with:.45},
    {name:'low in your # hand',sh:1,at:[.075,-.335,.02],turn:[-.07,.03,0],slide:0,own:[.004,.045,.02],roll:1,with:.12},
    {name:'upright against your chest, # side',sh:.95,at:[0,-.17,.215],turn:[-1.62,0,0],slide:0,own:[.035,.035,-.05],other:null,roll:1,with:.55},
    {name:'stood on the snow',sh:1,at:[.075,0,.1],turn:[-1.5,0,0],ground:true,own:[0,.05,.6],roll:1,with:0}],
  board:[
    {name:'under your # arm',sh:1,at:[.025,-.2,.02],turn:[-.3,0,0],slide:0,own:[.045,-.085,.01],roll:1,with:.45},
    {name:'low in your # hand',sh:1,at:[.085,-.385,.05],turn:[-.52,.08,0],slide:.05,own:[.006,.075,.0],roll:1,with:.12},
    {name:'behind your back',sh:0,at:[0,-.33,-.125],turn:[0,pi/2,0],slide:0,own:[0,-.05,.13],other:[0,-.05,-.13],roll:1,with:.5,round:1},
    {name:'stood on the snow',sh:.45,at:[0,0,.17],turn:[-1.47,0,0],ground:true,nose:true,own:[0,.012,.022],roll:0,with:0}]};
export const wayOf=g=>g>>1, sideOf=g=>g&1?1:-1; // + is your left
export const gripName=p=>GRIPS[p.board?'board':'ski'][wayOf(p.grip||0)].name.replace('#',sideOf(p.grip||0)>0?'left':'right');
export const SHIFT=1.15; // s: from one hold to the next
// Next way of holding it: each on the right, then on the left.
export function nextGrip(p){p.grip=((p.grip||0)+(wayOf(p.grip||0)===2&&p.board?2:1))%6;p.settledAt=0;return gripName(p);}
/* Where you put it down. Skis are stuck in the snow in front of you on their tails, a board is laid on its bindings so it can't slide off, and either
   leans on a wall when there is one in reach. `up` is stood up, `over` is bindings down, `lean` is how far the top tips ahead. */
export const BESIDE=.44, INFRONT=.42; // m from you to something lying down on the side you carry it, and to something stood up
export function restingPlace(p,course,face){
  const way=face+(p.base||0), c=Math.cos(way), n=Math.sin(way);let near=null, best=1.05;
  for(const w of [...(course?.village?.walls||p.walls||[]).filter(w=>w.solid),...ledges(course,p)]){
    if(Math.abs(w.s-p.s)+Math.abs(w.x-p.x)>40)continue;const q=boxed(w,p.s,p.x), a=q.s-p.s, b=q.x-p.x;if(q.d>=best||q.d<.05||(a*c+b*n)/q.d<.5)continue;best=q.d;near={q,way:Math.atan2(b,a)};}
  if(near){const {q,way:w}=near, off=Math.min(.36,q.d*.8);return {s:q.s-Math.cos(w)*off,x:q.x-Math.sin(w)*off,turn:w-(p.base||0),up:1,over:0,lean:.2,wall:1};}
  const b=BESIDE*sideOf(p.grip||0);return p.board?{s:p.s-b*n,x:p.x+b*c,turn:face,up:0,over:1,lean:0,wall:0}:{s:p.s+c*INFRONT,x:p.x+n*INFRONT,turn:face,up:1,over:0,lean:.07,wall:0};
}
const ledges=(course,p)=>course?steel(course,p.s,p.x).filter(f=>broad(f)&&course.railY(f,f.s+(f.on+f.off)/2)-p.y>.8).map(f=>{const c=f.c??1, n=f.n||0, m=(f.on+f.off)/2;return {s:f.s+m*c,x:f.x+m*n,way:Math.atan2(n,c),d:f.off-f.on,w:f.w,solid:true};}):[];
// Which hand is free: + left, - right, 0 none.
export const freeHand=p=>!p.haul?2:p.board&&wayOf(p.gripB)===2?0:-sideOf(p.gripB);
function carrying(p,dt){
  if(!p.haul){p.gripA=p.gripB=p.grip||0;p.gripT=1;p.waits=0;return;}
  p.waits=p.v<.15&&!p.fix&&!p.act?p.waits+dt:0; // waiting, nobody holds it all up: it stands on its tails beside you
  const full=!!p.boom||(p.item||0)>0||(p.gestT||0)>0; // a boombox, a cup or a wave in the other hand: no passing across, and nothing held behind your back with both
  const want=full?freeHand(p)?p.gripB:p.gripB&1:p.waits>3.2&&!(p.puff>.4)?REST*2+((p.grip||0)&1):p.grip||0;
  if(p.gripT>=1&&want!==p.gripB){p.gripA=p.gripB;p.gripB=want;p.gripT=0;}
  if(p.gripT<1)p.gripT=Math.min(1,p.gripT+dt/(p.v>1.2&&wayOf(p.gripA)===REST?.6:SHIFT));
}

/* ---------- what is near ---------- */
const steel=(course,s,x)=>course.jibsAt?course.jibsAt(s,x):course.rails||[], broad=f=>f.w>=.5&&(f.box||f.solid||f.ledge);
export const UNDER=1.2, HEAD=.09; // m: a bar higher than this you go under and not over, and the room you leave over your helmet
// How far you have to come down to pass what is over the next metre, m.
export function lowBar(p,course,way,H){
  const c=Math.cos(way), n=Math.sin(way);let low=9;
  for(const f of steel(course,p.s,p.x)){
    if(broad(f))continue;
    for(const d of [-.35,-.1,.15,.4,.65,.9]){const a=p.s+c*d-f.s, b=p.x+n*d-f.x, k=f.c??1, m=f.n||0, u=a*k+b*m, w=b*k-a*m;if(u<f.on-.1||u>f.off+.1||Math.abs(w)>f.w/2+.28)continue;
      const high=course.railY(f,f.s+clamp(u,f.on,f.off))-.05-p.y;if(high>UNDER-.05&&high<low)low=high;}
  }
  return clamp(H*1.04+HEAD-low,0,.8);
}
// The nearest side of a box on the ground: how far it is, and which way out of it.
function boxed(w,s,x){
  const c=Math.cos(w.way), n=Math.sin(w.way), a=s-w.s, b=x-w.x, u=a*c+b*n, v=b*c-a*n, U=clamp(u,-w.d/2,w.d/2), V=clamp(v,-w.w/2,w.w/2), du=u-U, dv=v-V, d=Math.hypot(du,dv);
  return {d,s:w.s+U*c-V*n,x:w.x+U*n+V*c,solid:w.solid};
}
/* Called by walk() every step, after you have moved. `near` are the people about, as {s, x}. */
export function handle(p,course,dt,way,size,H=1.75){
  carrying(p,dt);
  const c=Math.cos(way), n=Math.sin(way), still=p.v<.12&&size<.05&&!p.fix&&!p.seated&&!p.seat&&!p.prone&&!p.act&&!p.hop, talk=!!p.boom&&!p.pole||(p.hangK||0)>.01||(p.item||0)>0||(p.gest||0)>0;
  /* Getting under */
  p.duck=follow(p.duck,p.act||p.prone?0:lowBar(p,course,way,H),9,dt);if(p.duck<.002)p.duck=0;
  /* Slipping past: the shoulder nearest to a person, chair or post goes back, and you look narrower. */
  p.lookAt=(p.lookAt||0)-dt;
  if(p.lookAt<=0){
    p.lookAt=.08;let past=0, touch=null;
    const see=(s,x,r,k=1)=>{const a=s-p.s, b=x-p.x, u=a*c+b*n, w=b*c-a*n, gap=Math.abs(w)-r;if(u<-.35||u>1.1||gap>.62)return;const on=k*ease((.62-gap)/.32)*ease((1.1-u)/.5);if(on>Math.abs(past))past=(Math.sign(w)||1)*on;};
    if(p.v>.4&&!p.act){
      for(const o of p.others||[])see(o.s,o.x,.24);for(const o of p.folk||[])see(o.s,o.x,.24);
      if(course.around)for(const o of course.around(p.s,p.x,2))see(o.s,o.x,o.r,.8);
      for(const f of steel(course,p.s,p.x)){if(!broad(f)||course.railY(f,f.s+(f.on+f.off)/2)-p.y<.5)continue;const k=f.c??1, m=f.n||0, a=p.s-f.s, b=p.x-f.x, u=clamp(a*k+b*m,f.on,f.off), w=clamp(b*k-a*m,-f.w/2,f.w/2);see(f.s+u*k-w*m,f.x+u*m+w*k,.02,.8);}
      const [ws,wx]=p.bend?p.bend.in(p.s,p.x):[p.s,p.x]; // in a lodge the walls and tables are in the room's own measures (inside.js)
      for(const w of course.village?.walls||p.walls||[]){if(Math.abs(w.s-ws)+Math.abs(w.x-wx)>30)continue;const q=boxed(w,ws,wx);if(q.d<1.3)see(...p.bend?p.bend.out([q.s,q.x]):[q.s,q.x],.02,.7);}
    }
    p.toPast=p.run?past*.5:past;
    /* A hand on the rail: on the stairs, or standing beside one. */
    const free=freeHand(p);
    if(!p.act&&!(p.fly>0)&&free&&!p.run&&p.v<2.6&&!p.crawling&&!talk)for(const f of steel(course,p.s,p.x)){
      if(broad(f))continue;const k=f.c??1, m=f.n||0, a=p.s-f.s, b=p.x-f.x, u=a*k+b*m, w=b*k-a*m, along=k*c+m*n, ahead=u+.22*Math.sign(along);
      if(ahead<f.on||ahead>f.off||Math.abs(w)>.72||Math.abs(w)<.2||p.v>.2&&Math.abs(along)<.8)continue;
      const s=f.s+ahead*k, x=f.x+ahead*m, high=course.railY(f,s)-p.y;if(high<.6||high>1.2)continue;
      const side=Math.sign((x-p.x)*c-(s-p.s)*n)||1;if(free!==2&&free!==side)continue;touch={side,f};break;
    }
    p.touches=touch;
  }
  p.past=follow(p.past,p.toPast||0,7,dt);if(Math.abs(p.past)<.002)p.past=0;
  const t=p.touches, on=t?t.side:0;
  if(t){const f=t.f, k=f.c??1, m=f.n||0, u=(p.s-f.s)*k+(p.x-f.x)*m, along=k*c+m*n, q=clamp(u+(p.v>.2?.2:.06)*(Math.sign(along)||1),f.on,f.off), a=f.s+q*k-p.s, b=f.x+q*m-p.x, C=Math.cos(p.yaw+(p.base||0)), N=Math.sin(p.yaw+(p.base||0));
    p.palmX=b*C-a*N;p.palmZ=a*C+b*N;p.palmY=course.railY(f,f.s+q)+.045-p.y;if(p.palm*on<0)p.palm=0;}
  p.palm=follow(p.palm,on,6,dt);if(Math.abs(p.palm)<.003)p.palm=0;
  /* Pockets: when you say so, or by yourself after standing about for a while. They stay in for the first steps, and come out to run. */
  p.still=still?p.still+dt:0;
  const cold=p.still>1&&p.idleAt<0&&p.idlePick==='pocket', want=(p.pockets||cold)&&!p.run&&p.v<2.3&&!p.fix&&!p.act&&!p.hop&&!(p.fly>0)&&!p.crawling&&!p.seated&&!talk&&!p.guard;
  p.pocket=clamp(p.pocket+dt/.55*(want?1:-1.3),0,1);
  /* Standing about */
  const doing=p.idle?IDLES[Math.abs(p.idle)]:null, ways=doing?.habit?.when.includes('w')?'w':'s', strolling=p.v>.7&&p.v<2.5&&!p.run&&!p.fix&&!p.act&&!p.hop&&!p.seated&&!p.prone&&!p.crawling&&!(p.fly>0)&&!p.stepping&&!(p.duck>0)&&!p.touches&&Math.abs(p.past||0)<.2&&!p.pockets;
  if(p.idle){const fine=doing&&(still||strolling&&ways==='w');p.idleT+=dt/(doing?.time||1)*(fine?1:2.6);if(p.idleT>=1||p.act||p.fly>0||talk){p.slowly=!!doing?.habit?.long;p.idle=p.idleT=0;p.idleAt=(strolling?3:p.slowly?1.5:3)+4*roll(p);}}
  else if(strolling&&!talk){ // out for a walk
    if(!p.strolls){p.strolls=1;p.idleAt=3+3*roll(p);p.idlePick=null;}
    if((p.idleAt-=dt)<0){const n=pickOf(p,'w');if(n){p.idle=n;p.idleT=1e-4;}else p.idleAt=3;}
  }
  else if(!still||talk||p.iced>.2){p.idleAt=2.5+2*roll(p);p.idlePick=null;p.strolls=0;}
  else if((p.strolls&&(p.strolls=0,p.idleAt=Math.max(p.idleAt,2)),!(p.puff>.45))&&p.gripT>=1&&(p.idleAt-=dt)<0&&!p.idlePick){
    const free=freeHand(p), at=roll(p);
    if(free===2&&!p.pockets&&at<.12)p.idlePick='pocket',p.pocketFor=6+6*roll(p,1);else{const n=pickOf(p,'s');if(n){p.idle=n;p.idleT=1e-4;}else p.idleAt=3;}
  }
  if(p.idlePick==='pocket'&&p.idleAt<-(p.pocketFor||8)){p.idlePick=null;p.idleAt=3+3*roll(p);}
}
// The next small thing to do. Below zero it is the other way round: the left hand does the work. With gear in one hand, the free hand does.
function pickOf(p,when){
  const free=freeHand(p), have={board:p.board,poles:false,hands:free===2?2:free?1:0,cold:p.chilly,tired:p.puff>.15,slow:true}, list=[];
  IDLES.forEach((o,i)=>{if(!o)return;if(o.habit?fits(o.habit,when,have)&&!(p.haul&&o.habit.time>4.5):when==='s'&&(free===2||o.hands<2))list.push(i);});
  const n=choose(list,p,p.lately||=[]);if(n<0)return 0;return IDLES[n].habit&&(free===2?roll(p,1)<.5:free>0)?-n:n;
}
const roll=(p,i=0)=>{const v=Math.sin((p.sway+i*3.1)*91.7+p.s*7.13)*43758.5453;return v-Math.floor(v);}; // from where and when you are, so a run plays back the same

/* ---------- how it looks ---------- */
const track=(u,pts)=>{if(u<=pts[0][0])return pts[0][1];for(let i=1;i<pts.length;i++)if(u<pts[i][0]){const [a,v]=pts[i-1],[b,w]=pts[i];return mix(v,w,ease((u-a)/(b-a)));}return pts[pts.length-1][1];};
const held=(u,a=.2,b=.8)=>ease(u/a)*(1-ease((u-b)/(1-b)));
/* Small things to do while you wait. `hands` is how many it takes, `do` changes the pose: `to(i, [x, y, z], k)` moves a hand to a place measured
   from the shoulders' middle (x out to that hand's side, y up, z ahead, shares of your height), k is how much. */
export const IDLES=[null,
  {name:'goggles',time:2.2,hands:1,do(b,u,to,i){const k=held(u,.28,.72);to(i,[.05,.06+.004*Math.sin(u*40)*k,.1],k);b.nod+=.12*k;b.look-=(i?-1:1)*.1*k;}},
  {name:'warm',time:3.6,hands:2,do(b,u,to){const k=held(u,.2,.8), r=Math.sin(u*46)*.014;to(0,[.02,-.025+r,.135],k);to(1,[.02,-.025-r,.15],k);b.nod+=.3*k;b.lean+=.05*k;}},
  {name:'stretch',time:3.8,hands:2,do(b,u,to){const k=held(u,.32,.7);to(0,[.05,.31,.05],k);to(1,[.05,.31,.05],k);b.lean-=.16*k;b.nod-=.28*k;b.tilt+=.12*k*Math.sin(u*2*pi);b.hip[1]+=.004*k;}},
  {name:'stomp',time:2.4,hands:0,do(b,u,to,i,H){const f=b.feet[u<.5?0:1], v=(u*2)%1, up=Math.max(0,Math.sin(v*pi*2.999))*(v<.67?1:0);f.y+=.15*up*H/1.75;f.z+=.07*up;f.tip-=.1*up;b.hip[0]+=(u<.5?-1:1)*.05*Math.sin(pi*v);b.nod+=.3*Math.sin(pi*u);}},
  {name:'about',time:3.6,hands:0,do(b,u){const t=track(u,[[0,0],[.25,1],[.45,1],[.7,-.85],[.85,-.85],[1,0]]);b.twist+=.42*t;b.hips+=.12*t;b.look+=.75*t;b.nod-=.04;}},
  {name:'wrist',time:2.8,hands:1,do(b,u,to,i){const k=held(u,.22,.78);to(i,[-.03,-.1,.16],k);b.nod+=.34*k;b.look-=(i?-1:1)*.16*k;}},
  {name:'zip',time:2,hands:1,do(b,u,to,i){const k=held(u,.25,.85);to(i,[0,track(u,[[.2,-.24],[.6,-.03],[1,-.03]]),.1],k);b.nod+=.2*k*(1-u);b.nod-=.14*ease((u-.4)/.3)*k;}},
  {name:'roll',time:2.6,hands:0,do(b,u,to){const k=Math.sin(pi*u);b.tilt+=.13*Math.sin(u*2*pi)*k;b.lean-=.05*k;b.look+=.2*Math.sin(u*4*pi)*k;}},
  // And everything in habits.js, on foot and on the snow. Recordings keep the number, so both lists only ever grow at the end.
  ...HABITS.map(h=>({name:h.id,time:h.time,hands:h.hands,habit:h}))];
/* Changes a pose from onfoot.js: `b` has hip, lean, twist, tilt, look, nod, feet and hands, in metres. `shoulders(b)` gives both shoulders. */
export function handled(b,p,H,shoulders){
  const k=H/1.75, free=freeHand(p), can=i=>free===2||free===(i?-1:1), go=ease(p.v/.5), idle=(1-go)*(p.act?0:1);
  b={...b,hip:[...b.hip],feet:b.feet.map(f=>({...f})),hands:b.hands.map(h=>[...h]),hips:b.hips||0,nod:b.nod||0,look:b.look||0};
  const pull=(i,at,w)=>{if(w>0&&can(i))b.hands[i]=b.hands[i].map((v,j)=>mix(v,at[j],w));};
  // Loaded on one side you lean a little the other way, and the shoulder under the load keeps still.
  if(p.haul&&p.gripT!==undefined){const m=ease(p.gripT), load=g=>[1,.9,.45,0][wayOf(g)]*(p.board&&wayOf(g)===2?0:1)*sideOf(g), l=mix(load(p.gripA),load(p.gripB),m)*(1-.6*(p.fix?1:0));b.tilt+=.055*l;b.hip[0]+=.012*l*k;
    const hitch=Math.max(0,1-Math.abs((p.sway%19)-9)/.35)*Math.abs(l);b.hip[1]+=.018*ease(hitch)*k;b.tilt-=.05*ease(hitch)*Math.sign(l);} // now and then it gets shrugged back into place
  // With the board stood in front of you there is nothing to hold up: the weight goes onto the leg beside it, and the other knee gives.
  if(p.haul&&p.board&&p.gripT!==undefined){const m=ease(p.gripT), at=g=>wayOf(g)===REST?1:0, w=mix(at(p.gripA),at(p.gripB),m)*idle, s=sideOf(at(p.gripB)?p.gripB:p.gripA), f=b.feet[s>0?1:0];
    b.hip[0]+=s*.045*k*w;b.hip[1]-=.012*k*w;b.tilt-=s*.075*w;b.hips+=s*.1*w;b.twist-=s*.08*w;b.nod+=.06*w;f.z+=.07*k*w;f.y+=.018*k*w;f.tip+=.16*w;f.x-=s*.03*k*w;}
  // Under a bar: the knees go first, then the back, with the eyes still ahead.
  if(p.duck){const d=p.duck/.75;b.hip[1]-=.46*d*k*(1+.12*d);b.hip[2]-=.1*d*k;b.lean+=.86*d;b.nod-=.1*d;b.look*=1-.4*d;const sh=shoulders(b);[0,1].forEach(i=>pull(i,[sh[i][0]+(i?-1:1)*.06*k,sh[i][1]-.42*k*(1-.3*d),sh[i][2]+.16*k],ease(d*1.4)*.8));}
  // Slipping by: the near shoulder goes back, the arms come in, and the hips follow a little.
  if(p.past){const q=p.past, a=Math.abs(q);b.twist+=.62*q;b.hips+=.2*q;b.tilt+=.09*q;b.look-=.5*q;b.lean+=.03*a;b.hip[0]-=.05*q*k;const sh=shoulders(b);[0,1].forEach(i=>{const near=(i?-1:1)*q>0;pull(i,[sh[i][0]*.55,sh[i][1]-(near?.4:.34)*k,sh[i][2]+(near?.1:.17)*k],a*.75);});}
  // Out of breath: hands on the knees until it comes back.
  const gone=idle*ease((p.puff-.4)/.25)*(p.fix||p.seat||p.idle?0:1);
  if(gone>0&&free===2){const heave=Math.sin(p.sway*3.4)*.02;b.hip[1]-=.1*gone*k;b.hip[2]-=.13*gone*k;b.lean+=(.8+heave)*gone;b.nod+=.12*gone+heave*2*gone;b.look*=1-gone;b.twist*=1-gone;b.tilt*=1-gone;
    [0,1].forEach(i=>{const f=b.feet[i], s=i?-1:1;pull(i,[mix(f.x,b.hip[0]+s*.09*k,.5)+s*.012,mix(f.y+.09,b.hip[1],.56)+.03*k,mix(f.z,b.hip[2],.4)+.17*k],gone);});}
  const habit=IDLES[Math.abs(p.idle)]?.habit;
  if(habit)habitOnFoot(habit,b,p,p.idleT,p.idle<0?0:1,H,{pull,can,mid:b=>{const sh=shoulders(b);return sh[0].map((v,j)=>(v+sh[1][j])/2);}});
  else if(p.idle&&IDLES[p.idle]){const o=IDLES[p.idle], u=p.idleT, one=free===2?1:free>0?0:1;o.do(b,u,(i,at,w)=>{const sh=shoulders(b), mid=sh[0].map((v,j)=>(v+sh[1][j])/2), s=i?-1:1, cy=Math.cos(b.twist), sy=Math.sin(b.twist), x=at[0]*s*H, z=at[2]*H+at[1]*H*Math.sin(b.lean);pull(i,[mid[0]+x*cy+z*sy,mid[1]+at[1]*H*Math.cos(b.lean),mid[2]+z*cy-x*sy],w);},one,H);}
  // The rail beside you takes your hand, and you lean on it a little when you stand.
  if(p.palm){const i=p.palm>0?0:1, w=ease(Math.abs(p.palm))*(p.act?0:1);pull(i,[p.palmX,p.palmY,p.palmZ],w);if(can(i))b.tilt-=(i?-1:1)*.07*w*idle;}
  if(p.pocket){const w=ease(p.pocket), c=Math.cos(b.hips), n=Math.sin(b.hips);[0,1].forEach(i=>{const s=i?-1:1, x=s*.083*H, z=.048*H;pull(i,[b.hip[0]+x*c+z*n,b.hip[1]+.028*H,b.hip[2]+z*c-x*n+b.lean*.03*H],w);});b.lean+=.03*w;b.twist*=1-.35*w;}
  return b;
}
