/* Made-up mountains, far bigger than real ones: how one is built from a plan in worlds.js. No graphics in here and nothing to download: the ground is worked out from the numbers below when
   you pick the mountain, the same on every phone. It comes out in the form free roam reads (roam.js), so you ride it like any other open mountain.
   s runs down the hill and x to the left of it, in metres.

   A mountain here falls in giant steps. Each step is a shelf that builds your speed and then a long steep face, and all the tracks cross every
   step, so there is always something to jump off and always somewhere steep to land. Riders who don't jump just ride down the face.
   Leviathan Peak is built another way, out of courses that bend and fork: see level.js and leviathan.js. */
import {roll} from './roam.js';
import {WORLDS} from './worlds.js';
import {leviathan} from './leviathan.js';
import {toystore} from './toybox.js';
import {mall} from './mall.js';
import {cloudbreak} from './cloudbreak.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return mix(mix(roll(i,j,k),roll(i+1,j,k),u),mix(roll(i,j+1,k),roll(i+1,j+1,k),u),v);};
const STEP=8, SIDE=1200;
const HOLD=225, SET=90; // metres after a lip and before the next one where a track runs straight, so you take off and land in line

/* What a mountain is made from. `lips` is where each step begins, `grade` how steep it is in degrees: [the shelves, how much more on the faces, how
   long a face is, how much less right after one]. `cone` is how fast it falls away to the sides near the top, `wall` how high the land stands beside the
   tracks, `dish` how far the sides of a track curl up, and `woods` how much forest there is. `plan` puts everything on it. */
const crossing=W=>(t,s)=>{
  const {lips,hold=HOLD}=W, x=t.x;if(!x)return 0;
  let a=130, at=t.from;for(const [k,l] of lips.entries()){const b=l-SET;if(s<=b)return mix(at,x[k],ease((s-a)/(b-a)));if(s<=l+hold)return x[k];a=l+hold;at=x[k];}return at;
};

/* ---------- the ground ---------- */
// `faces` gives each lip its own face, [how much steeper, how long]: worlds people build have them (realm.js).
const steepness=({lips,faces,grade:[shelf,steeper,far,less]})=>s=>{
  const last=lips.at(-1);let g=shelf;for(const [k,l] of lips.entries()){const [more,long]=faces?.[k]||[steeper,far], m=long+(l===last?70:0);g+=more*ease((s-l)/30)*(1-ease((s-l-m+45)/75))-less*ease((s-l-m)/40)*(1-ease((s-l-m-70)/60));}
  return Math.tan(g*(1-ease((s-last-320)/160)*.86)*Math.PI/180);
};
export const buildPeak=(id='leviathan')=>id==='leviathan'?leviathan():id==='toys'?toystore():id==='mall'?mall():id==='heli'?cloudbreak():raise(WORLDS[id]);
// The ground from a plan, with a height every STEP metres. The builder asks for coarser ground, which is much quicker.
export function raise(W,STEP=8){
  const {long:LONG,lips,tracks:TRACKS,finale:FINALE}=W, last=lips.at(-1), slope=steepness(W), across=W.across||crossing(W);
  const rows=LONG/STEP+1, cols=2*SIDE/STEP+1, down=new Float64Array(LONG+1201);
  for(let s=1;s<down.length;s++)down[s]=down[s-1]-slope(s-.5);
  const hill=s=>{s=clamp(s,0,LONG+1199);const i=s|0;return mix(down[i],down[i+1],s-i);};
  // The top is a peak, not a ridge: it falls away to both sides up there.
  const cone=(s,x)=>-W.cone*(Math.sqrt(x*x+3600)-60)*(1-ease(s/4200));
  const floor=(s,x)=>hill(s)+cone(s,x);
  const lines=TRACKS.map(t=>Array.from({length:Math.ceil((last-170)/10)},(_,i)=>[130+i*10,Math.round(across(t,130+i*10)*10)/10]));
  lines.push(Array.from({length:110},(_,i)=>[last-310+i*10,0]));
  // How close each spot is to a track, and how high the track is there. Tracks are level from side to side and the land rises or drops away past their edges.
  const n=rows*cols, open=new Float32Array(n).fill(1), sum=new Float32Array(n), all=new Float32Array(n), H=new Float32Array(n), far=new Float32Array(n).fill(999);
  const {wall,dish}=W;
  for(const [t,line] of lines.entries()){
    const half=t===TRACKS.length?40:28, reach=170, near=new Map();
    for(let i=1;i<line.length;i++){
      const [s0,x0]=line[i-1], [s1,x1]=line[i], c=s1-s0, e=x1-x0, l=c*c+e*e;
      for(let r=Math.max(0,Math.ceil((s0-reach)/STEP));r<=Math.min(rows-1,(s1+reach)/STEP);r++)for(let q=Math.max(0,Math.ceil((Math.min(x0,x1)-reach+SIDE)/STEP));q<=Math.min(cols-1,(Math.max(x0,x1)+reach+SIDE)/STEP);q++){
        const s=r*STEP, x=q*STEP-SIDE, u=clamp(((s-s0)*c+(x-x0)*e)/l,0,1), d=Math.hypot(s-s0-c*u,x-x0-e*u), k=r*cols+q, was=near.get(k);
        if(d<reach&&(!was||d<was[0]))near.set(k,[d,s0+c*u,x0+e*u]);
      }
    }
    for(const [k,[d,s,x]] of near){const w=ease((d-half)/(reach-half-20)), u=(1-w)**2;open[k]*=w;sum[k]+=u*(floor(s,x)+(dish?dish(t,s,d):0));all[k]+=u;far[k]=Math.min(far[k],d-half);}
  }
  for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){
    const k=r*cols+q, s=r*STEP, x=q*STEP-SIDE, wild=floor(s,x)+wall(s,x)*ease((s-60)/500)*(1-.75*ease((s-last-200)/300));
    H[k]=(all[k]?wild*open[k]+(1-open[k])*sum[k]/all[k]:wild)+(W.dents?W.dents(s,x):0);
  }
  // Nowhere is a hole you can't ride out of: each spot is lifted until the lowest one just below it is lower.
  for(let r=rows-2;r>=0;r--)for(let q=0;q<cols;q++){const k=r*cols+q;let low=1e9;for(let j=-2;j<=2;j++)if(q+j>=0&&q+j<cols)low=Math.min(low,H[k+cols+j]+.035*STEP*Math.hypot(1,j));H[k]=Math.max(H[k],low);}
  // Forests in patches, thinner towards the top, none on the cliffs or on the tracks.
  const trees=new Uint8Array(rows*Math.ceil(cols/2)*2), wide=Math.ceil(cols/2)*2;
  for(let r=1;r<rows-1;r++)for(let q=1;q<cols-1;q++){
    const k=r*cols+q, s=r*STEP, x=q*STEP-SIDE, steep=Math.hypot(H[k+cols]-H[k-cols],H[k+1]-H[k-1])/2/STEP;
    const c=ease((noise(s/150,x/130,5)*.7+noise(s/46,x/46,6)*.3-.5)*5)*ease((s-500)/900)*(1-ease((steep-.75)/.3))*ease((far[k]-6)/14)*(1-ease((s-last-150)/150));
    trees[r*wide+q]=Math.round(8*c*W.woods);
  }
  const made=plan(W,across);for(const o of made.sights)if(o.tower)for(let r=Math.floor((o.s-o.r-6)/STEP);r<=(o.s+o.r+6)/STEP;r++)for(let q=Math.floor((o.x+SIDE-o.r-6)/STEP);q<=(o.x+SIDE+o.r+6)/STEP;q++)if(r>=0&&r<rows&&q>=0&&q<cols)trees[r*wide+q]=0;
  return {rows,cols,step:STEP,x0:-SIDE,s0:0,along:true,H,cover:trees,links:[],...made,
    trails:[...TRACKS,FINALE].map((t,i)=>[t.id,t.title,t.level,t.kind,i===TRACKS.length?76:58,lines[i]]),
    lifts:W.lifts,
    map:{down:[0,-1],origin:[SIDE,LONG],tall:LONG}};
}

/* ---------- what stands on it ----------
   Everything points straight down the hill and is placed by the lip of a step: [metres past the lip, metres left of the track]. The kinds of
   feature are the ones course.js builds: jumps and rails, only larger. */
export const KICKERS={ // height and angle of the snow, on a 14.5 degree run-in
  S:{h:2.2,angle:15,width:10,table:3,land:24},M:{h:3.8,angle:19.5,width:11,table:3,land:32},L:{h:5.8,angle:23.5,width:14,table:3,land:40},XL:{h:8.6,angle:27.5,width:17,table:3,land:50}
};
function plan(W,across){
  const {lips,tracks}=W, kicks=[], steel=[], sights=[], blocks=[], pads=[], panes=[], way=t=>tracks[t]||W.finale, place=(t,s)=>across(way(t),s);
  // A track and the lip of a step. `more` can turn a jump (`way`, radians to the left), hang rings after it or a pane to smash (`pane`, seconds after take-off).
  const kick=(t,k,size,off=0,name='',ring=0,more={})=>{const o=KICKERS[size], run=o.h/Math.tan(o.angle*Math.PI/360);
    kicks.push({kind:'jump',name:name||{S:'Kicker',M:'Big kicker',L:'Giant kicker',XL:'Monster kicker'}[size],size,s:lips[k]-run,x:place(t,lips[k])+off,way:0,kick:0,giant:true,colour:W.ink[t],...o,ring,...more});};
  // `rise` is how far it climbs above the snow half way along, `sway` how far it swings to each side and how often, `out` how high its end is.
  const rail=(t,k,d,off,long,o)=>steel.push({kind:'rail',s:lips[k]+d,x:place(t,lips[k])+off,way:0,h:.5,ramp:24,parts:[['down',long]],flow:true,giant:true,colour:W.ink[t],w:.5,tube:true,rise:0,out:0,...o});
  // Something that throws you, or something to smash, `d` metres past a lip and following the track. See `wonders` in freeride.js.
  const pad=(t,k,d,off,o)=>pads.push({s:lips[k]+d,x:place(t,lips[k]+d)+off,colour:W.ink[t],...o}), pane=(t,k,d,off,o)=>panes.push({s:lips[k]+d,x:place(t,lips[k]+d)+off,up:0,w:5,h:4,colour:W.ink[t],...o});
  // Big things on the open ground between the ways down, clear of every track, jump and lift. [s, x, radius] each, and `put` says what it is.
  const scatter=(step,size,put,to=lips.at(-1)+150)=>{const got=[];
    for(let i=0,s=420;s<to;s+=step,i++)for(let j=0;j<3;j++){
      const S=s+50*roll(i,j,51), x=(roll(i,j,52)*2-1)*1050, r=size(roll(i,j,53)), room=r+(j?34:46);
      if(tracks.some(t=>[-60,-30,0,30,60].some(d=>Math.abs(across(t,S+d)-x)<room))||S>lips.at(-1)-300&&Math.abs(x)<150||W.lifts.some(([,,a,b,c,d])=>Math.abs(b+(d-b)*clamp((S-a)/(c-a),0,1)-x)<r+22)||pads.some(p=>p.mid&&Math.abs(p.mid(p.across?x:S)-(p.across?S:x))<r+p.w/2+4)||got.some(o=>Math.hypot(o[0]-S,o[1]-x)<r+o[2]+24))continue;
      got.push([S,x,r]);sights.push({tower:true,s:S,x,r,seed:i*3+j,...put(r,i,j)});
    }};
  W.plan({W,lips,tracks,across,place,kick,rail,pad,pane,scatter,sights,blocks,pads,panes,kicks,steel,KICKERS});
  return {kicks,steel,sights,blocks,pads,panes};
}

/* ---------- its trail map ---------- */
export const peakMap=(id='leviathan')=>mapOf(buildPeak(id));
export function mapOf(L){
  const STEP=L.step, SIDE=-L.x0, spot=(s,x)=>[Math.round(x+SIDE),Math.round(s)], path=p=>p.map(([s,x])=>spot(s,x).join()).join(' ');
  // Height lines every 50 m, from squares of 40 m: where a line crosses the edges of each square.
  const D=Math.round(40/STEP), seen=new Map();
  for(let r=0;r+D<L.rows;r+=D)for(let q=0;q+D<L.cols;q+=D){
    const c=[[r,q],[r,q+D],[r+D,q+D],[r+D,q]], h=c.map(([a,b])=>L.H[a*L.cols+b]), low=Math.ceil(Math.min(...h)/50), high=Math.floor(Math.max(...h)/50);
    for(let l=low;l<=high;l++){const y=l*50, cut=[];for(let i=0;i<4;i++){const a=h[i], b=h[(i+1)%4];if(a<y!==b<y){const u=(y-a)/(b-a), p=c[i], o=c[(i+1)%4];cut.push(spot(mix(p[0],o[0],u)*STEP,mix(p[1],o[1],u)*STEP-SIDE));}}
      for(let i=1;i<cut.length;i+=2)seen.set(l,(seen.get(l)||'')+`M${cut[i-1]}L${cut[i]}`);}
  }
  // How high a trail starts is counted from the lowest place any of them ends. The peak it is on is what the menu calls its side.
  const foot=Math.min(...L.trails.map(t=>height(L,t[5].at(-1))));
  return {lines:L.trails.map(([id,title,level,kind,,line])=>[id,'',title,level,Math.round(line.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-line[i][0],p[1]-line[i][1]),0)),Math.round(height(L,line[0])-height(L,line.at(-1))),Math.round(height(L,line[0])-foot),path(line.filter((p,i)=>i%4===0||i===line.length-1)),L.courses?.find(c=>c.id===id)?.peak||'',kind]),
    contours:[...seen].map(([l,d])=>[l*50,d]),lifts:L.lifts.map(([n,k,a,b,c,d])=>[n,k,...spot(a,b),...spot(c,d)]),links:[]};
}
const height=(L,[s,x])=>L.H[Math.round(s/L.step)*L.cols+Math.round((x-L.x0)/L.step)];
