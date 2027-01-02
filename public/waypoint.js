/* The waypoint: a spot you pick on the big map (picker.js), and the way to it while you ride (minimap.js draws the flag and the sign).
   It only ever points. Nothing here touches the steering or the camera. Plain sums, tested in test/waypoint.test.mjs.
   A waypoint is {hill, at, name, line, k}: `at` in the trail map's metres right and down, and if it is on a trail, which one and how far down it. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), turnBy=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
export const compass=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]); // the way from one spot on the map to another: 0 is up, clockwise
/* Your snowmobile on a map: an orange badge with a little machine on it, `r` pixels wide each way. */
export function sledMark(g,x,y,r){
  g.save();g.translate(x,y);g.setLineDash([]);g.beginPath();g.roundRect(-r,-r,r*2,r*2,r*.55);g.fillStyle='#ff6a13';g.fill();g.lineWidth=r*.2;g.strokeStyle='#fff';g.stroke();
  const u=r/13;g.scale(u,u);g.translate(-12.4,-13.3);g.lineCap=g.lineJoin='round';g.lineWidth=2.5;g.strokeStyle='#14181b';
  g.stroke(SLED_LINES||=new Path2D('M3 17h11l2-1.4M3 17v-3.5l6-.6 3.5-3.4h3l4 4.5-2.3 1.6H9M14 9.5l-1.3-3h-2M14 20h6l2-1.8M17.5 15.6l.8 4.4'));g.restore();
}
let SLED_LINES=null;
export const NEAR=22; // this close, in metres, counts as being there
/* A map for a run that has no trail map of its own: the run from top to bottom, with everything built on it. */
export function runMap(course,run,name){
  const at=[];for(let s=0;s<course.finish;s+=20)at.push([course.centre(s),s]);at.push([course.centre(course.finish),course.finish]);
  const seen=new Set(), marks=[...course.features.map(f=>[f.name,f.s,f.x||0,f.kind]),...(course.spots||[]).map(o=>[o.name,o.s,o.x||0,'spot'])].filter(([n,s])=>n&&!seen.has(n+Math.round(s/8))&&seen.add(n+Math.round(s/8))).map(([name,s,x,kind])=>({name,kind,s,at:[course.centre(s)+x,s]}));
  const x=at.map(p=>p[0]), wide=Math.max(60,...marks.map(m=>Math.abs(m.at[0]-course.centre(m.s))+30)), a=Math.min(...x)-wide, b=Math.max(...x)+wide, h=course.finish+80, w=Math.max(b-a,h*.8);
  const line={id:run,no:'',title:name,level:'park',kind:'park',size:'M',length:Math.round(course.finish),fall:Math.round(course.height(0,0)-course.height(course.finish,0)),top:0,side:'',at,badge:at[at.length>>1]};
  return {name,flat:true,named:true,lines:[line],own:[line],contours:[],major:200,lifts:[],links:[],marks,box:{'':[(a+b-w)/2,-40,w,h]}};
}
// Where you are on such a map.
export const runPlace=(course,p,run)=>({at:[course.centre(p.s)+p.x,p.s],way:compass([course.centre(p.s-6),p.s-6],[course.centre(p.s+6),p.s+6])-p.turn,trail:run,n:-1});
/* The lift that takes you up to a spot above you: one you can glide down to whose top is higher than the spot, with the shortest way round. */
export function liftFor(course,p,to){
  const h=(s,x)=>course.ground(s,x), mine=h(p.s,p.x), goal=h(...to);let best=null;
  for(const l of course.lifts){if(l.carpet||h(...l.top)<goal-5||h(...l.foot)>mine+3)continue;const far=Math.hypot(l.foot[0]-p.s,l.foot[1]-p.x)+Math.hypot(l.top[0]-to[0],l.top[1]-to[1]);if(!best||far<best.far)best={l,far};}
  return best?.l||null;
}
/* What the sign should say and where it stands: {s, x, far, name, lift, there}. `me` is your place on the map. */
export function wayTo({course,p},me,goal,map){
  if(course.open){
    const to=course.fromMap(...goal.at), far=Math.hypot(to[0]-p.s,to[1]-p.x);if(far<NEAR)return {s:to[0],x:to[1],far,name:goal.name,there:true};
    // Uphill of you, gravity won't take you there.
    const up=course.ground(...to)-course.ground(p.s,p.x), l=up>Math.max(8,far*.03)?liftFor(course,p,to):null;
    return l?{s:l.foot[0],x:l.foot[1],far:Math.hypot(l.foot[0]-p.s,l.foot[1]-p.x),name:l.name,lift:true}:{s:to[0],x:to[1],far,name:goal.name};
  }
  if(map.flat){const s=goal.at[1], x=goal.at[0]-course.centre(s), far=Math.hypot(s-p.s,x-p.x);return {s,x,far,name:goal.name,there:Math.abs(s-p.s)<NEAR/2};}
  // On a trail of a mountain: a spot on the trail itself is exact, anywhere else is the way the map says.
  const legs=course.legs?.length?course.legs:[{id:me.trail,at:0,s:0}], leg=legs.find(l=>l.id===goal.line), line=leg&&map.lines.find(l=>l.id===leg.id), s=line?leg.s+goal.k*line.length-leg.at:-1;
  if(s>=0)return {s,x:0,far:Math.abs(s-p.s),name:goal.name,there:Math.abs(s-p.s)<NEAR/2};
  const far=Math.hypot(goal.at[0]-me.at[0],goal.at[1]-me.at[1]), a=turnBy(compass(me.at,goal.at)-me.way-p.turn), d=Math.min(far,140);
  return {s:clamp(p.s+Math.cos(a)*d,0,course.finish),x:p.x-Math.sin(a)*d,far,name:goal.name,there:far<NEAR};
}
/* Where the flag goes on the small round map: `v` is how far right and down of you, in pixels, `cy` how far below the middle you stand, `R` the map's radius.
   Out of sight it waits on the rim. */
export function onRim(v,cy,R){
  const y=v[1]+cy;if(Math.hypot(v[0],y)<=R)return {at:v,out:false};
  const a=v[0]**2+v[1]**2, b=v[1]*cy, c=cy*cy-R*R, t=(-b+Math.sqrt(Math.max(0,b*b-a*c)))/a;return {at:[v[0]*t,v[1]*t],out:true};
}
