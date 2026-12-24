/* The mountain as plain numbers: one run from the start hut to the lodge. No graphics in here.
   s is metres downhill on the map, x is metres across the trail (positive is camera left), heights are metres.
   The rider and the snow you see both read height(), so what you ride is what you see. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
const rad=Math.PI/180;

/* ---------- snow shapes, measured from the feature's start ---------- */
// A takeoff is a true circular arc, so the lip angle and the squeeze on the way up belong together.
function jump(f){
  const R=f.h/(1-Math.cos(f.angle*rad)), run=R*Math.sin(f.angle*rad), knuckle=run+f.table, deck=f.deck??f.h*.86;
  const a=.16,b=.34,peak=1/(1-(a+b)/2); // landing: round knuckle, straight pitch, soft runout
  return Object.assign(f,{lip:run,knuckle,end:knuckle+f.land,R,shape(d){
    if(d<=0||d>=f.end)return 0;
    if(d<=run)return R-Math.sqrt(R*R-d*d);
    if(d<knuckle){const k=(d-run)/f.table;return f.deck===undefined?f.h-.14+(deck-f.h+.14)*k:deck;}
    const u=(d-knuckle)/f.land, g=u<a?peak*u*u/(2*a):u<1-b?peak*(u-a/2):1-peak*(1-u)**2/(2*b);
    return deck*(1-g);
  }});
}
function roller(f){return Object.assign(f,{end:f.long*f.count,shape:d=>d<=0||d>=f.end?0:f.h*(1-Math.cos(2*Math.PI*d/f.long))/2});}
// Rails and boxes: `path` lists [metres along, height above the snow]. Corners are rounded like bent steel.
function rail(f){
  const P=f.path, raw=d=>{d=Math.max(d,P[0][0]);let i=1;while(i<P.length-1&&d>P[i][0])i++;const [a,b]=[P[i-1],P[i]];return a[1]+(b[1]-a[1])*(d-a[0])/(b[0]-a[0]);};
  const lip=f.ramp||7, on=f.ramp?lip:7.5, top=d=>{const u=d-on;return (raw(u-.7)+raw(u-.35)+2*raw(u)+raw(u+.35)+raw(u+.7))/6;}, lift=P[0][1]-(f.ramp?0:.03);
  return Object.assign(f,{on,off:on+P.at(-1)[0],lip,end:on+P.at(-1)[0],w:f.w||.12,top,
    // Groom the approach flush to the steel. A short snow apron falls away underneath it.
    shape:d=>d<=0?0:f.ramp?lift*ease(d/lip)*(1-ease((d-lip)/1.4)):d>lip?0:lift*(d/lip)**1.35});
}
const build={jump,roller,rail};
// Snow features taper at the sides instead of ending in a wall.
function snow(f,d,dx){
  if(d<=0||d>=(f.kind==='rail'?f.lip+(f.ramp?1.4:0):f.end))return 0;
  const h=f.shape(d);if(!h)return 0;
  const half=(f.kind==='rail'?Math.max(1.15,f.w/2+.7):f.width/2+(f.kind==='jump'?1.4*ease((d-f.lip)/3):0));
  const side=(Math.abs(dx)-half)/(.35+h*(f.soft||.85));
  return side<=0?h:side>=1?0:h*(1-ease(side));
}

/* ---------- a run ---------- */
export function makeCourse({grade,roughness=0,ramp=0,bends=[],width=[[0,40]],features=[],length=400,finish=length+1e6}){
  const STEP=.5, from=-60, n=Math.ceil((length+260)/STEP)+1, H=new Float64Array(n), G=new Float64Array(n);
  const lerp=(t,s)=>{let i=1;while(i<t.length-1&&s>t[i][0])i++;const a=t[i-1]||t[0],b=t[i]||a;return a===b?a[1]:a[1]+(b[1]-a[1])*ease((s-a[0])/(b[0]-a[0]));};
  // Every jump is dug into its own step: the hill itself falls away under the landing, so you meet it at a slant, not flat.
  const steps=features.filter(f=>f.step).map(f=>{const j=jump({...f}), a=f.s+j.knuckle-1, b=f.s+j.end-f.land*.3;return s=>f.step*(ease((s-a)/5)-ease((s-b)/(f.land*.45)));});
  for(let i=0;i<n;i++){const s=from+i*STEP;G[i]=-Math.tan((lerp(grade,s)+Math.max(0,...steps.map(f=>f(s))))*rad);}
  for(let i=1;i<n;i++)H[i]=H[i-1]+(G[i]+G[i-1])/2*STEP;
  const zero=H[Math.round(-from/STEP)];
  const base=s=>{const q=clamp((s-from)/STEP,0,n-1.001),i=q|0,t=q-i,u=1-t;
    return H[i]*u*u*(1+2*t)+H[i+1]*t*t*(3-2*t)+STEP*(G[i]*t*u*u-G[i+1]*t*t*u)-zero;};
  const pitch=s=>{const q=clamp((s-from)/STEP,0,n-1.001),i=q|0;return G[i]+(G[i+1]-G[i])*(q-i);};
  // Bends slide the whole trail sideways between two points. Feature sections stay straight.
  const centre=s=>bends.reduce((x,[a,b,dx])=>x+dx*ease((s-a)/(b-a)),0);
  const bend=s=>(centre(s+.5)-centre(s-.5));
  const curve=s=>(centre(s+2)+centre(s-2)-2*centre(s))/4;
  const half=s=>lerp(width,s)/2;
  const list=features.map(f=>build[f.kind]({...(f.kind==='rail'?{ramp}:{}),...f})).sort((a,b)=>a.s-b.s);
  const height=(s,x)=>{
    let h=0, wear=roughness;
    for(const f of list){if(f.s>s+6)break;
      // Park crews smooth the run-ins and landings. Fade the ripples out before the lip.
      if(wear && s<f.s+f.end+6)wear*=ease(Math.max(f.s-s,s-f.s-f.end)/6);
      if(s>f.s&&s<f.s+f.end){const g=snow(f,s-f.s,x-f.x);if(g>h)h=g;}}
    const e=Math.abs(x)-half(s);
    const ruts=wear?wear*(.045*Math.sin(.48*s+.78*x)+.012*Math.sin(.87*s-1.9*x+.6*Math.sin(s*.32))):0;
    return base(s)+h+ruts+(e>0?e<8?.02*e*e:1.28+.32*(e-8):0);
  };
  const railY=(f,s)=>base(s)+f.top(s-f.s);
  return {length,finish,roughness,features:list,rails:list.filter(f=>f.kind==='rail'),base,pitch,centre,bend,curve,half,height,railY};
}
// A plain even slope, for tests and practice.
export const plainSlope=(degrees=10,features=[],length=1200)=>makeCourse({grade:[[-60,degrees],[length,degrees]],features,length,width:[[0,60],[length,60]]});

/* ---------- Laps Mountain: about a kilometre, green cruise to big park to the lodge ---------- */
const S=(s,x)=>({kind:'jump',name:'Small table',size:'S',s,x,h:.8,angle:13,table:5,land:19,width:4.6,step:5});
const M=(s,x)=>({kind:'jump',name:'Medium table',size:'M',s,x,h:1.6,angle:20,table:9,land:36,width:5.2,step:12});
const L=(s,x)=>({kind:'jump',name:'Large table',size:'L',s,x,h:2.6,angle:26,table:14,land:38,width:6,step:12});
export const MOUNTAIN={
  length:1090,finish:1004,roughness:1,ramp:12,
  grade:[[-60,3],[4,5],[30,9],[70,12],[118,10],[150,8.5],[395,8.5],[430,14],[495,15.5],[540,9],[650,8.5],[705,12],[735,8.5],[880,8.5],[930,13],[965,9],[1010,2.5],[1100,0]],
  bends:[[24,140,20],[392,470,-26],[470,540,18],[884,985,-14]],
  width:[[0,26],[40,30],[140,34],[390,36],[430,27],[515,27],[550,36],[870,38],[960,40],[1010,62],[1100,70]],
  features:[
    {kind:'roller',name:'Rollers',s:78,x:0,h:.75,long:15,count:3,width:15,soft:3},
    S(156,5.6),{...S(156,-5.6),angle:15,h:.95},
    {kind:'rail',name:'Wide box',s:222,x:0,w:1.1,box:true,colour:'#1b7fd1',path:[[0,.42],[34,.42]]},
    {kind:'rail',name:'Flat rail',s:224,x:8,colour:'#e8452b',path:[[0,.5],[36,.5]]},
    {kind:'rail',name:'Flat box',s:226,x:-8,w:.6,box:true,colour:'#f2b21d',path:[[0,.5],[35,.5]]},
    M(288,0),{...S(290,12.4),name:'Side hit',width:3.2,h:1.3,angle:21,table:4,land:34,step:0},
    {kind:'rail',name:'Long tube',s:548,x:0,w:.3,tube:true,colour:'#202a3c',path:[[0,.6],[42,.6]]},
    {kind:'rail',name:'Down-flat-down',s:548,x:7.4,w:.6,box:true,colour:'#d53b7a',path:[[0,.5],[14,.5],[25,1.5],[42,.5]]},
    {kind:'rail',name:'Rainbow',s:550,x:-7.4,w:.5,box:true,colour:'#23a36b',path:Array.from({length:14},(_,i)=>[i*3,.5+1.2*Math.sin(Math.PI*i/13)])},
    {kind:'roller',name:'Roller',s:612,x:0,h:1.1,long:19,count:1,width:20,soft:3},
    {kind:'jump',name:'Step-down',size:'M',s:652,x:0,h:1.4,angle:16,table:7,land:36,deck:.5,width:7,step:12},
    {kind:'rail',name:'The long one',s:738,x:-8,colour:'#e8452b',path:[[0,.55],[52,.55]]},
    {kind:'rail',name:'Kinked rail',s:738,x:8,colour:'#8e44ad',path:[[0,.5],[16,.5],[28,1.5],[48,.5]]},
    {kind:'rail',name:'Butter box',s:742,x:0,w:1.8,box:true,colour:'#1b7fd1',path:[[0,.4],[42,.4]]},
    L(812,3.2),{...S(820,-9.5),h:1.1,angle:17,table:6,step:0},
    {kind:'roller',name:'Last roller',s:900,x:0,h:.8,long:16,count:1,width:18,soft:3}
  ]
};
