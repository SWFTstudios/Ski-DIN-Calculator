/* How film.js rides: the player's own controls from a list, and lines of moves from the motion library on the features of a real run.
   No graphics in here, so tools/clips/laps.mjs can ride a line in a moment and see when each trick happens before anything is filmed. */
import {loadPad,release} from '../../public/freeride.js';import {MOVES} from '../../public/movelist.js';
export function rider(c,J){
/* The player's own controls, from a list of what to do from when. shift moves the line sideways and late starts it later, for friends who ride it too. */
const byHand=(p,drive,t,shift=0,late=0)=>{let o={};for(const [at,q] of drive)if(at<1000?at<=t-late:p.s>=at-1000)o={...o,...q};if(J.free)p.free=true;p.own=true;p.level=J.level||'intermediate';p.going=true;p.move=o.to!=null&&p.surface!=='air'?Math.max(-.9,Math.min(.9,(o.to+shift-p.x)*.16-p.turn*.9)):o.move||0;p.gas=o.gas||0;if(o.hand)loadPad(p,o.hand[0],o.hand[1],c);else if(p.held)release(p,c);};
/* A line of moves from the library. Steers to the next feature like a player, then hands the thumbs to the move's own script. */
const lined=(p,line)=>{
  const all=line.map(o=>{const m=MOVES.find(m=>m.id===o.move);if(!m)throw Error('no move '+o.move);const f=typeof o.on==='string'?[...c.features,...c.rails].find(f=>f.name===o.on):null;if(o.on&&typeof o.on==='string'&&!f)throw Error('no feature '+o.on+': '+c.features.map(f=>f.name));
    const rail=f&&c.rails.find(r=>r.name===f.name),v=o.v||J.v||11,s=f?f.s+(rail?rail.on||0:0):o.on;return {o,m,f,s,x:o.x??(f?f.x:0),v,mem:{},lead:o.lead??(rail?1.2:1.8),hill:Object.create(c,rail?{rails:{value:[rail,...c.rails.filter(r=>r!==rail)]}}:{})};});
  const first=all[0], st=first.m.start?.()||{}, foot=!!st.foot;let i=0,t0=0;
  if(foot){const ds=first.s-(st.s??60);Object.assign(p,st,{s:first.s,x:first.x,own:true,going:true,kit:st.kit===null?null:{...(st.kit||{turn:0,heading:0}),s:(st.kit?.s??60)+ds,x:(st.kit?.x??0)-(st.x??0)+first.x}});p.y=c.height(p.s,p.x);}
  else{const {s,x,v,...rest}=st;Object.assign(p,{own:true,going:true,level:J.level||'intermediate'},rest,{s:first.s-first.v*(first.lead+(first.o.run??.6)),x:first.x+(first.o.dx||0),v:first.v});p.grade=c.pitch(p.s);p.y=c.height(p.s,p.x);p.vy=p.v*p.grade/Math.hypot(1,p.grade);}
  return t=>{let q=all[i];const n=all[i+1];if(n&&q.mem.landed!==undefined&&p.surface==='snow'&&p.s>n.s-n.v*n.lead-20)q=all[++i];
    if(!q.go){if(foot||p.s>=q.s-p.v*q.lead){q.go=true;t0=t;}else{byHand(p,[[0,{to:q.x,gas:p.v<q.v?.5:p.v>q.v+1.5?-.3:0}]],t);return;}}
    if(q.mem.landed!==undefined&&(q.o.drive||n)&&p.surface==='snow'&&t-t0>q.mem.landed+.25){byHand(p,q.o.drive||[[0,{to:n.x}]],t-t0-q.mem.landed);return;}
    q.m.act?.(p,q.hill,t-t0,q.mem);};
};
return {byHand,lined};
}
