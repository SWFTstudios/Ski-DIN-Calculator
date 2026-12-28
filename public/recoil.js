/* A pressed ski or board is a drawn bow. While you hold the press it is held bent, and the moment nothing is under it any more it lets go: the bent end snaps
   straight, swings past it the other way, and shivers out in half a second. The end you stood on answers, and the middle under your boots is kicked a little.
   Measured skis and boards swing 8 times a second held at the boots (one 8, another 12) and 16 lying free, and lose half of a small swing in .2 to .4 s, a big one in about .15.
   Sources in docs/snowboard-rails.md, "Letting go". With boots and a rider on it, it is at the slow end of that, which is also what a screen can show.
   Kept as the size of the bend when it let go and the seconds since, never as the swinging number itself: replays, ghosts and friends' screens get a
   few moves a second and would miss half the swings.
     whip   the bend, radians, + with the nose loaded. On skis the loaded end, on a board the free end      whipK  the press itself, -1 to 1
     whipT  seconds since it let go    whipM  1 while it is swinging, 0 when the press draws the bend       whipX  how far across a thin rail it lay
     whipFoot  the ski you stood on alone, + the left one     cling  metres until the loaded end is off the edge too */
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k;
export const RECOIL={whip:0,whipK:0,whipT:0,whipM:0,whipX:0,whipFoot:0,cling:0,clingT:0,slidOff:false,sprung:false};
export const NOSE=.6, TAIL=.46, DEEP=.24; // skis: about 35 degrees on the nose, 26 on the tail and 40 sitting right back, read off footage and photos
export const skiBend=(k,sit)=>(k>0?NOSE:TAIL+DEEP*clamp(sit||0))*Math.abs(k)**1.5;
// The board gives: flat under the loaded boot, up in one long curve to the other end. `give` is how soft it is, 1 for a normal park board.
export function deckBend(give,load,across){const soft=give||{};return load*Math.abs(load)**.4*mix(load<0?.76:.56,.66,across)*(.6*(soft.mid??1)+.4*((load>0?soft.tail:soft.nose)??1));}
const HZ=8, ANSWER=9.3, LOSS=6, LONG=.55, OVER=.22; // swings a second at the bent end and at the other one, how fast they die, metres from the boots to where the loaded end touches, and the longest it can take to slide off
export function unbend(p,dt){
  const air=p.surface==='air'&&!p.foot&&!p.down;
  if(!air){
    p.sprung=false;p.cling=p.clingT=0;
    // The snow or the steel stops it dead.
    if(p.whipM>.02){p.whipT+=dt;p.whipM*=Math.exp(-28*dt);return;}
    const k=p.foot||p.down?0:p.press, way=p.yaw-(p.rail?p.turn:0), side=Math.abs(Math.sin(way)), x=p.rail?side*clamp(1-p.rail.w/1.3):0;
    p.whipM=p.whipT=0;p.whipK=k;p.whipX=x;
    p.whip=p.board?p.rail?deckBend(p.give,k*p.decked,ease((side-.25)/.6)):0:Math.sign(k)*skiBend(k*(1-x),p.sitBack);
    p.whipFoot=!p.board&&p.rail?p.slim*p.stood*(1-p.pair)*clamp(1-(side-.15)/.6):0;
    return;
  }
  if(!p.sprung){
    p.sprung=true;p.whipT=0;p.whipM=Math.abs(p.whipK)>.12?1:0;if(!p.whipM)p.whip=p.whipK=p.whipX=p.whipFoot=0;
    // You slid off without a pop: the end behind you is still on the edge, and only goes when it has cleared it.
    p.cling=p.whipM&&p.slidOff?Math.max(0,-Math.sign(p.whipK)*Math.cos(p.yaw-p.turn))*LONG:0;p.clingT=0;
  }
  if(!p.whipM)return;
  if(p.cling>0){p.cling-=p.v*dt;p.clingT+=dt;if(p.clingT>OVER)p.cling=0;return;}
  p.whipT+=dt;if(p.whipT>1.1)p.whip=p.whipK=p.whipT=p.whipM=p.whipX=p.whipFoot=0;
}
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
/* What to draw. `bent`: how much of the bend is left at the end that was bent, 1 to -0.7. `answer`: the other end, as a share of the same bend. `kick`: the middle. */
export function swing(t){
  const w=2*Math.PI*t, e=Math.exp(-LOSS*t);
  return {bent:Math.cos(w*HZ)*e,answer:(.22*Math.cos(w*ANSWER)-.34*Math.sin(w*ANSWER))*e,kick:Math.sin(w*HZ)*e};
}
export function recoilPose(p,pose,free=1){
  if(p.whipM<.002)return;
  const m=p.whipM, k=p.whipK, end=Math.sign(k), much=Math.abs(k), {bent,answer,kick}=swing(p.whipT), size=Math.abs(p.whip);
  pose.crossRail=Math.max(pose.crossRail||0,p.whipX*m);
  if(p.board){
    // On snow only the end you stand on is drawn bent, so the free end starts from straight and is thrown.
    const arc=(size*bent-.16*much*kick)*m;
    pose.rest=pose.arc||0;pose.arc=end*Math.abs(arc);pose.arcUp=arc<0?-1:1;pose.whip={m,bend:much*bent*(bent<0?1.8:1),end};
    const flick=-.045*much*kick*m;pose.contour=[[end<0?flick:0,end>0?flick:0]];
    pose.pitch[0]+=end*.07*much*kick*m*free;
  }else{
    const one=s=>1-clamp(-s*p.whipFoot);
    pose.whip={m,end,bend:much*bent*(bent<0?1.8:1),curls:[1,-1].map(s=>size*(1+.07*s)*one(s)*bent),others:[1,-1].map(s=>size*one(s)*answer)};
    [1,-1].forEach((s,i)=>{pose.pitch[i]-=end*.13*much*one(s)*kick*m*free;});
  }
  pose.crouch+=.05*much*kick*m*free;
}
