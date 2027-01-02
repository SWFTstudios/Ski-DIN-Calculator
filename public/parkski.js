/* How a park skier carries the arms and the feet round a trick, with poles in the hands and without them.
   Read off film of four professional park skiers, a picture every tenth of a second (notes in docs/park-skier.md):
   - one ski rides half a boot ahead of the other. It slides further ahead at the lip and again as the snow comes back.
   - the arms go first. They sink behind the hips before the lip, swing through as the legs push, and point the way the turn goes.
   - empty hands hang low and fly wide. Hands with poles stay closer in, lead from in front, and the tips trail behind.
   - wound right up for a big spin with empty hands you fold all the way down, and the trailing hand hangs by the boots.
   - after the landing one arm is still out. Then both come down in front of the knees in a low bow, and only after that do you stand up.
   - on steel the poles lie level beside the hips with the elbows bent. Turning off it they wrap in front, and open again to stop the turn.
   Two numbers on the rider, so replays, ghosts and friends' screens draw the same thing. None of them changes where anyone goes:
     staggered -1 to 1  how far one ski is ahead, + the left one
     armSwing  -1 to 1  -1 arms drawn back before the lip, 1 thrown through off it */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);}, follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt));
export const PARKSKI={staggered:0,armSwing:0};
export const AHEAD=.075, BOW=.3; // metres each boot goes at the most, and seconds from the landing until the hands start to come down
export function parkStance(p,dt){
  if(p.board){p.staggered=p.armSwing=0;return;}
  const air=p.surface==='air', snow=p.surface==='snow'&&!p.rail, calm=!p.foot&&!p.fix&&!p.tumble&&!p.slip&&!(p.down>0)&&!p.pipe&&!p.done&&!p.poling, lip=snow&&p.lipIn!==null&&p.lipIn!==undefined?p.lipIn:9;
  const big=air?clamp((p.airTime+p.left-.35)/.6):clamp((p.v-5)/5);
  // In a spin the ski on the outside of the turn goes first. With no turn it stays the one it was, and it never changes over on the way up to a lip.
  const way=air&&Math.abs(p.spin)>1&&p.airTime<.3?-Math.sign(p.spin):Math.sign(p.staggered)||1;
  const still=1-clamp(Math.abs(p.edge)*2.2-.3), want=!calm?0:air?(p.airTime<.28?1:p.left<.35&&p.airTime>.5?.8:.15)*big:!snow||p.v<4?0:lip<.7?1-.6*Math.abs(p.set):p.touchAge<.5?.85:.42*still;
  p.staggered=follow(p.staggered,way*want,air?7:5,dt);
  const back=calm&&lip<.5&&lip>.09, out=calm&&(lip<=.09||air&&p.popped&&!p.fromRail&&p.airTime<.3);
  p.armSwing=follow(p.armSwing,back?-big:out?big:0,back?11:out?15:5.5,dt);
}
// Where a hand is, from its shoulder in body heights: out to its own side, up, and ahead.
const HAND={
  back:{bare:{x:.16,y:-.24,z:-.17},poles:{x:.18,y:-.23,z:-.09}},
  up:{bare:{x:.2,y:-.01,z:.15},poles:{x:.15,y:-.07,z:.19}},
  lead:{bare:{x:.27,y:.1,z:-.02},poles:{x:.2,y:.01,z:.1}},
  across:{bare:{x:.13,y:-.07,z:.2},poles:{x:.11,y:-.1,z:.19}},
  bow:{bare:{x:.12,y:-.24,z:.19},poles:{x:.18,y:-.21,z:.17}},
  level:{x:.145,y:-.175,z:.11}, wrap:{x:.1,y:-.13,z:.19}, open:{x:.24,y:-.07,z:.06}
};
const KEYS=['x','y','z'];
// Puts a hand somewhere with weight `w`, on top of what was already asked of that arm.
function lay(pose,i,to,w){
  if(!(w>.002))return;const list=pose.fling||=[null,null], was=list[i], had=was?.w>.002?was.w:0, sum=1-(1-had)*(1-w), k=w/sum;
  list[i]=Object.fromEntries([...KEYS.map(n=>[n,had?mix(was[n],to[n],k):to[n]]),['w',sum]]);
}
/* Lays it over a finished pose. `free` is 1 with no hand on the gear, `sat` how deep you still sit from the landing. */
export function parkSki(p,pose,{sticks,free,sat=0,back=0}){
  const gathered=clamp(-p.armSwing), armsOut=clamp(p.armSwing), kind=sticks?'poles':'bare', big=Math.abs(p.set), n=free*(1-ease(big*1.6)), turn=clamp(p.spin*.3,-1,1), air=p.surface==='air';
  const step=p.staggered*AHEAD*(p.rail?0:1)*(1-back);pose.footZ[0]+=step;pose.footZ[1]-=step;
  if(gathered>.002){const k=gathered*n;for(const i of [0,1])lay(pose,i,HAND.back[kind],.85*k);pose.lean+=.07*k;}
  if(armsOut>.002){
    const k=armsOut*n, much=Math.abs(turn);
    [1,-1].forEach((s,i)=>{const to=HAND[s*turn>0?'lead':'across'][kind], from=HAND.up[kind];lay(pose,i,Object.fromEntries(KEYS.map(q=>[q,mix(from[q],to[q],much)])),.9*k);});
  }
  // Wound right up with empty hands: folded over the knees, the trailing hand low by the boots.
  if(!sticks&&big>.5&&gathered>.002){
    const k=ease((big-.5)/.5)*ease(gathered)*free;pose.crouch+=.42*k;pose.lean+=.1*k;
    [1,-1].forEach((s,i)=>{if(s===Math.sign(p.set))return;lay(pose,i,{x:.2,y:-.3,z:.02},.85*k);if(pose.wind)pose.wind.low=i?[0,.8*k]:[.8*k,0];}); // the other arm stays wound across the chest
  }
  // Down again: the arm that found the balance comes in, and the whole body bows before it stands up.
  if(!air&&!p.rail&&sat>.01&&p.touchAge<2){
    const k=ease((p.touchAge-BOW)/.3)*Math.min(1,sat*2.6)*free;
    for(const i of [0,1]){lay(pose,i,HAND.bow[kind],.9*k);}
    pose.lean+=(sticks?.05:.1)*k;
  }
}
/* On steel, with poles. `hop` is how far into a hop or a turn off the end, `k` how much of it is over. */
export function polesOnSteel(p,pose,free){
  if(!pose.hands)return;
  const hop=clamp(p.swung)*free, slide=clamp(p.planted)*free*(1-hop), open=ease((p.turnK-.5)/.35), turn=Object.fromEntries(KEYS.map(n=>[n,mix(HAND.wrap[n],HAND.open[n],open)]));
  const calm=1-clamp(Math.abs(p.tip)*1.8-.25); // losing the balance, the arms go wherever they have to
  pose.hands=pose.hands.map(h=>{if(!h)return h;const o={...h};for(const n of KEYS){o[n]=mix(o[n],HAND.level[n]+(n==='y'?.35*(h.y+.06):0),.75*slide*calm);o[n]=mix(o[n],turn[n],.7*hop);}return o;});
}
