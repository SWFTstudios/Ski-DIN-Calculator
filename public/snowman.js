/* Stand still in a storm and it snows you in: first a dusting, then drifts round your boots and heaps on your shoulders, and in the end you are a
   snowman with your own hat, goggles and poles. The moment you move it all bursts off.
   `iced` (0 to 1) is how far along a rider is. Friends' screens and replays get that number, so they see the same snowman (net.js). */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {NOISE} from './caked.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x);}, mix=(a,b,t)=>a+(b-a)*t;

export const WHOLE=80;                     // seconds in the hardest snow until you are a snowman. Ordinary snowfall takes about four minutes
export const SAYS='You’re a snowman. Move to break out.';
const LEAST=.35;                           // thin mist and a few flakes never bury anyone

/* One step for one rider. `fall` is how hard it snows on them. Gives back 'done' once when the snowman is finished, and 'free' when they break out of one. */
export function icing(p,dt,fall){
  const was=p.iced||0;if(!(dt>0))return '';
  const sits=Math.round(p.seat||0)*2+Math.round(p.prone||0), m=p.icedAs??=sits;
  const still=p.surface==='snow'&&!p.rail&&!p.tumble&&(p.v||0)<.35&&!(p.hop>0)&&!p.act&&!(p.fly>0)&&!p.fix&&!(p.gestT>0)&&!(p.toss>0)&&!(Math.abs(p.press||0)>.15)&&sits===m;
  if(!still){p.icedAs=sits;p.iced=0;return was>.12?'free':'';}
  if(fall<LEAST)return '';
  p.iced=Math.min(1,was+dt*(fall-.2)/.8/WHOLE);return was<1&&p.iced>=1?'done':'';
}

/* ---------- the shape ---------- */
const fract=x=>x-Math.floor(x), hash=(x,y,z)=>fract(Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453);
function noise(x,y,z){
  const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z),f=ease(x-i),g=ease(y-j),h=ease(z-k), a=(u,v,w)=>hash(i+u,j+v,k+w);
  return mix(mix(mix(a(0,0,0),a(1,0,0),f),mix(a(0,1,0),a(1,1,0),f),g),mix(mix(a(0,0,1),a(1,0,1),f),mix(a(0,1,1),a(1,1,1),f),g),h);
}
const ROUND=36, TALL=26;
/* How far the snow has grown at one spot of a ball: 0 it lies on the clothes, 1 it is full size. It starts where snow lands: on top, on the side the wind comes from,
   and round the boots for the lowest one. `n` is the lumpiness there, 0 to 1. */
export function reach(k,part,up,windward,n){
  const first=part===0?.30+.34*up:.30-.26*up, t=clamp(first-.09*windward+(part?.24:.42)*(n-.5),.01,.5);
  return ease((k-t)/.5);
}
const snow=()=>{
  const m=new THREE.MeshStandardMaterial({color:'#f6f8fc',roughness:.94,metalness:0,vertexColors:true});
  // Packed snow is never smooth: small clumps and grains, and a glint here and there.
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt_;').replace('#include <project_vertex>','vAt_=position;\n#include <project_vertex>');
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying vec3 vAt_;\n${NOISE}`)
      .replace('#include <emissivemap_fragment>',`{ float h_=cn(vAt_*22.)*.6+cn(vAt_*61.)*.3+cn(vAt_*170.)*.14;vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
  vec2 dh=vec2(dFdx(h_),dFdy(h_))*.016;vec3 g_=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-clamp(g_,-.8*abs(det),.8*abs(det)));diffuseColor.rgb*=.93+.1*h_; }
#include <emissivemap_fragment>`);
  };
  m.customProgramCacheKey=()=>'snowman';return m;
};
function ball(seed,mat){
  const g=new THREE.SphereGeometry(1,ROUND,TALL), dir=g.attributes.position.array.slice(), n=dir.length/3, low=new Float32Array(n), fine=new Float32Array(n);
  for(let i=0;i<n;i++){const x=dir[i*3]+seed*7.3,y=dir[i*3+1],z=dir[i*3+2];low[i]=noise(x*1.7+9,y*1.7+9,z*1.7+9);fine[i]=noise(x*5+40,y*5+40,z*5+40);}
  g.deleteAttribute('uv');g.setAttribute('color',new THREE.BufferAttribute(new Float32Array(n*3).fill(1),3));
  const mesh=new THREE.Mesh(g,mat);mesh.castShadow=mesh.receiveShadow=true;mesh.frustumCulled=false;return {mesh,g,dir,low,fine,n};
}

/* The snow on one rider, in the space of their body. `H` is how tall they are. */
export function makeSnowman(H){
  const group=new THREE.Group(), mat=snow(), balls=[0,1,2].map(i=>ball(i+1,mat)), head=balls[2].mesh, owned=[];group.add(...balls.map(b=>b.mesh));
  const thing=(g,c,rough,parent)=>{const m=new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:c,roughness:rough}));m.castShadow=true;owned.push(g,m.material);parent.add(m);return m;};
  const nose=new THREE.Group(), coal=[], carrot=new THREE.ConeGeometry(.021*H/1.75,.17*H/1.75,10,6);
  { const p=carrot.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i)/H*1.75, k=1+.1*Math.sin(y*150);p.setXYZ(i,p.getX(i)*k+.6*y*y*H/1.75,p.getY(i),p.getZ(i)*k);}carrot.rotateX(Math.PI/2);carrot.translate(0,0,.07*H/1.75);carrot.computeVertexNormals(); }
  thing(carrot,'#e8701c',.7,nose);head.add(nose);
  const lump=new THREE.DodecahedronGeometry(.0135*H/1.75,0);
  const piece=(parent,a,b)=>{const m=thing(lump,'#15161a',.85,parent);m.rotation.set(a*9,b*7,a*b*50);coal.push({m,ball:parent===head?2:1,a,b});};
  for(const a of [-.5,-.27,0,.27,.5])piece(head,a,-.5+.7*a*a);            // a grin, by its turn to the side and its height
  for(const b of [.42,.1,-.22])piece(balls[1].mesh,0,b);                     // buttons
  const twig=new THREE.CylinderGeometry(.006*H/1.75,.011*H/1.75,1,6).translate(0,.5,0), arms=[-1,1].map(s=>{ // two dead branches, each with a fork
    const a=new THREE.Group(), stick=(l,x,y,z,t,w)=>{const m=thing(twig,'#4a3524',.95,a);m.scale.set(w,l*H/1.75,w);m.position.set(x*s*H/1.75,y*H/1.75,0);m.rotation.set(z,0,-s*t);};
    stick(.46,0,0,.12,1.12,1);stick(.17,.27,.13,-.5,.55,.7);stick(.14,.32,.15,.5,1.75,.65);stick(.1,.4,.19,.1,.6,.55);balls[1].mesh.add(a);return {a,s};});
  const size=[0,0,0], at=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()], air=new THREE.Vector3(), pv=new THREE.Vector3();
  let drawn=-1, goggles=true;
  const SHAPE=[[.28,.285,.265],[.215,.215,.205],[.122,.12,.12]], BODY=[[.085,.2,.06],[.115,.16,.07],[.055,.07,.05]]; // across, up, ahead: full size, and the body it starts from
  const spot=(i,x,y,z,k,w)=>{ // where the snow's surface is in a direction
    const l=Math.hypot(x,y,z), s=SHAPE[i], t=BODY[i], n=w?.5:noise(x/l*1.7+(i+1)*7.3+9,y/l*1.7+9,z/l*1.7+9);const g=reach(k,i,y/l,0,n);return pv.set(x/l*mix(t[0],s[0],g),y/l*mix(t[1],s[1],g),z/l*mix(t[2],s[2],g)).multiplyScalar(H*(.95+.1*n));
  };
  function shape(k){
    balls.forEach((b,i)=>{
      const p=b.g.attributes.position.array, c=b.g.attributes.color.array, s=SHAPE[i], t=BODY[i];
      for(let j=0;j<b.n;j++){
        const x=b.dir[j*3],y=b.dir[j*3+1],z=b.dir[j*3+2], n=b.low[j];const g=reach(k,i,y,x*air.x+z*air.z,n);let r=(.95+.1*n+.035*(b.fine[j]-.5));
        if(i===0&&y<0)r*=1+.35*y*y;                                          // it stands in its own drift, deep enough for a slope
        if(i===2){r*=1-.24*ease((y-.3)/.6);                                  // the hat stays on top
          if(goggles)r*=1-.5*ease((z-.5)/.3)*ease((y+.12)/.2)*ease((.62-y)/.2)*ease((.86-Math.abs(x))/.2);} // and the goggles look out
        p[j*3]=x*r*mix(t[0],s[0],g)*H;p[j*3+1]=y*r*mix(t[1],s[1],g)*H;p[j*3+2]=z*r*mix(t[2],s[2],g)*H;
        const shade=i?ease((-y-.35)/.5):ease((y-.62)/.35)*.8;c[j*3]=1-.34*shade;c[j*3+1]=1-.27*shade;c[j*3+2]=1-.15*shade;
      }
      b.g.computeVertexNormals();const q=b.g.attributes.normal.array; // the seam of the sphere has two sets of corners
      for(let row=0;row<=TALL;row++){const a=row*(ROUND+1)*3, e=a+ROUND*3;let l=0;for(let d=0;d<3;d++){q[a+d]+=q[e+d];l+=q[a+d]**2;}l=Math.sqrt(l)||1;for(let d=0;d<3;d++)q[e+d]=q[a+d]/=l;}
      for(const name of ['position','normal','color'])b.g.attributes[name].needsUpdate=true;
    });
    const face=ease((k-.9)/.08);nose.visible=face>.01;nose.scale.setScalar(Math.max(.01,face*(1+.35*Math.sin(face*Math.PI))));nose.position.copy(spot(2,0,-.12,1,k)).multiplyScalar(.96);
    for(const {a,s} of arms){const f=ease((k-.8)/.1);a.visible=f>.01;a.scale.setScalar(Math.max(.01,f));a.position.copy(spot(1,s,.34,.1,k)).multiplyScalar(.9);}
    for(const o of coal){const f=ease((k-.84)/.06);o.m.visible=f>.01;o.m.scale.setScalar(Math.max(.01,f));o.m.position.copy(o.ball===2?spot(2,o.a,o.b,.9,k):spot(1,0,o.b,1,k));}
  }
  /* `o`: hip, neck and head (where they are), turn and look (which way the chest and the face point), wind, and whether goggles are worn. */
  function show(k,o){
    group.visible=k>.015;if(!group.visible){drawn=-1;return;}
    // The feet are the origin. Somebody sitting makes a low, wide snowman, somebody standing a tall one.
    const tall=clamp(o.hip.y/(.5*H));at[0].set(o.hip.x*.6,Math.max(.12*H,o.hip.y*.5),o.hip.z*.6);at[1].copy(o.hip).lerp(o.neck,mix(.45,.34,tall));at[2].copy(o.head);at[2].y-=.012*H;
    balls.forEach((b,i)=>{b.mesh.position.copy(at[i]);b.mesh.rotation.y=i===2?o.look:o.turn;});
    if(Math.abs(k-drawn)>.003||goggles!==o.goggles||drawn<0){goggles=o.goggles;air.copy(o.wind);const l=air.length();air.multiplyScalar(l>.1?-1/l:0);drawn=k;shape(k);}
    SHAPE.forEach((s,i)=>{size[i]=mix(BODY[i][0],s[0],reach(k,i,0,0,.5))*H;});
  }
  return {group,show,head,balls,get on(){return group.visible;},
    // Where the snow is, in the world, for when it bursts off: [x, y, z, how big].
    lumps(){group.updateWorldMatrix(true,true);return balls.map((b,i)=>{b.mesh.getWorldPosition(pv);return [pv.x,pv.y,pv.z,size[i]];});},
    dispose(){balls.forEach(b=>b.g.dispose());mat.dispose();owned.forEach(x=>x.dispose());group.removeFromParent();}};
}

/* The pieces that fly when somebody breaks out. One set for everyone, and the oldest go first. */
export function makeShards(scene,many=48){
  const g=new THREE.SphereGeometry(1,14,10), p=g.attributes.position;
  for(let i=0;i<p.count;i++){const k=.45+.75*noise(p.getX(i)*1.9+5,p.getY(i)*1.9+5,p.getZ(i)*1.9+5)+.3*noise(p.getX(i)*5+9,p.getY(i)*5+9,p.getZ(i)*5+9);p.setXYZ(i,p.getX(i)*k,p.getY(i)*k*.8,p.getZ(i)*k);}g.computeVertexNormals();
  const mat=new THREE.MeshStandardMaterial({color:'#f6f8fc',roughness:.95}), mesh=new THREE.InstancedMesh(g,mat,many), all=Array.from({length:many},()=>({left:0,x:0,y:0,z:0,v:[0,0,0],r:0,a:0,w:0,down:false})), o=new THREE.Object3D();
  mesh.frustumCulled=false;mesh.castShadow=true;mesh.visible=false;scene.add(mesh);let next=0;
  return {mesh,all,
    burst(lumps,vx,vz,k){for(const [x,y,z,r] of lumps)for(let i=0;i<5;i++){
      const s=all[next=(next+1)%many], a=(i+Math.random()*.8)*Math.PI*2/5, c=Math.cos(a), d=Math.sin(a), out=1.1+Math.random()*1.7;
      Object.assign(s,{left:1.5+Math.random()*.7,x:x+c*r*.8,y:y+(Math.random()-.3)*r,z:z+d*r*.8,v:[c*out+vx*.5,.9+Math.random()*1.9,d*out+vz*.5],r:r*(.2+.24*Math.random())*Math.sqrt(k),a:Math.random()*6,w:(Math.random()-.5)*12,down:false});}},
    step(dt,ground){
      let any=false;all.forEach((s,i)=>{
        if(s.left>0&&dt>0){s.left-=dt;if(!s.down){s.v[1]-=9.8*dt;s.x+=s.v[0]*dt;s.y+=s.v[1]*dt;s.z+=s.v[2]*dt;s.a+=s.w*dt;const h=ground?.(s.x,s.z);if(h!==undefined&&s.y<h+s.r*.3&&s.v[1]<0){s.y=h+s.r*.3;s.down=true;}}}
        const k=s.left>0?s.r*Math.min(1,s.left/.5):0;any||=k>0;o.position.set(s.x,s.y,s.z);o.rotation.set(s.a,s.a*.7,i);o.scale.setScalar(k);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
      mesh.visible=any;if(any)mesh.instanceMatrix.needsUpdate=true;
    }};
}
