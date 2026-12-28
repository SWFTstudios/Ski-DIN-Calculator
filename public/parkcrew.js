/* What a real park crew has to think about, as numbers: snow, hours, speed on a fast and a slow day, landings, room to get ready. It checks a park,
   says what is wrong and why, mends it, and lays out a whole park from a few answers. No graphics in here. Where the numbers come from: docs/park-crew.md. */
import {makeCourse,buildPiece,snow} from './course.js';
import {HILLS,PIECES,MOST,TOP,topOf,pieceOf,shapeKey,used,reach,item,clash,nearest,encode,ownRun} from './parks.js';
import {speeds,testJump} from './parkfit.js';
/* How strict the game is. `snow` and `hours` say whether they can run out, `rules` whether the crew looks at the park at all. */
export const STYLES={
  real:{name:'Like a real crew',note:'Snow and hours run out, and the park only opens once every jump is safe on fast and slow days.',snow:1,hours:true,rules:'must'},
  mix:{name:'A bit of both',note:'Twice the snow, no clock. The crew gives tips and you decide.',snow:2,hours:false,rules:'tips'},
  free:{name:'Anything goes',note:'No limits and nobody telling you what to do.',snow:0,hours:false,rules:''}
};
export const styleOf=k=>Object.hasOwn(STYLES,k)?k:'free';
export const WINTERS={early:['Early season','Only what the snow guns made.',.55],mid:['Midwinter','A normal amount to work with.',1],deep:['Big winter','Snow everywhere. Push it up.',1.8]};
const SNOW={a:1200,b:2600,c:4200,d:750}, HOURS={a:48,b:80,c:120,d:230};
export const DROP=4, HEAVY=2.6, READY=1.6, QUICK=.25; // metres of drop a landing may feel like, from where it is heavy, and seconds to get ready between two pieces, on a slope and in the street
const work=new Map();
// Cubic metres of snow over the bare hill, and the crew's hours, for one piece.
export function cost(o){
  const key=shapeKey(o);let r=work.get(key);if(r)return r;
  const {long,half}=reach(o), built='NY0'.includes(o.id), list=pieceOf(o).make(0,0,o.size,'#fff',o.bend).map(f=>buildPiece({...(f.kind==='rail'?{ramp:7}:{}),...f}));let v=0;
  for(let d=.25;d<long;d+=.5)for(let x=-half+.25;x<half;x+=.5)v+=built?0:.25*Math.max(0,...list.map(f=>f.kind==='rail'&&f.bare&&!f.lead?0:d>f.s&&d<f.s+f.end?snow(f,d-f.s,x-f.x):0));
  const rail=['Rails','Boxes','Jibs','Street','Your own'].includes(pieceOf(o).group);
  work.set(key,r={snow:Math.max(1,Math.round(v)),hours:o.id==='N'?4+4*o.size:built?6:rail?1:Math.max(1,Math.round((1+v/50)*2)/2)});return r;
}
/* What a park may use and what it uses. `left` is Infinity where the style has no limit. */
export function budget(park,style='free',winter='mid'){
  const S=STYLES[styleOf(style)], used=park.items.reduce((t,o)=>{const c=cost(o);return {snow:t.snow+c.snow,hours:t.hours+c.hours};},{snow:0,hours:0});
  const most={snow:S.snow?Math.round(SNOW[park.hill]*S.snow*(WINTERS[winter]||WINTERS.mid)[2]/50)*50:Infinity,hours:S.hours?HOURS[park.hill]:Infinity};
  return {used,most,left:{snow:most.snow-used.snow,hours:most.hours-used.hours}};
}
// Why this change can't be made with what is left, or ''. `was` is the piece it takes the place of.
export function afford(park,style,winter,o,was){
  const {left}=budget(park,style,winter), c=cost(o), w=was?cost(was):{snow:0,hours:0};
  return c.snow-w.snow>Math.max(0,left.snow)?`Not enough snow left: it takes ${c.snow} m³ and you have ${Math.max(0,left.snow+w.snow)}.`:c.hours-w.hours>Math.max(0,left.hours)?`Not enough crew hours left: it takes ${c.hours} and you have ${Math.max(0,left.hours+w.hours)}.`:'';
}
/* How hard a landing is: the height you would have to step off onto flat ground to feel the same. */
export function feels(course,t){
  if(t.path.length<4)return 0;const [a,,b]=t.path.slice(-3), ds=(b[0]-a[0])*60, dy=(b[2]-a[2])*60, m=course.height(b[0]+.6,b[1])-course.height(b[0]-.6,b[1]), k=m/1.2;
  const v=(k*ds-dy)/Math.hypot(1,k);return Math.max(0,v*v/19.62);
}
const overlap=(a,b,more=0)=>Math.abs(a.x-b.x)<reach(a).half+reach(b).half+more;
const big=o=>pieceOf(o).group==='Jumps'&&/^(L|XL)$/.test(pieceOf(o).sizes[o.size]), small=o=>o.id==='j'||pieceOf(o).group==='Jumps'&&/^(XS|S)$/.test(pieceOf(o).sizes[o.size]);
/* The crew walks the park, or looks at one piece of it (`only`). A list, the worst first: {o, kind, must, say, why}. `must` keeps a real park shut. */
export function check(park,only){
  const ready=HILLS[park.hill].street?QUICK:READY;
  const course=makeCourse(ownRun(encode(park))), speed=speeds(course), out=[], items=[...park.items].sort((a,b)=>a.s-b.s);
  const add=(o,kind,must,say,why)=>out.push({o,kind,must,say,why});
  for(const o of items){
    if(only&&o!==only)continue;
    const name=pieceOf(o).name, r=reach(o);
    for(const f of course.features.filter(f=>f.kind==='jump'&&f.land>5&&f.s>=o.s-.01&&f.s<o.s+r.long&&Math.abs(f.x-o.x)<.01)){
      const ride=k=>testJump(course,f,false,s=>speed(s)*k), t=ride(1), hard=feels(course,t);
      if(t.says==='short')add(o,'short',true,`${name}: riders come up short`,'They land on the flat top, which hurts most of all. It needs more speed, or a smaller jump.');
      else if(t.says==='long')add(o,'long',true,`${name}: riders fly past the landing`,'They come down where the slope has run out. It needs less speed, or a bigger jump.');
      else if(t.says==='hard'||hard>DROP)add(o,'hard',true,`${name}: a hard landing`,`It feels like dropping ${hard.toFixed(1)} m onto flat ground. Riders have to come down where the landing is as steep as their fall.`);
      else if(ride(.94).says==='short')add(o,'slow',true,`${name}: too short on a slow day`,'Fresh or wet snow is slower. Leave some speed to spare, or riders land on the flat top.');
      else if(ride(1.06).says==='long')add(o,'fast',true,`${name}: too long on an icy day`,'After a cold night the run-in is fast. Riders would fly past the landing.');
      else if(hard>HEAVY)add(o,'heavy',false,`${name}: a heavy landing`,`It feels like dropping ${hard.toFixed(1)} m onto flat ground. A few metres up or down the hill change that a lot.`);
    }
    // The next piece on the same line: time to land, look and set up.
    const next=items.filter(q=>q.s>o.s+1&&overlap(o,q,-.4)).sort((a,b)=>a.s-b.s)[0];
    if(next&&pieceOf(next).group!=='Snow'){const gap=next.s-o.s-r.long, t=gap/speed(next.s);if(t<ready)add(next,'close',false,`${pieceOf(next).name}: too soon after the ${name.toLowerCase()}`,`Riders get ${t.toFixed(1)} s to land, look and set up. Give them ${ready} s or more.`);}
    if(pieceOf(o).group==='Jumps'){const near=items.find(q=>pieceOf(q).group!=='Snow'&&pieceOf(q).group!=='Jumps'&&q.s>o.s+4&&q.s<o.s+r.long&&Math.abs(q.x-o.x)<r.half+reach(q).half+2.5);if(near)add(near,'beside',false,`${pieceOf(near).name}: right beside a landing`,'A rider who drifts in the air would come down on it. Keep a few metres clear to the side.');}
    if(big(o)){const kid=items.find(q=>small(q)&&q.s<o.s+r.long&&o.s<q.s+reach(q).long);if(kid)add(kid,'mixed',false,`${pieceOf(kid).name}: a small one next to a big one`,'Parks keep sizes apart, so learners don’t end up in front of a big jump.');}
    if(pieceOf(o).group!=='Snow'&&speed(o.s)<4.6)add(o,'crawl',false,`${name}: people get here too slowly`,'They would have to push with their poles. Put it further down the hill.');
  }
  return out.sort((a,b)=>b.must-a.must||a.o.s-b.o.s);
}
/* Mends one thing the crew found: another size or spot for that piece, the nearest that puts it right without making something else worse. Null if nothing does. */
export function mend(park,bad,style='free',winter='mid'){
  const o=park.items.find(q=>q===bad.o||q.id===bad.o.id&&q.s===bad.o.s&&q.x===bad.o.x);if(!o)return null;
  const jump=pieceOf(o).group==='Jumps', was=check(park), rest=was.filter(b=>b.must).length, n=pieceOf(o).sizes.length, tries=[];
  const spots=bad.kind==='close'||bad.kind==='crawl'?[4,8,12,16,20,28,36,48,60]:bad.kind==='mixed'||bad.kind==='beside'?[-30,30,-45,45,-60,60,-80,80]:[0,8,-8,16,-16,26,-26,40,-40,60,-60];
  for(const d of spots)for(const z of jump&&!['mixed','beside'].includes(bad.kind)?[0,-1,1,-2,2]:[0])if(d||z)tries.push([Math.abs(d)+Math.abs(z)*9,d,z]);
  for(const [,d,z] of tries.sort((a,b)=>a[0]-b[0])){
    const q={...o,s:o.s+d,size:o.size+z};if(q.size<0||q.size>=n||clash(park,q,o)||afford(park,style,winter,q,o))continue;
    const next={...park,items:park.items.map(p=>p===o?q:p)};if(check(next,q).some(b=>b.must||b.kind===bad.kind))continue;const now=check(next);
    if(!now.some(b=>b.o===q&&(b.must||b.kind===bad.kind))&&now.filter(b=>b.must).length<=rest-(bad.must?1:0)&&now.length<was.length)return q;
  }
  return null;
}

/* ---------- the crew lays out a park ---------- */
/* What it asks. Written for ask.js; `when` leaves a question out. */
export const QUESTIONS=[
  {id:'style',ask:'How do you want to build?',from:Object.entries(STYLES).map(([k,s])=>[k,s.name,s.note])},
  {id:'who',ask:'Who is it for?',from:[['new','First-timers','Small, slow and friendly.'],['all','Everyone','An easy way and a harder way, side by side.'],['pro','People who send it','Big jumps and long rails.']]},
  {id:'feel',ask:'What should it feel like?',from:[['jumps','Jump line','One jump after another.'],['jibs','Jib garden','Rails, boxes, tubes and ledges.'],['street','Street jam','A closed-off city street, packed. Swap from rail to rail.'],['flow','Flowy','Rollers, banks and side hits you surf through.'],['all','A bit of everything','The park most hills have.']]},
  {id:'winter',ask:'How much snow is there?',when:a=>a.style!=='free',from:Object.entries(WINTERS).map(([k,w])=>[k,w[0],w[1]])},
  {id:'help',ask:'How much should the crew set up?',from:[['full','Lay it all out','Then change what you like.'],['half','Start me off','The top half is done. The rest is yours.'],['none','Nothing','An empty hill.']]}
];
const LINES={ // what stands down the hill, over and over: one piece in the middle, or two side by side
  jumps:['a','a',['i','d'],'a','a','b',['n','e']], jibs:[['j','i'],['d','n'],['o','h'],'a',['z','E'],['p','k'],'s',['x','D'],['i','e'],['G','B'],['y','A'],['f','g']],
  flow:['s','v','a','u',['c','t'],'s','b'], all:[['i','d'],'a','s',['n','j'],'a',['o','e'],'b','t',['k','h'],'a',['x','E'],['i','G']]
}, HILL={new:'a',all:'b',pro:'c'}, TOPSIZE={new:1,all:3,pro:4}, SKIP={new:'ghefpbuEDAGB',all:'',pro:'jt'};
const dice=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
export function plan({style='free',who='all',feel='all',winter='mid',help='full'}={},seed=1){
  if(feel==='street')return street({style,who,winter,help},seed);
  const park={hill:who==='pro'&&feel==='jumps'?'b':HILL[who]||'b',items:[]}, roll=dice(seed), line=LINES[feel]||LINES.all, end=HILLS[park.hill].finish*(help==='half'?.5:1)-60, start=Math.floor(roll()*3);
  if(help==='none')return park;
  let at=TOP+24+Math.floor(roll()*12), n=start, spare=0;const flip=roll()<.5?1:-1;
  while(at<end&&park.items.length<MOST-2&&spare<30){
    const speed=speeds(makeCourse(ownRun(encode(park)))), want=line[n++%line.length], pair=Array.isArray(want), ids=(pair?want:[want]).filter(id=>!SKIP[who]?.includes(id));let far=0;
    // Room to get ready grows with the speed there.
    const s=Math.round(at+(park.items.length?speed(at)*(READY+.5+roll()*.6):0));
    for(const [i,id] of ids.entries()){
      const p=PIECES.find(p=>p.id===id), jump=p.group==='Jumps', usual=clampTo(p,jump?Math.floor(speed(s)/3.6)-1:Math.round(p.usual+(who==='pro'?.8:who==='new'?-1:0)+roll()*.6-.3));
      const x=ids.length>1?flip*(i?-6.5:6.5):id==='c'?flip*9:0, sizes=jump?[usual,usual-1,usual+1,usual-2,usual+2]:[usual,usual-1,0];
      // A jump goes where it lands well: first the kind landings, then whatever is safe, here or a little further down.
      const seen=new Map(), look=o=>{const k=o.s+','+o.size;if(!seen.has(k))seen.set(k,check({hill:park.hill,items:[...park.items,o]},o));return seen.get(k);};
      for(const [size,down,kind] of jump?[true,false].flatMap(k=>[0,14,28].flatMap(d=>sizes.map(z=>[z,d,k]))):sizes.map(z=>[z,0])){
        if(!p.sizes[size])continue;const o=item(id,s+(down||0),x,size,p.paint===undefined?0:Math.floor(roll()*6));
        if(clash(park,o)||style!=='free'&&afford(park,style,winter,o))continue;
        if(jump&&(size>TOPSIZE[who]||look(o).some(b=>b.must||kind&&b.kind==='heavy')))continue;
        park.items.push(o);far=Math.max(far,o.s+reach(o).long);break;
      }
    }
    if(far){at=far;spare=0;}else{at+=8;spare++;}
  }
  return park;
}
/* A street packed the way city contests are: a row of things to hit every 12 to 20 m, three to six lines side by side in it, close enough to hop from
   one to the next (1 to 3 m works), short rails in staggered rows for swap after swap, and the biggest thing last. Where that comes from: docs/park-crew.md.
   Each is [piece, metres to the side, metres down, size]. */
export const ROWS={
  swaps:[...[-9.6,-4.8,0,4.8,9.6].map(x=>['K',x,0,0]),...[-7.2,-2.4,2.4,7.2].map(x=>['K',x,5.5,0]),...[-9.6,-4.8,0,4.8,9.6].map(x=>['K',x,11,0])],
  ledges:[['M',0,0,1],['o',-3.1,0,1],['K',-5.3,3,3],['K',-7.4,8,2],['o',3.1,3,0],['K',5.3,0,2],['L',7.4,4,1],['o',10.4,1,0],['o',-10.3,0,0]],
  pairs:[['K',-.6,0,3],['K',.6,0,3],['L',-3,3,1],['L',3,5,1],['p',-5.6,0,0],['o',5.8,0,1],['K',8.2,4,2],['K',-8,5,2],['M',-10.8,1,1]],
  stairs:[['N',0,0,1],['K',-5.4,3,3],['K',-7.5,7,3],['o',-10,2,1],['L',5.4,3,2],['K',7.5,6,2],['o',10,4,1]],
  mixed:[['x',0,0,3],['K',-2.6,8,2],['K',2.6,8,2],['n',-5.4,0,1],['i',5.4,0,1],['L',-8,4,1],['K',8,5,2],['o',-10.6,3,0],['M',11,2,0]],
  // City shapes: wall rides and containers stand at the edges, leaning in over the outside lines.
  plinko:[['T',0,0,2],['Y',11,3,0],['Y',-11,3,1],['K',-7.4,16,2],['K',7.4,16,2],['o',10,18,0],['o',-10,18,0]],
  walls:[['V',0,0,1],['W',-3,1,2],['W',3,1,2],['Y',10.5,4,2],['Y',-10.5,4,3],['K',-5.6,2,3],['K',5.6,2,3],['Q',0,14,1],['K',-2.6,16,1],['K',2.6,16,1]],
  yard:[['U',0,0,1],['O',-4.2,2,1],['O',4.2,2,1],['0',10.5,8,0],['0',-10.5,8,1],['K',-7.2,0,3],['K',7.2,0,3]],
  twists:[['R',0,0,0],['P',-4.6,1,0],['P',4.6,1,1],['Q',-7.4,3,1],['Q',7.4,3,1],['X',-10.4,2,0],['V',10.4,2,1]],
  gaps:[['S',0,0,1],['S',-2.4,3,1],['S',2.4,3,1],['M',-5.6,0,1],['M',5.6,6,1],['O',-8.6,2,1],['O',8.6,2,1],['V',-11,8,0],['V',11,8,0]],
  last:[['N',0,0,2],['K',-5.4,6,3],['L',-7.5,8,2],['o',-10,5,2],['K',5.4,6,3],['L',7.5,8,2],['o',10,5,2]]
};
const ORDER=['swaps','walls','ledges','plinko','stairs','twists','yard','pairs','gaps','mixed'];
const SIDED='PY0'; // pieces that come left and right: turned over with the row they are in
function street({style,who,winter,help},seed){
  const park={hill:'d',items:[]}, roll=dice(seed), finish=HILLS.d.finish-36, end=help==='half'?finish*.5:finish, less=who==='new'?1:0;if(help==='none')return park;
  const put=(row,at)=>{const flip=roll()<.5?1:-1;let far=at;
    for(const [id,x,d,z] of ROWS[row]){
      if(who==='new'&&'pLQRX'.includes(id)||park.items.length>=MOST)continue;
      const p=PIECES.find(p=>p.id===id), shift=row==='swaps'||id==='N'?0:Math.round(roll()*3), o=item(id,Math.round(at+d+shift),Math.round(x*flip*2)/2,SIDED.includes(id)?(flip<0?z^1:z)-(who==='new'&&z>1?2:0):clampTo(p,id==='x'?z:z-less+(who==='pro'&&row!=='swaps'&&!'NWT'.includes(id)?1:0)),p.paint===undefined?0:Math.floor(roll()*6));
      while(o.size>=0&&clash(park,o))o.size-=SIDED.includes(id)?2:1;if(o.size<0||style!=='free'&&afford(park,style,winter,o))continue;
      park.items.push(o);far=Math.max(far,o.s+reach(o).long);
    }return far;};
  const long=row=>Math.max(...ROWS[row].map(([id,,d,z])=>d+3+reach({id,size:z}).long)), tail=help==='half'?0:long('last')+8;
  let at=topOf('d')+1, n=Math.floor(roll()*3), miss=0;
  while(miss<ORDER.length){const row=ORDER[n++%ORDER.length];if(at+long(row)+tail>end){miss++;continue;}miss=0;at=Math.round(put(row,at)+4+roll()*3);}
  if(tail)put('last',at);
  // Then the holes: short rails and ledges wherever one still fits beside the others, with time to set up for it.
  const FILL=['K','o','K','V','K','W','M','K','O'], room=[];for(let s=topOf('d')+1;s<at+(tail?long('last'):0);s+=2)for(let x=-11.5;x<=11.5;x++)room.push([roll(),s,x]);
  for(const [r,s,x] of room.sort((a,b)=>a[0]-b[0])){
    if(park.items.length>=MOST)break;const id=FILL[Math.floor(r*997)%FILL.length], p=PIECES.find(p=>p.id===id), o=item(id,s,x,0,p.paint===undefined?0:Math.floor(roll()*6));
    if(clash(park,o)||style!=='free'&&afford(park,style,winter,o))continue;
    if(!park.items.some(q=>overlap(o,q,-.4)&&q.s<s+reach(o).long+3&&s<q.s+reach(q).long+3))park.items.push(o); // 3 m is time enough at street speed
  }
  return park;
}
const clampTo=(p,z)=>Math.max(0,Math.min(p.sizes.length-1,z));
/* One more piece from the crew: it goes in the first big empty stretch below `s`, and is something the park has few of. */
export function suggest(park,s,style='free',winter='mid'){
  if(used(park)>=MOST)return null;const course=makeCourse(ownRun(encode(park))), have=id=>park.items.filter(o=>o.id===id).length, was=check(park).length;
  const order=PIECES.filter(p=>!p.alone&&!p.bend).map((p,i)=>[have(p.id)*3+park.items.filter(o=>pieceOf(o).group===p.group).length+(i%5)*.1,p]).sort((a,b)=>a[0]-b[0]).slice(0,7).map(e=>e[1]);
  for(const from of [s,topOf(park.hill)+10])for(const p of order)for(const size of p.group==='Jumps'?[1,2,0,3]:[p.usual]){
    if(!p.sizes[size])continue;const o=nearest(park,item(p.id,Math.max(topOf(park.hill),Math.round(from)),0,size));if(!o||Math.abs(o.s-from)>120||afford(park,style,winter,o))continue;
    for(const d of [0,12,24]){const q={...o,s:o.s+d};if(!clash(park,q)&&!check({...park,items:[...park.items,q]},q).length&&check({...park,items:[...park.items,q]}).length<=was)return q;}
  }
  return null;
}
/* Things people who build parks have said, for the crew's page. Kept short and in our words. */
export const SAID=[
  ['Mount Snow, Vermont','Pieces too close together or too far apart are the mark of a new crew.'],
  ['Mount Snow, Vermont','A rail takes about an hour to set. A jump takes a couple, because there is far more snow to move.'],
  ['Keystone, Colorado','Every piece is ridden by the crew before it opens. If there is a problem, it comes out.'],
  ['Keystone, Colorado','Storms are the hardest part. Everything has to be dug out by hand.'],
  ['Palisades Tahoe, California','The crew rakes before 9, again at 12:30 and once more at closing.'],
  ['Palisades Tahoe, California','In spring they salt the run-ins so riders keep their speed.'],
  ['Palisades Tahoe, California','They follow the shape the mountain already has where they can.'],
  ['Sugarloaf, Maine','Raking at closing is the most important job of the day. What freezes overnight stays.'],
  ['Breckenridge, Colorado','Jumps are the hardest to set up. If a piece can’t be mended by hand, it stays shut that day.']
];
