/* What the editor does to the finished picture: whole looks (a VHS tape, a skate fisheye, night vision) and hits, the short effects
   you drop on one moment. It takes the drawn frame and the words on it and gives back one picture, so any camera can have any look, and
   the preview is the same as the saved video. Everything depends only on the time in the video, never on what was drawn before. */
const LOOKS={
  LIST:[['none','Clean'],['vhs','VHS'],['fisheye','Fisheye'],['super8','Super 8'],['night','Night vision'],['pixel','8-bit'],['sun','Bluebird'],['shade','In the shade'],['storm','Storm day'],['city','City'],['flood','Floodlit'],['red','Red light'],['deep','Deep blue'],['sodium','Street lamps'],['sunset','Last light'],['pop','Crisp'],['cine','Blockbuster'],['faded','Faded'],['lap','Park lap']],
  // `secs` is how long it lasts on screen.
  HITS:{jolt:{name:'Jolt',secs:.5},punch:{name:'Zoom punch',secs:.7},flash:{name:'Flash',secs:.4},glitch:{name:'Glitch',secs:.55},whip:{name:'Whip',secs:.4},rumble:{name:'Rumble',secs:1.1},snow:{name:'Snow on the lens',secs:1}},
  // The look at a moment: a clip can have one of its own, for one red shot in a grey film.
  of:(e,c)=>c?.fx&&LOOKS.has(c)?c.fx:LOOKS.has(e)?e.fx:'none',
  has:e=>LOOKS.LIST.some(([k])=>k===e.fx&&k!=='none'),
  tidy(e){
    if(!LOOKS.has(e))delete e.fx;
    for(const c of e.clips)if('fx' in c&&!LOOKS.has(c))delete c.fx;
    for(const c of e.clips)if(c.hits){c.hits=c.hits.filter(h=>LOOKS.HITS[h.kind]&&Number.isFinite(h.t)).sort((a,b)=>a.t-b.t);if(!c.hits.length)delete c.hits;}
    return e;
  },
  // Colour you set by hand, on top of any look. Each from -1 to 1.
  TUNE:{light:'Light',contrast:'Contrast',warm:'Warmth',color:'Color'},
  tuned:e=>!!e.tune&&Object.keys(LOOKS.TUNE).some(k=>Math.abs(e.tune[k]||0)>.004),
  // Words stay crisp and still over these. In the looks that are a whole camera, they are part of its picture.
  above:(look,p)=>look==='pop'||look==='cine'||look==='faded'||!!p?.cut,
  /* How the hits push the picture around, given [kind, seconds since it started]. procut.js adds the cuts between shots as
     ['cut:whip', -1 … 0 before the cut and 0 … 1 after it], and the beat as ['beat', 0 … 1, how much]. */
  push(list){
    const o={x:0,y:0,zoom:1,roll:0,flash:0,tear:0,whip:0,snow:0,rush:0,dark:0,burn:0}, more={x:0,zoom:1,roll:0};
    for(const [kind,a,k=1] of list){
      if(kind==='beat'){more.zoom*=1+.035*k*Math.exp(-a*5.5)*(1-a);continue;}
      if(kind.startsWith('cut:')){
        if(!(a>=-1&&a<1))continue;const after=a>=0, s=after?(1-a)**2.4:(1+a)**2, way=after?-1:1;o.cut=true;
        if(kind==='cut:whip'){o.whip=Math.max(o.whip,s);more.x+=way*.42*s;}
        else if(kind==='cut:zoom'){o.rush=Math.max(o.rush,s);more.zoom*=after?1+.35*s:1+.8*s;}
        else if(kind==='cut:spin'){o.rush=Math.max(o.rush,s*.6);more.roll+=way*.95*s;more.zoom*=1+.55*s;}
        else if(kind==='cut:flash')o.flash=Math.max(o.flash,after?s:s*.55);
        else if(kind==='cut:dark')o.dark=Math.max(o.dark,after?(1-a):(1+a));
        else if(kind==='cut:burn')o.burn=Math.max(o.burn,after?1-a*a:(1+a)**1.5);
        continue;
      }
      const h=LOOKS.HITS[kind];if(!h||a<0||a>=h.secs)continue;const u=a/h.secs, end=(1-u)**2, out=1-u*u;
      if(kind==='jolt'){const k=Math.exp(-5*u)*out;o.x+=.055*k*Math.sin(a*41+.6);o.y+=.07*k*Math.cos(a*34);o.roll+=.05*k*Math.sin(a*27+1);}
      else if(kind==='rumble'){o.x+=.014*end*Math.sin(a*83);o.y+=.022*end*Math.sin(a*97+1);o.roll+=.008*end*Math.sin(a*61);}
      else if(kind==='punch')o.zoom*=1+.38*(u<.18?u/.18:((1-u)/.82)**1.6);
      else if(kind==='flash')o.flash=Math.max(o.flash,end);
      else if(kind==='glitch')o.tear=Math.max(o.tear,Math.min(1,(1-u)*2.2));
      else if(kind==='snow'){o.snow=Math.max(o.snow,u<.1?u/.1:(1-u)/.9);o.age=a;o.y+=.02*Math.exp(-u*9)*Math.sin(a*50);}
      else if(kind==='whip'){o.whip=Math.max(o.whip,Math.sin(Math.PI*u));o.x+=.12*Math.sin(2*Math.PI*u);}
    }
    // Come in just far enough that a shove never shows the edge of the picture.
    o.zoom*=1+2.1*Math.max(Math.abs(o.x)*(1-o.whip*.6),Math.abs(o.y))+Math.abs(o.roll)*1.8;
    o.x+=more.x;o.zoom*=more.zoom;o.roll+=more.roll; // past the edge the picture is mirrored, and far too blurred to tell
    o.on=Math.abs(o.x)+Math.abs(o.y)+Math.abs(o.roll)+o.flash+o.tear+o.whip+o.snow+o.rush+o.dark+o.burn>1e-4||o.zoom>1.0001;
    return o;
  },
  /* What the camera itself writes on the picture. */
  words(g,w,h,look,t,when=new Date()){
    if(look!=='vhs'&&look!=='night')return;
    const u=Math.min(w,h)/100, two=n=>String(Math.floor(n)).padStart(2,'0');
    g.save();g.shadowColor='transparent';g.textBaseline='top';g.textAlign='left';g.font=`700 ${u*5}px "Courier New", Courier, monospace`;
    if(look==='vhs'){
      g.fillStyle='#fff';g.fillText('PLAY',u*6,u*6);g.beginPath();const x=u*20.5,y=u*6.4;g.moveTo(x,y);g.lineTo(x+u*3.4,y+u*1.9);g.lineTo(x,y+u*3.8);g.fill();
      g.textAlign='right';g.fillText('SP '+Math.floor(t/3600)+':'+two(t/60%60)+':'+two(t%60),w-u*6,u*6);
      g.fillText(when.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toUpperCase().replace(',',''),w-u*6,u*12);
    }else{
      g.fillStyle='#e9ffe9';g.strokeStyle='#e9ffe9';g.lineWidth=u*.45;const m=u*5,l=u*7;
      for(const [x,y,a,b] of [[m,m,1,1],[w-m,m,-1,1],[m,h-m,1,-1],[w-m,h-m,-1,-1]]){g.beginPath();g.moveTo(x+a*l,y);g.lineTo(x,y);g.lineTo(x,y+b*l);g.stroke();}
      g.textAlign='right';g.fillText('IR '+two(t/60)+':'+two(t%60),w-u*9,u*8);
      if(t%1<.6){g.beginPath();g.arc(u*11,u*10.2,u*1.7,0,7);g.fill();}g.textAlign='left';g.fillText('REC',u*14.5,u*8);
    }
    g.restore();
  }
};
const LOOKGLSL=`precision highp float;varying vec2 v;uniform sampler2D image,words;uniform vec2 kick;
uniform float aspect,time,amount,zoom,roll,flash,tear,whip,lettered,above,snow,age,rush,dark,burn;uniform vec4 tune;uniform int look;
float rnd(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*41.3);}
float wave(float x){float i=floor(x),f=fract(x);f*=f*(3.-2.*f);return mix(rnd(vec2(i,7.)),rnd(vec2(i+1.,7.)),f)*2.-1.;}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);}
vec3 pic(vec2 u){u=1.-abs(1.-abs(u));vec3 c=texture2D(image,u).rgb;if(lettered>0.&&above<.5){vec4 w=texture2D(words,u);c=c*(1.-w.a)+w.rgb;}return c;}
vec3 seen(vec2 u){
  if(rush>.01){vec3 r=vec3(0.);for(int i=0;i<12;i++)r+=pic(.5+(u-.5)*(1.-float(i)/11.*.34*rush));return r/12.;}
  if(whip<.01)return pic(u);
  vec3 c=vec3(0.);for(int i=0;i<12;i++)c+=pic(u+vec2((float(i)/11.-.5)*.3*whip,0.));return c/12.;
}
float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){
  vec2 u=v;float tick=floor(time*24.),a=amount;
  vec2 p=(u-.5)*vec2(aspect,1.);
  float edge=1.;
  if(look==2){ // the glass of a skate filmer: the middle bulges and the corners of the frame go black
    float R=.5*sqrt(aspect*aspect+1.)*mix(1.1,.9,a), r=length(p)/R;
    p*=mix(1.,(.5+.62*r*r),a);edge=mix(1.,1.-smoothstep(.965,1.,r),min(1.,a*3.));
  }
  if(look==18){float r=length(p)/(.5*sqrt(aspect*aspect+1.));p*=mix(1.,.76+.24*r*r,a);} // a superwide lens: you are bigger in the middle and straight lines bow at the edges
  float s=sin(roll),c0=cos(roll);p=mat2(c0,-s,s,c0)*p/zoom;u=p/vec2(aspect,1.)+.5+kick;
  if(look==3)u+=a*vec2(wave(time*7.),wave(time*9.+40.))*vec2(.0022,.0034);
  if(tear>0.){ // blocks of tape slipping sideways
    float band=floor(v.y*18.+rnd(vec2(tick,3.))*9.),n=rnd(vec2(band,tick));u.x+=tear*(n>.55?(n-.77)*.5:0.);u.y+=tear*(rnd(vec2(tick,9.))-.5)*.05;
  }
  vec3 c;
  if(look==1){
    float line=floor(v.y*480.),low=1.-smoothstep(.0,.03,v.y),roam=fract(time*.11)*1.5-.25,belt=exp(-pow((v.y-roam)*26.,2.));
    u.x+=a*((rnd(vec2(line,tick))-.5)*.0022+low*(.05+.03*wave(time*20.+line*.2))+belt*.012*(rnd(vec2(line,tick+5.))-.3)+.0012*sin(v.y*9.+time*3.));
    // A tape keeps the brightness fairly sharp and smears the colour far to the right.
    float d=.0016*a;float y=luma(seen(u))*.5+luma(pic(u-vec2(d,0.)))*.25+luma(pic(u+vec2(d,0.)))*.25;
    float ring=y-luma(pic(u-vec2(.0055*a,0.)));
    vec3 q=vec3(0.);for(int i=0;i<7;i++)q+=pic(u+vec2((float(i)-4.4)*.0034*a,.002*a));q/=7.;
    c=vec3(y)+(q-luma(q))*mix(1.,1.45,a)+ring*.35*a;
    c=mix(c,(c-.5)*.93+.54+vec3(.025,-.008,.02),a);
    c+=a*((rnd(vec2(line,tick*1.7)+floor(v.x*330.))-.5)*(.055+.2*belt+.45*low));
    if(rnd(vec2(line,tick*3.1))>.9987-.004*belt){float x=rnd(vec2(tick,line));c+=a*.75*step(x,v.x)*step(v.x,x+.06+.12*rnd(vec2(line,2.)));}
    c*=1.-.07*a*step(.5,fract(v.y*240.));
  }else if(look==2){
    vec2 f=(u-.5)*.007*a;c=vec3(seen(u+f).r,seen(u).g,seen(u-f).b);
    float y=luma(c);c=mix(vec3(y),c,1.+.3*a);c=mix(c,smoothstep(vec3(-.02),vec3(1.02),c),.55*a);
    c*=1.-.3*a*pow(length((v-.5)*1.35),3.);c*=edge;
  }else if(look==3){
    c=(seen(u)*2.+pic(u+vec2(.0012,0.))+pic(u-vec2(.0012,0.))+pic(u+vec2(0.,.0016))+pic(u-vec2(0.,.0016)))/6.;
    float y=luma(c),t18=floor(time*18.);
    vec3 f=mix(vec3(y),c,.84)*vec3(1.09,.99,.8)+vec3(.05,.028,.012);f=mix(f,f*f*(3.-2.*f),.35);
    f+=(rnd(floor(v*vec2(aspect,1.)*430.)+t18*3.7)-.5)*.17*(1.-.5*y);
    float side=.5+.5*wave(time*.5+3.);f+=vec3(.75,.24,.04)*.55*side*side*pow(max(0.,v.x*1.15-.25+.12*wave(v.y*2.+time)),4.);
    float x=rnd(vec2(floor(time*2.),4.));if(rnd(vec2(floor(time*2.),8.))>.55)f+=.16*(1.-smoothstep(.0,.0014,abs(v.x-x-.002*wave(time*6.))));
    for(int i=0;i<3;i++){vec2 o=vec2(rnd(vec2(t18,float(i))),rnd(vec2(float(i)+5.,t18)));if(rnd(vec2(t18,float(i)+20.))>.62)f*=1.-.75*(1.-smoothstep(.002,.0045,length((v-o)*vec2(aspect,1.)*vec2(1.,.6+rnd(o)))));}
    f*=1.+.045*wave(time*13.);vec2 k=abs(v-.5)*2.;f*=1.-.5*pow(length(k)*.72,4.);
    vec2 b=max(abs((v-.5)*vec2(aspect,1.))-vec2(aspect,1.)*.5+.045,0.);f*=1.-smoothstep(.041,.045,length(b));
    c=mix(c,f,a);
  }else if(look==4){
    // Blue sky has little red in it, so this turns a bright day into night with the snow still lit.
    vec3 q=seen(u);float l=clamp(dot(q,vec3(1.25,.1,-.42)),0.,1.),glow=0.;
    for(int i=0;i<8;i++){float t=float(i)*.785;vec3 g=pic(u+vec2(cos(t)/aspect,sin(t))*.012);glow+=clamp(dot(g,vec3(1.25,.1,-.42)),0.,1.);}
    l=pow(l,1.35)*.95+glow/8.*.25;float n=rnd(floor(v*vec2(aspect,1.)*380.)+tick*1.9)-.5;l+=n*.17*(1.1-l);
    float r=length((v-.5)*vec2(min(aspect,1.5),max(1.,.8/aspect+.2)));l*=1.-smoothstep(.46,.98,r)*.85;l*=.95+.05*sin(v.y*900.);
    vec3 g=l<.5?mix(vec3(.0,.035,.015),vec3(.1,.62,.22),l*2.):mix(vec3(.1,.62,.22),vec3(.82,1.,.8),l*2.-1.);c=mix(q,g,min(1.,a*1.4));
  }else if(look==5){
    float n=mix(300.,104.,a);vec2 k=vec2(floor(n*max(aspect,1.)),floor(n*max(aspect,1.)/aspect)),f=(floor(u*k)+.5)/k,o=.25/k;
    c=(pic(f+o)+pic(f-o)+pic(f+vec2(o.x,-o.y))+pic(f-vec2(o.x,-o.y)))*.25;
    vec2 m=mod(floor(v*k),2.);float d=(m.x+m.y*2.==0.?-.375:m.x+m.y*2.==3.?-.125:m.x>.5?.125:.375);
    c=mix(vec3(luma(c)),c,1.4);c=floor(c*6.+.5+d*.45)/6.;
  }else if(look>=15){
    vec3 q=seen(u),f;float l=luma(q),far=length((v-.5)*vec2(1.,.8));
    if(look==15){ // what a good phone does by itself, a step further: clean whites, full colour, a little more bite
      float near=0.;for(int i=0;i<6;i++){float t=float(i)*1.047;near+=luma(pic(u+vec2(cos(t)/aspect,sin(t))*.0035));}
      f=q+(l-near/6.)*.55;f=mix(vec3(luma(f)),f,1.24);f=mix(f,f*f*(3.-2.*f),.38);f*=mix(vec3(.97,.995,1.05),vec3(1.015,1.,.985),smoothstep(.2,.85,l));f*=1.-.16*far*far;
    }else if(look==16){ // cinema: shadows lean to teal, skin and sun to orange, whites held back
      f=mix(vec3(l),q,.92);f=mix(f,f*f*(3.-2.*f),.5);f+=mix(vec3(-.035,.012,.045),vec3(.045,.008,-.05),smoothstep(.12,.8,l));f=min(f,.965-.1*(1.-f));f=f*.97+.012;f*=1.-.42*far*far;f+=(rnd(floor(v*vec2(aspect,1.)*520.)+tick*1.3)-.5)*.022;
    }else if(look==18){ // filmed by a friend right behind you, sun in front: a deep violet sky, lilac snow and dark corners
      float leaf=clamp((q.g-max(q.r,q.b))*7.,0.,1.);q=mix(q,vec3(.55,1.25,.10)*(q.g*1.25+.04),leaf);l=luma(q);
      float sky=clamp((q.b-max(q.r,q.g*.92))*3.,0.,1.);f=mix(q,mix(vec3(l),q,.56)*vec3(.55,.54,.80),sky);float sun=0.,o=rnd(gl_FragCoord.xy)*6.283;for(int i=0;i<24;i++){float t=o+float(i)*2.4,w=.03*sqrt(float(i)+.5);sun+=smoothstep(.86,.99,luma(pic(u+vec2(cos(t)/aspect,sin(t))*w)))*(1.-float(i)/26.);}
      l=luma(f);f=mix(f,f*f*(3.-2.*f),.45)+.012;f*=mix(vec3(.82,.78,1.16),vec3(.915,.94,1.03),smoothstep(.12,.85,l));f*=1.-.62*pow(far*1.35,2.6);f=1.-(1.-clamp(f,0.,1.))*(1.-min(.75,sun*.075)*clamp(sky*2.+.9*smoothstep(.96,1.,luma(q)),0.,1.)*vec3(1.,.96,.9));f+=(rnd(floor(v*vec2(aspect,1.)*520.)+tick*1.3)-.5)*.018;f.b=dot(f,vec3(.11,.11,.78));f=f*.982+vec3(.018,.024,.016);
    }else{ // a print left in the sun
      f=mix(vec3(l),q,.78);f=f*.84+.085;f*=mix(vec3(1.02,.985,1.0),vec3(1.05,1.01,.90),smoothstep(.15,.9,l));f+=vec3(.028,.012,.0)*(1.-l);f+=(rnd(floor(v*vec2(aspect,1.)*460.)+tick*1.3)-.5)*.034;f*=1.-.2*far*far;
    }
    c=mix(q,clamp(f,0.,1.),min(1.,a));
  }else if(look>=10){
    // One light, one colour. The brightness of the picture is kept and nearly all of its own colour goes.
    vec3 q=seen(u),f;float l=luma(q),g=(rnd(floor(v*vec2(aspect,1.)*430.)+tick*1.3)-.5)*.055*(1.-.6*l),far=length((v-.5)*vec2(1.,.8)),s=mix(l,l*l*(3.-2.*l),.55);
    if(look==10){ // measured against night park footage: grey mist, not black, and clothes keep their colour and their folds
      float near=0.;for(int i=0;i<8;i++){float t=float(i)*.785;near+=luma(pic(u+vec2(cos(t)/aspect,sin(t))*.02));}
      float k=clamp(l+.32*(l-near/8.),0.,1.);k=mix(k,k*k*(3.-2.*k),.4);
      f=mix(vec3(.026,.034,.049),vec3(.90,.925,.93),pow(k,1.22));f+=(q-l)*vec3(1.1,1.,1.)*.62;f+=vec3(.05,.022,-.02)*smoothstep(.7,1.,l);
    }
    else if(look==11)f=vec3(.03,0.,.003)+vec3(.72,.042,.055)*pow(s,.66)+vec3(.07,.55,.5)*smoothstep(.94,1.,l)*.5;
    else if(look==12)f=mix(vec3(.004,.012,.05),vec3(.16,.40,.98),pow(s,1.08))+vec3(.75,.55,.05)*smoothstep(.8,1.,l);
    else if(look==13)f=mix(vec3(.035,.015,.012),vec3(1.,.58,.19),pow(s,1.08))+vec3(0.,.28,.55)*smoothstep(.85,1.,l);
    else f=mix(mix(vec3(.05,.05,.10),vec3(.86,.62,.30),smoothstep(.05,.55,s)),vec3(1.,.93,.66),smoothstep(.42,.9,s))*.68+q*.40*vec3(1.08,.98,.86);
    f+=g;f*=1.-(look==10?.45:.75)*far*far;c=mix(q,clamp(f,0.,1.),min(1.,a));
  }else if(look>=6){
    // The light of a day, not a camera: snow, sky and shadow each pulled their own way.
    vec3 q=seen(u);float l=luma(q),sky=clamp((q.b-q.r)*2.2,0.,1.);vec3 f;
    if(look==6){ // hard, low sun: deep sky, blue shadows, warm snow
      f=mix(vec3(l),q,1.18);f=mix(f,f*f*(3.-2.*f),.42);f*=mix(vec3(.86,.95,1.12),vec3(1.,.992,.975),smoothstep(.25,.85,l));f=mix(f,f*vec3(.62,.8,.98),sky*.55);
    }else if(look==7){ // a face the sun has not reached
      f=mix(vec3(l),q,.55)*vec3(.84,.94,1.08);f=mix(f,f*f*(3.-2.*f),.25)*.93;f+=vec3(.05,.025,-.02)*smoothstep(.8,1.,l);
    }else if(look==8){ // falling snow and no sun: nearly black and white, far things fading out
      f=mix(vec3(l),q,.16);f=(f-.5)*.76+.57;f=mix(f,vec3(.8,.82,.84),.24*smoothstep(.35,1.,v.y));f+=(rnd(floor(v*vec2(aspect,1.)*420.)+tick)-.5)*.05;
    }else{ // overcast in town: flat, cool and a little green
      f=mix(vec3(l),q,.7);f=(f-.5)*.9+.5;f*=vec3(.95,1.,1.015);f=mix(f,f+vec3(-.012,.008,.012),1.-l);
    }
    c=mix(q,clamp(f,0.,1.),min(1.,a));
  }else c=seen(u);
  if(tear>0.){c.r=mix(c.r,pic(u+vec2(.018*tear,0.)).r,.9);c.b=mix(c.b,pic(u-vec2(.018*tear,0.)).b,.9);c+=tear*(rnd(vec2(floor(v.y*240.),tick)+floor(v.x*90.))-.5)*.28;}
  if(snow>0.){ // thrown from below, it sticks to the glass in streaks and slides off again
    vec2 q=(v-vec2(.42,-.22))*vec2(aspect,1.);float w=atan(q.x,q.y),r=length(q);
    float n=vn(vec2(w*9.+3.,r*2.6-age*1.2))*.5+vn(vec2(w*26.,r*6.-age*2.4))*.32+vn(vec2(w*70.,r*11.-age*3.))*.18;
    float k=snow*1.28-.30*smoothstep(.5,1.5,r)*(1.-snow*.6),on=smoothstep(1.02-k,1.16-k,n);
    float tone=.62+.38*vn(vec2(w*17.,r*5.-age));vec3 grain=mix(vec3(.66,.72,.80),vec3(.97,.985,1.),tone*(.55+.6*n));
    if(look==11)grain*=vec3(1.,.12,.12);else if(look==12)grain*=vec3(.42,.62,1.);else if(look==13)grain*=vec3(1.,.74,.42);
    c=mix(c,grain,on*.96);
  }
  if(dot(abs(tune),vec4(1.))>.003){ // light, contrast, warmth, colour
    c*=exp2(tune.x*.8);c=mix(c,c/(1.+max(c-.8,0.)*.6),step(0.,tune.x));c=(c-.48)*(1.+tune.y*(tune.y>0.?.55:.4))+.48;
    c*=vec3(1.+tune.z*.13,1.+tune.z*.015,1.-tune.z*.15);c=mix(vec3(luma(c)),c,1.+tune.w*(tune.w>0.?.7:1.));c=clamp(c,0.,1.);
  }
  if(burn>0.){ // light getting in at the side of the film
    vec2 q=v-vec2(1.15-burn*.5,.5+.25*wave(time*1.3));float n=vn(v*3.+time*1.7)*.5+.5,k=burn*(1.25-length(q*vec2(1.,.75)))*n*1.5;k=clamp(k,0.,1.);c=1.-(1.-c)*(1.-clamp(vec3(1.35,.62,.16)*k+vec3(.9,.8,.6)*max(0.,k-.55)*1.8,0.,1.));
  }
  c=mix(c,vec3(1.),flash*.92)*(1.-dark);
  if(lettered>0.&&above>.5){vec4 w=texture2D(words,v);c=c*(1.-w.a)+w.rgb;}
  gl_FragColor=vec4(c,1.);
}`;
/* One small WebGL canvas that finishes pictures. `draw` answers false when this device can't, and the plain picture stays. */
function makeLooks(canvas){
  let gl=null, at=null, dead=false, tex=null;
  function setup(){
    gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,premultipliedAlpha:true});if(!gl)throw new Error('no webgl');
    const make=(kind,src)=>{const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)&&!gl.isContextLost())throw new Error(gl.getShaderInfoLog(s));return s;};
    const p=gl.createProgram();gl.attachShader(p,make(gl.VERTEX_SHADER,'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}'));gl.attachShader(p,make(gl.FRAGMENT_SHADER,LOOKGLSL));
    gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS)&&!gl.isContextLost())throw new Error(gl.getProgramInfoLog(p));gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    const a=gl.getAttribLocation(p,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    at=Object.fromEntries(['image','words','kick','aspect','time','amount','zoom','roll','flash','tear','whip','lettered','look','snow','age','above','rush','dark','burn','tune'].map(k=>[k,gl.getUniformLocation(p,k)]));
    tex=[0,1].map(i=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,t);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);return t;});
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,true);gl.uniform1i(at.image,0);gl.uniform1i(at.words,1);
  }
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();gl=null;});
  canvas.addEventListener('webglcontextrestored',()=>{gl=null;});
  return {
    canvas,
    draw(image,words,w,h,{look='none',amount=1,time=0,push,tune}){
      if(dead)return false;
      try{
        if(!gl)setup();if(gl.isContextLost())return false;
        if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}gl.viewport(0,0,w,h);
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[0]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,image);
        if(words){gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[1]);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,words);}
        const p=push||LOOKS.push([]), f=(k,n)=>gl.uniform1f(at[k],n);
        gl.uniform2f(at.kick,p.x,p.y);f('zoom',p.zoom);f('roll',p.roll);f('flash',p.flash);f('tear',p.tear);f('whip',p.whip);
        f('aspect',w/h);f('time',time);f('amount',amount);f('lettered',words?1:0);f('snow',p.snow||0);f('age',p.age||0);f('above',LOOKS.above(look,p)||tune?1:0);f('rush',p.rush||0);f('dark',p.dark||0);f('burn',p.burn||0);gl.uniform4f(at.tune,...Object.keys(LOOKS.TUNE).map(k=>tune?.[k]||0));gl.uniform1i(at.look,Math.max(0,LOOKS.LIST.findIndex(([k])=>k===look)));
        gl.drawArrays(gl.TRIANGLES,0,3);return true;
      }catch(e){console.warn(e);dead=true;return false;}
    }
  };
}
if(typeof module!=='undefined')module.exports={LOOKS};
