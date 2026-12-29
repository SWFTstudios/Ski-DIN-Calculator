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

// Only plain words and numbers from the screen, whoever sent them.
const word=(v,n=120)=>typeof v==='string'?v.slice(0,n):'';
const tidyPad=p=>p&&typeof p==='object'?{on:p.on==='foot'?'foot':'ride',acts:(Array.isArray(p.acts)?p.acts:[]).filter(Array.isArray).slice(0,3).map(a=>[word(a[0],160),word(a[1]),word(a[2],20),...Number.isInteger(a[3])?[a[3]]:[]]),balls:Number.isInteger(p.balls)?p.balls:null,run:!!p.run,held:!!p.held,free:p.free!==false}:null;
const tidyList=l=>l&&typeof l==='object'&&Array.isArray(l.list)?{title:word(l.title),bye:word(l.bye)||'Close',list:l.list.filter(Array.isArray).slice(0,16).map(a=>[word(a[0]),word(a[1],12)])}:null;
const acts=FOOTPAD.make($('acts'),{press:what=>wire?.say({t:'say',d:{do:'act',what}}),buzz:ms=>navigator.vibrate?.(ms)});
$('moreOpen').innerHTML=FOOTPAD.svg('view')+'<span>Camera</span>';
function menu(open){$('more').hidden=!open;$('moreOpen').setAttribute('aria-expanded',!!open);if(open)lift();}
$('moreOpen').onclick=()=>menu(true);$('moreShut').onclick=()=>menu(false);$('list').onclick=e=>{const i=e.target.closest('[data-say]')?.dataset.say;if(i!==undefined){navigator.vibrate?.(8);wire?.say({t:'say',d:{do:'say',i:+i}});}};
let cal=null; // the calibration, while it is open
function show(){
  const q=status.seat, at=!wire?'code':cal?'cal':q&&status.state==='edit'&&window.PADEDIT?'edit':q&&status.state!=='away'?status.state==='ride'?'play':'lobby':'wait';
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
  $('wipe').hidden=!(q&&status.wipe);
  const views=JSON.stringify(q?[status.view,status.views]:[]);if($('views').was!==views){$('views').was=views;$('views').replaceChildren(...(q?status.views:[]).map(([what,name])=>{const b=document.createElement('button');b.dataset.do='view';b.dataset.what=what;b.textContent=name;b.setAttribute('aria-pressed',what===status.view);return b;}));}
  const pad=q?status.pad||{on:'ride',acts:[],balls:null,free:true}:null, on=pad?.on||'ride';if(document.body.dataset.on!==on){document.body.dataset.on=on;lift();$('stickName').textContent=on==='foot'?'Walk':'Steer';$('north').textContent=on==='foot'?'':'Push';$('south').textContent=on==='foot'?'':'Brake';}
  acts.draw(cal?null:pad);
  const l=at==='play'&&status.list||null, words=JSON.stringify(l);if($('list').was!==words){$('list').was=words;$('list').hidden=!l;if(l){const h=document.createElement('header'), n=document.createElement('b'), x=document.createElement('button');lift();n.textContent=l.title;x.textContent=l.bye;x.dataset.say=-1;h.append(n,x);
    $('list').replaceChildren(h,...l.list.map(([t,m],i)=>{const b=document.createElement('button');b.dataset.say=i;b.dataset.mood=m||'';b.textContent=t;return b;}));$('list').scrollTop=0;}}
  if(at!=='play')menu(false);
}
function leave(why){cal=null;wire?.close();wire=null;direct?.close();direct=null;status={state:'',seat:null};$('why').textContent=why||'';show();}
async function line(){ // the quick way, when both are on the same wifi
  direct?.close();direct=null;if(!LINK.can())return;
  try{const d=await LINK.call(m=>wire?.say({t:'say',d:m}),d=>{if(d?.feel)feel(d.feel);});if(wire&&lit)direct=d;else d.close();}catch{}
}
function connect(c){
  leave();code=c;history.replaceState(null,'','#'+c);
  wire=LINK.wire(c,hello,{
    word:m=>{
      if(m.t==='you'){lit=!!m.lit;if(lit)line();}
      else if(m.t==='lit'){lit=true;line();}
      else if(m.t==='dark'){lit=false;}
      else if(m.t==='say'&&m.d){if(m.d.feel){feel(m.d.feel);return;}if(typeof m.d.rtc==='string')direct?.answer(m.d.rtc);else if(typeof m.d.state==='string'){status={all:m.d,state:m.d.state,solo:!!m.d.solo,kit:Array.isArray(m.d.kit)?m.d.kit.slice(0,4):[],view:m.d.view,wipe:!!m.d.wipe,pad:tidyPad(m.d.pad),list:tidyList(m.d.list),views:Array.isArray(m.d.views)?m.d.views.filter(v=>Array.isArray(v)&&v.length===2).slice(0,6):[],seat:m.d.seat&&typeof m.d.seat==='object'?m.d.seat:null};lit=true;}}
      show();
    },
    state:(s,why)=>{state=s;if(s==='over')return leave(WHY[why]);show();}
  });
  show();awake();
}
let wake=null;async function awake(){try{wake=await navigator.wakeLock?.request('screen');}catch{}}
document.addEventListener('visibilitychange',()=>{if(document.hidden){lift();}else if(wire)awake();});

/* What the snow does, from rumble.js on the big screen. Android phones vibrate. No browser on an iPhone may, so there you only see it:
   the pop pad fills as the pop charges, and lights up when it is time to let go. */
let hum=0, humAt=-1e9, humming=0, knocked=0;
function feel(f){
  const n=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,v)):0, el=$('hop');
  hum=n(f.h,4);humAt=performance.now();el.style.setProperty('--charge',n(f.c,10)/10);el.classList.toggle('now',!!f.n);
  const k=n(f.k,450);if(k){knocked=humAt+k;navigator.vibrate?.(k);}
  if(hum&&!humming)humming=setInterval(buzz,200);
}
function buzz(){
  const t=performance.now();if(!hum||t-humAt>2500||document.body.dataset.at!=='play'){clearInterval(humming);humming=0;hum=0;if(t>knocked)navigator.vibrate?.(0);return;}
  if(t<knocked)return;const ms=3+hum*5;navigator.vibrate?.([ms,50-ms,ms,50-ms,ms,50-ms,ms]); // short ticks: more of each second for rougher snow
}
/* ---------- thumbs ---------- */
const s={x:0,y:0,hx:0,hy:0,held:false,lost:false,taps:0,tx:0,ty:0,turn:false};let n=0, fresh=true, sentAt=0, wiredAt=0;
/* What calibration keeps on this phone, once for each way of holding it. For each thumb: where it rests (`c`, away from the middle of the pad)
   and how far it goes left, right, up and down (`r`), all as parts of the pad's width. */
const CAL='laps-pad-cal', REACH=.34, grip=()=>matchMedia('(orientation:landscape)').matches?'wide':'tall', num=(v,lo,hi,or)=>typeof v==='number'&&v>=lo&&v<=hi?v:or;
const tidyFit=f=>[0,1].map(i=>({c:[0,1].map(k=>num(f?.[i]?.c?.[k],-.3,.3,0)),r:[0,1,2,3].map(k=>num(f?.[i]?.r?.[k],.1,.7,REACH))}));
const kept0=read(CAL)||{}, tune={feel:['soft','normal','quick'].includes(kept0.feel)?kept0.feel:me?.steering||'normal',tall:kept0.tall?tidyFit(kept0.tall):null,wide:kept0.wide?tidyFit(kept0.wide):null}, plain=tidyFit(null);
const fit=()=>cal?.fit||tune[grip()]||plain;
function place(){fit().forEach(({c},i)=>{const el=$(i?'hop':'stick');el.style.setProperty('--ox',c[0]);el.style.setProperty('--oy',c[1]);});}
function pads(el,i){
  let id=null;const knob=el.querySelector('i');
  const move=e=>{
    const r=el.getBoundingClientRect(), {c,r:far}=fit()[i], w=r.width, dx=e.clientX-r.left-w*(.5+c[0]), dy=e.clientY-r.top-w*(.5+c[1]), rx=far[dx<0?0:1]*w, ry=far[dy<0?2:3]*w;
    const [x,y]=thumbAxes(dx/rx,dy/ry,1,i?'normal':cal?.feel||tune.feel);
    if(i){s.hx=x;s.hy=y;}else{s.x=x;s.y=y;}
    knob.style.transform=`translate(${x*rx*.77}px,${-y*ry*.77}px)`;fresh=true;
  };
  const up=lost=>{if(id===null)return;id=null;el.classList.remove('on');knob.style.transform='';if(i){s.hx=s.hy=0;s.held=false;s.lost=lost;}else s.x=s.y=0;fresh=true;send();};
  el.onpointerdown=e=>{if(id!==null||e.button!==0)return;e.preventDefault();if(cal&&cal.step<3)return;id=e.pointerId;try{el.setPointerCapture(id);}catch{}el.classList.add('on');if(i){s.held=true;s.lost=false;s.taps++;if(!cal)navigator.vibrate?.(8);}move(e);send();};
  el.onpointermove=e=>{if(e.pointerId===id)move(e);};
  el.onpointerup=e=>{if(e.pointerId===id)up(false);};
  el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===id)up(true);};
  el.oncontextmenu=e=>e.preventDefault();
  return ()=>up(true);
}
const lifts=[pads($('stick'),0),pads($('hop'),1)], lift=()=>lifts.forEach(f=>f());
/* The camera pad. It sends how far the finger has slid in all, so nothing is lost on the way. */
{
  const el=$('track');let id=null, x=0, y=0, far=0, at=0, tapped=-1e9;
  const up=()=>{if(id===null)return;id=null;el.classList.remove('on');s.turn=false;fresh=true;send();};lifts.push(up);
  el.onpointerdown=e=>{if(id!==null||e.button!==0||cal)return;e.preventDefault();id=e.pointerId;try{el.setPointerCapture(id);}catch{}el.classList.add('on');x=e.clientX;y=e.clientY;far=0;at=e.timeStamp;s.turn=true;fresh=true;};
  el.onpointermove=e=>{if(e.pointerId!==id)return;const dx=e.clientX-x, dy=e.clientY-y;x=e.clientX;y=e.clientY;far+=Math.hypot(dx,dy);s.tx+=dx;s.ty+=dy;fresh=true;};
  el.onpointerup=e=>{if(e.pointerId!==id)return;up();if(far>10||e.timeStamp-at>250)tapped=-1e9;else if(e.timeStamp-tapped<400){tapped=-1e9;navigator.vibrate?.(8);wire?.say({t:'say',d:{do:'centre'}});}else tapped=e.timeStamp;};
  el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===id)up();};el.oncontextmenu=e=>e.preventDefault();
}
/* The strip above it wipes the goggles in first person: rub it side to side. */
{
  const el=$('wipe');let id=null, x=0, rub=null;
  const wipe=()=>{navigator.vibrate?.([10,30,10]);wire?.say({t:'say',d:{do:'wipe'}});el.classList.add('done');setTimeout(()=>el.classList.remove('done'),500);};
  const up=()=>{id=null;el.classList.remove('on');};lifts.push(up);
  el.onpointerdown=e=>{if(id!==null||e.button!==0||cal)return;id=e.pointerId;try{el.setPointerCapture(id);}catch{}el.classList.add('on');x=e.clientX;rub=LINK.rub(wipe);};
  el.onpointermove=e=>{if(e.pointerId!==id)return;rub(e.clientX-x,e.timeStamp);x=e.clientX;};
  el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{if(e.pointerId===id)up();};
  el.onclick=e=>{if(e.detail===0)wipe();}; // a keyboard or a screen reader can't rub
  el.oncontextmenu=e=>e.preventDefault();
}
/* ---------- calibration ----------
   Rest, reach, feel: the same three steps, with the same names, as for a controller (controlsui.js). */
const SIDES=8;
// The same words as SETUPS.STEERING, which this small page doesn't load.
const FEELS={soft:'Precise: half a push gives about a quarter of a turn. Best for lining up a rail or holding a straight line.',normal:'Balanced: half a push gives a little over a third of a turn. A good start for everyone.',quick:'Quick: half a push already gives more than half a turn. Best for fast carves, but it wanders more easily.'};
function calibrate(){
  if(!wire||cal)return;const riding=status.state==='ride'&&document.body.dataset.at==='play';lift();
  if(riding)wire.say({t:'say',d:{do:'pause'}});
  cal={riding,feel:tune.feel};step(tune[grip()]?0:1);
}
function step(n){
  lift();clearTimeout(cal.next);cal.step=n;cal.grip=grip();cal.touch=new Map();cal.done=[false,false];
  if(n===1)cal.fit=tidyFit(null);
  if(n===2)cal.ext=[0,1].map(()=>({r:[0,0,0,0],seen:0}));
  drawCal();show();
}
function closeCal(save){
  if(save){tune.feel=cal.feel;tune[cal.grip]=cal.fit||tune[cal.grip];keep(CAL,JSON.stringify(tune));}
  const back=cal.riding;clearTimeout(cal.next);for(const t of cal.touch.values())clearTimeout(t.timer);lift();cal=null;drawCal();show();
  if(back&&status.state==='paused')wire?.say({t:'say',d:{do:'go'}});
}
function drawCal(){
  const n=cal?.step, b=(k,t,main)=>`<button data-cal="${k}"${main?' class="main"':''}>${t}</button>`;
  $('cal').innerHTML=!cal?'':n===0?`<h2 id="calTitle">Calibrated</h2><p>The pads fit your thumbs.</p>${b('done','Done',1)}${b('again','Calibrate again')}${b('reset','Reset')}`:
    `<small>Step ${n} of 3</small><h2 id="calTitle">${['','Rest your thumbs','Push both sticks all the way round','How should steering feel?'][n]}</h2>`+
    (n===1?`<p role="status">Hold the phone the way you play and keep both thumbs still.</p>${b('next','Skip')}${b('cancel','Cancel')}`:
     n===2?`<p role="status">Slide each thumb in a big circle, as far as is comfortable.</p>${b('next','Next',1)}${b('over','Start over')}`:
     `<div class="feel">${[['soft','Precise'],['normal','Balanced'],['quick','Quick']].map(([k,t])=>`<button data-feel="${k}" aria-pressed="${cal.feel===k}">${t}</button>`).join('')}</div><p role="status">${FEELS[cal.feel]}</p><p>A full push turns just as hard in all three. Try the sticks, and change it any time.</p>${b('done','Done',1)}${b('over','Start over')}`);
  [$('stick'),$('hop')].forEach((el,i)=>{
    el.classList.toggle('ok',!!cal?.done[i]);el.querySelectorAll('u').forEach(u=>u.remove());
    if(n===2)for(let k=0;k<SIDES;k++){const u=document.createElement('u'), a=k/SIDES*2*Math.PI;u.style.left=50+Math.cos(a)*44+'%';u.style.top=50+Math.sin(a)*44+'%';el.append(u);}
  });
  place();
}
function measured(i){
  if(cal.done[i])return;cal.done[i]=true;$(i?'hop':'stick').classList.add('ok');navigator.vibrate?.(12);
  if(cal.done[0]&&cal.done[1])cal.next=setTimeout(()=>next(),700);
}
function next(){
  clearTimeout(cal.next);
  if(cal.step===2)cal.fit.forEach((f,i)=>{if(cal.done[i])f.r=cal.ext[i].r.map(v=>Math.max(.14,Math.min(.6,v*.92)));}); // a full push comes just before the thumb runs out
  step(cal.step+1);
}
// A thumb rests where it wants, on the pad or beside it, so each half of the screen listens for its own.
const spot=(e,i)=>{const r=$(i?'hop':'stick').getBoundingClientRect();return [(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.width-.5];};
function rest(t){clearTimeout(t.timer);t.timer=setTimeout(()=>{if(cal?.step!==1)return;const d=Math.hypot(...t.at), k=d>.28?.28/d:1;cal.fit[t.i].c=t.at.map(v=>v*k);place();measured(t.i);},800);}
addEventListener('pointerdown',e=>{
  if(!cal||cal.step!==1&&cal.step!==2||e.target.closest('#cal'))return;e.preventDefault();
  const i=e.clientX<innerWidth/2?0:1, t={i,at:spot(e,i),x:e.clientX,y:e.clientY};if([...cal.touch.values()].some(o=>o.i===i))return;
  cal.touch.set(e.pointerId,t);if(cal.step===1)rest(t);else reach(t);
});
addEventListener('pointermove',e=>{
  const t=cal?.touch.get(e.pointerId);if(!t)return;t.at=spot(e,t.i);
  if(cal.step===2)reach(t);else if(!cal.done[t.i]&&Math.hypot(e.clientX-t.x,e.clientY-t.y)>12){t.x=e.clientX;t.y=e.clientY;rest(t);}
});
for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{const t=cal?.touch.get(e.pointerId);if(!t)return;clearTimeout(t.timer);cal.touch.delete(e.pointerId);});
function reach(t){
  const {c}=cal.fit[t.i], x=t.at[0]-c[0], y=t.at[1]-c[1], m=cal.ext[t.i];if(Math.hypot(x,y)<.14)return;
  m.r=[Math.max(m.r[0],-x),Math.max(m.r[1],x),Math.max(m.r[2],-y),Math.max(m.r[3],y)];
  const k=(Math.round(Math.atan2(y,x)/(2*Math.PI)*SIDES)+SIDES)%SIDES;m.seen|=1<<k;$(t.i?'hop':'stick').querySelectorAll('u')[k]?.classList.add('lit');
  if(m.seen===(1<<SIDES)-1)measured(t.i);
}
matchMedia('(orientation:landscape)').addEventListener('change',()=>{if(cal)step(cal.step===0&&tune[grip()]?0:1);else place();}); // the thumbs sit elsewhere now
$('calOpen').onclick=$('calLobby').onclick=()=>{menu(false);calibrate();};
$('cal').onclick=e=>{
  const b=e.target.closest('button');if(!b||!cal)return;const {cal:k,feel}=b.dataset;
  if(feel){cal.feel=feel;$('cal').querySelectorAll('[data-feel]').forEach(o=>o.setAttribute('aria-pressed',o===b));$('cal').querySelector('[role=status]').textContent=FEELS[feel];}
  else if(k==='next')next();else if(k==='over'||k==='again')step(1);else if(k==='done')closeCal(cal.step===3);else if(k==='cancel')closeCal(false);
  else if(k==='reset'){tune[cal.grip]=null;tune.feel=me?.steering||'normal';keep(CAL,JSON.stringify(tune));closeCal(false);}
};
place();
/* Every change goes out at once, at most 60 times a second straight to the screen or 30 through the server, and again a few times a second so
   a lost one is soon made good. */
function send(){
  if(!wire||document.body.dataset.at!=='play')return;
  const now=performance.now(), quick=direct?.open, busy=s.held||s.turn||s.x||s.y;
  if(now-sentAt<(fresh?quick?15:33:busy?120:400))return;
  const b=LINK.pack(++n,s);sentAt=now;fresh=false;
  if(quick)direct.send(b);
  if(!quick||now-wiredAt>1000){wiredAt=now;wire.say(b);}
}
(function beat(){send();requestAnimationFrame(beat);})();

/* ---------- buttons ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset;if(['restart','view'].includes(d.do))menu(false);
  if(d.do==='lobbyName'){leave();$('name').focus();return;}
  wire?.say({t:'say',d:{do:d.do,...d.what?{what:d.what}:{},...d.by?{by:+d.by}:{}}});
});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false}); // iPhone only
$('codeForm').onsubmit=e=>{e.preventDefault();const c=LINK.tidy($('code').value);if(!LINK.good(c)){$('why').textContent='Codes are six letters and numbers.';return;}keep(NAME,name());document.activeElement?.blur();connect(c);};
$('name').value=kept(NAME)||me?.name||'';
function start(){const c=LINK.tidy(location.hash.slice(1));if(!LINK.good(c)){show();return;}$('code').value=c;if(c!==code||!wire)connect(c);}
addEventListener('hashchange',start);start();
}
