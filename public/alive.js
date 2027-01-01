/* The last touch on a rider on the snow or on steel: nobody holds a shape, they keep finding their balance.
   Read off night park footage with a body tracker, against the same rides in the game: real upper arms stand 50 to 80 degrees off the body, never the same on both
   sides, and move about twice as far as ours did. The body bends at the hips in a turn, it doesn't tip over like a plank.
   Everything runs on the ride's own clock (`p.sway`), so a replay moves just as the run did. Nothing here changes a line, a speed or a camera. */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
// Slow drift, from clocks that never line up. `k` picks one of many, about -1 to 1.
export const drift=(t,k)=>(Math.sin(t*.43+k*2.4)+.7*Math.sin(t*.71+k*5.1)+.4*Math.sin(t*1.37+k*1.7))/1.7;
// Now and then something has to be caught: a quick swing out and back, then quiet again.
export const catches=(t,k)=>{const g=Math.max(0,Math.sin(t*.29+k*3.3));return g**5*Math.sin(t*1.9+k);};
/* `roll` is how far over the rider is, + to the left. `carve` is how much of this is a turn, `ride` how much is plain riding, `free` 1 with no hand busy,
   `toes` and `heels` which edge a board is on, `side` which way it faces, `poles` whether the hands carry any, `full` a hand carries a camera or the boombox and keeps still for it, `seed` makes two riders differ.
   `kept` and `dt` ease it in and out, so nothing jumps at a lip or when a hand is wanted elsewhere. */
export function alive(p,pose,{board,rail,air,side,roll,carve,ride,free,toes,heels,poles,back,seed,full},kept,dt){
  const quiet=p.foot||p.tumble||p.down>0, ease=1-Math.exp(-7*dt), snap=kept.w===undefined;
  const to=(k,v)=>{kept[k]=snap?v:mix(kept[k],v,ease);};
  const on=quiet||air||!rail?0:free*(1-clamp(p.stall||0))*(p.cross?0:1), off=quiet||air||rail?0:ride*free;
  const k=full?.3:1;to('on',on*k);to('off',off*k);to('heels',off?heels*k:0);to('toes',off?toes*k:0);if(quiet){kept.w=0;return;}
  const t=p.sway+seed*7, n=k=>drift(t,k), deep=Math.abs(roll)*carve, fast=clamp((p.v-3)/8), c=catches(t,1)*fast, R=kept.on, W=kept.off*fast*(1-back), H=kept.heels, T=kept.toes;
  // The chest is never still over the legs, and the legs work over ground that is never flat.
  pose.lean+=R*(.05*n(3)+.08)+W*((board?.045:.015)*n(3)+(board?.05:.01)*c-(board?0:.008));pose.tilt+=R*.05*n(4)+W*(board?1:.5)*(.035*n(4)-.05*c);pose.twist+=R*.07*n(5)+W*(.06*n(5)+.05*c);pose.crouch=Math.max(0,pose.crouch+R*(board?.13:.07)+R*.04*n(6)+W*(board?.05*n(6)+.03:.02*n(6)));
  let live=null, w=0;
  if(rail&&!air){
    if(board){w=.8*on;live=[1,-1].map((s,i)=>[.235+.03*n(i+7),-.075+s*(.05*n(2)+.1*clamp(p.tip*1.4,-1,1))+.035*n(i+9),.05-s*.03*side+.04*n(i+11)]);}
    else if(pose.hands)pose.hands=pose.hands.map((h,i)=>h&&({...h,x:h.x+.025*n(i+7)*R,y:h.y+.04*n(i+9)*R,z:h.z+.035*n(i+11)*R}));
  }else if(board){
    // On the heels you sit into it, knees bent and chest folded forward over the board. On the toes the knees bend deep, the hips press in and the back arches up out of it.
    pose.crouch+=.2*H+.3*T;pose.lean+=.5*H-.24*T;pose.drive=(pose.drive||0)*(1-.35*T);
    if(!air){w=off*(.55+.45*Math.min(1,deep*1.6));
      live=[1,-1].map((s,i)=>{const first=s===side; // the leading arm points down the hill, the other one trails and does most of the balancing
        return [(first?.185:.205)+.03*n(i+7)+.03*deep,(first?-.17:-.14)+.045*n(i+9)+(first?.05*heels-.02*toes:.09*heels+.07*toes)-s*side*.09*c,(first?.07:0)+.045*n(i+11)+(first?.03*heels:.05*heels-.05*toes)+.05*c];});}
  }else if(!air){
    const inside=s=>s*Math.sign(roll)*deep; // + for the hand on the inside of the turn
    pose.hipX+=.02*roll*kept.off*(1-2*back);w=off*(1-back)*(poles?.6*Math.min(1,deep*1.6):.22+.63*Math.min(1,deep*1.6));
    live=[1,-1].map((s,i)=>[(poles?.175:.17)+.042*n(i+7)+.035*deep-.01*inside(s),-.165+.015*Math.min(1,deep*1.5)-(poles?0:.045)+.062*n(i+9)+.045*inside(s)-s*.06*c,(poles?.11:.08)+.08*Math.min(1,deep*1.5)+.055*n(i+11)+.01*inside(s)+.03*c]);
  }
  if(full)w=0;
  kept.w=snap?w:mix(kept.w,w,ease);
  if(live)kept.live=kept.live&&!snap&&kept.w>.01?kept.live.map((h,i)=>h.map((v,k)=>mix(v,live[i][k],ease))):live;
  if(kept.live&&kept.w>.002)pose.live=kept.live.map(([x,y,z])=>({x,y,z,w:kept.w}));
}
