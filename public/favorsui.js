/* Helping out, on screen: who needs something, the pin over whoever waits for you, the small games at the snack stand, in the lift line and in the
   snow, and the crowd that now and then throws you a dollar. favors.js has the rules and the words.
   app: {esc, world(), course(), saved(), put(o), keep(), save(), no(), clock(), sheet(html), shut(), page(name), run(id), pass(hours, words), pay(n, why),
   treat(), tire(n), has(gear), give(gear) → its name, crew(), news(small, title, line), host} */
import {HOURS,JOBS,LOCALS,MENU,DAYS,askOf,asking,crowd,favors,fill,finish,hillOf,hiring,nameOf,order,ticket,wage,waits} from './favors.js';
export function makeFavors(app){
  const {esc}=app, $=id=>document.getElementById(id), pin=document.createElement('div');pin.id='errand';pin.hidden=true;pin.setAttribute('aria-hidden','true');pin.append(document.createElement('b'));app.host.append(pin);
  let c=favors(app.saved()), stats=null, feat=null, falls=0, placed='', spot=null, note='', skip=new Set(), told='';const fans={};
  const store=()=>{app.put(c);app.save();}, state=()=>{const o=app.saved();if(o!==c){c=favors(o);app.put(c);}return c;}, bucks=n=>'$'+n;
  const here=()=>hillOf(app.world()?.currentRun(),app.course()), now=()=>app.clock()?.now??0, words=(o,k='say')=>fill(askOf(o)[k],o,app.course());
  const title=o=>{const a=askOf(o);return a.kind==='dig'?`Dig out ${a.item==='a friend'?o.who:a.item} on ${nameOf(app.course(),o.run)}`:`Bring ${a.item} to ${o.who} on ${nameOf(app.course(),o.run)}`;};
  const how=o=>askOf(o).kind==='dig'?`${o.who} is at the side of the trail. Stop there and dig.`:askOf(o).kind==='still'?`${o.who} is at the side of the trail. Stop there, and don’t fall on the way.`:`${o.who} is at the side of the trail. Stop there.`;
  function accept(o){c.on=o;placed='';skip.clear();store();}
  function reward(r){if(r.cash)app.pay(r.cash,'Helped somebody out');if(r.meal)app.treat();return r.cash?bucks(r.cash):r.meal?'Your next meal is on them':r.gear?`${app.give(r.gear)}, in your wardrobe`:'';}
  function done(){const o=c.on, thank=words(o,'thanks'), got=reward(finish(c,now(),app.has));pin.hidden=true;spot=null;store();return {who:o.who,thank,got};}

  /* ---------- the ride ---------- */
  function off(){if(placed){placed='';spot=null;pin.hidden=true;app.world()?.wait?.(null);}}
  function tick(p){
    const W=app.world();if(!W||app.no()){off();feat=p.feat;return;}state();const t=performance.now();
    if(p.stats!==stats){stats=p.stats;feat=p.feat;falls=stats.falls||0;if(c.on?.lost&&p.s<60){c.on.lost=false;app.keep();}}
    if(p.feat&&p.feat!==feat){feat=p.feat;const r=crowd(fans,feat,t/1000,Math.random,app.crew());if(r&&app.news(r.who,r.pay?`Plus ${bucks(r.pay)}`:r.meal?'Food’s on them':'A bet',r.say)){if(r.pay)app.pay(r.pay,r.who);if(r.meal)app.treat();}}
    const o=c.on;if(!o){off();return;}
    const {course,run}=W.atlas(), key=[run,o.run,o.who,c.n].join();
    if(key!==placed){placed=key;spot=waits(o,run,course,app.course().RUNS[run]?.finish||600);W.wait?.(spot&&{...spot,dig:askOf(o).kind==='dig',key:o.who+o.run});}
    if(!spot){pin.hidden=true;return;}
    if(askOf(o).kind==='still'&&!o.lost&&(stats.falls||0)>falls){o.lost=true;app.keep();app.news('Oh no',`There goes ${askOf(o).item}`,'Start again from the top and you get another one.');}falls=stats.falls||0;
    const d=Math.hypot(spot.s-p.s,spot.x-p.x);
    if(d<8&&p.v<3&&p.surface==='snow'&&!p.tumble&&!p.fix&&!p.rail&&!$('sheet').open){
      if(o.lost){if(told!==placed){told=placed;app.news(o.who,'Where is it?','You dropped it up there. Start again from the top.');}return;}
      if(askOf(o).kind==='dig')dig();else{const r=done();app.news(r.who,r.got,r.thank);}return;}
    aim(p,d,W);
  }
  function aim(p,d,W){
    const q=d<260&&!p.tumble?W.spot(spot.s,spot.x,2.3):null;if(!q?.front||q.x<30||q.x>innerWidth-30||q.y<70){pin.hidden=true;return;}
    const say=d<30&&p.v>3?`${c.on.who} · stop here`:`${c.on.who} · ${Math.max(5,Math.round(d/5)*5)} m`;if(pin.firstChild.textContent!==say)pin.firstChild.textContent=say;pin.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;pin.hidden=false;
  }

  /* ---------- somebody at the bottom asks ---------- */
  // What this person has to ask, for the talk at the base (hangout.js), or null for a normal chat.
  function scene(who){
    state();if(app.no()||c.on||who.id==='sal'||!app.clock())return null;const hill=here(), o=asking(c,hill,now()).find(o=>!skip.has(hill.id+o.local));if(!o)return null;
    if(!o.local)o.me=who.name;const L=LOCALS[o.hill];
    return {line:o.local?`${L.name} needs a hand, and asked me to find somebody. ${L.about}\n“${words(o)}”`:words(o),answers:[
      ['I’ll do it',askOf(o).kind==='dig'?'You’re the best. The lift is right there.':'Here, take it. The lift is right there.',()=>{accept(o);app.news('Helping out',title(o),how(o));}],
      ['Not right now','No worries. Have a good one.',()=>{skip.add(hill.id+o.local);}]]};
  }

  /* ---------- the small games ---------- */
  const shell=(name,sub,html)=>app.sheet(`<div class="rideSettings help"><div class="brand"><h2>${esc(name)}</h2><button data-shut>Leave</button></div>${sub?`<p>${esc(sub)}</p>`:''}<div class="helpGame">${html}</div></div>`);
  const box=()=>document.querySelector('#sheet .helpGame');
  /* With a phone as the controller you choose where to play. The game always runs here. On the phone you see the same thing and press the same buttons,
     so there is one set of rules and nothing to keep in step. */
  let live=null, where='', ends=0;
  function begin(el,start){
    live=null;where='';ends=0;if(!app.phone?.())return start();
    live=el;where='ask';new MutationObserver(()=>{if(live===el)app.fresh();}).observe(el,{childList:true,subtree:true,characterData:true});
    el.innerHTML='<p class="ask">Where do you want to play?</p><div class="two"><button class="main" data-on="phone">On my phone</button><button data-on="tv">On the big screen</button></div>';
    el.onclick=e=>{const on=e.target.closest('[data-on]')?.dataset.on;if(!on)return;where=on;el.onclick=null;start();app.fresh();};
  }
  const keysOf=()=>[...live.querySelectorAll('button')];
  function game(){
    if(!live?.isConnected)return live=null;const say=q=>[...live.querySelectorAll(q)].map(e=>e.innerText.replace(/\s+/g,' ').trim().slice(0,240)).filter(Boolean), pit=live.querySelector('.pit'), t=live.querySelector('.ticket');
    return {at:where,title:document.querySelector('#sheet h2')?.textContent||'',ask:say('p:not(.count,.won),blockquote').slice(0,3),won:say('.won')[0]||'',count:say('.count')[0]||'',slip:t?[...t.children].map(e=>[e.textContent.slice(0,40),e.classList.contains('got')?1:0]):[],
      left:ends&&live.querySelector('.left')?Math.max(0,Math.ceil((ends-performance.now())/1000)):null,of:SECS,snow:pit?+pit.style.getPropertyValue('--in'):null,keys:keysOf().map(b=>[b.textContent.trim().slice(0,40),b.classList.contains('main')?1:0])};
  }
  // A press on the phone. The words must still be the ones on that button.
  function tap(i,t){if(!live?.isConnected)return;const b=keysOf()[i];if(b&&b.textContent.trim().slice(0,40)===t)b.click();}
  /* Two sides, one shovel. The snow goes down a bit with each one, and the same side twice in a row does nothing. */
  function dig(){
    const o=c.on, MOST=22;let n=0, last='';
    shell(o.who,'Shovel left, then right, then left. Snow falls back in if you stay on one side.','');
    const el=box();let pit;const start=()=>{el.innerHTML='<div class="pit" style="--in:1"><i class="him"></i><i class="snow"></i></div><div class="two"><button class="main" data-scoop="l">Left</button><button class="main" data-scoop="r">Right</button></div>';pit=el.querySelector('.pit');el.onclick=scoop;};
    const scoop=e=>{const b=e.target.closest('button');if(!b)return;if('off' in b.dataset){app.shut();return;}const side=b.dataset.scoop;if(!side||n>=MOST)return;if(side===last){n=Math.max(0,n-1);}else{n++;last=side;pit.dataset.side=side;}pit.style.setProperty('--in',(1-n/MOST).toFixed(3));if(live)app.fresh();
      if(n>=MOST){const r=done();app.tire(6);el.innerHTML=`<blockquote><b>${esc(r.who)}</b>${esc(r.thank)}</blockquote><p class="won">${esc(r.got)}</p><button class="main" data-off>Ride on</button>`;el.querySelector('button').focus();}};
    begin(el,start);
  }
  // A shift: `play(el, over)` runs it and calls over(good, of) at the end.
  const SECS=80;
  function shift(job){
    const J=JOBS[job];let go=false;state();shell(J.at,J.how,`<p>It takes ${HOURS} hours of the day, and about a minute and a half of yours.</p><button class="main" data-go>Start</button>`);
    const el=box();el.querySelector('[data-go]').onclick=()=>{if(go)return;go=true;begin(el,()=>(job==='snack'?snack:lift)(el,(good,of)=>paid(job,good,of,el)));};
  }
  function paid(job,good,of,el){
    const n=wage(job,good,of);c.jobs[job]++;c.worked=Date.now();store();app.tire(18);app.pay(n,JOBS[job].name);
    el.innerHTML=`<p class="won">${bucks(n)}</p><p>${good>=of*.85?'You were quick. They want you back.':good>=of*.5?job==='lift'?'Good work. The line kept moving.':'Good work. Nobody went hungry.':'You got through it. It gets easier.'}</p><button class="main" data-off>Back outside</button>`;
    const b=el.querySelector('button');b.focus();b.onclick=()=>{app.shut();setTimeout(()=>app.pass(HOURS,`You helped out and made ${bucks(n)}.`));};
  }
  // The clock of a game. It stops for good once the sheet is gone.
  function timer(el,over){const t0=performance.now();ends=t0+SECS*1000;const bar=el.querySelector('.left');const id=setInterval(()=>{if(!el.isConnected)return clearInterval(id);const k=(performance.now()-t0)/1000/SECS;bar.style.setProperty('--at',Math.max(0,1-k).toFixed(3));if(k>=1){clearInterval(id);over();}},100);}
  const flash=(el,ok)=>{el.classList.remove('ok','no');void el.offsetWidth;el.classList.add(ok?'ok':'no');};
  function snack(el,over){
    let i=0, good=0, want=[], had=[];el.innerHTML=`<i class="left"></i><div class="ticket" aria-live="polite"></div><div class="foods">${Object.entries(MENU).map(([k,n])=>`<button data-food="${k}">${n}</button>`).join('')}</div><p class="count"></p>`;
    const slip=el.querySelector('.ticket'), count=el.querySelector('.count');
    const draw=()=>{slip.innerHTML=want.map((k,j)=>`<span class="${had.includes(j)?'got':''}">${MENU[k]}</span>`).join('');count.textContent=`${good} handed over`;}, next=()=>{want=order(i++);had=[];draw();};next();
    el.onclick=e=>{const k=e.target.closest('[data-food]')?.dataset.food;if(!k)return;const j=want.findIndex((w,j)=>w===k&&!had.includes(j));if(j<0){good=Math.max(0,good-1);had=[];draw();flash(slip,false);return;}had.push(j);good++;draw();if(had.length===want.length){flash(slip,true);const at=i;setTimeout(()=>{if(i===at&&el.isConnected&&el.querySelector('.ticket'))next();},160);}};
    timer(el,()=>{el.onclick=null;over(good,where==='tv'?28:45);});
  }
  function lift(el,over){
    const day=DAYS[Math.floor(now()/1440)%7], place=app.placeName?.()||'Steez Mountain';let good=0, t=null;
    el.innerHTML=`<i class="left"></i><p class="rule">Today is <b>${day}</b> at <b>${esc(place)}</b>. A season pass is good on any day.</p><div class="ticket pass" aria-live="polite"></div><div class="two"><button class="main" data-ok="1">Let them on</button><button data-ok="0">Send them back</button></div><p class="count"></p>`;
    const slip=el.querySelector('.ticket'), count=el.querySelector('.count'), next=()=>{t=ticket(day,place);slip.innerHTML=`<b>${esc(t.name)}</b><span>${esc(t.place)}</span><span>${t.day}</span>`;};next();count.textContent='Look at the place and the day.';
    el.onclick=e=>{const b=e.target.closest('[data-ok]');if(!b)return;const right=(b.dataset.ok==='1')===t.ok;good=Math.max(0,good+(right?1:-1));flash(slip,right);count.textContent=`${good} checked${right?'':'. '+(t.why?t.why+'. That one had to go back':'That one was good')}`;next();};
    timer(el,()=>{el.onclick=null;over(good,32);});
  }
  // What the counter and the lift offer you, for hangout.js: what to do, or null when they don't need anybody.
  const work=job=>{state();return !app.no()&&app.clock()&&free()?()=>shift(job):null;};
  const free=()=>hiring(c,Date.now());

  /* ---------- its page in the menu ---------- */
  const menu={
    title:'Helping out',note:()=>{state();return c.on?title(c.on):'';},
    html(){
      state();const no=app.no(), hill=no?null:here(), o=c.on, list=o||!hill?[]:asking(c,hill,now()), L=LOCALS[hill?.id], part=c.far[hill?.id]||0;
      return `<p>Do somebody a favor and they’ll look after you: food, a few dollars, something to wear.</p>${o?`<section class="upNext"><p>${o.local?esc(LOCALS[o.hill].name):esc(o.me)} asked you</p><h3>${esc(title(o))}</h3><p>${esc(how(o))}</p><button class="main" data-up="${o.run}">Ride up there</button><button data-drop>Give it back</button></section>`:''}
        ${list.length?`<h3>Somebody needs a hand</h3><ul class="asks">${list.map((o,i)=>`<li><b>${esc(o.me)}</b><p>${esc(words(o))}</p>${o.local?`<small>${esc(L.about)}</small>`:''}<button data-take="${i}">I’ll do it</button></li>`).join('')}</ul>`:o?'':`<p class="soft">${hill?'Nobody needs anything right now. Ride a bit, or ask around at the bottom.':'Nobody needs a hand here. Try one of the real mountains, or Steez Mountain.'}</p>`}
        ${L&&part?`<p class="soft">You have helped ${esc(L.name)} ${part>=3?'with everything':part===1?'once':'twice'}.</p>`:''}
        <h3>Earn a little</h3><ul class="asks">${Object.entries(JOBS).map(([k,j])=>`<li><b>${j.name}</b><p>${j.how} Up to ${bucks(j.most)}, and it takes ${HOURS} hours of the day.</p><button data-job="${k}" ${!no&&app.clock()&&free()?'':'disabled'}>${free()?'Help out':'They’re fine for now'}</button></li>`).join('')}</ul><p class="msg" role="alert">${esc(note)}</p>`;
    },
    wire(el,redraw){
      note='';el.onclick=async e=>{const b=e.target.closest('button'), d=b?.dataset;if(!d)return;
        if('take' in d){accept(asking(c,here(),now())[+d.take]);redraw();}
        else if('drop' in d){c.on=null;off();store();redraw();}
        else if(d.job){app.shut();setTimeout(()=>shift(d.job));}
        else if(d.up){b.textContent='Riding up…';if(!await app.run(d.up)){note='Couldn’t load that trail. Check your signal and try again.';if(el.isConnected)redraw();}}
      };
    }
  };
  return {menu,tick,scene,work,accept,game,tap,get state(){return state();}};
}
