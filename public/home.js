/* The landing page: the hero film, the drag-through trick lessons, the jump slider and the run chart.
   Lesson text and hill shapes come from homedata.js, jump landings from homejump.js. Both are made from the game by tools/landing. */
(()=>{
const $=id=>document.getElementById(id), still=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData, tall=matchMedia('(max-width:760px)').matches;
const make=(parent,tag,text,on)=>{const e=document.createElement(tag);e.textContent=text;if(on)e.onclick=on;parent.append(e);return e;}, fill=(input)=>input.style.setProperty('--at',(input.value-input.min)/(input.max-input.min)*100+'%');
const press=(box,i)=>[...box.children].forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
try{if(JSON.parse(localStorage.getItem('laps-v1'))?.ready)document.querySelectorAll('[data-play]').forEach(e=>e.textContent='Keep riding');}catch{}

const nav=$('nav'), menu=document.querySelector('.menu'), openNav=on=>{nav.classList.toggle('open',on);menu.setAttribute('aria-expanded',on);};
menu.onclick=()=>openNav(!nav.classList.contains('open'));nav.onclick=()=>openNav(false);addEventListener('keydown',e=>{if(e.key==='Escape')openNav(false);});
const guide=$('guide');$('how').onclick=()=>guide.showModal();$('shut').onclick=()=>guide.close();guide.onclick=e=>{if(e.target===guide)guide.close();};

/* Films play only while you can see them. */
const film=$('film'), hold=$('hold'), crew=$('crewFilm');let held=false;
const watch=(v,src,allowed)=>new IntersectionObserver(([e])=>{if(!e.isIntersecting)return v.pause();if(!allowed())return;if(!v.src)v.src=src;v.play().catch(()=>{});},{threshold:.15}).observe(v);
if(!still){
  watch(film,tall?'/media/hero-tall.mp4':'/media/hero.mp4',()=>!held);watch(crew,'/media/crew.mp4',()=>!held);
  film.addEventListener('playing',()=>{film.classList.add('on');hold.hidden=false;hold.textContent='Pause';});
  hold.onclick=()=>{held=!held;hold.textContent=held?'Play':'Pause';held?film.pause():film.play();};
  const said=$('called').lastElementChild;film.ontimeupdate=()=>{const c=HOMEDATA.film.filter(c=>film.currentTime>=c[0]).at(-1);if(c&&said.textContent!==c[1])said.textContent=c[1];};
}else crew.controls=true,crew.src='/media/crew.mp4';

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

/* The jump. Heights grow upwards in the data and downwards in a drawing. */
const J=HOMEJUMP, kmh=$('kmh'), line=a=>'M'+a.map(([x,y])=>x+' '+-y).join('L');
$('snow').setAttribute('d',line([[-60,-.46],...J.snow,[120,-28]])+'L120 60L-60 60Z');$('ghosts').setAttribute('d',J.runs.filter((_,i)=>i%4===0).map(r=>line(r.path)).join(''));
if(tall)$('arc').setAttribute('viewBox','-9 -8 66 36');
kmh.min=0;kmh.max=J.runs.length-1;
function fly(){
  const r=J.runs[kmh.value], end=r.path.at(-1);$('flight').setAttribute('d',line(r.path));$('spot').setAttribute('transform',`translate(${end[0]} ${-end[1]-.4})`);fill(kmh);
  const [say,why,go]=r.far<J.table?['Too slow.','You come up short and land on the flat table, which stops you hard. On snow, watch where others start their run-in before you hit it.','#ff6b4a']:
    r.far<J.table+3&&r.fall>=1.7?['On the knuckle.','You just clip the edge where the table drops away. It works, but it jolts. A touch more speed puts you on the slope.','#f2b84b']:
    r.flat?['Way too fast.','You fly past the steep part of the landing, down to where it goes flat, and it lands like a big drop. Scrub speed before the lip, never on it.','#ff6b4a']:
    r.fall<2?['Right in the pocket.','You clear the table and the slope falls away with you, so the snow meets you softly. Bend, stay tall and ride away.','#ceff29']:
    ['A bit deep.','You make it, but you drop further and land heavier. One small speed check on the way in brings you back to the sweet spot.','#f2b84b'];
  $('verdict').textContent=say;$('why').textContent=why;$('spot').style.setProperty('--go',go);
  $('speedOut').textContent=r.v+' km/h';kmh.setAttribute('aria-valuetext',r.v+' kilometres an hour. '+say);$('far').textContent=r.far.toFixed(0)+' m';$('air').textContent=r.air.toFixed(1)+' s';$('fall').textContent=r.fall.toFixed(1)+' m';
}
kmh.oninput=fly;kmh.value=J.runs.findIndex(r=>r.far>J.table&&r.fall<1.7);fly();

/* The hills, one metre to one unit both ways. */
const map=$('map'), NS='http://www.w3.org/2000/svg', H=HOMEDATA.hills;
const el=(tag,o)=>{const e=document.createElementNS(NS,tag);for(const k in o)e.setAttribute(k,o[k]);map.append(e);return e;};
const lines=H.map(h=>el('path',{d:h.d})), name=el('text',{});
function hill(i){lines.forEach((l,j)=>l.classList.toggle('on',i===j));map.append(lines[i],name);press($('runs'),i);const h=H[i];name.textContent=h.name;const right=h.long>3500;name.setAttribute('x',right?h.long:h.long+50);name.setAttribute('y',right?h.drop-70:h.drop+18);name.setAttribute('text-anchor',right?'end':'start');}
H.forEach((h,i)=>{const b=make($('runs'),'button','',()=>hill(i));make(b,'strong',h.name);make(b,'span',h.long>=1000?(h.long/1000).toFixed(1)+' km long':h.long+' m long');make(b,'span',h.drop+' m down');make(b,'span',h.steep+'° at its steepest');b.onpointerenter=e=>{if(e.pointerType==='mouse')hill(i);};});
hill(0);
})();
