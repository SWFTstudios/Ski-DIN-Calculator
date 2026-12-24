/* Cameras for Free Ride: first person, near, middle and far. `look` is where you are turning your eyes with the
   arrows or the mouse: a is left and right, e is up and down. */
import * as T from './vendor/three-0.170.0.module.min.js';
export const VIEWS=['eye','near','mid','far'];
const clamp=T.MathUtils.clamp, ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
//            back  up   aim ahead, aim height, follow speed, lens
const SHOT={near:[3.5,1.35,4,1.1,17,54], mid:[6,2.15,5,1.15,10,48], far:[11.5,4.3,7,1,9,46]};

export function makeLook(){
  const look={a:0,e:0,x:0,y:0,idle:9};
  look.turn=(da,de,eye)=>{look.a+=da;look.e+=de;look.idle=0;look.limit(eye);};
  look.limit=(eye,foot)=>{if(eye&&!foot)look.a=clamp(look.a,-2.1,2.1);look.e=clamp(look.e,eye?-1:-.32,eye?.8:.95);};
  look.step=(dt,p,eye)=>{
    if(look.x||look.y)look.turn(-look.x*(eye?2.6:2)*dt,look.y*1.1*dt,eye&&!p.foot);
    else look.idle+=dt;
    look.limit(eye,p.foot);
    if(Math.abs(look.a)>Math.PI)look.a-=Math.sign(look.a)*2*Math.PI;
    // Riding, the eyes come back to the line by themselves. Standing or walking, they stay where you put them.
    if(!p.foot&&!look.drag&&p.v>1.5&&look.idle>(eye?.12:.8)){look.a=ease(look.a,0,eye?6:3,dt);look.e=ease(look.e,0,eye?6:3,dt);}
  };
  return look;
}
// Where the chase cameras stand and what they aim at, in world metres.
export function chase(view,p,course,ground,x,lastAir,look,tall){
  const [back0,up,ahead,aimY,k,lens]=SHOT[view]||SHOT.mid, fast=Math.min(1,p.v/24), bend=Math.atan(course.bend(p.s));
  const close=p.foot?.72:1, flat=(back0*close+(tall?.4:0)+fast*1.5*back0/6+Math.min(3,lastAir*.55)), back=flat*Math.cos(look.e);
  const way=bend+(p.foot?0:p.turn*.4)+look.a, lead=ahead*(p.foot?.3:1)*clamp(1-Math.abs(look.a)/1.1,0,1), sl=course.pitch(p.s+4);
  const ez=p.s-Math.cos(way)*back, ex=x-Math.sin(way)*back;
  let ey=p.y-sl*back*Math.cos(look.a)*.75+up*close+lastAir*.12+Math.sin(look.e)*flat;
  ey=Math.max(ey,ground(ez,ex-course.centre(ez))+.7+Math.min(.4,up*.2));
  return {eye:[ex,ey,ez],at:[x+Math.sin(way)*lead,p.y+sl*lead+aimY-Math.min(2.4,lastAir*.42),p.s+Math.cos(way)*lead],k,fov:lens+(tall?12:0)+fast*7};
}
/* Through the goggles. On the snow the eyes stay on the line ahead and lead into each turn. In the air they go where the body goes. */
const V=(...a)=>new T.Vector3(...a), m=new T.Matrix4(), O=V(), up=V(), dir=V(), ride=new T.Quaternion(), body=new T.Quaternion(), about=new T.Quaternion().setFromAxisAngle(V(0,1,0),Math.PI), tip=new T.Quaternion(), X=V(1,0,0), Y=V(0,1,0);
export const eyes=()=>({air:0,lead:0,roll:0});
export function firstPerson(cam,r,p,course,look,mem,dt){
  const turning=p.foot||p.surface==='air';
  r.head.updateWorldMatrix(true,false);
  cam.position.copy(r.head.localToWorld(V(0,.005*r.H,.074*r.H)));
  mem.lead=ease(mem.lead,turning?0:clamp(p.rate*.4,-.45,.45),6,dt);
  mem.roll=ease(mem.roll,turning?0:p.rail?p.tip*.2:-p.edge*.26,8,dt);
  mem.air=ease(mem.air,p.surface==='air'&&!p.slip?1:0,p.surface==='air'?9:7,dt);
  const way=Math.atan(course.bend(p.s))+(p.foot?0:p.turn)+mem.lead, sl=p.foot?0:Math.atan(course.pitch(p.s+3));
  const e=sl-.17;
  dir.set(Math.sin(way)*Math.cos(e),Math.sin(e),Math.cos(way)*Math.cos(e));
  up.set(0,1,0).applyAxisAngle(dir,mem.roll);
  ride.setFromRotationMatrix(m.lookAt(O,dir,up));
  if(mem.air>.002){
    r.spin.getWorldQuaternion(body).multiply(about).multiply(tip.setFromAxisAngle(X,-.36));
    ride.slerp(body,mem.air);
  }
  cam.quaternion.copy(ride).multiply(tip.setFromAxisAngle(Y,look.a)).multiply(tip.setFromAxisAngle(X,look.e));
  cam.updateMatrixWorld();
}
