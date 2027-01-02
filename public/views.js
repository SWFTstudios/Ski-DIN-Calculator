/* Cameras for Free Ride: first person, near, middle and far. The action camera is in actionview.js. `look` is where you are turning your eyes with the
   arrows or the mouse: a is left and right, e is up and down. */
import {over as rolled} from './moves.js';
import * as T from './vendor/three-0.170.0.module.min.js';
import {REACH,front} from './neck.js';
import {along as alongRail,beside as besideRail} from './freeride.js';
import {shake} from './headcam.js';
import {GLASS,FRAMES,makeGoggles} from './goggles.js';
import {SIGHT,makeSight,inDeep} from './sight.js';
import {LAID,makeRich} from './rich.js';
import {landings} from './chop.js';
import {reaches} from './tremor.js';
export const VIEWS=['eye','near','mid','far','action'];
const clamp=T.MathUtils.clamp, ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
//            back  up   aim ahead, aim height, follow speed, lens
const SHOT={near:[3.5,1.35,4,1.1,17,54], mid:[6,2.15,5,1.15,10,48], far:[11.5,4.3,7,1,9,46]};

export function makeLook(){
  const look={a:0,e:0,x:0,y:0,idle:9,home:false,back:false};
  look.turn=(da,de,eye)=>{look.a+=da;look.e+=de;look.idle=0;look.home=false;look.limit(eye);};
  // A mouse or finger dragged this many pixels.
  look.swipe=(dx,dy,eye,foot,k=1)=>look.turn(dx*(eye?.004:-.006)*k,dy*(eye?.004:.005)*k,eye&&!foot);
  look.limit=(eye,foot)=>{if(eye&&!foot)look.a=clamp(look.a,-1.75,1.75);look.e=clamp(look.e,eye?-1:-.32,eye?.8:.95);};
  look.step=(dt,p,eye)=>{
    dt=Math.max(0,dt);
    if(look.x||look.y)look.turn(-look.x*(eye?2.6:2)*dt,look.y*1.1*dt,eye&&!p.foot);
    else look.idle+=dt;
    look.limit(eye,p.foot);
    if(look.home){look.a=ease(look.a,0,9,dt);look.e=ease(look.e,0,9,dt);if(Math.abs(look.a)+Math.abs(look.e)<.01){look.a=look.e=0;look.home=false;}}
    if(Math.abs(look.a)>Math.PI)look.a-=Math.sign(look.a)*2*Math.PI;
    // Riding, the eyes come back to the line by themselves. Standing or walking, they stay where you put them.
    if(!p.foot&&!look.drag&&p.v>1.5&&look.idle>(eye?.12:.8)){look.a=ease(look.a,0,eye?6:3,dt);look.e=ease(look.e,0,eye?6:3,dt);}
  };
  // Keeps somebody in the middle for as long as you hold the throw (crowdlife.js), and only then. `to` is where they are, from the way you go.
  look.follow=(to,dt,eye,foot)=>{const off=Math.atan2(Math.sin(to-look.a),Math.cos(to-look.a));look.a+=off*(1-Math.exp(-6*dt));look.idle=0;look.home=false;look.limit(eye,foot);};
  /* Looking back, for as long as `back` is held: the camera is on the other side of you. `a` itself stays as it was, because that is also which way
     is forward when you walk, and where the camera returns to. In your goggles it is the head that turns instead (p.peek in neck.js). */
  look.seen=(eye,foot)=>look.back&&!(eye&&!foot)?{...look,a:look.a+(look.a>0?-Math.PI:Math.PI)}:look;
  return look;
}
/* Someone riding behind you with a camera. They go over everything you went over, a moment later: still down on the ramp when you leave
   the lip, so the lens looks up at you against the sky, then in the air themselves, looking down on you as you land.
   This remembers the line you took, and how late the hand holding the camera is in tilting after you. */
export function makeFollower(){
  let log=[], line=[], gone=0;
  const f={tilt:null,
    reset(){log=[];line=[];gone=0;f.tilt=null;},
    step(dt,p,x){
      if(x!==undefined){
        const l=line.at(-1), d=l?Math.hypot(x-l[1],p.s-l[3]):0;
        if(d>4){line=[];gone=0;}
        if(!l||d>.05){gone+=d;line.push([gone,x,p.y-(p.rail?.5:0),p.s]);if(line.length>500)line.splice(0,120);}
      }
      while(log.length&&log.at(-1)[0]>p.s-.02)log.pop();
      if(log.length&&p.s-log.at(-1)[0]>4)log=[]; // moved somewhere else
      log.push([p.s,p.y]);if(log.length>400)log.splice(0,100);
      const to=tilting(p);
      f.tilt=f.tilt===null?to:ease(f.tilt,to,p.surface==='air'?7:4.5,dt);
    },
    // Where you were this many metres of riding ago: [x, y, s]. Nothing if that was not seen.
    ago(d){
      const to=gone-d;if(!line.length||to<line[0][0])return null;
      let i=line.length-1;while(i>0&&line[i][0]>to)i--;
      const a=line[i], b=line[Math.min(i+1,line.length-1)], k=b[0]>a[0]?(to-a[0])/(b[0]-a[0]):0;return [1,2,3].map(j=>a[j]+(b[j]-a[j])*k);
    },
    // How high you were when you passed `s`, or nothing if that was not seen.
    at(s){
      if(!log.length||s<log[0][0]||s>log.at(-1)[0])return null;
      let lo=0,hi=log.length-1;while(hi-lo>1){const m=(lo+hi)>>1;if(log[m][0]<=s)lo=m;else hi=m;}
      const [a,b]=[log[lo],log[hi]];return b[0]>a[0]?a[1]+(b[1]-a[1])*(s-a[0])/(b[0]-a[0]):a[1];
    }};
  return f;
}
// How far above your middle the lens points. Riding, it leaves room for what is coming. In the air you rise ahead of it and drop below it.
const tilting=p=>p.surface==='air'?clamp(-.3-.12*(p.vy||0),-.95,.6):p.rail?0:.38;
function filmer(p,course,ground,x,lastAir,look,tall,steady,trail){
  // Behind you on snow and jumps. Along a rail, arc round to its side, then fall back on the runout.
  // Use course coordinates so a switch or a swap never whips the lens around.
  let side=0;
  for(const f of course.jibsAt?.(p.s,p.x)||course.rails){
    const at=alongRail(f,p), gap=Math.max(f.on-at,at-f.off,0);
    const across=Math.abs(besideRail(f,p))-f.w/2;
    side=Math.max(side,(1-T.MathUtils.smoothstep(gap,0,12))*(1-T.MathUtils.smoothstep(across,1,4)));
  }
  const speed=clamp(p.v/24,0,1), turn=course.turned(p.s)+(p.behind||0), a=turn+look.a+.24+side*1.12, mix=T.MathUtils.lerp;
  const distance=mix(tall?4:3.9,tall?4.1:3.35,side)+speed*.42+Math.min(lastAir*.24,.8);
  const flat=distance*Math.cos(look.e);
  let ex=x-flat*Math.sin(a), ez=p.s-flat*Math.cos(a);
  const under=(s,x)=>ground(s,x-course.centre(s)), floor=under(ez,ex);
  const dip=(1-steady)*(p.impact*.14+p.ripple*.45);
  // Their height is yours when you were there. Without a memory of it, work your flight backwards until it meets the snow.
  const off=course.open?-flat*Math.cos(look.a+.24+side*1.12):ez-p.s, t=-off/Math.max(3,p.v*Math.cos(p.turn));
  if(course.open)trail=null; // it remembers your height by `s`, which only works when every metre of s is ridden once
  const line=trail?.at(ez)??(p.surface==='air'?Math.max(under(ez,x),p.y-(p.vy||0)*t-4.905*t*t):under(ez,x));
  const behind=clamp(line,p.y-2.6,p.y+2.6)+1.12;
  const beside=p.y+.26+off*course.pitch(p.s,p.x)-dip-Math.min(.8,lastAir*.25);
  let ey=Math.max(floor+.52,mix(behind,beside,side)+Math.sin(look.e)*distance);
  const lead=(1.45-1.22*side)*clamp(1-Math.abs(look.a),0,1);
  const tilt=(trail?.tilt??tilting(p))*(1-side)*(tall?1:.7);
  // Off a jump the aim stays on you, not on the slope ahead.
  const slope=p.surface==='air'?0:course.pitch(p.s,p.x)*lead;
  return {eye:[ex,ey,ez],at:[x+(course.open||p.behind?Math.sin(turn):course.bend(p.s))*lead,p.y+.92+mix(slope,course.pitch(p.s,p.x)*lead,side)+tilt-dip*.22,p.s+lead*(course.open||p.behind?Math.cos(turn):1)],
    k:12,fov:mix(tall?64:52,tall?76:60,Math.min(1,side*3))+speed*4};
}
/* In a halfpipe the friend with the camera rides down the floor behind you and looks up as you go by: nearer the middle than you are,
   and never pressed against a wall. Coming in and going out it takes over a little at a time. */
const PIPE={near:[3.6,.74],mid:[5.2,.64],far:[11,.4],filmer:[4.3,.66]};
function inPipe(shot,view,p,f,course,ground,look,tall){
  const [back,near]=PIPE[view]||PIPE.mid, d=p.s-f.s, k=T.MathUtils.smoothstep(d,2,16)*(1-T.MathUtils.smoothstep(d,f.end-12,f.end+6));
  const mid=course.centre(p.s)+f.x, dx=p.x-f.x, a=look.a+course.turned(p.s)+(p.behind||0), far=(back+(tall?1:0))*Math.cos(look.e);
  const ex=mid+dx*near-Math.sin(a)*far, ez=p.s-Math.cos(a)*far, up=p.y-course.base(p.s);
  const ey=Math.max(course.base(ez)+1.5+up*.55+Math.sin(look.e)*back,ground(ez,ex-course.centre(ez))+.7);
  const mix=(m,n)=>m.map((v,i)=>v+(n[i]-v)*k), nx=Math.sin(p.wall||0), ny=Math.cos(p.wall||0);
  return {...shot,eye:mix(shot.eye,[ex,ey,ez]),at:mix(shot.at,[mid+dx-nx*.8,p.y+ny*.9+.1,p.s+.6]),k:shot.k+(9-shot.k)*k,fov:shot.fov+((tall?68:54)-shot.fov)*k};
}
/* The hands and legs of whoever is behind you with the camera. It goes on after the camera is placed and aimed.
   - They follow you by eye: late when you pop, past you when you land, then back on you.
   - Their knees and their own turns move the lens, and rough snow buzzes through it. In the air there is no buzz, only a slow float.
   - They hit the same landing you did, a moment later, and it goes through their arms.
   `much` is the shake slider: 0 is a camera on rails, 1 is a good filmer, 2 is a wild one. `t` is the time in the ride, so a replay always looks the same. */
// The top half of the slider climbs faster, so the end of it is properly wild.
export const strength=v=>v>1?v**1.7:Math.max(0,v);
/* Riding, you steer by this picture, so the same slider gives far less than it does in a film: 1 is steady hands, 2 is about what a film has at 1.
   `hand` is the sway and knocks, `loose` how late they turn after you, `steady` how closely the camera keeps to its spot (1 is exactly). */
const RIDING=.3;
export const carried=(v,film)=>{const hand=film?v:v*RIDING;return {hand,loose:Math.min(1,hand),steady:film?0:1-Math.min(1,hand*1.6)};};
const sway=(t,a,b,c)=>.6*Math.sin(t*a+c)+.4*Math.sin(t*b+c*2.3), turnTo=a=>Math.atan2(Math.sin(a),Math.cos(a)), nose=new T.Vector3(), UP=new T.Vector3(0,1,0), nudge=new T.Quaternion();
export function makeHand(){
  let last=null, hits=[], was=false, speed=0, float=0;const off=new T.Vector3();
  const h={
    reset(){last=null;hits=[];was=false;off.set(0,0,0);},
    // Before the camera is moved again: take the sway back out, or the next frame would build on it.
    lift(cam){cam.position.sub(off);off.set(0,0,0);},
    step(cam,dt,p,t,{much=1,loose=1}={}){
      const air=p.surface==='air', far=5/Math.max(4,p.v);
      if(last&&(t<last.t-1e-6||t>last.t+.5))h.reset();
      if(!last){speed=p.v;float=air?1:0;was=air;}
      if(dt>0){speed=ease(speed,p.v,4,dt);float=ease(float,air?1:0,5,dt);}
      if(was&&!air&&!p.foot)hits.push([t+far,clamp(p.impact,.2,1)]);
      else if(!was&&air&&p.v>3)hits.push([t+far*.6,-.22]); // their own pop
      const thuds=Math.round(p.thuds||0);if(p.tumble>0&&thuds>(last?.thuds??thuds))hits.push([t+.02,.7*(p.thud||0)]); // the ground shakes a little when you slam
      was=air;hits=hits.filter(([at])=>t<at+1.1);
      cam.getWorldDirection(nose);
      const yaw=Math.atan2(nose.x,nose.z), tilt=Math.asin(clamp(nose.y,-1,1));
      if(!last)last={yaw,tilt,a:0,e:0,va:0,ve:0,ra:0,re:0,t};
      else if(dt>0){
        // How fast you cross their view, and an eye and arm that chase that speed like a spring.
        const ra=clamp(turnTo(yaw-last.yaw)/dt,-3,3), re=clamp((tilt-last.tilt)/dt,-3,3), w=8.5;let left=dt;
        while(left>1e-6){const s=Math.min(left,1/120);left-=s;
          const to=1-Math.exp(-s*9);last.ra+=(ra-last.ra)*to;last.re+=(re-last.re)*to; // what they think you are doing
          last.va+=(-last.a*w*w+1.2*w*(last.ra-last.va))*s;last.a=clamp(last.a+(last.va-ra)*s,-.055,.055);
          last.ve+=(-last.e*w*w+1.2*w*(last.re-last.ve))*s;last.e=clamp(last.e+(last.ve-re)*s,-.055,.055);}
        last.yaw=yaw;last.tilt=tilt;
      }
      last.t=t;last.thuds=thuds;
      const lag=loose*(p.foot?.4:1), go=.3+.7*clamp(speed/16,0,1), on=1-float, m=1.5*much*(p.foot?.6:1);
      let knock=0, drop=0;
      for(const [at,k] of hits){const s=t-at;if(s>0){knock+=k*Math.exp(-6.5*s)*Math.sin(19*s);drop+=k*Math.exp(-6*s)*Math.sin(10*s);}}
      const buzz=on*Math.min(1.5,p.buzz||0);
      const chop=go*on*.0028*(Math.sin(t*15.3)+.6*Math.sin(t*23.7+1)); // their skis on the snow
      const da=last.a*lag+m*(chop*.6+.0085*go*sway(t,2.9,7.3,1)+.0016*buzz*Math.sin(t*41)), de=last.e*lag+m*(chop+.0075*go*sway(t,3.7,9.1,2)+.0022*buzz*Math.sin(t*47+1)-.03*knock);
      const x=m*go*.075*Math.sin(t*2.1+.5), y=m*(go*on*.035*Math.sin(t*4.2+1)-.07*drop);
      off.set(x,0,0).applyQuaternion(cam.quaternion);off.y+=y;cam.position.add(off);
      cam.quaternion.premultiply(nudge.setFromAxisAngle(UP,da));cam.rotateX(de);
      cam.rotateZ(m*(.012*go*sway(t,1.7,5.3,3)+.0015*buzz*Math.sin(t*37)+.012*knock));
    }};
  return h;
}
export function chase(view,p,course,ground,...rest){
  const shot=stand(view,p,course,ground,...rest), f=!p.foot&&course.pipes?.find(f=>p.s>f.s&&p.s<f.s+f.end+6&&Math.abs(p.x-f.x)<f.half+2);
  return f?inPipe(shot,view,p,f,course,ground,rest[2],rest[3]):shot;
}
// Where the chase cameras stand and what they aim at, in world metres.
const ABOVE=.75; // metres
function stand(view,p,course,ground,x,lastAir,look,tall,steady=false,trail=null){
  if(view==='filmer'&&!p.foot)return filmer(p,course,ground,x,lastAir,look,tall,steady,trail);
  const [back0,up,ahead,aimY,k,lens]=SHOT[view]||SHOT.mid, fast=Math.min(1,p.v/24), bend=course.turned(p.s), behind=p.behind||0; // behind: a person's camera comes round after them, not after the trail
  const walks=p.foot&&!(p.sled>0), close=walks?.72:p.sled>0?1.22:1, flat=(back0*close+(tall?.4:0)+fast*1.5*back0/6+Math.min(3,lastAir*.55)), back=flat*Math.cos(look.e);
  const way=bend+behind+(walks?0:(p.turn-behind)*.4)+look.a, lead=ahead*(walks?.3:1)*clamp(1-Math.abs(look.a)/1.1,0,1), sl=course.pitch(p.s+4,p.x);
  let ez=p.s-Math.cos(way)*back, ex=x-Math.sin(way)*back;
  let ey=p.y-sl*back*Math.cos(look.a)*.75+up*close+lastAir*.12+Math.sin(look.e)*flat;
  /* Whoever films you skis in your track. They are still down on the ramp when you leave the lip, up in the air as you come down, and they swing
     out through each turn after you do. How far they stray from the plain spot behind you is limited, so you always see where you are going. */
  const then=steady<1&&!p.foot&&trail?.ago(back);
  if(then){
    const k=(1-steady)*T.MathUtils.smoothstep(p.v,2,7)*clamp(Math.cos(look.a)*1.6-.6,0,1), most=1.1;
    ex+=k*.55*clamp(then[0]-ex,-most,most);ez+=k*.55*clamp(then[2]-ez,-most,most);ey+=k*.8*clamp(then[1]+up+Math.sin(look.e)*flat-ey,-most,most);
  }
  const dip=(1-steady)*(clamp(p.shock,-.6,1)*.09+p.impact*.09-p.ripple*.9);
  ey-=dip;
  ey=Math.max(ey,ground(ez,ex-course.centre(ez))+.7+Math.min(.4,up*.2));
  // Close behind, the lens stays a little above your eyes, or your own back hides what is coming.
  if(view==='near'&&!p.foot)ey=Math.max(ey,p.y+1.64*Math.sqrt(p.tall||1)+ABOVE+Math.min(0,Math.sin(look.e)*flat));
  return {eye:[ex,ey,ez],at:[x+Math.sin(way)*lead,p.y+sl*lead+aimY-dip*.35-Math.min(2.4,lastAir*.42),p.s+Math.cos(way)*lead],k,fov:lens+(tall?12:0)+fast*7};
}
/* Paused. The moment holds still and the camera drifts round it, a little closer than you ride, until you drag it yourself.
   `x` and `y` move the rider off the middle, as a share of the picture, so the menu never covers them. */
export function makeRest(){
  const sway=.045, at=new T.Vector3();let a=0,e=0,r=0,sweep=0,free=false,ox=0,oy=0,look={},way=null;
  return {
    x:0,y:0,idle:0,
    begin(cam,root,p,course){
      const dx=cam.position.x-root.x, dy=cam.position.y-root.y-1, dz=cam.position.z-root.z, far=Math.hypot(dx,dy,dz);
      if(far>1.6&&far<14){a=Math.atan2(dx,dz);e=clamp(Math.asin(clamp(dy/far,-1,1)),.02,.6);r=far;}
      else{a=course.turned(p.s)+(p.behind||0)+Math.PI;e=.25;r=3;} // from inside your own goggles
      sweep=2.1;free=false;look={};way=null;this.idle=0;
    },
    /* Somewhere to go for a while: {r metres away, e how high, front how far round from the rider's face}. Eased, and never after you have turned the camera yourself. */
    aim(o={}){if(o===look)return;look=o;way=o.front??null;},
    turn(dx,dy){a-=dx*.006;e=clamp(e+dy*.005,-.15,1.25);sweep=0;free=true;this.idle=0;},
    zoom(d){r=clamp(r*Math.exp(d*.0012),1.7,11);free=true;this.idle=0;},
    // `still`: someone who asked for less motion gets the finished picture at once. `circle`: how fast the camera goes round you by itself, 1 as usual.
    // At 0 it never goes round, not even the swing to the front when you pause or to the side a menu page likes. It only comes closer or backs off.
    step(cam,root,H,p,course,ground,dt,tall,still,circle=1){
      this.idle+=dt;const k=still?1:1-Math.exp(-dt*1.3), want=look.r?look.r*(tall?1.6:1):tall?8:4.6;
      if(!circle){sweep=0;way=null;}
      if(way!==null){if(!free){const to=course.turned(p.s)+(p.behind||0)+way-a;sweep=Math.atan2(Math.sin(to),Math.cos(to));}way=null;}
      if(!free){r+=(want-r)*k;e+=((look.e??.17)-e)*k;const s=sweep*k;a+=s;sweep-=s;a+=sway*circle*dt;}
      const o=still?1:1-Math.exp(-dt*2.6);ox+=(this.x-ox)*o;oy+=(this.y-oy)*o;
      at.set(root.x,root.y+H*.5,root.z);
      const ex=at.x+Math.sin(a)*Math.cos(e)*r, ez=at.z+Math.cos(a)*Math.cos(e)*r;
      cam.position.set(ex,Math.max(at.y+Math.sin(e)*r,ground(ez,ex-course.centre(ez))+.45),ez);cam.lookAt(at);
      const h=1000, w=h*cam.aspect;cam.setViewOffset(w,h,-ox*w,-oy*h,w,h); // it takes the picture's shape from w and h
      return tall?50:40;
    }
  };
}
/* Through the goggles, live. The head is the rider's own (neck.js), so the view turns when it does and never further.
   Landings and snow chatter are the same as in the trick lessons. */
const V=(...a)=>new T.Vector3(...a), X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1), axis=V(), to=V(), spine=V(), chest=V(), q=new T.Quaternion(), eye=new T.Quaternion(), un=new T.Quaternion(), AROUND=new T.Quaternion().setFromAxisAngle(Y,Math.PI);
const ROOM=.125; // how far the eyes stay from your own legs: the corners of a wide picture start 10 cm out
export const eyes=()=>({glance:null,tails:null,down:0,air:false,t:0,hit:null});
const GLIMPSE=.4; // on steep ground you watch the next two turns, not the far end, so the ski tips and the pole plants are in the picture
/* Your own shoulder, chest and arms belong at the bottom edge of what you see. Two eyes high on a neck look over them, and a head moves the moment
   something is in the way. So whatever part of the jacket is close to the eyes and above LOW gets looked over: first the head comes up, then an arm
   right across the face is passed, and what is left the eyes do, by looking higher. Gloves and skis out in front are further off, and stay as they are. */
const LOW=.56, NEAR=.4;            // 32° below the middle of the picture; how near an arm has to be to get in the way, in metres
const PARTS=[]; // [from, which, to, which, how far along, half as thick (times height), part of the trunk]
PARTS.push(['shoulders',0,'shoulders',1,.5,.09,1]);
for(const i of [0,1])PARTS.push(['shoulders',i,'shoulders',i,0,.07,1],['shoulders',i,'elbows',i,.33,.065,0],['shoulders',i,'elbows',i,.67,.065,0],['elbows',i,'elbows',i,0,.062,0],['elbows',i,'hands',i,.4,.052,0],['hands',i,'hands',i,0,.05,0],['shoulders',i,'hips',i,.3,.085,1],['shoulders',i,'hips',i,.65,.085,1],['hips',i,'hips',i,0,.09,1]);
const part=new T.Vector3(), along=new T.Vector3(), high=new T.Vector3(), ahead_=new T.Vector3(), view_=new T.Matrix4();
function unblock(cam,r,mem,dt){
  const j=r.joints(), H=r.H, hw=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect), slope=Math.tan(LOW), {smoothstep}=T.MathUtils;
  cam.updateMatrixWorld();view_.copy(cam.matrixWorld).invert().multiply(r.body.matrixWorld);
  const seen=PARTS.map(([a,i,b,k,t,thick,trunk])=>{part.copy(j[a][i]).lerp(along.copy(j[b][k]),t).applyMatrix4(view_);return {x:part.x,y:part.y,f:-part.z,thick:thick*H,trunk};});
  // How much a part counts: nothing beside or behind you, nothing once it is an arm's length away.
  const counts=(o,up,on)=>{const f=o.f-on, y=o.y-up, d=Math.hypot(o.x,y,f), wide=Math.asin(Math.min(1,o.thick/Math.max(d,1e-3)));
    return smoothstep(f,-.02,.1)*(1-smoothstep(Math.abs(Math.atan2(o.x,Math.max(f,.01)))-wide,hw*.8,hw*1.1))*(o.trunk?1:1-smoothstep(d,NEAR*.24*H+.17,NEAR*.24*H+.4));};
  let up=0;for(const o of seen)up=Math.max(up,(o.y+o.thick+slope*Math.max(0,o.f))*counts(o,0,0));
  up=Math.min(up,.13*H);
  const over=(o,on)=>(o.y-up+o.thick+slope*Math.max(0,o.f-on))*counts(o,up,on);
  let on=0;for(const o of seen)if(!o.trunk){const d=Math.hypot(o.x,o.y-up,o.f)-o.thick;on=Math.max(on,(o.f+o.thick+.09)*Math.max(smoothstep(over(o,0),.1,.25)*(1-smoothstep(o.f,.24,.36)),1-smoothstep(d,.05,.13)));}
  let tip=0;for(const o of seen){const f=o.f-on, d=Math.hypot(o.y-up,f);tip=Math.max(tip,(Math.atan2(o.y-up,Math.max(f,.02))+Math.asin(Math.min(1,o.thick/Math.max(d,1e-3)))+LOW)*counts(o,up,on));}
  tip=Math.min(tip,.75);
  mem.up=ease(mem.up??up,up,12,dt);mem.on=ease(mem.on??on,on,on>(mem.on||0)?30:9,dt);mem.tip=ease(mem.tip??tip,tip,10,dt);
  cam.position.addScaledVector(high.set(0,1,0).applyQuaternion(cam.quaternion),mem.up).addScaledVector(ahead_.set(0,0,-1).applyQuaternion(cam.quaternion),mem.on);
  cam.rotateX(mem.tip);
}
export function firstPerson(cam,r,p,course,look,mem,dt,steady=false,much=steady?0:1){
  dt=Math.max(0,dt);
  const air=p.surface==='air'&&!p.slip, bend=course.turned(p.s);
  mem.t+=dt;if(mem.hit)mem.hit.s+=dt;
  const felt=reaches(p); // soft knees keep the picture steady, straight ones let it shake (tremor.js)
  if(mem.air&&!air)mem.hit={s:.001,k:clamp(p.impact*felt.hit,.12,1)};
  {const n=Math.round(p.thuds||0);if(p.tumble>0&&n>(mem.thuds??n))mem.hit={s:.001,k:clamp(.25+.75*(p.thud||0),0,1)};mem.thuds=n;}
  // Each chop turn comes down with a small knock.
  {const n=p.chop>.4&&!p.rail?landings(p.chopT||0):0;if(n>(mem.chops||0)&&mem.chops&&!(mem.hit?.s<.35))mem.hit={s:.001,k:.16+.12*(1-(p.soft||0))};mem.chops=n;}
  mem.air=air;
  // A tall phone picture is narrow, so the eyes go on past the nose until the hill comes into it.
  const wide=Math.atan(Math.tan(cam.fov*Math.PI/360)*cam.aspect), more=clamp(Math.PI-REACH-.7*wide,0,.45), short=p.head&&!p.foot?p.head.goal-p.neck:0;
  const glance=Math.abs(p.neck)>1.6&&short*p.neck>0?clamp(short,-more,more):0;
  mem.glance=ease(mem.glance??glance,glance,9,dt);
  const neck=p.foot?look.a:clamp(p.neck+mem.glance+look.a,-REACH-.45,REACH+.45);
  const behind=p.foot?0:T.MathUtils.smoothstep(Math.abs(p.neck),1.8,2.4);
  // A landscape lens needs more downward pitch to catch the tails while riding switch.
  const tails=!r.board&&!air?.245*behind*T.MathUtils.smoothstep(cam.aspect,.62,1.4):0;
  mem.tails=ease(mem.tails??tails,tails,8,dt);
  mem.wall=ease(mem.wall??0,p.wall||0,12,dt);const up=Math.abs(mem.wall)>.01, tilt=p.sled>0?p.sledP*.7:p.foot?0:Math.atan(course.pitch(p.s+3,p.x))*Math.cos(mem.wall)*(p.peek?Math.cos(p.yaw+front(p)+p.neck-p.turn):1), over=Math.abs(p.pitch);
  mem.down=ease(mem.down,(air?-.34:p.foot?p.act?p.act===2?p.actT<.8?-.85:-.3:p.actT<.5?-.66:-.3:p.fly>0?-.34:p.sled>0?-.34:-.14-.12*Math.abs(p.stepping||0):-.27-GLIMPSE*(p.chop||0)-(r.board?.18:.1)*inDeep(p))+tilt*(air?.8:1),6,dt);
  eye.setFromAxisAngle(Y,bend);
  if(up)eye.multiply(q.setFromAxisAngle(Z,mem.wall*.82)); // on the wall of a halfpipe the hill is beside you
  if(air)eye.multiply(q.setFromAxisAngle(axis.set(Math.cos(p.axis),0,Math.sin(p.axis)),p.pitch*T.MathUtils.lerp(.55,1,T.MathUtils.smoothstep(over,1.2,2.2))));
  else if(!steady)eye.multiply(q.setFromAxisAngle(Z,(p.rail?-p.tip*.34:-(p.roll??p.edge)*.85)*.32));
  eye.multiply(q.setFromAxisAngle(Y,(p.sled>0?p.yaw:p.foot?0:p.yaw+front(p))+neck)).multiply(AROUND).multiply(q.setFromAxisAngle(X,mem.down-.12*behind-mem.tails+look.e));
  cam.quaternion.copy(eye);
  r.head.updateWorldMatrix(true,false);
  cam.position.copy(r.head.localToWorld(to.set(0,.005*r.H,.074*r.H)));
  // Looking over a shoulder, a head cranes up and out past it, or the jacket fills the picture.
  const m=r.head.parent.matrixWorld;to.set(0,0,-1).applyQuaternion(eye);
  const k=T.MathUtils.smoothstep(chest.set(0,0,1).transformDirection(m).angleTo(to),.9,1.8)*r.H;
  // Looking right behind it leans off that shoulder instead. Helmet footage of people skiing switch shows the same things low in one corner:
  // the arm held out, the glove with its pole, and the tails of the skis.
  cam.position.addScaledVector(to,.15*(1-behind)*k).addScaledVector(spine.set(0,1,0).transformDirection(m),T.MathUtils.lerp(.13,.11,behind)*k).addScaledVector(axis.set(1,0,0).applyQuaternion(eye),-.10*r.H*behind*Math.sign(p.neck));
  // Heads stay level while the body leans, so a shoulder can come up into the picture. You hold your head clear of it, as anyone would.
  {const j=r.joints();un.copy(eye).invert();let lift=0;
    for(const at of j.shoulders){to.copy(at).applyMatrix4(r.body.matrixWorld).sub(cam.position).applyQuaternion(un);const far=-to.z+.05*r.H;lift=Math.max(lift,(to.y+.075*r.H+.75*Math.max(0,far))*T.MathUtils.smoothstep(far,0,.1*r.H));}
    lift=clamp(lift,0,T.MathUtils.lerp(.12,.07,behind)*r.H);mem.lift=ease(mem.lift??lift,lift,10,dt);cam.position.addScaledVector(to.set(0,1,0).applyQuaternion(eye),mem.lift);cam.rotateX(-.6*mem.lift*behind);}
  // In deep snow you peer over your own chest at your tips.
  mem.peer=ease(mem.peer??0,p.foot||up?0:inDeep(p),4,dt);if(mem.peer>.001)cam.position.addScaledVector(to.set(0,0,-1).applyQuaternion(eye).setY(0).normalize(),(r.board?.15:.11)*r.H*mem.peer);
  if(!(p.tumble>0||p.seat>0))unblock(cam,r,mem,dt);
  r.clear(cam.position,ROOM);
  r.inside(true); // Keep the same mask through switch, including during replay cuts.
  // Going down, the world tips with you, about half of what it really does so nobody feels sick, and your eyes stay out of the snow.
  if(p.tumble>0||p.seat>0){
    const o=rolled(p);if(!steady&&o){cam.rotateX(-.55*Math.sin(o));cam.rotateZ(.4*p.fallSide*Math.sin(o*.5)**2);}
    // Upside down, your chest and legs hang where you are looking, so the eyes go out in front of whatever part is foremost.
    // The same while you get up with your back to the way you look: with your hips ahead of your eyes you would see down your own collar.
    {const J=r.joints(), ahead=at=>to.copy(at).applyMatrix4(r.body.matrixWorld).sub(cam.position).dot(axis);axis.set(0,0,-1).applyQuaternion(cam.quaternion).setY(0).normalize();
      const past=p.tumble>0?T.MathUtils.smoothstep(Math.max(...J.hips.map(ahead))/r.H,-.14,-.02):0, by=Math.max(past,o?T.MathUtils.smoothstep(Math.sin(o*.5)**2,0,.35):0);
      if(by>0){let far=0;for(const list of [J.shoulders,J.hips,J.knees,J.feet,J.elbows,J.hands])for(const at of list)far=Math.max(far,ahead(at));cam.position.addScaledVector(axis,(far+.16*r.H)*by);}}
    cam.position.y=Math.max(cam.position.y,course.height(p.s,p.x)+(course.snow(p.s,p.x)>.5?.44:.22));
  }
  if(much>0){
    cam.position.y+=p.ripple*.42*much;
    cam.rotateZ(clamp(p.runners[0].y-p.runners[1].y,-.02,.02)*.19*much);
    shake(cam,{much,t:mem.t,buzz:air||p.foot?0:Math.min(1.6,p.buzz*felt.buzz),hits:mem.hit?[mem.hit]:[],step:p.foot&&p.v>.2?p.stride:0});
  }
  if(p.tumble>0)cam.position.y=Math.max(cam.position.y,course.height(p.s,p.x)+.22); // a slam never knocks your eyes under the snow
  cam.updateMatrixWorld();
}

/* Motion blur the way a camera makes it: the shutter stays open for a moment, so whatever crosses the picture in that time leaves a
   streak as long as it really moved. Every pixel's depth says where it is in the world, and last frame's camera says where it was.
   Snow by your feet streaks, far peaks stay still, and a rider you follow stays sharp while a spin smears the limbs. */
const SHUTTER=1/60;
export const MOVERS=4;
/* Riders move on their own, so where a point on one was last frame depends on the rider as well as the camera. Shared with the action camera. */
export const MOVED=`
      uniform mat4 moved[${MOVERS}];
      uniform vec4 ball[${MOVERS}], level[${MOVERS}];
      vec3 movedBack(vec3 here){
        for(int i=0;i<${MOVERS};i++){
          if(ball[i].w<=0.)continue;
          float in_=(1.-smoothstep(ball[i].w*.9,ball[i].w,distance(here,ball[i].xyz)))*smoothstep(.012,.05,dot(here,level[i].xyz)+level[i].w);
          if(in_>0.)return mix(here,(moved[i]*vec4(here,1.)).xyz,in_);
        }
        return here;
      }`;
export function makeMovers(){
  const some=C=>({value:Array.from({length:MOVERS},()=>new C())}), uniforms={ball:some(T.Vector4),level:some(T.Vector4),moved:some(T.Matrix4)};
  const last=new WeakMap(), m=new T.Matrix4(), shift=new T.Matrix4(), c=new T.Vector3(), foot=new T.Vector3();
  return {uniforms,
    // Everything is measured from `at`, where the camera is now.
    set(riders,at){
      shift.makeTranslation(at.x,at.y,at.z);
      for(let i=0;i<MOVERS;i++){
        const b=riders[i], ball=uniforms.ball.value[i];ball.w=0;
        if(!b||!last.has(b.r))continue;
        b.r.body.getWorldPosition(c);b.r.root.getWorldPosition(foot);
        ball.set(c.x-at.x,c.y-at.y,c.z-at.z,b.r.H*.86);
        uniforms.level.value[i].set(b.up.x,b.up.y,b.up.z,b.air?99:b.up.dot(at)-b.up.dot(foot));
        // world now, back to the rider's own frame, out to where that frame was
        uniforms.moved.value[i].copy(m.copy(b.r.spin.matrixWorld).invert()).premultiply(last.get(b.r)).multiply(shift).premultiply(m.makeTranslation(-at.x,-at.y,-at.z));
      }
    },
    keep(riders){for(const b of riders){if(!last.has(b.r))last.set(b.r,new T.Matrix4());last.get(b.r).copy(b.r.spin.matrixWorld);}}
  };
}
export function exposure(p,steady=false){
  if(steady||p.foot||p.fix)return 0;
  return p.surface==='air'?1:clamp((p.v-1)/3,0,1);
}
export const GRADES=['natural','film','dusk','mono'];
/* `gate(scene,cam)` says whether everything in the picture is ready to be drawn (ready.js). If not, the last picture stays. */
export function makeLens(gl,gate=null){
  const rich=makeRich(gl);
  const size=new T.Vector2(), screen=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1), movers=makeMovers(), goggles=makeGoggles(gl), sight=makeSight(gl);
  const uniforms={image:{value:null},depth:{value:null},back:{value:new T.Matrix4()},before:{value:new T.Matrix4()},away:{value:new T.Vector3()},focus:{value:5},aperture:{value:0},grade:{value:0},reach:{value:0},aspect:{value:1},range:{value:new T.Vector2()},rider:{value:new T.Vector3()},shade:{value:null},glare:{value:null},...movers.uniforms,...goggles.uniforms,...sight.uniforms};
  const paint=(...kinds)=>new T.ShaderMaterial({
    uniforms,defines:Object.fromEntries(kinds.filter(Boolean).map(k=>[k,1])),depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`precision highp float;
      uniform sampler2D image;
      uniform highp sampler2D depth;
      uniform mat4 back, before;${MOVED}
      uniform vec3 rider;
      uniform vec2 range;
      uniform float reach, aspect, focus, aperture;
      uniform int grade;
      varying vec2 v;
      #ifdef RICH
      ${LAID}
      #endif
      #ifdef SIGHT${SIGHT}
      #else
      vec4 picture(vec2 u){return texture2D(image,u);}
      #endif
      #ifdef GOGGLES${GLASS}${FRAMES}
      #endif
      float metres(float d){return range.x*range.y/(range.y-d*(range.y-range.x));}
      void main(){
        vec2 at=v;
        #ifdef SIGHT
        vec2 g=aimed(v);float o=past(g);at=clamp(g*.5+.5,0.,1.);
        #endif
        float d=texture2D(depth,at).r;
        vec4 q=back*vec4(vec3(at,d)*2.-1.,1.);
        vec3 here=q.xyz/q.w, was=movedBack(here); // measured from the camera
        vec4 p=before*vec4(was,1.);
        vec2 streak=p.w>.01?(at-(p.xy/p.w*.5+.5))*reach:vec2(0.);
        float size=length(streak*vec2(aspect,1.));
        streak*=min(1.,.07/max(size,1e-5));
        vec4 c=texture2D(image,at);
        if(size>.0012){
          float mine=metres(d), jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5, sum=1.;
          for(int i=0;i<8;i++){
            vec2 u=at+streak*((float(i)+.5+jitter*.9)/8.-.5);
            // Snow streaking past behind the rider must not pick up the colours of the jacket.
            float w=1.;
            if(distance(u*vec2(aspect,1.),rider.xy)<rider.z&&metres(texture2D(depth,u).r)<mine*.88)w=0.;
            c+=texture2D(image,u)*w;sum+=w;
          }
          c/=sum;
        }
        #ifdef FILM
        /* A wide open lens: what is nearer or further than you goes soft, by as much as real glass would soften it. */
        float mine=metres(d), soft=aperture*min(1.,abs(mine-focus)/mine);
        if(soft>.0012){
          float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), sum=.35;
          c*=.35;
          for(int i=0;i<40;i++){
            float r=sqrt((float(i)+.5)/40.), a=turn+float(i)*2.39996;
            vec2 u=v+vec2(cos(a)/aspect,sin(a))*r*soft;
            float there=metres(texture2D(depth,u).r);
            // You are sharp, so your jacket must not bleed into the hill behind you.
            float w=there<mine*.9?clamp(aperture*abs(there-focus)/there/max(r*soft,1e-4),0.,1.):1.;
            vec4 k=texture2D(image,u);w*=1.+2.*smoothstep(.75,1.,min(k.r,k.b));
            c+=k*w;sum+=w;
          }
          c/=sum;
        }
        #endif
        #ifdef RICH
        c.rgb=laid(c.rgb,at);
        #endif
        #ifdef SIGHT
        if(o>0.)c.rgb=mix(c.rgb,wide(g),o);
        #endif
        #ifdef GOGGLES
        #ifdef FRAMES
        c.rgb=through(c.rgb);
        #else
        c.rgb=glass(c.rgb);
        #endif
        #endif
        gl_FragColor=vec4(c.rgb,1.);
        #include <colorspace_fragment>
        #ifdef RICH
        gl_FragColor.rgb=toned(clamp(gl_FragColor.rgb,0.,1.));
        #endif
        #ifdef FILM
        if(grade>0){
          vec3 g=gl_FragColor.rgb;float l=dot(g,vec3(.3,.59,.11)), edge=dot(v-.5,v-.5);
          if(grade==1)g=mix(vec3(l),g,.9)*vec3(1.03,1.,.95)+vec3(.0,.012,.03)*(1.-l);
          else if(grade==2)g=mix(vec3(l),g,.82)*mix(vec3(.36,.46,.78),vec3(1.02,.88,.74),smoothstep(.35,1.,l));
          else g=vec3(l);
          g=mix(g,g*g*(3.-2.*g),grade==3?.75:.4);
          gl_FragColor.rgb=g*(1.-edge*(grade==2?.7:.42));
        }
        #endif
      }`
  });
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),paint('')), plain=sheet.material;screen.add(sheet);
  const mats={'':plain}, matOf=(kind,more,low)=>mats[kind+(more?'+':'')+(low?'_':'')]||=paint(kind,kind==='FRAMES'&&'GOGGLES',more&&'RICH',low&&'SIGHT');let plainOnly=!(gl.extensions?.has('EXT_color_buffer_float')||gl.extensions?.has('EXT_color_buffer_half_float'));
  /* A phone's graphics card can turn a shader down, and then the whole picture is black. If that happens, that look is left out from then on. */
  const refused=new Set(), works=mat=>{
    if(refused.has(mat))return false;
    if(gl.properties?.get(mat).currentProgram?.diagnostics?.runnable!==false)return true;
    console.warn('This device can’t draw the lens effect, so it is left out.');refused.add(mat);return false;
  };
  const was=new T.Matrix4(), seen=new T.Matrix4(), shift=new T.Matrix4(), m=new T.Matrix4(), c=new T.Vector3();
  let target, fresh=false;
  /* riders: [{r, air, up}], you first. `dt` is the time since the last picture, and `cut` says the camera jumped, so there is no movement to show.
     `worn` is what you look through, if anything: {o, me, every, see}, see goggles.js. `open` is how long the shutter stays open, if a replay sets it.
     `look` is how a replay is filmed: {grade, soft, focus}. `edge` is how much of your own body to take in, 0 to 1, see sight.js. */
  const lens=(scene,cam,amount,riders=[],dt=1/60,cut=false,worn=null,look=null,open=null,level=0,edge=0)=>{
    if(plainOnly)level=0;
    cam.updateMatrixWorld();
    seen.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const ready=fresh&&!cut&&amount>.02&&dt>0;
    if(look&&!look.soft&&!(GRADES.indexOf(look.grade)>0))look=null;
    let glassy=worn&&(worn.see&&(worn.see.kind||worn.see.peak||worn.see.chin)?'FRAMES':'GOGGLES');if(worn&&refused.has(mats[glassy]))worn=null;
    if(look&&refused.has(mats.FILM))look=null;
    if(look||refused.has(matOf(worn?glassy:'',level,true)))edge=0;
    const mat=matOf(worn?glassy:look?'FILM':'',level,edge>0);
    if(!ready&&!worn&&!look&&!level&&!edge&&!lens.steady||refused.has(mat)){if(gate&&!gate(scene,cam))return;gl.render(scene,cam);}
    else {
      sheet.material=mat;
      if(look){
        // The blur disc of a full frame camera at f/1.8, as a share of the picture's height.
        const F=.012/Math.tan(cam.fov*Math.PI/360);uniforms.focus.value=look.focus;uniforms.grade.value=Math.max(0,GRADES.indexOf(look.grade));
        uniforms.aperture.value=look.soft?Math.min(.022,F*F/1.8/Math.max(.5,look.focus-F)/.024/2):0;
      }
      gl.getDrawingBufferSize(size);
      // The full picture needs room for light brighter than white.
      const deep=level;if(target&&target.deep!==deep){target.depthTexture.dispose();target.dispose();target=null;}
      if(!target){
        target=new T.WebGLRenderTarget(size.x,size.y,{samples:Math.min(level>1?4:2,gl.capabilities.maxSamples),...deep?{type:T.HalfFloatType}:{colorSpace:T.SRGBColorSpace},depthTexture:new T.DepthTexture(size.x,size.y,T.UnsignedIntType)});
      }
      target.deep=deep;target.setSize(size.x,size.y);
      gl.setRenderTarget(target);if(gate&&!gate(scene,cam)){gl.setRenderTarget(null);return;}gl.render(scene,cam);gl.setRenderTarget(null);
      if(level){const o=rich.work(target,cam,level);uniforms.shade.value=o.shade;uniforms.glare.value=o.glare;}
      if(edge)sight.set(scene,cam,edge,size.y,deep);
      if(worn)goggles.set(scene,cam,worn.o,worn.me,worn.every,cut||!worn.moving,worn.wet,worn.see);
      const at=cam.position;
      shift.makeTranslation(at.x,at.y,at.z);
      uniforms.before.value.multiplyMatrices(was,shift);
      uniforms.back.value.multiplyMatrices(seen,shift).invert();
      uniforms.image.value=target.texture;uniforms.depth.value=target.depthTexture;
      uniforms.reach.value=ready?amount*Math.min(1.2,(open??SHUTTER)/dt):0;uniforms.aspect.value=cam.aspect;uniforms.range.value.set(cam.near,cam.far);
      uniforms.rider.value.set(0,0,0);
      if(riders[0]){const r=riders[0].r;r.body.getWorldPosition(c);const z=-c.clone().applyMatrix4(m.copy(cam.matrixWorldInverse)).z;if(z>.6){const p=c.clone().project(cam);uniforms.rider.value.set((p.x*.5+.5)*cam.aspect,p.y*.5+.5,r.H*.9*cam.projectionMatrix.elements[5]*.5/z);}}
      movers.set(riders,at);
      gl.render(screen,camera);
      if(!works(mat)){if(level)plainOnly=true;gl.render(scene,cam);}
    }
    was.copy(seen);fresh=true;
    movers.keep(riders);
  };
  lens.steady=false; // always by way of the target: going back and forth would need every program twice
  lens.target=()=>target||null;return lens;
}
