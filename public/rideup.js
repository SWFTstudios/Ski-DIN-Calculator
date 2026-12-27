/* Riding up. On a real mountain you get to your spot the way you really would: on its own chairlift or gondola, with other riders beside you.
   Three shots of the real lift: `side` from out in the air, `back` over your shoulders towards the top (inside the cabin on a gondola), and `off`
   from the snow as you all glide away. Then you stand at the spot you picked, and the others set off around you.

   `makeRide` is the plan, in plain numbers. `makeRideUp` plays it. Nothing here moves the ride itself: it waits until you are up.
   The cable is in liftline.js, the chair and the cabin in chairs.js. More in docs/arrivals.md. */
import {spawn,animateRide} from './freeride.js';
import {liftLine,liftTo,HANG,HALF} from './liftline.js';
export const SEATS=4;
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
export const SIDE=3.6, BACK=2.9, OFF=2.6, END=SIDE+BACK+OFF; // seconds of each shot
export const CHAIR=[.84,.28,-.28,-.84], CABIN=[[.42,-.78,0],[-.34,.78,pi],[.36,.78,pi],[-.42,-.78,0]]; // where you and the others sit: across a chair, or across, along and facing in a cabin
const GLIDE=2.7, SLOW=2.2; // m/s off the chair, and how fast the lift comes in

export function makeRide({line,ground,quick=false,calm=false}){
  const L=line, off=SIDE+BACK, v=L.speed, up=L.long-1.2, let_=off+.6; // where and when you stand up
  // Which way you glide: straight on if the snow lets you, else round to the outside until it stops climbing.
  const top=L.at(L.long,0), rise=k=>{const a=L.way+k, c=ground(top[0]+Math.sin(a)*14,top[2]+Math.cos(a)*14);return c-ground(top[0],top[2]);};
  let out=0;for(const k of [0,.15,.3,.45,.6,.75])if(rise(k)<rise(out)-.25)out=k;
  // How far up the cable you are.
  const far=t=>t<SIDE?Math.max(L.long*.3,L.long-150)+v*t:t<off?Math.max(L.long*.5,L.long-46-v*BACK)+v*(t-SIDE):up-SLOW*(let_-Math.min(t,END+9));
  const sway=t=>calm?0:.02*Math.sin(t*1.7), shot=t=>t<SIDE?'side':t<off?'back':'off';
  function chair(t,on=0){const d=far(t)+on, g=L.go(d), a=L.go(d-.8).at, b=L.go(d+.8).at;return {at:g.at,yaw:g.yaw,roll:sway(t),pitch:-.25*Math.atan2(b[1]-a[1],1.6)*(L.cabin?0:1)+.6*sway(t+1),d};}
  const local=(c,[x,y,z])=>{const s=Math.sin(c.yaw), k=Math.cos(c.yaw);return [c.at[0]+x*k+z*s,c.at[1]+y,c.at[2]-x*s+z*k];};
  /* Rider `i` once they are off: `stood` runs from sitting to standing, 0 to 1. Null while they sit. */
  function rider(i,t){
    const start=L.cabin?off-.9-.35*(i%2):let_, w=t-start;if(shot(t)!=='off'||w<0)return null;
    const side=HALF+(L.cabin?[1.1,-.2,.5,-.9][i]:CHAIR[i]), from=L.at(L.cabin?L.long:up,side,L.cabin?.6:.24), fan=(L.cabin?[.08,-.12,.02,-.2]:[.1,.03,-.05,-.13])[i], bend=ease(w/1.6), gone=GLIDE*w*(1+.05*(i%3));
    // A smooth bend from the lift's own way to the way out.
    let x=from[0], z=from[2];const n=8;for(let k=0;k<n;k++){const a=L.way+(out+fan)*ease((k+.5)/n*w/1.6);x+=Math.sin(a)*gone/n;z+=Math.cos(a)*gone/n;}
    const yaw=L.way+(out+fan)*bend, s=ease(w/.55), y=ground(x,z), hill=(ground(x+Math.sin(yaw)*.7,z+Math.cos(yaw)*.7)-ground(x-Math.sin(yaw)*.7,z-Math.cos(yaw)*.7))/1.4;
    return {x,y,z,yaw,stood:s,pitch:-Math.atan(hill)*s,edge:(out+fan)*(1-Math.abs(2*bend-1))};
  }
  /* The camera. `tall` is a phone held upright. */
  function camera(t,tall=false){
    const kind=shot(t), c=chair(t);
    if(kind==='side'){const k=t/SIDE, e=L.cabin?[mix(5.2,4.4,k),-2.1,mix(5.6,2.6,k)]:[mix(3.9,3.1,k),mix(-1.9,-2.25,k),mix(4.4,3.1,k)], f=tall?1.2:1;
      const eye=local(c,[e[0]*f,e[1],e[2]*f]);eye[1]=Math.max(eye[1],ground(eye[0],eye[2])+1.2);return {eye,at:local(c,[0,L.cabin?-1.9:-2.35,mix(-.6,.1,k)]),fov:tall?62:50};}
    if(kind==='back'){const k=(t-SIDE)/BACK;
      if(L.cabin)return {eye:local(c,[mix(-.72,-.62,k),-1.42,-.93]),at:local(c,[mix(.16,.3,k),-2.05,.5]),fov:tall?92:80,inside:true};
      return {eye:local(c,[mix(1.5,1.1,k),mix(-1.05,-.85,k),mix(-3.3,-2.9,k)]),at:local(c,[0,-2.45,3]),fov:tall?74:56};}
    const a=L.way+out, m=L.at(L.long,HALF+.1), ahead=(tall?1.5:0)+(L.cabin?12.5:8), r=L.cabin?3.4:2.6, x=m[0]+Math.sin(a)*ahead+Math.cos(a)*r, z=m[2]+Math.cos(a)*ahead-Math.sin(a)*r, k=calm?.5:ease((t-off)/OFF), go=rider(1,t)||{x:m[0],y:ground(m[0],m[2]),z:m[2]};
    const y=Math.max(ground(x,z),ground(x,z-1),ground(x,z+1))+.85, at=calm?[m[0],ground(m[0],m[2])+1.1,m[2]]:[mix(m[0],go.x,k),mix(ground(m[0],m[2])+1.25,go.y+.95,k),mix(m[2],go.z,k)];
    return {eye:[x,y,z],at,fov:tall?60:46};
  }
  return {start:quick||calm?off+.001:0,end:END,let:let_,line:L,out,far,shot,chair,rider,camera,local,bar:t=>L.cabin?0:shot(t)==='side'?0:shot(t)==='back'?ease((t-SIDE-1.7)/1.1):1};
}

/* Sitting down. Lengths are shares of the rider's height, as in moves.js, and 0 is under your boots. */
const foot=(x,y,z,pitch=0,yaw=0)=>[x,y,z,pitch,yaw,0], sit={w:1,twist:0,tilt:0,look:0,nod:0,lay:0,roll:0,sink:0,knee:0,sway:0};
const HIP=.3, DEEP=.235;
export function seated(i,t,{board,goofy,cabin,bar}){
  const n=i*1.7, look=(i===0?-.55:i===1?.35:i===2?-.35:.6)*Math.sin(t*.55+n)**2, breath=.004*Math.sin(t*1.6+n), swing=.035*Math.sin(t*1.9+n), hold=1-ease(bar*1.4), up=.012*hold;
  const hands=cabin?[[.1,.37,-.02],[-.08,.37,-.05]]:[[.13,.355+.06*hold+.02*up,-.05+.09*hold],[-.13,.355+.06*hold,-.05+.09*hold]];
  const o={...sit,hip:[0,HIP+breath,-DEEP],lean:.04+(cabin?.1:0)+.1*(1-hold),hands,look,nod:.05*Math.sin(t*.8+n),tilt:.03*Math.sin(t*.4+n)};
  if(cabin||!board)return {...o,feet:[foot(.07,0,.01,swing,.05),foot(-.065,0,cabin?.05:-.005,-swing,-.05)]};
  // One boot out, the board hanging from the other with its nose the way you are going.
  const f=goofy?-1:1, yaw=-f*1.2;return {...o,feet:[foot(.045*f,.0,-.115,swing*.5,yaw),foot(.045*f,.0,-.115,swing*.5,yaw)],free:{w:1,x:-.11,y:.075,z:.02,yaw:-.1}};
}

/* Plays it. `o` is what world.js lends, as for the helicopter, and `friends(n)` lends computer riders: [{r,...}], who come
   back to the hill through `loose`. `crew(ids)` lends your friends from other phones, in the seats their number gives them, the same on every screen. */
export function makeRideUp(o){
  const {P}=o, kept=new Map(), Q={a:null,b:null};let show=null, making=null;
  const load=()=>making||=import('./chairs.js').catch(e=>{making=null;throw e;});
  const box=cabin=>{if(!kept.has(cabin))kept.set(cabin,making.then(m=>m.makeCarrier(cabin)));return kept.get(cabin);};
  function stop(){
    if(!show)return;const s=show;show=null;s.car.root.removeFromParent();s.c.view.at=null;s.c.view.lift=null;
    for(const a of s.all)if(a.r){a.r.lifted=false;a.r.moved=null;a.r.equip(true);a.r.root.visible=false;}o.me().root.visible=true;o.me().equip(!P.foot);if(o.course()===s.c)o.rebuild();o.loose(s.with,s.c);o.changed();
  }
  async function begin({name='',quick=()=>false,crew=null,from=0}={}){
    const c=o.course();stop();if(!c.open||!c.view)return '';
    const l=liftTo(c,P.s,P.x,name);if(!l)return '';
    let car;try{await load();car=await box(liftLine(c,l).cabin);}catch(e){console.warn(e);return '';}
    if(o.course()!==c||P.v>.1||show)return '';
    const line=liftLine(c,l), plan=makeRide({line,ground:o.ground,quick:quick(l.name),calm:o.steady()}), me=o.me();
    const with_=crew?[]:o.friends(3), mine=Math.max(0,crew?crew.indexOf(null):0), all=[{r:me,seat:mine},...with_.map((b,i)=>({r:b.r,seat:i+1})),...crew?o.crew(crew):[]];
    for(const a of all)a.p=Object.assign(spawn(null,0,0),{y:0,poles:a.r.o.poles,goofy:!!a.r.o.goofy,sway:Math.random()*6});
    if(crew&&plan.start<from)plan.start=Math.min(from,plan.end-.05); // everyone sees the same moment
    show={c,line,plan,car,all,mine,with:with_,t:plan.start,clock:crew?performance.now():0,shot:''};o.scene.add(car.root);
    look(true);place();o.changed();return l.name;
  }
  // The snow and trees are built around the lift while you are on it.
  function look(now){const g=show.line.at(show.plan.far(show.t),0);show.c.view.at={s:g[2],x:g[0]};show.c.view.lift={name:show.line.l,d:show.plan.far(show.t)};if(now)o.rebuild();}
  function place(){
    const h=show.plan.chair(show.t), g=show.car.root;g.position.set(...h.at);g.rotation.set(h.pitch,h.yaw,h.roll,'YXZ');g.updateMatrixWorld(true);show.car.open(show.plan.bar(show.t));
    show.c.view.lift.d=h.d;
  }
  return {
    begin,stop,get on(){return !!show;},films:()=>!!show,holds:()=>!!show,go(){if(!show)return false;stop();return true;},
    step(dt){
      if(!show)return false;if(o.course()!==show.c||o.mode()!=='ride'){stop();return false;}
      // With friends the clock on the wall runs it, so a slow phone still gets off at the same moment as everyone else.
      if(show.clock)show.t=Math.max(show.t,show.plan.start+(performance.now()-show.clock)/1000);else show.t+=dt;
      if(show.t>=show.plan.end){stop();return false;}
      const k=show.plan.shot(show.t);look(false);place();if(k!==show.shot){show.shot=k;show.fresh=true;o.cut();}return true;
    },
    aboard(dt){
      const {plan,all,line,car,t}=show, cabin=line.cabin, root=car.root, next=show.next||=root.clone(false), other=h=>{next.position.set(...h.at);next.rotation.set(h.pitch,h.yaw,h.roll,'YXZ');next.updateMatrixWorld(true);}, V=o.me().root.position.clone();Q.a||=o.me().root.quaternion.clone();Q.b||=Q.a.clone();
      all.forEach(({r,p,seat})=>{
        if(!r)return; // they left
        // Four to a chair. Whoever doesn't fit on yours sits on the next one, ahead of you or behind.
        const i=seat%SEATS, back=(show.mine/SEATS|0)-(seat/SEATS|0), at=back?plan.chair(t,back*line.gap):null;if(at&&at.d<line.long-1&&at.d>0)other(at);
        const off=back?null:plan.rider(i,t), hide=back?at.d>=line.long-1||at.d<=0:cabin&&plan.shot(t)==='off'&&!off;r.root.visible=!hide;if(hide)return;
        const afoot=cabin&&!off, H=r.H, k=off?off.stood:0;if(r.lifted!==afoot){r.lifted=afoot;r.equip(!afoot);}
        const s=seated(i,t,{board:r.board,goofy:p.goofy,cabin,bar:back?0:plan.bar(t)}), up=cabin&&off?1:k;
        Object.assign(p,{board:r.board,foot:afoot,perch:up<1?{...s,w:1-up}:null,flex:mix(.75,.45,k),arm:.18,sway:p.sway+dt*1.6,edge:off?off.edge*.25:0,v:0});
        animateRide(p,r,FLAT);
        // A board is ridden sideways, but you sit on a chair facing forward.
        const side=r.board&&!afoot?(p.goofy?-1:1)*pi/2*(1-up):0;
        if(!off){const [x,z,turn]=cabin?CABIN[i]:[CHAIR[i],-.07,0], y=cabin?car.bench:-HANG;
          V.set(x+Math.sin(turn)*DEEP*H,y+.1-HIP*H,z+Math.cos(turn)*DEEP*H);const on=back?next:root;on.localToWorld(V);r.root.position.copy(V);
          Q.a.setFromAxisAngle(UP,turn+side);r.root.quaternion.copy(on.quaternion).multiply(Q.a);}
        else{ // from the seat to the snow
          r.root.position.set(off.x,off.y,off.z);
          if(!cabin&&k<1){const c=plan.chair(plan.let), low=c.at[1]-HANG+.1-HIP*H;r.root.position.y=mix(Math.max(low,off.y),off.y,ease(k*2));}
          Q.b.setFromAxisAngle(RIGHT,off.pitch);r.root.quaternion.setFromAxisAngle(UP,off.yaw+side).multiply(side?Q.b.identity():Q.b);
        }
        if(show.fresh){r.moved=null;r.rest?.();}
      });show.fresh=false;
    },
    camera:tall=>show.plan.camera(show.t,tall),gust:()=>0,loud:()=>null,
    // What you hear of your own ride (sound.js): the bar, the cabin's doors, and the snow under you once you glide.
    seat(){const {plan,t,line,mine}=show, k=plan.shot(t), off=plan.rider(mine%SEATS,t);return {cabin:line.cabin,inside:line.cabin&&k==='back',bar:line.cabin?0:plan.bar(t),open:line.cabin&&k==='off',slide:off?off.stood:0};}
  };
}
const UP={x:0,y:1,z:0}, RIGHT={x:1,y:0,z:0};
const FLAT={centre:()=>0,turned:()=>0,height:()=>0,ground:()=>0,snow:()=>0,at(){},trees:null,rails:[],kicker:null,decor:{}};
