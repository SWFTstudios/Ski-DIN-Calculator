/* The flight at the top of the landing page, and the film editor it lands in. Scrolling moves the camera through pictures filmed in the game:
   down over a night park, round a frozen grab, into the goggles, and out over a sunny mountain that waits inside the lens.
   tools/landing/flight.sh makes the pictures. They come in eight files, every eighth picture first, so a rough flight is ready early. */
(()=>{
const $=id=>document.getElementById(id), box=$('flight'), stage=box.firstElementChild, sky=$('sky'), g=sky.getContext('2d',{alpha:false}), tall=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches, calm=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData;
const kind=tall?'tall':'wide', NIGHT=tall?100:128, DAY=tall?48:60, ALL=NIGHT+DAY, lens=tall?[.41,.735]:[.45,.735];
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), span=(p,a,b)=>clamp((p-a)/(b-a)), ease=u=>u*u*(3-2*u);

/* Pictures: small files are kept for all of them, but only those near the camera are unpacked, because an unpacked one takes 4 MB. */
const packed=[], open=new Map(), wanted=new Set();let glass=null, dirty=true;
async function fetchPart(c){
  const b=await (await fetch(`/media/flight-${kind}-${c}.bin`)).arrayBuffer(), v=new DataView(b), n=v.getUint32(0,true);let at=4+n*8;
  for(let i=0;i<n;i++){const id=v.getUint32(4+i*8,true), size=v.getUint32(8+i*8,true);packed[id]=new Blob([new Uint8Array(b,at,size)],{type:'image/webp'});at+=size;}
  dirty=true;
}
function unpack(i){
  if(open.has(i)||wanted.has(i)||!packed[i]||wanted.size>5)return;wanted.add(i);
  createImageBitmap(packed[i]).then(m=>{open.set(i,m);dirty=true;}).catch(()=>{packed[i]=null;}).finally(()=>wanted.delete(i));
}
function near(f){
  for(const [i,m] of open)if(Math.abs(i-f)>12&&i!==NIGHT&&i!==NIGHT-1){m.close();open.delete(i);}
  for(let d=0;d<=8;d++)for(const i of [Math.round(f)+d,Math.round(f)-d])if(i>=0&&i<ALL)unpack(i);
}
const closest=f=>{let best=null;for(const i of open.keys())if((i<NIGHT)===(f<NIGHT)&&(best===null||Math.abs(i-f)<Math.abs(best-f)))best=i;return best;};
// Covers the screen like object-fit: cover, scaled by `zoom` around the point c of the picture, which lands `off` (a share of the picture) away from the middle of the screen.
function put(m,zoom=1,c=[.5,.5],off=[0,0],alpha=1){const k=Math.max(W/m.width,H/m.height),w=m.width*k,h=m.height*k;g.globalAlpha=alpha;g.drawImage(m,W/2+w*(off[0]-c[0]*zoom),H/2+h*(off[1]-c[1]*zoom),w*zoom,h*zoom);g.globalAlpha=1;}
function frame(f){
  const a=open.get(Math.round(f));if(a){put(a);return true;}
  const i=closest(f);if(i===null)return false;put(open.get(i));return true;
}

/* The camera's way down the page: night, through the lens, day, into the editor. */
const T={lens:.58,out:.67,land:.86,desk:.93};
let shown=0, seen=false, W=0, H=0;
function paint(p){
  if(p<T.lens){const f=p/T.lens*(NIGHT-1);near(f);if(!frame(f))return;}
  else if(p<T.out){
    const u=span(p,T.lens,T.out), far=tall?8:9.5, z=Math.exp(u*Math.log(far)), day=open.get(NIGHT), last=open.get(NIGHT-1);near(u<.5?NIGHT-1:NIGHT);unpack(NIGHT);unpack(NIGHT-1);
    // The lens drifts to the middle as it grows, and the day behind it is always large enough to fill it.
    const still=1-(1-1/z)/(1-1/far), off=lens.map(v=>(v-.5)*still), cover=1+2*Math.max(...off.map(Math.abs));
    if(day&&glass){put(day,Math.min(cover,(tall?.92:.44)+(z-1)*.36),undefined,off);g.fillStyle=`rgba(30,150,80,${.4*(1-ease(u))})`;g.fillRect(0,0,W,H);put(glass,z,lens,off,1-span(u,.8,1));if(last&&u<.3)put(last,z,lens,off,1-u/.3);}
    else if(!frame(u<.5?NIGHT-1:NIGHT))return;
  }
  else{const f=NIGHT+span(p,T.out,T.land)*(DAY-1);near(f);if(!frame(f))return;}
  if(!seen){seen=true;stage.classList.add('on');}
}
const words=[...stage.querySelectorAll('.say3d')].map(e=>({e,a:+e.dataset.in,b:+e.dataset.out}));
function speak(p){
  for(const {e,a,b} of words){
    // Words come from far away, hang there, and fly past you.
    const come=a<0?1:span(p,a,a+.03), go=span(p,b-.02,b+.035), on=come>0&&go<1;e.style.visibility=on?'visible':'hidden';if(!on)continue;
    e.style.opacity=come*(1-go*go);e.style.transform=`translateZ(${(1-ease(come))*-700+go*go*620}px) rotateX(${(1-come)*18}deg)`;
  }
  $('cue').style.opacity=1-span(p,.01,.04);stage.style.setProperty('--shade',1-span(p,.03,.12));
}
const desk=$('film'), screen=$('screen');
function land(p){
  const u=ease(span(p,T.land,T.desk));desk.classList.toggle('on',u>.55);desk.inert=u<.9;stage.classList.toggle('landed',u>=1);
  if(u<=0){sky.style.transform=sky.style.clipPath='';return;}
  // Shrinks evenly onto the editor's screen and trims what hangs over, so nothing gets squashed on a tall phone.
  const r=screen.getBoundingClientRect(), s=stage.getBoundingClientRect(), k=Math.max(r.width/s.width,r.height/s.height), q=1+(k-1)*u, cx=(r.left+r.width/2-s.left-s.width/2)*u, cy=(r.top+r.height/2-s.top-s.height/2)*u;
  sky.style.transform=`translate(${cx}px,${cy}px) scale(${q})`;sky.style.clipPath=`inset(${(s.height-r.height/k)/2*u}px ${(s.width-r.width/k)/2*u}px round ${6*u/q}px)`;
}
function size(){const k=Math.min(devicePixelRatio||1,tall?1.6:1.5);W=sky.width=Math.round(stage.clientWidth*k);H=sky.height=Math.round(stage.clientHeight*k);dirty=true;}
const aim=()=>clamp(-box.getBoundingClientRect().top/(box.offsetHeight-stage.offsetHeight));
let last=0;
function tick(t){
  const dt=Math.min(.05,(t-last)/1000||0);last=t;const r=box.getBoundingClientRect();
  if(r.bottom>0&&r.top<innerHeight){const to=aim(), d=to-shown;shown=Math.abs(d)<.00004?to:shown+d*(1-Math.exp(-dt*11));if(d||dirty){dirty=false;paint(shown);speak(shown);land(shown);}}
  requestAnimationFrame(tick);
}
if(calm)box.classList.add('calm');
else{
  shown=aim();size();addEventListener('resize',size);speak(shown);land(shown);requestAnimationFrame(tick);
  // A rough flight, one picture in eight, comes as soon as the jump above has its films. The rest waits until you scroll.
  let rough=null, all=false;
  const ask=()=>rough||=(async()=>{await fetchPart(0);const m=new Image();m.src=`/media/lens-${kind}.webp`;m.decode().then(()=>{glass=m;dirty=true;}).catch(()=>{});})().catch(()=>{});
  const rest=()=>{if(all)return;all=true;ask().then(()=>Promise.all([1,2,3].map(fetchPart))).then(()=>Promise.all([4,5,6,7].map(fetchPart))).catch(()=>{});};
  addEventListener('dropready',ask);addEventListener('scroll',rest,{passive:true,once:true});if(scrollY>0)rest();
}

/* The editor. All six shots are one film, laid out two by three, so they always stay on the same moment of the jump. */
const SHOTS=[['Chase cam','Right behind'],['Long lens','From down the hill'],['VHS','Old tape'],['Fisheye','Close and low'],['Super 8','Real film'],['Night vision','All sneaky']];
const EDIT=[[0,.16],[3,.34],[2,.5],[4,.64],[5,.82],[1,1]], COLORS=['#ceff29','#6fd3ff','#ff7ad9','#ffb03a','#e8c98a','#4dff88'];
const film=document.createElement('video'), mon=$('monitor'), m=mon.getContext('2d'), head=$('head'), cuts=$('cuts'), buttons=[];let shot=-1, auto=true, live=-1;
Object.assign(film,{muted:true,loop:true,playsInline:true,preload:'none'});film.setAttribute('playsinline','');film.setAttribute('muted','');
const poster=new Image();
function show(src,w,h,i){const cw=w/2,ch=h/3;m.drawImage(src,(i%2)*cw+1,(i>>1)*ch+1,cw-2,ch-2,0,0,mon.width,mon.height);}
const at=()=>film.duration?film.currentTime/film.duration:0, now=()=>shot>=0?shot:EDIT.find(([,to])=>at()<to)?.[0]??0;
function draw(){
  const i=now(), u=at();if(film.readyState>1)show(film,film.videoWidth,film.videoHeight,i);else if(poster.naturalWidth)show(poster,poster.naturalWidth,poster.naturalHeight,i);
  head.style.left=u*100+'%';if(i!==live){live=i;buttons.forEach((b,j)=>b.classList.toggle('live',j===i));}
}
function strip(){
  let from=0;const list=shot<0?EDIT:[[shot,1]];cuts.replaceChildren(...list.map(([i,to])=>{const e=document.createElement('span');e.style.cssText=`left:${from*100}%;width:${(to-from)*100}%;--c:${COLORS[i]}`;e.textContent=SHOTS[i][0];from=to;return e;}));
  buttons.forEach((b,j)=>b.setAttribute('aria-pressed',j===(shot<0?SHOTS.length:shot)));live=-1;draw();
}
[...SHOTS,['Auto edit','All of them, cut']].forEach(([name,note],i)=>{const b=document.createElement('button');b.type='button';b.style.setProperty('--c',COLORS[i]||'#fff');if(i<6)b.style.setProperty('--spot',`${i%2*100}% ${(i>>1)*50}%`);b.className=i<6?'shot':'shot all';b.innerHTML='<i></i><b></b><small></small>';b.children[1].textContent=name;b.children[2].textContent=note;b.onclick=()=>{shot=i<6?i:-1;strip();};$('shots').append(b);buttons.push(b);});
const reel=$('reel'), label=()=>{reel.textContent=film.paused?'Play the film':'Stop the film';};film.onplay=film.onpause=label;reel.onclick=()=>{if(film.paused){auto=true;film.src||(film.src='/media/shots.mp4');film.play().catch(()=>{});roll();}else{auto=false;film.pause();}};
let rolling=0, inView=false;function roll(){cancelAnimationFrame(rolling);const f=()=>{draw();if(!film.paused&&inView)rolling=requestAnimationFrame(f);};rolling=requestAnimationFrame(f);}film.onplaying=roll;film.onseeked=draw;
poster.onload=draw;strip();if(calm){auto=false;label();}
// The editor's screen is part of the flight all along, so its film waits until the camera comes down to it.
function watch(on){if(on===inView)return;inView=on;if(!inView)return film.pause();if(!poster.src){poster.src='/media/shots.webp';$('shots').style.setProperty('--sheet','url(/media/shots.webp)');}if(auto){film.src||(film.src='/media/shots.mp4');film.play().then(roll).catch(()=>{});}}
new IntersectionObserver(([e])=>{close=e.isIntersecting;watch(close&&(calm||aim()>T.out));}).observe(screen);let close=false;addEventListener('scroll',()=>watch(close&&(calm||aim()>T.out)),{passive:true});

// #film lies inside the flight, so a link to it has to scroll to the end of the flight.
const toDesk=()=>{if(!calm)scrollTo({top:box.offsetTop+(box.offsetHeight-stage.offsetHeight)*.97,behavior:'instant'});else desk.scrollIntoView();};
document.querySelectorAll('a[href="#film"]').forEach(a=>a.addEventListener('click',e=>{e.preventDefault();history.replaceState(null,'','#film');toDesk();}));if(location.hash==='#film')addEventListener('load',()=>setTimeout(toDesk,60));
/* Big pictures further down drift as you pass them. */
if(!calm){const deep=[...document.querySelectorAll('.eyes img,.crew video')];addEventListener('scroll',()=>{for(const e of deep){const r=e.parentElement.getBoundingClientRect();if(r.bottom>0&&r.top<innerHeight)e.style.transform=`scale(${1.32-.24*clamp((innerHeight-r.top)/(innerHeight+r.height))})`;}},{passive:true});}
})();
