/* The phone as an editing pad for the film on the big screen: swipe to move through it, tap to cut it, drop an effect or change the look.
   pad.js hands over what the editor says (`d`) and a way to answer. */
window.PADEDIT=(()=>{
  const el=document.getElementById('edit'), clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
  const HITS=[['jolt','Jolt'],['punch','Zoom punch'],['flash','Flash'],['glitch','Glitch'],['whip','Whip'],['rumble','Rumble']],
    LOOK=[['natural','Natural'],['film','Film'],['dusk','Dusk'],['mono','Mono'],['vhs','VHS'],['fisheye','Fisheye'],['super8','Super 8'],['night','Night vision'],['pixel','8-bit'],['sun','Bluebird'],['shade','In the shade'],['storm','Storm day'],['city','City'],['pop','Crisp'],['cine','Blockbuster'],['faded','Faded']],
    PRO=[['hype','♪ Full send'],['cinema','♪ Cinematic'],['chill','♪ Good day'],['street','♪ Cold steel'],['night','♪ Night lap']],
    MIX=[['buddy','Follow cam'],['tape','VHS session'],['skate','Fisheye'],['hype','Hype edit'],['movie','Ski movie'],['shift','Night shift'],['park','Park session'],['powder','Backcountry'],['street','Street part'],['moment','Best trick'],['raw','Raw run']];
  let say=()=>{}, now=null, page='hit', built=false, owed=0, sentAt=0, ahead=null;
  const row=(kind,list)=>list.map(([k,n])=>`<button data-a="${kind}" data-v="${k}">${n}</button>`).join('');
  function build(){
    built=true;el.innerHTML=`<header><b id="edTime"></b><span><button data-a="undo" id="edUndo">Undo</button><button data-a="redo" id="edRedo">Redo</button><button data-do="point">Trackpad</button></span></header>
      <div id="edJog" role="slider" aria-label="Swipe to move through the film" tabindex="0"><canvas></canvas><p>Swipe to move through the film</p></div>
      <div class="go"><button data-a="prev" aria-label="Cut before">⏮</button><button data-a="play" class="main" id="edPlay">Play</button><button data-a="next" aria-label="Next cut">⏭</button></div>
      <div class="go"><button data-a="split">Split</button><button data-a="start">Trim start</button><button data-a="end">Trim end</button><button data-a="remove">Delete</button></div>
      <div class="tabs" role="group" aria-label="Tools">${[['hit','Effects'],['look','Looks'],['mix','Edits']].map(([k,n])=>`<button data-page="${k}">${n}</button>`).join('')}</div><div id="edTools"></div>`;
    el.addEventListener('click',e=>{const b=e.target.closest('button');if(!b||b.dataset.do)return;if(b.dataset.page){page=b.dataset.page;tools();return;}navigator.vibrate?.(8);say({a:b.dataset.a,...b.dataset.v?{v:b.dataset.v}:{}});});
    const jog=document.getElementById('edJog');let id=null, x=0, last=0, speed=0;
    const push=()=>{const t=performance.now();if(!owed||t-sentAt<60)return;sentAt=t;say({a:'scrub',v:+owed.toFixed(2)});owed=0;};
    // A quick swipe goes further than a slow one, so one thumb reaches both the exact frame and the other end.
    const by=(dx,dt)=>{const fast=Math.abs(dx)/Math.max(8,dt), s=-dx*.012*(1+Math.min(7,fast*fast*2.2));owed+=s;ahead={t:Math.max(0,Math.min(now.total,(ahead?.t??now.t)+s)),at:performance.now()};draw();push();};
    jog.onpointerdown=e=>{if(id!==null)return;id=e.pointerId;jog.setPointerCapture(id);x=e.clientX;last=e.timeStamp;speed=0;};
    jog.onpointermove=e=>{if(e.pointerId!==id)return;const dx=e.clientX-x, dt=e.timeStamp-last;if(!dx)return;x=e.clientX;last=e.timeStamp;by(dx,dt);};
    jog.onpointerup=jog.onpointercancel=e=>{if(e.pointerId!==id)return;id=null;sentAt=0;push();};
    jog.onkeydown=e=>{const w={ArrowLeft:-.1,ArrowRight:.1}[e.key];if(w){e.preventDefault();say({a:'scrub',v:e.shiftKey?w*10:w});}};
    setInterval(push,70);tools();
  }
  function tools(){
    document.getElementById('edTools').innerHTML=page==='hit'?`${row('hit',HITS)}<button data-a="unhit" id="edOff" hidden>Remove</button>`:page==='look'?row('look',LOOK):row('pro',PRO)+row('mix',MIX);
    el.querySelectorAll('[data-page]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.page===page));mark();
  }
  function mark(){el.querySelectorAll('[data-a=look]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.v===now?.look));const off=document.getElementById('edOff');if(off){off.hidden=!now?.lit;}}
  // The film as a strip that slides under a fixed line, with every cut and effect on it.
  function draw(){
    const c=el.querySelector('canvas'), k=Math.min(3,devicePixelRatio||1), w=Math.round(c.clientWidth*k), h=Math.round(c.clientHeight*k);if(!w||!now)return;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
    const g=c.getContext('2d'), px=34*k, t=ahead&&performance.now()-ahead.at<500?ahead.t:now.t, X=s=>w/2+(s-t)*px, top=h*.2, tall=h*.6;g.clearRect(0,0,w,h);
    now.cuts.forEach((a,i)=>{const b=now.cuts[i+1]??now.total, on=t>=a&&t<b;g.fillStyle=on?'#ceff29':'#3a454b';g.beginPath();g.roundRect(X(a)+k,top,Math.max(k,X(b)-X(a)-2*k),tall,5*k);g.fill();});
    g.fillStyle='#fff';for(const s of now.hits){g.beginPath();g.arc(X(s),top+tall+9*k,4*k,0,7);g.fill();}
    g.fillRect(w/2-1.5*k,0,3*k,h);const text=clock(t)+' / '+clock(now.total), at=document.getElementById('edTime');if(at.textContent!==text)at.textContent=text;
  }
  function show(d,send){
    if(!d||!Array.isArray(d.cuts)||!Number.isFinite(d.t))return;say=send;now={...d,hits:Array.isArray(d.hits)?d.hits:[],total:+d.total||0};if(!built)build();
    document.getElementById('edPlay').textContent=d.playing?'Pause':'Play';document.getElementById('edUndo').disabled=!d.undo;document.getElementById('edRedo').disabled=!d.redo;el.classList.toggle('wait',!!d.wait);mark();draw();
  }
  addEventListener('resize',()=>{if(built&&now)draw();});
  return {show};
})();
