/* The Your crew page in the pause menu, and who of them is on the hill. squad.js has the rules and keeps what you chose. */
const Q=globalThis.SQUADS;
const NAMES={pip:'Pip',moss:'Moss',juno:'Juno',tuck:'Tuck'};
const WAY={pip:'Small, neat, hardly ever falls',moss:'Low spins, long floaty grabs',juno:'Smooth spins, biggest jump in the row',tuck:'Late and lazy on purpose'};
const ABOUT={pip:'Cooks for everybody. Loves boxes.',moss:'Says little, floats far.',juno:'Always first to the next jump.',tuck:'Films it all, usually from the trees.'};
/* `app`: S(), save(), world(), bots (the first four in hub.js), homes {id: rider fields}, look(o), tricks(id), yourself() (the story, a contest, friends: then you ride as you),
   trip(id) (who you chose for just this mountain, undefined without a choice), along() (whether the crew may be on the hill), level() (how good you are, 60 to 99), changed() after your rider changed, page(k), gear(), ride(), choice, news(small, title, line). */
export function makeSquad(app){
  const {S}=app;let sent='', shut=null, newsAt=0;
  const spec=(id,i,home)=>{
    const s=S(), b=app.bots[i], mine=Q.changed(s,id,home);if(!mine){const {crew,...o}=b;return o;}
    const m=Q.member(s,id,home), ids=m.sport===b.sport?b.ids:Q.OTHER[m.sport];
    return {...app.look(m),name:b.name,skill:b.skill,lane:b.lane,pace:b.pace,air:b.air,cm:b.cm,kg:b.kg,scan:m.scan,sport:m.sport,goofy:!!m.goofy,poles:m.sport==='ski'&&!!m.poles,ids,bag:ids.map(app.motion),mine:true};
  };
  const now=(id)=>{const i=Q.CREW.indexOf(id);return spec(id,i,app.homes[id]);};
  // Tell the hill who comes along. Cheap to ask often: nothing happens until something changed.
  function sync(){
    const w=app.world(), s=S();if(!w?.squad)return;const met=Q.hasMet(s), along=met&&app.along(), as=s.asFor==='ride'?s.as:'';
    const list=Q.CREW.map(id=>({...met?now(id):{...app.bots[Q.CREW.indexOf(id)]},mind:Q.mind(id,app.level()),pal:along&&id!==as&&(app.trip?.(id)??Q.comes(s,id)),gone:id===as})), key=JSON.stringify(list);
    if(key!==sent){sent=key;w.squad(list);}
  }
  function to(id,why='ride'){if((S().as||'')===(id||'')&&(!id||S().asFor===why))return;Q.become(S(),id||'',app.homes,why);app.save();app.changed();sync();}
  const me=()=>to('');
  function tick(p){
    const s=S();if(s.as&&app.yourself())me();
    if(Q.meet(s))app.save();sync();
    // Told once, when nothing else is going on.
    if(!Q.told(s)&&Q.hasMet(s)&&app.along()&&p.surface==='snow'&&!p.tumble){newsAt||=performance.now()+2500;if(performance.now()>newsAt&&app.news('Unlocked','Your crew rides with you','Menu, Story, Your crew: change their kit, or ride as one of them.')){Q.tell(s);app.save();}}
  }
  const what=m=>m.sport==='board'?'Snowboarder':'Skier';
  const card=id=>{
    const s=S(), i=Q.CREW.indexOf(id), home=app.homes[id], m=Q.member(s,id,home), as=s.as===id, off=app.yourself();
    return `<section class="mate${as?' on':''}" aria-label="${NAMES[id]}"><header><i class="who" aria-hidden="true" style="--h:${m.helmet};--s:${m.skin};--j:${m.jacket};--p:${m.pants}"></i><div><h3 translate="no">${NAMES[id]}</h3><p>${what(m)}. ${ABOUT[id]}</p></div></header><p class="soft">Rides at ${Q.level(id,app.level())}. ${WAY[id]}.</p>
      ${as?'<p class="soft">You are riding as them.</p>':app.choice('mate-'+id,'Rides with you',[['1','Yes'],['0','No']],+Q.comes(s,id))}
      ${app.choice('gear-'+id,'On',{ski:'Skis',board:'Snowboard'},m.sport)}
      <div class="two"><button data-as="${as?'':id}" ${off&&!as?'disabled':''} ${as?'':'class="main"'}>${as?'Ride as yourself':'Ride as '+NAMES[id]}</button><button data-kit="${id}" ${off?'disabled':''}>Change kit</button></div>
      ${Q.changed(s,id,home)?`<button class="inline" data-home="${id}">Back to how you met</button>`:''}</section>`;
  };
  const menu={
    title:'Your crew',note:()=>S().as?'Riding as '+NAMES[S().as]:Q.hasMet(S())?Q.CREW.filter(id=>Q.comes(S(),id)).length+' of 4 with you':'Meet them in the story',
    html(){
      if(!Q.hasMet(S()))return `<p>Four riders become your crew in the story. Meet them at the film lap in The Busted Phone, and they ride with you from then on.</p><div class="mates locked" aria-hidden="true">${Q.CREW.map(()=>'<i>?</i>').join('')}</div><button class="main" data-go="story">Open the story</button>`;
      const why=app.yourself(), away=!why&&app.street();
      const you=app.level();return `<p>They ride with you in single player, throw their own tricks, and stop when you stop or go down.${you<99?` You ride at ${you}. They get better along with you, and in the end you pass them all.`:''}</p>${why?`<p class="soft">${why}</p>`:away?'<p class="soft">They sit this one out: nobody else rides the city streets.</p>':''}<div class="mates">${Q.CREW.map(card).join('')}</div>`;
    },
    wire(el,redraw){
      el.onclick=e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
        if('as' in d){to(d.as);if(d.as)app.ride();else redraw();}
        else if(d.kit){kit(d.kit);}
        else if(d.home){Q.reset(S(),d.home,app.homes[d.home]);app.save();if(S().as===d.home)app.changed();sync();redraw();}
      };
    }
  };
  // Their wardrobe is yours for a moment. Leaving it puts you back into your own clothes.
  function kit(id){if(S().as!==id)to(id,'kit');app.gear();}
  function done(){if(S().asFor==='kit')me();}
  const set={};
  for(const id of Q.CREW){
    set['mate-'+id]=v=>{Q.setComes(S(),id,v==='1');app.save();sync();};
    set['gear-'+id]=v=>{Q.put(S(),id,{sport:v,...v==='board'?{}:{poles:!!app.homes[id].poles}},app.homes[id]);app.save();if(S().as===id)app.changed(true);sync();};
  }
  const asChoice=()=>Q.hasMet(S())&&!app.yourself()?app.choice('rideAs','Ride as',[['','Yourself'],...Q.CREW.map(id=>[id,`<span translate="no">${NAMES[id]}</span>`])],S().as||''):'';
  set.rideAs=v=>to(v);
  return {menu,set,tick,sync,me,done,now,asChoice,get as(){return S().as||'';},get name(){return NAMES[S().as]||'';},get kitting(){return S().asFor==='kit';},met:()=>Q.hasMet(S())};
}
