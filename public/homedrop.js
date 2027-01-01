/* The opening of the landing page: you, in first person, dropping into one jump. Press and hold to roll in and crouch, slide to pick a trick, let go at the lip.
   Every picture was filmed in the game (tools/clips/drop.mjs, then tools/landing/drop.sh). The run in is one film and each ending is another, and they meet exactly at the lip,
   so the page only has to choose which one comes next. The speeds and heights below are what the game measured in those films, ten a second. */
(()=>{
const $=id=>document.getElementById(id), box=$('drop'), pad=$('hold'), calm=matchMedia('(prefers-reduced-motion:reduce)').matches||navigator.connection?.saveData;
if(calm){box.classList.add('calm');return;}
const kind=matchMedia('(max-width:760px),(max-aspect-ratio:1/1)').matches?'tall':'wide', say=t=>window.LANG?.t(t)??t;
const TRICKS=[{id:'spin',name:'Left 360°',points:360},{id:'grab',name:'Japan',points:170},{id:'flip',name:'Backflip',points:450}], LIP=2.4, LAND=1.58;
const D={run:[[56,0.3],[56,0],[57,0],[57,0],[57,0],[57,0],[57,0],[57,0],[57,0],[57,0],[58,0],[58,0],[58,0],[58,0],[59,0],[59,0],[60,0],[60,0],[60,0],[60,0],[60,0],[59,0],[59,0],[58,0]],roll:[[57,0.9],[56,1.5],[56,2.1],[56,2.6],[56,3],[55,3.2],[55,3.4],[55,3.4],[55,3.4],[54,3.2],[54,3],[54,2.6],[54,2.2],[53,1.7],[53,1.1],[53,0.5],[63,0],[64,0],[64,0],[65,0],[66,0],[66,0],[67,0],[68,0],[68,0],[69,0],[69,0]],grab:[[56,0.2],[56,1.4],[55,2],[55,2.5],[55,3.1],[55,3.5],[54,3.6],[54,3.7],[54,3.7],[54,3.5],[53,3.3],[53,2.9],[53,2.5],[52,1.9],[52,1.1],[52,0.4],[62,0],[63,0],[64,0],[64,0],[65,0],[66,0],[66,0],[67,0],[68,0],[68,0],[69,0]],flip:[[57,0],[55,1.3],[55,1.9],[55,2.6],[55,3.2],[54,3.7],[54,4.1],[54,4.4],[54,4.6],[53,4.7],[53,4.5],[53,4.1],[53,3.1],[52,2.1],[52,1.2],[52,0.5],[62,0],[63,0],[63,0],[64,0],[65,0],[65,0],[66,0],[67,0],[67,0],[68,0],[68,0]],spin:[[56,0.1],[56,1.4],[55,2],[55,2.5],[55,2.9],[55,3.2],[54,3.3],[54,3.4],[54,3.3],[54,3.2],[53,3],[53,2.6],[53,2.2],[52,1.7],[52,1.1],[52,0.4],[62,0],[63,0],[64,0],[64,0],[65,0],[66,0],[66,0],[67,0],[68,0],[68,0],[69,0]]}; // from tools/landing/drop-numbers.mjs
const ENOUGH=.5, LATE=.13; // you may let go this long before the lip, and this long after it
const films={};for(const id of ['run','roll',...TRICKS.map(t=>t.id)]){const v=document.createElement('video');Object.assign(v,{muted:true,playsInline:true,preload:'none'});v.setAttribute('playsinline','');v.setAttribute('muted','');v.setAttribute('aria-hidden','true');v.tabIndex=-1;$('reels').append(v);films[id]=v;}
const cue=$('dropCue'), face=pad.firstElementChild, chips=[...$('picks').children];
let state='idle', down=false, upAt=-1, pressed=0, pick=1, on=null, end=null, ready=false, waiting=false, self=false, frame=0, landed=new Set(), from=0, base=1;

/* All five films are fetched whole before the first ride, so nothing can stall in the air. */
const load=async()=>{
  await Promise.all(Object.entries(films).map(async([id,v])=>{const r=await fetch(`/media/drop-${kind}-${id}.mp4`);if(!r.ok)throw r.status;v.src=URL.createObjectURL(await r.blob());v.preload='auto';v.load();}));
  ready=true;dispatchEvent(new Event('dropready'));if(waiting){waiting=false;if(down||self)start();else button('Hold to drop in');}
};
const begin=()=>load().catch(()=>{pad.hidden=$('picks').hidden=cue.hidden=true;box.classList.add('calm');});
if(document.readyState==='complete')begin();else addEventListener('load',begin);

const tell=(t,hot)=>{if(cue.dataset.now!==t){cue.dataset.now=t;cue.textContent=say(t);}cue.classList.toggle('hot',!!hot);};
const button=t=>{face.textContent=say(t);}; // what the big button says
function choose(i){pick=Math.max(0,Math.min(2,i));chips.forEach((b,j)=>b.setAttribute('aria-pressed',j===pick));}
function reveal(v){ // the old film stays up until the new one has really painted
  const go=()=>{if(end!==v&&v!==films.run)return;for(const o of Object.values(films))o.classList.toggle('on',o===v);if(on&&on!==v)on.pause();on=v;};
  v.requestVideoFrameCallback?v.requestVideoFrameCallback(go):v.addEventListener('timeupdate',go,{once:true});
}
function mode(s){state=s;box.dataset.state=s;}
function start(){
  end=null;mode('run');button('Let go at the lip');$('score').hidden=true;upAt=-1;const v=films.run;v.currentTime=0;v.playbackRate=1;reveal(v);v.play().catch(()=>{});
  // A phone only lets go of a film's first picture after it has played once.
  for(const [id,o] of Object.entries(films))if(id!=='run'){o.currentTime=0;const p=o.play();if(p)p.then(()=>{if(end!==o){o.pause();o.currentTime=0;}}).catch(()=>{});}
  cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);
}
function press(){
  down=true;pressed=performance.now();box.classList.add('down');
  if(state==='idle'||state==='done'){if(ready)start();else{waiting=true;button('Waxing the skis…');}}
}
function release(){
  if(!down)return;down=false;box.classList.remove('down');
  if(state==='run')upAt=films.run.currentTime;
  else if(state==='air'&&end===films.roll&&upAt<0&&end.currentTime<LATE){upAt=LIP+end.currentTime;fly(TRICKS[pick],end.currentTime);}
}
function fly(t,at=0){
  const v=films[t?t.id:'roll'];end=v;mode('air');if(at||v.currentTime)v.currentTime=at;v.playbackRate=t?.8:1;reveal(v);v.play().catch(()=>{});
  box.classList.toggle('popped',!!t);v.onended=()=>finish(t);tell('');
}
function number(t){const q=state==='run'?D.run:D[end===films.roll?'roll':TRICKS[pick].id], f=Math.min(q.length-1,t*10), i=Math.floor(f), a=q[i], b=q[Math.min(q.length-1,i+1)];return [0,1].map(k=>a[k]+(b[k]-a[k])*(f-i));}
function tick(){
  if(state!=='run'&&state!=='air')return;frame=requestAnimationFrame(tick);
  const v=state==='run'?films.run:end, t=v.currentTime, [kmh,up]=number(t);
  $('dropSpeed').textContent=Math.round(kmh);$('dropUp').textContent=up>.3?up.toFixed(1):'0.0';
  if(state==='air'){box.classList.toggle('up',up>.3);box.classList.toggle('hit',t>=LAND&&t<LAND+.3);return;}
  const left=LIP-t;box.style.setProperty('--lip',Math.min(1,t/LIP));
  if(self){if(!down&&t<.3){down=true;box.classList.add('down');}if(left<.06)release();}
  tell(down?left<.36?'Let go!':'Hold it…':left>.6?'Hold it down':upAt>LIP-ENOUGH?'':'Too early. Hold again!',down&&left<.36);
  if(v.ended||left<.012){box.style.setProperty('--lip',1);fly(!down&&upAt>=LIP-ENOUGH?TRICKS[pick]:null);}
}
/* What you did, said both ways: points for the park rat, timing for the coach. */
const GOOD='Right on the lip. That’s a pop.', LATER='Good. Now hold it a little longer, and let go right at the edge.', NEVER='You never let go, so you rolled off the end. Let go at the edge.', SOON='You stood up too soon, so there was no pop left. Hold it until the edge.', JUST='Just past the edge. Let go a touch sooner.';
function finish(t){
  mode('done');self=false;box.classList.remove('popped','up','hit');const off=upAt<0?null:upAt-LIP, gap=Math.abs(off??0).toFixed(2);
  if(t)landed.add(t.id);chips.forEach((b,i)=>b.classList.toggle('done',landed.has(TRICKS[i].id)));
  $('scoreName').textContent=t?t.name:say('Straight air');
  const n=$('scorePoints');n.textContent=t?'+'+t.points:'';if(t){const t0=performance.now(), f=q=>{const u=Math.max(0,Math.min(1,(q-t0)/600));n.textContent='+'+Math.round(t.points*(1-(1-u)**3));if(u<1&&state==='done')requestAnimationFrame(f);};requestAnimationFrame(f);}
  $('scoreWhen').textContent=off===null?say('No pop'):Math.abs(off)<.1?say('Perfect timing'):off<0?gap+' '+say('s early'):gap+' '+say('s late');
  $('scoreCoach').textContent=say(off===null?NEVER:!t?SOON:off>=.1?JUST:off<-.2?LATER:GOOD);
  const all=landed.size===3;$('scoreNext').textContent=!t?'':say(all?'That’s all three. The full game has 307.':'Slide left to spin, right to flip.');
  $('score').hidden=false;button(t?'Hold to go again':'Hold to try again');
  if(t&&!all){const next=[0,1,2].find(i=>!landed.has(TRICKS[i].id));choose(next);}base=pick;
}
/* Hands: a finger or mouse on the pad, or the space bar. Sliding sideways picks the trick. */
pad.addEventListener('pointerdown',e=>{if(e.button)return;e.preventDefault();pad.focus({preventScroll:true});pad.setPointerCapture(e.pointerId);from=e.clientX;base=pick;press();});
pad.addEventListener('pointermove',e=>{if(!down||self)return;const d=e.clientX-from;if(Math.abs(d)>34)choose(d<0?0:2);else choose(base);});
for(const k of ['pointerup','pointercancel'])pad.addEventListener(k,()=>{if(!self)release();});
pad.addEventListener('contextmenu',e=>e.preventDefault());
pad.addEventListener('click',e=>{if(!e.detail&&(state==='idle'||state==='done')&&performance.now()-pressed>600){self=true;if(ready)start();else{waiting=true;button('Waxing the skis…');}}}); // pressed by a screen reader: the page holds and lets go for you
const mine=e=>document.activeElement===pad||(document.activeElement===document.body&&scrollY<innerHeight*.4);
addEventListener('keydown',e=>{
  if(!mine(e)||e.metaKey||e.ctrlKey||e.altKey)return;
  if(e.key===' '||(e.key==='Enter'&&document.activeElement===pad)){e.preventDefault();if(!e.repeat&&!down)press();}
  else if(e.key==='ArrowLeft')choose(pick-1);else if(e.key==='ArrowRight')choose(pick+1);
});
addEventListener('keyup',e=>{if((e.key===' '||e.key==='Enter')&&down){e.preventDefault();release();}});
addEventListener('blur',()=>{if(!self)release();});
chips.forEach((b,i)=>b.onclick=()=>{choose(i);base=i;});
const ear=$('dropSound');ear.onclick=()=>{const loud=ear.getAttribute('aria-pressed')!=='true';ear.setAttribute('aria-pressed',loud);ear.textContent=loud?'Sound on':'Sound off';for(const v of Object.values(films))v.muted=!loud;};
// The still leans with the mouse, so there is depth before you touch anything.
if(matchMedia('(hover:hover)').matches)box.addEventListener('pointermove',e=>{box.style.setProperty('--tx',(e.clientX/innerWidth-.5).toFixed(3));box.style.setProperty('--ty',(e.clientY/innerHeight-.5).toFixed(3));});
new IntersectionObserver(([e])=>{if(!e.isIntersecting&&state!=='idle'){for(const v of Object.values(films))v.pause();mode('idle');$('score').hidden=true;tell('');button('Hold to drop in');end=null;films.run.classList.remove('on');for(const v of Object.values(films))v.classList.remove('on');}}).observe(box);
choose(1);mode('idle');
})();
