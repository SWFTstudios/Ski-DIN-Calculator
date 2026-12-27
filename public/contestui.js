/* Contests on screen: picking one, the countdown, one quiet line while you ride, and the results. contest.js runs the event, world.js draws it.
   app: {world(), esc, runs(), run(id), ride(), shut(), sheet(html), no(), speedy(), group: {on, drop(event, run), field(), result(...)}, take(), watch(id), leave()} */
import {COUNT,EVENTS,KINDS,LEVELS,clock,eventOf,eventsIn,field,keepBest,nth,pointsText,prize} from './contest.js';
const KEY='steez-contests', ABOUT={easy:'Relaxed riders who keep it simple.',medium:'Good park riders and quick skiers.',hard:'They go big and don’t brake. They also crash more.'}, ORDER=['easy','medium','hard'];
export {eventsIn};
// The events of one mountain, for its card or map.
export const eventsOn=(id,runs,mountainOf)=>eventsIn(runs).filter(e=>mountainOf(e.run)===id).map(({id,kind,title,run,trail,from,to})=>({id,kind,title,run,trail,from,to}));
export function makeContests(app){
  const $=id=>document.getElementById(id), esc=app.esc, W=()=>app.world();
  let kept={};try{kept=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
  const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(kept));}catch{}};
  let level=ORDER.includes(kept.level)?kept.level:'easy', match=null, tags=[], said='', saidTill=0, drawn=0, saved=null, note='', busy=false, shown='';
  const bests=()=>kept.best||(kept.best={}), list=()=>eventsIn(app.runs()), find=id=>eventOf(id,app.runs());
  const value=(m,v)=>(m.race?clock(v):pointsText(v));
  const on=()=>!!match&&W()?.contest()===match;
  const line=t=>{const el=$('contestLine');if(el.textContent!==t)el.textContent=t;}, count=t=>{const el=$('crewCount');if(el.hidden===!t&&el.textContent===t)return;el.textContent=t;el.hidden=!t;};

  function off(){if(!match)return;const alone=match.alone;match=null;tags.forEach(t=>t.remove());tags=[];line('');if(!alone)count('');document.body.classList.remove('contest');saved=null;}
  function begin(m){
    match=m;saved=null;said='';shown='';drawn=0;document.body.classList.add('contest');tags.forEach(t=>t.remove());
    tags=m.rivals.map(r=>{const el=document.createElement('span');el.hidden=true;el.className='rival';el.append(document.createElement('b'),document.createElement('i'));el.firstChild.textContent=r.name;$('crewTags').append(el);r.el=el;return el;});
  }
  // Up to the gate. Says why not when it can't.
  async function start(id,at=level){
    const e=find(id);if(!e)return 'That contest isn’t in the game any more.';const no=app.no();if(no)return no;if(busy)return '';busy=true;
    try{
      if(!await app.run(e.run))return 'Couldn’t load that mountain. Check your signal and try again.';
      await W().rivals(field(e.kind,W().people()));
      const m=W().contest({event:e,level:at});if(!m)return 'That contest can’t be ridden on this mountain.';
      begin(m);app.ride();return '';
    }finally{busy=false;}
  }
  // Among friends (online.js): the same event with nobody else in it. Whoever lines you up also opens the gate.
  function among(id,x){const e=find(id), m=e&&W().currentRun()===e.run&&W().contest({event:e,level:'',alone:true,x});if(!m)return false;begin(m);return true;}
  function heat(){if(!on())return;if(!W().heat())return;shown='';app.ride();}
  // Again: the next run if there is one, otherwise the whole contest from the start.
  function again(){
    if(!on())return false;if(match.alone){if(match.over)app.group.drop(match.event.id,match.event.run);else return false;return true;}
    if(match.over&&!match.last)heat();else start(match.event.id,match.level);return true;
  }

  function status(m){
    if(m.alone)return m.event.title;
    const s=m.standing();
    if(m.race)return m.t<1.5||!s.to?`${m.event.title} · ${LEVELS[m.level]}`:`${nth(s.place)} of ${s.of} · ${s.gap} m ${s.lead?'ahead of':'behind'} ${s.to}`;
    const now=m.me.over?0:m.me.judge?.score(m.event.par)||0, top=s.top;
    return [`Run ${m.run} of ${m.runs}`,now?pointsText(now)+' so far':'',top?top.you?`You lead with ${pointsText(top.best)}`:`${top.name} leads with ${pointsText(top.best)}`:''].filter(Boolean).join(' · ');
  }
  // Once a picture while you ride.
  function tick(p){
    if(!match)return;if(!on()){off();return;}
    const m=match, t=m.t, now=performance.now();
    if(!m.alone)count(t<0?String(Math.min(3,Math.ceil(-t/COUNT*3))):t<.7?'Go!':'');
    for(const n of m.news()){
      if(n.who.you){if(m.alone)app.group.result(m.event.id,m.race?n.time:n.score);continue;}
      if(!m.race&&!m.me.over){const s=m.table().findIndex(o=>o.name===n.who.name)+1;said=`${n.who.name} ${n.falls?'fell':'scores'}: ${pointsText(n.score)}, ${nth(s)}`;saidTill=now+3500;}
    }
    if(now-drawn>250){drawn=now;line(m.over?'':now<saidTill?said:status(m));if(m.over)settle();}
    const el=$('finish');if(m.over&&!el.hidden){const key=(m.settled?1:0)+'|'+m.run+'|'+m.rivals.filter(r=>r.over).length+(m.alone?JSON.stringify(app.group.field()):'');if(key!==shown)finish(el);}
  }
  function settle(){
    const m=match;if(saved||!m.settled||!m.last||m.alone&&!m.me.over)return;
    const t=m.table(), at=t.findIndex(o=>o.you), best=t[at].best, id=m.event.id;
    saved=keepBest(bests()[id],{race:m.race,best,place:m.alone?0:at+1,level:m.level});bests()[id]={best:saved.best,won:saved.won};store();
    saved.prize=m.alone||best===null?0:prize(m.level,at+1);if(saved.prize)app.pay?.(saved.prize,m.event.title);
  }

  /* ---------- results ---------- */
  function next(){const all=list().filter(e=>e.kind===match.event.kind), i=all.findIndex(e=>e.id===match.event.id);return all.length>1?all[(i+1)%all.length]:null;}
  function finish(el){
    if(!on()||!match.over)return false;const m=match;settle();
    shown=(m.settled?1:0)+'|'+m.run+'|'+m.rivals.filter(r=>r.over).length+(m.alone?JSON.stringify(app.group.field()):'');
    const had=el.contains(document.activeElement)&&document.activeElement.dataset.c, mine=m.me.runs.at(-1), lt=x=>`<li class="${x.you?'you':''}"${x.colour?` style="--c:${x.colour}"`:''}><span>${x.n}</span><b>${esc(x.name)}</b><small>${x.mid}</small><i>${x.end}</i></li>`;
    let rows, head, under='';
    if(m.alone){
      const all=[{name:'You',you:true,v:m.race?mine.time:mine.score},...app.group.field()].sort((a,b)=>(a.v==null)-(b.v==null)||(m.race?a.v-b.v:b.v-a.v)), done=all.every(o=>o.v!=null||o.away), at=all.findIndex(o=>o.you);
      rows=all.map((o,i)=>lt({...o,n:o.v==null?'':i+1,mid:o.v==null?o.away?'Paused':'Still riding':'',end:o.v==null?'':value(m,o.v)}));
      head=all.length<2?value(m,all[0].v):done?at?nth(at+1)+' place':'You win':'You’re down: '+value(m,all[at].v);
    }else{
      const t=m.table(), at=t.findIndex(o=>o.you), me=t[at], ahead=t[at-1], behind=t[1], ready=m.settled;
      rows=t.map((o,i)=>lt({you:o.you,name:o.name,n:o.best===null&&(o.out||!m.race)?'':i+1,mid:o.out?'Still riding':m.race?o.runs[0]?.falls?'Fell':'':o.runs.length>1?o.runs.map(r=>pointsText(r.score)).join(' · '):'',end:o.best===null?o.out?'':m.race?'Did not finish':'–':value(m,o.best)}));
      head=!m.last?`Run ${m.run}: ${pointsText(mine.score)}`:!ready?'You’re down':at?nth(at+1)+' place':'You win';
      const gap=(a,b)=>m.race?Math.abs(a-b).toFixed(2)+' s':pointsText(Math.abs(a-b))+' points';
      if(!m.last)under=esc(mine.words);
      else if(ready){
        under=at?ahead.best!=null&&me.best!=null?`${gap(ahead.best,me.best)} behind ${esc(ahead.name)}.`:'':behind?.best!=null?`${gap(me.best,behind.best)} ahead of ${esc(behind.name)}.`:'';
        if(!m.race)under+=' '+esc(mine.words);if(saved?.better)under+=' That is your best yet.';if(saved?.prize)under+=` You win $${saved.prize}.`;
      }else under='The others are still on their way down.';
    }
    const up=!m.alone&&m.last&&m.settled&&m.table()[0].you&&ORDER[ORDER.indexOf(m.level)+1], other=m.last&&next(), take=app.take(), b=(c,text,main)=>`<button data-c="${c}" ${main?'id="again" class="main"':''}>${text}</button>`;
    el.innerHTML=`<p class="evName">${esc(m.event.title)}${m.alone?'':' · '+LEVELS[m.level]}</p><h2>${head}</h2>${under.trim()?`<p>${under.trim()}</p>`:''}<ol class="podium">${rows.join('')}</ol>
      <div class="row">${m.alone?b('again','Line up again',1):!m.last?b('heat',`Drop in for run ${m.run+1}`,1):up?b('up',`Try ${LEVELS[up]}`,1)+b('again','Rematch'):b('again','Rematch',1)}${other&&!m.alone?b('next','Next: '+esc(other.title)):''}</div>
      <div class="row quiet">${take?b('watch','Watch and edit'):''}${m.last?b('list','All contests'):''}${m.last&&(m.settled||m.alone)&&W().hang?.there?b('base','Hang out'):''}${b('leave','Ride on')}</div>`;
    el.onclick=e=>{const c=e.target.closest('[data-c]')?.dataset.c;if(!c)return;e.stopPropagation();
      const go=(id,lv)=>start(id,lv).then(t=>{if(t){const p=document.createElement('p');p.className='msg';p.role='alert';p.textContent=t;el.append(p);}});
      ({again,heat,up:()=>{level=kept.level=up;store();go(m.event.id,up);},next:()=>go(other.id,m.level),watch:()=>app.watch(take),list:()=>app.menu(),base:()=>{W().contest(null);off();app.base();},leave:()=>{W().resetRun();}})[c]();};
    if(had)el.querySelector(`[data-c="${had}"]`)?.focus();
    return true;
  }

  /* ---------- picking one, in the pause menu ---------- */
  const ICONS={slopestyle:'<path d="M2 9h13l5-5M24 9c5 1 9 6 14 13"/>',pipe:'<path d="M4 4c0 11 6 18 16 18S36 15 36 4M1 4h3M36 4h3"/>',race:'<path d="M8 3v19M8 4h22l-5 5 5 5H8"/>'};
  const record=e=>{const k=bests()[e.id];if(!k||k.best==null)return '';const won=ORDER.filter(l=>k.won?.[l]===1).at(-1), top=won?'':ORDER.filter(l=>k.won?.[l]).at(-1);return `Best ${e.kind==='race'?clock(k.best):pointsText(k.best)}${won?` · Won on ${LEVELS[won]}`:top?` · ${nth(k.won[top])} on ${LEVELS[top]}`:''}`;};
  const menu={
    title:'Contests',show:()=>!app.hide(),note:()=>on()?match.event.title:'',
    html(){
      const group=app.group.on, all=list();
      return `${on()?`<div class="two"><button data-ev="restart">${match.alone?'Line up again':'Start over'}</button><button data-ev="leave">Leave the contest</button></div>`:''}
        ${group?'<p>Everyone in your group lines up and rides the same event, one run each. No computer riders.</p>':`<p>Five computer riders, who ride the same course on the same snow as you. Two runs in slopestyle and halfpipe, your best one counts.</p>
        <fieldset class="choice"><legend>How good they are</legend><div>${ORDER.map(l=>`<button data-lv="${l}" aria-pressed="${l===level}">${LEVELS[l]}</button>`).join('')}</div></fieldset><small>${ABOUT[level]}</small>`}
        <p class="msg" id="contestMsg" role="alert">${esc(note)}</p>
        ${Object.entries(KINDS).map(([k,name])=>`<h3>${k==='race'?'Races':name}</h3><div class="events">${all.filter(e=>e.kind===k).map(e=>`<button data-event="${e.id}"><svg viewBox="0 0 40 26" aria-hidden="true">${ICONS[k]}</svg><span><b>${esc(e.title)}</b><small>${esc(e.about)}</small>${record(e)?`<small class="rec">${record(e)}</small>`:''}</span></button>`).join('')}</div>`).join('')}`;
    },
    wire(el,redraw){
      note='';
      el.onclick=async e=>{
        const b=e.target.closest('button');if(!b)return;const d=b.dataset;
        if(d.lv){level=kept.level=d.lv;store();redraw();el.querySelector(`[data-lv="${level}"]`)?.focus({preventScroll:true});}
        else if(d.ev==='restart')again();else if(d.ev==='leave'){W().resetRun();app.ride();}
        else if(d.event){
          if(app.group.on){const e=find(d.event);app.group.drop(e.id,e.run);return;}
          el.setAttribute('aria-busy','true');b.querySelector('small').textContent='Riding up to the start…';const why=await start(d.event);el.removeAttribute('aria-busy');
          if(why&&el.isConnected){note=why;redraw();}
        }
      };
    }
  };
  // The event on the run you just finished, to try next.
  const here=run=>list().find(e=>e.run===run)||null;
  return {menu,start,among,tick,finish,again,here,find,get on(){return on();},get kind(){return match?KINDS[match.event.kind]:'';},get level(){return level;},get alone(){return on()&&match.alone;}};
}
