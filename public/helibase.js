/* The helipad: who flies with you, and where you drop in. The mountain, the helicopter and everybody standing by it are live behind this (heliski.js), so
   whoever you pick walks into the picture. hub.js opens it when you choose the mountain and when you ride back to the pad. docs/heli-skiing.md. */
import {DROPS} from './cloudbreak.js';
/* `app`: S(), save(), squad() (squadui.js once it is there), crew [[id, name], ...], free() (whether the crew may come at all: not online, in a contest and so on), fly(drop), choose(drop). */
export function makeHelibase(el,app){
  const {S}=app;let on=false, drop=DROPS[0].id;
  const met=()=>!!app.squad()?.met()&&app.free(), able=()=>app.crew.map(c=>c[0]).filter(id=>id!==app.squad()?.as);
  const trip=()=>S().heli?.with;
  // Who comes along on this mountain. Until you have chosen here it is whoever rides with you anywhere else. Gives back undefined for "no choice yet".
  const comes=id=>trip()?.includes(id);
  const aboard=()=>met()?able().filter(id=>comes(id)??globalThis.SQUADS.comes(S(),id)):[];
  function take(ids){S().heli={...S().heli,with:ids};app.save();app.squad()?.sync();draw();}
  const same=(a,b)=>a.length===b.length&&a.every(x=>b.includes(x));
  function draw(){
    const has=met(), all=able(), now=aboard(), d=DROPS.find(d=>d.id===drop), hold=el.contains(document.activeElement)?document.activeElement.dataset.k:'';
    const b=(k,on,text,more='')=>`<button type="button" data-k="${k}" aria-pressed="${on}" ${more}>${text}</button>`;
    el.innerHTML=`<h2>Who flies with you?</h2><div class="crewed">${b('solo',!now.length,'Just me')}${has?b('all',same(now,all),'Whole crew')+all.map(id=>b('mate-'+id,now.includes(id),app.crew.find(c=>c[0]===id)[1],'translate="no"')).join(''):''}</div>
      ${has?'':app.free()?'<p>Meet your crew in the story, and they can fly with you.</p>':'<p>You fly alone while you are online or in an event.</p>'}
      <h2>Where do you drop in?</h2><div class="drops">${DROPS.map(o=>b('drop-'+o.id,o===d,`<b>${o.title}</b><small>${o.feel}</small>`)).join('')}</div><p class="about">${d.about}</p>
      <button type="button" class="go" data-k="fly">Fly</button>`;
    el.querySelector(`[data-k="${hold||'fly'}"]`)?.focus({preventScroll:true});
  }
  el.addEventListener('click',e=>{
    const k=e.target.closest('button')?.dataset.k;if(!on||!k)return;
    if(k==='fly'){close();app.fly(drop);}
    else if(k==='solo')take([]);else if(k==='all')take(able());
    else if(k.startsWith('mate-')){const id=k.slice(5), now=aboard();take(now.includes(id)?now.filter(o=>o!==id):[...now,id]);}
    else if(k.startsWith('drop-')){drop=k.slice(5);app.choose(drop);draw();}
  });
  function open(at){on=true;if(DROPS.some(d=>d.id===at))drop=at;app.choose(drop);el.hidden=false;draw();}
  function close(){on=false;el.hidden=true;if(el.contains(document.activeElement))document.activeElement.blur();}
  return {open,close,comes,el,get on(){return on;},get drop(){return drop;}};
}
