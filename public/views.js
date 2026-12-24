/* Cameras for Free Ride: first person, near, middle and far. `look` is where you are turning your eyes with the
   arrows or the mouse: a is left and right, e is up and down. */
import * as T from './vendor/three-0.170.0.module.min.js';
import {gaze} from './rider.js';
import {shake} from './headcam.js';
export const VIEWS=['eye','near','mid','far'];
const clamp=T.MathUtils.clamp, ease=(v,to,k,dt)=>v+(to-v)*(1-Math.exp(-k*dt));
//            back  up   aim ahead, aim height, follow speed, lens
const SHOT={near:[3.5,1.35,4,1.1,17,54], mid:[6,2.15,5,1.15,10,48], far:[11.5,4.3,7,1,9,46]};

export function makeLook(){
  const look={a:0,e:0,x:0,y:0,idle:9};
  look.turn=(da,de,eye)=>{look.a+=da;look.e+=de;look.idle=0;look.limit(eye);};
  look.limit=(eye,foot)=>{if(eye&&!foot)look.a=clamp(look.a,-1.75,1.75);look.e=clamp(look.e,eye?-1:-.32,eye?.8:.95);};
  look.step=(dt,p,eye)=>{
    dt=Math.max(0,dt);
    if(look.x||look.y)look.turn(-look.x*(eye?2.6:2)*dt,look.y*1.1*dt,eye&&!p.foot);
    else look.idle+=dt;
    look.limit(eye,p.foot);
    if(Math.abs(look.a)>Math.PI)look.a-=Math.sign(look.a)*2*Math.PI;
    // Riding, the eyes come back to the line by themselves. Standing or walking, they stay where you put them.
    if(!p.foot&&!look.drag&&p.v>1.5&&look.idle>(eye?.12:.8)){look.a=ease(look.a,0,eye?6:3,dt);look.e=ease(look.e,0,eye?6:3,dt);}
  };
  return look;
}
// Where the chase cameras stand and what they aim at, in world metres.
export function chase(view,p,course,ground,x,lastAir,look,tall,steady=false){
  const [back0,up,ahead,aimY,k,lens]=SHOT[view]||SHOT.mid, fast=Math.min(1,p.v/24), bend=Math.atan(course.bend(p.s));
  const close=p.foot?.72:1, flat=(back0*close+(tall?.4:0)+fast*1.5*back0/6+Math.min(3,lastAir*.55)), back=flat*Math.cos(look.e);
  const way=bend+(p.foot?0:p.turn*.4)+look.a, lead=ahead*(p.foot?.3:1)*clamp(1-Math.abs(look.a)/1.1,0,1), sl=course.pitch(p.s+4);
  const ez=p.s-Math.cos(way)*back, ex=x-Math.sin(way)*back;
  let ey=p.y-sl*back*Math.cos(look.a)*.75+up*close+lastAir*.12+Math.sin(look.e)*flat;
  const dip=steady?0:clamp(p.shock,-.6,1)*.09+p.impact*.09-p.ripple*.9;
  ey-=dip;
  ey=Math.max(ey,ground(ez,ex-course.centre(ez))+.7+Math.min(.4,up*.2));
  return {eye:[ex,ey,ez],at:[x+Math.sin(way)*lead,p.y+sl*lead+aimY-dip*.35-Math.min(2.4,lastAir*.42),p.s+Math.cos(way)*lead],k,fov:lens+(tall?12:0)+fast*7};
}
/* Through the goggles, live. Same neck, landings and snow chatter as the trick lessons, except those know the whole trick in
   advance. Here the landing is a guess from how fast you are turning and how long is left in the air. */
const V=(...a)=>new T.Vector3(...a), TAU=2*Math.PI, X=V(1,0,0), Y=V(0,1,0), Z=V(0,0,1), axis=V(), to=V(), spine=V(), chest=V(), q=new T.Quaternion(), eye=new T.Quaternion(), AROUND=new T.Quaternion().setFromAxisAngle(Y,Math.PI);
export const eyes=()=>({neck:0,lead:0,down:0,end:0,air:false,t:0,hit:null});
export function firstPerson(cam,r,p,course,look,mem,dt,steady=false){
  dt=Math.max(0,dt);
  const air=p.surface==='air'&&!p.slip, bend=Math.atan(course.bend(p.s));
  mem.t+=dt;if(mem.hit)mem.hit.s+=dt;
  if(mem.air&&!air)mem.hit={s:.001,k:clamp(p.impact,.15,1)};
  let want;
  if(air){
    const at=p.yaw/TAU, from=p.startYaw/TAU, guess=at+p.spin*Math.max(0,p.left-.1)/TAU;
    if(!mem.air||Math.abs(guess-mem.end)>.34)mem.end=Math.round(guess*2)/2; // change your mind only when the guess is clearly off
    want=gaze(at,from,mem.end)*TAU;
  }else want=p.foot?p.yaw:p.turn+clamp(p.rate*.4,-.45,.45);
  mem.air=air;
  // The neck moves relative to the body, so it never lags behind a spin. Facing the same way counts as the same, however many turns ago.
  let neck=want-p.yaw;neck-=Math.round(neck/TAU)*TAU;
  mem.neck-=Math.round((mem.neck-neck)/TAU)*TAU;
  mem.neck=ease(mem.neck,neck,air?16:9,dt);
  const tilt=p.foot?0:Math.atan(course.pitch(p.s+3)), over=Math.abs(p.pitch);
  mem.down=ease(mem.down,(air?-.34:p.foot?-.14:-.27)+tilt*(air?.8:1),6,dt);
  eye.setFromAxisAngle(Y,bend);
  if(air)eye.multiply(q.setFromAxisAngle(axis.set(Math.cos(p.axis),0,Math.sin(p.axis)),p.pitch*T.MathUtils.lerp(.55,1,T.MathUtils.smoothstep(over,1.2,2.2))));
  else if(!steady)eye.multiply(q.setFromAxisAngle(Z,(p.rail?-p.tip*.34:-p.edge*.85)*.32));
  eye.multiply(q.setFromAxisAngle(Y,(p.foot?0:p.yaw+mem.neck)+look.a)).multiply(AROUND).multiply(q.setFromAxisAngle(X,mem.down+look.e));
  cam.quaternion.copy(eye);
  r.head.updateWorldMatrix(true,false);
  cam.position.copy(r.head.localToWorld(to.set(0,.005*r.H,.074*r.H)));
  // Looking over a shoulder, a head cranes up and out past it, or the jacket fills the picture.
  const m=r.head.parent.matrixWorld;to.set(0,0,-1).applyQuaternion(eye);
  const k=T.MathUtils.smoothstep(chest.set(0,0,1).transformDirection(m).angleTo(to),.9,1.8)*r.H;
  cam.position.addScaledVector(to,.15*k).addScaledVector(spine.set(0,1,0).transformDirection(m),.13*k);
  if(!steady){
    cam.position.y+=p.ripple*.42;
    cam.rotateZ(clamp(p.runners[0].y-p.runners[1].y,-.02,.02)*.19);
    shake(cam,{t:mem.t,buzz:air||p.foot?0:p.buzz,hits:mem.hit?[mem.hit]:[],step:p.foot&&p.v>.2?p.stride:0});
  }
  cam.updateMatrixWorld();
}

// Limit the exposure to the periphery. The rider, takeoff and balance
// marker stay sharp. No render target is needed at walking speed.
export function exposure(p,steady=false){
  if(steady||p.foot||p.fix)return 0;
  return clamp((p.v-7)*.034+Math.abs(p.rate)*.13+Math.abs(p.spin)*.025+p.impact*.24,0,.94);
}
export function makeLens(gl){
  const size=new T.Vector2(), screen=new T.Scene(), camera=new T.OrthographicCamera(-1,1,1,-1,0,1);
  const uniforms={image:{value:null},amount:{value:0},pan:{value:0}};
  const material=new T.ShaderMaterial({
    uniforms,depthTest:false,depthWrite:false,
    vertexShader:`varying vec2 v;
      void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
    fragmentShader:`uniform sampler2D image;
      uniform float amount, pan;
      varying vec2 v;
      void main(){
        vec2 d=v-vec2(.5,.51);
        float peripheral=smoothstep(.20,.66,length(d));
        vec2 smear=(d*.034+vec2(pan*.009,0.))*peripheral*amount;
        vec3 col=texture2D(image,v).rgb*.28;
        col+=.23*(texture2D(image,v+smear*.5).rgb+texture2D(image,v-smear*.5).rgb);
        col+=.13*(texture2D(image,v+smear).rgb+texture2D(image,v-smear).rgb);
        gl_FragColor=vec4(col,1.);
        #include <colorspace_fragment>
      }`
  });
  screen.add(new T.Mesh(new T.PlaneGeometry(2,2),material));
  let target;
  return (scene,cam,amount,pan)=>{
    if(amount<.02){gl.render(scene,cam);return;}
    gl.getDrawingBufferSize(size);
    if(!target)target=new T.WebGLRenderTarget(size.x,size.y,{samples:Math.min(2,gl.capabilities.maxSamples)});
    target.setSize(size.x,size.y);
    gl.setRenderTarget(target);
    gl.render(scene,cam);
    gl.setRenderTarget(null);
    uniforms.image.value=target.texture;
    uniforms.amount.value=amount;
    uniforms.pan.value=clamp(pan,-1,1);
    gl.render(screen,camera);
  };
}
