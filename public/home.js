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
if(!still)for(const [id,file] of [['nightsFilm',upright?'trailer-tall':'trailer-wide'],['crewFilm','crew-3']]){const v=$(id);new IntersectionObserver(([e])=>{if(!e.isIntersecting)return v.pause();if(!v.src)v.src=`/media/${file}.mp4`;v.play().catch(()=>{});},{threshold:.15}).observe(v);}
/* Browsers only start films by themselves without sound, so sound waits for a press. One press turns it on for every film on the page, and starts this one again. */
const hears=[...document.querySelectorAll('.hear')];
if(!still)for(const b of hears){b.hidden=false;b.onclick=()=>{const on=b.getAttribute('aria-pressed')!=='true';document.querySelectorAll('.crew video').forEach(v=>v.muted=!on);hears.forEach(o=>{o.setAttribute('aria-pressed',on);o.textContent=on?'Sound on':'Sound off';});const v=b.closest('.crew').querySelector('video');if(on)v.currentTime=0;v.play().catch(()=>{});};}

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
  trick=t;step=-1;if(!sheets[t.id]){const s=new Image();s.onload=()=>{if(trick===t)draw();};s.src=`/media/${t.id}.webp`;sheets[t.id]=s;}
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
$('dare').onclick=async()=>{const text=`STEEZ! challenge: ${trick.name}. Three tries. Send your best clip!`, url=`${location.origin}/play#t-${trick.id}`;
  try{if(navigator.share)await navigator.share({text,url});else{await navigator.clipboard.writeText(text+' '+url);$('dared').textContent='Challenge copied. Paste it in your group chat.';}}catch(e){if(e.name!=='AbortError')$('dared').textContent=text+' '+url;}};
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){o.disconnect();show('ski');}},{rootMargin:'600px'}).observe($('learn'));
})();
