/* Clothes rest on the body under them. The body is a few rounded limbs (anatomy.js), and every point of cloth that would end up inside one is moved out
   to just above it, however the rider bends. It is worked out by the graphics card for each point on its own, so it costs the game itself almost nothing. */
import { Vector3, Vector4 } from './vendor/three-0.170.0.module.min.js';
/* Four rows of numbers a limb: its two ends with the half width there, then which way is sideways and which way is forward, with the half depth. All in the body's own space.
   They are kept in order trunk, left arm, right arm, left leg, right leg, so the cloth knows whose limb it meets. */
const PART = b => b < 2 || b > 9 ? 0 : b < 6 ? 3 + b % 2 : 1 + b % 2;
export function restOn(limbs, H) {
  const list = limbs.map(l => ({ ...l, part: PART(l.bone) })).filter(l => !(l.bone === 1 && l.ra[0] < .04 * H && !l.a[0])).sort((a, b) => a.part - b.part), rows = list.flatMap(() => [new Vector4(), new Vector4(), new Vector4(), new Vector4()]), v = new Vector3();
  const first = [0, 1, 2, 3, 4, 5].map(p => list.filter(l => l.part < p).length);
  return { n: list.length, first, limb: { value: rows }, press: { value: Array.from({ length: 10 }, () => new Vector4()) }, settle(bones) {
    list.forEach((l, i) => { const b = bones[l.bone], q = b.quaternion, r = rows, k = i * 4;
      v.fromArray(l.a).applyQuaternion(q).add(b.position); r[k].set(v.x, v.y, v.z, l.ra[0]); v.fromArray(l.b).applyQuaternion(q).add(b.position); r[k + 1].set(v.x, v.y, v.z, l.rb[0]);
      v.set(1, 0, 0).applyQuaternion(q); r[k + 2].set(v.x, v.y, v.z, l.ra[1]); v.set(0, 0, 1).applyQuaternion(q); r[k + 3].set(v.x, v.y, v.z, l.rb[1]); });
  } };
}
/* How far cloth keeps off the skin, and how softly it settles there, in body heights. `lean` moves the middle of a limb towards its back, for cloth that lies over the front of it. */
export const REST = `
#ifdef LIMBS
uniform vec4 limb[LIMBS*4],press[10];uniform int first[6];vec4 near_=vec4(0.,0.,0.,1e3);
void lift(inout vec3 p,inout vec3 up,int i,float much,float off,float lean){
  if(much<.01)return;vec4 A=limb[i*4],B=limb[i*4+1],X=limb[i*4+2],Z=limb[i*4+3];vec3 ab=B.xyz-A.xyz,ap=p-A.xyz;float l=length(ab),h=dot(ap,ab)/(l*l),t=clamp(h,0.,1.);
  float rx=mix(A.w,B.w,t)+off,rz=mix(X.w,Z.w,t)+off;vec3 d=ap-ab*t,axis=ab/l;float over=dot(d,axis);
  vec3 q=vec3(dot(d,X.xyz)/rx,over/min(rx,rz),dot(d,Z.xyz)/rz);                 // now the limb is a ball one across
  float off_=(length(q)-1.)*min(rx,rz);if(off_<near_.w)near_=vec4(-normalize(d+1e-6),off_);
  vec3 from=vec3(0.,0.,-lean),u=q-from;float far=length(u);if(far>1.9+lean)return;u/=max(far,1e-4);
  float b=dot(q,u),out_=-b+sqrt(max(0.,b*b+1.-dot(q,q)));                                 // how much further to the surface, that way
  float s=dot(q,q)<1.?out_:(1.-length(q)),k=.16;s=s<-k?0.:s<k?(s+k)*(s+k)/(4.*k):k+(s-k)*.88;
  vec3 go=(X.xyz*u.x*rx+Z.xyz*u.z*rz+axis*u.y*min(rx,rz))*s*much;p+=go;up+=go; }
// A pole that lies against the clothes sinks into the cloth and never comes out through it: cloth in its way gives, towards the body.
void poles(inout vec3 p){ for(int i=3;i<5;i++){ vec4 A=press[i*2],B=press[i*2+1];if(B.w<.01||near_.w>99.)continue;vec3 ab=B.xyz-A.xyz,d=p-A.xyz;d-=ab*clamp(dot(d,ab)/dot(ab,ab),0.,1.);
  float b=dot(d,near_.xyz),k=b*b-dot(d,d)+A.w*A.w;if(k<=0.)continue;float s=sqrt(k)-b;if(s>0.)p+=near_.xyz*s*B.w*smoothstep(.055,.03,s/tall); } }
vec3 rest(inout vec3 p,float coat_){ float H=tall;vec3 up=vec3(0.);int side=position.x>0.?0:1;
  if(DRAPED<0.){ float d=wear.x,bent=smoothstep(.1,.7,folded());p+=normalize(limb[1].xyz-limb[0].xyz)*H*.05*bent*smoothstep(-.1,-.045,cut.y);
    for(int i=first[0];i<first[1];i++)lift(p,up,i,1.-smoothstep(.2,.6,d),.004*H,0.);
    for(int i=first[3+side];i<first[4+side];i++)lift(p,up,i,1.,.004*H,0.);
    // Bent right up, the seat and the back of the knee would stick out as a corner. Cloth there is drawn in until it hangs round the joint.
    // Under the jacket they lie closer still, and the waistband is pulled up a little, so neither comes through and no gap opens between the two.
    float in_=smoothstep(over-.03,over+.03,cut.y),slack=near_.w-mix(mix(.028,.055,smoothstep(.5,1.6,d)),.01,in_)*H;if(slack>0.)p+=near_.xyz*slack*mix(.75,.9,in_)*bent;
  } else { float s=wear.z,d=wear.x,body=1.-s*smoothstep(.1,.45,d);
    // Folded forward, the skirt of the jacket would stand out behind like a tail. It drops by its own weight instead, until it lies on the seat and the thighs.
    vec3 down_=normalize(limb[0].xyz-limb[1].xyz);float skirt=(1.-s)*(1.-coat_)*smoothstep(.05,-.09,cut.y),bent=1.-clamp(dot(down_,fall),0.,1.);
    p+=(fall-down_*.6)*skirt*bent*H*.11*(1.-.6*clamp(air.z,0.,1.));
    for(int i=first[1+side];i<first[2+side];i++)lift(p,up,i,s,.004*H,0.);
    // Things that touch the jacket: a fist in the pocket bulges it, skis on the shoulder press it flat. Two ends each, how thick, and how much.
    for(int i=0;i<3;i++){vec4 A=press[i*2],B=press[i*2+1];if(B.w<.01)continue;vec3 ab=B.xyz-A.xyz,d_=p-A.xyz;d_-=ab*clamp(dot(d_,ab)/dot(ab,ab),0.,1.);float l=length(d_)+1e-5;if(l<A.w)p+=d_/l*(A.w-l)*B.w*body;}
#ifdef COAT
    // An open jacket lies on whatever it falls against: the shirt, both arms, the legs down to the boots, and itself once it has dropped over the chest.
    float up_y=dot(p-limb[0].xyz,normalize(limb[1].xyz-limb[0].xyz))/H,over_=smoothstep(.18,.27,up_y)*coat_;
#ifndef SLEEVELESS
    // Compress the inside of each upper sleeve before it can cross the open zipper.
    // Use the moving shoulder line so the constraint follows the chest in a turn.
    if(s>.45 && d<.96){
      vec3 a=limb[first[1+side]*4].xyz,b=limb[first[2-side]*4].xyz;
      vec3 axis=normalize(a-b+1e-6);
      float gap=dot(p-(a+b)*.5,axis),room=.075*H-gap;
      p+=axis*max(0.,room)*smoothstep(.45,.85,s)*(1.-smoothstep(.65,.96,d));
    }
    for(int i=first[1];i<first[3];i++)lift(p,up,i,coat_,.018*H,0.);
#endif
    for(int i=first[3];i<first[5];i++)lift(p,up,i,coat_,.03*H,0.);
    for(int i=first[0];i<first[1];i++)lift(p,up,i,body,mix(.018,.03,over_)*H,0.);
    poles(p);return up/(.04*H);
#endif
    for(int i=first[0];i<first[1];i++)lift(p,up,i,body,.004*H,0.);
    // The thighs push the skirt out, but only so far: on a big rider sitting down it would be hauled right up over the lap. There the lap stays in front.
    vec3 was=p,up_=up;for(int i=first[3];i<first[5];i++)lift(p,up,i,1.-s,.028*H,.7);
    float far_=smoothstep(.09,.04,length(p-was)/H);p=mix(was,p,far_);up=mix(up_,up,far_);
    float slack=near_.w-.05*H;if(slack>0.)p+=near_.xyz*slack*.7*skirt*smoothstep(0.,.3,bent);
  }
  poles(p);return up/(.04*H); }
#endif
`;
