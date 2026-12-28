/* Riding up walls. A wall ride stands on the snow with a short curve at its foot, then goes up straight, leaning back a little. You ride up it out of
   the snow, or jump onto it, and what happens is only your own speed and gravity on that sheet: how high you get is half your speed into the wall, squared,
   over 9.81. Straight along it you hardly climb. So riders come at it from the side, or push off the snow as they reach the foot.
   `a` is metres along the wall and `u` metres up the sheet from its foot. While you are on it `p.base` is the way the wall runs, `p.turn` the way you
   are going on the sheet (0 is along it) and `p.wall` how far the sheet is tipped, + when it stands on your left, the same as in a halfpipe. */
import { hard, grade } from './help.js';
const G=9.81, rad=Math.PI/180, clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const GRIP=.045, BRUSH=.03;                 // sliding on painted wood or brick, and the least that rubs off with hardly any weight on it
const LOW=.3;                               // a wall ride counts from this high up
/* The feature: `long`, how high `h`, `lean` in degrees (90 is upright), `close` how many degrees it turns in towards somebody riding straight down,
   `side` 1 when it stands on your left and -1 on your right, and `r` the radius of the curve at the foot. (s, x) is where its foot starts. */
export function wall(f){
  const lean=(f.lean||76)*rad, r=f.r||1.1, way=-(f.side||1)*(f.close||0)*rad, c=Math.cos(way), n=Math.sin(way), curl=r*lean, foot=r*(1-Math.cos(lean));
  const rim=curl+Math.max(0,f.h-foot)/Math.sin(lean), out=r*Math.sin(lean);
  // Height, metres back from the foot, and slope at u.
  const at=u=>{u=clamp(u,0,rim);if(u<curl){const t=u/r;return {y:r*(1-Math.cos(t)),b:r*Math.sin(t),t};}const m=u-curl;return {y:foot+m*Math.sin(lean),b:out+m*Math.cos(lean),t:lean};};
  const high=y=>y<foot?r*Math.acos(clamp(1-y/r,-1,1)):curl+(y-foot)/Math.sin(lean);
  const deep=at(rim).b;
  return Object.assign(f,{way,c,n,r,curl,rim,deep,at,high,side:f.side||1,end:Math.max(.5,f.long*c),width:1,shape:()=>0,
    // Where a place on the course is, seen from the wall: metres along it and metres in past its foot.
    see:(s,x)=>{const ds=s-f.s, dx=x-f.x;return [ds*c+dx*n,f.side*(dx*c-ds*n)];},
    put:(a,b)=>[f.s+a*c-f.side*b*n,f.x+a*n+f.side*b*c]});
}
const ground=(course,f,a)=>{const [s,x]=f.put(clamp(a,0,f.long),-.15);return course.height(s,x);};
const fall=(course,f,a)=>(ground(course,f,a+.3)-ground(course,f,a-.3))/.6;
// Turning the way you are measured in is not a spin, so everything that counts one comes along.
function swing(p,by){p.turn-=by;p.yaw-=by;p.startYaw-=by;}
function steer(p,to){const d=wrap(to-p.turn);p.turn+=d;p.yaw+=d;p.startYaw+=d;}
function get(p,f,a,u,name){
  p.onWall=f;p.wallA=a;p.wallU=u;p.wallT=p.wallTop=0;swing(p,f.way);p.base+=f.way;p.edge*=.4;p.brake=0;p.crest=null;p.windup=null;p.approach=null;
  if(name)p.chain.push(name);
}
function off(p){const f=p.onWall;p.onWall=null;p.wallGone=f;p.wallWait=.35;swing(p,-f.way);p.base-=f.way;}
// Speeds on the sheet as speeds in the world: along the wall, in through it, and up.
const world=(p,f,m)=>{const va=p.v*Math.cos(p.turn), vu=f.side*p.v*Math.sin(p.turn), t=f.at(p.wallU).t, k=1/Math.hypot(1,m);return [va*k,vu*Math.cos(t),vu*Math.sin(t)+va*k*m];};
/* Let go of it into the air, with speeds along the wall, in through it and up. */
function fly(p,f,[a,b,y],api){
  const popped=p.wallTop>LOW;p.grade=0;api.launch(p,.2);p.surface='air';
  steer(p,Math.atan2(f.side*b,a));p.v=Math.max(.2,Math.hypot(a,b));p.vy=y;off(p);
  p.startYaw=p.yaw;p.popped=true;if(popped)p.left=1;
}
/* One step. Says whether the wall has you: then nothing else moves you this time. `api` is what it needs from the ride: launch, contact, power, say. */
export function wallRide(p,course,dt,api){
  p.wallHold=clamp((p.wallHold||0)+(p.onWall?p.wallTop>.15?6:0:-4)*dt,0,1);
  if(!p.onWall){
    if(p.wall&&!p.pipe){p.wall*=Math.exp(-(p.surface==='air'?5:12)*dt);if(Math.abs(p.wall)<.01)p.wall=0;} // straightening up again
    if(p.wallWait>0){p.wallWait-=dt;}
    if(p.rail||p.float||p.slip||p.pipe||p.done)return false;
    for(const f of course.wallrides){
      if(Math.abs(f.s-p.s)>f.long+4)continue;
      if(p.wallWait>0&&f===p.wallGone)continue;
      const [a,b]=f.see(p.s,p.x);if(a<0||a>f.long||b<=0||b>f.deep+.9)continue;
      const way=p.turn+p.base-f.way, m=fall(course,f,a), up=p.y-ground(course,f,a), air=p.surface==='air';
      if(!air){
        if(b>f.r*.8||Math.sin(way)*f.side<.03||p.v<1)continue; // came round the end of it, or going away from it
        get(p,f,a,f.r*Math.asin(clamp(b/f.r,0,1)));break;
      }
      const u=f.high(Math.max(0,up)), q=f.at(u);if(up>f.h||up<-.3||b<q.b)continue;
      // Jumped onto it: what goes into the wall is gone, the rest carries on along it.
      const va=p.v*Math.cos(way), vb=f.side*p.v*Math.sin(way), hit=vb*Math.sin(q.t)-(p.vy-va*m)*Math.cos(q.t), vu=vb*Math.cos(q.t)+(p.vy-va*m)*Math.sin(q.t);if(hit<=0)continue;
      const spun=p.yaw-p.startYaw, off_=wrap(p.yaw-p.turn), snap=Math.round(off_/Math.PI)*Math.PI, bad=Math.abs(off_-snap), most=grade([1.55,1.5,1.2,.95,.8],hard(p,'air')), tip=Math.abs(wrap(p.pitch));
      if(bad>most||tip>1||hit>9){ // bounced off it, not on your feet
        const [s,x]=f.put(a,q.b-.12);p.s=s;p.x=x;const w=Math.atan2(-f.side*Math.min(1.6,hit*.3),va)+f.way-p.base;p.v=Math.hypot(va,Math.min(1.6,hit*.3))*.7;p.turn=w;p.slip=true;p.chain=[];p.bank=0;p.impact=1;p.stats.falls++;api.say(p,'Bounced off the wall');return false;
      }
      const flips=Math.round(p.pitch/(2*Math.PI)), turns=Math.round(spun/Math.PI)*180;
      if(flips||Math.abs(turns)>=180)p.chain.push(api.trickName(turns,flips,p.lean,Math.cos(p.startYaw-p.turn)<0));
      p.bank+=Math.abs(turns)+450*Math.abs(flips);
      get(p,f,a,u);p.settleYaw=off_-snap;p.heading=snap;p.surface='snow';p.railFlight=null;p.fromRail=false;p.pitch=p.flip=p.spin=p.axis=p.lean=0;p.grip=null;p.sector=null;p.style=null;
      p.turn=Math.atan2(f.side*vu,va*Math.hypot(1,m));p.v=Math.hypot(vu,va*Math.hypot(1,m));p.yaw=p.heading+p.turn+p.pivotTurn;p.startYaw=p.yaw;p.impact=clamp(hit/7,.1,1);p.load=clamp(1+hit*.25,1,4);p.touchAge=0;p.touchForce=clamp(hit/5,.08,1.2);
      break;
    }
    if(!p.onWall)return false;
  }
  const f=p.onWall, q=f.at(p.wallU), m=fall(course,f,p.wallA), c=1/Math.hypot(1,m);
  let va=p.v*Math.cos(p.turn), vu=f.side*p.v*Math.sin(p.turn);
  // The curve at the foot presses you in, and further up only the lean of the wall does.
  const push=G*Math.cos(q.t)+(p.wallU<f.curl?vu*vu/f.r:0), rub=(GRIP*push+BRUSH*G*.3)*dt, k=Math.max(0,1-rub/Math.max(.3,p.v));
  va=(va-G*m*c*dt)*k;vu=(vu-G*Math.sin(q.t)*dt)*k;
  // The edges can bend your line a little, as far as they have something to hold.
  const v=Math.hypot(va,vu), hold=clamp((push+1.5)/Math.max(3,v),0,1.1);p.rate=p.move*hold;const w=Math.atan2(f.side*vu,va)+p.rate*dt;
  p.turn+=wrap(w-p.turn);p.v=Math.min(34,v);p.wallT+=dt;
  p.wallA+=p.v*Math.cos(p.turn)*c*dt;p.wallU+=f.side*p.v*Math.sin(p.turn)*dt;
  if(p.wallU>f.rim){p.wallU=f.rim;const along=p.v*Math.cos(p.turn);p.v=Math.max(.3,Math.abs(along));p.turn=along<0?Math.PI:0;if(!p.chain.includes('Top of the wall')){p.chain.push('Top of the wall');p.bank+=120;}} // as high as it goes: along the top edge, and down again
  const n=f.at(p.wallU), g=ground(course,f,p.wallA), [s,x]=f.put(p.wallA,n.b);p.s=s;p.x=x;p.y=g+n.y;
  p.wall=f.side*n.t;p.lie=-Math.atan(m);p.grade=0;p.vy=world(p,f,m)[2];p.yaw=p.heading+p.turn+p.pivotTurn;p.pitch=0;
  p.edge+=(clamp(p.rate*.5,-.5,.5)-p.edge)*(1-Math.exp(-9*dt));p.load+=(clamp(push/G,.15,3.6)-p.load)*(1-Math.exp(-14*dt));p.soft=p.sink=0;p.press*=Math.exp(-3*dt);
  if(n.y>LOW){if(p.wallTop<=LOW){p.chain.push(p.fromRail?'Wall ride out':'Wall ride');p.stats.walls=(p.stats.walls||0)+1;api.say(p,p.chain.join(' · '));}p.bank+=dt*(90+80*n.y);}
  p.wallTop=Math.max(p.wallTop,n.y);
  if(p.wallA<0||p.wallA>f.long){const o=world(p,f,m);if(n.y>.25)fly(p,f,o,api);else down(p,course,m,api);return true;}
  if(p.wallU<=0)down(p,course,m,api);
  return true;
}
// Back on the snow, riding away from the foot. What you did up there is counted now, as after a landing.
function down(p,course,m,api){
  const done=p.wallTop>LOW, high=p.wallTop;off(p);p.surface='snow';p.y=course.height(p.s,p.x);p.wallWait=.25;
  p.vy=p.v*(p.grade=clamp(m,-.6,.4))*Math.cos(p.turn);
  if(done){p.bank+=Math.round(60*high);p.startYaw=p.yaw;p.airTime=0;api.contact(p,course,null,true);}
}
/* A pop. Near the foot the legs push you on up the wall. Higher up they push you off it, out over the street. */
export function wallPop(p,course,api){
  const f=p.onWall, q=f.at(p.wallU), m=fall(course,f,p.wallA), hop=api.power(p);p.going=true;
  const vu=f.side*p.v*Math.sin(p.turn), va=p.v*Math.cos(p.turn);
  if(p.wallU<f.curl*.75&&vu>0){if(p.wallPush===f&&p.wallT>.3)return;p.wallPush=f;const up=vu+hop*.85;p.turn=Math.atan2(f.side*up,va);p.yaw=p.heading+p.turn+p.pivotTurn;p.v=Math.hypot(va,up);p.low=false;api.say(p,'Up the wall');return;}
  const [a,b,y]=world(p,f,m);p.wallTop=Math.max(p.wallTop,LOW+.01);if(!p.chain.some(n=>/^Wall ride/.test(n)))p.chain.push('Wall ride');
  fly(p,f,[a,b-hop*Math.sin(q.t)*.9,y+hop*(Math.cos(q.t)+.55)],api);p.bank+=60;
}
/* What the body does up there: the knees fold as the wall presses, the hips stay out over the street, the chest comes round to look along the wall,
   and the arms spread, the one by the wall low enough to brush it. `wallHold` is how far into it you are, 0 to 1. */
export function wallPose(p,pose,side){
  const k=p.wallHold, on=Math.sign(p.wall)||1, climb=Math.sin(p.turn)*on;
  pose.crouch+=.17*k;pose.arms+=.42*k;pose.lean+=(.12-.14*climb)*k;pose.twist-=on*.22*k;pose.look=(pose.look||0)-on*(.3*Math.abs(climb))*k;pose.tilt=(pose.tilt||0)+on*.2*k;pose.wide=(pose.wide||0)+.14*k;
}
