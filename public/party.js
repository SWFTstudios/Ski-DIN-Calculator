/* Split screen: who is playing on this screen, and with what. The lobby, the pause panel and the results are one panel beside the picture.
   Everyone has a pause menu of their own in their pane (seatmenu.js) and goes wherever they like. The first player is the host: only they pause
   everybody, and ask everybody to move to another mountain (votes.js). split.js draws the riders, link.js talks to the phones. `o` is what hub.js lends. Colours follow the seat, so everyone finds their pane. */
function makeParty(o){
  const $=id=>document.getElementById(id), {esc}=o, MOST=4, COLOURS=['#f2b84b','#7fd0ff','#ff8fc0','#a4f078'];
  const KITS=Object.keys(o.kits).filter(k=>k!=='plain'), FIRST=['retro','puffer','swirl','track'], VIEWS={near:'Near',mid:'Middle',far:'Far',eye:'First person'};
  let state='', seats=[], phones=new Map(), readers=new Map(), waiting=[], line=null, code='', key='', sign='', stopAt=0, counting=0, over=0, note='', boss='', wake=null, worn=null, vote=null, notice=null, moving=false;
  const W=()=>o.world();
  const wrap=(n,m)=>((n%m)+m)%m;

  /* ---------- who is who ---------- */
  // Your own look first, if you have one, then every outfit in the wardrobe.
  function look(q){const n=KITS.length+ +!!q.own, at=wrap(q.pick,n)-+!!q.own;return at<0?null:KITS[at];}
  function card(q){
    const kit=look(q), base=q.own||{goofy:false,poles:false};
    return {name:q.name,sport:q.sport,goofy:base.goofy,poles:base.poles,look:kit?{...o.colours(kit),kit,...(base.look?.flag?{flag:base.look.flag}:{}),...(base.look?.wear?.body?{wear:{body:base.look.wear.body}}:{})}:base.look};
  }
  // The same object until something changes, so a rider is only built again when they look different.
  function options(q){const c=card(q), id=JSON.stringify(c);if(q.made!==id){q.made=id;q.opt=q.mine&&!look(q)?{...o.rider(),sport:q.sport,quick:true}:{...o.dress(c),assist:q.mine?o.rider().assist:undefined,help:q.mine?o.rider().help:undefined,quick:true};}return q.opt;}
  /* What each player picked for themselves stays on this device: by phone, by kind of controller, or for the keyboard. */
  const SEATS='laps-seats', PREFS={look:['slow','normal','quick'],steer:['soft','normal','quick'],buzz:['off','low','mid']};
  const shelf=()=>{try{const a=JSON.parse(localStorage.getItem(SEATS));return a&&typeof a==='object'?a:{};}catch{return {};}};
  function prefsOf(q){
    const was=shelf()[q.id], p=MENU.fresh();if(!was||typeof was!=='object')return p;
    for(const k in PREFS)if(PREFS[k].includes(was[k]))p[k]=was[k];p.flip=!!was.flip;p.calm=!!was.calm;if(typeof was.layout==='string')p.layout=was.layout;if(was.cal&&typeof was.cal==='object')p.cal=was.cal;
    if(!q.mine&&VIEWS[was.view])q.view=was.view;return p;
  }
  function keepPrefs(q){const a=shelf();delete a[q.id];a[q.id]={...q.pref,view:q.view};try{localStorage.setItem(SEATS,JSON.stringify(Object.fromEntries(Object.entries(a).slice(-24))));}catch{}}
  const idOf=q=>{const kind=q.kind==='phone'?'phone:'+(q.link.card.key||''):q.kind==='pad'?'pad:'+(o.padInfo(q.pad)?.who.key||''):'keys';let n=0;while(seats.some(s=>s.id===kind+(n?':'+n:'')))n++;return kind+(n?':'+n:'');};
  // The buttons of this player's own controller. Two players can have the same kind and still each use their own layout.
  function setupOf(q,p){
    const {who,setup}=o.padInfo(p), {layout,cal}=q.pref, key=who.key+'|'+(layout||'')+'|'+JSON.stringify(cal||0);if(!layout&&!cal)return setup;if(q.set?.key===key&&q.set.from===setup)return q.set.made;
    const saved=o.padSaved(who)||{};q.set={key,from:setup,made:SETUPS.forPad(who,{...saved,...layout&&layout!==setup.id?{layout,map:{}}:{},...cal?{cal}:{}})};return q.set.made;
  }
  function tune(q){const i=seats.indexOf(q), {look,flip,calm,steer}=q.pref;if(i<0)return;W()?.split.tune(i,{look:MENU.LOOK[look][1],flip,calm});if(q.kind!=='phone')q.keys.feel(q.kind==='keys'&&steer||o.keyFeel?.());}
  const label=q=>q.kind==='keys'?'Keyboard':q.kind==='phone'?'Phone':o.padInfo(q.pad)?.who.name||'Controller';
  function add(kind,more={}){
    if(seats.length>=MOST)return null;
    const mine=(kind!=='phone'||more.boss)&&!seats.some(q=>q.mine), own=mine?o.me():more.own;
    const q={kind,mine,own,pick:0,view:'mid',key:LINK.key(),lost:false,...more};q.own=own;
    q.sport=more.sport||own?.sport||'ski';const given=own?.name||more.name;Object.defineProperty(q,'name',{get:()=>given||'Player '+(seats.indexOf(q)+1)}); // no name? then the number of your pane
    if(!own)q.pick=KITS.indexOf(FIRST[seats.length]);
    if(mine&&VIEWS[o.camera()])q.view=o.camera();
    q.act={};for(const k of ['drive','load','thumb','release','look','turn','back','centre','cancel'])q.act[k]=(...a)=>{const i=seats.indexOf(q);if(i>=0)W().split.hands(i)[k](...a);};
    if(kind!=='phone'){q.keys=makeKeys(q.act);q.keys.feel(o.keyFeel?.());if(kind==='pad')q.play=makePadPlay(q.keys);}
    else{q.link.seat=q;q.link.thumbs=LINK.hands(q.act);q.link.turns=LINK.swipes(q.act.turn,q.act.back);q.link.mouse||=o.cursor.hand(q.link);}
    q.mate={key:q.key,me:()=>({...card(q),run:W().currentRun()}),stats:()=>W().split.stats(seats.indexOf(q)),tell:away=>W().tellSeat(seats.indexOf(q),away)};
    q.sense=RUMBLE.makeFeel();if(kind==='pad')q.shake=RUMBLE.makeShake();
    q.id=idOf(q);q.pref=prefsOf(q);q.menu=null;
    seats.push(q);return q;
  }
  function remove(q){if(seats.length<2)return;if(q.link)q.link.seat=null;seats=seats.filter(s=>s!==q);lobby();}
  // Someone new, or someone gone: everyone back to the top, so nobody's place gets mixed up.
  function apply(top){
    const w=W();if(!w||!state)return;
    const first=options(seats[0]);if(first!==worn){worn=first;w.setMe(first);}
    w.split.start(seats.map(options),{frame,input,hud,still});seats.forEach((q,i)=>{w.split.view(i,q.view);tune(q);});
    if(top){w.resetRun();w.gate(true);}
    o.online.mates(seats.slice(1).map(q=>q.mate));
    layout();tellPhones();
  }

  /* ---------- the four moments: lobby, ride, paused, over ---------- */
  function set(s){state=s;if(s!=='ride'&&s!=='paused')seats.forEach(q=>{q.menu=null;q.calib=null;});const panel=s!=='ride';document.body.classList.toggle('splitPanel',panel);document.body.classList.toggle('splitLobby',s==='lobby');for(const r of readers.values())r.hush();seats.forEach(q=>{q.keys?.clear();q.play?.forget();q.act.cancel();q.navHeld=true;});seats.forEach(drawOwn);if(panel)drawPanel();else o.cursor.hide();tellPhones();}
  function lobby(){stopCount();vote=null;o.pause(false);state='lobby';seatWaiting();apply(true);set('lobby');}
  function go(){
    if(state==='paused'){o.pause(false);set('ride');return;}
    if(!state||state==='ride')return;
    if(state==='over')seatWaiting(); // whoever came during the run
    const here=seats.filter(q=>!q.lost);if(!here.length)return;
    if(here.length<seats.length){seats.forEach(q=>{if(q.lost&&q.link)q.link.seat=null;});seats=here;}
    drop();
  }
  function drop(){
    note='';seats.forEach(q=>{q.menu=null;q.calib=null;q.hold=false;});o.pause(false);apply(true);set('ride');over=0;
    const el=$('partyCount');stopAt=performance.now()+3600;el.hidden=false;clearInterval(counting);
    counting=setInterval(()=>{const left=stopAt-performance.now(), text=left>600?String(Math.ceil((left-600)/1000)):'Go!';if(el.textContent!==text)el.textContent=text;if(left<600)W().gate(false);if(left<0)stopCount();},50);
  }
  function stopCount(){clearInterval(counting);counting=0;stopAt=0;const el=$('partyCount');el.hidden=true;el.textContent='';}
  function pause(){if(state==='ride'&&!counting){o.pause(true);set('paused');}else if(state==='paused')go();}
  function finish(){set('over');}
  function open(){
    const w=W();if(!w||state)return;boss=o.phones.host();o.phones.hand();
    w.record(false);state='lobby';seats=[];worn=null;note='';document.body.classList.add('split');$('party').hidden=false;
    const pad=o.pad();pad?add('pad',{pad,index:pad.index}):add('keys');
    lobby();dial();awake(true);
  }
  function leave(){
    if(!state)return;state='';stopCount();vote=notice=null;const w=W();
    const had=phones.size>0;line?.close();line=null;for(const p of phones.values())p.direct?.close();phones.clear();o.cursor.hide();readers.clear();waiting=[];seats=[];o.online.mates([]);
    document.body.classList.remove('split','splitPanel','splitLobby');$('party').hidden=true;$('panes').replaceChildren();sign='';awake(false);
    w.split.stop();w.gate(false);o.back();w.resetRun();o.phones.ready(had);
  }
  async function awake(on){try{if(on)wake=await navigator.wakeLock?.request('screen');else{wake?.release();wake=null;}}catch{}}
  document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state)awake(true);});

  /* ---------- controllers and keys ---------- */
  const change=(q,by,sport)=>{if(sport)q.sport=q.sport==='ski'?'board':'ski';else q.pick+=by;apply(false);};
  function shortcut(q,a){
    const i=seats.indexOf(q), all=Object.keys(VIEWS);
    if(a==='pause')own(q);
    else if(a==='restart'){if(!counting)W().split.again(i);}
    else if(a==='back'){q.back=true;q.act.back(true);}
    else if(a==='camera'||VIEWS[a]){look2(q,a==='camera'?all[(all.indexOf(q.view)+1)%all.length]:a);W().split.stats(i).msg=VIEWS[q.view]+' camera';W().split.stats(i).ttl=1.2;}
  }
  function look2(q,view){q.view=view;W().split.view(seats.indexOf(q),view);keepPrefs(q);tellPhones();}

  /* ---------- a menu each ----------
     Opening yours stops your own rider and nobody else's. The host pauses everyone from theirs. */
  const host=()=>seats.find(q=>!q.lost)||seats[0], still=i=>{const q=seats[i];return !!q&&(!!q.menu||!!q.hold||q.lost);};
  const quiet=q=>{q.keys?.clear();q.play?.forget();q.act.cancel();if(q.kind==='pad')readers.get(q.index)?.hush();q.navHeld=true;q.way='';};
  const nameOf=run=>{for(const p of o.places())for(const [id,name] of p.runs)if(id===run)return p.runs.length>1?`${p.name}, ${name}`:name;return W().runs()[run]||'another mountain';};
  const MENU=makeSeatMenu({
    views:VIEWS,view:look2,host:q=>q===host(),held:()=>state==='paused',resume:()=>go(),pause:()=>pause(),draw:q=>{drawOwn(q);tellPhones();},opened:quiet,closed:quiet,label,
    changed:(q,key)=>{if(key==='layout'){delete q.pref.cal;}keepPrefs(q);tune(q);if(key==='layout')quiet(q);},
    steering:q=>(q.kind==='keys'?o.keyFeel?.():o.steering())||'normal',buzz:()=>o.buzz()||'mid',
    layouts:q=>{const {who,setup}=o.padInfo(q.pad);return {now:q.pref.layout||setup.id,list:Object.fromEntries(Object.entries(SETUPS.layoutsFor(who)).map(([k,l])=>[k,l.name]))};},
    calibrate(q,on){if(q.kind==='phone'){if(on)line?.say({t:'say',id:q.link.id,d:{cal:true}});return;}q.calib=on?makeCalibrator(stickAxes(setupOf(q,q.pad))):null;q.calAt=performance.now();},
    calText:q=>!q.calib||q.calib.phase==='rest'?'Let go of both sticks.':`Push each stick all the way round, slowly. ${Math.round(q.calib.part*100)}%`,
    top:q=>W().split.again(seats.indexOf(q)),join:(q,p)=>W().split.join(seats.indexOf(q),seats.indexOf(p)),to:(q,s)=>W().split.to(seats.indexOf(q),s),
    others:q=>seats.filter(s=>s!==q),spots:()=>W().openRun(W().currentRun())?W().splitSpots():[],places:()=>o.places(),
    rule:()=>o.online.leads?o.online.rule:VOTES.kept(),setRule:v=>{if(o.online.leads)o.online.setRule(v);VOTES.keep(v);if(state!=='ride')drawPanel();},propose,
    asked:q=>{const v=asked();return v&&v.said(q)===null?{text:v.text,say:yes=>cast(q,yes)}:null;}
  });
  function own(q){if(counting||!q)return;if(state==='ride'||state==='paused'&&q!==host()){if(q.menu)MENU.close(q);else MENU.open(q);}else if(state==='paused')go();}
  function drawOwn(q){
    const el=$('panes').children[seats.indexOf(q)]?.querySelector('.own');if(!el)return;const s=MENU.sheet(q);if(el.hidden===!!s)el.hidden=!s;if(!s){el.was='';return;}
    const who=q.kind==='pad'&&o.padInfo(q.pad)?.who, b=i=>SETUPS.padLabel(SETUPS.translate(i,who.raw)||i,who);
    const tip=q.kind==='phone'?'Use the buttons on your phone.':q.kind==='keys'?'Arrow keys move. Enter picks. Escape goes back.':who.kind==='radio'?'The stick moves. Pop picks.':`The stick moves. ${b('b0')} picks. ${b('b1')} goes back.`;
    const html=`<h3>${esc(s.title)}</h3>${s.say?`<p role="status">${esc(s.say)}</p>`:''}<div class="rows">${s.rows.map((r,i)=>`<div class="line${i===s.at?' at':''}${r.main?' go':''}">${r.turn?`<button data-row="${i}" data-turn="-1" aria-label="${esc(r.label)}: one back">‹</button>`:''}<button class="it" data-row="${i}"${i===s.at?' aria-current="true"':''}><b>${esc(r.label)}</b>${r.turn?`<span>${esc(r.value)}</span>`:r.page?'<i>›</i>':''}</button>${r.turn?`<button data-row="${i}" data-turn="1" aria-label="${esc(r.label)}: next">›</button>`:''}</div>`).join('')}</div><small>${esc(tip)}</small>`;
    if(el.was===html)return;el.was=html;el.innerHTML=html;const box=el.querySelector('.rows'), at=box.children[s.at];if(at)box.scrollTop=at.offsetTop-box.clientHeight/2+at.offsetHeight/2;
  }
  // A stick or the arrows in someone's menu: once per push, then again while it is held.
  function steer(q,x,y){
    const way=Math.hypot(x,y)<.5?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':y>0?'up':'down', t=performance.now();
    if(!way)q.way='';else if(way!==q.way||t>q.wayAt){q.wayAt=t+(way===q.way?150:420);q.way=way;go4(q,way);}
  }
  const go4=(q,way)=>way==='up'||way==='down'?MENU.move(q,way==='up'?-1:1):MENU.turn(q,way==='left'?-1:1);
  const pressed=(p,who,n)=>{const i=SETUPS.translate('b'+n,who.raw);return who.kind!=='radio'&&!!i&&padValue(p,i)>.5;};
  function padMenu(q,p,who,read){
    const b=n=>pressed(p,who,n), yes=b(0)||who.kind==='radio'&&read.down.includes('pop'), no=b(1), shut=read.down.includes('pause'), any=yes||no||shut;
    if(q.calib){
      const t=performance.now(), was=q.calib.phase+Math.round(q.calib.part*20);q.calib.step(p,Math.min(.1,(t-q.calAt)/1000));q.calAt=t;
      if(q.calib.phase==='done'){q.pref.cal=q.calib.result();keepPrefs(q);MENU.back(q);tell('Calibrated. The sticks fit your controller now.',q);return;}
      if(was!==q.calib.phase+Math.round(q.calib.part*20))drawOwn(q);
    }else{let x=b(15)-b(14), y=b(12)-b(13);if(!x&&!y)[x,y]=read.body;steer(q,x,y);if(!q.menu)return;}
    if(any&&!q.navHeld){q.navHeld=true;if(shut)MENU.close(q);else if(no)MENU.back(q);else MENU.pick(q);return;}
    q.navHeld=any;
  }

  /* ---------- another mountain, together ---------- */
  const voters=()=>seats.filter(q=>!q.lost);
  function propose(run){
    if(!state||moving)return;if(run===W().currentRun()){tell('You’re on that mountain now.');return;}
    if(o.online.leads){o.online.propose(run);return;}
    const all=voters(), lead=host();if(state==='lobby'||VOTES.decide(VOTES.kept(),all.length,1,0))return travel(run);
    vote={run,by:lead.name,until:performance.now()+VOTES.TIME*1000,yes:new Set([lead]),no:new Set()};notice=null;tellPhones();
  }
  // The vote that is open, on this screen or in the group online, as every pane shows it.
  function asked(){
    const text=(by,run)=>`${by} wants to go to ${nameOf(run)}`;
    if(vote)return {text:text(vote.by,vote.run),left:vote.until-performance.now(),yes:vote.yes.size,of:voters().length,said:q=>vote.yes.has(q)?true:vote.no.has(q)?false:null};
    const v=o.online.vote;if(!v)return null;const n=q=>seats[0]===q?o.online.me():q.mate.n;
    return {text:text(v.by,v.run),left:v.until-performance.now(),yes:v.yes.length,of:v.of.length,said:q=>v.yes.includes(n(q))?true:v.no.includes(n(q))?false:v.of.includes(n(q))?null:undefined};
  }
  function cast(q,yes){
    if(vote){vote.yes.delete(q);vote.no.delete(q);(yes?vote.yes:vote.no).add(q);count();}else if(o.online.vote)o.online.ballot(yes,seats[0]===q?null:q.mate);
    drawOwn(q);tellPhones();
  }
  function count(){
    if(!vote)return;const all=voters(), here=s=>all.filter(q=>s.has(q)).length, ok=VOTES.decide(VOTES.kept(),all.length,here(vote.yes),here(vote.no),performance.now()>vote.until);if(ok===null)return;
    const {run}=vote;vote=null;if(ok)travel(run);else{tell('Not enough of you said yes, so you stay here.');tellPhones();}
  }
  async function travel(run){
    vote=null;moving=true;const from=state;tell(`Off to ${nameOf(run)}`);tellPhones();const ok=await o.run(run);moving=false;if(!state)return;
    if(ok===false){tell(note='That mountain didn’t load. Check your signal and try again.');if(state!=='ride')drawPanel();return;}
    if(from==='lobby')lobby();else drop();
  }
  // A line in everyone's pane for a few seconds, or only in one.
  function tell(text,q=null){notice={text,q,until:performance.now()+4500};}
  function drawAsk(el,q){
    const v=state==='lobby'?null:asked(), t=performance.now();if(notice&&t>notice.until)notice=null;const said=v?.said(q), note_=notice&&(!notice.q||notice.q===q)?notice.text:'';
    let html='';
    if(note_)html=`<p>${esc(note_)}</p>`;
    else if(v&&said!==undefined){
      const who=q.kind==='pad'&&o.padInfo(q.pad)?.who, key=q.kind==='keys'?['N','Y']:who&&who.kind!=='radio'?['D-pad ←','D-pad →']:null;
      html=`<p><b>${esc(v.text)}</b></p>${said===null?`<div><button data-vote="no">${key?`<kbd>${key[0]}</kbd>`:''}Stay here</button><button data-vote="yes" class="yes">${key?`<kbd>${key[1]}</kbd>`:''}Let’s go</button></div>`:`<p>${said?'You said yes.':'You said no.'}</p>`}<small>${v.yes} of ${v.of} said yes · ${Math.max(0,Math.ceil(v.left/1000))} s left</small>`;
    }
    if(el.was!==html){el.was=html;el.innerHTML=html;el.hidden=!html;}
  }
  // In the panel a stick is a set of arrow keys: once per push, then again if you hold it.
  function nudge(q,[x,y]){
    const way=Math.hypot(x,y)<.5?'':Math.abs(x)>Math.abs(y)?x>0?'right':'left':'flip', t=performance.now();
    if(!way)q.way='';else if(way!==q.way||way!=='flip'&&t>q.wayAt){q.wayAt=t+(way===q.way?220:450);q.way=way;change(q,way==='left'?-1:1,way==='flip');}
  }
  function poll(){
    if(!state||document.hidden)return;
    for(const p of o.pads()){
      const q=seats.find(q=>q.kind==='pad'&&q.index===p.index)||back2(p), i=seats.indexOf(q), info=o.padInfo(p), setup=q?setupOf(q,p):info.setup;
      let r=readers.get(p.index);if(!r)readers.set(p.index,r=makePadReader(thumbAxes));
      const read=r.read(p,setup,q?W().split.stats(i):{},q?.pref.steer||o.steering());
      if(!q){if(state!=='ride'&&read.pressed.length&&add('pad',{pad:p,index:p.index}))lobby();else if(state==='ride'&&read.pressed.includes('pause'))pause();continue;}
      q.pad=p;q.lost=false;
      if(q.menu){padMenu(q,p,info.who,read);continue;}
      if(state!=='lobby'&&asked()?.said(q)===null){const yes=pressed(p,info.who,15), no=pressed(p,info.who,14);if((yes||no)&&!q.votes){q.votes=true;cast(q,yes);}else if(!yes&&!no)q.votes=false;if(!state)return;}
      if(state==='ride'){for(const a of read.pressed)if(a==='back'&&!read.down.includes(a))q.act.back('flip');else shortcut(q,a);if(q.back&&!read.down.includes('back')){q.back=false;q.act.back(false);}if(state==='ride'&&!q.menu)q.play.step(setup,read);continue;}
      if(state==='lobby')nudge(q,read.body);
      if(state==='paused'){if(read.pressed.includes('pause'))own(q);if(!state)return;continue;}
      if(read.pressed.includes('pause')||state==='over'&&read.pressed.includes('pop'))go();
      else if(state==='lobby'&&read.pressed.includes('camera')&&!q.mine)remove(q);
      if(!state)return;
    }
  }
  // A controller that comes back often gets a new number. It belongs to whoever lost theirs.
  function back2(p){const q=state==='lobby'?null:seats.find(q=>q.kind==='pad'&&q.lost&&o.padInfo(q.pad)?.who.key===o.padInfo(p)?.who.key);if(q)q.index=p.index;return q;}
  function unplugged(index){const q=seats.find(q=>q.kind==='pad'&&q.index===index);readers.delete(index);if(!q)return;q.lost=true;note=`${q.name}’s controller is disconnected. Plug it back in, or change players.`;if(state==='ride'){tell(note);if(seats.every(q=>q.lost)&&!counting)pause();}else drawPanel();}
  // Answers whether the key was ours.
  function press(e,down){
    if(!state)return false;
    const q=seats.find(q=>q.kind==='keys'), a=o.keyFor(e.code), play=a&&SETUPS.DO[a][1], typing=e.target.closest?.('input,select,textarea'), button=e.target.closest?.('button,a');
    if(!down){if(q&&play)q.keys.lift(play);else if(q&&a==='back')q.act.back(false);return true;}
    const way=q?.menu&&({ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'}[e.code]||{push:'up',brake:'down',left:'left',right:'right'}[a]);
    if(way){go4(q,way);return true;}
    if(q?.menu&&!typing){if(e.repeat)return true;if(e.code==='Enter'||e.code==='NumpadEnter'||a==='pop')MENU.pick(q);else if(e.code==='Escape'||e.code==='Backspace')MENU.back(q);else if(a==='pause')MENU.close(q);return true;}
    if(q&&!typing&&!e.repeat&&(e.code==='KeyY'||e.code==='KeyN')&&state!=='lobby'&&asked()?.said(q)===null){cast(q,e.code==='KeyY');return true;}
    if(e.code==='Escape'&&state!=='lobby'){if(q&&state!=='over')own(q);else pause();return true;}
    if(typing||button&&['Space','Enter','Tab'].includes(e.code)&&state!=='ride'||e.code==='Tab'&&a!=='pause')return false;
    if(e.repeat)return !!a;
    if(state!=='ride'){
      if(a==='pop'&&!q){if(add('keys'))lobby();return true;}
      if(a==='pause'&&q&&state==='paused'){own(q);return true;}
      if(e.code==='Enter'||a==='pause'||a==='pop'&&state==='over'){go();return true;}
      if(q&&state==='lobby'){if(a==='left'||a==='gLeft')change(q,-1);else if(a==='right'||a==='gRight')change(q,1);else if(['push','brake','gUp','gDown'].includes(a))change(q,0,true);}
      return !!a;
    }
    if(!a)return false;if(!q){if(a==='pause')pause();return true;}
    if(play)q.keys.press(play);else shortcut(q,a);return true;
  }
  const frame=()=>{poll();count();};
  const buzz=q=>q.pref.buzz?RUMBLE.LEVELS[q.pref.buzz]:o.rumble();
  function input(i,dt,p){
    const q=seats[i];if(!q)return;
    if(state==='ride'&&!counting&&q.kind!=='keys'){const f=q.sense.step(p,dt), t=performance.now();if(q.kind==='pad')q.shake.play(q.pad,f,buzz(q),t);else if(!q.link.away)q.link.feel.step(f,buzz(q),t);}
    if(q.kind==='phone'){q.link.turns.step(dt);q.link.thumbs.step(dt);}else q.keys.step(dt,p);
  }

  /* ---------- phones ---------- */
  async function dial(){
    if(line)return;
    let s;try{s=await LINK.room();}
    catch(e){if(state){code='';note=e===429?'Too many tries. Wait a minute to add phones.':'Phones need the internet to join. Controllers and the keyboard work without it.';drawPanel();}return;}
    if(!state||line)return;({code,key}=s);
    line=LINK.wire(code,()=>({t:'screen',key}),{
      word:m=>{
        if(m.t==='pads'){const here=new Set((m.pads||[]).map(p=>p.id));for(const p of phones.values())if(!here.has(p.id))gone(p.id);(m.pads||[]).forEach(phone);}
        else if(m.t==='pad')phone(m);else if(m.t==='gone')gone(m.id);else if(m.t==='say')heard(m.id,m.d);
      },
      move:b=>{if(b.byteLength===LINK.SIZE+4)hear(phones.get(new DataView(b).getUint32(0,true)),LINK.open(b.slice(4)));},
      state:(s,why)=>{if(s==='over'){line=null;LINK.forget();code='';if(state&&why==='gone')dial();}drawPanel();}
    });
    drawPanel();
  }
  const hear=(p,s)=>{if(!p?.seat||!s)return;if(s.point){if(!p.thumbs.quiet)p.thumbs.forget();p.mouse.hear(s);return;}p.thumbs.hear(s);p.turns.hear(s);};
  function phone(m){
    if(!Number.isInteger(m.id))return;
    let p=phones.get(m.id)||[...phones.values()].find(p=>m.key&&p.card.key===m.key); // back after a reload or a lost signal: the same phone, under a new number
    if(!p)p={id:m.id,sent:''};else phones.delete(p.id);p.id=m.id;phones.set(m.id,p);
    p.feel||=RUMBLE.makeTell(d=>{if(!p.away&&!p.direct?.tell(d))line?.say({t:'say',id:p.id,d});});
    p.card=m;p.away=false;p.sent='';p.direct?.close();p.direct=null;p.thumbs?.forget();p.turns?.forget();p.mouse?.forget();
    if(p.seat){p.seat.lost=p.seat.hold=false;drawPanel();tellPhones();return;}
    if(!waiting.includes(p))waiting.push(p);
    if(state==='lobby')lobby();else tellPhones();
  }
  function seatWaiting(){
    let any=false;waiting=waiting.filter(p=>{
      if(p.away||p.seat)return false;const m=p.card;
      // The phone you were already riding with keeps your own rider, in the first pane.
      if(m.key&&m.key===boss){const s=seats[0];boss='';if(s&&s.mine&&s.kind==='keys'){seats.shift();const q=add('phone',{link:p,sport:s.sport,boss:true});seats.unshift(seats.pop());any=true;return !q;}}
      const q=add('phone',{link:p,sport:m.sport==='board'?'board':'ski',name:m.named?m.name:'',own:m.own?{name:m.name,sport:m.sport,goofy:!!m.goofy,poles:!!m.poles,look:m.look||{}}:null});
      any||=!!q;return !q;
    });return any;
  }
  function gone(id){const p=phones.get(id);if(!p)return;p.away=true;p.direct?.close();p.direct=null;p.thumbs?.forget();p.turns?.forget();p.mouse?.forget();waiting=waiting.filter(q=>q!==p);if(p.seat){p.seat.lost=true;drawPanel();}else phones.delete(id);}
  function heard(id,d){
    const p=phones.get(id), q=p?.seat;if(!p||!d||typeof d!=='object')return;
    if(typeof d.rtc==='string'&&d.rtc.length<3500&&LINK.can()){p.direct?.close();LINK.answer(d.rtc,m=>line?.say({t:'say',id,d:m}),b=>hear(p,LINK.open(b))).then(x=>{if(p.away||!phones.has(id))x.close();else p.direct=x;}).catch(()=>{});return;}
    if(!q)return;
    if(d.do==='go'){if(state!=='ride'&&(state!=='paused'||q===host()))go();}
    else if(d.do==='pause')own(q);
    else if(d.do==='menu'&&q.menu){if(d.what==='back')MENU.back(q);else if(d.what==='close')MENU.close(q);else if(/^\d{1,2}$/.test(d.what)){if(d.by)MENU.turn(q,d.by===-1?-1:1,+d.what);else MENU.pick(q,+d.what);}}
    else if(d.do==='vote'&&state!=='lobby'&&asked()?.said(q)===null)cast(q,d.what==='yes');
    else if(d.do==='hold'){q.hold=true;q.act.cancel();}
    else if(d.do==='free')q.hold=false;
    else if(d.do==='steer'&&PREFS.steer.includes(d.what)){q.pref.steer=d.what;drawOwn(q);}
    else if(d.do==='look'&&state==='lobby')change(q,d.by===-1?-1:1);
    else if(d.do==='sport'&&state==='lobby')change(q,0,true);
    else if((d.do==='camera'||d.do==='restart')&&state==='ride')shortcut(q,d.do);
    else if(d.do==='view'&&Object.hasOwn(VIEWS,d.what)){if(q.view!==d.what&&state==='ride')shortcut(q,d.what);}
    else if(d.do==='centre')q.act.centre();
    else if(d.do==='field'){o.cursor.answer(p,d);tellPhones();}
  }
  // Each phone only needs to know whose it is and what is going on.
  function tellPhones(){
    for(const p of phones.values()){
      const q=p.seat, i=seats.indexOf(q), s=q?MENU.sheet(q):null, v=q&&state!=='lobby'?asked():null, d={state,host:!!q&&q===host(),menu:s?{title:s.title,say:s.say,at:s.at,rows:s.rows.map(r=>[r.label,r.turn?r.value:'',r.turn?1:r.page?2:0,+!!r.main])}:null,vote:v&&v.said(q)===null?{text:v.text}:null,steer:q?.pref.steer,cursor:!q?.menu&&(state==='paused'||state==='over'),field:p.seat?o.cursor.field(p):null,views:Object.entries(VIEWS),view:q?.view,seat:i<0?null:{n:i+1,colour:COLOURS[i],name:q.name,sport:q.sport,look:lookName(q)}}, text=JSON.stringify(d);
      if(p.sent!==text&&!p.away){p.sent=text;line?.say({t:'say',id:p.id,d});}
    }
  }

  /* ---------- what you see ---------- */
  const lookName=q=>{const k=look(q);return k?o.kits[k].name:'Your own look';};
  const put=(el,text)=>{if(el.textContent!==text)el.textContent=text;};
  function layout(){
    const root=$('panes'), now=seats.map(q=>[q.key,q.name,q.sport,q.pick,q.lost]).join()+SPEED.unit;if(sign===now)return;sign=now;
    root.innerHTML=seats.map((q,i)=>`<section class="pane" style="--c:${COLOURS[i]}" aria-label="${esc(q.name)}">
      <div class="rider"><b translate="no">${esc(q.name)}</b><span data-x="points">0</span></div><div class="pace"><span data-x="speed">0</span> ${SPEED.name}</div>
      <div class="ask" data-x="ask" role="status" hidden></div><div class="own" role="dialog" aria-label="${esc(q.name)}: menu" hidden></div>
      <p class="does" data-x="does"></p><p class="called" data-x="called"></p><div class="tip" data-x="beam" hidden><i></i></div><div class="tags" data-x="tags" aria-hidden="true"></div>
      <div class="dresser"><small>${esc(label(q))}</small><div><button data-seat="${i}" data-by="-1" aria-label="${esc(q.name)}: outfit before this one">‹</button><strong>${esc(lookName(q))}</strong><button data-seat="${i}" data-by="1" aria-label="${esc(q.name)}: next outfit">›</button></div>
      <div><button data-seat="${i}" data-sport>${q.sport==='board'?'Snowboard':'Skis'}</button>${seats.length>1?`<button data-seat="${i}" data-out>Remove</button>`:''}</div></div></section>`).join('');seats.forEach(drawOwn);
  }
  function does(p,q,lift){
    if(q.lost)return q.kind==='phone'?'Waiting for the phone':'Waiting for the controller';
    if(q.menu||q.hold)return '';
    if(p.done)return 'Finished';
    if(lift)return `${lift.name}: hold Pop to ride up`;
    const rail=p.rail||p.float&&p.railFlight?.rail, turned=Math.round((p.yaw-p.startYaw)*180/Math.PI);
    if(rail){const end=rail.s+rail.off-p.s;return end<p.v*.39?'Pop off!':rail.name;}
    if(p.surface==='air')return [Math.abs(p.pitch)>1.7?p.pitch<0?'Backflip':'Front flip':'',Math.abs(turned)>60?Math.abs(turned)+'°':'',p.grabbed].filter(Boolean).join(' ');
    if(p.lipIn!=null&&p.lipIn<.24||p.nextRail&&p.v>.3)return 'Pop!';
    return p.v<.1&&!p.going?'Push up to start':p.low?'Crouched':'';
  }
  function hud(list,rects){
    const root=$('panes');if(root.children.length!==list.length)return;
    list.forEach(({p,names,lift},i)=>{
      const el=root.children[i], a=rects[i], q=seats[i], x=el.parts||=Object.fromEntries([...el.querySelectorAll('[data-x]')].map(e=>[e.dataset.x,e]));if(!q)return;
      const at=[a.x,a.y,a.w,a.h].join();if(el.at!==at){el.at=at;Object.assign(el.style,{left:a.x*100+'%',top:a.y*100+'%',width:a.w*100+'%',height:a.h*100+'%'});}
      put(x.points,String(p.points));put(x.speed,String(Math.round(SPEED.of(p.v))));put(x.does,does(p,q,lift));put(x.called,p.ttl>0&&!q.menu?p.msg:'');
      const rail=!!p.rail;if(x.beam.hidden===rail)x.beam.hidden=!rail;if(rail){x.beam.style.setProperty('--tip',(-p.tip*50).toFixed(1)+'%');x.beam.dataset.state=Math.abs(p.tip)<.3?'good':Math.abs(p.tip)<.65?'ok':'bad';}
      const tags=x.tags;drawAsk(x.ask,q);
      while(tags.children.length<names.length)tags.append(document.createElement('span'));
      [...tags.children].forEach((t,k)=>{const n=names[k];if(t.hidden===!!n)t.hidden=!n;if(!n)return;const s=seats[n.id];put(t,(s?s.name:n.name||'Friend')+(n.far>25?` ${Math.round(n.far/5)*5} m`:''));t.style.setProperty('--c',s?COLOURS[n.id]:'#fff');t.style.transform=`translate(${n.x.toFixed(1)}px,${n.y.toFixed(1)}px) translate(-50%,-100%)`;});
    });
    if(state==='ride'&&!counting){
      const down=seats.every((q,i)=>q.lost||list[i].p.done&&list[i].p.v<1.5&&list[i].p.surface!=='air')&&list.some(({p})=>p.done);
      if(!down)over=0;else if(!over)over=performance.now()+1500;else if(performance.now()>over)finish();
    }
  }
  function standings(){
    const all=[...seats.map((q,i)=>({name:q.name,points:W().split.stats(i)?.points||0,colour:COLOURS[i]})),...o.online.board()].sort((a,b)=>b.points-a.points);
    return {all,win:all.length>1&&all[0].points>all[1].points?all[0].name:''};
  }
  function drawPanel(){
    const el=$('partyPanel');if(!state||state==='ride')return;
    const full=document.fullscreenElement, room=seats.length<MOST, site=location.host, link=`${location.origin}/pad.html#${code}`, s=state==='over'?standings():null;
    const title=state==='lobby'?'Split screen':state==='paused'?'Paused':s.win?`${s.win} wins`:'Results';
    const html=`<p class="modeTag">${PLAYMODE.icon('split')}Split screen · ${seats.length===1?'1 player':seats.length+' players'}</p><h2>${esc(state==='lobby'?'Who is playing?':title)}</h2>${note?`<p class="note" role="alert">${esc(note)}</p>`:''}
      ${s?`<ol>${s.all.map(r=>`<li style="--c:${r.colour}"><b>${esc(r.name)}</b><span>${r.points}</span></li>`).join('')}</ol>`:''}
      <button class="main" data-do="go">${state==='lobby'?'Drop in':state==='paused'?'Ride on':'Ride again'}</button>
      ${state==='paused'?'<button data-do="top">Everyone back to the top</button><button data-do="lobby">Change players</button>':state==='over'?'<button data-do="lobby">Change players</button>':''}
      ${state!=='paused'?`${room?`<div class="join"><h3>Add a player</h3>${code?`<div class="scan">${QR.svg(link)}<p><b>Phone</b> Scan this. It turns into a controller.</p></div><p class="soft">Or open <b>${esc(site)}/pad.html</b> and type <b class="code" translate="no">${code.slice(0,3)}<i></i>${code.slice(3)}</b></p>`:''}
        <p><b>Controller</b> Connect it, then press any button.</p>${seats.some(q=>q.kind==='keys')?'':'<p><b>Keyboard</b> Press Space.</p>'}</div>`:'<p class="soft">Four players is a full screen.</p>'}
      ${state==='lobby'?`<p class="soft">On a controller, left and right change your outfit, up and down swap skis and snowboard. ${esc(o.menuKey())} starts.</p>`:''}`:''}
      <label>Mountain<select id="partyRun">${o.places().map(p=>{const list=p.runs.map(([k,n])=>`<option value="${esc(k)}" ${k===W().currentRun()?'selected':''}>${esc(n)}</option>`).join('');return p.runs.length>1?`<optgroup label="${esc(p.name)}">${list}</optgroup>`:list;}).join('')}</select></label>
      ${seats.length>1?`<label>Moving everyone to another mountain<select id="partyRule">${Object.entries(VOTES.RULES).map(([k,n])=>`<option value="${k}" ${k===(o.online.leads?o.online.rule:VOTES.kept())?'selected':''}>${n}</option>`).join('')}</select></label><p class="soft">${esc(host().name)} is the host. They ask, and everyone has 30 seconds to answer.</p>`:''}
      <div class="row">${document.fullscreenEnabled?`<button data-do="full">${full?'Leave full screen':'Full screen'}</button>`:''}<button data-do="online">Friends online</button><button data-do="leave">Leave split screen</button></div>`;
    if(el.was!==html){el.was=html;const at=el.scrollTop, on=el.contains(document.activeElement)&&document.activeElement.dataset.do;el.innerHTML=html;el.scrollTop=at;if(on)el.querySelector(`[data-do="${on}"]`)?.focus();}
    layout();
  }
  function wire(){
    $('partyPanel').onclick=e=>{const d=e.target.closest('[data-do]')?.dataset.do;e.target.closest('button')?.blur();
      if(d==='go')go();else if(d==='top')drop();else if(d==='lobby')lobby();else if(d==='leave')leave();else if(d==='online')o.online.show();
      else if(d==='full')Promise.resolve(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})).catch(()=>{});};
    $('partyPanel').onchange=e=>{const v=e.target.value;if(e.target.id==='partyRun'){e.target.blur();$('partyPanel').was='';propose(v);if(vote||o.online.leads)drawPanel();}else if(e.target.id==='partyRule'){e.target.blur();VOTES.keep(v);if(o.online.leads)o.online.setRule(v);}};
    $('panes').onclick=e=>{
      const hit=e.target.closest('[data-row],[data-vote]');if(hit){const q=seats[[...$('panes').children].indexOf(hit.closest('.pane'))], d=hit.dataset;hit.blur();if(!q)return;if(d.vote)cast(q,d.vote==='yes');else if(d.turn)MENU.turn(q,+d.turn,+d.row);else MENU.pick(q,+d.row);return;}
      const b=e.target.closest('[data-seat]');if(!b)return;const q=seats[+b.dataset.seat], d=b.dataset;if('out' in d)remove(q);else change(q,+d.by||0,'sport' in d);};
    document.addEventListener('fullscreenchange',drawPanel);
  }
  wire();
  return {
    open,leave,poll,press,unplugged,fresh:tellPhones,
    get on(){return !!state;}, tell(text){if(state)tell(text);}, voted(){tellPhones();seats.forEach(drawOwn);},
    clear(){seats.forEach(q=>{q.keys?.clear();q.play?.forget();});},
    // The group online lines everyone up with a countdown of its own.
    ride(){if(!state)return;stopCount();if(state!=='ride')set('ride');over=0;},
    refresh(){if(!state)return;const q=seats.find(q=>q.mine);if(q){q.own=o.me();q.made='';}apply(false);},
    me(){const q=seats[0];return {...card(q),run:W().currentRun()};},
    menu:{title:'Split screen',note:()=>'Up to 4 on one screen',
      html:()=>`<p>Put this on a big screen and share it. Everyone gets their own rider and their own view, with a controller, the keyboard, or their phone.</p>
        <button id="partyOpen" class="main">Set up split screen</button><p>Short of controllers? Any phone can be one. <button type="button" class="inline" data-go="phone">Phone controller</button></p>`,
      wire:()=>{$('partyOpen').onclick=()=>o.handOver(open);}}
  };
}
