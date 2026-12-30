/* A phone as the controller for a ride on your own. The code on the screen pairs it, and its thumbs steer the same rider the keyboard would.
   Split screen (party.js) uses the same code and the same phones, so going from one to the other needs no new scan. `o` is what hub.js lends. */
function makePhone(o){
  const {esc}=o, KEEP='laps-phone', IDLE=6e5, AWAY=15e3; // how long an unused code stays open, and how long a phone that vanished keeps its place
  let line=null, code='', key='', note='', phones=new Map(), host=null, on=false, timer=0, used=0, show=false, dialing=false, editor=null;
  const stay=v=>{try{v?sessionStorage.setItem(KEEP,v):sessionStorage.removeItem(KEEP);}catch{}}, kept=()=>{try{return sessionStorage.getItem(KEEP)||'';}catch{return '';}}; // the phone in charge, by its key

  /* ---------- the line ---------- */
  async function dial(){
    if(line||dialing||o.busy())return;dialing=true;note='';used=performance.now();
    let s=null;try{s=await LINK.room();}catch(e){note=e===429?'Too many tries. Wait a minute, then open this page again.':'Pairing a phone needs the internet. The keyboard and controllers work without it.';}
    dialing=false;if(!s||line||o.busy()){draw();return;}
    ({code,key}=s);
    line=LINK.wire(code,()=>({t:'screen',key}),{
      word:m=>{
        if(m.t==='pads'){const here=new Set((m.pads||[]).map(p=>p.id));for(const p of [...phones.values()])if(!here.has(p.id))gone(p.id);const boss=kept();(m.pads||[]).sort((a,b)=>(b.key===boss)-(a.key===boss)||a.id-b.id).forEach(phone);}
        else if(m.t==='pad')phone(m);else if(m.t==='gone')gone(m.id);else if(m.t==='say')heard(m.id,m.d);
      },
      move:b=>{if(b.byteLength===LINK.SIZE+4)hear(phones.get(new DataView(b).getUint32(0,true)),LINK.open(b.slice(4)));},
      state:(s,why)=>{if(s!=='over')return;line=null;LINK.forget();stop();if(why==='gone'&&show)dial();draw();}
    });
    clearInterval(timer);timer=setInterval(tick,200);draw();
  }
  function stop(){
    clearInterval(timer);timer=0;line?.close();line=null;code='';
    for(const p of phones.values()){p.direct?.close();p.thumbs.forget();p.turns.forget();p.mouse.forget();}phones.clear();host=null;o.cursor?.hide();use(false);
  }
  function tick(){
    const t=performance.now();
    if(show||phones.size)used=t;else if(t-used>IDLE)return stop();
    if(host?.away&&t-host.left>AWAY){const next=[...phones.values()].find(p=>!p.away);phones.delete(host.id);host=null;if(next)lead(next);else{stay(false);use(false);}draw();}
    for(const p of phones.values())p.mouse.step();tell();
  }

  /* ---------- phones ---------- */
  const lead=p=>{host=p;p.sent='';p.shown=null;stay(p.card.key);};
  function phone(m){
    if(!Number.isInteger(m.id))return;
    let p=phones.get(m.id)||[...phones.values()].find(p=>m.key&&p.card.key===m.key);
    if(!p){p={sent:''};p.thumbs=LINK.hands(hands(p));p.mouse=o.cursor?.hand(p)||LINK.mouse({move(){},scroll(){},down(){},up(){}});}else phones.delete(p.id);
    p.turns?.forget();p.feel||=RUMBLE.makeTell(d=>{if(!p.away&&!p.direct?.tell(d))line?.say({t:'say',id:p.id,d});});p.turns||=LINK.swipes((x,y,held)=>{if(p===host)o.act.turn(x,y,held);});
    p.id=m.id;p.card=m;p.away=false;p.sent='';p.shown=null;p.direct?.close();p.direct=null;p.thumbs.forget();p.mouse.forget();phones.set(m.id,p);
    if(!host){lead(p);o.say('Phone connected');}else if(p!==host)o.say('Another phone is here. Try Split screen');
    tell();draw();
  }
  function gone(id){
    const p=phones.get(id);if(!p)return;p.away=true;p.left=performance.now();p.direct?.close();p.direct=null;p.thumbs.forget();p.turns.forget();p.mouse.forget();if(p===host){o.pad?.press('ballx');o.cursor?.hide();}
    if(p!==host)phones.delete(id);else if(on&&o.state()==='ride')o.lost();
    draw();
  }
  // A phone that is a trackpad right now moves the cursor and nothing else. Back to thumbs, and the cursor is gone.
  function hear(p,s){
    if(!p||!s)return;
    if(s.point){if(p!==host&&!editor)return;if(!p.thumbs.quiet)p.thumbs.forget();if(on||editor)o.cursor?.show();p.mouse.hear(s);return;}
    if(p===host||editor)o.cursor?.hide();
    if(p===host&&!on&&(s.held||Math.hypot(s.x,s.y)>.3)&&o.state()==='ride')use(true);p.thumbs.hear(s);p.turns.hear(s);
  }
  function use(v){if(v===on)return;on=v;host?.thumbs.forget();o.using(v);}
  // Only the phone in charge moves the rider. A press that answered a lesson card is not also a pop.
  function hands(p){
    let down=false, eaten=false;const mine=()=>on&&p===host;
    return {
      drive:(x,y)=>{if(mine())o.act.drive(x,y);},
      load:(x,y)=>{if(!mine())return;if(!down){down=true;eaten=!!o.press();}if(!eaten)o.act.load(x,y);},
      release:()=>{const was=down&&!eaten;down=eaten=false;if(mine()&&was)o.act.release();},
      cancel:()=>{const was=down&&!eaten;down=eaten=false;if(mine()&&was)o.act.cancel();}
    };
  }
  function heard(id,d){
    const p=phones.get(id);if(!p||!d||typeof d!=='object')return;
    if(typeof d.rtc==='string'&&d.rtc.length<3500&&LINK.can()){p.direct?.close();LINK.answer(d.rtc,m=>line?.say({t:'say',id,d:m}),b=>hear(p,LINK.open(b))).then(x=>{if(p.away||!phones.has(id))x.close();else p.direct=x;}).catch(()=>{});return;}
    if(d.do==='field'){if(p===host||editor)o.cursor?.answer(p,d);return tell();}
    if(editor){if(d.do==='edit')editor.command(d);return tell();}
    if(d.do==='split'){if(phones.size>1&&o.state()!=='away')o.split();return;}
    if(p!==host)return;
    // Your phone in the game, on this one (callsui.js, padcell.js). It says itself where the sound comes out.
    if(d.do==='cell'){if(d.what==='route')p.route=['phone','speaker','tv'].includes(d.to)?d.to:'';o.cell?.press(d);return tell();}
    if(['go','pause','restart','camera'].includes(d.do)){
      o.press1(d.do);
      // The menu shuts a moment after it is told to, so look again then.
      if(d.do==='go'){const ride=()=>{if(p===host&&!p.away&&o.state()==='ride'){use(true);tell();}};ride();setTimeout(ride,60);}
    }
    else if(d.do==='back'){if(points())o.back?.();}
    else if(d.do==='game'){if(Number.isInteger(d.i)&&typeof d.t==='string')o.tap?.(d.i,d.t);}
    else if(d.do==='view'){if(Object.hasOwn(o.views,d.what))o.view(d.what);}
    else if(d.do==='centre')o.act.centre();
    else if(d.do==='wipe')o.act.wipe?.();
    // The round buttons (footpad.js). Only what is on them right now, and a press takes over from the keyboard as a thumb would.
    else if(d.do==='act'&&typeof d.what==='string'){const s=o.pad?.state();if(s&&may(s,d.what)&&o.state()==='ride'){use(true);o.pad.press(d.what);}else if(['run-','ballx'].includes(d.what))o.pad?.press(d.what);}
    else if(d.do==='say'&&Number.isInteger(d.i)){const l=o.pad?.list();if(l&&d.i<l.list.length)o.pad.choose(Math.max(-1,d.i));}
    else if(d.do==='kit'&&o.kit().some(([k])=>k===d.what))o.press1(d.what);
    tell();
  }
  const may=(s,a)=>s.acts.some(([id])=>id===a)||s.free!==false&&(['ball+','ball-','ballx'].includes(a)&&s.balls!=null||['hop','run+','run-'].includes(a)&&s.on==='foot');
  // Anything on the screen that is there to be clicked: the menu, the result, the library, a builder.
  const points=()=>o.state()!=='ride'||!!o.points?.();
  /* What is on the phone in the game goes beside the rest, in pieces the server lets through. `log` only ever grows at the end or changes there, so a phone
     that has the first part keeps it: `from` is where the new part starts. */
  const PIECE=2400;
  function showCell(p,v){
    const {log=[],...head}=v||{}, top=JSON.stringify(v&&head), was=p.shown||{top:p.shown===null?'':'null',key:'',log:[]}, now=log.map(l=>JSON.stringify(l)), old=was.key===head.key?was.log:[];
    let i=0;while(i<old.length&&old[i]===now[i])i++;if(top===was.top&&i===now.length&&i===old.length)return;p.shown={top,key:head.key,log:now};
    if(!v){line?.say({t:'say',id:p.id,d:{cell:null}});return;}
    do{const from=i, part=[];let n=0;while(i<log.length&&(!part.length||n+now[i].length<PIECE)){n+=now[i].length;part.push(log[i++]);}line?.say({t:'say',id:p.id,d:{cell:{...head,from,log:part}}});}while(i<log.length);
  }
  function tell(){
    const held=!editor&&host&&!host.away?o.cell?.view()||null:null;if(!held)o.cell?.view();globalThis.document?.body?.classList.toggle('phoneCell',held?.at==='call');if(host&&!host.away)showCell(host,held);
    const state=editor?'edit':o.state(), me=o.me(), extra=editor?.state(), cursor=!editor&&points(), game=editor?null:o.game?.()||null;
    for(const p of phones.values()){
      if(p.away)continue;
      const field=o.cursor?.field(p)||null, d=editor?{...extra,field,state,solo:true,seat:{n:1,colour:'#ceff29',name:me.name||'Player 1'}}:p===host?{state,solo:true,cursor,field,game,kit:state==='ride'?o.kit():[],...state==='ride'&&o.pad?{pad:o.pad.state(),list:o.pad.list()}:{},views:Object.entries(o.views),view:o.view(),wipe:state==='ride'&&!!o.wipes?.(),phone:state==='ride'&&!!o.cell?.can(),seat:{n:1,colour:'#ceff29',name:me.name||'Player 1',sport:me.sport,look:''}}:{state,solo:true,seat:null}, text=JSON.stringify(d);
      if(p.sent!==text){p.sent=text;line?.say({t:'say',id:p.id,d});}
    }
  }

  /* ---------- the menu page ---------- */
  const here=()=>[...phones.values()].filter(p=>!p.away);
  const entry=()=>`<h4>Use this phone as a controller</h4><p>Open this menu on the computer or TV to get a code. ${SCANS()?'Scan it here and the controller opens right in the game.':'Then type it here.'}</p><div id="padScan"></div>${SCANS()?'<button id="padCam" class="main">Scan the code</button>':''}<div class="row"><input id="padCode" maxlength="8" autocomplete="one-time-code" autocapitalize="characters" spellcheck="false" placeholder="Code on the screen" aria-label="Code on the big screen"><button id="padGo">Connect</button></div>`;
  const SCANS=()=>!!navigator.mediaDevices?.getUserMedia;let camera=null;
  const invite=()=>note?`<p role="alert">${esc(note)}</p>`:!code?'<p>Getting a code…</p>':`<div class="scan">${QR.svg(`${location.origin}/pad.html#${code}`)}<p>Point your phone’s camera at the code. There is no app to install.</p></div><p>Game on your Home Screen? Scan it from there: Menu, Controls, Phone controller.</p><p>Or open <b>${esc(location.host)}/pad.html</b> and type <b class="code" translate="no">${code.slice(0,3)}<i></i>${code.slice(3)}</b></p>`;
  function body(){
    const n=here().length;if(editor)return (n?'<p role="status"><b>Phone connected</b></p><p>Edit from your phone now.</p>':'')+invite()+(n?'<button id="phoneOff">Disconnect</button>':'');
    return (n?`<p role="status"><b>${n>1?n+' phones connected':'Phone connected'}</b></p>${n>1?'<button id="phoneSplit" class="main">Ride together in split screen</button>':'<p>Tap <b>Ride on</b> on the phone to play. Friends can scan the same code, and you can ride together in split screen.</p>'}`:'')+invite()+(n?'<button id="phoneOff">Disconnect</button>':'');
  }
  // The code and who is connected, in any element: the menu page, or a panel in the replay editor.
  let place=null;
  function draw(){if(show&&place&&!place.isConnected){show=false;place=null;}if(!place)return;const html=body();if(place.was===html)return;place.was=html;place.innerHTML=html;}
  function scan(el){
    place=el;el.classList.add('phoneScan');show=true;draw();dial();
    el.onclick=e=>{const id=e.target.closest('button')?.id;if(id==='phoneSplit')o.split();else if(id==='phoneOff'){stay(false);stop();LINK.forget();dial();}};
  }
  return {
    get on(){return on;},
    // Somebody holds a phone, and its own speaker is the one you listen to.
    get held(){return !!host&&!host.away;}, get far(){return !!host&&!host.away&&!!host.route&&host.route!=='tv';},
    step(dt){host?.thumbs.step(dt);},
    // What the rider feels, for the phone in charge.
    feel(f,level,t){if(on&&host&&!host.away)host.feel.step(f,level,t);},
    // The camera pad works whatever steers, so a keyboard rider can keep a phone beside it for the camera.
    look(dt){host?.turns.step(dt);},
    clear(){for(const p of phones.values())p.thumbs.forget();},
    off(){use(false);},
    // Split screen takes the phones over, and gives them back.
    // Something on the buttons changed: don't wait for the next look.
    fresh(){if(host&&!host.away)tell();},
    host:()=>host&&!host.away?host.card.key:'',
    hand(){stop();},
    ready(had){if(had||kept())dial();},
    menu:{title:'Phone controller',note:()=>{const n=here().length;return n>1?n+' phones connected':n?'Connected':'';},
      html:()=>o.small()?entry()+'<details id="phoneMore"><summary>Show a code for another phone</summary><div id="phonePage"></div></details>':'<div id="phonePage"></div>',
      wire(root){
        const el=root.querySelector('#phonePage'), more=root.querySelector('#phoneMore');
        const open=()=>scan(el);if(more)more.ontoggle=()=>{if(more.open)open();};else open();
        const go=()=>{const i=root.querySelector('#padCode'), c=LINK.tidy(i.value);if(LINK.good(c))location.href='/pad.html#'+c;else i.focus();};
        const cam=root.querySelector('#padCam');if(cam)cam.onclick=async()=>{
          cam.hidden=true;const shut=()=>{camera=null;cam.hidden=false;cam.focus?.();};
          try{const {scan}=await import('./qrscan.js');if(cam.isConnected)camera=scan(root.querySelector('#padScan'),{tidy:LINK.tidy,good:LINK.good,found:c=>{location.href='/pad.html#'+c;},shut});}catch{shut();}
        };
        if(root.querySelector('#padGo')){root.querySelector('#padGo').onclick=go;root.querySelector('#padCode').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();go();}};}
      }},
    hidden(){show=false;place=null;camera?.();camera=null;}, scan,
    /* The replay editor uses the same phones as an editing pad. `e.state()` is what they are told, kept small and plain, and
       `e.command(d)` gets whatever a phone sends as {do:'edit', ...}. Check it: anyone with the code can send one. null gives them back. */
    edit(e){editor=e;use(false);tell();draw();}
  };
}
if(typeof module!=='undefined')module.exports={makePhone};
