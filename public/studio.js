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
  cameras:live=>[...Object.entries(live),['filmer','Filmer']],
  SHAPES:{wide:['Wide 16:9',1920,1080],tall:['Tall 9:16',1080,1920],square:['Square',1080,1080]},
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
  remove(e,i){if(e.clips.length<2)return false;e.clips.splice(i,1);return true;},
  copy(e,i){e.clips.splice(i+1,0,structuredClone(e.clips[i]));return true;}
};
const clock=t=>{const n=Math.round(t*10)/10;return Math.floor(n/60)+':'+(n%60).toFixed(1).padStart(4,'0');};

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
  let takes=[], take=null, edit=null, undo=[], t=0, playing=false, cut=true, busy=null, link='', saveAt=0, note='', noteAt=0;
  const ready=(async()=>{try{takes=[...takes,...await TAKES.all()];}catch{}app.changed();})();
  const W=()=>app.world(), here=()=>EDIT.at(edit,t), total=()=>EDIT.length(edit);
  let unsaved=null,loop=null,events=[],windows=[];
  function endLoop(){
    loop=null;
    if($('stLoop'))$('stLoop').textContent='Loop at ¼×';
  }
  const flush=()=>{clearTimeout(saveAt);const x=unsaved;unsaved=null;if(x)TAKES.put(x).catch(()=>say('This browser couldn’t save your edit. Save the video before you leave.'));};
  const store=later=>{if(unsaved!==take)flush();unsaved=take;clearTimeout(saveAt);if(later)saveAt=setTimeout(flush,250);else flush();};

  /* The world asks for one picture: which moment of the ride, from where, and how much time has passed since the last. */
  function step(real){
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
    return {exporting:!!busy,src:now.src,dt:jumped?0:(t-before)*c.rate,cut:jumped,cam:c.cam,look:c.look,shot:c.cam==='action'?c.shot:null};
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
    if(busy)return;
    const k=Math.min(2,devicePixelRatio||1), w=Math.round(over.clientWidth*k), h=Math.round(over.clientHeight*k);
    if(over.width!==w||over.height!==h){over.width=w;over.height=h;}
    const g=over.getContext('2d');g.clearRect(0,0,w,h);if(w&&h)draw(g,w,h);
    tick();
  }
  const refresh=()=>{if(take&&W()&&!playing&&!busy)W().shoot(0);};
  function go(to){endLoop();t=Math.min(total(),Math.max(0,to));cut=true;refresh();}
  function play(){if(busy)return;if(t>=total()-.02){t=0;cut=true;}playing=true;W().run(true);buttons();}
  function stop(){playing=false;W()?.run(false);buttons();}

  /* ---------- the screen ---------- */
  function say(text){note=text;noteAt=performance.now();const el=$('stNote');if(el)el.textContent=text;}
  function change(f,no){
    const was=JSON.stringify(edit);
    if(f()===false){say(no||'');return;}
    if(JSON.stringify(edit)===was)return;
    undo.push(was);if(undo.length>60)undo.shift();
    take.edit=edit;store();say('');t=Math.min(t,total());cut=true;parts();refresh();
  }
  const pick=(name,items,on)=>`<div class="seg" role="group" aria-label="${name}">${items.map(([v,n])=>`<button data-${name.toLowerCase()}="${v}" aria-pressed="${String(v)===String(on)}">${n}</button>`).join('')}</div>`;
  let panel=null, filming=null; // the clip whose action camera is being set up
  function setup(c){stop();filming={c,was:JSON.stringify(edit)};panel.show();}
  function build(){
    root.innerHTML=`<header><button id="stBack" aria-label="Back to the mountain">‹</button>
      <select id="stTake" aria-label="Recorded line"></select>
      <button id="stSave" class="main">Save video</button></header>
      <div class="desk"><div class="stTop"><div class="stRow"><button id="stPlay" class="main"></button><button data-nudge="-.1" aria-label="Back a tenth of a second">‹</button><button data-nudge=".1" aria-label="Forward a tenth of a second">›</button><b id="stTime"></b><button id="stUndo">Undo</button></div>
      <div id="stLine" role="slider" tabindex="0" aria-label="Position in the video" aria-valuemin="0"><div id="stClips"></div><div id="stMarks"></div><i id="stHead"></i></div></div>
      <p id="stNote" role="status"></p>
      <div class="tools"><button data-do="split">Split</button><button data-do="start">Trim start to here</button><button data-do="end">Trim end to here</button><button data-do="copy">Repeat clip</button><button data-do="remove">Delete clip</button></div>
      <details id="studyRun"><summary>Trick analysis &amp; ghost</summary>
        <label>Review a landing<select id="stEvent"></select></label>
        <p id="stReport"></p><div><button id="stJump">Go to contact</button><button id="stLoop">Loop at ¼×</button></div>
        <label>Ghost run<select id="stGhost"></select></label>
        <p id="ghostHelp"></p><output id="stNumbers"></output>
      </details>
      <div id="stOpts"></div></div><div id="stCam" role="dialog" aria-label="Action camera for this clip" hidden></div>`;
    panel=makeCamPanel($('stCam'),{done:'Done',slow:false,get:()=>ACTIONCAM.clean(filming?.c.shot),
      set:o=>{if(!filming)return;filming.c.shot=o;take.edit=edit;store(true);cut=true;refresh();},
      // However much you try in the panel, it is one step to undo.
      close:()=>{if(!filming)return;const {was}=filming;filming=null;if(was!==JSON.stringify(edit)){undo.push(was);flush();}parts();root.querySelector('[data-setup]')?.focus({preventScroll:true});}});
    $('stBack').onclick=()=>app.leave();
    $('stTake').onchange=e=>load(takes.find(x=>x.id===e.target.value));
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
    $('stSave').onclick=save;$('stPlay').onclick=()=>playing?stop():play();
    $('stUndo').onclick=()=>{if(!undo.length)return;edit=take.edit=JSON.parse(undo.pop());store();t=Math.min(t,total());cut=true;parts();refresh();};
    const line=$('stLine'), seek=e=>{const r=line.getBoundingClientRect();stop();go((e.clientX-r.left)/r.width*total());};
    line.onpointerdown=e=>{line.setPointerCapture(e.pointerId);seek(e);};
    line.onpointermove=e=>{if(line.hasPointerCapture(e.pointerId))seek(e);};
    root.querySelector('.desk').addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset, i=here().i, c=edit.clips[i];
      if(d.nudge){stop();go(t+ +d.nudge);}
      else if(d.do==='split')change(()=>EDIT.split(edit,t),'Move the playhead inside a clip to split it.');
      else if(d.do==='start'||d.do==='end')change(()=>{const a=here();if(!EDIT.trim(edit,t,d.do))return false;if(d.do==='start')t=a.start;},'There is nothing to trim on that side.');
      else if(d.do==='copy')change(()=>EDIT.copy(edit,i));
      else if(d.do==='remove')change(()=>{const a=here();if(!EDIT.remove(edit,i))return false;t=a.start;},'This is the only clip. Split it first, then delete the part you don’t want.');
      else if(d.camera)change(()=>{const v=app.cameras.find(([k])=>String(k)===d.camera);c.cam=v[2]??v[0];c.look=[0,0];EDIT.dress(edit,app.shot());});
      else if(d.setup)setup(c);
      else if(d.speed)change(()=>{const a=here();c.rate=+d.speed;t=a.start+(a.src-c.from)/c.rate;});
      else if(d.shape)change(()=>{edit.shape=d.shape;fit();});
      else if(d.words)change(()=>{edit.stamp=d.words==='on';});
      else if(d.drop){if(b.dataset.sure){const x=take;takes=takes.filter(k=>k!==x);clearTimeout(saveAt);unsaved=null;TAKES.remove(x.id).catch(()=>{});app.changed();if(takes.length)load(takes[0]);else app.leave();}else{b.dataset.sure=1;b.textContent='Tap again to delete this line';}}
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
    $('stTake').innerHTML=takes.map(x=>`<option value="${x.id}" ${x===take?'selected':''}>${new Date(x.at).toLocaleString([],{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})} · ${clock(x.length)}${x.edit?' · edited':''}</option>`).join('');
    $('stClips').innerHTML=edit.clips.map((c,i)=>`<span style="flex:${EDIT.span(c)} 0 0" data-i="${i}">${c.rate!==1?`<b>${c.rate}×</b>`:''}</span>`).join('');
    let at=0;$('stMarks').innerHTML=edit.clips.map(c=>{const s=at;at+=EDIT.span(c);return take.marks.filter(m=>m.t>=c.from&&m.t<=c.to).map(m=>`<i style="left:${(s+(m.t-c.from)/c.rate)/sum*100}%" title="${app.esc(m.name)}"></i>`).join('');}).join('');
    $('stUndo').disabled=!undo.length;shown=-1;
    if($('stTitle')!==document.activeElement||!$('stTitle'))options();
    buttons();
  }
  const shotName=o=>{const s=ACTIONCAM.clean(o);return [ACTIONCAM.CAMERAS[s.camera].name,ACTIONCAM.lensName(s.camera,s.lens),ACTIONCAM.MOUNTS[s.mount].name].join(' · ');};
  let shown=-1;
  function options(){
    const i=here().i, c=edit.clips[i];shown=i;
    $('stOpts').innerHTML=`<h3>Clip ${i+1} of ${edit.clips.length}</h3>
      <div class="opt"><span>Camera</span>${pick('Camera',app.cameras,camName(c))}</div>
      ${c.cam==='action'&&c.shot?`<div class="opt"><span>Setup</span><button class="setup" data-setup="1"><span>${shotName(c.shot)}</span><b>Change</b></button></div>`:''}
      <div class="opt"><span>Speed</span>${pick('Speed',EDIT.SPEEDS.map(v=>[v,v+'×']),c.rate)}</div>
      <p class="soft">Drag the picture to turn the camera for this clip.</p>
      <h3>Whole video</h3>
      <div class="opt"><span>Shape</span>${pick('Shape',Object.entries(EDIT.SHAPES).map(([k,v])=>[k,v[0]]),edit.shape)}</div>
      <div class="opt"><span>Speed and tricks</span>${pick('Words',[['on','Show'],['off','Hide']],edit.stamp?'on':'off')}</div>
      <label class="opt"><span>Opening title</span><input id="stTitle" maxlength="40" autocomplete="off" placeholder="None" value="${app.esc(edit.title)}"></label>
      <button data-drop="1">Delete this line</button>`;
    let typed=false;
    $('stTitle').oninput=e=>{const v=e.target.value;if(!typed){typed=true;change(()=>{edit.title=v;});}else{edit.title=v;take.edit=edit;store(true);refresh();}};
    mark();
  }
  const mark=()=>[...$('stClips').children].forEach((el,i)=>el.classList.toggle('on',i===shown));
  function buttons(){const b=$('stPlay');if(b){b.textContent=playing?'Pause':'Play';}}
  function tick(){
    if(!$('stHead'))return;
    if($('studyRun').open){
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
    if(here().i!==shown&&$('stTitle')!==document.activeElement)options();
  }
  function fit(){const [,w,h]=EDIT.SHAPES[edit.shape];$('stage').style.setProperty('--ar',w/h);}

  function load(x){
    if(!x)return;
    panel?.hide();stop();take=x;undo=[];t=0;cut=true;
    edit=x.edit?EDIT.dress(x.edit,app.shot()):EDIT.start(x,app.camera(),innerWidth<innerHeight?'tall':'wide',app.shot());
    if(!root.firstChild)build();
    events=EDIT.landings(x);
    const peers=takes.filter(y=>y.id!==x.id&&y.run===x.run);
    $('stGhost').innerHTML='<option value="">Off</option>'+peers.map(y=>`<option value="${app.esc(y.id)}">${new Date(y.at).toLocaleString()} · ${clock(y.length)}</option>`).join('');
    $('stGhost').disabled=!peers.length;
    $('ghostHelp').textContent=peers.length?'Cyan rider at the same downhill distance. Preview only.':'Record another run on this mountain to compare.';
    $('studyRun').ontoggle=()=>{if(take)tick();};
    fit();W().film(x,{step,drawn});say('');parts();refresh();
  }
  async function open(id){
    await ready;if(document.body.dataset.view!=='replay'||!W())return;
    if(!takes.length){app.leave();return;}
    if(!take)load(takes.find(x=>x.id===id)||takes[0]);
  }
  function close(){if(!take)return;panel.hide();busy?.stop();stop();take=edit=null;W()?.film(null);root.innerHTML='';over.width=0;}

  /* ---------- saving ---------- */
  async function save(){
    if(busy)return;endLoop();panel.hide();stop();
    const job=busy={off:false,stop(){this.off=true;}}, keepT=t, [,w,h]=EDIT.SHAPES[edit.shape];
    app.sheet(`<h2>Saving your video</h2><p class="soft" id="stSaving" role="status">Getting ready…</p><progress id="stBar" max="1" value="0"></progress><div class="row"><button data-shut>Cancel</button></div>`,()=>job.stop());
    let file=null, problem='';
    try{
      const {film}=await import('./video.js');
      await document.fonts?.load('800 40px Archivo').catch(()=>{});
      const world=W(), began=performance.now();
      file=await film({
        width:w,height:h,seconds:total(),off:()=>job.off,
        size:(a,b)=>world.size(a,b),
        // The first picture is a cut, so time only starts moving with the second.
        first(){t=0;cut=true;world.shoot(0);},
        next(dt){world.shoot(dt);},
        draw(g,a,b){g.drawImage($('canvas'),0,0,a,b);draw(g,a,b);},
        progress(k){const bar=$('stBar');if(!bar)return;bar.value=k;const left=(performance.now()-began)/k*(1-k)/1000;$('stSaving').textContent=k>.04?`${Math.round(k*100)}%. About ${left<60?Math.max(1,Math.round(left))+' s':Math.ceil(left/60)+' min'} left. Keep this open.`:'Drawing every frame. Keep this open.';}
      });
    }catch(e){console.warn(e);problem=e.known?e.message:'Something went wrong while saving. Try a shorter edit, or close other apps first.';}
    busy=null;t=keepT;cut=true;W()?.size(0,0);refresh();
    if(job.off)return;
    if(!file){app.sheet(`<h2>The video wasn’t saved</h2><p>${app.esc(problem)}</p><div class="row"><button data-shut class="main">Close</button></div>`);return;}
    if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(file);
    const share=navigator.canShare?.({files:[file]});
    app.sheet(`<video src="${link}" controls playsinline autoplay loop muted></video><h2>Your video is ready</h2><p class="soft">${w} × ${h}, 60 frames a second, ${(file.size/1e6).toFixed(0)} MB.</p>
      <div class="row">${share?'<button id="stShare" class="main">Share</button>':''}<a class="btn ${share?'':'main'}" href="${link}" download="${file.name}">Download</a><button id="stKeep">Add to my clips</button><button data-shut>Done</button></div><p class="msg" id="stMsg" role="status"></p>`);
    if(share)$('stShare').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
    $('stKeep').onclick=async e=>{e.target.disabled=true;$('stMsg').textContent='Adding…';try{await app.keepClip(file);$('stMsg').textContent='Added. It’s on the Me tab under Clips.';}catch{e.target.disabled=false;$('stMsg').textContent='There isn’t room for it on this device. Download it instead.';}};
  }

  addEventListener('keydown',e=>{
    if(!take||busy||filming||document.querySelector('dialog[open]')||e.metaKey||e.ctrlKey||e.altKey||e.target.matches?.('input,select'))return;
    const go_={ArrowLeft:-.1,ArrowRight:.1}[e.code];
    if(e.code==='Space'){if(e.target.matches?.('button')&&e.target.id!=='stPlay')return;e.preventDefault();if(!e.repeat)playing?stop():play();}
    else if(go_){e.preventDefault();stop();go(t+go_*(e.shiftKey?10:1));}
    else if(e.code==='KeyS')root.querySelector('[data-do=split]').click();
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
    drag.moved=true;const eye=drag.c.cam==='eye'||drag.c.cam==='action'&&!ACTIONCAM.MOUNTS[drag.c.shot?.mount]?.stick, k=eye?.004:-.006;
    drag.c.look=[Math.max(-3.1,Math.min(3.1,drag.look[0]+dx*k)),Math.max(eye?-1:-.32,Math.min(eye?.8:.95,drag.look[1]+dy*(eye?.004:.005)))];cut=!playing;refresh();
  };
  over.onpointerup=over.onpointercancel=()=>{if(drag?.moved){undo.push(drag.was);take.edit=edit;store();$('stUndo').disabled=false;}else if(drag&&!filming)playing?stop():play();drag=null;};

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
if(typeof module!=='undefined')module.exports={EDIT,clock};
