// Metric slope coordinates. Positive X is camera left. Simulation runs in small
// substeps so even a fast rider crosses a narrow contact plane predictably.
import { jumpGround, JUMP, RAIL, dial, grabInfo, orient } from './rider.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const follow=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt));
const pi=Math.PI, deg=180/pi, gravity=14.4;
const wrap=(a,unit)=>a-Math.round(a/unit)*unit;
// The hill pulls all the time. Drag balances it near 61 km/h upright and 79 km/h tucked.
const pull=2.66, upright=.0092, tucked=.0055;
// Park features can be stretched: k scales a jump, long adds metres to a rail.
export const railEnd=f=>RAIL.off+(f.long||0);
const along=(f,s)=>(s-f.s)/(f.k||1);
export function spawn(){
  return {level:'advanced',board:false,goofy:false,flick:false,gripTimer:0,approach:null,flex:.26,reach:0,airTime:0,sway:0,arm:.35,
    s:-30,x:0,y:0,v:0,vx:0,vy:0,heading:0,yaw:0,pitch:0,spin:0,flip:0,
    surface:'snow',rail:null,charge:0,press:0,impact:0,phase:0,edge:0,grab:0,
    startYaw:0,fromRail:false,entry:0,chain:[],points:0,msg:'',ttl:0,buffer:0,
    move:0,gas:0,weight:0,hand:0,held:false,grabbed:'',bank:0,balance:0,missed:null,
    axis:0,lean:0,stretch:0,grade:0,spinReady:true,flipReady:true,gasReady:true,settling:false,
    grip:null,holds:{},grabs:[],sector:null,again:false,liftAt:-9,restFor:0,spent:false,slide:0};
}
export function neutral(p){
  Object.assign(p,{flick:false,gripTimer:0,move:0,gas:0,weight:0,hand:0,held:false,charge:0,buffer:0,press:0,grip:null,sector:null,spent:false});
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
    p.s-f.s>=RAIL.on-p.v*.52 && p.s-f.s<railEnd(f)-.05-p.v*.39);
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
  if(p.s-f.s>railEnd(f)){p.approach=null;return;}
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
    if(f.kind!=='rail'||p.s-f.s<RAIL.on-along||p.s-f.s>railEnd(f)+along)continue;
    const side=Math.sign(oldX-f.x)||Math.sign(p.x-f.x)||1;
    const limit=(f.box ? .32:.08)+span;
    if((p.x-f.x)*side>=limit)continue;
    if(p.fromRail && p.surface==='air' && p.s-f.s>=railEnd(f))continue;
    p.x=f.x+side*limit;p.vx=0;
    if(p.surface==='snow' && !p.missed){
      announce(p,'Pop beside the feature');p.missed=f;
    }
  }
}
// The grab pad. On snow it loads the pop. In the air it is a dial seen from above:
// push toward the tips, tails or either ski and the hand goes there.
// Sliding the charging thumb out sideways pops straight into that grab.
export function loadPad(p,x,y,park=[]){
  const sliding=p.held, far=Math.hypot(x,y);
  if(p.surface==='air'){
    if(!sliding){p.carry=false;p.again=p.airTime-p.liftAt<.38;p.sector=null;p.restFor=0;}
    p.held=true;p.hand=x;p.weight=y;
    if(far>.42)aimGrab(p,Math.round(Math.atan2(x,y)/(pi/4)+8)%8);
    return;
  }
  p.held=true;
  if(p.spent)return;
  p.hand=x;p.weight=y;
  if(sliding && far>.8 && Math.abs(x)>.55){
    p.weight=0;release(p,park);p.held=p.flick=true;p.hand=x;p.weight=y;
    aimGrab(p,Math.round(Math.atan2(x,y)/(pi/4)+8)%8);
  }
}
function aimGrab(p,sector){
  if(sector===p.sector)return;
  const both=p.again && sector===p.lastSector;
  p.sector=p.lastSector=sector;p.again=false;
  const {rest,ring}=dial(p.board), pair=sector==='rest'?rest:ring[sector];
  p.grip=pair[+both];p.gripTimer=.3;
  // The first tap of a double tap isn't a grab of its own.
  if(both && pair[0]!==pair[1] && p.grabs.at(-1)===grabInfo(p.board,pair[0]))p.grabs.pop();
}
// Names the grab a second tap would give, for the on-screen hint.
export function doubleTap(p){
  if(p.sector===null||!p.grip)return '';
  const {rest,ring}=dial(p.board), next=(p.sector==='rest'?rest:ring[p.sector])[1];
  return next===p.grip?'':grabInfo(p.board,next).name;
}

function terrain(p,park){
  for(const f of park){
    const k=f.kind==='jump'?f.k||1:1, d=(p.s-f.s)/k, dx=Math.abs(p.x-f.x);
    if(f.kind==='jump' && dx<=1.8*Math.sqrt(k) && d>=6 && d<=JUMP.lip)
      return {height:k*jumpGround(d),slope:.53125*((d-6)/4)**.7};
    if(f.kind==='jump' && dx<=2.5*Math.sqrt(k) && d>=10.6 && d<JUMP.end)
      return {height:k*jumpGround(d),slope:(jumpGround(d+.01)-jumpGround(d))/.01};
    if(f.kind==='rail' && dx<=1 && d>=6 && d<=RAIL.hop)
      return {height:.34*((d-6)/2)**1.4,slope:.238*((d-6)/2)**.4};
  }
  return {height:0,slope:0};
}
function announce(p,msg){p.msg=msg;p.ttl=1.65;}
// Seconds until the skis touch down on whatever is below by then.
export function timeLeft(p,park){
  const at=h=>(p.vy+Math.sqrt(Math.max(0,p.vy*p.vy+2*gravity*(p.y-h))))/gravity;
  const t=at(0), s=p.s+p.v*t;
  return at(Math.min(p.y,terrain({s,x:p.x+p.vx*t},park).height));
}
function launch(p,impulse,approach=null){
  p.approach=approach;p.airTime=0;
  p.fromRail=!!p.rail;
  p.balance=0;
  p.rail=null;p.surface='air';p.startYaw=p.yaw;
  p.vy=impulse;p.spin=0;p.flip=0;p.pitch=p.pitch*.4;p.axis=0;p.lean=0;p.settling=false;
  p.charge=0;p.grabbed='';p.buffer=0;p.grip=null;p.sector=null;p.grabs=[];p.liftAt=-9;p.restFor=0;p.left=1;p.carry=false;
  // Whatever the steering thumb was doing on the snow is not a trick. Speed up or
  // brake never carries into a flip, and a gentle steer never carries into a spin.
  // A full sideways hold is a wind-up, and rail turns stay direct.
  p.flipReady=Math.abs(p.gas)<.3;
  p.spinReady=p.fromRail||!!approach||Math.abs(p.move)<.2||Math.abs(p.move)>.72;
}
// A release just before contact is buffered. A second jump in midair is impossible.
export function release(p,park=[]){
  const spent=p.spent;
  p.spent=p.flick=false;
  if(spent){p.held=false;p.weight=p.hand=0;return;}
  const power=2.65+2.45*p.charge;
  p.held=false;p.weight=0;p.hand=0;p.charge=0;
  if(p.surface==='air'){
    if(p.vy<0 && !p.grip && !p.grabs.length){p.buffer=.12;p.bufferPower=power;}
    p.liftAt=p.airTime;p.again=false;p.sector=null;
    return;
  }
  const a=targetEntry(p,park);
  let impulse=power+Math.max(0,p.vy);
  if(a){
    // A small hop on flat snow must still be able to clear a half-metre rail.
    const min=Math.sqrt(2*gravity*Math.max(0,RAIL.h+.07-p.y));
    impulse=Math.max(impulse,min);
    if(a.assisted){
      const distance=a.f.s+railEnd(a.f)-p.s;
      const needed=Math.max(.37,(a.f.s+RAIL.on-p.s)/p.v+.015);
      const ceiling=Math.min(.56,distance/p.v-.01);
      const velocity=t=>(RAIL.h-p.y)/t+gravity*t/2;
      impulse=Math.max(min,clamp(impulse,velocity(needed),velocity(ceiling)));
    }
  }
  launch(p,impulse,a);
}
// Spins are counted the way riders count them: a flip adds a full turn, so a
// front flip with a half spin is a misty 540. Names follow the rider, not the hill.
export function trickName(rotation,flips,lean,sw,shoulder=false){
  if(sw){flips=-flips;lean=-lean;}
  const n=Math.abs(flips), many=['','','Double ','Triple ','Quad '][Math.min(n,4)], tag=sw?'Switch ':'';
  if(!rotation)return n?tag+(n>1?many:'')+(n>1?(flips<0?'backflip':'front flip'):flips<0?'Backflip':'Front flip'):'';
  const spin=Math.abs(rotation)+360*n, off=Math.abs(lean)>.62;
  const style=n?many.toLowerCase()+(flips>0?'misty ':n>1?'cork ':shoulder?'flatspin ':'rodeo '):off?(lean>0?'bio ':'cork '):'';
  return tag+(rotation>0?'Left ':'Right ')+style+spin+'°';
}
function contact(p,rail){
  const turn=p.yaw-p.startYaw;
  const snap=rail && !rail.box && !p.board ? pi/2+Math.round((p.yaw-pi/2)/pi)*pi : Math.round(p.yaw/(rail?pi/2:pi))*(rail?pi/2:pi);
  const allowed=p.level==='beginner'?(rail?1.17:1.59):p.level==='intermediate'?(rail ? .77:1.04):(rail ? .58:.82);
  const miss=Math.abs(snap-p.yaw)>allowed||Math.abs(wrap(p.pitch,2*pi))>(p.level==='advanced'?.75:1.05);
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
    const grabScore=p.grabs.reduce((n,g)=>n+g.pts,0)*Math.max(1,p.grabs.length);
    const offAxis=Math.abs(p.lean)>.62 && !flips && Math.abs(rotation)>=180?120:0;
    const airScore=Math.round(grabScore)+450*Math.abs(flips)+offAxis;
    if(rail){
      if(flips)p.chain.push(trickName(0,flips,0,sw));
      if(p.fromRail && rotation) {
        const front=Math.sin(base)*rotation<0;
        p.chain.push(Math.abs(rotation)===180?(front?'Front swap':'Blind swap'):Math.abs(rotation)+'° swap');
      }
      else if(!p.fromRail) p.chain.push(entryName(p.board,p.goofy,p.approach?.side||0,rotation,sw));
      if(rotation) p.entry=Math.sign(rotation);
      p.rail=rail;p.vx=0;p.x=rail.x;
      if(p.grabbed)p.chain.push(p.grabbed);
      p.bank+=Math.abs(rotation)+airScore;
      announce(p,p.chain.join(' · '));
    }else{
      if(p.fromRail && flips)p.chain.push(trickName(0,flips,0,sw));
      if(!p.fromRail && (rotation||flips))p.chain.push(trickName(rotation,flips,p.lean,sw,p.shoulder));
      else if(rotation) {
        const pretzel=p.fromRail && Math.abs(rotation)>=270 && Math.sign(turn)===-p.entry;
        p.chain.push((rotation>0?'Left ':'Right ')+(pretzel?'Pretzel ':'')+Math.abs(rotation)+'° off');
      }
      if(p.grabbed)p.chain.push(p.grabbed);
      const score=Math.round(p.bank)+Math.abs(rotation)+airScore;
      if(score>0) {p.points+=score;announce(p,(p.chain.join(' · ')||'Slide')+'  +'+score);}
      else if(turn || p.vy<-2) announce(p,'Landed');
      p.entry=0;p.chain=[];p.bank=0;
    }
    p.yaw=snap;p.impact=clamp(-p.vy/8,.2,1);
  }
  p.approach=null;p.gripTimer=0;p.grip=null;p.sector=null;p.settling=false;
  // A thumb still resting on the grab or a flip must not pop, brake or carve on landing.
  if(p.held){p.held=false;p.spent=true;p.weight=p.hand=0;}
  p.flick=false;p.gasReady=p.gas>-.3;p.slide=.32;
  p.surface=rail?(rail.box?'box':'rail'):'snow';
  p.heading=p.yaw;p.vy=p.pitch=p.spin=p.flip=p.lean=p.axis=0;
  if(p.buffer>0 && !miss) launch(p,p.bufferPower);
}
// Left thumb in the air. Sideways spins, up and down flips, and the diagonals in
// between go off axis: a little lean corks it, more takes it right round.
function rotate(p,dt){
  const helped=p.level!=='advanced';
  const x=p.spinReady?p.move:0, y=p.flipReady?p.gas:0, size=Math.hypot(x,y);
  const tilt=size>.3?Math.atan2(Math.abs(y),Math.abs(x)):0; // 0 flat, 90° straight over
  const full=2*pi, half=pi, dir=Math.sign(y), turn=Math.sign(x);
  // Upright is either back the way you came or on round to the next one. Assisted
  // riders commit to one while there is still time to reach it.
  const under=full*Math.floor(p.pitch/full), away=(goal)=>{const d=goal-p.pitch;return Math.abs(d)/10.5+(d*p.flip<0?.1+Math.abs(p.flip)*.017:.09);};
  const slack=[under,under+full].map(g=>p.left-away(g));
  let upright=full*Math.round((p.pitch+(helped?p.flip*.2:0))/full);
  if(helped && !p.settling && !p.approach && (Math.max(...slack)<.09||p.left<.27)){p.settling=true;p.goal=slack[0]>slack[1]?under:under+full;}
  if(p.settling)upright=p.goal;
  else if(helped && slack[+(upright>under)]<.05 && slack[+(upright<=under)]>.05)upright=upright>under?under:under+full;
  // A tight tuck turns faster, open legs slower.
  const quick=1+.1*(p.tucked||0)-.16*(p.stretch||0);
  const free=!p.settling;
  const spinning=free && Math.abs(x)>.06 && tilt<1.36, inverted=free && size>.3 && tilt>.87, corked=free && spinning && tilt>.42 && !inverted;
  if(spinning)p.spin=follow(p.spin,x*(inverted?6.2:11.5)*quick,10,dt);
  else if(helped && !p.approach && !p.fromRail){
    const goal=half*Math.round((p.yaw+p.spin*.13)/half);
    p.spin=follow(p.spin,clamp((goal-p.yaw)*11,-12,12),16,dt);
  } else p.spin=follow(p.spin,0,13,dt);
  p.yaw+=p.spin*dt;
  if(inverted){
    // Which shoulder leads: over the back is a rodeo or misty, late over the side is a flatspin.
    if(Math.abs(p.pitch)<.5 && !p.lean){
      p.shoulder=dir<0 && Math.abs(p.yaw-p.startYaw)>half/2;
      p.axisGoal=(tilt>1.36?0:p.shoulder?1.05:.5)*(turn||0)*-dir;
    }
    p.flip=follow(p.flip,dir*9.6*Math.min(1,Math.abs(y)*1.15)*quick,7,dt);
  } else if(corked){
    const goal=upright+dir*1.28*clamp((p.left-.12)*4,0,1);
    if(Math.abs(p.pitch)<.3)p.axisGoal=.62*turn*-dir;
    p.flip=follow(p.flip,clamp((goal-p.pitch)*7,-7,7),14,dt);
  } else if(helped||Math.abs(wrap(p.pitch,full))<1.3 && Math.abs(p.flip)<4.5)
    p.flip=follow(p.flip,clamp((upright-p.pitch)*9,-12,12),14,dt);
  else p.flip*=Math.exp(-.24*dt);
  p.axis=follow(p.axis,p.axisGoal||0,9,dt);
  p.pitch+=p.flip*dt;
  if(corked){const l=p.pitch-upright;if(Math.abs(l)>Math.abs(p.lean))p.lean=l;}
}
// Right thumb in the air. Grabs melt into each other, and each new one that
// really connects joins the trick.
function grab(p,dt){
  p.gripTimer=Math.max(0,p.gripTimer-dt);
  if(p.held && p.sector===null && !p.carry){p.restFor+=dt;if(p.restFor>.16)aimGrab(p,'rest');}
  if(!p.held && !p.gripTimer)p.grip=null;
  const on=p.left>.17?p.grip:null; // let go in time to land
  if(on && !(on in p.holds))p.holds[on]=0;
  for(const id in p.holds){
    p.holds[id]=follow(p.holds[id],id===on?1:0,id===on?13:11,dt);
    if(id!==on && p.holds[id]<.004)delete p.holds[id];
  }
  const got=on && p.holds[on]>.72 && grabInfo(p.board,on);
  if(got && !p.grabs.includes(got)){p.grabs.push(got);p.grabbed=p.grabs.map(g=>g.name).join(' to ');}
  p.tucked=p.stretch=0;
  for(const id in p.holds)p[grabInfo(p.board,id).free?'stretch':'tucked']+=p.holds[id];
}
function tick(p,park,dt,board,poles){
  const oldX=p.x;
  p.board=board;
  p.sway+=dt*(2.8+p.v*.21);
  const air=p.surface==='air', rail=p.rail, drive=Math.max(0,p.gas);
  if(Math.abs(p.gas)<.25)p.gasReady=p.flipReady=true;
  if(Math.abs(p.move)<.2)p.spinReady=true;
  p.ttl=Math.max(0,p.ttl-dt);p.impact*=Math.exp(-6*dt);p.buffer-=dt;p.slide=Math.max(0,p.slide-dt);
  if(!air){
    if(p.held && p.spent)p.held=false;
    p.charge=p.held?Math.min(1,p.charge+dt*1.55):0;
    p.press=follow(p.press,rail?0:p.weight,6.8,dt);
    // Skating and poling get you going. Past that, tucking just cuts the drag.
    const push=(board?5.5:poles?7.6:6.8)*clamp((10-p.v)/3,0,1);
    const brake=p.gasReady?Math.min(0,p.gas):0;
    const rolling=p.v>.06||drive>.05, tuck=drive*clamp((p.v-6)/4,0,1);
    const drag=upright+(tucked-upright)*tuck+(brake?.012:0);
    const scrub=rail?0:p.edge*p.edge*p.v*.11;
    p.v=clamp(p.v+dt*((rolling && !brake?(rail?.9:pull-gravity*.18*p.grade):0)+drive*push+brake*15-drag*p.v*p.v-scrub),0,24);
    p.phase+=dt*(6+p.v*.43);
    // Ease back into steering after a landing, so the last of a spin isn't a hard turn.
    p.edge=follow(p.edge,rail?0:p.move*(1-p.slide/.32),9,dt);
    p.vx=rail?0:follow(p.vx,p.edge*Math.min(7,p.v*.8),10,dt);
    p.yaw=p.heading+(rail?0:Math.atan2(p.vx,p.v+.1));
    if(rail) p.bank+=p.v*dt*12;
  } else {
    p.airTime+=dt;p.left=timeLeft(p,park);
    p.press=follow(p.press,0,12,dt);
    rotate(p,dt);
    grab(p,dt);
    p.vx*=Math.exp(-.36*dt);
  }
  p.x=clamp(p.x+p.vx*dt,-9.6,9.6);p.s+=p.v*dt;
  const ground=terrain(p,park);
  if(rail){
    p.balance=follow(p.balance,p.move,8,dt);
    if(p.s>=rail.s+railEnd(rail)) launch(p,.12);
    else {p.y=RAIL.h;p.vy=0;}
  }else if(!air){
    if(p.y>ground.height+.065){
      // Still loading at the lip: spring off it, and keep the thumb down as the grab hand.
      const loaded=p.held && p.grade>.2 && p.charge>0, power=loaded?2.65+2.45*p.charge:0;
      launch(p,Math.max(0,p.vy)+power);p.carry=loaded;p.weight=p.hand=0;
    }
    else {p.y=ground.height;p.vy=p.v*ground.slope*.65;}
    p.grade=ground.slope;
  }else{
    const prev=p.y;
    p.y+=p.vy*dt-.5*gravity*dt*dt;p.vy-=gravity*dt;
    guide(p,dt);
    if(prev>RAIL.h && p.y<=RAIL.h && p.vy<0){
      const f=park.find(f=>f.kind==='rail' && p.s>=f.s+RAIL.on && p.s<=f.s+railEnd(f) && Math.abs(p.x-f.x)<(f.box ? .51:.36)+(p.level==="beginner" ? .2:p.level==="intermediate" ? .08:0));
      if(f){p.y=RAIL.h;contact(p,f);return;}
    }
    if(p.y<=ground.height && p.vy<=Math.max(0,p.v*ground.slope)){
      p.y=ground.height;contact(p,null);
    }
  }
  guardEdges(p,park,oldX);
  if(p.missed && p.s-p.missed.s>=railEnd(p.missed))p.missed=null;
  if(p.surface==='snow')p.pitch=-Math.atan(ground.slope)*Math.cos(p.heading)+p.press*.24;
}
export function advance(p,park,seconds,board=false,poles=false){
  const n=Math.ceil(seconds*120);
  for(let i=0;i<n;i++){
    const dt=seconds/n;
    tick(p,park,dt,board,poles);
    const air=p.surface==='air', tuck=Math.max(0,p.gas)*clamp((p.v-6)/6,0,1);
    const load=Math.abs(p.press);
    const bend=air ? .14+.34*clamp(p.airTime*5,0,1)*clamp(p.left*4,0,1)+(p.flip>3||p.flip<-3?.3:0):
      .27+.31*tuck+(.49-.19*load)*p.charge+.45*p.impact+.11*Math.abs(p.edge)+(p.rail ? .13:0);
    p.flex=follow(p.flex,clamp(bend,.14,.93),air?17:12,dt);
    p.arm=follow(p.arm,air||p.rail ? .77:.35+.32*load-.22*tuck,8,dt);
    if(!air)for(const id in p.holds)if((p.holds[id]=follow(p.holds[id],0,22,dt))<.004)delete p.holds[id];
    // Legs fold up under the hips in the air and reach down again to land.
    p.reach=follow(p.reach,air?clamp(p.airTime*5,0,1)*clamp((p.left-.06)*4.5,0,1):0,20,dt);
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
    holds:p.holds,float:p.reach
  };
  r.pose(pose);
  const pitch=p.pitch;
  if(air)orient(r,p.yaw,pitch,p.axis);else r.spin.rotation.set(0,p.yaw,0);
  r.root.rotation.set(air?0:pitch*Math.cos(p.heading),0,air||rail?0:-p.edge*.37);
  r.root.position.set(p.x,p.y+(air||rail?0:Math.abs(Math.sin(.24*p.press))*(board ? .68:.72)),p.s);
}
