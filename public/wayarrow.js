/* The arrow that hangs over where you go next in a race or a contest: the next gate, the next jump, the finish. It stands in the world, about the same size however far
   off it is, and shows faintly through whatever is in front of it. When the spot is out of the picture it waits at that side and points there. It only points:
   nothing steers you. arena.js and race.js say where it goes. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// Its tip is at 0,0 and it points down. The dark rim is drawn first, in the same mesh.
function shape(){
  const ring=(tip,w,h,n,top)=>[[0,tip],[w,h],[n,h],[n,top],[-n,top],[-n,h],[-w,h]], pos=[], col=[], index=[];
  for(const [pts,c] of [[ring(-.2,.94,.9,.42,1.72),[.03,.04,.05]],[ring(0,.68,.78,.28,1.58),[.62,1,.022]]]){const n=pos.length/3;for(const [x,y] of pts){pos.push(x,y,0);col.push(...c);}index.push(n,n+1,n+6,n+2,n+3,n+4,n+2,n+4,n+5);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(index);return g;
}
export const SIDE=.8, HIGH=.5, TOP=.45; // how far out and up in the picture it may go, 1 being the edge. Above TOP are the speed and the points.
export function makeArrow({scene,cam}){
  const geo=shape(), skin=o=>new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,fog:false,toneMapped:false,side:THREE.DoubleSide,...o}), solid=skin({}), ghost=skin({depthTest:false});
  const root=new THREE.Group(), a=new THREE.Mesh(geo,ghost), b=new THREE.Mesh(geo,solid);a.renderOrder=40;b.renderOrder=41;a.frustumCulled=b.frustumCulled=false;root.add(a,b);root.visible=false;scene.add(root);
  const at=new THREE.Vector3(), to=new THREE.Vector3(), v=new THREE.Vector3(), up=new THREE.Vector3(), turn=new THREE.Quaternion(), Z=new THREE.Vector3(0,0,1);let live=false, clock=0;
  return {
    root, hide(){root.visible=live=false;},
    /* Once a picture, after the camera is set. `spot` is {x, y, z} of the tip, or null for none. `over` lifts it clear of a name that hangs there too (marks.js). `still` is for who asked for less motion. */
    draw(dt,spot,still=false,over=0){
      if(!spot){this.hide();return;}
      to.set(spot.x,spot.y,spot.z);if(!live||at.distanceTo(to)>400)at.copy(to);else at.lerp(to,1-Math.exp(-dt*7));live=root.visible=true;clock+=dt;
      const far=cam.position.distanceTo(at), tan=Math.tan(cam.fov*Math.PI/360)/(cam.zoom||1);
      v.copy(at).applyMatrix4(cam.matrixWorldInverse);const front=v.z<-.5, right=v.x>0, x=front?v.x/(-v.z*tan*cam.aspect):right?9:-9, y=front?v.y/(-v.z*tan):0;
      const out=Math.abs(x)>1, size=Math.max(.9,far*tan*.085);
      if(out){ // at the side of the picture, turned to point that way
        const d=6;root.position.set((right?SIDE:-SIDE)*d*tan*cam.aspect,clamp(y,0,HIGH)*d*tan,-d).applyMatrix4(cam.matrixWorld);
        root.quaternion.copy(cam.quaternion).multiply(turn.setFromAxisAngle(Z,right?Math.PI/2:-Math.PI/2));root.scale.setScalar(d*tan*.085);solid.opacity=0;ghost.opacity=.95;
      }else{
        root.position.copy(at);root.position.y+=size*over;if(!still)root.position.y+=size*.14*(1+Math.sin(clock*3.4));
        v.copy(root.position).applyMatrix4(cam.matrixWorldInverse);const high=v.y+v.z*tan*TOP;if(v.z<-.5&&high>0)root.position.addScaledVector(up.set(0,1,0).applyQuaternion(cam.quaternion),-high);
        root.rotation.set(0,Math.atan2(cam.position.x-at.x,cam.position.z-at.z),0);root.scale.setScalar(size);
        const near=clamp((far-5)/9,0,1);solid.opacity=.95*near;ghost.opacity=.3*near;
      }
      b.visible=!out;
    }
  };
}
