/* Rock you ride between. `walls` (needle.js) says where the snow ends on each side; the ride meets the rock as a row of round boulders
   along that line, and what you see is a broken face leaning back from it, with snow on every ledge. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const hash=(x,y,z=0)=>{const n=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453;return n-Math.floor(n);};
const noise=(x,y,z=0)=>{const i=Math.floor(x),j=Math.floor(y),u=ease(x-i),v=ease(y-j);return mix(mix(hash(i,j,z),hash(i+1,j,z),u),mix(hash(i,j+1,z),hash(i+1,j+1,z),u),v);};
export function drawWalls(course,to,tint=null){
  const pos=[], col=[], c=new THREE.Color(), dark=new THREE.Color('#4a4642'), warm=new THREE.Color('#7b7066'), white=new THREE.Color('#eef4fb');
  for(const w of course.walls)for(const side of [1,-1]){
    const rows=Math.ceil((w.to-w.from)/.6), out=course.half(w.from)+9;
    // From the snow up the face, over the broken top, and down the far side: [how far out, how high], as shares.
    const at=(i,j)=>{
      const s=w.from+(w.to-w.from)*i/rows, edge=course.wallAt(s,side), end=ease(Math.min(s-w.from,w.to-s)/13), z=side*3+w.from;
      const tall=w.high*(.01+.99*end)*(.72+.56*noise(s/7,1,z)), k=(j/16)**1.6;
      let x=edge*side, y=-1.2;
      if(j<=16){const band=y_=>{const q=y_*2.6+noise(s/3,2,z)*1.5, n=Math.floor(q);return .75*hash(n,Math.floor(s/2.4+hash(n,3,z)*2),z)*(1-.55*(q-n));}, lump=noise(s/2.3,k*5,z)*.7+band(k*3.4)*.9+noise(s/.7,k*13,z+5)*.35;x+=.02+k*tall*.17+(j?lump*(.12+.75*k):0);y=j?tall*k*(.92+.16*hash(i,j,z)):-1.2;}
      else{const u=(j-16)/14;x+=tall*.17+.8+u*(out-edge*side-1);y=tall*(1-.55*u*u)+((noise(s/5,u*5,z)-.5)*.5+(noise(s/1.7,u*13,z+3)-.5)*.32+(hash(i,j,z+4)-.5)*.1)*Math.min(tall,9);if(j===30)y=-4;}
      const p=s+(j&&j<17?(hash(i,j,z+9)-.5)*.5:0), h=course.height(s,side*Math.min(x,course.half(s)+5));
      return [course.centre(s)+side*x,h+y,p];
    };
    const tri=(a,b,d,ice)=>{
      const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-a[0],vy=d[1]-a[1],vz=d[2]-a[2],ny=Math.abs(uz*vx-ux*vz)/(Math.hypot(uy*vz-uz*vy,uz*vx-ux*vz,ux*vy-uy*vx)||1);
      c.copy(dark).lerp(warm,noise(a[2]/3+a[1]*.8,a[1]*1.4,7)*.65+.5*hash(a[2],a[1])-.05).lerp(white,ice?1:ease((ny-.5-.3*noise(a[2]/2.6,a[0]/2.6,11))/.14));if(tint){const t=tint(a[2],a[0]);c.r*=t[0];c.g*=t[1];c.b*=t[2];}
      for(const p of [a,b,d]){pos.push(...p);col.push(c.r,c.g,c.b);}
    };
    for(let i=0;i<rows;i++)for(let j=0;j<30;j++){const a=at(i,j),b=at(i+1,j),d=at(i+1,j+1),e=at(i,j+1);if(side>0){tri(a,b,d);tri(a,d,e);}else{tri(a,d,b);tri(a,e,d);}}
    // The ends of the rock, facing up and down the hill.
    for(const i of [0,rows])for(let j=1;j<29;j++){const f=at(i,0),b=at(i,30),p=at(i,j),q=at(i,j+1),low=j<14?f:b;tri(low,p,q);if(j===13)tri(f,q,b);}
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();
  // Grain, layers and a dusting of snow, worked out in the picture itself, so the rock still looks like rock with your shoulder against it.
  const stuff=new THREE.MeshPhongMaterial({vertexColors:true,flatShading:true,shininess:6,specular:'#20242a',side:THREE.DoubleSide});
  stuff.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vRock;').replace('#include <begin_vertex>','#include <begin_vertex>\nvRock=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vRock;
float rh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float rn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(rh(i),rh(i+vec3(1,0,0)),f.x),mix(rh(i+vec3(0,1,0)),rh(i+vec3(1,1,0)),f.x),f.y),mix(mix(rh(i+vec3(0,0,1)),rh(i+vec3(1,0,1)),f.x),mix(rh(i+vec3(0,1,1)),rh(i+vec3(1,1,1)),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>',`#include <color_fragment>
{float far=smoothstep(26.,4.,vViewPosition.z), bare=1.-smoothstep(.55,.8,diffuseColor.r);vec3 q=mod(vRock,97.);
float grain=rn(q*7.)*.45+rn(q*19.)*.3+rn(q*47.)*.25, layer=rn(vec3(q.x*.7+q.y*.5,q.y*6.5+rn(q*1.6)*2.5,q.z*.7)), seam=smoothstep(.0,.05,abs(rn(q*vec3(1.1,2.3,1.1)+rn(q*5.)*.5)-.5)), dust=smoothstep(.72,.95,layer*.75+rn(q*11.)*.4);
diffuseColor.rgb*=mix(1.,(.5+.95*grain)*(.72+.5*layer)*(.78+.22*seam),bare*far);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.84,.88,.94),dust*bare*.6);}`);
  };
  const m=new THREE.Mesh(g,stuff);m.castShadow=m.receiveShadow=true;to.add(m);return m;
}
