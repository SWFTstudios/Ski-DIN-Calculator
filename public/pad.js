/* The page a phone opens when it scans the big screen: a controller, without the game's 3D. It sends its thumbs through link.js.
   If you play on this phone too, your rider comes along. */
{
const $=id=>document.getElementById(id), read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}, NAME='laps-pad-name', KEY='laps-pad-key';
let me=read('laps-v1'), code='', wire=null, direct=null, status={state:'',seat:null}, lit=false, state='';
const keep=(k,v)=>{try{localStorage.setItem(k,v);}catch{}}, kept=k=>{try{return localStorage.getItem(k)||'';}catch{return '';}};
const name=()=>($('name').value.trim()||kept(NAME)||me?.name||'').slice(0,16);
// One key a phone, so it gets its own rider back after a lock or a reload.
let key=kept(KEY);if(!/^[0-9a-f]{24}$/.test(key))keep(KEY,key=LINK.key());
const hello=()=>({t:'pad',key,name:name(),...me?.ready?{own:true,sport:me.sport,goofy:!!me.goofy,poles:!!(me.poles??me.disc!=='park'),look:{jacket:me.jacket,pants:me.pants,helmet:me.helmet,skin:me.skin,kit:me.kit,wear:me.wear}}:{}});
const WHY={full:'That screen already has all the phones it can take.',gone:'That code has run out. Use the one on the screen now.',moved:'This controller is open in another tab.'};

function show(){
  const q=status.seat, at=!wire?'code':q&&status.state==='edit'&&window.PADEDIT?'edit':q&&status.state!=='away'?status.state==='ride'?'play':'lobby':'wait';
  if(document.body.dataset.at!==at){document.body.dataset.at=at;lift();}
  document.body.classList.toggle('far',state!=='in'||!lit);
  if(q)document.body.style.setProperty('--c',/^#[0-9a-f]{6}$/i.test(q.colour)?q.colour:'#f2b84b');
  if(at==='edit')PADEDIT.show(status.all,d=>wire?.say({t:'say',d:{...d,do:'edit'}})); // the replay editor's pad, from padedit.js
  $('who').textContent=q?.name||'';$('hello').textContent=!q?'':status.solo?'You’re connected':q.name==='Player '+q.n?`You are player ${q.n}`:`${q.name}, you are player ${q.n}`;$('look').textContent=q?.look||'';$('sport').textContent=q?.sport==='board'?'Riding a snowboard. Swap to skis':'Riding skis. Swap to a snowboard';
  const lobby=status.state==='lobby';for(const el of [$('sport'),$('rename'),$('look').parentElement])el.hidden=!lobby;
  $('go').textContent=lobby?'Drop in':status.state==='paused'?'Ride on':'Ride again';
  const [title,text]=state!=='in'?['Connecting…','']:!lit?['Waiting for the big screen','Open Split screen on it again.']:status.state?['You’re next','You get a rider on the next run. Four can ride at once.']:['Connecting…',''];
  const solo=lit&&state==='in'&&status.solo&&!q, away=solo?false:q&&status.state==='away';
  $('waitTitle').textContent=solo?'Someone is riding':away?'You’re connected':title;$('waitText').textContent=solo?'Share the screen and ride together.':away?'Open the mountain on the big screen to ride.':text;$('together').hidden=!solo||status.state==='away';
  const kit=JSON.stringify(q?status.kit:[]);if($('kit').was!==kit){$('kit').was=kit;$('kit').replaceChildren(...JSON.parse(kit).map(([what,name])=>{const b=document.createElement('button');b.dataset.do='kit';b.dataset.what=what;b.textContent=name;return b;}));}
}
function leave(why){wire?.close();wire=null;direct?.close();direct=null;status={state:'',seat:null};$('why').textContent=why||'';show();}
async function line(){ // the quick way, when both are on the same wifi
  direct?.close();direct=null;if(!LINK.can())return;
  try{const d=await LINK.call(m=>wire?.say({t:'say',d:m}));if(wire&&lit)direct=d;else d.close();}catch{}
}
function connect(c){
  leave();code=c;history.replaceState(null,'','#'+c);
  wire=LINK.wire(c,hello,{
    word:m=>{
      if(m.t==='you'){lit=!!m.lit;if(lit)line();}
      else if(m.t==='lit'){lit=true;line();}
      else if(m.t==='dark'){lit=false;}
      else if(m.t==='say'&&m.d){if(typeof m.d.rtc==='string')direct?.answer(m.d.rtc);else if(typeof m.d.state==='string'){status={all:m.d,state:m.d.state,solo:!!m.d.solo,kit:Array.isArray(m.d.kit)?m.d.kit.slice(0,4):[],seat:m.d.seat&&typeof m.d.seat==='object'?m.d.seat:null};lit=true;}}
      show();
    },
    state:(s,why)=>{state=s;if(s==='over')return leave(WHY[why]);show();}
  });
  show();awake();
}
let wake=null;async function awake(){try{wake=await navigator.wakeLock?.request('screen');}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){lift();}else if(wire)awake();});

/* ---------- thumbs ---------- */
const s={x:0,y:0,hx:0,hy:0,held:false,lost:false,taps:0};let n=0, fresh=true, sentAt=0, wiredAt=0;
function pads(el,i){
  let id=null;const knob=el.querySelector('i');
  const move=e=>{
    const r=el.getBoundingClientRect(), dx=e.clientX-r.left-r.width/2, dy=e.clientY-r.top-r.height/2, reach=r.width*.34;
    const [x,y]=thumbAxes(dx,dy,reach,i?'normal':me?.steering);
    if(i){s.hx=x;s.hy=y;}else{s.x=x;s.y=y;}
    knob.style.transform=`translate(${x*reach*.77}px,${-y*reach*.77}px)`;fresh=true;
  };
  const up=lost=>{if(id===null)return;id=null;el.classList.remove('on');knob.style.transform='';if(i){s.hx=s.hy=0;s.held=false;s.lost=lost;}else s.x=s.y=0;fresh=true;send();};
  el.onpointerdown=e=>{if(id!==null||e.button!==0)return;e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id);}catch{}el.classList.add('on');if(i){s.held=true;s.lost=false;s.taps++;}move(e);send();};
  el.onpointermove=e=>{if(e.pointerId===id)move(e);};
  el.onpointerup=e=>{if(e.pointerId===id)up(false);};
  el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===id)up(true);};
  el.oncontextmenu=e=>e.preventDefault();
  return ()=>up(true);
}
const lifts=[pads($('stick'),0),pads($('hop'),1)], lift=()=>lifts.forEach(f=>f());
/* Every change goes out at once, at most 60 times a second straight to the screen or 30 through the server, and again a few times a second so
   a lost one is soon made good. */
function send(){
  if(!wire||document.body.dataset.at!=='play')return;
  const now=performance.now(), quick=direct?.open, busy=s.held||s.x||s.y;
  if(now-sentAt<(fresh?quick?15:33:busy?120:400))return;
  const b=LINK.pack(++n,s);sentAt=now;fresh=false;
  if(quick)direct.send(b);
  if(!quick||now-wiredAt>1000){wiredAt=now;wire.say(b);}
}
(function beat(){send();requestAnimationFrame(beat);})();

/* ---------- buttons ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset;
  if(d.do==='lobbyName'){leave();$('name').focus();return;}
  wire?.say({t:'say',d:{do:d.do,...d.what?{what:d.what}:{},...d.by?{by:+d.by}:{}}});
});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false}); // iPhone only
$('codeForm').onsubmit=e=>{e.preventDefault();const c=LINK.tidy($('code').value);if(!LINK.good(c)){$('why').textContent='Codes are six letters and numbers.';return;}keep(NAME,name());document.activeElement?.blur();connect(c);};
$('name').value=kept(NAME)||me?.name||'';
function start(){const c=LINK.tidy(location.hash.slice(1));if(!LINK.good(c)){show();return;}$('code').value=c;if(c!==code||!wire)connect(c);}
addEventListener('hashchange',start);start();
}
