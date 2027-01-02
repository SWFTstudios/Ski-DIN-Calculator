/* The page a phone opens when it scans the big screen: a controller, without the game's 3D. It sends its thumbs through link.js.
   If you play on this phone too, your rider comes along. */
{
const $=id=>document.getElementById(id), read=k=>{try{return JSON.parse(localStorage.getItem(k));}catch{return null;}}, NAME='laps-pad-name', KEY='laps-pad-key';
let me=read('laps-v1'), code='', wire=null, direct=null, status={state:'',seat:null}, lit=false, met=false, state='';
const keep=(k,v)=>{try{localStorage.setItem(k,v);}catch{}}, kept=k=>{try{return localStorage.getItem(k)||'';}catch{return '';}};
const name=()=>($('name').value.trim()||kept(NAME)||me?.name||'').slice(0,16);
// One key a phone, so it gets its own rider back after a lock or a reload.
let key=kept(KEY);if(!/^[0-9a-f]{24}$/.test(key))keep(KEY,key=LINK.key());
const hello=()=>({t:'pad',key,name:name(),...me?.ready?{own:true,sport:me.sport,goofy:!!me.goofy,poles:!!(me.poles??me.disc!=='park'),look:{jacket:me.jacket,pants:me.pants,helmet:me.helmet,skin:me.skin,kit:me.kit,wear:me.wear}}:{}});
const WHY={wrong:'No big screen has that code. Check each letter, or scan it.',full:'That screen already has all the phones it can take.',gone:'That code has run out. Use the one on the screen now.',moved:'This controller is open in another tab.'};

// Only plain words and numbers from the screen, whoever sent them.
const word=(v,n=120)=>typeof v==='string'?v.slice(0,n):'';
const tidyPad=p=>p&&typeof p==='object'?{on:p.on==='foot'?'foot':'ride',acts:(Array.isArray(p.acts)?p.acts:[]).filter(Array.isArray).slice(0,3).map(a=>[word(a[0],160),word(a[1]),word(a[2],20),...Number.isInteger(a[3])?[a[3]]:[]]),balls:Number.isInteger(p.balls)?p.balls:null,run:!!p.run,held:!!p.held,free:p.free!==false}:null;
const tidyList=l=>l&&typeof l==='object'&&Array.isArray(l.list)?{title:word(l.title),bye:word(l.bye)||'Close',list:l.list.filter(Array.isArray).slice(0,16).map(a=>[word(a[0]),word(a[1],12)])}:null;
const acts=FOOTPAD.make($('acts'),{press:what=>wire?.say({t:'say',d:{do:'act',what}}),buzz:ms=>navigator.vibrate?.(ms)});
$('moreOpen').innerHTML=FOOTPAD.svg('view')+'<span>Camera</span>';
function menu(open){$('more').hidden=!open;$('moreOpen').setAttribute('aria-expanded',!!open);if(open)lift();}
$('moreOpen').onclick=()=>menu(true);$('moreShut').onclick=()=>menu(false);$('list').onclick=e=>{const i=e.target.closest('[data-say]')?.dataset.say;if(i!==undefined){navigator.vibrate?.(8);wire?.say({t:'say',d:{do:'say',i:+i}});}};
let cal=null; // the calibration, while it is open
let byHand=false; // you asked for the trackpad yourself, where the screen didn't
const tidyGame=g=>g&&typeof g==='object'?{at:word(g.at,8),title:word(g.title),ask:(Array.isArray(g.ask)?g.ask:[]).slice(0,3).map(t=>word(t,240)),won:word(g.won),count:word(g.count),slip:(Array.isArray(g.slip)?g.slip:[]).filter(Array.isArray).slice(0,6).map(a=>[word(a[0],40),!!a[1]]),left:Number.isFinite(g.left)?g.left:null,of:+g.of||80,snow:Number.isFinite(g.snow)?g.snow:null,keys:(Array.isArray(g.keys)?g.keys:[]).filter(Array.isArray).slice(0,12).map(a=>[word(a[0],40),!!a[1]])}:null;
const tidyField=f=>f&&typeof f==='object'?{kind:word(f.kind,10),label:word(f.label),v:word(f.v,300),max:+f.max||300,from:+f.from||0,all:+f.all||0,at:+f.at,list:(Array.isArray(f.list)?f.list:[]).slice(0,40).map(t=>word(t,48))}:null;
const make=(tag,text,more)=>Object.assign(document.createElement(tag),{textContent:text||''},more);
/* A list or a text box you clicked on the big screen. It opens here, because only a real finger may open one there. */
let fieldWas='';
function drawField(f){
  const el=$('field'), id=JSON.stringify(f&&[f.kind,f.label,f.from,f.all,f.at,f.list]);el.hidden=!f;$('touch').hidden=!!f;if(id===fieldWas)return;fieldWas=id;if(!f){document.activeElement?.blur();el.replaceChildren();return;}
  const say=d=>wire?.say({t:'say',d:{do:'field',...d}}), head=make('header'), shut=make('button',f.kind==='pick'||f.kind==='no'?'Close':'Done');shut.type='button';shut.onclick=()=>say({done:true});head.append(make('b',f.label),shut);
  if(f.kind==='pick'){
    const list=make('div');list.className='list';f.list.forEach((t,i)=>{const b=make('button',t);b.setAttribute('aria-pressed',f.from+i===f.at);b.onclick=()=>say({i:f.from+i});list.append(b);});
    const turn=(t,to)=>{const b=make('button',t);b.onclick=()=>say({from:to});return b;};if(f.from>0)list.prepend(turn('Earlier ones',f.from-40));if(f.from+f.list.length<f.all)list.append(turn('More',f.from+40));
    el.replaceChildren(head,list);el.scrollTop=0;list.querySelector('[aria-pressed=true]')?.scrollIntoView({block:'center'});
  }else if(f.kind==='no')el.replaceChildren(head,make('p','Pick a file on the big screen itself. A phone can’t do that from here.'));
  else{
    const form=make('form'), box=make('input','',{type:f.kind==='password'?'password':'text',value:f.v,maxLength:f.max,autocomplete:'off'});box.setAttribute('aria-label',f.label||'Type here');box.placeholder='Tap here to type';
    box.oninput=()=>say({v:box.value});form.onsubmit=e=>{e.preventDefault();say({v:box.value,done:true});};form.append(box);el.replaceChildren(head,form);
  }
}
/* A small game. The big screen runs it and says what is on it, this shows the same, and a press here is a press there. */
function drawGame(g){
  if(!g)return;const put=(id,t)=>{const el=$(id);if(el.textContent!==t)el.textContent=t;}, fill=(id,v,draw)=>{const el=$(id), k=JSON.stringify(v);if(el.was===k)return;el.was=k;el.replaceChildren(...v.map(draw));}, big=g.at==='tv';
  $('game').classList.toggle('big',big&&!g.won);put('gameTitle',g.title);put('gameWon',g.won);put('gameCount',big?'':g.count);$('gameLeft').hidden=g.left===null;$('gameLeft').style.setProperty('--at',(g.left??0)/g.of);
  fill('gameSay',big&&!g.won?['Look at the big screen']:g.ask,t=>make('p',t));fill('gameSlip',big?[]:g.slip,([t,got])=>make('span',t,{className:got?'got':''}));
  $('gamePit').hidden=g.snow===null||big;if(g.snow!==null)$('gamePit').style.setProperty('--in',g.snow);
  fill('gameKeys',g.keys,([t,main],i)=>{const b=make('button',t,{className:main?'main':''});b.onpointerdown=e=>{if(e.button)return;e.preventDefault();navigator.vibrate?.(8);wire?.say({t:'say',d:{do:'game',i,t}});};b.onclick=e=>{if(!e.detail)wire?.say({t:'say',d:{do:'game',i,t}});};return b;});$('gameKeys').dataset.n=g.keys.length;
}
// Your own menu, the same rows as in your part of the big screen (seatmenu.js).
const tidyMenu=m=>m&&typeof m==='object'?{title:word(m.title),say:word(m.say,200),rows:(Array.isArray(m.rows)?m.rows:[]).filter(Array.isArray).slice(0,16).map(r=>[word(r[0]),word(r[1],60),+r[2]||0,!!r[3]])}:null;
let mineWas='';
function drawMine(m,q){
  $('mineWho').textContent=q.name||'';const id=JSON.stringify(m);if(id===mineWas)return;const fresh=$('mineTitle').textContent!==m.title;mineWas=id;$('mineTitle').textContent=m.title;$('mineSay').textContent=m.say;
  const key=(i,by)=>({do:'menu',what:String(i),...by?{by}:{}}), say=d=>wire?.say({t:'say',d});
  $('mineRows').replaceChildren(...m.rows.map(([label,value,kind,main],i)=>{
    const row=make('div','',{className:'mineRow'+(kind===1?' pickOne':'')}), b=make('button','',{className:main?'main':''});b.append(make('b',label));if(value)b.append(make('span',value));if(kind===2)b.append(make('i','›'));b.onclick=()=>{navigator.vibrate?.(8);say(key(i));};
    if(kind===1){const turn=(t,by,how)=>{const x=make('button',t);x.setAttribute('aria-label',`${label}: ${how}`);x.onclick=()=>say(key(i,by));return x;};row.append(turn('‹',-1,'one back'),b,turn('›',1,'next'));}else row.append(b);return row;
  }));if(fresh)$('mine').scrollTop=0;
}
function show(){
  const q=status.seat, g=q&&status.game, at=!wire?'code':cal?'cal':q&&status.menu?'mine':q&&byHand&&status.state?'point':g&&(g.at!=='tv'||g.keys.length<3)?'game':q&&status.cursor?'point':q&&status.state==='edit'&&window.PADEDIT?'edit':q&&status.state!=='away'?status.state==='ride'?'play':'lobby':'wait';
  if(document.body.dataset.at!==at){document.body.dataset.at=at;lift();}
  document.body.classList.toggle('far',state!=='in'||!lit);
  if(q)document.body.style.setProperty('--c',/^#[0-9a-f]{6}$/i.test(q.colour)?q.colour:'#f2b84b');
  if(at==='edit')PADEDIT.show(status.all,d=>wire?.say({t:'say',d:{...d,do:'edit'}})); // the replay editor's pad, from padedit.js
  if(at==='point'){const go=status.state==='paused'||status.state==='over';$('pointWho').textContent=q.name||'';$('pointOff').hidden=!byHand;$('pointBack').hidden=!status.solo||status.state==='over'||status.state==='edit';$('pointGo').hidden=!go||!!g||status.state==='paused'&&!status.solo&&!status.host;$('pointGo').textContent=status.state==='over'?'Ride again':'Ride on';drawField(status.field);}
  if(at==='game')drawGame(g);
  if(at==='mine')drawMine(status.menu,q);
  const v=q&&!cal&&at!=='mine'?status.vote:null;if($('vote').hidden===!!v)navigator.vibrate?.(v?[30,60,30]:0);$('vote').hidden=!v;if(v)$('voteText').textContent=v.text;
  $('who').textContent=q?.name||'';$('hello').textContent=!q?'':status.solo?'You’re connected':q.name==='Player '+q.n?`You are player ${q.n}`:`${q.name}, you are player ${q.n}`;$('look').textContent=q?.look||'';$('sport').textContent=q?.sport==='board'?'Riding a snowboard. Swap to skis':'Riding skis. Swap to a snowboard';
  const lobby=status.state==='lobby';for(const el of [$('sport'),$('rename'),$('look').parentElement])el.hidden=!lobby;
  $('go').hidden=status.state==='paused'&&!status.solo&&!status.host;$('go').textContent=lobby?'Drop in':status.state==='paused'?'Ride on':'Ride again';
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
function leave(why){cal=null;feelTold='';byHand=false;wire?.close();wire=null;direct?.close();direct=null;status={state:'',seat:null};$('why').textContent=why||'';show();}
async function line(){ // the quick way, when both are on the same wifi
  direct?.close();direct=null;if(!LINK.can())return;
  try{const d=await LINK.call(m=>wire?.say({t:'say',d:m}),d=>{if(d?.feel)feel(d.feel);});if(wire&&lit)direct=d;else d.close();}catch{}
}
function connect(c){
  leave();met=false;code=c;history.replaceState(null,'','#'+c);
  wire=LINK.wire(c,hello,{
    word:m=>{
      if(m.t==='you'){met=true;lit=!!m.lit;if(lit)line();}
      else if(m.t==='lit'){lit=true;line();}
      else if(m.t==='dark'){lit=false;}
      else if(m.t==='say'&&m.d){if(m.d.feel){feel(m.d.feel);return;}if(typeof m.d.rtc==='string')direct?.answer(m.d.rtc);else if(m.d.cal){show();calibrate();return;}else if(typeof m.d.state==='string'){if(m.d.state!==status.state)byHand=false;status={all:m.d,state:m.d.state,cursor:!!m.d.cursor,host:!!m.d.host,menu:tidyMenu(m.d.menu),vote:m.d.vote&&typeof m.d.vote==='object'?{text:word(m.d.vote.text,200)}:null,field:tidyField(m.d.field),game:tidyGame(m.d.game),solo:!!m.d.solo,kit:Array.isArray(m.d.kit)?m.d.kit.slice(0,4):[],view:m.d.view,wipe:!!m.d.wipe,pad:tidyPad(m.d.pad),list:tidyList(m.d.list),views:Array.isArray(m.d.views)?m.d.views.filter(v=>Array.isArray(v)&&v.length===2).slice(0,6):[],seat:m.d.seat&&typeof m.d.seat==='object'?m.d.seat:null};lit=true;setFeel(m.d);}}
      show();
    },
    state:(s,why)=>{state=s;if(s==='over')return leave(WHY[why==='gone'&&!met?'wrong':why]);show();}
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
const s={x:0,y:0,hx:0,hy:0,held:false,lost:false,taps:0,tx:0,ty:0,turn:false,point:false,mx:0,my:0,sx:0,sy:0,clicks:0,press:false};let n=0, fresh=true, sentAt=0, wiredAt=0;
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
/* The trackpad: one finger moves the cursor, further the faster it goes, a tap clicks and two fingers scroll. Hold Click and slide to drag. */
{
  const el=$('touch'), on=new Map(), btn=$('press');let far=0, most=0, at=0, held=null;
  // Once more a moment later, in case the first one got lost on the way.
  const tell=()=>{fresh=true;send();setTimeout(()=>{fresh=true;},50);}, clear=()=>{on.clear();el.classList.remove('on');if(held!==null){held=null;btn.classList.remove('on');s.press=false;fresh=true;send();}};lifts.push(clear);
  const click=()=>{navigator.vibrate?.(8);s.clicks++;tell();};
  el.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();try{el.setPointerCapture(e.pointerId);}catch{}if(!on.size){far=0;most=0;at=e.timeStamp;}on.set(e.pointerId,{x:e.clientX,y:e.clientY,t:e.timeStamp});most=Math.max(most,on.size);el.classList.add('on');};
  el.onpointermove=e=>{
    const f=on.get(e.pointerId);if(!f)return;const dx=e.clientX-f.x, dy=e.clientY-f.y, d=Math.hypot(dx,dy), k=.6+Math.min(2.6,d/Math.max(4,e.timeStamp-f.t)*1.6);f.x=e.clientX;f.y=e.clientY;f.t=e.timeStamp;far+=d;
    if(on.size>1){s.sx+=dx/on.size;s.sy+=dy/on.size;}else if(most<2){s.mx+=dx*k;s.my+=dy*k;}fresh=true; // the finger that stays down after a scroll doesn't move the cursor
  };
  const up=(e,ok)=>{if(!on.delete(e.pointerId)||on.size)return;el.classList.remove('on');if(ok&&most===1&&far<9&&e.timeStamp-at<280)click();};
  el.onpointerup=e=>up(e,true);el.onpointercancel=el.onlostpointercapture=e=>up(e,false);el.oncontextmenu=btn.oncontextmenu=e=>e.preventDefault();
  btn.onpointerdown=e=>{if(held!==null||e.button!==0)return;e.preventDefault();held=e.pointerId;try{btn.setPointerCapture(held);}catch{}btn.classList.add('on');s.press=true;click();};
  btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>{if(e.pointerId!==held)return;held=null;btn.classList.remove('on');s.press=false;tell();};
  btn.onclick=e=>{if(e.detail===0)click();};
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
// How steering feels is worked out on this phone, and the menu on the big screen can change it: each tells the other.
let feelTold='';
const tellFeel=()=>{if(status.solo||!status.seat)return;feelTold=tune.feel;wire?.say({t:'say',d:{do:'steer',what:tune.feel}});};
function setFeel(d){if(status.solo||!status.seat||cal)return;if(d.steer===undefined||!feelTold){if(feelTold!==tune.feel)tellFeel();}else if(['soft','normal','quick'].includes(d.steer)&&d.steer!==tune.feel){feelTold=tune.feel=d.steer;keep(CAL,JSON.stringify(tune));}}
function calibrate(){
  if(!wire||cal)return;const riding=status.state==='ride'&&document.body.dataset.at==='play';lift();
  if(riding)wire.say({t:'say',d:{do:status.solo?'pause':'hold'}}); // on a shared screen only your own rider waits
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
  if(save)tellFeel();if(back&&!status.solo)wire?.say({t:'say',d:{do:'free'}});else if(back&&status.state==='paused')wire?.say({t:'say',d:{do:'go'}});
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
  const at=document.body.dataset.at;s.point=at==='point';if(!wire||at!=='play'&&at!=='point')return;
  const now=performance.now(), quick=direct?.open, busy=s.held||s.turn||s.x||s.y||s.press;
  if(now-sentAt<(fresh?quick?15:33:busy?120:400))return;
  const b=LINK.pack(++n,s);sentAt=now;fresh=false;
  if(quick)direct.send(b);
  if(!quick||now-wiredAt>1000){wiredAt=now;wire.say(b);}
}
(function beat(){send();requestAnimationFrame(beat);})();

/* ---------- buttons ---------- */
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-do]');if(!b)return;const d=b.dataset;if(['restart','view'].includes(d.do))menu(false);
  if(d.do==='point'||d.do==='thumbs'){byHand=d.do==='point';show();return;}
  if(d.do==='leave'){leave();history.replaceState(null,'',location.pathname);code='';return;}
  if(d.do==='lobbyName'){leave();$('name').focus();return;}
  wire?.say({t:'say',d:{do:d.do,...d.what?{what:d.what}:{},...d.by?{by:+d.by}:{}}});
});
document.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false}); // iPhone only
// The camera, right here, so a game on the Home Screen doesn't end up in the browser.
{let stop=null;const b=$('cameraOpen'), shut=()=>{stop=null;b.hidden=false;};b.hidden=!navigator.mediaDevices?.getUserMedia;
b.onclick=async()=>{b.hidden=true;try{const {scan}=await import('./qrscan.js');stop=scan($('camera'),{tidy:LINK.tidy,good:LINK.good,shut,found:c=>{shut();$('code').value=c;keep(NAME,name());connect(c);}});}catch{shut();}};
$('codeForm').addEventListener('submit',()=>{stop?.();shut();});}
$('codeForm').onsubmit=e=>{e.preventDefault();const c=LINK.tidy($('code').value);if(!LINK.good(c)){$('why').textContent='Codes are six letters and numbers.';return;}keep(NAME,name());document.activeElement?.blur();connect(c);};
$('name').value=kept(NAME)||me?.name||'';
function start(){const c=LINK.tidy(location.hash.slice(1));if(!LINK.good(c)){show();return;}$('code').value=c;if(c!==code||!wire)connect(c);}
addEventListener('hashchange',start);start();
}
