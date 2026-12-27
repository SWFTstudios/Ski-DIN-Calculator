/* The gallery: worlds other players built, to look through and ride. Everything here comes from src/gallery.js, which shows nothing the owner hasn't
   looked at. Anyone can look and ride. Sending one in needs an account. */
import {THEMES,decode,callRealm} from './realm.js';
import {thumb,count} from './realmbuilder.js';
const WHY={sexual:'Rude or sexual',bullying:'Bullying or hate',privacy:'Someone’s private details',mine:'I built this one',spam:'Spam or pretending to be someone',other:'Something else'};
const TABS={new:'Newest',rides:'Most ridden',mine:'Yours'}, STATE=['Waiting for us to look at it','In the gallery','Not in the gallery','Hidden while we check a report'];
const OFF='The gallery needs a signal. Try again when you have one.';
const SAYS={signed_out:'You’ve been signed out. Sign in on the Me tab and try again.',slow:'That was a lot at once. Wait a minute and try again.',held:'Your profile is on hold, so you can’t send worlds right now.',
  name:'That name can’t go in the gallery. Change it in the builder: no rude words, phone numbers, usernames or web addresses.',already:'You already sent this one.',taken:'Somebody already sent this very same world.',full:'That’s the most you can send for now. Try again tomorrow, or take an old one back.',missing:'That world is no longer there.',self:'That’s your own world.'};
/* app: {esc, run(r), shut(), ride(), call(method, path, body), user(), realm: the builder} */
export function makeGallery(app){
  const {esc}=app;let tab='new', list=[], page=0, more=false, sent=null, maker='', told='', ask=null, busy=false, page_=null, turn=0;
  const say=r=>SAYS[r.error]||'Something went wrong. Try again.';
  // Only worlds this version of the game can build. One made with newer pieces is left out until the page is refreshed.
  const open=l=>(l||[]).map(o=>({...o,w:decode(o.run)})).filter(o=>o.w);
  async function load(next){
    const mine=++turn, on=tab;if(on==='mine'&&!app.user()){busy=false;return draw();}busy=true;if(!next){list=[];page=0;more=false;}draw();
    try{
      const r=await app.call('GET',on==='mine'?'gallery/mine':`gallery?by=${on}&page=${next?page+1:0}`);if(mine!==turn)return;
      if(!r.ok)told=on==='mine'&&r.error==='signed_out'?'':r.status>=500?'The gallery isn’t open right now.':say(r);
      else if(on==='mine'){sent=open(r.worlds);maker=r.maker;}
      else{const had=new Set(list.map(o=>o.id));list=[...list,...open(r.worlds).filter(o=>!had.has(o.id))];page=next?page+1:0;more=r.more;}
    }catch{if(mine!==turn)return;told=OFF;}
    busy=false;draw();
  }
  const b=(what,id,text,o='')=>`<button data-gal="${what}" data-id="${esc(id)}" ${o}>${text}</button>`, rides=n=>n===1?'1 ride':n+' rides';
  const shape=(o,sub,buttons)=>`<li class="rlItem">${thumb(o.w)}<div><b>${esc(o.name)}</b><span>${sub}</span></div>${ask?.id===o.id?asking(o):`<div class="row">${buttons}</div>`}</li>`;
  const asking=o=>ask.what==='report'?`<form class="galAsk" data-id="${esc(o.id)}"><fieldset><legend>What’s wrong with it?</legend>${Object.entries(WHY).map(([k,v])=>`<label><input type="radio" name="why" value="${k}" required>${v}</label>`).join('')}</fieldset><label>Anything else? (optional)<textarea maxlength="300"></textarea></label><small>They won’t know it was you.</small><div class="row"><button class="main">Send report</button>${b('no',o.id,'Cancel','type="button"')}</div></form>`
    :ask.what==='send'?`<div class="galAsk"><p>We look at each world before anyone else sees it. Players will see its name and that <b>${esc(maker||'a made-up builder name')}</b> built it. They never see your real name or email.</p><div class="row">${b('sendYes',o.id,'Send it in','class="main"')}${b('no',o.id,'Cancel')}</div></div>`
    :`<div class="galAsk"><p>Take it out of the gallery? You keep your own copy.</p><div class="row">${b('backYes',o.id,'Take it out','class="main"')}${b('no',o.id,'Cancel')}</div></div>`;
  function yours(){
    if(!app.user())return `<p>To send a world in, you need an account. You have to be 13 or older. You can ride everything here without one.</p><a class="btn main" href="#me" data-leave>Sign in</a>`;
    const gone=new Set((sent||[]).map(o=>o.run)), rest=app.realm.all().filter(p=>!p.from&&!gone.has(p.run)).map(p=>({...p,w:decode(p.run)}));
    return `${sent?.length?`<h4>Sent in</h4><ul>${sent.map(o=>shape(o,`${STATE[o.state]}${o.state===1?' · '+rides(o.rides):''}`,o.state<2?b('back',o.id,o.state?'Take it out':'Take it back'):b('appeal',o.id,'Ask for another look'))).join('')}</ul>`:''}
      ${rest.length?`<h4>Send one in</h4><ul>${rest.map(o=>shape(o,`${THEMES[o.w.theme].name} · ${count(o.w)}`,b('send',o.id,'Send to the gallery','class="main"'))).join('')}</ul>`:busy?'':'<p>Build a world first. Then you can send it in from here.</p>'}`;
  }
  const inside=()=>`<div class="galTabs row" role="group" aria-label="Which worlds">${Object.entries(TABS).map(([k,v])=>`<button data-gal="tab" data-id="${k}" aria-pressed="${k===tab}">${v}</button>`).join('')}</div><p class="msg" role="status">${esc(told)}</p>
    ${tab==='mine'?yours():`${list.length?`<ul>${list.map(o=>shape(o,`By ${esc(o.maker)}<br>${THEMES[o.w.theme].name} · ${count(o.w)} · ${rides(o.rides)}`,b('ride',o.id,'Ride','class="main"')+(app.realm.mine(o.run)?'':b('keep',o.id,'Keep a copy'))+b('report',o.id,'Report'))).join('')}</ul>`:busy||told?'':'<p>No worlds here yet. Build one and be the first.</p>'}${more&&!busy?b('more','','Show more'):''}`}${busy?'<p>Loading…</p>':''}`;
  function draw(){
    if(!page_?.isConnected)return;const had=page_.contains(document.activeElement)&&document.activeElement.dataset, key=had&&[had.gal,had.id];page_.innerHTML=inside();
    if(!key)return;const all=[...page_.querySelectorAll('[data-gal]')];(all.find(x=>x.dataset.gal===key[0]&&x.dataset.id===key[1])||all.find(x=>x.dataset.id===key[1]))?.focus({preventScroll:true});
  }
  async function tell(method,path,body,done){if(busy)return;busy=true;try{const r=await app.call(method,path,body);told=r.ok?done:say(r);if(r.ok)ask=null;busy=false;return r.ok;}catch{told=OFF;busy=false;}}
  const DO={
    tab(id){tab=id;ask=null;return load();}, more:()=>load(true), no(){ask=null;}, report(id){ask={id,what:'report'};}, send(id){ask={id,what:'send'};}, back(id){ask={id,what:'back'};},
    async ride(id){
      const o=list.find(o=>o.id===id);callRealm(o.run,o.name);if(!await app.run(o.run)){told='That world couldn’t be opened.';return;}
      app.call('POST','gallery/ride',{id}).catch(()=>{});app.shut();app.ride();
    },
    keep(id){const o=list.find(o=>o.id===id);told=app.realm.keep({name:o.name,run:o.run})?`${o.name} is in Build a world now. Change your copy as you like.`:'You have the most worlds this device keeps. Remove one first.';},
    async sendYes(id){const p=app.realm.all().find(p=>p.id===id);if(p&&await tell('POST','gallery',{run:p.run,name:p.name},'Sent. It shows here once we’ve looked at it.'))await load();},
    async backYes(id){if(await tell('DELETE','gallery/'+id,undefined,'It’s out. You still have your own copy.'))await load();},
    appeal:id=>tell('POST','gallery/appeal',{id},'Thanks. We’ll take another look.')
  };
  return {menu:{title:'Rider worlds',note:()=>'Built by players',html:()=>`<p>Whole mountains built by other players. Pick one and ride it.</p><div id="parkPage" class="gallery">${inside()}</div>`,
    wire(root){
      page_=root.querySelector('#parkPage');told='';ask=null;
      page_.onclick=async e=>{const x=e.target.closest('[data-gal]');if(!x)return;e.stopPropagation();const {gal,id}=x.dataset;told='';await DO[gal](id);draw();if(ask)page_.querySelector('.galAsk input,.galAsk button')?.focus({preventScroll:true});};
      page_.onsubmit=async e=>{const f=e.target.closest('.galAsk');if(!f)return;e.preventDefault();e.stopPropagation();const id=f.dataset.id, was=f.querySelector('textarea').value, why=f.querySelector(':checked')?.value;if(await tell('POST','gallery/report',{id,reason:why,note:was},'Thanks for telling us. We’ll look at it.'))list=list.filter(o=>o.id!==id);draw();};
      load();
    }}};
}
