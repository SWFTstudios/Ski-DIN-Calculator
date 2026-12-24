// Helmet view. World points, including the arm window, come from the same pose
// as the external camera. Head and eye movement is in headcam.js. Nothing depends
// on earlier frames, so scrubbing reproduces a shot.
import * as T from './vendor/three-0.170.0.module.min.js';
import {RAIL,JUMP,PIPE,pipeAt,jumpGround,railDown} from './rider.js';
import {bakeHead,wearHead} from './headcam.js';
const V=(...p)=>new T.Vector3(...p), clamp=T.MathUtils.clamp;

// What the rider is looking for at distance d, seen from `eye`.
function seek(r,hill,m,d,o,mode,eye,downhill){
  const local=(x,y,z)=>hill.localToWorld(V(x,y,z));
  const z=r.root.position.z,x=r.root.position.x;
  const rail=m.kind==='rail',jump=m.kind==='jump'||m.kind==='drop';
  const arm=mode==='left'||mode==='right';
  let target, label, scan=false;
  if(mode==='scan'){
    scan=true;label='Scan horizon';
    target=eye.clone().addScaledVector(downhill,m.kind==='skin'?-50:50);
    target.y=eye.y;
  }else if(arm){
    const i=mode==='left'?0:1;
    target=r.body.localToWorld(r.windows[i].clone());
    label=(i?'Right':'Left')+' arm gap';
  }else if(rail && d<RAIL.off-1.5){
    target=local(0,RAIL.h,RAIL.off+.5);
    label=m.box?'End of box':'End of rail';
  }else if(m.kind==='pipe'){
    const side=Math.sign(o.wall||m.side*(r.board&&r.o.goofy?-1:1)),top=PIPE.flat+PIPE.r*PIPE.top;
    const at=(s,z)=>{const [x,y]=pipeAt(s);return local(side*x,y,z);};
    if(d<PIPE.lip-2){target=at(top,PIPE.lip);label='Pipe lip';}
    else if(d<PIPE.land){target=at(top*.72,PIPE.land+1.6);label='Landing zone';}
    else{target=local(0,0,Math.max(PIPE.out,z+4));label='Runout';}
  }else if(rail||jump){
    const drop=m.kind==='drop', lip=drop?9.4:JUMP.lip, land=drop?17:JUMP.land;
    if(jump&&d<lip-2.5){
      target=local(0,drop?2.6:JUMP.h,lip);
      label=drop?'Drop edge':'Jump lip';
    }else{
      const end=rail?railDown(m):land;
      target=local(0,jump&&!drop?jumpGround(Math.max(end,z+4)):0,Math.max(end,z+4));
      label=z<end?'Landing zone':'Runout';
    }
  }else if(['carve','short','gates','powder','bumps','leaf'].includes(m.kind)){
    const freq=m.kind==='leaf' ? .42 :.3*(m.freq||(m.kind==='short'?3:['bumps','gates'].includes(m.kind)?2:1.5));
    const look=d+Math.min(5,1.95/freq);
    target=local((m.amp|| (m.kind==='gates'?2:3))*Math.sin(look*freq),0,look);
    label=m.trees?'Open line':m.kind==='bumps'?'Next bumps':'Next arc';
  }else{
    scan=true;label='Scan horizon';
    target=eye.clone().addScaledVector(downhill,m.kind==='skin'?-50:50);
    target.y=eye.y;
  }
  return {target,label,scan,arm,rail,jump};
}
const fallLine=hill=>V(0,0,1).transformDirection(hill.matrixWorld);
// The same target, for a picture of the rider looking at it.
export const lookingAt=(r,hill,m,d,o)=>seek(r,hill,m,d,o,'line',r.head.getWorldPosition(V()),fallLine(hill));

// Works out the head movement for a whole trick. Moves the rider, so pose it again afterwards.
export const headRun=(r,hill,m)=>bakeHead(r,hill,m,(m,d,o,eye)=>{
  const base=fallLine(hill),forward=V(0,0,1).transformDirection(r.head.matrixWorld);
  const {target,scan,rail,jump}=seek(r,hill,m,d,o,'line',eye,base);
  const dir=target.sub(eye).normalize();
  if(m.kind==='skin')base.negate();
  if(!scan)base.lerp(dir,rail||jump?.4:m.kind==='pipe'?.85:.7);
  // Shoulders pull the head a little way round while there is snow or steel underfoot.
  if(!m.sw&&!o.air&&!['jump','rail','pipe','flat','butter'].includes(m.kind)&&forward.dot(base)>.1)base.lerp(forward,.2);
  base.y-=scan?.2:.36;
  return base.normalize();
});

export function helmet(cam,r,hill,m,d,o,mode='line',yaw=0,pitch=0,run=null){
  const {head,H}=r;
  head.updateWorldMatrix(true,false);
  cam.position.copy(head.localToWorld(V(0,.005*H,.074*H)));
  const forward=V(0,0,1).transformDirection(head.matrixWorld);
  const up=V(0,1,0),downhill=fallLine(hill);
  const {target,label,scan,arm,rail,jump}=seek(r,hill,m,d,o,mode,cam.position,downhill);
  const spin=!!((jump||rail||m.kind==='pipe')&&o.air&&(m.spin||m.flip||m.cork||m.out));
  // Wide vertical field includes peripheral equipment. Keep the slope stable
  // between rotations and follow helmet roll through aerials.
  const dir=target.clone().sub(cam.position).normalize();
  if(arm){
    up.transformDirection(head.matrixWorld);
    forward.copy(dir);
  }else if(spin&&jump&&!scan){
    up.transformDirection(head.matrixWorld);
    forward.addScaledVector(up,-.36).normalize();
  }else{
    const base=downhill.clone();
    if(m.kind==='skin')base.negate();
    if(!rail&&!jump&&!scan)base.lerp(dir,.6);
    if(!scan&&rail&&d<RAIL.off-1.5)base.lerp(dir,.30);
    if(!m.sw&&mode!=='scan'&&forward.dot(base)>.1)base.lerp(forward,.28);
    base.y-=scan ? .20 :.42;
    forward.copy(base).normalize();
  }
  cam.up.copy(up);
  cam.lookAt(cam.position.clone().add(forward));
  if(run&&!arm)wearHead(cam,run,d,mode==='scan');
  cam.rotateY(yaw);cam.rotateX(pitch);
  cam.updateMatrixWorld();
  const ndc=target.clone().project(cam);
  let visible=ndc.z>=-1&&ndc.z<=1&&Math.abs(ndc.x)<.89&&Math.abs(ndc.y)<.78;
  const horizon=V(0,1,0).applyQuaternion(cam.quaternion.clone().invert());
  const line=Math.atan2(horizon.x,horizon.y);
  if(scan){
    // Intersect the world-horizontal plane with the centre column of the image.
    ndc.x=0;
    ndc.y=horizon.z*cam.projectionMatrix.elements[5]/horizon.y;
    visible=Math.abs(ndc.y)<.78;
  }
  return {label:visible?label:spin||(run&&!yaw&&!pitch)?'Scan for the landing':'Recenter view',visible,
    x:clamp((ndc.x+1)*50,0,100),y:clamp((1-ndc.y)*50,0,100),scan:scan&&visible,line};
}
