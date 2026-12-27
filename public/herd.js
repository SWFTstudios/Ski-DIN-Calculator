/* One crowd for a whole group of friends. The computer riders (crowd.js) are the same people on every phone: each phone moves its own share of
   them, nearest to where its player is, and tells the others where they are four times a second. So everyone sees the same skier fall, a full
   hill costs each phone less than riding alone, and the server only passes messages on. No graphics in here; world.js draws them.
   A rider goes over as the same move a friend sends (net.js), but only the numbers that differ from someone standing still. */
import {BYTES,LAYOUT,makeInbox,open,pack} from './net.js';
import {begin} from './crowd.js';
export const HZ=4, MOST=1900, QUIET=1.6; // MOST bytes in one message (src/room.js lets 2048 through), and seconds until a silent phone's riders are shared out again
const MARK=0x44524548, HEAD=12, N=BYTES/4, MASK=Math.ceil(N/8), FINE=2048, BIG=-32768, IDLE=.7, SETTLE=1.1;
const EXACT=/^(bits|s|x|y)$/, REST=LAYOUT.map(k=>/^(rail|hold\d|joint_\w+)$/.test(k)?-1:0), WHOLE=LAYOUT.map(k=>EXACT.test(k));
export const isHerd=b=>b instanceof ArrayBuffer&&b.byteLength>=HEAD&&new DataView(b).getUint32(0,true)===MARK;
/* list: [[place in the cast, a move from pack()], ...], most important first. Whoever doesn't fit is left out. */
export function write(list,clock){
  const buf=new ArrayBuffer(MOST+N*6+MASK+8), v=new DataView(buf);let at=HEAD, n=0;
  for(const [i,move] of list){
    const a=new Float32Array(move), from=at;v.setUint8(at,i);const mask=at+1;at+=1+MASK;
    for(let k=1;k<N;k++){
      if(a[k]===REST[k])continue;const q=Math.round(a[k]*FINE), big=WHOLE[k]||Math.abs(q)>32767;if(!big&&q===REST[k]*FINE)continue;
      v.setUint8(mask+(k>>3),v.getUint8(mask+(k>>3))|1<<(k&7));
      if(WHOLE[k]){v.setFloat32(at,a[k],true);at+=4;}else if(big){v.setInt16(at,BIG,true);v.setFloat32(at+2,a[k],true);at+=6;}else{v.setInt16(at,q,true);at+=2;}
    }
    if(at>MOST){at=from;break;}n++;
  }
  v.setUint32(0,MARK,true);v.setFloat32(4,clock,true);v.setUint8(8,n);
  let size=Math.ceil(at/4)*4;if(size===BYTES)size+=4; // a message as long as a friend's move would be taken for one by older games
  new Uint8Array(buf).fill(0,at,size);return buf.slice(0,size);
}
// What came in, or null if any of it makes no sense: [[place, move], ...]
export function read(buf,course,most=99){
  if(!isHerd(buf)||buf.byteLength>2048)return null;const v=new DataView(buf), clock=v.getFloat32(4,true), n=v.getUint8(8), out=[];let at=HEAD;
  try{for(let j=0;j<n;j++){
    const i=v.getUint8(at), mask=at+1, a=new Float32Array(REST);at+=1+MASK;a[0]=clock;
    for(let k=1;k<N;k++)if(v.getUint8(mask+(k>>3))&1<<(k&7)){
      if(WHOLE[k]){a[k]=v.getFloat32(at,true);at+=4;continue;}
      const q=v.getInt16(at,true);at+=2;if(q===BIG){a[k]=v.getFloat32(at,true);at+=4;}else a[k]=q/FINE;
    }
    const ok=open(a.buffer,course);if(i<most&&ok)out.push([i,ok]);
  }}catch{return null;}
  return out;
}
/* `cast` gives the riders everyone shares, in the same order on every phone. On each: `out` is not on the hill, `by` is the friend whose phone moves them (0: yours). */
export function makeHerd(cast){
  const heard=new Map(), boxes=new Map();let me=0, told=-9, since=null, moved=0;
  const drop=b=>{b.by=0;b.out=true;b.shown=false;b.wait=1+Math.random()*3;b.first=false;};
  const crew=now=>[me,...[...heard].filter(([,t])=>now-t<QUIET).map(([n])=>n)].sort((a,b)=>a-b);
  // Two who ride together belong to the same phone.
  const share=(i,now)=>{const c=crew(now), l=cast();while(l[i]?.with&&i)i--;return c[i%c.length];};
  // This phone moves them from here on, from where they are now.
  const take=(b,course)=>{const o=b.p;b.by=0;begin(b,course,{s:o.s,x:o.x,base:o.base});Object.assign(b.p,{v:o.v,turn:o.turn,heading:o.heading,yaw:o.yaw,time:o.time});b.p.vy=b.p.v*b.p.grade/Math.hypot(1,b.p.grade);};
  const herd={
    get me(){return me;}, set me(n){me=n;},
    mine:(i,now)=>share(i,now)===me,
    crew,
    // Just arrived: listen for a moment before sending anyone out, or everybody would send out everyone.
    settled:now=>{since??=now;return now-since>SETTLE;},
    hear(from,buf,now,course){
      const list=cast(), got=read(buf,course,list.length);if(!got)return false;heard.set(from,now);const here=new Set();
      for(const [i,a] of got){
        const b=list[i];if(b.seat)continue;here.add(i);
        // Two phones sent out the same person at once: whoever's turn it is keeps them.
        const holds=b.out?-1:b.by||me;if(holds!==-1&&holds!==from){const turn=share(i,now), keep=turn===from?from:turn===holds?holds:Math.min(from,holds);if(keep!==from)continue;}
        if(b.out||b.by!==from){boxes.set(i,makeInbox(1/HZ));b.by=from;b.held=now;b.fresh=true;b.out=false;b.shown=false;b.plan=b.goal=b.trick=null;b.resting=0;}
        boxes.get(i).add(a,now);
      }
      list.forEach((b,i)=>{if(b.by===from&&!here.has(i))drop(b);});return true;
    },
    /* Puts everyone moved by a friend's phone where they are now. Someone whose phone went quiet is taken over by whoever's turn it is.
       When a friend was here first and still moves your share too, it comes over one at a time, while nobody is close: `alone(p)` says so. */
    step(now,dt,course,spawn,alone){
      cast().forEach((b,i)=>{
        if(!b.by)return;
        if(b.fresh){b.fresh=false;b.p=spawn(course,0,0);b.p.board=b.sport==='board';b.p.goofy=!!b.goofy;}
        if(!(now-(heard.get(b.by)??-9)<QUIET)){
          if(!b.shown||share(i,now)!==me)return drop(b);
          take(b,course);return;
        }
        b.shown=boxes.get(i).play(b.p,now,course,dt);
        if(b.shown&&now-b.held>4&&now-moved>1&&b.p.surface==='snow'&&!(b.p.tumble>0)&&share(i,now)===me&&(!alone||alone(b.p))){moved=now;take(b,course);}
      });
    },
    /* What to tell the others, or null when nothing is due. `near(p)` is how far someone is from the closest friend. */
    tell(now,course,near){
      const list=cast().map((b,i)=>[b,i]).filter(([b])=>!b.out&&!b.by&&!b.seat&&b.p);
      if(now-told<(list.length?1/HZ:IDLE)-.01&&now>=told)return null;told=now;
      return write(list.map(([b,i])=>[near(b.p),i,b]).sort((a,b)=>a[0]-b[0]).map(([,i,b])=>[i,pack(b.p,course,now)]),now);
    },
    forget(n){heard.delete(n);},
    // You went somewhere else, or are on your own again.
    clear(){heard.clear();boxes.clear();told=-9;since=null;moved=0;cast().forEach(b=>{b.by=0;});}
  };
  return herd;
}
