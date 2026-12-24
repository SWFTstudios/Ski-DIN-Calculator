// Helmet view. World points, including the arm window, come from the same pose
// as the external camera. No frame history, so scrubbing reproduces a shot.
import * as T from './vendor/three-0.170.0.module.min.js';
import {RAIL,JUMP,jumpGround} from './rider.js';
const V=(...p)=>new T.Vector3(...p), clamp=T.MathUtils.clamp;

export function helmet(cam,r,hill,m,d,o,mode='line',yaw=0,pitch=0){
  const {head,H}=r;
  head.updateWorldMatrix(true,false);
  cam.position.copy(head.localToWorld(V(0,.005*H,.074*H)));
  const local=(x,y,z)=>hill.localToWorld(V(x,y,z));
  const forward=V(0,0,1).transformDirection(head.matrixWorld);
  const up=V(0,1,0),downhill=V(0,0,1).transformDirection(hill.matrixWorld);
  const z=r.root.position.z,x=r.root.position.x;
  const rail=m.kind==='rail',jump=m.kind==='jump'||m.kind==='drop';

  const arm=mode==='left'||mode==='right';
  const spin=!!(jump&&o.air&&(m.spin||m.flip||m.cork));
  let target, label, scan=false;
  if(mode==='scan'){
    scan=true;label='Scan horizon';
    target=cam.position.clone().addScaledVector(downhill,m.kind==='skin'?-50:50);
    target.y=cam.position.y;
  }else if(arm){
    const i=mode==='left'?0:1;
    target=r.body.localToWorld(r.windows[i].clone());
    label=(i?'Right':'Left')+' arm gap';
  }else if(rail && d<RAIL.off-1.5){
    target=local(0,RAIL.h,RAIL.off+.5);
    label=m.box?'End of box':'End of rail';
  }else if(rail||jump){
    const drop=m.kind==='drop', lip=drop?9.4:JUMP.lip, land=drop?17:JUMP.land;
    if(jump&&d<lip-2.5){
      target=local(0,drop?2.6:JUMP.h,lip);
      label=drop?'Drop edge':'Jump lip';
    }else{
      const end=rail?RAIL.down:land;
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
    target=cam.position.clone().addScaledVector(downhill,m.kind==='skin'?-50:50);
    target.y=cam.position.y;
  }
  // Wide vertical field includes peripheral equipment. Keep the slope stable
  // between rotations and follow helmet roll through aerials.
  const dir=target.clone().sub(cam.position).normalize();
  if(arm){
    up.transformDirection(head.matrixWorld);
    forward.copy(dir);
  }else if(spin&&!scan){
    up.transformDirection(head.matrixWorld);
    forward.addScaledVector(up,-.36).normalize();
  }else{
    const base=downhill.clone();
    if(m.kind==='skin')base.negate();
    if(!rail&&!jump&&!scan)base.lerp(dir,.6);
    if(!scan&&rail&&d<RAIL.off-1.5)base.lerp(dir,.30);
    if(!m.sw&&forward.dot(base)>.1)base.lerp(forward,.28);
    base.y-=scan ? .20 :.42;
    forward.copy(base).normalize();
  }
  cam.up.copy(up);
  cam.lookAt(cam.position.clone().add(forward));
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
  return {label:visible?label:spin?'Scan for the landing':'Recenter view',visible,
    x:clamp((ndc.x+1)*50,0,100),y:clamp((1-ndc.y)*50,0,100),scan:scan&&visible,line};
}
