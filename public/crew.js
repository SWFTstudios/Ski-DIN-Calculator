/* The film crew for replays. The live cameras only know what you just did. These have the whole recording, so like a good filmer
   they know where you will take off and land, and are already in the right place.
   side:    skis beside you, low. Behind your shoulder on the way in, under you in the air, ahead of you looking back as you land.
   knuckle: stands by the landing with the camera at knee height, so you fly past against the sky.
   long:    a long lens at the bottom of the landing, with the hill pressed flat behind you.
   Everything here is a plain function of the time in the recording: jumping to a moment gives the same picture as playing up to it. */
import {makePlayer} from './replay.js';
import {spawn} from './freeride.js';
export const CREW=['side','knuckle','long'];
const HZ=30, clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), mix=(a,b,u)=>a+(b-a)*u, ease=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
function smooth(a,seconds){
  const k=Math.ceil(seconds*HZ*2.5), w=Array.from({length:2*k+1},(_,i)=>Math.exp(-.5*((i-k)/(seconds*HZ))**2)), n=a.length, out=new Float64Array(n);
  for(let i=0;i<n;i++){let sum=0,all=0;for(let j=-k;j<=k;j++){const q=i+j;if(q<0||q>=n)continue;sum+=a[q]*w[j+k];all+=w[j+k];}out[i]=sum/all;}
  return out;
}
const highest=(a,seconds)=>{const k=Math.round(seconds*HZ);return a.map((_,i)=>{let m=-1e9;for(let j=Math.max(0,i-k);j<=Math.min(a.length-1,i+k);j++)m=Math.max(m,a[j]);return m;});};
const between=(a,t)=>{const q=clamp(t*HZ,0,a.length-1), i=Math.min(a.length-2,q|0);return a.length<2?a[0]:mix(a[i],a[i+1],q-i);};

/* Every time you left the snow for long enough to call it a trick: a jump, or a rail with the hop on and off it.
   `best` is the moment to take the picture: grab fully in, near the top. */
export function tricksOf(path,marks=[]){
  const {n,up,rail,hold}=path, out=[];
  for(let i=0;i<n;i++){
    if(!up[i])continue;
    const a=i;while(i+1<n&&up[i+1])i++;
    const off=a/HZ, land=i/HZ, slid=rail.slice(a,i+1).some(Boolean);
    if(land-off<(slid?.5:.55))continue;
    let best=off,top=-1;
    for(let j=a;j<=i;j++){const u=(j-a)/Math.max(1,i-a), v=hold[j]+(1-Math.abs(u-.48)*2)*.8;if(v>top){top=v;best=j/HZ;}}
    const mark=marks.find(m=>m.t>off+.2&&m.t<land+.35);
    out.push({off,land,best,rail:slid,name:mark?.name||(slid?'Rail':'Jump')});
  }
  return out;
}
function read(track,course){
  const play=makePlayer(track), p=spawn(course,4,0), end=track.time.at(-1)||0, n=Math.max(2,Math.ceil(end*HZ)+1);
  const path={n,s:new Float64Array(n),x:new Float64Array(n),y:new Float64Array(n),way:new Float64Array(n),up:[],rail:[],hold:[]};
  for(let i=0;i<n;i++){
    play(p,i/HZ,course);path.s[i]=p.s;path.x[i]=p.x;path.y[i]=p.y;path.way[i]=course.open?p.base:0;
    path.rail[i]=!!p.rail;path.up[i]=!p.foot&&!p.slip&&(p.surface==='air'||!!p.rail);path.hold[i]=Math.min(1,Math.max(0,...Object.values(p.holds)));
  }
  return path;
}
export function makeCrew(take,course){
  const path=read(take.me,course), {n}=path, tricks=tricksOf(path,take.marks), plans={};
  const at=t=>clamp(Math.round(t*HZ),0,n-1);
  // Everything is worked out along the trail (s, x) and only turned into world metres at the end.
  const mid=Float64Array.from(path.y,y=>y+.95), S=smooth(path.s,.12), X=smooth(path.x,.3), slow=smooth(mid,.16);
  // In free roam down is not always along s. This is a place so far down from another, and so far to the side of it, at sample i.
  const W=smooth(path.way,.5), by=(s,x,down,across,i)=>[s+down*Math.cos(W[i])-across*Math.sin(W[i]),x+down*Math.sin(W[i])+across*Math.cos(W[i])];
  const aimY=mid.map((y,i)=>mix(y,slow[i],.45)), aimX=path.x.map((x,i)=>mix(x,X[i],.6));
  const things=tricks.map((t,i)=>{
    const a=at(t.off), b=at(t.land), s0=path.s[a], s1=path.s[b], x=path.x[a];
    const f=course.features.filter(f=>f.kind!=='roller'&&s0>f.s-3&&s0<f.s+f.end+2).sort((p,q)=>Math.abs(p.x-x)-Math.abs(q.x-x))[0];
    return {...t,i,a,b,s0,s1,x:(x+path.x[b])/2,wide:t.rail?.8:Math.max(1.6,(f?.width||3)/2+.3)};
  });
  // Which side to stand: room on the piste, and no other jump in the way. Stay on the side you are on if both are as good.
  let was=1;
  for(const t of things){
    const cost=k=>{const x=t.x+k*(t.wide+2.4);let c=k===was?0:.6;
      for(let u=0;u<=1;u+=.125){const s=mix(t.s0-4,t.s1+4,u);c+=Math.max(0,Math.abs(x)-course.half(s)+1)*2+Math.max(0,course.height(s,x)-course.height(s,clamp(x+k*2,-course.half(s),course.half(s)))-.15)*3;}
      for(const f of course.rails)if(f.s<t.s1&&f.s+f.end>t.s0&&Math.abs(f.x-x)<1.4)c+=4;
      return c;};
    was=t.side=cost(1)<=cost(-1)?1:-1;
  }
  // How far up a lens at (s, x) must go for snow never to cover you at sample i.
  const clear=(s,x,y,i)=>{let need=y;const gs=path.s[i],gx=path.x[i],to=path.y[i]+(path.up[i]?.75:.3);
    for(let k=1;k<9;k++){const u=k/9.5, g=course.height(mix(s,gs,u),mix(x,gx,u))+.12;need=Math.max(need,(g-to*u)/(1-u));}return need;};

  function side(){
    // [time, how far round you: 0 is right behind and 90 is beside, metres away, lens above the snow]
    const keys=[];
    things.forEach((t,i)=>{
      const near=t.rail?3.3:t.wide+2.4, d=t.land-t.off, next=things[i+1]?.off??1e9, last=things[i-1]?.land??-1e9;
      const k=t.rail?[[-.9,34,3.9,1],[0,58,near,.85],[d*.5,92,near,.8],[d,118,near+.3,.9],[d+1,70,4,1]]
        :[[-1.3,34,4.6,1],[-.15,60,near+.3,.85],[d*.5,95,near,.5],[d*.95,136,near+.6,.65],[d+.8,110,4.2,.85],[d+2,52,4.6,1]];
      for(const [t0,a,r,h] of k){const q=t.off+t0;
        if(t0<0&&q<last+.35||t0>d&&q>next-.35)continue;
        keys.push([q,a*t.side*Math.PI/180,r,h]);}
    });
    if(!keys.length)keys.push([0,.8,4.6,1]);
    const a=new Float64Array(n), r=new Float64Array(n), h=new Float64Array(n);
    for(let i=0,k=0;i<n;i++){const t=i/HZ;while(k<keys.length-1&&t>keys[k+1][0])k++;
      const p=keys[k], q=keys[Math.min(k+1,keys.length-1)], u=q===p?0:ease((t-p[0])/(q[0]-p[0]));
      a[i]=mix(p[1],q[1],u);r[i]=mix(p[2],q[2],u);h[i]=mix(p[3],q[3],u);}
    const A=smooth(a,.22), D=smooth(r,.22), rise=smooth(h,.2), es=new Float64Array(n), ex=new Float64Array(n), low=new Float64Array(n);
    for(let i=0;i<n;i++){es[i]=S[i]-Math.cos(A[i]-W[i])*D[i];const room=course.half(es[i])+1;ex[i]=clamp(X[i]+Math.sin(A[i]-W[i])*D[i],-room,room);low[i]=course.height(es[i],ex[i])+.45;}
    const floor=smooth(highest(low,.1),.12), want=new Float64Array(n);
    for(let i=0;i<n;i++){const y=floor[i]-.45+rise[i];want[i]=Math.min(y+2.6,clear(es[i],ex[i],y,i));}
    const ey=smooth(highest(want,.12),.16);
    return {moving:true,s:es,x:ex,y:ey.map((y,i)=>Math.max(y,low[i]))};
  }
  // Someone standing still. One place for each trick, more places to fill long stretches between, and a cut from each to the next.
  function posts(long){
    const list=[], last=(n-1)/HZ, step=5;
    const fill=(from,to)=>{const k=Math.max(1,Math.round((to-from)/step));for(let i=0;i<k;i++){
      const a=mix(from,to,i/k), b=mix(from,to,(i+1)/k), j=at(mix(a,b,long?1:.5)), k2=path.x[j]>0?-1:1, [s,x]=by(path.s[j],path.x[j],long?24:0,k2*(long?5:4.6),j);
      list.push({from:a,to:b,s,x,h:long?1.6:.9,see:[at(a),at(b)],soft:true});}};
    let free=0;
    things.forEach((t,i)=>{
      const next=things[i+1], from=Math.max(free,t.off-(long?2.4:1.8)), end=Math.min(last,t.land+1.5), to=next?Math.min(end,(t.land+next.off)/2):end;
      if(from-free>2.2)fill(free,from);else if(list.length)list.at(-1).to=from;
      const u=long?1:t.rail?.6:.66, j=Math.round(mix(t.a,t.b,u)), [s,x]=by(mix(t.s0,t.s1,u),course.open?path.x[j]:t.x,long?30:0,t.side*(long?5:t.wide+(t.rail?2.3:1.9)),j);
      list.push({from:from-free>2.2||list.length?from:0,to,s,x,h:long?1.6:.6,see:[t.a,Math.min(n-1,t.b+HZ)],trick:t});
      free=to;
    });
    if(last-free>2.2||!list.length)fill(free,last);else list.at(-1).to=last;
    for(const p of list){
      const room=course.half(p.s)+.5;p.x=clamp(p.x,-room,room);
      // Never stand where you are about to ride.
      const off=i=>course.open?Math.hypot(path.s[i]-p.s,path.x[i]-p.x):Math.abs(path.s[i]-p.s);
      let j=at(p.from);for(let i=j;i<=at(p.to);i++)if(off(i)<off(j))j=i;
      if(course.open){if(off(j)<2.4)[p.s,p.x]=by(path.s[j],path.x[j],0,2.4,j);for(let i=0;i<8&&course.block(p.s,p.x);i++)p.s+=1.5;}else
      if(Math.abs(path.s[j]-p.s)<3&&Math.abs(path.x[j]-p.x)<2.4){const k=path.x[j]>p.x?-1:1, x=path.x[j]+k*2.4;p.x=Math.abs(x)>room?path.x[j]-k*2.4:x;}
      const y=course.height(p.s,p.x)+p.h;p.y=y;
      for(let i=p.see[0];i<=p.see[1];i+=2)if(Math.hypot(path.s[i]-p.s,path.x[i]-p.x)>1)p.y=Math.max(p.y,clear(p.s,p.x,y,i));
      p.y=Math.min(p.y,y+(long?6:2.4));
      const m=(p.see[0]+p.see[1])>>1;p.about=[path.s[m],path.x[m]];
    }
    return {list};
  }
  /* One picture. `look` is how far you dragged the camera round and up, `size` how big you are in it: -1 wide, 0 medium, 1 close. */
  function shot(kind,t,{look=[0,0],size=0,tall=false,calm=false}={}){
    const plan=plans[kind]||=kind==='side'?side():posts(kind==='long');
    const ts=between(path.s,t);let tx=between(aimX,t), ty=between(aimY,t), s,x,y,post=0,about=[ts,tx];
    if(plan.moving){s=between(plan.s,t);x=between(plan.x,t);y=between(plan.y,t);}
    else{post=plan.list.findIndex(p=>t<p.to);if(post<0)post=plan.list.length-1;({s,x,y,about}=plan.list[post]);}
    if(look[0]||look[1]){
      const c=Math.cos(look[0]), k=Math.sin(look[0]), ds=s-about[0], dx=x-about[1], out=Math.hypot(ds,dx), up=y-course.height(s,x);
      s=about[0]+ds*c-dx*k;x=about[1]+dx*c+ds*k;
      y=Math.max(course.height(s,x)+.4,course.height(s,x)+up+Math.sin(look[1])*out);
    }
    // Right next to the lens there is no time for a hand to lag behind you.
    const near=1-ease((Math.hypot(ts-s,tx-x)-2)/5);tx=mix(tx,between(path.x,t),near);ty=mix(ty,between(mid,t),near);
    const long=kind==='long', wx=(s,x)=>course.centre(s)+x;
    const eye=[wx(s,x),y,s], to=[wx(ts,tx),ty,ts], far=Math.max(1.2,Math.hypot(to[0]-eye[0],to[1]-eye[1],to[2]-eye[2]));
    // Zoom so you fill the same share of the picture however far away you are, as far as the lens goes.
    const share=(tall?.4:.54)*[.6,1,1.4][Math.round(size)+1], [lo,hi]=long?[3.5,40]:tall?[26,78]:[22,66];
    const fov=clamp(2*Math.atan(2.3/(2*share*far))*180/Math.PI,lo,hi), half=Math.tan(fov*Math.PI/360)*far;
    // A little high in the frame, with the snow you are going to land on below.
    to[1]-=half*.12;
    let roll=0;
    if(!calm){ // held by hand
      const w=plan.moving?1:.45;
      to[0]+=half*w*(.02*Math.sin(t*5.1)+.011*Math.sin(t*11.3+1));to[1]+=half*w*(.02*Math.sin(t*6.3+2)+.012*Math.sin(t*13.7));
      if(plan.moving)eye[1]+=.02*Math.sin(t*7.9);
      roll=w*(.012*Math.sin(t*2.3)+.006*Math.sin(t*5.9+.7));
    }
    return {eye,at:to,fov,roll,post,far};
  }
  return {tricks,shot,end:take.me.time.at(-1)||0};
}
