/* How a rider's head and eyes move, for the helmet view.
   The whole run is worked out once, when the view opens, and then read back by distance. That gives the camera real
   anticipation (it can look ahead of the body) and keeps scrubbing exact: the same moment always gives the same picture.
   - The neck looks into a spin before the body gets there, then holds the landing while the body finishes underneath.
   - Head and eyes steady the view: only part of a lean, ramp or cork reaches the picture.
   - Eyes jump between points instead of sliding, and the head drifts a little as you breathe.
   - Snow buzzes through the skis, goes quiet in the air, and a landing drops the head and nods it. */
import * as T from './vendor/three-0.170.0.module.min.js';
import {perform,RUN,gaze,pace} from './rider.js';
const V=(...p)=>new T.Vector3(...p),TAU=Math.PI*2,{clamp,smoothstep}=T.MathUtils;
const STEP=.15,ZERO=V(),UP=V(0,1,0),FWD=V(0,0,1),turn=new T.Quaternion(),tip=new T.Euler();

/* Where the rider is on the slope at distance d. */
export const along=(o,d)=>o.climb?20-d:o.halt?Math.min(d,11+(o.halt-11)*(1-Math.exp(-Math.max(0,d-11)/3))):d;

/* A rotation that grows steadily, read from `at` (radians so far) and turned into where the eyes are. */
function eyes(at,hold){
  const out=[],sign=i=>Math.abs(at[i]-at[i-1])>1e-4?Math.sign(at[i]-at[i-1]):0;let round=gaze(0,at[0]/TAU,at[0]/TAU);
  out[0]=round*TAU;
  for(let i=1;i<at.length;){
    let j=i;while(j<at.length&&sign(j)===sign(i))j++;
    const a=at[i-1]/TAU,b=at[j-1]/TAU,base=round-gaze(a,a,b,hold);
    // Facing the hill is the same picture whichever way round you count it, so keep counting from the last one.
    for(let k=i;k<j;k++)out[k]=(base+gaze(at[k]/TAU,a,b,hold))*TAU;
    round=out[j-1]/TAU;i=j;
  }
  return out;
}
/* Blur along the run, looking equally back and ahead, so nothing lags behind the action. */
function soft(list,sigma,add,start,done){
  const w=Math.ceil(sigma*2.5);
  return list.map((_,i)=>{const s=start(i);let sum=0;
    for(let k=-w;k<=w;k++){const g=Math.exp(-k*k/(2*sigma*sigma));add(s,list[clamp(i+k,0,list.length-1)],g);sum+=g;}
    return done(s,sum);});
}

/* `aim(m,d,o,eye)` gives the direction, in the world, that the rider wants to look. */
export function bakeHead(r,hill,m,aim){
  const v=pace(m),n=Math.ceil((RUN[m.kind]||30)/STEP)+2,raw=[],yaw=[],flip=[];
  hill.updateWorldMatrix(true,false);
  const slope=hill.getWorldQuaternion(new T.Quaternion()),flat=slope.clone().invert(),last=new T.Quaternion();
  const look=new T.Matrix4(),axis=V((m.flip<0?-1:1)*(m.sw?-1:1),0,0);
  for(let i=0;i<n;i++){
    const d=i*STEP,o=perform(r,m,d,d/v);
    r.root.position.x=o.x;r.root.position.z=along(o,d);r.head.updateWorldMatrix(true,false);
    const eye=r.head.localToWorld(V(0,.005*r.H,.074*r.H)),want=aim(m,d,o,eye);
    const q=flat.clone().multiply(new T.Quaternion().setFromRotationMatrix(look.lookAt(ZERO,want,UP)));
    // Take the turn out of the body's rotation and what is left is the flip, cork or ramp.
    const over=r.spin.quaternion.clone().multiply(turn.setFromAxisAngle(UP,-o.yaw));
    if(over.dot(last)<0)over.set(-over.x,-over.y,-over.z,-over.w);
    last.copy(over);const s=Math.hypot(over.x,over.y,over.z);
    if(m.flip&&s>.5)axis.set(over.x,over.y,over.z).normalize().multiplyScalar(axis.dot(over)<0?-1:1);
    yaw.push(o.yaw);flip.push(2*Math.atan2(over.x*axis.x+over.y*axis.y+over.z*axis.z,over.w));
    raw.push({eye,spine:V(0,1,0).transformDirection(r.head.parent.matrixWorld),chest:V(0,0,1).transformDirection(r.head.parent.matrixWorld),q,over,axis:axis.clone(),o});
  }
  for(let i=1;i<n;i++)flip[i]+=Math.round((flip[i-1]-flip[i])/TAU)*TAU;
  // Backflips: head back, find the snow early. Front flips: chin tucked, the landing shows up late.
  const round=eyes(yaw,m.kind==='rail'?.94:undefined),over=m.flip?eyes(flip,m.flip<0?.84:.92):null;
  const steady=new T.Quaternion();
  const q=raw.map(({q,over:tilt,o,axis},i)=>{
    const lean=turn.setFromAxisAngle(FWD,(o.air?0:o.roll)*.32).clone();
    const body=over?new T.Quaternion().setFromAxisAngle(axis,over[i]):steady.identity().clone().slerp(tilt,m.cork?.55:m.kind==='pipe'?.68:.3);
    // Riding or landing backwards on skis, the neck runs out before the hill is dead centre.
    const neck=round[i]-yaw[i],short=r.board||m.kind==='skin'?0:Math.sign(neck)*clamp(Math.abs(neck)-2.75,0,.4);
    const out=slope.clone().multiply(lean).multiply(body).multiply(turn.setFromAxisAngle(UP,round[i]-short)).multiply(q);
    if(!over)return out;
    // Upside down there is nothing to look over, so the head stays within reach of the chest.
    const rest=slope.clone().multiply(tilt).multiply(turn.setFromAxisAngle(UP,yaw[i])).multiply(q),bend=out.angleTo(rest);
    const under=smoothstep(1-Math.cos(flip[i]),.25,1.1);
    return bend>1.2?out.slerp(rest,(1-1.2/bend)*under):out;
  });
  const sec=STEP/v,smooth=(s)=>Math.max(.6,s/sec);
  const heads=soft(q,smooth(.06),(s,x,g)=>{const k=s.dot(x)<0?-g:g;s.x+=x.x*k;s.y+=x.y*k;s.z+=x.z*k;s.w+=x.w*k;},
    i=>{const s=q[i].clone();s.set(s.x*1e-6,s.y*1e-6,s.z*1e-6,s.w*1e-6);return s;},s=>s.normalize());
  // Looking over a shoulder, a real head cranes up and out past it. Without this the jacket fills the picture.
  const crane=raw.map(({eye,chest,spine},i)=>{
    const to=V(0,0,-1).applyQuaternion(heads[i]),k=smoothstep(chest.angleTo(to),.9,1.8)*r.H;
    return eye.addScaledVector(to,.15*k).addScaledVector(spine,.13*k);
  });
  const seat=soft(crane,smooth(.035),(s,x,g)=>s.addScaledVector(x,g),()=>V(),(s,w)=>s.divideScalar(w));
  const buzz=soft(raw.map(({o})=>o.air||m.kind==='skin'?0:o.grind?.3:.4+.6*Math.min(1,o.spray)),smooth(.03),(s,x,g)=>{s.v+=x*g;},()=>({v:0}),(s,w)=>s.v/w);
  const hits=[];let top=0;
  raw.forEach(({o},i)=>{
    if(o.air)top=Math.max(top,o.y);
    else{if(i&&raw[i-1].o.air)hits.push({t:i*sec,k:clamp((top-o.y)/1.9,.15,1)});top=o.y;}
  });
  return {r,m,heads,seat,buzz,hits,v};
}

/* Small eye movements: rest on a point, then flick to the next. */
const spot=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return (x-Math.floor(x))*2-1;};
const flick=(t,seed)=>{const i=Math.floor(t/.62);return T.MathUtils.lerp(spot(i-1+seed),spot(i+seed),smoothstep(t/.62-i,0,.13));};

/* What the snow and your own breathing do to a head that is trying to hold still. Shared by the trick lessons and Free Ride.
   `hits` are landings: s seconds ago, k how hard (0 to 1). `buzz` is snow under the skis, `step` the phase of a walk. `much` scales all of it. */
export function shake(cam,{t,buzz=0,hits=[],step=0,calm=false,much=1}){
  let drop=0,nod=0;
  for(const {s,k} of hits)if(s>0&&s<1.2){drop+=k*.075*Math.exp(-6*s)*Math.sin(11*s);nod+=k*.13*Math.exp(-7*s)*Math.sin(12*s);}
  cam.position.y+=much*(-drop+buzz*.004*(Math.sin(t*47)+.6*Math.sin(t*71+1))+Math.abs(Math.sin(step))*.022*(step?1:0));
  const g=(calm?.35:1)*much;
  tip.set(
    -nod*g+g*(.009*Math.sin(t*2.1)+.011*flick(t,0)+buzz*.0032*(Math.sin(t*53)+.7*Math.sin(t*37+2))),
    g*(.013*Math.sin(t*1.37+1)+.02*flick(t,50)+buzz*.002*Math.sin(t*43+.5)),
    calm?0:much*(.008*Math.sin(t*1.7+.4)+buzz*.0026*Math.sin(t*41+1.3)+(step?.014*Math.sin(step):0)),'YXZ');
  cam.quaternion.multiply(turn.setFromEuler(tip));
}
/* Puts the camera where the eyes are at distance d. `calm` keeps the horizon level and only moves the head. */
export function wearHead(cam,run,d,calm){
  const {heads,seat,buzz,hits,v,m}=run,f=clamp(d/STEP,0,heads.length-1.001),i=Math.floor(f),k=f-i,t=d/v;
  cam.position.lerpVectors(seat[i],seat[i+1],k);
  if(!calm)cam.quaternion.slerpQuaternions(heads[i],heads[i+1],k);
  shake(cam,{t,buzz:T.MathUtils.lerp(buzz[i],buzz[i+1],k),hits:hits.map(h=>({s:t-h.t,k:h.k})),step:m.kind==='skin'?t*3.4:0,calm});
}
