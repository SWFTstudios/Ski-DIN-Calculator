/* The sea of clouds on a mountain you fly up to. From above it is a white floor with the ridges standing out of it, from below a thin ceiling, and inside it
   the picture goes white for a moment. A few thin sheets lie just above each other, so the edge against the snow is soft. They move with the camera, but
   what is drawn on them stays where it is in the world. The sky draws the same clouds from there to the horizon (`sea` in mountain.js). */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const SHEETS=6, THICK=20, WIDE=1500;
const NOISE='float h2(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}float folds(vec2 p){return n2(p)*.5+n2(p*2.1+7.)*.28+n2(p*4.6+3.)*.14+n2(p*10.3)*.08;}';
/* `tone` holds the sky's own colours. */
export function makeCloudSea(tone){
  const group=new THREE.Group(), g=new THREE.PlaneGeometry(WIDE*2,WIDE*2,72,72).rotateX(-Math.PI/2), shared={time:{value:0},level:{value:0},night:{value:0},lit:tone.lit,shade:tone.shade,haze:tone.haze,glow:tone.glow};
  for(let i=0;i<SHEETS;i++){
    const k=i/(SHEETS-1), m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false,uniforms:{...shared,k:{value:k}},
      vertexShader:`uniform float time,k;varying vec3 w;varying float up;${NOISE}void main(){vec4 p=modelMatrix*vec4(position,1.);up=folds(p.xz/210.+time*.004);p.y+=(up-.5)*46.+k*${THICK}.;w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
      fragmentShader:`uniform float time,k,night;uniform vec3 lit,shade,haze,glow;varying vec3 w;varying float up;${NOISE}void main(){
        float l=length(w-cameraPosition),f=folds(w.xz/62.+vec2(time*.012,k*.35)),body=smoothstep(mix(.10,.50,k),mix(.34,.78,k),f*.55+up*.45);
        float a=body*mix(.80,.42,k)*smoothstep(14.,90.,l)*smoothstep(${WIDE}.,${WIDE*.5}.,length(w.xz-cameraPosition.xz));
        vec3 c=mix(mix(shade,haze,.62),mix(vec3(1.),glow,.16),smoothstep(.24,.72,f*.5+up*.35+k*.22));c=mix(c,haze,smoothstep(300.,1300.,l)*.45);c*=mix(vec3(1.),vec3(.17,.21,.33),night);
        gl_FragColor=sRGBTransferEOTF(vec4(c,a));
        #include <colorspace_fragment>
      }`}), s=new THREE.Mesh(g,m);s.frustumCulled=false;s.renderOrder=11+i;group.add(s);
  }
  // Inside the cloud: white in front of everything.
  const veil=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,fog:false,uniforms:{...shared,a:{value:0}},vertexShader:'varying vec2 q;void main(){q=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform float a,time,night;uniform vec3 haze;varying vec2 q;${NOISE}void main(){float f=folds(q*1.3+vec2(time*.7,-time*2.2));gl_FragColor=sRGBTransferEOTF(vec4(mix(haze,vec3(1.),.55)*mix(vec3(1.),vec3(.17,.21,.33),night),clamp(a*(1.25+.5*(f-.5))-.0,0.,1.)*step(.004,a)));
      #include <colorspace_fragment>
    }`}));
  veil.frustumCulled=false;veil.renderOrder=40;group.add(veil);
  return {group,
    /* `at` the camera, `level` how high the clouds lie, `white` 0 to 1 while you fly through them. Gives back how much of the sky below the horizon is cloud. */
    step(dt,at,level,white,night){
      shared.time.value+=dt;shared.night.value=night?1:0;group.position.set(at.x,level-THICK*.6,at.z);group.updateMatrixWorld();veil.material.uniforms.a.value=white;veil.visible=white>.004;
      const x=Math.max(0,Math.min(1,(at.y-level-4)/30));return x*x*(3-2*x);
    },
    dispose(){group.removeFromParent();g.dispose();group.children.forEach(m=>m.material.dispose());veil.geometry.dispose();}};
}
