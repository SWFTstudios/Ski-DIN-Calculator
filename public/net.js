/* A rider sent over the network, small enough to send 15 times a second, and put back together smoothly on the other side.
   Only what animateRide() reads is sent. If you make it read a new field, add the field to NUMS or FLAGS on the end:
   test/net.test.mjs fails until you do. Riders on different versions of the game ignore each other's moves, because the length differs. */
import {NAMED} from './handling.js';
import {grabIds} from './rider.js';
import {along} from './freeride.js';
import {POINTS,read,write,squeeze,unsqueeze} from './ragdoll.js';
const NUMS=['s','x','y','v','turn','rate','yaw','pitch','axis','heading','spin','left','lie','grade','flex','reach','arm','edge','brake','down','downSide',
  'press','pivotRate','gas','phase','stride','sway','tip','tipV','ripple','neck','settleYaw','points','time',
  'edgeBias','absorb','fold','prepare','balanceArm','slash','plow','sink','airTime','touchAge','touchForce','bone','wall','sitBack','base',
  'tumble','hurt','fallSide','rise','seat','prone','hop','wade','guard','guardSide','glance','soft','giveF','giveS','giveT','giveA','pinL','pinR','lost','pedal','shoulders','steeled','drop','stand','planted','swung','turnK','turnDir','footfall','unweigh','coil','rock','slim','stood','set','unwound','onReady','onSet','onPush','onAir','onK','onBy','onTo','brace','arc','act','actT','actS','actX','actY','actHand','actH','actEnd','actW','fly','soak','stepping','haste','chop','chopT','chopUp','squeeze','tightSide','plunge','bank','puff','duck','past','palm','palmX','palmY','palmZ','pocket','idle','idleT','gripA','gripB','gripT',
  'hang','hangK','hangH','hangA','hangT','item','itemK','itemIn','sip','gest','gestT','mood','say','save','saveSide','saveHand','astride','trail','skim','hands','handSide','handFront','cork','pike','furl','startYaw','wallHold','cross','crossK','crossD','pair','refoot','decked','stomp','seesaw','stall','treads','treadAt','shiv','judder','shivT','supple','hitK','hitT','hitH','ringK','ringT','ringUp','chill','clasp','sweep','sweepT','sweepSide','sweepWall','sweepFall','bridged','layout','settlePitch','square','heeled','splay','stagger','toes','legA','legB','teeter','cinch','curl','shifty','stum','stumKind','stumSide','stumT','whip','whipK','whipT','whipM','whipX','whipFoot','icy','lurch','spade','spadeK','spadeT','surge','strap','pumpT','tips','plant','plantS','plantX','plantY','iced',
  'impact','sled','sledV','sledGas','sledSteer','sledP','sledR','sledAir','sledLean','sledS','sledX','sledW','flung','skins','staggered','armSwing'];
const FLAGS=['foot','loose','run','done','slip','held','going'];
const STEEL=7;                               // which ski the rail is under: two more bits after the flags
const HEAD=3, HOLDS=4;                       // clock, bits, rail
const SIZE=HEAD+NUMS.length+4+HOLDS*2+2+POINTS.length; // two runners, how far each ski bends, up to four blended grabs, being bent over the boots, and in a fall every joint in one number (-1 when nobody is falling)
const BODY=SIZE-POINTS.length;
const AT=Object.fromEntries(NUMS.map((k,i)=>[k,HEAD+i]));
export const BYTES=SIZE*4;
// The name of every number in a move, in order. Saved lines (ghostline.js) keep these names, so they still open after fields are added here.
export const LAYOUT=['clock','bits','rail',...NUMS,'leg0','leg1','flexL','flexR',...Array.from({length:HOLDS},(_,i)=>['hold'+i,'much'+i]).flat(),'fixT','fixTime',...POINTS.map(k=>'joint_'+k)];
const SNOW=1<<20, WINDUP=1<<21, AWAY=1<<22, FIX=1<<23, HAUL=1<<9, KIT=1<<10; // HAUL: carrying the skis or board. Older games skip the bit, so the length stays the same
export function pack(p,course,clock,away=false){
  const a=new Float32Array(SIZE);
  let bits=(p.surface==='air'?0:SNOW)|(p.windup?WINDUP:0)|(away?AWAY:0)|(p.fix?FIX:0)|(p.fix?.what==='bindings'?KIT:0)|(p.haul?HAUL:0)|(p.railSupport||0)<<STEEL;
  FLAGS.forEach((k,i)=>{if(p[k])bits|=1<<i;});
  a[0]=clock;a[1]=bits;a[2]=p.rail?(course.grinds||course.features).indexOf(p.rail):-1;
  NUMS.forEach((k,i)=>{a[HEAD+i]=p[k]||0;});
  let n=HEAD+NUMS.length;
  a[n++]=p.runners[0].y;a[n++]=p.runners[1].y;a[n++]=p.skiFlex.left;a[n++]=p.skiFlex.right;
  const ids=grabIds(p.board), on=Object.entries(p.holds).sort((x,y)=>y[1]-x[1]);
  for(let i=0;i<HOLDS;i++){a[n++]=on[i]?ids.indexOf(on[i][0]):-1;a[n++]=on[i]?on[i][1]:0;}
  if(p.fix){a[n]=p.fix.t;a[n+1]=p.fix.time;}
  const lies=p.doll&&read(p.doll);POINTS.forEach((_,i)=>{a[BODY+i]=lies?squeeze(lies[i]):-1;});
  return a.buffer;
}
// From someone you don't know, only a wave, a high five or a cheer. The rest of the body language (a wink, "come here") is for friends, whatever their phone sends.
const PLAIN=3;
export function plain(buffer){if(buffer.byteLength!==BYTES)return;const a=new Float32Array(buffer);if(!(a[AT.gest]<=PLAIN))a[AT.gest]=a[AT.gestT]=0;a[AT.mood]=a[AT.say]=0;}
// Is a spot off the end of this mountain? In free roam that is a long way out.
export const beyond=(course,s,x)=>course.land?s<course.ends[0]||s>course.ends[1]||x<course.ends[2]||x>course.ends[3]:s<-50||s>course.finish+400||Math.abs(x)>(course.wide||200);
// Strangers' numbers: anything that isn't a finite number, or is off the mountain, is thrown away.
export function open(buffer,course){
  if(!(buffer instanceof ArrayBuffer)||buffer.byteLength!==BYTES)return null;
  const a=new Float32Array(buffer);
  for(const v of a)if(!Number.isFinite(v)||Math.abs(v)>1e7)return null;
  const s=a[AT.s], y=a[AT.y];
  if(beyond(course,s,a[AT.x])||Math.abs(y-course.height(s,a[AT.x]))>80||a[AT.v]>80)return null;
  return a;
}
const surface=a=>a[1]&SNOW?1:0;
export function blend(p,a,b,u,course){
  // Landing sets the angles back in one step. Never turn someone round through that.
  const gap=Math.max(.01,b[0]-a[0]), snap=surface(a)!==surface(b)||a[2]!==b[2]||Math.abs(b[AT.yaw]-a[AT.yaw])>1+14*gap||Math.abs(b[AT.pitch]-a[AT.pitch])>1+14*gap;
  const near=u<.5?a:b;
  const other=k=>(k==='sledX'||k==='sledS'||k==='sledW')&&Math.hypot(a[AT.sledS]-b[AT.sledS],a[AT.sledX]-b[AT.sledX])>5/* where a snowmobile stands: it drives up when it is called, but never slides across the mountain */||NAMED[k]&&a[AT[NAMED[k]]]!==b[AT[NAMED[k]]]; // which move over a rail it is, is a name: nothing lies between two of them
  NUMS.forEach((k,i)=>{const c=HEAD+i, place=c<HEAD+3;p[k]=snap&&!place||other(k)?near[c]:a[c]+(b[c]-a[c])*u;});
  if(b[AT.gestT]<a[AT.gestT])p.gestT=near[AT.gestT]; // a second greeting starts again
  FLAGS.forEach((k,i)=>{p[k]=!!(near[1]&1<<i);});
  p.railSupport=near[1]>>STEEL&3;p.lost=near[AT.lost]&255;p.haul=!!(near[1]&HAUL);p.surface=surface(near)?'snow':'air';p.windup=near[1]&WINDUP?{}:null;
  const f=(course.grinds||course.features)[near[2]];p.rail=f?.kind==='rail'||f?.edge?f:null;if(p.rail)p.surface='rail';
  let n=HEAD+NUMS.length;
  for(const r of p.runners){r.y=a[n]+(b[n]-a[n])*u;n++;}
  for(const k of ['left','right']){p.skiFlex[k]=a[n]+(b[n]-a[n])*u;n++;}
  const ids=grabIds(p.board), holds={};
  for(const [q,w] of [[a,1-u],[b,u]])for(let i=0;i<HOLDS;i++){const id=ids[q[n+i*2]];if(id)holds[id]=(holds[id]||0)+Math.max(0,Math.min(1,q[n+i*2+1]))*w;}
  p.holds=holds;n+=HOLDS*2;
  p.fix=near[1]&FIX?{t:near[n],time:Math.max(.1,near[n+1]),what:near[1]&KIT?'bindings':''}:null;
  const here=q=>POINTS.every((_,i)=>q[BODY+i]>=0)&&q[BODY+1]>0, joints=q=>POINTS.map((_,i)=>unsqueeze(q[BODY+i])), two=here(a)&&here(b)&&[joints(a),joints(b)];
  p.doll=two?write({x:two[0].map((v,i)=>v.map((n,k)=>n+(two[1][i][k]-n)*u))},{},[0,0,0]):here(near)?write({x:joints(near)},{},[0,0,0]):null;
  p.head||={};
}
export const far=(a,b)=>Math.abs(b[AT.s]-a[AT.s])>4+45*Math.max(0,b[0]-a[0])||Math.abs(b[AT.x]-a[AT.x])>4+30*Math.max(0,b[0]-a[0]);
/* Moves arrive unevenly, so a friend is drawn a moment in the past: just enough that the next move is nearly always here already.
   `offset` is their clock against ours on the quickest message so far, `late` how far behind that the slow ones run. */
// `gap` is how far apart the moves are sent, in seconds.
export function makeInbox(gap=1/15){
  let q=[], offset=null, late=.03, behind=null, heard=-99;
  return {
    add(a,now){
      if(q.length&&a[0]<=q.at(-1)[0]){if(q.at(-1)[0]-a[0]<5)return;q=[];offset=null;} // out of order, or they started again
      const d=now-a[0];
      if(offset===null||d<offset||d>offset+3)offset=d;else offset+=(d-offset)*.002;
      late=Math.max(d-offset,late*.985);heard=now;
      q.push(a);if(q.length>40)q.shift();
    },
    // Puts them in `p` as they were a moment ago. False when there is nobody to draw.
    play(p,now,course,dt=0){
      if(!q.length||now-heard>4)return false;
      const want=Math.min(.38+gap,gap+.013+late*1.2);
      behind=behind===null?want:behind+Math.max(-dt*.1,Math.min(dt*.25,want-behind)); // slide, so nobody visibly jumps
      const t=now-offset-behind;
      while(q.length>2&&q[1][0]<=t)q.shift();
      const [a,b]=q;
      if(a[1]&AWAY&&(!b||t<b[0]||b[1]&AWAY))return false;
      if(!b||t<=a[0]){blend(p,a,a,0,course);return true;}
      const u=(t-a[0])/(b[0]-a[0]);
      if(u<=1){if(far(a,b))blend(p,u<1?a:b,u<1?a:b,0,course);else blend(p,a,b,u,course);return true;}
      // Nothing newer has come. Carry on the way they were going for a moment, then wait.
      blend(p,b,b,0,course);
      const over=Math.min(.25,t-b[0]);
      p.s+=p.v*Math.cos(p.turn+p.base)*over;if(!p.wall)p.x+=p.v*Math.sin(p.turn+p.base)*over;
      if(p.surface==='snow')p.y=course.height(p.s,p.x);
      else if(p.rail)p.y=course.railY(p.rail,p.rail.s+along(p.rail,p));
      return true;
    },
    get last(){return q.at(-1)||null;}, get away(){return !q.length||!!(q.at(-1)[1]&AWAY);}, get heard(){return heard;},
    now(){const a=q.at(-1);return a?{s:a[AT.s],x:a[AT.x],points:a[AT.points],time:a[AT.time],done:!!(a[1]&1<<FLAGS.indexOf('done')),away:!!(a[1]&AWAY)}:null;}
  };
}
