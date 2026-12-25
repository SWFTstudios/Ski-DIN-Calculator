/* The inside of your own goggles, over the first person view. Real photos taken through a lens show four things: the dark foam
   edge, far too close to focus on, heaviest at the top and with the nose at the bottom; one colour laid over everything, deeper toward
   the edge where you look through more lens; a faint second picture, because goggles have two panes; and at the sides, where your
   face doesn't block it, light from behind you on the inner pane. That last one is drawn from what is really behind you, so the
   snow, sky and trees you see in it are the ones you just passed. */
import * as T from './vendor/three-0.170.0.module.min.js';
import {SUN} from './mountain.js';
/* What a lens lets through, from its colour. Eyes get used to the dark, so it colours the hill far more than it dims it.
   The same colour twice is a deeper one, which is how the shader makes the edge. */
export function tintOf(hex,out=new T.Vector3()){
  const c=new T.Color(/^#[0-9a-f]{6}$/i.test(hex)?hex:'#ff7a1f'), most=Math.max(c.r,c.g,c.b,.02);
  return out.set(c.r,c.g,c.b).divideScalar(most).clampScalar(.02,1);
}
export const GLASS=`
      uniform sampler2D behind;
      uniform vec3 lens;
      uniform vec4 sun; // where it is in the picture, how far in front, how much of it reaches the lens
      uniform float open, seen; // 1 for shades, which have no foam; 1 when there is a picture of what is behind you
      float light(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      vec3 glass(vec3 c){
        vec2 p=v*2.-1.;
        float wide=clamp(aspect,.55,1.9), nx=p.x*wide/.3, nose=exp(-nx*nx); // pow() of a negative number is undefined, and black on some phones
        // How close to the rim: 1 is where the foam starts.
        vec2 q=abs(vec2(p.x,p.y+(p.y>0.?.045:0.)));
        if(p.y<0.)q.y/=1.-mix(.1,.05,open)*nose;
        float rim=pow(pow(q.x/1.06,4.)+pow(q.y/1.04,4.),.25);
        float edge=smoothstep(.45,1.05,rim), foam=smoothstep(.93,1.12,rim);
        if(open>.5)foam=smoothstep(.95,1.06,p.y+.03*(1.-p.x*p.x))+.7*smoothstep(.9,1.1,rim)*nose*step(p.y,0.);
        // Two panes: the bright parts of the hill come through again, a touch larger and to one side.
        vec3 again=texture2D(image,clamp(.5+(v-.5)*1.035+vec2(.006/aspect,-.009),0.,1.)).rgb;
        c=mix(c,again,.05);
        // The lens itself. Shades leave a gap under the lens, where plain daylight gets in.
        float cover=1.-open*smoothstep(.8,1.02,-p.y)*(1.-nose);
        c*=mix(vec3(1.),pow(lens,vec3(.1+.17*edge))*(1.-.16*edge),cover);
        // Behind you, seen the wrong way round as in any mirror. Your face hides the middle, and a flatter angle reflects more.
        float past=smoothstep(.5,1.02,length(p*vec2(1.,.62)))*(.35+.65*abs(p.x));
        vec3 back=texture2D(behind,vec2(.5-p.x*.5,.5+p.y*.46),2.2).rgb*seen;
        c+=back*mix(vec3(1.),lens,.45)*past*mix(.17,.22,open);
        // Sun on the lens: a haze around it, and two small soft copies on the far side of the middle.
        if(sun.w>0.){
          vec2 s=sun.xy, k=vec2(aspect,1.), n=vec2(.012/aspect,.012);
          float clear=1.;
          if(all(lessThan(abs(s-.5),vec2(.5)))){ // a tree or a ridge in front of it puts it out
            clear=0.;
            clear+=smoothstep(.72,.95,light(texture2D(image,s).rgb))*.4;
            clear+=smoothstep(.72,.95,light(texture2D(image,s+n*vec2(1.,0.)).rgb))*.15+smoothstep(.72,.95,light(texture2D(image,s-n*vec2(1.,0.)).rgb))*.15;
            clear+=smoothstep(.72,.95,light(texture2D(image,s+n*vec2(0.,1.)).rgb))*.15+smoothstep(.72,.95,light(texture2D(image,s-n*vec2(0.,1.)).rgb))*.15;
          }
          float far=length((v-s)*k), a=length((v-(1.-s))*k), b=length((v-mix(s,vec2(.5),1.45))*k);
          vec3 warm=mix(vec3(1.,.93,.8),lens,.35);
          c+=sun.w*clear*(warm*(.2*exp(-far*far*9.)+.07*exp(-far*1.8))+lens*(.055*(1.-smoothstep(.07,.1,a))+.075*(1.-smoothstep(.028,.045,b))));
        }
        // The inner rim catches the light of whatever is next to it, then the foam closes it off.
        float lip=smoothstep(.9,.975,rim)*(1.-smoothstep(.985,1.05,rim))*(1.-open);
        c+=lens*light(again)*lip*.1;
        return mix(c,vec3(.0035,.004,.005)+lens*.004,clamp(foam,0.,1.)*.96);
      }`;
export function makeGoggles(gl){
  const W=240, H=135, cam=new T.PerspectiveCamera(88,W/H,.2,900), turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI), s=new T.Vector3(), way=new T.Vector3();
  const uniforms={behind:{value:null},lens:{value:new T.Vector3(1,1,1)},sun:{value:new T.Vector4()},open:{value:0},seen:{value:0}};
  let target, turnOf=0;
  return {uniforms,
    /* `o` is what the rider wears, `me` the rider, who is left out of the picture behind. Every how many pictures that one is
       drawn again: it is faint and out of focus, so every other one is plenty. 0 leaves it out, for phones that struggle. */
    set(scene,view,o,me,every=2,now=false){
      tintOf(o.lens,uniforms.lens.value);uniforms.open.value=o.eyes==='shades'?1:0;
      way.set(0,0,-1).applyQuaternion(view.quaternion);
      s.copy(SUN).multiplyScalar(400).add(view.position).project(view);
      const ahead=way.dot(SUN);
      uniforms.sun.value.set(s.x*.5+.5,s.y*.5+.5,ahead,scene.userData?.night?0:T.MathUtils.smoothstep(ahead,.3,.75)); // no sun at night
      uniforms.seen.value=every?1:0;
      if(!every||!(now||turnOf++%every===0))return;
      target||=new T.WebGLRenderTarget(W,H,{colorSpace:T.SRGBColorSpace,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
      cam.position.copy(view.position);cam.quaternion.copy(view.quaternion).multiply(turn);
      const shadows=gl.shadowMap.autoUpdate, shown=me.root.visible, was=gl.getRenderTarget();
      gl.shadowMap.autoUpdate=false;me.root.visible=false;
      gl.setRenderTarget(target);gl.render(scene,cam);gl.setRenderTarget(was);
      gl.shadowMap.autoUpdate=shadows;me.root.visible=shown;
      uniforms.behind.value=target.texture;
    }};
}
