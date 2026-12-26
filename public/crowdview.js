/* Draws the computer riders (crowd.js). The nearest few get a full body with clothes that move. Everyone further off is a simple figure in the
   same colours, all of them drawn in five goes, so a full mountain costs a phone hardly more than an empty one. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {animateRide} from './freeride.js';
const CLOSE=75, ROOM=3.6; // metres: how near someone gets a full body, and how near the camera they step out of the picture
const at=(g,x,y,z,rx=0,rz=0)=>g.rotateX(rx).rotateZ(rz).translate(x,y,z);
function join(list){
  const pos=[],nor=[];for(const g of list){const f=g.index?g.toNonIndexed():g;pos.push(...f.attributes.position.array);nor.push(...f.attributes.normal.array);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return g;
}
// A rider 1.75 m tall, knees bent and hands out, in five pieces: one for each colour. Skiers face the way they go and snowboarders across it.
const rod=(r,h)=>new THREE.CylinderGeometry(r*.85,r,h,5,1), blob=(r,sx,sy,sz)=>new THREE.IcosahedronGeometry(r,1).scale(sx,sy,sz);
const PIECES=()=>({
  jacket:join([at(blob(.25,.95,1.3,.75),0,1.13,.05,.25),...[1,-1].flatMap(k=>[at(rod(.075,.36),k*.27,1.15,.1,-.5,k*.5),at(rod(.065,.3),k*.35,.98,.3,1.1)])]),
  pants:join([1,-1].flatMap(k=>[at(rod(.115,.46),k*.13,.68,.1,-.55),at(rod(.105,.46),k*.15,.31,.08,.38)])),
  lid:join([at(blob(.145,1,1.08,1.1),0,1.56,.14)]),
  ski:join([1,-1].flatMap(k=>[at(new THREE.BoxGeometry(.1,.025,1.74),k*.16,.03,.05),at(new THREE.BoxGeometry(.12,.17,.3),k*.16,.12,0)])),
  board:join([at(new THREE.BoxGeometry(1.55,.03,.27),0,.03,.03),...[1,-1].map(k=>at(new THREE.BoxGeometry(.13,.17,.28),k*.22,.12,.03))])
});
export function makeCrowdView({scene,cam,build,most=20}){
  const colour=new THREE.Color(), spot=new THREE.Vector3(), pos=new THREE.Vector3(), q=new THREE.Quaternion(), e=new THREE.Euler(0,0,0,'YXZ'), size=new THREE.Vector3(), m=new THREE.Matrix4();
  const mat=new THREE.MeshLambertMaterial(), meshes=Object.fromEntries(Object.entries(PIECES()).map(([k,g])=>{const o=new THREE.InstancedMesh(g,mat,most);o.count=0;o.frustumCulled=false;for(let i=0;i<most;i++)o.setColorAt(i,colour);scene.add(o);return [k,o];}));
  const put=(o,c)=>{const i=o.count++;o.setMatrixAt(i,m);o.setColorAt(i,colour.set(c));};
  const where=(p,course)=>spot.set(course.centre(p.s)+p.x,p.y,p.s);
  function figure(b,course){
    const p=b.p, board=b.sport==='board', down=Math.max(p.seat||0,p.tumble>0?.9:0), k=(b.cm||175)/175;course.at?.(p);
    pos.copy(where(p,course));e.set(-Math.atan(p.surface==='air'?0:p.grade)*.5+(p.pitch||0),course.turned(p.s)+p.yaw+(board?(b.goofy?-1:1)*Math.PI/2:0),board?0:-p.edge*.6);
    if(board)e.x+=(b.goofy?1:-1)*-p.edge*.6;
    m.compose(pos,q.setFromEuler(e),size.set(k,k*(1-.12*(p.crouch||0)-.42*down),k));
    put(meshes.jacket,b.jacket);put(meshes.pants,b.pants);put(meshes.lid,b.helmet||b.jacket);put(board?meshes.board:meshes.ski,b.deck||'#33383d');
  }
  const off=b=>{if(b.r)b.r.root.visible=false;};
  return {
    /* `list` is everyone out now. `full` of them get a body. Making a body takes long enough to see (gloves most of all), so it
       never happens here: someone without one yet stays a simple figure until ready() has made it. */
    draw(list,course,full){
      for(const o of Object.values(meshes)){o.count=0;o.visible=true;}
      const near=[];
      for(const b of list){b.gap=where(b.p,course).distanceTo(cam.position);near.push(b);}
      near.sort((a,b)=>a.gap-b.gap).forEach((b,i)=>{
        if(i>=full||b.gap>CLOSE||!b.r){off(b);if(b.gap>ROOM*2)figure(b,course);return;}
        const was=b.r.root.visible;b.r.root.visible=true;if(!was)b.r.moved=null;
        animateRide(b.p,b.r,course);if(!was)b.r.rest();
        if(b.r.root.position.distanceTo(cam.position)<ROOM)off(b); // nobody blocks the view
      });
      for(const o of Object.values(meshes)){o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;}}
    },
    // Getting a body ready while nothing moves, so it is there when you need it. Whoever is nearest goes first.
    ready(list){const b=list.filter(b=>!b.r).sort((a,b)=>a.gap-b.gap)[0];if(b){build(b);off(b);}return !!b;},
    hide(list){for(const o of Object.values(meshes))o.visible=false;list.forEach(off);},
    figures:()=>meshes.jacket.visible?meshes.jacket.count:0
  };
}
