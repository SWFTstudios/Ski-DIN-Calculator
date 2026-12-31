/* What strong computers draw on top of the plain picture: soft shade where things meet, glare off sunlit crystals and lamps, and solid
   trees near you. Which device gets it is decided in graphics.js. */
import * as T from './vendor/three-0.170.0.module.min.js';
import { fetchBough, fetchSpruce } from './scans.js';
// Shared by every shader that has something extra to show. `fine` is 0 on the plain picture, so it costs those devices nothing but the question.
// Soft leaf edges. The picture itself must stay solid, or the page behind it shows through at every edge, as dark specks in fog.
export const LEAFY={alphaToCoverage:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor};
import {BEAM,lendBeams} from './beams.js';
export const RICH={grown:0,keen:1,leafless:0,fine:{value:0},near:{value:0},eye:{value:new T.Vector3()},clear:{value:0},ahead:{value:new T.Vector4()},you:{value:new T.Vector3()},air:{value:new T.Vector3(1,1,1)},
  // For glass: the far mountains and the colours of the sky (mountain.js, makeFar). lamps: how much the lamps count at this hour. town: x, z and reach of the village you are at.
  pano:{value:null},fells:{value:1},lamps:{value:0},town:{value:new T.Vector3()},sky:Object.fromEntries(['low','mid','high','haze'].map(k=>[k,{value:new T.Vector3()}]).concat([['gone',{value:0}]]))}; // keen: how far out the landmarks of a made-up world stand, 1 on a strong computer. grown: counts the groups of trees made. leafless: the share of them without leaves on this mountain (wild.js). clear: metres of branches to look through, so none hides the rider. ahead: a spot in front of the rider, and in w how see-through the branches before it get, 0 to 1. you: the rider's middle. air: the light of the hour on the trees, which are painted
/* What the trees let you see. `rider` is where they stand and `cam` who looks. Everything between the two is cleared, up to `far` metres. `way` is where the
   rider is going, [across, up, downhill], for the cameras that follow them: the branches in front of that thin out too. Without it only the first part is done. */
export const CHASED=26, FILMED=14;
export function seePast(cam,rider,way=null,on=true){
  const d=on?rider.distanceTo(cam)-.6:0;RICH.eye.value.copy(cam);RICH.clear.value=d>1&&d<(way?CHASED:FILMED)?d:0;
  if(way&&RICH.clear.value)RICH.ahead.value.set(rider.x+way[0]*12,rider.y+1.2+way[1]*12,rider.z+way[2]*12,.72),RICH.you.value.set(rider.x,rider.y+.8,rider.z);else RICH.ahead.value.w=0;
}
export const NOISE='float grain_(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}';

/* ---------- shade and glare ----------
   The scene is drawn once into `target` with its depth. From the depth: how much of the sky each spot sees, at half size, then smoothed.
   From the colours: whatever is brighter than white, spread out over three sizes. The lens in views.js lays both over the picture. */
export function makeRich(gl){
  const screen=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1), sheet=new T.Mesh(new T.PlaneGeometry(2,2));screen.add(sheet);
  const vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', plain={depthTest:false,depthWrite:false,vertexShader};
  const pass=(uniforms,fragmentShader,defines={})=>new T.ShaderMaterial({...plain,uniforms,defines,fragmentShader:'precision highp float;varying vec2 v;'+fragmentShader});
  const see={depth:{value:null},range:{value:new T.Vector2()},lens:{value:new T.Vector2()},dot_:{value:new T.Vector2()}};
  const look=n=>pass(see,`uniform highp sampler2D depth;uniform vec2 range,lens,dot_;${NOISE}
    float far_(vec2 u){float d=texture2D(depth,u).r;return range.x*range.y/(range.y-d*(range.y-range.x));}
    vec3 at(vec2 u){float z=far_(u);return vec3((u*2.-1.)*lens*z,-z);}
    void main(){
      vec3 p=at(v);float z=-p.z;if(z>130.){gl_FragColor=vec4(1.);return;}
      // Which way the surface faces, from the nearer neighbour on each side, so an edge doesn't bend it.
      vec3 a=at(v+vec2(dot_.x,0.))-p,b=p-at(v-vec2(dot_.x,0.)),c=at(v+vec2(0.,dot_.y))-p,d=p-at(v-vec2(0.,dot_.y));
      vec3 n=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(d.z)?c:d));
      float R=mix(.55,2.2,smoothstep(4.,40.,z)),size=min(.16,R/(z*lens.y*2.)),turn=6.2832*grain_(gl_FragCoord.xy),sum=0.;
      for(int i=0;i<${n};i++){
        float r=(float(i)+.5)/${n}.,k=turn+float(i)*2.39996;vec2 u=v+vec2(cos(k)*lens.y/lens.x,sin(k))*r*size;
        vec3 q=at(u)-p;float l=length(q);sum+=max(0.,dot(q,n)/(l+1e-4)-.12-.004*z)*smoothstep(R*1.6,R*.5,l);
      }
      gl_FragColor=vec4(mix(clamp(1.-sum*2.1/${n}.,0.,1.),1.,smoothstep(70.,130.,z)),min(z/130.,1.),0.,1.);
    }`);
  const some=look(8), many=look(14), image={value:null}, step={value:new T.Vector2()};
  // Sixteen neighbours even out the grain. Only ones about as far away count, so shade stays on its own side of an edge.
  const smooth=pass({image,step},`uniform sampler2D image;uniform vec2 step;void main(){vec2 m=texture2D(image,v).xy;float s=0.,w=0.;
    for(int i=0;i<4;i++)for(int j=0;j<4;j++){vec2 q=texture2D(image,v+(vec2(float(i),float(j))-1.5)*step).xy;float k=max(1e-3,1.-abs(q.y-m.y)/(m.y*.06+.002));s+=q.x*k;w+=k;}
    gl_FragColor=vec4(s/w,m.y,0.,1.);}`);
  const TAPS='vec3 four(vec2 u,vec2 o){return (texture2D(image,u+o).rgb+texture2D(image,u-o).rgb+texture2D(image,u+vec2(o.x,-o.y)).rgb+texture2D(image,u+vec2(-o.x,o.y)).rgb)*.25;}';
  const bright=pass({image,step},`uniform sampler2D image;uniform vec2 step;vec3 hot(vec2 u){return clamp(texture2D(image,u).rgb-1.02,0.,3.);}
    void main(){vec2 o=step;gl_FragColor=vec4((hot(v+o)+hot(v-o)+hot(v+vec2(o.x,-o.y))+hot(v+vec2(-o.x,o.y)))*.25,1.);}`);
  const down=pass({image,step},`uniform sampler2D image;uniform vec2 step;${TAPS}void main(){gl_FragColor=vec4(four(v,step),1.);}`);
  const wide={value:null}, up=pass({image,wide,step},`uniform sampler2D image,wide;uniform vec2 step;${TAPS}void main(){gl_FragColor=vec4(texture2D(wide,v).rgb*.5+four(v,step)*.75,1.);}`);
  const buffer=type=>new T.WebGLRenderTarget(4,4,{depthBuffer:false,generateMipmaps:false,type});
  const size=new T.Vector2();let a, b, small, wideUp;
  const draw=(m,to,from)=>{sheet.material=m;if(from){image.value=from.texture;step.value.set(1/from.width,1/from.height);}gl.setRenderTarget(to);gl.render(screen,camera);};
  return {
    /* Works both out for the picture in `target`. Gives back {shade, glare}, two textures. */
    work(target,cam,level){
      if(!a){a=buffer(T.UnsignedByteType);b=buffer(T.UnsignedByteType);small=[0,1,2].map(()=>buffer(T.HalfFloatType));wideUp=[0,1].map(()=>buffer(T.HalfFloatType));}
      size.set(target.width,target.height);const w=Math.max(4,size.x>>1), h=Math.max(4,size.y>>1);a.setSize(w,h);b.setSize(w,h);
      small.forEach((s,i)=>s.setSize(Math.max(2,size.x>>i+2),Math.max(2,size.y>>i+2)));wideUp.forEach((s,i)=>s.setSize(small[i].width,small[i].height));
      see.depth.value=target.depthTexture;see.range.value.set(cam.near,cam.far);see.lens.value.set(cam.projectionMatrixInverse.elements[0],cam.projectionMatrixInverse.elements[5]);see.dot_.value.set(1/w,1/h);
      const was=gl.getRenderTarget();
      draw(level>1?many:some,a);draw(smooth,b,a);
      draw(bright,small[0],target);draw(down,small[1],small[0]);draw(down,small[2],small[1]);
      wide.value=small[1].texture;draw(up,wideUp[1],small[2]);wide.value=small[0].texture;draw(up,wideUp[0],wideUp[1]);
      gl.setRenderTarget(was);return {shade:b.texture,glare:wideUp[0].texture};
    }
  };
}
// For the lens: shade is a deep blue on snow, never grey, and the glare is added as light.
export const LAID=`uniform sampler2D shade,glare;
  vec3 laid(vec3 c,vec2 u){float s=texture2D(shade,u).r;return c*mix(vec3(.42,.52,.70),vec3(1.),s)+texture2D(glare,u).rgb*.55;}
  // A little more depth between light and dark, the way film has it.
  vec3 toned(vec3 g){return mix(g,g*g*(3.-2.*g),.16);}`;

/* ---------- solid trees ----------
   Every tree is three crossed cards (makeFirs in mountain.js). Near you those give way to a tree with real branches: rings of them, each a
   bent spray of needles with snow lying on top. The two swap over a few metres, dot by dot: the solid tree fills in first, then the cards go. */
const CAP=170, BAND=3;
const mix=(a,b,t)=>a+(b-a)*t, luck=seed=>()=>(seed=seed*16807%2147483647)/2147483647;
function spray(){ // one branch from above: a stem, twigs and needles, with snow along the middle
  const W=256, H=256, cv=Object.assign(document.createElement('canvas'),{width:W,height:H}), x=cv.getContext('2d'), R=luck(57);x.lineCap='round';
  const needles=(ax,ay,bx,by,n)=>{const l=Math.hypot(bx-ax,by-ay)||1, dx=(bx-ax)/l, dy=(by-ay)/l;
    for(let i=0;i<n;i++){const t=R(), s=R()<.5?-1:1, k=8+9*R(), px=mix(ax,bx,t), py=mix(ay,by,t), g=34+40*R();x.strokeStyle=`rgb(${g*.62|0},${g|0},${g*.80|0})`;x.lineWidth=1.5+1.2*R();x.beginPath();x.moveTo(px,py);x.lineTo(px+(dx*.75-dy*s*.75)*k,py+(dy*.75+dx*s*.75)*k);x.stroke();}};
  const twigs=[];for(let i=0;i<15;i++){const y=236-i*15, reach=(18+84*Math.sin(Math.min(1,(i+1.5)/9)*Math.PI*.5)*(1-i/17));for(const s of [-1,1])twigs.push([W/2,y,W/2+s*reach,y-reach*.62-6]);}
  for(const [ax,ay,bx,by] of twigs){x.strokeStyle='#232a24';x.lineWidth=2.4;x.beginPath();x.moveTo(ax,ay);x.lineTo(bx,by);x.stroke();needles(ax,ay,bx,by,95);}
  x.strokeStyle='#33291f';x.lineWidth=5;x.beginPath();x.moveTo(W/2,H);x.lineTo(W/2,14);x.stroke();needles(W/2,H,W/2,8,130);
  // Snow lies along the twigs in broken strips: hundreds of small dabs, blue at the edges and white on top, so the rims are ragged.
  const strip=(ax,ay,bx,by,wide)=>{for(const [k,tone] of [[1.25,[176,196,224]],[1,[226,234,246]],[.55,[250,252,255]]])for(let i=0;i<70;i++){
    const t=.06+.9*R(), hold=Math.sin(t*9+ax*.7+by*.31)+Math.sin(t*23+bx)*.6;if(hold<.3)continue;
    const r=wide*k*(1-t*.45)*Math.min(1,hold+.2), a=R()*7, o=Math.sqrt(R())*r;x.fillStyle=`rgb(${tone})`;x.beginPath();x.arc(mix(ax,bx,t)+Math.cos(a)*o,mix(ay,by,t)+Math.sin(a)*o,.8+1.5*R(),0,7);x.fill();}};
  for(const [ax,ay,bx,by] of twigs)strip(ax,ay,bx,by,6);strip(W/2,H-8,W/2,20,7);strip(W/2,H-8,W/2,20,7);
  // Behind the needles the picture stays dark green, so no bright rim shows round them from far away.
  const d=x.getImageData(0,0,W,H), o=d.data;for(let i=0;i<o.length;i+=4)if(o[i+3]<8){o[i]=16;o[i+1]=32;o[i+2]=26;}
  const flip=new Uint8Array(o.length);for(let y=0;y<H;y++)flip.set(o.subarray((H-1-y)*W*4,(H-y)*W*4),y*W*4);
  const t=new T.DataTexture(flip,W,H);t.colorSpace=T.SRGBColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=8;t.needsUpdate=true;return t;
}
/* 8.4 metres tall and about 4 across, like the cards. `wood` says trunk or branch, `deep` how far inside the tree a point is. */
function fir(seed,laden){
  const R=luck(seed), pos=[], nor=[], uv=[], deep=[], q=[], thin=laden?.5:1, n=new T.Vector3();
  const point=(x,y,z,nx,ny,nz,u,v,d)=>{n.set(nx,ny,nz).normalize();pos.push(x,y,z);nor.push(n.x,n.y,n.z);uv.push(u,v);deep.push(d);return pos.length/3-1;};
  for(let i=0;i<=1;i++)for(let k=0;k<=6;k++){const a=k/6*Math.PI*2, r=i?.02:.15;point(Math.cos(a)*r,i?8.1:-.3,Math.sin(a)*r,Math.cos(a),0,Math.sin(a),-1,-1,i?.4:.15);if(i&&k){const b=7+k;q.push(k-1,b-1,k,k,b-1,b);}}
  const rings=laden?28:30;
  for(let j=0;j<rings;j++){
    const t=j/(rings-1), y=mix(.75,8.0,t**.8), reach=(2.1*thin*(1-t)**.86+.26)*(.9+.2*R()), count=Math.round(mix(10,6,t)), off=R()*7;
    for(let k=0;k<count;k++){
      const a=off+(k+.45*(R()-.5))/count*Math.PI*2, l=reach*(.74+.38*R()), c=Math.cos(a), s=Math.sin(a), wide=l*.38+.21, rise=mix(-.05,.42,t)+.16*(R()-.5), sag=(laden?.62:.46)*(1-t*.5)+.12*R(), tip=.12*R();
      const at=u=>[l*u,y+l*(rise*u-sag*u*u+tip*u**4)];let last=null;
      for(let i=0;i<=3;i++){
        const u=i/3, [r,h]=at(u), w=wide*(i===3?.8:1), fold=w*.38; // the sides hang a little, like a roof
        const row=[-1,0,1].map(e=>point(c*r-s*w*e,h-(e?fold:0),s*r+c*w*e,c*.75-s*e*.55,.95,s*.75+c*e*.55,.5+.5*e,u,mix(.42,1,u)*mix(.8,1,t)));
        if(last)for(let e=0;e<2;e++)q.push(last[e],last[e+1],row[e],last[e+1],row[e+1],row[e]);last=row;
      }
    }
  }
  // The tip: a tuft standing up.
  for(let k=0;k<3;k++){const a=k*2.1, c=Math.cos(a)*.2, s=Math.sin(a)*.2, b=[[-c,7.3,-s,0,0],[c,7.3,s,1,0],[-c,8.55,-s,0,1],[c,8.55,s,1,1]].map(([x,y,z,u,v])=>point(x,y,z,x,.8,z,u,v,1));q.push(b[0],b[1],b[2],b[2],b[1],b[3]);}
  const g=new T.BufferGeometry();for(const [k,l,w] of [['position',pos,3],['normal',nor,3],['uv',uv,2],['deep',deep,1]])g.setAttribute(k,new T.Float32BufferAttribute(l,w));g.setIndex(q);
  if(laden)fetchSpruce([5,23,71].indexOf(seed),t=>{for(const [k,w] of [['position',3],['normal',3],['uv',2],['deep',1]])g.setAttribute(k,new T.BufferAttribute(t[k],w));g.setIndex(new T.BufferAttribute(t.index,1));}); // the painted shape holds its place until the grown one arrives
  return g;
}
const FADE=`uniform vec3 eye_;uniform float near_;varying float gone_;varying vec3 at_;varying vec2 core_;`, SWAP='core_=transformed.xz;at_=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;gone_=near_>0.?smoothstep(near_,near_-BAND_,distance((modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz,eye_.xz)):0.;'.replace('BAND_',BAND.toFixed(1));
export const THIN='if(clear_>0.&&1./gl_FragCoord.w<clear_*1.15&&grain_(gl_FragCoord.xy+7.)>=smoothstep(clear_*.7,clear_*1.15,1./gl_FragCoord.w))discard;\n';
/* Past the rider the branches in front of where you are going turn thin, out to about 20 metres, so you see what comes next. The trunk stays: that is what you would hit. */
const PAST=`if(ahead_.w>0.&&length(core_)>.17){float z_=1./gl_FragCoord.w;vec3 to_=normalize(ahead_.xyz-eye_),me_=normalize(at_-eye_);
  float k_=ahead_.w*smoothstep(.33,.16,length(me_-to_))*smoothstep(clear_+22.,clear_+15.,z_);
  if(z_<clear_+3.)k_=max(k_,smoothstep(.34,.2,length(me_-normalize(you_-eye_)))); // you, right up against a tree or lying under it
  if(grain_(gl_FragCoord.xy+3.)<k_)discard;}
`;
const LIT='vec3 raw_=diffuseColor.rgb/max(air_,vec3(.05));\n#include <color_fragment>\ndiffuseColor.rgb+=raw_*beams_(at_,vec3(0.));';
const lend=s=>{lendBeams(s);s.uniforms.eye_=RICH.eye;s.uniforms.near_=RICH.near;s.uniforms.clear_=RICH.clear;s.uniforms.ahead_=RICH.ahead;s.uniforms.you_=RICH.you;s.uniforms.air_=RICH.air;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\n'+FADE).replace('#include <project_vertex>','#include <project_vertex>\n'+SWAP);};
// The card trees step back where a solid one stands.
export function yielding(m){
  m.onBeforeCompile=s=>{lend(s);s.vertexShader=s.vertexShader.replace(SWAP,SWAP+'if(gone_>=1.)gl_Position=vec4(2.,2.,2.,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying float gone_;uniform float clear_;uniform vec3 air_,eye_,you_;uniform vec4 ahead_;varying vec3 at_;varying vec2 core_;'+BEAM+NOISE).replace('#include <map_fragment>',THIN+PAST+'if(gone_>.5&&grain_(gl_FragCoord.xy)<gone_*2.-1.)discard;\n#include <map_fragment>\ndiffuseColor.rgb*=air_;').replace('#include <color_fragment>',LIT);};
  m.customProgramCacheKey=()=>'yielding';return m;
}
export function makeSolid(scene,sun){
  let kinds=null, on=0, grown=0;const last=new T.Vector3(1e9,0,0), d=new T.Object3D(), tint=new T.Color(), way=new T.Vector3();
  function build(){
    const map=spray(), all=[];fetchBough(t=>{all.forEach(o=>{o.material.map=t;});map.dispose();}); // painted until the scanned one arrives
    return [0,1].flatMap(laden=>[5,23,71].map(seed=>{
      const m=new T.MeshBasicMaterial({map,alphaTest:.4,side:T.DoubleSide,...LEAFY});
      m.onBeforeCompile=s=>{lend(s);s.uniforms.sun_={value:sun};s.uniforms.laden_={value:laden};
        s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute float deep;varying float deep_;varying vec3 out_;').replace(SWAP,SWAP+'deep_=deep;out_=mat3(modelMatrix)*mat3(instanceMatrix)*normal;');
        s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform vec3 sun_;uniform float laden_;varying float gone_,deep_;varying vec3 out_;uniform float clear_;uniform vec3 air_,eye_,you_;uniform vec4 ahead_;varying vec3 at_;varying vec2 core_;'+BEAM+NOISE)
          .replace('#include <map_fragment>',THIN+PAST+`if(grain_(gl_FragCoord.xy)>=gone_*2.)discard;
            float bark=step(vMapUv.x,-.5);vec4 k=texture2D(map,vMapUv);if(bark>.5)k=vec4(.022,.020,.018,1.);
            float white=smoothstep(.35,.7,k.g);
            // From below you see the dark side of a branch: needles, no snow.
            if(!gl_FrontFacing&&bark<.5){k.rgb=mix(k.rgb,vec3(.012,.026,.020),.88*max(white,.4));white*=.1;}
            else if(laden_>.5&&bark<.5){k.rgb=mix(k.rgb,vec3(.86,.90,.96),.55*smoothstep(.1,.5,deep_));white=max(white,.5);}
            vec3 n=normalize(out_);float lit=clamp(dot(n,sun_)*.75+.35,0.,1.)*smoothstep(.25,.85,deep_);
            // Snow in the shade is blue. Needles let some light through.
            k.rgb*=mix(mix(vec3(.55,.62,.70),vec3(1.35,1.28,1.10),lit),mix(vec3(.36,.47,.68),vec3(1.04,1.01,.95),lit),white)*mix(.45,1.,deep_);
            k.rgb*=air_;diffuseColor*=k;`).replace('#include <color_fragment>',LIT);};
      m.customProgramCacheKey=()=>'solid';
      const o=new T.InstancedMesh(fir(seed,laden),m,CAP);o.setColorAt(0,tint.set('#fff'));o.count=0;o.frustumCulled=false;o.visible=false;scene.add(o);all.push(o);return o;}));
  }
  function gather(group,at,reach){
    const n=kinds.map(()=>0), found=[];
    group.traverse(m=>{if(!m.trees||!m.visible||!m.parent.visible)return;m.updateWorldMatrix(true,false);const o=m.matrixWorld.elements, x=at.x-o[12], z=at.z-o[14], s=m.boundingSphere;if(s&&Math.hypot(s.center.x-x,s.center.z-z)>s.radius+reach)return;
      for(const t of m.trees){const l=Math.hypot(t.x-x,t.z-z);if(l<reach&&!(t.w>1))found.push([l,t,m.kind,m.laden,o]);}});
    for(const [,t,kind,laden,w] of found.sort((a,b)=>a[0]-b[0])){
      const i=(laden?3:0)+kind, o=kinds[i];if(n[i]>=CAP)continue;
      d.position.set(t.x+w[12],t.y+w[13],t.z+w[14]);d.rotation.y=t.a;d.scale.set(t.k*(t.w||1),t.k,t.k*(t.w||1));d.updateMatrix();o.setMatrixAt(n[i],d.matrix);
      const v=.88+.2*((t.x*7.3+t.z*3.1)%1+1)%1;o.setColorAt(n[i]++,t.c?tint.setRGB(...t.c).multiplyScalar(v):tint.setScalar(v));
    }
    kinds.forEach((o,i)=>{o.count=n[i];o.instanceMatrix.needsUpdate=o.instanceColor.needsUpdate=true;});
  }
  return {
    // Keep solid trees round the camera, out to `reach` metres. 0 puts them away.
    follow(group,at,reach){
      RICH.near.value=reach;RICH.eye.value.copy(at);
      if(!reach){if(on)kinds.forEach(o=>{o.visible=false;});on=0;return;}
      kinds||=build();if(on!==group){kinds.forEach(o=>{o.visible=true;});last.x=1e9;}on=group;
      if(grown!==RICH.grown||Math.hypot(at.x-last.x,at.z-last.z)>3){grown=RICH.grown;last.copy(at);gather(group,at,reach+4);}
    }
  };
}
