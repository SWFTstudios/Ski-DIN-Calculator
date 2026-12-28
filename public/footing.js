/* Two feet, two legs. Each ski, or each end of a board, meets the ground by itself: snow, a step, the edge of a jump, the top of a ledge.
   Come down with one of them higher than the other and that leg folds while the other stays long, the ski under it chatters, and the push from below
   comes up on one side only, so it tips you over towards the low side. Your legs catch a small tip by themselves. A big one is yours to save with the
   stick, the same way as on a rail: push back against it. Past the point of no return you go over, and moves.js has you from there.
   Nothing in here steers. Only plain numbers live on the rider, so replays, ghosts and friends' screens draw the same legs.
     legA legB    metres the ground under the left and right ski (front and back foot on a board: +z and -z) is above the middle of you
     rattle       how hard a ski is chattering, 0 to 1, and rattleOn which one: 1 left, -1 right
     teeter       -1 to 1, how far over you are, + to your left. Past 1 is a fall
     half         which side of a ledge is hanging off: 1 left, -1 right, 0 none                                                          */
import { hard, grade } from './help.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
export const FEET={legA:0,legB:0,rattle:0,rattleOn:1,teeter:0,teeterV:0,half:0};
export const FOLD=.42;                 // m one knee can come up on its own, or reach down
const APART=.14, STANCE=.25;           // m from the middle to a ski, and to a foot on a board
const LEVEL=.09;                       // m of difference ankles and a tilt of the hips take without noticing
const KICK=[.6,.75,1,1.25,1.4];   // how much of a one-sided landing goes into tipping you
const HANG=[.6,.9,1.5,2.1,2.5];                      // how fast you tip over the edge you hang off. All three: full help, Beginner, Medium, Expert, no help (help.js)
const OWN=[.95,.85,.7,.58,.5];    // how far over your legs still bring you back by themselves
const SPRING=10, GROW=9, CALM=2.4, PUSH=13, HARDEST=3.3;                 // pull back upright, fall away past OWN, what dies away, what the stick is worth, and the hardest a landing can throw you. Per second
export const WIDE=.36;                 // a top narrower than this is a rail, and has its own balance (steel.js)
// Where a foot is from the middle of you, metres downhill and to the left. 0 is the left ski or the front end of a board.
export function footAt(p,i){
  const sign=i?-1:1, along=p.board?sign*STANCE:sign*.12*(p.stagger||0), across=p.board?0:sign*(APART+.05*Math.abs(p.splay||0)), c=Math.cos(p.yaw), n=Math.sin(p.yaw), u=along*c-across*n, w=along*n+across*c, b=p.base||0;
  return {u,s:u*Math.cos(b)-w*Math.sin(b),x:u*Math.sin(b)+w*Math.cos(b)};
}
const snowUnder=(p,course,i)=>{const o=footAt(p,i);return course.height(p.s+o.s,p.x+o.x)-p.y+o.u*Math.tan(p.lie||0);};
// Which way it tips you when foot 0 is higher: away from it. Along the board it rocks you too, and what is left goes to whichever side that end points.
const away=p=>p.board?-Math.sign(Math.sin(p.yaw)||.3):-Math.sign(Math.cos(p.yaw)||1);
/* Every step in the air just before the snow, and on it. In the air a foot that touches early folds its leg, holds you up a little and starts the tip. */
export function feel(p,course,dt){
  if(p.foot||p.tumble||p.pipe||p.wall||p.onWall||p.fix||p.rail&&!p.half||p.surface==='air'&&(p.left>.35||p.float||p.slip)){ease(p,dt,0,0);return calm(p,dt);}
  if(p.rail)return calm(p,dt); // hung off a ledge: hanging() moves the legs
  const at=[0,1].map(i=>snowUnder(p,course,i));
  if(p.surface==='air'){
    const pen=at.map(h=>clamp(h,0,FOLD)), d=pen[0]-pen[1];
    p.legA=Math.max(pen[0],follow(p.legA,pen[0],14,dt));p.legB=Math.max(pen[1],follow(p.legB,pen[1],14,dt));
    if(p.vy<0&&pen[0]+pen[1]>0){p.vy=Math.min(0,p.vy+Math.max(...pen)*55*dt);if(Math.abs(d)>.05){p.teeterV+=away(p)*d*16*grade(KICK,hard(p,'air'))*dt;shake(p,Math.abs(d)*2,d>0?1:-1);}}
    return calm(p,dt);
  }
  ease(p,dt,clamp(at[0],-FOLD,FOLD),clamp(at[1],-FOLD,FOLD));
  calm(p,dt);
}
function ease(p,dt,a,b){p.legA=follow(p.legA,a,a>p.legA?42:15,dt);p.legB=follow(p.legB,b,b>p.legB?42:15,dt);if(Math.abs(p.legA)<1e-4)p.legA=0;if(Math.abs(p.legB)<1e-4)p.legB=0;} // a knee is knocked up fast and lets itself down slowly
export function shake(p,much,on){much=clamp(much);if(much>p.rattle){p.rattle=much;p.rattleOn=on;}}
function calm(p,dt){
  p.rattle=p.rattle<.01?0:p.rattle*Math.exp(-(p.half?1.2:3.2)*dt);
  if(!p.teeter&&!p.teeterV)return;
  if(p.foot||p.tumble||p.rail){p.teeter=p.teeterV=0;return;}
  const own=grade(OWN,hard(p,'air')), out=Math.abs(p.teeter), side=Math.sign(p.teeter), air=p.surface==='air';
  const pull=air?0:out<own?-SPRING*p.teeter:side*GROW*(out-own)-SPRING*side*Math.max(0,own-out);
  const stick=air?0:clamp((p.move||0)*-side,-1,1)*Math.min(1,out*3); // pushing back helps, pushing the way you are going over makes it worse
  p.teeterV+=(pull-CALM*p.teeterV-side*PUSH*stick*(stick<0?.35:1))*dt;p.teeter+=p.teeterV*dt;
  p.caught=Math.max(p.caught||0,Math.abs(p.teeter));
  if(out<.004&&Math.abs(p.teeterV)<.02)p.teeter=p.teeterV=0;
}
/* Touching down on snow at `hit` metres a second. Returns how far apart the two feet landed, 0 to 1, after what ankles and hips take up. */
export function meet(p,course,hit){
  const a=snowUnder(p,course,0), b=snowUnder(p,course,1), d=a-b, uneven=clamp((Math.abs(d)-LEVEL)/.28);
  if(!uneven)return 0;
  p.teeterV=clamp(p.teeterV+away(p)*Math.sign(d)*hit*uneven*grade(KICK,hard(p,'air'))*.6,-HARDEST,HARDEST);p.caught=0;
  shake(p,.25+.75*uneven*clamp(hit/5,.3,1),d>0?1:-1);
  return uneven;
}
// You were nearly over and you are back up: true once.
export function rescued(p){if((p.caught||0)>.72&&Math.abs(p.teeter)<.35&&p.surface==='snow'&&!p.tumble){p.caught=0;return true;}return false;}
export const lost=p=>Math.abs(p.teeter)>1&&p.surface==='snow'&&!p.foot&&!p.tumble;
/* How much of you is on a ledge `w` wide when your middle is `x` metres left of its middle and you point `yaw` off its line:
   feet [on, on] and the side that hangs off, 0 when both have something under them. */
export function halves(p,w,x,yaw){
  const edge=w/2, reach=p.board?STANCE*Math.abs(Math.sin(yaw)):APART*Math.abs(Math.cos(yaw)), s=p.board?Math.sin(yaw):Math.cos(yaw), thick=p.board?.125*Math.abs(Math.cos(yaw)):.044;
  const at=[x+reach*Math.sign(s||1),x-reach*Math.sign(s||1)], on=at.map(v=>clamp((edge+thick-Math.abs(v))/(2*thick||1))>.45);
  return {on,side:on[0]&&on[1]?0:Math.sign(x)||1};
}
/* One step along a ledge with one foot hanging off it. The stick decides: towards the ledge you pull the other foot up onto it, away from it you step down.
   Leave it alone and you stay where you are, one leg folded and one long, for as long as your balance lasts. `drop` is how far below the top the snow is.
   Gives back where your middle goes, and 'up' or 'down' when it is over. */
export function hanging(p,w,x,yaw,drop,dt){
  const h=p.half, by=p.move*h, reach=drop<FOLD+.04, i=halves(p,w,x,yaw).on[0]?1:0; // i: the foot with nothing under it
  const go=Math.abs(by)>.25&&!p.combo?p.move*.95:0, to=x+go*dt, low=-(reach?drop:.2);
  ease(p,dt,i===0?low:0,i===1?low:0);
  shake(p,(reach?.42:.3)*clamp(p.v/7,.2,1),i?1:-1); // the ski that is on rides right on the edge
  // With a foot on the snow you are nearly standing. With nothing there, the weight of that leg pulls you over.
  p.tipV+=dt*(reach?-5*p.tip+h*.5:h*grade(HANG,hard(p,'balance')));
  p.v=Math.max(0,p.v-(reach?.9:.4)*dt);
  const on=halves(p,w,to,yaw);
  return {x:to,end:!on.side?'up':!on.on[0]&&!on.on[1]||Math.abs(to)>w/2+.2?'down':''};
}
// Over the finished pose: the folded leg, the long one, and the arms and hips that hold the balance.
export function footed(p,pose,board,rail){
  const a=p.legA, b=p.legB, give=rail?0:.07, over=v=>v-clamp(v,-give,give), A=over(a), B=over(b), high=Math.max(0,a,b), gap=Math.abs(A-B), t=p.teeter;
  if(gap>1e-4||A||B){
    if(board){pose.pitch[0]-=clamp(Math.atan((A-B)/(2*STANCE)),-.62,.62);pose.heave=(pose.heave||0)+(A+B)/2;}
    else if(pose.lift){pose.lift[0]+=A;pose.lift[1]+=B;pose.footZ[0]+=.12*(A-B);pose.footZ[1]-=.12*(A-B);pose.hipX+=.1*(A-B);pose.wide+=.8*gap;}
    pose.crouch+=.9*Math.min(gap,FOLD);pose.arms+=.7*Math.min(gap,FOLD);pose.lean+=.35*high;
  }
  if(t){const k=Math.min(1,Math.abs(t));const way=Math.cos(p.yaw-p.turn)>=0?1:-1;if(board)pose.tilt+=.62*t*(p.goofy?-1:1)*Math.sin(p.yaw-p.turn);else{pose.tilt-=.5*t*way;pose.hipX+=.06*t*way;}pose.arms+=.75*k;pose.crouch+=.2*k;
    if(!board&&pose.lift)pose.lift[t>0?1:0]+=.2*Math.max(0,k-.35);} // far over, the light ski leaves the snow
}
