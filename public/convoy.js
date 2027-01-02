/* Your crew around you (crowd.js has everything else about them): each keeps to one side, ahead, beside or behind, and none of them cuts across in front of you.
   Call a snowmobile and they all get one too. They ride those on their own, with the same machine and the same rules as yours (sled.js). Nothing here touches
   you or the camera. docs/story-crew.md */
import {SLED,ON,OFF,turning,drive,canPark} from './sled.js';
import {send} from './sledcall.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), wrap=a=>a-2*pi*Math.round(a/(2*pi));
/* Where each of them likes to ride: `gap` metres ahead of you and `lane` metres to your left, on skis or a board, and then on snowmobiles. */
export const PLACES=[{gap:7,lane:5,sled:{gap:12,lane:9}},{gap:-3,lane:-5,sled:{gap:-2,lane:-8}},{gap:15,lane:-6.5,sled:{gap:24,lane:-10}},{gap:-12,lane:6,sled:{gap:-14,lane:6}}];
export const KEEP=2.6, KEEP_SLED=3.8;      // metres on either side of your line that stay yours
const BEHIND=-5;                           // this far back, somebody may change sides
const on=q=>q.foot&&q.sled>0;              // you, on a snowmobile
const keep=b=>(on(b.lead.p)?KEEP_SLED:KEEP)+b.band;
// Metres to your left where they ride, counted from you, and across a trail from its middle.
export const laneOf=b=>b.wing*(Math.abs(spotFor(b).lane)+b.band)-b.sway;
export const standing=q=>q.v<1||q.done||q.foot&&!(q.sled>=1)||q.tumble>0;
export const spotFor=b=>on(b.lead.p)&&b.lead.sled||b.lead;
/* Where they are, seen from you: b.u metres ahead and b.w metres to the left of your line, along b.way, the way you have been going. You swing from side to side
   of that line in your turns: b.sway is how far to its left you are now, and b.band how wide you swing, which is all yours. b.wing is the side they keep to, 1 for the left.
   They only change it behind you. When you turn across the way somebody is going, they stay on whichever side that leaves them. */
export function seen(b,course,dt){
  const p=b.p, q=b.lead.p, now=q.base+q.turn, home=Math.sign(b.lead.lane)||1, back=q.sled>0&&q.sledV<-.4;
  if(b.way===undefined)b.way=now;else if(q.v>1&&!back&&!q.tumble&&q.surface!=='air')b.way+=wrap(now-b.way)*(1-Math.exp(-(on(q)?2:.7)*dt));
  b.sway=((b.sway||0)+(q.tumble?0:q.v*Math.sin(now-b.way)*dt))*Math.exp(-.45*dt);b.band=Math.min(course.open?6:14,Math.max((b.band||0)*Math.exp(-.22*dt),Math.abs(b.sway)));
  const a=p.s-q.s, e=p.x-q.x, C=Math.cos(b.way), N=Math.sin(b.way);b.u=a*C+e*N;b.w=e*C-a*N+b.sway;
  const edge=!course.open?course.half(q.s)-Math.abs(q.x-b.sway):b.strip&&!on(q)?b.strip.half-Math.abs(b.strip.off-b.sway):99;b.full=q.v>1&&edge<keep(b)+1.5;
  if(b.wing===undefined)b.wing=Math.abs(b.w)>1?Math.sign(b.w):home;
  // At the edge of a trail there is only room on the other side.
  if(b.u<BEHIND)b.wing=!course.open&&course.half(q.s)-home*(q.x-b.sway)<keep(b)+1.6?-home:home;else if(b.wing*b.w<-.8)b.wing=-b.wing;
}
// Out of your way: next to your line, not on it.
export const clearOf=b=>b.wing*b.w>keep(b)-.5;
/* How far ahead they want to be just now. Nobody comes past you before they are out to the side. And when your turns fill the whole trail there is no room
   beside you: then they ride well ahead or stay behind. */
export const gapOf=b=>{const gap=spotFor(b).gap, v=b.lead.p.v;return b.u<0&&(!clearOf(b)||b.full)?Math.min(gap,-8):b.full?gap>0||b.u>8?Math.max(gap,v*3.3+4):-8:gap;};
/* The nearest direction to `dir` that stays off your line. The closer they are to it, the less they may point at it, and on it they turn off it. */
export function outOfWay(b,dir){
  const q=b.lead.p;if(b.u<BEHIND+1||b.u>q.v*4+15)return dir;
  const g=b.wing*b.w-keep(b), least=g>0?-Math.atan2(g,2+b.p.v*.6):Math.min(.8,-g*.4), r=wrap(dir-b.way)*b.wing;return r<least?b.way+b.wing*least:dir;
}
/* Would they get to where your ways meet before you do, and only just? `dir` is where they point, and yours is where you point this moment, in the middle of a turn
   too. Then they turn along with you, or brake and let you go first. */
export function cuts(b,dir){
  const p=b.p, q=b.lead.p;if(q.v<2||b.u<-2||standing(q)||p.surface==='air')return false;
  const h=q.base+q.turn+clamp(q.rate||0,-1,1)*.4, v=Math.max(3,p.v), a=p.s-q.s, e=p.x-q.x, c=Math.cos(h)*q.v, n=Math.sin(h)*q.v, C=Math.cos(dir)*v, N=Math.sin(dir)*v, det=C*n-c*N;if(Math.abs(det)<.02*v*q.v)return false;
  const you=(C*e-N*a)/det, them=(c*e-n*a)/det;return them>-.1&&them<3&&you>them-.2&&you<them+2.7;
}
// A jump or a rail they may go for: one on their own side, or any while they are behind you.
export const theirs=(b,f)=>b.u<BEHIND-1||b.wing*(f.x-b.lead.p.x+b.sway)>keep(b);

/* ---------- on snowmobiles ---------- */
const near=(a,o)=>Math.hypot(a.s-o.s,a.x-o.x);
// They keep theirs while you stand next to yours, and until you click in again.
const wanted=(b,course)=>{const q=b.lead.p;return !!course.open&&(on(q)||q.sledCall||b.p.sled>0&&(q.tumble>0||q.foot&&(q.sledS||q.sledX)&&Math.hypot(q.sledS-q.s,q.sledX-q.x)<40));};
export const aboard=p=>{Object.assign(p,SLED,{sled:1,foot:true,surface:'foot',kit:null,pep:1.3,seated:false,seat:0,vy:0,rate:0,edge:0,brake:0,press:0,slash:0,crouch:0,low:false});return p;};
// Ready to ride as they turn up behind you.
export function turnUp(b,course){b.comes?.stop();b.comes=null;if(!wanted(b,course)||!on(b.lead.p))return;const v=b.p.v;aboard(b.p).sledV=v;b.plan_=0;b.stuck=b.back=0;}
// Onto the next mountain's map with you (across() in wilds.js): the same snow, speed and direction, in its numbers.
export function carryOver(b,k,course){
  const p=b.p, m=b.step_;k.move(p);if(p.sledS||p.sledX){[p.sledS,p.sledX]=k.spot(p.sledS,p.sledX);p.sledW+=k.turn;}
  if(m){[m.s,m.x]=k.spot(m.s,m.x);[m.to.s,m.to.x]=k.spot(m.to.s,m.to.x);m.way+=k.turn;m.to={...m.to,w:m.to.w+k.turn};}
  if(b.way!==undefined)b.way+=k.turn;b.comes?.stop();Object.assign(b,{comes:null,aim:null,plan_:0,onto:null,goal:null,plan:null,strip:null,yours:0,look2:0,astray:true});
  p.sledY=null;p.nextRail=p.missed=p.approach=p.takeoff=null;if(p.surface!=='air'&&!(p.sledAir>0))p.y=course.height(p.s,p.x);course.at?.(p);
}
/* One moment of it. False while they are on skis or a board and should stay there. */
export function onSled(b,course,dt,people){
  const p=b.p, q=b.lead.p, go=wanted(b,course);
  if(!(p.sled>0)){
    if(!go&&b.comes){b.comes.stop();b.comes=null;}
    if(!go||p.tumble>0||p.surface==='air'||p.rail||p.fix){b.wait_=undefined;if(go&&!p.foot){p.move=0;p.gas=-1;}return false;}
    if(!p.foot&&p.v>1){p.move=0;p.gas=-1;p.going=true;return 'stop';}
    // Not all at the same moment.
    if((b.wait_=(b.wait_??.05+.6*Math.random())-dt)>0){p.move=0;p.gas=-1;return p.foot?true:'stop';}
    /* Theirs comes to them as yours comes to you, from where you can't see it. Without a way for it, it is simply there. */
    if(b.lead.unseen&&!b.had&&!((p.sledS||p.sledX)&&near(p,{s:p.sledS,x:p.sledX})<14)){
      b.comes||=send({course,who:p,engine:{drive,fresh:SLED,turning},fits:(s,x)=>canPark(course,s,x),hidden:b.lead.unseen})||(b.had=true,null);
      if(b.comes){const m=b.comes.p, how=b.comes.step(dt,p,people.filter(o=>o!==p));Object.assign(p,{sledS:m.s,sledX:m.x,sledW:m.base+m.turn});if(how!=='comes'){b.comes=null;b.had=true;}b.wait_=0;p.move=0;p.gas=-1;return p.foot?true:'stop';}
    }
    b.had=false;b.wait_=undefined;const was={s:p.sledS,x:p.sledX,w:p.sledW}, mine=(was.s||was.x)&&near(p,was)<14, yaw=p.base+p.yaw;aboard(p);p.sled=1e-3;p.v=0;p.yaw=p.turn;
    b.step_={s:p.s,x:p.x,way:yaw,to:mine?was:{s:p.s,x:p.x,w:b.way},t:0,fresh:!mine};b.step_.takes=Math.max(ON,near(p,b.step_.to)/3);b.plan_=0;b.stuck=b.back=0;
  }
  if(p.tumble>0){b.step_=null;Object.assign(p,{sled:0,sledV:0,sledS:p.s,sledX:p.x,sledW:p.base+p.turn});return false;} // knocked off it
  if(b.step_){ // climbing on, or off
    const m=b.step_;m.t=Math.min(1,m.t+dt/(m.off?OFF:m.takes));const k=m.t*m.t*(3-2*m.t);p.s=m.s+(m.to.s-m.s)*k;p.x=m.x+(m.to.x-m.x)*k;p.turn=p.yaw=wrap(m.way+wrap(m.to.w-m.way)*k-p.base);p.y=course.height(p.s,p.x);p.v=0;p.sled=m.off?1-m.t:Math.max(1e-3,m.t);Object.assign(p,{sledS:m.off?m.s:m.to.s,sledX:m.off?m.x:m.to.x,sledW:m.to.w});
    if(m.t>=1){b.step_=null;if(m.off){Object.assign(p,{sled:0,sledP:0,sledR:0,sledLean:0,foot:false,surface:'snow',kit:null,v:0,vy:0,rate:0,heading:0});b.want=0;b.hold=true;}else Object.assign(p,{sled:1,sledS:0,sledX:0,sledW:0});}
    return true;
  }
  p.going=true;p.others=people.filter(o=>o!==p&&Math.abs(o.s-p.s)<6&&Math.abs(o.x-p.x)<6);
  if(!go){ // you are back on your skis or board: stop, and so are they
    p.move=0;p.gas=p.v>.4?-.9:0;if(p.v<.7&&!(p.sledAir>0)){const w=p.base+p.turn, side=b.w<0?-1:1;p.sledV=p.sledSlip=0;b.step_={off:true,t:0,s:p.s,x:p.x,way:w,to:{s:p.s-1.3*side*Math.sin(w),x:p.x+1.3*side*Math.cos(w),w}};}
    return true;
  }
  ride(b,course,dt,people);return true;
}
/* Riding it. They head for a place ahead of you, beside you or behind, which wanders a little, and look for a way there without trees, people or cliffs in it. */
function ride(b,course,dt,people){
  const p=b.p, q=b.lead.p, still=standing(q), v=p.sledV, way=p.base+p.turn, t=(b.clock=(b.clock??Math.random()*60)+dt), spot=b.lead.sled||b.lead;
  const gap=Math.min(gapOf(b),spot.gap+3.5*Math.sin(t*.31)), lane=laneOf(b)+b.wing*2*Math.sin(t*.43+1), far=Math.hypot(b.u,b.w), ok=clearOf(b);
  // While you stand still they come up to where they set off from, past you at the side if that is ahead of you.
  b.there=still&&far<60&&(b.there||b.u>=Math.min(gap,10)-3);
  let pace=still?!b.there?clamp(far*.3,2.5,10):0:clamp(q.v+clamp((gap-b.u)*.35,-7,9),0,36);
  if(!still&&b.u>0&&!ok)pace=Math.max(pace,q.v+2); // on your line: off it, never slower in front of you
  if((b.plan_=(b.plan_||0)-dt)<=0){b.plan_=.06;
    const on_=Math.max(still?-99:b.u,gap-6)+Math.max(11,v*1.3), C=Math.cos(b.way), N=Math.sin(b.way), to=Math.atan2(q.x+on_*N+lane*C-p.x,q.s+on_*C-lane*N-p.s), first=outOfWay(b,b.u>gap+12&&!still?b.way:to);
    const reach=12+Math.max(0,v)*1.9, mid=[p.s+Math.cos(way)*reach*.5,p.x+Math.sin(way)*reach*.5], things=course.around(...mid,reach*.75+4), y=course.height(p.s,p.x);let best=null, least=1e9;
    // It turns no faster than the snow lets it, so look along the bend it will really take.
    const bend=Math.max(.3,turning(Math.max(2,v),p.soft>.5?1:0)*.75)*2/Math.max(3,v), steps=Math.ceil(reach/2);
    for(let i=0;i<15;i++){
      const d=first+(i%2?1:-1)*Math.ceil(i/2)*.2, c=Math.cos(d), n=Math.sin(d);let free=reach;
      for(let j=1,h=way,s=p.s,x=p.x,left=wrap(d-way);j<=steps&&free===reach;j++){const by=j*2<v*.22?0:clamp(left,-bend,bend);h+=by;left-=by;s+=2*Math.cos(h);x+=2*Math.sin(h);for(const o of things)if(Math.hypot(o.s-s,o.x-x)<(o.r||.3)+.72+Math.min(.6,j*.07)){free=Math.max(0,j*2-2);break;}}
      for(const o of people)if(o!==p){const a=o.s-p.s, e=o.x-p.x, u=a*c+e*n, h=o.base+o.turn, pull=o.v*Math.cos(h-d);if(u>-1&&u<free&&Math.abs(e*c-a*n)<2.3&&(v-pull)*1.6>u-4)free=Math.max(0,u-3);}
      // How the snow lies that way: no cliffs, no walls, and no side hill that would roll it over.
      let bad=0, h0=y;for(const u of [5,11]){const h=course.height(p.s+u*c,p.x+u*n), g=(h-h0)/(u===5?5:6), side=(course.height(p.s+u*c-n,p.x+u*n+c)-course.height(p.s+u*c+n,p.x+u*n-c))/2;h0=h;bad+=Math.max(0,g-.5)*5+Math.max(0,-g-.8)*5+Math.max(0,Math.abs(side)-.55)*6;}
      const cost=Math.abs(d-first)+2.6*(1-free/reach)+(free<4?3:0)+bad+.3*Math.abs(wrap(d-way))+(b.aim?.5*Math.min(1,Math.abs(wrap(d-b.aim.d))):0)+Math.abs(wrap(outOfWay(b,d)-d))*5+(cuts(b,d)?2.5:0);
      if(cost<least){least=cost;best={d,free,bad};}
    }
    b.aim=best;b.woods=(b.woods||0)+((best.free<reach*.7?1:0)-(b.woods||0))*.12;
  }
  const off=wrap(b.aim.d-way);pace=Math.min(pace,Math.sqrt(9*Math.max(0,b.aim.free-1.5))+.8,Math.abs(off)>.7?Math.max(6,v*.8):99,b.aim.bad>1?9:99,b.woods>.25?10.5:99,cuts(b,way)?v*.5:99); // carefully where the trees stand close
  b.stuck=pace>1&&Math.abs(v)<.6&&!(p.sledAir>0)?b.stuck+dt:Math.max(0,b.stuck-dt);if(b.stuck>1.3&&!(b.back>0)){b.back=1.5;b.stuck=-1;b.turns=(b.turns||0)+1;}
  if(b.back>0){b.back-=dt;p.gas=-1;p.move=clamp(-off*1.5,-1,1);return;} // stuck: back out of it
  if(v>6)b.turns=0;b.stood=b.turns>3&&!still?b.stood+dt:0;
  p.move=clamp(off*2.3,-1,1);p.gas=pace<.3?(v>.3?-.8:0):clamp((pace-v)*.35+.12+.03*pace,-1,1);
}
