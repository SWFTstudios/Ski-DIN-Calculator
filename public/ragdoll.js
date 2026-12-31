/* A body that obeys physics. While you ride, your pose is worked out from what you do. In a crash nothing holds it: fifteen joints with real
   weights, tied together by bones, thrown with the speed and spin you had and stopped only by what they hit. Snow, trees, towers, rails and
   people all push back on whichever part meets them, so no two falls look the same.
   Points are [x across the hill, y up, z down the hill], in metres. The live points are kept beside the rider state in `p.sim`; `p.doll`
   holds them as plain numbers measured from the rider, which is what gets drawn, recorded and sent to friends. */
export const POINTS=['hipL','hipR','shL','shR','head','elL','elR','haL','haR','knL','knR','ftL','ftR','tpL','tpR'];
export const [HL,HR,SL,SR,HD,EL,ER,WL,WR,KL,KR,FL,FR,TL,TR]=POINTS.keys();
const N=POINTS.length, G=9.81;
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
//             hips    shoulders  head  elbows  hands  knees  feet    tips
const MASS=[12,12,    11,11,     5.5,  2.4,2.4, 1.1,1.1, 6,6, 4.2,4.2, .8,.8];
export const THICK =[.12,.12,  .1,.1,     .12,  .05,.05, .05,.05, .065,.065, .08,.08, .02,.02]; // how thick each part is where it lies on the snow
const INV=MASS.map(m=>1/m), KG=MASS.reduce((a,b)=>a+b);
// Someone of 1.78 m standing with soft knees, for a fall that starts before the rider has been drawn.
const STAND=[[.09,.86,-.1],[-.09,.86,-.1],[.18,1.36,.08],[-.18,1.36,.08],[0,1.6,.14],[.32,1.14,.04],[-.32,1.14,.04],[.28,1.04,.28],[-.28,1.04,.28],[.13,.5,.14],[-.13,.5,.14],[.13,.12,-.03],[-.13,.12,-.03],[.13,.06,.57],[-.13,.06,.57]];
export const standing=()=>STAND.map(q=>[...q]);
const gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);

/* `at` is where the joints are now, `vel` the speed of the whole body and `turn` how it is spinning (radians a second about each axis).
   Bone lengths are taken from the rider as drawn, so tall and small riders fall as themselves. */
export function makeDoll(at,vel,turn,{board=false,skis=true}={}){
  const x=at.map(q=>[...q]);if(board)for(const [f,o,t] of [[FL,FR,TL],[FR,FL,TR]]){const e=unit(sub(x[f],x[o]));x[t]=x[f].map((n,k)=>n+e[k]*.45);}
  const mid=middle(x), v=x.map(q=>{const a=q[0]-mid[0],b=q[1]-mid[1],c=q[2]-mid[2];return [vel[0]+turn[1]*c-turn[2]*b,vel[1]+turn[2]*a-turn[0]*c,vel[2]+turn[0]*b-turn[1]*a];});
  const d=(i,j)=>gap(x[i],x[j]), thigh=(d(HL,KL)+d(HR,KR))/2, shin=(d(KL,FL)+d(KR,FR))/2, up=(d(SL,EL)+d(SR,ER))/2, fore=(d(EL,WL)+d(ER,WR))/2, tip=board?.45:.62, sh=d(SL,SR), hip=d(HL,HR);
  const back=Math.sqrt(Math.max(.05,gap(half(x[HL],x[HR]),half(x[SL],x[SR]))**2)), cross=Math.hypot(back,(sh+hip)/2), side=Math.hypot(back,(sh-hip)/2);
  // [a, b, shortest, longest, how firmly]
  const ties=[[HL,HR,hip,hip,1],[SL,SR,sh,sh,1],[HL,SL,side*.93,side*1.02,1],[HR,SR,side*.93,side*1.02,1],[HL,SR,cross*.93,cross*1.04,1],[HR,SL,cross*.93,cross*1.04,1],
    [SL,HD,.2,.34,1],[SR,HD,.2,.34,1],[HL,HD,back+.02,back+.34,.6],[HR,HD,back+.02,back+.34,.6],
    [HL,KL,thigh,thigh,1],[HR,KR,thigh,thigh,1],[KL,FL,shin,shin,1],[KR,FR,shin,shin,1],[SL,EL,up,up,1],[SR,ER,up,up,1],[EL,WL,fore,fore,1],[ER,WR,fore,fore,1],
    // How far knees and elbows fold, and how near a knee comes to the chest.
    [HL,FL,(thigh+shin)*.32,(thigh+shin)*.985,1],[HR,FR,(thigh+shin)*.32,(thigh+shin)*.985,1],[SL,WL,(up+fore)*.34,(up+fore)*.98,1],[SR,WR,(up+fore)*.34,(up+fore)*.98,1],
    [SL,KL,.3,9,.7],[SR,KR,.3,9,.7],[KL,KR,.13,board?.62:.95,.8],[WL,HR,.15,9,.5],[WR,HL,.15,9,.5],[WL,HD,.17,9,.5],[WR,HD,.17,9,.5],[HD,KL,.24,9,.6],[HD,KR,.24,9,.6],
    [KL,TL,Math.hypot(shin,tip)*.84,Math.hypot(shin,tip)*1.03,1],[KR,TR,Math.hypot(shin,tip)*.84,Math.hypot(shin,tip)*1.03,1]];
  // The boot holds the ski square to the shin, give or take what an ankle flexes. On a board both boots stand on one stiff deck, and the "tips" are its two ends.
  if(board){const wide=d(FL,FR);ties.push([FL,FR,wide,wide,1],[FL,TL,tip,tip,1],[FR,TR,tip,tip,1],[TL,TR,wide+2*tip,wide+2*tip,1],[FL,TR,wide+tip,wide+tip,1],[FR,TL,wide+tip,wide+tip,1]);}
  else ties.push([FL,TL,tip,tip,1],[FR,TR,tip,tip,1],[FL,FR,.15,1.15,.8]);
  // Nobody goes quite limp: arms and legs keep pulling back towards half bent, weakly, and less as the fall goes on.
  const tone=[[HL,FL,(thigh+shin)*.74],[HR,FR,(thigh+shin)*.74],[SL,WL,(up+fore)*.7],[SR,WR,(up+fore)*.7]];
  const d_={x,v,ties,tone,board,shin,hung:0,off:[!skis,!skis],t:0,calm:0,hit:0,jolt:0,post:-9,dent:x.map(()=>0),clear:x.map(()=>1),slap:0,wrench:[0,0],twist:[0,0],left:0};if(!skis){unclip(d_,0);unclip(d_,1);}return d_;
}
// A binding lets go: that leg is only a boot from here on.
const TOE=.2;
export function unclip(d,i){
  if(d.board)return;d.off[i]=true;const f=FL+i, t=TL+i, k=KL+i, e=unit(sub(d.x[t],d.x[f]));
  for(const o of d.ties){if(o[0]===f&&o[1]===t)o[2]=o[3]=TOE;if(o[0]===k&&o[1]===t){const l=Math.hypot(d.shin,TOE);o[2]=l*.86;o[3]=l*1.05;}}
  for(let n=0;n<3;n++)d.x[t][n]=d.x[f][n]+e[n]*TOE;d.v[t]=[...d.v[f]];
}
const half=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2];
export function middle(x){const m=[0,0,0];x.forEach((q,i)=>{for(let k=0;k<3;k++)m[k]+=q[k]*MASS[i]/KG;});return m;}
export const speedOf=d=>middle(d.v);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const unit=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
/* Which way the trunk is turned: left along the hips, up the back, and out of the chest. */
export function trunk(x){
  const up=unit(sub(half(x[SL],x[SR]),half(x[HL],x[HR]))), l=sub(x[HL],x[HR]), k=dot(l,up), left=unit([l[0]-up[0]*k,l[1]-up[1]*k,l[2]-up[2]*k]);
  return {left,up,front:cross(left,up)};
}

const STEP=1/240, ROUNDS=6;
/* Moves the body on by `dt`. `world` says what there is to hit:
   ground(z,x) height of the snow; soft(z,x) 0 firm to 1 deep powder; posts [{x,z,r,top}] trees, towers and people; bars [{hit(q,fat)}] the flat tops
   and sides of boxes; rods [{a,b,r}] rails and the posts under them, as round bars from a to b. Whole limbs and skis meet a rod, not only the
   joints, so you can fold over a rail, hang on it, or have a ski jam behind a post. */
// [joint, joint, from, to, how thick]: a ski sticks out both ways past its boot and its tip.
const LIMBS=[[HL,KL,0,1,.075],[HR,KR,0,1,.075],[KL,FL,0,1,.06],[KR,FR,0,1,.06],[HL,SL,0,1,.1],[HR,SR,0,1,.1],[HL,HR,0,1,.11],[SL,SR,0,1,.09],[HD,HD,0,0,.12],[SL,EL,0,1,.05],[SR,ER,0,1,.05],[EL,WL,0,1.1,.045],[ER,WR,0,1.1,.045]], BLADE=[[FL,TL],[FR,TR]];
function against(d,o,push){
  const x=d.x,{a:A,b:B,r}=o,vx=B[0]-A[0],vy=B[1]-A[1],vz=B[2]-A[2],e=vx*vx+vy*vy+vz*vz||1e-9;
  const one=(i,j,from,to,fat)=>{
    const P=x[i],Q=x[j],ux=Q[0]-P[0],uy=Q[1]-P[1],uz=Q[2]-P[2],rx=P[0]-A[0],ry=P[1]-A[1],rz=P[2]-A[2],a=ux*ux+uy*uy+uz*uz||1e-9,f=vx*rx+vy*ry+vz*rz,c=ux*rx+uy*ry+uz*rz,b=ux*vx+uy*vy+uz*vz,den=a*e-b*b;
    let s=clamp(den>1e-7?(b*f-c*e)/den:0,from,to);const t=clamp((b*s+f)/e);s=clamp((b*t-c)/a,from,to);
    const X=rx+ux*s-vx*t,Y=ry+uy*s-vy*t,Z=rz+uz*s-vz*t,l=Math.sqrt(X*X+Y*Y+Z*Z)||1e-6,deep=fat+r-l;if(deep<=0)return;
    const n=[X/l,Y/l,Z/l], p=i===j?1:1-s, q=i===j?0:s, go=.8*deep/Math.max(.02,p*p*INV[i]+q*q*INV[j]);
    for(const [k,w] of [[i,p],[j,q]]){if(!w)continue;const g=go*w*INV[k];for(let m=0;m<3;m++)x[k][m]+=n[m]*g;const had=push[k], by=Math.abs(g);if(!had||by>had[3])push[k]=[...n,Math.max(by,had?.[3]||0)];}
    if(i<KL&&i!==WL&&i!==WR)push.body=o;
  };
  for(const [i,j,from,to,fat] of LIMBS)one(i,j,from,to,fat);
  if(d.board)one(FL,FR,-1,2,.045);else for(const k of [0,1])one(BLADE[k][0],BLADE[k][1],d.off[k]?-.4:-1.15,d.off[k]?1:1.35,.035);
}
export function stepDoll(d,world,dt){
  d.left=Math.min(d.left+dt,.05);
  while(d.left>=STEP-1e-9){d.left-=STEP;step(d,world,STEP);}
}
function step(d,world,h){
  const {x,v}=d, was=x.map(q=>[...q]), before=v.map(q=>[...q]), push=new Float64Array(N), grip=[], m0=middle(v), M=middle(x), n=.3;
  d.t+=h;
  // The hill under the body, as a flat piece with its slope, and the true height under each part of it.
  const gz=(world.ground(M[2]+n,M[0])-world.ground(M[2]-n,M[0]))/(2*n), gx=(world.ground(M[2],M[0]+n)-world.ground(M[2],M[0]-n))/(2*n), nl=1/Math.hypot(gz,1,gx), up=[-gx*nl,nl,-gz*nl];
  const soft=world.soft?.(M[2],M[0])||0, floor=x.map(q=>world.ground(q[2],q[0])), at=x.map(q=>[q[0],q[2]]);
  const near=(world.rods||[]).filter(o=>apart(M,o)<1.9), steel=[];
  const slack=Math.exp(-1.1*d.t-.22*d.hit), carry=soft*.13, wet=[];
  for(const [a,b,l] of d.tone){const q=sub(x[b],x[a]), g=Math.hypot(...q)||1, f=(g-l)*(10+60*slack)*h;for(let k=0;k<3;k++){const w=q[k]/g*f;v[a][k]+=w*INV[a]*2;v[b][k]-=w*INV[b]*2;}}
  for(let i=0;i<N;i++){v[i][1]-=G*h;for(let k=0;k<3;k++)x[i][k]+=v[i][k]*h;}
  for(let r=0;r<ROUNDS;r++){
    for(const [a,b,lo,hi,k] of d.ties)tie(x,a,b,lo,hi,k);
    bends(d);solid(d);
    for(let i=0;i<N;i++){
      const q=x[i], g=floor[i]+gz*(q[2]-at[i][1])+gx*(q[0]-at[i][0]), rest=THICK[i]-carry*(i<5?1:.7), over=(g+rest-q[1])*nl, deep=over-d.dent[i];wet[i]=over;
      if(deep>0){for(let k=0;k<3;k++)q[k]+=up[k]*deep;push[i]+=deep;if(!grip[i])grip[i]=up;}
      if(i>=TL)continue;
      for(const o of world.posts||[]){
        if(q[1]>o.top)continue;const a=q[0]-o.x,b=q[2]-o.z,far=Math.hypot(a,b)||.001,room=o.r+THICK[i]*.85-far;
        if(room>0){d.post=d.t;const e=[a/far,0,b/far];q[0]+=e[0]*room;q[2]+=e[2]*room;push[i]+=room;grip[i]=e;}
      }
      for(const o of world.bars||[]){const e=o.hit(q,THICK[i]);if(e){push[i]+=e[3];grip[i]=e;}}
    }
    for(const o of near)against(d,o,steel);
  }
  // Squeezed between two things a joint may be asked to jump. It gets there over a few steps instead.
  {const m=middle(x), o=middle(was);for(let i=0;i<N;i++){const a=[0,1,2].map(k=>x[i][k]-was[i][k]-m[k]+o[k]), l=Math.hypot(...a), most=15*h;if(l>most)for(let k=0;k<3;k++)x[i][k]-=a[k]*(1-most/l);}}
  // Speeds follow from where everything ended up. What touched something also drags on it: cloth on snow slows you, bark holds harder, edges dig in.
  const tired=.46+.16*Math.max(0,d.t-1.6), touched=steel.some(Boolean), damp=Math.exp(-(.25+2.2*soft*+(grip.some(Boolean)))*h);
  for(let i=0;i<N;i++){
    for(let k=0;k<3;k++)v[i][k]=(x[i][k]-was[i][k])/h;
    /* Snow gives. The harder a part comes down the deeper it goes in, and it is slowed all the way through that depth, not at the surface.
       Whatever is in the snow has to plough through it, which holds hard at speed and hardly at all when slow. Sliding on, it rises
       out of its own hole, and lying still its weight presses it in. */
    if(wet[i]>0){
      const into=-dot(before[i],up), room=(i<5?1:.7)*(.055+.13*soft), sink=Math.min(wet[i],d.dent[i]), vn=dot(v[i],up), t=v[i].map((q,k)=>q-up[k]*vn), l=Math.hypot(...t);
      if(d.clear[i]>.12&&into>1.2)d.slap=Math.max(d.slap,into*(i<5?1:.5));d.clear[i]=0; // how hard a part that was clear of the snow came down on it
      if(into>1)d.dent[i]=Math.max(d.dent[i],Math.min(room,into*(.011+.02*soft)));
      const hold=1-Math.exp(-Math.max(0,sink)*(.5+l)*1.3*h), slow=vn<0?1-Math.exp(-45*h):0;
      for(let k=0;k<3;k++)v[i][k]=up[k]*vn*(1-slow)+t[k]*(1-hold);
      const lie=room*(l<1.5?.8:.5);d.dent[i]+=(lie-d.dent[i])*(1-Math.exp(-(d.dent[i]>lie?l/1.4:3)*h));
    }else{d.dent[i]*=Math.exp(-6*h);d.clear[i]+=h;}
    const e=grip[i];
    if(e){const vn=dot(v[i],e), t=[v[i][0]-e[0]*vn,v[i][1]-e[1]*vn,v[i][2]-e[2]*vn], l=Math.hypot(...t)||1, mu=e===up?i>=FL&&!d.off[(i-FL)%2]?tired*1.15:tired:.55, less=Math.min(l,mu*Math.min(push[i]/h,3)+(e===up?.6*h:0))/l, out=Math.min(vn,.35);
      for(let k=0;k<3;k++)v[i][k]=e[k]*Math.min(vn,Math.max(0,out))+t[k]*(1-less);}
    // Steel is slippery: cloth and skis slide along it.
    const o=steel[i];if(o){const vn=dot(v[i],o), t=v[i].map((q,k)=>q-o[k]*vn), l=Math.hypot(...t)||1, less=Math.min(l,.22*Math.min(o[3]/h,3))/l;for(let k=0;k<3;k++)v[i][k]-=t[k]*less;}
    for(let k=0;k<3;k++)v[i][k]*=damp;
  }
  /* Hung over a rail with nothing under you, you don't stay there. After a moment you slide off on the side most of you is on. */
  const hips=(x[HL][1]+x[HR][1])/2-(floor[HL]+floor[HR])/2;d.hung=steel.body&&hips>.3&&Math.hypot(...middle(v))<1.2?d.hung+h:steel.body?d.hung:Math.max(0,d.hung-h);
  if(d.hung>.4&&steel.body){const o=steel.body, c=middle(x), dx=o.b[0]-o.a[0], dz=o.b[2]-o.a[2], l=Math.hypot(dx,dz)||1, n=[dz/l,0,-dx/l], way=Math.sign((c[0]-o.a[0])*n[0]+(c[2]-o.a[2])*n[2])||1, g=Math.min(5,(d.hung-.4)*6)*h*way;for(const q of v){q[0]+=n[0]*g;q[2]+=n[2]*g;}}
  // Nothing in a body whips about faster than this, whatever two joints were squeezed between.
  {const m=middle(v);for(let i=0;i<N;i++){const a=sub(v[i],m), l=Math.hypot(...a);if(l>14)for(let k=0;k<3;k++)v[i][k]=m[k]+a[k]*14/l;}}
  /* A body is heavy and has no spring in it: hitting the ground it stays down.
     Snow, trees and joints can only take energy away, never give it: a body that is let go in the air follows its arc, one that hits can be
     thrown up only a little, and nobody comes out of a crash faster than they went in. */
  {const m=middle(v), hit=touched||grip.some(Boolean), put=to=>{for(let i=0;i<N;i++)for(let k=0;k<3;k++)v[i][k]+=to[k]-m[k];};
    if(!hit)put([m0[0],m0[1]-G*h,m0[2]].map(q=>q*damp));
    else{const out=dot(m,up), most=Math.max(dot(m0,up),.05*Math.hypot(...m0));if(out>most)put(m.map((q,k)=>q-up[k]*(out-most)));}
    const energy=(q,y)=>q.reduce((e,a,i)=>e+MASS[i]*(.5*dot(a,a)+G*y[i][1]),0), had=energy(before,was), high=x.reduce((e,q,i)=>e+MASS[i]*G*q[1],0), now=energy(v,x);
    if(now>had){const less=Math.sqrt(Math.max(0,had-high)/Math.max(1e-6,now-high));for(const q of v)for(let k=0;k<3;k++)q[k]*=less;}}
  // What each binding feels: how hard its ski is being knocked compared with the boot in it.
  for(let i=0;i<2;i++){const f=FL+i, t=TL+i, k=d.board?0:Math.hypot(...sub(v[f],before[f]).map((n,j)=>n+(j===1?G*h:0)))*.5+Math.hypot(...sub(v[t],before[t]))*.5;
    d.twist[i]=d.twist[i]*Math.exp(-h/.04)+k*(1-Math.exp(-h/.012));d.wrench[i]=Math.max(d.wrench[i],d.twist[i]);}
  // Flesh soaks up shaking: every part is drawn towards how the whole body moves, more once it lies nearly still.
  const m=middle(v), quiet=Math.hypot(...m)<.8, c=middle(x), spin=whirl(d,m,c), ease=1-Math.exp(-(quiet?9:1.6)*h);
  for(let i=0;i<N;i++){const a=sub(x[i],c), w=cross(spin,a);for(let k=0;k<3;k++)v[i][k]+=(m[k]+w[k]*(quiet?.9:1)-v[i][k])*ease;}
  const got=Math.hypot(m[0]-m0[0],m[1]-m0[1]+G*h,m[2]-m0[2]);
  d.jolt=d.jolt*Math.exp(-h/.06)+got;d.hit=Math.max(d.hit,d.jolt); // how much speed the last tenth of a second took off you, m/s
  const core=[0,1,2].map(k=>(v[HL][k]+v[HR][k]+v[SL][k]+v[SR][k])/4);d.calm=Math.hypot(...core)<.4&&Math.hypot(...m)<.8&&grip.some(Boolean)&&!(steel.body&&hips>.3)?d.calm+h:0;
}
// How far a point is from a rod.
function apart(m,o){const u=sub(o.b,o.a), w=sub(m,o.a), t=clamp(dot(u,w)/(dot(u,u)||1));return Math.hypot(w[0]-u[0]*t,w[1]-u[1]*t,w[2]-u[2]*t)-o.r;}
function tie(x,a,b,lo,hi,k){
  const p=x[a],q=x[b],X=q[0]-p[0],Y=q[1]-p[1],Z=q[2]-p[2],l=Math.sqrt(X*X+Y*Y+Z*Z)||1e-6, off=l<lo?l-lo:l>hi?l-hi:0;if(!off)return;
  const w=off/l*k/(INV[a]+INV[b]), i=w*INV[a], j=w*INV[b];p[0]+=X*i;p[1]+=Y*i;p[2]+=Z*i;q[0]-=X*j;q[1]-=Y*j;q[2]-=Z*j;
}
/* Joints only bend their own way: knees forwards, elbows backwards, thighs not far behind you or across each other, and the head stays on its neck. */
function bends(d){
  const x=d.x, {left,up,front}=trunk(x), nudge=(i,dir,by,j)=>{const a=INV[i]/(INV[i]+2*INV[j]), b=INV[j]/(INV[i]+2*INV[j]);for(let k=0;k<3;k++){x[i][k]+=dir[k]*by*a;x[j][k]-=dir[k]*by*b;}};
  for(const [h,k,f,t,s] of [[HL,KL,FL,TL,1],[HR,KR,FR,TR,-1]]){
    const th=sub(x[k],x[h]), l=Math.hypot(...th)||1, fw=dot(th,front)/l, out=dot(th,left)/l*s, high=dot(th,up)/l;
    if(fw<-.3)nudge(k,front,(-.3-fw)*l*.5,h);
    if(out<-.22)nudge(k,left,s*(-.22-out)*l*.5,h);else if(out>.72)nudge(k,left,s*(.72-out)*l*.5,h);
    if(high>.72)nudge(k,up,(.72-high)*l*.5,h);
    // The shin folds back from the thigh, never forwards. Which way is forwards comes from the toes once they are off to one side.
    const toes=d.board?front:unit(sub(x[t],x[f])), mid=half(x[h],x[f]), ahead=unit([front[0]*.5+toes[0],front[1]*.5+toes[1],front[2]*.5+toes[2]]), bow=dot(sub(x[k],mid),ahead);
    if(bow<.015)for(let n=0;n<3;n++){const g=ahead[n]*(.015-bow)*.45;x[k][n]+=g;x[f][n]-=g*.6;x[h][n]-=g*.3;}
  }
  for(const [sh,e,w,s] of [[SL,EL,WL,1],[SR,ER,WR,-1]]){
    const ar=sub(x[e],x[sh]), l=Math.hypot(...ar)||1, out=dot(ar,left)/l*s, fw=dot(ar,front)/l;
    if(out<-.35)nudge(e,left,s*(-.35-out)*l*.5,sh);if(fw<-.75)nudge(e,front,(-.75-fw)*l*.5,sh);
    const bow=dot(sub(x[e],half(x[sh],x[w])),front);if(bow>-.004)for(let n=0;n<3;n++){const g=front[n]*(bow+.004)*.4;x[e][n]-=g;x[w][n]+=g*.8;}
  }
  // Hands, elbows and knees stay outside the ribs and belly.
  const lo=half(x[HL],x[HR]), hi=half(x[SL],x[SR]), ax=sub(hi,lo), L=dot(ax,ax);
  for(const i of [EL,ER,WL,WR,KL,KR]){const a=sub(x[i],lo), t=clamp(dot(a,ax)/L), o=[a[0]-ax[0]*t,a[1]-ax[1]*t,a[2]-ax[2]*t], far=Math.hypot(...o)||.001, room=.155-far;
    if(room>0&&!(i>=KL&&t<.05))for(let k=0;k<3;k++)x[i][k]+=o[k]/far*room*.6;}
  // The neck: the head stays above the shoulders and not far off to any side.
  const n=sub(x[HD],hi), tall=dot(n,up), f=dot(n,front), l=dot(n,left);
  if(tall<.12)nudge(HD,up,(.12-tall)*.6,SL);if(Math.abs(f-.03)>.16)nudge(HD,front,(Math.sign(f-.03)*.16-(f-.03))*.6,SR);if(Math.abs(l)>.13)nudge(HD,left,(Math.sign(l)*.13-l)*.6,SL);
}
/* Nothing goes through anything else: legs, arms and skis are bars with a thickness, and two bars that sink into each other are pushed apart
   where they meet. A bar runs between two joints from `from` to `to`, where 0 is the first joint and 1 the second: a ski sticks out both ways. */
const bar=(a,b,from,to,r)=>({a,b,from,to,r}), LEGS=[[HL,KL,FL],[HR,KR,FR]].map(([h,k,f])=>[bar(h,k,.35,1,.07),bar(k,f,.05,1,.066)]), ARMS=[bar(EL,WL,0,1.1,.06),bar(ER,WR,0,1.1,.06)], UPPER=[bar(SL,EL,.4,1,.065),bar(SR,ER,.4,1,.065)], HEAD=bar(HD,HD,0,0,.16), RIBS=[bar(HL,SL,0,1,.09),bar(HR,SR,0,1,.09)], SKIS=[bar(FL,TL,-1.2,1.35,.042),bar(FR,TR,-1.2,1.35,.042)], BLADES=SKIS.map(o=>({...o,r:.065})), BOOTS=[bar(FL,TL,-.1,.24,.055),bar(FR,TR,-.1,.24,.055)], SHORT=[bar(FL,TL,-.5,1,.055),bar(FR,TR,-.5,1,.055)];
const DROP=.095, sole=[[0,0,0],[0,0,0]], NONE=[0,0,0]; // skis are under the boots, that far below the ankles
function part(x,o,q,s0=NONE,s1=NONE){
  const A=x[o.a],B=x[o.b],C=x[q.a],D=x[q.b],ux=B[0]-A[0],uy=B[1]-A[1],uz=B[2]-A[2],vx=D[0]-C[0],vy=D[1]-C[1],vz=D[2]-C[2],rx=A[0]+s0[0]-C[0]-s1[0],ry=A[1]+s0[1]-C[1]-s1[1],rz=A[2]+s0[2]-C[2]-s1[2];
  const a=ux*ux+uy*uy+uz*uz||1e-9,e=vx*vx+vy*vy+vz*vz||1e-9,f=vx*rx+vy*ry+vz*rz,c=ux*rx+uy*ry+uz*rz,b=ux*vx+uy*vy+uz*vz,den=a*e-b*b;
  let s=clamp(den>1e-7?(b*f-c*e)/den:.5,o.from,o.to), t=clamp((b*s+f)/e,q.from,q.to);s=clamp((b*t-c)/a,o.from,o.to);
  const X=rx+ux*s-vx*t,Y=ry+uy*s-vy*t,Z=rz+uz*s-vz*t,l=Math.sqrt(X*X+Y*Y+Z*Z)||1e-6,deep=o.r+q.r-l;if(deep<=0)return;
  const w=[1-s,s,t-1,-t], on=[o.a,o.b,q.a,q.b];let sum=0;for(let i=0;i<4;i++)sum+=w[i]*w[i]*INV[on[i]];
  const go=.6*deep/(l*Math.max(sum,.02));for(let i=0;i<4;i++){const g=go*w[i]*INV[on[i]], p=x[on[i]];p[0]+=X*g;p[1]+=Y*g;p[2]+=Z*g;}
}
function solid(d){
  const x=d.x;
  for(const a of LEGS[0])for(const b of LEGS[1])part(x,a,b);
  if(!d.board){
    const on=[0,1].map(i=>!d.off[i]), shoe=i=>on[i]?BOOTS[i]:SHORT[i];
    for(const i of [0,1]){const f=x[FL+i],k=x[KL+i],l=gap(f,k)||1;for(let n=0;n<3;n++)sole[i][n]=on[i]?(f[n]-k[n])/l*DROP:0;}
    part(x,shoe(0),shoe(1));if(on[0]&&on[1])part(x,SKIS[0],SKIS[1],sole[0],sole[1]);
    for(const i of [0,1]){for(const b of LEGS[1-i])part(x,shoe(i),b);if(on[i]){part(x,BLADES[i],shoe(1-i),sole[i]);for(const b of [...LEGS[1-i],...RIBS,...ARMS,...UPPER,HEAD])part(x,BLADES[i],b,sole[i]);}}
  }
  for(let i=0;i<2;i++){for(const b of [...RIBS,HEAD]){part(x,LEGS[i][1],b);if(!d.board)part(x,BOOTS[i],b);}for(const b of LEGS[i])part(x,UPPER[1-i],b);if(!d.board)for(const b of UPPER)part(x,BOOTS[i],b);}
  for(const a of ARMS){part(x,a,HEAD);for(const b of RIBS)part(x,a,b);for(const l of LEGS)for(const b of l)part(x,a,b);}
  for(let i=0;i<2;i++){part(x,ARMS[i],UPPER[1-i]);for(const b of LEGS[i])part(x,UPPER[i],b);}part(x,ARMS[0],ARMS[1]);
}
// How the whole body is turning, as one spin.
function whirl(d,m,c){
  let xx=0,yy=0,zz=0,xy=0,xz=0,yz=0;const L=[0,0,0];
  for(let i=0;i<N;i++){const a=sub(d.x[i],c), v=sub(d.v[i],m), k=MASS[i], q=cross(a,v);for(let n=0;n<3;n++)L[n]+=q[n]*k;xx+=k*(a[1]**2+a[2]**2);yy+=k*(a[0]**2+a[2]**2);zz+=k*(a[0]**2+a[1]**2);xy-=k*a[0]*a[1];xz-=k*a[0]*a[2];yz-=k*a[1]*a[2];}
  const A=yy*zz-yz*yz,B=xz*yz-xy*zz,C=xy*yz-xz*yy,D=xx*A+xy*B+xz*C;if(Math.abs(D)<1e-6)return [0,0,0];
  return [(A*L[0]+B*L[1]+C*L[2])/D,(B*L[0]+(xx*zz-xz*xz)*L[1]+(xy*xz-xx*yz)*L[2])/D,(C*L[0]+(xy*xz-xx*yz)*L[1]+(xx*yy-xy*xy)*L[2])/D];
}
export const still=d=>d.calm>.45||d.t>8;

/* ---------- as plain numbers ---------- */
export function write(d,o,at){d.x.forEach((q,i)=>{for(let k=0;k<3;k++)o['xyz'[k]+i]=q[k]-at[k];});return o;}
export const read=o=>POINTS.map((_,i)=>[o['x'+i]||0,o['y'+i]||0,o['z'+i]||0]);
// Friends get a joint in one number: each way in 1.6 cm steps, up to 1.6 m from the middle.
const S=200, REACH=1.6, code=v=>Math.round(clamp((v+REACH)/(2*REACH))*(S-1));
export const squeeze=q=>code(q[0])+S*code(q[1])+S*S*code(q[2]);
export const unsqueeze=n=>{n=clamp(Math.round(n),0,S**3-1);return [n%S,Math.floor(n/S)%S,Math.floor(n/S/S)].map(v=>v/(S-1)*2*REACH-REACH);};

/* ---------- still on your feet ---------- */
/* Landing, stepping up onto steel, dropping off it: the feet change speed at once and the body above them doesn't. The trunk is a weight on a
   stiff spring over the hips, so it pitches, tips and turns the way it was going and comes back. Only knocks count, not ordinary riding.
   giveF is forwards, giveS to the rider's left, giveT the shoulders turning left and giveA the arms, each in radians or shares of a full lift. */
export const GIVE={giveF:0,giveS:0,giveT:0,giveA:0,pushF:0,pushS:0,pushT:0,pushA:0,hadX:0,hadY:0,hadZ:0,hadR:0};
const STIFF={F:9,S:10,T:11,A:8}, LOOSE=.42;
export function recoil(p,dt,vel,yaw,turning){
  const dx=vel[0]-p.hadX, dy=vel[1]-p.hadY, dz=vel[2]-p.hadZ, dr=turning-p.hadR, size=Math.hypot(dx,dy,dz);
  p.hadX=vel[0];p.hadY=vel[1];p.hadZ=vel[2];p.hadR=turning;
  const k=size>25?0:Math.max(0,size-16*dt)/(size||1), c=Math.cos(yaw), s=Math.sin(yaw);
  p.pushF-=(dx*s+dz*c)*k*1.5;p.pushS-=(dx*c-dz*s)*k*1.7;p.pushA-=Math.max(0,dy)*k*.35;if(Math.abs(dr)>1.2&&Math.abs(dr)<20)p.pushT-=dr*.28;
  for(const n of 'FSTA'){const w=STIFF[n], g='give'+n, h='push'+n;p[h]+=(-w*w*p[g]-2*LOOSE*w*p[h])*dt;p[g]+=p[h]*dt;const most=n==='A'?.5:.42;if(Math.abs(p[g])>most){p[g]=Math.sign(p[g])*most;p[h]*=.5;}}
}
