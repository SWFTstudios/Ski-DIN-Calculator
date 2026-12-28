/* How a skier's feet, legs and arms work on a rail or box, taken from footage of real riders (frames read by eye).
   Sliding sideways the feet stand wide along the steel, the skis are neither square nor parallel, and the front ski does the work: heel down and tip
   up pushes you one way, tip down the other, with the front leg long and the back knee bent. In a hop round the feet come together under long legs,
   the skis barely clear the steel, and one foot leaves and lands before the other. Straight along a box or a tube the boots all but touch and both skis lie flat on top. A thin rail only has
   room for one ski, so the other hangs in the air beside it and tips on its own. Balance it perfectly and both skis are on: pressed together at 45
   degrees, soles turned in like a monkey's feet on a branch, a roof over the rail with the right foot a little on top.
   To step across to the rail beside it, the foot on that side has to be free, so the other one hops onto the steel first.
   Everything here reads plain numbers on `p`, so replays, friends and the coach see the same thing. Left foot first, + x is the rider's left. */
import { hard } from './help.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=x=>{x=clamp(x);return x*x*(3-2*x);};
const follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt));
const TOGETHER=.065;
const HANG=.21, ROOF=.039;
export const STAND=.17; // metres from the middle of the body to each ski: boots touching, and standing wide
export const HOP=.41, OFF=.49; // seconds a hop round and a spin off the end take
// How far each ski is from the middle when you stand `cos` straight along the steel. Straight along it both skis fit on top.
export const skiGap=yaw=>TOGETHER+(STAND-TOGETHER)*Math.abs(Math.sin(yaw));

/* The clocks behind the movements. `planted`: the feet are on the steel. `turnK`: how far through a hop you are. `swung`: 1 in the middle of it. `turnDir`: ±1 hopping round, ±2 spinning
   off, + to the left. `footfall`: 1 as the first foot lands, gone when both are down. `unweigh`: sitting back, ready to hop. `coil`: arms wound up.
   `rock`: + as the front heel pushes toward the rider's left, - toward the right. `slim`: 1 on steel too thin for two skis. `stood`: the ski you stand on there, + the left one.
   `bridged`: lying across two rails at once.
   `refoot`: that foot coming up and over onto the steel, the same way round. `pair`: both skis on it, like a roof. */
const EVEN=.15, UNEVEN=.27, SETTLE=.4; // how level you have to be for both skis, how far off loses it, and for how many seconds first
export function steelFeet(p,dt){
  p.bridged=follow(p.bridged,p.twin&&p.rail?1:0,p.rail?11:7,dt);
  if(p.board){deckFeet(p,dt);return;}
  const f=!p.rail&&p.surface==='air'&&!p.slip?p.railFlight:null, dir=f?f.dir||(Math.abs(p.spin)>1.5?Math.sign(p.spin):0):0;
  if(f&&dir){p.turnDir=dir*(f.exit?2:1);p.turnK=clamp(p.airTime/(f.exit?OFF:HOP),0,1);}
  else if(p.surface==='air'&&p.turnDir&&!p.rail)p.turnK=Math.min(1,p.turnK+dt/OFF);
  p.swung=follow(p.swung,p.surface==='air'&&p.turnDir?Math.sin(pi*p.turnK):0,45,dt);if(p.surface!=='air'&&p.swung<.01)p.turnK=p.turnDir=0;
  // Dropping onto it sideways you meet it on the heels: the tips flick up, the arms fly up, and it all comes down in half a second. The longer the flight, the more.
  if(p.surface==='air')p.flewOn=p.airTime;
  if(p.rail&&!p.wasOn){p.footfall=1;p.heelK=p.railFlight||p.cross||p.twin?0:(p.rail.tube?1:.45)*clamp((p.flewOn-.18)/.3)*clamp((p.v-3)/3)*Math.abs(Math.sin(p.yaw-p.turn));}p.wasOn=!!p.rail;
  p.heelK=p.rail?Math.max(0,p.heelK-dt/.65):0;p.heeled=follow(p.heeled,ease(p.heelK*1.3),p.rail?26:9,dt);
  // The feet open for the steel just before they reach it.
  const near=!p.rail&&p.surface==='air'&&p.approach&&!p.slip?.7*clamp((.2-p.left)/.12):0, back=f&&!f.exit&&dir?.8*clamp((p.turnK-.72)/.28):0;
  const on=p.rail?1:Math.max(near,back);
  p.planted=follow(p.planted,on,p.rail?18:p.cross?9:16,dt);
  p.footfall=p.rail?Math.max(0,p.footfall-dt/.14):0;
  // Holding a push doesn't mean holding a pose: the front ski keeps working, one push answered by a smaller one.
  p.shoved=follow(p.shoved,p.rail?p.pedal:0,3.5,dt);
  p.rock=follow(p.rock,p.rail?clamp(p.pedal-.65*p.shoved+.5*Math.min(.8,Math.abs(p.shoved))*Math.sin(p.wob*8)-.3*p.tipV+.12*Math.sin(p.wob*3.1),-1,1):0,30,dt);
  const along=Math.cos(p.yaw-(p.rail?p.turn:f?.way??p.turn)), face=along<0?-1:1, over=p.cross&&p.surface==='air'&&p.crossK<=1?1:0;
  if(p.rail){
    const thin=p.rail.w<.25, sure=clamp(p.knack?.rails??1,.4,1), out=Math.abs(p.tip); // in the story, balance is a skill you still have to earn
    if(!p.slim&&!p.cross)p.stood=(Math.sign(p.tip)||1)*face;
    p.evenT=!thin||Math.abs(along)<.9||p.press||out>(p.evenT>SETTLE?UNEVEN:EVEN)*sure||Math.abs(p.tipV)>1.1?0:p.evenT+dt;
    const going=p.sideTime>(p.low?0:.06)?p.sideWay:0, both=p.evenT>SETTLE||going&&p.pair>.5&&out<.6&&thin; // pushing off from both, you stay on both until you go
    p.slim=follow(p.slim,thin?1:0,20,dt);p.pair=follow(p.pair,both?1:0,both?9:14,dt);
    // The foot on the side you are going has to be free, so the other one takes over. Otherwise it is the side you lean to.
    p.standOn=(going&&p.low&&p.pair<.5?-going:out>.22?Math.sign(p.tip):0)*face||p.standOn||Math.sign(p.stood)||1;
    step(p,p.standOn,going&&p.low?17:9,dt);
  }else if(over){
    // Not across yet when you let go? Then that last step is the push. The leading foot is the one that lands.
    p.standOn=p.crossK<.45?-p.cross*face:p.cross*face;if(p.crossK<.45)step(p,p.standOn,24,dt);else{p.stood=p.standOn;p.refoot=follow(p.refoot,0,20,dt);p.pair=follow(p.pair,0,10,dt);p.evenT=0;}
  }else{p.refoot=follow(p.refoot,0,14,dt);p.pair=follow(p.pair,0,10,dt);p.evenT=p.standOn=0;}
  const ready=p.rail&&p.low?1:0;p.unweigh=follow(p.unweigh,ready,ready?11:16,dt);
  const wind=ready&&Math.abs(p.move)>.3?p.move*(p.swap?1:.6):0;p.coil=follow(p.coil,wind,wind?13:6,dt);
}
// From one foot to the other: at an even pace, and the foot that is coming is lifted over.
function step(p,to,rate,dt){const d=to-p.stood, far=Math.abs(d);p.stood+=Math.sign(d)*Math.min(far,rate*dt);p.refoot=follow(p.refoot,far>.02?to*Math.sin(pi*clamp(far/2)):0,45,dt);}
export const STEEL={heeled:0,heelK:0,flewOn:0,bridged:0,decked:0,stomp:0,seesaw:0,seesawV:0,lip:0,pair:0,refoot:0,evenT:0,standOn:0,planted:0,swung:0,turnK:0,turnDir:0,footfall:0,unweigh:0,coil:0,shoved:0,rock:0,slim:0,stood:1,wasOn:false,landedAt:0};

/* How far each foot moves out from where the pose would put it, before anything rests on the steel. */
export function steelGap(p,lateral,forward){
  const w=p.planted, a=Math.abs(lateral), hop=Math.abs(p.turnDir)===1?Math.max(0,p.swung)**.7:p.swung*.4;
  return [1,-1].map(s=>{const lead=clamp(-s*lateral);const thin=mix(mix(TOGETHER,p.stood*s>0?0:HANG,p.slim*Math.abs(p.stood)),ROOF-.008*(s<0),p.pair*p.slim);return w*(mix(thin-STAND,.085+.045*lead*pedalling(p,lateral).much,ease((a-.15)/.6)))*(1-hop)-.1*hop;});
}
// + is a heel pedal, - a toe pedal.
function pedalling(p,lateral){const way=clamp(1.25*p.rock*lateral,-1,1);return {way,much:Math.abs(way)};}

export function steelPose(p,pose,lateral,forward,gap,H,free=1){
  const w=p.planted*free, k=p.turnK, hop=p.swung*free, off=Math.abs(p.turnDir)===2, dir=Math.sign(p.turnDir);
  if(w<.002&&hop<.002&&Math.abs(p.coil)<.002)return;
  const heeled=(p.heeled||0)*(1-Math.min(1,(p.stall||0)*1.6)), size=H/1.75, a=Math.abs(lateral), across=ease((a-.15)/.6), straight=(1-across), {way,much}=pedalling(p,lateral), slide=w*across, flat=w*straight;
  const sit=p.unweigh*slide, on=slide*(1-hop);
  const dangling=[0,0], flap=[null,null];
  pose.steps=[1,-1].map((s,i)=>{
    const lead=clamp(-s*lateral), rear=clamp(s*lateral), front=lead-rear; // the foot nearer the end of the rail
    // One foot goes first, off the steel and back onto it.
    const early=hop&&!off?.05*Math.sin(pi*clamp(k*2.2))*lead:0, late=(.055*p.footfall*w+(off?0:.04*ease((k-.6)/.3)*free*(p.rail?p.swung:1)))*(lead*across+straight*(i?0:.5));
    let yaw=-lateral*(.4+.13*front)*on, pitch=(-.36*way*on-.24*sit)*lead+.05*way*on*rear, z=.05*way*lead*on;
    pitch-=.16*late/.055*lead+heeled*on*(.6+.5*lead);yaw-=.16*lateral*s*(lead-rear)*heeled*on;
    // Straight along: one boot a little ahead, the skis a few degrees apart. Beside a thin rail the free ski hangs lower and tips by itself.
    const roof=p.pair*p.slim*flat*(1-hop), loose=p.slim*clamp(-s*p.stood)*flat*(1-hop)*(1-p.pair), comes=clamp(s*p.refoot)*flat*(1-hop)*(1-p.pair);z+=.035*s*p.stood*flat;yaw+=s*(.02+.025*Math.sin(p.sway*1.3))*flat*(1-hop);
    /* Sat back in a tail press the free leg goes with the rest of you: hips back, shin against the boot, tips up beside the other ski, which rider.js does. Its own
       weight decides the rest. Boot, binding and ski are about 5 kg, as much again as the foot and lower leg of an 84 kg rider (docs/setup-sources.md), so it hangs close under
       the hips, a little lower than the ski that is held up, and only stirs. */
    const heavy=clamp(-p.press*1.6)*loose, light=loose*(1-heavy);
    pitch+=light*(.12+.13*Math.sin(p.sway*1.7)-.12*p.tipV)+heavy*(.02*Math.sin(p.sway*1.1)-.03*p.tipV);const low=-(.15+.025*Math.sin(p.sway*1.2))*light-(.05+.008*Math.sin(p.sway*1.1+.6))*heavy+.13*comes+.1*p.unweigh*loose-(.024-(s<0?.012:0))*roof; // hanging, the tip is the heavy end
    yaw+=.05*s*light;z-=.05*light;
    /* Nothing holds that ski but the boot. It has the shape it was built with, the wind catches it like a hand held out of a car window, and it wags at the
       ankle while its long ends flap a little: softly at a jog, more the faster you go. In a press the leg swings a little with you, and no more than that. */
    if(loose>.002){
      const air=clamp((p.v-1.5)/11), gust=.6+.4*Math.sin(p.sway*.83+1), k=loose*air*gust, beat=p.sway*4.6;
      pitch+=k*(.045*Math.sin(beat)+.03*Math.sin(beat*.61+2))*(1-.6*heavy)-.16*Math.max(0,p.press)*loose;yaw+=s*k*.03*(1-.6*heavy)*Math.sin(beat*.73+1);
      flap[i]=[k*(.011*Math.sin(beat*1.3+1.1)+.005*Math.sin(beat*2.9)),k*(.007+.018*Math.sin(beat*1.3-.7)+.007*Math.sin(beat*3.1+2))];
    }
    dangling[i]=loose;
    if(hop){yaw+=dir*hop*(off?.26:.2)*(off?s*dir*.6:front*Math.cos(pi*k));if(off){z+=s*dir*.13*hop;pitch-=s*dir*.2*hop;}else pitch-=.1*hop*lead;}
    // Across two rails both skis lie flat and square on them, a little further apart, and only give a bit under you.
    const b=p.bridged*on;yaw*=1-.8*b;pitch=pitch*(1-.9*b);z*=1-.6*b;
    return {x:(gap[i]+.05*b+.12*heeled*on)*size*free,z:z*size,lift:(early+late+low)*size,yaw:s*yaw*(1-.9*roof),edge:-.72*roof-.16*loose,pitch,load:0};
  });
  if(dangling[0]||dangling[1]){
    pose.dangling=dangling;pose.contour=[0,1].map(i=>flap[i]||pose.contour?.[i]||[0,0]);
    if(pose.flexion)pose.flexion=pose.flexion.map((v,i)=>v*(1-dangling[i]));if(pose.vibration)pose.vibration=pose.vibration.map((v,i)=>v*(1-dangling[i])); // the rail doesn't shake it either
  }
  // The weight sits over the back leg while the front one works, so the front leg is the long one.
  pose.hipX+=lateral*(.034*much*on+.045*sit);
  pose.crouch+=(.05*much-.02)*on+.1*p.footfall*slide;
  pose.lean+=.05*slide-.07*way*on;pose.crouch+=.16*p.bridged*on;
  // Straight along the steel you stand up on soft knees with your chest a little forward.
  pose.crouch=mix(pose.crouch,.16+.1*p.slim+.3*p.absorb-1.1*p.drop+.55*p.unweigh,.8*flat*(1-hop));pose.lean-=.1*flat;pose.flare=Math.max(pose.flare||0,.75*w*(1-hop));
  if(hop){
    // Legs almost straight. The skis hang down to the steel under them, so they only just clear it.
    pose.crouch=mix(pose.crouch,off?.24:.1,hop*(off?.6:.95));pose.float=mix(pose.float||0,0,hop*(off?.4:1));pose.wide=mix(pose.wide,1,hop);
    if(!off)pose.up=(pose.up||0)-.13*size*hop;
  }
  // Reaching for the steel the legs unfold and the skis go down to meet it.
  if(!p.rail&&!hop&&w){pose.float=mix(pose.float||0,0,w);pose.crouch=mix(pose.crouch,.4,w);}
  // Arms, measured from each shoulder in body heights.
  const up=heeled*slide*(1-hop), sum=[slide*(1-hop)*.8,flat*(1-hop)*.92,hop*(off?.8:.85),Math.abs(p.coil)*free*(1-.5*hop),2.4*up], total=sum[0]+sum[1]+sum[2]+sum[3]+sum[4];
  if(total>.002)pose.hands=[1,-1].map(s=>{
    const lead=clamp(.5-.5*s*lateral), sway=p.tip*.2+.07*Math.sin(p.sway*1.55)+.05*p.rock, turn=s*dir, wound=Math.sign(p.coil)*s;
    const at=[[mix(.23,.21,lead),mix(-.03,-.14,lead)+s*sway*.4,mix(-.05,.13,lead)],[.255-.03*Math.abs(sway),-.085-s*sway,.02+.05*s*Math.sin(p.sway*.9)],
      off?[turn>0?.2:.22,turn>0?-.12:.06,turn>0?-.12:.13]:[.25,-.03+.03*turn,.03-.06*turn],[wound>0?.17:.15,wound>0?-.2:.07,wound>0?-.15:.2],[.28,.12+.12*lead,.03]];
    return {w:Math.min(1,total),...Object.fromEntries(['x','y','z'].map((n,j)=>[n,at.reduce((v,q,m)=>v+q[j]*sum[m],0)/total]))};
  });
}

/* A snowboarder on a rail or box, from street and contest clips (numbers and sources in docs/snowboard-rails.md) and from what Elombe sees out riding.
   The legs reach down for the steel, one boot is driven onto it, and the knees sink for about .4 s and come most of the way back: that is locking in. It never quite
   settles: the weight goes from one boot to the other like a seesaw over the rail, one end of the board down and then the other, big after a hard
   landing or while you work the stick, small when you just stand there.
   `decked`: standing on it. `stomp`: how deep in that first sink. `seesaw`: + with the weight on the rider's left boot. `lip`: 1 if the tail went over the rail first. */
const SWAY=8.7; // radians a second: one full rock takes about .72 s
function deckFeet(p,dt){
  const on=!!p.rail, near=!on&&p.surface==='air'&&p.approach&&!p.slip?.6*clamp((.2-p.left)/.12):0, face=p.goofy?-1:1;
  const yaw=on?p.yaw-p.turn:p.railFlight?p.yaw-p.railFlight.way:0, x=face*Math.sin(yaw); // how much the rider's left is the rail's left
  if(on&&!p.wasOn){
    // The end that came over first is the boot that lands first, harder the harder you come down.
    const first=p.cross&&Math.abs(x)>.6?p.cross*Math.sign(x):p.lip?-face:face;
    p.landedAt=0;p.seesawV=first*SWAY*(Math.abs(x)>.6?.85:.4)*(hard(p,'balance')<=0?.8:1);
  }
  p.wasOn=on;if(on)p.landedAt+=dt;
  p.decked=follow(p.decked,on?1:near,on?16:14,dt);
  const hit=on&&p.landedAt<.34?1:0;p.stomp=follow(p.stomp,hit,hit?9:4.5,dt);
  if(on){
    const loaded=Math.abs(p.press), across=clamp(Math.abs(x)*2-1), most=mix(.15,.55,across)*(1-.6*loaded)+.35*Math.min(1,Math.abs(p.pedal))*across, quiet=p.low?6:0;
    const size=(p.seesaw**2+(p.seesawV/SWAY)**2)/(most*most);
    p.seesawV+=dt*(-((SWAY+.9*Math.sin(p.wob*.9))**2)*p.seesaw+(2*Math.max(-1.1,1-size)-quiet)*p.seesawV+30*p.pedal*x);
  }else p.seesawV+=dt*(-260*p.seesaw-30*p.seesawV);
  p.seesaw+=dt*p.seesawV;if(Math.abs(p.seesaw)>1){p.seesaw=Math.sign(p.seesaw);p.seesawV=0;}
}
export function deckPose(p,pose,lateral,forward,face,H,free=1){
  const w=p.decked*free, hop=p.cross?Math.sin(pi*Math.min(1,p.crossK))*free:0;
  if(hop>.002){
    // Hopping to the next rail is a one, two as well: the end nearer to it comes up while the other boot still pushes, and it is the first one down.
    const first=Math.cos(pi*Math.min(1,p.crossK)), out=p.cross*face*lateral; // + when the next rail is on the side of the left boot
    pose.pitch[0]-=((first>0?.62:.42)*face*out+.36*Math.abs(forward))*first*hop;pose.hipX+=(.05*out*first-.035*face*Math.abs(forward)*first)*hop;pose.tilt-=.2*out*first*hop;pose.twist+=.12*out*hop;
    pose.crouch+=.12*hop*Math.max(0,-first);
  }
  if(w<.002)return;
  const across=ease((Math.abs(lateral)-.25)/.6), both=p.bridged*across, x=p.seesaw*w*(1-.85*both), sink=p.stomp*w, load=p.press*w, much=Math.abs(load), side=across*much, tail=side*(load<0?1:0);
  // Nose or tail first in body terms: + is the nose going down.
  pose.pitch[0]+=face*x*mix(.05,.2,across)+load*mix(.05,.05,across);
  // The board gives: flat under the loaded boot, up in one long curve to the other end. `give` is how soft it is, 1 for a normal park board.
  const soft=p.give||{};pose.arc=load*Math.abs(load)**.4*mix(load<0?.76:.56,.66,across)*(.6*(soft.mid??1)+.4*((load>0?soft.tail:soft.nose)??1));
  pose.hipX+=.078*x+(load<0?.085:mix(.03,.085,across))*face*load;pose.tilt-=.1*side*Math.sign(load)*face;
  pose.tilt-=.13*x;pose.twist-=.1*x*across;
  // Long legs onto it, a deep sink, and a small pump with every rock. In a press the free leg is nearly straight, so you stand taller.
  pose.crouch+=.34*sink-.13*(1-sink)*across+.1*x*x-.26*much*(1-across)-.1*tail*(1-sink);
  pose.crouch+=.2*both*w;pose.lean+=.16*sink+.05*x*x;pose.flare=Math.max(pose.flare||0,.5*w);
  // Arms wide and never level: the one over the light boot is up. On the tail they come in front of the chest.
  const a=.82*w*(p.rail?1:.6);
  if(a>.002)pose.hands=[1,-1].map(s=>{const back=s===-face?1:0, up=-s*x*.13+.05*(back*2-1)+.05*sink;
    return {w:a,x:mix(.225,.13,.7*tail)-.03*sink,y:mix(-.06+up,-.12,.6*tail),z:mix(.03+.05*(1-back)+.02*s*Math.sin(p.sway*1.1),.17,.7*tail)};});
}
