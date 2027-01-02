/* The film crew for replays. The live cameras only know what you just did. These have the whole recording, so like a good filmer
   they know where you will take off and land, and are already in the right place.
   side:    skis beside you, low. Behind your shoulder on the way in, under you in the air, ahead of you looking back as you land.
   knuckle: stands by the landing with the camera at knee height, so you fly past against the sky.
   long:    a long lens at the bottom of the landing, with the hill pressed flat behind you.
   follow:  a real person riding with you (filmers.js), with a top speed, slow hands and a limit to what they will jump.
   angle:   one of the angles in the library (angles.js), standing or riding.
   Everything here is a plain function of the time in the recording: jumping to a moment gives the same picture as playing up to it. */
import {makePlayer} from './replay.js';
import {spawn} from './freeride.js';
import './filmers.js';
import './angles.js';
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
/* Every time you threw your skis or board sideways, fast enough to send snow up. `best` is when the most of it is in the air. */
export function slashesOf({n,across}){
  const out=[];
  for(let i=0;i<n;i++){
    if(!(across[i]>.5))continue;
    const a=i;while(i+1<n&&across[i+1]>.3)i++;
    if(i-a>=.1*HZ&&!(out.length&&a/HZ-out.at(-1).land<.8))out.push({off:a/HZ,land:i/HZ,best:Math.min(i,a+.3*HZ)/HZ});
  }
  return out;
}
function read(track,course){
  const play=makePlayer(track), p=spawn(course,4,0), end=track.time.at(-1)||0, n=Math.max(2,Math.ceil(end*HZ)+1);
  const path={n,s:new Float64Array(n),x:new Float64Array(n),y:new Float64Array(n),way:new Float64Array(n),up:[],rail:[],hold:[],across:[]};
  for(let i=0;i<n;i++){
    play(p,i/HZ,course);path.s[i]=p.s;path.x[i]=p.x;path.y[i]=p.y;path.way[i]=course.open?p.base:0;
    path.rail[i]=!!p.rail;path.up[i]=!p.foot&&!p.slip&&(p.surface==='air'||!!p.rail);path.hold[i]=Math.min(1,Math.max(0,...Object.values(p.holds)));
    path.across[i]=p.surface==='snow'&&!p.foot&&!p.pipe&&p.v>4?Math.abs(p.slash||0):0;
  }
  return path;
}
export function makeCrew(take,course){
  const path=read(take.me,course), {n}=path, tricks=tricksOf(path,take.marks), slashes=slashesOf(path), plans={};tricks.slashes=slashes;
  const at=t=>clamp(Math.round(t*HZ),0,n-1);
  // Everything is worked out along the trail (s, x) and only turned into world metres at the end.
  const mid=Float64Array.from(path.y,y=>y+.95), S=smooth(path.s,.12), X=smooth(path.x,.3), slow=smooth(mid,.16);
  // In free roam down is not always along s. This is a place so far down from another, and so far to the side of it, at sample i.
  const W=smooth(path.way,.5), by=(s,x,down,across,i)=>[s+down*Math.cos(W[i])-across*Math.sin(W[i]),x+down*Math.sin(W[i])+across*Math.cos(W[i])];
  const aimY=mid.map((y,i)=>mix(y,slow[i],.45)), aimX=path.x.map((x,i)=>mix(x,X[i],.6));
  const things=tricks.map((t,i)=>{
    const a=at(t.off), b=at(t.land), s0=path.s[a], s1=path.s[b], x=path.x[a];
    const f=course.features.filter(f=>!course.open&&f.kind!=='roller'&&s0>f.s-3&&s0<f.s+f.end+2).sort((p,q)=>Math.abs(p.x-x)-Math.abs(q.x-x))[0];
    return {...t,i,a,b,s0,s1,x:(x+path.x[b])/2,wide:t.rail?.8:Math.max(1.6,(f?.width||3)/2+.3)};
  });
  // Which side to stand: room on the piste, and no other jump in the way. Stay on the side you are on if both are as good.
  let was=1;
  for(const t of things){
    const cost=k=>{const x=t.x+k*(t.wide+2.4);let c=k===was?0:.6;
      for(let u=0;u<=1;u+=.125){const s=mix(t.s0-4,t.s1+4,u);c+=Math.max(0,Math.abs(x)-course.half(s)+1)*2+Math.max(0,course.height(s,x)-course.height(s,clamp(x+k*2,-course.half(s),course.half(s)))-.15)*3;}
      for(const f of course.rails)if(!course.open&&f.s<t.s1&&f.s+f.end>t.s0&&Math.abs(f.x-x)<1.4)c+=4;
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
    return glide(keys);
  }
  // A lens carried round you, from places in time: [seconds, how far round, metres away, above the snow]. With `fly` it leaves the jump where you did.
  function glide(keys,fly=false,under=.45){
    const a=new Float64Array(n), r=new Float64Array(n), h=new Float64Array(n);
    for(let i=0,k=0;i<n;i++){const t=i/HZ;while(k<keys.length-1&&t>keys[k+1][0])k++;
      const p=keys[k], q=keys[Math.min(k+1,keys.length-1)], u=q===p?0:ease((t-p[0])/(q[0]-p[0]));
      a[i]=mix(p[1],q[1],u);r[i]=mix(p[2],q[2],u);h[i]=mix(p[3],q[3],u);}
    const A=smooth(a,.22), D=smooth(r,.22), rise=smooth(h,.2), es=new Float64Array(n), ex=new Float64Array(n), low=new Float64Array(n);
    for(let i=0;i<n;i++){es[i]=S[i]-Math.cos(A[i]-W[i])*D[i];const room=course.half(es[i])+1;ex[i]=clamp(X[i]+Math.sin(A[i]-W[i])*D[i],-room,room);low[i]=course.height(es[i],ex[i])+.45;
      if(fly)for(const c of things)if(!c.rail&&i>=c.a&&i<=c.b+HZ){let j=i,d=1e9;for(let k=Math.max(0,i-HZ);k<=i;k++){const e=Math.hypot(path.s[k]-es[i],path.x[k]-ex[i]);if(e<d){d=e;j=k;}}low[i]=Math.max(low[i],path.y[j]+under);}}
    const floor=smooth(highest(low,.1),.12), want=new Float64Array(n);
    for(let i=0;i<n;i++){const y=floor[i]-.45+rise[i];want[i]=Math.min(y+2.6,clear(es[i],ex[i],y,i));}
    const ey=smooth(highest(want,.12),.16);
    return {moving:true,s:es,x:ex,y:ey.map((y,i)=>Math.max(y,low[i]))};
  }
  // Put someone who stands still where they are safe and can see you.
  function settle(p,long,apart=2.4){
    const room=course.half(p.s)+.5;p.x=clamp(p.x,-room,room);
    // Never stand where you are about to ride.
    const off=i=>course.open?Math.hypot(path.s[i]-p.s,path.x[i]-p.x):Math.abs(path.s[i]-p.s);
    let j=at(p.from);for(let i=j;i<=at(p.to);i++)if(off(i)<off(j))j=i;
    if(course.open){if(off(j)<apart)[p.s,p.x]=by(path.s[j],path.x[j],0,(p.side||1)*apart,j);for(let i=0;i<8&&course.block(p.s,p.x);i++)p.s+=1.5;}else
    if(Math.abs(path.s[j]-p.s)<3&&Math.abs(path.x[j]-p.x)<apart){const k=path.x[j]>p.x?-1:1, x=path.x[j]+k*apart;p.x=Math.abs(x)>room?path.x[j]-k*apart:x;}
    const y=course.height(p.s,p.x)+p.h;p.y=y;
    for(let i=p.see[0];i<=p.see[1];i+=2)if(Math.hypot(path.s[i]-p.s,path.x[i]-p.x)>1)p.y=Math.max(p.y,clear(p.s,p.x,y,i));
    p.y=Math.min(p.y,y+(long?6:2.4));
    const m=(p.see[0]+p.see[1])>>1;p.about=[path.s[m],path.x[m]];
    return p;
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
    for(const p of list)settle(p,long);
    return {list};
  }
  /* Someone real, riding down with you. First they decide about each trick, then what they would like to do is run through what a person on snow
     can do: they react late, speed up and brake only so hard, never ride back up the hill, and go off a jump only where you did. */
  function follow(F){
    const who=FILMER.WHO[F.who], gear=FILMER.gear(F), sure=Float64Array.from({length:n},(_,i)=>FILMER.pull(F,i/HZ)), turned=i=>W[i];
    const wish=F.side==='left'?1:F.side==='right'?-1:0;
    const calls=things.map(t=>{
      const air=t.land-t.off, asked=FILMER.route(F,t.off), long=air.toFixed(1)+' s in the air';let how=asked, why='You asked for this.';
      if(asked==='auto'){
        if(sure[t.a]>.5){how='beside';why='Your own keys lead here.';}
        else if(t.rail){how=who.punch?'wait':'beside';why=who.punch?'Stands right by the rail.':'Rides along next to the rail.';}
        else if(air<=who.air){how='up';why=long+': they can hit it right behind you.';}
        else if(air<=who.beside){how='beside';why=long+': too big for them to jump, so they ride past beside it.';}
        else{how='wait';why=long+': far too big for them, so they wait by the landing.';}
      }
      return {...t,do:how,why,side:wish||t.side};
    });
    // Standing: at the tricks they wait for, and wherever a key says to stand.
    const stands=[];
    calls.forEach((t,i)=>{
      if(t.do!=='wait')return;
      const lead=t.rail?1.1:1.3, from=Math.max(t.off-lead,((calls[i-1]?.land??-9)+t.off)/2,0), to=Math.min((n-1)/HZ,t.land+1.6,((calls[i+1]?.off??1e9)+t.land)/2), u=t.rail?.6:.72, j=Math.round(mix(t.a,t.b,u));
      const [s,x]=by(mix(t.s0,t.s1,u),course.open?path.x[j]:t.x,0,t.side*(t.wide+(t.rail?2:2.6)),j);
      stands.push(settle({from,to,s,x,h:Math.min(1.35,who.high+.3),see:[t.a,Math.min(n-1,t.b+HZ)]},false));
    });
    F.keys.forEach((k,i)=>{
      if(!k.stand)return;
      const j=at(k.t), to=F.keys[i+1]?.t??Math.min((n-1)/HZ,k.t+4), a=k.ang*Math.PI/180, [s,x]=by(path.s[j],path.x[j],-Math.cos(a)*k.dist,-Math.sin(a)*k.dist,j);
      for(let q=stands.length;q--;)if(stands[q].from<to&&stands[q].to>k.t)stands.splice(q,1);
      const room=course.half(s)+3, xx=clamp(x,-room,room);stands.push({from:k.t,to,s,x:xx,y:course.height(s,xx)+k.high,key:true});
    });
    stands.sort((a,b)=>a.from-b.from);
    // Too little time to ride in between: they stay where they are until the next one.
    stands.forEach((p,i)=>{const q=stands[i+1];if(q&&!p.key&&q.from-p.to<1.5)p.to=q.from;});
    // Where they want to be: [time, degrees round you, metres away, lens above the snow], degrees + on your left here.
    const home=wish||1, max=who.round, keys=[], base=side=>[who.ang*side,who.dist,who.high];
    calls.forEach((t,i)=>{
      const d=t.land-t.off, near=t.rail?Math.max(2.6,who.dist*.8):t.wide+Math.max(2,who.dist*.6), r=a=>Math.min(max,a)*t.side, prev=calls[i-1]?.land??-9, next=calls[i+1]?.off??1e9;
      const k=t.do==='up'?[[-1.3,...base(t.side)],[-.1,9*t.side,who.dist+.2,who.high],[d*.5,(max>140?75:max*.18)*t.side,who.dist-.2,who.high],[d+.1,12*t.side,who.dist+.2,who.high+.1],[d+1.6,...base(t.side)]]
        :[[-1.4,...base(t.side)],[-.1,r(62),near+.3,who.high],[d*.5,r(92),near,who.high*.85],[d,r(t.rail?116:128),near+.5,who.high*.9],[d+1.8,...base(t.side)]];
      for(const [t0,...v] of k)if(!(t0<0&&t.off+t0<prev+.35||t0>d&&t.off+t0>next-.35))keys.push([t.off+t0,...v]);
    });
    if(!keys.length)keys.push([0,...base(home)]);
    const line=[1,2,3].map(c=>{const o=new Float64Array(n);for(let i=0,k=0;i<n;i++){const t=i/HZ;while(k<keys.length-1&&t>keys[k+1][0])k++;const p=keys[k],q=keys[Math.min(k+1,keys.length-1)];o[i]=mix(p[c],q[c],q===p?0:ease((t-p[0])/(q[0]-p[0])));}return smooth(o,.22);});
    const [ang,away,high]=line, size=new Float64Array(n);
    // Your keys on top. They are drawn round the short way.
    for(let i=0;i<n;i++)if(sure[i]>0){const k=FILMER.at(F,i/HZ), u=sure[i];ang[i]+=FILMER.turn(-k.ang-ang[i])*u;away[i]=mix(away[i],k.dist,u);high[i]=mix(high[i],k.high,u);size[i]=k.size*u;}
    const es=new Float64Array(n), ex=new Float64Array(n), post=new Int32Array(n), still=new Uint8Array(n), late=Math.round(who.late*HZ), dt=1/HZ;
    let s=0,x=0,vs=0,vx=0,shotNo=0,standing=null,fresh=true;
    const goal=i=>{const a=ang[i]*Math.PI/180-turned(i);let gs=S[i]-Math.cos(a)*away[i];const room=course.half(gs)+1;return [gs,clamp(X[i]+Math.sin(a)*away[i],-room,room)];};
    for(let i=0;i<n;i++){
      const t=i/HZ, p=stands.find(p=>t>=p.from&&t<p.to)||null;
      if(p!==standing){standing=p;shotNo++;fresh=true;}
      post[i]=shotNo;
      if(p){es[i]=p.s;ex[i]=p.x;still[i]=1;continue;}
      const [gs,gx]=goal(i), j=Math.max(0,i-1);
      // Hopelessly behind: that is a cut, and they start again next to you.
      if(!fresh&&Math.hypot(gs-s,gx-x)>24){fresh=true;post[i]=++shotNo;}
      if(fresh){s=gs;x=gx;const k=Math.min(n-1,i+1);vs=(S[k]-S[j])/((k-j)*dt);vx=(X[k]-X[j])/((k-j)*dt);const v=Math.hypot(vs,vx);if(v>who.speed){vs*=who.speed/v;vx*=who.speed/v;}fresh=false;}
      else{
        // With your own keys they ride as well as the best of them, or the keys would do nothing.
        const u=sure[i], top=mix(who.speed,45,u), push=mix(who.push,30,u), q=Math.max(0,Math.round(i-late*(1-u))), q0=Math.max(0,q-1), [ga,gb]=goal(q), [ha,hb]=goal(q0), lag=(i-q)*dt;
        const fs=q===q0?0:(ga-ha)/dt, fx=q===q0?0:(gb-hb)/dt, k=mix(1.6+push*.16,6,u);
        let ws=fs+(ga+fs*lag-s)*k, wx=fx+(gb+fx*lag-x)*k;const w=Math.hypot(ws,wx);if(w>top){ws*=top/w;wx*=top/w;}
        const down=ws*Math.cos(turned(i))+wx*Math.sin(turned(i));if(down<0&&u<.5){ws-=down*Math.cos(turned(i));wx-=down*Math.sin(turned(i));}
        let as=ws-vs, ax=wx-vx;const a=Math.hypot(as,ax), most=push*dt;if(a>most){as*=most/a;ax*=most/a;}
        vs+=as;vx+=ax;s+=vs*dt;x+=vx*dt;
        const gap=Math.hypot(s-path.s[i],x-path.x[i]);if(gap<1.7){const c=gap<.05?[0,home]:[(s-path.s[i])/gap,(x-path.x[i])/gap];s=path.s[i]+c[0]*1.7;x=path.x[i]+c[1]*1.7;}
      }
      const tree=course.open&&course.block(s,x);if(tree){const ds=s-tree.s, dx=x-tree.x, d=Math.hypot(ds,dx)||.01;s=tree.s+ds/d*Math.max(d,1.1);x=tree.x+dx/d*Math.max(d,1.1);} // round the tree, not through it
      const room=course.half(s)+1.5;x=clamp(x,-room,room);es[i]=s;ex[i]=x;
    }
    // Each stretch between cuts is smoothed by itself, so a cut stays a cut.
    const runs=[];for(let i=0;i<n;){let j=i;while(j+1<n&&post[j+1]===post[i])j++;runs.push([i,j+1]);i=j+1;}
    const each=(a,f)=>{for(const [i,j] of runs)if(!still[i])a.set(f(a.slice(i,j)),i);return a;};
    each(es,a=>smooth(a,.1));each(ex,a=>smooth(a,.1));
    // Their skis: on the snow, or up where you were if they followed you off the jump.
    const feet=new Float64Array(n), under=new Float64Array(n), flying=new Uint8Array(n), thumps=[];
    for(let i=0;i<n;i++){
      under[i]=feet[i]=course.height(es[i],ex[i]);if(still[i])continue;
      const t=calls.find(t=>t.do==='up'&&!t.rail&&i>=t.a&&i<=t.b+2*HZ);if(!t)continue;
      let j=t.a,d=1e9;for(let k=Math.max(0,t.a-10);k<=Math.min(n-1,t.b+10);k++){const c=Math.hypot(path.s[k]-es[i],path.x[k]-ex[i]);if(c<d){d=c;j=k;}}
      if(j>t.a&&j<t.b&&path.y[j]>under[i]+.05){feet[i]=path.y[j];flying[i]=1;}
      else if(i&&flying[i-1]&&!flying[i])thumps.push([i/HZ,clamp((t.land-t.off)*.8,.3,1.4)]);
    }
    const low=under.map(y=>y+.4), eye=new Float64Array(n);
    for(let i=0;i<n;i++){
      const p=still[i]&&stands.find(p=>i/HZ>=p.from&&i/HZ<p.to);if(p){eye[i]=p.y;continue;}
      const y=feet[i]+high[i];eye[i]=flying[i]?y-(gear.low||0):Math.min(Math.max(y,feet[i]+gear.reach),clear(es[i],ex[i],y,i));
    }
    // Smoothed as height over their skis: smoothed as it is, a steep slope would lift the lens.
    const legs=each(new Float64Array(feet),a=>smooth(a,.08)), arms=each(eye.map((y,i)=>y-feet[i]),a=>smooth(highest(a,.06),.13));for(let i=0;i<n;i++)if(!still[i])eye[i]=legs[i]+arms[i];
    for(let i=0;i<n;i++)eye[i]=Math.max(eye[i],low[i]);
    /* The hand that points it follows you like a spring: fine while you glide, behind you off the lip, past you when you land. */
    const lens=raw=>{const o=new Float64Array(n), w=who.eye, sub=4, h=dt/sub;let p=raw[0],v=(raw[Math.min(n-1,3)]-raw[0])/(Math.min(n-1,3)*dt||1);
      for(let i=0;i<n;i++){o[i]=p;const a=raw[i], b=raw[Math.min(n-1,i+1)], vel=(b-a)/dt;for(let k=1;k<=sub;k++){v+=((a+(b-a)*k/sub-p)*w*w+(vel-v)*2*.75*w)*h;p+=v*h;}}return o;};
    const as=lens(S), ax=lens(aimX), ay=lens(aimY);
    return {follow:true,who,gear,calls,stands,s:es,x:ex,y:eye,as,ax,ay,size,post,still,thumps};
  }
  /* One angle from the library, on this ride. */
  function angled(id,{side:want,near,high}){
    const A=ANGLES.LIST[id], wish=want==='left'?1:want==='right'?-1:A.lamps?-1:0, last=(n-1)/HZ;
    if(A.ride){
      const keys=[], home=wish||things[0]?.side||1, spot=(t,k,[a,r,h])=>keys.push([t,a*k*Math.PI/180,Math.max(A.reach?1.1:1.6,r*near),h*high]);
      things.forEach((t,i)=>{
        const k=wish||t.side, d=t.land-t.off, before=things[i-1]?.land??-9, after=things[i+1]?.off??1e9;
        const list=[[0,-1.4,...A.ride],...(A.trick||[]),[1,1.8,...A.ride]].map(([u,sec,...v])=>[u*d+sec,v]).sort((a,b)=>a[0]-b[0]);
        for(const [q,v] of list)if(!(q<0&&t.off+q<before+.35||q>d&&t.off+q>after-.35)&&!(keys.length&&t.off+q<=keys.at(-1)[0]))spot(t.off+q,k,v);
      });
      if(!keys.length)spot(0,home,A.ride);
      return {...glide(keys,A.fly,A.reach?-.35:.45),A};
    }
    const P=A.stand, list=[], out=P.out*near, down=P.down*near, step=P.every;
    const put=(p,j,k)=>{p.h=P.high*high;p.side=k;p.a=j;const q=settle(p,!!P.far,Math.min(2.4,1.5+out*.3));q.aim=mid[clamp(j,0,n-1)];list.push(q);};
    const fill=(from,to)=>{const m=Math.max(1,Math.round((to-from)/step));for(let i=0;i<m;i++){
      const a=mix(from,to,i/m), b=mix(from,to,(i+1)/m), j=at(mix(a,b,P.at)), k=wish||(path.x[j]>0?-1:1), [s,x]=by(path.s[j],path.x[j],down,k*(out+1.4),j);put({from:a,to:b,s,x,see:[at(a),at(b)]},at((a+b)/2),k);}};
    let free=0;
    things.forEach((t,i)=>{
      const next=things[i+1], from=Math.max(free,t.off-(t.rail?Math.max(.8,P.lead??1.5):P.lead??(A.fill?2.2:1.5))), end=Math.min(last,t.land+1.5), to=next?Math.min(end,(t.land+next.off)/2):end, k=wish||t.side;
      if(from-free>2.2)fill(free,from);else if(list.length)list.at(-1).to=from;
      const j=Math.round(mix(t.a,t.b,P.u)), [s,x]=by(mix(t.s0,t.s1,P.u),course.open?path.x[j]:t.x,down,k*(out+t.wide),j);
      put({from:from-free>2.2||list.length?from:0,to,s,x,see:[t.a,Math.min(n-1,t.b+HZ)]},Math.round((t.a+t.b)/2),k);free=to;
    });
    if(last-free>2.2||!list.length)fill(free,last);else list.at(-1).to=last;
    // Someone who wants the snow on their lens lies down just below where you slash.
    if(P.slash)for(const q of slashes){const c=list.findIndex(c=>q.best>=c.from&&q.best<c.to);if(c<0)continue;
      const was=list[c], prev=list[c-1], next=list[c+1], a=Math.max(prev?Math.min(was.from,prev.from+.4):was.from,q.best-1.1), b=Math.min(next?Math.max(was.to,next.to-.4):was.to,q.best+1), j=at(q.best), k=wish||was.side||1, [s,x]=by(path.s[j],path.x[j],P.slash*near,k*.7,j), before=list.length;
      put({from:a,to:b,s,x,see:[at(a),at(q.best)]},j,k);const mine=list.splice(before,1)[0], rest=[];
      if(a-was.from>.05)rest.push({...was,to:a});else if(prev&&a<was.from)prev.to=a;rest.push(mine);if(was.to-b>.05)rest.push({...was,from:b});else if(next&&b>was.to)next.from=b;list.splice(c,1,...rest);}
    return {list,A};
  }
  const angles=new Map();
  function angleFor(a){const c=ANGLES.tidy(a), id=JSON.stringify(c);let p=angles.get(id);if(!p){if(angles.size>30)angles.delete(angles.keys().next().value);p=angled(c.id,c);angles.set(id,p);}return p;}
  const people=new Map();
  // The same settings always give the same film, so it is worked out once.
  function planFor(filmer){const F=FILMER.tidy(filmer), id=JSON.stringify(F);let p=people.get(id);if(!p){if(people.size>11)people.delete(people.keys().next().value);p=follow(F);people.set(id,p);}return p;}
  // Between two samples, but never through a cut.
  const cutAt=(plan,a,t)=>{const q=clamp(t*HZ,0,n-1), i=Math.min(n-2,q|0);return plan.post[i]===plan.post[i+1]?mix(a[i],a[i+1],q-i):a[i];};
  const wave=(t,a,b,c)=>.6*Math.sin(t*a+c)+.4*Math.sin(t*b+c*2.3);
  function filmed(t,{look=[0,0],size=0,tall=false,calm=false,much=calm?0:1,filmer}={}){
    const plan=planFor(filmer), {who,gear}=plan, i=clamp(Math.floor(t*HZ),0,n-1), still=!!plan.still[i];
    const ts=between(path.s,t), tx=between(path.x,t), ty=between(mid,t);let s=cutAt(plan,plan.s,t), x=cutAt(plan,plan.x,t), y=cutAt(plan,plan.y,t);
    if(look[0]||look[1]){
      const c=Math.cos(look[0]), k=Math.sin(look[0]), ds=s-ts, dx=x-tx, out=Math.hypot(ds,dx), up=y-course.height(s,x);
      s=ts+ds*c-dx*k;x=tx+dx*c+ds*k;y=Math.max(course.height(s,x)+.4,course.height(s,x)+up+Math.sin(look[1])*out);
    }
    const wx=(s,x)=>course.centre(s)+x, eye=[wx(s,x),y,s], you=[wx(ts,tx),ty,ts], far=Math.max(1.2,Math.hypot(you[0]-eye[0],you[1]-eye[1],you[2]-eye[2]));
    const share=who.fill*(tall?.78:1)*(1+.35*clamp(size+between(plan.size,t),-1,1));
    let fov=2*Math.atan(2.3/(2*share*far))*180/Math.PI;
    if(who.punch){const c=plan.calls.find(c=>t>c.off-.3&&t<c.land+.7);if(c)fov*=1-.3*ease((t-c.off+.05)/.18)*(1-ease((t-c.land-.1)/.5));} // a quick zoom in as you go
    fov=clamp(fov,gear.tight,gear.wide+(tall?14:0));
    const half=Math.tan(fov*Math.PI/360)*far, wide=half*(tall?.5:1), most=.34;
    // They lose you a little, but never out of the picture.
    let ox=wx(between(plan.as,t),between(plan.ax,t))-you[0], oy=between(plan.ay,t)-you[1], oz=between(plan.as,t)-ts;
    const off=Math.hypot(ox,oz), kx=off>wide*most?wide*most/off:1;ox*=kx;oz*=kx;oy=clamp(oy,-half*most,half*most);
    const to=[you[0]+ox,you[1]+oy-half*.08,you[2]+oz];let roll=0;
    if(much>0){
      const hand=much*who.shake*gear.shake*(still?.45:.5+.5*Math.min(1,Math.abs(between(path.s,t+.05)-between(path.s,t-.05))*10/18)), q=half*hand*.03;
      to[0]+=q*wave(t,4.7,11.3,1);to[1]+=q*(wave(t,6.1,13.9,2)+.35*Math.sin(t*23+who.eye));
      if(!still)eye[1]+=.03*hand*Math.sin(t*7.9);
      // Their own landing goes through the arms into the picture, and so does the odd bump.
      for(const [a,k] of plan.thumps)if(t>=a&&t<a+.9)to[1]-=much*half*.16*k*(.35+gear.shake*.65)*Math.exp(-(t-a)*6)*Math.sin((t-a)*21);
      if(who.shake>1.2&&!still){const beat=1.9, k=Math.floor(t/beat), r=Math.abs(Math.sin(k*91.7)), a=t-(k+r*.6)*beat;if(a>0&&a<.5)to[r>.5?0:1]+=much*half*.05*who.shake*gear.shake*Math.exp(-a*8)*Math.sin(a*26);}
      if(!gear.level)roll=hand*(.02*Math.sin(t*1.7+who.eye)+.008*Math.sin(t*5.3));
    }
    // A small camera on a stick tips over with the filmer as they ride round you.
    if(gear.lean&&!still){const ds=s-ts, dx=x-tx;roll+=gear.lean*dx/Math.max(1.5,Math.hypot(ds,dx));}
    return {eye,at:to,fov,roll,post:plan.post[i],far};
  }
  /* What a filmer will do on this ride, for the editor. The path is in world metres, ten times a second. */
  function filming(filmer){
    const plan=planFor(filmer), wx=(s,x)=>course.centre(s)+x, spot=(t,s,x)=>{ // from trail metres to round you and away
      const j=at(t), ds=s-path.s[j], dx=x-path.x[j], a=Math.atan2(dx,-ds)+W[j];return {ang:FILMER.turn(-a*180/Math.PI),dist:Math.hypot(ds,dx)};};
    const out=[];for(let t=0,was=plan.post[0];t<=(n-1)/HZ+1e-6;t+=.1){const i=at(t);out.push({t:+t.toFixed(1),me:[wx(path.s[i],path.x[i]),path.s[i]],them:[wx(plan.s[i],plan.x[i]),plan.s[i]],still:!!plan.still[i],cut:plan.post[i]!==was});was=plan.post[i];}
    return {tricks:plan.calls.map(({off,land,name,rail,do:how,why})=>({off,land,name,rail,do:how,why})),path:out,
      at(t){const i=at(t);return {...spot(t,plan.s[i],plan.x[i]),high:plan.y[i]-course.height(plan.s[i],plan.x[i]),size:plan.size[i]};},
      from:(t,x,z)=>spot(t,z,x-course.centre(z))};
  }
  /* A tripod put down by hand: `s`, `x` on the trail and `up` over the snow there. `at` is the place it is pointed at, the same three numbers, `turn` how
     much of the way it swings round with you (0 stays put, 1 keeps you in the middle), `fov` the lens and `roll` the tilt of the horizon, both in degrees. */
  function tripod({s,x,up=1,at,turn=0,fov=40,roll=0,shake=.3},t,much){
    const wx=(s,x)=>course.centre(s)+x, eye=[wx(s,x),course.height(s,x)+up,s], ts=between(path.s,t), you=[wx(ts,between(path.x,t)),between(mid,t),ts], fix=at?[wx(at[0],at[1]),course.height(at[0],at[1])+(at[2]||0),at[0]]:you, k=at?turn:1, to=fix.map((v,i)=>v+(you[i]-v)*k), far=Math.max(1.2,Math.hypot(...to.map((v,i)=>v-eye[i]))), q=much*shake*.012*far*Math.tan(fov*Math.PI/360);
    to[0]+=q*wave(t,3.1,7.3,1);to[1]+=q*wave(t,3.7,8.9,2);return {eye,at:to,fov,roll:roll*Math.PI/180,post:0,far};
  }
  /* One picture. `look` is how far you dragged the camera round and up, `size` how big you are in it: -1 wide, 0 medium, 1 close. */
  function shot(kind,t,{look=[0,0],size=0,tall=false,calm=false,much=calm?0:1,filmer,angle,spot}={}){
    if(spot)return tripod(spot,t,much);
    if(kind==='follow')return filmed(t,{look,size,tall,much,filmer});
    const plan=kind==='angle'?angleFor(angle):plans[kind]||=kind==='side'?side():posts(kind==='long'), A=plan.A;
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
    const long=kind==='long', wx=(s,x)=>course.centre(s)+x;ty+=A?.aim||0;
    const eye=[wx(s,x),y,s], to=[wx(ts,tx),ty,ts], far=Math.max(1.2,Math.hypot(to[0]-eye[0],to[1]-eye[1],to[2]-eye[2]));
    if(A)return through(A,plan,post,t,{eye,to,far,size,tall,much});
    // Zoom so you fill the same share of the picture however far away you are, as far as the lens goes.
    const share=(tall?.4:.54)*[.6,1,1.4][Math.round(size)+1], [lo,hi]=long?[3.5,40]:tall?[26,78]:[22,66];
    const fov=clamp(2*Math.atan(2.3/(2*share*far))*180/Math.PI,lo,hi), half=Math.tan(fov*Math.PI/360)*far;
    // A little high in the frame, with the snow you are going to land on below.
    to[1]-=half*.12;
    let roll=0;
    if(much>0){ // held by hand
      const w=much*(plan.moving?1:.45);
      to[0]+=half*w*(.02*Math.sin(t*5.1)+.011*Math.sin(t*11.3+1));to[1]+=half*w*(.02*Math.sin(t*6.3+2)+.012*Math.sin(t*13.7));
      if(plan.moving)eye[1]+=much*.02*Math.sin(t*7.9);
      roll=w*(.012*Math.sin(t*2.3)+.006*Math.sin(t*5.9+.7));
    }
    return {eye,at:to,fov,roll,post,far};
  }
  // The glass and the hands of an angle from the library.
  function through(A,plan,post,t,{eye,to,far,size,tall,much}){
    const zoom=[.68,1,1.45][Math.round(size)+1]*(tall?.8:1), p=plan.list?.[post], mark=p&&[course.centre(p.about[0])+p.about[1],p.aim,p.about[0]];
    // Someone standing with a wide lens still zooms in when you are far off.
    // A zoom is set for the middle of the shot and only partly follows, so you still grow as you come closer.
    const set=mark?Math.sqrt(far*Math.max(1.2,Math.hypot(mark[0]-eye[0],mark[1]-eye[1],mark[2]-eye[2]))):far;
    const fov=clamp(2*Math.atan((A.lens?Math.min(Math.tan(A.lens*Math.PI/360),mark?1.9/(2*.17*far):9):1.9/(2*A.fill*set))/zoom)*180/Math.PI,2.5,A.lens?96:60), half=Math.tan(fov*Math.PI/360)*far;
    // Let you move about in a picture that stays put, and turn before you reach the edge of it.
    if(mark&&A.slack){
      const dx=mark[0]-to[0], dz=mark[2]-to[2], dy=mark[1]-to[1], d=Math.hypot(dx,dz)||1, wide=half*(tall?.5:1.5)*A.slack*.62, high=half*A.slack*.55, k=wide*Math.tanh(d/wide)/d;
      to[0]+=dx*k;to[2]+=dz*k;to[1]+=high*Math.tanh(dy/high);
    }
    if(!A.aim)to[1]-=half*.1;
    const lean=(A.tilt||0)*Math.PI/180*(.85+.25*Math.sin(t*.9));let roll=lean;
    if(much>0){
      const w=half*much*.05;to[0]+=w*wave(t,5.1,11.3,1);to[1]+=w*wave(t,6.3,13.7,2);roll=lean+much*.014*wave(t,2.3,5.9,.7);
      if(plan.moving)eye[1]+=much*.02*Math.sin(t*7.9);
      // One bob for every step of someone running.
      if(A.bob){const b=Math.abs(Math.sin(t*8.6));eye[1]+=much*.05*b;to[1]+=half*much*.045*(b-.6);to[0]+=half*much*.03*Math.sin(t*8.6);}
    }
    return {eye,at:to,fov,roll,post,far};
  }
  return {tricks,shot,filming,end:take.me.time.at(-1)||0};
}
