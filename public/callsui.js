/* Your phone on screen. It slides into view and shakes when somebody texts or calls. Tap it and you lift it up: a flip phone opens, a slide phone
   slides, a smartphone lights up, and the messages come in one at a time while they type. Also short scenes, and two pages in the pause menu,
   one with your phone and one with the side challenges. calls.js has what happens and when, wallet.js has the money.
   app: {esc, world(), saved(), put(c), keep(), save(), sheet(html), shut(), pause(on), page(name), phone(), hold(model), no(), hush(), voice(who,text)} */
import {DARES,PEOPLE,PHONES,beat,buy,calls,due,get,hat,makeWatch,nextMark,says,short,unread} from './calls.js';
import {cash,earn,own,owns,spend} from './wallet.js';
import {ink} from './ink.js';
export function makeCalls(app){
  const $=id=>document.getElementById(id), {esc}=app, buzz=$('buzz'), el=$('dareLine');
  let c=calls(app.saved()), watch=makeWatch(c), still=0, last=0, quietTo=0, said='', till=0, drawn=0, ringing='', playing=false, note='', was=0;
  app.put(c);if(!c.model)c.model=PHONES[app.phone()]?app.phone():'flip';
  const GAP=40, who=k=>PEOPLE[k], bucks=n=>'$'+n.toLocaleString('en-US'), pay=(n,why)=>earn(n,why);
  const line=t=>{if(el.textContent!==t)el.textContent=t;}, say=t=>{said=t;till=performance.now()+4500;};
  const hush=()=>{buzz.hidden=true;ringing='';};
  function status(p){
    const d=DARES[c.pin];if(!d)return '';const v=d.live(p), m=nextMark(c,c.pin), mine=c.dares[c.pin].best;
    return `${v>0?says(c.pin,v):d.title} · ${m?`${who(m[0])} ${says(c.pin,m[1])}`:`your best ${says(c.pin,mine)}`}`;
  }
  // Once a picture while you ride. Messages wait until you stand still, or roll out at the bottom, so nothing ever covers a jump.
  function tick(p){
    const hang=app.world().hang;if(hang&&!hang.phones){hang.phones=forSale;hang.buyPhone=get_;}
    if(app.no()){line('');hush();return;}
    const now=performance.now(), dt=Math.min(.25,(now-was)/1000), before=c.n.runs+c.n.lands+c.n.slams;was=now;let changed=false;
    for(const e of watch(p)){
      changed=true;if(e.pay)pay(e.pay,e.why);
      say(e.trick?`New trick. ${bucks(e.pay)} from Sal`:e.beat?`${says(e.dare,e.value)}. You beat ${who(e.beat)}, ${bucks(e.pay)}`:e.pay?`${says(e.dare,e.value)}. Your best yet, ${bucks(e.pay)}`:`${says(e.dare,e.value)}. Your best yet`);
    }
    if(changed)app.save();else if(c.n.runs+c.n.lands+c.n.slams!==before)app.keep();
    if(changed||now-drawn>120){drawn=now;line(now<till?said:p.done?'':status(p));}
    const quiet=p.v<(p.done?5:.4)&&p.surface==='snow'&&!p.rail&&!p.tumble&&!p.down&&!p.fix&&$('storyNews').hidden&&(p.done||p.going||p.foot)&&!app.world().hang?.talk&&!$('sheet').open; // nor over a menu, or in the middle of a chat at the base
    still=quiet?still+dt:0;if(!quiet){if(!buzz.hidden)hush();return;}
    if(still<1.6||now<quietTo||playing)return;
    if(app.hush?.())return; // nobody knows you in act one
    const b=due(c,p.done);if(!b)return;
    quietTo=now+GAP*1000;get(c,b,pay);if(c.owes&&b.id==='paid'&&spend(c.owes,'Paid Sal back'))c.owes=0;app.save();b.kind==='scene'?scene(b):ring(b);
  }
  const sender=b=>b.from||b.lines[0][0], face=k=>`<i class="mug" data-who="${k}" aria-hidden="true">${esc(who(k)[0])}</i>`;
  /* The handset, drawn in calls.css. The lid holds the screen and the base the keys. `shut` is how it sits in your pocket. */
  const handset=(screen,{shut=false,cls=''}={})=>`<div class="cell is-${c.model}${c.cracked?' cracked':''}${shut?' shut':''} ${cls}"><div class="keys" aria-hidden="true">${'<i></i>'.repeat(c.model==='slide'?20:12)}</div><div class="lid"><div class="glass">${screen}</div><div class="back" aria-hidden="true"><b></b></div></div></div>`;
  function ring(b){
    const call=b.kind==='call', k=sender(b), from=who(k);ringing=b.id;buzz.className=call?'call':'';
    buzz.innerHTML=`<button data-open aria-label="${call?`${esc(from)} is calling. Answer`:`Message from ${esc(from)}. Look at your phone`}"><span class="peek"><b>${call?`${esc(from)} is calling`:esc(from)}</b>${call?'Answer':esc(b.lines[0])}</span>${handset(`<div class="ringer">${face(k)}<b>${esc(from)}</b></div>`,{shut:true})}</button><button data-later>${call?'Decline':'Later'}</button>`;
    buzz.hidden=false;if(document.hasFocus())navigator.vibrate?.(call?[180,120,180]:60);
  }
  buzz.onclick=e=>{const b=beat(ringing), later=e.target.closest('[data-later]');if(!e.target.closest('button'))return;hush();if(!b||later)return;if(b.kind==='call'){read(b.id);scene(b);}else lift(sender(b));};
  const read=id=>{const g=c.got.find(g=>g.id===id);if(g&&!g.read){g.read=true;app.keep();}};

  /* A short scene: the mountain holds still, the camera drifts round you, and people talk. Next goes on, Skip or Back ends it. */
  function stage(html,look,done){
    hush();playing=true;document.body.classList.add('inScene');app.pause(true);app.sheet(html);
    $('sheet').addEventListener('close',()=>{app.voice?.();document.body.classList.remove('inScene');app.world()?.rest();done?.();playing=false;app.pause(false);},{once:true});
    app.world()?.rest(look);
  }
  const tall=()=>innerHeight>innerWidth;
  /* A line is [who, what, panel, more], see story.js. With panels the scene is a comic strip: each drawing pushes the one before it up, or along. */
  function scene(b){
    if(playing)return false;let i=-1;const call=b.kind==='call', prop=call?handset(`<div class="ringer">${face(sender(b))}<b>${esc(who(sender(b)))}</b><time>0:00</time></div>`):b.id==='crack'?handset('<div class="ringer"></div>',{cls:'dead'}):'';let after='';const inked=b.lines.some(l=>l[2]);
    stage(`<div class="scene${call?' onCall':''}${inked?' inked':''}"><button data-skipscene>Skip</button>${inked?'<div class="strip"></div>':`<div class="prop">${prop}</div>`}<div class="lines"><p><b></b><span></span></p>${b.pays?`<p class="cash" hidden>+${bucks(b.pays)}</p>`:''}<div class="picks" hidden></div><button data-on class="main">Next</button></div></div>`,{y:tall()?-.12:-.06},()=>{b.then?.();if(after)setTimeout(()=>app.page('texts'));});
    const sheet=$('sheet'), root=sheet.querySelector('.scene'), line=root.querySelector('.lines p'), [name,words]=line.children, on=root.querySelector('[data-on]'), picks=root.querySelector('.picks');
    const time=root.querySelector('time'), t0=performance.now(), tock=time&&setInterval(()=>{if(!time.isConnected){clearInterval(tock);return;}const s=Math.floor((performance.now()-t0)/1000);time.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},500);
    let shown='';const strip=root.querySelector('.strip'), draw=k=>{const f=document.createElement('figure');f.innerHTML=ink(k,calm.matches?1:3);strip.append(f);while(strip.children.length>3)strip.firstChild.remove();for(const o of strip.children)if(o!==f)o.querySelectorAll('.t1,.t2').forEach(g=>g.remove());};
    const next=()=>{
      do i++;while(i<b.lines.length&&b.lines[i][3]?.when&&b.show?.(b.lines[i])===false);
      if(i>=b.lines.length){after=b.go||'';app.shut();return;}
      const [w,t,panel]=b.lines[i], end=i===b.lines.length-1, pick=Array.isArray(t);
      if(panel&&panel!==shown)draw(shown=panel);
      root.classList.toggle('card',w==='card');root.classList.toggle('told',!w);
      name.textContent=PEOPLE[w]?who(w)+(call||w==='home'?', on the phone':''):'';words.textContent=pick?'':t;line.dataset.who=w;
      PEOPLE[w]&&!pick?app.voice?.(w,t,{phone:call||w==='home'}):app.voice?.();
      on.hidden=pick;picks.hidden=!pick;picks.innerHTML=pick?t.map((x,k)=>`<button data-pick="${k}">${esc(x)}</button>`).join(''):'';if(pick)picks.firstChild.focus({preventScroll:true});else if(picks.contains(document.activeElement)||document.activeElement===document.body)on.focus({preventScroll:true});
      on.textContent=end?b.next||(call?'Hang up':'Ride on'):'Next';
      if(end&&b.pays)root.querySelector('.cash').hidden=false;
    };
    on.onclick=next;picks.onclick=e=>{const k=e.target.closest('[data-pick]'), save=b.lines[i][3]?.save;if(!k)return;if(save)b.keep?.(save,+k.dataset.pick);next();};
    // Skip still stops at a choice that counts.
    root.querySelector('[data-skipscene]').onclick=()=>{const k=b.lines.findIndex((l,n)=>n>i&&l[3]?.save);if(b.lines[i][3]?.save)return;if(k>0){i=k-1;next();return;}after=b.go||'';app.shut();};
    const esc_=e=>{e.preventDefault();root.querySelector('[data-skipscene]').click();};sheet.addEventListener('cancel',esc_);sheet.addEventListener('close',()=>sheet.removeEventListener('cancel',esc_),{once:true}); // Back and Escape do what Skip does
    next();on.focus({preventScroll:true});return true;
  }

  /* Looking at your phone: one person's messages, oldest first. New ones come in while you watch. A tap on the screen hurries them along. */
  const LOTS=30, wait=t=>new Promise(r=>setTimeout(r,t)), calm=matchMedia('(prefers-reduced-motion: reduce)');
  const from=k=>c.got.filter(g=>{const b=beat(g.id);return b.kind!=='scene'&&sender(b)===k;});
  const people=()=>[...new Set([...c.got].reverse().map(g=>beat(g.id)).filter(b=>b.kind!=='scene').map(sender))];
  const latest=k=>{const g=from(k).at(-1), b=beat(g.id);return b.kind==='call'?'Call':g.reply!==undefined?b.replies[g.reply][1]:b.lines.at(-1);};
  const contacts=()=>{const all=people();return all.length?`<ul class="contacts">${all.map(k=>{const fresh=from(k).some(g=>!g.read);return `<li><button data-chat="${k}">${face(k)}<span><b>${esc(who(k))}</b><small>${esc(fresh?'New message':latest(k))}</small></span>${fresh?'<em aria-hidden="true"></em>':''}</button></li>`;}).join('')}</ul>`:'<p class="none">Nothing yet. Take a lap, somebody might notice.</p>';};
  function lift(k=''){
    if(playing)return false;let turn=0, hurry=false, then=null;
    stage(`<div class="lifted"><button data-away>Put it away</button>${handset('<div class="screen"></div>',{cls:'rise'})}</div>`,tall()?{y:-.3}:{x:-.2},()=>{turn++;if(then)setTimeout(then);});
    const root=$('sheet').querySelector('.lifted'), screen=root.querySelector('.screen'), live=n=>n===turn&&root.isConnected;
    const pause=async(ms,n)=>{for(let t=0;t<ms&&!hurry&&!calm.matches&&live(n);t+=60)await wait(60);return live(n);};
    const list=()=>{turn++;screen.innerHTML=`<header><b>Messages</b><span>${bucks(cash())}</span></header><div class="talk">${contacts()}</div>`;};
    async function chat(k){
      const n=++turn;screen.innerHTML=`<header><button data-list aria-label="All messages">‹</button>${face(k)}<b>${esc(who(k))}</b></header><div class="talk" role="log" aria-label="Messages with ${esc(who(k))}"></div><div class="say"></div>`;
      const talk=screen.querySelector('.talk'), foot=screen.querySelector('.say'), down=()=>{talk.scrollTop=talk.scrollHeight;};
      const put=(cls,html)=>{const p=document.createElement('p');p.className=cls;p.innerHTML=html;talk.append(p);down();return p;};
      const comes=async(text,first)=>{hurry=false;const p=put('dots','<i></i><i></i><i></i>');if(!await pause((first?900:500)+Math.min(1500,text.length*22),n))return false;p.className='pop';p.textContent=text;down();if(document.hasFocus())navigator.vibrate?.(12);return pause(350,n);};
      for(const g of from(k).slice(-LOTS)){
        const b=beat(g.id), fresh=!g.read;if(fresh&&b.kind==='text'){g.read=true;app.keep();}
        if(b.kind==='call'){put('note',`${g.read?'Call':'Missed call'} <button data-back="${b.id}">${g.read?'Hear it again':'Call back'}</button>`);continue;}
        if(fresh){let first=true;for(const t of b.lines){if(!await comes(t,first))return;first=false;}}else for(const t of b.lines)put('',esc(t));
        if(b.pays)put('sent',`${bucks(b.pays)} from ${esc(who(k))}`);
        if(!b.replies)continue;
        if(g.reply===undefined){
          foot.innerHTML=b.replies.map((r,i)=>`<button data-say="${i}">${esc(r[0])}</button>`).join('');down();
          const i=await new Promise(done=>{foot.onclick=e=>{const s=e.target.closest('[data-say]');if(s)done(+s.dataset.say);};});if(!live(n))return;
          foot.innerHTML='';foot.onclick=null;g.reply=i;app.save();put('me pop',esc(b.replies[i][0]));if(!await pause(500,n)||!await comes(b.replies[i][1],true))return;
          talk.tabIndex=-1;talk.focus({preventScroll:true});
        }else{put('me',esc(b.replies[g.reply][0]));put('',esc(b.replies[g.reply][1]));}
      }
    }
    root.onclick=e=>{
      const b=e.target.closest('button'), d=b?.dataset;if(!b){if(e.target===root)app.shut();else hurry=true;return;}
      if('away' in d)app.shut();else if('list' in d)list();else if(d.chat)chat(d.chat);
      else if(d.back){read(d.back);const it=beat(d.back);then=()=>scene(it);app.shut();}
    };
    if(k)setTimeout(()=>root.isConnected&&chat(k),calm.matches?0:650);else list();
    root.querySelector('[data-away]').focus({preventScroll:true});return true;
  }

  const shop=()=>`<ul class="phones">${Object.entries(PHONES).map(([k,p])=>{const mine=owns('phone:'+k)||k===c.model&&!c.cracked, price=p.price;return `<li><i class="shape is-${k}" aria-hidden="true"></i><span><b>${p.name}</b><small>${p.note}${!mine&&short(c,k,cash())?` You’d owe Sal ${bucks(short(c,k,cash()))}.`:''}</small></span>${k===c.model&&!c.cracked?'<em>Yours</em>':`<button data-buy="${k}" ${mine||short(c,k,cash())!==null?'':'disabled'}>${mine?'Use':bucks(price)}</button>`}</li>`;}).join('')}</ul>`;
  // Take one you own, or buy it. The shop at the base sells them too, through world.hang.
  function get_(id){if(owns('phone:'+id)){c.model=id;c.cracked=false;}else if(!buy(c,id,spend,cash()))return false;own('phone:'+id);app.hold(id);app.save();return true;}
  const forSale=()=>Object.entries(PHONES).map(([id,p])=>({id,name:p.name,price:p.price,note:p.note,mine:owns('phone:'+id)}));
  const pages={
    texts:{
      note:()=>{const n=unread(c);return n?`${n} new`:bucks(cash());},
      html:()=>`<p class="msg" role="alert">${esc(note)}</p>
        ${c.cracked?`<h3>Pick a new phone</h3><p>Yours is cracked. You have ${bucks(cash())}.</p>${shop()}`:''}
        <div class="myPhone is-${c.model}${c.cracked?' cracked':''}"><header><b>Messages</b><span>${bucks(cash())}</span></header>${contacts()}</div>
        ${c.cracked?'':`<h3>Your phone</h3>${shop()}`}<small>Cash is play money. You win it on the snow, and it can’t be bought.</small>`,
      wire(root,redraw){
        note='';hush();
        root.onclick=e=>{
          const b=e.target.closest('button');if(!b)return;const d=b.dataset;
          if(d.chat){app.shut();setTimeout(()=>lift(d.chat));}
          else if(d.buy){
            const had=owns('phone:'+d.buy);if(!get_(d.buy)){note='Not enough cash for that one yet.';redraw();return;}
            note=had?'':`${PHONES[d.buy].name}, yours. Hold it while you ride under Gear.`;redraw();
          }
        };
      }
    },
    dares:{
      note:()=>c.pin?DARES[c.pin].title:'',
      html:()=>`<p>Every local has a mark up. Beat one, on any hill, and the money’s yours.</p><p class="wallet">${bucks(cash())}</p>
        <ul class="dares">${Object.entries(DARES).map(([k,d])=>{const my=c.dares[k];return `<li><div><b>${d.title}</b><small>${d.how}</small></div>
          <ol>${d.marks.map(([w,v,p],i)=>`<li class="${i<my.tier?'ok':''}"><span>${who(w)}</span><b>${says(k,v)}</b><small>${i<my.tier?'Beaten':bucks(p)}</small></li>`).join('')}</ol>
          <footer><span>Your best: ${my.best?says(k,my.best):'none yet'}</span><button data-pin="${k}" ${c.pin===k?'aria-pressed="true"':'class="main"'}>${c.pin===k?'Stop':'Try it'}</button></footer></li>`;}).join('')}</ul>`,
      wire(root,redraw){root.onclick=e=>{const b=e.target.closest('[data-pin]');if(!b)return;const k=b.dataset.pin, off=c.pin===k;c.pin=off?'':k;app.keep();if(off)redraw();else app.shut();};}
    }
  };
  // The account has swapped the rider's data for a new copy: carry on in that one.
  const swap=()=>{const m=c.model;Object.assign(c,calls(app.saved()));c.model||=m;app.put(c);};
  // Something the story has people say, as a short scene. False when one is already playing.
  const talk=(lines,last,then,more)=>scene({kind:'scene',lines,next:last,then,...more});
  // The hat full of money at the end of act one, and off to pick a phone with it.
  const gift=()=>{if(hat(c,pay)){app.save();setTimeout(()=>app.page('texts'));}};
  return {tick,pages,swap,talk,gift,lift,crew(){c.n.over++;app.keep();},get state(){return c;}};
}
