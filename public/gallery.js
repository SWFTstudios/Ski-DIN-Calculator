/* The gallery: worlds and courses other players built, to look through, keep in your library, race on and ride with whoever is there. Everything here comes
   from src/gallery.js, which shows nothing the owner hasn't looked at. Anyone can look, ride, join and race. Sending one in, or a time, needs an account.
   Your library (mylibrary.js) and the races (racing.js) work without a signal. */
import {THEMES,decode as world,callRealm,toHash as worldHash} from './realm.js';
import {HILLS,COLOURS,decode as park,callPark,toHash as parkHash} from './parks.js';
import {thumb,count} from './realmbuilder.js';
import {library,saved,save,forget} from './mylibrary.js';
import {racesOn,clockText} from './race.js';
import {makeCourse,wayOf} from './course.js';
import {scoreOf,sheetHtml} from './scoresheet.js';
const WHY={sexual:'Rude or sexual',bullying:'Bullying or hate',privacy:'Someone’s private details',mine:'I built this one',spam:'Spam or pretending to be someone',other:'Something else'};
const TABS={new:'Newest',rides:'Most ridden',here:'Busy now',library:'Your library',mine:'Sent in'}, KINDS={'':'All',worlds:'Worlds',courses:'Courses'}, STATE=['Waiting for us to look at it','In the gallery','Not in the gallery','Hidden while we check a report'];
const OFF='The gallery needs a signal. Try again when you have one.', LEVEL={green:'Easy',blue:'Medium',black:'Hard',double:'Expert',park:'Park'};
const SAYS={signed_out:'You’ve been signed out. Sign in on the Me tab and try again.',slow:'That was a lot at once. Wait a minute and try again.',held:'Your profile is on hold, so you can’t send anything right now.',
  name:'That name can’t go in the gallery. Change it in the builder: no rude words, phone numbers, usernames or web addresses.',already:'You already sent this one.',taken:'Somebody already sent this very same one.',full:'That’s the most you can send for now. Try again tomorrow, or take an old one back.',missing:'That one is no longer in the gallery.',self:'That’s your own.',big:'That run is too long to send.',line:'That run can’t go on the board. Race it again.'};
/* One look for both: {run, name, big, pic, kind, facts}. Null for one this version of the game can't build. */
const strip=p=>`<svg viewBox="0 0 120 72" aria-hidden="true"><path fill="#a9cdea" d="M0 0h120v72H0z"/><path fill="#e8eff5" d="M0 34 30 22l26 8 30-14 34 12v44H0z"/><path fill="#fff" d="M44 14h32l20 58H24z"/>${p.items.map(o=>{const h=HILLS[p.hill], k=Math.min(1,o.s/h.finish), y=17+50*k, w=16+20*k;return `<rect x="${(60-o.x/(h.width/2)*w*.8-2.4-k*2).toFixed(1)}" y="${y.toFixed(1)}" width="${(4.8+4*k).toFixed(1)}" height="${(1.6+1.6*k).toFixed(1)}" rx=".8" fill="${COLOURS[o.paint][1]}"/>`;}).join('')}</svg>`;
export function peek(run){
  if(String(run).startsWith('own2')){const w=world(run);return w&&{big:true,pic:thumb(w),kind:THEMES[w.theme].name,facts:count(w)};}
  const p=park(run), n=p?.items.length;return n?{big:false,pic:strip(p),kind:HILLS[p.hill].name,facts:n===1?'1 piece':n+' pieces'}:null;
}
/* app: {esc, run(r), shut(), ride(), call(method, path, body), user(), realm, park: the builders, race: racing.js, meet({id,run,name}), here(): the id of the world you share, busy()} */
export function makeGallery(app){
  const {esc}=app;let tab='new', kind='', list=[], page=0, more=false, sent=null, maker='', told='', ask=null, busy=false, page_=null, turn=0, one=null, meets=false; // meets: may strangers ride together here? The server says (STRANGERS)
  const say=r=>SAYS[r.error]||'Something went wrong. Try again.', mineOf=run=>app.realm.mine(run)||app.park.mine(run);
  const open=l=>(l||[]).map(o=>({...o,look:peek(o.run)})).filter(o=>o.look);
  const call=(run,name)=>(run.startsWith('own2')?callRealm:callPark)(run,name);
  async function load(next){
    const mine=++turn, on=tab;if(on==='library'||on==='mine'&&!app.user()){busy=false;return draw();}busy=true;if(!next){list=[];page=0;more=false;}draw();
    try{
      const r=await app.call('GET',on==='mine'?'gallery/mine':`gallery?by=${on}&page=${next?page+1:0}${kind?'&kind='+kind:''}`);if(mine!==turn)return;
      if(!r.ok)told=on==='mine'&&r.error==='signed_out'?'':r.status>=500?'The gallery isn’t open right now.':say(r);
      else if(on==='mine'){sent=open(r.worlds);maker=r.maker;}
      else{meets=!!r.meet;const had=new Set(list.map(o=>o.id));list=[...list,...open(r.worlds).filter(o=>!had.has(o.id))];page=next?page+1:0;more=r.more;}
    }catch{if(mine!==turn)return;told=OFF;}
    busy=false;draw();
  }
  const b=(what,id,text,o='')=>`<button data-gal="${what}" data-id="${esc(id)}" ${o}>${text}</button>`, rides=n=>n===1?'1 ride':n+' rides', here=n=>n?`<em class="galHere">${n} riding now</em>`:'';
  const shape=(o,sub,buttons)=>`<li class="rlItem">${o.look.pic}<div><b translate="no">${esc(o.name)}</b><span>${sub}</span></div>${ask&&ask.id===(o.id||o.run)?asking(o):`<div class="row">${buttons}</div>`}</li>`;
  const asking=o=>ask.what==='report'?`<form class="galAsk" data-id="${esc(o.id)}"><fieldset><legend>What’s wrong with it?</legend>${Object.entries(WHY).map(([k,v])=>`<label><input type="radio" name="why" value="${k}" required>${v}</label>`).join('')}</fieldset><label>Anything else? (optional)<textarea maxlength="300"></textarea></label><small>They won’t know it was you.</small><div class="row"><button class="main">Send report</button>${b('no',o.id,'Cancel','type="button"')}</div></form>`
    :ask.what==='send'?`<div class="galAsk"><p>We look at each one before anyone else sees it. Players will see its name and that <b>${esc(maker||'a made-up builder name')}</b> built it. They never see your real name or email.</p><div class="row">${b('sendYes',o.id,'Send it in','class="main"')}${b('no',o.id,'Cancel')}</div></div>`
    :`<div class="galAsk"><p>Take it out of the gallery? You keep your own copy. Its best times go too.</p><div class="row">${b('backYes',o.id,'Take it out','class="main"')}${b('no',o.id,'Cancel')}</div></div>`;
  function yours(){
    if(!app.user())return `<p>To send in what you built, you need an account. You have to be 13 or older. You can ride, join and race everything here without one.</p><a class="btn main" href="#me" data-leave>Sign in</a>`;
    const gone=new Set((sent||[]).map(o=>o.run)), rest=[...app.realm.all(),...app.park.all()].filter(p=>!p.from&&!gone.has(p.run)).map(p=>({...p,look:peek(p.run)})).filter(p=>p.look);
    return `${sent?.length?`<h4>Sent in</h4><ul>${sent.map(o=>shape(o,`${STATE[o.state]}${o.state===1?' · '+rides(o.rides):''}`,o.state<2?b('back',o.id,o.state?'Take it out':'Take it back'):b('appeal',o.id,'Ask for another look'))).join('')}</ul>`:''}
      ${rest.length?`<h4>Send one in</h4><ul>${rest.map(o=>shape(o,`${o.look.kind} · ${o.look.facts}`,b('send',o.id,'Send to the gallery','class="main"'))).join('')}</ul>`:busy?'':'<p>Build a world or a park first. Then you can send it in from here.</p>'}`;
  }
  const kept=()=>{const l=library().map(o=>({...o,look:peek(o.run)}));return l.length?`<ul>${l.map(o=>shape(o,`${o.maker?`By ${esc(o.maker)}<br>`:''}${o.look.kind} · ${o.look.facts}`,b('ride',o.run,'Ride','class="main"')+b('see',o.run,'Races and times')+b('forget',o.run,'Take out'))).join('')}</ul><small>Everything here is on this device, so it opens without a signal.</small>`:'<p>Nothing here yet. Open a world or a course you like and add it. It stays on this device, so you can ride it without a signal.</p>';};
  const inside=()=>one?about():`<div class="galTabs row" role="group" aria-label="Which ones">${Object.entries(TABS).filter(([k])=>k!=='here'||meets).map(([k,v])=>`<button data-gal="tab" data-id="${k}" aria-pressed="${k===tab}">${v}</button>`).join('')}</div>${tab==='mine'||tab==='library'?'':`<div class="galTabs row" role="group" aria-label="What kind">${Object.entries(KINDS).map(([k,v])=>`<button data-gal="kind" data-id="${k}" aria-pressed="${k===kind}">${v}</button>`).join('')}</div>`}<p class="msg" role="status">${esc(told)}</p>
    ${tab==='mine'?yours():tab==='library'?kept():`${list.length?`<ul>${list.map(o=>shape(o,`By ${esc(o.maker)} ${here(o.here)}<br>${o.look.kind} · ${o.look.facts} · ${rides(o.rides)}`,b('ride',o.run,'Ride','class="main"')+b('see',o.run,'Races and times')+(mineOf(o.run)?'':saved(o.run)?b('forget',o.run,'In your library','aria-pressed="true"'):b('add',o.run,'Add to library')))).join('')}</ul>`:busy||told?'':'<p>Nothing here yet. Build one and be the first.</p>'}${more&&!busy?b('more','','Show more'):''}`}${busy?'<p>Loading…</p>':''}`;

  /* ---------- one world: who is there, and its races ---------- */
  // Works for any world or park you can ride, in the gallery or not. What only the gallery knows is added when it comes.
  async function look(run,name,id){
    one={run,name,id:id||saved(run)?.id||'',maker:saved(run)?.maker||'',look:peek(run),times:null,best:{},off:''};const mine=one;if(!one.look){one=null;told='That one can’t be opened.';return draw();}draw();
    if(!mine.look.big){mine.score=scoreOf(makeCourse(wayOf(run)),run);draw();} // a whole mountain has many ways down, so no one score fits it
    for(const r of racesOn(run))app.race.best(run,r.r).then(x=>{if(x&&one===mine){mine.best[r.r]=x;draw();}});
    try{const r=await app.call('GET','gallery/world?'+(run?'run='+run:'id='+id));if(one!==mine)return;
      if(r.ok)meets=!!r.meet,Object.assign(mine,{id:r.world.id,maker:r.world.maker,rides:r.world.rides,here:r.world.here,name:mineOf(run)?.name||r.world.name,times:r.times,live:true});else{mine.live=false;mine.off=r.error==='missing'?'':'The best times couldn’t be loaded.';}}
    catch{if(one!==mine)return;mine.live=false;mine.off='Best times and other riders need a signal. You can still race your own best.';}
    draw();
  }
  function about(){
    const o=one, own=mineOf(o.run), races=racesOn(o.run), joined=o.id&&app.here()===o.id;
    return `<div class="galOne"><button data-gal="close" data-id="">‹ Back</button><div class="rlItem">${o.look.pic}<div><b translate="no">${esc(o.name)}</b><span>${o.maker?`By ${esc(o.maker)}<br>`:''}${o.look.kind} · ${o.look.facts}${o.rides===undefined?'':' · '+rides(o.rides)}</span></div></div><p class="msg" role="status">${esc(told)}</p>
      ${o.score?sheetHtml(o.score,app.speed,false):''}
      ${ask?asking({...o,id:o.id}):`<div class="row">${b('ride',o.run,'Ride by yourself','class="main"')}${own?'':saved(o.run)?b('forget',o.run,'In your library','aria-pressed="true"'):b('add',o.run,'Add to library')}</div>
      ${!meets?'<small>To ride here with friends, start a group on the Friends page. Then ride here and tap “Line up and drop in together”.</small>':o.live?`<section class="galMeet"><div><b>${o.here?`${o.here} ${o.here===1?'rider is':'riders are'} here now`:'Nobody is here right now'}</b><small>Ride, take the lift and race together, up to eight at a time. Everyone has a made-up name and nobody can type.</small></div>${b('meet',o.run,joined?'You’re riding here':o.here?'Join them':'Go up and wait for others',joined?'disabled':'')}</section>`:''}
      <h4>Races</h4>${o.off?`<p>${esc(o.off)}</p>`:''}<ul class="galRaces">${races.map(r=>race(o,r)).join('')}</ul>
      <div class="row">${b('send_',o.run,'Send link')}${own?'':b('keep',o.run,'Build on your own copy')}${o.live&&!own?b('report',o.id,'Report'):''}</div>`}</div>`;
  }
  function race(o,r){
    const best=o.best[r.r], times=(o.times||[]).filter(t=>t.route===r.r), mine=times.find(t=>t.you), up=best?.file&&o.live&&app.user()&&(!mine||best.ms<mine.ms);
    return `<li><div><b translate="no">${esc(r.name)}</b><span>${LEVEL[r.level]} · ${r.long<1000?Math.round(r.long)+' m':(r.long/1000).toFixed(1)+' km'}${best?` · your best ${clockText(best.ms)}`:''}</span></div><div class="row">${b('race',r.r,best?'Race your best':'Race','class="main"')}${times.length&&!(times.length===1&&mine)?b('chase',r.r,'Chase the fastest'):''}${up?b('up',r.r,'Put your best on the board'):''}</div>
      ${times.length?`<ol>${times.map(t=>`<li${t.you?' class="you"':''}><span>${t.place}</span><b translate="no">${esc(t.name)}${t.you?' (you)':''}</b><i>${clockText(t.ms)}</i>${t.you?b('off',t.id,'Take off'):b('after',t.id,'Chase',`aria-label="Chase ${esc(t.name)}"`)}</li>`).join('')}</ol>`:o.live?'<small>No times yet. Yours could be the first.</small>':''}</li>`;
  }
  // The lines behind times on the board. One that isn't really this route in that time is left out.
  async function lines(times){
    const got=[];let bad=0;for(const t of times){try{const r=await fetch('/api/gallery/time/'+t.id);if(!r.ok)continue;const file=await r.arrayBuffer();if(app.race.check(file,one.run,t.route,t.ms))got.push({name:t.name,file});else bad++;}catch{}}return {got,bad};
  }
  async function go(r,times=[]){
    const o=one;told='Heading up…';draw();const {got,bad}=times.length?await lines(times):{got:[]};if(one!==o)return;
    if(times.length&&!got.length){told=bad?'That run doesn’t fit its time, so there is nobody to chase.':'That rider couldn’t be loaded. Check your signal.';return;}
    if(!mineOf(o.run))call(o.run,o.name);told='';if(!await app.race.start({run:o.run,r,name:o.name,world:o.live?o.id:null,chase:got}))told='That race couldn’t be opened.';
  }
  function draw(){
    if(!page_?.isConnected)return;const had=page_.contains(document.activeElement)&&document.activeElement.dataset, key=had&&[had.gal,had.id];page_.innerHTML=inside();
    if(!key)return;const all=[...page_.querySelectorAll('[data-gal]')];(all.find(x=>x.dataset.gal===key[0]&&x.dataset.id===key[1])||all.find(x=>x.dataset.id===key[1]))?.focus({preventScroll:true});
  }
  async function tell(method,path,body,done){if(busy)return;busy=true;try{const r=await app.call(method,path,body);told=r.ok?done:say(r);if(r.ok)ask=null;busy=false;return r.ok;}catch{told=OFF;busy=false;}}
  const at=run=>one?.run===run?one:list.find(o=>o.run===run)||saved(run)||mineOf(run)||{run,name:'A world'};
  // Puts a time on the board. Gives back what to say about it.
  async function board(id,r,ms,file){try{const q=await fetch(`/api/gallery/time?world=${id}&route=${r}&ms=${ms}`,{method:'POST',body:file}), j=await q.json().catch(()=>({}));return q.ok?j.place?`On the board, number ${j.place}`:'Not in the top 20 yet':say(j);}catch{return 'That needs a signal.';}}
  const DO={
    tab(id){tab=id;ask=null;return load();}, kind(id){kind=id;return load();}, more:()=>load(true), no(){ask=null;}, report(id){ask={id,what:'report'};}, send(id){ask={id,what:'send'};}, back(id){ask={id,what:'back'};},
    see(run){const o=at(run);ask=null;page_.closest('.menuPage')?.scrollTo(0,0);return look(o.run,o.name,o.id);}, close(){one=null;ask=null;if(!list.length)return load();},
    async ride(run){
      const o=at(run);if(!mineOf(run))call(run,o.name);if(!await app.run(run)){told='That one couldn’t be opened.';return;}
      if(o.id)app.call('POST','gallery/ride',{id:o.id}).catch(()=>{});app.shut();app.ride();
    },
    async meet(){const o=one;if(!mineOf(o.run))call(o.run,o.name);told='Heading up…';draw();const up=()=>{app.call('POST','gallery/ride',{id:o.id}).catch(()=>{});told='';app.shut();app.ride();}, r=await app.meet({id:o.id,run:o.run,name:o.name},up);if(r===true)up();else told=r;}, // a word on why not; none when signing in or the way in comes first
    race:r=>go(+r), chase:r=>go(+r,one.times.filter(t=>t.route===+r&&!t.you).slice(0,3)), after:id=>{const t=one.times.find(t=>t.id===id);return go(t.route,[t]);},
    async up(r){const x=one.best[r];told='Sending…';draw();told=await board(one.id,+r,x.ms,x.file);const was=told;await look(one.run,one.name,one.id);told=was;},
    async off(id){if(await tell('DELETE','gallery/time/'+id,undefined,'Your time is off the board.'))one.times=one.times.filter(t=>t.id!==id);},
    add(run){const o=at(run), why=save({run,name:o.name,maker:o.maker,id:o.id});told=why||`${o.name} is in your library. It’s also on the mountain menu.`;}, forget(run){const o=at(run);forget(run);if(!mineOf(run))call(run,o.name);told=`${o.name} is out of your library.`;},
    keep(run){const o=at(run), big=run.startsWith('own2');told=(big?app.realm:app.park).keep({name:o.name,run})?`${o.name} is in ${big?'Build a world':'Build a park'} now. Change your copy as you like.`:'You have the most this device keeps. Remove one first.';},
    async send_(run){const o=at(run), url=o.live?`${location.origin}/play#meet-${o.id}`:location.origin+'/play'+(run.startsWith('own2')?worldHash:parkHash)(run,o.name);
      if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{return await navigator.share({title:'STEEZ!',text:'Come ride this',url});}catch(e){if(e.name==='AbortError')return;}
      try{await navigator.clipboard.writeText(url);told='Link copied. Send it to a friend.';}catch{told=url;}},
    async sendYes(id){const p=[...app.realm.all(),...app.park.all()].find(p=>p.id===id);if(p&&await tell('POST','gallery',{run:p.run,name:p.name},'Sent. It shows here once we’ve looked at it.'))await load();},
    async backYes(id){if(await tell('DELETE','gallery/'+id,undefined,'It’s out. You still have your own copy.'))await load();},
    appeal:id=>tell('POST','gallery/appeal',{id},'Thanks. We’ll take another look.')
  };
  return {board,
    // Open the page on one world: from the mountain menu, or a link (`run` is not known yet then).
    show(run,name){told='';ask=null;look(run,name);},
    async invited(id){const r=await app.call('GET','gallery/world?id='+id).catch(()=>null);if(!r?.ok||!peek(r.world.run))return false;look(r.world.run,r.world.name,id);return true;},
    menu:{title:'Rider worlds',note:()=>'Built by players',html:()=>`<div id="parkPage" class="gallery">${inside()}</div>`,
    wire(root){
      page_=root.querySelector('#parkPage');told='';ask=null;
      page_.onclick=async e=>{const x=e.target.closest('[data-gal]');if(!x||x.disabled)return;e.stopPropagation();const {gal,id}=x.dataset;told='';await DO[gal](id,x);draw();if(ask)page_.querySelector('.galAsk input,.galAsk button')?.focus({preventScroll:true});};
      page_.onsubmit=async e=>{const f=e.target.closest('.galAsk');if(!f)return;e.preventDefault();e.stopPropagation();const id=f.dataset.id, was=f.querySelector('textarea').value, why=f.querySelector(':checked')?.value;if(await tell('POST','gallery/report',{id,reason:why,note:was},'Thanks for telling us. We’ll look at it.')){list=list.filter(o=>o.id!==id);one=null;}draw();};
      if(!one)load();
    }}};
}
