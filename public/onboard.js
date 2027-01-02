/* The first minutes: the welcome, finding out how you play, and the lessons on screen. academy.js has the lessons themselves.
   `app` is what hub.js lets this use. The welcome is the view #start, the list of lessons #learn, and a lesson #lesson-<id>. */
function makeOnboard(app){
  const $=id=>document.getElementById(id), {esc}=app, {LESSONS,words,makeTeacher,cap}=ACADEMY;
  const pick=(v,...a)=>typeof v==='function'?v(...a):v, board=()=>app.state().sport==='board';
  const how=()=>app.padOn()?'pad':app.typing()?'keys':'touch';
  const speak=()=>how()==='touch'?words('touch',{},!!app.state().mirror):words(how(),app.names());
  const done=()=>app.state().school?.[app.state().sport]||[];
  const HOLD=350; // ms before a press can cut a demonstration short, so the end of the last try doesn't

  /* ---------- the welcome ---------- */
  let page='hello', picked=false, tested=false, chosen='', tried=new Set(), padName='';
  const WAY={touch:['Touchscreen','Two thumbs, on a phone or tablet'],keys:['Keyboard','On a computer, with or without a mouse'],pad:['Game controller','PlayStation, Xbox and most others']};
  const found=()=>app.pads()?'pad':app.desk?'keys':'touch', kind=()=>chosen||found();
  const sign=(id,title,text)=>`<button class="pick1 sign" data-go="${id}"><i class="${id}" aria-hidden="true"></i><b>${title}</b><span>${text}</span></button>`;
  const PAGES={
    // Two taps and you ride: a picture of each sport, then how hard, with the signs every ski hill uses.
    hello:()=>`<h1 class="steez">SWFT SNOW</h1><h2>Tap to choose</h2><div class="sports">${[['ski','Skiing'],['board','Snowboarding']].map(([id,n])=>`<button data-go="${id}"><img src="/art/start-${id}.webp" alt=""><b>${n}</b></button>`).join('')}</div>
      <div class="startAlt"><button class="plain" data-signin>I have an account</button><button class="plain" data-langs>Language · ${LANG.LIST[LANG.id]}</button></div>`,
    level:()=>`<h2>How experienced are you?</h2>${sign('beginner','Beginner','Teach me everything from scratch.')}${sign('some','Intermediate','I know the basics. Teach me some tricks.')}${sign('advanced','Advanced','Take me straight to the mountain.')}<button class="plain" data-go="how">Playing with a controller?</button>`,
    how:()=>{
      const k=kind(), w=k==='touch'?words('touch',{},!!app.state().mirror):words(k,k==='pad'?app.padNames():app.keyNames()), c=(a,s)=>chip(w,a,s);
      const jobs=[['steer','Steer',[['left'],['right']]],['go','Speed up, slow down',[['push'],['brake']]],['pop','Pop, to jump',[['pop']]]];
      return `<h2>${k==='pad'&&!app.pads()?'Connect a controller':'Your controls'}</h2><div class="ways" role="group" aria-label="Play with">${Object.entries(WAY).map(([v,[n]])=>`<button data-way="${v}" aria-pressed="${v===k}">${n}${v===found()?'<small>Found</small>':''}</button>`).join('')}</div>
      ${k==='pad'&&!app.pads()?CONNECT:`<p>${k==='pad'?`<b>${esc(padName||app.padName())}</b> is connected. Move the sticks and press the buttons to test them.`:k==='touch'?'Try both thumbs here.':'Press the keys to try them.'}</p>
      ${k==='touch'?`<div class="tryPads ${app.state().mirror?'flip':''}"><button data-pad="steer" aria-label="Test the steering pad"><i>Steer</i></button><button data-pad="pop" aria-label="Test the pop pad"><i>Pop</i></button></div>`:''}
      ${k==='pad'?`${PAD_VIEW.diagram(app.controller().setup)}${app.controller().who.kind==='phone'?'':`<button data-calibrate>${app.controller().setup.cal?'Calibrated. Do it again':'Calibrate the sticks'}</button><small>Ten seconds. It finds where your sticks rest and how far they reach.</small>`}`:''}
      <ul class="jobs">${jobs.map(([id,n,acts])=>`<li data-job="${id}" class="${tried.has(id)?'ok':''}"><b>${n}</b><span>${acts.map(a=>c(...a)).join('')}</span><em aria-label="${tried.has(id)?'Works':'Not tried yet'}">${tried.has(id)?'✓':''}</em></li>`).join('')}</ul>`}
      <p class="status" id="allGood" role="status">${tried.size===3?'Everything works.':''}</p><button class="main wide1" data-go="${picked?'ride':'level'}">${!picked?'Next':app.state().level==='advanced'?'Go to the mountain':'Start riding'}</button>`;
    }
  };
  const CONNECT=`<details open><summary>PlayStation</summary><p>Hold the <b>PS</b> and <b>Create</b> buttons (<b>Share</b> on a PS4 controller) until the light flashes. Then pick the controller in your device’s Bluetooth settings.</p></details>
    <details><summary>Xbox</summary><p>Turn the controller on and hold the pairing button on its top edge until the Xbox light flashes. Then pick it in your Bluetooth settings.</p></details>
    <details><summary>With a cable</summary><p>Plug it in. Most USB controllers work.</p></details><p><b>Then press any button on it.</b> This page notices by itself.</p>`;
  function drawStart(){
    const el=$('v-start'), at=['hello','level','how'].indexOf(page);
    el.innerHTML=`${at?`<div class="startBar"><button data-go="${['','hello','level'][at]}" aria-label="Back">‹</button><i style="--n:${at/2}"></i></div>`:''}${PAGES[page]()}`;
    el.scrollTop=0;scrollTo(0,0);
  }
  function go(to){
    const s=app.state();
    if(to==='ski'||to==='board'){s.sport=to;app.save();app.redraw();to='level';}
    else if(['beginner','some','advanced'].includes(to)){s.level=to;s.simple=to==='beginner';const n={beginner:1,some:2,advanced:4}[to];s.help={pop:n,rails:n,balance:n,air:n};s.assist=n===4?'intermediate':'beginner';app.save();tried.clear();picked=true;to=app.pads()&&!tested?'how':'ride';}
    if(to==='ride'){const lesson={beginner:'welcome',some:'jump'}[s.level];finish(true);location.hash=lesson?'lesson-'+lesson:'ride';return;}
    if(to==='how')tested=true;page=to;drawStart();
    const h=$('v-start').querySelector('h1,h2');h.tabIndex=-1;h.focus({preventScroll:true});
  }
  function finish(taught){
    const s=app.state();s.intro=true;if(!taught)s.simple=false;app.save();STATS.hit('welcome',{level:taught?s.level:'skipped',sport:s.sport==='board'?'board':'ski'});
    const k=kind();app.play(k==='pad'&&!app.pads()?found():k);
  }
  function worked(id){if(tried.has(id))return;tried.add(id);const li=document.querySelector(`#v-start [data-job="${id}"]`);if(li){li.classList.add('ok');const e=li.querySelector('em');e.textContent='✓';e.setAttribute('aria-label','Works');}if(tried.size===3&&$('allGood'))$('allGood').textContent='Everything works.';}

  /* ---------- small pictures of controls ---------- */
  const TURN={up:0,'up and right':45,right:90,'down and right':135,down:180,'down and left':225,left:270,'up and left':315};
  function chip(w,act,s){
    const c=w.chip(act,s), on=`data-act="${act}${s===undefined?'':s}"`;
    if(w.kind==='pad'&&app.controller()){
      const setup=app.controller().setup;
      const job=act==='hold'?'pop':act==='grab'?(setup.one?'right':['gUp','gRight','gRight','gDown','gDown','gLeft','gLeft','gUp'][s]):act;
      const d=PAD_VIEW.direction(setup,setup.map[job]?.[0]);
      if(d)return `<span class="stickCue" ${on}><i aria-hidden="true" style="--dx:${d.x*13}px;--dy:${d.y*13}px"></i>${esc(c.key)}</span>`;
      if(!c.key)return `<kbd ${on}>Map ${esc(job)} in Controller</kbd>`;
    }
    if(c.key)return `<kbd ${on}>${esc(c.key)}</kbd>`;
    return `<span class="thumb ${c.pad}" ${on}><i class="${c.way in TURN?'':c.way}" ${c.way in TURN?`style="--turn:${TURN[c.way]}deg"`:''}>${c.way in TURN?'↑':''}</i><small>${c.label}${c.way==='hold'?', hold':c.way==='tap'?', tap':''}</small></span>`;
  }
  // Lights up the controls in `root` that are being pressed. `more` are controls to light as well.
  function glow(root,p,more=[]){
    const on=HOWTO.pressed(p);for(const e of root.querySelectorAll('[data-act]')){const a=e.dataset.act;e.classList.toggle('on',!!on[a.replace(/\d+$/,'')]||more.includes(a));}
  }
  // Lights up what is being pressed, by the demonstration or by you.
  function light(p){
    const air=p.surface==='air';glow($('school'),p);
    if(T.phase==='show'){const [a,b]=app.thumbs(), move=(e,x,y,press)=>{const r=e.clientWidth*.26;e.firstElementChild.style.transform=`translate(${x*r}px,${y*r}px)`;e.classList.toggle('pressed',press);};
      move(a,-p.move,-p.gas,Math.abs(p.move)+Math.abs(p.gas)>.1);move(b,air&&p.held?p.hand:0,air&&p.held?-p.weight:0,p.held||p.low);}
  }

  /* ---------- a lesson on screen ---------- */
  let shownAt=0, wanted='', before='';
  const world={stats:()=>app.world().stats(),features:()=>app.world().features(),dropAt:o=>app.world().dropAt(o),clear:()=>app.clear(),hands:{drive:(x,y)=>app.world().drive(x,y),load:(x,y)=>app.world().load(x,y),release:()=>app.world().release()}};
  const T=makeTeacher(world,tell,{words:speak});
  function tell(what,d){
    if(what==='shown')return;
    if(what==='bar'){const b=$('goalBar');if(b)b.style.setProperty('--at',d.toFixed(3));return;}
    if(what==='tip'){const e=$('schoolSay');if(e)e.textContent=d;return;}
    if(what==='off'){$('school').hidden=true;return;}
    if(what==='good'&&d.big&&!app.state().firstJump){const s=app.state();s.firstJump=Date.now();app.save();}
    if(what==='end'){
      const s=app.state(), list=done();if(!d.skipped&&!list.includes(d.id)){s.school={...s.school,[s.sport]:[...list,d.id]};app.save();STATS.hit('lesson',{name:d.id,sport:s.sport==='board'?'board':'ski'});}
      app.hold(true);
    }
    if(what==='show')shownAt=performance.now();
    drawLesson(what,d);
  }
  function drawLesson(what,d={}){
    const el=$('school'), l=T.lesson, s=T.step;if(!l)return;
    el.hidden=false;el.dataset.phase=what==='back'?'try':what;document.body.dataset.lesson=T.phase;
    if(what==='end'){
      const n=done().length, next=d.next, plain=T.lesson.group==='Stick tricks'&&app.state().simple, jump=LESSONS.findIndex(x=>x.id===l.id)<4&&next?.id!=='jump'&&!done().includes('jump');
      el.innerHTML=`<h2 tabindex="-1">${l.id==='jump'&&!d.skipped?'You landed your first jump!':d.skipped?'Come back to it any time':'Lesson complete'}</h2><p>${esc(l.name)}. ${n} of ${LESSONS.length} completed.</p>${plain?'<p class="why">These moves need full controls. You are on Simple, so they stay off on the mountain until you switch.</p>':''}${!next||next.group!==l.group?`<p class="why">Ready for the advanced stuff? One run, a new trick at every jump.</p><div class="runPick">${TRICKRUN.SETS.map(s=>`<button data-school="run-${s.id}">${s.name}</button>`).join('')}</div>`:''}
        <div class="acts">${plain?'<button data-school="full">Switch to full controls</button>':''}${next?`<button class="main" data-school="next">Next: ${esc(next.name)}</button>`:'<button class="main" data-school="mountain">Ride the mountain</button>'}
        <button data-school="over">Do it again</button>${next&&LESSONS.indexOf(l)>=5?'<button data-school="mountain">Ride the mountain</button>':''}${jump&&l.id==='stops'?'<button data-school="jump">Skip to your first jump</button>':''}<button data-school="list">All lessons</button></div>`;
      el.querySelector('h2').focus({preventScroll:true});return;
    }
    const w=speak(), say=what==='good'||what==='miss'?T.note:w&&s.say(w,board()), tag={show:'Watch',good:'Nice',miss:'Almost'}[what]||'Your turn';
    const acts=s.do.map(a=>chip(w,a,a==='grab'?s.grab:undefined)).join('');
    el.innerHTML=`<div class="top"><b class="tag">${tag}</b><small>${esc(l.name)} · ${T.index+1} of ${l.steps.length}</small></div>
      <h2>${esc(pick(s.title,board()))}</h2><p id="schoolSay" role="status" aria-live="polite">${esc(say)}</p>${what==='show'?`<p class="why">${esc(pick(s.why,board()))}</p>`:''}
      ${acts&&what!=='good'?`<div class="acts1">${acts}</div>`:''}${what==='try'||what==='back'?'<div id="goalBar"><i></i></div>':''}
      ${what==='show'?'<div class="acts"><button class="main" data-school="ready">My turn</button></div>':what==='good'?'':`<div class="acts"><button data-school="again">Show me ${T.tries>2?'slowly, ':''}again</button><button data-school="skip">Skip this step</button></div>`}`;
    // Point at the pad this step wants.
    const need=new Set(s.do.map(a=>['push','brake','left','right'].includes(a)?0:1));app.thumbs().forEach((e,i)=>e.classList.toggle('want',need.has(i)&&what!=='good'));
  }
  /* ---------- a run with a new trick at every jump ---------- */
  const RUNS=makeTrickRuns(app,{speak,how,chip,glow});
  /* ---------- one trick at a time ---------- */
  // What to press for a trick, on whatever is in your hands now.
  function howto(t){
    const w=speak(), ring=app.world()?.ring;if(!w||!ring)return '<h2>In the game</h2><p class="soft">Getting your controls ready…</p>';
    const rows=HOWTO.steps(t,w,ring(t.sport==='board')), q=HOWTO.spot(t);
    if(!rows.length)return '<h2>In the game</h2><p class="soft">This one is for real snow only. There is no way to walk uphill on skins here yet.</p>';
    return `<h2>In the game</h2><ol class="moves">${rows.map(r=>`<li><b>${r.part}</b><span>${esc(r.text)}</span>${r.do.length?`<i>${r.do.map(([a,s])=>chip(w,a,s)).join('')}</i>`:''}</li>`).join('')}</ol>
      ${q?`<a class="btn main wide1" href="#practice-${t.id}">Practice it on ${esc(q.where)}</a>`:''}`;
  }
  // The same rows, for whoever wants one at a time: the lesson on a trick's page lights up the control for each moment.
  function moves(t){const w=speak(), ring=app.world()?.ring;return w&&ring?HOWTO.steps(t,w,ring(t.sport==='board')).map(r=>({...r,name:HOWTO.short(t,r.part),html:r.do.map(([a,s])=>chip(w,a,s)).join('')})):[];}
  /* The lab: a spot that suits the trick, and as many goes as you like. You see only the controls, they light up as you press them, and once you have
     landed you go back up for the next go by yourself. */
  const ENOUGH=3; // clean landings, then you've got it
  let drill=null, flew=0, down=0, full=false;
  function place(){
    const {t,q}=drill, f=q.name&&app.world().features().find(f=>f.name===q.name);flew=down=0;app.clear();
    app.world().dropAt({s:f?Math.max(4,f.s-q.back):q.s,x:f?f.x+(q.x||0):q.x,v:q.v,sw:q.sw,turn:q.turn,lab:true});
    const p=app.world().stats();drill.feat=p.feat;drill.falls=p.stats.falls;drill.over=false;drill.tries++;drawTally();
  }
  function drawDrill(){
    const {t}=drill, w=speak(), rows=HOWTO.steps(t,w,app.world().ring(t.sport==='board')), keys=rows.filter(r=>r.do.length), el=$('school');
    el.hidden=false;el.dataset.phase='drill';document.body.dataset.lesson='drill';
    el.innerHTML=`<div class="top"><b class="tag">The lab</b><small translate="no">${esc(t.name)}</small>${HOWTO.judged(t)?'<span id="labTally" role="img"></span>':''}</div>
      ${full?`<ol class="moves">${rows.map(r=>`<li><b>${r.part}</b><span>${esc(r.text)}</span></li>`).join('')}</ol>`:`<ol class="labKeys">${keys.map(r=>`<li><span>${r.do.map(([a,s])=>chip(w,a,s)).join('')}</span><b>${HOWTO.short(t,r.part)}</b>${r.twice?'<small>Tap twice</small>':''}</li>`).join('')}</ol>`}
      <p id="labSay" role="status"></p>
      <div class="acts"><button class="main" data-school="retry">Try again</button><button data-school="trick">Show me</button><button data-school="rows" aria-expanded="${full}">${full?'Only the controls':'In words'}</button></div>`;
    drawTally();
  }
  function drawTally(){
    const e=$('labTally'), say=$('labSay');if(!drill||!say)return;
    if(e){e.innerHTML=Array.from({length:ENOUGH},(_,i)=>`<i class="${i<drill.good?'on':''}"></i>`).join('');e.setAttribute('aria-label',`Landed ${Math.min(drill.good,ENOUGH)} of ${ENOUGH}`);}
    const text=drill.say||(e?'Land it three times.':'Ride it as often as you like.');if(say.textContent!==text)say.textContent=text;$('school').dataset.went=drill.went||'';
  }
  // One go gives one answer: the first trick you land, or a fall. In the pipe every hit is a new go.
  function judge(p){
    const {t}=drill, fell=p.stats.falls>drill.falls, feat=p.feat!==drill.feat?p.feat:null, call=drill.call??=app.called(t);
    drill.feat=p.feat;drill.falls=p.stats.falls;if(drill.over||!HOWTO.judged(t))return;
    // A straight air or a small hop may be too low for the game to name, so touching down is enough.
    const plain=call!==null&&!HOWTO.wanted(t,call).length&&flew>.35&&p.surface==='snow'&&!p.rail;
    if(!fell&&!feat&&!plain||call===null)return;
    const ok=!fell&&(plain||HOWTO.landed(t,call,feat,p.goofy));drill.over=drill.q.run!=='superpipe';drill.went=ok?'good':'miss';
    if(ok){drill.good++;const s=app.state();s.lab={...s.lab,[t.id]:(s.lab?.[t.id]||0)+1};app.save();}
    const left=ENOUGH-drill.good;
    drill.say=ok?left>1?`Landed it. ${left} more.`:left===1?'Landed it. One more.':left===0?'Three landed. You’ve got it.':'Landed it again.':fell?'You fell. Straight back up for another go.':feat.name?`Not yet. That was: ${feat.name.replace(/Tweaked /g,'')}`:'Not yet. Nothing on that one.';
    drawTally();
  }
  // Once you have landed and rolled out, you go back up for another go.
  function watch(dt,p){
    judge(p);glow($('school'),p);
    if(p.surface==='air'){flew+=dt;down=0;return;}
    if(p.rail){flew=1;down=0;return;}
    if(p.done||flew>.45&&drill.q.run!=='superpipe'){down+=dt;if(down>(p.stats.falls?4.5:3.2)&&!p.manual)place();}else flew=0;
  }
  async function begin(id){
    const t=id.startsWith('practice-')&&app.trick(id.slice(9)), q=t&&HOWTO.spot(t);if(id.startsWith('practice-')&&!q){location.hash='tricks';return;}
    const set=id.startsWith('run-')&&TRICKRUN.setOf(id.slice(4));if(id.startsWith('run-')&&!set){location.hash='learn';return;}
    const run=set?set.run:q?q.run:'academy';drill=null;RUNS.leave();full=false;if(T.on)T.stop();
    if(t&&t.sport!==app.state().sport){app.state().sport=t.sport;app.save();}
    wanted=id;const el=$('school');el.hidden=false;el.dataset.phase='wait';el.innerHTML='<h2>Getting the slope ready…</h2>';document.body.dataset.lesson='wait';
    if(!app.world())return; // ready() calls again
    if(app.world().currentRun()!==run&&!await app.trip(run))return;
    if(wanted!==id)return;
    wanted='';app.world().alone(true);app.redraw();app.hold(false);
    if(set)RUNS.start(set.id);else if(t){drill={t,q,tries:0,good:0,call:app.called(t)};place();drawDrill();}else T.start(id);
  }
  function leave(){wanted='';drill=null;RUNS.leave();if($('school').hidden&&!T.on)return;$('school').hidden=true;delete document.body.dataset.lesson;app.thumbs().forEach(e=>e.classList.remove('want'));if(T.on){T.stop();}app.world()?.alone(false);}
  $('school').onclick=e=>{const b=e.target.closest('[data-school]');if(b)act(b.dataset.school);};
  function act(a){
    if(RUNS.act(a))return;if(a.startsWith('run-')){location.hash=a;return;}
    const l=T.lesson, open=id=>{if(location.hash==='#lesson-'+id)begin(id);else location.hash='lesson-'+id;};
    if(a==='retry'){place();return;}if(a==='rows'){full=!full;drawDrill();return;}if(a==='trick'){app.showControls();location.hash='t-'+drill.t.id;return;}
    if(a==='full'){app.state().simple=false;app.save();app.redraw();tell('end',{id:l.id,next:LESSONS[LESSONS.indexOf(l)+1]||null});return;}
    if(a==='ready')T.ready();else if(a==='again')T.again();else if(a==='skip')T.skip();
    else if(a==='next')open(LESSONS[LESSONS.indexOf(l)+1].id);else if(a==='over')begin(l.id);else if(a==='jump')open('jump');
    else if(a==='mountain')location.hash='ride';else if(a==='list')location.hash='learn';
  }

  /* ---------- the list of lessons ---------- */
  function drawLearn(){
    const d=done(), at=LESSONS.find(l=>!d.includes(l.id));
    const card=(l,i)=>`<li><a href="#lesson-${l.id}" class="${d.includes(l.id)?'got':''}"><i>${d.includes(l.id)?'✓':i+1}</i><b>${esc(l.name)}</b><span>${esc(l.about)}</span></a></li>`;
    // Someone who is just starting finds them after the basics, everyone else right away.
    const runs=`<h2>Trick runs</h2><p>One ride, and a new trick at every jump or rail, with slow motion for as long as you like it.</p>${RUNS.cards()}`, basics=app.state().level==='beginner'&&LESSONS.some(l=>l.group===LESSONS[0].group&&!d.includes(l.id));
    $('v-learn').innerHTML=`<div class="brand"><h1>SWFT SNOW Academy</h1><button class="back" data-back>Tricks</button></div><p>Short lessons you ride yourself. Take your time. Falling costs nothing.</p>
      <p class="tally"><b>${d.length} of ${LESSONS.length} completed</b><i style="--n:${d.length/LESSONS.length}"></i></p>
      ${at?`<a class="btn main wide1" href="#lesson-${at.id}">${d.length?'Carry on':'Start'}: ${esc(at.name)}</a>`:'<a class="btn main wide1" href="#ride">You’ve done them all. Go ride!</a>'}
      ${basics?'':runs}${[...new Set(LESSONS.map(l=>l.group))].map((g,n)=>`<h2>${g}</h2><ol class="lessons">${LESSONS.map((l,i)=>l.group===g?card(l,i):'').join('')}</ol>${basics&&!n?runs:''}`).join('')}
      <p class="soft">You are learning on ${board()?'a snowboard':'skis'}. <button class="plain" data-swap>Switch to ${board()?'skis':'a snowboard'}</button></p>`;
    $('v-learn').querySelector('[data-swap]').onclick=()=>{const s=app.state();s.sport=board()?'ski':'board';app.save();app.redraw();drawLearn();};
  }
  const card=()=>{const n=done().length;return `<a class="academyCard" href="#learn"><b>SWFT SNOW Academy</b><span>${n?`${n} of ${LESSONS.length} lessons completed`:'New here? Learn to ride, step by step'}</span></a>`;};

  /* ---------- trying the controls out ---------- */
  $('v-start').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.go)go(b.dataset.go);else if('calibrate' in b.dataset)app.calibrate(drawStart);else if(b.dataset.way){chosen=b.dataset.way;tried.clear();drawStart();}});
  let drag=null;
  $('v-start').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-pad]');if(!b)return;e.preventDefault();drag={b,x:e.clientX,y:e.clientY};b.setPointerCapture(e.pointerId);b.classList.add('pressed');if(b.dataset.pad==='pop')worked('pop');});
  $('v-start').addEventListener('pointermove',e=>{if(!drag)return;const x=e.clientX-drag.x,y=e.clientY-drag.y,k=Math.min(1,34/Math.max(1,Math.hypot(x,y)));drag.b.firstElementChild.style.transform=`translate(${x*k}px,${y*k}px)`;if(drag.b.dataset.pad==='steer'){if(Math.abs(x)>22)worked('steer');if(Math.abs(y)>22)worked('go');}});
  for(const n of ['pointerup','pointercancel'])$('v-start').addEventListener(n,()=>{if(!drag)return;drag.b.classList.remove('pressed');drag.b.firstElementChild.style.transform='';drag=null;});
  const JOB={push:'go',brake:'go',left:'steer',right:'steer',pop:'pop'};
  return {
    LESSONS, T, chip, drawStart, drawLearn, card, begin, leave, act, howto, moves, glow, hands:()=>({kind:how(),mirror:!!app.state().mirror}), landings:t=>app.state().lab?.[t.id]||0,
    get on(){return T.on;}, get watching(){return T.on&&T.phase==='show';}, get over(){return T.on&&T.phase==='end'||RUNS.waiting;}, get busy(){return T.on||!!wanted||!!drill||RUNS.on;}, get run(){return RUNS.ride;},
    get home(){return drill?'t-'+drill.t.id:'learn';},
    // Steps that teach flips, stick moves and presses need every control, whatever is set in the menu.
    get full(){return !!drill||RUNS.on||T.on&&T.phase!=='end'&&!!T.step?.full;},
    // Once the mountain has loaded: start the lesson that was waiting for it.
    ready(){if(wanted)begin(wanted);},
    tick(dt,p){if(RUNS.on){RUNS.tick(dt,p);return;}if(drill){watch(dt,p);return;}if(!T.on)return;T.tick(dt,p);if(T.on)light(app.world().stats());},
    // A press while watching means you've seen enough.
    press(){if(this.watching&&performance.now()-shownAt>HOLD+500){T.ready();return true;}if(this.over){$('school').querySelector('.main')?.click();return true;}return false;},
    restart(){if(RUNS.on)RUNS.again();else if(drill)place();else if(T.on&&T.phase!=='end')T.retry();else if(T.on)begin(T.lesson.id);},
    reload(){if(RUNS.on)RUNS.redraw();else if(drill)drawDrill();else if(T.on&&T.phase!=='end')drawLesson(T.phase);const e=$('inGame'), t=e&&app.trick(e.dataset.trick);if(t)e.innerHTML=howto(t);},
    key(a){if(page==='how'&&JOB[a]){if(kind()!=='keys'){chosen='keys';drawStart();}worked(JOB[a]);const e=document.querySelectorAll('#v-start [data-act]');e.forEach(x=>{if(x.dataset.act===a){x.classList.add('on');setTimeout(()=>x.classList.remove('on'),220);}});return true;}return false;},
    pad(read,controller){
      if(page!=='how')return;padName=controller.who.name;if(kind()!=='pad'||!$('v-start').querySelector('.padArt')){chosen='pad';drawStart();}
      PAD_VIEW.update($('v-start'),controller.setup,controller.pad);
      if(Math.abs(read.body[0])>.6)worked('steer');if(Math.abs(read.body[1])>.6)worked('go');if(read.down.includes('pop'))worked('pop');
    },
    pads(){if(page==='how'){chosen='';tried.clear();drawStart();}}
  };
}
