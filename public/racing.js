/* Racing on a world or a park somebody built: the countdown, the clock on the screen, the riders you chase and what you see at the end.
   race.js has the gates and the clock, raceview.js draws the gates, ghosts.js draws the riders. Works alone and without a signal. The board of best times is in
   src/gallery.js, and is only used when you ask for it. */
import {racesOn,makeClock,timeOf,clockText,gap} from './race.js';
import {LAYOUT} from './net.js';
const S=LAYOUT.indexOf('s'), X=LAYOUT.indexOf('x'), WAIT=12000, MOST=80;
/* Your best run on each route, with its line, on this device. */
const BESTS=(()=>{
  let db;const open=()=>db||=new Promise((ok,no)=>{const r=indexedDB.open('steez-races',1);r.onupgradeneeded=()=>r.result.createObjectStore('best',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error);};});
  const go=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('best',mode), q=f(t.objectStore('best'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'));});};
  return {
    get:(run,r)=>go('readonly',o=>o.get(run+'|'+r)).catch(()=>null),
    async put(b){await go('readwrite',o=>o.put(b));const all=await go('readonly',o=>o.getAll());for(const old of all.sort((a,b)=>b.at-a.at).slice(MOST))await go('readwrite',o=>o.delete(old.id));}
  };
})();
/* app: {box, esc, world(), run(r), shut(), ride(), card(), lastTake(), user(), rivals(list or null), group:{code, send(m), names()}, board(world, r, ms, file)} */
export function makeRacing(app){
  const {esc}=app, W=()=>app.world(), el=(tag,id,role)=>{const e=document.createElement(tag);e.id=id;e.hidden=true;if(role)e.setAttribute('role',role);app.box.append(e);return e;};
  const face=el('div','raceHud'), card=el('div','raceCard','region'), count=document.getElementById('crewCount');card.setAttribute('aria-label','Race');face.innerHTML='<b></b><span></span><i role="status"></i>';
  let now=null, last=0, ticking=0, turn=0, call=null, shown='', fades=0;
  const put=(e,t)=>{if(e.textContent!==t)e.textContent=t;};
  function stop(){turn++;clearInterval(ticking);if(now)count.hidden=true;now=null;face.hidden=card.hidden=true;app.rivals(null);const w=W();w?.gates(null);w?.gate(false);document.body.classList.remove('racing');}

  /* ---------- on your marks ---------- */
  /* {run, r, name, world, chase: [{name, file}], x, wait}. `world` is its id in the gallery, `x` your place on the line in metres, `wait` how long the countdown is. */
  async function start(o){
    const race=racesOn(o.run)[o.r];if(!race)return false;stop();const mine=turn;
    if(!await app.run(o.run)||mine!==turn)return false;
    const best=await BESTS.get(o.run,o.r);if(mine!==turn)return false;
    const riders=[];for(const c of [...best?[{name:'Your best',file:best.file}]:[],...o.chase||[]])try{const line=W().openGhost(c.file), t=timeOf(line.frames,S,X,line.hz,race.gates);if(t)riders.push({id:'race'+riders.length,name:c.name,line,...t});}catch(e){console.warn(e);}
    now={...o,race,riders,best:best?.ms||0,times:new Map(),clock:makeClock(race.gates)};app.rivals(riders);document.body.classList.add('racing');
    app.shut();app.ride();line(o.wait||3600);return true;
  }
  function line(wait=3600){
    const w=W(), end=performance.now()+wait;if(!now)return;clearInterval(ticking);if(w.record()!==null)w.record(false);
    fresh();w.lineUp(now.x||0,undefined,now.race.spot);w.gates(now.race.gates);last=0;count.hidden=false;
    ticking=setInterval(()=>{const left=end-performance.now(), t=left>600?String(Math.ceil((left-600)/1000)):'Go!';put(count,t);if(left<600)W().gate(false);if(left<0){clearInterval(ticking);count.hidden=true;put(count,'');}},50);
  }
  function fresh(){now.clock=makeClock(now.race.gates);now.done=null;now.go=(now.go||0)+1;card.hidden=true;face.hidden=false;shown='';note('');draw();}
  const note=(t,cls='')=>{const i=face.lastChild;put(i,t);i.className=cls;clearTimeout(fades);if(t)fades=setTimeout(()=>put(i,''),2600);};
  // The rider to beat: the fastest of those you chase.
  const ahead=()=>now.riders.reduce((a,b)=>!a||b.ms<a.ms?b:a,null);
  function draw(){const c=now.clock, n=now.race.gates.length-2, by=Math.max(0,c.splits.length-1);put(face.firstChild,clockText(c.time*1000));put(face.children[1],n>0?`${Math.min(n,by)} of ${n} gates`:now.race.name);}

  /* ---------- on the way down ---------- */
  function tick(p){
    if(!now)return;const w=W();if(w.currentRun()!==now.run)return stop();if(w.gated)return;
    if(p.time<last-.01&&!now.clock.over||now.done&&p.time<last-.01)fresh(); // you started over
    last=p.time;if(now.clock.over)return;
    const said=now.clock.step(p.s,p.x,p.time);if(said==='start')note('Go');
    if(said==='gate'||said==='miss'){const r=ahead(), k=now.clock.splits.length-1, d=r&&r.splits[k]!==undefined?now.clock.splits[k]-r.splits[k]:null;note([said==='miss'?'Missed a gate, 5 seconds':'',d===null?'':gap(d)].filter(Boolean).join(' · ')||'Clean',said==='miss'||d>0?'behind':'front');}
    draw();if(said==='finish')finish();
  }
  async function finish(){
    const mine=now, go=mine.go, live=mine.clock.ms, missed=mine.clock.missed;mine.done={ms:live,missed};mine.said='';show();
    await new Promise(ok=>setTimeout(ok,900));if(now!==mine||mine.go!==go)return;
    // The line you just rode is timed once more, so the time you keep is the one everybody else will get from it.
    let ms=live, file=null;try{const w=W(), take=w.record()!==null?w.record(false):app.lastTake();if(take?.run===mine.run){file=await w.ghostLine(take,app.card());const l=w.openGhost(file), t=l.run===mine.run&&timeOf(l.frames,S,X,l.hz,mine.race.gates);if(t&&Math.abs(t.ms-live)<1500)ms=t.ms;else file=null;}}catch(e){console.warn(e);file=null;}
    if(now!==mine||mine.go!==go)return;
    const first=!mine.best||ms<mine.best;mine.done={ms,missed,file,first,was:mine.best};
    if(first&&file){mine.best=ms;await BESTS.put({id:mine.run+'|'+mine.r,run:mine.run,r:mine.r,ms,file,at:Date.now()}).catch(()=>{});}
    if(app.group.code)app.group.send({t:'time',ms});show();
  }
  function show(){
    const d=now?.done;if(!d)return;face.hidden=true;
    const all=[{name:'You',ms:d.ms,you:true,flag:app.flag()},...now.riders.map(r=>({name:r.name,ms:r.name==='Your best'&&d.was?d.was:r.ms})),...[...now.times].map(([n,ms])=>({name:app.group.names().get(n)||'Rider',ms,flag:app.group.flags().get(n)}))].sort((a,b)=>a.ms-b.ms);
    const say=d.was===undefined?'':d.first?d.was?`Your best yet, ${((d.was-d.ms)/1000).toFixed(2)} s faster.`:'Your first time here. Now beat it.':`Your best is ${clockText(now.best)}.`;
    card.innerHTML=`<h3>${esc(now.race.name)}</h3><strong>${clockText(d.ms)}</strong>${d.missed?`<small>With ${d.missed*5} seconds for ${d.missed===1?'a missed gate':d.missed+' missed gates'}</small>`:''}<p role="status">${esc(say)}</p>
      ${all.length>1?`<ol>${all.map(a=>`<li${a.you?' class="you"':''}><b translate="no"${FLAGS.attr(a.flag)}>${esc(a.name)}</b><i>${clockText(a.ms)}</i></li>`).join('')}</ol>`:''}<div class="row">${app.group.code?'':'<button class="main" data-race="again">Race again</button>'}${now.world&&d.file?app.user()?`<button data-race="send" ${now.said?'disabled':''}>${now.said||'Put it on the board'}</button>`:'<small>Sign in on the Me tab to put your best on the board.</small>':''}<button data-race="stop">Done</button></div>`;
    card.hidden=false;
  }

  /* ---------- with the others who are here ---------- */
  function ask(o){ // {n, name, r, run, mine}: someone called a race. Everybody who joins lines up at the same moment
    if(call)clearInterval(call.t);const race=racesOn(o.run)[o.r];if(!race||W()?.currentRun()!==o.run)return;const end=performance.now()+WAIT;call={...o,race,end,in:new Set(o.mine?['me']:[o.n]),yes:o.mine};
    const paint=()=>{const left=Math.ceil((end-3600-performance.now())/1000);
      if(left<=0){const c=call;clearInterval(c.t);call=null;card.hidden=true;if(c.yes){const me=app.group.me(), line=[...new Set([...c.in].map(n=>n==='me'?me:n).concat(me))].sort((a,b)=>a-b);start({run:c.run,r:c.r,world:c.world,x:(line.indexOf(me)-(line.length-1)/2)*1.9,wait:3600});}return;}
      const h=`<h3>${esc(race.name)}</h3><p role="status">${o.mine?'You called a race.':`${esc(o.name)} wants to race.`} Starts in ${left} s. ${call.in.size} in.</p><div class="row">${call.yes?'<button disabled>You’re in</button>':'<button class="main" data-race="yes">Race</button>'}<button data-race="no">${call.yes?'Drop out':'Not now'}</button></div>`;if(shown!==h||card.hidden){shown=h;card.innerHTML=h;card.hidden=false;}};
    call.t=setInterval(paint,250);paint();
  }
  const DO={again:()=>line(),stop,yes(){call.yes=true;call.in.add('me');app.group.send({t:'ready'});},no(){clearInterval(call?.t);call=null;card.hidden=true;},
    async send(){const mine=now, d=mine.done;mine.said='Sending…';show();mine.said=await app.board(mine.world,mine.r,d.ms,d.file);if(now===mine&&mine.done===d)show();}};
  card.onclick=e=>{const b=e.target.closest('[data-race]');if(b){e.stopPropagation();DO[b.dataset.race]?.();}};
  for(const t of ['pointerdown','touchstart'])card.addEventListener(t,e=>e.stopPropagation(),{passive:true});
  return {start,stop,tick,ask,best:BESTS.get,
    heard(m){if(m.t==='ready')call?.in.add(m.n);else if(m.t==='time'&&now){now.times.set(m.n,m.ms);if(now.done)show();}},
    // Is a line really a run of this route in this time? Asked before a time from the board is shown as the one to beat.
    check(file,run,r,ms){try{const l=W().openGhost(file), t=l.run===run&&timeOf(l.frames,S,X,l.hz,racesOn(run)[r].gates);return !!t&&Math.abs(t.ms-ms)<=60;}catch{return false;}},
    get on(){return !!now;}};
}
