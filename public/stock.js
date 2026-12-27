/* Fills a made-up world, so that nowhere looks bare (docs/made-up-mountains.md, "Keep it full"): signs, strings across the runs, things that hang from the
   ceiling, walls along both sides, big things between the runs and small soft ones on them. The Toy Store (toybox.js) and the mall (mall.js) use it.
   `t` holds the tools of level.js. `w` is the world: its ways, rooms, race and sizes. */
export function stock(t,w){
  const {at,of,edge,clear,free,stand,sights,blocks,roll}=t, {WAYS,ROOMS,roomAt,RACE,T,END,LONG,WALL,skip=()=>false}=w, NAMES=WAYS.filter(o=>o.title).map(o=>o.id), out={};
  // If a way runs there, it moves to the nearest free ground beside it.
  out.big=(kind,s,x0,r,tall,o={})=>{for(let d=0;d<90;d+=3)for(const k of [1,-1]){const x=x0+k*d;if(edge(s,x)>r+1.5)return stand({kind,s,x,r,tall,...o},r*.85,tall,'Toy');}};
  // Something on both sides of a way that you ride through: castle towers, or a pair of nutcrackers.
  out.pair=(kind,id,s,tall,over,o={})=>{const [a,b,way]=at(id,T+s), wide=of(id).w(T+s)+over;sights.push({kind,s:a,x:b,way,wide:2*wide,tall,...o});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*wide,b+k*Math.cos(way)*wide,o.foot||4,tall,'Toy']);};
  // Signs over the runs with the name of the department you ride into.
  out.signs=()=>{
    for(const [i,o] of ROOMS.entries())if(i&&o.from)for(const id of [RACE,...NAMES.filter(id=>id!==RACE&&of(id).course)]){const w=of(id);if(o.from<w.s0+40||o.from>w.s1-40)continue;
      // Further down if a post would stand on another way that joins here.
      let q=o.from, s, x, way, wide, n=0;do{[s,x,way]=at(id,q);wide=2*w.w(q)+10;q+=20;}while(n++<8&&[-1,1].some(k=>edge(s-k*Math.sin(way)*wide/2,x+k*Math.cos(way)*wide/2)<2.5));if(n>8||skip(s,x))continue;sights.push({kind:'gate',s,x,way,wide,tall:15,text:o.name,colour:o.colour});for(const k of [-1,1])blocks.push([s-k*Math.sin(way)*wide/2,x+k*Math.cos(way)*wide/2,1,17,'Sign']);}
    for(const id of NAMES){const o=of(id);let s=o.s0+(o.course==='race'?52:o.course==='pipe'||o.course==='air'?22:o.course?205:235), a, b, way, wide, n=0;do{[a,b,way]=at(id,s);wide=2*o.w(s)+8;s+=20;}while(n++<20&&[-1,1].some(k=>edge(a-k*Math.sin(way)*wide/2,b+k*Math.cos(way)*wide/2)<2));sights.push({kind:'gate',s:a,x:b,way,wide,tall:o.course==='race'?17:12,text:o.title.toUpperCase(),colour:o.ink});for(const k of [-1,1])blocks.push([a-k*Math.sin(way)*wide/2,b+k*Math.cos(way)*wide/2,1,17,'Sign']);}
  };
  // Strings of lights and flags across the runs, and things that hang from the ceiling and turn.
  out.strings=(poles='Candy cane')=>{for(const id of NAMES)for(let s=of(id).s0+130;s<of(id).s1-20;s+=id===RACE?74:96){const [a,b,way]=at(id,s), w=of(id).w(s)+5, ends=[-1,1].map(k=>[a-k*Math.sin(way)*w,b+k*Math.cos(way)*w]);if(!ends.every(([p,q])=>edge(p,q)>2&&clear(p,q,1)))continue;sights.push({kind:'string',s:a,x:b,way,ends,tall:15,flags:Math.round(s/74)%2,seed:s|0});for(const [p,q] of ends)blocks.push([p,q,.5,14,poles]);}};
  out.hang=kinds=>{for(let i=0,s=T+90;s<END+120;s+=62,i++)for(const j of [0,1]){const x=(j?1:-1)*(40+270*roll(i,j,11));sights.push({kind:kinds[(i+2*j)%kinds.length],s:s+40*roll(i,j,12),x,up:34+26*roll(i,j,13),seed:i*2+j});}};
  // What stands along both sides, 120 metres at a time.
  out.walls=kind=>{for(let s=-60;s<LONG;s+=120)for(const k of [-1,1])sights.push({kind,s:s+60,x:k*WALL,side:k,seed:s/60|0});};
  out.fill=()=>{
    // Big ones fill the ground between the runs. Each stretch of 100 metres is drawn as one piece.
    const heap=new Map(), put=(o,solid)=>{const k=Math.floor(o.s/100);if(!heap.has(k))heap.set(k,[]);heap.get(k).push(o);if(solid)blocks.push([o.s,o.x,o.r*.8,o.tall,'Toy']);}, near=new Map(), room=(s,x,r)=>{for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)for(const o of near.get(((s/40|0)+a)*64+((x+500)/40|0)+b)||[])if(Math.hypot(o[0]-s,o[1]-x)<o[2]+r+1.5)return false;return true;}, take=(s,x,r)=>{const k=(s/40|0)*64+((x+500)/40|0);if(!near.has(k))near.set(k,[]);near.get(k).push([s,x,r]);};
    for(let round=0;round<3;round++)for(let s=T-70,i=0;s<LONG-150;s+=[27,17,11][round],i++)for(let j=0;j<9;j++){
      const S=s+20*roll(i,j,21+round), x=-352+704*(j+roll(i,j,31+round))/9, r=[11,6.5,3.6][round]*(.75+.5*roll(i,j,41+round)), kinds=ROOMS[roomAt(S,x)].big;
      if(edge(S,x)<r+3||WAYS.some(o=>{const w=of(o.id);return Math.hypot(S-w.s0,x-w.x(w.s0))<w.w(w.s0)+r+4;})||!room(S,x,r)||!clear(S,x,r+1.5))continue;take(S,x,r);put({kind:kinds[Math.floor(roll(i,j,51+round)*kinds.length)],s:S,x,r,tall:r*2.1,turn:roll(i,j,61)*6.3,seed:i*9+j+round*5000},true);
    }
    for(const [k,list] of heap)sights.push({kind:'heap',s:k*100+50,x:0,list});
    // Small ones line the runs like a crowd. They are soft: ride into one and it goes flying (toyview.js).
    const line=[];for(const id of [...WAYS.map(w=>w.id)])for(const k of [-1,1]){const w=of(id);let i=0;for(let s=w.s0+12;s<w.s1-6;s+=id===RACE?6.5:9,i++){const q=s+4*roll(i,k+2,71), off=w.w(q)+2.6+3.4*roll(i,k+2,72), [a,b,way]=at(id,q,k*off);if(edge(a,b)<2||!room(a,b,1)||!clear(a,b,.6))continue;take(a,b,1);const kinds=ROOMS[roomAt(a,b)].small;line.push([a,b,kinds[Math.floor(roll(i,k+2,73)*kinds.length)],1.7+1.5*roll(i,k+2,74),way-k*Math.PI/2,i]);}}
    // And out on the runs themselves, wherever there is room: triangles to bowl over, rows to smash through, rings to ride into the middle of.
    const SETS=[[[0,0],[3,-1.7],[3,1.7],[6,-3.4],[6,0],[6,3.4],[9,-5.1],[9,-1.7],[9,1.7],[9,5.1]],[-9,-6,-3,0,3,6,9].map(b=>[0,b]),Array.from({length:9},(_,i)=>[6+6*Math.cos(i*.7),6*Math.sin(i*.7)]),[0,1,2,3,4,5,6].map(i=>[i*5,4.5*Math.sin(i*1.1)])];
    for(const w of WAYS.map(o=>of(o.id)))for(let s=w.s0+70,i=0;s<w.s1-40;s+=30+16*roll(i,w.s0|0,81),i++)for(const j of [0,1,2]){const off=((j+roll(i*3+j,w.s0|0,82))/3-.5)*1.7*w.w(s), kinds=ROOMS[roomAt(s,w.x(s)+off)].small, kind=kinds[Math.floor(roll(i,w.s0|0,83)*kinds.length)], set=SETS[(i+j)%4].map(([a,b])=>at(w.id,s+a,off+b));
      if(set.every(([a,b])=>free(a,b,1.5))){for(const [a,b,way] of set)line.push([a,b,kind,2.1,way+Math.PI,i]);break;}}
    sights.push({kind:'crowd',s:LONG/2,x:0,line});
  };
  return out;
}
