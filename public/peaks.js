/* Made-up mountains, far bigger than real ones: how one is built, and Leviathan Peak. The others are in worlds.js. No graphics in here and nothing to download: the ground is worked out from the numbers below when
   you pick the mountain, the same on every phone. It comes out in the form free roam reads (roam.js), so you ride it like any other open mountain.
   s runs down the hill and x to the left of it, in metres.

   Leviathan Peak falls in eight giant steps. Each step is a shelf that builds your speed and then a long steep face, and all four tracks cross every
   step, so there is always something to jump off and always somewhere steep to land. Riders who don't jump just ride down the face. */
import {roll} from './roam.js';
import {WORLDS} from './worlds.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);}, mix=(a,b,t)=>a+(b-a)*t;
const noise=(x,y,k)=>{const i=Math.floor(x), j=Math.floor(y), u=ease(x-i), v=ease(y-j);return mix(mix(roll(i,j,k),roll(i+1,j,k),u),mix(roll(i,j+1,k),roll(i+1,j+1,k),u),v);};
const STEP=8, SIDE=1200;
const LEV=Array.from({length:8},(_,k)=>620+k*640), HOLD=225, SET=90; // metres after a lip and before the next one where a track runs straight, so you take off and land in line

/* Where each track crosses each step, in metres left of the middle. */
const TRACKS=[
  {id:'levsky',title:'Sky Ladder',level:'double',kind:'piste',from:0,x:[0,-60,-20,-110,-50,-130,0,0]},
  {id:'levbone',title:'Backbone',level:'black',kind:'piste',from:60,x:[165,300,440,400,290,410,190,45]},
  {id:'levglass',title:'The Glasshouse',level:'black',kind:'piste',from:-60,x:[-205,-370,-530,-690,-590,-540,-195,-45]},
  {id:'levlong',title:'Long Way Down',level:'green',kind:'piste',from:120,x:[330,490,650,800,690,770,560,310]}
];
/* What a mountain is made from. `lips` is where each step begins, `grade` how steep it is in degrees: [the shelves, how much more on the faces, how
   long a face is, how much less right after one]. `cone` is how fast it falls away to the sides near the top, `wall` how high the land stands beside the
   tracks, `dish` how far the sides of a track curl up, and `woods` how much forest there is. `plan` puts everything on it. */
const LEVIATHAN={long:6000,lips:LEV,tracks:TRACKS,finale:{id:'levbelly',title:'The Belly',level:'black',kind:'piste'},ink:['#ff3d81','#ffb000','#22d3ee','#3ddc84','#a855f7'],grade:[14.5,15,215,6],cone:.24,woods:1,plan:leviathan,
  wall:(s,x)=>{ // canyon walls, shoulders you can ride, and gullies that drop away
    const a=noise(s/310,x/190,1), b=noise(s/120+9,x/95,2);
    return -34+128*a**1.25+26*(b-.5)+150*ease((Math.abs(x)-860)/300)*(.7+.6*noise(s/260,3,4));
  },lifts:[['Leviathan Gondola','gondola',5790,-330,300,-330],['Tail Chair','chair_lift',4330,-900,2150,-860]]};
const worldOf=id=>WORLDS[id]||LEVIATHAN;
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
export const buildPeak=(id='leviathan')=>raise(worldOf(id));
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
export const JAW=[[-6,17.6],[-12,17.4],[-18,16.6],[-24,14.8]]; // the lower jaw of the skull lies on the snow along here, to each side: metres down the hill and across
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
      if(tracks.some(t=>[-60,-30,0,30,60].some(d=>Math.abs(across(t,S+d)-x)<room))||S>lips.at(-1)-300&&Math.abs(x)<150||W.lifts.some(l=>Math.abs((l[3]+l[5])/2-x)<r+22)||pads.some(p=>p.mid&&Math.abs(p.mid(p.across?x:S)-(p.across?S:x))<r+p.w/2+4)||got.some(o=>Math.hypot(o[0]-S,o[1]-x)<r+o[2]+24))continue;
      got.push([S,x,r]);sights.push({tower:true,s:S,x,r,seed:i*3+j,...put(r,i,j)});
    }};
  W.plan({W,lips,tracks,across,place,kick,rail,pad,pane,scatter,sights,blocks,pads,panes,kicks,steel,KICKERS});
  return {kicks,steel,sights,blocks,pads,panes};
}
function leviathan({lips,tracks:TRACKS,across,kick,rail,scatter,sights,blocks}){
  const at=(t,k)=>[lips[k],t===4?0:TRACKS[t].x[k]];
  const curl=(m,n)=>({sway:m,waves:n});

  // Sky Ladder: jumps, each bigger than the last.
  kick(0,0,'M',0,'First rung');kick(0,1,'L',0,'Second rung',1);kick(0,2,'L',-9);kick(0,2,'M',9);kick(0,3,'XL',0,'Third rung',2);
  rail(0,4,-60,10,130,{name:'Launch rail',rise:5,out:4,w:.6});kick(0,4,'L',-9);kick(0,5,'XL',0,'Fourth rung',2);kick(0,6,'XL',-9,'Cloud nine',3);kick(0,6,'L',11);
  // Backbone: grind the spine of the thing itself.
  kick(1,0,'M',0,'Tail flick');rail(1,1,-40,0,190,{name:'The Tailbone',rise:4,colour:'#efe6d2',w:.62,bone:true,...curl(7,1)});kick(1,2,'L',9);rail(1,2,-45,-10,150,{name:'Rib rail',rise:3,...curl(-3,1)});
  kick(1,3,'L',0,'Over the ribs',2);rail(1,4,-60,0,250,{name:'The Backbone',rise:9,colour:'#efe6d2',w:.7,bone:true,...curl(9,1.5)});kick(1,5,'XL',13);rail(1,5,-40,-13,150,{name:'Knuckle rail',rise:4,...curl(3,1)});kick(1,6,'L',0,'Out of the jaws',1);
  // The Glasshouse: long tubes of ice between the crystals.
  const glass={glass:true,colour:'#8be9ff',w:.7};
  rail(2,0,-40,0,150,{name:'Glass slide',rise:3,...glass,...curl(4,1)});kick(2,1,'M',9);rail(2,1,-40,-9,140,{name:'Icicle',rise:4,...glass});kick(2,2,'L',0,'Chandelier',2);
  for(const [i,off] of [-7,0,7].entries())rail(2,3,-50+i*14,off,150,{name:['Left pipe','Middle pipe','Right pipe'][i],rise:3+i,...glass});
  kick(2,4,'L',-9);rail(2,4,-40,9,150,{name:'Cold snap',rise:5,...glass,...curl(3,1)});rail(2,5,-60,0,240,{name:'The long glass',rise:8,...glass,...curl(-8,1.5)});kick(2,6,'XL',0,'Break the glass',2);
  // Long Way Down: the same mountain for a first visit. Wide, low and easy to ride round.
  for(const k of [0,2,3,5])kick(3,k,'S',k===3?0:8,'Easy kicker');kick(3,6,'M',0);
  for(const [k,off] of [[1,0],[2,-9],[4,0],[5,-9]])rail(3,k,-40,off<0||k===5?-9:off,90,{name:'Wide slide',tube:false,box:true,w:1.6,h:.4});
  // The Belly: everybody comes out here.
  kick(4,7,'XL',0,'The Leviathan',3);kick(4,7,'L',-21);kick(4,7,'M',21);
  for(const [i,off] of [-20,-10,10,20].entries())rail(4,7,372+i%2*8,off,44,{name:'Crowd rail',...(i%2?{tube:false,box:true,w:.8}:{}),colour:['#ff3d81','#22d3ee','#ffb000','#3ddc84'][i],...curl(i%2?0:2,1)});

  /* Scenery. `sights` are drawn by peaksview.js, `blocks` are the parts of it you can ride into: [s, x, radius, height]. */
  const ribs=(t,k,d,long,wide,tall)=>{const [s,x]=at(t,k), n=Math.round(long/15);for(let i=0;i<=n;i++){const u=i/n, big=.55+.45*Math.sin(Math.PI*u)**.7;for(const side of [-1,1])blocks.push([s+d+long*u,x+side*wide*big,1.05,14]);}
    sights.push({kind:'ribs',s:s+d+long/2,s0:s+d,x,long,n,wide,tall});};
  ribs(1,1,-25,150,25,20);ribs(1,4,-45,210,27,30);
  const skull=lips[6]-88, jaw=across(TRACKS[1],skull);sights.push({kind:'skull',s:skull,x:jaw});for(const side of [-1,1]){blocks.push([skull,jaw+side*17,1.1,16]);for(const [z,x] of JAW)blocks.push([skull+z,jaw+side*x,1,3]);}
  // Crystals crowd the edges of the Glasshouse and stand here and there in the rest of the mountain.
  const crystal=(s,x,tall,i)=>{sights.push({kind:'crystal',s,x,tall,seed:i,hue:roll(i,3,8)});blocks.push([s,x,1.1,tall*.8]);};
  for(let s=260,i=0;s<4960;s+=46,i++)for(const side of [-1,1]){const r=roll(i,side+2,7);if(r<.3)continue;crystal(s+18*r,across(TRACKS[2],s)+side*(33+15*roll(i,side+5,7)),7+19*r**2,i*2+(side>0));}
  for(const k of [1,3,5])sights.push({kind:'arch',s:lips[k]-150,x:across(TRACKS[2],lips[k]-150),way:Math.atan((across(TRACKS[2],lips[k]-140)-across(TRACKS[2],lips[k]-160))/20),wide:35,tall:30,seed:k});
  for(const o of sights.filter(o=>o.kind==='arch'))for(const side of [-1,1])blocks.push([o.s-side*35*Math.sin(o.way),o.x+side*35*Math.cos(o.way),1.2,16]);
  sights.push({kind:'gate',s:178,x:20,wide:58,tall:17,text:'LEVIATHAN PEAK',colour:'#ff3d81'},{kind:'gate',s:lips[7]-175,x:0,wide:44,tall:24,text:'THE BELLY',colour:'#a855f7'},{kind:'stadium',s:lips[7]+440,x:0});
  scatter(62,u=>8+15*u**1.7,(r,i,j)=>({kind:'spire',tall:r*(4.2+3.4*roll(i,j,54))}));for(const o of sights)if(o.tower)blocks.push([o.s,o.x,o.r*.92,o.r*4]);
}

/* ---------- its trail map ---------- */
export const peakMap=(id='leviathan')=>mapOf(buildPeak(id));
export function mapOf(L){
  const spot=(s,x)=>[Math.round(x+SIDE),Math.round(s)], path=p=>p.map(([s,x])=>spot(s,x).join()).join(' ');
  // Height lines every 50 m, from squares of 40 m: where a line crosses the edges of each square.
  const D=5, seen=new Map();
  for(let r=0;r+D<L.rows;r+=D)for(let q=0;q+D<L.cols;q+=D){
    const c=[[r,q],[r,q+D],[r+D,q+D],[r+D,q]], h=c.map(([a,b])=>L.H[a*L.cols+b]), low=Math.ceil(Math.min(...h)/50), high=Math.floor(Math.max(...h)/50);
    for(let l=low;l<=high;l++){const y=l*50, cut=[];for(let i=0;i<4;i++){const a=h[i], b=h[(i+1)%4];if(a<y!==b<y){const u=(y-a)/(b-a), p=c[i], o=c[(i+1)%4];cut.push(spot(mix(p[0],o[0],u)*STEP,mix(p[1],o[1],u)*STEP-SIDE));}}
      for(let i=1;i<cut.length;i+=2)seen.set(l,(seen.get(l)||'')+`M${cut[i-1]}L${cut[i]}`);}
  }
  return {lines:L.trails.map(([id,title,level,kind,,line])=>[id,'',title,level,Math.round(line.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-line[i][0],p[1]-line[i][1]),0)),Math.round(height(L,line[0])-height(L,line.at(-1))),0,path(line.filter((p,i)=>i%4===0||i===line.length-1)),'',kind]),
    contours:[...seen].map(([l,d])=>[l*50,d]),lifts:L.lifts.map(([n,k,a,b,c,d])=>[n,k,...spot(a,b),...spot(c,d)]),links:[]};
}
const height=(L,[s,x])=>L.H[Math.round(s/STEP)*L.cols+Math.round((x+SIDE)/STEP)];
