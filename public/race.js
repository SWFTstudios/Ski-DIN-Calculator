/* Racing down the routes of a world somebody built (realm.js), or down their park (parks.js): where the gates stand and how a run is timed. No graphics in here.
   The clock starts at the start gate, however you got there, and stops at the finish. Each gate you miss costs five seconds, so a shortcut can still pay.
   The same clock times a line someone rode (ghostline.js), so a time on the board is worked out again before anyone races it. */
import {REALM,NAMES,LEVELS,HALF,decode as world,routeX,lastOf} from './realm.js';
import {OWN,HILLS,decode as park} from './parks.js';
export const MISS=5, START=182, WIDE=HALF+10; // seconds for a missed gate; metres down to the start of a world's race; and half the width of a gate
const PARK=14;
/* The races a run offers: [{r, name, level, long, spot, gates: [{s, x, way, half, kind}]}]. `spot` is where you stand at the start. None on a mountain that nobody built. */
export function racesOn(run){
  if(REALM.test(run)){
    const w=world(run);if(!w)return [];const end=lastOf(w)+220;
    return w.routes.map((q,r)=>{
      const gate=(s,kind)=>({s,x:routeX(w,r,s),way:Math.atan((routeX(w,r,s+8)-routeX(w,r,s-8))/16),half:WIDE,kind});
      // One above each drop, and one half way to the next when there is a long way between.
      const at=[];w.drops.forEach((d,i)=>{at.push(d.s-60);const next=w.drops[i+1]?.s;if(next&&next-d.s>620)at.push(d.s+(next-d.s)/2);});
      return {r,name:NAMES[q.name],level:LEVELS[q.level][0],long:end-START,spot:'way'+(r+1),gates:[gate(START,'start'),...at.filter(s=>s>START+120&&s<end-90).map(s=>gate(s,'gate')),gate(end,'finish')]};
    });
  }
  if(OWN.test(run)){
    const p=park(run);if(!p)return [];const h=HILLS[p.hill], gate=(s,kind)=>({s,x:0,way:0,half:h.width/2+4,kind});
    return [{r:0,name:'Top to bottom',level:'park',long:h.finish-3-PARK,spot:'',gates:[gate(PARK,'start'),gate(h.finish-3,'finish')]}];
  }
  return [];
}
/* Tell it where you are and when, as often as you like: step(s, x, t in seconds). It says what happened: 'start', 'gate', 'miss', 'finish' or ''.
   `time` is what the clock shows, `ms` the finished time, `splits` the time at each gate with what the missed ones cost. */
export function makeClock(gates){
  let i=0, from=0, was=null, now=0, missed=0;const splits=[];
  return {
    step(s,x,t){
      let said='';const a=was;was={s,x,t};now=t;if(!a||t<a.t)return said;
      while(i<gates.length&&a.s<gates[i].s&&s>=gates[i].s){ // two can go by in one step when you fall far between two pictures
        const g=gates[i], k=(g.s-a.s)/(s-a.s), at=a.t+k*(t-a.t), off=Math.abs(a.x+k*(x-a.x)-g.x)>g.half;
        if(!i)from=at;if(off)missed++;splits.push(at-from+missed*MISS);i++;said=i===1?'start':i===gates.length?'finish':off?'miss':'gate';
      }
      return said;
    },
    get on(){return i>0&&i<gates.length;}, get over(){return i>=gates.length;}, get next(){return gates[i]||null;}, get missed(){return missed;}, get splits(){return splits;},
    get time(){return !i?0:this.over?splits.at(-1):now-from+missed*MISS;}, get ms(){return this.over?Math.round(splits.at(-1)*1000):0;}
  };
}
// The time of a line someone rode, as {ms, missed, splits}. Null if it never got from the start to the finish. `frames` are rows of numbers, `S` and `X` say which two are the place.
export function timeOf(frames,S,X,hz,gates){const c=makeClock(gates);for(let i=0;i<frames.length&&!c.over;i++)c.step(frames[i][S],frames[i][X],i/hz);return c.over?{ms:c.ms,missed:c.missed,splits:[...c.splits]}:null;}
export const clockText=ms=>{const t=Math.max(0,Math.round(ms/10)), m=Math.floor(t/6000), s=Math.floor(t%6000/100);return `${m}:${String(s).padStart(2,'0')}.${String(t%100).padStart(2,'0')}`;};
export const gap=s=>`${s<0?'−':'+'}${Math.abs(s).toFixed(2)}`;
