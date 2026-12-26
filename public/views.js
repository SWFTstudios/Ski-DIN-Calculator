/* Cameras for Free Ride: first person, near, middle and far. The action camera is in actionview.js. `look` is where you are turning your eyes with the
   arrows or the mouse: a is left and right, e is up and down. */
import {over as rolled} from './moves.js';
import * as T from './vendor/three-0.170.0.module.min.js';
import {REACH,front} from './neck.js';
import {along as alongRail,beside as besideRail} from './freeride.js';
import {shake} from './headcam.js';
import {GLASS,makeGoggles} from './goggles.js';
import {LAID,makeRich} from './rich.js';
export const VIEWS=['eye','near','mid','far','action'];
const clamp=T.MathUtils.clamp, ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
//            back  up   aim ahead, aim height, follow speed, lens
const SHOT={near:[3.5,1.35,4,1.1,17,54], mid:[6,2.15,5,1.15,10,48], far:[11.5,4.3,7,1,9,46]};

export function makeLook(){
  const look={a:0,e:0,x:0,y:0,idle:9,home:false};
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
  return look;
}
/* Someone riding behind you with a camera. They go over everything you went over, a moment later: still down on the ramp when you leave
   the lip, so the lens looks up at you against the sky, then in the air themselves, looking down on you as you land.
   This remembers the line you took, and how late the hand holding the camera is in tilting after you. */
export function makeFollower(){
  let log=[];
  const f={tilt:null,
    reset(){log=[];f.tilt=null;},
    step(dt,p){
      while(log.length&&log.at(-1)[0]>p.s-.02)log.pop();
      if(log.length&&p.s-log.at(-1)[0]>4)log=[]; // moved somewhere else
      log.push([p.s,p.y]);if(log.length>400)log.splice(0,100);
      const to=tilting(p);
      f.tilt=f.tilt===null?to:ease(f.tilt,to,p.surface==='air'?7:4.5,dt);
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
  const speed=clamp(p.v/24,0,1), a=course.turned(p.s)+look.a+.24+side*1.12, mix=T.MathUtils.lerp;
  const distance=mix(tall?4:3.9,tall?4.1:3.35,side)+speed*.42+Math.min(lastAir*.24,.8);
  const flat=distance*Math.cos(look.e);
  let ex=x-flat*Math.sin(a), ez=p.s-flat*Math.cos(a);
  const under=(s,x)=>ground(s,x-course.centre(s)), floor=under(ez,ex);
  const dip=steady?0:p.impact*.14+p.ripple*.45;
  // Their height is yours when you were there. Without a memory of it, work your flight backwards until it meets the snow.
  const off=course.open?-flat*Math.cos(look.a+.24+side*1.12):ez-p.s, t=-off/Math.max(3,p.v*Math.cos(p.turn));
  if(course.open)trail=null; // it remembers your height by `s`, which only works when every metre of s is ridden once
  const line=trail?.at(ez)??(p.surface==='air'?Math.max(under(ez,x),p.y-(p.vy||0)*t-4.905*t*t):under(ez,x));
  const behind=clamp(line,p.y-2.6,p.y+2.6)+1.12;
  const beside=p.y+.26+off*course.pitch(p.s)-dip-Math.min(.8,lastAir*.25);
  let ey=Math.max(floor+.52,mix(behind,beside,side)+Math.sin(look.e)*distance);
  const lead=(1.45-1.22*side)*clamp(1-Math.abs(look.a),0,1);
  // A hand is never quite still, and less so on rough snow. It goes by distance, so a replay looks the same every time.
  const shake=steady?0:(p.surface==='air'?.6:1)*speed*(1-side), n=p.s;
  ex+=shake*(.035*Math.sin(n*.31)+.018*Math.sin(n*.83+1));ey+=shake*(.028*Math.sin(n*.47+2)+.012*Math.sin(n*1.3));
  const tilt=(trail?.tilt??tilting(p))*(1-side)*(tall?1:.7);
  // Off a jump the aim stays on you, not on the slope ahead.
  const slope=p.surface==='air'?0:course.pitch(p.s)*lead;
  return {eye:[ex,ey,ez],at:[x+(course.open?Math.sin(p.base):course.bend(p.s))*lead,p.y+.92+mix(slope,course.pitch(p.s)*lead,side)+tilt-dip*.22,p.s+lead*(course.open?Math.cos(p.base):1)],
    k:12,fov:mix(tall?64:52,tall?76:60,Math.min(1,side*3))+speed*4,roll:shake*(.016*Math.sin(n*.19)+.008*Math.sin(n*.55+.7))};
}
/* In a halfpipe the friend with the camera rides down the floor behind you and looks up as you go by: nearer the middle than you are,
   and never pressed against a wall. Coming in and going out it takes over a little at a time. */
const PIPE={near:[3.6,.74],mid:[5.2,.64],far:[11,.4],filmer:[4.3,.66]};
function inPipe(shot,view,p,f,course,ground,look,tall){
  const [back,near]=PIPE[view]||PIPE.mid, d=p.s-f.s, k=T.MathUtils.smoothstep(d,2,16)*(1-T.MathUtils.smoothstep(d,f.end-12,f.end+6));
  const mid=course.centre(p.s)+f.x, dx=p.x-f.x, a=look.a+course.turned(p.s), far=(back+(tall?1:0))*Math.cos(look.e);
  const ex=mid+dx*near-Math.sin(a)*far, ez=p.s-Math.cos(a)*far, up=p.y-course.base(p.s);
  const ey=Math.max(course.base(ez)+1.5+up*.55+Math.sin(look.e)*back,ground(ez,ex-course.centre(ez))+.7);
  const mix=(m,n)=>m.map((v,i)=>v+(n[i]-v)*k), nx=Math.sin(p.wall||0), ny=Math.cos(p.wall||0);
  return {...shot,eye:mix(shot.eye,[ex,ey,ez]),at:mix(shot.at,[mid+dx-nx*.8,p.y+ny*.9+.1,p.s+.6]),k:shot.k+(9-shot.k)*k,fov:shot.fov+((tall?68:54)-shot.fov)*k,roll:(shot.roll||0)*(1-k)};
}
export function chase(view,p,course,ground,...rest){
  const shot=stand(view,p,course,ground,...rest), f=!p.foot&&course.pipes?.find(f=>p.s>f.s&&p.s<f.s+f.end+6&&Math.abs(p.x-f.x)<f.half+2);
  return f?inPipe(shot,view,p,f,course,ground,rest[2],rest[3]):shot;
}
// Where the chase cameras stand and what they aim at, in world metres.
function stand(view,p,course,ground,x,lastAir,look,tall,steady=false,trail=null){
  if(view==='filmer'&&!p.foot)return filmer(p,course,ground,x,lastAir,look,tall,steady,trail);
  const [back0,up,ahead,aimY,k,lens]=SHOT[view]||SHOT.mid, fast=Math.min(1,p.v/24), bend=course.turned(p.s);
  const close=p.foot?.72:1, flat=(back0*close+(tall?.4:0)+fast*1.5*back0/6+Math.min(3,lastAir*.55)), back=flat*Math.cos(look.e);
  const way=bend+(p.foot?0:p.turn*.4)+look.a, lead=ahead*(p.foot?.3:1)*clamp(1-Math.abs(look.a)/1.1,0,1), sl=course.pitch(p.s+4);
  const ez=p.s-Math.cos(way)*back, ex=x-Math.sin(way)*back;
  let ey=p.y-sl*back*Math.cos(look.a)*.75+up*close+lastAir*.12+Math.sin(look.e)*flat;
  const dip=steady?0:clamp(p.shock,-.6,1)*.09+p.impact*.09-p.ripple*.9;
  ey-=dip;
  ey=Math.max(ey,ground(ez,ex-course.centre(ez))+.7+Math.min(.4,up*.2));
  return {eye:[ex,ey,ez],at:[x+Math.sin(way)*lead,p.y+sl*lead+aimY-dip*.35-Math.min(2.4,lastAir*.42),p.s+Math.cos(way)*lead],k,fov:lens+(tall?12:0)+fast*7};
}
/* Through the goggles, live. The head is the rider's own (neck.js), so the view turns when it does and never further.
   Landings and snow chatter are the same as in the trick lessons. */
const V=(...a)=>new T.Vector3(...a), X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1), axis=V(), to=V(), spine=V(), chest=V(), q=new T.Quaternion(), eye=new T.Quaternion(), un=new T.Quaternion(), AROUND=new T.Quaternion().setFromAxisAngle(Y,Math.PI);
const ROOM=.125; // how far the eyes stay from your own legs: the corners of a wide picture start 10 cm out
export const eyes=()=>({glance:null,tails:null,down:0,air:false,t:0,hit:null});
export function firstPerson(cam,r,p,course,look,mem,dt,steady=false){
  dt=Math.max(0,dt);
  const air=p.surface==='air'&&!p.slip, bend=course.turned(p.s);
  mem.t+=dt;if(mem.hit)mem.hit.s+=dt;
  if(mem.air&&!air)mem.hit={s:.001,k:clamp(p.impact,.15,1)};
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
  mem.wall=ease(mem.wall??0,p.wall||0,12,dt);const up=Math.abs(mem.wall)>.01, tilt=p.foot?0:Math.atan(course.pitch(p.s+3))*Math.cos(mem.wall), over=Math.abs(p.pitch);
  mem.down=ease(mem.down,(air?-.34:p.foot?-.14:-.27)+tilt*(air?.8:1),6,dt);
  eye.setFromAxisAngle(Y,bend);
  if(up)eye.multiply(q.setFromAxisAngle(Z,mem.wall*.82)); // on the wall of a halfpipe the hill is beside you
  if(air)eye.multiply(q.setFromAxisAngle(axis.set(Math.cos(p.axis),0,Math.sin(p.axis)),p.pitch*T.MathUtils.lerp(.55,1,T.MathUtils.smoothstep(over,1.2,2.2))));
  else if(!steady)eye.multiply(q.setFromAxisAngle(Z,(p.rail?-p.tip*.34:-(p.roll??p.edge)*.85)*.32));
  eye.multiply(q.setFromAxisAngle(Y,(p.foot?0:p.yaw+front(p))+neck)).multiply(AROUND).multiply(q.setFromAxisAngle(X,mem.down-.12*behind-mem.tails+look.e));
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
  r.clear(cam.position,ROOM);
  r.inside(true); // Keep the same mask through switch, including during replay cuts.
  // Going down, the world tips with you, about half of what it really does so nobody feels sick, and your eyes stay out of the snow.
  if(p.tumble>0||p.seat>0){
    const o=rolled(p);if(!steady&&o){cam.rotateX(-.55*Math.sin(o));cam.rotateZ(.4*p.fallSide*Math.sin(o*.5)**2);}
    // Upside down, your chest and legs hang where you are looking, so the eyes go out in front of whatever part is foremost.
    if(o){const J=r.joints();axis.set(Math.sin(p.turn),0,Math.cos(p.turn));let far=0;
      for(const list of [J.shoulders,J.hips,J.knees,J.feet,J.elbows,J.hands])for(const at of list)far=Math.max(far,to.copy(at).applyMatrix4(r.body.matrixWorld).sub(cam.position).dot(axis));
      cam.position.addScaledVector(axis,(far+.16*r.H)*T.MathUtils.smoothstep(Math.sin(o*.5)**2,0,.35));}
    cam.position.y=Math.max(cam.position.y,course.height(p.s,p.x)+(course.snow(p.s,p.x)>.5?.44:.22));
  }
  if(!steady){
    cam.position.y+=p.ripple*.42;
    cam.rotateZ(clamp(p.runners[0].y-p.runners[1].y,-.02,.02)*.19);
    shake(cam,{t:mem.t,buzz:air||p.foot?0:p.buzz,hits:mem.hit?[mem.hit]:[],step:p.foot&&p.v>.2?p.stride:0});
  }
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
export function makeLens(gl){
  const rich=makeRich(gl);
  const size=new T.Vector2(), screen=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1), movers=makeMovers(), goggles=makeGoggles(gl);
  const uniforms={image:{value:null},depth:{value:null},back:{value:new T.Matrix4()},before:{value:new T.Matrix4()},away:{value:new T.Vector3()},focus:{value:5},aperture:{value:0},grade:{value:0},reach:{value:0},aspect:{value:1},range:{value:new T.Vector2()},rider:{value:new T.Vector3()},shade:{value:null},glare:{value:null},...movers.uniforms,...goggles.uniforms};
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
      #ifdef GOGGLES${GLASS}
      #endif
      float metres(float d){return range.x*range.y/(range.y-d*(range.y-range.x));}
      void main(){
        float d=texture2D(depth,v).r;
        vec4 q=back*vec4(vec3(v,d)*2.-1.,1.);
        vec3 here=q.xyz/q.w, was=movedBack(here); // measured from the camera
        vec4 p=before*vec4(was,1.);
        vec2 streak=p.w>.01?(v-(p.xy/p.w*.5+.5))*reach:vec2(0.);
        float size=length(streak*vec2(aspect,1.));
        streak*=min(1.,.07/max(size,1e-5));
        vec4 c=texture2D(image,v);
        if(size>.0012){
          float mine=metres(d), jitter=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5, sum=1.;
          for(int i=0;i<8;i++){
            vec2 u=v+streak*((float(i)+.5+jitter*.9)/8.-.5);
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
        c.rgb=laid(c.rgb,v);
        #endif
        #ifdef GOGGLES
        c.rgb=glass(c.rgb);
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
  const mats={'':plain}, matOf=(kind,more)=>mats[kind+(more?'+':'')]||=paint(kind,more&&'RICH');let plainOnly=!(gl.extensions?.has('EXT_color_buffer_float')||gl.extensions?.has('EXT_color_buffer_half_float'));
  /* A phone's graphics card can turn a shader down, and then the whole picture is black. If that happens, that look is left out from then on. */
  const refused=new Set(), works=mat=>{
    if(refused.has(mat))return false;
    if(gl.properties?.get(mat).currentProgram?.diagnostics?.runnable!==false)return true;
    console.warn('This device can’t draw the lens effect, so it is left out.');refused.add(mat);return false;
  };
  const was=new T.Matrix4(), seen=new T.Matrix4(), shift=new T.Matrix4(), m=new T.Matrix4(), c=new T.Vector3();
  let target, fresh=false;
  /* riders: [{r, air, up}], you first. `dt` is the time since the last picture, and `cut` says the camera jumped, so there is no movement to show.
     `worn` is what you look through, if anything: {o, me, every}, see goggles.js. `open` is how long the shutter stays open, if a replay sets it.
     `look` is how a replay is filmed: {grade, soft, focus}. */
  return (scene,cam,amount,riders=[],dt=1/60,cut=false,worn=null,look=null,open=null,level=0)=>{
    if(plainOnly)level=0;
    cam.updateMatrixWorld();
    seen.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);
    const ready=fresh&&!cut&&amount>.02&&dt>0;
    if(look&&!look.soft&&!(GRADES.indexOf(look.grade)>0))look=null;
    if(worn&&refused.has(mats.GOGGLES))worn=null;
    if(look&&refused.has(mats.FILM))look=null;
    const mat=matOf(worn?'GOGGLES':look?'FILM':'',level);
    if(!ready&&!worn&&!look&&!level||refused.has(mat))gl.render(scene,cam);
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
      gl.setRenderTarget(target);gl.render(scene,cam);gl.setRenderTarget(null);
      if(level){const o=rich.work(target,cam,level);uniforms.shade.value=o.shade;uniforms.glare.value=o.glare;}
      if(worn)goggles.set(scene,cam,worn.o,worn.me,worn.every,cut||!worn.moving);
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
}
