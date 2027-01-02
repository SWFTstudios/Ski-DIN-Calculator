/* The Keyboard and Controller pages of the ride menu: pick a layout, change any key, button or stick, and see a controller move live.
   `o` is what hub.js lends it: esc, choice, state (S), keep, pad() for the controller in use, changed() after an edit, and hold() while it listens. */
function makeControlsUI(o){
  const {esc,choice}=o, {DO,GROUPS,PAIR}=SETUPS;
  let root=null, waiting=null, learner=null, tour=null, note='', cal=null;
  const keySetup=()=>SETUPS.forKeys(o.state().keymap), padSetup=who=>SETUPS.forPad(who,o.state().padmaps?.[who.key]);
  const does=(setup,a)=>setup?.words?.[a]||DO[a][0]; // a layout can use a button for something of its own
  const short=a=>DO[a][0].split(':')[0], layouts=all=>Object.entries(all).map(([k,l])=>[k,l.name]);
  const rows=(setup,only)=>GROUPS.map(([title,ids],i)=>{
    const have=ids.filter(a=>!only||only(a));
    return `<details class="binds" data-group="${title}" ${i<2?'open':''}><summary>${title}</summary>${have.map(a=>`<div data-row="${a}"><span>${does(setup,a)}</span><button data-bind="${a}" aria-label="${esc(does(setup,a))}: ${esc(setup.map[a].map(setup.label).join(' or ')||'not set')}. Change">${setup.map[a].length?setup.map[a].map(i=>`<kbd>${esc(setup.label(i))}</kbd>`).join(''):'<em>Not set</em>'}</button></div>`).join('')}</details>`;
  }).join('');
  const say=text=>{note=text;const el=root?.querySelector('#bindNote');if(el)el.textContent=text;};

  /* saving */
  function savePad(who,more){const S=o.state(), all=S.padmaps||={}, was=all[who.key]||{};all[who.key]={layout:padSetup(who).id,map:{},dead:0,...was,...more};o.keep();o.changed();}
  function saveKeys(more){const S=o.state();S.keymap={layout:keySetup().id,map:{},...S.keymap,...more};o.keep();o.changed();}
  function put(kind,action,input){
    const who=kind==='pad'?o.pad()?.who:null;if(kind==='pad'&&!who)return;
    const setup=kind==='pad'?padSetup(who):keySetup(), map=input?SETUPS.assign(setup.map,action,input):{[action]:[]}, saved=kind==='pad'?o.state().padmaps?.[who.key]?.map:o.state().keymap?.map;
    const moved=Object.keys(map).filter(a=>a!==action&&a!==PAIR[action]);
    (kind==='pad'?m=>savePad(who,m):saveKeys)({map:{...saved,...map}});
    say(input?`${setup.label(input)} is now: ${short(action)}.${moved.length?` ${moved.map(short).join(' and ')} moved to ${moved.map(a=>map[a].map(setup.label).join(', ')||'nothing').join(' and ')}.`:''}`:`${short(action)} has nothing set.`);
  }

  /* listening for one key or button */
  function stop(){waiting=null;learner=null;tour=null;cal=null;removeEventListener('keydown',onKey,true);o.hold(false);}
  function listen(kind,action){
    stop();waiting={kind,action};o.hold(true);addEventListener('keydown',onKey,true);
    if(kind==='pad'){waiting.device=o.pad().pad.index;learner=makePadLearner(o.pad().pad);}
  }
  function onKey(e){
    if(!root?.isConnected){stop();return;}
    if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();stop();draw();return;}
    if(waiting?.kind!=='key')return;
    e.preventDefault();e.stopImmediatePropagation();
    if(!SETUPS.canUse(e.code)){say('Your browser keeps that key for itself. Try another one.');return;}
    if(e.repeat)return;
    const a=waiting.action;put('key',a,e.code);stop();draw();
  }

  /* step by step: for a controller the game doesn't know, or anyone who would rather be asked */
  const TOUR=[['right','Steer right','Push the stick or button you want to steer with to the right.'],['left','Steer left','Press the one for left.'],['push','Speed up','Push the same stick forward, or press the one for going faster.'],['brake','Slow down','Press the one for slowing down.'],
    ['pop','Pop','Press the button you want to jump with. A trigger is good. On a drone radio you can push the left stick up.'],['gRight','Grab right','Push the stick you want to grab with to the right.'],['gLeft','Grab left','Press the one for left.'],['gUp','Grab the nose','Push the grab stick forward. On a drone radio, push the left stick up.'],['gDown','Grab the tail','Pull the grab stick back, or press the one for the tail.'],
    ['tweak','Bigger grabs','Press a button to hold for bigger grabs. It also makes you run on foot.'],['camera','Change camera','Press a button for the next camera.'],['pause','Pause','Press a button to pause.']];
  function startTour(){const found={};listen('pad','right');tour={at:0,found,letGo:false};draw();root.scrollTop=0;}
  function nextStep(){
    const have=a=>tour.found[a]!==undefined;
    do tour.at++;while(tour.at<TOUR.length&&have(TOUR[tour.at][0]));
    if(tour.at>=TOUR.length){finishTour();return;}
    waiting={kind:'pad',device:o.pad().pad.index,action:TOUR[tour.at][0]};learner=makePadLearner(o.pad().pad);tour.letGo=false;draw();
  }
  function finishTour(){
    const who=o.pad()?.who, found=tour.found;stop();if(!who)return;
    // Start from nothing: a button named here must not keep an old job as well. What was skipped keeps its place if that place is still free.
    const setup=padSetup(who), used=new Set(Object.values(found).flat()), map={};
    for(const a in DO)map[a]=found[a]?.length?found[a]:setup.map[a].filter(i=>!used.has(i));
    savePad(who,{map});say('Saved. Push things below to try it out.');draw();
  }
  /* calibrate: where the sticks rest, how far they go, and how quick the steering feels. The phone controller asks the same three things. */
  const CAL={rest:['Step 1 of 3','Rest','Let go of both sticks.'],reach:['Step 2 of 3','Reach','Push each stick all the way round, a few times.'],done:['Step 3 of 3','Feel','How should steering feel? Move the stick to try it.']};
  function startCal(){
    const {pad,setup}=o.pad();stop();note='';waiting={kind:'cal',device:pad.index};o.hold(true);addEventListener('keydown',onKey,true);
    const which=stickAxes(setup);cal={which,run:makeCalibrator(which),at:performance.now(),reader:makePadReader(thumbAxes)};draw();root.scrollTop=0;
  }
  function calPage(setup){
    const {phase}=cal.run, [step,title,text]=CAL[phase], hold=cal.which.parked.length?' The left stick can stay at the height it is.':'';
    return `<div class="tour"><small>${step}</small><h4>${title}</h4>${PAD_VIEW.diagram(setup)}<p role="status">${text}${phase==='rest'?hold:''}</p>
      ${phase==='done'?`<strong data-live="feel">Steering 0%</strong>${choice('steering','Steering',{soft:'Precise',normal:'Balanced',quick:'Quick'},o.state().steering||'normal')}<small>${SETUPS.STEERING[o.state().steering]||SETUPS.STEERING.normal} A full push turns just as hard in all three.</small>`:'<progress max="1" value="0" aria-label="Progress"></progress>'}
      <div class="two"><button data-cal="again">Start over</button>${phase==='done'?'<button data-cal="done" class="main">Done</button>':'<button data-cal="stop">Stop</button>'}</div></div>`;
  }
  function hearCal(pad){
    const {setup,who}=o.pad(), now=performance.now(), was=cal.run.phase;
    if(was==='done'){
      PAD_VIEW.update(root,setup,pad);
      const [x]=cal.reader.read(pad,setup,{},o.state().steering).body, el=root.querySelector('[data-live=feel]'), text=`Steering ${Math.round(Math.abs(x)*100)}%${Math.abs(x)<.005?'':x>0?' right':' left'}`;
      if(el&&el.textContent!==text)el.textContent=text;return;
    }
    PAD_VIEW.update(root,{...setup,cal:null},pad);
    cal.run.step(pad,Math.min(.1,(now-cal.at)/1000));cal.at=now;
    if(cal.run.phase!==was){if(cal.run.phase==='done')savePad(who,{cal:cal.run.result()});draw();return;}
    const bar=root.querySelector('progress'), el=root.querySelector('.tour [role=status]');if(bar)bar.value=cal.run.part;
    if(!cal.run.awake&&el)el.textContent='Move a stick once, then let go of both.';else if(el&&was==='rest'&&/^Move/.test(el.textContent))el.textContent=CAL.rest[2];
  }
  function took(input){
    const a=waiting.action;
    if(waiting.slot){
      const {who,setup}=o.pad(), slot=waiting.slot;
      if(PAD_VIEW.direction(setup,input)){say('That is a stick. Move a switch instead.');stop();draw();return;}
      const switches=Object.fromEntries(Object.entries(setup.switches).filter(([,name])=>name!==slot));
      switches[input]=slot;
      savePad(who,{switches});
    }
    if(!tour){put('pad',a,input);stop();draw();return;}
    tour.found[a]=[input];
    if(/^a\d+[+-]$/.test(input)&&PAIR[a])tour.found[PAIR[a]]=[input.slice(0,-1)+(input.endsWith('+')?'-':'+')];
    // A throttle has no other way to go.
    if(/r$/.test(input)&&PAIR[a])tour.found[PAIR[a]]=[];
    tour.letGo=true;draw();
  }

  /* pages */
  const HOWTO=`<details open><summary>PS5, PS4 and Xbox</summary><p>By cable, just plug it in. By Bluetooth, put it in pairing mode first: hold Share (or Create) and the PS button, or the small pair button on an Xbox controller, until the light flashes. Then pick it in your Bluetooth settings.</p></details>
    <details><summary>PS3</summary><p>Plug it into a computer with a USB cable and press the PS button. Newer computers don't always accept it, and phones don't at all. If its buttons come up wrong, use “Set up step by step”.</p></details>
    <details><summary>RadioMaster and other drone radios</summary><p>Turn the radio on, plug its USB-C port into your computer and choose <b>USB Joystick</b> on the radio. A drone radio needs a computer. Then move a stick or flick a switch.</p><p>Only the channels your model sends reach the game. To use a switch or button, give it a channel in the radio's Mixes page.</p></details>`;
  function switchMap(setup){
    const buttons=['SA','SB ↑','SB ↓','SC ↑','SC ↓','SD','SE',...(setup.pocket?[]:['S1'])];
    return `<details class="binds" data-group="pocket" open><summary>Map Pocket switches</summary>
      ${setup.pocket?`<p>SA · CH9 · Grab left<br>SD · CH10 · Grab right<br>SE · CH11 · Hold to crouch, let go to jump<br>SB · CH6 · ↑ Nose press / ↓ Tail press<br>SC · CH7 · ↑ Rodeo left / ↓ Rodeo right<br>Center a lever to let go. SA and SD work like buttons: every click counts, and landing lets go for you, so you never have to unlock them first.</p>
      <button data-wheel="camera" aria-pressed="${setup.wheel}">Camera on the wheel · ${setup.wheel?'On':'Off'}</button>
      <p>The wheel is S1 on CH5. Turn it from near through middle to far.</p>
      <details><summary>Use the two small trim pads too</summary><p>In EdgeTX, open Model settings, Flight modes, the first one, and set each trim to 3P. Then in Mixes, give CH13 to CH16 a trim each as the source. CH13 pauses, CH14 goes back to the top, CH15 is bigger grabs and running, CH16 steps out of your kit. Until you do this, they do nothing.</p></details>`:''}
      <p>To reassign a control, pick a job, select a switch, then move it. Start with the levers centered and both shoulders off.</p>
      <section class="switchMap"><select aria-label="Switch action">${['pop',...Object.keys(DO).filter(a=>a!=='pop')].map(a=>`<option value="${a}">${DO[a][0]}</option>`).join('')}</select>
      ${buttons.map(name=>`<button data-switch="${name}">${name}</button>`).join('')}</section>
      <p role="status">${waiting?.slot?`Move ${waiting.slot} for ${short(waiting.action)} · Esc cancels`:esc(note)||'No response? In EdgeTX Mixes, send each switch on its own USB channel. Use an axis for a three-position switch.'}</p></details>`;
  }
  function padPage(){
    const at=o.pad();
    if(!at)return `<p>Connect a controller and press a button. On a Pocket, use the top USB-C data port, choose USB Joystick and move a stick.</p>${HOWTO}`;
    const {who}=at, setup=padSetup(who);
    if(cal)return calPage(setup);
    if(tour){
      const [act,title,text]=TOUR[tour.at];
      const input=tour.letGo?waiting.got:setup.map[act]?.[0];
      const hint=setup.pocket&&['gLeft','gRight'].includes(act)?'Click '+(act==='gLeft'?'SA':'SD')+' once.':setup.pocket&&act==='pop'?'Hold SE below SA, then release it.':setup.sticks&&act==='pop'?'Press and hold SE if it sends a channel, or raise the left stick.':input?'Try '+esc(setup.label(input))+' or choose another control.':text;
      return `<div class="tour"><small>Step ${tour.at+1} of ${TOUR.length}</small><h4>${title}</h4>${PAD_VIEW.diagram(setup,act)}<p>${tour.letGo?`Got it: <b>${esc(setup.label(waiting.got))}</b>. ${['SA','SD'].includes(setup.label(waiting.got))?'Click it again to go on.':'Let go or return to the starting position.'}`:hint}</p><div class="two"><button data-tour="skip">Skip</button><button data-tour="stop">Stop</button></div></div>`;
    }
    const all=SETUPS.layoutsFor(who);
    return `<p class="padName"><b>${esc(who.name)}</b> is connected</p>${who.sure?'':'<p>The game doesn’t know this controller, so its buttons may be mixed up. Set it up step by step and it will remember.</p>'}
      ${PAD_VIEW.diagram(setup)}
      <strong data-live="now">Move a stick or press a button</strong>
      ${who.kind==='radio'||who.kind==='other'?`<button data-model="toggle">${who.pocket?'RadioMaster Pocket · Use automatic layout instead':'Use RadioMaster Pocket layout'}</button>`:''}
      ${choice('padLayout','Layout',layouts(all),setup.id)}<small>${setup.about}${setup.changed?' You have changed some of it.':''}</small>
      <button data-tour="start" class="${who.sure?'':'main'}">Set up step by step</button>
      <h4>Calibrate</h4><small role="status">${setup.cal?'Calibrated. Every stick rests in its own middle and reaches all the way.':'Takes ten seconds. The game learns where your sticks rest and how far they go, so steering feels right.'}</small>
      <div class="two"><button data-cal="start">${setup.cal?'Calibrate again':'Calibrate'}</button>${setup.cal?'<button data-cal="reset">Reset</button>':''}</div>
      ${who.pocket?switchMap(setup):''}
      ${choice('padDead','If a stick drifts',[['0','Normal'],['0.12','Ignore a little'],['0.25','Ignore more']],String(setup.dead))}
      <p id="bindNote" role="status">${esc(note)||'Tap a button below, then press the one you want instead.'}</p>
      ${rows(setup)}
      ${setup.changed?'<button data-reset="pad">Put this layout back</button>':''}<button data-all="pad">All controls</button>
      <details><summary>Connect another controller</summary>${HOWTO}</details>`;
  }
  // The keyboard itself, with the layout's keys coloured in. It also shows what your keyboard can hear at once, because many can't hear every three keys together.
  const picture=setup=>`<div class="board" id="board" tabindex="0" role="img" aria-label="${esc('Your keys. '+setup.about)}">${SETUPS.BOARD.map(r=>`<div>${r.map(c=>{const a=Object.keys(SETUPS.JOBS).find(a=>setup.map[a]?.includes(c));return `<i data-key="${c}" class="${a?SETUPS.JOBS[a]:''}${c==='KeyF'||c==='KeyJ'?' bump':''}">${esc(setup.label(c).replace('Right ',''))}</i>`;}).join('')}</div>`).join('')}</div>
      <p class="boardKey"><span class="steer">Steer</span><span class="grab">Grab</span><span class="pop">Pop</span><span class="more">Extras</span></p>
      <p id="heard" role="status">Click the picture, then hold the keys you use together, like steer, pop and grab. Each one your keyboard hears lights up.</p>`;
  const HANDS=`<details><summary>Comfortable hands</summary><p>Keep the keyboard right in front of you, shoulders loose, elbows by your sides and wrists straight. Rest your fingers, don’t press them down.</p>
      <p><b>MacBook:</b> the arrow keys are small and far to the right, which bends your right wrist. Home row keeps both hands in the middle, with the trackpad free between them.</p>
      <p><b>Windows:</b> pressing Shift five times opens Sticky Keys. Home row uses A instead of Shift. Or turn it off in Settings, Accessibility, Keyboard, Sticky keys, “Keyboard shortcut for Sticky keys”.</p>
      <p><b>If a key stays dark</b> while you hold others, your keyboard can’t send them together. Try another layout, or change that key below.</p></details>`;
  function tryKeys(el){
    const b=el.querySelector('#board'), held=new Set();let most=0;if(!b)return;
    const show=()=>{b.querySelectorAll('[data-key]').forEach(k=>k.classList.toggle('on',held.has(k.dataset.key)));const n=held.size;if(n>most){most=n;const h=el.querySelector('#heard');if(h)h.textContent=`Heard ${n} key${n>1?'s':''} at once: ${[...held].map(SETUPS.keyLabel).join(' + ')}.`;}};
    b.onclick=()=>{b.focus({preventScroll:true});most=0;};
    b.onkeydown=e=>{if(['Tab','Escape'].includes(e.key)||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();e.stopPropagation();if(!e.repeat){held.add(e.code);show();}};
    b.onkeyup=e=>{held.delete(e.code);if(!held.size)most=0;show();};b.onblur=()=>{held.clear();most=0;show();};
  }
  function keyPage(){
    const setup=keySetup(), feel=o.state().keyFeel||'normal';
    return `${choice('keyLayout','Layout',layouts(SETUPS.KEYLAYOUTS),setup.id)}<small>${setup.about}${setup.changed?' You have changed some of it.':''}</small>
      ${picture(setup)}${HANDS}
      ${choice('keyFeel','Turning with keys',{soft:'Smooth',normal:'Balanced',quick:'Quick'},feel)}<small>${SETUPS.TURNING[feel]}</small>
      <p id="bindNote" role="status">${esc(note)||'Tap a key below, then press the one you want instead.'}</p>
      ${rows(setup)}<small>Esc always pauses.</small>
      ${setup.changed?'<button data-reset="key">Put this layout back</button>':''}<button data-all="key">All controls</button>`;
  }
  let kind='', page=null, redraw=null;
  function wire(el,which,again){
    root=el;kind=which;redraw=again;tryKeys(el);
    el.onclick=e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset;
      if(d.cal){
        if(d.cal==='start'||d.cal==='again')startCal();
        else{const {who}=o.pad();stop();note='';if(d.cal==='reset')savePad(who,{cal:null});draw();}
        return;
      }
      if(d.wheel){
        const {who,setup}=o.pad();stop();savePad(who,{wheel:!setup.wheel});draw();return;
      }
      if(d.model){
        const {who}=o.pad();stop();note='';
        savePad(who,{model:who.pocket?'auto':'pocket',layout:who.pocket?'aetr':'pocket',map:{},switches:null,wheel:null});
        draw();return;
      }
      if(d.switch){
        const action=root.querySelector('.switchMap select').value;
        listen('pad',action);waiting.slot=d.switch;note='';draw();
        root.querySelector('.switchMap select').value=action;return;
      }
      if(d.bind){
        if(waiting?.action===d.bind){put(kind,d.bind,'');stop();draw();return;} // a second tap clears it
        note='';listen(kind,d.bind);draw();
        const now=root.querySelector(`[data-bind="${d.bind}"]`);now.classList.add('wait');now.textContent=kind==='key'?'Press a key…':'Press it now…';now.focus({preventScroll:true});
        say(`${does(kind==='key'?keySetup():o.pad()?.setup,d.bind)}: ${kind==='key'?'press a key':'press a button or push a stick'}. Esc keeps it as it was. Tap again to leave it empty.`);
      }else if(d.tour==='start'){note='';startTour();}else if(d.tour==='stop'){stop();draw();}else if(d.tour==='skip'){nextStep();}
      else if(d.reset){note='';stop();if(d.reset==='pad')savePad(o.pad().who,{map:{},switches:null,wheel:null});else saveKeys({map:{}});draw();}
      else if(d.all){stop();o.help(d.all);}
    };
  }
  // Redraw the page without folding up what someone opened, or losing their place.
  function draw(){
    if(!root?.isConnected||!redraw)return;
    const shut=[...root.querySelectorAll('.binds')].map(d=>[d.dataset.group,d.open]);
    redraw();for(const [g,open] of shut){const d=root.querySelector(`.binds[data-group="${g}"]`);if(d)d.open=open;}
  }
  return {
    keyPage,padPage,wire,draw,stop,keySetup,padSetup,
    forget(){note='';stop();},
    showing:()=>!!root?.isConnected&&kind==='pad'&&!!root.querySelector('.padName,.tour,.padLive'),
    listening:()=>!!waiting,
    pick(what,v){note='';stop();if(what==='keyLayout')saveKeys({layout:v,map:{}});else savePad(o.pad().who,what==='padLayout'?{layout:v,map:{},switches:null,wheel:null}:{dead:+v});},
    // Called every frame with the controller while the page listens for it.
    hear(pad){
      if(!root?.isConnected){stop();return;}
      if(cal){if(waiting.device!==pad.index){stop();draw();}else hearCal(pad);return;}
      if(waiting?.kind!=='pad'||!learner)return;
      if(waiting.device!==pad.index){stop();draw();return;}
      PAD_VIEW.update(root,o.pad().setup,pad);
      if(tour?.letGo){if(learner.free(pad))nextStep();return;}
      const input=learner.poll(pad);if(input){waiting.got=input;took(input);}
    },
    live(read,setup,pad){
      if(!root?.isConnected||kind!=='pad')return;
      PAD_VIEW.update(root,setup,pad);pad=tunePad(pad,setup.cal);
      const on=[...read.down,...read.grab], now=root.querySelector('[data-live=now]');
      const active=Object.keys(DO).filter(a=>setup.map[a].some(i=>padValue(pad,i)>.5&&!((a==='gUp'||a==='gDown')&&setup.map.pop.includes(i))));
      const text=active.map(a=>setup.words?.[a]||short(a)).join(' · ')||'Move a stick or press a button';
      if(now&&now.textContent!==text)now.textContent=text;
      root.querySelectorAll('[data-row]').forEach(r=>r.classList.toggle('on',on.includes(r.dataset.row)));
    }
  };
}

// Physical coordinates are independent of action bindings. Mode 2 puts throttle on the left.
const PAD_VIEW=(()=>{
  const switches=['SA','SE','SB','SC','SD'];
  function sticks(setup){
    if(setup.sticks)return [['Yaw','Throttle'],['Roll','Pitch']].map(pair=>pair.map(s=>setup.sticks.indexOf(s)));
    return [[0,1],[2,3]].map(pair=>pair.map(i=>parseInt(SETUPS.translate('a'+i+'+',setup.who.raw)?.slice(1))));
  }
  function direction(setup,input){
    if(!input?.startsWith('a'))return null;
    const n=parseInt(input.slice(1)), sign=input.includes('+')?1:-1;
    for(const [side,[x,y]] of sticks(setup).entries()){
      if(n===x)return {side,x:sign,y:0};
      if(n===y)return {side,x:0,y:setup.sticks?-sign:sign};
    }
  }
  function diagram(setup,action){
    const radio=!!setup.sticks, target=setup.map[action]?.[0], aim=direction(setup,target);
    const cap=(x,y,name,inputs)=>`<g transform="translate(${x} ${y})" data-cap="${inputs.join(' ')}" class="${inputs.includes(target)?'aim':''}">
      <rect x="-19" y="-13" width="38" height="26" rx="8"/><text y="6">${name}</text></g>`;
    const buttons=radio&&!setup.who.pocket?[]:radio?switches.map((name,i)=>cap([46,46,117,243,314][i],[17,48,32,32,17][i],name,
      Object.keys(setup.switches).filter(k=>setup.switches[k].split(' ')[0]===name))):
      [6,4,5,7,2,3,0,1,9].map((n,i)=>{
        const input=SETUPS.translate('b'+n,setup.who.raw);
        return cap([50,100,260,310,249,293,293,337,180][i],[22,22,22,22,76,50,102,76,70][i],
          setup.who.kind==='ps'?['L2','L1','R1','R2','□','△','✕','○','☰'][i]:['LT','LB','RB','RT','X','Y','A','B','☰'][i],input?[input]:[]);
      });
    return `<div class="padFrame"><svg class="padArt" viewBox="0 0 360 218" role="img" aria-label="${radio?'Drone radio':'Gamepad'} with live sticks and buttons">
      <path fill="#243338" stroke="#608087" stroke-width="2" d="M12 166 Q16 30 67 30 H293 Q344 30 348 166 Q350 226 303 207 L254 176 H106 L57 207 Q10 226 12 166Z"/>
      ${buttons.join('')}
      ${setup.who.pocket?`<g fill="none" stroke="#95aab0" stroke-width="2">
        <path d="M295 62 Q314 33 333 62"/><path data-wheel-needle="" d="M314 65V48" stroke="var(--hot)" stroke-width="4" stroke-linecap="round"/>
        <text x="345" y="58" stroke="none">S1</text>
        ${['SB','SC'].map((lever,i)=>`<g transform="translate(${i?211:149} 33)"><path d="M0 -14V14"/><circle data-lever="${lever}" r="5" stroke="none" fill="var(--hot)"/></g>`).join('')}
      </g>`:''}
      ${[0,1].map(i=>`<g transform="translate(${radio?84+192*i:106+148*i} ${radio?115:145})">
        <circle r="47" fill="#101719" stroke="#658084" stroke-width="3"/><path d="M-42 0H42 M0 -42V42" stroke="#486065" stroke-width="2"/>
        ${aim?.side===i?`<g transform="rotate(${Math.atan2(aim.y,aim.x)*180/Math.PI})"><path fill="var(--hot)" d="M9 -4H27V-13L44 0 27 13V4H9Z"/></g>`:''}
        <circle r="12" data-knob="${i}" fill="#f6fbff" stroke="#839398" stroke-width="3"/>
        <text x="${radio?(i?21:-21):0}" y="${radio?73:68}">${i?'RIGHT':'LEFT'}</text></g>`).join('')}
      ${radio?'<rect x="138" y="123" width="84" height="40" rx="6" fill="#101719"/><text x="180" y="148" style="font-size:12px">SWFT SNOW</text>':''}</svg></div>`;
  }
  function update(root,setup,pad){
    const svg=root.querySelector('.padArt');if(!svg)return;pad=tunePad(pad,setup.cal);
    sticks(setup).forEach(([x,y],i)=>{
      const dx=pad.axes[x]||0, dy=(pad.axes[y]||0)*(setup.sticks?-1:1);
      const k=34/Math.max(1,Math.hypot(dx,dy));
      svg.querySelector(`[data-knob="${i}"]`).setAttribute('transform',`translate(${dx*k} ${dy*k})`);
    });
    const needle=svg.querySelector('[data-wheel-needle]');
    if(needle){
      const v=Math.max(-1,Math.min(1,pad.axes[4]||0));
      needle.setAttribute('transform',`rotate(${v*66} 314 65)`);
      for(const lever of svg.querySelectorAll('[data-lever]')){
        const active=Object.entries(setup.switches).find(([input,name])=>name.startsWith(lever.dataset.lever+' ')&&padValue(pad,input)>.5);
        lever.setAttribute('cy',active?(active[1].endsWith('↑')?-13:13):0);
      }
    }
    for(const cap of svg.querySelectorAll('[data-cap]'))
      cap.classList.toggle('lit',cap.dataset.cap.split(' ').some(i=>i&&padValue(pad,i)>.5));
  }
  return {diagram,update,direction,switches};
})();
