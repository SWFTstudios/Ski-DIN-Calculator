/* Where to ride: cards of every place, and behind each card its map. On a painted mountain you tap any spot to start there. A single run is shown as a
   strip with everything built on it. What the cards say is in places.js, how the pictures line up with the ground is in relief.js. */
import {shelves,onLine,inside,peaksOf,SHELVES,SPOTS} from './places.js';
import {loadMap,along,COLOURS} from './trailmap.js';
import {relief} from './relief.js';
import {sledMark} from './waypoint.js';
import {CLOSED_INK,closedWhy} from './closed.js';
import {PAINTED} from './painted.js';
import {scoreOf,sheetHtml} from './scoresheet.js';
import {CABINS} from './cabins.js';
import {numbers,limitsOf,fits,sorted,panel} from './ranges.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`), km=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km';
const LEVEL={green:'Easy',blue:'Medium',red:'Medium',black:'Hard',double:'Experts',free:'Never groomed',park:'Park'}, SIZE={S:'Small park',M:'Medium park',L:'Large park',XL:'Expert park',pipe:'22 ft halfpipe'}, KIND={glade:'Trees',mogul:'Moguls',bowl:'Open bowl'};
const levelOf=l=>l.kind==='park'||l.kind==='pipe'?'park':l.level, ink=l=>COLOURS[levelOf(l)]||COLOURS.blue;
// What a colour stands for when you pick it out on the map. Red is Europe's blue-to-black step, double is a harder black.
const GROUPS={green:['Easy',['green']],blue:['Medium',['blue','red']],black:['Hard',['black','double','free']],park:['Parks',['park']]};
// What you can sort and narrow down: the trails on a map, then the cards.
const deg=n=>n+'°', LINES=[{key:'length',title:'Length',step:50,say:km,curve:2},{key:'fall',title:'Drop',step:10,say:m=>m+' m',curve:1.6},{key:'steep',title:'Steepness',step:1,say:deg}];
const LINE_SORTS=[['name','Name','title'],['long','Longest first','length',-1],['short','Shortest first','length'],['steep','Steepest first','steep',-1],['mellow','Mellowest first','steep'],['drop','Biggest drop first','fall',-1],['high','Highest first','top',-1]];
const CARDS=[{key:'longest',title:'Longest trail',step:100,say:km,curve:1.5},{key:'drop',title:'Drop, top to bottom',step:50,say:m=>m+' m',curve:1.3},{key:'trails',title:'Trails',step:1,say:String,curve:2}];
const CARD_SORTS=[['','Our order'],['drop','Biggest drop first','drop',-1],['long','Longest trail first','longest',-1],['trails','Most trails first','trails',-1],['parks','Most parks first','parks',-1],['name','Name','name']];
const pics=new Map(); // loaded once: {img, r} by mountain
function picture(id){
  if(!pics.has(id)){const img=new Image();img.src=`relief/${id}.webp`;const p=Promise.all([img.decode().then(()=>img),import(`./relief/${id}.js`).then(m=>relief(m.default)),loadMap(id)]).then(([img,r,map])=>({img,r,map}));p.catch(()=>pics.delete(id));pics.set(id,p);}
  return pics.get(id);
}
/* A map nobody painted, drawn flat on snow: a world somebody built, or a single run with everything on it. Same shape as a painted one, so the same code shows it. */
function flat({map,course}){
  const [bx,by,bw,bh]=map.box[''], k=1500/Math.max(bw,bh), w=Math.round(bw*k), h=Math.round(bh*k), img=document.createElement('canvas'), g=img.getContext('2d');img.width=w;img.height=h;
  const sky=g.createLinearGradient(0,0,w*.6,h);sky.addColorStop(0,'#f4f8fc');sky.addColorStop(1,'#d3e0ee');g.fillStyle=sky;g.fillRect(0,0,w,h);g.setTransform(k,0,0,k,-bx*k,-by*k);g.lineCap=g.lineJoin='round';
  for(const [at,d] of map.contours){g.lineWidth=(at%map.major?1.2:2.2)/k;g.strokeStyle=at%map.major?'#b3c5d8':'#8aa2bb';g.stroke(new Path2D(d));}
  if(map.flat){ // the groomed run, with a few firs beside it
    const run=new Path2D();map.lines[0].at.forEach((p,i)=>i?run.lineTo(...p):run.moveTo(...p));let n=7;const any=()=>(n=n*16807%2147483647)/2147483647;
    g.fillStyle='#3d5a50';for(let i=0;i<420;i++){const s=any()*course.finish, side=any()<.5?-1:1, x=course.centre(s)+side*(34+any()**1.6*bw*.5), t=5+any()*6;g.globalAlpha=.55+any()*.3;g.beginPath();g.moveTo(x,s-t*1.6);g.lineTo(x+t*.7,s+t*.5);g.lineTo(x-t*.7,s+t*.5);g.fill();}
    g.globalAlpha=1;g.strokeStyle='#bccbdc';g.lineWidth=52;g.stroke(run);g.strokeStyle='#fff';g.lineWidth=46;g.stroke(run);
  }
  const high=(x,y)=>course.open?course.ground(...course.fromMap(x,y)):-y;
  return {img,map,r:{w,h,rim:[[bx,by],[bx+bw,by],[bx+bw,by+bh],[bx,by+bh]],high,spot:(x,y)=>[(x-bx)*k,(y-by)*k,1],place:(x,y)=>[x/k+bx,y/k+by]}};
}
const flats=new WeakMap(), flatOf=now=>{let f=flats.get(now.map);if(!f)flats.set(now.map,f=flat(now));return f;};
/* `W()` is the world, `COURSE()` the runs, `ride({run,map,s,x,spot,name})` starts there and says whether it could, `party()` is split screen,
   `old(el,id)` draws the plain trail map for a mountain nobody has painted yet, `leave(hash)` goes to another page of the app.
   `events(id)` lists the contests on a mountain, [{id, title, run or trail, from}], and each gets a flag on the map that opens '#contest-<id>'.
   `about(run,name)` gets the page about a world or a park somebody built ready, with its races and who is there.
   `where()` is the map you are on and your place on it (minimap.js), `goal()` your waypoint and `aim(spot)` sets it, or takes it away with null.
   `can(page)` says whether a page of the menu is there to open, `art(card)` draws a card that has no picture, as an SVG. */
export function makePicker({W,COURSE,ride,party,old,leave,events=()=>[],can=()=>true,art=()=>'',about,where=()=>null,goal=()=>null,aim=()=>{},speed=v=>Math.round(v*3.6)+' km/h'}){
  const cardsBy={sort:'',set:{},open:false}, linesBy={sort:'name',set:{},peak:''}; // how you sorted and narrowed them, until the page is closed
  let at='', strip='', chosen=null, live=null, focus=''; // the card that is open, the run whose strip is open, the spot you picked
  const here=()=>W().currentRun(), hill=()=>COURSE().mountainOf(here())||(here().startsWith('own2')?here():''), all=()=>shelves(COURSE(),W().runs(),{party:party(),can});
  const card=c=>{const now=c.kind==='hill'?c.id===hill():!!c.run&&c.run===here(), drawn=c.pic?'':art(c);
    return `<button class="place ${c.kind}${c.pic||drawn?'':' plain'}" ${c.page?`data-go="${c.page}"`:`data-place="${esc(c.id)}"`}${now?' aria-current="true"':''}>${c.pic?`<img src="${c.pic}" alt="" ${c.shelf==='parks'?'loading="lazy"':''} decoding="async">`:drawn}<span class="words">${now?'<i>You are here</i>':''}<b>${esc(c.name)}</b>${c.place?`<small>${esc(c.place)}</small>`:''}${c.say?`<em>${esc(c.say)}</em>`:''}${c.facts.length?`<small class="facts">${c.facts.map(f=>`<span>${esc(f)}</span>`).join('')}</small>`:''}</span></button>`;};
  const hillHtml=(id,name,pic)=>`<div class="hill">${pic?`<img class="first" src="${pic}" alt="">`:''}<canvas tabindex="0" role="application" aria-label="Map of ${esc(name)}. Drag to move, arrow keys work too. All trails has the same places as a list."></canvas>
        <div class="hillKey" role="group" aria-label="Show">${Object.entries(GROUPS).map(([k,[n]])=>`<button data-only="${k}" aria-pressed="false" style="--c:${COLOURS[k]}">${n}</button>`).join('')}<button class="more" data-filter>Sort and filter</button></div>
        <div class="hillZoom"><button data-zoom="1.8" aria-label="Closer">+</button><button data-zoom=".55" aria-label="Further away">−</button></div>
        <div class="drop" aria-live="polite"></div><div class="trailList" hidden><input type="search" placeholder="Find a trail" aria-label="Find a trail" autocomplete="off"><button class="tune" aria-expanded="false">Sort and filter</button><div class="narrow" hidden></div><div class="rows"></div></div></div>`;
  /* The big map of where you are riding now: the small one, opened up. Tap a spot to make it your waypoint. */
  const bigHtml=()=>{const now=where();if(!now)return '<p data-wait>The map is still loading.</p>';
    const name=now.map.name, id=now.id, solo=now.map.flat;return `<div class="placeView bigMap${solo?' oneRun':''}"><div class="placeHead"><button data-close aria-label="Close the map">‹</button><div><h3>${esc(name)}</h3><small>Tap a spot to set your waypoint</small></div><button data-list aria-expanded="false"${solo?' hidden':''}>All trails</button></div>${hillHtml(id,name,PAINTED.includes(id)?`relief/${id}-card.webp`:'')}<p class="msg" role="alert"></p></div>`;};
  function wireBig(page,close){
    live?.();live=null;at=strip='';chosen=null;linesBy.set={};linesBy.peak='';const now=where();page.classList.add('onMap');if(!now)return false;page.querySelector('[data-close]').onclick=close;
    const say=t=>{const m=page.querySelector('.msg');if(m)m.textContent=t;};
    live=drawHill(page.querySelector('.hill'),now.id,goer(say),say,()=>{},page,now);return true;
  }
  const goer=say=>async(b,to)=>{b.disabled=true;const was=b.textContent;b.textContent='Heading up…';say('');if(!await ride(to)&&b.isConnected){b.disabled=false;b.textContent=was;say('Couldn’t load that part of the mountain. Check your signal and try again.');}};
  /* The map as a picture on its card in the pause menu: you in the middle, and your waypoint. */
  async function peek(cv){
    const now=where();if(!now)return false;const d=await (PAINTED.includes(now.id)?picture(now.id):flatOf(now));if(!cv.isConnected)return false;
    const dpr=Math.min(2,devicePixelRatio||1), w=cv.width=Math.round(cv.clientWidth*dpr), h=cv.height=Math.round(cv.clientHeight*dpr), g=cv.getContext('2d'), {r,map}=d;if(!w||!h)return false;
    const me=r.spot(...now.at), z=Math.max(w/r.w,h/r.h)*(map.flat?2.4:1.5), x=clamp(me[0]*z-w/2,0,r.w*z-w), y=clamp(me[1]*z-h*.42,0,r.h*z-h), box=p=>[p[0]*z-x,p[1]*z-y];
    g.drawImage(d.img,-x,-y,r.w*z,r.h*z);g.lineCap=g.lineJoin='round';
    const paths=map.own.map(l=>{const p=new Path2D(), n=24;for(let i=0;i<=n;i++){const q=box(r.spot(...along(l.at,i/n)));i?p.lineTo(...q):p.moveTo(...q);}return [p,ink(l)];});
    if(!map.flat)for(const pass of [0,1])for(const [p,c] of paths){g.strokeStyle=pass?c:'#ffffffd0';g.lineWidth=(pass?1.8:3.6)*dpr;g.stroke(p);}
    if(!map.flat)map.own.forEach((l,i)=>{if(!closedWhy(l.id))return;g.strokeStyle='#fff';g.lineWidth=5*dpr;g.stroke(paths[i][0]);g.strokeStyle=CLOSED_INK;g.lineWidth=3.2*dpr;g.stroke(paths[i][0]);});
    const dot=(p,s,c,o)=>{g.beginPath();g.arc(...p,s*dpr,0,7);g.fillStyle=c;g.fill();g.strokeStyle=o;g.lineWidth=2*dpr;g.stroke();};
    if(map.marks)for(const m of map.marks)dot(box(r.spot(...m.at)),3.5,m.kind==='rail'?'#e07a12':'#1f63e0','#fff');
    const to=goal(), a=box(me);if(to?.hill===now.id){const q=box(r.spot(...to.at));q[0]=clamp(q[0],14*dpr,w-14*dpr);q[1]=clamp(q[1],14*dpr,h-14*dpr);g.setLineDash([5*dpr,5*dpr]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(q[0],q[1]);g.strokeStyle='#0b0e0f';g.lineWidth=2.5*dpr;g.stroke();g.setLineDash([]);dot(q,7,getComputedStyle(cv).getPropertyValue('--acc').trim()||'#ceff29','#0b0e0f');}
    const sled=sledAt(now);if(sled){const q=box(r.spot(...sled));sledMark(g,clamp(q[0],12*dpr,w-12*dpr),clamp(q[1],12*dpr,h-12*dpr),8.5*dpr);}
    const b=box(r.spot(now.at[0]+Math.sin(now.way)*50,now.at[1]-Math.cos(now.way)*50));arrow(g,a,b,dpr*1.15);return true;
  }
  // Where your snowmobile is, if you have one on this mountain.
  const sledAt=now=>{const o=now?.course.open&&W().atlas();return o?.sled&&o.course===now.course?o.course.onMap(o.sled.s,o.sled.x):null;};
  const arrow=(g,p,q,u=1)=>{g.save();g.translate(p[0],p[1]);g.rotate(Math.atan2(q[1]-p[1],q[0]-p[0])+Math.PI/2);g.scale(u,u);g.beginPath();g.moveTo(0,-12);g.lineTo(9,9);g.lineTo(0,4);g.lineTo(-9,9);g.closePath();g.fillStyle='#e4002b';g.strokeStyle='#fff';g.lineWidth=2.5;g.lineJoin='round';g.stroke();g.fill();g.restore();};
  const more_=run=>run.startsWith('own')?'<button data-go="gallery" data-about>Races and times</button>':'';
  const head=(title,sub,more='')=>`<div class="placeHead"><button data-up aria-label="Back to all places">‹</button><div><h3>${esc(title)}</h3><small>${esc(sub)}</small></div>${more}</div>`;
  function html(){
    if(strip)return `<div class="placeView stripView">${head(W().runs()[strip]||'','Pick anything to start just above it',more_(strip))}<div class="strip" aria-busy="true"></div><p class="msg" role="alert"></p></div>`;
    if(at){
      const c=all().flatMap(s=>s.cards).find(c=>c.id===at);if(!c){at='';return html();}
      return `<div class="placeView">${head(c.name,c.place,PAINTED.includes(at)?'<button data-list aria-expanded="false">All trails</button>':more_(at))}${PAINTED.includes(at)?hillHtml(at,c.name,c.pic):'<div id="trailMap"></div>'}<p class="msg" role="alert"></p></div>`;
    }
    const list=all();
    return `<div class="places"><p class="ask">Where to?</p><div class="jump"><button data-narrow aria-expanded="${cardsBy.open}">Sort and filter</button>${list.length>1?list.map(s=>`<button data-shelf="${s.id}">${esc(s.title)}</button>`).join(''):''}</div><div class="narrow"${cardsBy.open?'':' hidden'}></div><div class="shelves">${shelvesHtml()}</div></div>`;
  }
  // The cards that fit what you asked for. A card that opens something else has no size, so it goes when you narrow down.
  function shelvesHtml(){
    const list=all().map(s=>({...s,cards:sorted(s.cards.filter(c=>fits(c,cardsBy.set)),CARD_SORTS,cardsBy.sort)})).filter(s=>s.cards.length);
    return list.map(s=>`<section id="shelf-${s.id}" class="shelf ${s.id}"><h3>${esc(s.title)}</h3><div>${s.cards.map(card).join('')}</div></section>`).join('')||'<p>No place fits all of that. Widen a range.</p>';
  }
  function open(id){live?.();live=null;if(id!==at){linesBy.set={};linesBy.peak='';}at=id;strip='';chosen=null;}
  function wire(page){
    const redraw=()=>{live?.();live=null;page.innerHTML=html();wire(page);page.scrollTop=0;};
    page.classList.toggle('onMap',!!at||!!strip);
    page.querySelectorAll('[data-shelf]').forEach(b=>b.onclick=()=>page.querySelector('#shelf-'+b.dataset.shelf).scrollIntoView({behavior:calm()?'auto':'smooth'}));
    const wireCards=()=>page.querySelectorAll('[data-place]').forEach(b=>{
      b.onclick=()=>{const c=all().flatMap(s=>s.cards).find(c=>c.id===b.dataset.place);focus=c.id;if(c.kind==='link')return leave(c.link);if(c.kind==='hill')open(c.id);else{live?.();at='';strip=c.run;}redraw();page.querySelector('[data-up]')?.focus({preventScroll:true});};
      if(PAINTED.includes(b.dataset.place))b.onpointerenter=()=>picture(b.dataset.place).catch(()=>{}); // a head start on the map
    });
    wireCards();
    const narrow=page.querySelector('.places .narrow'), open_=page.querySelector('[data-narrow]');
    if(narrow){
      const shelvesOf=()=>page.querySelector('.shelves'), count=()=>{const n=Object.keys(cardsBy.set).length;open_.textContent=n?`Sort and filter · ${n}`:'Sort and filter';page.querySelectorAll('[data-shelf]').forEach(b=>b.disabled=!page.querySelector('#shelf-'+b.dataset.shelf));};
      const cards=all().flatMap(s=>s.cards);panel(narrow,{fields:CARDS,limits:limitsOf(cards,CARDS),sorts:CARD_SORTS,state:cardsBy,changed(){shelvesOf().innerHTML=shelvesHtml();wireCards();count();}});count();
      open_.onclick=()=>{cardsBy.open=narrow.hidden;narrow.hidden=!cardsBy.open;open_.setAttribute('aria-expanded',cardsBy.open);};
    }
    const more=page.querySelector('[data-about]');if(more)more.onclick=()=>about(strip||at,W().runs()[strip||at]||''); // then the menu opens the page itself
    const back=page.querySelector('[data-up]');if(back)back.onclick=()=>{stepBack();redraw();[...page.querySelectorAll('[data-place]')].find(b=>b.dataset.place===focus)?.focus();};
    const say=t=>{const m=page.querySelector('.msg');if(m)m.textContent=t;};
    const go=goer(say);
    if(strip)live=drawStrip(page.querySelector('.strip'),strip,go,say);
    else if(at){if(PAINTED.includes(at))live=drawHill(page.querySelector('.hill'),at,go,say,redraw,page);else old(page.querySelector('#trailMap'),at);}
  }
  // One step back: from a strip to its mountain, from a mountain to the cards. False when there was nowhere to go.
  function stepBack(){live?.();live=null;if(strip){strip='';return true;}if(at){at='';chosen=null;return true;}return false;}

  /* ---------- one run, top to bottom ---------- */
  function drawStrip(el,run,go,say){
    let on=true;const w=W();
    w.fetchRun(run).then(()=>{
      if(!on||!el.isConnected)return;const c=w.lookAt(run), lanes=COURSE().wayOf(run).lanes||[], row=54, city=c.spots.length>0, /* in the city you pick a spot, and roll in as you would have from above */ list=(city?c.spots.map(o=>({...o,kind:'spot'})):[...c.features,...(SPOTS[run]||[]).map(([name,s])=>({name,s,x:0,kind:'spot'}))]).sort((a,b)=>a.s-b.s), long=c.finish, tall=Math.max(360,(list.length+2)*row);
      // Where each thing sits on the page: as far down as on the hill, but never on top of the one before.
      let last=0;const y=list.map(f=>last=Math.max(last+row,40+(tall-80)*f.s/long)), foot=Math.max(tall,last+row+30), sway=v=>50+17*Math.sin(v/170)+7*Math.sin(v/67), side=f=>clamp(f.x/Math.max(8,c.half(f.s)),-1,1);
      const half=9, pts=k=>Array.from({length:Math.ceil(foot/16)+1},(_,i)=>`${(sway(i*16)+k).toFixed(1)},${i*16}`), kinds=new Set(['jump','rail','pipe']);
      el.innerHTML=`<div class="stripRun" style="height:${foot}px"><svg viewBox="0 0 100 ${foot}" preserveAspectRatio="none" aria-hidden="true"><polygon points="${[...pts(-half),...pts(half).reverse()].join(' ')}"/><polyline points="${pts(0).join(' ')}"/></svg>
        <button class="stop top" data-s="4" style="top:0;--x:${sway(0)}%"><b>Top</b><small>${km(long)} to ride</small></button>
        ${list.map((f,i)=>`<button class="stop${sway(y[i])-side(f)*half*.7>58?' left':''}" data-n="${i}" data-kind="${kinds.has(f.kind)?f.kind:'other'}" style="top:${y[i].toFixed(0)}px;--x:${(sway(y[i])-side(f)*half*.7).toFixed(1)}%"><b>${esc(f.name||'Feature')}</b><small>${f.sub?esc(f.sub):km(f.s)+' down'}</small></button>`).join('')}</div>${lanes.length?`<div class="lanes"><small>Lines from the top</small>${lanes.map(([n,x])=>`<button data-lane="${x}">${esc(n)}</button>`).join('')}</div>`:''}`;
      el.removeAttribute('aria-busy');
      // How it rides, for a park. Counted once the strip is on the screen, because it takes a moment.
      if(!run.startsWith('own2'))setTimeout(()=>{if(!on||!el.isConnected)return;const s=scoreOf(COURSE().makeCourse(COURSE().wayOf(run)),run);if(s)el.insertAdjacentHTML('beforebegin',sheetHtml(s,speed,false));},60);
      el.querySelectorAll('.stop').forEach(b=>b.onclick=()=>{const f=list[+b.dataset.n];go(b.querySelector('small'),city&&f?{run,spot:f.name}:f?{run,s:Math.max(4,f.s-(f.kind==='spot'?0:f.kind==='rail'?26:f.kind==='pipe'?12:42)),x:f.x,name:f.name}:{run,top:true});});
      el.querySelectorAll('[data-lane]').forEach(b=>b.onclick=()=>go(b,{run,top:true,lane:+b.dataset.lane}));
    }).catch(e=>{console.warn(e);el.removeAttribute('aria-busy');if(on)say('This run needs a signal the first time.');});
    return ()=>{on=false;};
  }

  /* ---------- a painted mountain ---------- */
  function drawHill(el,id,go,say,redraw,page,big=null){
    const now=where(), mine=now?.id===id; // a waypoint only makes sense where you are riding
    const cv=el.querySelector('canvas'), g=cv.getContext('2d'), drop=el.querySelector('.drop'), roam=!party()&&(now?.course.open&&mine?here():COURSE().roamOf(id));
    const sled=()=>mine?sledAt(now):null;
    const corners=[drop,el.querySelector('.hillKey'),el.querySelector('.hillZoom')]; // names keep clear of these
    let on=true, d=null, lines=[], view={x:0,y:0,z:1}, least=1, w=0, h=0, dpr=1, only='', raf=0, glide=null, you=null, t0=performance.now();
    drop.innerHTML='<p><small>Loading the map…</small></p>';
    (big&&!PAINTED.includes(id)?Promise.resolve(flatOf(now)):picture(id)).then(p=>{
      if(!on||!el.isConnected)return;d=p;const {r,map}=p, spot=q=>r.spot(q[0],q[1]);
      // Trails round the back are drawn faintly: the mountain stands in front of them.
      const hidden=q=>{const s=spot(q), b=r.place(s[0],s[1]);return b&&Math.hypot(b[0]-q[0],b[1]-q[1])>150;};
      lines=map.own.filter(l=>COURSE().RUNS[l.id]||roam||map.flat).map(l=>{
        const at=points(l), pic=at.map(spot), path=new Path2D();pic.forEach((q,i)=>i?path.lineTo(q[0],q[1]):path.moveTo(q[0],q[1]));
        const back=[0.15,.5,.85].filter(k=>hidden(along(l.at,k))).length>1;return {l,points:at,pic,path,back,level:levelOf(l),size:numbers(l),mid:spot(along(l.at,.5)),top:spot(l.at[0])};
      });
      const lift=new Path2D();d.lifts=map.lifts.map(([name,,a,b,x,y])=>{const p=spot([a,b]), q=spot([x,y]);lift.moveTo(p[0],p[1]);lift.lineTo(q[0],q[1]);const up=r.high(a,b)>r.high(x,y);return {name,top:up?p:q};});d.lift=lift;
      d.peaks=peaksOf(lines.map(q=>q.l)).map(p=>{const q=lines.find(q=>q.l===p.line);return {...p,q,pic:q.top};});
      const limits=limitsOf(lines.map(q=>q.size),LINES);panel(tune,{fields:LINES,limits,sorts:LINE_SORTS,state:linesBy,changed(){fill();draw();}});
      if(d.peaks.length){tune.insertAdjacentHTML('afterbegin',`<label class="sortBy"><span>Peak or area</span><select data-peak><option value="">All of them</option>${d.peaks.map(p=>`<option>${esc(p.name)}</option>`).join('')}</select></label>`);tune.querySelector('[data-peak]').onchange=e=>toPeak(d.peaks.find(p=>p.name===e.target.value));}
      fill();
      d.camps=roam?(CABINS[roam]||[]).map(([name,x,y])=>({name,at:[x,y],pic:spot([x,y])})):[];
      d.flags=events(id).flatMap(e=>{const q=lines.find(q=>e.run&&q.l.id===e.run||e.trail&&q.l.title===e.trail);return q?[{e,at:spot(along(q.l.at,clamp((e.from||0)/q.l.length,0,1)))}]:[];});
      // What is under the picture's lower edge: its own last colour.
      const dab=document.createElement('canvas').getContext('2d');dab.drawImage(d.img,0,d.r.h-40,d.r.w,40,0,0,1,1);d.foot=`rgb(${[...dab.getImageData(0,0,1,1).data].slice(0,3)})`;
      const me=!mine&&hill()===id&&W().roam();if(mine)you={at:spot(now.at),to:spot([now.at[0]+Math.sin(now.way)*60,now.at[1]-Math.cos(now.way)*60])};
      else if(me)you={at:spot(me.at),to:spot([me.at[0]-Math.sin(me.way)*60,me.at[1]-Math.cos(me.way)*60])};
      else if(hill()===id){const l=lines.find(q=>q.l.id===here()), s=W().stats()?.s||0;if(l){const k=clamp(s/l.l.length,0,.98);you={at:spot(along(l.l.at,k)),to:spot(along(l.l.at,Math.min(1,k+.02)))};}}
      size();look(chosen?chosen.pic:you?you.at:[r.w/2,r.h/2],chosen||you?Math.max(least*1.35,least):least);el.classList.add('ready');tell();draw();
    }).catch(e=>{console.warn(e);if(on)say('The map needs a signal the first time.');});
    function size(){w=cv.clientWidth;h=cv.clientHeight;dpr=Math.min(2,devicePixelRatio||1);cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);if(d){least=Math.max(w/d.r.w,h/d.r.h);view.z=clamp(view.z,least,least*7);hold();}}
    const spotOf=q=>d.r.spot(q[0],q[1]);
    const hold=()=>{const a=w/2/view.z, b=h/2/view.z;view.x=clamp(view.x,a,d.r.w-a);view.y=clamp(view.y,b,d.r.h-b+(drop.offsetHeight+8)/view.z);}; // far enough down to see the bottom above the card
    const look=(p,z)=>{view={x:p[0],y:p[1],z:clamp(z,least,least*7)};hold();};
    const fly=(p,z)=>{if(calm()){look(p,z);return draw();}const a={...view}, was=view;look(p,z);const b=view;view=was;glide={a,b,t:performance.now()};draw();};
    const toPic=(x,y)=>[view.x+(x-w/2)/view.z,view.y+(y-h/2)/view.z], toBox=p=>[(p[0]-view.x)*view.z+w/2,(p[1]-view.y)*view.z+h/2];
    const shows=q=>(!only||GROUPS[only][1].includes(q.level))&&(!linesBy.peak||q.l.side===linesBy.peak)&&fits(q.size,linesBy.set);
    function draw(){if(!raf&&on)raf=requestAnimationFrame(paint);}
    function paint(now){
      raf=0;if(!on||!d||!cv.isConnected)return;
      if(glide){const k=clamp((now-glide.t)/420,0,1), e=1-(1-k)**3, {a,b}=glide;view={x:a.x+(b.x-a.x)*e,y:a.y+(b.y-a.y)*e,z:a.z*(b.z/a.z)**e};hold();if(k===1)glide=null;}
      const z=view.z, near=z/least, px=n=>n/z;
      g.setTransform(dpr,0,0,dpr,0,0);g.fillStyle=d.foot;g.fillRect(0,0,w,h);g.setTransform(dpr*z,0,0,dpr*z,dpr*(w/2-view.x*z),dpr*(h/2-view.y*z));g.imageSmoothingQuality='high';g.drawImage(d.img,0,0,d.r.w,d.r.h);
      g.lineCap=g.lineJoin='round';g.globalAlpha=.75;g.setLineDash([px(6),px(4)]);g.lineWidth=px(1.5);g.strokeStyle='#26323f';g.stroke(d.lift);g.setLineDash([]);
      const wide=clamp(1.5+near*.75,2,5), mine=chosen?.line;
      for(const pass of [0,1])for(const q of lines){if(q===mine)continue;const yes=shows(q);g.globalAlpha=(yes?q.back?.4:.95:.13)*(mine?.75:1);g.lineWidth=px(pass?wide:wide+2.2);g.strokeStyle=pass?ink(q.l):'#fff';if(!pass&&!yes)continue;g.stroke(q.path);}
      // Closed trails are wide and red with white bars across, whatever else you filter by.
      for(const q of lines){if(!closedWhy(q.l.id))continue;g.globalAlpha=q.back?.6:1;g.setLineDash([]);g.strokeStyle='#fff';g.lineWidth=px(wide+5.5);g.stroke(q.path);g.strokeStyle=CLOSED_INK;g.lineWidth=px(wide+2.5);g.stroke(q.path);g.lineCap='butt';g.strokeStyle='#fff';g.setLineDash([px(2.5),px(8)]);g.stroke(q.path);g.setLineDash([]);g.lineCap='round';}
      g.globalAlpha=1;
      if(mine){g.strokeStyle='#0b0e0f';g.lineWidth=px(12);g.stroke(mine.path);g.strokeStyle='#fff';g.lineWidth=px(9);g.stroke(mine.path);g.strokeStyle=closedWhy(mine.l.id)?CLOSED_INK:ink(mine.l);g.lineWidth=px(5.5);g.stroke(mine.path);
        // A little snow running down the trail shows which way it goes.
        g.strokeStyle='#fff';g.lineWidth=px(2.4);g.setLineDash([px(3),px(17)]);g.lineDashOffset=calm()?0:-px((now-t0)/28%20);g.stroke(mine.path);g.setLineDash([]);}
      g.setTransform(dpr,0,0,dpr,0,0);const taken=corners.map(e=>[e.offsetLeft-4,e.offsetTop-4,e.offsetLeft+e.offsetWidth+4,e.offsetTop+e.offsetHeight+4]);
      d.sled=sled();if(d.sled){const p=toBox(spotOf(d.sled));taken.push([p[0]-15,p[1]-15,p[0]+15,p[1]+15]);}
      const clear=(x,y,a,b)=>!taken.some(t=>x-a<t[2]&&x+a>t[0]&&y-b<t[3]&&y+b>t[1]);
      const dot=(p,r,fill,ring='#fff',wide=2)=>{g.beginPath();g.arc(p[0],p[1],r,0,7);g.fillStyle=fill;g.fill();g.lineWidth=wide;g.strokeStyle=ring;g.stroke();};
      if(near>1.7)for(const l of d.lifts){const p=toBox(l.top);if(p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;g.fillStyle='#26323f';g.strokeStyle='#fff';g.lineWidth=1.5;g.beginPath();g.rect(p[0]-5,p[1]-5,10,10);g.fill();g.stroke();}
      // The peaks, always in sight. One you can't reach on this picture is on the far side, and still leads there.
      d.peakAt=[];g.textAlign='center';g.textBaseline='middle';for(const k of d.peaks){const p=toBox(k.pic), off=p[0]<0||p[0]>w;if(p[1]<0||p[1]>h)continue; // one off to the side has its sign at the edge
        const text=k.name, on_=linesBy.peak===k.name;g.font='italic 800 17px "Barlow Condensed",system-ui';const a=(g.measureText(text.toUpperCase()).width+34)/2;let y=p[1]-22;const x=clamp(p[0],a+4,w-a-4);while(!clear(x,y,a+2,16)&&y>p[1]-140)y-=6;if(!clear(x,y,a+2,16)||y<14)continue;
        if(!off){g.strokeStyle='#0b0e0f';g.lineWidth=2;g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],y+14);g.stroke();}g.beginPath();g.roundRect(x-a,y-14,a*2,28,6);g.fillStyle=on_?'#c8ff2e':'#0b0e0f';g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke();
        g.fillStyle=on_?'#0b0e0f':'#c8ff2e';g.beginPath();g.moveTo(x-a+8,y+6);g.lineTo(x-a+15,y-7);g.lineTo(x-a+22,y+6);g.closePath();g.fill();g.fillStyle=on_?'#0b0e0f':'#fff';g.fillText(text.toUpperCase(),x+12,y+1);taken.push([x-a,y-14,x+a,y+14]);d.peakAt.push([x-a,y-16,x+a,y+16,k]);}
      // The neighbourhoods of cabins in the woods, each with a little house.
      d.campAt=[];for(const k of d.camps){const p=toBox(k.pic);if(p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;g.font='600 13px Archivo,system-ui';const a=(g.measureText(k.name).width+34)/2, x=clamp(p[0],a+4,w-a-4), full=clear(x,p[1]-17,a+2,13), b=full?a:14, q=full?x:p[0];if(!full&&!clear(q,p[1]-17,8,8))continue;
        g.beginPath();g.roundRect(q-b,p[1]-29,b*2,24,6);g.fillStyle='#7a3b22';g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke();g.beginPath();g.arc(p[0],p[1],3.5,0,7);g.fill();g.stroke();const u=q-b+14, v=p[1]-17;g.fillStyle='#fff';g.beginPath();g.moveTo(u-8,v);g.lineTo(u,v-7);g.lineTo(u+8,v);g.lineTo(u+5.5,v);g.lineTo(u+5.5,v+7);g.lineTo(u-5.5,v+7);g.lineTo(u-5.5,v);g.closePath();g.fill();
        if(full)g.fillText(k.name,q+11,p[1]-16.5);taken.push([q-b,p[1]-29,q+b,p[1]+4]);d.campAt.push([q-b-3,p[1]-33,q+b+3,p[1]+6,k]);}
      // The top of each trail is a dot, once there is room for them.
      if(near>1.35||only||linesBy.peak||Object.keys(linesBy.set).length)for(const q of lines)if(shows(q)&&q!==mine&&!q.back){const p=toBox(q.top);if(p[0]>-9&&p[0]<w+9&&p[1]>-9&&p[1]<h+9)dot(p,3.6,ink(q.l),'#fff',1.6);}
      // Names: what you picked, then parks, then the long trails, as many as fit.
      g.textAlign='center';g.textBaseline='middle';const score=q=>(q===mine?1e6:0)+(closedWhy(q.l.id)?5e5:0)+(q.level==='park'?3000:0)+q.l.length-(q.back?4000:0);let names=0;
      if(!d.map.flat)for(const q of [...lines].sort((a,b)=>score(b)-score(a))){
        if(!shows(q)||names>(near<1.3?(w<500?9:16):40))continue;if(q.back&&near<2&&q!==mine)continue;const p=toBox(q.mid);if(p[0]<0||p[0]>w||p[1]<12||p[1]>h)continue;
        const shut=closedWhy(q.l.id), text=(shut?'✕ ':'')+(q.l.no?q.l.no+' ':'')+q.l.title, big=q===mine;g.font=`${big?700:600} ${big?15:13}px Archivo,system-ui`;const a=g.measureText(text).width/2+8, b=big?13:11;p[0]=clamp(p[0],a+4,w-a-4);if(!clear(p[0],p[1],a+3,b+3))continue;
        taken.push([p[0]-a,p[1]-b,p[0]+a,p[1]+b]);names++;g.beginPath();g.roundRect(p[0]-a,p[1]-b,a*2,b*2,b);g.fillStyle=shut?CLOSED_INK:ink(q.l);g.fill();g.lineWidth=1.5;g.strokeStyle='#fff';g.stroke();g.fillStyle='#fff';g.fillText(text,p[0],p[1]+.5);
      }
      if(d.map.marks)for(const m of d.map.marks){const p=toBox(spotOf(m.at));if(p[0]<0||p[0]>w||p[1]<0||p[1]>h)continue;dot(p,6,m.kind==='rail'?'#e07a12':'#1f63e0');g.font='600 13px Archivo,system-ui';const a=g.measureText(m.name).width/2+7;let x=p[0]+a+10;if(x+a>w)x=p[0]-a-10;if(!clear(x,p[1],a,10))continue;taken.push([x-a,p[1]-10,x+a,p[1]+10]);g.beginPath();g.roundRect(x-a,p[1]-11,a*2,22,6);g.fillStyle='#fffffff0';g.fill();g.fillStyle='#0b0e0f';g.fillText(m.name,x,p[1]+.5);}
      for(const f of d.flags){const p=toBox(f.at);g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[0],p[1]-24);g.lineTo(p[0]+17,p[1]-18);g.lineTo(p[0],p[1]-12);g.lineWidth=5;g.strokeStyle='#0b0e0f';g.stroke();g.fillStyle=g.strokeStyle='#c8ff2e';g.lineWidth=2;g.fill();g.stroke();}
      const to=now&&goal();if(to?.hill===id){const p=toBox(spotOf(to.at));if(you){const a=toBox(you.at);g.setLineDash([7,7]);g.lineWidth=3;g.strokeStyle='#0b0e0f';g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(p[0],p[1]);g.stroke();g.setLineDash([]);}
        const c=getComputedStyle(el).getPropertyValue('--acc').trim()||'#ceff29';g.beginPath();g.moveTo(p[0],p[1]);g.bezierCurveTo(p[0]-5,p[1]-10,p[0]-13,p[1]-14,p[0]-13,p[1]-24);g.arc(p[0],p[1]-24,13,Math.PI,0);g.bezierCurveTo(p[0]+13,p[1]-14,p[0]+5,p[1]-10,p[0],p[1]);g.fillStyle=c;g.fill();g.lineWidth=2.5;g.strokeStyle='#0b0e0f';g.stroke();dot([p[0],p[1]-24],4.5,'#0b0e0f','#0b0e0f',0);}
      if(d.sled){const p=toBox(spotOf(d.sled));sledMark(g,p[0],p[1],12);}
      if(you)arrow(g,toBox(you.at),toBox(you.to));
      if(chosen){const p=toBox(chosen.pic), beat=calm()?.4:((now-t0)/1400)%1;g.globalAlpha=1-beat;g.beginPath();g.arc(p[0],p[1],10+22*beat,0,7);g.lineWidth=3;g.strokeStyle='#fff';g.stroke();g.globalAlpha=1;dot(p,9,getComputedStyle(el).getPropertyValue('--acct').trim()||'#c8ff2e','#0b0e0f',3);dot(p,2.6,'#0b0e0f','#0b0e0f',0);}
      if(glide||chosen&&!calm()&&!document.hidden)draw();
    }
    // Where you are riding now, a spot you picked can be your waypoint, and dropping in there comes second.
    function tell(){
      tellSpot();if(!mine)return;const c=chosen, to=goal(), has=to?.hill===id;
      if(!c&&!party()){
        const far=has&&Math.hypot(to.at[0]-now.at[0],to.at[1]-now.at[1]);
        drop.innerHTML=has?`<p><strong>${esc(to.name)}</strong><small>Your waypoint, ${km(far)} away. Tap another spot to move it.</small></p><div><button class="main" data-shut>Keep riding</button><button data-off>Remove</button></div>`
          :'<p><strong>Tap where you want to go</strong><small>A sign shows you the way while you ride. The red arrow is you.</small></p>';
        const off=drop.querySelector('[data-off]');if(off)off.onclick=()=>{aim(null);tell();draw();cv.focus({preventScroll:true});};return;
      }
      if(!c||c.event||party())return;
      const l=c.peak?c.peak.line:c.line?.l, spot={hill:id,at:c.peak?l.at[0]:c.at,name:c.mark||c.peak?.name||l?.title||c.lift||(c.sled?'Your snowmobile':'Your spot'),line:l?.id||'',k:c.peak?0:c.k||0}, row=drop.querySelector('div');
      drop.querySelector('.main')?.classList.remove('main');row.insertAdjacentHTML('afterbegin','<button class="main" data-aim>Set waypoint</button>');
      row.firstElementChild.onclick=()=>{aim(spot);chosen=null;tell();draw();drop.querySelector('.main')?.focus({preventScroll:true});};
    }
    // The card at the foot of the map: what you picked, and the button that takes you there.
    function tellSpot(){
      const c=chosen, l=c?.line?.l;
      if(c?.event){drop.innerHTML=`<p><strong>${esc(c.event.title)}</strong><small>Contest</small></p><div><button class="main" data-go>Enter</button></div>`;drop.querySelector('[data-go]').onclick=()=>leave('#contest-'+c.event.id);return;}
      if(!c){drop.innerHTML=`<p><strong>Tap anywhere on the ${roam?'mountain':'trails'}</strong><small>You start right there.${you?' The red arrow is you.':''}</small></p><button data-any>${roam?'Start at the top':'Pick one for me'}</button>`;
        drop.querySelector('[data-any]').onclick=e=>{if(roam)go(e.currentTarget,{run:roam,top:true});else{const list=lines.filter(q=>!q.back&&shows(q)), q=list[Math.random()*list.length|0];if(q)pick(q,0,true);}};return;}
      if(c?.peak){const k=c.peak, q=k.q;drop.innerHTML=`<p><strong>${esc(k.name)}</strong><small>${k.top.toLocaleString('en')} m up · ${k.count} ${k.count===1?'trail':'trails'}</small></p><div><button class="main" data-go>Start at the top</button><button data-see>Its trails</button></div>`;
        drop.querySelector('[data-go]').onclick=e=>go(e.currentTarget,roam?{run:roam,map:k.line.at[0],name:k.name}:{run:k.line.id,s:0,top:true,name:k.name});drop.querySelector('[data-see]').onclick=()=>showList();return;}
      if(d.map.flat){const s=Math.max(4,c.at[1]-(c.mark?c.kind==='rail'?26:42:0));drop.innerHTML=`<p><strong>${esc(c.mark||'Your own spot')}</strong><small>${km(c.at[1])} down the run</small></p><div><button data-go>Drop in here</button></div>`;drop.querySelector('[data-go]').onclick=e=>go(e.currentTarget,c.spot?{run:id,spot:c.mark}:{run:id,s,x:c.x||0,name:c.mark||'Your spot'});return;}
      const park=l&&levelOf(l)==='park', run=l&&COURSE().RUNS[l.id], left=run?Math.max(0,run.finish-c.k*l.length):0;
      const shut=l&&closedWhy(l.id), facts=shut?['Closed: '+shut,'ski patrol is watching it']:l?[park?SIZE[l.size]||'Park':[LEVEL[l.level],KIND[l.kind]].filter(Boolean).join(', '),c.k<.03?'from the top':Math.round(c.k*100)+'% of the way down',run?km(left)+' to the bottom':km(l.length)]:c.lift?['The top of the lift']:c.sled?['Where you left it']:c.camp?['Cabins in the woods','ski in, ski out']:['Off the trails, wherever you like'];
      drop.innerHTML=`<p><strong>${l?`<i style="--c:${shut?CLOSED_INK:ink(l)}"></i>`:''}${esc(l?(l.no?l.no+' · ':'')+l.title:c.lift||c.camp||(c.sled?'Your snowmobile':'Your own spot'))}</strong><small>${facts.map(esc).join(' · ')}</small></p>
        <div><button class="main" data-go>Drop in here</button>${l&&run&&roam&&!park?'<button data-trail>Just this trail</button>':''}${park&&run?'<button data-strip>Its jumps and rails</button>':''}</div>`;
      const trail={run:l?.id,s:l&&c.k*l.length,top:l&&c.k<.03,name:l?.title}, wild={run:roam,map:c.at,spot:c.lift,name:l?.title||c.lift||c.camp||'Your spot'};
      // Jumps and rails in a park only stand on the trail itself, so a park is ridden as a trail. Anywhere else you are free to leave it.
      drop.querySelector('[data-go]').onclick=e=>go(e.currentTarget,l&&run&&(park||!roam)?trail:wild);
      const t=drop.querySelector('[data-trail]');if(t)t.onclick=()=>go(t,trail);const s=drop.querySelector('[data-strip]');if(s)s.onclick=()=>{strip=l.id;redraw();page.querySelector('[data-up]').focus({preventScroll:true});};
    }
    function pick(line,k,centre){const at=along(line.l.at,k), s=d.r.spot(...at);chosen={line,k,at,pic:s};tell();if(centre)fly([s[0],s[1]+50/view.z],Math.max(view.z,least*1.9));else draw();}
    function tap(x,y,reach){
      if(d.map.flat){ // on a single run: what is built there, or that far down it
        const q=d.r.place(...toPic(x,y)), {course}=now, near=d.map.marks.map(m=>{const b=toBox(spotOf(m.at));return [Math.hypot(b[0]-x,b[1]-y),m];}).sort((a,b)=>a[0]-b[0])[0];
        const m=near?.[0]<reach+8?near[1]:null, s=m?m.s:clamp(q[1],4,course.finish-5), a=m?m.at:[course.centre(s),s];chosen={mark:m?.name,kind:m?.kind,spot:m?.kind==='spot',x:m?m.at[0]-course.centre(s):0,at:a,pic:spotOf(a)};tell();return draw();
      }
      const p=toPic(x,y), lift=view.z/least>1.7&&d.lifts.map(l=>[Math.hypot(l.top[0]-p[0],l.top[1]-p[1])*view.z,l]).sort((a,b)=>a[0]-b[0])[0];
      if(roam&&lift&&lift[0]<14){const q=d.map.lifts.find(l=>l[0]===lift[1].name), up=d.r.high(q[2],q[3])>d.r.high(q[4],q[5]);chosen={lift:lift[1].name,at:up?[q[2],q[3]]:[q[4],q[5]],pic:lift[1].top};tell();return draw();}
      const peak=d.peakAt?.find(b=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3])?.[4];if(peak)return toPeak(linesBy.peak===peak.name?null:peak);
      const sb=d.sled&&toBox(spotOf(d.sled));if(sb&&Math.hypot(sb[0]-x,sb[1]-y)<reach){chosen={sled:true,at:d.sled,pic:spotOf(d.sled)};tell();return draw();}
      const camp=d.campAt?.find(b=>x>=b[0]&&x<=b[2]&&y>=b[1]&&y<=b[3])?.[4];if(camp){chosen={camp:camp.name,at:camp.at,pic:camp.pic};tell();return draw();}
      const flag=d.flags.find(f=>{const b=toBox(f.at);return Math.hypot(b[0]+6-x,b[1]-14-y)<reach;});if(flag){chosen={event:flag.e,pic:flag.at};tell();return draw();}
      let best=null;for(const q of lines){if(!shows(q))continue;const o=onLine(q.pic,p), far=o.far*view.z+(q.back?reach*.5:0);if(far<reach&&(!best||far<best.far))best={far,q,at:o.at};}
      if(best){ // back from the picture to the trail
        const {q}=best, o=onLine(q.pic,p), n=q.pic.length;let i=1, gone=0;const legs=q.pic.slice(1).map((b,j)=>Math.hypot(b[0]-q.pic[j][0],b[1]-q.pic[j][1])), whole=legs.reduce((a,b)=>a+b,0), to=o.k*whole;while(i<n-1&&gone+legs[i-1]<to)gone+=legs[i++-1];
        const f=(i-1+(legs[i-1]?(to-gone)/legs[i-1]:0)), spots=q.points, a=spots[Math.floor(f)], b=spots[Math.min(n-1,Math.floor(f)+1)], u=f%1, k=onLine(q.l.at,[0,1].map(j=>a[j]+(b[j]-a[j])*u)).k;return pick(q,k<.04?0:Math.min(.93,k));
      }
      const place=d.r.place(...p);if(roam&&place&&inside(d.r.rim,place)){chosen={at:place,pic:p};tell();draw();}
      else{chosen=null;tell();drop.querySelector('small').textContent=roam?'Nobody has measured the ground there. Tap closer to the trails.':'You start on a trail here, so tap one of the lines.';draw();}
    }
    // Look at one peak and its trails only, or at all of them again.
    function toPeak(peak){linesBy.peak=peak?.name||'';chosen=peak?{peak,pic:peak.pic}:null;fill();tell();if(peak)fly([peak.pic[0],peak.pic[1]+h*.22/view.z],Math.max(view.z,least*1.5));else draw();}
    // The same points along a trail as its line in the picture has.
    const points=l=>{const at=[];for(let i=1;i<l.at.length;i++){const [a,b]=[l.at[i-1],l.at[i]], k=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/60));for(let t=0;t<k;t++)at.push([a[0]+(b[0]-a[0])*t/k,a[1]+(b[1]-a[1])*t/k]);}at.push(l.at.at(-1));return at;};
    const held=new Map();let moved=0, gap=0;
    const spread=()=>{const [a,b]=[...held.values()];return Math.hypot(a.x-b.x,a.y-b.y);}, box=e=>{const b=cv.getBoundingClientRect();return [e.clientX-b.left,e.clientY-b.top];};
    const zoomAt=(x,y,k)=>{const p=toPic(x,y);view.z=clamp(view.z*k,least,least*7);view.x=p[0]-(x-w/2)/view.z;view.y=p[1]-(y-h/2)/view.z;hold();draw();};
    cv.onpointerdown=e=>{if(!d||e.button)return;e.stopPropagation();glide=null;cv.setPointerCapture(e.pointerId);held.set(e.pointerId,{x:e.clientX,y:e.clientY});if(held.size===1)moved=0;else{moved=99;gap=spread();}};
    cv.onpointermove=e=>{const was=held.get(e.pointerId);if(!was)return;e.stopPropagation();const dx=e.clientX-was.x, dy=e.clientY-was.y;was.x=e.clientX;was.y=e.clientY;moved+=Math.hypot(dx,dy);
      if(held.size===2){const n=spread(), [a,b]=[...held.values()], r=cv.getBoundingClientRect();view.x-=dx/2/view.z;view.y-=dy/2/view.z;zoomAt((a.x+b.x)/2-r.left,(a.y+b.y)/2-r.top,n/(gap||n));gap=n;}
      else if(moved>7){view.x-=dx/view.z;view.y-=dy/view.z;hold();draw();}};
    cv.onpointerup=e=>{if(!held.delete(e.pointerId))return;e.stopPropagation();if(!held.size&&moved<=7&&d)tap(...box(e),e.pointerType==='mouse'?14:24);};cv.onpointercancel=e=>held.delete(e.pointerId);
    cv.addEventListener('wheel',e=>{if(!d)return;e.preventDefault();e.stopPropagation();zoomAt(...box(e),Math.exp(-e.deltaY*(e.ctrlKey?.01:.0018)));},{passive:false});
    cv.onkeydown=e=>{if(!d)return;const m={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key], k={'+':1.5,'=':1.5,'-':1/1.5}[e.key];if(e.key==='Enter'||e.key===' ')tap(w/2,h/2,30);else if(m){view.x+=m[0]*60/view.z;view.y+=m[1]*60/view.z;hold();draw();}else if(k)zoomAt(w/2,h/2,k);else return;e.preventDefault();e.stopPropagation();};
    el.querySelectorAll('[data-zoom]').forEach(b=>b.onclick=()=>d&&fly(chosen?.pic||[view.x,view.y],view.z*+b.dataset.zoom));
    el.querySelectorAll('[data-only]').forEach(b=>b.onclick=()=>{only=only===b.dataset.only?'':b.dataset.only;el.querySelectorAll('[data-only]').forEach(o=>o.setAttribute('aria-pressed',o.dataset.only===only));fill();draw();});
    // The same trails as a list.
    const list=el.querySelector('.trailList'), find=list.firstElementChild, rows=list.querySelector('.rows'), tune=list.querySelector('.narrow'), tuner=list.querySelector('.tune'), more=page.querySelector('[data-list]');
    const fill=()=>{const q=find.value.trim().toLowerCase();const n=Object.keys(linesBy.set).length+(linesBy.peak?1:0), fit=lines.filter(shows).length, pick_=tune.querySelector('[data-peak]');if(pick_)pick_.value=linesBy.peak;
      tuner.textContent=n||only?`Sort and filter · ${fit} of ${lines.length} trails`:'Sort and filter';el.querySelector('[data-filter]').textContent=n?`${fit} of ${lines.length}`:'Sort and filter';el.querySelector('[data-filter]').setAttribute('aria-pressed',!!n);
      rows.innerHTML=sorted(lines.filter(o=>shows(o)&&(o.l.no+' '+o.l.title).toLowerCase().includes(q)),LINE_SORTS,linesBy.sort,o=>({...o.size,title:o.l.title})).map(o=>`<button data-line="${lines.indexOf(o)}"><i style="--c:${ink(o.l)}"></i><b>${esc((o.l.no?o.l.no+' · ':'')+o.l.title)}</b><small>${closedWhy(o.l.id)?`<em class="shut">Closed: ${esc(closedWhy(o.l.id))}</em> · `:''}${esc(o.level==='park'?SIZE[o.l.size]||'Park':LEVEL[o.l.level])} · ${km(o.l.length)} · ${o.size.steep}°</small></button>`).join('')||'<p>No trail fits that.</p>';};
    const showList=()=>{if(list.hidden)more.onclick();}, showTune=yes=>{tune.hidden=!yes;tuner.setAttribute('aria-expanded',yes);};
    tuner.onclick=()=>showTune(tune.hidden);el.querySelector('[data-filter]').onclick=()=>{if(!d)return;showList();showTune(true);};
    more.onclick=()=>{if(!d)return;list.hidden=!list.hidden;more.setAttribute('aria-expanded',!list.hidden);more.textContent=list.hidden?'All trails':'Back to the map';if(!list.hidden){find.value='';fill();if(matchMedia('(hover:hover)').matches)find.focus();}};
    find.oninput=fill;rows.onclick=e=>{const b=e.target.closest('[data-line]');if(!b)return;more.onclick();pick(lines[+b.dataset.line],0,true);cv.focus({preventScroll:true});};
    const watch=new ResizeObserver(()=>{size();draw();});watch.observe(cv);
    return ()=>{on=false;cancelAnimationFrame(raf);watch.disconnect();};
  }
  return {painted:id=>PAINTED.includes(id),html,wire,open,back:stepBack,close(){live?.();live=null;at='';strip='';chosen=null;},get at(){return at||strip;}, big:bigHtml,wireBig,peek, here(){const m=hill();if(m)open(m);else{open('');strip=here();}}, SHELVES};
}
