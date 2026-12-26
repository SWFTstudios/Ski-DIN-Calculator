/* The inside of your own goggles, over the first person view. Real photos taken through a lens show four things: the dark foam
   edge, far too close to focus on, heaviest at the top and with the nose at the bottom; one colour laid over everything, deeper toward
   the edge where you look through more lens; a faint second picture, because goggles have two panes; and at the sides, where your
   face doesn't block it, light from behind you on the inner pane. That last one is drawn from what is really behind you, so the
   snow, sky and trees you see in it are the ones you just passed. */
import * as T from './vendor/three-0.170.0.module.min.js';
import {SUN} from './mountain.js';
/* What a lens lets through, from its colour. Every coloured lens tints the hill about as strongly, so blue glass looks as blue as orange
   looks orange. Eyes get used to the dark, so only smoked glass dims it. The same colour twice is a deeper one, which is how the shader makes the edge. */
export function tintOf(hex,out=new T.Vector3()){
  const c=new T.Color(/^#[0-9a-f]{6}$/i.test(hex)?hex:'#ff7a1f'), most=Math.max(c.r,c.g,c.b,.002), least=Math.max(Math.min(c.r,c.g,c.b)/most,.004), bright=Math.max(...c.clone().convertLinearToSRGB().toArray());
  const full=Math.min(1,(1-least**.42)*1.6), low=Math.log(1-.32*full)*10, was=Math.log(least); // how much colour is in the glass, and so what the weakest channel should let through
  const deep=was<-.001?low/was:1, smoke=(1-.24*T.MathUtils.clamp((.62-bright)/.45,0,1))**10;
  return out.set(...[c.r,c.g,c.b].map(x=>Math.max(.016,Math.max(x/most,.004)**deep*smoke)));
}
export const GLASS=`
      uniform sampler2D behind;
      uniform vec3 lens;
      uniform vec4 sun; // where it is in the picture, how far in front, how much of it reaches the lens
      uniform float open, seen; // 1 for shades, which have no foam; 1 when there is a picture of what is behind you
      uniform vec4 water; // drops, breath fog, which drops, streaks left by the glove
      uniform vec4 steam; // your last breath out: how old, how thick, which one, how fast you are going
      uniform vec4 wiped; // how far the glove has come across, which side it came from, how many sizes of drops, snow stuck on
      float light(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
      vec3 three(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f*=f*(3.-2.*f);return mix(mix(three(i).x,three(i+vec2(1.,0.)).x,f.x),mix(three(i+vec2(0.,1.)).x,three(i+vec2(1.,1.)).x,f.x),f.y);}
      /* One size of drops: a grid with at most one in each square. Each has its own turn to appear as the lens gets wetter, and grows from there. */
      vec3 beads(vec3 c,vec2 at,float size,float much){
        vec2 g=at*size, id=floor(g);
        vec3 h=three(id+water.z*17.);
        float r=.28*smoothstep(0.,.3,much-h.x)*(.4+.6*h.y*h.y);
        if(r<.03)return c;
        vec2 d=fract(g)-.5-(h.yz-.5)*.36;
        d+=.13*r*sin(d.yx/r*1.7+h.xy*6.);d.y*=mix(1.,.82,h.z); // never quite round
        float far=length(d)/r;
        if(far>1.)return c;
        // Water bends the hill into a tiny upside down picture, dark at the rim with a glint on one side. The eye can't focus this close, so it is soft.
        vec3 in_=texture2D(image,clamp(v-d/r*vec2(.2/aspect,.26)*(.5+far*far),0.,1.)).rgb;
        in_*=mix(1.06,.52,smoothstep(.3,1.,far));
        in_+=light(in_)*.35*smoothstep(.45,0.,length(d/r-vec2(-.35,.4)));
        return mix(c,in_,.92*(1.-smoothstep(.72,1.,far)));
      }
      /* Snow that has stuck: ragged clumps of crystals, lit by the hill behind them, that shrink as they melt. The same grid as the drops. */
      vec3 clumps(vec3 c,vec2 at,float size,float much){
        vec2 g=at*size, id=floor(g);
        vec3 h=three(id+water.z*29.+5.);
        float r=.4*smoothstep(0.,.35,much-h.x)*(.35+.65*h.y*h.z);
        if(r<.03)return c;
        vec2 d=fract(g)-.5-(h.yz-.5)*.24;
        float far=length(d)/r+(noise(g*9.+h.xy*40.)-.5)*.9+(noise(g*23.)-.5)*.45;
        float on=1.-smoothstep(.55,.95,far);
        if(on<=0.)return c;
        float bright=light(texture2D(image,clamp(v+d*.5,0.,1.)).rgb)*.35+light(texture2D(image,vec2(.5,.35)).rgb)*.65;
        float lit=.8+.3*smoothstep(-r,r,d.y)+.22*(noise(g*31.+7.)-.5); // from above, with a grainy face and a blue shaded foot
        return mix(c,bright*lit*mix(vec3(.74,.85,1.),vec3(1.05,1.06,1.08),smoothstep(-.8*r,.5*r,d.y)),on*.94);
      }
      /* A breath out: a soft cloud from under the goggles that rolls up in front of them, spreads and thins. Speed pulls it apart sooner. */
      vec3 breathed(vec3 c,vec2 p){
        float age=steam.x, rise=1.-(1.-age)*(1.-age), wide=.35+.95*rise;
        vec2 q=vec2(p.x*min(aspect,1.5),p.y+1.1-1.65*rise)/vec2(wide,.4+.65*rise);
        float body=1.-smoothstep(.25,1.,length(q));
        if(body<=0.)return c;
        vec2 g=vec2(p.x*min(aspect,1.5),p.y)*(2.6-rise)+vec2(steam.z*7.3,steam.z*3.1-rise*2.4);
        g+=(noise(g*.8+age*1.5)-.5)*1.4;
        float wisps=noise(g)*.55+noise(g*2.3+4.)*.3+noise(g*5.1-age*2.)*.15;
        float thick=steam.y*smoothstep(0.,.12,age)*(1.-age)*body*(.3+.7*smoothstep(.36-.2*body,.76,wisps))*(1.-.35*steam.w);
        vec2 w=vec2(.02/aspect,.02);
        float bright=light(texture2D(image,clamp(v+w,0.,1.)).rgb+texture2D(image,clamp(v-w,0.,1.)).rgb)*.1+max(light(texture2D(image,vec2(.4,.2)).rgb),light(texture2D(image,vec2(.62,.3)).rgb))*.8; // as white as the snow in front of you
        return mix(c,bright*mix(vec3(.86,.93,1.02),vec3(1.12,1.14,1.18),smoothstep(.35,.7,wisps)),min(.8,thick*3.));
      }
      vec3 wetted(vec3 c,vec2 p){
        if(steam.y>.01&&steam.x<1.)c=breathed(c,p);
        vec2 at=vec2(v.x*aspect,v.y);
        float clean=smoothstep(-.12,.12,(p.x-wiped.x)*wiped.y+.07*sin(p.y*5.)), left=1.-clean;
        if(water.w>.01){ // the glove drags a thin film along with it, gone in a second
          float line=noise(vec2(p.x*1.3+water.z,p.y*17.+sin(p.x*2.)*1.5)), on=water.w*(abs(wiped.x)>1.5?1.:smoothstep(.75,1.3,(p.x-wiped.x)*wiped.y))*smoothstep(.35,.8,line);
          if(on>.01){
            vec2 w=vec2(.022,.003)*(.6+.8*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))));
            c=mix(c,(texture2D(image,clamp(v+w,0.,1.)).rgb+texture2D(image,clamp(v-w,0.,1.)).rgb+texture2D(image,clamp(v+w*2.2,0.,1.)).rgb+texture2D(image,clamp(v-w*2.2,0.,1.)).rgb)*.255,on*.75);
          }
        }
        if(water.y>.01){
          float edge=noise(vec2(p.x*2.3,p.y*2.+water.z))*.22, low=smoothstep(-.1,1.,-p.y+edge-.16*abs(p.x));
          float mist=water.y*low*(.2+.8*left);
          if(mist>.004){
            vec2 w=vec2(.03/aspect,.03);
            vec3 soft=(texture2D(image,clamp(v+w,0.,1.)).rgb+texture2D(image,clamp(v-w,0.,1.)).rgb+texture2D(image,clamp(v+w*vec2(1.,-1.),0.,1.)).rgb+texture2D(image,clamp(v-w*vec2(1.,-1.),0.,1.)).rgb)*.25;
            c=mix(c,mix(soft,light(soft)*vec3(.76,.84,.92)+.03,.85),min(.8,mist*2.));
          }
        }
        if(water.x>.005){
          float much=water.x*left;
          if(wiped.z>1.5)c=beads(c,at+3.7,17.,much*1.1);
          c=beads(c,at,6.5,much*.85);
        }
        if(wiped.w>.005){
          float stuck=wiped.w*left;
          if(wiped.z>1.5)c=clumps(c,at+1.9,21.,stuck*.8);
          c=clumps(c,at+.6,9.,stuck*.6);
        }
        return c;
      }
      vec3 glass(vec3 c){
        vec2 p=v*2.-1.;
        if(wiped.z>.5)c=wetted(c,p);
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
  const uniforms={behind:{value:null},lens:{value:new T.Vector3(1,1,1)},sun:{value:new T.Vector4()},open:{value:0},seen:{value:0},water:{value:new T.Vector4()},steam:{value:new T.Vector4(1,0,0,0)},wiped:{value:new T.Vector4()}};
  let target, turnOf=0;
  return {uniforms,
    /* `o` is what the rider wears, `me` the rider, who is left out of the picture behind. Every how many pictures that one is
       drawn again: it is faint and out of focus, so every other one is plenty. 0 leaves it out, for phones that struggle. */
    /* `wet` is what is on the lens, from wet.js. Slow devices get one size of drops, and the slowest none. */
    set(scene,view,o,me,every=2,now=false,wet=null){
      tintOf(o.lens,uniforms.lens.value);uniforms.open.value=o.eyes==='shades'?1:0;
      uniforms.wiped.value.z=wet&&every?every>2?1:2:0;
      if(wet){uniforms.water.value.set(wet.wet,wet.fog*(uniforms.open.value?.4:1),wet.seed,wet.smear);uniforms.wiped.value.x=wet.front;uniforms.wiped.value.w=wet.snow||0;uniforms.wiped.value.y=wet.hand?1:-1;const b=wet.breath;uniforms.steam.value.set(b?b.age:1,b?b.power:0,b?b.seed:0,b?b.rush:0);} // shades let the breath out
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
