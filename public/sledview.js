/* What the snowmobile looks like, parked and ridden, and the snow it throws. What it does is in sled.js. It only reads the numbers on the rider, so friends
   and replays show it too. The machine is made up: no real maker's shapes or badges. Metres, x to its left, y up, z ahead, standing on y = 0. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {GRIPS,BOARDS} from './sled.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), V=(...a)=>new THREE.Vector3(...a);
const BODY='#ff6a13', DARK='#15191d', TUB='#262c33', STEEL='#8d979f', PALE='#eef1f3';
// Geometries in one mesh, each part with its own color.
function weld(list){
  const pos=[], nor=[], col=[], c=new THREE.Color();
  for(const [g0,color] of list){const g=g0.index?g0.toNonIndexed():g0, p=g.attributes.position, n=g.attributes.normal;c.set(color);for(let i=0;i<p.count;i++){pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
// A side view, [z, y] points, made `wide` across with its edges rounded off. `taper(x,y,z)` can move each point afterwards.
function slab(points,wide,round=.03,taper=null,smooth=false){
  const s=new THREE.Shape();if(smooth){const q=points.map(([z,y])=>new THREE.Vector2(z,y));s.moveTo(q[0].x,q[0].y);s.splineThru([...q.slice(1),q[0]]);}else points.forEach(([z,y],i)=>i?s.lineTo(z,y):s.moveTo(z,y));
  const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(.002,wide-2*round),bevelEnabled:round>0,bevelThickness:round,bevelSize:round,bevelOffset:-round,bevelSegments:2,curveSegments:5});
  g.translate(0,0,-wide/2+round).rotateY(-pi/2); // drawn in x, y; now along z, y
  const p=g.attributes.position;if(taper)for(let i=0;i<p.count;i++){const q=taper(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,...q);}
  g.computeVertexNormals();return g;
}
const rod=(a,b,r,r2=r,n=8)=>{const A=V(...a), B=V(...b), d=B.clone().sub(A), g=new THREE.CylinderGeometry(r2,r,d.length(),n);g.translate(0,d.length()/2,0);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()));return g.translate(...a);};
const box=(w,h,l,x,y,z)=>new THREE.BoxGeometry(w,h,l).translate(x,y,z);
let made=null;
function parts(){
  if(made)return made;
  const fixed=[], turns=[];
  // The track: a flat loop round its wheels, rising to the drive shaft at the front, with tall lugs across it.
  const loop=[[-1.38,.17],[-1.33,.06],[-1.2,.015],[.25,.015],[.42,.06],[.62,.25],[.64,.36],[.52,.42],[-1.24,.33],[-1.36,.26]];
  fixed.push([slab(loop,.38,.012),DARK]);
  const edge=new THREE.CatmullRomCurve3(loop.map(([z,y])=>V(0,y,z)),true,'catmullrom',.1);for(let i=0;i<54;i++){const q=edge.getPointAt(i/54), t=edge.getTangentAt(i/54), g=new THREE.BoxGeometry(.37,.035,.012);g.rotateX(Math.atan2(-t.y,t.z)+pi);fixed.push([g.translate(q.x,q.y,q.z),'#22282e']);}
  // The rails and wheels inside it show at the sides.
  for(const k of [1,-1]){fixed.push([box(.03,.05,1.5,.2*k,.085,-.45),STEEL]);for(const [z,r] of [[-1.2,.1],[-.75,.055],[-.3,.055],[.12,.055]])fixed.push([new THREE.CylinderGeometry(r,r,.03,14).rotateZ(pi/2).translate(.215*k,.08+(r>.09?.09:0),z),PALE]);
    fixed.push([rod([.2*k,.1,-.6],[.19*k,.42,-.15],.018),STEEL],[rod([.2*k,.1,-.05],[.19*k,.42,.3],.018),STEEL]);}
  // The tunnel over the track, with the running boards along it.
  fixed.push([slab([[-1.5,.43],[-1.5,.5],[.5,.56],[.62,.36],[.5,.43]],.44,.012),TUB]);
  for(const k of [1,-1]){fixed.push([box(.2,.018,1.28,.32*k,BOARDS[1]-.01,-.3),STEEL],[box(.014,.05,1.34,.425*k,BOARDS[1]+.01,-.3),TUB]);for(let i=0;i<9;i++)fixed.push([box(.17,.012,.02,.315*k,BOARDS[1]+.005,-.82+i*.13),DARK]);
    fixed.push([slab([[.3,.3],[.34,.3],[.66,.58],[.6,.62]],.2,.01,(x,y,z)=>[x+.32*k,y,z]),TUB]);} // the toe guard your boots push against
  // The seat, narrow at the front so you can stand over it.
  fixed.push([slab([[-.86,.52],[-.9,.66],[-.84,.76],[-.3,.79],[.12,.84],[.24,.8],[.22,.54]],.3,.05,(x,y,z)=>[x*(1-.25*clamp((z+.1)/.3)),y,z]),DARK]);
  fixed.push([slab([[-.9,.6],[-.895,.66],[.1,.72],[.1,.66]],.308,.01,(x,y,z)=>[x*(1-.25*clamp((z+.1)/.3)),y,z]),BODY]);
  // The body: belly, side panels and a hood that runs down to a short nose.
  const nose=(x,y,z)=>[x*(1-.5*clamp((z-.62)/.85)**1.4)*(1-.3*clamp((y-.66)/.4)),y,z];
  fixed.push([slab([[.2,.34],[.24,.66],[1.02,.6],[1.36,.42],[1.3,.34],[.98,.24],[.4,.24]],.66,.06,nose),TUB]);
  fixed.push([slab([[.16,.62],[.2,.8],[.34,.98],[.62,.98],[1.0,.8],[1.34,.56],[1.44,.45],[1.3,.43],[.9,.56]],.6,.07,nose),BODY]);
  fixed.push([slab([[.5,.6],[.56,.7],[.98,.64],[1.06,.5],[.72,.5]],.655,.02,nose),DARK]);          // the vents
  fixed.push([slab([[.3,.72],[.33,.78],[1.02,.66],[1.16,.58]],.668,.012,nose),PALE]);                // a light stripe along the side
  fixed.push([slab([[1.22,.33],[1.5,.4],[1.56,.47],[1.5,.5],[1.3,.44]],.34,.03),DARK]);              // the front bumper
  // Front arms and shocks: wide apart, as on any machine that has to stand on a side hill.
  for(const k of [1,-1])fixed.push([rod([.2*k,.34,.68],[.47*k,.2,.86],.018),STEEL],[rod([.2*k,.34,1.06],[.47*k,.2,.9],.018),STEEL],[rod([.2*k,.48,.76],[.47*k,.34,.86],.015),STEEL],[rod([.22*k,.62,.86],[.44*k,.24,.87],.032),BODY],[rod([.48*k,.13,.9],[.46*k,.42,.84],.024),DARK]);
  // The back: a rack to strap things on, a snow flap and a grab bar.
  fixed.push([slab([[-1.5,.5],[-1.54,.5],[-1.64,.12],[-1.6,.12]],.42,.006),DARK],[rod([.2,.5,-1.46],[.2,.62,-1.58],.014),STEEL],[rod([-.2,.5,-1.46],[-.2,.62,-1.58],.014),STEEL],[rod([.2,.62,-1.58],[-.2,.62,-1.58],.014),STEEL]);
  for(const k of [1,-1])fixed.push([rod([.19*k,.545,-.94],[.19*k,.545,-1.5],.012),STEEL]);for(const z of [-.96,-1.2,-1.44])fixed.push([rod([.2,.545,z],[-.2,.545,z],.012),STEEL]);
  // What turns: the bars with their grips, and the two skis.
  const bar=[...[1,-1].flatMap(k=>[[rod([0,1.03,.47],[.2*k,GRIPS[1]-.01,.42],.014),DARK],[rod([.2*k,GRIPS[1]-.01,.42],[(GRIPS[0]+.07)*k,GRIPS[1],GRIPS[2]-.01],.014),DARK],[rod([(GRIPS[0]-.06)*k,GRIPS[1],GRIPS[2]+.005],[(GRIPS[0]+.075)*k,GRIPS[1],GRIPS[2]-.01],.02),'#2e353c'],
    [slab([[.44,GRIPS[1]-.07],[.47,GRIPS[1]+.03],[.5,GRIPS[1]-.06]],.2,.008,(x,y,z)=>[x+.33*k,y,z]),BODY]]),[rod([0,.8,.62],[0,1.05,.46],.022),DARK],[box(.16,.05,.08,0,1.05,.46),DARK]];
  turns.push(...bar);
  const ski=[[-.52,.03],[-.5,.05],[.34,.055],[.52,.12],[.66,.25],[.68,.24],[.55,.085],[.38,.018],[-.5,.008]];
  const runner=[];for(const k of [0])runner.push([slab(ski,.17,.008,(x,y,z)=>[x*(1-.35*clamp((z-.3)/.4)),y,z]),DARK],[box(.03,.07,.62,0,.075,-.06),BODY],[rod([.05,.18,.58],[-.05,.18,.58],.012),BODY],[box(.05,.1,.1,0,.1,0),STEEL]);
  const paint=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.42,metalness:.12}), glass=new THREE.MeshStandardMaterial({color:'#2b3944',transparent:true,opacity:.55,roughness:.12,metalness:.3,side:THREE.DoubleSide,depthWrite:false}), lamp=new THREE.MeshStandardMaterial({color:'#fff6dc',emissive:'#ffedc2',emissiveIntensity:.25}), tail=new THREE.MeshStandardMaterial({color:'#7d0b0b',emissive:'#ff2a1a',emissiveIntensity:.25});
  const screen=new THREE.CylinderGeometry(.3,.37,.28,14,1,true,-.95,1.9).translate(0,0,0);screen.scale(1,1,.55).rotateX(-.62).translate(0,1.03,.62);
  const lights=new THREE.SphereGeometry(.05,12,8);const pair=[];for(const k of [1,-1])pair.push([lights.clone().scale(1.5,.7,.8).rotateY(.25*k).translate(.13*k,.735,1.075),'#ffffff']);
  return made={fixed:weld(fixed),bars:weld(turns),ski:weld(runner),screen,lights:weld(pair),tail:new THREE.BoxGeometry(.18,.035,.02).translate(0,.5,-1.52),paint,glass,lamp,tail_:tail};
}
// One machine. `steer` turns its bars and skis, `lit` is whether the engine runs.
export function makeSled(){
  const m=parts(), g=new THREE.Group(), add=(geo,mat,to=g)=>{const o=new THREE.Mesh(geo,mat);o.castShadow=o.receiveShadow=true;to.add(o);return o;};
  add(m.fixed,m.paint);const glass=add(m.screen,m.glass);glass.castShadow=false;const lamp=add(m.lights,m.lamp), back=add(m.tail,m.tail_);lamp.castShadow=back.castShadow=false;
  // The bars turn round the steering post, which leans back.
  const post=new THREE.Group(), bars=add(m.bars,m.paint,post), at=V(0,1.03,.47);post.position.copy(at);bars.position.copy(at).negate();g.add(post);
  const skis=[1,-1].map(k=>{const q=new THREE.Group();q.position.set(.49*k,0,.88);add(m.ski,m.paint,q);g.add(q);return q;});
  const rack=new THREE.Group();rack.position.set(0,.6,-.95);g.add(rack);
  g.userData={rack,steer(a){post.rotation.y=a*.5;for(const q of skis)q.rotation.y=a*.5;}};return g;
}
const up=V(), UP=V(0,1,0), lean=new THREE.Quaternion(), turn=new THREE.Quaternion(), E=new THREE.Euler(0,0,0,'YXZ');
/* `ground(s,x)` is the height of the snow you see, `centre(s)` where the middle of the course is. */
export function makeSledView({scene,ground,centre=()=>0}){
  const ridden=new Map(), pool=[];
  /* The machine under somebody. Call it right after they were posed. Their skis or board lie along the seat's tail, strapped to the rack. */
  function under(p,r){
    let o=ridden.get(r);const on=p.sled>=1&&p.foot&&!p.tumble;if(!on){if(o)o.visible=false;return;}
    if(!o){ridden.set(r,o=makeSled());scene.add(o);}
    if(o.userData.of!==r.o){o.userData.of=r.o;o.userData.rack.clear();const gear=r.leave?.();if(gear){stow(gear,r.board);o.userData.rack.add(gear);}}
    o.visible=r.root.visible;o.position.set(centre(p.s)+p.x,p.y+.012*Math.sin(p.sway*31)*(1-clamp(p.v/5))*.4,p.s);o.quaternion.setFromEuler(E.set(-p.sledP,(p.base||0)+p.yaw,p.sledR));o.userData.steer(p.sledSteer);
  }
  // Skis lie flat together along the rack, tips back and up a little. A board lies across it on its edge.
  function stow(g,board){
    g.traverse(m=>{m.castShadow=!!m.isMesh;});if(board){g.rotation.set(0,0,0);g.position.set(0,.1,-.28);g.scale.setScalar(1);g.rotation.z=.0;}
    else{g.position.set(0,-.02,-.42);g.rotation.x=-.06;const c=g.children;c.forEach((m,i)=>{m.position.x=(i-(c.length-1)/2)*.115;});}
  }
  // The ones standing about: {s,x,w}.
  function parked(list){
    list.forEach((o,i)=>{
      const g=pool[i]||=(()=>{const m=makeSled();scene.add(m);return m;})(), h=(a,b)=>ground(o.s+a,o.x+b);g.visible=true;
      const key=o.s+' '+o.x+' '+o.w;if(g.userData.key===key&&g.userData.n++%40)return;g.userData.key=key;g.userData.n=1;
      g.position.set(centre(o.s)+o.x,(h(.7,0)+h(-.7,0)+h(0,.4)+h(0,-.4))/4-.05,o.s);
      g.quaternion.copy(lean.setFromUnitVectors(UP,up.set(h(0,-.6)-h(0,.6),1.2,h(-.6,0)-h(.6,0)).normalize())).multiply(turn.setFromAxisAngle(UP,o.w));g.userData.steer(o.steer||0);
    });
    for(let i=list.length;i<pool.length;i++)pool[i].visible=false;
  }
  return {under,parked,gone(r){ridden.get(r)?.removeFromParent();ridden.delete(r);},hide(){for(const o of ridden.values())o.visible=false;for(const o of pool)o.visible=false;},
    lit(on){const m=parts();m.lamp.emissiveIntensity=on?2.4:.25;m.tail_.emissiveIntensity=on?1.6:.25;}};
}
/* The snow it throws: a plume off the track behind it with the gas, and a wash off the skis. `spray` and `clouds` are the ones of world.js. */
export function roost(p,{x,y,spray,clouds,deep,few=false}){
  if(!(p.sled>=1)||p.sledAir>0)return;const way=(p.base||0)+p.turn, s=Math.sin(way), c=Math.cos(way), gas=Math.max(0,p.sledGas), v=p.v, k=clamp(v/12), at=-1.45;
  const n=gas*(1.2+2.6*deep)*(.35+.65*k)*(few?.35:1)+(p.sledGas<-.3?k*1.5:0);
  if(n>.05)spray(x+s*at,y+.12,p.s+c*at,Math.floor(n+Math.random()),s*(v*.35-3.4*gas),c*(v*.35-3.4*gas),(.8+1.1*gas)*(1+.5*deep),deep,[c*.18,-s*.18]);
  if(deep>.05&&v>2){const side=Math.sign(p.sledSteer||1)*-1, edge=Math.min(1,Math.abs(p.sledSteer)*k);
    clouds.ride({x:x+s*.5,y,z:p.s+c*.5,vx:s*v,vz:c*v,v,deep,edge:.2+.7*edge,side:[c*side,-s*side],half:.5,burst:0,few});
    if(gas>.2)clouds.ride({x:x+s*at,y:y+.1,z:p.s+c*at,vx:s*v*.3,vz:c*v*.3,v:v*.6+5*gas,deep:deep*gas,edge:.5,side:[c*(Math.random()<.5?1:-1),-s],half:.22,burst:.25*gas,few});}
}
