/* What a set of stairs in your own park looks like: concrete steps, and boarded sides under the ramp and the deck. Its shape is `stairs` in course.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {RISE,TREAD} from './city.js';
export function drawStairs(course,all,M){
  const sets=course.features.filter(f=>f.kind==='stairs');if(!sets.length)return;
  const steps=sets.flatMap(f=>f.steps.flatMap(({d,n})=>{const a=course.height(f.s+d-.02,f.x), b=course.height(f.s+d+n*TREAD,f.x), rise=(a-b)/n;return Array.from({length:n},(_,i)=>[f.x,a-(i+1)*rise,f.s+d+i*TREAD,f.width,rise]);})), o=new THREE.Object3D();
  const many=(g,m,put)=>{const x=new THREE.InstancedMesh(g,m,steps.length);steps.forEach((l,i)=>{o.scale.setScalar(1);put(l);o.updateMatrix();x.setMatrixAt(i,o.matrix);});x.receiveShadow=true;x.computeBoundingSphere();all.add(x);};
  many(new THREE.BoxGeometry(1,1,.04),M('#8f9194',{shininess:6}),([x,y,z,w,r])=>{o.position.set(x,y+r/2,z);o.scale.set(w,r,1);});
  many(new THREE.BoxGeometry(1,.06,TREAD),M('#cfd4da',{shininess:6}),([x,y,z,w])=>{o.position.set(x,y-.03,z+TREAD/2);o.scale.x=w;});
  // The sides: boards from the edge of the deck down into the snow, with a darker rail along the top.
  const p=[],q=[],c=[],pale=new THREE.Color('#b58a5c'),dark=new THREE.Color('#5d4630');
  for(const f of sets)for(const side of [-1,1]){
    const x=f.x+side*(f.width/2+.04), n=Math.ceil(f.end/.4);let was=-1;
    for(let i=0;i<=n;i++){
      const s=f.s+f.end*i/n, y=course.height(s,f.x+side*(f.width/2-.05)), g=course.bare(s,x), k=p.length/3, shade=.86+.14*Math.sin(i*2.4);
      for(const [h,t] of [[y+.05,dark],[y-.09,dark],[y-.09,pale],[g-.4,pale]]){p.push(x,Math.max(h,g-.4),s);c.push(t.r*shade,t.g*shade,t.b*shade);}
      if(was>=0)for(const j of [0,2]){const a=was+j,b=k+j;q.push(a,b,a+1,a+1,b,b+1);}was=k;
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.setIndex(q);g.computeVertexNormals();
  const m=new THREE.Mesh(g,M('#ffffff',{vertexColors:true,side:THREE.DoubleSide,shininess:8}));m.castShadow=m.receiveShadow=true;all.add(m);
}
