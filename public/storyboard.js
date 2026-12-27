/* The storyboard: the cards of a film, and riding them one by one. film.js knows what a film is, studio.js keeps and plays it.
   `app` is what hub.js lends it: world(), studio, esc, sheet(html), shut(), place() where you are now, placeName(run), spots(run), tricks() names,
   go(run, spot) puts you there ready to ride and answers false or a reason when it can't, watch(id), cameras() that work here, bar the element on the ride screen. */
function makeStoryboard(app){
  const $=id=>document.getElementById(id), {esc}=app;
  let film=null, shoot=null, ride=0; // `shoot` is {film, card} while you are out riding a shot
  const save=()=>app.studio().keepFilm(film).catch(()=>note('This device is full. Delete an old film or save one to your account.'));
  const note=m=>{const el=$('sbNote');if(el)el.textContent=m;};
  const wire=(root,f)=>{root.onclick=e=>{const b=e.target.closest('button');if(b&&!b.disabled)f(b.dataset,b);};};
  const chips=(name,items,on,label)=>`<fieldset><legend>${label}</legend><div class="sbChips">${items.map(([v,n])=>`<button data-${name}="${esc(v)}" aria-pressed="${v===on}">${esc(n)}</button>`).join('')}</div></fieldset>`;
  const cams=()=>Object.entries(FILM.CAMS).filter(([k])=>app.cameras().includes(k));

  /* ---------- the first page: start a film, or go on with one ---------- */
  function home(){
    shoot=null;bar();film=null;const films=app.studio().films();
    app.sheet(`<div class="sb"><h2>Make a film</h2><p class="soft">Pick a plan. Ride one shot at a time. We join them up.</p>
      <div class="sbPlans">${Object.entries(FILM.BOARDS).map(([k,b])=>`<button data-plan="${k}"><b>${b.name}</b><small>${b.about}</small><i>${b.cards.length} shot${b.cards.length===1?'':'s'}</i></button>`).join('')}</div>
      ${films.length?`<h3>Your films</h3><ul class="sbFilms">${films.map(f=>`<li><button data-film="${esc(f.id)}"><b translate="no">${esc(f.name)}</b><small>${FILM.done(f)} of ${f.cards.length} shots</small></button></li>`).join('')}</ul>`:''}
      <div class="row"><button data-shut>Close</button></div></div>`);
    wire(document.querySelector('.sb'),d=>{
      if(d.plan){film=FILM.make(d.plan,app.place());save();board();}
      else if(d.film)open(d.film);
    });
  }
  async function open(id){await app.studio().ready;film=app.studio().films().find(f=>f.id===id);film?board():home();}

  /* ---------- the cards ---------- */
  function board(said=''){
    shoot=null;bar();const next=FILM.next(film), done=FILM.done(film);
    app.sheet(`<div class="sb"><div class="sbTop"><button data-home="1" aria-label="All films">‹</button><input id="sbName" maxlength="40" autocomplete="off" enterkeyhint="done" aria-label="Name of the film" value="${esc(film.name)}"></div>
      <p class="soft" id="sbNote" role="status">${esc(said)||`${done} of ${film.cards.length} shots done`}</p>
      <ol class="sbCards">${film.cards.map((c,i)=>{const p=FILM.partOf(film,c);return `<li><button data-card="${c.id}" class="${p?'done':''}"><span class="pic" ${p&&c.pic?`style="background-image:url(${c.pic})"`:''}>${p?'✓':i+1}</span><span><b>${esc(c.name||FILM.IDEAS[c.what].name)}</b><small>${esc([c.who,FILM.IDEAS[c.what].name,FILM.CAMS[c.cam]].filter(Boolean).join(' · '))}</small>${c.of?`<small>Uses the run from shot ${FILM.number(film,FILM.source(film,c))}</small>`:''}</span></button></li>`;}).join('')}</ol>
      <button data-add="1" ${film.cards.length>=FILM.MOST?'disabled':''}>+ Add a shot</button>
      <div class="row">${next?`<button data-ride="${next.id}" class="main">Ride shot ${FILM.number(film,next)}</button>`:''}<button data-watch="1" ${next?'':'class="main"'} ${film.parts.length?'':'disabled'}>Watch and edit</button></div>
      <div class="row"><button data-shut>Close</button><button data-del="1">Delete film</button></div></div>`);
    const name=$('sbName');name.onchange=()=>{const v=name.value.trim()||'My film';if(film.edit.title===film.name)film.edit.title=v;film.name=v;save();};
    wire(document.querySelector('.sb'),(d,b)=>{
      if(d.home)home();
      else if(d.card)one(d.card);
      else if(d.add){const c=FILM.add(film);if(c){save();one(c.id);}}
      else if(d.ride)go(film,d.ride);
      else if(d.watch){app.shut();app.watch(film.id);}
      else if(d.del){if(b.dataset.sure){app.studio().dropFilm(film.id);home();}else{b.dataset.sure=1;b.textContent='Tap again to delete it for good';}}
    });
  }

  /* ---------- one card ---------- */
  function one(key){
    const c=FILM.find(film,key);if(!c)return board();const src=FILM.source(film,c), got=FILM.partOf(film,c), here=app.place(), spots=c.run===here.run?app.spots():{}, i=film.cards.indexOf(c);
    app.sheet(`<div class="sb"><div class="sbTop"><button data-back="1" aria-label="Back to the storyboard">‹</button><h2>Shot ${i+1}</h2></div><p class="soft" id="sbNote" role="status"></p>
      ${src===c?`${chips('what',Object.entries(FILM.IDEAS).map(([k,v])=>[k,v.name]),c.what,'What happens')}`:`<p>This shot uses the run from shot ${FILM.number(film,src)}. Only the camera is its own.</p>`}
      ${chips('cam',cams(),c.cam,'How it is filmed')}
      <label>Call it<input id="sbCall" maxlength="40" list="sbTricks" autocomplete="off" enterkeyhint="done" placeholder="${esc(FILM.IDEAS[c.what].name)}" value="${esc(c.name)}"></label><datalist id="sbTricks">${app.tricks().map(n=>`<option value="${esc(n)}"></option>`).join('')}</datalist>
      ${src===c?`<label>Who rides<input id="sbWho" maxlength="24" autocomplete="off" enterkeyhint="done" placeholder="You, or a friend" value="${esc(c.who)}"></label>
      <div class="sbWhere"><span><small>Where</small><b>${esc(app.placeName(c.run))}</b></span>${c.run!==here.run?'<button data-here="1">Use where I am now</button>':''}</div>
      ${Object.keys(spots).length?`<label>Start just above<select id="sbSpot"><option value="">The top</option>${Object.keys(spots).map(n=>`<option ${n===c.spot?'selected':''} value="${esc(n)}">${esc(n)}</option>`).join('')}</select></label>`:''}
      ${c.tries.length>1?chips('try',c.tries.map((t,n)=>[t,'Run '+(n+1)]),c.pick,'Which run is in the film'):''}`:''}
      <div class="row">${src===c||!got?`<button data-ride="${src.id}" class="main">${FILM.partOf(film,src)?'Ride it again':'Ride this shot'}</button>`:''}<button data-back="1">Done</button></div>
      <div class="row"><button data-by="-1" ${i?'':'disabled'}>Earlier</button><button data-by="1" ${i<film.cards.length-1?'':'disabled'}>Later</button><button data-del="1" ${film.cards.length>1?'':'disabled'}>Delete shot</button></div></div>`);
    const put=o=>{FILM.set(film,key,o);save();}, keep=()=>{const at=document.querySelector('.sb').parentElement.scrollTop;one(key);document.querySelector('.sb').parentElement.scrollTop=at;};
    $('sbCall').onchange=e=>put({name:e.target.value.trim()});if($('sbWho'))$('sbWho').onchange=e=>put({who:e.target.value.trim()});if($('sbSpot'))$('sbSpot').onchange=e=>put({spot:e.target.value});
    wire(document.querySelector('.sb'),(d,b)=>{
      if(d.back)board();
      else if(d.what){put({what:d.what});keep();}
      else if(d.cam){put({cam:d.cam});keep();}
      else if(d.try){FILM.choose(film,key,d.try);save();keep();}
      else if(d.here){put({run:here.run,spot:''});keep();}
      else if(d.by){FILM.move(film,key,+d.by);save();keep();}
      else if(d.ride)go(film,d.ride);
      else if(d.del){if(b.dataset.sure){FILM.drop(film,key);save();board();}else{b.dataset.sure=1;b.textContent='Tap again to delete';}}
    });
  }

  /* ---------- riding a shot ---------- */
  async function go(f,key){
    const c=FILM.find(f,key), mine=++ride;if(!c)return;film=f;note('Getting the mountain ready…');
    if(!c.run)c.run=app.place().run;
    const why=await app.go(c.run,c.spot,()=>mine===ride);if(mine!==ride)return;
    if(why!==true){note(why||'That mountain needs signal the first time. Try again in a moment.');return;}
    shoot={film:f,card:c};bar();
  }
  function bar(){
    const el=app.bar;el.hidden=!shoot;if(!shoot){el.textContent='';return;}
    const {film:f,card:c}=shoot;
    el.innerHTML=`<span><small>Shot ${FILM.number(f,c)}${c.who?' · '+esc(c.who):''}</small><b>${esc(c.name||FILM.IDEAS[c.what].name)}</b></span><button data-got="1" class="main">Got it</button><button data-stop="1" aria-label="Stop and go back to the storyboard">✕</button>`;
    wire(el,d=>{if(d.got)app.end();else if(d.stop)stop();});
  }
  function stop(){const f=shoot?.film;ride++;shoot=null;bar();if(f){film=f;app.drop();board();}}
  // A run for the shot just ended. Nothing is kept until you say so.
  function offer(take){
    if(!shoot)return;const {film:f,card:c}=shoot;film=f;
    if(!take){app.say('Too short to keep');return;}
    const tricks=app.world().tricksIn(take), idea=FILM.IDEAS[c.what], own=FILM.piece(c,take,tricks), near=k=>FILM.piece({what:'trick'},take,[k]);
    const list=[...tricks.map(k=>[k.name,near(k)]),['The end',FILM.piece({what:'crash'},take,[])],['Whole run',[0,take.length]]];
    let on=list.findIndex(([,p])=>Math.abs(p[0]-own[0])<.01&&Math.abs(p[1]-own[1])<.01);if(on<0)on=list.length-1;
    const draw=()=>{
      const [a,b]=list[on][1];
      app.sheet(`<div class="sb"><h2>Keep this one?</h2><p class="soft">Shot ${FILM.number(f,c)}: ${esc(c.name||idea.name)}</p>
        ${chips('part',list.map(([n],i)=>[String(i),n]),String(on),'Which part goes in the film')}<p class="soft">${(b-a).toFixed(1)} seconds. You can trim it later.</p>
        <div class="row"><button data-keep="1" class="main">Keep it</button><button data-again="1">Ride it again</button></div><div class="row"><button data-stop="1">Back to the storyboard</button></div></div>`);
      wire(document.querySelector('.sb'),d=>{
        if(d.part){on=+d.part;draw();}
        else if(d.keep){FILM.keep(f,c.id,take,list[on][1],tricks);shoot=null;bar();save();const n=FILM.next(f);board(n?`Shot ${FILM.number(f,c)} is in your film.`:'That was the last shot. Watch your film!');}
        else if(d.again)go(f,c.id);
        else if(d.stop)stop();
      });
    };
    draw();
  }
  // From the editor: a run you already have becomes the first shot, with the edit you made on it.
  function begin(take,tricks){
    film=FILM.make('blank',{run:take.run});const c=film.cards[0], edit=structuredClone(take.edit||null);FILM.set(film,c.id,{what:'line'});
    FILM.keep(film,c.id,take,[0,take.length],tricks);
    if(edit){for(const k of edit.clips)k.card=c.id;film.edit={...edit,title:edit.title||film.name};}
    FILM.add(film);save();board('Your run is shot 1. Now plan the next one.');
  }
  return {home, open, begin, offer, stop, ride:async(id,key)=>{await app.studio().ready;const f=app.studio().films().find(f=>f.id===id);if(f){film=f;one(key);}}, get on(){return !!shoot;}};
}
if(typeof module!=='undefined')module.exports={makeStoryboard};
