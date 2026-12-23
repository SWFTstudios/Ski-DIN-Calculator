// Metric slope coordinates. Positive X is camera left. Simulation runs in small
// substeps so even a fast rider crosses a narrow contact plane predictably.
import { jumpGround, JUMP, RAIL } from './rider.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const pi=Math.PI, deg=180/pi, gravity=14.4;
const wrap=(a,unit)=>a-Math.round(a/unit)*unit;
export function spawn(){
  return {s:-14,x:0,y:0,v:0,vx:0,vy:0,heading:0,yaw:0,pitch:0,spin:0,flip:0,
    surface:'snow',rail:null,charge:0,press:0,impact:0,phase:0,edge:0,grab:0,
    startYaw:0,fromRail:false,entry:0,chain:[],points:0,msg:'',ttl:0,buffer:0,
    move:0,gas:0,weight:0,hand:0,held:false,grabbed:'',bank:0,balance:0,missed:null};
}
export function neutral(p){
  Object.assign(p,{move:0,gas:0,weight:0,hand:0,held:false,charge:0,buffer:0,press:0});
}
function terrain(p,park){
  for(const f of park){
    const d=p.s-f.s, dx=Math.abs(p.x-f.x);
    if(f.kind==='jump' && dx<=1.8 && d>=6 && d<=JUMP.lip)
      return {height:jumpGround(d),slope:.53125*((d-6)/4)**.7};
    if(f.kind==='jump' && dx<=2.5 && d>=10.6 && d<JUMP.end)
      return {height:jumpGround(d),slope:(jumpGround(d+.01)-jumpGround(d))/.01};
    if(f.kind==='rail' && dx<=1 && d>=6 && d<=RAIL.hop)
      return {height:.34*((d-6)/2)**1.4,slope:.238*((d-6)/2)**.4};
  }
  return {height:0,slope:0};
}
function announce(p,msg){p.msg=msg;p.ttl=1.65;}
function launch(p,impulse,lean){
  p.fromRail=!!p.rail;
  p.balance=0;
  p.rail=null;p.surface='air';p.startYaw=p.yaw;
  p.vy=impulse;p.spin=0;p.flip=lean*8.5;p.pitch=lean*.2;
  p.charge=0;p.press=0;p.grabbed='';p.buffer=0;
}
// A release just before contact is buffered. A second jump in midair is impossible.
export function release(p){
  const power=2.65+2.45*p.charge;
  const lean=Math.abs(p.weight)>.57?p.weight:0;
  p.held=false;p.weight=0;p.hand=0;p.charge=0;
  if(p.surface==='air'){
    if(p.vy<0 && !p.grabbed && !lean){p.buffer=.12;p.bufferPower=power;p.bufferLean=lean;}
    return;
  }
  launch(p,power+Math.max(0,p.vy),lean);
}
function contact(p,rail){
  const turn=p.yaw-p.startYaw;
  const snap=rail && !rail.box ? pi/2+Math.round((p.yaw-pi/2)/pi)*pi : Math.round(p.yaw/(rail?pi/2:pi))*(rail?pi/2:pi);
  const miss=Math.abs(snap-p.yaw)>(rail ? .58 : .82)||Math.abs(wrap(p.pitch,2*pi))>.9;
  const rotation=Math.round((snap-p.startYaw)*deg/90)*90;
  const flips=Math.round(p.pitch/(2*pi));
  if(miss){
    p.chain=[];p.bank=0;p.entry=0;p.v*=.48;p.vx=0;p.impact=1;
    announce(p,rail?'Missed rail':'Off balance');
    p.yaw=Math.round(p.yaw/pi)*pi;p.pitch=p.flip=p.spin=0;
    if(rail) {p.missed=rail;p.grabbed="";return;}
  } else {
    if(flips) p.chain.push((flips<0?'Backflip':'Front flip')+(Math.abs(flips)>1?' ×'+Math.abs(flips):''));
    if(p.grabbed) p.chain.push(p.grabbed);
    if(rail){
      if(p.fromRail && rotation) p.chain.push(Math.abs(rotation)===180?'Swap':Math.abs(rotation)+'° swap');
      else if(!p.fromRail) p.chain.push(Math.abs(rotation)>90?Math.abs(rotation)+'° on':rail.box?'Box':'Rail');
      if(rotation) p.entry=Math.sign(rotation);
      p.rail=rail;p.vx=0;p.x=rail.x;
      p.bank+=Math.abs(rotation)+(p.grabbed?100:0)+450*Math.abs(flips);
      announce(p,p.chain.join(' · '));
    }else{
      if(rotation) {
        const pretzel=p.fromRail && Math.abs(rotation)>=270 && Math.sign(turn)===-p.entry;
        p.chain.push((pretzel?'Pretzel ':'')+Math.abs(rotation)+'°'+(p.fromRail?' off':''));
      }
      const score=Math.round(p.bank)+Math.abs(rotation)+Math.abs(flips)*450+(p.grabbed?100:0);
      if(score>0) {p.points+=score;announce(p,(p.chain.join(' · ')||'Slide')+'  +'+score);}
      else if(turn || p.vy<-2) announce(p,'Landed');
      p.entry=0;p.chain=[];p.bank=0;
    }
    p.yaw=snap;p.impact=clamp(-p.vy/8,.2,1);
  }
  p.surface=rail?(rail.box?'box':'rail'):'snow';
  p.heading=p.yaw;p.vy=p.pitch=p.spin=p.flip=p.grab=0;
  if(p.buffer>0 && !miss) launch(p,p.bufferPower,p.bufferLean);
}
function tick(p,park,dt,board,poles){
  const air=p.surface==='air', rail=p.rail, drive=Math.max(0,p.gas);
  p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-6*dt);p.buffer-=dt;
  if(!air){
    p.charge=p.held?Math.min(1,p.charge+dt*1.55):0;
    p.press=follow(p.press,p.weight,9,dt);
    const push=board?5.5:poles?7.6:6.8;
    const slope=p.v>.06||drive>.05?1.25:0;
    p.v=clamp(p.v+dt*(slope+drive*push+Math.min(0,p.gas)*15-.026*p.v*p.v-Math.abs(p.move)*.7),0,19);
    p.phase+=dt*(6+p.v*.43);
    p.edge=follow(p.edge,rail?0:p.move,9,dt);
    p.vx=rail?0:follow(p.vx,p.edge*Math.min(7,p.v*.8),10,dt);
    p.yaw=p.heading+(rail?0:Math.atan2(p.vx,p.v+.1));
    if(rail) p.bank+=p.v*dt*12;
  } else {
    p.spin=follow(p.spin,p.move*11.5,Math.abs(p.move)>.06?10:13,dt);
    p.yaw+=p.spin*dt;
    if(Math.abs(p.weight)>.15) p.flip=follow(p.flip,p.weight*8.6,7,dt);
    else p.flip*=Math.exp(-.24*dt);
    p.pitch+=p.flip*dt;
    p.grab=follow(p.grab,p.held && Math.abs(p.weight)<.45?1:0,15,dt);
    if(p.grab>.52) p.grabbed=board?(p.hand<-.35?'Melon':'Indy'):(p.hand<-.35?'Mute':'Safety');
    p.vx*=Math.exp(-.36*dt);
  }
  p.x=clamp(p.x+p.vx*dt,-9.6,9.6);p.s+=p.v*dt;
  const ground=terrain(p,park);
  if(rail){
    p.balance=follow(p.balance,p.move,8,dt);
    if(p.s>=rail.s+RAIL.off) launch(p,.12,0);
    else {p.y=RAIL.h;p.vy=0;}
  }else if(!air){
    if(p.y>ground.height+.065) launch(p,Math.max(0,p.vy),p.weight);
    else {p.y=ground.height;p.vy=p.v*ground.slope*.65;}
  }else{
    const prev=p.y;
    p.y+=p.vy*dt-.5*gravity*dt*dt;p.vy-=gravity*dt;
    if(prev>RAIL.h && p.y<=RAIL.h && p.vy<0){
      const f=park.find(f=>f.kind==='rail' && p.s>=f.s+RAIL.on && p.s<=f.s+RAIL.off && Math.abs(p.x-f.x)<(f.box ? .51:.36));
      if(f){p.y=RAIL.h;contact(p,f);return;}
    }
    if(p.y<=ground.height && p.vy<=Math.max(0,p.v*ground.slope)){
      p.y=ground.height;contact(p,null);
    }
  }
  if(p.surface==='snow' && p.y===0){
    const blocked=park.find(f=>f.kind==='rail' && p.s-f.s>=RAIL.on && p.s-f.s<RAIL.off && Math.abs(p.x-f.x)<(f.box ? .4:.19));
    if(blocked){
      if(p.missed!==blocked){p.v*=.55;announce(p,'Missed entry');}
      p.x=blocked.x+(p.x<blocked.x?-1:1)*(blocked.box ? .7:.5);
      p.vx=0;
    }
    if(p.missed && p.s-p.missed.s>=RAIL.off) p.missed=null;
  }
  if(p.surface==='snow')p.pitch=-Math.atan(ground.slope)*Math.cos(p.heading)+p.press*.33;
}
export function advance(p,park,seconds,board=false,poles=false){
  const n=Math.ceil(seconds*120);
  for(let i=0;i<n;i++) tick(p,park,seconds/n,board,poles);
}
export function animateRide(p,r){
  const air=p.surface==='air', rail=!!p.rail, board=r.board;
  const drive=board||air||rail||p.held?0:Math.max(0,p.gas);
  const push=drive*clamp((11-p.v)/4,0,1), skate=push*(r.o.poles?clamp((5-p.v)/2,0,1):1);
  const beat=Math.sin(p.phase), stride=skate*beat;
  const tuck=Math.max(0,p.gas)*clamp((p.v-6)/6,0,1);
  const pose={
    crouch:air ? .34+.54*p.grab:Math.min(.94,.26+.3*tuck+.56*p.charge+.4*p.impact+.14*Math.abs(p.edge)+(rail ? .15:0)),
    arms:air||rail ? .8:.37-.27*tuck, wide:rail?1:.42+.56*Math.abs(stride),
    skate:stride,footZ:[stride*.21,-stride*.21],lift:[Math.max(0,-stride)*.11,Math.max(0,stride)*.11],
    push:r.o.poles?push:0,beat,lean:air?0:p.press*.26,shift:air?0:p.press*.12,
    tilt:rail?p.balance*.28:0, twist:board?0:rail?-.78*Math.sin(p.yaw):-.22*p.edge,
    look:board?(r.o.goofy?-1:1):rail?-.72*Math.sin(p.yaw):Math.cos(p.heading)<0?1.2:0,
    grab:p.grabbed.toLowerCase(),grabK:air?p.grab:0
  };
  r.pose(pose);
  const pitch=p.pitch;
  r.spin.rotation.set(air?pitch:0,p.yaw,0);
  r.root.rotation.set(air?0:pitch*Math.cos(p.heading),0,air||rail?0:-p.edge*.37);
  r.root.position.set(p.x,p.y+(air||rail?0:Math.abs(Math.sin(.33*p.press))*.7),p.s);
}
