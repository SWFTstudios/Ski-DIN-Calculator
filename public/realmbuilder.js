/* Build your own world: the buttons round the model of your mountain, your list of worlds, and links to them. realmview.js draws the model and follows
   your fingers, realm.js has the pieces and the rules, realmfit.js rides it. Worlds are kept on this device. A link holds the whole world, so sending
   one stores nothing anywhere. */
import {PIECES,GROUPS,THEMES,STEEP,WILD,SOME,FACES,LEVELS,NAMES,INKS,STARTERS,MOST,DROPS,HALF,WIDE,OUT,pieceOf,item,rideable,routeAt,routeX,wayAt,lastOf,longOf,clash,settle,nearest,moveWay,moveDrop,addDrop,cutDrop,addRoute,cutRoute,copyOf,encode,decode,nameRealms,bare,dream,toHash,fromHash,tidyName} from './realm.js';
import {COLOURS} from './trailmap.js';
import {STYLES,QUESTIONS,SAID,styleOf,allowed,looks,daysOf,budget,afford,check,cures,plan,suggest} from './realmcrew.js';
import {makeAsk} from './ask.js';
import {makeLesson} from './lesson.js';
import * as FIRST from './firstworld.js';
const KEPT='steez-worlds', FULL=60, clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const ICON={a:'M2 21h6q7 0 10-12h7q6 12 21 12',b:'M2 22h6q6 0 9-10h4M34 3a7 7 0 1 0 .1 0',c:'M2 22h6q6 0 9-10h4M33 3h9v14h-9zM36 3l-2 7 6-2-3 9',d:'M2 9 46 17M9 11v11M39 16v6',e:'M2 12q8-9 15 0t15 0 14 0M9 14v8M39 14v8',f:'M2 20Q24-6 46 20M14 10v12M34 10v12',g:'M3 11h42v6H3zM10 17v5M38 17v5',h:'M4 8h38a5 5 0 0 1 0 10H4a5 5 0 0 1 0-10M12 18v5M36 18v5',i:'M3 13h42M10 7v12M17 6v14M24 5v16M31 6v14M38 7v12',j:'M3 17q10-16 21-6t21-6M3 22q10-16 21-6t21-6',k:'M4 22V12a8 8 0 0 1 16 0h26',l:'M4 13q10-8 26-7 10 2 16 7-6 5-16 7-16 1-26-7M4 7v12',
  m:'M8 6l8 7-8 7M20 6l8 7-8 7M32 6l8 7-8 7',n:'M14 22h20M24 18V3M18 9l6-6 6 6',o:'M24 4a9 9 0 1 0 .1 0M24 9a4 4 0 1 0 .1 0',p:'M4 20q0-13 8-13t8 13q0-13 8-13t8 13q0-13 8-13',q:'M8 20 34 6l4 7-26 13M12 18a5 5 0 1 0 .1 0',r:'M16 23q-5-5 0-10t0-10M24 23q-5-5 0-10t0-10M32 23q-5-5 0-10t0-10',s:'M12 6a7 7 0 1 0 .1 0M36 6a7 7 0 1 0 .1 0M12 12h.1M36 12h.1',t:'M8 4h8v18H8zM22 4h8v18h-8zM36 4h8v18h-8z',
  A:'M4 22 20 4l7 9 5-5 12 14',B:'M2 20q6-12 12-6t10-6 10 4 12 8',C:'M2 5h12l6 16h8l6-16h12',D:'M2 7q6 0 9 7 13 14 26 0 3-7 9-7',E:'M17 23 21 3l7 3 4 17',F:'M8 23V14a16 12 0 0 1 32 0v9',G:'M6 23q0-17 7-17M17 23q0-19 7-19t7 19M42 23q0-17-7-17',H:'M12 12a12 10 0 0 1 24 0v5h-5v5H17v-5h-5zM19 12h.1M29 12h.1',I:'M20 23 16 9l6-7 6 7-3 14M31 23l-2-9 5-5 5 6-3 8',J:'M24 2a11 11 0 1 0 .1 0M24 9a4 4 0 1 0 .1 0',K:'M8 3h12l-5 20zM28 3h12l-5 20z',L:'M24 2a7 7 0 1 0 .1 0M24 16v8',N:'M4 22a13 13 0 0 1 26 0zM32 22a7 7 0 0 1 13 0z'};
const DROP='M2 6h14l12 14h18', WAY='M8 3q0 8 14 9t16 11';
const svg=d=>`<svg viewBox="0 0 48 26" aria-hidden="true"><path d="${d}"/></svg>`;
const TABS=[...GROUPS.filter(g=>g!=='Land'),'Land','Routes','Look'], pick1=(list,not)=>{let i;do i=Math.floor(Math.random()*list);while(i===not);return i;};
/* A small picture of a world for the lists: its sky, its slope and its ways down, seen the way the model is. */
export function thumb(w){
  const T=THEMES[w.theme], long=longOf(w), at=(s,x)=>{const k=.45+.55*s/long;return [(60+x/1000*56*k).toFixed(1),(14+58*(s/long)**1.12).toFixed(1)];};
  const line=i=>{const p=[];for(let s=130;s<=lastOf(w);s+=110)p.push(at(s,routeX(w,i,s)).join());p.push(at(long-60,0).join());return p.join(' ');};
  return `<svg viewBox="0 0 120 72" aria-hidden="true"><path fill="${T.sky}" d="M0 0h120v72H0z"/><path fill="${T.rock}" d="M0 46 14 28l9 7 15-19 9 5 13-15 14 13 8-4 15 20 9-6 14 17v26H0z"/><path fill="${T.ground}" d="M0 72V60l24-22 14-20 12 3 10-13 13 11 8 1 15 20 24 22v10z"/>${w.drops.map(d=>{const [a,y]=at(d.s,-760), [b]=at(d.s,760);return `<path d="M${a} ${y}H${b}" stroke="${T.rock}" stroke-width=".9" opacity=".55"/>`;}).join('')}<g fill="none" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${w.routes.map((r,i)=>`<polyline points="${line(i)}" stroke="#fff" stroke-width="4.2"/><polyline points="${line(i)}" stroke="${COLOURS[LEVELS[r.level][0]]}"/>`).join('')}</g></svg>`;
}
// The picture on a card of the mountain menu: a world somebody built, or one of ours on the cards that lead to the builder and the gallery.
export const art=c=>{const w=c.id==='worlds'?dream(3,0):c.id==='gallery'?dream(7,3):c.run?.startsWith('own2')&&decode(c.run);return w?thumb(w).replace('<svg ','<svg class="art" preserveAspectRatio="xMidYMin slice" '):'';};
export const count=w=>{const n=w.items.length;return `${w.routes.length===1?'1 route':w.routes.length+' routes'}, ${n===1?'1 piece':n+' pieces'}`;};
/* app: {world(), esc, el, ride(), here(run), speed(m/s), sheet(html), shut(), run(r), hush(), no()}, as for the park builder */
export function makeRealmBuilder(app){
  const {esc,el}=app, W=()=>app.world();
  let list=[], now=null, world=null, picked=null, tab=TABS[0], past=[], step=0, note='', open=false, sure='', told='', view=null, ui=null, tests={}, tester=null, moving=null, crew=false, found=[], walked='', lesson=null, ask=null, asked=null, said=Math.floor(Math.random()*SAID.length), learnt=false, wait=0, cure=null;
  try{list=(JSON.parse(localStorage.getItem(KEPT))||[]).filter(p=>p&&decode(p.run)).map(p=>({id:String(p.id),name:tidyName(p.name)||'My world',run:p.run,at:+p.at||0,...p.from?{from:true}:{},...p.first?{first:true}:{},...p.done?{done:true}:{},...Object.hasOwn(STYLES,p.style)?{style:p.style}:{},...typeof p.open==='string'?{open:p.open}:{},...p.plan&&typeof p.plan==='object'?{plan:p.plan}:{}}));}catch{}
  let rode=false;try{learnt=!!localStorage.getItem(KEPT+'-first');rode=!!localStorage.getItem(KEPT+'-rode');}catch{}
  nameRealms(list);
  const store=()=>{list.sort((a,b)=>b.at-a.at);nameRealms(list);try{localStorage.setItem(KEPT,JSON.stringify(list));return true;}catch{note='This device is out of room, so the world isn’t saved.';return false;}};
  const freeName=(base='My world')=>{let n=base, i=2;while(list.some(p=>p.name===n))n=base.slice(0,20)+' '+i++;return n;};
  const keep=o=>{const p={id:Math.random().toString(36).slice(2,10),at:Date.now(),...o};list.unshift(p);store();return p;};

  /* ---------- building ---------- */
  async function start(p){
    if(!W()||open||app.no())return false;
    now=p;world=decode(p.run);picked=null;past=[p.run];step=0;note='';tests={};crew=false;found=[];walked='';tab=TABS[0];open=true;app.hush();document.body.classList.add('building');el.hidden=false;W().run(false);
    el.innerHTML='<canvas></canvas><div class="rlUi"><p id="bdNote" role="status">Raising the mountain…</p></div>';ui=el.lastChild;
    try{const m=await import('./realmview.js');if(!open||now!==p)return true;draw();view=m.makeRealmView(el.firstChild,{tap,hold,drop});room();view.set(world);pins();
      if(p.first&&!p.done)lesson=makeLesson({steps:FIRST.STEPS,root:el,host:{get world(){return world;},get picked(){return picked;},get tab(){return tab;},look:(s,x)=>view.look(s,x,1500)},ended(){lesson=null;now.done=true;learnt=true;try{localStorage.setItem(KEPT+'-first','1');}catch{}store();if(open)draw();}});}
    catch(e){console.warn(e);stop();app.sheet('<div class="rideSettings"><div class="brand"><h2>The builder didn’t open</h2><button data-shut>Done</button></div><p>It needs a signal the first time, and a device that can draw in 3D. Your world is saved.</p></div>');return false;}
    test();ui.querySelector('[data-b=ride]')?.focus({preventScroll:true});return true;
  }
  function stop(){
    if(!open)return;open=false;lesson?.stop();lesson=null;crew=false;cure=null;view?.close();view=null;tester?.terminate();tester=null;clearTimeout(testing);el.hidden=true;el.innerHTML='';ui=null;document.body.classList.remove('building');moving=null;
  }
  // The test rider sits in a worker, so building never waits for it. Where there is none, the pins just say nothing.
  let testing=0;
  function test(){
    clearTimeout(testing);testing=setTimeout(()=>{if(!open)return;const run=past[step];
      try{tester??=Object.assign(new Worker(new URL('./realmfit.js',import.meta.url),{type:'module'}),{onmessage({data:d}){if(d.cured!==undefined)return cure?.(d);if(!open||d.run!==past[step]||moving)return;if(d.out){tests=d.done?d.out:{...tests,...d.out};pins();if(!note||d.done)says();if(d.done)walk();}},onerror(e){e.preventDefault?.();tester.dead=true;}});if(!tester.dead)tester.postMessage(run);}catch{}
    },350);
  }
  const spot=o=>[o.id,o.s,o.x,o.size].join(), told_=o=>tests[spot(o)], bad=o=>['miss','hard'].includes(told_(o)?.says);
  // Every change goes through here: the mountain is made again, the world is saved and the step can be undone.
  function change(next,said='',undoing){
    world=next;const run=encode(world);if(!undoing&&run!==past[step]){past=[...past.slice(0,step+1),run].slice(-80);step=past.length-1;}
    Object.assign(now,{run,at:Date.now()});note='';store();note=note||said;refind();view?.set(world,false,picked?.kind==='route'?picked.r:-1);draw();pins();test();
  }
  // After a change the picked piece is another object at the same place.
  function refind(){if(picked?.kind==='item')picked.o=world.items.find(o=>o.id===picked.o.id&&o.s===picked.o.s&&o.x===picked.o.x);if(picked?.kind==='item'&&!picked.o||picked?.kind==='drop'&&!world.drops[picked.k]||picked?.r>=world.routes.length||picked?.kind==='way'&&picked.k>=world.drops.length-1)picked=null;}
  function undo(by){const to=step+by;if(!past[to])return;step=to;picked=null;change(decode(past[step]),by<0?'Undone':'Put back',true);}
  const lostWords=n=>n?`${n===1?'One piece':n+' pieces'} no longer fit and went. Undo brings them back.`:'';

  /* ---------- pins ---------- */
  function pins(){
    if(!view||!world)return;const out=[], w=world, inks=o=>pieceOf(o).paint===undefined||pieceOf(o).land?'#fff':INKS[o.paint][1];
    if(tab==='Routes'){w.routes.forEach((r,i)=>w.drops.slice(0,-1).forEach((d,k)=>out.push({key:'w'+i+k,kind:'way',r:i,k,s:d.s,x:r.x[k],ink:COLOURS[LEVELS[r.level][0]],moves:true,on:picked?.r===i&&(picked.kind==='route'||picked.k===k)})));}
    else if(tab!=='Look'){
      const land=tab==='Land';for(const o of w.items)if(!!pieceOf(o).land===land)out.push({key:spot(o),kind:'item',o,s:o.s,x:o.x,ink:inks(o),icon:ICON[o.id],warn:bad(o),moves:true,on:picked?.o===o});
      if(land)w.drops.forEach((d,k)=>out.push({key:'d'+k,kind:'drop',k,s:d.s,x:Math.min(...w.routes.map((_,i)=>routeX(w,i,d.s)))-120,text:'Drop '+(k+1),moves:true,on:picked?.kind==='drop'&&picked.k===k}));
    }
    lastPins=out;view.pins(out);
  }
  function tap(p){
    crew=false;if(!p)picked=null;else if(p.kind==='item')picked={kind:'item',o:p.o};else if(p.kind==='drop')picked={kind:'drop',k:p.k};else picked={kind:'way',r:p.r,k:p.k};
    note='';view.set(world,false,picked?.r??-1);draw();pins();
  }
  // A finger is moving something. The world changes with it, but only letting go counts as a step.
  function hold(p,s,x){
    moving??=world;const from=moving;
    if(p.kind==='item'){
      const o={...p.o,s:clamp(s,100,longOf(world)),x:clamp(x,-OUT,OUT)}, q=settle(world,snap(o)), why=clash(world,q,p.o);p.to=q;p.s=q.s;p.x=q.x;p.warn=!!why;
      say(why?{edge:'Too close to the edge',route:'That would block a route',taken:'Something is in the way'}[why]:`${Math.round(q.s)} m down`,!!why);
      if(pieceOf(q).land&&!why){world={...from,items:from.items.map(i=>i===p.o?q:i)};view.set(world,true);world=from;}
    }else if(p.kind==='drop'){const r=moveDrop(from,p.k,s);p.lost=r.lost;p.next=r.world;p.s=r.world.drops[p.k].s;say(`${p.s} m down`);view.set(r.world,true);}
    else{const r=moveWay(from,p.r,p.k,x);p.lost=r.lost;p.next=r.world;p.x=r.world.routes[p.r].x[p.k];say(`${Math.abs(p.x)} m ${p.x<0?'left':'right'} of the middle`);view.set(r.world,true,p.r);}
    view.pins(list_(p));
  }
  const list_=p=>{lastPins=lastPins.map(q=>q.key===p.key?p:q);return lastPins;};let lastPins=[];
  function drop(p){
    if(!moving)return;moving=null;
    if(p.kind==='item'){
      const to=p.to;if(!to)return pins();const o=clash(world,to,p.o)?nearest(world,to,p.o):to;if(!o){note='There is no room there.';view.set(world);draw();return pins();}
      const next=copyOf(world), i=world.items.indexOf(p.o);next.items[i]={...o};picked={kind:'item',o:next.items[i]};change(next,o===to?'':'Moved to the nearest free spot');
    }else if(p.next)change(p.next,lostWords(p.lost));else pins();
  }
  // Something you ride belongs on a route, so it slides onto the nearest one when it is close.
  function snap(o){const p=pieceOf(o);if(p.land||p.off)return o;const {r,off}=routeAt(world,o.s,o.x);return Math.abs(off)<12?{...o,x:Math.round(r<0?0:routeX(world,r,o.s))}:o;}
  const say=(t,isBad)=>{const n=ui.querySelector('#bdNote');if(n&&n.textContent!==t){n.textContent=t;n.classList.toggle('bad',!!isBad);}};

  /* ---------- what the buttons do ---------- */
  const full=()=>{if(world.items.length<MOST)return false;note=`A world holds ${MOST} pieces. Remove one first.`;draw();return true;};
  function add(id){
    if(full())return;const at=view.at, p=pieceOf({id}), no=can(item(id,0,0));if(no){note=no;return draw();}const s=clamp(at.s,p.land?100:210,lastOf(world)+(p.land?300:300)), {r}=routeAt(world,s,at.x), mid=r<0?0:routeX(world,r,s), x=p.land?at.x:p.off?mid+(at.x<mid?-1:1)*(HALF+30):mid;
    // A jump goes to the drop nearest to where you look: that is where it lands well.
    const l=p.lip&&world.drops.reduce((a,d)=>Math.abs(d.s-s)<Math.abs(a-s)?d.s:a,1e9), S=l&&Math.abs(l-s)<420?l:s, X=S!==s&&r>=0?routeX(world,r,S):x;
    const o=nearest(world,item(id,S,X));if(!o){note='There is no room left for that one near here.';return draw();}
    const next=copyOf(world);next.items.push(o);picked={kind:'item',o};change(next);view.look(o.s,o.x,Math.min(view.at.far,p.land?4200:1500));
  }
  const edit=(o,said)=>{const next=copyOf(world), i=world.items.indexOf(picked.o);next.items[i]=o;picked={kind:'item',o};change(next,said);};
  function resize(by){
    if(picked.kind==='drop'){const f=world.drops[picked.k].face+by;if(!FACES[f])return;const next=copyOf(world);next.drops[picked.k].face=f;return change(next);}
    const size=picked.o.size+by;if(!pieceOf(picked.o).sizes[size])return;const no=can({...picked.o,size},picked.o);if(no&&by>0){note=no;return draw();}const o=nearest(world,{...picked.o,size},picked.o);if(!o){note='There is no room for a bigger one here.';return draw();}
    edit({...o},o.s!==picked.o.s||o.x!==picked.o.x?'Moved a little to make it fit':'');
  }
  function copy(){
    if(full())return;const no=can(picked.o);if(no){note=no;return draw();}const {r,off}=routeAt(world,picked.o.s,picked.o.x), p=pieceOf(picked.o), s=picked.o.s+(p.land?120:p.box?p.box(picked.o.size).slice(0,2).reduce((a,b)=>a+b)+6:40), o=nearest(world,{...picked.o,s,x:r>=0&&Math.abs(off)<60?routeX(world,r,s)+off:picked.o.x});
    if(!o){note='There is no room for another.';return draw();}const next=copyOf(world);next.items.push(o);picked={kind:'item',o};change(next);view.look(o.s,o.x);
  }
  function remove(){
    if(picked.kind==='item'){const next={...copyOf(world),items:world.items.filter(o=>o!==picked.o).map(o=>({...o}))};picked=null;return change(next,'Removed. Undo brings it back.');}
    if(picked.kind==='drop'){const r=cutDrop(world,picked.k);if(!r){note=`A world needs at least ${DROPS[0]} drops.`;return draw();}picked=null;return change(r.world,lostWords(r.lost)||'Removed. Undo brings it back.');}
    const r=cutRoute(world,picked.r);if(!r){note='A world needs at least one route.';return draw();}picked=null;change(r.world,r.gone?`The route went with its ${r.gone===1?'one piece':r.gone+' pieces'}. Undo brings them back.`:'Removed. Undo brings it back.');
  }
  function nudge(ds,dx){
    if(!picked||picked.kind==='route')return view.go(ds*.02,dx*.02);
    if(picked.kind==='drop'){const r=moveDrop(world,picked.k,world.drops[picked.k].s+ds*10);return change(r.world,lostWords(r.lost));}
    if(picked.kind==='way'){const r=moveWay(world,picked.r,picked.k,world.routes[picked.r].x[picked.k]+dx*5);return change(r.world,lostWords(r.lost));}
    const o={...picked.o,s:picked.o.s+ds*2,x:picked.o.x+dx}, why=clash(world,o,picked.o);if(why){note=why==='edge'?'Too close to the edge':why==='route'?'That would block a route':'Something is in the way';return draw();}edit(o);
  }
  const setAll=(k,v)=>{const next=copyOf(world);next[k]=v;change(next);};
  const setWay=(k,v,said)=>{const next=copyOf(world);next.routes[picked.r][k]=v;change(next,said);};

  /* ---------- the screen ---------- */
  const SAYS={good:t=>t.air>.4?`The test rider lands it, ${t.air.toFixed(1)} s in the air.`:'The test rider gets through it.',miss:()=>'The test rider missed it. Put it in the middle of a route, or just after a drop.',hard:()=>'The test rider fell here. Try a smaller size, or leave more room around it.',rough:()=>'Off the routes, so riders have to find their own way to it.'};
  const about=o=>{const p=pieceOf(o), t=told_(o);if(p.land)return p.land.h[0]>0?'Pushes the mountain up. Routes cut through it.':'Digs into the mountain. Routes stay level across it.';if(!rideable(o))return p.off?'It stands clear of the routes.':'You can ride through it.';return (t?`You get here at ${app.speed(t.speed)}. ${SAYS[t.says](t)}`:'The test rider is on the way…')+(STYLES[style()].days?` Takes ${daysOf(o)} crew days.`:'');};
  const button=(b,text,more='')=>`<button data-b="${b}" ${more}>${text}</button>`, chip=(b,v,on,text)=>button(b,text,`data-v="${v}" aria-pressed="${on}"`);
  const pickRow=(label,b,names,at)=>`<div class="rlRow"><span>${label}</span><div>${names.map((n,i)=>chip(b,i,i===at,n)).join('')}</div></div>`;
  const card=(b,v,icon,text,more='')=>button(b,svg(icon)+`<span>${esc(text)}</span>`,`data-v="${v}" ${more}`);
  const style=()=>styleOf(now.style), can=(o,was)=>afford(world,style(),o,was);
  // The crew has been round once the test rider is done. Only their button changes then, so nothing moves under your finger.
  const badge=()=>'Crew'+(STYLES[style()].rules&&walked===now.run&&found.length?`<i>${found.length}</i>`:'');
  function walk(){found=STYLES[style()].rules?check(world,tests,style()):[];walked=now.run;if(crew)draw();else{const b=ui?.querySelector('[data-b=crew]');if(b)b.innerHTML=badge();}}
  function days(){if(!STYLES[style()].days)return '';const b=budget(world,style());return `<div class="bdLeft"><span class="${b.left<0?'over':''}">Crew <b>${Math.max(0,b.left)}</b> of ${b.most} days left<i style="--p:${clamp(b.left/b.most,0,1)}"></i></span></div>`;}
  function crewPage(){
    const S=STYLES[style()], must=found.filter(b=>b.must).length, busy=S.rules&&walked!==now.run, isOpen=now.open===now.run, [who,what]=SAID[said%SAID.length], built=world.items.some(rideable);
    return `<div class="bdCrew"><div class="bdGroups" role="group" aria-label="How strict the crew is">${Object.entries(STYLES).map(([k,t])=>chip('style',k,k===style(),t.name)).join('')}</div><p>${esc(S.note)}</p>${days()}
      ${S.rules?`<h4>${busy?'The crew is riding it…':!built?'Nothing built yet':isOpen?'The mountain is open':must?`Not safe to open yet: ${must} to fix`:found.length?'Safe to open, with a few tips':'Ready to open'}</h4>
      ${busy?'':`<ul>${found.map((b,i)=>`<li class="${b.must?'must':''}"><button data-b="see" data-v="${i}"><b>${esc(b.say)}</b><span>${esc(b.why)}</span></button>${b.fix?button('mend','Fix it',`data-v="${i}" aria-label="Fix it: ${esc(b.say)}"`):''}</li>`).join('')}</ul>`}`:''}
      <div class="bdDo">${style()==='real'&&!busy&&!must&&built&&!isOpen?button('open','Open the mountain','class="main"'):''}${button('suggest','What would you add?')}${now.plan?button('again','Try another layout'):''}${button('back','Done')}</div>
      <small><b>${esc(who)}:</b> ${esc(what)}</small></div>`;
  }
  function foot(){
    if(crew)return crewPage();
    if(picked?.kind==='item'){const o=picked.o, p=pieceOf(o);
      return `<div class="bdPicked"><div><b>${esc(p.name+(p.sizes.length>1?' · '+p.sizes[o.size]:''))}</b><span id="rlSays">${esc(about(o))}</span></div><div class="bdDo">${p.sizes.length>1?button('less','Smaller',o.size?'':'disabled')+button('more','Bigger',o.size<p.sizes.length-1?'':'disabled'):''}${p.paint===undefined||p.land||p.group==='Scenery'?'':button('paint',`<i style="--c:${INKS[o.paint][1]}"></i>Color`,`aria-label="Change the color, now ${INKS[o.paint][0]}"`)}${button('copy','Copy')}${button('from','Ride from here')}${button('remove','Remove')}${button('back','Done')}</div></div>`;}
    if(picked?.kind==='drop'){const d=world.drops[picked.k];return `<div class="bdPicked"><div><b>Drop ${picked.k+1} · ${FACES[d.face][0]}</b><span>${d.s} m down. Everyone takes off here and lands on the steep face below it.</span></div><div class="bdDo">${button('less','Smaller',d.face?'':'disabled')}${button('more','Bigger',FACES[d.face+1]?'':'disabled')}${button('from','Ride from here')}${button('remove','Remove',world.drops.length>DROPS[0]?'':'disabled')}${button('back','Done')}</div></div>`;}
    if(picked){const r=world.routes[picked.r];return `<div class="bdPicked"><div><b><i class="lv" style="--c:${COLOURS[LEVELS[r.level][0]]}"></i>${esc(NAMES[r.name])}</b><span>Drag its round pins to bend it. ${world.items.filter(o=>!pieceOf(o).land&&routeAt(world,o.s,o.x).r===picked.r&&Math.abs(routeAt(world,o.s,o.x).off)<60).length} pieces stand on it.</span></div><div class="bdDo">${button('level',LEVELS[r.level][1],`aria-label="How hard it is, now ${LEVELS[r.level][1]}. Change it"`)}${button('gully',r.gully?'Gully on':'Gully off',`aria-pressed="${!!r.gully}"`)}${button('rename','New name')}${button('from','Ride it')}${button('remove','Remove',world.routes.length>1?'':'disabled')}${button('back','Done')}</div></div>`;}
    const tabs=`${days()}<div class="bdGroups" role="group" aria-label="What to build">${TABS.filter(t=>!GROUPS.includes(t)||PIECES.some(p=>p.group===t&&allowed(style(),p.id))).map(t=>chip('tab',t,t===tab,t)).join('')}</div>`;
    if(tab==='Look')return tabs+`<div class="rlLook"><div class="rlThemes">${THEMES.map((t,i)=>!looks(style()).includes(i)&&i!==world.theme?'':button('theme',`<i style="--a:${t.sky};--b:${t.ground};--c:${t.rock}"></i><span>${t.name}</span>`,`data-v="${i}" aria-pressed="${i===world.theme}" title="${esc(t.note)}"`)).join('')}</div>${pickRow('Slope','steep',STEEP,world.steep)}${pickRow('Ground','wild',WILD,world.wild)}${THEMES[world.theme].woods?pickRow('Trees','woods',SOME,world.woods):''}${pickRow('Towers','sights',SOME,world.sights)}<div class="bdDo">${button('seed','New ground')}${button('dream','Surprise me')}</div></div>`;
    if(tab==='Routes')return tabs+`<div class="bdCards rlWays">${world.routes.map((r,i)=>button('route',`<i class="lv" style="--c:${COLOURS[LEVELS[r.level][0]]}"></i><span>${esc(NAMES[r.name])}</span><small>${LEVELS[r.level][1]}</small>`,`data-v="${i}"`)).join('')}${world.routes.length<4?card('newRoute','',WAY,'Add a route'):''}</div>`;
    return tabs+`<div class="bdCards">${tab==='Land'&&world.drops.length<DROPS[1]?card('newDrop','',DROP,'Add a drop'):''}${PIECES.filter(p=>p.group===tab&&allowed(style(),p.id)).map(p=>card('add',p.id,ICON[p.id],p.name)).join('')}</div>`;
  }
  function hint(){
    if(picked)return picked.kind==='item'?'Drag its pin to move it.':picked.kind==='drop'?'Drag it up or down the mountain.':'Drag a round pin sideways.';
    const n=world.items.filter(bad).length;if(n&&!['Look','Routes','Land'].includes(tab))return `${n===1?'One piece doesn’t':n+' pieces don’t'} ride well yet. Tap ${n===1?'the orange pin':'an orange pin'}.`;
    return {Look:'Pick a look and shape the whole mountain.',Routes:'Drag a round pin to bend a route.',Land:'Drag a drop, or push the land up and down.'}[tab]||(world.items.some(o=>!pieceOf(o).land)?'Tap a pin to change it. Drag the mountain to look around.':'Pick a piece below to put it on the mountain.');
  }
  function says(){const n=ui?.querySelector('#bdNote'), a=ui?.querySelector('#rlSays');if(n&&!note)n.textContent=hint();if(a&&picked?.kind==='item')a.textContent=about(picked.o);room();}
  function room(){const f=ui?.querySelector('footer');if(!f)return;const b=f.getBoundingClientRect(), side=b.height>innerHeight*.9;el.style.setProperty('--foot',(innerHeight-b.top)+'px');view?.room(side?0:innerHeight-b.top,side?b.width:0);}
  function draw(){
    if(!open||!ui)return;const had=document.activeElement?.closest?.('#realm [data-b]'), key=had&&[had.dataset.b,had.dataset.v], keepAt=['.bdCards','.bdGroups','.rlLook'].map(q=>[q,ui.querySelector(q)?.scrollLeft||0,ui.querySelector(q)?.scrollTop||0]);
    ui.innerHTML=`<div class="bdTop">${button('done','Close','aria-label="Close the builder"')}<label><span class="sr">Name of this world</span><input id="bdName" maxlength="24" autocomplete="off" value="${esc(now.name)}"></label>${button('undo','↶',`aria-label="Undo" ${step?'':'disabled'}`)}${button('redo','↷',`aria-label="Redo" ${past[step+1]?'':'disabled'}`)}${button('ride','Ride','class="main"')}</div>
      <div class="bdView">${button('whole','All','aria-label="See the whole mountain"')}${button('turn','View','aria-label="Change the view"')}${button('in','+','aria-label="Closer"')}${button('out','−','aria-label="Further away"')}${button('crew',badge(),`aria-label="Ask the crew" aria-pressed="${crew}"`)}</div>
      <p id="bdNote" role="status">${esc(note||hint())}</p><footer>${foot()}</footer>`;
    for(const [q,l,t] of keepAt){const n=ui.querySelector(q);if(n){n.scrollLeft=l;n.scrollTop=t;}}
    room();if(lesson){lesson.update();ui.querySelector('footer .glow')?.scrollIntoView({inline:'center',block:'nearest'});}if(key)[...ui.querySelectorAll('[data-b]')].find(b=>b.dataset.b===key[0]&&b.dataset.v===key[1]&&!b.disabled)?.focus({preventScroll:true});
  }
  async function go(at){
    const run=past[step], name=now.name;stop();if(!await app.run(run)){W()?.run(true);app.sheet(`<div class="rideSettings"><div class="brand"><h2>${esc(name)} didn’t open</h2><button data-shut>Done</button></div><p>Your world is saved. Try again.</p></div>`);return;}
    app.here(run);if(at)W().dropNear(at);else W().resetRun();W().run(true);app.ride();
  }
  function from(){
    const w=world, lead=(s,r,v)=>({s,x:r<0?0:routeX(w,r,s),base:r<0||s<150?0:Math.atan((routeX(w,r,s+12)-routeX(w,r,s-12))/24),v,name:now.name});
    if(picked.kind==='item'){const o=picked.o, p=pieceOf(o), way=wayAt(w,o), back=(p.box?p.box(o.size)[0]:30)+(p.group==='Rails'?26:18), t=told_(o);return go(p.land?lead(Math.max(150,o.s-60),routeAt(w,o.s,o.x).r,0):{s:Math.max(130,o.s-back*Math.cos(way)),x:o.x-back*Math.sin(way),base:way,v:t?.speed||14,name:now.name});}
    if(picked.kind==='drop')return go(lead(w.drops[picked.k].s-90,0,18));return go(lead(150,picked.r,0));
  }
  /* The first change that puts right what the crew found, or null. The test rider tries each one that moves a piece. */
  function better(f){
    const all=cures(world,f,style()), before=new Set(world.items.map(spot));if(f.kind==='toy'||f.kind==='empty'||f.kind==='mixed')return Promise.resolve(all[0]||null);
    // A moved piece has the speed it had, near enough, to see if there is room round it.
    const was=tests[spot(f.o)], same=found.filter(b=>b.kind===f.kind).length, good=f.kind!=='close'?all:all.filter(w=>{const o=w.items.find(q=>!before.has(spot(q)));return check(w,{...tests,[spot(o)]:was},style()).filter(b=>b.kind==='close').length<same;});
    if(!good.length||!tester||tester.dead)return Promise.resolve(null);
    clearTimeout(wait);return new Promise(done=>{const id=Math.random();cure=d=>{if(d.id!==id)return;cure=null;clearTimeout(wait);done(good[d.cured]||null);};wait=setTimeout(()=>{cure=null;done(null);},25e3);tester.postMessage({id,tries:good.map(w=>[encode(w),spot(w.items.find(q=>!before.has(spot(q))))])});});
  }
  const DO={
    done:()=>go(), ride:()=>go(now.first&&!now.done?{s:FIRST.FROM,x:routeX(world,FIRST.WAY,FIRST.FROM),base:0,v:12,name:now.name}:undefined), from, undo:()=>undo(-1), redo:()=>undo(1), turn:()=>view.turn(), in:()=>view.zoom(.66), out:()=>view.zoom(1.5), whole:()=>view.whole(),
    crew(){crew=!crew;picked=null;said++;note='';if(crew&&walked!==now.run&&tests)found=[];view.set(world);draw();pins();},
    style(b){now.style=b.dataset.v;store();found=STYLES[style()].rules&&walked===now.run?check(world,tests,style()):[];if(!GROUPS.includes(tab)||PIECES.some(p=>p.group===tab&&allowed(style(),p.id))){}else tab=TABS[0];draw();},
    see(b){const f=found[b.dataset.v];if(!f)return;if(!f.o){tab='Routes';tap({kind:'way',r:f.r,k:0});picked={kind:'route',r:f.r};draw();return pins();}const o=world.items.find(q=>spot(q)===spot(f.o));if(!o)return;tab=pieceOf(o).land?'Land':TABS[0];tap({kind:'item',o});view.look(o.s,o.x,1500);},
    async mend(b){const f=found[b.dataset.v];if(!f)return;b.textContent='Trying…';const run=now.run, next=await better(f);if(!open||now.run!==run)return;
      if(!next){note='Nothing close by puts it right. Take it out, or move what is above it.';return draw();}change(next,'Fixed. Undo puts it back');},
    suggest(b){const o=suggest(world,view.at.s,style());if(!o){note='The crew would leave it as it is.';return draw();}const next=copyOf(world);next.items.push(o);crew=false;tab=pieceOf(o).group;picked={kind:'item',o};change(next,'The crew added this. Undo takes it out');view.look(o.s,o.x,1500);},
    again(){picked=null;change(plan({...now.plan,style:style()},1+Math.floor(Math.random()*1e6)),'A new layout. Undo brings the old one back');view.whole();},
    open(){now.open=now.run;store();note='The mountain is open. Send the link from Build a world.';draw();},
    tab(b){tab=b.dataset.v;note='';picked=null;view.set(world);draw();ui.querySelector('.bdCards')?.scrollTo(0,0);pins();}, add:b=>add(b.dataset.v), less:()=>resize(-1), more:()=>resize(1), copy, remove, back:()=>tap(null),
    paint(){edit({...picked.o,paint:(picked.o.paint+1)%INKS.length});}, theme:b=>setAll('theme',+b.dataset.v), steep:b=>setAll('steep',+b.dataset.v), wild:b=>setAll('wild',+b.dataset.v), woods:b=>setAll('woods',+b.dataset.v), sights:b=>setAll('sights',+b.dataset.v),
    seed:()=>setAll('seed',pick1(62,world.seed)), dream(){picked=null;const n=1+Math.floor(Math.random()*1e6);change(style()==='real'?plan({style:'real'},n):dream(n,world.theme),'A whole new world. Undo brings yours back.');view.whole();},
    route(b){picked={kind:'route',r:+b.dataset.v};note='';view.set(world,false,picked.r);draw();pins();}, newRoute(){const r=addRoute(world);if(!r)return;picked={kind:'route',r:r.world.routes.length-1};change(r.world,lostWords(r.lost));view.whole();},
    newDrop(){const r=addDrop(world);if(!r){note='There is no room for another drop. Move two of them further apart.';return draw();}picked={kind:'drop',k:r.at};change(r.world,lostWords(r.lost));view.look(world.drops[r.at].s,0);},
    level:()=>setWay('level',(world.routes[picked.r].level+1)%4), gully:()=>setWay('gully',world.routes[picked.r].gully?0:1), rename(){let n;do n=pick1(NAMES.length);while(world.routes.some(r=>r.name===n));setWay('name',n);}
  };
  el.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b||!open||!view&&b.dataset.b!=='done')return;e.stopPropagation();DO[b.dataset.b](b,e);});
  el.addEventListener('change',e=>{if(e.target.id!=='bdName')return;now.name=tidyName(e.target.value)||now.name;store();e.target.value=now.name;});
  addEventListener('resize',()=>{if(open)room();});
  // Nothing you type or press here may reach the ride's own keys.
  document.addEventListener('keydown',e=>{
    if(!open||e.target.closest?.('dialog'))return;e.stopPropagation();if(!view)return;
    if(e.target.matches?.('input')){if(e.key==='Enter')e.target.blur();return;}
    const way={ArrowUp:[-1,0],ArrowDown:[1,0],ArrowLeft:[0,-1],ArrowRight:[0,1]}[e.key], k=e.shiftKey?8:1;
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z')undo(e.shiftKey?1:-1);else if(e.ctrlKey||e.metaKey||e.altKey)return;
    else if(way)nudge(way[0]*k,way[1]*k);else if(picked&&(e.key==='Delete'||e.key==='Backspace'))remove();else if((picked||crew)&&e.key==='Escape')tap(null);
    else if((e.key==='+'||e.key==='='))picked?.o||picked?.kind==='drop'?resize(1):view.zoom(.66);else if(e.key==='-')picked?.o||picked?.kind==='drop'?resize(-1):view.zoom(1.5);else return;
    e.preventDefault();
  },true);

  /* ---------- your worlds, in the pause menu ---------- */
  const mine=run=>list.find(p=>p.run===run), link=p=>location.origin+'/play'+toHash(p.run,p.name);
  async function send(p){
    if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{return await navigator.share({title:'SWFT SNOW',text:'Ride the world I built',url:link(p)});}catch(e){if(e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(link(p));told='Link copied. Send it to a friend.';}catch{told=link(p);}
  }
  const row=p=>{const w=decode(p.run);return `<li class="rlItem">${thumb(w)}<div><b>${esc(p.name)}</b><span>${p.from?'Built by someone else · ':''}${THEMES[w.theme].name} · ${count(w)}</span></div><div class="row"><button data-park="ride" data-id="${p.id}" class="main">Ride</button><button data-park="edit" data-id="${p.id}">Edit</button><button data-park="send" data-id="${p.id}">Send link</button><button data-park="drop" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${sure===p.id?'Really remove?':'Remove'}</button></div></li>`;};
  const fresh=STARTERS.map(s=>({...s,w:null})), card_=(id,pic,name,small)=>`<button data-park="new" data-id="${id}">${pic}<b>${name}</b><small>${small}</small></button>`;
  const inside=()=>ask?ask.html:`${list.length>=FULL?'':`<div class="parkBig">${learnt?'':'<button class="main" data-park="learn"><b>Finish the empty side</b><small>A mountain opens tomorrow and needs your help. About three minutes.</small></button>'}<button ${learnt?'class="main"':''} data-park="ask"><b>Plan a new mountain</b><small>Say what you’re going for and the crew helps you lay it out.</small></button></div>`}${list.length?`<ul>${list.map(row).join('')}</ul>`:''}<p class="msg" role="status">${esc(told)}</p>
    ${list.length>=FULL?'<p>You have the most worlds this device keeps. Remove one to start another.</p>':`<h4>Or start from one of these</h4><div class="parkNew rlNew">${fresh.map((s,i)=>card_(i,thumb(s.w??=dream(s.seed,s.theme)),s.name,THEMES[s.theme].note)).join('')}${card_('bare',thumb(bare()),'Empty mountain','Three routes and five drops. The rest is yours.')}${card_('dream','<i class="rlDice" aria-hidden="true">?</i>','Surprise me','A world nobody has ridden yet.')}${learnt?card_('learn',thumb(FIRST.UNFINISHED),'The empty side','The first lesson again.').replace('data-park="new"','data-park="learn"'):''}</div>`}`;
  // The questions, without what somebody already answered on the way here.
  function begin(got={}){ask=makeAsk({esc,questions:QUESTIONS.filter(q=>!Object.hasOwn(got,q.id)).map(q=>({...q,when:a=>!q.when||q.when({...got,...a})})),quit(){ask=null;},
    done(a){ask=null;a={...got,...a};if(told=app.no())return;const {style:st,...rest}=a;app.shut();start(keep({name:freeName('My mountain'),run:encode(plan(a,1+Math.floor(Math.random()*1e6))),style:st,...a.help==='none'?{}:{plan:rest}}));}});}
  const PAGE={
    learn(){if(told=app.no())return;const old=list.find(p=>p.first&&!p.done);if(old)list=list.filter(p=>p!==old);app.shut();start(keep({name:freeName(FIRST.name),run:encode(FIRST.UNFINISHED),first:true}));},
    ask(){if(told=app.no())return;begin();},
    async ride(p){if(await app.run(p.run)){app.shut();app.ride();}else told='That world couldn’t be opened.';},
    edit(p){if(told=app.no())return;app.shut();start(p);}, send, drop(p){if(sure!==p.id){sure=p.id;return;}sure='';list=list.filter(o=>o!==p);store();},
    new(_,b){if(told=app.no())return;const i=b.dataset.id, s=fresh[+i], w=s?s.w:i==='bare'?bare():dream(1+Math.floor(Math.random()*1e6));app.shut();start(keep({name:freeName(s?.name),run:encode(w)}));}
  };
  function wire(root){
    told='';ask=null;if(asked){begin(asked);asked=null;}const page=root.querySelector('#parkPage');page.innerHTML=inside();
    page.onclick=async e=>{const a=ask&&e.target.closest('[data-ask],[data-ask-do]');if(a){e.stopPropagation();ask.press(a);if(page.isConnected){page.innerHTML=inside();page.querySelector('.ask h4')?.focus({preventScroll:true});}return;}
      const b=e.target.closest('[data-park]');if(!b)return;e.stopPropagation();const d=b.dataset;if(d.park!=='drop')sure='';told='';await PAGE[d.park](list.find(p=>p.id===d.id),b);if(page.isConnected){page.innerHTML=inside();if(!page.contains(document.activeElement))page.querySelector(`[data-park="${d.park}"][data-id="${d.id}"]`)?.focus({preventScroll:true});}};
  }
  return {
    get on(){return open;}, stop(){if(open){stop();}}, mine, all:()=>list, keep:o=>list.length<FULL&&!!keep({...o,from:true}),
    edit(run){const p=mine(run);if(p)start(p);},
    // The park builder asks one trail or a whole mountain. This carries on from there: open the page after it.
    ask(got){asked={style:styleOf(got.style)};},
    // A mountain has no finish line, so the first lesson ends when you have ridden down to the lodge and slowed down. Said once.
    tick(p,run){
      if(rode||open||p.v>5||p.surface==='air'||p.down||p.fix)return;const m=mine(run);if(!m?.first||!m.done||p.s<lastOf(decode(run))+600)return;
      rode=true;try{localStorage.setItem(KEPT+'-rode','1');}catch{}
      app.sheet('<div class="rideSettings"><div class="brand"><h2>That side is yours</h2><button data-shut>Ride on</button></div><p>You cleared it, built it and rode it first. The rest of the mountain is yours to change too.</p><button class="main" id="rlMore">Keep building</button></div>');
      document.getElementById('rlMore').onclick=()=>{app.shut();start(m);};
    },
    // Someone sent you a world.
    got(hash){
      const p=fromHash(hash);if(!p)return app.sheet('<div class="rideSettings"><div class="brand"><h2>No world here</h2><button data-shut>Done</button></div><p>This link is damaged or cut short. Ask for it again.</p></div>');
      const had=mine(p.run), w=decode(p.run);
      app.sheet(`<div class="rideSettings rlGot"><div class="brand"><h2 translate="no">${esc(p.name)}</h2><button data-shut>Not now</button></div>${thumb(w)}<p>A friend built this whole mountain: ${count(w)}, ${(longOf(w)/1000).toFixed(1)} km from top to bottom.</p><button class="main" id="parkGo">Ride it</button><small>${had?'You already have it':'It goes'} in Build a world, where you can change your own copy.</small></div>`);
      document.getElementById('parkGo').onclick=async()=>{const mineNow=had||(list.length<FULL?keep({...p,from:true}):p);app.shut();if(await app.run(mineNow.run))app.ride();};
    },
    menu:{title:'Build a world',note:()=>list.length?list.length===1?'1 world':list.length+' worlds':'',html:()=>`<p>Shape a whole mountain, draw your own lines, drop giant features on it, ride it, and send it to the homies.</p><div id="parkPage">${inside()}</div>`,wire}
  };
}
