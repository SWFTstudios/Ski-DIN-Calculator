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
        vec3 in_=picture(clamp(v-d/r*vec2(.2/aspect,.26)*(.5+far*far),0.,1.)).rgb;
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
        float bright=light(picture(clamp(v+d*.5,0.,1.)).rgb)*.35+light(picture(vec2(.5,.35)).rgb)*.65;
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
        float bright=light(picture(clamp(v+w,0.,1.)).rgb+picture(clamp(v-w,0.,1.)).rgb)*.1+max(light(picture(vec2(.4,.2)).rgb),light(picture(vec2(.62,.3)).rgb))*.8; // as white as the snow in front of you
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
            c=mix(c,(picture(clamp(v+w,0.,1.)).rgb+picture(clamp(v-w,0.,1.)).rgb+picture(clamp(v+w*2.2,0.,1.)).rgb+picture(clamp(v-w*2.2,0.,1.)).rgb)*.255,on*.75);
          }
        }
        if(water.y>.01){
          float edge=noise(vec2(p.x*2.3,p.y*2.+water.z))*.22, low=smoothstep(-.1,1.,-p.y+edge-.16*abs(p.x));
          float mist=water.y*low*(.2+.8*left);
          if(mist>.004){
            vec2 w=vec2(.03/aspect,.03);
            vec3 soft=(picture(clamp(v+w,0.,1.)).rgb+picture(clamp(v-w,0.,1.)).rgb+picture(clamp(v+w*vec2(1.,-1.),0.,1.)).rgb+picture(clamp(v-w*vec2(1.,-1.),0.,1.)).rgb)*.25;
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
      vec3 dazzled(vec3 c){
        // Sun on the lens: a haze around it, and two small soft copies on the far side of the middle.
        if(sun.w>0.){
          vec2 s=sun.xy, k=vec2(aspect,1.), n=vec2(.012/aspect,.012);
          float clear=1.;
          if(all(lessThan(abs(s-.5),vec2(.5)))){ // a tree or a ridge in front of it puts it out
            clear=0.;
            clear+=smoothstep(.72,.95,light(picture(s).rgb))*.4;
            clear+=smoothstep(.72,.95,light(picture(s+n*vec2(1.,0.)).rgb))*.15+smoothstep(.72,.95,light(picture(s-n*vec2(1.,0.)).rgb))*.15;
            clear+=smoothstep(.72,.95,light(picture(s+n*vec2(0.,1.)).rgb))*.15+smoothstep(.72,.95,light(picture(s-n*vec2(0.,1.)).rgb))*.15;
          }
          float far=length((v-s)*k), a=length((v-(1.-s))*k), b=length((v-mix(s,vec2(.5),1.45))*k);
          vec3 warm=mix(vec3(1.,.93,.8),lens,.35);
          c+=sun.w*clear*(warm*(.2*exp(-far*far*9.)+.07*exp(-far*1.8))+lens*(.055*(1.-smoothstep(.07,.1,a))+.075*(1.-smoothstep(.028,.045,b))));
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
        #ifdef SIGHT
        q/=1.+.13*bends.z*smoothstep(0.,.7,-p.y); // goggles hide almost nothing low down, where your own body is
        #endif
        float rim=pow(pow(q.x/1.06,4.)+pow(q.y/1.04,4.),.25);
        float edge=smoothstep(.45,1.05,rim), foam=smoothstep(.93,1.12,rim);
        if(open>.5)foam=smoothstep(.95,1.06,p.y+.03*(1.-p.x*p.x))+.7*smoothstep(.9,1.1,rim)*nose*step(p.y,0.);
        // Two panes: the bright parts of the hill come through again, a touch larger and to one side.
        vec3 again=picture(clamp(.5+(v-.5)*1.035+vec2(.006/aspect,-.009),0.,1.)).rgb;
        c=mix(c,again,.05);
        // The lens itself. Shades leave a gap under the lens, where plain daylight gets in.
        float cover=1.-open*smoothstep(.8,1.02,-p.y)*(1.-nose);
        c*=mix(vec3(1.),pow(lens,vec3(.1+.17*edge))*(1.-.16*edge),cover);
        // Behind you, seen the wrong way round as in any mirror. Your face hides the middle, and a flatter angle reflects more.
        float past=smoothstep(.5,1.02,length(p*vec2(1.,.62)))*(.35+.65*abs(p.x));
        vec3 back=texture2D(behind,vec2(.5-p.x*.5,.5+p.y*.46),2.2).rgb*seen;
        c+=back*mix(vec3(1.),lens,.45)*past*mix(.17,.22,open);
        c=dazzled(c);
        // The inner rim catches the light of whatever is next to it, then the foam closes it off.
        float lip=smoothstep(.9,.975,rim)*(1.-smoothstep(.985,1.05,rim))*(1.-open);
        c+=lens*light(again)*lip*.1;
        return mix(c,vec3(.0035,.004,.005)+lens*.004,clamp(foam,0.,1.)*.96);
      }`;
/* Looking out through glasses, a mask or from under a hat (headgear.js says which). It is all far too close to focus on, so every edge is soft,
   and it is lit by the hill, so at night it goes dark. Your two eyes see round the inner halves of the rims, so those are only a ghost, and the
   middle of the picture, where you are going, always stays clear. On a narrow phone the lenses keep their shape and you see over and under them. */
export const FRAMES=`
      #ifdef FRAMES
      uniform float kindOf; // -1 bare eyes, 0 goggles or a shield, then the numbers in headgear.js
      uniform vec3 rimTone, hatTone;
      uniform vec4 cut; // how far down the hat comes, how fuzzy its edge is, a bar in front of the chin, how far in at the sides
      float daylight(){
        float a=light(picture(vec2(.5,.35)).rgb)*.5+light(picture(vec2(.2,.5)).rgb)*.25+light(picture(vec2(.8,.5)).rgb)*.25;
        return .012+.62*clamp(mix(a,light(texture2D(behind,vec2(.5),8.).rgb),.75*seen),0.,1.1);
      }
      vec3 framed(vec3 c,vec2 p,float day){
        float wide=clamp(aspect,.4,1.9), H=min(.92,.98*wide), s=p.x<0.?-1.:1.;
        vec2 e=vec2((abs(p.x)-.47)/.485,(p.y+.02)/H);
        float far=length(e), thick=.055, solid=1., inner=smoothstep(.06,.5,abs(p.x)); // the inner halves are a ghost
        vec3 rim=rimTone, tint=pow(lens,vec3(.13));
        if(kindOf<1.5)far=length(e);
        else if(kindOf<2.5)far=pow(pow(abs(e.x),4.)+pow(abs(e.y),4.),.25);
        else if(kindOf<3.5){thick=.15;tint=vec3(1.);}
        else if(kindOf<4.5){float a=atan(e.y,e.x*s)-1.5708;far/=mix(1.22,.84,abs(fract(a/1.25664+.5)-.5)*-2.+1.);thick=.075;}
        else if(kindOf<5.5){float x=abs(e.x),y=e.y*1.12+.12-.55*sqrt(x+.001);far=sqrt(x*x+y*y);thick=.075;}
        else if(kindOf<6.5){far=pow(pow(abs(e.x),4.)+pow(abs(e.y),4.),.25);thick=.09;tint=vec3(1.);}
        else if(kindOf<7.5){vec2 q=(floor(e*vec2(9.,7.))+.5)/vec2(9.,7.);far=max(max(abs(q.x),abs(q.y)),(abs(q.x)+abs(q.y))*.66);thick=.12;}
        else {far=max(abs(e.x)*1.02,abs(e.y)*1.12);thick=.16;rim=vec3(.78,.77,.72);
          // Red for one eye and cyan for the other, so everything has two edges.
          vec2 off=vec2(.0045,0.);vec3 two=vec3(picture(clamp(v+off,0.,1.)).r,picture(clamp(v-off,0.,1.)).gb);
          c=mix(c,two,step(far,1.)*.9);tint=mix(vec3(1.05,.72,.7),vec3(.7,1.02,1.05),smoothstep(-.7,.7,p.x));}
        float deep=smoothstep(.55,1.,length(e)), in_=1.-smoothstep(.97,1.03,far), both=max(in_,(1.-smoothstep(.12,.42,abs(p.x)))*(1.-smoothstep(.5,.85,abs(p.y)/H))); // the two halves of the picture meet in the middle without a gap
        // Through the lens: its colour, deeper toward the edge, and a touch of what is behind you.
        if(dot(tint,vec3(1.))<2.995){
          vec3 t=c*mix(tint,tint*tint,deep*inner);
          t+=texture2D(behind,vec2(.5-p.x*.5,.5+p.y*.46),2.5).rgb*seen*.13*deep*abs(p.x);
          c=mix(c,dazzled(t),both);
        }
        float soft=kindOf>6.5&&kindOf<7.5?.02:.045;
        if(kindOf>2.5)day*=1.4; // loud plastic
        float ring=smoothstep(1.-soft,1.+soft*.6,far)*(1.-smoothstep(1.+thick,1.+thick+soft*1.6,far));
        // A round tube shows a lit top and a shaded side.
        float round_=clamp((far-1.)/thick,0.,1.), lit=mix(.5,1.12,sin(round_*3.1416))*(.8+.28*e.y);
        if(kindOf>5.5&&kindOf<6.5){ // slats, with the gap you look through left open in the middle
          float bar=p.y/H*4.5+.5, at=abs(fract(bar)-.5);
          float slat=smoothstep(.36,.46,at)*in_*smoothstep(.1,.3,abs(p.y/H))*.72;
          c=mix(c,rim*day*(1.+.25*sin(bar*6.2832)),slat*mix(.45,1.,inner));
        }
        if(kindOf>6.5&&kindOf<7.5){vec2 q=floor((e*vec2(1.,1.)+vec2(.62,-.38))*7.);if(abs(q.x)<1.5&&abs(q.y)<.5||abs(q.x-1.)<.5&&abs(q.y-1.)<.5)c=mix(c,vec3(day*1.5),.22*in_);} // the glint
        c=mix(c,rim*day*lit,clamp(ring,0.,1.)*mix(.16,.97,inner));
        // The arms, going back past your temples.
        float arm=(1.-smoothstep(.03,.075,abs(p.y-.2*H)))*smoothstep(.955,.99,abs(p.x))*solid;
        c=mix(c,rim*day*.7,arm);
        if(kindOf>2.5&&kindOf<3.5){ // the letters either side of the two you look through
          float b=smoothstep(.955,1.,abs(p.x)+.035*sin((p.y/H)*4.7+s))*(1.-smoothstep(H*.95,H*1.1,abs(p.y)));
          c=mix(c,hatTone*day,b*.9);
        }
        return c;
      }
      vec3 masked(vec3 c,vec2 p,float day){
        float wide=clamp(aspect,.4,1.9), hole, glow=.3;vec2 q=vec2(p.x*wide,p.y);vec3 wall=rimTone, edge=wall;
        float x=abs(p.x), grain=noise(q*vec2(26.,30.))*.5+noise(q*70.)*.5;
        if(kindOf<20.5){ // paper: two holes torn in it, creases, and daylight coming through
          float rag=(noise(q*7.)-.5)*.16+(noise(q*22.)-.5)*.06;
          hole=length(vec2((x-.4)/.53,(p.y+.02)/.83))+rag;
          float crease=abs(noise(q*2.3+3.)-.5)*2.;glow=.42+.4*smoothstep(0.,.12,crease)*.5+.12*grain;edge=wall*1.9;
        }else if(kindOf<21.5){ // a slot cut in a cardboard box
          hole=max(x/.9,abs(p.y+.02)/.72);hole=max(hole,(x/.9+abs(p.y)/.72)*.6);
          glow=.2+.1*grain;edge=wall*(1.1+.9*step(.5,fract((x>abs(p.y)*1.25?p.y:p.x*wide)*22.)));
        }else if(kindOf<22.5){ // two triangles in a pumpkin
          float y=p.y+.02;hole=max(abs(x-.42)/(.14+.5*max(.86-y,0.)),max(y/.86,-y/.78));
          glow=.24+.1*sin(p.x*22.)+.1*grain;edge=vec3(1.,.72,.25);
        }else if(kindOf<23.5){ // packed snow round two holes
          hole=length(vec2((x-.4)/.53,(p.y+.02)/.85))+(noise(q*9.)-.5)*.07;
          glow=.95+.3*grain+.25*step(.985,three(floor(q*160.)).x);wall*=mix(vec3(.7,.84,1.05),vec3(1.),smoothstep(-.8,.8,p.y));edge=vec3(.9,.96,1.05);
        }else{ // the big window of a space helmet, gold on the outside and clear from in here
          hole=pow(pow(x/.96,5.)+pow(abs(p.y+.01)/.9,5.),.2);
          vec3 back=texture2D(behind,vec2(.5-p.x*.5,.5+p.y*.46),2.).rgb*seen;
          float past=smoothstep(.35,1.,hole);c=c*mix(vec3(1.),vec3(1.,.9,.68),.35+.4*past)+back*vec3(1.,.86,.6)*past*.2;c=dazzled(c);
          c+=vec3(1.,.95,.85)*day*.1*smoothstep(.02,0.,abs(length(q-vec2(-.5*wide,-1.1))-1.85))*smoothstep(0.,.5,p.y); // a long glint over the top
          glow=.5+.2*p.y;edge=vec3(.05);
        }
        float near=smoothstep(.94,1.03,hole), lip=smoothstep(.95,1.02,hole)*(1.-smoothstep(1.04,1.13,hole));
        vec3 in_=wall*day*glow*mix(1.,.45,smoothstep(1.,1.7,hole));
        in_=mix(in_,edge*day*.55,lip*.8);
        c*=1.-.35*smoothstep(.75,1.,hole); // the edge shades what is right beside it
        return mix(c,in_,near);
      }
      vec3 topped(vec3 c,vec2 p,float day){
        if(cut.x>0.){
          float wide=clamp(aspect,.5,1.9), hair=step(.095,cut.y)*cut.y*((noise(vec2(p.x*wide*38.,p.y*5.))-.5)*.9+(noise(vec2(p.x*wide*9.,2.))-.5)*.5);
          float y=p.y+cut.w*p.x*p.x+hair, from=1.-cut.x, on=smoothstep(from-cut.y*.6,from+cut.y*.7,y);
          vec3 under=hatTone*day*mix(.42,.16,smoothstep(from,from+.2,y))*(.9+.2*noise(vec2(p.x*wide*60.,p.y*60.)));
          c*=1.-.25*smoothstep(from-.22,from,y);
          c=mix(c,under,on*.985);
        }
        if(cut.z>.5){ // the bar in front of your chin, and the cheeks of the helmet
          float bar=smoothstep(-.83,-.9,p.y-.1*p.x*p.x+.02*sin(p.x*3.)), cheek=smoothstep(.93,1.,abs(p.x)-.05*p.y);
          c=mix(c,hatTone*day*(.35+.3*smoothstep(-.84,-.9,p.y-.1*p.x*p.x)),bar*.98);c=mix(c,vec3(.02)*day,cheek*.95);
        }
        else if(cut.z>.1){ // the lower edge of a shield, curving up at the sides
          float y=p.y+.8-.16*p.x*p.x, line=smoothstep(.05,.02,abs(y));c=mix(c,rimTone*day*(1.+6.*y),line*.9);
        }
        return c;
      }
      vec3 through(vec3 c){
        vec2 p=v*2.-1.;float day=daylight();
        if(kindOf>19.)c=masked(c,p,day);
        else if(kindOf>.5){if(wiped.z>.5)c=wetted(c,p);c=framed(c,p,day);}
        else if(kindOf>-.5)c=glass(c);
        return topped(c,p,day);
      }
      #endif`;
export function makeGoggles(gl){
  const W=240, H=135, cam=new T.PerspectiveCamera(88,W/H,.2,900), turn=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),Math.PI), s=new T.Vector3(), way=new T.Vector3();
  const uniforms={behind:{value:null},lens:{value:new T.Vector3(1,1,1)},sun:{value:new T.Vector4()},open:{value:0},seen:{value:0},water:{value:new T.Vector4()},steam:{value:new T.Vector4(1,0,0,0)},wiped:{value:new T.Vector4()},kindOf:{value:0},rimTone:{value:new T.Color()},hatTone:{value:new T.Color()},cut:{value:new T.Vector4()}};
  let target, turnOf=0;
  return {uniforms,
    /* `o` is what the rider wears, `me` the rider, who is left out of the picture behind. Every how many pictures that one is
       drawn again: it is faint and out of focus, so every other one is plenty. 0 leaves it out, for phones that struggle. */
    /* `wet` is what is on the lens, from wet.js. Slow devices get one size of drops, and the slowest none. */
    /* `see` is what it looks like from inside, from seenThrough in headgear.js. Left out, it is plain goggles or shades. */
    set(scene,view,o,me,every=2,now=false,wet=null,see=null){
      tintOf(o.lens,uniforms.lens.value);uniforms.open.value=o.eyes==='shades'||o.eyes==='visor'?1:0;
      if(see){uniforms.kindOf.value=see.kind;uniforms.rimTone.value.set(see.rim||'#17181a');uniforms.hatTone.value.set(see.top||'#17181a');uniforms.cut.value.set(see.peak||0,see.fuzz||.05,see.chin||0,see.sides||0);}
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
