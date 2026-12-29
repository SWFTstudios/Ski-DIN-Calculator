/* How much of yourself you see in first person. A screen shows a window about 40° down from where you look. Eyes see about 75° down, 60° up and
   100° to each side (Clinical Methods, 3rd ed., ch. 116), and goggles with a helmet take most of the top away but almost none of the bottom (Očić
   et al. 2022, 43 skiers: 5.5 of 6 lights seen in the upper middle fell to 0.5; low down, 5.8 only fell to 5.5). So your gloves, knees and skis are
   always there, low in your view. Here the lower part of the picture bends to take them in, and the middle stays exactly as it was.
   Detail drops to a sixteenth by 30° out and colour is weak by 40°, so what comes in is soft and a little grey: shapes, not stitching.
   When your mind is full you notice less out there. Studies disagree on whether the edge closes in or everything out there just fades, so a
   trick does some of both, and never shuts it. It opens again once you are riding away. */
import * as T from './vendor/three-0.170.0.module.min.js';
const DOWN=3, SIDE=2.3;            // how far the bottom edge and its corners reach, as tangents: 72° down, 67° to the side
const FROM=.1;                     // where the bend starts, just above the middle of the picture
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
/* In deep snow you watch your ski tips come and go. Your own chest bent into the picture would cover them, so less of it is taken in, and the eyes
   rest a little lower. 0 to 1. */
export const inDeep=p=>{const t=p.surface==='snow'&&!p.foot&&!p.pipe&&!(p.tumble>0)?clamp(((p.soft||0)-.3)/.6,0,1):0;return t*t*(3-2*t);};
/* 1 is all of it, 0 a plain picture. `still` is for people who asked for less motion: nothing opens or closes, it stays where it is comfortable. */
export function sighted(p,mem,dt,still=false){
  const air=p.surface==='air'&&!p.slip&&!p.foot, busy=air?clamp(.55+Math.abs(p.spin||0)/8+Math.abs(p.flip||0)/6+(p.gr?.25:0),0,1):p.rail?.6:p.foot?0:Math.max(.5*clamp(p.hop||0,0,1),.25*clamp((p.v||0)/24,0,1));
  const want=p.tumble>0?0:(still?.8:1-.75*busy)*(1-.6*inDeep(p));
  return mem.sight=mem.sight===undefined||still?want:mem.sight+(want-mem.sight)*(1-Math.exp(-dt*(want<mem.sight?want?5:12:1.8))); // closes quickly, opens slowly
}
// How strongly this picture bends: downward, then outward, in half pictures.
const bend=(cam,open,out)=>{const e=cam.projectionMatrix.elements;return out.set(Math.max(0,DOWN*e[5]-1)*open,Math.max(0,SIDE*e[0]-1)*open);};
const b=new T.Vector2();
/* Where a point that project(cam) put at x, y (-1 to 1) really is in the bent picture, as [x, y]. */
export function bent(x,y,open,cam){
  if(!(open>0)||y>=FROM)return [x,y];
  bend(cam,open,b);const far=y=>{const t=(FROM-y)/(1+FROM);return y-b.x*t**1.6;};
  let hi=FROM, lo=y;for(let i=0;i<24;i++){const m=(hi+lo)/2;if(far(m)>y)hi=m;else lo=m;}
  const t=(FROM-hi)/(1+FROM);return [x/(1+b.y*t**1.6),hi];
}
/* `picture(u)` is the bent picture. Past the edge of the sharp one it comes from a second, wider and smaller drawing. */
export const SIGHT=`
      uniform sampler2D low;
      uniform vec4 lowAt;   // what the wide drawing covers, in half pictures: sides, top, bottom, and one of its pixels
      uniform vec3 bends;   // down, outward, how open
      vec2 aimed(vec2 u){vec2 p=u*2.-1.;float t=clamp((${FROM.toFixed(2)}-p.y)/${(1+FROM).toFixed(2)},0.,1.1);t=pow(t,1.6);return vec2(p.x*(1.+bends.y*t),p.y-bends.x*t);}
      float past(vec2 g){return smoothstep(.86,.985,max(abs(g.x)-.15*smoothstep(-.1,.02,g.y),-g.y));} // the wide drawing has no sky, so the sides wait until below the middle
      vec3 wide(vec2 g){
        float far=smoothstep(1.,2.6,length(g)), soft=.9+far;
        vec2 u=vec2(g.x/lowAt.x*.5+.5,(g.y-lowAt.z)/(lowAt.y-lowAt.z)), w=lowAt.ww*vec2(.6,1.)*exp2(soft)*.55; // smaller and smaller copies, so an outline stays one outline
        vec3 c=(texture2D(low,u+w,soft).rgb+texture2D(low,u-w,soft).rgb+texture2D(low,u+w*vec2(1.,-1.),soft).rgb+texture2D(low,u-w*vec2(1.,-1.),soft).rgb)*.25;
        return mix(c,vec3(dot(c,vec3(.2126,.7152,.0722))),.3*smoothstep(1.,2.4,length(g)));
      }
      vec4 picture(vec2 u){vec2 g=aimed(u);float o=past(g);vec4 c=texture2D(image,clamp(g*.5+.5,0.,1.));return o>0.?vec4(mix(c.rgb,wide(g),o),1.):c;}`;
export function makeSight(gl){
  const uniforms={low:{value:null},lowAt:{value:new T.Vector4(1,1,-1,0)},bends:{value:new T.Vector3()}}, cam=new T.PerspectiveCamera();
  let target;
  return {uniforms,
    /* Draws the wide picture. `tall` is how many pixels the sharp one is high, `deep` whether it holds light brighter than white. */
    set(scene,view,open,tall,deep){
      const e=view.projectionMatrix.elements, ty=1/e[5], tx=1/e[0], n=view.near;bend(view,open,b);uniforms.bends.value.set(b.x,b.y,open);
      const wide=(1+b.y)*1.06, top=FROM+.12, foot=-(1+b.x)*1.05, H=Math.round(clamp(tall*.5,240,480)), W=Math.round(Math.min(900,H*2*wide*tx/((top-foot)*ty)));
      uniforms.lowAt.value.set(wide,top,foot,1/H);
      if(target&&target.deep!==deep){target.dispose();target=null;}
      target||=new T.WebGLRenderTarget(W,H,{samples:2,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,...deep?{type:T.HalfFloatType}:{colorSpace:T.SRGBColorSpace}});target.deep=deep;target.setSize(W,H);
      cam.position.copy(view.position);cam.quaternion.copy(view.quaternion);cam.near=n;cam.far=view.far;cam.updateMatrixWorld();
      cam.projectionMatrix.makePerspective(-wide*tx*n,wide*tx*n,top*ty*n,foot*ty*n,n,view.far);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
      const shadows=gl.shadowMap.autoUpdate, was=gl.getRenderTarget();gl.shadowMap.autoUpdate=false;
      gl.setRenderTarget(target);gl.render(scene,cam);gl.setRenderTarget(was);gl.shadowMap.autoUpdate=shadows;
      uniforms.low.value=target.texture;
    }};
}
