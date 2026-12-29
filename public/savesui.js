/* The page "Saved games" in the menu, and the game saving by itself at the end of a story step and on a new day. saves.js does the keeping.
   app: {esc, me() you as you are, facts() {step, rating, clock, cash}, pic(run), no() why not now, flush() the account, go(fresh) loads the page again, alone()} */
import {read,stamp} from './clock.js';
export function makeSaves(app){
  const {esc}=app, st=localStorage, K=globalThis.SAVES;let was=null, sure='', note='', pill=0;
  const say={full:`You have ${K.MOST} saves. Delete one to make room.`,room:'This device is out of room, so the save wasn’t kept.'};
  const about=()=>{const f=app.facts();return {name:f.step||'Free Ride',line:[stamp(f.clock),'$'+f.cash,f.rating&&'Rating '+f.rating].filter(Boolean).join(' · '),mark:read(f.clock).day+'|'+f.step};};
  const store=(kind,name='')=>{const a=about();return K.keep(st,K.take(st,app.me(),{...a,kind,name:name||a.name}));};
  // Every few seconds: a new day, or the next step of the story, is a moment worth going back to.
  function tick(){
    if(!app.alone())return;const m=about().mark;if(was===null||m===was){was=m;return;}
    was=m;if(store('auto'))return;clearTimeout(pill);const el=document.getElementById('savedPill');el.hidden=false;pill=setTimeout(()=>{el.hidden=true;},2600);
  }
  // The account hears everything first, so it knows what the going back changed.
  async function leave(set,fresh){await Promise.race([Promise.resolve(app.flush()).catch(()=>{}),new Promise(ok=>setTimeout(ok,4000))]);if(!set())return 'room';app.go(fresh);return '';}
  const KIND={aside:'Before you went back',auto:'Auto save'};
  const ago=at=>new Date(at).toLocaleString(globalThis.LANG?.id||undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'});
  const card=s=>`<li data-save="${s.id}"><img src="${app.pic(s.p.run)}" alt="" loading="lazy" decoding="async"><div><b translate="no">${esc(s.name)}</b><small>${KIND[s.kind]?`<span>${KIND[s.kind]}</span> · `:''}<span>${esc(s.line)}</span></small><small translate="no">${esc(ago(s.at))}</small></div>
    ${sure==='load'+s.id?'<p>You go back to this moment. The game you are in now is kept under Auto saves.</p><div class="two"><button type="button" class="main" data-yes>Go back to it</button><button type="button" data-no>Cancel</button></div>'
    :sure==='drop'+s.id?'<p>Delete this save for good?</p><div class="two"><button type="button" data-gone>Delete</button><button type="button" data-no>Cancel</button></div>'
    :`<div class="two"><button type="button" data-load aria-label="Load ${esc(s.name)}">Load</button><button type="button" data-drop aria-label="Delete ${esc(s.name)}">Delete</button></div>`}</li>`;
  const page={
    title:'Saved games',note:()=>{const n=K.list(st).filter(s=>s.kind==='mine').length;return n?n===1?'1 save':n+' saves':'Saves by itself';},
    html(){
      const l=K.list(st), mine=l.filter(s=>s.kind==='mine'), auto=l.filter(s=>s.kind!=='mine'), a=about();
      return `<div id="saves"><section class="upNext"><h3 translate="no">${esc(a.name)}</h3><p>${esc(a.line)}</p><p>Your game saves by itself as you play. Make a save of your own to come back to this exact moment later.</p>
        <label>Name it, if you like<input id="saveName" maxlength="40" autocomplete="off" placeholder="${esc(a.name)}"></label><button type="button" class="main" data-keep>Save here</button><p class="msg" role="status">${esc(note)}</p></section>
        <h3>Your saves</h3>${mine.length?`<ul class="saves">${mine.map(card).join('')}</ul>`:'<p>None yet.</p>'}
        <h3>Auto saves</h3><p>One each new day and after each part of the story. The newest ${K.AUTOS} stay.</p>${auto.length?`<ul class="saves">${auto.map(card).join('')}</ul>`:''}
        <h3>New game</h3>${sure==='new'?'<p>Story, cash, skills, bought gear and friends start from nothing on day one. The game you are in now goes into your saves first, so you can come back to it.</p><div class="two"><button type="button" class="main" data-fresh>Start a new game</button><button type="button" data-no>Cancel</button></div>':'<button type="button" data-new>New game</button>'}
        <small>Settings, controls, your own skis or board, ticked off tricks and films stay as they are. Saves are kept on this device.</small></div>`;
    },
    wire(el,redraw){
      sure=note='';el.querySelector('.msg').textContent='';
      const again=(focus='')=>{redraw.now(focus);};
      el.onclick=async e=>{
        const b=e.target.closest('button');if(!b)return;const d=b.dataset, id=b.closest('[data-save]')?.dataset.save;note='';
        if('keep' in d){const why=store('mine',el.querySelector('#saveName').value.trim());note=say[why]||'Saved.';return again('[data-keep]');}
        if('load' in d||'drop' in d||'new' in d){sure='new' in d?'new':('load' in d?'load':'drop')+id;return again('new' in d?'[data-fresh]':`[data-save="${id}"] [data-no]`);}
        if('no' in d){sure='';return again(id?`[data-save="${id}"] [data-load]`:'[data-new]');}
        if('gone' in d){sure='';K.drop(st,id);return again('[data-keep]');}
        if(!('yes' in d||'fresh' in d))return;
        const no=app.no();let why='';
        if(!no){
          el.setAttribute('aria-busy','true');
          // The old game is put away before anything changes. If that fails, nothing changes.
          why='fresh' in d?store('mine','Before the new game'):store('aside');
          if(!why)why=await leave(()=>'fresh' in d?K.fresh(st,app.me()):K.back(st,id),'fresh' in d);
          if(!why)return;el.removeAttribute('aria-busy');
        }
        sure='';note=no||say[why];again('[data-keep]');
      };
      redraw.now=focus=>{const at=el.scrollTop, name=el.querySelector('#saveName')?.value||'';el.innerHTML=page.html();el.scrollTop=at;if(note!=='Saved.')el.querySelector('#saveName').value=name;const f=el.querySelector(focus);f?.focus({preventScroll:true});f?.scrollIntoView({block:'nearest'});};
    }
  };
  return {tick,page};
}
