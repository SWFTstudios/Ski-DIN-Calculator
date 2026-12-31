/* Ski patrol, on screen: which trails are closed today, the chase, the talk when they stop you, your pass, the mop, and the machines by the lodge.
   patrol.js has the rules and the words, patrolview.js the ropes and the patroller, closed.js tells every map what is red.
   app: {esc, host, world(), course(), saved(), put(o), keep(), save(), no(), clock(), sheet(html), open(), shut(), page(name), run(id), pass(hours, words),
   news(small, title, line), needs() → runs that must stay open, wallet, worth(feat), say(text)} */
import {ASK,CODE,DRINKS,FLED,GOODS,HELLO,HOURS,HURT,LANDED,LOITER,MISSED,MOODS,NEED,PAID,POCKET,RESTING,SAYS,SECS,SHIFT,SLOT,STRIKES,TAKEN,TOO_MANY,TRICK,TRICK_SECS,TWICE,bribe,cashLine,closable,closures,dayOf,debt,dock,drinkLine,fine,inside,landingAt,onDuty,patrol,patrolRoutes,pursuit,seesRider,quiz,ropesOf,slotOf,talk} from './patrol.js';
import {closedNow,closedTurn,closedWhy,setClosed} from './closed.js';
const any=l=>l[Math.floor(Math.random()*l.length)], bucks=n=>'$'+n;
export function makePatrol(app){
  const {esc,wallet:w}=app, chip=document.createElement('p');chip.id='patrolChip';chip.hidden=true;chip.setAttribute('role','status');app.host.append(chip);
  let c=patrol(app.saved()), hills=null, slot=null, looked=0, drawn='', stats=null, last=0;
  let state='', who=null, id='', since=0, near=0, far=0, begun=0, ok='', out=0, hurt=false, stop=null, trial=null, feat=null, sat=0, fell=-99, quietTill=0, owed=w.owes();
  const store=()=>{app.put(c);app.save();}, now=()=>performance.now()/1000, W=()=>app.world();
  const mine=()=>{const o=app.saved();if(o!==c){c=patrol(o);app.put(c);}const t=app.clock();return dayOf(c,t?t.day:Math.floor(Date.now()/864e5));};
  const course=()=>app.course(), hill=()=>course().mountainOf(W().currentRun()), title=r=>course().RUNS[r]?.name?.split(' · ').pop()||'this trail';

  /* ---------- what is closed ---------- */
  function shutTrails(p){
    const t=app.clock(), s=t?slotOf(t.now):slot??Math.floor(Date.now()/(SLOT*2000))+1e6;if(s===slot)return;slot=s;
    hills||=course().MOUNTAINS.map(m=>[m.id,closable(m.id,course())]).filter(h=>h[1].length);
    const {course:C,run}=W().atlas(), keep=[...app.needs(),run.split('~')[0],...C.open?[C.near(p.s,p.x)?.t.id]:course().landsOf(run)];
    const all=new Map();for(const [h,g] of hills)for(const [k,v] of closures(h,g,s,keep))all.set(k,v);setClosed(all);app.keep();
  }
  // How long until the next look, in words.
  const until=()=>{const t=app.clock();if(!t)return '';const h=Math.ceil((SLOT-t.now%SLOT)/60);return h<2?'They open again in an hour or so.':`They open again in about ${h} hours.`;};
  const here=()=>{const h=hill();return h?[...closedNow()].filter(([r])=>course().mountainOf(r)===h):[];};

  /* ---------- on the snow ---------- */
  function tell(text){if(!text){chip.hidden=true;return;}if(chip.textContent!==text)chip.textContent=text;chip.hidden=false;}
  let routes=[], chase=null;
  function clear(){chase=null;since=0;if(state||who){state='';who=null;tell('');}trial=null;if(stop?.gone)stop=null;W()?.patrol.off();}
  function tick(p){
    const V=W()?.patrol;if(!V)return;const t=now(), dt=Math.min(.25,t-last);last=t;
    if(app.no()){if(drawn!=='off'){drawn='off';clear();ok='';stop=null;setClosed(null);slot=null;V.ropes(null);}return;}
    mine();if(w.owes()!==owed){const was=owed;owed=w.owes();if(was&&!owed)app.news('The resort','You’re all square','Your debt is paid. What you earn is yours again.');}
    if(app.open())return;if(c.held)return lodge();if(stop&&!trial&&!stop.gone)return talkTo();
    if(t-looked>.4||p.stats!==stats){looked=t;shutTrails(p);const {course:C,run}=W().atlas(), key=[run,C.finish,closedTurn()].join();
      if(p.stats!==stats){stats=p.stats;feat=p.feat;clear();ok='';}
      if(key!==drawn||V.drawnOf!==C){drawn=key;V.drawnOf=C;const list=ropesOf(run,C,closedWhy);V.ropes(list);routes=patrolRoutes(C,list);if(!routes.length&&!chase)V.off();}}
    loiter(p,t,dt);const {course:C,run}=W().atlas(), at=inside(p,run,C,closedWhy);
    if(p.feat!==feat){feat=p.feat;if(trial&&feat){const v=app.worth(feat);if(v>=trial.need)return letGo(any(LANDED));}}
    if(state==='after')return follow(p,t,dt,V,C);
    let closest=null, best=Infinity;
    for(const advance of routes){
      const q=advance(dt), d=Math.hypot(q.s-p.s,q.x-p.x);
      if(d>=180)continue;
      const score=d+(q.id===at?0:180);
      if(score<best){best=score;closest=q;}
    }
    const guard=closest&&onDuty(closest.id,slot);
    if(guard)V.move(guard,closest,dt);else if(V.on)V.off();
    if(ok){
      if(at===ok){out=0;tell('');state='';return;}
      if(at||(out+=dt)>4)ok='';
    }
    if(!at){since=0;if(state==='in'){state='';tell('');}return;}
    if(state!=='in'||id!==at){state='in';id=at;since=0;}
    tell(`Closed: ${closedWhy(at)}. Watch for patrol`);
    if(!guard||!V.on||closest.id!==at||!seesRider(C,closest,p)){since=0;return;}
    since+=dt;if(since<.35)return;
    who=guard;chase=pursuit(closest,p);state='after';begun=t;near=far=0;hurt=false;app.news(who.name+', ski patrol','That trail is closed!','Stop at the side and talk, or try to lose them.');
  }
  function follow(p,t,dt,V,C){
    if(!chase)return clear();
    if(t<begun)return;
    const q=chase.step(C,p,dt,MOODS[who.mood].top);
    V.move(who,q,dt);
    const gap=Math.hypot(q.s-p.s,q.x-p.x);if(p.tumble>0)hurt=true;
    if(trial){const left=Math.ceil(trial.till-t);tell(`Land a trick: ${Math.max(0,left)} s. ${who.name} is watching`);if(left<=0&&p.surface==='snow'&&!p.rail){trial=null;stop.line=MISSED;stop.used.trick=true;talkTo();}return;}
    tell(!chase.visible?`Patrol searching · ${Math.max(1,Math.ceil(5-chase.unseen))} s`:
      gap<9?`${who.name} is close!`:`Ski patrol · ${Math.round(gap/5)*5} m away`);
    near=chase.visible&&gap<4.6&&p.surface==='snow'&&!p.rail&&!p.tumble?near+dt:0;far=gap>105?far+dt:0;
    if(near>(p.v<4?.4:1.6))return caught(p);
    if(far>3||chase.unseen>=5||t-begun>120){chase=null;state='';stop=null;tell('');V.off();c.away++;ok=id;out=0;store();app.news('Ski patrol','You lost them','They will know that jacket next time.');}
  }
  function caught(p){
    c.stops++;c.caught++;stop={fled:!!stop?.fled,cut:1,used:stop?.used||{},line:stop?.fled?any(FLED):hurt?HURT:any(HELLO[who.mood]),last:c.stops-1,points:p.points};if(stop.fled){c.stops--;stop.last=c.stops;}
    tell('');store();talkTo();
  }
  const price=()=>fine(w.cash(),{stops:stop.last,fled:stop.fled,cut:stop.cut});
  /* The talk. One card, and what you can still try. */
  const face=(who,line)=>`<div class="cop"><i class="${who.mood}" aria-hidden="true"></i><blockquote><b translate="no">${esc(who.name)}</b><small>Ski patrol · ${MOODS[who.mood].name}</small>${esc(line)}</blockquote></div>`;
  const card=(head,html,cls='')=>{app.sheet(`<div class="rideSettings help"><div class="brand"><h2>${esc(head)}</h2></div><div class="helpGame ${cls}">${html}</div></div>`);return document.querySelector('#sheet .helpGame');};
  function talkTo(){
    const f=price(), have=w.cash(), many=c.stops>=STRIKES, u=stop.used, drink=W().hang?.holding||'', kept=c.pocket.find(k=>DRINKS.includes(k)), sip=drink||kept&&GOODS[kept][0], slip=bribe(f), b=(k,t,more='')=>`<button data-do="${k}" ${more}>${t}</button>`;
    if(many||have<f)return goDown(f,many?TOO_MANY:TAKEN);
    const el=card('Ski patrol',`${face(who,stop.line)}<p class="fineLine">The fine is <b>${bucks(f)}</b>. You have ${bucks(have)}.</p>
      <div class="copPicks">${u.talk||stop.fled?'':SAYS.map(([k,t])=>b('say-'+k,t)).join('')}${u.trick||stop.fled?'':b('trick','Bust a trick, right now')}${u.drink||!sip||stop.fled?'':b('drink',`Offer them your ${esc(sip)}`)}${u.cash||stop.fled||have<slip?'':b('cash',`Hand them ${bucks(slip)} for lunch`)}
      ${b('pay',`Pay the ${bucks(f)}`,'class="main"')}${stop.fled?'':b('flee','Ride off')}</div>`);
    el.onclick=e=>{const k=e.target.closest('[data-do]')?.dataset.do;if(k)choose(k,{f,slip,drink,kept});};
  }
  const again=line=>{stop.line=line;talkTo();}, once=k=>{if(c.favors.includes(k))return false;c.favors.push(k);return true;};
  function choose(k,{f,slip,drink,kept}){
    const m=who.mood, u=stop.used;
    if(k.startsWith('say-')){u.talk=true;const r=talk(m,k.slice(4),stop.last);if(r.off)return letGo(r.say);stop.cut*=r.cut;return again(r.say);}
    if(k==='trick'){u.trick=true;if(!TRICK[m].need)return again(TRICK[m].say);const el=card('Ski patrol',`${face(who,TRICK[m].say)}<p>You have ${TRICK_SECS} seconds. Anywhere on the way down.</p><button class="main" data-go>Drop in</button>`);
      el.querySelector('[data-go]').onclick=()=>{trial={need:TRICK[m].need,till:now()+TRICK_SECS};feat=W().stats().feat;state='after';app.shut();};return;}
    if(k==='drink'){u.drink=true;const what=drink||GOODS[kept][0];if(m==='strict')return again(drinkLine(m,what));if(!once('drink'+who.name))return again(TWICE);if(drink)W().hang.give?.();else c.pocket.splice(c.pocket.indexOf(kept),1);return letGo(drinkLine(m,what));}
    if(k==='cash'){u.cash=true;const r=cashLine(m);if(!r.off){stop.cut*=r.cut;return again(r.say);}if(!once('cash'+who.name))return again(TWICE);if(!w.spend(slip,'The patrol hut’s lunch jar'))return again(TWICE);return letGo(r.say);}
    if(k==='pay'){if(!w.spend(f,'Ski patrol fine'))return goDown(f,TAKEN);knock();return letGo(PAID,`${bucks(f)} paid`);}
    if(k==='flee'){stop={fled:true,gone:true,used:{},cut:1};state='after';near=far=0;begun=now();app.shut();chase=pursuit({...chase.q,v:0},W().stats());begun+=1.5;}
  }
  // A few points off the run you are on.
  const knock=()=>{const p=W().stats(), n=dock(who.mood,p.points);p.points-=n;return n;};
  function letGo(line,small='You’re off the hook'){
    const name=who.name;trial=null;stop=null;state='';ok=id;out=0;tell('');store();chase=null;if(app.open())app.shut();setTimeout(()=>app.news(name,small,line),350);
  }

  /* ---------- down at the lodge ---------- */
  function goDown(f,line){
    c.held={fine:f,by:who.name};const by=who;stop=null;trial=null;state='';ok='';tell('');store();
    const el=card('Ski patrol',`${face(by,line)}<button class="main" data-go>Go down with them</button>`);el.querySelector('button').onclick=()=>lodge();
  }
  function lodge(){
    chase=null;W()?.patrol.off();who=null;const lose=debt(c.held.fine);
    const el=card('Your pass is in the drawer',`${scene('desk')}<p>Your pass stays here until you show them you know how to ride with other people. Get ${NEED} of ${ASK} right and you get it back, and you keep your money.</p><p class="soft">If you fail or skip it, you lose the ${bucks(w.cash())} you have, you still owe the resort ${bucks(lose)}, and you mop the lodge.</p><div class="two"><button class="main" data-play>Play for it</button><button data-skip>Skip it</button></div>`);
    el.querySelector('[data-play]').onclick=()=>test(el);el.querySelector('[data-skip]').onclick=()=>janitor();
  }
  function test(el){
    const list=quiz();let i=0, good=0, timer=0;
    const ask=()=>{const q=list[i], t0=performance.now();let done=false;
      el.innerHTML=`<i class="left"></i>${slope(q)}<p class="ask">${esc(q.ask)}</p><div class="copPicks">${q.say.map((s,j)=>`<button data-say="${j}">${esc(s)}</button>`).join('')}</div><p class="count">${i+1} of ${ASK} · ${good} right</p>`;
      const end=right=>{if(done)return;done=true;clearInterval(timer);if(right)good++;el.querySelectorAll('[data-say]').forEach(b=>{b.disabled=true;if(q.say[+b.dataset.say]===q.right)b.classList.add('main');});
        el.querySelector('.count').innerHTML=`<b>${right?'Right.':'Not quite.'}</b> ${esc(q.why)}`;const n=document.createElement('button');n.className='main';n.textContent=i+1<ASK?'Next':'Hand it in';el.append(n);n.focus();n.onclick=()=>{i++;i<ASK?ask():over();};};
      el.onclick=e=>{const b=e.target.closest('[data-say]');if(b)end(q.say[+b.dataset.say]===q.right);};
      timer=setInterval(()=>{if(!el.isConnected)return clearInterval(timer);const k=(performance.now()-t0)/1000/SECS;el.querySelector('.left').style.setProperty('--at',Math.max(0,1-k).toFixed(3));if(k>=1)end(false);},100);};
    const over=()=>{el.onclick=null;if(good<NEED){el.innerHTML=`<p class="won">${good} of ${ASK}</p><p>That’s not enough. The pass stays in the drawer, and there is a mop with your name on it.</p><button class="main">Oh no</button>`;el.querySelector('button').onclick=()=>janitor();return;}
      c.held=null;c.stops=0;store();el.innerHTML=`${scene('back')}<p class="won">Pass back</p><p>${good} of ${ASK}. They slide it over the counter. You kept your money too.</p><button class="main">Back to the mountain</button>`;el.querySelector('button').onclick=home;};
    ask();
  }
  // Nobody is left standing in a closed trail: you come back on one that is open.
  function home(){app.shut();const h=hill(), run=W().currentRun(), C=W().atlas().course;ok='';if(C.open||!closedWhy(run.split('~')[0])){W().resetRun();return;}const open=(hills?.find(x=>x[0]===h)?.[1]||[]).flatMap(g=>g[1]).filter(r=>!closedWhy(r));app.run(open.length?any(open):course().roamOf(h));}
  function janitor(){
    if(c.held){const more=debt(c.held.fine);w.owe(w.cash()+more,'Taken by the resort');owed=w.owes();c.held=null;c.stops=0;store();}
    const lines=[['desk','They keep the pass in the drawer, and count your money twice.'],['mop','You get a bucket, a mop and a jacket that says HELPER.'],['night','The lifts stop. The floor doesn’t mop itself.'],['back',`You get your pass back in the end. But you owe the resort ${bucks(w.owes())}.`]];let i=0;
    const el=card('Janitor duty','','cut');const show=()=>{const [k,t]=lines[i];el.innerHTML=`${scene(k)}<p class="ask">${esc(t)}</p><div class="two"><button class="main" data-next>${i<lines.length-1?'Next':'Back to the mountain'}</button>${i<lines.length-1?'<button data-end>Skip</button>':''}</div>`;el.querySelector('[data-next]').focus();};show();
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('end' in b.dataset)i=lines.length-1;else i++;if(i<lines.length)return show();home();setTimeout(()=>app.news('The resort',`You owe ${bucks(w.owes())}`,'Everything you earn goes there first. Mop the lodge to pay it off faster.'),600);};
  }
  // Mopping pays off what you owe. Each spill takes two wipes.
  function mop(){
    const N=12, spots=Array.from({length:N},(_,i)=>[2+(i%4)*24+Math.random()*4,6+(i/4|0)*31+Math.random()*7,36+Math.random()*14]);let left=N;
    const el=card('Mop the lodge',`<p>Tap every puddle twice. A shift takes ${bucks(SHIFT)} off what you owe, and ${HOURS} hours of the day.</p><div class="floor">${spots.map(([x,y,r],i)=>`<button data-wet="2" aria-label="Puddle ${i+1}" style="left:${x.toFixed(0)}%;top:${y.toFixed(0)}%;--r:${r.toFixed(0)}px"></button>`).join('')}</div><p class="count">${N} to go</p><button data-off>Leave</button>`);
    el.onclick=e=>{const b=e.target.closest('button');if(!b)return;if('off' in b.dataset)return app.shut();if(!b.dataset.wet)return;const n=+b.dataset.wet-1;b.dataset.wet=n;if(n)return;b.disabled=true;left--;el.querySelector('.count').textContent=`${left} to go`;if(left)return;
      const was=w.owes(), now_=w.repay(SHIFT);owed=now_;c.shifts++;store();el.innerHTML=`<p class="won">${bucks(Math.min(was,SHIFT))} off</p><p>${now_?`You still owe ${bucks(now_)}.`:'That was the last of it. You’re all square, and what you earn is yours again.'}</p><button class="main">Done</button>`;el.querySelector('button').onclick=()=>{app.shut();setTimeout(()=>app.pass(HOURS,'The floor has never been this clean.'));};};
  }

  /* ---------- somebody sits in a landing ---------- */
  function loiter(p,t,dt){
    if(p.tumble>0)fell=t;const f=p.v<1&&!p.foot&&landingAt(p,W().atlas().course);sat=f?sat+dt:0;if(sat<5||t<quietTill)return;quietTill=t+22;
    const L=W().life, o=L?.people?.filter(o=>o.b&&!o.away&&Math.hypot(o.p.s-p.s,o.p.x-p.x)<60).sort((a,b)=>Math.hypot(a.p.s-p.s,a.p.x-p.x)-Math.hypot(b.p.s-p.s,b.p.x-p.x))[0], hurt=t-fell<14;
    if(!(o&&L.say(o,any(hurt?RESTING:LOITER),{now:true}))&&!hurt)Object.assign(p,{msg:'You’re in the landing. Rest at the side, where people can see you',ttl:3});
  }

  /* ---------- the machines ---------- */
  function vend(note=''){
    mine();const el=card('Vending machine',`<p class="fineLine">${w.owes()?`You owe the resort ${bucks(w.owes())}, so there is nothing to spend. Hot chocolate at the stand is free.`:`You have ${bucks(w.cash())}. Keep a drink in your pocket: somebody out there may be thirsty.`}</p><ul class="goods">${Object.entries(GOODS).map(([k,[n,cost,,kind]])=>`<li><i class="is-${kind} is-${k}" aria-hidden="true"></i><b>${n[0].toUpperCase()+n.slice(1)} <small>${bucks(cost)}</small></b><button data-buy="${k}" ${w.cash()<cost?'disabled':''}>Have it now</button>${DRINKS.includes(k)?`<button data-keep="${k}" ${w.cash()<cost||c.pocket.length>=POCKET?'disabled':''}>Pocket it</button>`:'<em></em>'}</li>`).join('')}</ul>${pocket()}<p class="count" role="status">${esc(note)}</p><button class="main" data-off>Done</button>`);
    el.onclick=e=>{const b=e.target.closest('button'), d=b?.dataset;if(!d)return;if('off' in d)return app.shut();const k=d.buy||d.keep||d.take, g=GOODS[k];if(!g)return;
      if(d.take){if(!serve(g))return vend('Your hands are full.');c.pocket.splice(c.pocket.indexOf(k),1);store();return app.shut();}
      if(d.keep){if(c.pocket.length>=POCKET||!w.spend(g[1],g[0]))return;c.pocket.push(k);store();return vend(`One ${g[0]} in your pocket.`);}
      if(W().hang?.holding)return vend('Your hands are full.');if(!w.spend(g[1],g[0]))return;serve(g);app.shut();};
  }
  const pocket=()=>c.pocket.length?`<p>In your pocket: ${c.pocket.map(k=>`<button data-take="${k}">${GOODS[k][0]}</button>`).join(' ')}</p>`:'';
  // Into your hand if there is a hand for it (hangout.js), or straight down.
  function serve(g){const H=W().hang;if(H?.serve)return H.serve({name:g[0],energy:g[2],kind:g[3]})!==false;w.eat(g[2]);Object.assign(W().stats(),{msg:`One ${g[0]}. That hit the spot`,ttl:2});return true;}

  /* ---------- pictures ---------- */
  const rider=([col,x,y,way,name,down])=>`<g transform="translate(${x*3.2} ${y*2})"><g transform="rotate(${-way*57.3})">${down?`<path d="M-15 7L13 -9M-9 13L15 3" stroke="#14181b" stroke-width="3.5"/><ellipse rx="11" ry="7" fill="${col}"/><circle cx="-12" r="5.5" fill="#e9b08a"/>`:`<path d="M-4.5 -15V17M4.5 -15V17" stroke="#14181b" stroke-width="3.5"/><ellipse rx="11" ry="8" fill="${col}"/><circle r="5.5" fill="#14181b"/>`}</g>${down?'':`<path d="M${Math.sin(way)*24} ${Math.cos(way)*24}l${Math.sin(way)*14} ${Math.cos(way)*14}" stroke="${col}" stroke-width="3" marker-end="url(#ahead)"/>`}<text x="18" y="-9">${esc(name)}</text></g>`;
  function slope(q){
    const m=q.more||[], tree=(x,y)=>`<path d="M${x} ${y-13}l9 22h-18z" fill="#2f6b4f"/>`;
    return `<svg class="slope" viewBox="0 0 320 200" role="img" aria-label="${esc(q.ask)}"><defs><marker id="ahead" viewBox="0 0 8 8" refX="4" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8z" fill="#14181b"/></marker></defs><rect width="320" height="200" fill="#cfe0ea"/><path d="M70 0C60 70 80 130 64 200H262C246 130 262 60 250 0z" fill="#fff"/>${m.includes('merge')?'<path d="M0 60L86 128L78 176L0 118z" fill="#fff"/>':''}${m.includes('jump')?'<path d="M132 72h56l8 26h-72z" fill="#b9cfdd"/><path d="M124 98h72" stroke="#1f63e0" stroke-width="3"/><path d="M128 128h64l10 52h-84z" fill="#eaf2f7" stroke="#b9cfdd" stroke-dasharray="5 5"/>':''}${m.includes('rope')?'<path d="M168 0Q176 90 166 200" fill="none" stroke="#ff6a13" stroke-width="3" stroke-dasharray="9 4"/><rect x="150" y="86" width="62" height="20" rx="3" fill="#e4002b"/><text x="181" y="100" text-anchor="middle" fill="#fff">CLOSED</text>':''}${m.includes('spots')?'<g><circle cx="88" cy="52" r="14" fill="#1c9a55"/><circle cx="160" cy="150" r="14" fill="#e4002b"/><text x="88" y="57" text-anchor="middle" fill="#fff">A</text><text x="160" y="155" text-anchor="middle" fill="#fff">B</text></g>':''}${[[24,30],...m.includes('merge')?[]:[[42,84]],[20,184],[290,40],[278,110],[298,160]].map(t=>tree(...t)).join('')}<text x="10" y="16" class="up">Uphill</text>${q.who.map(rider).join('')}</svg>`;
  }
  // Four small pictures of a long evening.
  function scene(k){
    const night=k==='night', man=(x,y,col)=>`<g transform="translate(${x} ${y})"><circle cy="-46" r="9" fill="#e0ac86"/><path d="M-10 -49a10 10 0 0 1 20 0z" fill="#14181b"/><path d="M-12 -34h24l3 34h-30z" fill="${col}"/><path d="M-8 0v26M8 0v26" stroke="#22303c" stroke-width="8"/></g>`;
    return `<svg class="slope" viewBox="0 0 320 150" aria-hidden="true"><rect width="320" height="150" fill="${night?'#2a3140':'#b98a5c'}"/>${[40,80].map(y=>`<path d="M0 ${y}h320" stroke="#0002" stroke-width="2"/>`).join('')}<rect y="118" width="320" height="32" fill="${night?'#3b3340':'#8a6646'}"/><rect x="226" y="18" width="70" height="52" fill="${night?'#0e1730':'#cfe6f5'}" stroke="#4a2f1e" stroke-width="5"/><path d="M230 66l20 -26 14 16 10 -12 18 22z" fill="${night?'#5b6f95':'#fff'}"/>${night?'<circle cx="280" cy="30" r="6" fill="#ffe9b0"/>':''}
      ${k==='desk'||k==='back'?`${man(110,96,'#d11f2a')}<rect x="50" y="92" width="150" height="34" fill="#6b4a31"/><rect x="42" y="86" width="166" height="8" fill="#94694a"/><g transform="translate(${k==='desk'?84:172} 74) rotate(-8)"><rect width="30" height="19" rx="3" fill="#ceff29" stroke="#14181b" stroke-width="2"/><path d="M5 7h12M5 12h20" stroke="#14181b" stroke-width="2"/></g>${k==='back'?man(236,100,'#1f63e0'):''}`:`${man(150,98,'#e07a12')}<path d="M166 62L196 124" stroke="#d9b98a" stroke-width="5"/><path d="M184 122h28l5 8h-38z" fill="#eef4fa"/><path d="M88 100h34l-5 28h-24z" fill="#5d6f80"/><ellipse cx="220" cy="134" rx="34" ry="6" fill="#9cc4dd" opacity=".7"/><ellipse cx="60" cy="138" rx="28" ry="5" fill="#9cc4dd" opacity=".7"/>`}</svg>`;
  }

  /* ---------- its page in the menu ---------- */
  const menu={
    note:()=>{const o=w.owes(), n=here().length;return o?`You owe ${bucks(o)}`:n?`${n} ${n===1?'trail':'trails'} closed here`:'';},
    html(){
      mine();const no=app.no(), list=no?[]:here(), o=w.owes();
      return `${o?`<section class="upNext"><p>The resort</p><h3>You owe ${bucks(o)}</h3><p>Everything you earn goes there first, and you can’t buy anything until it is paid.</p><button class="main" data-mop ${no?'disabled':''}>Mop the lodge</button></section>`:''}
        <h3>Closed right now</h3>${list.length?`<ul class="asks shutList">${list.map(([r,why])=>`<li><b translate="no">${esc(title(r))}</b><small>${esc(why)}</small></li>`).join('')}</ul><p class="soft">Red on the trail map, a rope on the snow. ${until()} Patrol roams closed trails. Stay out of sight for 5 seconds or get over 105 m away for 3 seconds to lose them. A fine costs about a third of your cash.</p>`:`<p class="soft">Nothing is closed here. On the big real mountains it changes a few times a day.</p>`}
        <h3>The mountain code</h3><dl class="code">${CODE.map(([h,t])=>`<dt>${h}</dt><dd>${t}</dd>`).join('')}</dl>${c.pocket.length?`<p class="soft">In your pocket: ${c.pocket.map(k=>GOODS[k][0]).join(', ')}.</p>`:''}`;
    },
    wire(el){el.onclick=e=>{if(e.target.closest('[data-mop]')){app.shut();setTimeout(mop);}};}
  };
  return {menu,tick,vend:()=>vend(),mop,get state(){return mine();},get chased(){return state==='after';},shutTrails};
}
