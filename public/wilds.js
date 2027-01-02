/* The land around and between the resorts: real peaks and valleys on a 32 metre grid (tools/wild.py). Resorts that are neighbours share one piece of it,
   so you can go over the top from one and come down in the other. This says what it is like at a spot on one resort's own map, where s runs down that
   resort and x to the left. No graphics in here: what it looks like from afar is in wildview.js. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const HEM=900;   // metres inside the end of the land where you are turned back, so you never see it end
const BLEND=80;         // metres over which a resort's own fine survey turns into this coarser one
export const NEAR=1200; // this close, a neighbour's map is made ready
export const NEXT=250;   // this close to a neighbour's survey, its own map takes over

export function openWild(d,run,survey){
  const me=d.resorts.find(r=>r.run===run);if(!me)return null;
  const field=d.field||=survey({...d,s0:0,x0:0,mid:0}), H=field.H, {rows,cols,step}=d, [a,b]=me.down, wide=Math.ceil(cols/2)*2;
  // How many eighths of each square are under trees, and how hard the wind has packed it: bare crests are firm, hollows are full of snow.
  if(!d.woods){
    const W=d.woods=new Uint8Array(rows*wide), P=d.packed=new Uint8Array(rows*wide);for(let i=0;i<d.trees.length;i++){const c=d.trees.charCodeAt(i), v=c>92?c-36:c-35;W[i*2]=v/9|0;W[i*2+1]=v%9;}
    for(let i=1;i<rows-1;i++)for(let j=1;j<cols-1;j++){const k=i*cols+j, lap=(H[k-1]+H[k+1]+H[k-cols]+H[k+cols]-4*H[k])/step/step;P[i*wide+j]=255*clamp(-lap*60-.15,0,1)*(1-W[i*wide+j]/8);}
  }
  const east=(s,x)=>me.e+s*a-x*b, north=(s,x)=>me.n+s*b+x*a, low=d.low-me.top;
  const pick=(G,s,x)=>{const u=clamp((north(s,x)-d.n0)/step,0,rows-1.001), v=clamp((east(s,x)-d.e0)/step,0,cols-1.001), i=u|0, j=v|0, p=u-i, q=v-j, k=i*wide+j;return (G[k]*(1-q)+G[k+1]*q)*(1-p)+(G[k+wide]*(1-q)+G[k+wide+1]*q)*p;};
  const fromEarth=(e,n)=>{const u=e-me.e, v=n-me.n;return [u*a+v*b,v*a-u*b];};
  const box=r=>{const p=[[0,r.x0],[r.length,r.side]].map(([s,x])=>fromEarth(r.e+s*r.down[0]-x*r.down[1],r.n+s*r.down[1]+x*r.down[0]));return [Math.min(p[0][0],p[1][0]),Math.max(p[0][0],p[1][0]),Math.min(p[0][1],p[1][1]),Math.max(p[0][1],p[1][1])];};
  const c=[fromEarth(d.e0,d.n0),fromEarth(d.e0+(cols-1)*step,d.n0+(rows-1)*step)], ends=[0,1].flatMap(k=>[Math.min(c[0][k],c[1][k]),Math.max(c[0][k],c[1][k])]);
  const next=d.resorts.filter(r=>r!==me).map(r=>({run:r.run,box:box(r)})), off=([s0,s1,x0,x1],s,x)=>Math.hypot(Math.max(s0-s,0,s-s1),Math.max(x0-x,0,x-x1));
  return {data:d,me,bearing:Math.atan2(b,a),ends,hem:[ends[0]+HEM,ends[1]-HEM,ends[2]+HEM,ends[3]-HEM],
    at:(s,x)=>field.at(north(s,x)-d.n0,0,east(s,x)-d.e0)+low,
    // 1 well inside this resort's own survey, 0 outside it, and in between along the edge.
    inside:(s,x)=>{const g=Math.min(s,me.length-s,x-me.x0,me.side-x);if(g>=BLEND)return 1;if(g<=0)return 0;const t=g/BLEND;return t*t*(3-2*t);},
    woods:(s,x)=>pick(d.woods,s,x)/8, packed:(s,x)=>pick(d.packed,s,x)/255,
    onEarth:(s,x)=>[east(s,x),north(s,x)], fromEarth,
    peaks:d.peaks.map(([name,height,e,n])=>{const [s,x]=fromEarth(e,n);return {name,height,s,x};}).filter(p=>p.s>ends[0]+HEM&&p.s<ends[1]-HEM&&p.x>ends[2]+HEM&&p.x<ends[3]-HEM),
    // The neighbour whose mountain you are coming to, and how many metres off its survey is.
    coming:(s,x)=>{let best=null;for(const r of next){const far=off(r.box,s,x);if(!best||far<best.far)best={run:r.run,far};}return best;},
    // How far off this resort's own survey you are.
    gone:(s,x)=>off([0,me.length,me.x0,me.side],s,x)};
}
/* From one resort's map to its neighbour's: the same spot, speed and direction, in the other's numbers. `p` is anything with s, x and maybe y and base. */
export function across(from,to){
  const turn=from.bearing-to.bearing, up=from.me.top-to.me.top, c=Math.round(Math.cos(turn)), n=Math.round(Math.sin(turn));
  return {turn,up,spot:(s,x)=>to.fromEarth(...from.onEarth(s,x)),way:(s,x)=>[s*c-x*n,x*c+s*n],
    move(p){[p.s,p.x]=this.spot(p.s,p.x);if('y' in p)p.y+=up;if('base' in p)p.base+=turn;return p;}};
}
