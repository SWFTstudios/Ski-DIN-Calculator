/* Lamps you bring yourself: one on the rider's helmet and, in a film, one on the camera.
   Things that take light (you, rails, boxes) are lit by real spotlights. Snow and trees carry the dark of the night in their own colours, so
   a spotlight would hardly show on them: they work the same two lamps out for themselves with `BEAM`. */
import * as T from './vendor/three-0.170.0.module.min.js';
const LED=[.105,.166]; // on the forehead, just above the goggles
const at=[new T.Vector4(),new T.Vector4()], to=[new T.Vector4(0,0,1,.8),new T.Vector4(0,0,1,.7)];
export const LAMP={beamAt:{value:at},beamTo:{value:to}}; // place and strength, then the way it points and how narrow it is
export const BEAM=`uniform vec4 beamAt[2],beamTo[2];
  // How much lamplight reaches a spot. n is the way it faces, or 0 for something ragged like a tree.
  vec3 beams_(vec3 w,vec3 n){vec3 sum=vec3(0.);for(int i=0;i<2;i++){if(beamAt[i].w<=0.)continue;
    vec3 d=w-beamAt[i].xyz;float l=max(length(d),.05),c=dot(d,beamTo[i].xyz)/l,cone=smoothstep(beamTo[i].w,1.,c);cone*=cone;
    float turn=dot(n,n)<.1?.8:.18+.82*max(0.,-dot(n,d)/l),far=1./(1.+l*l/(i==0?46.:20.))*smoothstep(38.,16.,l);
    sum+=beamAt[i].w*cone*turn*far*(i==0?vec3(.95,.98,1.04):vec3(1.04,1.,.94));}return sum;}`;
export const lendBeams=s=>{s.uniforms.beamAt=LAMP.beamAt;s.uniforms.beamTo=LAMP.beamTo;};
export function makeBeams(scene){
  const spot=(hue,reach,angle)=>{const l=new T.SpotLight(hue,0,reach,angle,.75,1.3);l.visible=false;scene.add(l,l.target);return l;};
  const helmet=spot('#eef4ff',30,.62), camera=spot('#fff6ea',20,.95), pos=new T.Vector3(), way=new T.Vector3(), eye=new T.Vector3(), q=new T.Quaternion();
  // The lens of the lamp, with a flare that shows when it looks at you.
  const n=64, d=new Uint8Array(n*n*4).fill(255);for(let i=0;i<n*n;i++){const x=(i%n-31.5)/32, y=(Math.floor(i/n)-31.5)/32, r=Math.hypot(x,y);d[i*4+3]=255*Math.max(0,Math.min(1,Math.exp(-r*r*90)+.32*Math.exp(-r*5.2)*Math.max(0,1-r)+.3*Math.exp(-Math.abs(y)*60)*Math.max(0,1-Math.abs(x))**2));}
  const map=new T.DataTexture(d,n,n);map.magFilter=T.LinearFilter;map.needsUpdate=true;
  const flare=new T.Sprite(new T.SpriteMaterial({map,color:'#f2f7ff',transparent:true,depthWrite:false,blending:T.AdditiveBlending,fog:false}));flare.visible=false;scene.add(flare);
  const body=new T.Mesh(new T.BoxGeometry(.062,.04,.034),new T.MeshLambertMaterial({color:'#15181c'})), lens=new T.Mesh(new T.CircleGeometry(.016,14).translate(0,0,.0176),new T.MeshBasicMaterial({color:'#ffffff'}));body.add(lens);
  return {
    /* `worn` 0 to 1 is the helmet lamp of rider `r`, `lit` 0 to 1 the one on the camera. `own` is looking out of the rider's own eyes. */
    follow(r,cam,worn,lit,own){
      const on=worn>0&&r?.head;if(body.parent!==(on?r.head:null)){body.removeFromParent();if(on)r.head.add(body);}
      helmet.visible=!!on;camera.visible=lit>0;flare.visible=false;at[0].w=on?2.3*worn:0;at[1].w=1.15*lit;
      if(on){
        body.position.set(0,LED[0],LED[1]);body.visible=!own;r.head.updateWorldMatrix(true,false);
        pos.set(0,LED[0],(LED[1])+.05).applyMatrix4(r.head.matrixWorld);r.head.getWorldQuaternion(q);way.set(0,-.2,1).normalize().applyQuaternion(q);
        helmet.position.copy(pos);helmet.target.position.copy(pos).add(way);helmet.intensity=26*worn;at[0].set(pos.x,pos.y,pos.z,2.6*worn);to[0].set(way.x,way.y,way.z,.70);
        const gap=eye.copy(cam.position).sub(pos).length(), face=Math.max(0,eye.dot(way)/gap);
        if(!own&&face>.1){flare.visible=true;flare.position.copy(pos).addScaledVector(eye,.06/gap);flare.scale.setScalar((.25+1.5*face**5)*Math.min(1.6,.5+gap*.09));flare.material.opacity=Math.min(1,face*1.3)*worn;}
      }
      if(lit>0){cam.getWorldDirection(way);camera.position.copy(cam.position);camera.position.y+=.12;camera.target.position.copy(camera.position).add(way);camera.intensity=4.5*lit;at[1].set(camera.position.x,camera.position.y,camera.position.z,1.15*lit);to[1].set(way.x,way.y,way.z,.52);}
    },
    off(){helmet.visible=camera.visible=flare.visible=false;body.removeFromParent();at[0].w=at[1].w=0;}
  };
}
