/* What an event adds to the mountain: a start gate, a finish line you can see from far off, and flags along the trail where a course has no edges of its own. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
export function makeContestView({scene}){
  const post=new THREE.CylinderGeometry(.16,.2,1,10), dark=new THREE.MeshStandardMaterial({color:0x15191b,roughness:.7}), red=new THREE.MeshStandardMaterial({color:0xe0392f,roughness:.7}), blue=new THREE.MeshStandardMaterial({color:0x2f6fe0,roughness:.7});
  const pole=new THREE.CylinderGeometry(.022,.022,1.7,6), cloth=new THREE.PlaneGeometry(.75,.5);[red,blue].forEach(m=>m.side=THREE.DoubleSide);
  let group=null;const signs=new Map();
  function sign(text){
    if(signs.has(text))return signs.get(text);
    const c=document.createElement('canvas');c.width=1024;c.height=96;const g=c.getContext('2d');g.fillStyle='#15191b';g.fillRect(0,0,1024,96);g.fillStyle='#ceff29';g.font='italic 800 72px "Barlow Condensed",Archivo,system-ui';g.textAlign='center';g.textBaseline='middle';
    for(const x of [170,512,854])g.fillText(text,x,52);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;const m=new THREE.MeshStandardMaterial({map,roughness:.8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.35});signs.set(text,m);return m;
  }
  function clear(){if(!group)return;group.removeFromParent();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.userData.own)o.geometry.dispose();});group=null;}
  return {
    clear, get on(){return !!group;},
    set(way,course,ground,wide,own){
      clear();group=new THREE.Group();
      const put=(at,off)=>{const s=at.s-Math.sin(at.way)*off, x=at.x+Math.cos(at.way)*off;return new THREE.Vector3(course.centre(s)+x,ground(s,x),s);};
      const arch=(d,text)=>{
        const at=way.line(d), half=Math.max(4.5,Math.min(wide||at.half,13)), l=put(at,-half), r=put(at,half), top=Math.max(l.y,r.y,put(at,0).y)+5.4, turn=Math.atan2(-(r.z-l.z),r.x-l.x), mid=l.clone().lerp(r,.5);
        for(const p of [l,r]){const m=new THREE.Mesh(post,dark), h=top-p.y+1.4;m.scale.y=h;m.position.set(p.x,p.y+h/2-.8,p.z);m.castShadow=true;group.add(m);}
        const len=l.distanceTo(r), b=new THREE.Mesh(new THREE.BoxGeometry(len,1.15,.12),[dark,dark,dark,dark,sign(text),sign(text)]);b.userData.own=true;b.position.set(mid.x,top,mid.z);b.rotation.y=turn;b.castShadow=true;group.add(b);
      };
      // The start stands a little uphill of the gate, so nobody waits inside its posts.
      arch(0,'START');if(!own)arch(way.long,'FINISH'); // most runs already have a finish of their own
      if(way.trail){
        const spots=[];for(let d=60,i=0;d<way.long-20;d+=60,i++){const at=way.line(d);for(const side of [-1,1])spots.push([put(at,side*Math.min(at.half,14)),i%2,at.way]);}
        for(const k of [0,1]){
          const list=spots.filter(a=>a[1]===k), stick=new THREE.InstancedMesh(pole,dark,list.length), flag=new THREE.InstancedMesh(cloth,k?blue:red,list.length), o=new THREE.Object3D();
          list.forEach(([p,,w],i)=>{o.rotation.y=w;o.position.set(p.x,p.y+.8,p.z);o.updateMatrix();stick.setMatrixAt(i,o.matrix);o.position.y=p.y+1.4;o.position.x+=Math.cos(w)*.38;o.position.z-=Math.sin(w)*.38;o.updateMatrix();flag.setMatrixAt(i,o.matrix);});
          stick.frustumCulled=flag.frustumCulled=false;group.add(stick,flag);
        }
      }
      scene.add(group);
    }
  };
}
