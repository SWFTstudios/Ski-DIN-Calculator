/* What a rider holds at the base: a mug, something to eat, or a marshmallow on a stick. It hangs on the rider, stays upright and tips on its way to
   the mouth. Works for you, for friends and in replays alike, because it only reads the numbers in lounge.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {HOLD} from './gloves.js';
import {CAN,FOOD,MUG,TOAST,handFor} from './lounge.js';
const mat=(color,o)=>new THREE.MeshStandardMaterial({color,roughness:.75,...o}), at=(g,x,y,z)=>g.translate(x,y,z);
let made=null;
function parts(){
  if(made)return made;const cup=mat('#c8372d',{side:THREE.DoubleSide}), cocoa=mat('#4b2a18',{roughness:.35}), paper=mat('#efe6d2',{side:THREE.DoubleSide}), bread=mat('#c98b46'), wood=mat('#8a6238');
  const mesh=(g,m)=>{const o=new THREE.Mesh(g,m);o.castShadow=true;return o;}, group=(...l)=>{const g=new THREE.Group();g.add(...l);return g;};
  const mug=()=>group(mesh(new THREE.LatheGeometry([[0,-.05],[.036,-.05],[.041,.05],[.036,.05],[.033,-.04]].map(p=>new THREE.Vector2(...p)),16),cup),mesh(at(new THREE.CircleGeometry(.036,16).rotateX(-Math.PI/2),0,.032,0),cocoa),mesh(at(new THREE.TorusGeometry(.024,.006,6,12),.055,0,0),cup));
  const food=()=>group(mesh(at(new THREE.CylinderGeometry(.045,.03,.09,12,1,true),0,-.01,0),paper),mesh(at(new THREE.SphereGeometry(.043,12,8).scale(1,.8,1),0,.04,0),bread));
  const stick=()=>group(mesh(at(new THREE.CylinderGeometry(.005,.007,1.25,6).rotateX(Math.PI/2),0,0,.55),wood),mesh(at(new THREE.CapsuleGeometry(.026,.024,4,10).rotateX(Math.PI/2),0,0,1.17),mat('#fff')));
  const can=()=>group(mesh(new THREE.CylinderGeometry(.031,.031,.105,18),mat('#7a3b1c',{metalness:.55,roughness:.38})),mesh(at(new THREE.CylinderGeometry(.0315,.0315,.036,18),0,.004,0),mat('#f3e3c0',{metalness:.3,roughness:.45})),mesh(at(new THREE.CylinderGeometry(.026,.031,.008,18),0,.0565,0),mat('#cfd4d7',{metalness:.8,roughness:.3})));
  return made={[CAN]:can,[MUG]:mug,[FOOD]:food,[TOAST]:stick};
}
const PALE=new THREE.Color('#fffaf0'), GOLD=new THREE.Color('#c8843a'), DARK=new THREE.Color('#2a1a12'), v=new THREE.Vector3(), q=new THREE.Quaternion(), q2=new THREE.Quaternion(), e=new THREE.Euler(), held=new WeakMap();
export const brown=(k,out)=>k<.6?out.copy(PALE).lerp(GOLD,k/.6):out.copy(GOLD).lerp(DARK,Math.min(1,(k-.6)/.5));
/* Call right after the rider was posed. */
export function carry(p,r){
  let h=held.get(r);if(!p.item||!(p.itemIn>.02)||!p.foot){if(h?.now)h.now.visible=false;return;}
  if(!h)held.set(r,h={});const kind=Math.round(p.item);if(!parts()[kind])return;
  if(h.kind!==kind){h.now?.removeFromParent();h.now=parts()[kind]();h.kind=kind;r.root.add(h.now);}
  const n=handFor(p), hand=r.hands[n], H=r.H;hand.userData.fold?.(0,1);
  r.root.updateMatrixWorld();hand.updateWorldMatrix(true,false);v.set((n?-1:1)*HOLD[0]*H,HOLD[1]*H,HOLD[2]*H).applyMatrix4(hand.matrixWorld);r.root.worldToLocal(v);
  h.now.visible=true;h.now.position.copy(v);h.now.scale.setScalar(p.itemIn);
  // Which way the chest faces, inside the rider's own space.
  r.spin.getWorldQuaternion(q);r.root.getWorldQuaternion(q2).invert();q.premultiply(q2);e.setFromQuaternion(q,'YXZ');const s=p.sip||0;
  h.now.rotation.set(kind===TOAST?.08-1.1*s:-(kind===CAN?1.35:.75+.5*(p.itemK||0))*s,e.y,0,'YXZ');
  if(kind===TOAST)brown(p.itemK||0,h.now.children[1].material.color);
  else if(kind===FOOD){const k=Math.max(.05,1-(p.itemK||0)), food=h.now.children[1];food.visible=true;food.scale.setScalar(.45+.55*k);food.position.y=-.028*(1-k);} // each bite leaves less of it
  else if(kind===MUG)h.now.children[1].position.y=-.062*(p.itemK||0);
}
