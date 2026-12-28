/* A lift, in numbers: where its towers stand, how high the cable hangs, how fast it goes. The picture (roamview.js) and riding up on it
   (rideup.js) both read it here, so the chair you sit on hangs from the cable you see. No graphics in here. World metres: x across, y up, z down the hill. */
const mix=(a,b,t)=>a+(b-a)*t, pi=Math.PI;
export const TALL=9.3, LOW=3.4, HANG=2.9, HALF=2.1, ROOM=5.6; // the cable at a tower and in the stations, from the cable to the seat, from the middle to each cable, and the least room under it
export const isCabin=l=>l.kind==='gondola'||l.kind==='mixed_lift';
// Fixed chairs creep. The ones that let go of the cable in the station, and gondolas, go twice as fast.
export const isFast=l=>isCabin(l)||/express|xpress|super|speed|six|bubble|quad/i.test(l.name||'');
export const FLAT=7, END=24; // the cable runs level this far in the stations, and the first tall tower stands this far from the end
export function towersOf(foot,top,long){
  const at=k=>[mix(foot[0],top[0],k),mix(foot[1],top[1],k)], f=Math.min(.12,FLAT/long), e=Math.min(.35,END/long), n=Math.max(1,Math.round((long-2*END)/70));
  return [foot,at(f),...Array.from({length:n+1},(_,i)=>at(mix(e,1-e,i/n))),at(1-f),top];
}
export function liftLine(course,l){
  const last=l.posts.length-1, station=i=>i<2||i>last-2;
  // A station is as high as the snow under the seats you ride up in, which on a side slope is not the snow in the middle.
  const deck=(s,x)=>Math.max(course.ground(s,x),course.ground(s-Math.sin(l.way)*HALF,x+Math.cos(l.way)*HALF)), pts=l.posts.map(([s,x],i)=>[x,station(i)?deck(s,x)+LOW:course.ground(s,x)+TALL,s]);
  // Where the hill bulges up between two towers, the crew builds them taller. The stations stay where you can sit down.
  for(let i=2;i<last;i++)for(let u=.1;u<1;u+=.1){
    const p=pts[i-1], q=pts[i], a=!station(i-1), b=!station(i);if(!a&&!b)continue;
    const low=course.ground(mix(p[2],q[2],u),mix(p[0],q[0],u))+(a&&b?ROOM:LOW)-mix(p[1],q[1],u);
    if(low>0){if(a&&b){p[1]+=low;q[1]+=low;}else if(b)q[1]+=low/u;else p[1]+=low/(1-u);}
  }
  const along=[0];for(let i=1;i<=last;i++)along.push(along[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][2]-pts[i-1][2]));
  const wide=[Math.cos(l.way),0,-Math.sin(l.way)], on=[Math.sin(l.way),0,Math.cos(l.way)], long=along[last], turn=pi*HALF, loop=2*(long+turn), many=Math.max(2,Math.round(loop/(isCabin(l)?34:17)));
  /* The cable `a` metres from the foot, `off` metres out from the middle and `past` metres further on. */
  const at=(a,off=HALF,past=0)=>{a=Math.max(0,Math.min(long,a));let i=1;while(i<last&&along[i]<a)i++;const u=(a-along[i-1])/(along[i]-along[i-1]||1);return pts[i].map((v,k)=>mix(pts[i-1][k],v,u)+wide[k]*off+on[k]*past);};
  /* The whole way round: up, round the big wheel at the top, down, and round the one at the foot. `yaw` is the way a chair there points. */
  const go=d=>{
    d=(d%loop+loop)%loop;if(d<=long)return {at:at(d),yaw:l.way};
    d-=long;if(d<turn){const f=d/HALF;return {at:at(long,HALF*Math.cos(f),HALF*Math.sin(f)),yaw:l.way-f};}
    d-=turn;if(d<=long)return {at:at(long-d,-HALF),yaw:l.way-pi};
    const f=(d-long)/HALF;return {at:at(0,-HALF*Math.cos(f),-HALF*Math.sin(f)),yaw:l.way-pi-f};
  };
  return {l,name:l.name,way:l.way,pts,along,long,wide,on,turn,loop,many,at,go,cabin:isCabin(l),speed:isFast(l)?5:2.4,gap:loop/many};
}
/* The lift you would take to get to a spot: the one there if it is a lift, else the nearest whose top is not below you. */
export function liftTo(course,s,x,name=''){
  const real=(course.lifts||[]).filter(l=>!l.carpet&&!/bar|platter|rope|tow|drag/.test(l.kind)&&l.long>160), named=real.find(l=>l.name===name);if(named)return named;
  const y=course.ground(s,x);let best=null, least=1500;for(const l of real){const d=Math.hypot(l.top[0]-s,l.top[1]-x);if(d<least&&course.ground(...l.top)>y-6){least=d;best=l;}}
  return best;
}
