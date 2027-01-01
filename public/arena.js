/* Where things stand at a contest: the fences along the edges, the banners on them and the people behind them. No graphics in here; contestview.js
   draws it. Everything keeps off the snow you ride: it starts just past the edge of the run, or up on the decks of a halfpipe. */
import {timed,poles} from './contest.js';
const roll=(a,b=0)=>{const v=Math.sin(a*127.1+b*311.7+9.7)*43758.5453;return v-Math.floor(v);}, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const FENCE=1.35, ROWS=[2.15,2.95]; // metres past the edge
/* The stretches with people beside them, in metres along the event: {from, to, side: 1, -1 or 0 for both, deep: how many rows, full: 0 to 1}. */
export function zones(event,way,course){
  const long=way.long, out=[], at=s=>s-event.from, end={from:Math.max(10,long-46),to:long+(course.open?6:26),side:0,deep:2,full:.95};
  if(timed(event)){
    out.push({from:6,to:26,side:0,deep:1,full:.6});
    // A knot of people here and there on the way down, on the outside of a bend, where the racing is worth seeing.
    for(let d=170,n=0;d<long-150;d+=230+90*roll(n,3),n++){const turn=way.line(d+40).way-way.line(d).way+(course.open?0:course.bend(event.from+d+40)-course.bend(event.from+d));out.push({from:d,to:d+16+10*roll(n,5),side:Math.abs(turn)>.02?-Math.sign(turn):n%2?1:-1,deep:1,full:.75});}
  }else if(event.jump){
    const f=course.features.find(f=>f.kind===(event.kind==='knuckle'?'knuckle':'jump')&&Math.abs(f.s-event.jump)<1), a=at(f.s);
    out.push({from:Math.max(4,a-14),to:a+f.lip+(f.table||0)*.3,side:0,deep:1,full:.5},{from:a+f.lip+(f.table||0)*.3,to:Math.min(long-8,a+f.end+14),side:0,deep:2,full:.95});end.from=Math.max(out[1].to,end.from);
  }else{
    out.push({from:4,to:22,side:0,deep:1,full:.4});
    for(const f of course.features)if(f.kind==='jump'&&at(f.s)>0&&at(f.s)+f.end<long-40)out.push({from:at(f.s)+f.lip,to:at(f.s)+f.end,side:f.x>4?1:f.x<-4?-1:0,...f.s===event.big?{side:0,deep:2,full:.95,from:at(f.s)-16,to:at(f.s)+f.end+24}:{deep:1,full:.7}});
    for(const f of course.pipes||[])out.push({from:at(f.s)+14,to:Math.min(at(f.s)+f.end-8,long),side:0,deep:2,full:.7,pipe:f});
  }
  out.push(end);
  // Jumps side by side share their people.
  out.sort((a,b)=>a.from-b.from);return out.filter((z,i)=>z.to-z.from>4&&!out.slice(0,i).some(o=>!!o.pipe===!!z.pipe&&(o.side===z.side||!o.side)&&o.to>z.from+(z.to-z.from)*.6));
}
export function layout(event,way,course){
  const fences=[], people=[], list=zones(event,way,course);
  const spot=(d,side,out,pipe)=>{const at=way.line(d);if(pipe){const s=event.from+d;return {s,x:pipe.x+side*(pipe.half-.1+out),d};}
    const off=side*((course.open?Math.min(at.half,15):course.half(at.s))+out);return course.open?{s:at.s-Math.sin(at.way)*off,x:at.x+Math.cos(at.way)*off,d}:{s:at.s,x:off,d};};
  // Not on top of a tree, a jib or the way of a lift.
  const guns=(course.decor?.guns||[]).filter(()=>!course.open);
  const free=o=>!guns.some(s=>Math.abs(s-o.s)<1.6)&&!(course.around?.(o.s,o.x,3)||[]).some(t=>Math.hypot(t.s-o.s,t.x-o.x)<.7+(t.r||.3));
  list.forEach((z,n)=>{
    for(const side of z.side?[z.side]:[1,-1]){
      const line=[];for(let d=z.from-3;d<=z.to+3.01;d+=3){const o=spot(d,side,FENCE,z.pipe);line.push(o);}
      fences.push({line,side,banner:z.deep>1||n===list.length-1||z.pipe});
      for(let row=0;row<z.deep;row++)for(let d=z.from+row*.4,i=0;d<z.to;d+=.82,i++){
        const k=n*977+row*331+i+(side>0?0:5000);if(roll(k,1)>z.full)continue;
        const o=spot(d+(roll(k,2)-.5)*.4,side,ROWS[row]+(roll(k,3)-.5)*.35,z.pipe);if(!free(o))continue;
        const to=way.line(d-7+roll(k,4)*4);people.push({...o,face:{s:to.s,x:z.pipe?z.pipe.x:course.open?to.x:0},row,way:roll(k,6),kind:Math.floor(roll(k,7)*5)});
      }
    }
  });
  // Between them a net runs all the way down both sides, so nobody but the riders gets onto the course. On open mountains follow only the racing trail.
  if(!course.open||timed(event))for(const side of [1,-1]){
    if(course.open){
      const sections=fences.filter(f=>f.side===side);
      let prev=spot(0,side,FENCE);
      for(const section of sections){
        const next=section.line[0], line=[prev];
        for(let d=prev.d+3;d<next.d;d+=3)line.push(spot(d,side,FENCE));
        if(next.d>prev.d)fences.push({side,line:[...line,next],banner:false});
        prev=section.line.at(-1);
      }
      continue;
    }
    const shut=list.filter(z=>!z.side||z.side===side).map(z=>[z.from-3,z.to+3]).sort((a,b)=>a[0]-b[0]);let d=-3;
    for(const [a,b] of [...shut,[way.long+3,1e9]]){if(a-d>3){const line=[];for(let e=d;e<a;e+=3)line.push(spot(e,side,FENCE));line.push(spot(a,side,FENCE));fences.push({line,side,banner:false});}d=Math.max(d,b-3);}
  }
  return {fences,people,zones:list};
}
/* How loud they are. `heat` runs from 0 to 1: it jumps when something happens in front of them and dies down over a few seconds. */
export function makeHeat(){
  let heat=0, floor=0;
  return {get now(){return heat;},hit(v){heat=clamp(Math.max(heat,v),0,1);},rest(v){floor=v;},step(dt){heat+=(floor-heat)*(1-Math.exp(-dt*(heat>floor?.55:2)));return heat;}};
}
/* What sets them off: each trick, by what it is worth, every rider coming past, and the finish. `near` is how close you are to them, 0 to 1. */
export const roar=worth=>clamp(.45+worth/1100,.45,1);
/* ---------- where to go next ----------
   The gates of a race stand in pairs down the trail. `gatesAt` is how far down each pair is. */
export const gatesAt=way=>{const out=[];for(let d=26;d<way.long-18;d+=38)out.push(d);return out;};
/* What the arrow points at, top to bottom: {d, up, at: [{s, x}]}. `d` is metres along the event, `up` how high above the snow the arrow's tip is, and `at` the
   places it could be: one for a gate, one for each line where a park has several side by side. The last one is always the finish. `lane` is yours in a slalom. */
export function waymarks(event,way,course,lane=0){
  const out=[], mid=d=>{const {s,x}=way.line(d);return [{s,x}];}, add=(d,up,at)=>{if(d>4&&d<way.long-6)out.push({d,up,at});};
  if(event.kind==='slalom')for(const g of poles(event,lane))add(g.s-event.from,2.7,[{s:g.s,x:g.x}]);
  else if(timed(event))for(const d of gatesAt(way))add(d,4.6,mid(d));
  else{
    const rows=[], lip=f=>f.s+(f.lip||0);
    if(event.kind==='pipe')for(const f of course.pipes||[])add(f.s-event.from,5,[{s:f.s,x:f.x}]);
    else for(const f of course.features.filter(f=>event.jump?Math.abs(f.s-event.jump)<1&&f.kind===(event.kind==='knuckle'?'knuckle':'jump'):!f.gap&&!f.jib&&['jump','rail','wall'].includes(f.kind)).sort((a,b)=>a.s-b.s)){
      const row=rows.at(-1);if(row&&f.s-row[0].s<14)row.push(f);else rows.push([f]);
    }
    for(const row of rows)add(Math.max(...row.map(lip))-event.from,4.2,row.map(f=>({s:lip(f),x:f.x})));
  }
  out.push({d:way.long,up:8,at:mid(way.long),finish:true});return out;
}
/* The one to point at from `went` metres down at `v` metres a second. It moves on to the next a moment before you are there, so that you look ahead. In a slalom
   it waits until you are past, because there every gate counts. Null once you are over the line. */
export function nextMark(list,went,v,strict=false){const lead=strict?.3:clamp(v*.5,3,16);return list.find(m=>m.d>went+(m.finish?0:lead))||null;}
// The line nearest to where you are heading.
export const nearestSpot=(mark,x)=>mark.at.reduce((a,b)=>Math.abs(b.x-x)<Math.abs(a.x-x)?b:a);
