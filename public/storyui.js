/* The story on screen: its page in the pause menu, one quiet line while you ride, and what the crew says at the bottom. story.js has the story itself.
   app: {esc, world(), saved(), keep(), save(), sport(), no(), run(id), ride(), outside(), scene(lines, button, then, more), hat(), trip(), shut(), page(name), enter(event), over(), earn(), choice(key, label, options, now)}. earn() is whether Free Ride pays XP and rides with your skills too. */
import {BARS,bar} from './shapes.js';
import {departure,winter,nextWinterLines,CHAPTERS,HOME,SKILLS,TOP,build,canBuild,career,cost,earn,knack,makeStory,aimOf,nextGoal,overall,rating,stepOf,onlyAct,OPENER,join,fallen,goalsIn,opening,outroOf,replay,waiting} from './story.js';
import {read,says} from './clock.js';
export function makeStoryScreen(app){
  const $=id=>document.getElementById(id), {esc}=app;
  onlyAct(()=>!!app.demo?.on);
  let on=false, sport='', c=null, S=null, said='', till=0, drawn=0, fresh=[], before=null, busy=false, ended=false, note='', looked=0, still=0, was=0, shownTill=0, landed=0, tripped=0, redo=null, earning=false, seen=null, rich=false;
  // One career for skis and one for the board, both kept with the rider.
  // Signing in and saving to the account swap the rider's data for a new copy. The career moves into that copy, or everything from then on is lost.
  function load(){
    const k=app.sport(), all=app.saved();if(k===sport&&c){if(all[k]!==c)all[k]=Object.assign(c,career(all[k]));return;}
    sport=k;c=all[k]=career(all[k]);S=makeStory(c);fresh=[];before=null;
  }
  // Whether you were in the story, for as long as this tab lives: a phone loads the page again whenever it likes, and so does a new version.
  const TAB='steez-in-story', stay=v=>{try{v?sessionStorage.setItem(TAB,'1'):sessionStorage.removeItem(TAB);}catch{}};
  let back=false;try{back=sessionStorage.getItem(TAB)==='1';}catch{}
  const line=(t,how='')=>{const el=$('storyLine'), key=t+'|'+how;if(el.dataset.key===key)return;el.dataset.key=key;el.innerHTML=t?`<b>${esc(t)}</b>${how?`<span>${esc(how)}</span>`:''}`:'';};
  // Something got done: a tick, what it was, and what comes next. It stays up long enough to read and never takes a press.
  function cheer(done,next){const el=$('storyNews');el.hidden=true;el.innerHTML=`<i aria-hidden="true"><svg viewBox="0 0 32 32"><path d="M7 17l6 6L25 9"/></svg></i><p><small>Done</small><b>${esc(done)}</b>${next?`<span>${esc(next)}</span>`:''}</p>`;void el.offsetWidth;el.hidden=false;shownTill=performance.now()+5200;}
  const say=t=>{said=t;till=performance.now()+4200;};
  // XP goes after the points on the line that names the trick (`xp` of app). The first time there is enough for a skill, you hear about it.
  function paid(xp){app.xp?.(xp);const can=canBuild(c);if(can&&!rich)say('You have enough XP to build a skill. Pause, then Story, Your skills.');rich=can;}
  // Free Ride with your own skills, for whoever switched that on. Everywhere else you ride with everything unlocked.
  function free(p){
    const yes=!on&&!!app.earn?.()&&!app.no();
    if(!yes){if(earning){earning=false;delete p.knack;line('');}return;}
    load();p.knack=knack(c);if(!earning){earning=true;seen=p.feat;rich=canBuild(c);}
    if(p.feat&&p.feat!==seen){paid(earn(c,p.feat));app.keep();}seen=p.feat;line(performance.now()<till?said:'');
  }
  const playing=()=>on&&!!app.world()&&!app.no()&&app.world().currentRun() in HOME;
  function leave(){back=false;stay(false);if(!on&&!document.body.classList.contains('story'))return;on=false;line('');$('aim').hidden=true;document.body.classList.remove('story');landed=0;redo=null;const p=app.world()?.stats();if(p)delete p.knack;}

  // The day and the hour something begins, as you would say it.
  const when=t=>{const d=read(t).day-read(now_()).day;return `${d<1?'today':d===1?'tomorrow':`in ${d} days`}, ${says(t)}`;}, soon=(run='')=>nextGoal(c,run,now_());
  let held='';const now_=()=>app.now?.()??null;
  // The one thing to do now, in full while you stand still and short while you ride.
  function status(){
    const at=soon(app.world().currentRun());if(!at&&app.demo?.on)return app.demo.next();if(!at){const w=winter(c);return c.told['ender-end']&&!c.picks.firstDay?[w.title,w.task]:['That’s the story. Now ride with your crew.'];}
    if(at.wait)return [`${at.step.name} · ${when(at.wait)}`,'Ride, help out or rest.'];
    const g=at.goal, far=S.far(g), away=g.run&&g.run!==app.world().currentRun();
    return [`${g.title}${far?' · '+far:''}${away?' · '+HOME[g.run]:''}`,away?`Ride up to ${HOME[g.run]}: pause, then Story.`:g.how];
  }
  // A pin over the next jump or rail that is good for the goal.
  function pin(p){
    const el=$('aim'), W=app.world(), at=!p.done&&!p.foot&&!p.tumble&&soon(W.currentRun()), g=at&&!at.wait&&[at.goal,...at.left].find(g=>g.at&&g.run===W.currentRun()), f=g?aimOf(g,W.atlas().course.features,p.s):null, q=f&&f.s-p.s<170?W.spot(f.s+(f.lip||0),f.x,3.4):null;
    if(!q?.front||q.x<30||q.x>innerWidth-30||q.y<70){el.hidden=true;return;}
    const say=`${f.name||'Here'} · ${Math.max(5,Math.round((f.s-p.s)/5)*5)} m`;if(el.lastChild.textContent!==say)el.lastChild.textContent=say;el.style.transform=`translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px)`;el.hidden=false;
  }
  function tell(news){
    for(const n of news){
      if(n.winter)cheer(n.winter,'First day complete');
      if(n.goal)fresh.push(n.goal);
      if(n.over&&n.over.id==='local')app.over?.();
    }
    const got=news.filter(n=>n.goal&&!n.goal.quiet).map(n=>n.goal.title), at=soon(app.world().currentRun()), end=news.find(n=>n.over);
    if(got.length)cheer(got.join(', '),end?`${end.over.name}, finished`:at?.wait?`${at.step.name}: ${when(at.wait)}`:at?'Next: '+at.goal.title:'');
  }
  /* Act one tells itself: each part cuts straight to its scene, wherever you are, and then you are back at the top. True while it has the word.
     After the last jump of the competition there is one second in which you have won. Then an edge catches, and the rest is a scene. A real crash there goes straight on. */
  // Who hears which line, and keeping what you picked.
  function remember(){if(departure(c,app.phone?.()))app.save();}
  const script=step=>{
    remember();
    return step.id==='tape'?[['',winter(c).scene,'footage'],...step.lines]:step.lines;
  };
  const more={show:l=>l[3].when(c),keep:(k,v)=>{c.picks[k]=v;app.save();}};
  // Back to the top: into the start gate when this part is a contest. That can take a moment, or not work yet while things are still loading.
  // It always starts with run one, so a page that loaded again in the middle starts the competition over. `between` plays before the last run, once.
  const between=go=>{const s=stepOf(c)?.step;if(!s?.between||c.told.between||!app.scene?.(s.between,'Drop in',()=>{c.told.between=1;app.save();go();}))go();};
  let lining=false, asked=0;const jam=()=>{if(!stepOf(c)?.step.jam||!app.jam)return false;if(!lining){lining=true;delete c.done.run1;asked=performance.now();app.jam(between).catch(e=>console.warn(e)).finally(()=>{lining=false;});}return true;};
  const top=()=>{redo=null;if(!jam())app.world().resetRun();};
  const bottom=p=>p.done&&p.v<4&&p.surface==='snow'&&!p.tumble&&!p.foot&&!app.world().hang?.talk;
  // Somebody at the bottom asks whether you are entering. Yes begins the story. After a no they ask again, on another run.
  let no=null;const invite=(p,yes=null)=>{if(app.scene?.(OPENER.steps[0].invite,'Ride on',()=>{if(c.picks.enter===0)yes?.();else no=p.stats;app.save();},more)){line('');$('aim').hidden=true;}return true;};
  /* The same in Free Ride, once you have ridden a little and unless you did act one before, on skis or on a board. */
  const FIRST=2, LANDED=3, LATER=3, fresh_=()=>{load();return ['ski','board'].every(k=>{const o=app.saved()[k];return !o||opening(career(o));});};
  function ask(p,now){
    if(!bottom(p)||$('sheet').open||!app.asks?.()){waited=0;return;}
    if(!waited){waited=now;return;}if(now-waited<1200||no===p.stats)return;waited=now;
    const o=app.outside();if(o.lands<LANDED||o.runs<(c?.due.enter||FIRST)||!fresh_())return;
    invite(p,()=>{join(c);go('laps');});c.due.enter=o.runs+LATER;
  }
  let waited=0;
  function direct(p,now){
    if($('sheet').open)return false; // never on top of a menu
    if(fallen(c)){
      if(landed){
        if(now-landed<1000)return true;
        if(!tripped&&c.picks.fell)tripped=landed;
        if(!tripped){if(!p.tumble&&app.trip?.()===false&&now-landed<9000&&!p.done)return true;tripped=now;} // still off the ground: wait for the snow
        if(now-tripped<3600&&(now-tripped<1500||p.v>1))return true;
      }
      if(app.scene?.(OPENER.fall,'Go in',()=>{landed=tripped=0;c.told.fall=1;app.save();top();app.hat?.();},more)){line('');$('aim').hidden=true;}
      return true;
    }
    const over=outroOf(c);if(over&&p.done){if(app.scene?.(nextWinterLines(c,over.outro.lines),over.outro.button,()=>{c.told[over.id+'-end']=1;app.save();app.page('online');}))line('');return true;}
    const at=stepOf(c), step=at?.step;
    if(step?.invite&&at.left.length===1&&bottom(p)&&no!==p.stats)return invite(p);
    if(!step?.cut)return false;
    if(redo===step){app.scene?.(step.again,'Drop in',top);return true;}
    if(!c.told[step.id]){app.scene?.(script(step),'Drop in',()=>{c.told[step.id]=1;app.save();top();},more);return true;}
    if(step.jam&&app.jam&&(lining||!app.world().contest?.()?.jam)){if(!lining&&now-asked>1500)jam();return true;}
    return false;
  }
  // The people in a new step say what it is about, once, while you stand still at the top or the bottom.
  function open(p,now){
    const at=stepOf(c), dt=Math.min(.3,(now-was)/1000);was=now;still=(p.done?p.v<5:p.v<.4&&!p.going)&&!p.tumble&&!p.fix&&!app.world().hang?.talk&&!$('sheet').open?still+dt:0;
    if(!at?.step.lines||c.told[at.step.id]||soon()?.wait||still<.9||now<shownTill-2600)return;
    if(app.scene?.(script(at.step),'Let’s go',null,more)){c.told[at.step.id]=1;app.save();still=0;}
  }
  // Results and the pause menu can both arrive while the ride clock is stopped.
  function refresh(){
    load();
    if(!Object.keys(c.told).length&&!Object.keys(c.done).length)return;
    const news=S.look(app.outside(),now_());
    if(news.length){remember();tell(news);app.save();}
  }
  const bout=()=>{const m=app.world().contest?.();return m?.jam?{run:m.run,over:m.over}:null;};
  // Once a picture while you ride. Leaving the home hill, or starting a lesson, ends the story until you come back to it.
  function tick(p){
    const now=performance.now();if(now>shownTill&&shownTill){shownTill=0;$('storyNews').hidden=true;}
    if(back&&!app.no()){back=false;if(app.world().currentRun() in HOME){on=true;document.body.classList.add('story');}else stay(false);}
    if(on&&!playing())leave();if(on&&p.v>6&&shownTill>now+1500)shownTill=now+1500;
    // A sponsor, a contest or a new face counts wherever you are, once you have started the story.
    if(now-looked>1500){looked=now;refresh();}
    free(p);if(!on){ask(p,now);return;}load();
    p.knack=knack(c);if(ended&&!p.done){ended=false;fresh=[];}const news=S.tick(p,app.world().currentRun(),now_(),bout());
    const day=soon(), id=day?.wait?day.step.id:'';if(held&&!id&&day&&!c.told[held]&&$('storyNews').hidden)app.news?.('It’s time',day.step.name,'Stop for a second and they’ll tell you.');if(!held||!id)held=id;
    for(const n of news){
      if(n.xp)paid(n.xp);
    }
    if(news.some(n=>n.goal?.id==='throw')){landed=now;tripped=0;}const retry=news.find(n=>n.again);if(retry)redo=retry.again;
    tell(news);const told=direct(p,now);if(told)$('aim').hidden=true;else{open(p,now);pin(p);}
    if(news.length)news.some(n=>n.goal||n.winter)?app.save():app.keep();
    if(news.length||now-drawn>250){drawn=now;const [what,how]=status();told||p.done&&!p.foot?line(''):now<till?line(said):line(what,p.v<2&&!app.world().contest?.()?.jam?how:'');}
  }

  // `here` is the hill the big button already takes you to, so only goals somewhere else get a button of their own.
  // What a goal's button does: ride up to its hill, enter a contest, or open a page.
  const label=(g,here)=>g.run?g.run===here?'':'Ride up to '+HOME[g.run]:g.event?'Enter the contest':g.go||'';
  const goal=(g,first)=>`<li class="${c.done[g.id]?'ok':g===first?'now':''}"><i aria-hidden="true">${c.done[g.id]?'✓':''}</i><span><b>${esc(g.title)}</b>${c.done[g.id]?'<small class="hush">Done</small>':`<small>${esc(g.how)}</small>${S.far(g)?`<em>${esc(S.far(g))}</em>`:''}`}</span></li>`;
  // Does it, and says why not when it can't.
  async function act(g,b=null){
    // Before the first contest somewhere new, the crew has something to say.
    const step=stepOf(c)?.step;if(waiting(c,step,now_()))return go('laps',b);
    if((g?.event||step?.ask)&&step.lines&&!c.told[step.id]){app.shut();setTimeout(()=>app.scene?.(script(step),'Let’s go',()=>{c.told[step.id]=1;app.save();setTimeout(async()=>{note=await act(nextGoal(c)?.goal)||'';if(note)app.page('story');});},more));return '';}
    if(!g||g.run)return go(g?.run||'laps',b);
    if(g.event){if(b)b.textContent='Riding up…';return await app.enter(g.event)||'';}
    if(g.page){app.page(g.page);return '';}
    return go('laps',b);
  }
  const quote=w=>`<blockquote><b>${esc(w.who)}</b>${esc(w.say)}</blockquote>`;
  const skills=()=>`<dl class="skills">${Object.entries(SKILLS).map(([k,s])=>{const r=rating(c,k), up=before&&r-before[k];return `<div><dt>${s.name}<small>${s.about}</small></dt><dd>${r}${up>0?`<em>+${up}</em>`:''}</dd><i aria-hidden="true" style="--at:${((c.skills[k]-55)/44).toFixed(3)}"></i></div>`;}).join('')}</dl>`;

  // For the bar at the bottom of the hill: the goal to do next, and its button if the way there isn't simply another run.
  function next(){if(!playing()||!c)return null;ended=true;if(fallen(c))return null;const at=soon(app.world().currentRun());if(!at&&app.demo?.on)return {title:app.demo.next()[0],label:'More to try',go:()=>app.page('demo')};if(at?.wait)return {title:`${at.step.name}, ${when(at.wait)}`,label:'Help somebody out',go:()=>app.page('favors')};return at&&{title:at.goal.title,label:label(at.goal,app.world().currentRun()),go:b=>act(at.goal,b)};}
  // The whole card at the bottom, for whoever opens it: what you got done, what the crew says, and what is left. Drawn again when the recording is ready, so `fresh` stays until you ride off.
  function finish(){
    if(!playing()||!c)return '';ended=true;
    const at=soon(app.world().currentRun()), last=CHAPTERS.filter(x=>x.steps&&x.steps.every(s=>goalsIn(s,c).every(g=>c.done[g.id]))).pop()||CHAPTERS[0], to=at&&label(at.goal,app.world().currentRun());
    const todo=at?.wait?`<p><b>${esc(at.step.name)}</b>, ${when(at.wait)}. Until then: ride, help somebody out, or rest in your bunk.</p>`:at?`${quote(at.step)}<ul class="goals">${at.left.map(g=>goal(g,at.goal)).join('')}</ul>${to?`<button data-next>${esc(to)}</button>`:''}`:app.demo?.on?'<p>That was act one. The other six are in the full game.</p>':`${quote(last.end)}<p>That’s the whole story. The rest is up to you and your crew.</p>`;
    return `<div class="storyEnd"><p class="evName">${esc(at?at.step.name:last.name)} · Rating ${overall(c)}</p>${fresh.length?`<p class="got"><b>Done</b> ${fresh.map(g=>esc(g.title)).join(', ')}</p>`:''}${todo}</div>`;
  }
  function wire(el){el.querySelector('.storyEnd')?.addEventListener('click',e=>{const b=e.target.closest('[data-next]');if(b){e.stopPropagation();next()?.go(b);}});}
  // Up to the top of one of the three hills, with the story on.
  async function go(run='laps',b=null){
    const no=app.no();if(no)return no;if(busy)return '';busy=true;if(b)b.textContent='Riding up…';
    try{
      if(!await app.run(run))return 'Couldn’t load that hill. Check your signal and try again.';
      load();on=true;back=false;stay(true);before=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,rating(c,k)]));fresh=[];till=0;document.body.classList.add('story');
      app.world().stats().knack=knack(c);app.world().resetRun();app.ride();return '';
    }finally{busy=false;}
  }

  const menu={
    title:'Story',note:()=>{load();return stepOf(c)?.step.name||'';},
    html(){
      refresh();const here=app.world().currentRun(), at=soon(on?here:''), started=Object.keys(c.log).length||Object.keys(c.done).length, now=at?CHAPTERS.indexOf(at.chapter):CHAPTERS.findIndex(x=>!x.steps);
      const route=winter(c), parts=at?.chapter.steps||[], i=parts.indexOf(at?.step);
      return `${started?`<div class="rated"><b>${overall(c)}</b><span>${sport==='board'?'Snowboarder':'Skier'}<small>${c.over?'One of the crew':opening(c)?'Nobody knows you here':'The one with the busted phone'}</small></span></div>`:'<p>Ride around, have fun, learn your tricks. Then somebody at the bottom has a question for you.</p>'}
        ${at?.wait?`<section class="upNext"><p>Coming up</p><h3>${esc(at.step.name)}</h3><p>It’s ${when(at.wait)}. Until then the mountain is yours: ride, help somebody out, or just hang around.</p><button class="main" data-act>Ride</button><button data-help>Help somebody out</button>${app.clock?.()?'<button data-rest>Rest until then</button>':''}</section>`:at?`<section class="upNext"><p>${started?'Do this next':'First'}<span>${at.n} of ${at.of}</span></p><i aria-hidden="true" style="--at:${((at.n-1)/at.of).toFixed(3)}"></i><h3>${esc(at.goal.title)}</h3><p>${esc(at.goal.how)}</p>${S.far(at.goal)?`<em>${esc(S.far(at.goal))}</em>`:''}
        <button class="main" data-act>${!started?'Start the story':label(at.goal,on?here:'')||'Ride'}</button></section>`:app.demo?.on?`<section class="upNext"><h3>That was act one</h3><p>The other six acts are in the full game. Your story carries on from here.</p><button class="main" data-more>More to try</button><button data-act>Ride</button></section>`:`<section class="upNext"><h3>${esc(route.title)}</h3><p>${esc(route.what)}</p>${c.told['ender-end']?c.picks.firstDay?'<p>First day complete</p>':`<p>${esc(route.task)}</p><button data-winter>First day · ${esc(HOME[route.run])}</button>`:''}<p>Now make your own crew: ride together, film together, battle each other. The story is there to ride again on ${sport==='board'?'skis':'a snowboard'}, with skills of its own.</p><button class="main" data-crew>Make your crew</button><button data-act>Ride</button></section>`}
        <p class="msg" role="alert">${esc(note)}</p>${on?'<button data-quit>Leave the story</button>':''}${opening(c)?'':'<button data-replay>Play act one</button>'}
        ${at?`<h3>${esc(at.chapter.name)}</h3><p class="soft">${esc(at.step.name)}, part ${i+1} of ${parts.length}</p>${quote(at.step)}<ul class="goals">${goalsIn(at.step,c).map(g=>goal(g,at.goal)).join('')}</ul>`:''}
        <h3>Your way up</h3><ol class="chapters">${CHAPTERS.map((x,k)=>`<li class="${k<now?'ok':k===now&&at?'now':''}"><b>${esc(x.name)}</b><small>${app.demo?.on&&!x.opener?'In the full game':k<now||app.demo?.on&&!at?'Done':esc(x.about)}</small></li>`).join('')}</ol>
        <h3>Your skills</h3>${skills()}<button data-skills>${canBuild(c)?'Build a skill':'How skills work'} · ${c.xp} XP</button>`;
    },
    wire(el,redraw){
      note='';el.onclick=async e=>{
        const b=e.target.closest('button');if(!b)return;if('quit' in b.dataset){leave();redraw();return;}
        if('help' in b.dataset){app.page('favors');return;}if('rest' in b.dataset){const t=soon()?.wait;app.shut();setTimeout(()=>app.rest(t));return;}
        if('winter' in b.dataset){note=await go(winter(c).run,b);if(note&&el.isConnected)redraw();return;}
        if('more' in b.dataset){app.page('demo');return;}
        if('crew' in b.dataset){app.page('online');return;}if('skills' in b.dataset){app.page('skills');return;}
        if('replay' in b.dataset){replay(c);app.save();landed=0;redo=null;note=await go('laps',b);if(note&&el.isConnected)redraw();return;}
        if(!('act' in b.dataset))return;el.setAttribute('aria-busy','true');const why=await act(nextGoal(c,on?app.world().currentRun():'')?.goal,b);el.removeAttribute('aria-busy');if(why&&el.isConnected){note=why;redraw();}
      };
    }
  };
  /* Your skills: what XP buys, what your skis or board add, and whether Free Ride goes by them too. */
  const page={
    at:()=>{load();return stepOf(c)?.step.name||'';},rating:()=>{load();return overall(c);}, // for saved games
    title:'Your skills',note:()=>{load();return `Rating ${overall(c)} · ${c.xp} XP`;},
    html(){
      load();const p=app.world()?.stats(), f=p?.gear, board=sport==='board', best=Object.keys(SKILLS).every(k=>c.skills[k]>=TOP);
      return `<div class="rated"><b>${overall(c)}</b><span>${c.xp} XP to spend<small>${best?'The best there is. Everything you throw, you can ride away.':'Land tricks for XP, then choose what to get better at.'}</small></span></div>
        <dl class="skills build">${Object.entries(SKILLS).map(([k,s])=>{const n=cost(c,k);return `<div><dt>${s.name}<small>${s.about}</small></dt><dd>${rating(c,k)}</dd><i aria-hidden="true" style="--at:${((c.skills[k]-55)/44).toFixed(3)}"></i><button data-build="${k}" ${n&&n<=c.xp?'':'disabled'} aria-label="${n?`Build ${s.name} for ${n} XP`:`${s.name} is at its best`}">${n?`+1 for ${n} XP`:'At its best'}</button></div>`;}).join('')}</dl>
        <small>New tricks pay the most, a perfect landing pays half as much again, and a stumble pays less. The bigger a trick is for you, the straighter you have to land it. Land it perfectly and you always ride away, whatever your skills.</small>
        ${app.choice?`${app.choice('earn','In Free Ride',[['0','Everything unlocked'],['1','Earn my tricks']],app.earn?.(true)?1:0)}<small>Everything unlocked rides at full strength and pays no XP. Earn my tricks goes by the skills above. The story always does.</small>`:''}
        <h3>What your ${board?'board adds':'skis add'}</h3><dl class="skills kit">${Object.entries(BARS).map(([k,n])=>{const v=f?bar(k,f):50;return `<div><dt>${n}</dt><dd>${v}</dd><i aria-hidden="true" style="--at:${v/100}"></i></div>`;}).join('')}</dl>
        <small>50 is an ordinary park ${board?'board':'ski'}. Your ${board?'board':'skis'} help from the first run. Your skills are what keep you on your feet.</small><a class="btn" href="#rig" data-leave>Change my ${board?'board':'skis'}</a>`;
    },
    wire(el,redraw){el.onclick=e=>{const b=e.target.closest('[data-build]');if(!b)return;const k=b.dataset.build;if(!build(c,k))return;rich=canBuild(c);app.save();redraw();const again=el.querySelector(`[data-build="${k}"]:not(:disabled)`)||el.querySelector('[data-build]:not(:disabled)');again?.focus();};}
  };
  // How good you are just now, for the crew to keep up with: your rating where skills count, or the top of the scale.
  return {page,refresh,get level(){if(!on&&!earning)return TOP;return overall(c);},menu,tick,next,finish,wire,leave,go,get on(){return on;},get opening(){return on&&!!c&&opening(c);},get early(){return fresh_();},get told(){load();return !opening(c);}};
}
