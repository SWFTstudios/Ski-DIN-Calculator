/* Snow falling round the camera. One box of flakes goes wherever the camera goes: whatever leaves it on one side comes back in on the other, so a few
   thousand are enough for any mountain. All the moving is done on the graphics chip. Each flake is a soft streak as long as it moved while the
   shutter was open, which is what makes snow come at you when you ride fast and hang in the air when you stand still. */
import * as T from './vendor/three-0.170.0.module.min.js';
const BOX=[20,14,20], MOST=8000, OPEN=1/110; // metres, flakes at most, seconds of shutter
// How many for each step in graphics.js, from Lightest to Full, when it snows its hardest.
export const FLAKES=[900,1500,2400,3200,5000,6500,MOST];
export function makeSnowfall(scene){
  const g=new T.InstancedBufferGeometry(), seeds=new Float32Array(MOST*4);for(let i=0;i<seeds.length;i++)seeds[i]=Math.random();
  g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new T.InstancedBufferAttribute(seeds,4));g.instanceCount=0;
  const u={shift:{value:new T.Vector3()},rush:{value:new T.Vector3()},box:{value:new T.Vector3(...BOX)},hue:{value:new T.Color()},time:{value:0},tall:{value:800}};
  const m=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,uniforms:u,vertexShader:`
    attribute vec4 seed;uniform vec3 shift,rush,box;uniform float time,tall;varying vec3 q_;varying float seen_;
    void main(){
      vec3 p=mod(seed.xyz*box+shift,box)-box*.5;                                   // from the camera
      p+=.3*vec3(sin(time*(1.+seed.w)+seed.x*40.),0.,cos(time*(1.2+seed.y)+seed.w*63.)); // no flake falls straight
      float far=length(p);
      vec3 a=mat3(viewMatrix)*p,b=mat3(viewMatrix)*(p+rush);
      if(max(a.z,b.z)>-.25||far>10.){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec4 A=projectionMatrix*vec4(a,1.),B=projectionMatrix*vec4(b,1.);
      float wide=projectionMatrix[1][1]/projectionMatrix[0][0],dot_=2.2/tall;       // one side of the picture against the other; the least a flake may measure
      vec2 s=A.xy/A.w*vec2(wide,1.),e=B.xy/B.w*vec2(wide,1.),way=e-s;float l=length(way);way=l>1e-5?way/l:vec2(0.,1.);
      float real=(.008+.017*seed.w*seed.w)*projectionMatrix[1][1]/far,r=max(real,dot_),h=.5*l/r;
      vec2 at=mix(s,e,.5)+way*position.y*(.5*l+r)+vec2(-way.y,way.x)*position.x*r;
      q_=vec3(position.x,position.y*(h+1.),h);
      seen_=(.7+.3*seed.y)*min(1.,real/r*2.2)/(1.+.3*h)*smoothstep(.45,2.2,far)*(1.-smoothstep(6.5,10.,far));
      gl_Position=vec4(at/vec2(wide,1.),A.z/A.w,1.);
    }`,fragmentShader:`uniform vec3 hue;varying vec3 q_;varying float seen_;
    void main(){float d=length(vec2(q_.x,max(abs(q_.y)-q_.z,0.)));float a=seen_*(1.-smoothstep(.25,1.,d));if(a<.01)discard;gl_FragColor=vec4(hue,a);
      #include <colorspace_fragment>
    }`});
  const snow=new T.Mesh(g,m);snow.frustumCulled=false;snow.renderOrder=4;snow.visible=false;scene.add(snow);
  const blown=new T.Vector3(), way=new T.Vector3(), was=new WeakMap();
  return {
    mesh:snow,
    // The wind carries every flake along. `wind` is in metres a second.
    step(dt,wind,hard){
      u.time.value=(u.time.value+dt)%1000;way.set(wind.x*.75,-(1.1+.5*hard),wind.z*.75);
      blown.addScaledVector(way,dt);BOX.forEach((b,i)=>blown.setComponent(i,blown.getComponent(i)%b));
    },
    /* Just before a picture is taken with `cam`. `fall` is how hard it snows, `most` how many flakes this device gets, `hue` the light on them
       and `dt` the time since the last picture with the same camera; 0 when it jumped. */
    show(cam,fall,most,hue,dt,tall=800){
      const n=Math.round(most*Math.min(1,fall));g.instanceCount=n;snow.visible=n>0;if(!n){was.delete(cam);return;}
      const c=cam.position, old=was.get(cam)||c.clone();
      BOX.forEach((b,i)=>u.shift.value.setComponent(i,(blown.getComponent(i)-c.getComponent(i))%b+b));
      const r=u.rush.value;if(dt>0)r.subVectors(old,c).divideScalar(dt).clampLength(0,32);else r.set(0,0,0);r.add(way).multiplyScalar(OPEN);
      was.set(cam,old.copy(c));u.hue.value.setRGB(...hue,T.SRGBColorSpace);u.tall.value=tall;
    }
  };
}
