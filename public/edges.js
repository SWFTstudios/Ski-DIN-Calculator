/* Everything with an edge can be ridden: walls, window sills, awnings, the roofs of huts, kerbs of snow. No place names and no graphics in here.
   A street course describes what stands about as plain boxes (`solids`, see rooms.js), and `edgesOf(solids, ground)` gives back their tops as things to slide, in the
   same form as rails in course.js. What a box may say about itself: `edge: false` nobody rides it, `edge: 'Window sill'` what the player reads.
   A box against a taller one (a sill on a wall) gets `back`, the side the wall is on: 1 left, -1 right. Whoever slides it sideways stays that much further out.
   Only edges that run down the hill count. One across it is a wall to you. */
const NAMES={ceiling:'Ledge',parapet:'Wall',stone:'Stone wall',brick:'Roof wall',shed:'Shed roof',arch:'Bridge wall',cabinet:'Filing cabinet',sill:'Window sill',belt:'Stone moulding',awning:'Awning',bank:'Snow wall',hedge:'Hedge'};
const SHORTEST=.8, HIGHEST=4.5; // metres long, and metres over the higher of the two sides. Nobody gets onto anything taller
export const HOPUP=.8; // a pop from the snow is only helped onto edges this much higher than your feet
export function edgesOf(solids,ground){
  const BIN=8, bins=new Map(), near=s=>bins.get(Math.floor(s/BIN))||[];
  for(const b of solids)for(let k=Math.floor((b.s0-.5)/BIN);k<=(b.s1+.5)/BIN;k++){if(!bins.has(k))bins.set(k,[]);bins.get(k).push(b);}
  // Walls are built in pieces. The ones in a line, each about as high as the last, are one edge.
  const lines=new Map(), runs=[];
  for(const b of [...solids].sort((a,b)=>a.s0-b.s0)){
    if(b.edge===false)continue;const m=(b.s0+b.s1)/2, x=(b.x0+b.x1)/2, top=b.y1;
    if(near(m).some(o=>o!==b&&m>o.s0&&m<o.s1&&x>o.x0&&x<o.x1&&o.y1>top+.02&&o.y0<top+1.5))continue; // something stands on it, or there is no room over it
    if(top-Math.max(ground(m,b.x0-.4),ground(m,b.x1+.4))>HIGHEST||top-Math.min(ground(m,b.x0-.4),ground(m,b.x1+.4))<.15)continue;
    const key=Math.round(b.x0*20)+','+Math.round(b.x1*20), last=lines.get(key);
    if(last&&Math.abs(last.s1-b.s0)<.12&&Math.abs(last.pts.at(-1)[1]-top)<.4){last.pts.push([b.s1,top]);last.s1=b.s1;continue;}
    const r={s0:b.s0,s1:b.s1,x,w:b.x1-b.x0,b,pts:[[b.s0,top],[b.s1,top]]};lines.set(key,r);runs.push(r);
  }
  return runs.filter(r=>r.s1-r.s0>=SHORTEST).map(({s0,s1,x,w,b,pts})=>{
    const m=(b.s0+b.s1)/2, tall=o=>o!==b&&o.y1>b.y1+.8&&o.y0<b.y1+.5&&m>o.s0&&m<o.s1, back=near(m).some(o=>tall(o)&&Math.abs(o.x0-b.x1)<.2)?1:near(m).some(o=>tall(o)&&Math.abs(o.x1-b.x0)<.2)?-1:0;
    const steel=s=>{let i=1;while(i<pts.length-1&&s>pts[i][0])i++;const [a,c]=[pts[i-1],pts[i]], t=Math.max(0,Math.min(1,(s-a[0])/(c[0]-a[0])));return a[1]+(c[1]-a[1])*t;};
    return {kind:'edge',edge:true,name:typeof b.edge==='string'?b.edge:NAMES[b.look]||b.what||'Ledge',s:s0,x,on:0,off:s1-s0,end:s1-s0,lip:0,w,h:b.y1-ground(s0,x),box:true,ledge:true,bare:true,street:true,back,steel,shape:()=>0};
  });
}
/* Which of them, and of the rails, are anywhere near a spot. `far` is how many metres before its start a thing already matters. */
export function nearList(rails,edges){
  const S=8, X=12, bins=new Map(), NONE=[], put=(f,far)=>{const w=f.w/2+(f.side?6:0)+4;for(let i=Math.floor((f.s-far)/S);i<=(f.s+f.end+8)/S;i++)for(let j=Math.floor((f.x-w)/X);j<=(f.x+w)/X;j++){const k=i*1000+j;if(!bins.has(k))bins.set(k,[]);bins.get(k).push(f);}};
  for(const f of rails)put(f,50);for(const f of edges)put(f,14);
  return (s,x)=>bins.get(Math.floor(s/S)*1000+Math.floor(x/X))||NONE;
}
