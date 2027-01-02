/* The small map in the corner while you ride, and the signs that point at the trails and lifts near you. It works on every mountain with a
   trail map: in free roam you are where the hill says, and on a run you are part of the way down one of the lines on the map.
   The first half is plain sums, tested in test/minimap.test.mjs. The rest draws. */
import {loadMap,along,COLOURS} from './trailmap.js';
import {mountainOf} from './course.js';
import {CLOSED_INK,closedTurn,closedWhy} from './closed.js';
import {runMap,runPlace,wayTo,onRim,sledMark} from './waypoint.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), turnBy=a=>a-2*Math.PI*Math.round(a/(2*Math.PI));
const compass=(a,b)=>Math.atan2(b[0]-a[0],a[1]-b[1]); // the way from one spot on the map to another: 0 is up, clockwise

/* ---------- where you are ---------- */
// Your spot on the trail map in its metres right and down, which way you are going, and the trail you are on.
export function placeOf({course,p,run},map,on=-1){
  if(map.flat)return runPlace(course,p,run);
  if(course.open){
    const a=course.onMap(p.s,p.x), w=p.base+p.turn, t=course.onTrail(p.s,p.x,on);
    return {at:a,way:compass(a,course.onMap(p.s+Math.cos(w),p.x+Math.sin(w))),trail:t?.id||'',n:t?.n??-1};
  }
  const legs=course.legs?.length?course.legs:[{id:run,at:0,s:0}], leg=legs.findLast(l=>l.s<=p.s)||legs[0], line=map.lines.find(l=>l.id===leg.id);if(!line)return null;
  const k=m=>clamp((p.s-leg.s+leg.at+m)/line.length,0,1), way=compass(along(line.at,k(-15)),along(line.at,k(15))), c=along(line.at,k(0));
  return {at:[c[0]-Math.cos(way)*p.x,c[1]-Math.sin(way)*p.x],way:way-p.turn,trail:leg.id,n:-1}; // x is to the left of the trail
}

/* ---------- what is near ---------- */
const FAR=420, heights=new WeakMap();
/* The trails you could ride to from here, best first: {key,title,level,kind,s,x,far}. In free roam that is the closest spot on each trail that
   lies downhill of you, so a sign never sends you up a hill. On a run it is each turn-off still to come. `had` are the keys of the last ones,
   which stay unless something is clearly better. */
export function trailsNear({course,p,turns=[]},most=3,had=[]){
  if(!course.open)return turns.filter(t=>t.s>p.s+50&&t.s<p.s+FAR).slice(0,most).map(t=>({key:t.id+t.s,title:t.title,level:t.level,s:t.s+6,x:t.side*(course.half(t.s)+3),far:t.s-p.s}));
  const y=course.ground(p.s,p.x), way=p.base+p.turn, on=course.onTrail(p.s,p.x), found=[], out=[];
  const look=(key,s,x,h,fall)=>{const a=s-p.s, b=x-p.x, far=Math.hypot(a,b);if(far>FAR||y-h<far*fall)return null;
    const to=Math.atan2(b,a);return {key,s,x,far,to,score:far*(1.5-.5*Math.cos(to-way))*(had.includes(key)?.7:1)};};
  for(const t of course.trails){
    if(!t.title||t===on)continue;let h=heights.get(t), best=null;if(!h)heights.set(t,h=t.p.map(q=>course.ground(...q)));
    for(let i=0;i<t.p.length-5;i++){const o=look(t.id,...t.p[i],h[i],.04);if(o&&(!best||o.score<best.score))best=o;} // the last 70 metres are not worth the way
    if(best&&best.far>18)found.push(Object.assign(best,{title:t.title,level:t.kind==='park'||t.kind==='pipe'?'park':t.level}));
  }
  const pick=o=>{if(out.length<most&&!out.some(q=>Math.abs(turnBy(q.to-o.to))<.3))out.push(o);};
  found.sort((a,b)=>a.score-b.score).forEach(pick);
  // A lift, where there is room left for one: near the bottom that is the way on.
  course.lifts.filter(l=>!l.carpet).map(l=>{const o=look('lift '+l.name,...l.foot,course.ground(...l.foot),.02);return o&&Object.assign(o,{title:l.name,level:'lift'});}).filter(o=>o&&o.far>34).sort((a,b)=>a.score-b.score).slice(0,1).forEach(pick);
  return out;
}

/* ---------- who is with you ---------- */
/* Where the dots of your friends and your crew go. `list` holds {at:[x,y],r} in pixels from you, y down. Whoever is right beside you would lie
   under your arrow, so they are moved out to `clear`, on the side they are really on, and dots that would cover each other move apart.
   Past the rim they wait on it and get `out`. `cy` is how far below the middle of the map you are, `R` how far out a dot may go. */
export function placeDots(list,{clear,cy,R}){
  const dots=list.map((d,i)=>{const o=onRim(d.at,cy,R), far=Math.hypot(...o.at), a=far>.5?Math.atan2(o.at[1],o.at[0]):i*2.4, k=Math.max(far,clear);return {...d,out:o.out,at:[Math.cos(a)*k,Math.sin(a)*k]};});
  for(let n=0;n<8;n++){
    for(let i=0;i<dots.length;i++)for(let j=i+1;j<dots.length;j++){
      const a=dots[i], b=dots[j], x=b.at[0]-a.at[0], y=b.at[1]-a.at[1], d=Math.hypot(x,y), need=a.r+b.r+1;if(d>=need)continue;
      const [u,v]=d>.01?[x/d,y/d]:[Math.cos(i+1),Math.sin(i+1)], m=(need-d)/2;a.at=[a.at[0]-u*m,a.at[1]-v*m];b.at=[b.at[0]+u*m,b.at[1]+v*m];
    }
    for(const d of dots){const far=Math.hypot(...d.at)||1;if(far<clear)d.at=d.at.map(v=>v/far*clear);d.at=onRim(d.at,cy,R).at;}
  }
  return dots;
}
const initial=name=>[...String(name||'').trim()][0]?.toUpperCase()||'';

/* ---------- drawing ---------- */
const ink=l=>l.kind==='park'||l.kind==='pipe'?COLOURS.park:COLOURS[l.level]||COLOURS.blue;
const TILE=2.6; // how much more ground is painted than the map shows, so it is only painted again now and then
/* `button` holds the canvas, `signs` is where the pointers go. `world()` is the ride as world.js tells it, `see(s,x,up)` where a spot is on the
   screen, `taken()` the title of a trail that already has its own button. `flag` is the sign of the waypoint, `goal()` the waypoint itself (waypoint.js),
   `there()` is called once you reach it, `name(run)` is what a run is called, and `ride()` is the ride to show when you paused before the map was first drawn. */
export function makeMinimap({button,signs,see,taken,flag,goal=()=>null,there=()=>{},name=r=>r,ride=()=>null}){
  const cv=button.querySelector('canvas'), g=cv.getContext('2d'), tile=document.createElement('canvas'), els=[];
  let map=null, id='', tiled=null, turned=null, on=-1, last=0, looked=0, ways=[], lines=null, course=null, shown=null, spot=null, aim=null, aimed=0;
  // The ground round you: height lines, links, lifts and trails, north up.
  function paint(at,r,px){
    const half=r*TILE, k=px/2/r, c=tile.getContext('2d');tile.width=tile.height=Math.ceil(half*2*k);tiled={at,half,r,px,on:turnedOn,shut:closedTurn()};
    c.setTransform(k,0,0,k,(half-at[0])*k,(half-at[1])*k);c.fillStyle='#eef4fa';c.fillRect(at[0]-half,at[1]-half,half*2,half*2);c.lineCap=c.lineJoin='round';
    if(land)wilds(c,at,half);
    const w=n=>n*r/50, draw=(p,color,wide)=>{c.strokeStyle=color;c.lineWidth=w(wide);c.stroke(p);};
    draw(lines.low,'#c6d3e0',.5);draw(lines.high,'#a3b6ca',.8);draw(lines.links,'#a9b6c6',1.3);
    if(lines.paths){c.setLineDash([w(2.2),w(1.8)]);c.lineCap='butt';draw(lines.paths,'#9a6a3c',1.2);c.setLineDash([]);c.lineCap='round';draw(lines.lanes,'#b8452f',2.2);}
    c.setLineDash([w(3),w(2.4)]);c.lineCap='butt';draw(lines.lifts,'#4f5c6d',1.3);c.setLineDash([]);c.lineCap='round';
    const mine=map.lines.find(l=>l.id===turnedOn);
    for(const l of lines.own){draw(l.path,'#fff',4.6);draw(l.path,l.color,2.8);}
    if(map.marks)for(const m of map.marks){c.beginPath();c.arc(...m.at,w(m.kind==='rail'?1.7:2.2),0,7);c.fillStyle=m.kind==='rail'?'#e07a12':'#1f63e0';c.strokeStyle='#fff';c.lineWidth=w(.8);c.fill();c.stroke();}
    if(mine&&!map.flat){const p=path(mine.at);draw(p,'#14181b',7.4);draw(p,'#fff',5.6);draw(p,ink(mine),3.6);}
    // Closed trails lie on top of everything: wide and red, with white bars across.
    for(const l of lines.own)if(closedWhy(l.id)){draw(l.path,'#fff',7);draw(l.path,CLOSED_INK,5);c.lineCap='butt';c.setLineDash([w(1.4),w(4)]);draw(l.path,'#fff',5);c.setLineDash([]);c.lineCap='round';}
  }
  /* Past the edge of the trail map: the real ground there, shaded as if the light came from the top left, with the woods in green. */
  let land=null;
  function wilds(c,at,half){
    const d=half>1200?40:20, n=Math.ceil(half*2/d), pic=document.createElement('canvas'), q=pic.getContext('2d'), {land:W,ground,fromMap}=land;pic.width=pic.height=n;const im=q.createImageData(n,n);let any=false;
    for(let i=0;i<n;i++)for(let j=0;j<n;j++){
      const x=at[0]-half+(j+.5)*d, y=at[1]-half+(i+.5)*d, [s,t]=fromMap(x,y), out=1-W.inside(s,t);if(out<=0)continue;any=true;
      const h=ground(s,t), a=(ground(...fromMap(x+d,y))-h)/d, b=(ground(...fromMap(x,y+d))-h)/d, lit=clamp(.5+(a+b)*.55/Math.hypot(1,a,b),0,1), w=Math.min(1,W.woods(s,t)*1.3), k=(i*n+j)*4;
      for(let m=0;m<3;m++)im.data[k+m]=([150,170,196][m]+lit*[105,86,60][m])*(1-w)+([128,158,142][m]+lit*[66,58,58][m])*w;im.data[k+3]=255*out;
    }
    if(any){q.putImageData(im,0,0);c.imageSmoothingEnabled=true;c.drawImage(pic,at[0]-half,at[1]-half,n*d,n*d);}
  }
  const path=at=>{const p=new Path2D();at.forEach((q,i)=>i?p.lineTo(...q):p.moveTo(...q));return p;};
  function ready(m){
    const low=new Path2D(), high=new Path2D(), links=new Path2D(), lifts=new Path2D();
    for(const [h,d] of m.contours)(h%m.major?low:high).addPath(new Path2D(d));
    for(const d of m.links)links.addPath(new Path2D('M'+d.replaceAll(' ','L')));for(const [,,a,b,x,y] of m.lifts){lifts.moveTo(a,b);lifts.lineTo(x,y);}
    lines={low,high,links,lifts,own:m.own.map(l=>({id:l.id,path:path(l.at),color:ink(l)}))};
  }
  let turnedOn='', trail='';
  function small(ride,me){
    const box=cv.clientWidth, dpr=Math.min(2,devicePixelRatio||1), px=Math.round(box*dpr);if(!px)return;if(cv.width!==px)cv.width=cv.height=px;
    const r=(box>130?330:250)*(map.flat?.45:1);turnedOn=me.trail;const wild=ride.course.open&&ride.course.land?ride.course:null;if(wild!==land){land=wild;tiled=null;}
    // The paths through the woods and the lanes through the cabins (hoods.js) are only on the mountain itself, not in its trail map.
    if(ride.course.open&&lines&&lines.of!==ride.course){lines.of=ride.course;tiled=null;const part=hood=>{const p=new Path2D();for(const t of ride.course.paths||[])if(!t.hood!==hood)p.addPath(path(t.p.map(q=>ride.course.onMap(...q))));return p;};lines.paths=part(false);lines.lanes=part(true);}
    // `cy` puts you below the middle, because what is ahead matters most.
    const cy=px*.62, k=px/2/r;if(!tiled||tiled.shut!==closedTurn()||tiled.on!==turnedOn||tiled.px!==px||Math.hypot(me.at[0]-tiled.at[0],me.at[1]-tiled.at[1])>tiled.half-r*1.3)paint(me.at,r,px);
    g.setTransform(1,0,0,1,0,0);g.save();g.beginPath();g.arc(px/2,px/2,px/2,0,7);g.clip();g.fillStyle='#eef4fa';g.fillRect(0,0,px,px);
    g.translate(px/2,cy);g.rotate(-turned);g.drawImage(tile,(tiled.at[0]-tiled.half-me.at[0])*k,(tiled.at[1]-tiled.half-me.at[1])*k);
    // The summits round you, each a small peak on the map.
    if(land)for(const o of land.peaks){const q=land.onMap(o.s,o.x), a=(q[0]-me.at[0])*k, b=(q[1]-me.at[1])*k;if(Math.hypot(a,b)>px)continue;
      g.save();g.translate(a,b);g.rotate(turned);const u=dpr*(box>130?1.2:1);g.beginPath();g.moveTo(0,-6*u);g.lineTo(6*u,4.5*u);g.lineTo(-6*u,4.5*u);g.closePath();g.fillStyle='#14181b';g.strokeStyle='#fff';g.lineWidth=1.6*dpr;g.lineJoin='round';g.stroke();g.fill();g.restore();}
    const dot=(at,color,size,ring='#fff')=>{g.beginPath();g.arc((at[0]-me.at[0])*k,(at[1]-me.at[1])*k,size*dpr,0,7);g.fillStyle=color;g.fill();g.lineWidth=1.5*dpr;g.strokeStyle=ring;g.stroke();};
    if(ride.course.open)for(const o of ways)dot(ride.course.onMap(o.s,o.x),COLOURS[o.level]||'#4f5c6d',3.6);
    // You, pointing the way you are going.
    g.rotate(me.way);g.beginPath();const u=dpr*(box>130?1.25:1);g.moveTo(0,-9*u);g.lineTo(6.5*u,7*u);g.lineTo(0,3.5*u);g.lineTo(-6.5*u,7*u);g.closePath();g.fillStyle='#e4002b';g.strokeStyle='#fff';g.lineWidth=2*dpr;g.lineJoin='round';g.stroke();g.fill();g.restore();
    const to=goal();if(to?.hill===id){ // the waypoint, or the way to it
      const a=(to.at[0]-me.at[0])*k, b=(to.at[1]-me.at[1])*k, c=Math.cos(-turned), n=Math.sin(-turned), o=onRim([a*c-b*n,a*n+b*c],cy-px/2,px/2-11*dpr), x=px/2+o.at[0], y=cy+o.at[1];
      g.beginPath();g.arc(x,y,(o.out?5.5:7)*dpr,0,7);g.fillStyle=getComputedStyle(button).getPropertyValue('--acc').trim()||'#ceff29';g.strokeStyle='#0b0e0f';g.lineWidth=2.5*dpr;g.fill();g.stroke();g.beginPath();g.arc(x,y,2*dpr,0,7);g.fillStyle='#0b0e0f';g.fill();
    }
    // Your friends have their own color and first letter, your crew are amber. A friend who is off the map waits on the rim, so you know which way to look.
    const big=box>130, cosT=Math.cos(turned), sinT=Math.sin(turned), dots=[];
    for(const m of ride.mates){
      const q=placeOf({course:ride.course,p:{turn:0,base:0,s:m.s,x:m.x},run:ride.run},map);if(!q)continue;const x=(q.at[0]-me.at[0])*k, y=(q.at[1]-me.at[1])*k;
      dots.push({m,at:[x*cosT+y*sinT,y*cosT-x*sinT],r:(m.kind==='crew'||m.kind==='rival'?big?6:4.5:big?9:7)*dpr});
    }
    // Your snowmobile, wherever you left it, or on its way when you called it. Off the map it waits on the rim too.
    if(ride.sled){const q=ride.course.onMap(ride.sled.s,ride.sled.x), x=(q[0]-me.at[0])*k, y=(q[1]-me.at[1])*k;dots.push({m:{kind:'sled'},at:[x*cosT+y*sinT,y*cosT-x*sinT],r:(big?10:8.5)*dpr});}
    g.textAlign='center';g.textBaseline='middle';
    for(const d of placeDots(dots,{clear:(big?19:15)*dpr,cy:cy-px/2,R:px/2-(big?13:10)*dpr})){
      if(d.out&&(d.m.kind==='rival'))continue;const X=px/2+d.at[0], Y=cy+d.at[1];if(d.m.kind==='sled'){sledMark(g,X,Y,d.r);continue;}const friend=d.m.kind==='friend', letter=d.r>=6*dpr?initial(d.m.name):'';
      g.beginPath();g.arc(X,Y,d.r,0,7);g.fillStyle=friend&&d.m.color||'#ffb21a';g.fill();g.lineWidth=1.5*dpr;g.strokeStyle='#14181b';g.stroke();
      if(letter){g.font=`800 ${d.r*1.35}px Archivo,system-ui`;g.fillStyle='#14181b';g.fillText(letter,X,Y+d.r*.08);}
    }
    // North, on the rim.
    const a=-turned, R=px/2-8*dpr;g.font=`800 ${10*dpr}px Archivo,system-ui`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3*dpr;g.lineJoin='round';g.strokeStyle='#eef4fa';g.fillStyle='#14181b';const n=[px/2+Math.sin(a)*R,px/2-Math.cos(a)*R];g.strokeText('N',...n);g.fillText('N',...n);
  }
  // A sign stands over its trail when that is in the picture. Otherwise it waits at the edge of the screen it is past.
  function point(w,h,spots){
    const phone=w<900, tall=h>w, free=taken(), sides={left:0,right:0}, low=h*(tall?.56:.5), top=h*(tall?.24:.2);
    ways.forEach((o,i)=>{
      const el=els[i]||=signs.appendChild(Object.assign(document.createElement('span'),{innerHTML:'<b></b><i></i><em></em><small></small>'}));
      const v=o.title===free?null:see(o.s,o.x,7), key=o.title+o.level;el.hidden=!v;if(!v)return;
      if(el.key!==key){el.key=key;el.dataset.level=o.level;el.children[2].textContent=o.title;el.wide=0;}
      const far=(o.far<100?Math.round(o.far/5)*5:Math.round(o.far/10)*10)+' m';if(el.lastElementChild.textContent!==far)el.lastElementChild.textContent=far;
      const wide=el.wide||=el.offsetWidth, m=wide/2+10;let side=!v.front?(v.right?'right':'left'):v.x<m?'left':v.x>w-m?'right':'', x=v.x, y;
      if(!side){y=clamp(v.y,top,low);for(const s of spots)if(Math.abs(s[0]-x)<(s[2]+wide)/2+6&&Math.abs(s[1]-y)<32)y=s[1]-34;if(y<top-40){el.hidden=true;return;}}
      else{if(sides[side]>1||!tall&&phone&&sides[side]){el.hidden=true;return;}x=side==='left'?m:w-m;y=h*(tall?.43:.5)+sides[side]++*38;for(const s of spots)if(Math.abs(s[0]-x)<(s[2]+wide)/2+6&&Math.abs(s[1]-y)<32)y=s[1]+36;}
      spots.push([x,y,wide]);if(el.className!==side){el.className=side;el.wide=0;}el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;
    });
    for(let i=ways.length;i<els.length;i++)els[i].hidden=true;
  }
  // The waypoint's own sign: over the spot when it is in the picture, otherwise at the edge you would turn to.
  let said='';
  function lead(ride,me,w,h,now){
    const to=goal();if(to?.hill!==id||ride.p.done){flag.hidden=true;aim=null;return;}
    if(!aim||now-aimed>250||!ride.course.open){aimed=now;aim=wayTo(ride,me,to,map);if(aim.there){flag.hidden=true;aim=null;there(to);return;}}
    const far=ride.course.open?Math.hypot(aim.s-ride.p.s,aim.x-ride.p.x):aim.far, text=far<100?Math.round(far/5)*5+' m':far<1000?Math.round(far/10)*10+' m':(far/1000).toFixed(1)+' km', key=aim.name+'|'+!!aim.lift+text;
    if(key!==said){said=key;flag.children[1].textContent=aim.lift?'Lift up: '+aim.name:aim.name;flag.lastElementChild.textContent=text;}
    flag.hidden=false;const v=see(aim.s,aim.x,9), m=flag.offsetWidth/2+10, side=!v.front?(v.right?'right':'left'):v.x<m?'left':v.x>w-m?'right':'', tall=h>w;
    flag.className=side;flag.style.transform=`translate(${(side==='left'?m:side?w-m:v.x).toFixed(1)}px,${(side?h*(tall?.38:.42):clamp(v.y,h*(tall?.24:.2),h*.5)).toFixed(1)}px) translate(-50%,-100%)`;
  }
  // The map for this ride, fetched when it is a new one.
  function fetchFor(ride){
    const own=ride.run.startsWith('own2')||!mountainOf(ride.run), want=own?ride.run:mountainOf(ride.run);if(want!==id||map?.flat&&map.course!==ride.course){id=want;map=null;tiled=null;spot=null;hide();const from=ride.course;(own&&!from.open?Promise.resolve(Object.assign(runMap(from,want,name(want)),{course:from})):loadMap(want)).then(m=>{if(id===want&&m){ready(m);map=m;}}).catch(e=>{console.warn(e);setTimeout(()=>{if(id===want)id='';},15000);});}
    if(ride.course!==course){course=ride.course;ways=[];looked=0;on=-1;trail='';turned=shown=null;}
  }
  const hide=()=>{button.hidden=signs.hidden=flag.hidden=true;};
  return {
    /* Once a picture. `ride` is null when there is nothing to show, `how` is 'on', 'map' or 'off'. */
    draw(ride,how,w,h,busy=[]){
      if(!ride)return hide();
      fetchFor(ride);if(!map)return;
      const now=performance.now(), me=placeOf(ride,map,on);if(!me)return hide();on=me.n;trail=me.trail;spot=me;lead(ride,me,w,h,now);if(how==='off'){button.hidden=signs.hidden=true;return;}button.hidden=false;
      const dt=Math.min(.5,(now-last)/1000);
      // Where one trail joins the next the two lines can be some way apart on the map: slide across instead of jumping.
      if(turned===null)turned=me.way;
      if(dt>=.066){last=now;if(!ride.course.open&&shown&&Math.hypot(me.at[0]-shown[0],me.at[1]-shown[1])<150)me.at=me.at.map((v,i)=>shown[i]+(v-shown[i])*(1-Math.exp(-dt*5)));shown=me.at;turned+=turnBy(me.way-turned)*(1-Math.exp(-dt*2.5));small(ride,me);} // fifteen times a second is plenty for a map, and it turns gently while you carve
      signs.hidden=how!=='on'||!!ride.p.done;if(how!=='on')ways=[];if(signs.hidden)return;
      if(now-looked>400){looked=now;const old=new Map(ways.map(o=>[o.key,o]));ways=trailsNear(ride,w<900?2:3,[...old.keys()]).map(o=>{const q=old.get(o.key);return Object.assign(o,{ts:o.s,tx:o.x},q&&Math.hypot(q.s-o.s,q.x-o.x)<60?{s:q.s,x:q.x}:{});});}
      const go=1-Math.exp(-Math.min(.1,ride.dt||.016)*5);for(const o of ways){o.s+=(o.ts-o.s)*go;o.x+=(o.tx-o.x)*go;}
      point(w,h,busy);
    },
    // The trail you are on: {title,level}, with no level when you are off them all. Null on a run that has no trail map.
    get trail(){if(!map||!course||map.flat)return null;const l=map.lines.find(l=>l.id===trail);return l?{title:l.title,level:l.kind==='park'||l.kind==='pipe'||l.size?'park':l.level}:{title:'Off the trails',level:''};}, get ways(){return ways;},
    // For the big map: which map this is, the map itself and where you are on it.
    get now(){if(!spot){const o=ride();if(o){fetchFor(o);if(map)spot=placeOf(o,map,on);}}return map&&spot?{id,map,course,at:spot.at,way:spot.way}:null;}
  };
}
