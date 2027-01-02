/* Turns any trick in the trick library (tricks.js) into a move that the game rides, the same way as the motion library (movelist.js), so the 3D model on
   a trick's page does what the game does and not a drawing of it. No DOM. The thumbs follow HOWTO.plan (howto.js), so the model presses what the page
   tells you to press. A trick the game can't ride gives null, and its page keeps the older demo. test/trickmoves.test.mjs rides every one of them. */
import {make,snow,steel,slope,keep,balance,weave,moveById} from './movelist.js';
import {loadPad,release,pop} from './freeride.js';
import {plainSlope,makeCourse,SUPERPIPE} from './course.js';
const pi=Math.PI, rad=pi/180, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), sign=Math.sign, abs=Math.abs;
const JUMPS={
  small:{v:12,f:{kind:'jump',name:'Jump',s:120,x:0,h:2,angle:25,table:8,land:26,width:6,step:9}},
  big:{v:15,f:{kind:'jump',name:'Big jump',s:120,x:0,h:3.2,angle:28,table:14,land:34,width:7,step:14}},
  huge:{v:18.5,f:{kind:'jump',name:'Huge jump',s:120,x:0,h:3.8,angle:30,table:20,land:46,width:8,step:18}}
};
const jumpHill=size=>keep('t'+size,()=>plainSlope(12,[{...JUMPS[size].f}]));
/* ---------- off a jump ---------- */
const AT={up:0,left:90,down:180,right:270};
// The stick for a trick, `u` seconds before the lip (minus once you are off it): held out already for a flip, or rolled round the edge for a cork.
export function stickAt(g,u){
  if(!g.roll)return [0,u<.4&&!g.x?g.y:0];
  const a=AT[g.roll.from];let b=AT[g.roll.to];if(g.roll.round)b=a+(g.roll.to==='left'?-330:330);else if(b-a>180)b-=360;else if(a-b>180)b+=360;
  const slow=g.roll.round?.4:.16, k=clamp((slow+.04-u)/slow), r=(a+(b-a)*k)*rad;return u<slow+.2?[Math.sin(r),Math.cos(r)]:[0,0];
}
function jump(t,g){
  const m=t.motion, sum=g.spin+g.flip, size=sum>=900?'huge':sum>=360||m.grab?'big':'small', sw=!!m.sw, aim=(p,u)=>{[p.move,p.gas]=stickAt(g,u);};
  // How hard the body winds up for it: a little for a 180, all the way from a 720 (the written sources are in docs/wind-up.md).
  const wind=m.spin?sign(m.spin)*clamp(.3+abs(m.spin)/1000,.45,1)*(sw?.6:1):0; // riding backwards, the shoulders are open already
  return make('air',t.sport,t.name,'',{key:'trick-'+t.id,hill:()=>jumpHill(size),view:.95,
    start:()=>({s:120-JUMPS[size].v*2.3,v:JUMPS[size].v,...(sw?{heading:pi,yaw:pi}:{})}),
    act(p,c,time,mem){
      const air=p.surface==='air';p.move=p.gas=0;p.taught=mem.flew?0:wind;
      if(!air&&!mem.flew){if(p.lipIn!==null&&p.lipIn<.5&&!mem.held){loadPad(p,0,0,c);mem.held=true;}if(mem.held&&p.popNow){release(p,c);mem.held=false;}aim(p,p.lipIn??9);return;}
      if(!air){if(p.held)release(p,c);mem.landed??=time;return;}
      mem.flew=true;const yaw=abs(p.yaw-p.startYaw)/rad, pitch=abs(p.pitch)/rad;
      if(!(g.roll&&!g.roll.round)&&!g.brief&&g.flip&&pitch<g.flip-(p.flip?70:0)||g.spin&&yaw<g.spin-(g.flip?75:40)){
        if(g.roll||!g.x&&g.y)aim(p,-p.airTime);
        else{const over=g.flip&&g.spin>=360&&pitch>g.flip-90, need=(g.spin-yaw)*rad;
          // A plain spin only turns as fast as the flight asks for, so it comes round as the snow does.
          p.move=over?sign(g.x):g.flip||g.y||p.airTime<.12?g.x:g.x*clamp(need/Math.max(.3,p.left-.45)/8.5,.45,1);p.gas=over?0:g.y;}
      }
      if(g.grab&&g.grab.sector>=0&&p.airTime>.18&&p.left>.38){const a=g.grab.sector*pi/4;loadPad(p,.8*Math.sin(a),.8*Math.cos(a),c,g.grab.twice);mem.held=true;}
      else if(g.grab&&g.grab.sector<0&&p.airTime>.18&&p.left>.38){loadPad(p,0,0,c,g.grab.twice);mem.held=true;}
      else if(mem.held){release(p,c);mem.held=false;}
    },
    from:p=>p.surface==='air'||p.lipIn!==null&&p.lipIn<1.35,to:(p,time,mem)=>mem.landed!==undefined,tail:1.3});
}
/* ---------- onto a rail ----------
   The game helps most riders with a quarter turn on, a swap and a 270 off. Everything else on a rail is steered by hand, the way it is for an
   advanced rider: the stick chases the angle the trick asks for and eases off as it gets there. */
const chase=(p,to)=>{p.level='advanced';const left=to-(p.yaw-p.startYaw);return clamp(left*2.6-p.spin*.2,-1,1);};
const STEEL={kind:'rail',name:'Rail',s:100,x:0,colour:'#e2492f'};
// Room to turn: a rail that ends higher up for a 450 off, and a kicker with a gap in front of the rail for more than a quarter turn on.
const highRail=()=>keep('thigh',()=>plainSlope(9,[{...STEEL,path:[[0,.5],[13,.5],[21,1.5]]}]));
const gapRail=()=>keep('tgap',()=>plainSlope(9,[{kind:'jump',name:'Kicker',size:'S',s:94,x:0,h:1.1,angle:25,table:.1,land:1,deck:0,width:3,kick:0},{...STEEL,s:106.5,path:[[0,.8],[20,.8]],bare:true,gap:true}]));
function rail(t){
  const m=t.motion, a=m.in||0, b=m.out||0, swaps=[m.swap,m.second].filter(Boolean), high=abs(b)>270;
  const off=b===0||b===-a&&!swaps.length?()=>0:abs(b)===270?()=>sign(b):p=>chase(p,b*rad);
  const r=steel(t.sport,t.name,'',{key:'trick-'+t.id,kind:m.box?'box':swaps.length||abs(b)>90?'long':'rail',v:high?9.5:8.5,start:{x:-.7*(m.side||0),...(m.sw?{heading:pi,yaw:pi}:{})},hold:m.second?.35:.6,
    on:a?()=>sign(a):0,swaps:swaps.map(s=>()=>sign(s)),out:b||a?off:undefined,from:p=>p.surface!=='snow'||p.s>88.5,tail:1.1,...(high?{hill:highRail}:{})});
  const act=r.act;return {...r,act(p,c,time,mem){if(!mem.out)p.level='intermediate';act(p,c,time,mem);}};
}
function jumpOn(t){
  const m=t.motion, a=m.in*rad, b=m.out||0;
  return make('rails',t.sport,t.name,'',{key:'trick-'+t.id,hill:gapRail,view:.95,start:()=>({s:78,v:10.5,...(m.sw?{heading:pi,yaw:pi}:{})}),
    act(p,c,time,mem){
      const f=c.rails[0], end=(f.s+f.off-p.s)/Math.max(1,p.v);p.move=p.gas=0;
      if(p.rail){mem.sat??=time;p.level='intermediate';p.move=balance(p);if(end<.3&&!mem.out){mem.out=true;pop(p,c);}return;}
      if(p.surface==='air'){mem.flew=true;if(!mem.sat)p.move=chase(p,a);return;}
      if(mem.sat){mem.landed??=time;return;}
      p.level='advanced';if(p.lipIn!==null&&p.lipIn<.5&&!mem.held&&!mem.flew){loadPad(p,0,0,c);mem.held=true;}if(mem.held&&p.popNow){release(p,c);mem.held=false;}
    },
    from:p=>p.surface==='air'||p.lipIn!==null&&p.lipIn<1.1,to:(p,time,mem)=>mem.landed!==undefined,tail:1.1});
}
/* ---------- on the snow ---------- */
const flicks=(wide,every,gas=0)=>(p,t)=>{p.move=wide*Math.sin(t*2*pi/every);p.gas=gas;};
// Off flat snow with a pop, and round while the feet are up.
const hop=(t,to)=>snow(t.sport,t.name,'',{key:'trick-'+t.id,v:9,deg:9,lead:.4,secs:3.2,act(p,time,c,mem){
  if(time>.7&&!mem.low){mem.low=true;loadPad(p,0,0,c);}if(time>1.05&&mem.low&&!mem.up){mem.up=true;release(p,c);}
  if(p.surface==='air'&&to){p.move=chase(p,to*rad);}else p.move=0;}});
const ROLLS={kind:'roller',name:'Rollers',s:84,x:0,h:.5,long:9,count:6,width:16,soft:3};
// The thumb goes down as each bump comes up under you, and off over the top.
const soak=(p,t,c,mem)=>{const at=(p.s-ROLLS.s)/ROLLS.long, up=at>-.2&&at-Math.floor(at)>.1&&at-Math.floor(at)<.55;if(up&&!mem.low){mem.low=true;loadPad(p,0,0,c);}if(!up&&mem.low){mem.low=false;p.held=p.low=p.flick=false;}};
function pipe(t){
  // Straight up and down again is half a turn on the wall already, because you come down tails first. An alley-oop goes the other half too, uphill.
  const m=t.motion, w=m.side||1, to=((m.spin||180)+180)*w*rad, sector=t.sport==='board'?2:7;
  return make('air',t.sport,t.name,'',{key:'trick-'+t.id,most:14,view:pi-.5*w,hill:()=>keep('tpipe',()=>makeCourse(SUPERPIPE)),start:()=>({s:58,v:11}),
    act(p,c,time,mem){
      const air=p.surface==='air';p.move=p.gas=0;
      if(!air&&!mem.flew){if(p.s>70&&abs(p.turn)<.4)p.move=w;if(p.toLip!==null&&p.toLip<.14&&!mem.up){mem.up=true;pop(p,c);}return;}
      if(!air){if(p.held)release(p,c);mem.landed??=time;return;}
      if(!mem.up)return;mem.flew=true;p.move=chase(p,to);
      if(m.grab){const on=p.airTime>.25&&p.left>.45;if(on)loadPad(p,Math.sin(sector*pi/4),Math.cos(sector*pi/4),c);else if(p.held)release(p,c);}
    },
    from:p=>p.toLip!==null&&p.toLip<1.1,to:(p,time,mem)=>mem.landed!==undefined,tail:1.4});
}
// Tricks that are already in the motion library, or need only a push of the stick.
const like=(t,id)=>({...moveById(id),id:(t.sport==='board'?'b-':'')+'trick-'+t.id,name:t.name});
function plain(t,plan){
  const m=t.motion, b=t.sport==='board', B=b?'b-':'', go=o=>snow(t.sport,t.name,'',{key:'trick-'+t.id,...o});
  switch(m.kind){
    case 'wedge':return m.amp?go({v:5.5,deg:10,secs:6,act:flicks(.55,3.4,-.3)}):like(t,'pizza');
    case 'carve':return go({v:m.amp>3?15:m.amp<3?9:12.5,deg:m.amp>3?12:9,secs:5,act:weave(m.amp>3?.95:m.amp<3?.5:.68,m.amp<3?2.7:2.5)});
    case 'short':return m.hop?like(t,'chop'):go({v:9,deg:12,secs:4,act:weave(.8,1.3)});
    case 'gates':return go({v:m.freq?15:12,deg:12,secs:5,act:weave(m.freq?.75:.85,m.freq?2.9:1.9)});
    case 'stop':return like(t,B+(b?'heel-stop':'hockey-stop'));
    case 'switch':return like(t,B+(m.still?'skating':'switch'));
    case 'powder':return go({v:m.trees?8:11,deg:16,soft:1,secs:5,act:weave(m.trees?.7:.5,m.trees?1.7:2.3)});
    case 'butter':return m.spin?like(t,B+'nose-butter'):go({v:8,deg:6,secs:3,act(p,time,c,mem){if(time>.1&&!mem.low){mem.low=true;loadPad(p,0,0,c);}p.gas=time>.15&&time<2.2?.62:0;if(time>2.3&&!mem.up){mem.up=true;p.held=p.low=p.flick=false;}}});
    case 'flat':return abs(m.spin||0)>180?jump(t,plan):hop(t,m.spin||0); // a whole turn needs more air than flat snow gives, so it goes off a small jump
    case 'slip':return b&&!m.toe?go({v:2.5,deg:24,secs:4,act:p=>{p.gas=-.5;}}):null;
    case 'leaf':return go({v:2.5,deg:24,secs:6,act:flicks(.49,3.2,-.5)});
    case 'bumps':return go({v:m.freq===4?8:6.5,secs:5,hill:()=>keep('trolls',()=>plainSlope(11,[{...ROLLS}])),start:()=>({s:78,v:m.freq===4?8:6.5}),act:m.freq===2?weave(.5,2.4):soak});
    case 'drop':return go({hill:()=>keep('tdrop',()=>{const c=plainSlope(17), cut=s=>2.6*clamp((s-100)/.35);return {...c,height:(s,x)=>c.height(s,x)-cut(s),snow:s=>clamp((s-101)/2)};}),start:()=>({s:88,v:8.5}),
      act(p,time,c,mem){if(p.s>99.2&&!mem.up){mem.up=true;pop(p,c);}},from:p=>p.s>89.5,secs:3.6});
    default:return null;
  }
}
export function moveOf(t,plan){
  const k=t.motion.kind;if(t.motion.clip)return like(t,t.motion.clip);
  return k==='jump'?jump(t,plan):k==='rail'?abs(t.motion.in||0)>90?jumpOn(t):rail(t):k==='pipe'?pipe(t):plain(t,plan);
}
