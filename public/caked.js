/* Snow that sticks to you. It cakes on the legs in powder, on whatever you fall or sit on, on the knees and mittens when you crawl, and on the
   hat and shoulders when it snows. Moving, landing and stamping about on firm snow shake it off again. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t;
const NAMES=['shins','knees','seat','front','back','left','right','arms','hands','crown','dust'];

/* How much snow each part of you is carrying, 0 to 1, and how high up the legs it reaches (0 the sole, 1 the hip). */
export function makeCaked(){
  const on=Object.fromEntries(NAMES.map(k=>[k,0]));let high=0, was='', hopped=0;
  // For the shaders, four at a time.
  const u={cakeLow:{value:new THREE.Vector4()},cakeSide:{value:new THREE.Vector4()},cakeTop:{value:new THREE.Vector4()}};
  const much={boot:{value:0},hand:{value:0},head:{value:0},gear:{value:0}};
  const send=()=>{
    u.cakeLow.value.set(on.shins,high,on.knees,on.seat);u.cakeSide.value.set(on.front,on.back,on.left,on.right);u.cakeTop.value.set(on.arms,on.crown,on.dust,0);
    much.boot.value=Math.max(on.shins,on.dust);much.hand.value=Math.max(on.hands,on.dust*.8);much.head.value=Math.max(on.crown,on.dust*.8);much.gear.value=Math.max(on.dust,on.shins*.75);
  };
  send(); // a new Vector4 ends in 1, which would start everyone off snowy
  const gain=(k,to,rate,dt)=>{if(to>on[k])on[k]+=(to-on[k])*(1-Math.exp(-rate*dt));};
  return {
    on, u, much, get high(){return high;},
    /* `p` is the ride, `thick` how much of a full depth of powder you are in (0 on the trail), `fall` how hard it is snowing. */
    step(dt,p,thick=0,fall=0){
      if(!(dt>0))return;const v=p.v||0, firm=1-thick, ground=p.surface!=='air'&&!p.rail&&!(p.hop>.14&&p.hop<.6);
      // Shaking off: always a little, more in the wind of a fast run, and a good part of it at once in a landing or a hop.
      const wind=clamp(v/22), loose=.006+.03*wind*wind, stamp=p.foot&&v>.3?.05*firm:0;
      let left=Math.exp(-loose*dt), jolt=1;
      if(was==='air'&&p.surface!=='air')jolt=1-.45*clamp(p.impact||0);
      if(p.hop>.5&&hopped<=.5)jolt=.72;hopped=p.hop||0;was=p.surface;
      for(const k of NAMES)on[k]*=left*jolt;
      on.shins*=Math.exp(-(stamp+(ground&&!p.foot?.022*firm*clamp(v/6):0))*dt);on.hands*=Math.exp(-.02*dt);
      if(ground&&thick>.02){
        const go=clamp(v/1.2);
        if(p.foot){gain('shins',.8*thick,.4*go,dt);high+=(Math.max(high,.5+.1*thick)-high)*(1-Math.exp(-.8*go*dt));gain('knees',.5*thick,.25*go,dt);}
        else if(!p.tumble){ // riding, it comes over the boots and up to the thighs, and turns throw it in your lap
          const fast=clamp(v/9), turn=Math.abs(p.edge||0);
          gain('shins',.9*thick,.9*fast,dt);high+=(Math.max(high,.42+.34*fast*(.5+.5*turn))-high)*(1-Math.exp(-.7*dt));
          gain('front',.62*thick*fast*(.4+.6*turn),.16,dt);gain('hands',.5*thick*fast,.12,dt);gain('dust',.24*thick*fast,.05,dt);
        }
      }
      const most=mix(.28,.7,thick);
      if(p.tumble>0&&!(p.rise>.3)){
        const slide=clamp((p.slideV||v)/4)*clamp(v/1.5), down=p.fallSide>0?'left':'right', rate=1.6*slide+.25;
        gain(p.board?p.fallSide>0?'back':'front':down,.95*most,2.4*rate,dt);gain('seat',.8*most,1.4*rate,dt);gain('arms',.72*most,rate,dt);gain('hands',.9*most,2*rate,dt);gain('shins',.6*most,rate,dt);
        if(p.rolls){gain('front',.45*most,rate,dt);gain('back',.6*most,rate,dt);gain('crown',.6*most,rate,dt);}
        gain('dust',(.1+.16*p.hurt)*most,rate*.7,dt);high=Math.max(high,Math.min(1,high+dt*.6));
      }
      if(p.seat>.6)gain('seat',.8*most,1.3,dt);
      if(p.prone>.6){const go=.3+clamp(v/.5);gain('knees',.95*most,go,dt);gain('hands',.95*most,go,dt);gain('shins',.6*most,.5*go,dt);high=Math.max(high,Math.min(.55,high+dt*.3));gain('arms',.55*thick,.4*go,dt);}
      if(fall>0){gain('crown',.95*fall,.035*(1-.6*wind),dt);gain('front',.4*fall*wind,.05,dt);gain('dust',.2*fall,.02,dt);}
      if(on.shins<.03)high*=Math.exp(-dt);
      send();
    },
    /* Being snowed in (snowman.js): nowhere on you is there less than `k`. */
    cover(k){if(!(k>0))return;const to={crown:1,dust:.95,arms:.9,front:.7,back:.7,left:.5,right:.5,seat:.6,shins:.9,knees:.7,hands:1};for(const n of NAMES)on[n]=Math.max(on[n],to[n]*Math.min(1,k));high=Math.max(high,.8*Math.min(1,k));send();},
    clear(){for(const k of NAMES)on[k]=0;high=0;was='';send();},
    set(o){Object.assign(on,o);high=o.high??high;send();}
  };
}

export const NOISE=`float ch(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float cn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(ch(i),ch(i+vec3(1,0,0)),f.x),mix(ch(i+vec3(0,1,0)),ch(i+vec3(1,1,0)),f.x),f.y),mix(mix(ch(i+vec3(0,0,1)),ch(i+vec3(1,0,1)),f.x),mix(ch(i+vec3(0,1,1)),ch(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
// Which part of the clothes a point belongs to, from where it is on the resting body: hips at the origin, x to the left, z the way the chest faces.
const WORN=`vec3 q_=position/cakeTall,n_c=normalize(normal+1e-5);float arm_=smoothstep(.115,.15,abs(q_.x))*smoothstep(-.02,.05,q_.y),leg_c=(1.-arm_)*smoothstep(.02,-.05,q_.y),up_=1.+q_.y/cakeLeg;
vCake=leg_c*cakeLow.x*(1.-smoothstep(cakeLow.y-.16,cakeLow.y+.1,up_))+leg_c*cakeLow.z*exp(-pow((up_-.52)/.11,2.))*smoothstep(-.1,.6,n_c.z)
+(1.-arm_)*cakeLow.w*smoothstep(-.17,-.09,q_.y)*(1.-smoothstep(.0,.07,q_.y))*smoothstep(.05,.6,-n_c.z)
+(cakeSide.x*smoothstep(0.,.8,n_c.z)+cakeSide.y*smoothstep(0.,.8,-n_c.z)+cakeSide.z*smoothstep(-.1,.7,n_c.x)*step(0.,q_.x)+cakeSide.w*smoothstep(-.1,.7,-n_c.x)*step(q_.x,0.))*mix(1.,.55,leg_c)
+arm_*cakeTop.x*.8+cakeTop.y*smoothstep(.35,.85,n_c.y)*smoothstep(.16,.24,q_.y)+cakeTop.z*.7;vCake=vCake/(1.+.35*vCake*vCake);`;
/* Lets a material carry snow. `part` is 'cloth' for anything sewn to the body, or a piece of gear: 'boot', 'hand', 'head' or 'gear'. */
export function cake(m,caked,part,tall=1.75,leg=.5){
  const cloth=part==='cloth', before=m.onBeforeCompile, key=m.customProgramCacheKey, rough=!!m.isMeshStandardMaterial;
  m.onBeforeCompile=(s,gl)=>{before?.call(m,s,gl);
    Object.assign(s.uniforms,cloth?{...caked.u,cakeTall:{value:tall},cakeLeg:{value:leg}}:{cakeMuch:caked.much[part]});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying float vCake;varying vec3 vCakeAt;'+(cloth?'uniform vec4 cakeLow,cakeSide,cakeTop;uniform float cakeTall,cakeLeg;':'uniform float cakeMuch;'))
      .replace('#include <project_vertex>',`{ vCakeAt=position;${cloth?WORN:'vCake=cakeMuch*(.82+.3*normalize(normal+1e-5).y);'} }\n#include <project_vertex>`);
    s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>\nvarying float vCake;varying vec3 vCakeAt;float caked_,cakeUp;\n${NOISE}`)
      // It sits in clumps with bare cloth between them. The more there is, the more the clumps join up.
      .replace('#include <alphatest_fragment>',`#include <alphatest_fragment>
caked_=cakeUp=0.;if(vCake>.015){ float c_=cn(vCakeAt*13.)*.52+cn(vCakeAt*37.+3.)*.32+cn(vCakeAt*110.)*.16,t_=1.-min(vCake,1.)*.94;c_=smoothstep(.16,.84,c_);
  caked_=smoothstep(t_-.07,t_+.12,c_);cakeUp=smoothstep(t_-.08,t_+.45,c_);float thin_=smoothstep(t_-.34,t_,c_)*.3*min(1.,vCake*2.);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.1,1.1,1.12),max(caked_,thin_)); }`)
      .replace('#include <emissivemap_fragment>',`if(cakeUp>0.){ vec3 px=dFdx(-vViewPosition),py=dFdy(-vViewPosition),r1=cross(py,normal),r2=cross(normal,px);float det=dot(px,r1);
  vec2 dh=vec2(dFdx(cakeUp),dFdy(cakeUp))*.006;vec3 g_=sign(det)*(dh.x*r1+dh.y*r2);normal=normalize(abs(det)*normal-clamp(g_,-1.3*abs(det),1.3*abs(det)));${rough?'roughnessFactor=mix(roughnessFactor,.92,caked_);metalnessFactor*=1.-caked_;':''} }
#include <emissivemap_fragment>`);
  };
  const mine=m.onBeforeCompile;mine.toString=()=>String(before)+'cake'; // what was there before still shows
  m.customProgramCacheKey=()=>(key?key.call(m):'')+'cake'+(cloth?'cloth':'');return m;
}
