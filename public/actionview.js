/* The action camera on the mountain. `aim` puts it on the rider and steadies it, `makeActionLens` takes the picture.
   What each camera can do, and the lens maths, are in actioncam.js. Settings are always passed in, and everything remembered between
   frames is in one `mem`, so a replay can start anywhere: make a new one with `memory()`, or pass `cut`. */
import * as T from './vendor/three-0.170.0.module.min.js';
import './actioncam.js';
import './selfie.js';
import './cell.js';
import {firstPerson,makeMovers,MOVED,MOVERS} from './views.js';
import {shake} from './headcam.js';
const CAM=globalThis.ACTIONCAM, V=(...a)=>new T.Vector3(...a), {clamp,smoothstep,degToRad}=T.MathUtils;
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1),AROUND=new T.Quaternion().setFromAxisAngle(Y,Math.PI),ORIGIN=V();
const head=new T.PerspectiveCamera(),raw=new T.Quaternion(),level=new T.Quaternion(),q=new T.Quaternion(),q2=new T.Quaternion(),m=new T.Matrix4(),m2=new T.Matrix4(),
  a=V(),b=V(),c=V(),d=V(),up=V(),ahead=V();

export const memory=()=>({on:false,q:new T.Quaternion(),way:0,t:0,air:false,hit:null,wet:0,owed:9,since:0});
export const inside=s=>!CAM.MOUNTS[s.mount].see;

// Where each helmet mount sits, in helmets: right, up, forward, for a rider one metre tall.
const HELMET={helmet:[0,.135,.03],side:[-.112,.035,.045],chin:[0,-.07,.125],eyes:[0,.005,.085]};
// Worn on your head, so it looks wherever you turn it.
export const onHead=s=>!!HELMET[s.mount]&&CAM.LENS[s.lens].kind!=='planet';
const facing=(to,dir,upward)=>to.setFromRotationMatrix(m2.lookAt(ORIGIN,dir,upward));

/* Sets cam.position and cam.quaternion. `eyes` is the head movement memory the first person view uses. `ground(s,x)` is the snow. */
export function aim(cam,r,p,course,s,mem,eyes,look,dt,{cut=false,calm=false,ground=null,much}={}){
  dt=Math.max(0,dt);if(cut)Object.assign(mem,memory(),{q:mem.q,wet:mem.wet});
  const mount=CAM.MOUNTS[s.mount],H=r.H,planet=CAM.LENS[s.lens].kind==='planet',air=p.surface==='air'&&!p.slip,loose=s.stable==='off'&&!calm,spot=planet?'above':s.mount;
  mem.t+=dt;if(mem.hit)mem.hit.s+=dt;
  if(mem.air&&!air){mem.hit={s:.001,k:clamp(p.impact,.15,1)};if(p.impact>.25)mem.wet=Math.min(1,mem.wet+p.impact);}
  mem.air=air;
  if(p.down>.2||p.brake>.6&&p.v>6)mem.wet=Math.min(1,mem.wet+dt*(p.down>.2?2:.5));
  mem.wet*=Math.exp(-dt/5);
  r.root.updateWorldMatrix(true,true);
  const bend=course.turned(p.s),slope=course.pitch(p.s+2,p.x),travel=p.foot?p.yaw:p.turn;
  // Which way the ride is going, a little behind the skis. Standing, it is where you face.
  const way=bend+travel;mem.way=cut||!mem.on?way:mem.way+Math.atan2(Math.sin(way-mem.way),Math.cos(way-mem.way))*(1-Math.exp(-dt*7));
  let pan=degToRad(s.pan),tilt=degToRad(s.tilt+mount.tilt);

  if(HELMET[spot]){
    head.fov=Math.min(170,CAM.field(CAM.optics(s,cam.aspect||16/9)).across); // a wide lens sees the hill in switch without the eyes going further round
    firstPerson(head,r,p,course,look,eyes,dt,true); // the neck already looks where you are going
    raw.copy(head.quaternion);
    if(!air&&!p.foot&&s.stable!=='lock')raw.multiply(q.setFromAxisAngle(Z,(p.rail?-p.tip*.2:-p.edge*.3)*(loose?1:.6)));
    a.fromArray(HELMET[spot]).multiplyScalar(H);cam.position.copy(r.head.localToWorld(a));
    if(spot==='eyes')cam.position.copy(head.position);
  }else if(spot==='chest'||spot==='pack'){
    const body=r.head.parent.matrixWorld;ahead.set(0,0,1).transformDirection(body);
    // A chest leans and folds. The strap is set up so the picture sits level on the snow, and turns over with you in a flip.
    a.set(ahead.x,0,ahead.z).normalize();a.y=clamp(slope*(a.x*Math.sin(way)+a.z*Math.cos(way)),-.6,.6);
    up.set(0,1,0).transformDirection(body);facing(raw,ahead,up);facing(level,a.normalize(),Y);
    raw.slerp(level,.78*(1-smoothstep(Math.abs(p.pitch),.35,1.1)));
    cam.position.copy(spot==='chest'?b.set(0,.2*H,.17*H):b.set(-.16*H,.58*H,-.36*s.stick)).applyMatrix4(body);
    raw.multiply(q.setFromAxisAngle(Y,look.a)).multiply(q2.setFromAxisAngle(X,look.e));
  }else if(spot==='tip'||spot==='back'||spot==='tail'){
    const ski=r.kit[0],half=r.half;ski.updateWorldMatrix(true,false);
    m.copy(ski.matrixWorld);ahead.set(0,0,1).transformDirection(m);up.set(0,1,0).transformDirection(m);
    cam.position.copy(b.set(0,spot==='tail'?.13:.1,half*(spot==='tip'?.78:spot==='back'?.9:-.82)).applyMatrix4(m));
    if(spot==='back')ahead.negate();facing(raw,ahead,up);
    raw.multiply(q.setFromAxisAngle(Y,look.a)).multiply(q2.setFromAxisAngle(X,look.e));
  }else{
    // On a stick. It keeps its place around you while you spin, which is what these cameras' direction lock does.
    const turn=mem.way+pan+look.a+({front:0,behind:Math.PI,beside:-Math.PI/2,above:Math.PI}[spot]),rise=look.e+(spot==='above'?1.2:spot==='behind'?.32:spot==='front'?.14:.1);
    r.spin.getWorldPosition(c);c.y+=.1*H;pan=0;
    if(planet){cam.position.copy(c);cam.position.y+=.45*H+s.stick*.45;}
    else{
      d.set(Math.sin(turn)*Math.cos(rise),Math.sin(rise),Math.cos(turn)*Math.cos(rise));d.y+=slope*Math.cos(turn-bend)*Math.cos(rise);
      cam.position.copy(c).addScaledVector(d.normalize(),s.stick);
      if(ground)cam.position.y=Math.max(cam.position.y,ground(cam.position.z,cam.position.x-course.centre(cam.position.z))+.22);
    }
    facing(raw,a.subVectors(c,cam.position).normalize(),Y);
    if(planet){ // straight down at the snow, or straight up at the sky, with downhill at the top
      const hole=CAM.LENS[s.lens].up;tilt=degToRad(s.tilt);
      raw.setFromAxisAngle(Y,mem.way+Math.PI+degToRad(s.pan)+look.a).multiply(q.setFromAxisAngle(X,hole?Math.PI/2:-Math.PI/2));
    }else if(loose)raw.multiply(q.setFromAxisAngle(Z,p.edge*-.22+.05*Math.sin(mem.t*2.3)));
  }
  raw.multiply(q.setFromAxisAngle(Y,pan)).multiply(q2.setFromAxisAngle(X,tilt));

  /* Steadying. The picture follows the camera a moment late and never further off than the spare edge of the picture allows. */
  const keep=calm&&s.stable!=='balance'?'lock':s.stable;
  if(!planet&&(keep==='lock'||keep==='balance')){
    ahead.set(0,0,-1).applyQuaternion(raw);const steep=smoothstep(Math.abs(ahead.y),.86,.985);
    facing(level,ahead,Y);
    if(keep==='balance'){const off=level.angleTo(raw);if(off>Math.PI/4)level.slerp(raw,1-Math.PI/4/off);}
    raw.slerp(level,1-steep);
  }
  if(cut||!mem.on||keep==='off'){mem.q.copy(raw);mem.on=true;}
  else{
    const time=keep==='on'?.06:.13,most=(keep==='on'?9:16)*Math.PI/180;
    mem.q.slerp(raw,1-Math.exp(-dt/time));
    const off=mem.q.angleTo(raw);if(off>most&&keep!=='lock'&&keep!=='balance')mem.q.slerp(raw,1-most/off);
  }
  cam.quaternion.copy(mem.q);
  if(much===undefined?!calm&&!planet:much>0){
    // What is left of the snow in the picture: all of it with steadying off, a trace of it with it on.
    // The shake slider, once it is moved, says how much instead: 1 is what a camera with no steadying sees.
    const own=much===undefined, rough=loose||!own, left=(own?loose?1:s.stable==='on'?.22:.08:1)*(mount.stick?.5:1),onSki=mount.group==='On your gear'?1.6:1;
    b.copy(cam.position);q.copy(cam.quaternion);
    shake(cam,{much:own?1:much,t:mem.t,buzz:air||p.foot?0:Math.min(1.6,p.buzz*onSki+(rough?p.v/40:0)),hits:mem.hit?[mem.hit]:[],step:p.foot&&p.v>.2?p.stride:0});
    cam.position.lerpVectors(b,cam.position,Math.min(1,left*1.5));cam.quaternion.slerpQuaternions(q,cam.quaternion.clone(),left*(rough?1.8:1));
  }
  cam.updateMatrixWorld();
}

/* The 360 camera on your own pole, filmed again afterwards. `eye` is where the hand, the arm and the pole really put it. The camera saw every
   way at once, so only the direction and the lens are chosen here: `k` is one framing from SELFIE.at plus {cam, track, horizon, steady}. */
const aimAt=V(), lift=V();
export function aimSelf(cam,eye,r,p,course,k,mem,dt,{cut=false,much=k.steady===false?1:0}={}){
  const P=SELFIE.PROFILES[k.cam]||SELFIE.PROFILES.flow;dt=Math.max(0,dt);
  if(!eye){r.spin.getWorldPosition(b);eye=b.add(up.set(0,.4,1.4));}
  cam.position.copy(eye);
  // At the chest, between the hips and the head, however far you are folded.
  r.spin.getWorldPosition(aimAt);r.head.getWorldPosition(lift);aimAt.lerp(lift,.45);
  const way=course.turned(p.s)+(p.foot?p.yaw:p.turn), slope=Math.atan(course.pitch(p.s+2,p.x));
  a.subVectors(aimAt,cam.position).normalize();if(k.track===false)a.set(Math.sin(way)*Math.cos(slope),Math.sin(slope),Math.cos(way)*Math.cos(slope));
  // Steadying is done in the software of these cameras. The view has its own swing: it keeps turning at the speed you spin, so it never falls
  // behind, and smooths out every knock. Off, it follows at once.
  if(cut||!mem.dir||mem.track!==k.track){mem.dir=a.clone();mem.spin=V();mem.roll=0;mem.az=null;mem.t=0;mem.track=k.track;}
  else if(dt>0){if(k.steady===false)mem.dir.copy(a);else{
    const w=1/P.hold;let left=dt;
    while(left>1e-6){const h=Math.min(left,1/90);left-=h;lift.crossVectors(mem.dir,a);mem.spin.addScaledVector(lift,w*w*h);b.copy(mem.spin).addScaledVector(lift,1.7*w).multiplyScalar(h);const by=b.length();if(by>1e-7)mem.dir.applyAxisAngle(b.divideScalar(by),by);}
    const off=mem.dir.angleTo(a);if(off>.3)mem.dir.lerp(a,1-.3/off).normalize(); // you never leave the middle by more than this
  }}
  mem.t+=dt;const f=mem.dir, el=Math.asin(clamp(f.y,-1,1)), az=Math.hypot(f.x,f.z)>1e-4?Math.atan2(-f.x,-f.z):mem.az||0;
  // Passing over or under you, the level view would snap half a turn round. It rolls through instead and rights itself.
  if(mem.az!==null&&dt>0){const d=Math.atan2(Math.sin(az-mem.az),Math.cos(az-mem.az));mem.roll+=d*Math.sin(el)*smoothstep(Math.abs(Math.sin(el)),.75,.97);mem.roll=Math.atan2(Math.sin(mem.roll),Math.cos(mem.roll))*Math.exp(-dt*4);}
  mem.az=az;
  const pitch=degToRad(k.pitch||0), e=clamp(el*(1-Math.abs(pitch)/(Math.PI/2))+pitch,-Math.PI/2,Math.PI/2);
  cam.quaternion.setFromAxisAngle(Y,az-degToRad(k.yaw||0)).multiply(q.setFromAxisAngle(X,e));
  let roll=mem.roll;
  if(k.horizon===false||k.steady===false){ // the picture tips the way the body holding the camera does
    lift.set(0,1,0).transformDirection(r.spin.matrixWorld).applyQuaternion(q2.copy(cam.quaternion).invert());
    const flatly=Math.hypot(lift.x,lift.y);if(flatly>.05)roll=Math.atan2(-lift.x,lift.y)*(k.horizon===false?1:.35)*Math.min(1,flatly*2);
  }
  cam.quaternion.multiply(q.setFromAxisAngle(Z,roll-degToRad(k.roll||0)));
  if(much>0)shake(cam,{much,t:mem.t,buzz:p.surface==='air'||p.foot?0:Math.min(1.4,p.buzz+p.v/45),hits:[],step:0});
  mem.shot=Object.assign(mem.shot||{...CAM.START,camera:'x6',lens:'mega',mount:'front',look:'natural',stable:'on',fps:0,wet:false},{self:k,grade:P.grade,sharp:P.sharp,ev:P.grade.ev});
  cam.updateMatrixWorld();
}

/* A phone in the hand. `eye` is where its lens really is, `c` is {model, shot, hand, ultra} from cell.js, and `pace` is how fast time runs, so slow motion
   isn't held longer on screen. A selfie turns with your body, so in a flip you stay put and the mountain goes round. */
export function aimCell(cam,eye,r,p,course,c,mem,eyes,look,dt,{cut=false,much=1}={}){
  const M=CELL.MODELS[c.model],selfie=c.shot!=='pov',air=p.surface==='air'&&!p.slip,fov=CELL.view(c);dt=Math.max(0,dt);
  if(cut||!mem.q)Object.assign(mem,{q:mem.q||new T.Quaternion(),on:false,t:0,hit:null,air:false});
  mem.t+=dt;if(mem.hit)mem.hit.s+=dt;if(mem.air&&!air)mem.hit={s:.001,k:clamp(p.impact,.15,1)};mem.air=air;
  cam.position.copy(eye);
  if(selfie){
    r.inside(false); // a handheld shot, seen through your own eyes, puts the head away. Here it is the picture.
    r.head.getWorldPosition(aimAt);r.spin.getWorldPosition(lift);aimAt.lerp(lift,.12);
    up.set(0,1,0).transformDirection(r.spin.matrixWorld);up.lerp(Y,.45*Math.max(0,up.y)).normalize();
    facing(raw,a.subVectors(aimAt,eye).normalize(),up);raw.multiply(q.setFromAxisAngle(Y,look.a)).multiply(q2.setFromAxisAngle(X,look.e));
  }else{
    head.fov=fov;firstPerson(head,r,p,course,look,eyes,dt,true); // you point it where you look
    raw.copy(head.quaternion).multiply(q.setFromAxisAngle(X,.05));if(!air&&!p.foot)raw.multiply(q.setFromAxisAngle(Z,(p.rail?-p.tip*.2:-p.edge*.3)*M.rough));
  }
  // The hand comes a moment late. In a selfie never by much, or your face would leave the picture.
  if(!mem.on||cut){mem.q.copy(raw);mem.on=true;}
  else{mem.q.slerp(raw,1-Math.exp(-dt/M.lag));const off=mem.q.angleTo(raw),most=selfie?.07:.2;if(off>most)mem.q.slerp(raw,1-most/off);}
  cam.quaternion.copy(mem.q);
  if(much>0)shake(cam,{much:much*M.rough*(selfie?.7:1),t:mem.t,buzz:air||p.foot?0:Math.min(1.5,p.buzz+p.v/40),hits:mem.hit?[mem.hit]:[],step:p.foot&&p.v>.2?p.stride:0});
  mem.shot=Object.assign(mem.shot||{...CAM.START,camera:'x6',lens:'mega',mount:'front',look:'natural',stable:'on',wet:false},{self:{fov,bend:0},grade:M.grade,sharp:M.sharp,ev:M.grade.ev,iso:M.iso,rows:M.rows,cheap:M.cheap,fps:M.fps/Math.max(.05,c.pace||1)});
  cam.updateMatrixWorld();
}

/* ---------- the picture ----------
   No single flat view can see 150 degrees, so the scene is drawn as one, two or six flat views and the lens is bent from those.
   Then the shutter, sharpening, colour and grain go on in one last pass. */
const rowsOf=[[0,0],[Math.PI/2,0],[-Math.PI/2,0],[0,Math.PI/2],[0,-Math.PI/2],[Math.PI,0]];
export function plan(o,n=14){
  const rays=[];for(let i=0;i<=n;i++)for(let j=0;j<=n;j++){const v=CAM.ray(o,i/n*2-1,j/n*2-1);if(v)rays.push(v);}
  // The circle's rim matters when the corners are outside it.
  const fit=turns=>{
    const tiles=turns.map(([yaw,pitch])=>({q:new T.Quaternion().setFromAxisAngle(Y,-yaw).multiply(new T.Quaternion().setFromAxisAngle(X,pitch)),l:9,r:-9,b:9,t:-9,some:false}));
    const back=tiles.map(t=>t.q.clone().invert()),f=tiles.map(t=>V(0,0,-1).applyQuaternion(t.q));
    for(const [x,y,z] of rays){
      a.set(x,y,-z);let best=0,at=-2;f.forEach((v,i)=>{const k=v.dot(a);if(k>at+1e-6){at=k;best=i;}});
      for(let i=0;i<tiles.length;i++){ // a ray on the seam belongs to both sides
        if(f[i].dot(a)<at-.12)continue;b.copy(a).applyQuaternion(back[i]);if(-b.z<.2){if(i===best)return null;continue;}
        const t=tiles[i],u=b.x/-b.z,v=b.y/-b.z;t.some=true;t.l=Math.min(t.l,u);t.r=Math.max(t.r,u);t.b=Math.min(t.b,v);t.t=Math.max(t.t,v);
      }
    }
    const used=tiles.filter(t=>t.some);for(const t of used){const px=(t.r-t.l)*.03+.01,py=(t.t-t.b)*.03+.01;t.l-=px;t.r+=px;t.b-=py;t.t+=py;}
    return used;
  };
  const wide=t=>Math.max(...t.map(t=>Math.max(-t.l,t.r,-t.b,t.t)));
  const one=fit([[0,0]]);if(one&&wide(one)<1.75)return one;
  const g=CAM.field(o),side=g.across>=g.up,half=Math.min(45,(side?g.across:g.up)/4)*Math.PI/180;
  const two=fit(side?[[-half,0],[half,0]]:[[0,half],[0,-half]]);if(two&&wide(two)<2.9)return two;
  return fit(rowsOf).map(t=>Object.assign(t,{l:-1.02,r:1.02,b:-1.02,t:1.02})); // whole faces: a small one can fall between the points checked
}
const SIZE=6;
const LENSGLSL=`
  uniform vec4 lens; uniform vec2 bend, box;
  vec2 onto(vec2 p){return (bend*p+(1.-bend)*p*p*p)*lens.xy;}
  vec3 look(vec2 s,out float t){float r=length(s);t=lens.z>0.?atan(lens.z*r)/lens.z:r;float k=r>1e-5?sin(t)/r:1.;return vec3(s*k,-cos(t));}
  vec2 seen(vec3 d){float s=length(d.xy),t=atan(s,-d.z),r=lens.z>0.?tan(min(lens.z*t,1.5))/lens.z:t;return s>1e-5?d.xy/s*r:vec2(0.);}`;
export function makeActionLens(gl){
  const flat=new T.OrthographicCamera(-1,1,1,-1,0,1),scene2=new T.Scene(),quad=new T.Mesh(new T.PlaneGeometry(2,2));scene2.add(quad);quad.frustumCulled=false;
  const eye=new T.PerspectiveCamera(),size=new T.Vector2(),shared={lens:{value:new T.Vector4()},bend:{value:new T.Vector2()},box:{value:new T.Vector2()}};
  const movers=makeMovers(),vertexShader='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
  const bent=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader,
    uniforms:{...shared,image:{value:null},depth:{value:null},count:{value:1},grid:{value:new T.Vector2()},face:{value:Array.from({length:SIZE},()=>new T.Matrix3())},edge:{value:Array.from({length:SIZE},()=>new T.Vector4())},range:{value:new T.Vector2()},wet:{value:0},seed:{value:0},shape:{value:1},texel:{value:new T.Vector2()}},
    fragmentShader:`precision highp float;varying vec2 v;uniform sampler2D image;uniform highp sampler2D depth;uniform int count;uniform vec2 grid,range,texel;uniform mat3 face[${SIZE}];uniform vec4 edge[${SIZE}];uniform float wet,seed,shape;${LENSGLSL}
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      void main(){
        vec2 p=(v*2.-1.)/box;float drop=0.;
        if(max(abs(p.x),abs(p.y))>1.){gl_FragColor=vec4(0.,0.,0.,1e4);return;}
        // Melted snow on the glass: each drop is a tiny lens of its own.
        if(wet>.02){vec2 g=p*vec2(shape,1.)*3.2,cell=floor(g);for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){vec2 c=cell+vec2(i,j);float n=h(c+7.);if(n>wet*.55)continue;
          vec2 at=c+.2+.6*vec2(h(c+1.3),h(c+4.1)),off=g-at;float r=.1+.34*h(c+9.7)*h(c+2.2),k=length(off)/r;if(k<1.){float e=1.-k*k;p-=off/vec2(shape,1.)*.75*e;drop=max(drop,smoothstep(0.,.35,e)*min(1.,(wet*.55-n)*14.));}}}
        float t;vec2 s=onto(p);vec3 d=look(s,t);
        if(t>=3.1){gl_FragColor=vec4(0.,0.,0.,1e4);return;}
        int best=0;float most=-2.;for(int i=0;i<${SIZE};i++){if(i>=count)break;float k=-(face[i]*d).z;if(k>most){most=k;best=i;}}
        vec3 l=vec3(0.);vec4 e=vec4(0.);for(int i=0;i<${SIZE};i++)if(i==best){l=face[i]*d;e=edge[i];}
        vec2 u=clamp((l.xy/-l.z-e.xy)/(e.zw-e.xy),texel,1.-texel);
        u=(u+vec2(mod(float(best),grid.x),floor(float(best)/grid.x)))/grid;
        float z=range.x*range.y/(range.y-texture2D(depth,u).r*(range.y-range.x));
        vec3 c=texture2D(image,u).rgb;if(drop>0.)c=mix(c,c*.96+.05,drop);
        gl_FragColor=vec4(c,z/max(-l.z,.05));
      }`});
  const finish=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader,
    uniforms:{...shared,...movers.uniforms,image:{value:null},now:{value:new T.Matrix3()},then:{value:new T.Matrix3()},moved_:{value:new T.Vector3()},reach:{value:0},shape:{value:1},px:{value:new T.Vector2()},gain:{value:new T.Vector3(1,1,1)},grade:{value:new T.Vector4(1,1,0,0)},sharp:{value:0},grain:{value:0},seed:{value:0},rim:{value:0},hdr:{value:0},cheap:{value:0}},
    fragmentShader:`precision highp float;varying vec2 v;uniform sampler2D image;uniform mat3 now,then;uniform vec3 moved_,gain;uniform vec4 grade;uniform vec2 px;uniform float reach,shape,sharp,grain,seed,rim,hdr,cheap;${LENSGLSL}${MOVED}
      float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      vec3 view(vec3 c){return mix(c*12.92,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(.0031308,c));}
      void main(){
        vec2 p=(v*2.-1.)/box;if(max(abs(p.x),abs(p.y))>1.){gl_FragColor=vec4(0.,0.,0.,1.);return;}
        vec4 mid=texture2D(image,v);vec3 c=mid.rgb;vec2 streak=vec2(0.);float r2=dot(p,p)*.5;
        if(reach>0.&&mid.a<9e3){
          float t;vec2 s=onto(p);vec3 here=now*look(s,t)*mid.a,was=here;${`was=movedBack(here);`}
          vec3 old=then*(was+moved_);vec2 slide=(s-seen(old))/lens.xy/max(bend+3.*(1.-bend)*p*p,vec2(.2));
          if(t<2.6)streak=slide*box*.5*reach;
          float far=length(streak*vec2(shape,1.));streak*=min(1.,.09/max(far,1e-5));
          if(far>.0012){float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5,sum=1.;
            for(int i=0;i<10;i++){vec2 u=v+streak*((float(i)+.5+j*.9)/10.-.5);vec4 o=texture2D(image,u);float w=o.a<mid.a*.8&&o.a<4.?0.:1.;c+=o.rgb*w;sum+=w;}c/=sum;}
        }
        // Cheap glass splits colours a little toward the corners.
        if(rim>0.){vec2 o=(v-.5)*r2*rim;c.r+=texture2D(image,v+o).r-mid.r;c.b+=texture2D(image,v-o).b-mid.b;}
        if(sharp>0.&&length(streak)<.004){vec3 n=(texture2D(image,v+vec2(px.x,0.)).rgb+texture2D(image,v-vec2(px.x,0.)).rgb+texture2D(image,v+vec2(0.,px.y)).rgb+texture2D(image,v-vec2(0.,px.y)).rgb)*.25;c+=clamp((mid.rgb-n)*sharp,-.09,.09);}
        // Squeezed small, a video keeps its light and loses its colour: that comes in blocks of eight. The block lends only its colour, never its
        // light, or dark cloth against snow gets grey squares along its edge.
        if(cheap>0.){vec3 w=vec3(.299,.587,.114),b=texture2D(image,(floor(v/px/8.)+.5)*8.*px).rgb;float y=dot(c,w),d=dot(b,w);c=mix(c,max(vec3(0.),y+(b-d)*min(1.,y/max(d,.002))),cheap*.75);}
        c=max(c,0.)*gain*(1.-.2*r2*r2);
        c=view(c/(1.+max(vec3(0.),c-.92)*.5));
        float y=dot(c,vec3(.299,.587,.114));
        if(hdr>0.){c+=(c*(1.-y)*(1.-y)*.75-c*smoothstep(.72,1.,y)*.07)*hdr;y=dot(c,vec3(.299,.587,.114));}
        c=mix(vec3(y),c,grade.y);
        c=(c-.52)*grade.x+.52;
        if(grade.w>0.)c+=mix(vec3(-.05,.0,.06),vec3(.05,.012,-.04),smoothstep(.2,.85,y))*grade.w;
        c=grade.z+c*(1.-grade.z);
        if(grain>0.){float g=h(gl_FragCoord.xy+seed)+h(gl_FragCoord.yx+seed*1.7+31.)-1.;c+=g*grain*(1.15-y*.7);}
        if(cheap>0.){float n=mix(90.,26.,cheap);c=floor(c*n+.25+.5*h(floor(v/px)+seed))/n;}
        gl_FragColor=vec4(clamp(c,0.,1.),1.);
      }`});
  const draw=(material,to)=>{quad.material=material;gl.setRenderTarget(to);gl.render(scene2,flat);gl.setRenderTarget(null);};
  let atlas,sheet,tiles=[],key='',keyed='',o,clock=0;
  const thenQ=new T.Quaternion(),thenP=V();let before=false;
  function ready(s,quality){
    gl.getDrawingBufferSize(size);const screen=size.x/size.y,k=[s.camera,s.lens,s.stable,s.zoom,s.frame,size.x,size.y,quality,s.self?.fov,s.self?.bend,s.rows].join();if(k===key)return;const moving=!!s.self&&keyed===[size.x,size.y].join();keyed=s.self?[size.x,size.y].join():'';key=k;
    o=s.self?SELFIE.optics(s.self,screen):CAM.optics(s,screen);tiles=plan(o);shared.lens.value.set(o.w,o.h,o.k,0);shared.bend.value.set(o.ax,o.ay);shared.box.value.fromArray(o.box);
    // An old phone films small and the picture is blown up afterwards.
    const small=s.rows?Math.min(1,s.rows/Math.min(size.x,size.y)):1,sx=Math.max(8,Math.round(size.x*small)),sy=Math.max(8,Math.round(size.y*small));
    // As many pixels as the middle of the picture needs, within what the chip can take.
    const cols=tiles.length>3?3:tiles.length,rows=Math.ceil(tiles.length/cols),need=Math.min(size.x,sx*1.6)*o.box[0]/2/(o.w*o.ax)*(tiles.length>1?.85:1)*(CAM.LENS[s.lens].kind==='planet'||s.self?.fov>200?1.6:1);
    let w=Math.max(...tiles.map(t=>t.r-t.l))*need,h=Math.max(...tiles.map(t=>t.t-t.b))*need;
    const most=size.x*size.y*(tiles.length>2?2.2:1.5)*quality*quality,shrink=Math.min(1,Math.sqrt(most/(w*h*tiles.length)),gl.capabilities.maxTextureSize/(w*cols),gl.capabilities.maxTextureSize/(h*rows));
    w=Math.max(16,Math.floor(w*shrink));h=Math.max(16,Math.floor(h*shrink));
    if(s.self){const n=64;w=Math.min(Math.ceil(w/n)*n,Math.floor(gl.capabilities.maxTextureSize/cols));h=Math.min(Math.ceil(h/n)*n,Math.floor(gl.capabilities.maxTextureSize/rows));} // a slow zoom would otherwise ask for new memory on every picture
    if(!atlas){
      atlas=new T.WebGLRenderTarget(w*cols,h*rows,{samples:Math.min(4,gl.capabilities.maxSamples),colorSpace:T.SRGBColorSpace,depthTexture:new T.DepthTexture(w*cols,h*rows,T.UnsignedIntType)});
      sheet=new T.WebGLRenderTarget(sx,sy,{type:T.HalfFloatType,depthBuffer:false});
    }
    atlas.setSize(w*cols,h*rows);sheet.setSize(sx,sy);atlas.scissorTest=true;
    const u=bent.uniforms;u.grid.value.set(cols,rows);u.count.value=tiles.length;u.texel.value.set(.6/w,.6/h);u.shape.value=o.shape;
    tiles.forEach((t,i)=>{t.x=i%cols*w;t.y=Math.floor(i/cols)*h;t.w=w;t.h=h;u.face.value[i].setFromMatrix4(m.makeRotationFromQuaternion(q.copy(t.q).invert()));u.edge.value[i].set(t.l,t.b,t.r,t.t);});
    if(!moving)before=false;
  }
  /* riders: as in makeLens, you first. `amount` is how much shutter blur the ride allows, 0 to 1. `dust` is the snow in the air, whose flakes are sized for a flat lens.
     `rate` is how fast time runs. Asked for 24 or 30 frames a second it holds each picture until the next is due. */
  function render(scene,cam,s,mem,amount,riders=[],dt=1/60,{cut=false,quality=1,dust=null,rate=1,open:held=null}={}){
    ready(s,quality);mem.owed+=dt;mem.since+=dt;
    const hold=s.fps&&!cut&&dt>0&&before&&mem.owed<1/s.fps-.003;
    if(!hold){
      mem.owed=s.fps&&mem.owed<2/s.fps?Math.max(0,mem.owed-1/s.fps):0;
      const near=.045,far=900,shadows=gl.shadowMap.autoUpdate,flake=dust?.material.size,low=CAM.MOUNTS[s.mount].group==='On your gear'; // down by the snow the flakes are close, so keep them small
      eye.position.copy(cam.position);
      tiles.forEach((t,i)=>{
        eye.near=near;eye.far=far;eye.projectionMatrix.makePerspective(t.l*near,t.r*near,t.t*near,t.b*near,near,far);eye.projectionMatrixInverse.copy(eye.projectionMatrix).invert();
        eye.quaternion.copy(cam.quaternion).multiply(t.q);eye.updateMatrixWorld();
        if(dust)dust.material.size=flake*(low?.4:.89)*t.h/(t.t-t.b)/size.y;
        atlas.viewport.set(t.x,t.y,t.w,t.h);atlas.scissor.set(t.x,t.y,t.w,t.h);
        gl.shadowMap.autoUpdate=shadows&&!i;gl.setRenderTarget(atlas);gl.render(scene,eye);
      });
      gl.shadowMap.autoUpdate=shadows;if(dust)dust.material.size=flake;gl.setRenderTarget(null);
      const u=bent.uniforms;u.image.value=atlas.texture;u.depth.value=atlas.depthTexture;u.range.value.set(near,far);u.wet.value=s.wet?mem.wet:0;
      draw(bent,sheet);
      const f=finish.uniforms,L=s.grade||CAM.LOOK[s.look],lapse=mem.since,open=held??CAM.shutter(s)*rate; // a replay can set the shutter for the whole video
      mem.since=0;clock=(clock+17.31)%997;
      f.image.value=sheet.texture;f.px.value.set(1/sheet.width,1/sheet.height);f.cheap.value=s.cheap||0;f.shape.value=size.x/size.y;f.seed.value=clock;
      f.reach.value=!cut&&before&&lapse>0?amount*Math.min(1.2,open/lapse):0;if(f.reach.value<.01)f.reach.value=0;
      f.now.value.setFromMatrix4(m.makeRotationFromQuaternion(cam.quaternion));f.then.value.setFromMatrix4(m.makeRotationFromQuaternion(q.copy(thenQ).invert()));f.moved_.value.subVectors(cam.position,thenP);
      movers.set(riders,cam.position);
      // Set the camera warmer than the light and the picture turns orange, cooler and it turns blue.
      const warm=s.wb?clamp((s.wb-5600)/5600,-.6,.8):0,e=2**(s.ev*.7);
      f.gain.value.set(e*L.tint[0]*(1+.34*warm),e,e*L.tint[1]*(1-.42*warm));
      f.grade.value.set(L.c,L.s,L.lift,L.split||0);f.hdr.value=s.grade?s.grade.open:s.look==='hdr'?1:0;
      f.sharp.value={low:0,medium:.55,high:1.5}[s.sharp];f.grain.value=.012*Math.sqrt(s.iso/100)-.006;f.rim.value=CAM.LENS[s.lens].kind==='flat'?0:.0035;
      thenQ.copy(cam.quaternion);thenP.copy(cam.position);before=true;movers.keep(riders);
    }
    draw(finish,null);
  }
  return {render,optics:()=>o,count:()=>tiles.length,forget(){before=false;}};
}
