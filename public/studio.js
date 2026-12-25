/* The replay studio: plays a recorded line back, cuts it into clips, and saves it as a video.
   An edit is a list of clips. Each one is a stretch of the recording with its own speed and camera.
   An action camera clip also keeps its `shot`: the camera, lens, mount and look, as actioncam.js describes them. Times are in seconds. */
const EDIT={
  // Landing timer resets when a jump or rail exit reaches snow. Preserve
  // the source time when an edit changes speed, trims or repeats a trick.
  landings(take){
    const {data,time,cols}=take.me, n=cols.length, col=cols.indexOf('reviewTime');
    const events=[];
    const number=(i,k)=>{
      const c=cols.indexOf(k);
      return c<0?take.me.fixed?.[k]:data[i*n+c];
    };
    if(col<0)return (take.marks||[]).map(m=>({src:m.t,name:m.name}));
    let prev=0;
    for(let j=0;j<time.length;j++){
      const timer=data[j*n+col];
      if(timer>prev+.5){
        const src=time[j],mark=take.marks?.find(m=>Math.abs(m.t-src)<.08);
        const hit=number(j,'review.hit'), error=number(j,'review.error');
        const report=Number.isFinite(hit)&&Number.isFinite(error)?
          Math.round(number(j,'v')*3.6)+' km/h on exit · '+Math.round(error)+'° off · '+hit.toFixed(1)+' m/s impact':'';
        events.push({src,name:mark?.name||'Landing',report});
      }
      prev=timer;
    }
    return events;
  },
  windows(edit,events){
    const out=[];let base=0;
    for(const c of edit.clips){
      for(const e of events)if(e.src>=c.from&&e.src<c.to){
        const at=s=>base+(s-c.from)/c.rate;
        out.push({...e,time:at(e.src),from:at(Math.max(c.from,e.src-1.6)),
          to:at(Math.min(c.to,e.src+1.1)),rate:c.rate});
      }
      base+=EDIT.span(c);
    }
    return out;
  },
  cameras:live=>[...Object.entries(live),['filmer','Filmer'],['side','Side by side'],['knuckle','Under the jump'],['long','Long lens']],
  SHAPES:{wide:['Wide 16:9',1920,1080],tall:['Tall 9:16',1080,1920],square:['Square',1080,1080],post:['Post 4:5',1080,1350]},
  SPEEDS:[.25,.5,1,2],
  start:(take,cam='mid',shape='wide',shot)=>EDIT.dress({shape,stamp:true,title:'',clips:[{from:0,to:take.length,rate:1,cam,look:[0,0]}]},shot),
  // Give every action camera clip settings: the ones already in this video, or else yours from the ride.
  dress(e,shot){for(const c of e.clips)if(c.cam==='action'&&!c.shot){const s=e.clips.find(k=>k.shot)?.shot||shot;if(s)c.shot=structuredClone(s);}return e;},
  span:c=>(c.to-c.from)/c.rate,
  length:e=>e.clips.reduce((n,c)=>n+EDIT.span(c),0),
  // Which clip is on screen at a moment of the finished video, and which moment of the ride it shows.
  at(e,t){
    let start=0;
    for(let i=0;i<e.clips.length;i++){
      const c=e.clips[i], d=EDIT.span(c);
      if(t<start+d||i===e.clips.length-1)return {i,start,src:c.from+Math.min(d,Math.max(0,t-start))*c.rate};
      start+=d;
    }
  },
  CREW:['side','knuckle','long'], SIZES:[[-1,'Wide'],[0,'Medium'],[1,'Close']],
  GRADES:[['natural','Natural'],['film','Film'],['dusk','Dusk'],['mono','Mono']],
  /* Cut a trick the way ski films do: ride in with the skier next to you, then see it once more, slowly, from under the jump. */
  film(t,length){
    const part=(a,b,rate,cam,size=0)=>({from:Math.max(0,a),to:Math.min(length,b),rate,cam,look:[0,0],size});
    return [part(t.off-1.6,t.land+1.3,1,'side'),part(t.off-(t.rail?.1:.3),t.land+.5,.5,'knuckle')];
  },
  // The whole line: only the tricks, a new angle each time, and the longest one twice.
  montage(tricks,length){
    const cams=['side','knuckle','side','long'], big=tricks.reduce((a,b)=>b.land-b.off>a.land-a.off?b:a,tricks[0]), out=[];let last=0;
    tricks.forEach((t,i)=>{
      const [first,again]=EDIT.film(t,length);
      const cam=cams[i%cams.length], lead=cam==='side'||t.rail?1.3:.6; // from below, the jump hides you until you are nearly at the lip
      if(t===big)out.push({...first,from:Math.min(t.off-.2,Math.max(last,first.from))},again);
      else out.push({...first,cam,from:Math.max(0,Math.min(t.off-.2,Math.max(last,t.off-lead))),to:Math.min(length,t.land+1)});
      last=out.at(-1).to;
    });
    return out;
  },
  // What a photographer would shoot of one trick, best first.
  proofs(t){
    const d=t.land-t.off, p=(src,cam,size,look=[0,0])=>({src,cam,size,look});
    return [p(t.best,'side',1),p(t.best,'knuckle',0),p(t.best,'long',0),p(t.off+d*.2,'side',0),p(t.best,'side',0,[-.75,0]),p(t.land+.12,'side',0)];
  },
  // When a moment of the ride is first on screen, or nothing if it was cut out.
  when(e,src){let at=0;for(const c of e.clips){if(src>=c.from&&src<=c.to)return at+(src-c.from)/c.rate;at+=EDIT.span(c);}return null;},
  /* The 180 degree rule: a film camera's shutter is open for half of each frame, so whatever moves is smeared over half the way it
     goes before the next one. At 24 frames a second that is 1/48 s, the look of cinema. A fast shutter freezes each picture. */
  RATES:[[24,'24 cinema'],[30,'30'],[60,'60 smooth']], SHUTTERS:[['180','180° natural'],['fast','Fast, crisp']],
  shutter(e){
    const fps=[24,30,60].includes(e.fps)?e.fps:24, turn=e.shutter==='fast'?1/8:1/2;
    return {fps,turn,open:turn/fps,parts:turn<.5?1:{24:4,30:3,60:2}[fps]}; // `parts`: pictures laid over each other for one saved frame
  },
  LEAST:.1,
  // Each change returns false when there is nothing to do, so a button can say so.
  split(e,t){
    const {i,src}=EDIT.at(e,t), c=e.clips[i];
    if(src-c.from<EDIT.LEAST||c.to-src<EDIT.LEAST)return false;
    e.clips.splice(i,1,{...structuredClone(c),to:src},{...structuredClone(c),from:src});return true;
  },
  trim(e,t,side){
    const {i,src}=EDIT.at(e,t), c=e.clips[i];
    if(side==='start'?c.to-src<EDIT.LEAST||src<=c.from:src-c.from<EDIT.LEAST||src>=c.to)return false;
    c[side==='start'?'from':'to']=src;return true;
  },
  // Drag one end of a clip to another moment of the ride. It can go back out over what was cut off before.
  pull(e,i,side,src,length){
    const c=e.clips[i];
    if(side==='from')c.from=Math.max(0,Math.min(c.to-EDIT.LEAST,src));else c.to=Math.min(length,Math.max(c.from+EDIT.LEAST,src));
  },
  // The same camera on every clip.
  match(e,i){const {cam,look,size,shot}=e.clips[i];for(const c of e.clips){Object.assign(c,{cam,look:[...look],size});if(shot)c.shot=structuredClone(shot);}},
  remove(e,i){if(e.clips.length<2)return false;e.clips.splice(i,1);return true;},
  copy(e,i){e.clips.splice(i+1,0,structuredClone(e.clips[i]));return true;}
};
const clock=t=>{const n=Math.round(t*10)/10;return Math.floor(n/60)+':'+(n%60).toFixed(1).padStart(4,'0');};

// Short enough to read whole in the top bar: "Today 2:46 AM · 0:39".
const lineName=(x,now=Date.now())=>{
  const d=new Date(x.at), s=Math.round(x.length);
  return (d.toDateString()===new Date(now).toDateString()?'Today':d.toLocaleDateString([],{month:'short',day:'numeric'}))+' '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
const ICON=(()=>{
  const line=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    play:line('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'), pause:line('<path d="M8 5v14M16 5v14" stroke-width="3.5"/>'),
    back:line('<path d="M15 5l-7 7 7 7"/>'), on:line('<path d="M9 5l7 7-7 7"/>'),
    undo:line('<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3"/>'),
    photo:line('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>'),
    big:line('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'), small:line('<path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/>'),
    tricks:line('<path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4zM19 17v4M17 19h4"/>'),
    camera:line('<rect x="3" y="7" width="12" height="11" rx="2"/><path d="M15 11l6-3v9l-6-3"/>'),
    clip:line('<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8.2L20 18M8.2 15.8L20 6"/>'),
    look:line('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 000-17z" fill="currentColor"/>'),
    text:line('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'), video:line('<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M8 3.5h8M8 20.5h8"/>')
  };
})();

/* The last lines you rode, on this device. An edited line stays until you delete it. */
const TAKES=(()=>{
  let db;const KEEP=8;
  const open=()=>db||=new Promise((ok,no)=>{const r=indexedDB.open('laps-takes',1);r.onupgradeneeded=()=>r.result.createObjectStore('takes',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error);};});
  const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('takes',mode),q=f(t.objectStore('takes'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'));});};
  return {
    all:async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at),
    put:t=>run('readwrite',s=>s.put(t)), remove:id=>run('readwrite',s=>s.delete(id)),
    // Which of these are too old to keep.
    old:list=>list.filter(t=>!t.edit).slice(KEEP)
  };
})();

/* app: {world(), cameras, camera(), esc, sheet(html), shut(), leave(), keepClip(file), changed()} */
function makeStudio(app){
  const $=id=>document.getElementById(id), root=$('v-replay'), over=$('over');
  let takes=[], take=null, edit=null, undo=[], t=0, playing=false, cut=true, busy=null, link='', saveAt=0, noteAt=0;
  const ready=(async()=>{try{takes=[...takes,...await TAKES.all()];}catch{}app.changed();})();
  const W=()=>app.world(), here=()=>EDIT.at(edit,t), total=()=>EDIT.length(edit);
  let tricks=[], pose=null; // `pose` is a photo being taken: it says what to show in place of the video
  let unsaved=null,loop=null,events=[],windows=[];
  function endLoop(){
    loop=null;
    if($('stLoop'))$('stLoop').textContent='Loop at ¼×';
  }
  const flush=()=>{clearTimeout(saveAt);const x=unsaved;unsaved=null;if(x)TAKES.put(x).catch(()=>say('This browser couldn’t save your edit. Save the video before you leave.'));};
  const store=later=>{if(unsaved!==take)flush();unsaved=take;clearTimeout(saveAt);if(later)saveAt=setTimeout(flush,250);else flush();};

  /* The world asks for one picture: which moment of the ride, from where, and how much time has passed since the last. */
  // Clips and photos the studio makes for you start with film color and a blurred background, unless you picked something else.
  const film=pro=>({grade:edit.grade||(pro?'film':'natural'),soft:edit.soft??!!pro});
  function step(real){
    if(pose){const p=pose, first=!p.on;p.on=true;p.t=first?p.t:Math.min(p.src,p.t+real);return {exporting:true,src:p.t,dt:first?0:real,cut:first,cam:p.cam,look:p.look,size:p.size,shot:p.cam==='action'?p.shot:null,film:film(p.pro)};}
    const was=here(), before=t;let jumped=cut;cut=false;
    if(playing||busy){
      if(loop&&!busy){
        t+=real*.25/loop.rate;
        if(t>=loop.to){t=loop.from;jumped=true;}
      }else t+=real;
      if(t>=total()){t=total();if(!busy)stop();}
    }
    const now=here(), c=edit.clips[now.i];
    if(now.i!==was.i&&(Math.abs(c.from-edit.clips[was.i].to)>.05||c.cam!==edit.clips[was.i].cam))jumped=true;
    const dt=jumped?0:(t-before)*c.rate, {fps,turn}=EDIT.shutter(edit), open=busy?.slice?busy.slice*c.rate:turn*Math.min(dt,c.rate/fps);
    return {open,exporting:!!busy,src:now.src,dt,cut:jumped,cam:c.cam,look:c.look,size:c.size||0,film:film(),shot:c.cam==='action'?c.shot:null};
  }
  /* What is written on the picture. The same drawing goes on the preview and into the video. */
  function draw(g,w,h){
    const p=W().stats(), u=Math.min(w,h)/100, face='Archivo, system-ui, sans-serif';
    g.textBaseline='alphabetic';g.fillStyle='#fff';g.shadowColor='#0b1830a0';g.shadowBlur=u*1.6;g.shadowOffsetY=u*.25;
    if(edit.stamp){
      g.textAlign='left';g.font=`800 ${u*13}px ${face}`;
      const n=String(Math.round(p.v*3.6)), y=h-u*6;g.fillText(n,u*6,y);
      const x=u*7.5+g.measureText(n).width;g.font=`600 ${u*4}px ${face}`;g.fillText('km/h',x,y);
      if(p.ttl>0&&p.msg){
        g.textAlign='right';g.fillStyle='#f2b84b';
        const lines=p.msg.split('  +')[0].split(' · ').slice(-3);let size=u*5.4;g.font=`700 ${size}px ${face}`;
        const wide=Math.max(...lines.map(l=>g.measureText(l).width)), room=w-u*10-x-u*10;if(wide>room)g.font=`700 ${size*=Math.max(.45,room/wide)}px ${face}`;
        g.shadowColor='transparent';
        lines.forEach((l,i)=>{const by=y-(lines.length-1-i)*size*1.55, lw=g.measureText(l).width, pad=size*.4;g.fillStyle='#14181be0';g.beginPath();g.rect(w-u*6-lw-pad*2,by-size*1.02,lw+pad*2,size*1.42);g.fill();g.fillStyle='#f2b84b';g.fillText(l,w-u*6-pad,by);});
        g.shadowColor='#0b1830a0';
      }
    }
    const show=Math.min(1,t/.35,(3-t)/.5);
    if(edit.title&&show>0){
      g.globalAlpha=Math.max(0,show);g.fillStyle='#fff';g.textAlign='center';let size=u*9;g.font=`800 ${size}px ${face}`;
      const wide=g.measureText(edit.title).width;if(wide>w*.86)g.font=`800 ${size*=w*.86/wide}px ${face}`;
      g.fillText(edit.title,w/2,h*.3);g.globalAlpha=1;
    }
    g.shadowColor='transparent';
  }
  function drawn(){
    if(busy||pose)return;
    const k=Math.min(2,devicePixelRatio||1), w=Math.round(over.clientWidth*k), h=Math.round(over.clientHeight*k);
    if(over.width!==w||over.height!==h){over.width=w;over.height=h;}
    const g=over.getContext('2d');g.clearRect(0,0,w,h);if(w&&h)draw(g,w,h);
    tick();
  }
  const refresh=()=>{if(take&&W()&&!playing&&!busy&&!pose)W().shoot(0);};
  function go(to){endLoop();t=Math.min(total(),Math.max(0,to));cut=true;refresh();}
  function play(){if(busy)return;if(t>=total()-.02){t=0;cut=true;}playing=true;W().run(true);buttons();}
  function stop(){playing=false;W()?.run(false);buttons();}

  /* ---------- the screen ---------- */
  // A few words over the picture. They leave by themselves, so they never push the controls around.
  function say(text){clearTimeout(noteAt);const el=$('stNote');if(!el)return;el.textContent=text;if(text)noteAt=setTimeout(()=>{el.textContent='';},6000);}
  function change(f,no){
    const was=JSON.stringify(edit);
    if(f()===false){say(no||'');return;}
    if(JSON.stringify(edit)===was)return;
    undo.push(was);if(undo.length>60)undo.shift();
    take.edit=edit;store();say('');t=Math.min(t,total());cut=true;parts();refresh();
  }
  // One row of choices with its name in front. On a phone a long row slides sideways.
  const pick=(name,items,on,label=name)=>`<div class="stRowOf"><span>${label}</span><div class="stChips" role="group" aria-label="${label}" data-keep="${name}">${items.map(([v,n])=>`<button data-${name.toLowerCase()}="${v}" aria-pressed="${String(v)===String(on)}">${n}</button>`).join('')}</div></div>`;
  const TABS=[['tricks','Tricks'],['camera','Camera'],['clip','Clip'],['look','Look'],['text','Text'],['video','Video']];
  let tab='';
  function show(name){
    tab=name;root.dataset.tab=name;
    root.querySelectorAll('[data-goto]').forEach(b=>b.setAttribute('aria-selected',b.dataset.goto===name));
    reveal();if(name==='study')tick();
  }
  // Bring the choice in use into sight when its row is longer than the screen.
  function reveal(){root.querySelectorAll('.stChips [aria-pressed=true]').forEach(b=>{const row=b.parentElement;if(row.scrollWidth>row.clientWidth)row.scrollLeft=b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2;});}
  function enlarge(on){
    document.body.classList.toggle('stBig',on);const b=$('stFit');if(!b)return;
    b.innerHTML=on?ICON.small:ICON.big;b.setAttribute('aria-label',on?'Show the editing tools':'Make the picture bigger');
  }
  let panel=null, filming=null; // the clip whose action camera is being set up
  function setup(c){stop();filming={c,was:JSON.stringify(edit)};panel.show();}
  function build(){
    root.innerHTML=`<header><button id="stBack" aria-label="Back to the mountain">${ICON.back}</button>
      <select id="stTake" aria-label="Recorded line"></select>
      <button id="stSave" class="main">Save video</button></header>
      <p id="stNote" role="status"></p><button id="stFit"></button>
      <div class="desk"><div class="stTop">
        <div class="stRow"><button id="stPlay"></button><button data-nudge="-.1" aria-label="Back a tenth of a second">${ICON.back}</button><button data-nudge=".1" aria-label="Forward a tenth of a second">${ICON.on}</button><b id="stTime"></b><button data-do="photo" aria-label="Take a photo" title="Take a photo">${ICON.photo}</button><button id="stUndo" aria-label="Undo" title="Undo">${ICON.undo}</button></div>
        <div id="stLine" role="slider" tabindex="0" aria-label="Position in the video" aria-valuemin="0"><div id="stMarks"></div><div id="stClips"></div><b class="grip" data-grip="from" aria-hidden="true"></b><b class="grip" data-grip="to" aria-hidden="true"></b><i id="stHead"></i></div></div>
      <div class="tray"><section id="stFilm" data-tab="tricks"><h3>Film a trick</h3>
        <select id="stTrick" aria-label="Trick to film"></select>
        <div class="stChips"><button id="stClip">Make a clip</button><button id="stShoot">Photos</button><button id="stMontage" aria-label="Edit my whole line">Whole line</button><button id="stStudy">Analyze</button></div></section>
        <div id="stOpts"></div></div>
      <div id="studyRun"><div class="head"><h3>Trick analysis &amp; ghost</h3><button id="stStudied">Done</button></div>
        <label>Review a landing<select id="stEvent"></select></label>
        <p id="stReport"></p><div class="two"><button id="stJump">Go to contact</button><button id="stLoop">Loop at ¼×</button></div>
        <output id="stNumbers"></output>
        <label>Ghost run<select id="stGhost"></select></label>
        <p id="ghostHelp"></p>
      </div>
      <div class="stTabs" role="tablist" aria-label="Editing tools">${TABS.map(([k,n])=>`<button role="tab" data-goto="${k}">${ICON[k]}<span>${n}</span></button>`).join('')}</div></div>
      <div id="stCam" role="dialog" aria-label="Action camera for this clip" hidden></div>`;
    panel=makeCamPanel($('stCam'),{done:'Done',slow:false,get:()=>ACTIONCAM.clean(filming?.c.shot),
      set:o=>{if(!filming)return;filming.c.shot=o;take.edit=edit;store(true);cut=true;refresh();},
      // However much you try in the panel, it is one step to undo.
      close:()=>{if(!filming)return;const {was}=filming;filming=null;if(was!==JSON.stringify(edit)){undo.push(was);flush();}parts();root.querySelector('[data-setup]')?.focus({preventScroll:true});}});
    $('stBack').onclick=()=>app.leave();
    $('stTake').onchange=e=>load(takes.find(x=>x.id===e.target.value));
    const chosen=()=>tricks[+$('stTrick').value];
    $('stTrick').onchange=()=>{const k=chosen(), at=k&&EDIT.when(edit,k.best);if(at!=null){stop();go(at);}};
    const direct=(clips,said)=>{stop();change(()=>{edit.clips=clips;edit.stamp=false;Object.assign(edit,film(true));t=0;});say(said);play();};
    $('stClip').onclick=()=>{const k=chosen();if(k)direct(EDIT.film(k,take.length),'Filmed from beside you, then again in slow motion. Change any clip with the tools below, or Undo.');};
    $('stMontage').onclick=()=>direct(EDIT.montage(tricks,take.length),'Your tricks, back to back. Change any clip with the tools below, or Undo.');
    $('stShoot').onclick=()=>shootTrick(chosen());
    $('stEvent').onchange=$('stJump').onclick=()=>{
      const w=windows[+$('stEvent').value];if(w){$('stReport').textContent=w.report||'';stop();go(w.time);}
    };
    $('stLoop').onclick=()=>{
      if(loop){stop();endLoop();return;}
      const w=windows[+$('stEvent').value];if(!w)return;
      loop=w;t=w.from;cut=true;$('stLoop').textContent='End loop';play();
    };
    $('stGhost').onchange=e=>{
      W().compare(takes.find(x=>x.id===e.target.value));
      cut=true;refresh();
    };
    $('stSave').onclick=ask;$('stFit').onclick=()=>enlarge(!document.body.classList.contains('stBig'));enlarge(false);
    $('stStudy').onclick=()=>show('study');$('stStudied').onclick=()=>show('tricks');
    $('stPlay').onclick=()=>playing?stop():play();
    $('stUndo').onclick=()=>{if(!undo.length)return;edit=take.edit=JSON.parse(undo.pop());fit();store();t=Math.min(t,total());cut=true;parts();refresh();};
    const line=$('stLine'), seek=(x,snap)=>{
      const r=line.getBoundingClientRect(), sum=total();stop();let to=(x-r.left)/r.width*sum;
      // A tap close to a trick's dot goes right to it.
      if(snap)for(const m of $('stMarks').children){const at=+m.dataset.at;if(Math.abs(at-to)/sum*r.width<14)to=at;}
      go(to);
    };
    let grip=null;
    line.onpointerdown=e=>{
      line.setPointerCapture(e.pointerId);const side=e.target.dataset.grip;
      if(!side)return seek(e.clientX,e.clientY<$('stClips').getBoundingClientRect().top);
      stop();endLoop();const {i,start}=here(), c=edit.clips[i];
      grip={side,i,start,c,x:e.clientX,src:c[side],px:line.clientWidth/total(),was:JSON.stringify(edit)};root.classList.add('pulling');
    };
    line.onpointermove=e=>{
      if(!line.hasPointerCapture(e.pointerId))return;
      if(!grip)return seek(e.clientX);
      const {side,i,start,c,x,src,px}=grip, strip=$('stClips');
      EDIT.pull(edit,i,side,src+(e.clientX-x)/px*c.rate,take.length);
      // The end under your finger moves and the rest of the clip stays where it is.
      strip.style.width=total()*px+'px';strip.style.marginLeft=side==='from'?(c.from-src)/c.rate*px+'px':'';strip.children[i].style.flexGrow=EDIT.span(c);
      t=side==='from'?start+.001:start+EDIT.span(c)-.001;cut=true;refresh();
    };
    line.onpointerup=line.onpointercancel=()=>{
      if(!grip)return;const {was}=grip;grip=null;root.classList.remove('pulling');$('stClips').style.cssText='';
      if(was!==JSON.stringify(edit)){undo.push(was);take.edit=edit;store();}
      parts();
    };
    root.querySelector('.desk').addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset, i=here().i, c=edit.clips[i];
      if(d.goto)show(d.goto);
      else if(d.nudge){stop();go(t+ +d.nudge);}
      else if(d.do==='photo')photo({src:here().src,cam:c.cam,look:c.look,size:c.size||0,shot:c.shot});
      else if(d.do==='split')change(()=>EDIT.split(edit,t),'Move the playhead inside a clip to split it.');
      else if(d.do==='start'||d.do==='end')change(()=>{const a=here();if(!EDIT.trim(edit,t,d.do))return false;if(d.do==='start')t=a.start;},'There is nothing to trim on that side.');
      else if(d.do==='copy')change(()=>EDIT.copy(edit,i));
      else if(d.do==='remove')change(()=>{const a=here();if(!EDIT.remove(edit,i))return false;t=a.start;},'This is the only clip. Split it first, then delete the part you don’t want.');
      else if(d.camera)change(()=>{const v=app.cameras.find(([k])=>String(k)===d.camera);c.cam=v[2]??v[0];c.look=[0,0];EDIT.dress(edit,app.shot());});
      else if(d.aim)change(()=>{c.look=[0,0];});
      else if(d.all)change(()=>EDIT.match(edit,i));
      else if(d.framing)change(()=>{c.size=+d.framing;});
      else if(d.colour)change(()=>{edit.grade=d.colour;});
      else if(d.background)change(()=>{edit.soft=d.background==='soft';});
      else if(d.setup)setup(c);
      else if(d.speed)change(()=>{const a=here();c.rate=+d.speed;t=a.start+(a.src-c.from)/c.rate;});
      else if(d.shape)change(()=>{edit.shape=d.shape;fit();});
      else if(d.words)change(()=>{edit.stamp=d.words==='on';});
      else if(d.drop){if(b.dataset.sure){const x=take;takes=takes.filter(k=>k!==x);clearTimeout(saveAt);unsaved=null;TAKES.remove(x.id).catch(()=>{});app.changed();if(takes.length)load(takes[0]);else app.leave();}else{b.dataset.sure=1;b.textContent='Tap again to delete it for good';}}
    });
  }
  const camName=c=>app.cameras.find(([k,,v])=>JSON.stringify(v??k)===JSON.stringify(c.cam))?.[0];
  function parts(){
    endLoop();
    windows=EDIT.windows(edit,events);
    const pick=$('stEvent');
    pick.innerHTML=windows.map((w,i)=>`<option value="${i}">${clock(w.time)} · ${app.esc(w.name)}</option>`).join('')||'<option>No landings in this edit</option>';
    $('stReport').textContent=windows[0]?.report||'';
    pick.disabled=$('stLoop').disabled=$('stJump').disabled=!windows.length;
    const sum=total();
    const choice=x=>`<option value="${x.id}" ${x===take?'selected':''}>${lineName(x)}</option>`, mine=takes.filter(x=>x.edit), rest=takes.filter(x=>!x.edit);
    $('stTake').innerHTML=mine.length?`<optgroup label="Edited, kept until you delete them">${mine.map(choice).join('')}</optgroup>${rest.length?`<optgroup label="Last lines">${rest.map(choice).join('')}</optgroup>`:''}`:rest.map(choice).join('');
    $('stClips').innerHTML=edit.clips.map((c,i)=>`<span style="flex:${EDIT.span(c)} 0 0" data-i="${i}"><b>${app.cameras.find(([k])=>k===camName(c))?.[1]||''}${c.rate!==1?` ${c.rate}×`:''}</b></span>`).join('');
    let at=0;$('stMarks').innerHTML=edit.clips.map(c=>{const s=at;at+=EDIT.span(c);return take.marks.filter(m=>m.t>=c.from&&m.t<=c.to).map(m=>{const when=s+(m.t-c.from)/c.rate;return `<i data-at="${when}" style="left:${when/sum*100}%" title="${app.esc(m.name)}"></i>`;}).join('');}).join('');
    $('stUndo').disabled=!undo.length;shown=-1;
    if($('stTitle')!==document.activeElement||!$('stTitle'))options();
    buttons();
  }
  const shotName=o=>{const s=ACTIONCAM.clean(o);return [ACTIONCAM.CAMERAS[s.camera].name,ACTIONCAM.lensName(s.camera,s.lens),ACTIONCAM.MOUNTS[s.mount].name].join(' · ');};
  let shown=-1;
  function options(){
    const i=here().i, c=edit.clips[i], fresh=shown!==i, kept={};shown=i;
    const aimed=c.look[0]||c.look[1], more=`${aimed?'<button data-aim="1">Reset aim</button>':''}${edit.clips.length>1?'<button data-all="1">Use on all clips</button>':''}`;
    root.querySelectorAll('#stOpts [data-keep]').forEach(r=>{kept[r.dataset.keep]=r.scrollLeft;});
    $('stOpts').innerHTML=`<section data-tab="camera"><h3>Camera</h3>${pick('Camera',app.cameras,camName(c))}
        ${EDIT.CREW.includes(c.cam)?pick('Framing',EDIT.SIZES,c.size||0):''}
        <div class="stChips extra">${c.cam==='action'&&c.shot?`<button class="setup" data-setup="1">Set up · ${shotName(c.shot)}</button>`:''}${more}${EDIT.CREW.includes(c.cam)||c.cam==='action'&&c.shot?'':'<p>Drag the picture to aim.</p>'}</div></section>
      <section data-tab="clip"><h3>Clip ${i+1} of ${edit.clips.length}</h3>
        <div class="stChips" data-keep="cuts"><button data-do="split">Split</button><button data-do="start">Trim start</button><button data-do="end">Trim end</button><button data-do="copy">Repeat</button><button data-do="remove">Delete</button></div>
        ${pick('Speed',EDIT.SPEEDS.map(v=>[v,v+'×']),c.rate)}</section>
      <section data-tab="look"><h3>Look</h3>${pick('Colour',EDIT.GRADES,edit.grade||'natural','Color')}
        ${pick('Background',[['sharp','Sharp'],['soft','Blurred']],edit.soft?'soft':'sharp')}</section>
      <section data-tab="text"><h3>Text</h3><label class="stRowOf"><span>Title</span><input id="stTitle" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Opening title" value="${app.esc(edit.title)}"></label>
        ${pick('Words',[['on','Show'],['off','Hide']],edit.stamp?'on':'off','Speed and tricks')}</section>
      <section data-tab="video"><h3>Whole video</h3>${pick('Shape',Object.entries(EDIT.SHAPES).map(([k,v])=>[k,v[0]]),edit.shape)}
        <div class="stChips"><button data-drop="1">Delete this line</button></div></section>`;
    if(fresh)reveal();else root.querySelectorAll('#stOpts [data-keep]').forEach(r=>{r.scrollLeft=kept[r.dataset.keep]||0;});
    $('stTitle').onkeydown=e=>{if(e.key==='Enter')e.target.blur();};
    let typed=false;
    $('stTitle').oninput=e=>{const v=e.target.value;if(!typed){typed=true;change(()=>{edit.title=v;});}else{edit.title=v;take.edit=edit;store(true);refresh();}};
    mark();
  }
  function mark(){
    [...$('stClips').children].forEach((el,i)=>el.classList.toggle('on',i===shown));
    let from=0;for(let i=0;i<shown;i++)from+=EDIT.span(edit.clips[i]);
    const sum=total(), [a,b]=root.querySelectorAll('.grip');a.style.left=from/sum*100+'%';b.style.left=(from+EDIT.span(edit.clips[shown]))/sum*100+'%';
  }
  function buttons(){const b=$('stPlay');if(b){b.innerHTML=playing?ICON.pause:ICON.play;b.setAttribute('aria-label',playing?'Pause':'Play');}}
  const grip=()=>root.classList.contains('pulling');
  function tick(){
    if(!$('stHead'))return;
    if(tab==='study'||$('studyRun').offsetParent){
      const p=W().stats(),g=W().comparison();
      const lines=[Math.round(p.v*3.6)+' km/h · '+(p.surface==='air'?p.airTime.toFixed(2)+' s in air':p.surface)];
      if(p.reviewTime>0&&p.review&&p.surface==='snow'){
        const r=p.review;
        lines.push((r.miss?'Miss · ':'')+Math.round(r.error)+'° off · '+r.hit.toFixed(1)+' m/s impact');
        if(r.center!=null)lines.push(Math.round(r.center)+'% of slide centered');
      }
      if(g){
        const diff=(p.v-g.v)*3.6;
        lines.push('You vs ghost · '+(diff>=0?'+':'')+diff.toFixed(1)+' km/h · '+Math.abs(p.x-g.x).toFixed(1)+' m apart sideways');
      }else if($('stGhost').value)lines.push('Outside the shared section');
      const value=lines.join('\n');
      if($('stNumbers').textContent!==value)$('stNumbers').textContent=value;
    }
    const sum=total(), text=clock(t)+' / '+clock(sum);
    $('stHead').style.left=t/sum*100+'%';if($('stTime').textContent!==text)$('stTime').textContent=text;
    const line=$('stLine');line.setAttribute('aria-valuemax',sum.toFixed(1));line.setAttribute('aria-valuenow',t.toFixed(1));line.setAttribute('aria-valuetext',text);
    if(!grip()&&here().i!==shown&&$('stTitle')!==document.activeElement)options();
  }
  function fit(){const [,w,h]=EDIT.SHAPES[edit.shape];$('stage').style.setProperty('--ar',w/h);}

  let wanted=null;
  // The mountain a run was filmed on may still have to be fetched.
  async function load(x){
    if(!x)return;wanted=x;
    try{await W().fetchRun(x.run);}catch(e){console.warn(e);if(wanted!==x)return;if(root.firstChild)say('That mountain needs signal the first time. Try again in a moment.');else app.leave();return;}
    if(wanted!==x||document.body.dataset.view!=='replay')return;
    panel?.hide();stop();take=x;undo=[];t=0;cut=true;
    edit=x.edit?EDIT.dress(x.edit,app.shot()):EDIT.start(x,app.camera(),innerWidth<innerHeight?'tall':'wide',app.shot());
    if(!root.firstChild)build();
    events=EDIT.landings(x);
    const peers=takes.filter(y=>y.id!==x.id&&y.run===x.run);
    $('stGhost').innerHTML='<option value="">Off</option>'+peers.map(y=>`<option value="${app.esc(y.id)}">${new Date(y.at).toLocaleString()} · ${clock(y.length)}</option>`).join('');
    $('stGhost').disabled=!peers.length;
    $('ghostHelp').textContent=peers.length?'Cyan rider at the same downhill distance. Preview only.':'Record another run on this mountain to compare.';
    fit();tricks=W().film(x,{step,drawn,fps:()=>playing&&!busy&&!loop?EDIT.shutter(edit).fps:0})||[];
    $('stTrick').innerHTML=tricks.map((k,i)=>`<option value="${i}">${clock(k.off)} · ${app.esc(k.name)}</option>`).join('')||'<option>No jumps or rails on this line</option>';
    for(const id of ['stTrick','stClip','stShoot','stMontage'])$(id).disabled=!tricks.length;
    say('');parts();show(tab&&tab!=='study'?tab:tricks.length?'tricks':'camera');refresh();
  }
  async function open(id){
    await ready;if(document.body.dataset.view!=='replay'||!W())return;
    if(!takes.length){app.leave();return;}
    if(!take)await load(takes.find(x=>x.id===id)||takes[0]);
  }
  function close(){wanted=null;if(!take)return;panel.hide();busy?.stop();stop();take=edit=null;enlarge(false);clearTimeout(noteAt);W()?.film(null);root.innerHTML='';over.width=0;}

  /* ---------- photos ---------- */
  /* Takes one picture. The half second before it is played first, so the snow in the air and the swing of the clothes are right.
     The last frame has no time in it, so nothing is smeared. */
  function expose(p,w,h){
    const world=W(), lead=Math.min(.5,p.src);pose={...p,t:p.src-lead};
    try{
      world.size(Math.round(w/4),Math.round(h/4));pose.on=false;pose.t=p.src-lead;
      for(let i=0;i<=15;i++)world.shoot(i?lead/15:0);
      pose.t=p.src;world.size(w,h);world.shoot(0);
      const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d',{alpha:false}).drawImage($('canvas'),0,0,w,h);return c;
    }finally{pose=null;}
  }
  const after=()=>{busy=null;cut=true;W()?.size(0,0);refresh();}, breath=()=>new Promise(ok=>setTimeout(ok,30));
  async function photo(p,back){
    if(busy)return;endLoop();panel.hide();stop();busy={stop(){}};
    app.sheet('<h2>Taking your photo</h2><p class="soft" role="status">One moment…</p>');
    let file=null, w, h;
    try{
      await breath();
      for(const k of [1.5,1]){ // smaller if the device can't draw the big one
        [,w,h]=EDIT.SHAPES[edit.shape].map(n=>typeof n==='number'?Math.round(n*k):n);
        try{const c=expose(p,w,h), blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.94));if(blob?.size>9000){file=new File([blob],'my-trick.jpg',{type:'image/jpeg'});break;}}catch(e){console.warn(e);}
      }
    }finally{after();}
    if(!file){app.sheet('<h2>The photo wasn’t taken</h2><p>This device ran out of room for it. Close other apps and try again.</p><div class="row"><button data-shut class="main">Close</button></div>');return;}
    if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(file);
    const share=navigator.canShare?.({files:[file]});
    app.sheet(`<img class="shotBig" src="${link}" alt="Your photo"><p class="soft">${w} × ${h}</p>
      <div class="row">${share?'<button id="stShare" class="main">Share</button>':''}<a class="btn ${share?'':'main'}" href="${link}" download="${file.name}">Download</a><button id="stKeep">Add to my clips</button>${back?'<button id="stMore">More angles</button>':''}<button data-shut>Done</button></div><p class="msg" id="stMsg" role="status"></p>`);
    given(file,share);if(back)$('stMore').onclick=back;
  }
  function given(file,share){
    if(share)$('stShare').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
    $('stKeep').onclick=async e=>{e.target.disabled=true;$('stMsg').textContent='Adding…';try{await app.keepClip(file);$('stMsg').textContent='Added. It’s on the Me tab under Clips.';}catch{e.target.disabled=false;$('stMsg').textContent='There isn’t room for it on this device. Download it instead.';}};
  }
  // Six small pictures of one trick to choose from.
  async function shootTrick(k){
    if(busy||!k)return;endLoop();panel.hide();stop();const job=busy={off:false,stop(){this.off=true;}};
    const list=EDIT.proofs(k).map(p=>({...p,pro:true,src:Math.min(p.src,take.length)})), [,w,h]=EDIT.SHAPES[edit.shape], z=520/Math.max(w,h);
    app.sheet(`<h2>${app.esc(k.name)}</h2><p class="soft" id="stPick" role="status">Taking photos…</p><div class="proofs">${list.map((p,i)=>`<button disabled data-proof="${i}" style="aspect-ratio:${w}/${h}" aria-label="Photo ${i+1}"></button>`).join('')}</div><div class="row"><button data-shut>Close</button></div>`,()=>job.stop());
    const cells=[...document.querySelectorAll('[data-proof]')];
    try{for(let i=0;i<list.length&&!job.off;i++){await breath();if(job.off)break;cells[i].append(expose(list[i],Math.round(w*z),Math.round(h*z)));}}
    catch(e){console.warn(e);}
    finally{after();}
    if(job.off)return;
    $('stPick').textContent='Tap one to get it full size.';
    cells.forEach((b,i)=>{b.disabled=!b.firstChild;b.onclick=()=>photo(list[i],()=>shootTrick(k));});
  }

  /* ---------- saving ---------- */
  // What the file will be, before the wait.
  function ask(){
    if(busy)return;stop();panel.hide();
    const [,w,h]=EDIT.SHAPES[edit.shape], {fps}=EDIT.shutter(edit);
    app.sheet(`<div class="stAsk"><h2>Save video</h2><p class="soft">${clock(total())} long, ${w} × ${h}</p>
      ${pick('Frames',EDIT.RATES,fps,'Frames a second')}${pick('Shutter',EDIT.SHUTTERS,edit.shutter||'180','Motion blur')}
      <p class="soft">Natural blur looks like film. Fast saves sooner.</p>
      <div class="row"><button id="stGoSave" class="main">Save</button><button data-shut>Cancel</button></div></div>`);
    $('stGoSave').onclick=save;
    document.querySelector('.stAsk').addEventListener('click',e=>{
      const b=e.target.closest('[data-frames],[data-shutter]');if(!b)return;const d=b.dataset;
      change(()=>{if(d.frames)edit.fps=+d.frames;else edit.shutter=d.shutter;});
      for(const x of b.parentElement.children)x.setAttribute('aria-pressed',x===b);
    });
  }
  async function save(){
    if(busy)return;endLoop();panel.hide();stop();
    const job=busy={off:false,stop(){this.off=true;}}, keepT=t, [,w,h]=EDIT.SHAPES[edit.shape], {fps,open,parts}=EDIT.shutter(edit);
    app.sheet(`<canvas id="stPeek" aria-hidden="true"></canvas><h2>Saving your video</h2><p class="soft" id="stSaving" role="status">Getting ready…</p><progress id="stBar" max="1" value="0"></progress><div class="row"><button data-shut>Cancel</button></div>`,()=>job.stop());
    let file=null, problem='';
    try{
      const {film}=await import('./video.js');
      await document.fonts?.load('800 40px Archivo').catch(()=>{});
      const world=W(), began=performance.now();let i=0;job.slice=open/parts;
      file=await film({
        width:w,height:h,seconds:total(),fps,off:()=>job.off,
        size:(a,b)=>world.size(a,b),
        // The first picture is a cut, so time only starts moving with the second.
        first(){i=0;t=0;cut=true;}, next(){i++;},
        /* One frame is a few moments from while the shutter was open, laid over each other, so arms, skis and snow all smear the way they
           really moved. A cut in the middle starts the frame again: two shots never show at once. */
        draw(g,a,b){
          for(let k=0,n=0;k<parts;k++){
            if(world.shoot(Math.max(0,i/fps+job.slice*(k+.5)-t)))n=0;
            g.globalAlpha=1/++n;g.drawImage($('canvas'),0,0,a,b);
          }
          g.globalAlpha=1;draw(g,a,b);
          // Show the video as it is made.
          const peek=$('stPeek');if(peek&&i%4===0){if(!peek.width||peek.height!==240){peek.height=240;peek.width=Math.round(240*a/b);}peek.getContext('2d').drawImage(g.canvas,0,0,peek.width,peek.height);}
        },
        progress(k){const bar=$('stBar');if(!bar)return;bar.value=k;const left=(performance.now()-began)/k*(1-k)/1000;$('stSaving').textContent=k>.04?`${Math.round(k*100)}%. About ${left<60?Math.max(1,Math.round(left))+' s':Math.ceil(left/60)+' min'} left. Keep this open.`:'Drawing every frame. Keep this open.';}
      });
    }catch(e){console.warn(e);problem=e.known?e.message:'Something went wrong while saving. Try a shorter edit, or close other apps first.';}
    busy=null;t=keepT;cut=true;W()?.size(0,0);refresh();
    if(job.off)return;
    if(!file){app.sheet(`<h2>The video wasn’t saved</h2><p>${app.esc(problem)}</p><div class="row"><button data-shut class="main">Close</button></div>`);return;}
    if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(file);
    const share=navigator.canShare?.({files:[file]});
    app.sheet(`<video src="${link}" controls playsinline autoplay loop muted></video><h2>Your video is ready</h2><p class="soft">${w} × ${h}, ${fps} frames a second, ${(file.size/1e6).toFixed(0)} MB.</p>
      <div class="row">${share?'<button id="stShare" class="main">Share</button>':''}<a class="btn ${share?'':'main'}" href="${link}" download="${file.name}">Download</a><button id="stKeep">Add to my clips</button><button data-shut>Done</button></div><p class="msg" id="stMsg" role="status"></p>`);
    given(file,share);
  }

  addEventListener('keydown',e=>{
    if(!take||busy||filming||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,select'))return;
    const go_={ArrowLeft:-.1,ArrowRight:.1}[e.code];
    if(e.code==='Space'){if(e.target.matches?.('button')&&e.target.id!=='stPlay')return;e.preventDefault();if(!e.repeat)playing?stop():play();}
    else if(go_){e.preventDefault();stop();go(t+go_*(e.shiftKey?10:1));}
    else if(e.code==='KeyS')root.querySelector('[data-do=split]').click();
    else if(e.code==='Escape'&&document.body.classList.contains('stBig'))enlarge(false);
    else if(e.code==='KeyZ')$('stUndo').click();
    else if(e.code==='Backspace'||e.code==='Delete'){e.preventDefault();root.querySelector('[data-do=remove]').click();}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){flush();if(playing)stop();}});
  addEventListener('pagehide',flush);
  // Turning the camera by dragging the picture. One drag is one step to undo.
  let drag=null;
  over.onpointerdown=e=>{if(!take||busy)return;over.setPointerCapture(e.pointerId);const c=edit.clips[here().i];drag={x:e.clientX,y:e.clientY,c,look:[...c.look],was:JSON.stringify(edit),moved:false};};
  over.onpointermove=e=>{
    if(!drag)return;const dx=e.clientX-drag.x, dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;const eye=drag.c.cam==='eye'||drag.c.cam==='action'&&!ACTIONCAM.MOUNTS[drag.c.shot?.mount]?.stick, k=eye?.004:EDIT.CREW.includes(drag.c.cam)?.006:-.006;
    drag.c.look=[Math.max(-3.1,Math.min(3.1,drag.look[0]+dx*k)),Math.max(eye?-1:-.32,Math.min(eye?.8:.95,drag.look[1]+dy*(eye?.004:.005)))];cut=!playing;refresh();
  };
  over.onpointerup=over.onpointercancel=()=>{if(drag?.moved){undo.push(drag.was);take.edit=edit;store();$('stUndo').disabled=false;options();}else if(drag&&!filming)playing?stop():play();drag=null;};

  return {
    open, close, takes:()=>takes, resized:()=>refresh(),
    // A new line, straight from the world.
    add(x){
      x.id=crypto.randomUUID();x.at=Date.now();takes.unshift(x);
      ready.then(()=>{takes.sort((a,b)=>b.at-a.at);TAKES.put(x).catch(()=>{});for(const o of TAKES.old(takes)){takes=takes.filter(k=>k!==o);TAKES.remove(o.id).catch(()=>{});}});
      return x;
    }
  };
}
if(typeof module!=='undefined')module.exports={EDIT,clock,lineName};
