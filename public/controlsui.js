/* The Keyboard and Controller pages of the ride menu: pick a layout, change any key, button or stick, and see a controller move live.
   `o` is what hub.js lends it: esc, choice, state (S), keep, pad() for the controller in use, changed() after an edit, and hold() while it listens. */
function makeControlsUI(o){
  const {esc,choice}=o, {DO,GROUPS,PAIR}=SETUPS;
  let root=null, waiting=null, learner=null, tour=null, note='';
  const keySetup=()=>SETUPS.forKeys(o.state().keymap), padSetup=who=>SETUPS.forPad(who,o.state().padmaps?.[who.key]);
  const short=a=>DO[a][0].split(':')[0], layouts=all=>Object.entries(all).map(([k,l])=>[k,l.name]);
  const rows=(setup,only)=>GROUPS.map(([title,ids],i)=>{
    const have=ids.filter(a=>!only||only(a));
    return `<details class="binds" data-group="${title}" ${i<2?'open':''}><summary>${title}</summary>${have.map(a=>`<div data-row="${a}"><span>${DO[a][0]}</span><button data-bind="${a}" aria-label="${esc(DO[a][0])}: ${esc(setup.map[a].map(setup.label).join(' or ')||'not set')}. Change">${setup.map[a].length?setup.map[a].map(i=>`<kbd>${esc(setup.label(i))}</kbd>`).join(''):'<em>Not set</em>'}</button></div>`).join('')}</details>`;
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
  function stop(){waiting=null;learner=null;tour=null;removeEventListener('keydown',onKey,true);o.hold(false);}
  function listen(kind,action){
    stop();waiting={kind,action};o.hold(true);addEventListener('keydown',onKey,true);
    if(kind==='pad')learner=makePadLearner(o.pad().pad);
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
    ['pop','Pop','Press the button you want to jump with. A trigger is good. On a drone radio you can raise the throttle.'],['gRight','Grab right','Push the stick you want to grab with to the right.'],['gLeft','Grab left','Press the one for left.'],['gUp','Grab the nose','Push the grab stick forward. On a drone radio, raise the throttle.'],['gDown','Grab the tail','Pull the grab stick back, or press the one for the tail.'],
    ['tweak','Bigger grabs','Press a button to hold for bigger grabs. It also makes you run on foot.'],['camera','Change camera','Press a button for the next camera.'],['pause','Pause','Press a button to pause.']];
  function startTour(){const found={};listen('pad','right');tour={at:0,found,letGo:false};draw();}
  function nextStep(){
    const have=a=>tour.found[a]!==undefined;
    do tour.at++;while(tour.at<TOUR.length&&have(TOUR[tour.at][0]));
    if(tour.at>=TOUR.length){finishTour();return;}
    waiting={kind:'pad',action:TOUR[tour.at][0]};learner=makePadLearner(o.pad().pad);tour.letGo=false;draw();
  }
  function finishTour(){
    const who=o.pad()?.who, found=tour.found;stop();if(!who)return;
    // Start from nothing: a button named here must not keep an old job as well. What was skipped keeps its place if that place is still free.
    const setup=padSetup(who), used=new Set(Object.values(found).flat()), map={};
    for(const a in DO)map[a]=found[a]?.length?found[a]:setup.map[a].filter(i=>!used.has(i));
    savePad(who,{map});say('Saved. Push things below to try it out.');draw();
  }
  function took(input){
    const a=waiting.action;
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
  const meter=()=>`<div class="padLive" aria-hidden="true"><div><span class="dish"><i data-live="body"></i></span>Steer</div><div><span class="dish"><i data-live="hand"></i></span>Grab</div><div class="padNow"><span data-live="now">Press something</span></div></div>`;
  function padPage(){
    const at=o.pad();
    if(!at)return `<p>Connect a controller, then press any button on it. This page finds it by itself.</p>${HOWTO}`;
    const {who}=at, setup=padSetup(who);
    if(tour){
      const [,title,text]=TOUR[tour.at];
      return `<div class="tour"><small>Step ${tour.at+1} of ${TOUR.length}</small><h4>${title}</h4><p>${tour.letGo?`Got it: <b>${esc(setup.label(waiting.got))}</b>. Now let go, or bring it back to where it was.`:text}</p><div class="two"><button data-tour="skip">Skip</button><button data-tour="stop">Stop</button></div></div>`;
    }
    const all=SETUPS.layoutsFor(who);
    return `<p class="padName"><b>${esc(who.name)}</b> is connected</p>${who.sure?'':'<p>The game doesn’t know this controller, so its buttons may be mixed up. Set it up step by step and it will remember.</p>'}
      ${meter()}
      ${choice('padLayout','Layout',layouts(all),setup.id)}<small>${setup.about}${setup.changed?' You have changed some of it.':''}</small>
      <button data-tour="start" class="${who.sure?'':'main'}">Set up step by step</button>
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
      if(d.bind){
        if(waiting?.action===d.bind){put(kind,d.bind,'');stop();draw();return;} // a second tap clears it
        note='';listen(kind,d.bind);draw();
        const now=root.querySelector(`[data-bind="${d.bind}"]`);now.classList.add('wait');now.textContent=kind==='key'?'Press a key…':'Press it now…';now.focus({preventScroll:true});
        say(`${DO[d.bind][0]}: ${kind==='key'?'press a key':'press a button or push a stick'}. Esc keeps it as it was. Tap again to leave it empty.`);
      }else if(d.tour==='start'){note='';startTour();}else if(d.tour==='stop'){stop();draw();}else if(d.tour==='skip'){nextStep();}
      else if(d.reset){note='';stop();if(d.reset==='pad')savePad(o.pad().who,{map:{}});else saveKeys({map:{}});draw();}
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
    pick(what,v){note='';stop();if(what==='keyLayout')saveKeys({layout:v,map:{}});else savePad(o.pad().who,what==='padLayout'?{layout:v,map:{}}:{dead:+v});},
    // Called every frame with the controller while the page listens for it.
    hear(pad){
      if(!root?.isConnected){stop();return;}
      if(waiting?.kind!=='pad'||!learner)return;
      if(tour?.letGo){if(learner.free(pad))nextStep();return;}
      const input=learner.poll(pad);if(input){waiting.got=input;took(input);}
    },
    live(read,setup){
      if(!root?.isConnected||kind!=='pad')return;
      const put=(name,[x,y])=>{const el=root.querySelector(`[data-live=${name}]`);if(el)el.style.transform=`translate(${(x*22).toFixed(1)}px,${(-y*22).toFixed(1)}px)`;};
      put('body',read.body);put('hand',read.hand);
      const on=[...read.down,...read.grab], now=root.querySelector('[data-live=now]'), text=read.down.map(short).join(', ')||'Press something';
      if(now&&now.textContent!==text)now.textContent=text;
      root.querySelectorAll('[data-row]').forEach(r=>r.classList.toggle('on',on.includes(r.dataset.row)));
    }
  };
}
