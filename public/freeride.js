// Metric slope coordinates. Positive X is camera left. Simulation runs in small
// substeps so even a fast rider crosses a narrow contact plane predictably.
import { jumpGround, JUMP, RAIL } from './rider.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const pi=Math.PI, deg=180/pi, gravity=14.4;
const wrap=(a,unit)=>a-Math.round(a/unit)*unit;
export function spawn(){
  return {level:'advanced',board:false,goofy:false,flick:false,gripTimer:0,approach:null,flex:.26,reach:0,airTime:0,sway:0,arm:.35,
    s:-14,x:0,y:0,v:0,vx:0,vy:0,heading:0,yaw:0,pitch:0,spin:0,flip:0,
    surface:'snow',rail:null,charge:0,press:0,impact:0,phase:0,edge:0,grab:0,
    startYaw:0,fromRail:false,entry:0,chain:[],points:0,msg:'',ttl:0,buffer:0,
    move:0,gas:0,weight:0,hand:0,held:false,grabbed:'',bank:0,balance:0,missed:null};
}
export function neutral(p){
  Object.assign(p,{flick:false,gripTimer:0,move:0,gas:0,weight:0,hand:0,held:false,charge:0,buffer:0,press:0});
}
// Track the approach separately from spin. A goofy rider faces camera left.
// Frontside/backside describes the approach, including when riding switch.
export function entryName(board,goofy,side,rotation,sw=false){
  const stance=sw?'Switch ':'';
  const face=board && side ? (side===(goofy?1:-1)*(sw?-1:1)?'Frontside ':'Backside '):'';
  if(rotation%180===0) return stance+face+(rotation?Math.abs(rotation)+'° on':'50-50');
  if(Math.abs(rotation)>90) return stance+face+(rotation>0?'Left ':'Right ')+Math.abs(rotation)+'° on';
  const tailFirst=side && Math.sign(rotation)!==side;
  return stance+face+(tailFirst?'Lipslide':board?'Boardslide':'Railslide');
}
export function nearby(p,park){
  if(p.rail||p.surface!=='snow')return null;
  return park.find(f=>f.kind==='rail' && Math.abs(f.x-p.x)<1.85 &&
    p.s-f.s>=RAIL.on-p.v*.52 && p.s-f.s<RAIL.off-.05-p.v*.39);
}
function targetEntry(p,park){
  const f=nearby(p,park);
  if(!f || p.v<.3)return null;
  const dx=f.x-p.x,side=Math.abs(dx)>.22?Math.sign(dx):0;
  return {f,side,x:p.x,heading:p.heading,dir:0,age:0,
    assisted:p.level==='beginner'||(p.level==='intermediate'&&Math.abs(dx)<1.25)};
}
function guide(p,dt){
  const a=p.approach;
  if(!a)return;
  a.age+=dt;
  const f=a.f;
  if(p.s-f.s>RAIL.off){p.approach=null;return;}
  if(!a.assisted)return;
  if(!a.dir && Math.abs(p.move)>.24)a.dir=Math.sign(p.move);
  // Keep equipment on the approach side until the base clears the top.
  const remaining=(p.vy+Math.sqrt(Math.max(0,p.vy*p.vy+2*gravity*(p.y-RAIL.h))))/gravity;
  if(p.y>=RAIL.h && !a.clearAt)a.clearAt=a.age;
  const elapsed=a.age-(a.clearAt??a.age);
  const phase=a.clearAt?clamp(elapsed/Math.max(.001,elapsed+remaining),0,1):0;
  const u=phase*phase*(3-2*phase);
  p.x=a.x+(f.x-a.x)*u;p.vx=0;
  const auto=p.level==='beginner';
  if(auto||a.dir){
    const turn=a.dir||((p.board||f.box)?0:a.side||1);
    p.yaw=a.heading+turn*pi*.5*u;p.spin=0;
  }
}
// Keep side-on skis, tips and tails outside a low obstacle until they clear it.
function guardEdges(p,park,oldX){
  if(p.rail||p.y>=RAIL.h-.001)return;
  const span=Math.abs(Math.sin(p.yaw))*.83+(p.board ? .14:.19)*Math.abs(Math.cos(p.yaw));
  const along=Math.abs(Math.cos(p.yaw))*.8;
  for(const f of park){
    if(f.kind!=='rail'||p.s-f.s<RAIL.on-along||p.s-f.s>RAIL.off+along)continue;
    const side=Math.sign(oldX-f.x)||Math.sign(p.x-f.x)||1;
    const limit=(f.box ? .32:.08)+span;
    if((p.x-f.x)*side>=limit)continue;
    if(p.fromRail && p.surface==='air' && p.s-f.s>=RAIL.off)continue;
    p.x=f.x+side*limit;p.vx=0;
    if(p.surface==='snow' && !p.missed){
      announce(p,'Pop beside the feature');p.missed=f;
    }
  }
}
// Sliding the charging thumb past either side triggers one takeoff. Maintain
// the grip while the same pointer remains down, without a second jump on lift.
export function loadPad(p,x,y,park=[]){
  if(p.flick){p.hand=x;p.weight=0;return;}
  const sliding=p.held;
  p.held=true;p.hand=x;p.weight=y;
  if(sliding && p.surface!=='air' && Math.abs(x)>.69 && Math.abs(y)<.5){
    p.weight=0;release(p,park);p.hand=x;p.held=true;p.flick=true;p.gripTimer=.22;p.flickHand=x;
  }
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
function launch(p,impulse,lean,approach=null){
  p.approach=approach;p.airTime=0;
  p.fromRail=!!p.rail;
  p.balance=0;
  p.rail=null;p.surface='air';p.startYaw=p.yaw;
  p.vy=impulse;p.spin=0;p.flip=lean*8.5;p.pitch=lean*.2;
  p.charge=0;p.grabbed='';p.buffer=0;
}
// A release just before contact is buffered. A second jump in midair is impossible.
export function release(p,park=[]){
  if(p.flick){p.held=p.flick=false;p.weight=p.hand=0;return;}
  const power=2.65+2.45*p.charge;
  const lean=Math.abs(p.weight)>.57?p.weight:0;
  p.held=false;p.weight=0;p.hand=0;p.charge=0;
  if(p.surface==='air'){
    if(p.vy<0 && !p.grabbed && !lean){p.buffer=.12;p.bufferPower=power;p.bufferLean=lean;}
    return;
  }
  const a=lean?null:targetEntry(p,park);
  let impulse=power+Math.max(0,p.vy);
  if(a){
    // A small hop on flat snow must still be able to clear a half-metre rail.
    const min=Math.sqrt(2*gravity*Math.max(0,RAIL.h+.07-p.y));
    impulse=Math.max(impulse,min);
    if(a.assisted){
      const distance=a.f.s+RAIL.off-p.s;
      const needed=Math.max(.37,(a.f.s+RAIL.on-p.s)/p.v+.015);
      const ceiling=Math.min(.56,distance/p.v-.01);
      const velocity=t=>(RAIL.h-p.y)/t+gravity*t/2;
      impulse=Math.max(min,clamp(impulse,velocity(needed),velocity(ceiling)));
    }
  }
  launch(p,impulse,lean,a);
}
function contact(p,rail){
  const turn=p.yaw-p.startYaw;
  const snap=rail && !rail.box && !p.board ? pi/2+Math.round((p.yaw-pi/2)/pi)*pi : Math.round(p.yaw/(rail?pi/2:pi))*(rail?pi/2:pi);
  const allowed=p.level==='beginner'?(rail?1.17:1.59):p.level==='intermediate'?(rail ? .77:1.04):(rail ? .58:.82);
  const miss=Math.abs(snap-p.yaw)>allowed||Math.abs(wrap(p.pitch,2*pi))>.9;
  const base=p.fromRail?p.startYaw:p.heading;
  const rotation=Math.round((snap-base)*deg/90)*90;
  const sw=Math.cos(base)<0;
  const flips=Math.round(p.pitch/(2*pi));
  if(miss){
    p.chain=[];p.bank=0;p.entry=0;p.v*=.48;p.vx=0;p.impact=1;
    announce(p,rail?'Missed rail':'Off balance');
    p.yaw=Math.round(p.yaw/pi)*pi;p.pitch=p.flip=p.spin=0;
    if(rail) {p.missed=rail;p.grabbed='';p.approach=null;return;}
  } else {
    if(flips) p.chain.push((flips<0?'Backflip':'Front flip')+(Math.abs(flips)>1?' ×'+Math.abs(flips):''));
    if(p.grabbed) p.chain.push(p.grabbed);
    if(rail){
      if(p.fromRail && rotation) {
        const front=Math.sin(base)*rotation<0;
        p.chain.push(Math.abs(rotation)===180?(front?'Front swap':'Blind swap'):Math.abs(rotation)+'° swap');
      }
      else if(!p.fromRail) p.chain.push(entryName(p.board,p.goofy,p.approach?.side||0,rotation,sw));
      if(rotation) p.entry=Math.sign(rotation);
      p.rail=rail;p.vx=0;p.x=rail.x;
      p.bank+=Math.abs(rotation)+(p.grabbed?100:0)+450*Math.abs(flips);
      announce(p,p.chain.join(' · '));
    }else{
      if(rotation) {
        const pretzel=p.fromRail && Math.abs(rotation)>=270 && Math.sign(turn)===-p.entry;
        p.chain.push((!p.fromRail&&sw?'Switch ':'')+(rotation>0?'Left ':'Right ')+(pretzel?'Pretzel ':'')+Math.abs(rotation)+'°'+(p.fromRail?' off':''));
      }
      const score=Math.round(p.bank)+Math.abs(rotation)+Math.abs(flips)*450+(p.grabbed?100:0);
      if(score>0) {p.points+=score;announce(p,(p.chain.join(' · ')||'Slide')+'  +'+score);}
      else if(turn || p.vy<-2) announce(p,'Landed');
      p.entry=0;p.chain=[];p.bank=0;
    }
    p.yaw=snap;p.impact=clamp(-p.vy/8,.2,1);
  }
  p.approach=null;p.gripTimer=0;
  if(p.flick){p.held=false;p.weight=p.hand=0;}
  p.surface=rail?(rail.box?'box':'rail'):'snow';
  p.heading=p.yaw;p.vy=p.pitch=p.spin=p.flip=p.grab=0;
  if(p.buffer>0 && !miss) launch(p,p.bufferPower,p.bufferLean);
}
function tick(p,park,dt,board,poles){
  const oldX=p.x;
  p.board=board;
  p.sway+=dt*(2.8+p.v*.21);
  const air=p.surface==='air', rail=p.rail, drive=Math.max(0,p.gas);
  p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-6*dt);p.buffer-=dt;
  if(!air){
    p.charge=p.held?Math.min(1,p.charge+dt*1.55):0;
    p.press=follow(p.press,rail?0:p.weight,6.8,dt);
    const push=board?5.5:poles?7.6:6.8;
    const slope=p.v>.06||drive>.05?1.25:0;
    p.v=clamp(p.v+dt*(slope+drive*push+Math.min(0,p.gas)*15-.026*p.v*p.v-Math.abs(p.move)*.7),0,19);
    p.phase+=dt*(6+p.v*.43);
    p.edge=follow(p.edge,rail?0:p.move,9,dt);
    p.vx=rail?0:follow(p.vx,p.edge*Math.min(7,p.v*.8),10,dt);
    p.yaw=p.heading+(rail?0:Math.atan2(p.vx,p.v+.1));
    if(rail) p.bank+=p.v*dt*12;
  } else {
    p.airTime+=dt;
    p.press=follow(p.press,0,12,dt);
    p.spin=follow(p.spin,p.move*11.5,Math.abs(p.move)>.06?10:13,dt);
    p.yaw+=p.spin*dt;
    if(Math.abs(p.weight)>.15) p.flip=follow(p.flip,p.weight*8.6,7,dt);
    else p.flip*=Math.exp(-.24*dt);
    p.pitch+=p.flip*dt;
    p.gripTimer=Math.max(0,p.gripTimer-dt);
    p.grab=follow(p.grab,(p.held||p.gripTimer>0) && Math.abs(p.weight)<.45?1:0,15,dt);
    const hand=p.held?p.hand:p.flickHand;
    if(p.grab>.52 && (p.held||p.gripTimer>0)) p.grabbed=board?(hand<-.35?'Melon':'Indy'):(hand<-.35?'Mute':'Safety');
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
    guide(p,dt);
    if(prev>RAIL.h && p.y<=RAIL.h && p.vy<0){
      const f=park.find(f=>f.kind==='rail' && p.s>=f.s+RAIL.on && p.s<=f.s+RAIL.off && Math.abs(p.x-f.x)<(f.box ? .51:.36)+(p.level==="beginner" ? .2:p.level==="intermediate" ? .08:0));
      if(f){p.y=RAIL.h;contact(p,f);return;}
    }
    if(p.y<=ground.height && p.vy<=Math.max(0,p.v*ground.slope)){
      p.y=ground.height;contact(p,null);
    }
  }
  guardEdges(p,park,oldX);
  if(p.missed && p.s-p.missed.s>=RAIL.off)p.missed=null;
  if(p.surface==='snow')p.pitch=-Math.atan(ground.slope)*Math.cos(p.heading)+p.press*.24;
}
export function advance(p,park,seconds,board=false,poles=false){
  const n=Math.ceil(seconds*120);
  for(let i=0;i<n;i++){
    const dt=seconds/n;
    tick(p,park,dt,board,poles);
    const air=p.surface==='air', tuck=Math.max(0,p.gas)*clamp((p.v-6)/6,0,1);
    const load=Math.abs(p.press);
    const bend=air ? .14+.25*clamp(p.airTime*5,0,1)+.48*p.grab:
      .27+.31*tuck+(.49-.19*load)*p.charge+.45*p.impact+.11*Math.abs(p.edge)+(p.rail ? .13:0);
    p.flex=follow(p.flex,clamp(bend,.14,.93),air?17:12,dt);
    p.arm=follow(p.arm,air||p.rail ? .77:.35+.32*load-.22*tuck,8,dt);
    p.reach=follow(p.reach,air?p.grab:0,18,dt);
  }
}
export function animateRide(p,r){
  const air=p.surface==='air', rail=!!p.rail, board=r.board;
  const drive=board||air||rail||p.held?0:Math.max(0,p.gas);
  const push=drive*clamp((11-p.v)/4,0,1), skate=push*(r.o.poles?clamp((5-p.v)/2,0,1):1);
  const beat=Math.sin(p.phase), stride=skate*beat;
  const flex=air?0:p.press, breath=.018*Math.sin(p.sway);
  const pose={
    crouch:p.flex+breath, arms:p.arm+breath,wide:rail?1:.48+.43*Math.abs(stride),
    counter:flex,hipX:board?flex*(r.o.goofy?-1:1)*.123:stride*.043,
    skate:stride,footZ:[stride*.21,-stride*.21],lift:[Math.max(0,-stride)*.11,Math.max(0,stride)*.11],
    push:r.o.poles?push:0,beat,lean:board?0:-flex*.16+breath,shift:board?0:flex*.21,
    tilt:rail?p.balance*.28:board?flex*(r.o.goofy?-1:1)*.19:stride*.08, twist:board?0:rail?-.78*Math.sin(p.yaw):-.22*p.edge,
    look:board?(r.o.goofy?-1:1):rail?-.72*Math.sin(p.yaw):Math.cos(p.heading)<0?1.2:0,
    grab:p.grabbed.toLowerCase(),grabK:p.reach
  };
  r.pose(pose);
  const pitch=p.pitch;
  r.spin.rotation.set(air?pitch:0,p.yaw,0);
  r.root.rotation.set(air?0:pitch*Math.cos(p.heading),0,air||rail?0:-p.edge*.37);
  r.root.position.set(p.x,p.y+(air||rail?0:Math.abs(Math.sin(.24*p.press))*(board ? .68:.72)),p.s);
}
