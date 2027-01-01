/* The timeline of the film editor: clips with little pictures, trick flags, hits and keys, all to scale. It only draws and listens. What a
   change does to the edit is up to studio.js, which lends it `o`:
   clips() [{at, span, name}], total(), now(), go(t), stop(), centre(), pic(i, u) a picture address or '' for a place in clip i,
   marks() [{at, name}], keys() [{at}], hits() [{at, secs, name, ref}], ratio() of the picture,
   beats() [{at, bar, drop}] of the music, if there is any,
   pull(i, side, seconds) while an end is dragged and pulled(), move(i, to), shift(ref, t), shifted(ref).
   On a touch screen the playhead stays in the middle and the film slides under it, as in phone editors. With a mouse the film stays and
   the playhead moves, as in desktop editors. Zoom is `px`, screen pixels for a second. */
function makeTimeline(el,o){
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), q=s=>el.querySelector(s);
  el.innerHTML='<div class="roll"><div class="rule"></div><div class="beats"></div><div class="marks"></div><div class="film"></div><div class="hits"></div><b class="grip" data-grip="from"></b><b class="grip" data-grip="to"></b><u class="drop" hidden></u></div><i class="head"></i>';
  const roll=q('.roll'), rule=q('.rule'), marks=q('.marks'), beats=q('.beats'), strip=q('.film'), hits=q('.hits'), head=q('.head'), drop=q('.drop'), grips=[...el.querySelectorAll('.grip')];
  let px=0, x0=0, fitted=true, on=-1, act=null, ruled='', wide=0;
  const least=()=>Math.min(60,(wide-24)/Math.max(.5,o.total())), most=240, snug=()=>(wide-24)/Math.max(.5,o.total());
  // Where time zero sits, in pixels from the left of the timeline.
  function hold(){
    if(act?.pulling)return;
    if(o.centre()){x0=wide/2-o.now()*px;return;}
    const len=o.total()*px;x0=len<=wide-24?12:clamp(x0,wide-12-len,12);
  }
  function scale(n,x=o.centre()?wide/2:wide/2){
    const t=(x-x0)/px;px=clamp(n,least(),most);fitted=!o.centre()&&px<=snug()*1.001;x0=x-t*px;hold();place();
  }
  const whole=()=>{fitted=true;px=clamp(o.centre()?wide/clamp(o.total()*.6,5,14):snug(),least(),most);hold();place();};
  // Put everything at its place for this zoom.
  function place(){
    if(!wide)return;
    const clips=o.clips(), sum=o.total();roll.style.width=sum*px+'px';
    [...strip.children].forEach((s,i)=>{const c=clips[i];if(!c)return;s.style.left=c.at*px+'px';s.style.width=Math.max(3,c.span*px-2)+'px';});
    for(const e of el.querySelectorAll('[data-at]'))e.style.left=e.dataset.at*px+'px';
    beats.classList.toggle('far',px<26);for(const e of beats.children)e.style.left=e.dataset.b*px+'px';
    for(const e of hits.children)e.style.setProperty('--long',Math.max(0,e.dataset.secs*px)+'px');
    // Flags keep their name only while there is room for it.
    let end=-1e9;for(const m of marks.querySelectorAll('.flag')){const x=m.dataset.at*px, next=m.nextElementSibling?.matches('.flag')?m.nextElementSibling.dataset.at*px:1e9, room=next-x-14;m.classList.toggle('bare',room<44||x<end);m.style.maxWidth=Math.max(12,room)+'px';if(room>=44)end=x+10;}
    const step=[.5,1,2,5,10,15,30,60].find(s=>s*px>=64)||120, key=step+'|'+Math.ceil(sum/step);
    if(ruled!==key){ruled=key;rule.innerHTML=Array.from({length:Math.floor(sum/step)+1},(_,i)=>{const s=i*step;return `<span data-s="${s}">${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}${s%1?'.5':''}</span>`;}).join('');}
    for(const s of rule.children)s.style.left=s.dataset.s*px+'px';
    tick();films();
  }
  // The little pictures, only where you can see them.
  let later=0;
  function films(){clearTimeout(later);later=setTimeout(fill,90);}
  function fill(){
    if(!wide||act?.pulling)return;const h=strip.clientHeight||48, w=clamp(h*o.ratio(),30,86);
    o.clips().forEach((c,i)=>{
      const film=strip.children[i]?.firstElementChild;if(!film)return;const n=Math.ceil(c.span*px/w), left=x0+c.at*px;
      while(film.children.length>n)film.lastChild.remove();while(film.children.length<n&&film.children.length<400)film.append(document.createElement('i'));
      [...film.children].forEach((k,j)=>{const x=left+j*w;k.style.width=w+'px';if(x<-w*3||x>wide+w*3)return;const url=o.pic(i,clamp((j+.5)*w/(c.span*px),0,1));if(url&&k.dataset.u!==url){k.dataset.u=url;k.style.backgroundImage=`url(${url})`;}});
    });
  }
  function draw(){
    const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';'), clips=o.clips();
    while(strip.children.length>clips.length)strip.lastChild.remove();
    while(strip.children.length<clips.length){const s=document.createElement('span');s.innerHTML='<em></em><b></b>';strip.append(s);}
    clips.forEach((c,i)=>{const s=strip.children[i];s.lastChild.textContent=c.name;s.dataset.i=i;s.classList.toggle('into',!!c.into);if(s.dataset.k!==c.key){s.dataset.k=c.key;s.firstChild.replaceChildren();}});
    marks.innerHTML=o.marks().map(m=>`<i class="flag" data-at="${m.at}">${esc(m.name)}</i>`).join('')+o.keys().map(k=>`<i class="key" data-at="${k.at}"></i>`).join('');
    beats.innerHTML=(o.beats?.()||[]).map(b=>`<i data-b="${b.at.toFixed(3)}" class="${b.drop?'go':b.bar?'bar':''}"></i>`).join('');
    hits.replaceChildren(...o.hits().map(h=>{const b=document.createElement('i');b.textContent=h.name;b.title=h.name;b.dataset.at=h.at;b.dataset.secs=h.secs;b.hit=h;if(h.words)b.className='words';return b;}));
    on=-1;size();
  }
  function size(){const was=wide;wide=el.clientWidth;if(!wide)return;if(fitted||!px||!was)return whole();px=clamp(px,least(),most);hold();place();}
  function tick(){
    if(!wide)return;const t=o.now(), sum=o.total();
    if(!o.centre()&&!act&&fitted===false){const x=x0+t*px;if(x>wide-30&&sum*px+x0>wide-12){x0-=x-60;hold();films();}else if(x<8&&x0<12){x0+=wide*.5-x;hold();films();}}
    else if(o.centre()&&!act?.pulling){const x=wide/2-t*px;if(Math.abs(x-x0)>.2){x0=x;films();}}
    roll.style.transform=`translateX(${x0}px)`;head.style.transform=`translateX(${x0+t*px}px)`;
    const clips=o.clips();let i=clips.findIndex(c=>t<c.at+c.span);if(i<0)i=clips.length-1;
    if(i!==on){on=i;[...strip.children].forEach((s,j)=>s.classList.toggle('on',j===i));}
    const c=clips[i];if(c){grips[0].style.left=c.at*px+'px';grips[1].style.left=(c.at+c.span)*px-2+'px';}
  }

  /* ---------- fingers and mouse ---------- */
  const fingers=new Map(), time=x=>(x-el.getBoundingClientRect().left-x0)/px;
  // A tap near a flag, a hit or a key goes right to it.
  const snap=t=>{let best=t, near=14/px;for(const e of el.querySelectorAll('[data-at]')){const d=Math.abs(e.dataset.at-t);if(d<near){near=d;best=+e.dataset.at;}}return best;};
  const spot=x=>{const t=time(x), clips=o.clips();let i=clips.findIndex(c=>t<c.at+c.span/2);return i<0?clips.length:i;};
  function lift(){act={...act,kind:'lift',from:act.clip};act.el=strip.children[act.clip];act.el.classList.add('lifted');el.classList.add('sorting');drop.hidden=false;navigator.vibrate?.(12);carry(act.x);}
  function carry(x){act.el.style.transform=`translateX(${x-act.x}px)`;act.to=spot(x);const c=o.clips(), k=c[act.to];drop.style.left=(k?k.at:o.total())*px-3+'px';}
  el.addEventListener('pointerdown',e=>{
    if(e.button)return;el.focus({preventScroll:true});fingers.set(e.pointerId,e.clientX);try{el.setPointerCapture(e.pointerId);}catch{}
    if(fingers.size===2){clearTimeout(act?.wait);if(act&&!['tap','scrub'].includes(act.kind))return;const [a,b]=[...fingers.values()];act={kind:'pinch',gap:Math.abs(a-b)||1,px};return;}
    if(fingers.size>2)return;
    const side=e.target.dataset?.grip, chip=e.target.closest?.('.hits i'), clip=e.target.closest?.('.film span');
    o.stop();
    if(side){const c=o.clips()[on];act={kind:'pull',pulling:true,side,i:on,x:e.clientX,x0,right:x0+(c.at+c.span)*px,at:c.at};el.classList.add('pulling');return;}
    act={kind:'tap',x:e.clientX,t:o.now(),hit:chip?.hit,chip,clip:clip?+clip.dataset.i:-1,mouse:e.pointerType==='mouse',flat:!o.centre()&&!clip&&!chip};
    if(act.flat){act.kind='scrub';o.go(clamp(time(e.clientX),0,o.total()));return;}
    if(clip&&!act.mouse&&strip.children.length>1)act.wait=setTimeout(()=>{if(act?.kind==='tap')lift();},380);
  });
  el.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId)||!act)return;fingers.set(e.pointerId,e.clientX);const dx=e.clientX-act.x;
    if(act.kind==='pinch'){if(fingers.size<2)return;const [a,b]=[...fingers.values()];scale(act.px*Math.abs(a-b)/act.gap,(a+b)/2-el.getBoundingClientRect().left);return;}
    if(act.kind==='pull'){
      o.pull(act.i,act.side,dx/px);
      // The end under your finger moves. Everything on the other side of it stays where it is.
      const c=o.clips()[act.i];x0=act.side==='from'?act.right-(c.at+c.span)*px:act.x0;place();return;
    }
    if(act.kind==='lift')return carry(e.clientX);
    if(act.kind==='tap'&&Math.abs(dx)>6){
      clearTimeout(act.wait);
      if(act.hit)act.kind='hit';else if(act.mouse&&act.clip>=0&&!o.centre()&&strip.children.length>1)return lift();else act.kind='scrub';
    }
    if(act.kind==='hit'){const t=clamp(time(e.clientX),0,o.total());act.chip.style.left=t*px+'px';act.t=t;}
    else if(act.kind==='scrub')o.go(clamp(o.centre()?act.t-dx/px:time(e.clientX),0,o.total()));
  });
  const end=lost=>e=>{
    if(!fingers.delete(e.pointerId)||!act)return;clearTimeout(act.wait);const a=act;
    if(a.kind==='pinch'){if(!fingers.size)act=null;return;}act=null;
    if(a.kind==='pull'){el.classList.remove('pulling');o.pulled();}
    else if(a.kind==='lift'){a.el.classList.remove('lifted');a.el.style.transform='';el.classList.remove('sorting');drop.hidden=true;const to=a.to>a.from?a.to-1:a.to;if(!lost&&to!==a.from)o.move(a.from,to);}
    else if(a.kind==='hit'&&!lost)o.shift(a.hit.ref,a.t);
    else if(a.kind==='tap'&&!lost)o.go(clamp(a.hit?a.hit.at+.001:snap(time(e.clientX)),0,o.total()),a.hit);
  };
  el.addEventListener('pointerup',end(false));el.addEventListener('pointercancel',end(true));
  el.addEventListener('contextmenu',e=>e.preventDefault());
  el.addEventListener('wheel',e=>{
    e.preventDefault();
    if(e.ctrlKey||e.metaKey||e.altKey)return scale(px*Math.exp(-e.deltaY*.006),e.clientX-el.getBoundingClientRect().left);
    const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY;
    if(o.centre()){o.stop();o.go(clamp(o.now()+d/px,0,o.total()));}else{x0-=d;hold();place();}
  },{passive:false});
  new ResizeObserver(()=>{if(el.clientWidth!==wide)size();}).observe(el);
  return {draw,tick,films,whole,zoom:k=>scale(px*k),get busy(){return !!act?.pulling;}};
}
