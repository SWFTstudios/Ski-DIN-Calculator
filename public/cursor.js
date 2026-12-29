/* A cursor on the big screen, moved by a phone that has turned into a trackpad. link.js counts the slides and clicks, this puts them on the page.
   A browser won't let a page move the real mouse, so it plays one: the same events a mouse would send, in the same order, to whatever is underneath.
   What needs the player's own hands on this computer (full screen, picking a file) stays out of reach, because browsers ask for a real press. */
function makeCursor(o){
  const ID=9001, HITS='button,a[href],input,select,textarea,label,summary,[role=button]', TEXT=/^(text|search|email|url|tel|password|number|date|time)$/, PAGE=40;
  let el=null, on=false, x=0, y=0, dx=0, dy=0, wx=0, wy=0, over=null, lit=null, press=null, grab=null, slide=null, loop=0, last=0, top=null, field=null, from=0;
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), at=()=>document.elementFromPoint(x,y);
  // Dragging works by capturing the pointer, and a browser only lets a real one be captured. So this one is kept here.
  if(typeof Element!=='undefined'){
    const P=Element.prototype, {setPointerCapture:set,releasePointerCapture:free,hasPointerCapture:has}=P;
    P.setPointerCapture=function(id){if(id===ID){grab=this;return;}return set.call(this,id);};
    P.releasePointerCapture=function(id){if(id===ID){if(grab===this)grab=null;return;}return free.call(this,id);};
    P.hasPointerCapture=function(id){return id===ID?grab===this:has.call(this,id);};
  }
  function fire(to,kind,more={}){
    if(!to)return true;const Kind=kind==='wheel'?WheelEvent:/^(pointer|lost)/.test(kind)?PointerEvent:MouseEvent, still=/(enter|leave)$/.test(kind);
    return to.dispatchEvent(new Kind(kind,{bubbles:!still,cancelable:!still,composed:true,view:window,clientX:x,clientY:y,screenX:x,screenY:y,button:0,buttons:press?1:0,...Kind===PointerEvent?{pointerId:ID,pointerType:'mouse',isPrimary:true}:{},...more}));
  }

  /* ---------- where it is ---------- */
  function show(){
    if(on)return;on=true;
    if(!el){el=document.createElement('div');el.id='cursor';el.popover='manual';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24"><path d="M4 2v18l4.6-4.4 3 6.6 3.4-1.5-3-6.5H19z"/></svg>';document.body.append(el);x=innerWidth/2;y=innerHeight/2;}
    x=clamp(x,0,innerWidth-1);y=clamp(y,0,innerHeight-1);top=undefined;last=performance.now();loop=requestAnimationFrame(step);
  }
  function hide(){
    if(!on)return;on=false;cancelAnimationFrame(loop);if(press)up();hover(null);dx=dy=wx=wy=0;ask(null);if(el.matches(':popover-open'))el.hidePopover();
  }
  // A menu that opens later goes on top of everything before it, so the cursor steps in front again.
  function front(){const now=[...document.querySelectorAll('dialog[open]')].at(-1)||document.fullscreenElement;if(now===top&&el.matches?.(':popover-open'))return;top=now;try{if(el.matches(':popover-open'))el.hidePopover();el.showPopover();}catch{}}
  function hover(to){
    if(to!==over){if(over?.isConnected){fire(over,'pointerout',{relatedTarget:to});fire(over,'mouseout',{relatedTarget:to});}over=to;if(to){fire(to,'pointerover');fire(to,'mouseover');}}
    const hit=to?.closest?.(HITS), now=hit&&!hit.disabled?hit:null;if(now!==lit){lit?.classList.remove('pointed');lit=now;lit?.classList.add('pointed');}
  }
  function go(mx,my){if(!mx&&!my)return;x=clamp(x+mx,0,innerWidth-1);y=clamp(y+my,0,innerHeight-1);if(slide)return slideTo();if(!grab)hover(at());const to=grab||over;fire(to,'pointermove',{movementX:mx,movementY:my});fire(to,'mousemove');}
  function step(t){
    if(!on)return;const k=1-Math.exp(-Math.min(.1,(t-last)/1000)*38);last=t;front();
    const near=Math.abs(dx)+Math.abs(dy)<.6, mx=near?dx:dx*k, my=near?dy:dy*k;dx-=mx;dy-=my;go(mx,my);
    if(!press&&!mx&&!my)hover(at()); // the page moves under a cursor that rests
    if(wx||wy){const q=Math.abs(wx)+Math.abs(wy)<1?1:k*.6, sx=wx*q, sy=wy*q;wx-=sx;wy-=sy;roll(sx,sy);}
    el.style.transform=`translate(${x}px,${y}px)`;el.classList.toggle('down',!!press);
    if(field&&!field.el.isConnected)ask(null);
    loop=requestAnimationFrame(step);
  }

  /* ---------- what it does ---------- */
  const flush=()=>{const mx=dx, my=dy;dx=dy=0;go(mx,my);};
  function down(){
    show();flush();if(press)up();const to=at();hover(to);if(!to)return;press={to};ask(null);
    const bar=to.closest('input[type=range]');if(bar&&!bar.disabled){slide=bar;return slideTo();}
    fire(to,'pointerdown');fire(to,'mousedown');
  }
  function slideTo(){
    const b=slide.getBoundingClientRect(), lo=+(slide.min||0), hi=+(slide.max||100), was=slide.value;
    slide.value=lo+(hi-lo)*clamp((x-b.left-8)/(b.width-16),0,1);if(slide.value!==was)slide.dispatchEvent(new Event('input',{bubbles:true}));
  }
  function up(){
    if(!press)return;flush();const {to}=press, held=grab;press=null;
    if(slide){slide.dispatchEvent(new Event('change',{bubbles:true}));slide=null;return;}
    const end=held||at();fire(end,'pointerup');fire(end,'mouseup');if(held){grab=null;fire(held,'lostpointercapture');}
    let hit=end;while(hit&&!hit.contains(to))hit=hit.parentElement;if(!hit||!hit.isConnected||hit.closest('button:disabled,input:disabled,select:disabled'))return;
    const put=hit.closest('select,textarea,input');if(put&&(put.tagName!=='INPUT'||TEXT.test(put.type)||put.type==='file'))return ask(put);
    fire(hit,'click',{detail:1});
  }
  function roll(sx,sy){
    const to=at();if(!to||!fire(to,'wheel',{deltaX:sx,deltaY:sy,deltaMode:0}))return;
    const room=(e,far,see,pos,v)=>e[far]-e[see]>1&&(v>0?e[pos]+e[see]<e[far]-1:e[pos]>0), may=(e,axis)=>e===document.scrollingElement||/auto|scroll/.test(getComputedStyle(e)[axis]);
    for(let e=to;e;e=e.parentElement){
      const v=sy&&may(e,'overflowY')&&room(e,'scrollHeight','clientHeight','scrollTop',sy), h=sx&&may(e,'overflowX')&&room(e,'scrollWidth','clientWidth','scrollLeft',sx);
      if(v||h){e.scrollBy({left:h?sx:0,top:v?sy:0,behavior:'instant'});return;}
    }
  }

  /* ---------- lists and words ----------
     A list can only be opened by a real press, and there are no keys to type with. Both go to the phone that clicked. */
  let who=null;
  const nameOf=e=>(e.getAttribute('aria-label')||e.labels?.[0]?.textContent||e.placeholder||'').replace(/\s+/g,' ').trim().slice(0,80);
  function ask(e){if(!e&&!field)return;field=e?{el:e,who}:null;from=e?.tagName==='SELECT'?Math.floor(Math.max(0,e.selectedIndex)/PAGE)*PAGE:0;if(field&&e.tagName!=='SELECT')e.focus({preventScroll:true});o.changed();}
  function fieldFor(p){
    if(!field||field.who!==p)return null;const e=field.el, label=nameOf(e);
    if(e.tagName==='SELECT')return {kind:'pick',label,from,all:e.options.length,at:e.selectedIndex,list:[...e.options].slice(from,from+PAGE).map(q=>q.textContent.trim().slice(0,48))};
    return e.type==='file'?{kind:'no',label}:{kind:e.type==='password'?'password':'text',label,v:e.type==='password'?'':String(e.value).slice(0,300),max:e.maxLength>0?e.maxLength:300};
  }
  function answer(p,d){
    if(!field||field.who!==p)return;const e=field.el, say=k=>e.dispatchEvent(new Event(k,{bubbles:true}));
    if(!e.isConnected||e.disabled)return ask(null);
    if(e.tagName==='SELECT'){
      if(Number.isInteger(d.from)&&d.from>=0&&d.from<e.options.length){from=d.from-d.from%PAGE;return o.changed();}
      if(Number.isInteger(d.i)&&e.options[d.i]&&!e.options[d.i].disabled&&e.selectedIndex!==d.i){e.selectedIndex=d.i;ask(null);say('input');say('change');return;}
      return ask(null);
    }
    if(typeof d.v==='string'&&e.type!=='file'){const v=d.v.slice(0,e.maxLength>0?e.maxLength:300);if(e.value!==v){e.value=v;say('input');field.typed=true;}}
    if(d.done){if(field.typed)say('change');ask(null);if(e.isConnected)e.blur();}
  }
  return {
    // One phone's hand on it. `p` is that phone, so only the one that clicked on a list gets it.
    hand:p=>LINK.mouse({
      move:(a,b)=>{who=p;show();const k=innerWidth/900;dx+=a*k;dy+=b*k;},
      scroll:(a,b)=>{who=p;show();const k=innerHeight/420;wx-=a*k;wy-=b*k;},
      down:()=>{who=p;down();}, up
    }),
    show,hide,field:fieldFor,answer,get on(){return on;}
  };
}
if(typeof module!=='undefined')module.exports={makeCursor};
