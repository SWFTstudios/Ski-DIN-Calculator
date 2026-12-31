/* Contests on screen: picking one, the countdown, one quiet line while you ride, and the results. contest.js runs the event, world.js draws it.
   A series is several contests with points for every place; it is kept on this device, so you can stop and go on another day.
   app: {name(), outfit: {has, on(yes), save(), clear()}, world(), esc, runs(), run(id), ride(), shut(), sheet(html), no(), speedy(), group: {on, drop(event, run), field(), result(...)}, take(), watch(id), leave()} */
import {COUNT,FIELD,FORMATS,JAM,KINDS,LEVELS,POINTS,SERIES,STYLES,addResult,clock,eventOf,eventsIn,field,goodSeries,jammed,keepBest,newSeries,nth,pointsText,prize,ridersIn,runsOf,seriesOf,seriesTable,styleOf,timed,turnName} from './contest.js';
import {BIB_COLOURS,BIB_STYLES,bibId,drawBib,tidyName} from './bib.js';
const KEY='steez-contests', ABOUT={easy:'Relaxed riders who keep it simple.',medium:'Good park riders and quick skiers.',hard:'They go big and don’t brake. They also crash more.'}, ORDER=['easy','medium','hard'];
export {eventsIn};
const cash=n=>'$'+n.toLocaleString('en-US');
// Story uses the best ranked finish across difficulties, including earlier saves.
function places(records){
  const result={};
  for(const [id,b] of Object.entries(records)){
    const won=Object.values(b?.won||{}).filter(n=>Number.isInteger(n)&&n>0);
    if(won.length)result[id]=Math.min(...won);
  }
  return result;
}
// The events of one mountain, for its card or map.
export const eventsOn=(id,runs,mountainOf)=>eventsIn(runs).filter(e=>mountainOf(e.run)===id).map(({id,kind,title,run,trail,from,to})=>({id,kind,title,run,trail,from,to}));
export function makeContests(app){
  const $=id=>document.getElementById(id), esc=app.esc, W=()=>app.world();
  let kept={};try{kept=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
  const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(kept));}catch{}};
  let level=ORDER.includes(kept.level)?kept.level:'easy', match=null, tags=[], said='', saidTill=0, drawn=0, saved=null, note='', busy=false, shown='', page='', cup=null, points=null, onEnd=null;
  let format=FORMATS[kept.format]?kept.format:'race', missed=0;
  const has=id=>!!find(id), series=()=>goodSeries(kept.series,has)?kept.series:null;
  const bests=()=>kept.best||(kept.best={}), list=()=>eventsIn(app.runs()), find=id=>eventOf(id,app.runs());
  /* ---------- bibs ----------
     Yours has your name on it, unless you wrote something else. Everyone else's stays the same from contest to contest. */
  const mix=t=>[...t].reduce((n,c)=>n*31+c.charCodeAt(0)>>>0,7), looks=Object.keys(BIB_STYLES), inks=Object.keys(BIB_COLOURS);
  const bib=()=>({style:'bubble',colour:'lime',no:9,name:'',...kept.bib}), myBib=()=>bibId({...bib(),name:bib().name||app.name()||'You'});
  const bibOf=b=>{const n=b.name||'Rider', h=mix(n), s=STYLES[n];return bibId({style:looks[h%looks.length],colour:inks[(s?s.bib:h>>3)%inks.length],no:s&&!b.guest?s.bib:2+(h>>5)%97,name:n});};
  const value=(m,v)=>(m.race?clock(v):pointsText(v));
  const on=()=>!!match&&W()?.contest()===match;
  const line=t=>{const el=$('contestLine');if(el.textContent!==t)el.textContent=t;}, count=t=>{const el=$('crewCount');if(el.hidden===!t&&el.textContent===t)return;el.textContent=t;el.hidden=!t;};

  // Tells whoever asked (`onEnd`) how a contest went, once for each: {event, level, place, field, score, series}. `place` is null for one you left early.
  // `series` is {id, at, of, points, place} in a series, with `place` only once it is over.
  let told=true;
  function tell(place,score=null,series=null){if(told)return;told=true;const m=match;if(m&&!m.alone&&!m.jam&&m.rivals.length>1)onEnd?.({event:m.event.id,level:m.level,place,field:m.rivals.length+1,score,series});}
  function off(){if(!match)return;tell(null);const alone=match.alone;match=null;cup=null;points=null;app.outfit.on(false);tags.forEach(t=>t.remove());tags=[];line('');if(!alone)count('');document.body.classList.remove('contest');saved=null;}
  function begin(m){
    tell(null);told=false;match=m;saved=null;points=null;said='';missed=0;shown='';drawn=0;document.body.classList.add('contest');tags.forEach(t=>t.remove());
    tags=m.rivals.map(r=>{const el=document.createElement('span');el.hidden=true;el.className='rival';el.append(document.createElement('b'),document.createElement('i'));el.firstChild.textContent=r.name;$('crewTags').append(el);r.el=el;return el;});
  }
  // Up to the gate. Says why not when it can't.
  // `rivals` says who has to be there, by name (the usual ones fill it up), `story` is a contest the story itself starts, and `size` is one of FORMATS, for a race.
  async function start(id,at=level,o=null,{rivals=null,story=false,size=format}={}){
    const e=find(id);if(!e)return 'That contest isn’t in the game any more.';const no=app.no();if(no)return no;if(busy)return '';busy=true;
    try{
      if(!await app.run(e.run))return 'Couldn’t load that mountain. Check your signal and try again.';
      if(!story)app.plain?.();
      // In a series it is the same people all the way, and a jam session has room for more. Otherwise a friend's rider may turn up.
      const own=o?seriesOf(o.id).names:rivals||[], most=o?Math.max(own.length,jammed(e)?ridersIn(e)-1:0):Math.max(own.length,ridersIn(e,size)-1);
      const who=field(e.kind,W().people(),{names:[...new Set([...own,...FIELD[e.kind]])],most,guests:own.length?0:2});app.outfit.on(true);await W().rivals(who);
      const m=W().contest({event:e,level:at,who,bibs:{me:myBib(),of:bibOf}});if(m)m.size=o||rivals?'':size;if(!m)return 'That contest can’t be ridden on this mountain.';
      begin(m);cup=o;app.ride();return '';
    }finally{busy=false;}
  }
  /* The competition in the story: two runs like any other, but three people pass you before your last one, and the story says how that ends. So nothing here counts for
     your bests or pays. `between(go)` gets the word before the last run. False when it can't be ridden just now. */
  let betweens=null;
  async function jam(between=null){
    if(busy||app.no()||!W())return false;busy=true;
    try{
      if(!await app.run(JAM.event.run))return false;W().resetRun();
      const who=field('slopestyle',W().people(),{names:JAM.names});await W().rivals(who);
      const m=W().contest({event:JAM.event,level:'easy',who,runs:2,passed:true,bibs:{me:myBib(),of:bibOf}});if(!m)return false;
      m.jam=true;betweens=between;begin(m);cup=null;return true;
    }finally{busy=false;}
  }
  // Among friends (online.js): the same event with nobody else in it. Whoever lines you up also opens the gate.
  function among(id,x){const e=find(id), m=e&&W().currentRun()===e.run&&W().contest({event:e,level:'',alone:true,x,bibs:{me:myBib(),of:bibOf}});if(!m)return false;begin(m);return true;}
  function heat(){if(!on())return;if(match.jam&&betweens){const f=betweens, m=match;betweens=null;f(()=>{if(match===m)heat();});return;}if(!W().heat())return;shown='';app.ride();}
  // Again: the next run if there is one, otherwise the whole contest from the start.
  function again(){
    if(!on())return false;if(match.jam&&!match.over){jam(betweens);return true;}if(match.jam&&match.last)return true;if(match.alone){if(match.over)app.group.drop(match.event.id,match.event.run);else return false;return true;}
    if(match.over&&!match.last)heat();else if(cup&&points){if(cup.at<seriesOf(cup.id).events.length)nextUp();else return false;}else start(match.event.id,match.level,cup,match.size?{size:match.size}:{});return true;
  }
  // The next contest of the series you are in.
  function nextUp(){const o=series();return o&&o.at<seriesOf(o.id).events.length?start(seriesOf(o.id).events[o.at],o.level,o):Promise.resolve('That series is over.');}

  function status(m){
    if(m.alone)return m.event.title;if(m.waiting)return `${m.waiting} is riding. You’re up soon.`;
    const s=m.standing();if(m.jam&&m.run>1)return `Last run · ${nth(s.place)} · ${s.top.name} has ${pointsText(s.top.best)}`;
    if(m.solo){const b=bests()[m.event.id]?.best;return `Time attack · ${clock(Math.max(0,m.me.time))}${b?` · best ${clock(b)}`:''}`;}
    if(m.race)return m.t<1.5||!s.to?`${m.event.title} · ${LEVELS[m.level]}`:`${nth(s.place)} of ${s.of} · ${s.gap} m ${s.lead?'ahead of':'behind'} ${s.to}`;
    const now=m.me.over?0:m.me.judge?.score(m.event.par)||0, top=s.top;
    return [`${turnName(m.event)==='try'?'Try':'Run'} ${m.run} of ${m.runs}`,now&&!m.event.jump?pointsText(now)+' so far':'',top?top.you?`You lead with ${pointsText(top.best)}`:`${top.name} leads with ${pointsText(top.best)}`:''].filter(Boolean).join(' · ');
  }
  // Once a picture while you ride.
  function tick(p){
    if(!match)return;if(!on()){off();return;}
    const m=match, t=m.t, now=performance.now();
    if(!m.alone)count(m.waiting?'':t<0?String(Math.min(3,Math.ceil(-t/COUNT*3))):t<.7?'Go!':'');
    if((m.me.missed||0)>missed){missed=m.me.missed;said='Gate missed, 2 seconds added';saidTill=now+2500;}else missed=m.me.missed||0;
    for(const n of m.news()){
      if(n.who.you){if(m.alone)app.group.result(m.event.id,m.race?n.time:n.score);continue;}
      if(!m.race&&!m.me.over){const s=m.table().findIndex(o=>o.name===n.who.name)+1;said=`${n.who.name} ${n.falls?'fell':'scores'}: ${pointsText(n.score)}, ${nth(s)}`;saidTill=now+3500;}
    }
    if(now-drawn>250){drawn=now;line(m.over?'':now<saidTill?said:status(m));if(m.over)settle();}
    const el=$('finish');if(m.over&&!el.hidden){const key=(m.settled?1:0)+'|'+m.run+'|'+m.rivals.filter(r=>r.over).length+(m.alone?JSON.stringify(app.group.field()):'');if(key!==shown)finish(el);}
  }
  function settle(){
    const m=match;if(m.jam||saved||!m.settled||!m.last||m.alone&&!m.me.over)return;
    const t=m.table(), at=t.findIndex(o=>o.you), best=t[at].best, id=m.event.id;
    const eligible=!m.alone&&!m.solo&&best!=null, place=eligible&&t.length>=3?at+1:0;
    saved=keepBest(bests()[id],{race:m.race,best,place,level:m.level});bests()[id]={best:saved.best,won:saved.won};
    if(cup&&!points){points={place:at+1,got:POINTS[at]||0};cup=kept.series=addResult(cup,t);const end=cup.at>=seriesOf(cup.id).events.length;if(end){const s=seriesTable(cup), n=s.findIndex(o=>o.you)+1, was=(kept.cups||={})[cup.id]||={};was[cup.level]=Math.min(was[cup.level]||99,n);kept.series=null;}}
    store();
    const all=points&&seriesTable(cup), of=points&&seriesOf(cup.id).events.length;tell(at+1,best,points?{id:cup.id,at:cup.at,of,points:all.find(o=>o.you).points,place:cup.at>=of?all.findIndex(o=>o.you)+1:null}:null);
    saved.place=at+1;
    saved.prize=place?prize(m.level,place):eligible&&t.length===2&&at===0?Math.ceil(prize(m.level,1)/3):0;
    if(saved.prize)app.pay?.(saved.prize,m.event.title);
    if(place)app.ranked?.();
  }

  /* ---------- results ---------- */
  function next(){const all=list().filter(e=>e.kind===match.event.kind), i=all.findIndex(e=>e.id===match.event.id);return all.length>1?all[(i+1)%all.length]:null;}
  function finish(el){
    if(!on()||!match.over||match.jam&&match.last)return false;const m=match;settle();
    shown=(m.settled?1:0)+'|'+m.run+'|'+m.rivals.filter(r=>r.over).length+(m.alone?JSON.stringify(app.group.field()):'');
    const had=el.contains(document.activeElement)&&document.activeElement.dataset.c, mine=m.me.runs.at(-1), lt=x=>`<li class="${x.you?'you':''}"${x.colour?` style="--c:${x.colour}"`:''}><span>${x.n}</span><b${FLAGS.attr(x.flag)}>${esc(x.name)}</b><small>${x.mid}</small><i>${x.end}</i></li>`;
    let rows, head, under='';
    if(m.alone){
      const all=[{name:'You',you:true,v:m.race?mine.time:mine.score},...app.group.field()].sort((a,b)=>(a.v==null)-(b.v==null)||(m.race?a.v-b.v:b.v-a.v)), done=all.every(o=>o.v!=null||o.away), at=all.findIndex(o=>o.you);
      rows=all.map((o,i)=>lt({...o,n:o.v==null?'':i+1,mid:o.v==null?o.away?'Paused':'Still riding':'',end:o.v==null?'':value(m,o.v)}));
      head=all.length<2?value(m,all[0].v):done?at?nth(at+1)+' place':'You win':'You’re down: '+value(m,all[at].v);
    }else{
      const t=m.table(), at=t.findIndex(o=>o.you), me=t[at], ahead=t[at-1], behind=t[1], ready=m.settled;
      rows=t.map((o,i)=>lt({you:o.you,name:o.name,n:o.best===null&&(o.out||!m.race)?'':i+1,mid:o.out?m.turns||m.rivals.some(r=>r.stands)?'Still to ride':'Still riding':m.race?[o.runs[0]?.falls&&'Fell',o.runs[0]?.missed&&`${o.runs[0].missed} missed`].filter(Boolean).join(' · '):o.runs.length>1?o.runs.map((r,n)=>o.counts.includes(n)?pointsText(r.score):`<s>${pointsText(r.score)}</s>`).join(' · '):'',end:o.best===null?o.out?'':m.race?'Did not finish':'–':value(m,o.best)}));
      head=!m.last?`${turnName(m.event)==='try'?'Try':'Run'} ${m.run}: ${pointsText(mine.score)}`:!ready?'You’re down':m.solo?value(m,me.best):at?nth(at+1)+' place':'You win';
      const gap=(a,b)=>m.race?Math.abs(a-b).toFixed(2)+' s':pointsText(Math.abs(a-b))+' points';
      if(!m.last)under=esc(mine.words);
      else if(ready){
        under=at?ahead.best!=null&&me.best!=null?`${gap(ahead.best,me.best)} behind ${esc(ahead.name)}.`:'':behind?.best!=null?`${gap(me.best,behind.best)} ahead of ${esc(behind.name)}.`:'';
        if(!m.race)under+=' '+esc(mine.words);if(saved?.better)under+=' That is your best yet.';
      }else under=m.turns||m.rivals.some(r=>r.stands)?'The rest still have to ride.':'The others are still on their way down.';
      // In a series, the points are what matters now.
      if(points){
        const s=seriesTable(cup), me=s.findIndex(o=>o.you), end=cup.at>=seriesOf(cup.id).events.length, title=esc(seriesOf(cup.id).title), near=s[me?me-1:1], far=Math.abs(s[me].points-near.points);
        rows=s.map((o,i)=>lt({you:o.you,name:o.name,n:i+1,mid:o.places.map(nth).join(' · '),end:o.points}));
        under=`${nth(points.place)} here, ${points.got} points. ${end?'':me?`${far} behind ${esc(near.name)} in the series.`:`You lead the series by ${far}.`}`;
        head=end?me?`${nth(me+1)} in the ${title}`:`You win the ${title}`:`${nth(me+1)} after ${cup.at} of ${seriesOf(cup.id).events.length}`;
      }
    }
    if(saved?.prize)under+=` Prize money for ${nth(saved.place)} place: <strong>${cash(saved.prize)}</strong>.`;
    const more=points&&cup.at<seriesOf(cup.id).events.length&&find(seriesOf(cup.id).events[cup.at]), up=!m.alone&&!m.solo&&!cup&&m.last&&m.settled&&m.table()[0].you&&ORDER[ORDER.indexOf(m.level)+1], other=m.last&&!cup&&next(), take=app.take(), b=(c,text,main)=>`<button data-c="${c}" ${main?'id="again" class="main"':''}>${text}</button>`;
    el.innerHTML=`<p class="evName">${esc(m.event.title)}${m.alone?'':' · '+(m.solo?'Time attack':LEVELS[m.level])}</p><h2>${head}</h2>${under.trim()?`<p>${under.trim()}</p>`:''}<ol class="podium">${rows.join('')}</ol>
      <div class="row">${m.alone?b('again','Line up again',1):!m.last?b('heat',`Drop in for ${turnName(m.event)} ${m.run+1}`,1):more?b('series','Next: '+esc(more.title),1):points?b('list','All contests',1):cup?'':up?b('up',`Try ${LEVELS[up]}`,1)+b('again','Rematch'):b('again',m.solo?'Go again':'Rematch',1)}${other&&!m.alone?b('next','Next: '+esc(other.title)):''}</div>
      <div class="row quiet"${m.jam?' hidden':''}>${take?b('watch','Watch and edit'):''}${m.last&&(!points||more)?b('list','All contests'):''}${m.last&&(m.settled||m.alone)&&W().hang?.there?b('base','Hang out'):''}${b('leave','Ride on')}</div>`;
    el.onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;e.stopPropagation();
      const go=(id,lv)=>start(id,lv,null,m.size?{size:m.size}:{}).then(t=>{if(t){const p=document.createElement('p');p.className='msg';p.role='alert';p.textContent=t;el.append(p);}});
      ({again,heat,series:()=>nextUp().then(t=>{if(t){note=t;app.menu();}}),up:()=>{level=kept.level=up;store();go(m.event.id,up);},next:()=>go(other.id,m.level),watch:()=>app.watch(take),list:()=>app.menu(),base:()=>{W().contest(null);off();app.base();},leave:()=>{W().resetRun();}})[c]();};
    if(had)el.querySelector(`[data-c="${had}"]`)?.focus();
    return true;
  }

  /* ---------- picking one, in the pause menu ---------- */
  const ICONS={slopestyle:'<path d="M2 9h13l5-5M24 9c5 1 9 6 14 13"/>',bigair:'<path d="M2 21h8c4 0 6-3 7-8M24 23c5-1 9 0 14 0"/><path d="M18 9c4-7 12-6 16 4" stroke-dasharray="1 5"/>',trick:'<path d="m20 3 3.200 6.700 7.300.9-5.400 5 1.400 7.200L20 19.300l-6.500 3.500 1.400-7.200-5.400-5 7.300-.9z"/>',knuckle:'<path d="M2 9c8-3 15-4 20-2 5 2 8 8 16 14"/><path d="M20 2c5 0 10 4 13 10" stroke-dasharray="1 5"/>',pipe:'<path d="M4 4c0 11 6 18 16 18S36 15 36 4M1 4h3M36 4h3"/>',race:'<path d="M8 3v19M8 4h22l-5 5 5 5H8"/>',slalom:'<path d="M9 3v8M15 3v8M25 14v8M31 14v8"/><path d="M12 2c0 11 16 6 16 20" stroke-dasharray="1 5"/>'};
  const record=e=>{const k=bests()[e.id];if(!k||k.best==null)return '';const won=ORDER.filter(l=>k.won?.[l]===1).at(-1), top=won?'':ORDER.filter(l=>k.won?.[l]).at(-1);return `Best ${timed(e)?clock(k.best):pointsText(k.best)}${won?` · Won on ${LEVELS[won]}`:top?` · ${nth(k.won[top])} on ${LEVELS[top]}`:''}`;};
  const HOW={slopestyle:'One rider at a time. Two runs, the best one counts.',bigair:'One jump, one rider at a time, three tries. Your two best different tricks are added up.',trick:'A jam session: ten riders, one after the other. One jump, four tries. Only your best trick counts.',knuckle:'A jam session with ten riders. No jump, only the knuckle. Four tries, and the best one counts. Float low, butter, put a hand down.',pipe:'One rider at a time. Two runs, the best one counts.',race:'First one down.',slalom:'Between the two poles of every gate, up to three riders side by side. A missed gate adds two seconds.'};
  const trophy=s=>{const k=kept.cups?.[s.id];if(!k)return '';const won=ORDER.filter(l=>k[l]===1).at(-1), top=ORDER.filter(l=>k[l]).at(-1);return won?`Won on ${LEVELS[won]}`:top?`${nth(k[top])} on ${LEVELS[top]}`:'';};
  const picks=(name,all,now,attr)=>`<fieldset class="choice"><legend>${name}</legend><div>${Object.entries(all).map(([k,t])=>`<button data-${attr}="${k}" aria-pressed="${k===now}">${t}</button>`).join('')}</div></fieldset>`;
  const INKS={lime:'Lime',pink:'Pink',blue:'Blue',orange:'Orange',white:'White',red:'Red'};
  const lookPage=()=>{const b=bib(), o=app.outfit;return `<div class="two"><button data-bibpage="">Back to contests</button></div>
    <div class="bibs"><canvas id="bibFront" width="320" height="320" role="img" aria-label="The front of your bib"></canvas><canvas id="bibBack" width="320" height="320" role="img" aria-label="The back of your bib"></canvas></div>
    <div class="bibForm"><label>Name on your bib<input id="bibName" maxlength="10" autocomplete="off" spellcheck="false" placeholder="${esc(tidyName(app.name())||'YOU')}" value="${esc(b.name)}"></label><label>Number<input id="bibNo" type="number" inputmode="numeric" min="0" max="99" value="${b.no}"></label></div>
    ${picks('Lettering',BIB_STYLES,b.style,'bs')}${picks('Colour',INKS,b.colour,'bc')}
    <h3>What you wear to compete</h3><p>${o.has?'You change into your contest outfit at the start gate, and back out of it when you leave.':'You ride in what you always wear. Dress up in the wardrobe first, then save it here as your contest outfit.'}</p>
    <div class="two"><button data-fit="save">${o.has?'Save what I’m wearing instead':'Save what I’m wearing'}</button>${o.has?'<button data-fit="clear">Wear my normal clothes</button>':''}</div><p class="msg" id="contestMsg" role="status">${esc(note)}</p>`;};
  const menu={
    title:'Contests',show:()=>!app.hide(),note:()=>on()?match.event.title:series()?seriesOf(series().id).title:'',
    html(){
      if(page==='look')return lookPage();
      const group=app.group.on, all=list(), sized=Object.keys(KINDS).find(k=>timed({kind:k})&&all.some(e=>e.kind===k)), now=series(), mine=now&&now.at?seriesTable(now):null;
      return `${on()&&!match.jam?`<div class="two">${points?'':`<button data-ev="restart">${match.alone?'Line up again':'Start over'}</button>`}<button data-ev="leave">Leave the contest</button></div>`:''}
        ${group?'<p>Everyone in your group lines up and rides the same event, one go each. No computer riders.</p>':`<p>You against computer riders, on the same snow with the same judges. Only the competitors are on the course.</p>
        <fieldset class="choice"><legend>How good they are</legend><div>${ORDER.map(l=>`<button data-lv="${l}" aria-pressed="${l===level}">${LEVELS[l]}</button>`).join('')}</div></fieldset><small>${ABOUT[level]}</small>
        <p><b>Podium prizes</b> · 3+ riders<br>${[1,2,3].map(n=>nth(n)+' '+cash(prize(level,n))).join(' · ')}</p>`}
        <p class="msg" id="contestMsg" role="alert">${esc(note)}</p>
        <button class="bibRow" data-bibpage="look"><canvas id="bibSmall" width="112" height="112" aria-hidden="true"></canvas><span><b>Your bib and outfit</b><small>Your name in graffiti, and what you wear to compete</small></span></button>
        ${group?'':`<h3>Series</h3><small>Points for every place, over several contests against the same riders.</small><div class="events">${now?`<button data-goon="1" class="goOn"><span><b>Go on: ${esc(seriesOf(now.id).title)}</b><small>Contest ${now.at+1} of ${seriesOf(now.id).events.length}, ${esc(find(seriesOf(now.id).events[now.at]).title)} · ${LEVELS[now.level]}</small>${mine?`<small class="rec">${nth(mine.findIndex(o=>o.you)+1)} with ${mine.find(o=>o.you).points} points</small>`:''}</span></button>`:''}
        ${SERIES.filter(s=>s.events.every(has)).map(s=>`<button data-series="${s.id}"><span><b>${esc(s.title)}</b><small>${esc(s.about)}</small>${trophy(s)?`<small class="rec">${trophy(s)}</small>`:''}</span></button>`).join('')}</div>`}
        ${Object.entries(KINDS).filter(([k])=>all.some(e=>e.kind===k)).map(([k,name])=>`<h3>${k==='race'?'Races':name}</h3><small>${group?'':HOW[k]}</small>${!group&&k===sized?picks('How many race',Object.fromEntries(Object.entries(FORMATS).map(([f,o])=>[f,o.name])),format,'fm')+`<small>${FORMATS[format].about}</small>`:''}<div class="events">${all.filter(e=>e.kind===k).map(e=>`<button data-event="${e.id}"><svg viewBox="0 0 40 26" aria-hidden="true">${ICONS[k]||ICONS.slopestyle}</svg><span><b>${esc(e.title)}</b><small>${esc(e.about)}</small>${record(e)?`<small class="rec">${record(e)}</small>`:''}</span></button>`).join('')}</div>`).join('')}
        ${group?'':`<h3>The riders</h3><ul class="riders">${W().people().filter(b=>styleOf(b)&&!b.guest).map(b=>`<li><canvas width="96" height="96" data-bib="${esc(bibOf(b))}" aria-hidden="true"></canvas><span><b>${esc(b.name)}</b><small>${esc(styleOf(b).say)}</small></span></li>`).join('')}</ul>`}`;
    },
    wire(el,redraw){
      note='';const paint=(c,id,back)=>c&&drawBib(c.getContext('2d'),id,c.width,back), mine=()=>{paint($('bibFront'),myBib());paint($('bibBack'),myBib(),true);paint($('bibSmall'),myBib());};
      mine();el.querySelectorAll('[data-bib]').forEach(c=>paint(c,c.dataset.bib));
      const keep=o=>{kept.bib={...bib(),...o};store();}, turn=(sel)=>{redraw();el.querySelector(sel)?.focus({preventScroll:true});};
      el.oninput=e=>{const t=e.target;if(t.id==='bibName')keep({name:tidyName(t.value)});else if(t.id==='bibNo')keep({no:Math.max(0,Math.min(99,Math.round(+t.value)||0))});else return;mine();};
      const wait=async(b,job)=>{el.setAttribute('aria-busy','true');const s=b.querySelector('small');if(s)s.textContent='Riding up to the start…';const why=await job();el.removeAttribute('aria-busy');if(why&&el.isConnected){note=why;redraw();}};
      el.onclick=async e=>{
        const b=e.target.closest('button');if(!b)return;const d=b.dataset;
        if(d.lv){level=kept.level=d.lv;store();turn(`[data-lv="${level}"]`);}
        else if(d.fm){format=kept.format=d.fm;store();turn(`[data-fm="${format}"]`);}
        else if('bibpage' in d){page=d.bibpage;redraw();el.scrollTop=0;el.closest('dialog,.menuPage')?.scrollTo?.(0,0);}
        else if(d.bs){keep({style:d.bs});turn(`[data-bs="${d.bs}"]`);}else if(d.bc){keep({colour:d.bc});turn(`[data-bc="${d.bc}"]`);}
        else if(d.fit){app.outfit[d.fit]();note=d.fit==='save'?'Saved. You wear this in every contest from now on.':'You ride contests in your normal clothes again.';redraw();}
        else if(d.ev==='restart')again();else if(d.ev==='leave'){W().resetRun();app.ride();}
        else if(d.goon)wait(b,nextUp);
        else if(d.series){kept.series=newSeries(d.series,level);store();wait(b,nextUp);}
        else if(d.event){
          if(app.group.on){const e=find(d.event);app.group.drop(e.id,e.run);return;}
          wait(b,()=>start(d.event));
        }
      };
    }
  };
  // The event on the run you just finished, to try next.
  const here=run=>list().find(e=>e.run===run)||null;
  return {menu,start,places:()=>places(bests()),set onEnd(f){onEnd=f;},nextUp,series,startSeries(id,lv=level){if(!seriesOf(id))return Promise.resolve('That series isn’t in the game any more.');kept.series=newSeries(id,LEVELS[lv]?lv:'easy');store();return nextUp();},among,jam,get inJam(){return on()&&!!match.jam;},get ending(){return on()&&!!match.jam&&match.last;},tick,finish,again,here,find,get on(){return on();},get kind(){return match?KINDS[match.event.kind]:'';},get level(){return level;},get alone(){return on()&&match.alone;}};
}
