/* What crews put up at city events, one shape at a time, and what stands round them. No graphics and no mountain in here: `urbanview.js` draws it.
   Every shape is a function (name, s, x, size, colour) that gives back a list of features with its near end at `s` and its middle at `x`, both in metres,
   so the same ones work on Foundry Hill, in the park builder or anywhere else. `size` is an object, and everything in it may be left out.
   Sizes follow what was measured or published for street events: rails 5 to 12 m long, neighbours 1.2 to 3.2 m apart, anything you hop onto without a
   ramp at most 40 cm high. Notes and sources: docs/city-streets.md. */
const rad=Math.PI/180;
export const LEDGE_TOP=.4, STEEL='#3c4650', YELLOW='#d8a21b', RED='#c4392b', BLUE='#2a5f9e', GREEN='#2f7d5b', PINK='#d5447f', WOOD='#b98a54', CONCRETE='#a3a29d';
// Steel or a deck that starts at s. Low ones you hop onto from the snow. Higher ones get a snow ramp up to them, `ramp` metres long.
const bar=(name,s,x,colour,parts,{ramp,...more}={})=>{const h=more.h??.38, up=ramp??(h>LEDGE_TOP+.02?Math.round(10*(2+h*2.2))/10:0);
  return {kind:'rail',name,s:Math.round(100*(s-(up||.6)))/100,x,colour,w:.07,street:true,h,...(up?{ramp:up}:{bare:true}),...(typeof parts[0][0]==='string'?{parts}:{path:parts}),...more};};
const block={w:.6,box:true,solid:true,ledge:true};
// Something that stands there and won't move: `long` down the hill, `wide`, `h` high, turned `way` degrees to the left.
export const stand=(name,look,s,x,long,wide,h,way=0,more)=>({kind:'stand',name,look,s,x,long,wide,h,way:way*rad,...more});

export const SHAPES={
  // One straight flat bar, a box, a stone ledge and a low wide pad.
  flatbar:(name,s,x,{long=6,h=.38,w=.07,...o}={},colour=RED)=>[bar(name,s,x,colour,[['down',long]],{h,w,...o})],
  deck:(name,s,x,{long=6,h=.38,w=.5,...o}={},colour=BLUE)=>[bar(name,s,x,colour,[['down',long]],{h,w,box:true,...o})],
  ledge:(name,s,x,{long=6,h=.38,w=.6,...o}={},colour=CONCRETE)=>[bar(name,s,x,colour,[['down',long]],{...block,h,w,...o})],
  pad:(name,s,x,{long=5,h=.26,w=2.2}={},colour=CONCRETE)=>[bar(name,s,x,colour,[['down',long]],{...block,h,w})],
  pipe:(name,s,x,{long=6,h=.4,w=.32}={},colour=YELLOW)=>[bar(name,s,x,colour,[['down',long]],{h,w,tube:true})],
  // Two bars side by side, close enough to have a foot near each: hop from one to the other and back.
  twin:(name,s,x,{long=7,h=.38,gap=1.3}={},colour=RED)=>[-1,1].map(k=>bar(name+(k<0?' right':' left'),s,x+k*gap/2,colour,[['down',long]],{h})),
  // Two heights: a low bar and a higher one next to it. The low one starts where the snow ramp of the high one has run out.
  stacked:(name,s,x,{long=8,low=.36,high=.64,gap=1.5,side=1}={},colour=BLUE)=>[bar(name+' low',s+1.4,x-side*gap/2,colour,[['down',long-1.4]],{h:low}),bar(name+' high',s,x+side*gap/2,colour,[['down',long-1]],{h:high})],
  // Closed out: it kicks up at the end, so you have to be off it, or let it throw you.
  closeout:(name,s,x,{long=6,h=.38,kick=.5}={},colour=PINK)=>[bar(name,s,x,colour,[[0,h],[long-1.7,h],[long-.5,h+kick*.62],[long,h+kick]],{h,closeout:true})],
  // Short bars in rows, each row between the bars of the last one, like the pins of a plinko board.
  plinko:(name,s,x,{rows=3,across=4,long=3.6,step=5.6,apart=3.2,h=.36}={},colour=YELLOW)=>Array.from({length:rows},(_,r)=>Array.from({length:across-(r%2)},(_,i)=>bar(`${name} ${r+1}.${i+1}`,s+r*step,x+(i-(across-1-(r%2))/2)*apart,colour,[['down',long]],{h}))).flat(),
  // Two rails that swing towards each other and apart again.
  twist:(name,s,x,{long=11,gap=2.4,by=11}={},colour=YELLOW)=>[-1,1].map(k=>bar(name+(k<0?' right':' left'),s,x+k*gap/2,colour,[['down',long]],{h:.4,w:.09,curve:[[long*.08,0],[long*.42,-k*by],[long*.42,k*by],[long*.08,0]]})),
  rainbow:(name,s,x,{long=8,rise=.9,h=.36}={},colour=PINK)=>[bar(name,s,x,colour,Array.from({length:13},(_,i)=>[long*i/12,h+rise*Math.sin(Math.PI*i/12)]),{h,w:.16,tube:true})],
  // A thin rail over a tall board with a round top, like a gravestone: up one side and down the other.
  tomb:(name,s,x,{long=7,rise=1.05,h=.4}={},colour=BLUE)=>[bar(name,s,x,colour,Array.from({length:15},(_,i)=>[long*i/14,h+rise*Math.sin(Math.PI*i/14)**.8]),{h,w:.09,skirt:true})],
  // A wooden roof: planks up to a ridge and down the other side.
  roof:(name,s,x,{long=6.4,rise=.75,h=.42,w=1.5}={},colour=WOOD)=>[bar(name,s,x,colour,[[0,h],[long*.46,h+rise],[long*.54,h+rise],[long,h]],{h,w,box:true,solid:true,ramp:3,look:'roof'})],
  // Up, flat, down with a printed board under all of it.
  updown:(name,s,x,{long=8,rise=.6,h=.4}={},colour=STEEL)=>[bar(name,s,x,colour,[[0,h],[long*.3,h+rise],[long*.55,h+rise],[long,h]],{h,w:.1,skirt:true})],
  // End to end with open air between, each a little lower.
  gaps:(name,s,x,{long=5,n=2,air=2.4,h=.4}={},colour=GREEN)=>Array.from({length:n},(_,i)=>bar(name+' '+(i+1),s+i*(long+air),x,colour,[['down',long]],{h:h-.03*i})),
  jam:(name,s,x,{long=4,rise=.95}={},colour=YELLOW)=>[{...bar(name,s,x,colour,[[0,.04],[long*.35,rise*.24+.04],[long,rise]],{h:.04,w:.16}),jam:true}],
  // A long wide deck with a rail bolted along each edge, 40 cm over it: three lines on one thing.
  battleship:(name,s,x,{long=11,w=1.5,h=.4}={},colour=GREEN)=>[bar(name,s+1.4,x,colour,[['down',long-1.4]],{h,w,box:true,solid:true}),...[-1,1].map(k=>bar(name+(k<0?' right rail':' left rail'),s,x+k*(w/2+.35),STEEL,[['down',long-2]],{h:h+.22}))],
  // Things from the street. Barriers, tables and bins get a snow ramp, because they are too high to hop on.
  barrier:(name,s,x,{long=6}={},colour='#b9b7b0')=>[bar(name,s,x,colour,[['down',long]],{h:.81,w:.3,box:true,solid:true,ramp:3.4,look:'barrier'})],
  table:(name,s,x,{n=2}={},colour=WOOD)=>[bar(name,s,x,colour,[['down',n*2.1]],{h:.72,w:.76,box:true,ramp:3,look:'table'})],
  bin:(name,s,x,{long=2}={},colour=GREEN)=>[bar(name,s,x,colour,[['down',long]],{h:1.15,w:1.3,box:true,ramp:4.6,look:'bin'})],
  /* Our own inventions, drawn in signatures.js. A subway train buried to its windows, with a ramp up to the roof. */
  train:(name,s,x,{long=15,h=1.5,w=2.5}={},colour='#b9c1ca')=>[bar(name,s,x,colour,[['down',long]],{h,w,box:true,solid:true,ramp:7,look:'train'})],
  // Taxis bumper to bumper: over the boot, the roof and the bonnet of each.
  cabs:(name,s,x,{n=3,h=.66,rise=.34,w=1.7}={},colour='#f2b61d')=>[bar(name,s,x,colour,Array.from({length:n},(_,i)=>[[0,0],[.5,0],[1.35,1],[2.75,1],[3.6,0],[4.6,0]].slice(i?1:0).map(([d,k])=>[i*4.6+d,h+k*rise])).flat(),{h,w,box:true,solid:true,ramp:3.6,look:'cabs',cars:n})],
  // A wooden porch drifted up at one end, with a railing along its street side: slide the boards, or hop up onto the rail. `side` 1 has its house on your left.
  porch:(name,s,x,{long=8,h=.5,w=1.7,side=1}={},colour='#7b4a35')=>[bar(name,s,x,colour,[['down',long]],{h,w,box:true,solid:true,ramp:3.2,look:'porch'}),bar(name+' railing',s+1.4,x-side*(w/2+.12),'#e9e4d8',[['down',long-1.4]],{h:h+.42,ramp:0,w:.09})],
  // A sea serpent swimming down the street: its back rises and dips and swings from side to side.
  serpent:(name,s,x,{long=16,h=.42,rise=.42,by=9}={},colour=GREEN)=>[bar(name,s,x,colour,Array.from({length:33},(_,i)=>[long*i/32,h+rise*Math.sin(2*Math.PI*i/32)**2]),{h,w:.42,tube:true,look:'serpent',curve:[[long*.04,0],[long*.23,by],[long*.23,-by],[long*.23,-by],[long*.23,by],[long*.04,0]]})],
  // One ski, twelve metres long, tip in the air.
  bigski:(name,s,x,{long=12,h=.38,kick=.7,w=1}={},colour=BLUE)=>[bar(name,s,x,colour,[[0,h],[long-3,h],[long-1.8,h+kick*.16],[long-.8,h+kick*.52],[long,h+kick]],{h,w,box:true,look:'bigski'})],
  piano:(name,s,x,{long=9.6,h=.36,w=2}={},colour='#121417')=>[bar(name,s,x,colour,[['down',long]],{...block,h,w,look:'piano'})],
  record:(name,s,x,{long=4.6,h=.3,w=4.6}={},colour=PINK)=>[bar(name,s,x,colour,[['down',long]],{...block,h,w,look:'record'})],
  // A steel beam that hangs on a crane, off the ground from end to end.
  beam:(name,s,x,{long=14,h=.85,w=.4}={},colour=YELLOW)=>[bar(name,s,x,colour,[[0,h],[long*.35,h+.12],[long*.65,h+.12],[long,h]],{h,w,box:true,look:'beam'})],
  // A wall ride. `side` 1 stands on your left, -1 on your right, `close` is how far it turns in towards you, in degrees.
  wallride:(name,s,x,{long=7,h=3.2,lean=76,close=25,side=1,back=true}={},colour=BLUE)=>[{kind:'wall',name,s,x,long,h,lean,close,side,colour,back}],
  // A shipping container with a wall ride against it.
  container:(name,s,x,{side=1,close=20,h=2.9}={},colour=RED)=>{const way=-side*close, c=Math.cos(way*rad), n=Math.sin(way*rad), a=3.03, b=1.95+1.22;
    return [{kind:'wall',name,s,x,long:6.06,h,lean:76,close,side,colour:'#c9a26c'},stand(name+' container','container',s+a*c-side*b*n-3.03,x+a*n+side*b*c,6.06,2.44,2.59,way,{colour})];},
  // A tower of scaffolding you drop in from.
  tower:(name,s,x,{h=2.4,width=9,deck=4,run=9}={})=>[{kind:'tower',name,s,x,h,width,deck,run,wide:width}]
};
// Bigger than anybody can hop, so snow is banked up behind them to the top (`bank`), and you jump the last gap onto the roof. Only a course whose ground has those banks can use them: see lipsFor in rooms.js.
export const TALL={
  bus:(name,s,x,{long=11,h=1.65,w=2.5}={},colour=BLUE)=>[bar(name,s,x,colour,[['down',long]],{h,w,box:true,solid:true,ramp:0,look:'bus',bank:{h:h+.06,run:11,w:1.9,gap:.8}})],
  shelter:(name,s,x,{long=6,h=1.75,w=1.7}={},colour=GREEN)=>[bar(name,s,x,colour,[['down',long]],{h,w,box:true,ramp:0,look:'shelter',bank:{h:h+.06,run:11,w:1.5,gap:.8}})],
};
// Any of them by name: put('twin', 'Garden twin', 40, 2, {long: 8}).
export const put=(kind,name,s,x,size,colour)=>(SHAPES[kind]||TALL[kind])(name,s,x,size,colour);

/* Standing still. Nobody rides through a container. This is asked the same way as for trees (`block` in course.js): the round thing you are about to
   touch, or null. A box answers with a point on its nearest side. The middle of a stand is half its length down from `s`, at `x`. */
export function solids(list,grove){
  const all=list.map(f=>({f,s:f.s+f.long/2,x:f.x,c:Math.cos(f.way||0),n:Math.sin(f.way||0),l:f.long/2,w:f.wide/2,far:Math.hypot(f.long,f.wide)/2+.3}));
  if(!all.length)return grove;
  const block=(s,x)=>{
    for(const o of all){
      const ds=s-o.s, dx=x-o.x;if(Math.abs(ds)>o.far||Math.abs(dx)>o.far)continue;
      const a=ds*o.c+dx*o.n, b=dx*o.c-ds*o.n, ea=Math.abs(a)-o.l, eb=Math.abs(b)-o.w;if(ea>.2||eb>.2)continue;
      let na=0, nb=0, out;
      if(ea>0&&eb>0){out=Math.hypot(ea,eb);if(out>.2)continue;na=Math.sign(a)*ea/out;nb=Math.sign(b)*eb/out;}else if(ea>eb){out=ea;na=Math.sign(a)||1;}else{out=eb;nb=Math.sign(b)||1;}
      const r=Math.max(0,-out)+.01, d=out>0?out:.01, ns=na*o.c-nb*o.n, nx=na*o.n+nb*o.c; // from the point it answers with, straight out through its side
      return {s:s-ns*(out>0?d+.01:d),x:x-nx*(out>0?d+.01:d),r,k:o.f.h/8.4,what:o.f.what||'Container',tough:5};
    }
    return grove?grove.block(s,x):null;
  };
  return {trees:grove?.trees||[],around:grove?.around||(()=>[]),woods:grove?.woods||(()=>0),block};
}

/* ---------- what stands along the course ----------
   For any course: `dressing({course, length, width, finish, from})` gives places for barriers, people, light towers, banners, speakers, strings of lamps,
   terraces and a screen. Only numbers, [s along, x across, ...], and always the same ones. `gaps` lists stretches [from, to] that stay open, such as
   crossings, `edge(s, side)` how far out the fence stands and `packed` how full it is, 0 to 1. Everything keeps `keep` clear, [s, x, metres]. */
const roll=(a,b=0)=>{const v=Math.sin(a*91.7+b*269.3+4.1)*43758.5453;return v-Math.floor(v);};
export function dressing({length,width,finish=length,from=8,gaps=[],edge=()=>width/2,packed=.85,rows=3,deep=.72,keep=[],bridges=[],lofts=true,stepped=false}){
  const barriers=[], people=[], towers=[], banners=[], speakers=[], strings=[], terraces=[], decks=[], open=s=>!gaps.some(([a,b])=>s>a&&s<b), clear=(s,x)=>!keep.some(([a,b,r])=>Math.hypot(s-a,x-b)<r);
  for(const side of [1,-1]){
    for(let s=from;s<finish+14;s+=2.3)if(open(s)&&open(s+2.3)){const a=edge(s,side), b=edge(s+2.3,side);if(a!==null&&b!==null)barriers.push({s,x:side*a,to:side*b,side,art:Math.floor(roll(s,side)*4),cloth:roll(s,side+7)<.55});}
    for(let row=0;row<rows;row++)for(let s=from+row*.3,i=0;s<finish+13;s+=.68,i++){
      const k=i+row*1009+(side>0?0:5003), e=edge(s,side), near=Math.min(1,Math.max(0,(s-finish+46)/30)), full=packed*(.72+.28*near)*(row?1-.16*row:1);if(e===null||!open(s)||roll(k,1)>full)continue;
      const at=s+(roll(k,2)-.5)*.3, x=side*(e+.5+row*deep+(roll(k,3)-.5)*.2);if(!clear(at,x))continue;
      people.push({s:at,x,up:stepped||s>finish-34?row*.42:0,face:{s:at-6+roll(k,4)*4,x:0},row,way:roll(k,6),kind:Math.floor(roll(k,7)*5)});
    }
    // Scaffolding against the houses with a deck at the height of a first floor, and a row of people leaning over its rail.
    if(lofts)for(let s=from+(side>0?22:44),i=0;s<finish-44;s+=46,i++){
      const to=s+9, e=edge(s+4,side);if(e===null||!open(s)||!open(to)||!open(s+4.5))continue;decks.push({from:s,to,x:side*(e+1.35),deep:1.3,up:2.95,side});
      for(let a=s+.5,j=0;a<to-.4;a+=.62,j++)if(roll(j+i*50,side+11)<.88)people.push({s:a,x:side*(e+1.75),up:2.95,on:s+4.5,face:{s:a-5,x:0},row:0,way:roll(j,i+5),kind:j%5});
    }
    // Lights on towers every 34 m, left and right in turn, with a stack of speakers at the foot of every other one.
    for(let s=from+(side>0?10:27),i=0;s<finish+8;s+=34,i++){let at=s;while(!open(at)&&at<s+16)at+=2;towers.push({s:at,x:side*(edge(at,side)??width/2),side});if(i%2)speakers.push({s:at+2.2,x:side*(edge(at,side)??width/2),side});}
  }
  for(let s=from+16,i=0;s<finish;s+=26,i++){let at=s;while(!open(at)&&at<s+14)at+=2;strings.push({s:at,up:5.4+.5*(i%2)});if(i%3===1)banners.push({s:at,up:6.6,art:i%4});}
  // Footbridges over the street, `up` metres high, with people along the rail who see you coming.
  for(const [s,up=5.6] of bridges)for(let x=-width/2-1.6,j=0;x<width/2+1.6;x+=.6,j++)if(roll(j,s)<.9)people.push({s:s-.75,x,up,on:s,face:{s:s-20,x:x*.6},row:0,way:roll(j,s+1),kind:j%5});
  // At the end everybody stands in steps round the last features.
  for(const side of [1,-1])terraces.push({from:stepped?from:finish-34,to:finish+12,side,steps:stepped?rows:4});
  return {barriers,people,decks,bridges:bridges.map(([s,up=5.6])=>({s,up,half:width/2+2.4})),towers,banners,speakers,strings,terraces,screen:{s:finish+22,x:0}};
}
/* The same things for a body that falls against them (moves.js): blocks and walls that push a joint at q=[across, up, along] back out, `fat` metres thick. */
export function bodies(course,s,x){
  const out=[], z=course.centre(s);
  for(const f of course.stands||[]){
    const S=f.s+f.long/2, c=Math.cos(f.way||0), n=Math.sin(f.way||0), far=Math.hypot(f.long,f.wide)/2+3;if(Math.abs(S-s)>far||Math.abs(f.x-x)>far)continue;
    const top=course.height(S,f.x)+f.h;
    out.push({hit:(q,fat)=>{const ds=q[2]-S, dx=q[0]-z-f.x, a=ds*c+dx*n, b=dx*c-ds*n, ea=f.long/2+fat-Math.abs(a), eb=f.wide/2+fat-Math.abs(b), up=top+fat-q[1];if(ea<=0||eb<=0||up<=0)return null;
      if(up<ea&&up<eb){q[1]+=up;return [0,1,0,up];}
      const e=ea<eb?[Math.sign(a)*c,Math.sign(a)*n,ea]:[-Math.sign(b)*n,Math.sign(b)*c,eb];q[2]+=e[0]*e[2];q[0]+=e[1]*e[2];return [e[1],0,e[0],e[2]];}});
  }
  // Walls, columns and ceilings of the rooms you ride through (rooms.js).
  if(course.city?.near)for(const b of course.city.near(s))out.push({hit:(q,fat)=>{const S=q[2], X=q[0]-z, Y=q[1], d=[[S-b.s0+fat,2,-1],[b.s1+fat-S,2,1],[X-b.x0+fat,0,-1],[b.x1+fat-X,0,1],[Y-b.y0+fat,1,-1],[b.y1+fat-Y,1,1]];
    let m=d[0];for(const e of d){if(e[0]<=0)return null;if(e[0]<m[0])m=e;}const n=[0,0,0];n[m[1]]=m[2];q[m[1]]+=m[2]*m[0];return [...n,m[0]];}});
  for(const f of course.wallrides||[]){
    if(Math.abs(f.s-s)>f.long+4||Math.abs(f.x-x)>f.long+4)continue;
    out.push({hit:(q,fat)=>{const [a,b]=f.see(q[2],q[0]-z);if(a<0||a>f.long||b<-fat||b>f.deep+1)return null;
      const [fs,fx]=f.put(a,-.15), y=q[1]-course.height(fs,fx);if(y>f.h)return null;const o=f.at(f.high(Math.max(0,y))), deep=(b-o.b)*Math.sin(o.t)-(y-o.y)*Math.cos(o.t)+fat;if(deep<=0||deep>1.2||o.t<.2)return null;
      const m=[f.side*f.n*Math.sin(o.t),-f.side*f.c*Math.sin(o.t)];q[2]+=m[0]*deep;q[0]+=m[1]*deep;q[1]+=Math.cos(o.t)*deep;return [m[1],Math.cos(o.t),m[0],deep];}});
  }
  return out;
}
