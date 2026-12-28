/* Street jams: going from one rail to the next, standing still on a ledge, skis down a flight of stairs, and stringing it all together.
   `cross`: which way you are hopping, + to the rider's left as the hill sees it, 0 when you aren't, and `crossK` how far through it, `crossD` how far away the next rail is. `stall`: how hard the
   edges are set on top of something wide. `parked`: you have come to a stop up there and may stay, and `skates`: from there the stick forward still pushes you along it. `treads`: how much of you is on stairs, and `treadAt`
   counts them. `linked` is how many tricks you have linked, and `lineT` how long is left to link the next. Plain numbers, so friends and replays see the same. */
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), follow=(x,to,rate,dt)=>x+(to-x)*(1-Math.exp(-rate*dt)), mix=(a,b,k)=>a+(b-a)*k, ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const JAM={cross:0,crossK:0,crossD:0,crossFor:.45,stall:0,stallT:0,parked:false,skates:false,treads:0,treadAt:0,treadFor:0,linked:0,lineT:0};
export const WIDE_ENOUGH=.3, LINK=3; // metres of top it takes to stop on, and seconds on the snow before a line is over
const BITE=7, HOLD=2.6; // m/s² the edges take off on a ledge or box, and the slowest a hop off from standing goes

// Skis across a ledge, a box or a fat tube with the stick pulled back: the edges bite. Along it, or on a thin rail, the same stick is a press.
export const canStall=(p,across)=>!!p.rail&&!p.board&&p.rail.w>=WIDE_ENOUGH&&Math.abs(Math.sin(across))>.8;
/* Gives how fast you are going a moment later. Standing there counts from a third of a second, and pays a little more the longer you hold it. */
export function stall(p,dt,across,say){
  if(p.v<0)p.v=0;
  const pull=canStall(p,across)&&!p.low&&p.gas<-.35?clamp((-p.gas-.2)/.6):0;
  p.stall=follow(p.stall,pull,pull>p.stall?14:9,dt);
  if(pull){p.v=Math.max(0,p.v-BITE*pull*dt);if(p.v<.5)p.v=Math.max(0,p.v-3*dt);if(p.v<.25)p.parked=p.skates=true;}
  else if(p.skates&&p.gas>.1&&p.v<3.2)p.v+=4*p.gas*clamp((3.2-p.v)/1.5)*dt; // a few skating steps along the top
  if(p.parked&&p.v>2)p.parked=false;
  if(!p.parked||p.v>.6){p.stallT=0;return;}
  p.stallT+=dt;if(p.stallT<3)p.bank+=60*dt;
  if(p.stallT>.35&&p.chain.at(-1)!=='Stall'){p.chain.push('Stall');p.bank+=120;say(p.chain.join(' · '));}
}
export const pushOff=p=>{if(p.parked||p.v<1.6)p.v=Math.max(p.v,HOLD);p.parked=false;};

/* The clocks. `stairs` is whether there are steps under the skis, and how deep each one is. */
export function jamClocks(p,dt,stairs,say){
  if(p.surface==='air'&&!(p.crossK>1)){if(p.cross)p.crossK=clamp(p.airTime/p.crossFor);}else if(p.cross){p.crossK=p.board?follow(p.crossK,1,30,dt):Math.max(1,p.crossK)+dt/.26;if(p.crossK>(p.board?.985:2))p.cross=0;}
  else if(p.crossK)p.crossK=Math.max(0,p.crossK-10*dt); // on its own, so a replay never blends the end of a leap with its start
  if(!p.rail){p.stall=follow(p.stall,0,9,dt);if(p.surface!=='air'){p.parked=p.skates=false;p.stallT=0;}}
  const on=stairs&&p.surface==='snow'&&!p.foot&&!p.down&&!p.tumble&&p.v>1;
  p.treads=follow(p.treads,on?1:0,on?12:7,dt);if(p.treads<.002)p.treads=0;
  if(on){p.treadAt+=p.v/stairs*dt;p.treadFor+=p.v/stairs*dt;p.v=Math.max(1,p.v-.9*dt);} // every edge takes a little
  else if(p.treadFor){const n=Math.round(p.treadFor);p.treadFor=0;if(n>=4&&p.surface==='snow'&&!p.down&&!p.tumble&&!p.foot){p.points+=n*8;say(`Down the stairs  +${n*8}`);if(p.linked)p.lineT=LINK;}}
  if(p.down||p.tumble||p.foot)p.linked=p.lineT=0;
  else if(p.surface==='snow'&&p.lineT>0&&!on){p.lineT-=dt;if(p.lineT<=0)p.linked=p.lineT=0;}
}
/* One trick ridden away. The next one in time makes it a line, and each one more is worth a bit more. Jumps alone don't start one. Gives the extra points. */
export function link(p,score){
  const street=p.fromRail||p.chain.some(n=>/bonk|wall/i.test(n));
  if(!street&&!p.linked)return 0;
  p.linked++;p.lineT=LINK;
  return Math.round(score*Math.min(1,.2*(p.linked-1)));
}

/* Across on skis is a leap in two beats, one-two, never both feet at once. One: the leading foot is picked up, and that is what the other leg pushes
   against, still down on the old rail. Two: that foot leaves as well, once its leg is long. Landing is the same: the leading foot takes the rail and the
   knee gives, and the other one comes down a beat later. Straight along the rail the feet reach to the side. Sideways on it they reach ahead of you or
   behind, and the foot further down the rail goes first. After you land `crossK` runs on from 1 to 2, for that last beat. */
const FIRST=.26; // how far through the leap the second foot leaves
function leap(p,pose,lateral,forward,size,free,add){
  const k=Math.min(1,p.crossK), j=clamp(p.crossK-1), two=p.pair*p.slim, off=FIRST-.05*two, far=p.crossD||1.3, gone=far*k, left=far*(1-k), base=.112+.058*(pose.wide+.12*(pose.back||0));
  const picked=ease(k/.2), out=ease(k/.36), pushing=1-ease((k-off+.03)/.17), after=ease((k-off)/.34), down=ease((k-.66)/.28), late=1-ease(j/.55), home=p.crossD?p.slim?0:.065:.15;
  const reach=Math.min(left,.07+.37*out), drag=mix(Math.min(gone+.02,.36),.19,after), knee=Math.sin(pi*clamp(k/.8)), heel=ease((k-off)/.28);
  const wLead=ease(k/.16)*(1-ease((k-.93)/.07)), wTrail=ease(k/.16)*late, was=pose.steps?.map(o=>({...o}))||[{},{}];
  const both=[[Math.abs(forward),Math.sign(p.cross*forward)||1,true],[lateral*lateral,-Math.sign(lateral)||1,false]], way=Math.sign(p.cross*lateral)||1;
  for(const [much,lead,aside] of both){
    const share=much/(Math.abs(forward)+lateral*lateral)*free;if(share<.002)continue;
    [1,-1].forEach((s,i)=>{const first=s===lead, w=(first?wLead:wTrail)*share, o=was[i];
      const lift=first?.2*knee*picked*(1-.35*down)-.06*down:-.11*pushing*ease(k/.08)+.17*heel*(1-.15*j), from=first?reach:-drag;
      const to=aside?{x:s*lead*(from+(first?home:0))-base,z:(first?.12*knee:-.16*heel),lift,yaw:first?-.12*knee:.05*heel,edge:first?.15*knee:-.2*pushing-.1*heel,pitch:first?-.24*knee:.12*pushing+.3*heel*(1-.6*down)}
        :{z:way*(first?reach*.85:-drag*.8),lift,pitch:way*(first?-.3*knee:.24*heel),yaw:(o.yaw||0)-.12*knee,edge:0,x:(o.x||0)+(first?.04:-.03)*knee};
      add(i,Object.fromEntries(Object.entries(to).map(([n,v])=>[n,(v*(/^[xz]$|lift/.test(n)&&(aside||n!=='x')?size:1)-(o[n]||0))*w])));});
  }
  // The body goes with the feet: tall off the push, over toward the new rail, and down into the knee as each foot takes the weight.
  const go=Math.cos(pi*k)*(1-j), air=Math.sin(pi*k), d=Math.sign(p.cross*forward)||1, st=Math.abs(forward), land=Math.sin(pi*clamp(j/.9))*free, w=free;
  pose.crouch=Math.max(0,pose.crouch-.22*pushing*ease(k/.06)*w+.24*land);
  pose.hipX+=.06*d*st*air*w;pose.tilt+=(.24*d*st*go*ease(k/.12)+.1*d*st*land)*w;pose.lean+=(.08*air+.14*land+.2*way*go*ease(k/.12)*lateral*lateral)*w;pose.twist-=.14*d*st*go*ease(k/.12)*w;
  pose.arms+=(.2*air+.12*land)*w;pose.flare=Math.max(pose.flare||0,.7*air*w);
}
/* The body. Hopping across on a board, one foot reaches for the next rail while the other is still leaving the last: you lean that way, and square up over the new
   one as it arrives. Going across it sideways the tips or tails go first. `lateral` and `forward` are the sine and cosine of how far round you are. */
export function jamPose(p,pose,lateral,forward,H,free=1){
  const size=H/1.75, add=(i,o)=>{pose.steps||=[0,1].map(()=>({x:0,z:0,lift:0,yaw:0,edge:0,pitch:0,load:0}));for(const k in o)pose.steps[i][k]=(pose.steps[i][k]||0)+o[k];};
  const hop=p.cross&&p.board?Math.sin(pi*Math.min(1,p.crossK))*free:0;
  if(hop>.002){
    const out=p.cross*forward, ahead=p.cross*lateral, first=Math.cos(pi*p.crossK), w=hop;
    [1,-1].forEach((s,i)=>{const lead=clamp(s*out), trail=clamp(-s*out);
      add(i,{x:(.17*lead-.05*trail)*w*size,z:(.08*ahead-.05*s*out*first)*w*size,lift:(.1*trail*clamp(1.3-p.crossK)-.02*lead)*w*size,yaw:(-.1*s*Math.abs(out)*first-.13*s*Math.abs(ahead))*w,edge:.1*s*out*w,pitch:-.26*ahead*first*w});});
    pose.tilt+=.3*out*first*w;pose.lean+=(.22*ahead*first+.06)*w;pose.hipX+=.05*out*first*w;
    pose.arms+=.34*w;pose.flare=Math.max(pose.flare||0,.7*w);pose.twist-=.16*out*first*w;
  }
  if(p.cross&&!p.board)leap(p,pose,lateral,forward,size,free,add);
  const held=p.stall*free;
  if(held>.002){
    // Sat back against it with both edges set, front leg long. Once you have stopped you stand up over your feet and only your arms still work.
    const quick=clamp(p.v/3), still=1-quick, down=Math.sign(lateral)||1;
    [1,-1].forEach((s,i)=>{const front=clamp(-s*lateral);add(i,{edge:-.3*down*held*(.5+.5*quick),pitch:(-.1*front+.03*still*Math.sin(p.sway*2.1+i*2))*held,yaw:-.12*s*held,z:.03*s*down*held*size});});
    pose.crouch+=(.3*quick+.05*still)*held;pose.hipX+=lateral*(.12*quick+.015*Math.sin(p.sway*1.7)*still)*held;pose.tilt+=lateral*.16*quick*held;
    pose.arms+=(.2+.12*still*Math.sin(p.sway*2.3))*held;pose.look*=1-.35*still*held;
  }
  if(p.treads>.002){
    // Skis span two or three steps, so they knock from edge to edge, one and then the other, under soft legs and a quiet head.
    const w=p.treads*free, beat=2*pi*p.treadAt, loud=clamp(p.v/5,.3,1);
    [0,1].forEach(i=>{const k=Math.sin(beat*.5+i*pi*.8);add(i,{lift:.022*Math.max(0,k)*w*loud*size,pitch:.055*Math.cos(beat*.5+i*pi*.8)*w*loud});});
    pose.crouch+=(.17+.03*Math.sin(beat))*w;pose.lean+=.06*w;pose.arms+=(.28+.04*Math.sin(beat*.5))*w;pose.flare=Math.max(pose.flare||0,.55*w);pose.wide+=.14*w;pose.hang=(pose.hang||0)*(1-.7*w);
  }
}
