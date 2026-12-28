/* A whole crowd in one go. From some way off nobody needs a collar or a goggle strap, only the right colours moving the right way. So each person is
   one plain figure, and where their arms, legs and clothes are stands in a small picture the graphics card reads: one row of it for each person. It
   takes one order to draw all of them, however many there are. `fine` is a rounded figure of about 330 triangles, the other is blocks, about 130. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
// The parts that move. Those with a second place are there twice, left first.
const AT={torso:0,hips:1,upper:2,fore:4,thigh:6,shin:8,head:10,beanie:11,helmet:11,ski:12,board:12}, PARTS=14, TINTS=8, WIDE=PARTS*3+TINTS, FLOATS=WIDE*4;
// Which colour goes where: the piece that brings it, and its place in the row.
const TINT={torso:0,bib:0,upper:7,hips:1,head:2,beanie:3,helmet:3,glove:4,boot:5,ski:6,board:6}, PAIRS=new Set(['upper','fore','thigh','shin','ski']);
const THIGH=.43, SHIN=.42, UPPER=.28, FORE=.25;
export function figure(fine){
  const pos=[], nor=[], part=[], add=(g,bone,tint)=>{const f=g.index?g.toNonIndexed():g;pos.push(...f.attributes.position.array);nor.push(...f.attributes.normal.array);for(let i=0;i<f.attributes.position.count;i++)part.push(bone,tint);};
  const turned=(pts,sx,sz,n)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),n).scale(sx,1,sz), box=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z);
  const rod=(a,b,long,n)=>new THREE.CylinderGeometry(a,b,long+.06,n,1,true).translate(0,-long/2,0);
  if(fine){
    add(turned([[.21,-.18],[.25,-.05],[.255,.25],[.21,.46],[.1,.56],[.07,.62]],1,.7,8),0,0);add(turned([[.02,-.12],[.19,-.03],[.16,.14]],1,.74,7),1,1);
    add(new THREE.SphereGeometry(.108,7,5).scale(.9,1.12,1),10,2);add(turned([[.122,.0],[.124,.07],[.085,.14],[0,.17]],.94,1.05,8),11,3);
  }else{
    add(box(.48,.68,.32,0,.14),0,0);add(box(.36,.24,.27,0,.01),1,1);add(box(.18,.22,.2),10,2);add(box(.22,.14,.24,0,.09),11,3);
  }
  const n=fine?6:4, limb=(a,b,long)=>fine?rod(a,b,long,n):rod(a*1.2,b*1.2,long,4).rotateY(Math.PI/4);
  for(const i of [0,1]){
    add(limb(.095,.082,UPPER),2+i,7);add(limb(.082,.068,FORE),4+i,7);add(box(.09,.12,.09,0,-FORE-.06),4+i,4);
    add(limb(.128,.108,THIGH),6+i,1);add(limb(.11,.125,SHIN),8+i,1);add(box(.12,.12,.27,0,-SHIN-.04,.04),8+i,5);
  }
  // Skis are the long way along z. A board is the first of the two, turned and broader, which the row takes care of.
  for(const i of [0,1])add(box(.092,.03,1.7,0,0,.02),12+i,6);
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('part',new THREE.Float32BufferAttribute(part,2));return g;
}
const READ=`uniform highp sampler2D rows;attribute vec2 part;
mat4 boneOf(){int k=int(part.x+.5)*3;vec4 a=texelFetch(rows,ivec2(k,gl_InstanceID),0),b=texelFetch(rows,ivec2(k+1,gl_InstanceID),0),c=texelFetch(rows,ivec2(k+2,gl_InstanceID),0);return transpose(mat4(a,b,c,vec4(0.,0.,0.,1.)));}`;
const moved=s=>s.replace('#include <common>','#include <common>\n'+READ).replace('#include <begin_vertex>','vec3 transformed=(boneOf()*vec4(position,1.)).xyz;');
export function makeBlocks({scene,most,fine=true,shadows=false}){
  const data=new Float32Array(FLOATS*most), rows=new THREE.DataTexture(data,WIDE,most,THREE.RGBAFormat,THREE.FloatType);rows.needsUpdate=true;
  const g=figure(fine), mat=new THREE.MeshLambertMaterial();
  mat.onBeforeCompile=s=>{s.uniforms.rows={value:rows};
    s.vertexShader=moved(s.vertexShader).replace('#include <common>','#include <common>\nvarying vec3 vTint;').replace('#include <beginnormal_vertex>',`vec3 objectNormal=normalize(mat3(boneOf())*normal);vTint=texelFetch(rows,ivec2(${PARTS*3}+int(part.y+.5),gl_InstanceID),0).rgb;`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vTint;').replace('#include <color_fragment>','diffuseColor.rgb*=vTint;');};
  mat.customProgramCacheKey=()=>'crowd in one';
  const mesh=new THREE.Mesh(g,mat);mesh.name='crowd';mesh.frustumCulled=false;mesh.visible=false;mesh.castShadow=shadows;
  if(shadows){const d=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking});d.onBeforeCompile=s=>{s.uniforms.rows={value:rows};s.vertexShader=moved(s.vertexShader);};d.customProgramCacheKey=()=>'crowd shade';mesh.customDepthMaterial=d;}
  scene.add(mesh);let n=0, own=null;const used=new Uint8Array(PARTS);
  return {
    mesh,start(){n=0;},
    // One person: `begin`, then every piece people.js has for them, then `end`. `old` is their row from last time, to write in again.
    begin(old){own=old||new Float32Array(FLOATS);own.fill(0);used.fill(0);},
    piece(k,m,c){
      const t=TINT[k];if(t!==undefined){const i=(PARTS*3+t)*4;own[i]=c.r;own[i+1]=c.g;own[i+2]=c.b;}
      let b=AT[k];if(b===undefined)return;if(PAIRS.has(k)&&used[b])b++;used[b]=1;const e=m.elements, i=b*12;
      // A board lies across, and is three times as broad as a ski.
      if(k==='board'){for(let r=0;r<3;r++){own[i+r*4]=-e[8+r]*2.8;own[i+r*4+1]=e[4+r];own[i+r*4+2]=e[r]*.88;own[i+r*4+3]=e[12+r];}return;}
      for(let r=0;r<3;r++){own[i+r*4]=e[r];own[i+r*4+1]=e[4+r];own[i+r*4+2]=e[8+r];own[i+r*4+3]=e[12+r];}
    },
    end(){const o=own;own=null;this.again(o);return o;},
    again(row){if(n<most)data.set(row,FLOATS*n++);},
    done(){mesh.visible=n>0;g.instanceCount=n;if(n)rows.needsUpdate=true;},
    hide(){mesh.visible=false;n=0;}, shade(on){mesh.castShadow=on&&shadows;}, get count(){return mesh.visible?n:0;}
  };
}
