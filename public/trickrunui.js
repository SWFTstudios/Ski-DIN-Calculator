/* The trick runs on screen (trickrun.js has the rides themselves): a card to pick slow motion and help, then the name of the next trick with its controls,
   and both thumbs drawn at the bottom, moving as you move them, with an arrow and a grab lit up for what comes next. Inside onboard.js, which lends `o`. */
function makeTrickRuns(app,o){
  const $=id=>document.getElementById(id), {esc}=app, {SETS,SLOW,slowOf,setOf,stepsOf,make}=TRICKRUN;
  const board=()=>app.state().sport==='board', slow=()=>slowOf(app.state().runSlow??2), help=()=>app.state().runHelp!==false;
  const WAY={push:0,right:90,brake:180,left:270};
  let set=null, ride=null, phase='', wait=0, rows=[], aims=null, last=null, calls={}, more=false;
  const call=t=>calls[t.id]??=app.called(t), knob=(e,x,y,on)=>{const r=e.clientWidth*.26;e.firstElementChild.style.transform=`translate(${x*r}px,${y*r}px)`;e.classList.toggle('pressed',on);};
  const show=(kind,html)=>{const el=$('school');el.hidden=false;el.dataset.phase=kind;el.dataset.went='';el.innerHTML=html;document.body.dataset.lesson=kind;document.body.dataset.rails=+(set?.run==='jibrun');};
  const choices=()=>`<div class="runSet" role="group" aria-label="Slow motion"><b>Slow motion</b><span>${SLOW.map(([n,name])=>`<button data-school="slow-${n}" aria-pressed="${n===slow()}">${name}</button>`).join('')}</span></div>
      <div class="runSet" role="group" aria-label="Help"><b>Help</b><span><button data-school="help-1" aria-pressed="${help()}">Show me the controls</button><button data-school="help-0" aria-pressed="${!help()}">Only the name</button></span></div>`;
  function start(id,now){
    set=setOf(id);calls={};const W=app.world(), s=app.state();s.runs||={};
    ride=make({set,board:board(),features:W.features(),trick:app.trick,call,seen:s.runs});last=null;
    app.clear();W.slowAir(slow());W.dropAt({s:20,x:0,v:8,lab:true});
    if(now)return drop();
    phase='ready';app.hold(true);drawReady();
  }
  function drawReady(){
    show('end',`<h2 tabindex="-1">${set.name}</h2><p>${set.about} The last one is yours: any trick you want.</p>${choices()}
      <div class="acts"><button class="main" data-school="drop">Drop in</button><button data-school="list">All runs</button></div>`);
    $('school').querySelector('h2').focus({preventScroll:true});
  }
  function drop(){phase='ride';more=false;app.hold(false);ride.begin(app.world().stats());goal();}
  function goal(){
    const w=o.speak(), g=ride.goal;rows=stepsOf(g,w,app.world().ring(board()));last=null;
    const turn=rows.find(r=>r.part==='Rotation'), grabs=rows.filter(r=>r.part==='Grab').map(r=>r.do[0]);
    aims={turn:turn?turn.do.map(([a])=>WAY[a]).filter(a=>a!==undefined):[],rolls:!!turn?.turns,grabs:grabs.map(([a,s])=>a==='grab'?s:null),got:0};
    draw();
  }
  function draw(){
    const w=o.speak(), g=ride.goal, i=ride.index, does=rows.filter(r=>r.do.length&&r.part!=='Approach'), keys=does.length>3?does.filter(r=>r.part!=='Slide'):does, n=ride.list.length;
    show('run',`<div class="top">${last?`<b class="tag">${last.ok?'Landed':'Not yet'}</b>`:''}<h2 ${g.any?'':'translate="no"'}>${esc(g.name)}</h2><small>${i+1} of ${n}</small><button data-school="more" aria-expanded="${more}" aria-label="Slow motion and help">${more?'✕':'⋯'}</button></div>
      ${help()&&!last&&keys.length?`<ol class="labKeys">${keys.map(r=>`<li><b>${r.name}</b><span>${r.do.map(([a,s])=>o.chip(w,a,s)).join('')}</span>${r.twice?'<small>Tap twice</small>':''}</li>`).join('')}</ol>`:''}
      <p id="labSay" role="status"${last?.ok&&!g.any?' class="seen"':''}>${last?esc(said(last)):g.any?'Set yourself up. Anything counts.':''}</p>
      ${more?`<div class="top runMore"><b class="tag">${ride.size(i)}</b><span class="pips" role="img" aria-label="${ride.landed} landed">${ride.list.map((_,k)=>`<i class="${ride.results[k]?ride.results[k].ok?'on':'off':k===i?'at':''}"></i>`).join('')}</span></div>
      <div class="acts"><button data-school="slow">Slow-mo: ${SLOW.find(([v])=>v===slow())[1]}</button><button data-school="help">${help()?'Hide controls':'Show controls'}</button></div>`:''}`);
    $('school').dataset.went=last?last.ok?'good':'miss':'';pads();
  }
  const said=r=>r.ok?r.goal.any&&r.name?r.name:'Landed it.':r.why==='fell'?'You fell. On to the next one.':r.why==='other'?`That was: ${r.name}`:'Nothing on that one. On to the next one.';
  // What to do next, on the two thumbs: an arrow on the left one, and the grab lit up on the right one.
  function pads(p){
    const [a,b]=app.thumbs();if(!a)return;let e=a.querySelector('.aimAt');if(!e){e=document.createElement('b');e.className='aimAt';e.setAttribute('aria-hidden','true');a.append(e);}
    const on=help()&&phase==='ride'&&!last&&aims, air=p?.surface==='air', way=on?aims.turn[aims.rolls&&air?1:0]:undefined;
    e.hidden=way===undefined;if(way!==undefined)e.style.setProperty('--a',way+'deg');
    const want=on?aims.grabs[aims.got]:undefined;[...$('dial').children].forEach((d,i)=>d.classList.toggle('aim',i===want));
    b.classList.toggle('aimHold',want===null);
  }
  function tick(dt,p){
    if(phase!=='ride')return;
    o.glow($('school'),p);for(const e of $('school').querySelectorAll('[data-act^=grab]'))e.classList.toggle('on',p.surface==='air'&&!!p.held&&p.sector===+e.dataset.act.slice(4));
    if(o.how()!=='touch'){const [a,b]=app.thumbs(), air=p.surface==='air';knob(a,-p.move,-p.gas,Math.abs(p.move)+Math.abs(p.gas)>.1);knob(b,p.held?p.hand||0:0,p.held?-(p.weight||0):0,!!(p.held||p.low));if(!air&&!p.held)b.classList.remove('pressed');}
    if(aims?.grabs.length>1&&!aims.got&&p.surface==='air'&&p.held&&p.sector===aims.grabs[0])aims.got=1;
    pads(p);
    const e=ride.tick(p);
    if(e){last=e;wait=e.why==='fell'?2.4:1.2;if(ride.index===ride.list.length-1)wait=2.2;app.save();draw();return;}
    if(ride.judged){
      wait-=dt;if(wait>0)return;
      const fell=last?.why==='fell', to=ride.index+1;if(fell&&to<ride.list.length){app.clear();app.world().dropAt({...ride.spot(to),lab:true});}
      if(ride.next(p).what==='end')end();else goal();
    }else if(p.done)end();
  }
  function end(){
    phase='done';app.save();app.hold(true);const n=ride.results.length, ok=ride.landed, at=SETS.indexOf(set), next=SETS[(at+1)%SETS.length], v=slow();
    const tip=ok>=n-1&&v>1?'You’ve got the feel for it. Try the next one with less slow motion.':ok<=n/3&&v<3?'More slow motion gives you more time to think.':'Every run asks for the tricks you have landed least.';
    show('end',`<h2 tabindex="-1">${ok} of ${n} landed</h2><p>${ride.points?`${ride.points.toLocaleString('en-US')} points. `:''}${tip}</p>
      <ol class="runList">${ride.results.map(r=>`<li class="${r.ok?'got':''}"><i>${r.ok?'✓':'✗'}</i><b translate="no">${esc(r.ok&&r.goal.any&&r.name?r.name:r.goal.name)}</b>${!r.ok&&r.goal.parts[0]?`<a href="#practice-${r.goal.parts[0].id}">Practice</a>`:''}</li>`).join('')}</ol>${choices()}
      <div class="acts"><button class="main" data-school="ride-again">Ride again</button><button data-school="run-${next.id}">Next: ${next.name}</button><button data-school="list">All runs</button></div>`);
    $('school').querySelector('h2').focus({preventScroll:true});
  }
  function act(a){
    if(!set)return false;const s=app.state(), [what,to]=a.split('-');
    if(a==='drop')drop();else if(a==='more'){if(phase==='ride'){more=!more;draw();$('school').querySelector('[data-school=more]').focus({preventScroll:true});}}else if(a==='ride-again')start(set.id,true);
    else if(what==='run'){if(location.hash==='#'+a)start(to);else location.hash=a;}
    else if(what==='slow'||what==='help'){
      if(what==='slow')s.runSlow=to?+to:SLOW[(SLOW.findIndex(([v])=>v===slow())+1)%SLOW.length][0];else s.runHelp=to?to==='1':!help();
      app.save();app.world().slowAir(slow());
      if(phase==='ride')draw();else for(const b of $('school').querySelectorAll('.runSet button')){const [k,v]=b.dataset.school.split('-');b.setAttribute('aria-pressed',k==='slow'?+v===slow():(v==='1')===help());}
    }else return false;
    return true;
  }
  function leave(){if(!set)return;set=ride=null;delete document.body.dataset.rails;phase='';app.thumbs().forEach(e=>{e.classList.remove('aimHold','pressed');e.firstElementChild.style.transform='';});document.querySelector('.aimAt')?.remove();document.querySelectorAll('#dial .aim').forEach(e=>e.classList.remove('aim'));app.world()?.slowAir(1);}
  const cards=()=>`<ol class="lessons runs">${SETS.map(s=>`<li><a href="#run-${s.id}"><i aria-hidden="true">${s.run==='jibrun'?'▬':'◢'}</i><b>${s.name}</b><span>${s.about}</span></a></li>`).join('')}</ol>`;
  return {start,tick,act,leave,cards,get on(){return !!set;}, get riding(){return phase==='ride';}, get waiting(){return phase==='ready'||phase==='done';}, again(){start(set.id,true);}, redraw(){if(phase==='ride')goal();else if(phase==='ready')drawReady();}, get ride(){return ride;}};
}
