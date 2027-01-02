/* Build your own park: the buttons over the hill, your list of parks, and links to them. parkview.js has the camera and your finger, parks.js the
   pieces and the rules. Parks are kept on this device. A link holds the whole park, so sending one stores nothing anywhere. */
import * as BEND from './bend.js';
import {PIECES,GROUPS,HILLS,STARTERS,COLOURS,MOST,used,placesOf,pieceOf,reach,item,clash,nearest,encode,decode,nameParks,toHash,fromHash,tidyName} from './parks.js';
import {STYLES,WINTERS,SAID,QUESTIONS,styleOf,cost,budget,afford,check,mend,plan,suggest} from './parkcrew.js';
import {makeAsk} from './ask.js';
import {makeLesson} from './lesson.js';
import * as FIRST from './firstpark.js';
import {scoreOf,sheetHtml} from './scoresheet.js';
import {makeCourse,wayOf} from './course.js';
const KEPT='steez-parks', FULL=60, MARK={
  Jumps:'M2 21h6q7 0 10-12h7q6 12 21 12', Rails:'M2 15h44M9 15v7M39 15v7', Boxes:'M4 12h40v5H4zM10 17v5M38 17v5', Jibs:'M3 20 41 7M20 14v8', Snow:'M2 21q11 0 15-9t14 0 15 9',Street:'M4 13h40M10 13v9M24 13v9M38 13v9',City:'M4 8h40v14H4zM17 8v14M31 8v14','Your own':'M3 17q9 0 13-6t13 0 16-6M9 17v6M39 9v14'},
  OF={3:'M4 13 24 5l20 8M8 13v9h32v-9M20 22v-6h8v6',4:'M2 19q6-15 12-6t11 0 11-3l8-5M41 5l5 2',b:'M2 14h9q6 0 9-7h7q5 15 19 15',c:'M8 21q9 0 12-11h5q3 11 13 11',e:'M2 9l13 5h15l15 6M8 12v10M38 17v5',f:'M2 7l9 4h7l9 4h7l12 5M7 10v12M40 17v5',g:'M2 13h34l9 6M8 13v9M34 13v9',h:'M2 21q8 0 9-7M18 13h28M23 13v9M41 13v9',k:'M4 19q20-20 40 0M12 13v9M36 13v9',l:'M2 10l22 6h22M8 12v10M40 16v6',m:'M3 18h16l12-7h14M9 18v4M39 11v11',n:'M3 12h42v6H3zM11 18v4M37 18v4',o:'M4 14h40v8H4z',p:'M4 21 40 7M36 9v13',q:'M6 12h36a4 4 0 0 1 0 8H6a4 4 0 0 1 0-8',r:'M18 9h12v13H18z',t:'M8 21q6 0 9-10 7-5 14 0 3 10 9 10',u:'M2 21q3-9 12-9h20q9 0 12 9',v:'M4 6q20 0 20 8t20 8',w:'M3 5q2 17 15 17h12q13 0 15-17',O:'M8 7h38M2 14h38M8 14v8M34 14v8',P:'M10 6h34M14 6v16M40 6v16M4 15h26M8 15v7',Q:'M3 15h30l12-8M9 15v7M31 15v7',R:'M3 8q20 0 21 5t21 5M3 18q20 0 21-5t21-5',S:'M2 11h18M27 14h18M6 11v11M16 11v8M31 14v8M41 14v8',T:'M5 8h9M20 8h9M35 8h9M12 14h9M28 14h9M5 20h9M20 20h9M35 20h9',U:'M4 12h40v6H4zM4 7h40M9 7v5M39 7v5M9 18v4M39 18v4',V:'M12 5h8v9l5 8H7l5-8zM28 5h8v9l5 8H23l5-8z',W:'M8 8h32M4 15h40M15 8 9 22M33 8l6 14',X:'M5 8h38l-4 14H9z',Y:'M4 22q20 0 26-19h6v19z','0':'M4 6h40v16H4zM12 6v16M20 6v16M28 6v16M36 6v16','1':'M3 6h16l24 16M5 6v16M17 6v16M5 14h12',L:'M2 8l13 4h16l15 6M9 10v12M24 12v10M40 16v6',M:'M4 16h40v6H4z',N:'M2 9h12v4h8v4h8v4h16M8 4h8l22 11v6',J:'M2 17q9 0 13-8h9q9 0 13 13h9'};
const icon=p=>`<svg viewBox="0 0 48 26" aria-hidden="true"><path d="${OF[p.id]||MARK[p.group]}"/></svg>`;
/* app: {world(), esc, el, ride(), here(run), speed(m/s), sheet(html), shut(), run(r), hush(), no()}: `no` says why you can't build right now, `hush` stops the ride.
   mountain(answers) opens the builder for whole mountains; without it nobody is asked which of the two they want. */
export function makeBuilder(app){
  const {esc,el}=app, W=()=>app.world();
  let part=0, bending=false, list=[], now=null, park=null, picked=null, group=GROUPS[0], past=[], step=0, note='', open=false, sure='', told='', crew=false, found=[], foundFor='', later=0, lesson=null, ask=null, said=Math.floor(Math.random()*SAID.length), learnt=false, sheet=false, score=null, scored='', soon=0;
  try{list=(JSON.parse(localStorage.getItem(KEPT))||[]).filter(p=>p&&decode(p.run)).map(p=>({id:String(p.id),name:tidyName(p.name)||'My park',run:p.run,at:+p.at||0,...p.from?{from:true}:{},...p.first?{first:true}:{},...STYLES[p.style]?{style:p.style,winter:WINTERS[p.winter]?p.winter:'mid'}:{},...typeof p.open==='string'?{open:p.open}:{},...p.plan&&typeof p.plan==='object'?{plan:p.plan}:{}}));}catch{}
  try{learnt=!!localStorage.getItem(KEPT+'-first');}catch{}
  nameParks(list);
  const store=()=>{list.sort((a,b)=>b.at-a.at);nameParks(list);try{localStorage.setItem(KEPT,JSON.stringify(list));return true;}catch{note='This device is out of room, so the park isn’t saved.';return false;}};
  const freeName=(base='My park')=>{let n=base, i=2;while(list.some(p=>p.name===n))n=base+' '+i++;return n;};
  const keep=o=>{const p={id:Math.random().toString(36).slice(2,10),at:Date.now(),...o};list.unshift(p);store();return p;};

  /* ---------- building ---------- */
  function start(p){
    if(!W()||app.no())return false;
    now=p;park=decode(p.run);picked=null;crew=sheet=false;score=null;scored='';found=[];foundFor='';if(HILLS[park.hill].street)group='Street';else if(group==='Street')group=GROUPS[0];past=[p.run];step=0;note='';open=true;app.hush();document.body.classList.add('building');el.hidden=false;
    W().build({pick,hold,drop,joint},park,p.run);W().run(true);app.here(p.run);draw();
    if(p.first&&!p.done)lesson=makeLesson({steps:FIRST.STEPS,root:el,ended(){lesson=null;now.done=true;learnt=true;try{localStorage.setItem(KEPT+'-first','1');}catch{}store();},
      host:{get park(){return park;},get picked(){return picked;},root:el,pick:o=>pick(o),go:s=>W().yard.go(s),look:o=>W().yard.look(o),tell:o=>W().yard.tell(o)}});
    el.querySelector('[data-b=ride]').focus({preventScroll:true});return true;
  }
  function stop(){if(!open)return;open=false;clearTimeout(later);clearTimeout(soon);lesson?.stop();lesson=null;park=picked=null;el.hidden=true;el.innerHTML='';document.body.classList.remove('building');W()?.built();app.here(now.run);}
  // Every change goes through here: the hill is set out again, the park is saved and the step can be undone.
  function change(said='',undoing){
    const run=encode(park);if(!undoing&&run!==past[step]){past=[...past.slice(0,step+1),run].slice(-80);step=past.length-1;}
    Object.assign(now,{run,at:Date.now()});note=said;store();app.here(run);W().rebuild(run,park,picked);draw();
  }
  // The crew walks the park a moment after each change. Only their button changes then, so nothing moves under your finger.
  const style=()=>styleOf(now.style), winter=()=>now.winter||'mid', short=(o,was)=>afford(park,style(),winter(),o,was);
  function walk(){
    if(!STYLES[style()].rules){found=[];foundFor='';return;}if(foundFor===now.run)return;clearTimeout(later);
    later=setTimeout(()=>{if(!open)return;found=check(park);foundFor=now.run;if(crew)draw();else{const b=el.querySelector('[data-b=crew]');if(b)b.innerHTML=badge();}},260);
  }
  // The score is counted again a moment after each change, and the best line drawn again if you are looking at it.
  const mark=()=>`Score${score?`<i>${score.score}</i>`:''}`;
  function tally(){
    if(scored===now.run)return;clearTimeout(soon);
    soon=setTimeout(()=>{if(!open)return;score=W().yard.score();scored=now.run;if(sheet){W().yard.line(score?.line);draw();}else{const b=el.querySelector('[data-b=score]');if(b)b.innerHTML=mark();}},340);
  }
  const shut=()=>{if(sheet)W().yard.line(null);sheet=false;};
  const badge=()=>'Crew'+(found.length?`<i>${found.length}</i>`:'');
  function undo(by){const to=step+by;if(!past[to])return;step=to;park=decode(past[step]);picked=null;change(by<0?'Undone':'Put back',true);}
  const pick=o=>{shut();if(o!==picked){joint(0,true);bending=false;}picked=o;crew=false;note='';W().yard.pick(o);draw();};
  const hold=(o,ok)=>{const t=ok?`${Math.round(o.s)} m down`:clash(park,o,picked)==='edge'?'Too close to the edge':'Something is in the way', n=el.querySelector('#bdNote');if(n.textContent!==t){n.textContent=t;n.classList.toggle('bad',!ok);}};
  function drop(was,to,ok){
    const o=ok?to:nearest(park,to,was);if(!o){note=to.bend&&to.bend!==was.bend?'There is no room to bend it that way.':'There is no room there.';draw();return;}
    if(to.bend!==was.bend&&short(o,was)){note=short(o,was);return draw();}
    Object.assign(was,{s:o.s,x:o.x,...o.bend?{bend:o.bend}:{}});change(ok?'':'Moved to the nearest free spot');
  }
  // Which section of your own rail the buttons change.
  function joint(i,quiet){part=i;W().yard.joint(i);if(!quiet){note='';draw();}}
  function bend(list,at=part){
    if(BEND.same(list,picked.bend)){note='That is as far as it goes.';return draw();}
    if(used(park)-picked.bend.length+list.length>MOST){note=`A park holds ${MOST} pieces and sections. Remove one first.`;return draw();}
    part=Math.min(at,list.length-1);W().yard.joint(part);const to={...picked,bend:list};drop(picked,to,!clash(park,to,picked));
  }
  function add(id){
    if(used(park)+placesOf(item(id,0,0))>MOST){note=`A park holds ${MOST} pieces. Remove one first.`;return draw();}
    const at=W().yard.at, want=item(id,Math.max(0,at.s-reach(item(id,0,0)).long*.3),Math.round(at.x*2)/2), o=nearest(park,want);
    if(!o){note='There is no room left for that one.';return draw();}
    o.size=W().yard.suit(o);let why=short(o);while(why&&o.size>0){o.size--;why=short(o);}if(why){note=why;return draw();}
    park.items.push(o);joint(0,true);picked=o;change();if(o.bend)return shape(true);if(Math.abs(o.s-at.s)>18||reach(o).long>at.far)W().yard.look(o);
  }
  function copy(){
    if(used(park)+placesOf(picked)>MOST){note=`A park holds ${MOST} pieces. Remove one first.`;return draw();}
    const o=nearest(park,{...picked,s:picked.s+reach(picked).long+6});if(!o||short(o)){note=o?short(o):'There is no room for another.';return draw();}
    park.items.push(o);picked=o;change();W().yard.look(o);
  }
  function remove(){park.items=park.items.filter(o=>o!==picked);picked=null;change('Removed. Undo brings it back');}
  function resize(by){
    const size=picked.size+by;if(size<0||size>=pieceOf(picked).sizes.length)return;
    const o=nearest(park,{...picked,size},picked);if(!o||short(o,picked)){note=o?short(o,picked):'There is no room for a bigger one here.';return draw();}
    const moved=o.s!==picked.s||o.x!==picked.x;Object.assign(picked,o);change(moved?'Moved a little to make it fit':'');
  }
  function nudge(s,x){
    if(!picked){W().yard.go(W().yard.at.s+s*8);return;}
    const o={...picked,s:picked.s+s,x:pieceOf(picked).alone?0:picked.x+x}, why=clash(park,o,picked);
    if(why){note=why==='edge'?'That is the edge of the park':'Something is in the way';return draw();}
    Object.assign(picked,o);change();
  }

  /* ---------- the screen ---------- */
  const SAYS={good:t=>`Lands clean, ${t.air.toFixed(1)} s in the air.`,short:()=>'Too slow here: you land short. Move it down the hill or make it smaller.',long:()=>'Too fast here: you fly past the landing. Move it up the hill or make it bigger.',hard:()=>'A hard landing. Try another size or spot.'};
  const about=o=>{const [m,h,turn]=o.bend?.[part]||[], bent=o.bend?`Section ${part+1} of ${o.bend.length}: ${m} m long, ends ${h} m up${turn?`, turns ${Math.abs(turn)}° ${turn>0?'left':'right'}`:', straight'}.`:'', t=W().yard.tell(o), c=cost(o), S=STYLES[style()];if(bent&&bending)return bent;return `You get here at ${app.speed(t.speed)}. ${SAYS[t.says]?.(t)||''}${S.snow?` Takes ${c.snow} m³ of snow${S.hours?` and ${c.hours===1?'1 crew hour':c.hours+' crew hours'}`:''}.`:''}`;};
  const nameOf=o=>{const p=pieceOf(o);return p.name+(p.sizes.length>1?' · '+p.sizes[o.size]:'');};
  function strip(){ // the whole park seen from above, the way you look down it, so the start is at the bottom: tap to go there
    const h=HILLS[park.hill], tall=h.finish/8;
    return `<svg viewBox="-3.4 0 6.8 ${tall}" preserveAspectRatio="none" aria-hidden="true">${park.items.map(o=>{const r=reach(o), says=W().yard.tell(o).says;return `<rect x="${(-(o.x+r.half)/8).toFixed(2)}" y="${(tall-(o.s+r.long)/8).toFixed(1)}" width="${(r.half/4).toFixed(2)}" height="${Math.max(1.6,r.long/8).toFixed(1)}" class="${o===picked?'on':says&&says!=='good'?'off':''}"/>`;}).join('')}</svg>`;
  }
  const button=(b,text,more='')=>`<button data-b="${b}" ${more}>${text}</button>`;
  // What is left to build with.
  function left(){const S=STYLES[style()];if(!S.snow)return '';const {left:l,most:m}=budget(park,style(),winter()), bar=(k,unit)=>`<span class="${l[k]<0?'over':''}">${k==='snow'?'Snow':'Crew'} <b>${Math.max(0,l[k])}</b> of ${m[k]} ${unit} left<i style="--p:${Math.max(0,Math.min(1,l[k]/m[k]))}"></i></span>`;return `<div class="bdLeft">${bar('snow','m³')}${S.hours?bar('hours','hours'):''}</div>`;}
  // The crew's page: how strict they are, what they found and what they would do next.
  function crewPage(){
    const S=STYLES[style()], must=found.filter(b=>b.must).length, wait=S.rules&&foundFor!==now.run, open=now.open===now.run, [who,what]=SAID[said%SAID.length];
    return `<div class="bdCrew"><div class="bdGroups" role="group" aria-label="How strict the crew is">${Object.entries(STYLES).map(([k,s])=>button('style',s.name,`data-v="${k}" aria-pressed="${k===style()}"`)).join('')}</div><p>${esc(S.note)}</p>
      ${S.rules?`<h4>${wait?'The crew is walking the park…':!park.items.length?'Nothing built yet':open?'The park is open':must?`Not safe to open yet: ${must} to fix`:found.length?'Safe to open, with a few tips':'Ready to open'}</h4>
      ${wait?'':`<ul>${found.map((b,i)=>`<li class="${b.must?'must':''}"><button data-b="see" data-v="${i}"><b>${esc(b.say)}</b><span>${esc(b.why)}</span></button>${button('mend','Fix it',`data-v="${i}" aria-label="Fix it: ${esc(b.say)}"`)}</li>`).join('')}</ul>`}`:''}
      <div class="bdDo">${style()==='real'&&!wait&&!must&&park.items.length&&!open?button('open','Open the park','class="main"'):''}${button('suggest','What would you add?')}${now.plan?button('again','Try another layout'):''}${button('back','Done')}</div>
      <small><b>${esc(who)}:</b> ${esc(what)}</small></div>`;
  }
  function scorePage(){
    const wait=scored!==now.run;
    return `<div class="bdCrew">${wait?'<h4>Riding the best line…</h4>':!score?'<h4>Too little to score yet</h4><p>Put down at least three pieces one after another.</p>':`${sheetHtml(score,app.speed)}
      <p>The pink line is the best way down.</p>${score.tips.length?`<h4>What would make it flow better</h4><ul>${score.tips.map((t,i)=>`<li>${score.where[i]?button('spot',esc(t),`data-v="${i}"`):`<p>${esc(t)}</p>`}</li>`).join('')}</ul>`:'<h4>Nothing to add. Go and ride it</h4>'}`}
      <div class="bdDo">${button('back','Done')}</div></div>`;
  }
  function draw(){
    if(!open)return;const p=picked&&pieceOf(picked), had=document.activeElement?.closest?.('#builder [data-b]'), key=had&&[had.dataset.b,had.dataset.v], scrolled=el.querySelector('.bdCards')?.scrollLeft||0;
    el.innerHTML=`<div class="bdTop">${button('done','Close','aria-label="Close the builder"')}<label><span class="sr">Name of this park</span><input id="bdName" maxlength="24" autocomplete="off" value="${esc(now.name)}"></label>${button('undo','↶',`aria-label="Undo" ${step?'':'disabled'}`)}${button('redo','↷',`aria-label="Redo" ${past[step+1]?'':'disabled'}`)}${button('ride','Ride','class="main"')}</div>
      <button id="bdStrip" data-b="strip" aria-label="Move along the hill">${strip()}</button>
      <div class="bdView">${button('turn','View','aria-label="Change the view"')}${button('in','+','aria-label="Closer"')}${button('out','−','aria-label="Further away"')}${button('crew',badge(),`aria-label="Ask the crew" aria-pressed="${crew}"`)}${button('score',mark(),`aria-label="How well this park flows${score?`: ${score.score} of 100`:''}" aria-pressed="${sheet}"`)}</div>
      <p id="bdNote" role="status">${esc(note||(picked?picked.bend?'Pull a ball to bend it. Drag the rail to move it.':'Drag it to move it.':park.items.length?'Tap a piece to change it. Drag the snow to move along.':'Pick a piece below to put it on the hill.'))}</p>
      <footer>${crew?crewPage():sheet?scorePage():picked?`<div class="bdPicked"><div><b>${esc(nameOf(picked))}</b><span>${esc(about(picked))}</span></div>
        <div class="bdDo">${p.bend&&bending?bendRow():`${p.bend?button('shape','Bend it','class="main"'):''}${p.kinds?button('kind',p.bend?'Material':'Another one'):p.sizes.length>1?button('less','Smaller',picked.size?'':'disabled')+button('more','Bigger',picked.size<p.sizes.length-1?'':'disabled'):''}${p.paint===undefined?'':button('paint',`<i style="--c:${COLOURS[picked.paint][1]}"></i>Color`,`aria-label="Change the color, now ${COLOURS[picked.paint][0]}"`)}${p.alone?'':button('copy','Copy')}${button('try','Ride it')}${button('remove','Remove')}${button('back','Done')}`}</div></div>`
        :`${left()}<div class="bdGroups" role="group" aria-label="Kinds of pieces">${(HILLS[park.hill].street?['Street','Your own','City',...GROUPS.filter(g=>!['Street','City','Your own'].includes(g))]:['Jumps','Your own',...GROUPS.filter(g=>g!=='Jumps'&&g!=='Your own')]).map(g=>button('group',g,`data-v="${g}" aria-pressed="${g===group}"`)).join('')}</div>
        <div class="bdCards">${PIECES.filter(p=>p.group===group).map(p=>button('add',icon(p)+`<span>${esc(p.name)}</span>`,`data-v="${p.id}"`)).join('')}</div>`}</footer>`;
    const cards=el.querySelector('.bdCards');if(cards)cards.scrollLeft=scrolled;walk();tally();lesson?.update();
    el.style.setProperty('--foot',el.querySelector('footer').offsetHeight+'px');
    if(key)[...el.querySelectorAll('[data-b]')].find(b=>b.dataset.b===key[0]&&b.dataset.v===key[1]&&!b.disabled)?.focus({preventScroll:true});
  }
  // The buttons that bend a rail, for the section you tapped.
  function bendRow(){
    const b=picked.bend, one=(what,by,text)=>button('bend',text,`data-v="${what}${by>0?'+':'-'}" ${BEND.same(BEND.press(b,part,what,by),b)?'disabled':''}`);
    return `${b.map((_,i)=>button('part',i+1,`data-v="${i}" aria-label="Section ${i+1}" aria-pressed="${i===part}"`)).join('')}${button('grow','+',`aria-label="Add a section after this one" ${b.length<BEND.BENDS?'':'disabled'}`)}${button('trim','−',`aria-label="Take section ${part+1} off" ${b.length>1?'':'disabled'}`)}</div><div class="bdDo bdBend">${one('long',-1,'Shorter')}${one('high',-1,'Lower')}${one('turn',1,'Bend left')}${one('long',1,'Longer')}${one('high',1,'Higher')}${one('turn',-1,'Bend right')}</div><div class="bdDo">${button('shape','Back','aria-label="Stop bending"')}${button('try','Ride it')}`;
  }
  // While you bend it the rail stands clear of the buttons.
  const shape=on=>{bending=on;note='';draw();if(on)W().yard.look(picked,el.querySelector('footer').offsetHeight/innerHeight);};
  const DO={
    shape:()=>shape(!bending), part:b=>joint(+b.dataset.v), bend(b){const v=b.dataset.v;bend(BEND.press(picked.bend,part,v.slice(0,-1),v.endsWith('+')?1:-1));},
    grow:()=>bend(BEND.more(picked.bend,part),part+1), trim:()=>bend(BEND.fewer(picked.bend,part),Math.max(0,part-1)),
    // The next thing in the same piece that has room and that the crew can pay for.
    kind(){const n=pieceOf(picked).sizes.length;for(let i=1;i<n;i++){const o=nearest(park,{...picked,size:(picked.size+i)%n},picked);if(o&&!short(o,picked)){Object.assign(picked,o);return change();}}note='There is no room for another one here.';draw();},
    done(){stop();app.ride();}, ride(){const l=now.first&&!now.done;stop();if(l)W().tryAt(FIRST.FROM,0);app.ride();}, undo:()=>undo(-1), redo:()=>undo(1), turn:()=>W().yard.turn(), in:()=>W().yard.zoom(.75), out:()=>W().yard.zoom(1.33),
    strip(b,e){const r=b.getBoundingClientRect();if(e.clientY)W().yard.go((r.bottom-e.clientY)/r.height*HILLS[park.hill].finish);},
    group(b){group=b.dataset.v;note='';el.querySelector('.bdCards').scrollLeft=0;draw();}, add:b=>add(b.dataset.v), less:()=>resize(-1), more:()=>resize(1), copy, remove, back:()=>pick(null),
    score(){const on=!sheet;crew=false;picked=null;W().yard.pick(null);shut();sheet=on;if(on&&scored===now.run)W().yard.line(score?.line);note='';draw();},
    spot(b){const w=score?.where[b.dataset.v];if(w)W().yard.go(w.s);},
    crew(){shut();crew=!crew;picked=null;W().yard.pick(null);said++;note='';draw();},
    style(b){now.style=b.dataset.v;now.winter||='mid';foundFor='';found=[];store();draw();},
    see(b){const o=found[b.dataset.v]?.o;if(!park.items.includes(o))return;pick(o);W().yard.look(o);},
    mend(b){const bad=found[b.dataset.v];if(!bad)return;b.textContent='Trying…';setTimeout(()=>{if(!open||!crew||!park.items.includes(bad.o))return;const q=mend(park,bad,style(),winter());
      if(!q){note='Nothing close by puts it right. Take it out, or change what is above it.';return draw();}Object.assign(bad.o,q);change('Fixed. Undo puts it back');W().yard.look(bad.o);},30);},
    suggest(b){b.textContent='Thinking…';setTimeout(()=>{if(!open||!crew)return;const o=suggest(park,W().yard.at.s,style(),winter());if(!o){note='The crew would leave it as it is.';return draw();}park.items.push(o);crew=false;picked=o;change('The crew added this. Undo takes it out');W().yard.look(o);},30);},
    again(b){b.textContent='Laying it out…';setTimeout(()=>{if(!open)return;park=plan({...now.plan,style:style(),winter:winter()},Math.floor(Math.random()*1e9));picked=null;change('A new layout. Undo brings the old one back');},30);},
    open(){now.open=now.run;store();note='The park is open. Send the link from Build a park.';draw();},
    paint(){picked.paint=(picked.paint+1)%COLOURS.length;change();},
    try(){const {s,x}=picked;stop();W().tryAt(s,x);app.ride();}
  };
  el.addEventListener('click',e=>{const b=e.target.closest('[data-b]');if(!b||!open)return;e.stopPropagation();DO[b.dataset.b](b,e);});
  el.addEventListener('change',e=>{if(e.target.id!=='bdName')return;now.name=tidyName(e.target.value)||now.name;store();e.target.value=now.name;});
  // Nothing you type or press here may reach the ride's own keys.
  document.addEventListener('keydown',e=>{
    if(!open||e.target.closest?.('dialog'))return;e.stopPropagation();
    if(e.target.matches?.('input')){if(e.key==='Enter')e.target.blur();return;}
    const go={ArrowUp:[1,0],ArrowDown:[-1,0],ArrowLeft:[0,.5],ArrowRight:[0,-.5]}[e.key], z=(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z';
    if(z)undo(e.shiftKey?1:-1);else if(e.ctrlKey||e.metaKey||e.altKey)return;
    else if(go)nudge(go[0]*(e.shiftKey?5:1),go[1]*(e.shiftKey?4:1));
    else if(picked&&(e.key==='Delete'||e.key==='Backspace'))remove();else if((picked||crew||sheet)&&e.key==='Escape')pick(null);
    else if(picked&&(e.key==='+'||e.key==='='))resize(1);else if(picked&&e.key==='-')resize(-1);else return;
    e.preventDefault();
  },true);

  /* ---------- your parks, in the pause menu ---------- */
  const mine=run=>list.find(p=>p.run===run), link=p=>location.origin+'/play'+toHash(p.run,p.name);
  async function send(p){
    if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{return await navigator.share({title:'SWFT SNOW',text:'Ride the park I built',url:link(p)});}catch(e){if(e.name==='AbortError')return;}
    try{await navigator.clipboard.writeText(link(p));told='Link copied. Send it to a friend.';}catch{told=link(p);}
  }
  const count=p=>{const n=decode(p.run).items.length;return n===1?'1 piece':n+' pieces';};
  const row=p=>`<li><b>${esc(p.name)}</b><span>${p.from?'From a friend · ':''}${HILLS[p.run[4]].name} · ${count(p)}${p.style==='real'?p.open===p.run?' · Open':' · Not open yet':''}</span><div class="row"><button data-park="ride" data-id="${p.id}" class="main">Ride</button><button data-park="edit" data-id="${p.id}">Edit</button><button data-park="send" data-id="${p.id}">Send link</button><button data-park="drop" data-id="${p.id}" aria-label="Remove ${esc(p.name)}">${sure===p.id?'Really remove?':'Remove'}</button></div></li>`;
  const full=()=>list.length>=FULL;
  const inside=()=>ask?ask.html:`${full()?'':`<div class="parkBig">${learnt?'':'<button class="main" data-park="learn"><b>Finish the missing section</b><small>A park opens tomorrow and needs your help. About three minutes.</small></button>'}<button ${learnt?'class="main"':''} data-park="ask"><b>Plan a new park</b><small>Say what you’re going for and the crew helps you lay it out.</small></button></div>`}${list.length?`<ul>${list.map(row).join('')}</ul>`:''}<p class="msg" role="status">${esc(told)}</p>
    ${full()?'<p>You have the most parks this device keeps. Remove one to start another.</p>':`<h4>Or start from one of these</h4><div class="parkNew">${STARTERS.map((s,i)=>s.park?`<button data-park="new" data-id="${i}"><b>${s.name}</b><small>${s.note}</small></button>`:Object.entries(HILLS).map(([k,h])=>`<button data-park="new" data-id="${i}" data-hill="${k}"><b>Empty · ${h.name}</b><small>${h.note}</small></button>`).join('')).join('')}${learnt?'<button data-park="learn"><b>The missing section</b><small>The first lesson again.</small></button>':''}</div>`}`;
  const fresh=(b,o)=>{if(told=app.no())return;app.shut();start(keep(o));};
  const PARK={
    learn(){const old=list.find(p=>p.first&&!p.done);if(old)list=list.filter(p=>p!==old);fresh(0,{name:freeName(FIRST.name),run:encode(FIRST.UNFINISHED),first:true});},
    ask(){if(told=app.no())return;
      const kind=app.mountain?[{id:'kind',ask:'What are you building?',from:[['park','One trail','A single run, set out your way.'],['mountain','A whole mountain','Shape the ground itself, with routes all over it.']]}]:[];
      ask=makeAsk({esc,questions:[...kind,...QUESTIONS.map(q=>({...q,when:a=>(a.kind!=='mountain'||q.id==='style')&&(!q.when||q.when(a))}))],quit(){ask=null;},
        done(a){ask=null;if(a.kind==='mountain')return app.mountain(a);const seed=Math.floor(Math.random()*1e9);fresh(0,{name:freeName(),run:encode(plan(a,seed)),style:a.style,winter:a.winter||'mid',...a.help==='none'?{}:{plan:{who:a.who,feel:a.feel,help:a.help}}});}});},
    async ride(p){if(await app.run(p.run)){app.shut();app.ride();}else told='That park couldn’t be opened.';},
    edit(p){if(told=app.no())return;app.shut();start(p);}, send, drop(p){if(sure!==p.id){sure=p.id;return;}sure='';list=list.filter(o=>o!==p);store();},
    new(_,b){if(told=app.no())return;const s=STARTERS[+b.dataset.id];app.shut();start(keep({name:freeName(s.park?s.name:'My park'),run:encode(s.park||{hill:b.dataset.hill,items:[]})}));}
  };
  function wire(root){
    told='';ask=null;const page=root.querySelector('#parkPage');page.innerHTML=inside();
    page.onclick=async e=>{const a=ask&&e.target.closest('[data-ask],[data-ask-do]');
      if(a){e.stopPropagation();a.querySelector('b')&&(a.querySelector('b').textContent+=' …');await new Promise(r=>setTimeout(r,30));ask?.press(a);if(page.isConnected){page.innerHTML=inside();page.querySelector('.ask h4')?.focus({preventScroll:true});}return;}
      const b=e.target.closest('[data-park]');if(!b)return;e.stopPropagation();const d=b.dataset;if(d.park!=='drop')sure='';told='';await PARK[d.park](list.find(p=>p.id===d.id),b);if(page.isConnected){page.innerHTML=inside();if(!page.contains(document.activeElement))page.querySelector(`[data-park="${d.park}"][data-id="${d.id}"]`)?.focus({preventScroll:true});}};
  }
  return {
    get on(){return open;}, stop, mine, all:()=>list, keep:o=>list.length<FULL&&!!keep({...o,from:true}),
    // What the end of a run says about a park of yours.
    finish(run){const p=mine(run);return p?.first?'<p><b>That section is yours.</b> You cleared it, built it and rode it first.</p>':'';},
    // Go on building the park you are riding.
    edit(run){const p=mine(run);if(p)start(p);},
    // Someone sent you a park.
    got(hash){
      const p=fromHash(hash);if(!p)return app.sheet('<div class="rideSettings"><div class="brand"><h2>No park here</h2><button data-shut>Done</button></div><p>This link is damaged or cut short. Ask for it again.</p></div>');
      const had=mine(p.run), sc=scoreOf(makeCourse(wayOf(p.run)),p.run);
      app.sheet(`<div class="rideSettings"><div class="brand"><h2>${esc(p.name)}</h2><button data-shut>Not now</button></div><p>A friend built this park on the ${HILLS[p.run[4]].name.toLowerCase()}: ${count(p)}.</p>${sc?sheetHtml(sc,app.speed,false):''}<button class="main" id="parkGo">Ride it</button><small>${had?'You already have it':'It goes'} in Build a park, where you can change your own copy.</small></div>`);
      document.getElementById('parkGo').onclick=async()=>{const mineNow=had||(list.length<FULL?keep({...p,from:true}):p);app.shut();if(await app.run(mineNow.run))app.ride();};
    },
    menu:{title:'Build a park',note:()=>list.length?list.length===1?'1 park':list.length+' parks':'',html:()=>`<p>Set up jumps, rails and boxes on your own hill, session it, and send it to the homies.</p><div id="parkPage">${inside()}</div>`,wire}
  };
}
