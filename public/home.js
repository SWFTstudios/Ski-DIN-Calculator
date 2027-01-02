/* The landing page's menus, the drag-through trick lessons and the crew film. The flight and the film editor are in homeflight.js.
   Lesson text comes from homedata.js, made from the game by tools/landing. */
(()=>{
const $=id=>document.getElementById(id), still=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData;
const make=(parent,tag,text,on)=>{const e=document.createElement(tag);e.textContent=text;if(on)e.onclick=on;parent.append(e);return e;}, fill=(input)=>input.style.setProperty('--at',(input.value-input.min)/(input.max-input.min)*100+'%');
const press=(box,i)=>[...box.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
try{if(JSON.parse(localStorage.getItem('laps-v1'))?.ready)document.querySelectorAll('[data-play]').forEach(e=>e.textContent='Keep riding');}catch{}

const guide=$('guide');$('how').onclick=()=>guide.showModal();$('shut').onclick=()=>guide.close();guide.onclick=e=>{if(e.target===guide)guide.close();};

/* The films play only while you can see them. A tall screen gets the upright one. */
const upright=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches;
if(still){$('parkFilm').src='/media/laps-trailer.mp4';$('parkFilm').controls=true;}
if(!still)for(const [id,file] of [['parkFilm','laps-trailer'],['nightsFilm',upright?'trailer-tall':'trailer-wide'],['crewFilm','crew-4'],['soloFilm','solo2']]){const v=$(id);new IntersectionObserver(([e])=>{if(!e.isIntersecting)return v.pause();if(!v.src)v.src=`/media/${file}.mp4`;v.play().catch(()=>{});},{threshold:.15}).observe(v);}
/* Browsers only start films by themselves without sound, so sound waits for a press. One press turns it on for every film on the page, and starts this one again. */
const hears=[...document.querySelectorAll('.hear')];
if(!still)for(const b of hears){b.hidden=false;b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';document.querySelectorAll('.crew video,.loud video').forEach(v=>v.muted=!on);hears.forEach(o=>{o.setAttribute('aria-pressed',on);o.textContent=on?'Sound on':'Sound off';});const v=b.closest('.crew,.loud').querySelector('video');if(on)v.currentTime=0;v.play().catch(()=>{});};}


// Show real terrain on request. Keep the recorded runs as the low-cost default.
{
  const controls=document.createElement('span');
  controls.className='terrainChoices';
  document.querySelector('#worlds .intro > p')?.append(controls);
  const dialog=document.createElement('dialog');
  dialog.className='terrainStudy';
  document.body.append(dialog);
  const title=make(dialog,'h3','');
  title.id='terrainTitle';
  dialog.setAttribute('aria-labelledby',title.id);
  const close=make(dialog,'button','Close',()=>dialog.close());
  const status=make(dialog,'p','');
  status.setAttribute('role','status');
  const clip=document.createElement('video');
  clip.muted=true;clip.playsInline=true;clip.loop=true;clip.controls=true;
  clip.style.cssText='width:100%;height:min(60svh,55vw,510px);object-fit:cover';
  dialog.append(clip);
  let epoch=0,cleanup,timeout;
  function clear(){clearTimeout(timeout);clip.pause();epoch++;cleanup?.();cleanup=null;}
  dialog.addEventListener('close',clear);
  async function inspect(name,label){
    clear();
    const token=epoch, moon=name==='moonroam';
    title.textContent=label;
    const media='/media/world-'+(moon?'moon':'cinder');
    clip.hidden=false;clip.poster=media+'.webp';clip.src=media+'.mp4';
    if(!still)clip.play().catch(()=>{});
    status.textContent='Loading 3D terrain…';
    timeout=setTimeout(()=>{
      if(token!==epoch)return;
      epoch++;status.textContent='The 3D view took too long. Watch the recorded run here.';
    },45000);
    dialog.showModal();
    close.focus();
    try{
      const [T,{makeRoam},{loadRun,makeCourse,wayOf}]=await Promise.all([
        import('./vendor/three-0.170.0.module.min.js'),import('./roamview.js'),import('./course.js')]);
      if(token!==epoch||!dialog.open)return;
      await loadRun(name);
      if(token!==epoch||!dialog.open)return;
      const c=makeCourse(wayOf(name)), target=moon?c.rings[0]:c.pads.find(p=>p.kind==='vent');
      const {s,x}=target, y=target.y??c.ground(s,x)+1;
      c.view.at={s,x};
      const renderer=new T.WebGLRenderer({antialias:true});
      let map,frame,observer;
      const canvas=renderer.domElement;
      cleanup=()=>{
        cancelAnimationFrame(frame);observer?.disconnect();map?.dispose();
        canvas.remove();renderer.dispose();renderer.forceContextLoss();
      };
      clearTimeout(timeout);clip.pause();clip.hidden=true;
      dialog.append(canvas);
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(59,1,.2,1700);
      scene.background=new T.Color(moon?'#0b1229':'#c58d80');
      scene.fog=new T.Fog(scene.background,90,650);
      const sun=new T.DirectionalLight(moon?0xb9d6ff:0xffd7b8,2.15);
      sun.position.set(110,90,45);
      scene.add(sun,new T.HemisphereLight(0xe1edff,0x60587e,1.45));
      map=makeRoam(c,false);
      map.build();scene.add(map.group);
      status.textContent='Drag sideways to look around';
      let angle=0,last=0;
      const draw=()=>{
        const radius=(moon?16:13)/Math.min(1,camera.aspect);
        const px=x+radius*Math.sin(angle),ps=s-radius*Math.cos(angle);
        camera.position.set(px,Math.max(c.ground(ps,px)+4,y+(moon?1:7)),ps);
        camera.lookAt(x,y,s);renderer.render(scene,camera);
      };
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);last=e.clientX;};
      canvas.onpointermove=e=>{
        if(!canvas.hasPointerCapture(e.pointerId))return;
        angle+=(e.clientX-last)*4/canvas.clientWidth;last=e.clientX;draw();
      };
      const resize=()=>{
        const w=canvas.clientWidth,h=canvas.clientHeight;
        if(!w||!h)return;
        renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();draw();
      };
      observer=new ResizeObserver(resize);observer.observe(canvas);
      map.update(s,.1);resize();
      let previous=performance.now();
      function tick(now){
        if(now-previous>=50){map.update(s,Math.min(.1,(now-previous)/1000));previous=now;draw();}
        frame=requestAnimationFrame(tick);
      }
      if(!still)frame=requestAnimationFrame(tick);
    }catch(error){
      if(token!==epoch)return;
      clear();clip.hidden=false;if(!still)clip.play().catch(()=>{});
      status.textContent='3D preview unavailable. Watch the recorded run here.';
    }
  }
  for(const [run,label] of [['cinroam','Cinderhead'],['moonroam','Low Moon']]){
    const button=make(controls,'button',label+' 3D',()=>inspect(run,label));
    button.setAttribute('aria-haspopup','dialog');
  }
}

/* The worlds: seven doors, one of them open. The open one plays a look through the goggles, filmed in the game. */
{const doors=[...$('doors').children], film=document.createElement('video');let open=0, near=false;
  Object.assign(film,{muted:true,loop:true,playsInline:true});film.setAttribute('playsinline','');film.setAttribute('muted','');film.onplaying=()=>film.classList.add('on');
  const play=()=>{const b=doors[open], src=`/media/world-${b.dataset.world}.mp4`;if(film.parentElement!==b){film.classList.remove('on');b.insertBefore(film,b.lastElementChild);film.src=src;}if(near&&!still)film.play().catch(()=>{});};
  const show=i=>{if(i===open&&film.parentElement)return;open=i;doors.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));play();};
  doors.forEach((b,i)=>{b.onclick=()=>show(i);if(matchMedia('(hover:hover)').matches)b.onpointerenter=()=>show(i);});
  new IntersectionObserver(([e])=>{near=e.isIntersecting;if(near)play();else film.pause();},{threshold:.2}).observe($('doors'));
  // On a phone you swipe through them, and the one in the middle plays.
  if(upright){let wait=0;$('doors').addEventListener('scroll',()=>{clearTimeout(wait);wait=setTimeout(()=>{const mid=innerWidth/2;show(doors.reduce((a,b,i)=>Math.abs(b.getBoundingClientRect().left+b.offsetWidth/2-mid)<Math.abs(doors[a].getBoundingClientRect().left+doors[a].offsetWidth/2-mid)?i:a,0));},120);},{passive:true});}
}

{const go=document.querySelector('header .btn'), full=new Set();const io=new IntersectionObserver(es=>{for(const e of es)full[e.isIntersecting?'add':'delete'](e.target);go.classList.toggle('away',full.size>0);});for(const id of ['full','app','go'])io.observe($(id));}
/* The full game. The server only names a price while it can really be bought (docs/selling.md). Until then everything is open, and the page says so. */
fetch('/api/me',{credentials:'same-origin'}).then(r=>r.ok?r.json():null).then(me=>{
  if(!me?.sale||me.user?.game)return;const at='$'+(me.sale.cents/100).toFixed(2);
  $('price').hidden=false;$('price').firstElementChild.textContent=at;$('fullNote').textContent='Try it free first';$('fullGo').href='/play#get';$('fullGo').firstElementChild.textContent='Get the full game';$('costs').textContent='The demo is free. One payment opens the full game, with no subscription.';$('fullSmall').textContent='The demo is free and needs no account.';
}).catch(()=>{});

/* One jump, two ways to see it. The film and what the game measured in every picture of it come from tools/landing/twoways.sh.
   Left of the line is the trick, right of it the rider's joints and numbers. */
{const view=$('sameView'), v=$('sameFilm'), marks=$('sameMarks'), m=marks.getContext('2d'), divide=$('divide'), slide=$('sameAt'), outs=[...$('reads').querySelectorAll('dd')], tabs=[...document.querySelectorAll('[data-same]')];
  const LINES=[['Speed’s good. Don’t touch it.','Watch the knees sink. That bend is the pop.'],['Send it.','Stand up tall off the lip first. The turn comes second.'],['Grab it. Hold it. Hold it.','A small shape is a steady shape. Let the legs come up to the hand.'],['There’s the landing.','Eyes on the snow. Legs reach down to meet it.'],['Stomped.','Touch down long, then bend and soak it up.']];
  const say=t=>window.LANG?.t(t)??t;
  const BONES=[[2,3],[0,1],[2,0],[3,1],[0,9],[9,11],[1,10],[10,12],[2,5],[5,7],[3,6],[6,8]];
  let d=null, split=.5, held=false, phase=-1, seen=false, shown=false, W=0, H=0;
  const size=()=>{const k=Math.min(2,devicePixelRatio||1);W=view.clientWidth;H=view.clientHeight;marks.width=W*k;marks.height=H*k;m.setTransform(k,0,0,k,0,0);};
  function tell(){
    if(!d)return;const t=v.readyState?v.currentTime:+slide.value/1000*d.secs, f=Math.min(d.rows.length-1.001,Math.max(0,t*d.fps)), i=Math.floor(f), u=f-i, a=d.rows[i], b=d.rows[i+1], q=a.map((x,k)=>x+(b[k]-x)*u), [kmh,up,turn,knee,hip]=q.slice(30);
    if(v.readyState){slide.value=t/d.secs*1000;fill(slide);}
    [[kmh.toFixed(1),'km/h'],[(up/100).toFixed(2),'m'],[Math.round(turn)+'°',''],[Math.round(knee)+'°',''],[Math.round(hip)+'°','']].forEach(([n,w],k)=>{outs[k].textContent=w?n+' '+w:n;});
    const now=d.at.findLastIndex(x=>f>=x);if(now!==phase){phase=now;$('ratSays').textContent=LINES[now][0];$('coachSays').textContent=LINES[now][1];slide.setAttribute('aria-valuetext',LINES[now][1]);$('sameTrick').dataset.now=now;}
    // The film covers its box like object-fit: cover, so the marks do too.
    const k=Math.max(W/16,H/9), P=j=>[W/2+(q[j*2]/1000-.5)*16*k, H/2+(q[j*2+1]/1000-.5)*9*k], cut=split*W, acid=getComputedStyle(view).getPropertyValue('--acc').trim()||'#ceff29', big=W<600?.72:1;
    m.clearRect(0,0,W,H);m.save();m.beginPath();m.rect(cut,0,W,H);m.clip();m.lineCap='round';m.lineJoin='round';
    const feet=[11,12].map(P).sort((x,y)=>y[1]-x[1])[0];
    if(up>25){m.setLineDash([3,9]);m.strokeStyle='#fff';m.lineWidth=2.5;m.beginPath();m.moveTo(feet[0],feet[1]+14);m.lineTo(feet[0],H);m.stroke();m.setLineDash([]);}
    for(const [c,w] of [['#0b0e0f',9*big],[acid,4*big]]){m.strokeStyle=c;m.lineWidth=w;m.beginPath();for(const [x,y] of BONES){m.moveTo(...P(x));m.lineTo(...P(y));}m.stroke();}
    m.lineWidth=3*big;for(const j of [0,1,2,3,9,10,11,12,7,8]){m.beginPath();m.arc(...P(j),5.5*big,0,7);m.fillStyle='#0b0e0f';m.fill();m.stroke();}
    const tag=(x,y,text)=>{m.font=`italic 800 ${W<600?22:30}px "Barlow Condensed","Arial Narrow",sans-serif`;const w=m.measureText(text).width+16,h=W<600?28:38;x=Math.min(x,W-w-8);m.fillStyle='#0b0e0f';m.fillRect(x,y-h/2,w,h);m.fillStyle=acid;m.textBaseline='middle';m.fillText(text,x+8,y+1);};
    const side=j=>Math.max(...[9,10,0,1,7,8].map(n=>P(n)[0]))+(W<600?16:34);tag(side(),P(0)[1],say('Hips')+' '+Math.round(hip)+'°');tag(side(),P(0)[1]+(W<600?34:48),say('Knees')+' '+Math.round(knee)+'°');if(up>25)tag(Math.max(cut+40,feet[0]+14),Math.min(H-30,feet[1]+H*.16),(up/100).toFixed(2)+' m');
    m.restore();
  }
  const loop=()=>{tell();if(!v.paused)(v.requestVideoFrameCallback?f=>v.requestVideoFrameCallback(f):requestAnimationFrame)(loop);};
  const to=s=>{split=Math.max(0,Math.min(1,s));view.style.setProperty('--split',split*100+'%');divide.setAttribute('aria-valuenow',Math.round(split*100));tell();};
  const said=()=>{$('samePlay').textContent=v.paused?'Play':'Pause';};
  const play=()=>{if(!v.getAttribute('src'))v.src=`/media/same2-${kind}.mp4`;v.play().catch(()=>{});};
  let kind='ski';
  function choose(id){kind=id;d=HOMESAME[id];phase=-1;tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.same===id));$('sameTrick').innerHTML='';make($('sameTrick'),'b',d.name);make($('sameTrick'),'span','+'+d.points);v.poster=`/media/same2-${id}.webp`;v.removeAttribute('src');v.load();slide.value=d.still*1000;fill(slide);if(seen&&!still)play();size();tell();}
  tabs.forEach(b=>b.onclick=()=>choose(b.dataset.same));
  v.onplay=()=>{said();loop();};v.onpause=said;v.onseeked=v.onloadeddata=tell;let hold=false;
  $('samePlay').onclick=()=>{if(v.paused){hold=false;play();}else{hold=true;v.pause();}};
  slide.oninput=()=>{hold=true;v.pause();fill(slide);if(!v.getAttribute('src')){v.preload='auto';v.src=`/media/same2-${kind}.mp4`;}const at=slide.value/1000*d.secs;if(v.readyState)v.currentTime=Math.min(at,d.secs-.05);else{v.onloadedmetadata=()=>{v.currentTime=at;v.onloadedmetadata=null;};tell();}};
  view.onpointerdown=e=>{held=true;view.setPointerCapture(e.pointerId);view.classList.add('moved');to((e.clientX-view.getBoundingClientRect().left)/W);};view.onpointermove=e=>{if(held)to((e.clientX-view.getBoundingClientRect().left)/W);};view.onpointerup=view.onpointercancel=()=>{held=false;};
  divide.onkeydown=e=>{const go={ArrowLeft:-.05,ArrowDown:-.05,ArrowRight:.05,ArrowUp:.05}[e.key];if(go||e.key==='Home'||e.key==='End'){e.preventDefault();view.classList.add('moved');to(go?split+go:e.key==='Home'?0:1);}};
  new ResizeObserver(()=>{size();tell();}).observe(view);choose('ski');to(.5);said();document.fonts?.ready.then(tell);
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(!seen)return v.pause();if(still)return;if(!hold)play();
    // The line slides in once, to show that it moves.
    if(!shown){shown=true;const t0=performance.now(), f=t=>{const u=Math.min(1,(t-t0)/1100);if(held||view.classList.contains('moved'))return;to(1-.5*(1-(1-u)**3));if(u<1)requestAnimationFrame(f);};requestAnimationFrame(f);}},{threshold:.3}).observe(view);
}

/* How it feels: one short film for each chapter. When it ends the next one starts, and the line under each name shows how far along it is. */
const feel=$('feelFilm'), chapters=[...$('chapters').children], SAY={
  land:'The knock starts at your skis and travels up through ankles, knees, hips and head.',
  save:'Come down sideways and you skid it out. Small mistakes wobble. Big ones throw you.',
  press:'Skis and boards bend under you, then snap back when you let go.',
  spin:'You turn with the push you left the snow with. Pull in to go faster, open up to slow down.',
  click:'Boots and bindings are real gear. Step in, and pick how soft or stiff they ride.',
  slow:'Trick runs ask for a new trick at every jump and rail, in slow motion.'};
let part=0, seen=false;
function chapter(i,by){
  part=i;const id=chapters[i].dataset.film;press($('chapters'),i);chapters.forEach(b=>b.style.setProperty('--at','0'));
  $('feelSay').textContent=SAY[id];$('feelGo').href=id==='slow'?'/play#run-any':'/play#ride';$('feelGo').firstChild.textContent=id==='slow'?'Start a trick run':'Feel it yourself';
  feel.poster=`/media/feel2-${id}.webp`;feel.removeAttribute('src');feel.load();
  if(!still||by){feel.src=`/media/feel2-${id}.mp4`;if(seen||by)feel.play().catch(()=>{});}
}
chapters.forEach((b,i)=>b.onclick=()=>chapter(i,true));
feel.ontimeupdate=()=>chapters[part].style.setProperty('--at',feel.duration?feel.currentTime/feel.duration:0);
feel.onended=()=>{if(!still)chapter((part+1)%chapters.length);};
new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(!seen)return feel.pause();if(still)return;if(!feel.src)return chapter(part);feel.play().catch(()=>{});},{threshold:.25}).observe(feel);

/* The shelf of finished films. They open in a player with their sound on. */
const SHELF=['Snowboard knuckle hucks','Ski knuckle hucks','Ski rail swaps','One ski and pedaling','Snowboard rails','Grabs','One long line','Colors of the night','Friends'].map((n,i)=>['ride2-'+(i+1),n]);
const player=$('player'), film=$('playerFilm');let showing=0;
function watch(i){showing=(i+SHELF.length)%SHELF.length;const [f,name]=SHELF[showing];$('playing').textContent=name;film.poster=`/media/${f}.webp`;film.src=`/media/${f}.mp4`;if(!player.open)player.showModal();film.play().catch(()=>{});}
SHELF.forEach(([f,name],i)=>{const b=make($('shelf'),'button','',()=>watch(i)), pic=document.createElement('img');pic.src=`/media/${f}.webp`;pic.alt='';pic.loading='lazy';b.append(pic);make(b,'b',name);});
$('prev').onclick=()=>watch(showing-1);$('next').onclick=()=>watch(showing+1);$('done').onclick=()=>player.close();film.onended=()=>watch(showing+1);
player.onclose=()=>{film.pause();film.removeAttribute('src');film.load();};player.onclick=e=>{if(e.target===player)player.close();};

/* The lesson. Each trick is one tall picture of 24 moments, loaded when it's first wanted. */
const rider=$('rider'), g=rider.getContext('2d'), moment=$('moment'), steps=$('steps'), N=24, sheets={};
let trick=null, at=0, step=-1, playing=0;
const now=()=>trick.lo+(trick.hi-trick.lo)*at;
function draw(){
  const s=sheets[trick.id];if(!s?.complete||!s.naturalWidth)return;
  const i=Math.round(at*(N-1)), h=s.naturalHeight/N;g.drawImage(s,0,i*h,s.naturalWidth,h,0,0,rider.width,rider.height);
}
function tell(){
  const d=now();let i=trick.steps.findIndex((s,j)=>d<s.hi||j===trick.steps.length-1);if(i===step)return;step=i;const s=trick.steps[i];
  $('stepNo').textContent=`${trick.name}, step ${i+1} of ${trick.steps.length}`;$('stepName').textContent=s.title;$('stepSay').textContent=s.thought;$('eyes').textContent=s.eyes;$('body').textContent=s.body;$('feet').textContent=s.feet;press(steps,i);
}
function go(v,byHand){at=Math.max(0,Math.min(1,v));moment.value=at*1000;fill(moment);moment.setAttribute('aria-valuetext',trick.steps[Math.max(0,step)]?.title||'');if(byHand){cancelAnimationFrame(playing);rider.parentElement.classList.add('moved');}draw();tell();}
function glide(to){cancelAnimationFrame(playing);const from=at, t0=performance.now(), ms=still?0:420;const f=t=>{const u=ms?Math.min(1,(t-t0)/ms):1;go(from+(to-from)*(1-(1-u)**3));if(u<1)playing=requestAnimationFrame(f);};playing=requestAnimationFrame(f);}
const middle=(t,i)=>{const s=t.steps[i];return ((Math.max(s.lo,t.lo)+Math.min(s.hi,t.hi))/2-t.lo)/(t.hi-t.lo);};
function pick(t){
  trick=t;step=-1;if(!sheets[t.id]){const s=new Image();s.onload=()=>{if(trick===t)draw();};s.src=`/media/lesson2-${t.id}.webp`;sheets[t.id]=s;}
  steps.replaceChildren();$('marks').replaceChildren();
  t.steps.forEach((s,i)=>{make(steps,'button',s.title,()=>{rider.parentElement.classList.add('moved');glide(middle(t,i));});if(i){const m=make($('marks'),'i','');m.style.left=`calc(11px + (100% - 22px)*${(s.lo-t.lo)/(t.hi-t.lo)})`;}});
  $('fix').innerHTML='<b>If it goes wrong:</b> ';$('fix').append(t.fix);$('open').href='/play#t-'+t.id;$('dared').textContent='';
  go(middle(t,t.show));press($('tricks'),list().indexOf(t));
}
let sport='ski';const list=()=>HOMEDATA.tricks.filter(t=>t.sport===sport);
const tabs=[...document.querySelectorAll('[data-sport]')];
function show(s){sport=s;tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.sport===s));$('tricks').replaceChildren();list().forEach(t=>make($('tricks'),'button',t.name,()=>pick(t)));pick(list()[0]);}
tabs.forEach(b=>b.onclick=()=>show(b.dataset.sport));
moment.oninput=()=>go(moment.value/1000,true);
let from=null;rider.onpointerdown=e=>{from=[e.clientX,at];rider.setPointerCapture(e.pointerId);};rider.onpointermove=e=>{if(from)go(from[1]+(e.clientX-from[0])/rider.clientWidth*1.1,true);};rider.onpointerup=rider.onpointercancel=()=>{from=null;};
$('dare').onclick=async()=>{const text=`SWFT SNOW challenge: ${trick.name}. Three tries. Send your best clip!`, url=`${location.origin}/play#t-${trick.id}`;
  try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);$('dared').textContent='Challenge copied. Paste it in your group chat.';}}catch(e){if(e.name!=='AbortError')$('dared').textContent=text+' '+url;}};
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();show('ski');}},{rootMargin:'600px'}).observe($('learn'));
})();
