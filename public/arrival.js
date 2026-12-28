/* Getting there. You pick a mountain, and before you ride you see yourself arrive. The first way is the helicopter: it flies up the line you are
   about to ride, holds still over the start with the door facing down the hill, and you hop out into deep snow.

   Three shots: `fly` beside it in the air, `door` over your shoulder looking down the line, and `hop` from the snow. The hop is a real one. From
   the moment you leave the sill the ride engine has you (world.js), so the fall, the landing and the snow are the same as off any other drop,
   and you are in control before you touch down. One press at any time goes straight to the hop.

   `makeDrop` is the plan, in plain numbers: where the helicopter and the camera are, `t` seconds in. World metres: x across, y up, z down the hill.
   `makeArrivals` plays it. How to give another mountain an arrival: docs/arrivals.md. */
import {spawn,animateRide} from './freeride.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);}, bump=t=>Math.sin(pi*clamp(t))**2;
// Which places you arrive at, and how. `kind` is always 'heli' for now.
export const ARRIVALS={needle:{kind:'heli'}};
export const FLY=3.4, DOOR=2.7, LOOK=1.05, HOVER=.95, BACK=2.6, HOP=FLY+DOOR+LOOK; // seconds of each shot, metres between skids and snow, and how far up the hill it hovers
export const LEAVE={v:2.4,vy:.9}; // how you step off the sill, m/s
const SILL=[1.03,.98,-.1], GONE=11;

/* Is there room for a rotor here? Clear of rock, trees and anything built, and not too steep under the skids. */
export function roomToLand(course,s,x){
  if(course.open||course.decor.indoor||s>course.finish-60)return false;
  const h=course.height, steep=Math.hypot(h(s+3,x)-h(s-3,x),h(s,x+3)-h(s,x-3))/6;
  return steep<.42&&course.half(s)-Math.abs(x)>9&&!(course.walls||[]).some(w=>s>w.from-14&&s<w.to+9)&&!(course.around?.(s,x,8)||[]).length&&!course.features.some(f=>f.kind!=='roller'&&s>f.s-14&&s<f.s+f.end+6&&Math.abs(f.x-x)<(f.width||f.w||0)/2+8);
}

export function makeDrop({ground,x:X,z:Z,quick=false,calm=false}){
  const hz=Z-BACK, base=Math.max(...[-2,0,2].flatMap(a=>[-1,0,1].map(b=>ground(X+a,hz+b))))+HOVER, far=[Z+255,Z+118], high=[ground(X,far[0])+58,ground(X,far[1])+36];
  const turned=1.5*pi; // nose across the hill, so the open door on its left faces straight down it
  function heli(t){
    if(t<FLY){const k=t/FLY;return {x:X+7*Math.sin(k*2.4),y:mix(...high,k)+1.2*Math.sin(k*5),z:mix(...far,k),yaw:pi+.1*Math.cos(k*2.4),pitch:.1-.05*k,roll:-.09*Math.sin(k*4),power:1};}
    const b=.05*Math.sin(t*1.9), u=t-HOP;
    if(u<.75){const e=1-clamp((t-FLY)/(DOOR+.35)), k=e*e*(3-2*e), up=u>0?.16*Math.sin(Math.min(1,u*2.2)*pi/2):0; // half a hundredweight lighter, it lifts a little
      return {x:X+4*k+b,y:base+27*k+b*.7+up,z:hz-5*k,yaw:turned+.42*k+.012*Math.sin(t*1.3),pitch:-.05*bump(e*1.2)+.012*Math.sin(t*2.3),roll:.02*Math.sin(t*1.7)-.1*k,power:1};}
    const w=u-.75, swing=ease((w-.25)/2), run=Math.max(0,w-.3), on=run<2.2?6*run*run:29+26.4*(run-2.2), hx=X-11*ease(w/2.4)+5*ease((w-2)/3), z=hz+on;
    return {x:hx+.05*Math.sin(HOP*1.9+1.4),y:mix(base+.12+7.5*ease(w/1.8),ground(hx,z)+8.5,ease((w-1)/2)),z,yaw:turned+pi/2*swing,pitch:.3*ease(w/1.3)-.16*ease((w-3)/2),roll:-.42*bump((w-.1)/2.7),power:1};
  }
  // From the helicopter's own metres to the world's. The order is the same as three.js's 'YXZ'.
  function out(h,[a,b,c]){
    const r=h.roll, p=h.pitch, q=h.yaw, x1=a*Math.cos(r)-b*Math.sin(r), y1=a*Math.sin(r)+b*Math.cos(r), y2=y1*Math.cos(p)-c*Math.sin(p), z2=y1*Math.sin(p)+c*Math.cos(p);
    return [h.x+x1*Math.cos(q)+z2*Math.sin(q),h.y+y2,h.z-x1*Math.sin(q)+z2*Math.cos(q)];
  }
  const shot=t=>t<FLY?'fly':t<FLY+DOOR?'door':'hop';
  /* Where the camera is. `you` is where your boots are once you have left. `tall` is a phone held upright, which needs a wider lens. */
  function camera(t,you,tall=false){
    const h=heli(t), kind=shot(t);
    if(kind==='fly'){const k=t/FLY, e=k*.8+.2*ease(k);return {eye:[h.x+mix(-6.5,-9.5,e),h.y+mix(-1.2,-1.9,e),h.z+mix(-17,.5,e)],at:[h.x,h.y+1.9,h.z+mix(0,1,e)],fov:tall?66:46};}
    if(kind==='door')return {eye:out(h,tall?[.1,2.3,-.95]:[.28,2.26,-.8]),at:out(h,tall?[1.5,.5,.02]:[1.75,.35,.42]),fov:tall?92:78,inside:true};
    const eye=[X+3.7,ground(X+3.7,Z+5.4)+.95,Z+5.4], sill=[X,h.y+1.75,hz+.8], k=calm||!you?0:ease((t-HOP)/.55), at=you?sill.map((v,i)=>mix(v,[you[0],you[1]+1,you[2]][i],k)):sill;
    if(calm){at[0]=X;at[1]=base+.4;at[2]=Z-1;}
    return {eye,at,fov:tall?80:64};
  }
  return {start:quick||calm?HOP-LOOK+.001:0,hop:HOP,end:HOP+.75+GONE,base,heli,out,shot,camera,
    /* Where you leave from, and how much of the rotor's wind reaches the snow, 0 to 1. */
    sill:t=>out(heli(t),SILL),wash:t=>{const h=heli(t);return clamp((11-(h.y-ground(h.x,h.z)))/8);}};
}

/* Plays an arrival on the stage. `o` is what world.js lends: {scene, P, me, course, ground(x,z), spray, dust, mode(), steady(), changed()}. */
export function makeArrivals(o){
  const {P}=o;let ride=null, riding=null, ski=null, skiing=null; // ski: up by helicopter from a pad (heliski.js)
  const flown=()=>skiing||=import('./heliski.js').then(m=>ski=m.makeHeliski(o,{load,blow:(h,w,dt)=>gale(h,w,dt)})).catch(e=>{skiing=null;throw e;});
  const lift=()=>ride?.on?ride:ski?.on?ski:null, fetched=()=>riding||=import('./rideup.js').then(m=>ride=m.makeRideUp(o)).catch(e=>{riding=null;throw e;}); // on a whole mountain you come up on its lifts instead
  let show=null, heli=null, stand=null, flat=null, blow=0, made=null;
  const load=()=>made||=import('./helicopter.js').then(m=>m.makeHelicopter()).catch(e=>{made=null;throw e;});
  function stop(){lift()?.stop();if(!show)return;show=null;heli.root.removeFromParent();o.changed();}
  const holds=()=>!!lift()||!!show&&!show.out, films=()=>!!lift()||!!show&&show.films;
  /* `run` is the run you are on. Gives back false when you simply start on the snow: no arrival here, or no room where you chose to start. */
  /* `quick` says whether you have seen it before: it is asked with the name of the place. Gives back that name, or ''. */
  async function begin(run,{quick=()=>false,...more}={}){
    const c=o.course(), way=ARRIVALS[run];stop();
    if(c.heli){try{await flown();}catch(e){console.warn(e);return '';}return o.course()===c?ski.begin({...more,quick:k=>quick(run+'/'+k)}):'';}
    if(c.open){try{await fetched();}catch(e){console.warn(e);return '';}if(o.course()!==c)return '';const l=await ride.begin({...more,name:P.startLine,quick:l=>quick(run+'/'+l)});return l&&run+'/'+l;}
    if(!way||!roomToLand(c,P.s,P.x))return '';
    try{heli=await load();}catch(e){console.warn(e);return '';}
    if(o.course()!==c||P.v>.1||show)return ''; // you went somewhere else meanwhile
    const X=c.centre(P.s)+P.x, plan=makeDrop({ground:o.ground,x:X,z:P.s,quick:quick(run),calm:o.steady()});
    stand=spawn(null,P.s,P.x);flat=Object.assign(Object.create(c),{height:()=>stand.y,snow:()=>0,at(){},turned:()=>0,centre:()=>0,trees:null,rails:[],kicker:null});
    show={plan,t:plan.start,out:false,films:true,c,down:0,still:P.s};o.scene.add(heli.root);place();o.changed();return run;
  }
  function gale(h,w,dt){
    blow+=w*dt*(o.steady()?15:70);for(;blow>1;blow--){const a=Math.random()*2*pi, r=2.2+4.6*Math.sqrt(Math.random()), x=h.x+r*Math.cos(a), z=h.z+r*Math.sin(a);o.spray(x,o.ground(x,z),z,1,Math.cos(a)*(7+6*w),Math.sin(a)*(7+6*w),.4+2.2*Math.random()**2,1);if(!o.steady()||blow>.5)o.dust(x,o.ground(x,z),z,a,w);}
  }
  function place(){const h=show.plan.heli(show.t);heli.root.position.set(h.x,h.y,h.z);heli.root.rotation.set(h.pitch,h.yaw,h.roll,'YXZ');heli.root.updateMatrixWorld(true);}
  // Off the sill: from here you are riding.
  function leave(){
    const [x,y,z]=show.plan.sill(show.plan.hop);show.out=true;show.t=Math.max(show.t,show.plan.hop);
    Object.assign(P,{s:z,x:x-show.c.centre(z),y,...LEAVE,surface:'air',going:true,popped:false,fresh:false,airTime:0,left:.8,tickN:0,startYaw:0,yaw:0,heading:0,flex:.7,takeoff:{s:z,x:x-show.c.centre(z),y},grade:0});
    o.me().moved=null;o.changed();
  }
  return {
    begin,stop,load,holds,films,get heli(){return ski?.on?ski:null;},get on(){return !!show||!!lift();},
    // One press: straight to the door, and out.
    go(){if(lift())return lift().go();if(!holds())return false;show.t=show.plan.hop;return true;},
    /* Once a picture, before the ride engine. True while you are still aboard. */
    step(dt){
      if(lift())return lift().step(dt);if(!show)return false;if(o.course()!==show.c||o.mode()!=='ride'){stop();return false;}
      show.t+=dt;if(!show.out&&show.t>=show.plan.hop)leave();
      if(show.t>show.plan.end){stop();return false;}
      if(show.films&&show.out){if(P.surface!=='air'){if(!show.down&&/^Heavy/.test(P.msg))P.msg='Dropped in';show.down+=dt;}if(show.down>.4||P.tumble>0||show.t>show.plan.hop+2.5){show.films=false;o.changed();}}
      place();heli.spin(dt,1,o.steady());const near=Math.hypot(P.s-heli.root.position.z,P.y-heli.root.position.y);heli.head.rotation.y=show.out?0:.5*Math.sin(show.t*.9);
      // The wind of the rotor throws loose snow outwards along the ground.
      gale(heli.root.position,show.plan.wash(show.t),dt);
      return !show.out;
    },
    // You in the doorway, bent under the roof with a hand up for the frame, skis out over the sill.
    aboard(dt){
      if(lift()){lift().aboard(dt);return;}
      const me=o.me(), k=ease((show.t-show.plan.hop+.55)/.5);stand.sway+=dt*2.8;Object.assign(stand,{board:me.board,goofy:!!me.o.goofy,poles:P.poles,flex:mix(.98,1.12,k),arm:mix(.12,.55,k)});
      animateRide(stand,me,flat);const at=heli.root.localToWorld(me.root.position.set(mix(.52,.86,k),.985,-.1));me.root.position.copy(at);
      const turn=me.root.quaternion.clone().setFromAxisAngle(UP,pi/2);me.root.quaternion.copy(heli.root.quaternion).multiply(turn);
    },
    camera(tall){return lift()?lift().camera(tall):show.plan.camera(show.t,show.out?o.me().root.position.toArray():null,tall);},
    // How strongly the rotor blows on whoever is near it, and how loud it is from here.
    gust(x,y,z){if(lift())return lift().gust(x,y,z);if(!show)return 0;const h=heli.root.position;return clamp(1-Math.hypot(h.x-x,h.y-y,h.z-z)/16);},
    seat:()=>lift()?.seat()||null,
    loud(cam,way){if(lift())return lift().loud(cam,way);if(!show)return null;const h=heli.root.position, d=[h.x-cam.x,h.y+2-cam.y,h.z-cam.z], n=Math.hypot(...d);return {near:clamp(1/(1+(n/24)**1.6)),pan:clamp((d[0]*way.x+d[1]*way.y+d[2]*way.z)/(n+3),-1,1),inside:show.plan.shot(show.t)==='door'&&!show.out};}
  };
}
const UP={x:0,y:1,z:0};
