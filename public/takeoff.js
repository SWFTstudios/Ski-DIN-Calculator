/* Getting ready to spin off a jump, and letting it go. Read off film of real riders, frame by frame (five clips):
   on skis the feet go apart into an A with both inside edges dug in, and the arms and chest turn away from the spin while the hips stay straight.
   On a board you leave from an edge: a turn to your chest side goes off the toes, a turn to your back side off the heels, and the edge holds right to the lip.
   The body starts to unwind about a tenth of a second before the lip, so the chest passes square just as the snow ends, and the arms open wide.
   A takeoff you arrive at already carving keeps its lean, with the feet closer together.
   Everything is kept in a few plain numbers on the rider, so replays, ghosts and friends' screens draw the same thing:
     set    -1 to 1   how much spin is being set up, + to the left
     unwound -1 to 1  -1 fully wound away from the spin, 0 square, 1 thrown open into it
     brace   0 to 1   feet apart, on their inside edges
     arc     0 to 1   arriving on a carve                                                                                                     */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
export const FRESH={set:0,unwound:0,brace:0,arc:0};
export const EARLY=1.1, HELD=.95; // seconds before the lip: when the feet start to go apart, and from when a wind-up rides straight
const ready=p=>p.surface==='snow'&&!p.pipe&&!p.foot&&!p.fix&&!p.done&&!p.rail&&p.v>4&&p.lipIn!==null&&p.lipIn!==undefined;
/* With pop held on the way up a jump, a stick pushed all the way over winds you up. It no longer turns the skis too, or the harder you wound up the
   further you would slide off the side of the ramp. Arrive already carving and it stays a carve. */
export const winding=p=>!!p.own&&(p.low||!!p.windup)&&!p.combo&&!p.way&&ready(p)&&p.lipIn<HELD&&Math.abs(p.move)>.72&&p.arc<.5;
export function prepare(p,dt){
  if(p.surface==='air'){
    // Off the lip: arms fly open into the turn, then everything comes back in. The feet stay apart for a moment longer.
    const t=p.airTime, going=Math.abs(p.set)>.05&&p.spin*p.set>0;
    p.unwound=follow(p.unwound,going&&t<.32?1:0,going&&t<.32?16:7,dt);
    p.set=follow(p.set,0,!going||p.slip?12:t<.22?.6:6,dt);p.brace=follow(p.brace,0,t<.1?1.5:6,dt);p.arc=follow(p.arc,0,6,dt);
    return;
  }
  const on=ready(p)&&p.lipIn<EARLY, push=Math.abs(p.move), loaded=p.low||!!p.windup;
  let way=0;
  if(on&&!p.combo&&!p.way){
    if(push>.3&&(loaded||push>.72&&p.lipIn<.5))way=Math.sign(p.move);
    else if(p.lipIn<.35&&Math.abs(p.set)>.2)way=Math.sign(p.set); // let go of the stick at the last moment and you still unwind
  }
  // The 3D rider of a trick tip (trickmoves.js) winds up the way a coach shows it, without the stick. `taught` is which way the spin goes and how hard it is thrown.
  const shown=on&&p.taught&&(p.lipIn<.5+.4*Math.abs(p.taught)||p.windup)?p.taught:0;if(shown)way=Math.sign(shown);
  // A turn that is already going, the same way as the spin.
  const carved=on&&Math.abs(p.edge)>.45&&(!way||p.edge*way>0);
  if(!on)p.arc=follow(p.arc,0,8,dt);else if(!winding(p)||p.arc>.5)p.arc=follow(p.arc,carved?1:0,carved?9:4,dt);
  // Faster means a bigger jump and a bigger spin, so more of everything. A small push of the stick is a small spin.
  const much=shown?Math.abs(shown):way?(.45+.55*clamp((push>.3?push-.3:.7)/.45,0,1))*mix(.55,1,clamp((p.v-7)/7,0,1)):0;
  p.set=follow(p.set,way*much,way?15:7,dt);
  p.unwound=follow(p.unwound,way?p.windup?.75:-1:0,way?p.windup?17:13:7,dt);
  p.brace=follow(p.brace,on&&loaded?mix(.28,.95,Math.abs(p.set))*(1-.55*p.arc):0,loaded?9:7,dt);
}
/* How fast the legs straighten, `t` seconds into the push. They gather speed and finish just past the lip. Starting at full speed threw the body
   a third of a metre up in one frame. */
export const legs=t=>20*clamp(t/.14,.08,1);
// How far the shoulders are turned against the hips by it, + to the left.
export const twistOf=p=>p.set*p.unwound*(p.unwound<0?.95:.45);
// The edge a board is tipped onto when nothing else tips it, as a share of a full lean, + the way a left turn leans.
export const edgeOf=p=>p.board?p.set*.3*(1-Math.min(1,Math.abs(p.edge)*1.3)):0;
// Up a ramp the snow pushes back harder than on the hill, so a carve there is ridden with less lean than the same turn on the flat. Film shows 15 to 25 degrees.
export const taller=p=>1-.48*p.arc;
export const WIDE=4; // how much further apart the boots go, in pose.wide
/* Lays it over a finished pose. `wide` is the stance as it was before the style of the rider was put over it, and `toe` is + on the toe edge. */
export function windUp(p,pose,board,wide,toe,free){
  const k=Math.abs(p.set)*free, wound=k*clamp(-p.unwound*1.2,0,1), open=k*clamp(p.unwound,0,1), snow=p.surface==='snow';
  if(!board&&p.brace>.002){
    pose.wide=mix(pose.wide,wide,Math.min(1,p.brace*1.6));
    pose.dig=.34*p.brace*(1-p.arc)*(snow?1:.5);
    pose.footZ[0]-=.09*open*Math.sign(p.set);pose.footZ[1]+=.09*open*Math.sign(p.set); // they scissor as the turn starts at the top
  }
  if(k<.002)return;
  // Chest up over soft knees. Nobody winds up folded in half.
  pose.crouch=mix(pose.crouch,Math.min(pose.crouch,board?.88:.58),wound);
  pose.lean-=(board?toe>0?-.2:.08:.16)*wound; // over the toes the chest comes down with the knees
  pose.wind={w:ease(k*1.5),way:Math.sign(p.set),open:(clamp(p.unwound,-1,1)+1)/2,toe:board?clamp(toe*3,-1,1):0};
  pose.throw=(pose.throw||0)*(1-k);pose.swing*=1-k;pose.hang*=1-k;pose.ready=(pose.ready||0)*(1-k);pose.loose=(pose.loose||0)*(1-k);pose.glide=(pose.glide||0)*(1-k);
  if(board)pose.deck=(snow?1:Math.exp(-p.airTime*5))*k*.3*clamp(toe*4,-1,1);
}
/* Where a hand goes, in shares of [shoulder width, body height] out, [torso] up and [body height] ahead. `lead` is true for the arm on the side you spin to. */
export function handOf(wind,lead,board){
  const toes=Math.max(0,wind.toe), t=ease(wind.open);
  // Wound: the leading hand reaches across in front, the other goes out and behind. On the toes both are held close in front of the chest.
  const a=lead?[.25,.0,.62,.24]:[1,mix(.2,.04,toes),mix(.74,.66,toes),mix(-.1,.2,toes)];
  // Thrown: the leading arm is up and open, the other follows across. On a board both open wide.
  const b=lead?[1,.2,1.08,-.05]:board?[1,.2,.8,.03]:[.7,.05,.72,.23];
  // On the way it swings low and wide round the front, clear of the face, which is also clear of your eyes in first person.
  const by=4*t*(1-t), round=[.2,.08,-.24,.06];
  return a.map((v,i)=>mix(v,b[i],t)+by*round[i]);
}
