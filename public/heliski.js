/* Heli-skiing. You stand at the pad with whoever comes along (helipad.js asks), and then you all fly: off the pad, up through the clouds, along the face
   with the door open, down onto the summit. Everyone steps out and gets low, the helicopter lifts off over your heads, and the camera follows it out until
   the whole line you picked lies below you. From there you ride, without a cut to anything else.

   `makeFlight` is the plan in plain numbers: where the helicopter, the riders and the camera are, `t` seconds after you say go. World metres: x across,
   y up, z down the hill. `makeHeliski` plays it for arrival.js. One press at any time goes straight to the ride. More in docs/heli-skiing.md. */
import {spawn,animateRide,gait} from './freeride.js';
import {seated} from './rideup.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);}, bump=t=>Math.sin(pi*clamp(t))**2, mix3=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
// The shots, and how many seconds each one takes.
export const SHOTS=[['lift',4.4],['cloud',4.6],['cabin',4.6],['land',4.2],['out',4.4],['leave',8.6]];
export const AT={};{let t=0;for(const [k,d] of SHOTS){AT[k]=t;t+=d;}AT.end=t;}
export const ROOM=5; // you and four more
/* Where everyone sits: [x, how high the seat is, z, which way they face]. You and one more in the open doorway with your boots over the skid, two on the bench, one beside the pilot. */
const SEAT=[[.8,.98,.42,pi/2],[.8,.98,-.34,pi/2],[-.5,1.42,-.72,0],[.02,1.42,-.72,0],[.42,1.38,1.42,0]], HIP=.3, DEEP=.235;
// Where they crouch on the summit and set off from: metres to the left of you and down the hill. At the pad they stand in a loose row.
export const PLACE=[[0,0],[2.7,1.1],[-2.8,.7],[5.2,-.1],[-5.3,1.5]], ROW=[[0,0],[1.15,-.35],[-1.2,-.2],[2.3,.25],[-2.35,.2]];
const OUT=.95; // metres between the helicopter's skids and where the first of you crouches, on top of the rotor's own reach

export function makeFlight({ground,pad,drop,line,cloud,quick=false,calm=false}){
  const flat=(x,z)=>Math.max(...[-1.6,0,1.6].flatMap(a=>[-1.2,0,1.2].map(b=>ground(x+a,z+b)))), door=-pi/2; // nose to the right as seen from below, so the open door faces down the hill
  const X=drop.x, Z=drop.z, hz=Z-5.2-OUT, low=flat(X,hz), home=flat(pad.x,pad.z), S=ground(X,Z);
  const shot=t=>{if(t<0)return 'pad';let k='lift';for(const [n] of SHOTS)if(t>=AT[n])k=n;return k;}, face={x:X*.4-60,z:820};face.y=Math.max(...[[0,0],[-60,60],[-90,90],[60,60],[120,90]].map(([a,b])=>ground(face.x+a,face.z+b)))+62; // along the shoulder of the mountain, looking out over the ridges and the clouds
  function heli(t){
    const kind=shot(t), u=t-(AT[kind]||0), sway=calm?0:1, w=.012*sway*Math.sin(t*2.1);
    if(kind==='pad')return {x:pad.x,y:home,z:pad.z,yaw:door,pitch:0,roll:0,power:.22};
    if(kind==='lift'){const up=ease((u-1.1)/2.2), go=Math.max(0,u-2.1), on=5.2*go*go;return {x:pad.x-.9*on*(1-.6*ease(go/2.3)),y:home+3.2*up+4.6*go*go,z:pad.z-on*ease(go/2.3)*1.25,yaw:door-pi/2*ease(go/2.1),pitch:.2*ease(go/1.2)+w,roll:.16*bump(go/2.2)+w,power:mix(.45,1,ease(u/1.2))};}
    if(kind==='cloud'){const k=u/4.6;return {x:mix(X*.25-40,X*.35,k)+5*Math.sin(k*3),y:cloud+mix(-62,96,k*.75+.25*ease(k)),z:mix(2660,2390,k),yaw:-pi+.12*Math.cos(k*3),pitch:.09+w,roll:.07*Math.sin(k*4),power:1};}
    if(kind==='cabin'){const k=u/4.6;return {x:face.x-70*k,y:face.y+8*k+1.5*Math.sin(k*5),z:face.z+80*k,yaw:-.62+.05*Math.sin(k*4),pitch:.05+w,roll:-.05+.03*Math.sin(t*1.3)*sway,power:1};}
    if(kind==='land'){const k=1-clamp(u/3.3), e=k*k*(3-2*k), f=k**1.6;return {x:X-34*e,y:low+34*f+.5*bump(u/3.6)*k,z:hz-52*e,yaw:door+.75*e,pitch:-.17*bump(k*1.15)+w*k,roll:.13*e+w*k,power:1};}
    if(kind==='out')return {x:X,y:low,z:hz,yaw:door,pitch:0,roll:0,power:.8};
    // Straight up off their heads, round to the valley, and away down the line.
    const up=ease(u/1.9), go=Math.max(0,u-1.15), swing=ease(go/1.7), on=go<2?6.5*go*go:26+26*(go-2), z=hz+on, x=X+11*ease(go/1.5)-4*ease((go-1.8)/3);
    return {x,y:Math.max(mix(low+5.6*up,ground(x,z)+11,ease((go-1.2)/1.5)),ground(x,z)+3*ease((u-.3)/1.2)),z,yaw:door+pi/2*swing,pitch:.3*ease(go/1.1)-.14*ease((go-2.4)/2),roll:-.38*bump((go-.05)/2.1)+w,power:1};
  }
  function out(h,[a,b,c]){ // from the helicopter's own metres to the world's, in three.js's order 'YXZ'
    const r=h.roll, p=h.pitch, q=h.yaw, x1=a*Math.cos(r)-b*Math.sin(r), y1=a*Math.sin(r)+b*Math.cos(r), y2=y1*Math.cos(p)-c*Math.sin(p), z2=y1*Math.sin(p)+c*Math.cos(p);
    return [h.x+x1*Math.cos(q)+z2*Math.sin(q),h.y+y2,h.z-x1*Math.sin(q)+z2*Math.cos(q)];
  }
  const place=(i,where)=>{const [a,b]=where[i];return [X+a,Z+b];};
  /* Rider `i`: {in: true} in their seat, or where they stand: `yaw` the way they face, `v` how fast they walk, `duck` how low they are, `skis` once they are clicked in. */
  function rider(i,t){
    const kind=shot(t);
    if(kind==='pad'){const x=pad.x+.2+ROW[i][0], z=pad.z+3.5+ROW[i][1];return {x,z,y:ground(x,z),yaw:-.12*ROW[i][0],v:0,duck:0};}
    if(kind==='leave'){const [x,z]=place(i,PLACE), u=t-AT.leave;return {x,z,y:ground(x,z),yaw:0,v:0,skis:u>.25,duck:1-ease((u-1.9)/1.1),low:.9-.55*ease((u-1.9)/1.2)};}
    if(kind!=='out')return {in:true};
    // Whoever sits in the doorway goes first.
    const w=t-AT.out-.2-.4*[1,0,2,3,4][i], from=out(heli(t),[1.25,0,SEAT[i][2]*.5]), [x1,z1]=place(i,PLACE), long=Math.hypot(x1-from[0],z1-from[2]), pace=long/Math.max(1.4,long/3.4), k=clamp(w*pace/long);
    if(w<0)return {in:true};
    const x=mix(from[0],x1,k), z=mix(from[2],z1,k), y=ground(x,z)+.5*(1-ease(w/.4));return {x,z,y,yaw:k<1?Math.atan2(x1-from[0],z1-from[2]):Math.atan2(x1-from[0],z1-from[2])*(1-ease((w-long/pace)/.5)),v:k<1?pace:0,duck:mix(.55,1,ease((w-long/pace)/.5)),low:.9};
  }
  const chase=[X+.25,S+2.75,Z-5.6], ahead=[line(Z+34),ground(line(Z+34),Z+34)+1,Z+34], far=[line(Z+420),ground(line(Z+420),Z+420),Z+420];
  /* The camera. `tall` is a phone held upright. */
  function camera(t,tall=false){
    const kind=shot(t), h=heli(t), u=t-(AT[kind]||0), k=clamp(u/(SHOTS.find(s=>s[0]===kind)?.[1]||1));
    if(kind==='pad'){const q=calm?0:Math.sin(t*.22), z=pad.z+(tall?13:9.6), x=pad.x+(tall?.1:-2.5)+.7*q;return {eye:[x,Math.max(ground(x,z)+1.55,home+1.35),z],at:[pad.x+(tall?0:-2.5),home+(tall?-2.3:1.9),pad.z],fov:tall?62:54};}
    if(kind==='lift'){const x=pad.x+6.5, z=pad.z+8.5;return {eye:[x,ground(x,z)+1.25,z],at:[h.x,h.y+1.7,h.z],fov:tall?74:mix(56,44,ease(k))};}
    if(kind==='cloud')return {eye:[h.x-mix(13,10,k),h.y+mix(1.2,3.4,k),h.z+mix(9,15,k)],at:[h.x+mix(0,3,k),h.y+mix(1.8,1.2,k),h.z-mix(0,14,k)],fov:tall?72:54};
    if(kind==='cabin')return {eye:out(h,tall?[-.62,2.28,.02]:[-.56,2.24,-.02]),at:out(h,tall?[1.4,2.06,.05]:[1.4,2.12,.12]),fov:tall?88:74,inside:true};
    if(kind==='land'){const x=X+6.6, z=Z+7.5;return {eye:[x,ground(x,z)+1.15,z],at:[mix(h.x,X,.15),h.y+1.5,h.z],fov:tall?76:mix(52,58,ease(k))};}
    if(kind==='out'){const x=X-mix(7.4,6.6,k), z=Z+mix(6.4,5.2,k);return {eye:[x,ground(x,z)+1.45,z],at:[X+.3,S+1.05,Z-2.2],fov:tall?78:56};}
    // Follow the helicopter over your heads and out, let it go, and settle in behind you with the whole line below.
    const eye0=[X-1.4,ground(X-1.4,Z-1.6)+1.7,Z-1.6], high=[X+1.2,ground(X,Z+9)+17,Z+9], back=ease((u-5.7)/2.7), eye=mix3(mix3(eye0,high,ease((u-2.1)/2.9)),chase,back), look=[h.x,h.y+1.4,h.z], e=ease((u-2.7)/2.2), f=ease((u-6.1)/2.3);
    let a=Math.atan2(look[0]-eye[0],look[2]-eye[2]);if(a<-.9)a+=2*pi; // it goes round by the left, never over the top
    const dir=(p,q)=>[Math.atan2(p[0]-q[0],p[2]-q[2]),Math.atan2(p[1]-q[1],Math.hypot(p[0]-q[0],p[2]-q[2]))], tilt=Math.min(.95,dir(look,eye)[1]), v1=dir(far,eye).map((v,i)=>i?v+.10:v), v2=dir(ahead,eye), y=calm?v1[0]:mix(mix(a,v1[0],e),v2[0],f), p=mix(mix(calm?v1[1]:tilt,v1[1]-.02,e),v2[1],f);
    return {eye,at:[eye[0]+30*Math.sin(y)*Math.cos(p),eye[1]+30*Math.sin(p),eye[2]+30*Math.cos(y)*Math.cos(p)],fov:tall?mix(84,78,back):mix(66,62,back)};
  }
  return {start:quick||calm?AT.leave+.001:0,end:AT.end,shot,heli,out,rider,camera,drop:[X,Z],
    // How deep in the cloud the camera is, 0 to 1, and how much of the rotor's wind reaches the snow.
    white:t=>shot(t)==='cloud'?clamp(1.15-Math.abs(heli(t).y+2-cloud-6)/34):0,
    wash:t=>{const h=heli(t);return h.power*clamp((13-(h.y-ground(h.x,h.z)))/9);}};
}

/* Plays it. `o` is what world.js lends arrival.js, and `more` has what the helicopter over there needs too: {load(), blow(h, w, dt)}. */
export function makeHeliski(o,more){
  const {P}=o;let show=null, heli=null;const Q={};
  const line=(c,id)=>{const t=c.trails.find(t=>t.id===id)||c.trails[0];return s=>{let i=1;while(i<t.p.length-1&&t.p[i][0]<s)i++;const a=t.p[i-1], b=t.p[i], k=clamp((s-a[0])/(b[0]-a[0]||1));return mix(a[1],b[1],k);};};
  const people=()=>{ // who is there now, you first. It changes while you choose at the pad
    const next=[{r:o.me()},...o.mates().slice(0,ROOM-1)];if(next.length===show.all.length&&next.every((a,i)=>a.r===show.all[i].r))return;
    for(const a of show.all)if(a.b&&!next.some(n=>n.r===a.r))back(a);
    show.all=next.map(a=>({...a,p:Object.assign(spawn(null,0,0),{y:0,poles:a.r.o.poles,goofy:!!a.r.o.goofy,sway:Math.random()*6,stride:Math.random()*6})}));show.fresh=true;
  };
  const back=a=>{a.r.lifted=false;a.r.moved=null;a.r.equip(true);a.r.root.visible=false;};
  function plan(quick){const {c}=show, d=c.spots.find(q=>q.id===show.drop)||c.start;return makeFlight({ground:o.ground,pad:{x:c.heli.x,z:c.heli.s},drop:{x:d.x,z:d.s},line:line(c,d.id),cloud:c.cloud,quick,calm:o.steady()});}
  function stop(keep=false){
    if(!show)return;const s=show;show=null;heli.root.removeFromParent();s.c.view.at=null;
    for(const a of s.all)if(a.b)back(a);const me=o.me();me.lifted=false;me.moved=null;me.root.visible=true;me.equip(!P.foot);
    if(o.course()===s.c)o.rebuild();if(!keep)o.loose(s.all.filter(a=>a.b).map(a=>a.b),s.c);o.changed();
  }
  /* At the pad, or with `fly` straight into the air. */
  async function begin({drop='',fly=false,quick=()=>false}={}){
    const c=o.course();stop();if(!c.heli||!c.view)return '';
    try{heli=await more.load();}catch(e){console.warn(e);return '';}
    if(o.course()!==c||show)return '';
    show={c,drop,t:-1e-3,idle:0,all:[],shot:'',waits:!fly};show.plan=plan(false);o.scene.add(heli.root);o.friends(0);people();if(fly)go(quick('heli'));look(true);place();o.changed();return 'heli';
  }
  // Off you go.
  function go(quick=false){show.waits=false;show.plan=plan(quick);show.t=show.plan.start;show.shot='';P.v=0;}
  const pick=id=>{if(show?.waits){show.drop=id;show.plan=plan(false);}};
  // The end of it, however you get there: on your skis at the top of the line, already rolling.
  function ride(){const {c,drop,all}=show, d=c.spots.find(q=>q.id===drop)||c.start;stop(true);o.set(d,2.6);o.loose(all.filter(a=>a.b).map(a=>a.b),c,PLACE.slice(1));}
  // The snow and the trees are built round wherever the camera is.
  function look(now){const h=show.plan.heli(show.t), k=show.plan.shot(show.t), [x,z]=k==='leave'||k==='out'||k==='land'?show.plan.drop:[h.x,h.z];show.c.view.at={s:z,x};if(now)o.rebuild();}
  function place(){const h=show.plan.heli(show.t);heli.root.position.set(h.x,h.y,h.z);heli.root.rotation.set(h.pitch,h.yaw,h.roll,'YXZ');heli.root.updateMatrixWorld(true);return h;}
  return {
    begin,stop,pick,go(){if(!show)return false;if(show.waits)return false;ride();return true;},fly:quick=>{if(!show?.waits)return;go(quick);look(true);o.changed();},
    get on(){return !!show;},get waits(){return !!show?.waits;},films:()=>!!show,holds:()=>!!show,shot:()=>show?show.plan.shot(show.t):'',white:()=>show?show.plan.white(show.t):0,with:()=>show?show.all.length-1:0,
    step(dt){
      if(!show)return false;if(o.course()!==show.c||o.mode()!=='ride'){stop();return false;}
      people();show.idle+=dt;if(!show.waits)show.t+=dt;if(show.t>=show.plan.end){ride();return false;}
      const k=show.plan.shot(show.t);if(k!==show.shot){show.shot=k;show.fresh=true;look(true);o.cut();o.changed();}else look(false);
      const h=place();heli.spin(dt,h.power,o.steady());heli.head.rotation.y=.5*Math.sin(show.idle*.9);more.blow(heli.root.position,show.plan.wash(show.t),dt);return true;
    },
    aboard(dt){
      const {plan,all,t,idle}=show, root=heli.root;Q.v||=o.me().root.position.clone();Q.a||=o.me().root.quaternion.clone();
      all.forEach(({r,p},i)=>{
        const w=plan.rider(i,t), bare=!w.skis, H=r.H;r.root.visible=true;if(r.lifted!==bare){r.lifted=bare;r.equip(!bare);r.moved=null;}
        p.sway+=dt*1.6;p.stride+=dt*(w.v?gait(Object.assign(p,{v:w.v})).beat:0);
        Object.assign(p,{board:r.board,foot:bare,surface:bare?'foot':'snow',v:bare?w.v||0:0,perch:w.in?seated(i,idle,{board:r.board,goofy:p.goofy,cabin:true,bar:0}):null,duck:bare&&!w.in?(w.duck||0)*.42:0,flex:w.skis?w.low:.1,arm:.2,edge:0,turn:0,yaw:0,heading:0});
        animateRide(p,r,FLAT);
        if(w.in){const [x,y,z,turn]=SEAT[i];Q.v.set(x-(turn?DEEP*H*.75:0)+Math.sin(turn)*DEEP*H,y+.1-HIP*H,z+Math.cos(turn)*DEEP*H);root.localToWorld(Q.v);r.root.position.copy(Q.v);Q.a.setFromAxisAngle(UP,turn);r.root.quaternion.copy(root.quaternion).multiply(Q.a);}
        else{r.root.position.set(w.x,w.y,w.z);r.root.quaternion.setFromAxisAngle(UP,w.yaw+(r.board&&!bare?(p.goofy?-1:1)*pi/2:0));}
        if(show.fresh){r.moved=null;r.rest?.();}
      });show.fresh=false;
    },
    camera:tall=>show.plan.camera(show.waits?-.001-show.idle:show.t,tall),
    gust(x,y,z){if(!show)return 0;const h=heli.root.position;return clamp(1-Math.hypot(h.x-x,h.y-y,h.z-z)/16)*show.plan.heli(show.t).power;},seat:()=>null,
    loud(cam,way){if(!show)return null;const h=heli.root.position, d=[h.x-cam.x,h.y+2-cam.y,h.z-cam.z], n=Math.hypot(...d);return {near:clamp(1/(1+(n/24)**1.6))*show.plan.heli(show.t).power,pan:clamp((d[0]*way.x+d[1]*way.y+d[2]*way.z)/(n+3),-1,1),inside:show.shot==='cabin'};}
  };
}
const UP={x:0,y:1,z:0};
const FLAT={centre:()=>0,turned:()=>0,height:()=>0,ground:()=>0,snow:()=>0,at(){},trees:null,rails:[],kicker:null,decor:{}};
