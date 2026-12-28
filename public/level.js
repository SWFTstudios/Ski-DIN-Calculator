/* How a made-up mountain is built out of courses that bend, narrow, fork and join again (docs/made-up-mountains.md has the rules it follows).
   No graphics in here. A plan (leviathan.js is one) says how steep the hill is and lists its `ways`; this file carves them into the hill, banks their
   bends, puts jumps, rails and scenery on them, and hands it all to roam.js in the same form as a real resort.
   s runs down the hill and x to the left of it, in metres. A way always goes on down s, but it can swing up to about 55 degrees across the hill. */
import {roll} from './roam.js';
import {KICKERS} from './peaks.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t, RAD=Math.PI/180;
export const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return mix(mix(roll(i,j,k),roll(i+1,j,k),u),mix(roll(i,j+1,k),roll(i+1,j+1,k),u),v);};
const FAST=22; // m/s: what bends are banked for

/* ---------- a way down ----------
   `relief(s, d)`, if it has one, is how much higher the snow is there than the smooth hill, d metres left of its middle.
   `knots` are places it goes through: [s, x, {w, l, r, a}]. w is half its width, l and r how high the land stands on its left and right (less than 0
   drops away), and a the way it points there in degrees, left out where it should just flow. w, l and r stay as they are until a later knot changes them. */
function line(way){
  let last={w:22,l:6,r:6};const K=way.knots.map(([s,x,o])=>({s,x,...(last={...last,...o,a:o?.a})})), n=K.length;
  const rate=(i)=>(K[i+1].x-K[i].x)/(K[i+1].s-K[i].s);
  K.forEach((k,i)=>{const a=i?rate(i-1):rate(0), b=i<n-1?rate(i):rate(n-2);k.m=k.a!==undefined?Math.tan(k.a*RAD):!i||i===n-1?(i?a:b)*.6:a*b<=0?0:2*a*b/(a+b);});
  const s0=K[0].s, s1=K.at(-1).s, N=s1-s0, get={};for(const f of ['x','w','l','r'])get[f]=new Float32Array(N+1);
  for(let i=0,s=s0;s<=s1;s++){while(i<n-2&&s>K[i+1].s)i++;const p=K[i], q=K[i+1], h=q.s-p.s, t=(s-p.s)/h, u=1-t, k=s-s0;
    get.x[k]=p.x*u*u*(1+2*t)+q.x*t*t*(3-2*t)+h*(p.m*t*u*u-q.m*t*t*u);for(const f of ['w','l','r'])get[f][k]=mix(p[f],q[f],ease(t));}
  const look=f=>s=>{const u=clamp(s-s0,0,N-.001), i=u|0;return mix(f[i],f[i+1],u-i);}, x=look(get.x), slope=s=>(x(s+2)-x(s-2))/(Math.min(s+2,s1)-Math.max(s-2,s0));
  // Bends lean: the outside stands higher, and lets go again as the bend runs out.
  const bank=new Float32Array(N+1);for(let k=0;k<=N;k++){const s=s0+k;let b=0;for(const d of [-24,-12,0,12,24]){const c=slope(s);b+=(slope(clamp(s+d+6,s0,s1))-slope(clamp(s+d-6,s0,s1)))/12/(1+c*c)**1.5;}bank[k]=way.flat?0:-clamp(b/5*FAST*FAST/9.81*.62,-.3,.3)*ease(k/60)*ease((N-k)/60);}
  const far=new Float32Array(N+1);for(let k=1;k<=N;k++)far[k]=far[k-1]+Math.hypot(1,get.x[k]-get.x[k-1]);
  return Object.assign(way,{s0,s1,x,w:look(get.w),l:look(get.l),r:look(get.r),bank:look(bank),far:look(far),long:far[N],head:s=>Math.atan(slope(s)),shapes:[]});
}
// The hill is packed up before a big jump and falls away after it: [how high, over how far before, over how far after].
const SHAPE={S:[1.2,70,60],M:[3.2,90,80],L:[6,110,105],XL:[9.5,130,135],XXL:[14,170,175]};
const XXL={h:11,angle:29,width:20,table:3,land:58}; // for a big air: nothing else is this large
// How high the land beside a way is, `e` metres past its edge, and how far out it takes to get there.
const reach=h=>h<0?Math.max(18,-h*1.1):Math.max(13,h*.85), side=(e,h)=>h*ease(e/reach(h));

export function level(W){
  const {long,step=6,wide=900}=W, ways=W.ways.map(o=>line({...o,knots:o.knots.map(k=>[...k])})), of=id=>ways.find(w=>w.id===id);
  const down=new Float64Array(long+1201);{let i=0;const G=W.hill;for(let s=1;s<down.length;s++){while(i<G.length-2&&s>G[i+1][0])i++;const g=mix(G[i][1],G[i+1][1],ease((s-G[i][0])/(G[i+1][0]-G[i][0])));down[s]=down[s-1]-Math.tan(g*RAD);}}
  const hill=s=>{s=clamp(s,0,long+1199);const i=s|0;return mix(down[i],down[i+1],s-i);};

  /* ---------- what stands on it ---------- */
  const kicks=[], steel=[], pads=[], panes=[], sights=[], blocks=[], pipes=[], lights=[], dark=[];
  // A spot on a way: `off` metres left of its middle.
  const at=(id,s,off=0)=>{const w=of(id), a=w.head(s);return [s-Math.sin(a)*off,w.x(s)+Math.cos(a)*off,a];};
  // The lip of a jump stands at s. It points along the way unless `turn` (degrees to the left) says otherwise.
  const kick=(id,s,size,{off=0,turn=0,plain=false,...more}={})=>{const o=size==='XXL'?XXL:KICKERS[size], run=o.h/Math.tan(o.angle*RAD/2), [a,b,c]=at(id,s,off), way=c+turn*RAD, w=of(id);
    if(!plain)w.shapes.push([s,...SHAPE[size]]);
    kicks.push({kind:'jump',name:{S:'Kicker',M:'Big kicker',L:'Giant kicker',XL:'Monster kicker',XXL:'The biggest'}[size],size,s:a-run*Math.cos(way),x:b-run*Math.sin(way),way,kick:0,giant:true,colour:w.ink||'#ff3d81',...o,ring:0,...more});};
  const RAMP=24, STEEL={kind:'rail',h:.5,ramp:RAMP,flow:true,giant:true,w:.5,tube:true,rise:0,out:0};
  // Steel from one place to another in a straight line, over whatever lies between.
  const span=(a,b,o={})=>{const way=Math.atan2(b[1]-a[1],b[0]-a[0]), d=Math.hypot(b[0]-a[0],b[1]-a[1]);steel.push({...STEEL,s:a[0]-RAMP*Math.cos(way),x:a[1]-RAMP*Math.sin(way),way,parts:[['down',d]],...o});};
  // Steel that follows a way round its bends, from s to s + d, `off` to the left of its middle.
  const rail=(id,s,d,{off=0,...o}={})=>{const [a,b,way]=at(id,s,off), c=Math.cos(way), n=Math.sin(way), curve=[0];
    for(let i=0,u=0,v=0;i<=d&&u<400;i++){const [p,q]=at(id,s+i,off), U=(p-a)*c+(q-b)*n, V=(q-b)*c-(p-a)*n;while(curve.length*4<=U){const t=(curve.length*4-u)/(U-u);curve.push(mix(v,V,t));}u=U;v=V;}
    steel.push({...STEEL,s:a-RAMP*c,x:b-RAMP*n,way,colour:of(id).ink,parts:[['down',(curve.length-1)*4]],curve,...o});};
  const pad=(id,s,off,o)=>{const [a,b]=at(id,s,off);pads.push({s:a,x:b,colour:of(id).ink,...o});}, pane=(id,s,off,o)=>{const [a,b]=at(id,s,off);panes.push({s:a,x:b,up:0,w:5,h:4,colour:of(id).ink,...o});};
  const pipe=(id,s,d,o)=>pipes.push({kind:'pipe',s,x:of(id).x(s),long:d,...o});
  // How far a spot is past the edge of the nearest way.
  const edge=(s,x)=>{let e=1e9;for(const w of ways){for(const d of [-70,-45,-20,0,20,45,70]){const q=s+d;if(q<w.s0||q>w.s1)continue;e=Math.min(e,Math.hypot(d,w.x(q)-x)-w.w(q));}}return e;};
  const clear=(s,x,r)=>edge(s,x)>r&&!W.lifts.some(([,,a,b,c,d])=>{const t=clamp((s-a)/(c-a),0,1);return Math.hypot(a+(c-a)*t-s,b+(d-b)*t-x)<r+14;})&&!sights.some(o=>o.r&&Math.hypot(o.s-s,o.x-x)<r+o.r+20)&&!steel.some(f=>{const u=(s-f.s)*Math.cos(f.way)+(x-f.x)*Math.sin(f.way), v=(x-f.x)*Math.cos(f.way)-(s-f.s)*Math.sin(f.way);return u>-30&&u<f.parts[0][1]+70&&Math.abs(v-(f.curve?.[clamp((u-RAMP)/4|0,0,f.curve.length-1)]||0))<r+6;})
    &&!kicks.some(h=>{const u=(s-h.s)*Math.cos(h.way)+(x-h.x)*Math.sin(h.way), v=(x-h.x)*Math.cos(h.way)-(s-h.s)*Math.sin(h.way);return u>-40&&u<170&&Math.abs(v)<r+h.width/2+5;})&&!pads.some(o=>Math.hypot(o.s-s,o.x-x)<r+(o.r||o.l)+6);
  // Room on a run for soft things that fly off when you hit them: not on a ramp or a pad, and not under or in front of a rail.
  const free=(s,x,r)=>edge(s,x)<-r&&![...kicks,...steel].some(h=>{const u=(s-h.s)*Math.cos(h.way)+(x-h.x)*Math.sin(h.way), v=(x-h.x)*Math.cos(h.way)-(s-h.s)*Math.sin(h.way), rail=h.parts;return u>-14&&u<(rail?rail[0][1]+55:50)&&Math.abs(v-(rail&&h.curve?.[clamp((u-RAMP)/4|0,0,h.curve.length-1)]||0))<r+(rail?2.5:h.width/2+1.5);})&&!pads.some(o=>Math.hypot(o.s-s,o.x-x)<r+(o.r||o.l)+4)&&!panes.some(o=>Math.hypot(o.s-s,o.x-x)<r+12);
  // Something solid you can run into: how it looks, and how much of it is in the way.
  const stand=(o,r,tall,what)=>{sights.push(o);blocks.push([o.s,o.x,r,tall,what]);};
  W.plan({W,at,of,kick,span,rail,pad,pane,pipe,edge,clear,free,stand,sights,blocks,lights,dark,ways,roll});

  /* ---------- the ground ---------- */
  const rows=Math.floor(long/step)+1, cols=2*Math.round(wide/step)+1, n=rows*cols, H=new Float32Array(n), far=new Float32Array(n).fill(999), sum=new Float32Array(n), all=new Float32Array(n), open=new Float32Array(n).fill(1), least=new Float32Array(n), on=new Float32Array(n);
  for(const w of ways){
    // Side by side jumps share one hump. Steps are drops nothing stands on.
    const hump=s=>{let up=0;for(const [l,h,a,b] of [...w.shapes,...w.steps||[]])if(s>l-a&&s<l+b)up=Math.max(up,s<l?h*ease((s-l+a)/a):h*(1-ease((s-l)/b)));return up;}, got=[], G=10;
    least.fill(1e9);
    for(let s=w.s0;s<w.s1;s+=G){
      const s2=Math.min(w.s1,s+G), x0=w.x(s), x1=w.x(s2), c=s2-s, e=x1-x0, l=c*c+e*e, half=w.w(s), most=half+Math.max(reach(w.l(s)),reach(w.r(s)))+78;
      for(let r=Math.max(0,Math.ceil((s-most)/step));r<=Math.min(rows-1,(s2+most)/step);r++)for(let q=Math.max(0,Math.ceil((Math.min(x0,x1)-most+wide)/step));q<=Math.min(cols-1,(Math.max(x0,x1)+most+wide)/step);q++){
        const a=r*step-s, b=q*step-wide-x0, u=clamp((a*c+b*e)/l,0,1), d=Math.hypot(a-c*u,b-e*u);if(d>most)continue;const k=r*cols+q;
        if(d<least[k]){if(least[k]===1e9)got.push(k);least[k]=d;on[k]=(b*c-a*e>0?1:-1)*(s+c*u);}
      }
    }
    for(const k of got){
      const s=Math.abs(on[k]), left=on[k]>0, d=least[k], half=w.w(s), e=d-half, h=left?w.l(s):w.r(s), y=hill(s)+hump(s)*(1-ease((e-14)/40))+w.bank(s)*(left?1:-1)*Math.min(d,half+5)+side(e,h)+(w.relief?w.relief(s,left?d:-d):0);
      const u=(1+Math.max(0,e)/3)**-4;sum[k]+=u*y;all[k]+=u;far[k]=Math.min(far[k],e);open[k]=Math.min(open[k],ease((e-reach(h)*.8)/70));
    }
  }
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const k=r*cols+q, s=r*step, x=q*step-wide, wild=hill(s)+W.wild(s,x);H[k]=all[k]?mix(sum[k]/all[k],wild,open[k]):wild;}
  // Walls that cross the squares at an angle come out in steps: they are smoothed, and what you ride on is left as it is.
  for(let round=0;round<2;round++){const was=H.slice();for(let r=1;r<rows-1;r++)for(let q=1;q<cols-1;q++){const k=r*cols+q, m=ease((far[k]-1)/8);if(m)H[k]=mix(was[k],(4*was[k]+2*(was[k-1]+was[k+1]+was[k-cols]+was[k+cols])+was[k-cols-1]+was[k-cols+1]+was[k+cols-1]+was[k+cols+1])/16,m);}}
  // Nowhere is a hole you can't ride out of: each spot is lifted until the lowest one just below it is lower.
  for(let r=rows-2;r>=0;r--)for(let q=0;q<cols;q++){const k=r*cols+q;let low=1e9;for(let j=-2;j<=2;j++)if(q+j>=0&&q+j<cols)low=Math.min(low,H[k+cols+j]+.035*step*Math.hypot(1,j));H[k]=Math.max(H[k],low);}
  const span2=Math.ceil(cols/2)*2, cover=new Uint8Array(rows*span2);
  for(let r=1;r<rows-1;r++)for(let q=1;q<cols-1;q++){const k=r*cols+q, s=r*step, x=q*step-wide, steep=Math.hypot(H[k+cols]-H[k-cols],H[k+1]-H[k-1])/2/step;cover[r*span2+q]=Math.round(8*clamp(W.woods(s,x,far[k]),0,1)*(1-ease((steep-.8)/.35))*ease((far[k]-5)/10));}
  for(const o of sights)if(o.r)for(let r=Math.floor((o.s-o.r-6)/step);r<=(o.s+o.r+6)/step;r++)for(let q=Math.floor((o.x+wide-o.r-6)/step);q<=(o.x+wide+o.r+6)/step;q++)if(r>=0&&r<rows&&q>=0&&q<cols)cover[r*span2+q]=0;

  // Where each way runs and how wide it is, every 10 metres or so.
  const draw=w=>{const p=[], l=[];for(let s=w.s0;s<=w.s1;s+=10){p.push([s,Math.round(w.x(s)*10)/10]);l.push(clamp(w.w(s),5,30));}return [p,l];};
  const trails=ways.filter(w=>w.title), start=w=>[w.s0,w.x(w.s0),w.head(w.s0)];
  return {rows,cols,step,x0:-wide,s0:0,along:true,H,cover,kicks,steel,pads,panes,sights,blocks,pipes,lights,dark,lifts:W.lifts,homes:W.homes,
    trails:trails.map(w=>{const [p,l]=draw(w);return [w.id,w.title,w.level,w.kind,2*Math.min(...l),p,l];}),
    links:ways.filter(w=>!w.title).map(w=>{const [p,l]=draw(w);return Object.assign(p,{kind:w.kind,half:l});}),
    /* What a competition needs to know: `course` is race, slope, pipe, air or wild. Each check is a place you have to pass and how far to its side counts. */
    courses:trails.filter(w=>w.course).map(w=>({id:w.id,title:w.title,course:w.course,peak:w.peak,long:Math.round(w.long),start:start(w),finish:[w.s1,w.x(w.s1)],checks:Array.from({length:Math.max(1,Math.round(w.long/450)-1)},(_,i,m=Math.max(2,Math.round(w.long/450)))=>{const s=mix(w.s0,w.s1,(i+1)/m);return [Math.round(s),Math.round(w.x(s)),140];})})),
    map:{down:[0,-1],origin:[wide,long],tall:long}};
}
