/* The shovel in a rider's hands, and the line on the snow that shows where your booter would go. What it all does is in dig.js. It only reads the numbers
   on the rider, so friends and replays show it too. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {HOLD} from './gloves.js';
import {sizeOf,stroke,FULL} from './dig.js';
const V=()=>new THREE.Vector3(), ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
let made=null;
// Along +z from the grip to the blade, about 95 cm, like the ones that fit in a backpack. The hollow side of the blade looks up, +y.
function parts(){
  if(made)return made;const mat=(color,o)=>new THREE.MeshStandardMaterial({color,roughness:.5,...o}), blade=new THREE.PlaneGeometry(.25,.3,10,10), p=blade.attributes.position;
  for(let i=0;i<p.count;i++){const x=p.getX(i), y=p.getY(i), tip=Math.max(0,(y-.02)/.13), narrow=1-.16*tip*tip;p.setXYZ(i,x*narrow,1.9*x*x+.55*Math.max(0,-y-.04)**2*6-.03,y+.15);} // curled up at the sides and the back
  blade.computeVertexNormals();
  return made={blade,shaft:new THREE.CylinderGeometry(.0135,.0135,.6,10).rotateX(Math.PI/2).translate(0,0,.34),neck:new THREE.CylinderGeometry(.018,.022,.12,10).rotateX(Math.PI/2).translate(0,-.008,.66),
    grip:new THREE.CapsuleGeometry(.014,.09,4,8).rotateZ(Math.PI/2),arms:new THREE.TorusGeometry(.05,.01,6,12,Math.PI).rotateX(Math.PI/2),lump:new THREE.IcosahedronGeometry(.115,2).scale(1,.62,1.12),
    red:mat('#ff5a1f',{metalness:.35,side:THREE.DoubleSide}),steel:mat('#2b3138',{metalness:.6,roughness:.35}),black:mat('#15191b'),snow:mat('#f4f8fd',{roughness:.95})};
}
function build(){
  const m=parts(), g=new THREE.Group(), add=(geo,mat,to=g)=>{const o=new THREE.Mesh(geo,mat);o.castShadow=true;to.add(o);return o;};
  add(m.shaft,m.steel);add(m.neck,m.black);add(m.grip,m.black);add(m.arms,m.black);const b=new THREE.Group();b.position.z=.64;g.add(b);add(m.blade,m.red,b);g.load=add(m.lump,m.snow,b);g.load.position.set(0,.045,.14);return g;
}
const held=new WeakMap(), a=V(), b=V(), z=V(), x=V(), y=V(), m4=new THREE.Matrix4(), q=new THREE.Quaternion(), q2=new THREE.Quaternion(), back=V(), up=V();
/* Call right after the rider was posed. */
export function shovel(p,r){
  let g=held.get(r);if(!(p.spade>.02)||!p.foot||p.tumble>0){if(g)g.visible=false;return;}
  if(!g){held.set(r,g=build());r.root.add(g);}
  g.visible=r.root.visible;const H=r.H, k=ease(p.spadeK||0);r.root.updateMatrixWorld();
  [a,b].forEach((v,i)=>{const n=1-i, hand=r.hands[n];hand.updateWorldMatrix(true,false);v.set((n?-1:1)*HOLD[0]*H,HOLD[1]*H,HOLD[2]*H).applyMatrix4(hand.matrixWorld);r.root.worldToLocal(v);}); // a: the right hand, b: the left
  r.hands[1].userData.fold?.(0,1);if(k>.4)r.hands[0].userData.fold?.(0,1);
  r.spin.getWorldQuaternion(q);r.root.getWorldQuaternion(q2).invert();q.premultiply(q2);
  // Carried it lies over the right shoulder, blade behind you. Digging, both hands are on it.
  back.set(-.16,.72,-.62).normalize().applyQuaternion(q);z.subVectors(b,a).normalize();if(k<1)z.copy(back.lerp(z,k).normalize());
  up.set(0,1,0);if(k<1)up.lerp(x.set(0,0,-1).applyQuaternion(q),1-k).normalize();
  x.crossVectors(up,z).normalize();y.crossVectors(z,x);m4.makeBasis(x,y,z);g.quaternion.setFromRotationMatrix(m4);
  g.position.copy(a).addScaledVector(z,-.16*(1-k));g.scale.setScalar(ease(p.spade)*H/1.75);
  const load=p.spadeK>.3?stroke(p.spadeT).load:0;g.load.visible=load>.02;g.load.scale.setScalar(Math.max(.01,load));
}
/* The outline of a full booter, on the snow in front of you: green where it can go, red where it can't. `plan` is what the digger gives, or null. */
export function makeOutline(scene,ground){
  const N=64, pos=new Float32Array(N*3), g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  const line=new THREE.Line(g,new THREE.LineBasicMaterial({transparent:true,opacity:.95,depthTest:false})), {h,angle,width}=sizeOf(FULL), long=h/Math.tan(angle*Math.PI/360), w=width/2;line.frustumCulled=false;line.renderOrder=9;line.visible=false;scene.add(line);
  // Round the ramp, and from its lip an arrow the way it throws you.
  const path=[[0,-w],[-long,-w],[-long,w],[0,w],[0,-w],[0,0],[3.4,0],[2.5,-.7],[3.4,0],[2.5,.7]], lens=path.slice(1).map((q,i)=>Math.hypot(q[0]-path[i][0],q[1]-path[i][1])), all=lens.reduce((a,b)=>a+b), spots=Array.from({length:N},(_,i)=>{let d=all*i/(N-1), j=0;while(j<lens.length-1&&d>lens[j])d-=lens[j++];const t=Math.min(1,d/lens[j]);return path[j].map((v,k)=>v+(path[j+1][k]-v)*t);});
  return {show(plan){
    line.visible=!!plan;if(!plan)return;const c=Math.cos(plan.way), n=Math.sin(plan.way);
    spots.forEach(([u,v],i)=>{const s=plan.s+u*c-v*n, x=plan.x+u*n+v*c;pos.set([x,ground(s,x)+.05,s],i*3);});g.attributes.position.needsUpdate=true;line.material.color.set(plan.no?'#ff3b30':'#17c964');
  }};
}
