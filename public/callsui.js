/* Your phone on screen. It slides into view and shakes when somebody texts or calls. Tap it and you lift it up: a flip phone opens, a slide phone
   slides, a smartphone lights up, and the messages come in one at a time while they type. Also short scenes, and two pages in the pause menu,
   one with your phone and one with the side challenges. While you ride, a text is a small card at the top, and only on open snow. calls.js has what happens and when, wallet.js has the money.
   app: {esc, world(), saved(), put(c), keep(), save(), sheet(html), shut(), pause(on), page(name), phone(), hold(model), drop(), the phone in your hand goes away, no(), hush(), voice(who,text),
   voices, the recordings of the story (voices.js), loud(), how loud the game is,
   pals(), the people from the mountain whose number you have (contacts.js), or null, and around(id), what is going on for them,
   far(), is the sound of your phone coming out of the real phone that steers, held(), is there one, fresh(), tell it something changed,
   clock(), the game's {day, hour, now} or null, go(run) to ride up there} */
import {BASIC,CHAT,CREW,DARES,FIRST,LATE,ON_TIME,PEOPLE,PHONES,answerTo,beat,buy,calls,doneOf,due,get,hat,linesOf,makeWatch,nextMark,planNow,reply,roomOf,says,senderOf as sender,short,unread} from './calls.js';
import {CASES,CHARMS,LOUD,charm,colorOf,inHand,lookOf,paint} from './phonekit.js';
import {makePhoneSound} from './phonesound.js';
import {cash,earn,lose,own,owns,spend} from './wallet.js';
import {ink} from './ink.js';
export function makeCalls(app){
  const $=id=>document.getElementById(id), {esc}=app, buzz=$('buzz'), el=$('dareLine');
  const clock=()=>app.clock?.()||null;
  let c=calls(app.saved()), watch=makeWatch(c,clock), still=0, open=0, slimTo=0, owed=null, quietTo=0, said='', till=0, drawn=0, ringing=null, playing=false, note='', was=0;
  app.put(c);
  // The phones that are yours: the one you use, unless it is broken, and any you bought.
  const have=id=>owns('phone:'+id)||id===c.model&&!c.cracked, mine=()=>Object.keys(PHONES).filter(have);
  // You come with one phone. When it breaks it is gone, out of your hand too. And the one in your hand is always one of yours.
  function settle(){
    if(!c.got.some(g=>g.id==='crack')&&!Object.keys(PHONES).some(k=>owns('phone:'+k)))c.model=FIRST;c.model||=FIRST;
    if(c.cracked){lose('phone:'+c.model);app.drop?.();}else if(!have(app.phone()))app.hold(c.model,inHand(c.kit,c.model));
  }
  settle();
  // Your phone's own sounds come out of the real one when it is listening. What you try out in the menu is always here.
  const far=()=>!!app.far?.(), held=()=>!!app.held?.(), fresh=()=>app.fresh?.();
  const snd=makePhoneSound({volume:()=>far()&&!document.querySelector('#sheet .menuPage')?'off':app.loud?.()||'mid',mode:()=>c.kit.loud});for(const e of ['pointerup','keydown'])addEventListener(e,()=>snd.wake(),{capture:true});
  const tone=()=>c.kit.ring||c.model;
  const TINTS=['#c2542d','#2d7fb8','#7a4fc0','#2f8a55','#b03a6b','#8a6a1f','#3f5f8a'];
  const GAP=40, who=k=>PEOPLE[k], bucks=n=>'$'+n.toLocaleString('en-US'), pay=(n,why)=>earn(n,why);
  const line=t=>{if(el.textContent!==t)el.textContent=t;}, say=t=>{said=t;till=performance.now()+4500;};
  const hush=()=>{if(ringing?.call)snd.hush();const was=ringing;buzz.hidden=true;ringing=null;slimTo=0;if(was)fresh();};
  const planLine=()=>{const p=planNow(c,clock());if(!p)return '';const {run,place}=p.b.meet, w=nameOf(roomOf(p.b));return app.world().currentRun()===run?`${w} · ${p.text}${p.far?' · '+p.far:''}`:`${w} ${p.b.in?'are':'is'} waiting at ${place}`;};
  function status(p){
    const d=DARES[c.pin];if(!d||c.plan&&!(d.live(p)>0))return planLine();const v=d.live(p), m=nextMark(c,c.pin), mine=c.dares[c.pin].best;
    return `${v>0?says(c.pin,v):d.title} · ${m?`${who(m[0])} ${says(c.pin,m[1])}`:`your best ${says(c.pin,mine)}`}`;
  }
  // Once a picture while you ride. A call or a scene waits until you stand still, or roll out at the bottom. A text can come on the way down too, as a small
  // card over open snow: never in the air, on a rail, in a press or just before a jump. If you leave it, your phone comes out the next time you stop.
  const clear=p=>p.surface==='snow'&&!p.rail&&!p.tumble&&!p.down&&!p.fix&&!p.loaded&&(p.going||p.foot)&&!p.done&&$('storyNews').hidden&&!$('sheet').open&&!app.world().atlas?.()?.course.features?.some(f=>f.s-p.s<Math.max(12,p.v*3)&&(f.end?f.s+Math.min(f.end,60):f.s)>p.s);
  function tick(p){
    const hang=app.world().hang;if(hang&&!hang.phones){hang.phones=forSale;hang.buyPhone=get_;}
    if(app.no()){line('');hush();return;}
    const now=performance.now(), dt=Math.min(.25,(now-was)/1000), before=c.n.runs+c.n.lands+c.n.slams;was=now;let changed=false;
    for(const e of watch(p,app.world().currentRun())){
      changed=true;if('step' in e)continue;if(e.met){const b=beat(e.met), [w,t]=doneOf(b)[0];pay(e.pay,e.why);owed={room:roomOf(b),who:w,text:t,at:now+1500};quietTo=now+GAP*1000;continue;}if(e.pay)pay(e.pay,e.why);
      say(e.trick?`New trick. ${bucks(e.pay)} from Sal`:e.beat?`${says(e.dare,e.value)}. You beat ${who(e.beat)}, ${bucks(e.pay)}`:e.pay?`${says(e.dare,e.value)}. Your best yet, ${bucks(e.pay)}`:`${says(e.dare,e.value)}. Your best yet`);
    }
    if(changed)app.save();else if(c.n.runs+c.n.lands+c.n.slams!==before)app.keep();
    if(changed||now-drawn>120){drawn=now;line(now<till?said:p.done?'':status(p));}
    const quiet=p.v<(p.done?5:.4)&&p.surface==='snow'&&!p.rail&&!p.tumble&&!p.down&&!p.fix&&$('storyNews').hidden&&(p.done||p.going||p.foot)&&!app.world().hang?.talk&&!$('sheet').open; // nor over a menu, or in the middle of a chat at the base
    still=quiet?still+dt:0;open=!quiet&&clear(p)?open+dt:0;
    if(slimTo){if(now>slimTo||p.surface!=='snow'||p.rail||p.tumble)hush();else return;}
    if(!quiet&&!buzz.hidden&&!(p.v<6&&clear(p)))hush(); // rolling slowly off a slope doesn't hang up on anybody
    if(still<1.6&&open<1.2||playing||!buzz.hidden||app.hush?.())return; // nobody knows you in act one
    if(owed&&now>owed.at){const o=owed;if(quiet){owed=null;if(waits(o))ring(o);}else if(!o.shown){o.shown=true;slim(o);}return;}
    if(now<quietTo)return;
    const t=clock(), b=due(c,p.done,t,!quiet);if(!b){if(!c.cracked)friend(quiet);return;}
    if(b.id==='crack'&&app.early?.())return; // it breaks in the competition, not before
    quietTo=now+GAP*1000;get(c,b,pay,t);if(c.cracked)settle();if(c.owes&&b.id==='paid'&&spend(c.owes,'Paid Sal back'))c.owes=0;app.save();
    if(b.kind==='scene')scene(b);else{const [w,text]=linesOf(b)[0], o={call:b.kind==='call'&&b,room:roomOf(b),who:b.note?'':w,text:b.note||text,at:now+6000};if(quiet)ring(o);else{owed=o;o.shown=true;slim(o);}}
  }
  /* People from the mountain write too (contacts.js), whenever nobody from the story has anything to say. Their chats are called 'pal:' and who it is. */
  const pals=()=>app.pals?.()||null, palOf=k=>k.startsWith('pal:')?k.slice(4):'', news=()=>unread(c)+(pals()?.unread()||0);
  function friend(quiet){const m=pals()?.due(app.around);if(!m)return;quietTo=performance.now()+GAP*1000;const o={room:'pal:'+m.id,who:'',text:m.text,at:performance.now()+6000,pal:m.id};if(quiet)ring(o);else{owed=o;o.shown=true;slim(o);}}
  const waits=o=>o.pal?pals()?.rooms().find(r=>r.id===o.pal)?.unread:unread(c,o.room);
  // A chat is one person, or the crew's.
  const nameOf=k=>k==='crew'?CHAT:palOf(k)?pals()?.name(palOf(k))||'':who(k);
  const face=k=>k==='crew'?`<i class="mug duo" aria-hidden="true">${['pip','juno'].map(k=>`<i data-who="${k}">${esc(who(k)[0])}</i>`).join('')}</i>`:`<i class="mug" ${palOf(k)?`style="--who:${TINTS[[...k].reduce((n,x)=>n*31+x.charCodeAt(0)>>>0,7)%TINTS.length]}"`:`data-who="${k}"`} aria-hidden="true">${esc(nameOf(k)[0]||'')}</i>`;
  /* The handset, drawn in calls.css. The lid holds the screen and the base the keys. `shut` is how it sits in your pocket. */
  const wrap=(k=c.kit)=>k.case?` cased art-${CASES[k.case].art}`:'';
  const handset=(screen,{shut=false,cls='',k=c.kit,model=c.model}={})=>`<div class="cell is-${model}${c.cracked?' cracked':''}${shut?' shut':''}${wrap(k)} ${cls}" style="${paint(k,model)}"><div class="keys" aria-hidden="true">${'<i></i>'.repeat(model==='slide'?20:12)}</div><div class="lid"><div class="glass">${screen}</div><div class="back" aria-hidden="true"><b></b></div></div>${charm(k.charm)}</div>`;
  function ring(o){
    const call=!!o.call, from=nameOf(o.room), words=(o.room==='crew'&&o.who&&!call?who(o.who)+': ':'')+o.text;ringing=o;slimTo=0;buzz.className=call?'call':'';
    const label=call?`${esc(from)} is calling. Answer`:`Message from ${esc(from)}. Look at your phone`;
    buzz.innerHTML=`<button data-open aria-label="${label}"><span class="peek"><b>${call?`${esc(from)} is calling`:esc(from)}</b>${call?'':esc(words)}</span>${handset(`<div class="ringer">${face(o.room)}<b>${esc(from)}</b></div>`,{shut:true})}</button>${call?'<div class="callBtns"><button data-later>Decline</button><button data-open>Answer</button></div>':'<button data-later>Later</button>'}`;
    if(call)snd.ring(tone(),()=>{if(ringing===o)hush();});else snd.text(tone());
    buzz.hidden=false;fresh();if(document.hasFocus())navigator.vibrate?.(call?[180,120,180]:60);
  }
  // On the way down: who and what, gone again by itself.
  function slim(o){
    const from=nameOf(o.room);ringing=o;snd.text(tone(),true);buzz.className='slim';slimTo=performance.now()+5000;
    buzz.innerHTML=`<button data-open aria-label="Message from ${esc(from)}. Stop and look at your phone">${face(o.room)}<span><b>${esc(from)}</b><small>${esc((o.room==='crew'&&o.who?who(o.who)+': ':'')+o.text)}</small></span></button>`;
    buzz.hidden=false;fresh();if(document.hasFocus())navigator.vibrate?.(40);
  }
  buzz.onclick=e=>{const o=ringing, later=e.target.closest('[data-later]');if(!e.target.closest('button'))return;hush();owed=null;if(!o||later)return;if(o.call){read(o.call.id);snd.pick();scene(o.call);}else lift(o.room);};
  const read=id=>{const g=c.got.find(g=>g.id===id);if(g&&!g.read){g.read=true;app.keep();}};

  /* A short scene: the mountain holds still, the camera drifts round you, and people talk. Next goes on, Skip or Back ends it. */
  function stage(html,look,done){
    const watch=new MutationObserver(fresh);watch.observe($('sheet'),{childList:true,subtree:true,characterData:true});
    hush();playing=true;document.body.classList.add('inScene');app.pause(true);app.sheet(html);
    $('sheet').addEventListener('close',()=>{watch.disconnect();line2=lifted=null;app.voice?.();document.body.classList.remove('inScene');app.world()?.rest();done?.();playing=false;app.pause(false);fresh();},{once:true});
    app.world()?.rest(look);
  }
  let line2=null, lifted=null, room='';const tall=()=>innerHeight>innerWidth; // the call going on, and the phone you are looking at, for the real one
  /* A line is [who, what, panel, more], see story.js. With panels the scene is a comic strip: each drawing pushes the one before it up, or along. */
  function scene(b){
    if(playing)return false;let i=-1;const call=b.kind==='call', prop=call?handset(`<div class="ringer">${face(sender(b))}<b>${esc(who(sender(b)))}</b><time>0:00</time><div class="wave" aria-hidden="true">${'<i></i>'.repeat(9)}</div></div>`):b.id==='crack'?handset('<div class="ringer"></div>',{cls:'dead'}):'';let after='';const inked=b.lines.some(l=>l[2]);
    stage(`<div class="scene${call?' onCall':''}${inked?' inked':''}"><button data-skipscene>Skip</button>${inked?'<div class="strip"></div>':`<div class="prop">${prop}</div>`}<div class="lines"><p><b></b><span></span></p>${b.pays?`<p class="cash" hidden>+${bucks(b.pays)}</p>`:''}<div class="picks" hidden></div><button data-on class="main">Next</button></div></div>`,{y:tall()?-.12:-.06},()=>{line_++;snd.quiet();if(call)snd.bye();b.then?.();if(after)setTimeout(()=>app.page('texts'));});
    const sheet=$('sheet'), root=sheet.querySelector('.scene'), line=root.querySelector('.lines p'), [name,words]=line.children, on=root.querySelector('[data-on]'), picks=root.querySelector('.picks');
    const time=root.querySelector('time'), t0=performance.now(), tock=time&&setInterval(()=>{if(!time.isConnected){clearInterval(tock);return;}const s=Math.floor((performance.now()-t0)/1000);time.textContent=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');},500);
    let shown='';const strip=root.querySelector('.strip'), draw=k=>{const f=document.createElement('figure');f.innerHTML=ink(k,calm.matches?1:3);strip.append(f);while(strip.children.length>3)strip.firstChild.remove();for(const o of strip.children)if(o!==f)o.querySelectorAll('.t1,.t2').forEach(g=>g.remove());};
    // The line, out loud. Somebody on the phone with no recording of it still sounds like somebody on the phone.
    let line_=0;const speak=(w,t)=>{
      const mine=++line_, dim=call||w==='home', talks=root.classList;snd.quiet();talks.remove('talking');if(!w){app.voice?.();return;}talks.toggle('talking',dim);
      if(call)listen();const heard=call&&far()?Promise.race([new Promise(ok=>{line2.heard=n=>{if(n===mine)ok();};}),wait(14000)]):0;
      const said=app.voice?.(w,t,{phone:dim})||wait(1600+t.length*45);said.then?.(()=>{if(mine===line_)talks.remove('talking');});
      // With a phone in your hand nobody has to press Next: they talk on, and wait where it is your turn.
      if(call)Promise.all([said,heard]).then(()=>wait(500)).then(()=>{if(mine===line_&&root.isConnected&&held()&&!last(i))next();});
      if(call)Promise.race([app.voices?.ready(w)||wait(0),wait(1500)]).catch(()=>null).then(f=>{if(mine===line_&&root.isConnected&&!f?.[0]?.(t)&&!far())snd.murmur(w,t);});
    };
    const last=n=>!b.lines.some((l,k)=>k>n&&!(l[3]?.when&&b.show?.(l)===false));
    if(call)line2={key:'call:'+b.id+t0,room:sender(b),t0,log:[],heard:null,get n(){return line_;},get say(){return line2.log.at(-1);},root};
    const next=()=>{
      do i++;while(i<b.lines.length&&b.lines[i][3]?.when&&b.show?.(b.lines[i])===false);
      if(i>=b.lines.length){after=b.go||'';app.shut();return;}
      const [w,t,panel]=b.lines[i], end=last(i), pick=Array.isArray(t);
      if(panel&&panel!==shown)draw(shown=panel);
      root.classList.toggle('card',w==='card');root.classList.toggle('told',!w);
      name.textContent=PEOPLE[w]?who(w)+(w!=='you'&&(call||w==='home')?', on the phone':''):'';words.textContent=!pick?t:call&&held()?'Answer on your phone':'';if(call&&!pick)line2.log.push([w,t]);line.dataset.who=w;
      speak(PEOPLE[w]&&!pick?w:'',t);
      on.hidden=pick;picks.hidden=!pick;picks.innerHTML=pick?t.map((x,k)=>`<button data-pick="${k}">${esc(x)}</button>`).join(''):'';if(pick)picks.firstChild.focus({preventScroll:true});else if(picks.contains(document.activeElement)||document.activeElement===document.body)on.focus({preventScroll:true});
      on.textContent=end?b.next||(call?'Hang up':'Ride on'):'Next';
      if(end&&b.pays)root.querySelector('.cash').hidden=false;
    };
    on.onclick=next;picks.onclick=e=>{const k=e.target.closest('[data-pick]'), save=b.lines[i][3]?.save;if(!k)return;if(save)b.keep?.(save,+k.dataset.pick);if(call)line2.log.push(['you',k.textContent]);next();};
    // Skip still stops at a choice that counts.
    root.querySelector('[data-skipscene]').onclick=()=>{const k=b.lines.findIndex((l,n)=>n>i&&l[3]?.save);if(b.lines[i][3]?.save)return;if(k>0){i=k-1;next();return;}after=b.go||'';app.shut();};
    const esc_=e=>{e.preventDefault();root.querySelector('[data-skipscene]').click();};sheet.addEventListener('cancel',esc_);sheet.addEventListener('close',()=>sheet.removeEventListener('cancel',esc_),{once:true}); // Back and Escape do what Skip does
    next();on.focus({preventScroll:true});return true;
  }

  /* Looking at your phone: one person's messages, oldest first. New ones come in while you watch. A tap on the screen hurries them along. */
  const LOTS=30, wait=t=>new Promise(r=>setTimeout(r,t)), calm=matchMedia('(prefers-reduced-motion: reduce)');
  const from=k=>c.got.filter(g=>{const b=beat(g.id);return b.kind!=='scene'&&roomOf(b)===k;});
  const rooms=()=>[...new Set([...c.got].sort((a,b)=>b.at-a.at).map(g=>beat(g.id)).filter(b=>b.kind!=='scene').map(roomOf))];
  // The game's own time, like 7:40 am. Nothing where time stands still.
  const oclock=h=>{const m=Math.floor(h*60)%1440, x=Math.floor(m/60);return `${x%12||12}:${String(m%60).padStart(2,'0')} ${x<12?'am':'pm'}`;}, now_=()=>{const t=clock();return t?oclock(t.hour):'';};
  const stamp=g=>{const t=clock();return !g.m?'':t&&t.day===g.day?oclock(g.hour):`Day ${g.day}`;};
  const latest=k=>{const g=from(k).at(-1), b=beat(g.id);if(b.kind==='call')return g.read?'Call':'Missed call';const [w,t]=(!g.read?linesOf(b)[0]:g.paid?g.told?doneOf(b).at(-1):doneOf(b)[0]:g.reply!==undefined?answerTo(b,g.reply).at(-1):linesOf(b).at(-1));return (k==='crew'?who(w)+': ':'')+t;};
  const palRow=r=>`<li class="${r.unread?'fresh':''}"><button data-chat="pal:${esc(r.id)}">${face('pal:'+r.id)}<span><b translate="no">${esc(r.name)}</b><small>${esc(r.latest)}</small></span><span class="when">${r.unread?`<em aria-label="${r.unread} new">${r.unread}</em>`:''}</span></button></li>`;
  const contacts=()=>{const all=rooms(), mates=c.cracked?[]:pals()?.rooms()||[];return all.length||mates.length?`<ul class="contacts">${all.map(k=>{const n=unread(c,k);return `<li class="${n?'fresh':''}"><button data-chat="${k}">${face(k)}<span><b>${esc(nameOf(k))}</b><small>${esc(latest(k))}</small></span><span class="when">${stamp(from(k).at(-1))}${n?`<em aria-label="${n} new">${n}</em>`:''}</span></button></li>`;}).join('')}${mates.map(palRow).join('')}</ul>`:`<p class="none">${c.cracked?'The screen is gone. Pick a new phone first.':'Nobody has your number yet. Take a lap, somebody might notice.'}</p>`;};
  const bar=()=>`<div class="bar"><span>${now_()||'STEEZ!'}</span><i aria-hidden="true"></i></div>`;
  function lift(k=''){
    if(playing)return false;let turn=0, hurry=false, then=null;const was_=c.model;snd.open(was_);if(c.kit.charm==='bell')snd.jingle();
    stage(`<div class="lifted"><button data-away>Put it away</button>${handset('<div class="screen"></div>',{cls:'rise'})}</div>`,tall()?{y:-.3}:{x:-.2},()=>{turn++;snd.open(was_,true);if(then)setTimeout(then);});
    const root=$('sheet').querySelector('.lifted'), screen=root.querySelector('.screen'), live=n=>n===turn&&root.isConnected;
    const pause=async(ms,n)=>{for(let t=0;t<ms&&!hurry&&!calm.matches&&live(n);t+=60)await wait(60);return live(n);};
    lifted=root;const list=()=>{turn++;room='';screen.innerHTML=`${bar()}<header><b>Messages</b><span>${bucks(cash())}</span></header><div class="talk">${contacts()}</div>`;};
    async function chat(k){
      const n=++turn, group=k==='crew';room=k;screen.innerHTML=`${bar()}<header><button data-list aria-label="All messages">‹</button>${face(k)}<b>${esc(nameOf(k))}${group?`<small>${esc(CREW.map(who).join(', '))}, you</small>`:''}</b></header><div class="talk${group?' group':''}" role="log" aria-label="Messages with ${esc(nameOf(k))}"></div><div class="say"></div>`;
      const talk=screen.querySelector('.talk'), foot=screen.querySelector('.say'), down=()=>{talk.scrollTop=talk.scrollHeight;};
      let by='';const put=(cls,html,w='')=>{const p=document.createElement('p');p.className=cls;if(group&&w){p.dataset.who=w;if(w!==by)html=`<b>${esc(who(w))}</b>`+html;}by=w;p.innerHTML=html;talk.append(p);down();return p;};
      const comes=async([w,text],first)=>{
        hurry=false;const was=by, p=put('dots','<i></i><i></i><i></i>',w);if(!await pause((first?900:500)+Math.min(1500,text.length*22),n))return false;
        p.remove();by=was;put('pop',esc(text),w);snd.pop(c.model);if(document.hasFocus())navigator.vibrate?.(12);return pause(350,n);
      };
      const all=async(lines,fresh)=>{let first=true;for(const l of lines){if(!fresh)put('',esc(l[1]),l[0]);else if(!await comes(l,first))return false;first=false;}return true;};
      if(palOf(k)){
        const id=palOf(k), book=pals(), all_=book.lines(id);if(!all_.length)put('note','You swapped numbers. They will write to you soon.');
        for(const m of all_){
          if(!m.read){book.read(id);if(!await comes(['',m.text],true))return;}else put('',esc(m.text));
          if(m.you){put('me',esc(m.you));put('',esc(m.back));continue;}
          if(m!==all_.at(-1))continue;
          foot.innerHTML=m.replies.map((r,i)=>`<button data-say="${i}">${esc(r)}</button>`).join('');down();
          const i=await new Promise(done=>{foot.onclick=e=>{const s=e.target.closest('[data-say]');if(s)done(+s.dataset.say);};});if(!live(n))return;
          foot.innerHTML='';foot.onclick=null;const back=book.reply(id,i);put('me pop',esc(m.replies[i]));snd.sent(c.model);if(c.model==='smart')put('got','Delivered');if(!await pause(500,n)||!await comes(['',back],true))return;
          if(book.waiting===id)put('note',`${esc(nameOf(k))} is looking out for you at the base.`);talk.tabIndex=-1;talk.focus({preventScroll:true});
        }
        if(!foot.innerHTML){foot.innerHTML='<button data-gone>Remove from your phone</button>';foot.onclick=e=>{const b=e.target.closest('[data-gone]');if(!b)return;if(b.dataset.gone!=='sure'){b.dataset.gone='sure';b.textContent='Yes, remove them';return;}foot.onclick=null;book.remove(id);list();};}
        return;
      }
      let day=0, hour=-9;
      for(const g of from(k).slice(-LOTS)){
        const b=beat(g.id), fresh=!g.read, end=g.paid&&!g.told;if(fresh&&b.kind==='text'){g.read=true;app.keep();}
        if(g.m&&(g.day!==day||g.hour-hour>1)){put('note time',`Day ${g.day}, ${oclock(g.hour)}`);day=g.day;hour=g.hour;}
        if(b.kind==='call'){put('note',`${g.read?'Call':'Missed call'} <button data-back="${b.id}">${g.read?'Hear it again':'Call back'}</button>`);continue;}
        if(b.note)put('note',esc(b.note));
        if(!await all(linesOf(b),fresh))return;
        if(b.pays)put('sent',`${bucks(b.pays)} from ${esc(nameOf(k))}`);
        if(!b.replies)continue;
        if(g.reply===undefined&&b.meet&&(c.plan||g!==from(k).at(-1)))continue; // an old plan nobody answered, or you have one on already
        if(g.reply===undefined&&!g.paid){
          foot.innerHTML=b.replies.map((r,i)=>`<button data-say="${i}">${esc(r[0])}</button>`).join('');down();
          const i=await new Promise(done=>{foot.onclick=e=>{const s=e.target.closest('[data-say]');if(s)done(+s.dataset.say);};});if(!live(n))return;
          foot.innerHTML='';foot.onclick=null;reply(c,g,i,clock());app.save();put('me pop',esc(b.replies[i][0]));snd.sent(c.model);if(c.model==='smart')put('got','Delivered');if(!await pause(500,n)||!await all(answerTo(b,i),true))return;
          talk.tabIndex=-1;talk.focus({preventScroll:true});
        }else if(g.reply!==undefined){put('me',esc(b.replies[g.reply][0]));await all(answerTo(b,g.reply),false);}
        if(g.paid){if(end){g.told=true;app.keep();}if(!await all(doneOf(b),end))return;put('sent',`${bucks(g.paid)}${g.paid<ON_TIME?', a bit late':''}`);}
      }
      const p=planNow(c,clock());if(p&&roomOf(p.b)===k){put('note plan',plan());if(app.world().currentRun()!==p.b.meet.run)foot.innerHTML=`<button data-go="${p.b.meet.run}">Ride up to ${esc(p.b.meet.place)}</button>`;down();}
    }
    root.onclick=e=>{
      const b=e.target.closest('button'), d=b?.dataset;if(b&&!('away' in d)&&!d.say)snd.key(c.model);if(!b){if(e.target===root)app.shut();else hurry=true;return;}
      if('away' in d)app.shut();else if('list' in d)list();else if(d.chat)chat(d.chat);
      else if(d.go){b.textContent='Riding up…';app.go(d.go).then(ok=>{if(!ok&&b.isConnected)b.textContent='Couldn’t load that hill. Try again';});}
      else if(d.back){read(d.back);const it=beat(d.back);then=()=>scene(it);app.shut();}
    };
    if(k)setTimeout(()=>root.isConnected&&chat(k),calm.matches?0:650);else list();
    root.querySelector('[data-away]').focus({preventScroll:true});return true;
  }

  // What you said yes to, with every step and how far along it is.
  const plan=()=>{const p=planNow(c,clock());return !p?'':`<b>Meet at ${esc(p.b.meet.place)}</b>${p.b.meet.steps.map(([t,of],i)=>`<span class="${c.plan.did[i]>=of?'ok':''}">${c.plan.did[i]>=of?'✓':'○'} ${esc(t)}${of>1?` (${c.plan.did[i]} of ${of})`:''}</span>`).join('')}${c.plan.m&&!p.late?`<small>Before ${oclock((c.plan.m+LATE*60)/60%24)}</small>`:p.late?'<small>You’re late, but they’re still there</small>':''}`;};
  const shop=()=>`<ul class="phones">${Object.entries(PHONES).map(([k,p])=>{const mine=have(k), price=p.price;return `<li><i class="shape is-${k}" aria-hidden="true"></i><span><b>${p.name}</b><small>${p.note}${!mine&&short(c,k,cash())?` You’d owe Sal ${bucks(short(c,k,cash()))}.`:''}${c.cracked&&!mine&&!BASIC.includes(k)?' Way out of reach for now.':''}</small></span>${k===c.model&&!c.cracked?'<em>Yours</em>':`<button data-buy="${k}" ${mine||short(c,k,cash())!==null?'':'disabled'}>${mine?'Use':bucks(price)}</button>`}</li>`;}).join('')}</ul>`;
  // Take one you own, or buy it. The shop at the base sells them too, through world.hang.
  function get_(id){if(have(id)){c.model=id;c.cracked=false;}else if(!buy(c,id,spend,cash()))return false;own('phone:'+id);quietTo=0;app.hold(id,inHand(c.kit,id));app.save();return true;}
  const forSale=()=>Object.entries(PHONES).filter(([id])=>!c.cracked||BASIC.includes(id)||have(id)).map(([id,p])=>({id,name:p.name,price:p.price,note:p.note,mine:have(id)}));
  let trying=null, keep_='';const mini=(k,m,id)=>`<i class="mini">${handset('',{k:{...k,case:id,charm:''},model:m,cls:'turned'})}</i>`;
  const pages={
    texts:{
      note:()=>{const n=news();return n?`${n} new`:bucks(cash());},
      html:()=>`<p class="msg" role="alert">${esc(note)}</p>
        ${c.cracked?`<h3>Pick a new phone</h3><p>Yours is cracked. You have ${bucks(cash())}.</p>${shop()}`:''}
        ${c.plan?`<div class="planned">${plan()}<footer>${app.world().currentRun()===beat(c.plan.id).meet.run?'':`<button class="main" data-go="${beat(c.plan.id).meet.run}">Ride up there</button>`}<button data-off>Call it off</button></footer></div>`:''}
        <div class="myPhone is-${c.model}${c.cracked?' cracked':''}${wrap()}" style="${paint(c.kit,c.model)}"><header><b>Messages</b><span>${now_()}</span></header>${contacts()}</div>
        ${c.cracked?'':`<h3>Your phone</h3>${shop()}`}<small>Cash is play money. You win it on the snow, and it can’t be bought.</small>`,
      wire(root,redraw){
        note='';hush();
        root.onclick=e=>{
          const b=e.target.closest('button');if(!b)return;const d=b.dataset;
          if(d.chat){app.shut();setTimeout(()=>lift(d.chat));}
          else if(d.go){b.textContent='Riding up…';app.go(d.go).then(ok=>{if(!ok&&root.isConnected){note='Couldn’t load that hill. Check your signal and try again.';redraw();}});}
          else if('off' in d){c.plan=null;app.save();redraw();}
          else if(d.buy){
            const had=have(d.buy), broken=c.cracked;if(!get_(d.buy)){note='Not enough cash for that one yet.';redraw();return;}
            const b=broken&&!app.hush?.()&&due(c,false,clock());if(b&&b.any){get(c,b,pay,clock());app.save();app.shut();setTimeout(()=>scene(b));return;} // Pip wants to put a number in it
            snd.open(d.buy);note=had?'':`${PHONES[d.buy].name}, yours. Colors, cases and rings are under Make it yours.`;redraw();
          }
        };
      }
    },
    // Colors, chat styles, cases, keychains and rings. What you have not bought you can still look at: it goes on the picture, and Buy puts it on for real.
    kit:{
      note:()=>PHONES[c.model].name,
      html:()=>{
        if(c.cracked)return '<p>Yours is cracked. Pick a new phone under Messages first.</p>';
        const k={...c.kit,...trying}, m=c.model, p=PHONES[m], mine=(type,id)=>!id||owns(`${type}:${id}`), t=trying&&Object.entries(trying)[0], what=t&&(t[0]==='case'?CASES:CHARMS)[t[1]];
        const pick=(key,title,opts,on)=>`<fieldset class="picker${key==='color'?'':' roomy'}"><legend>${title}</legend><div>${opts.map(([id,name,pic,more=''])=>`<button data-put="${key}" data-id="${id}" aria-pressed="${id===on}">${pic}<span>${name}</span>${more?`<small>${more}</small>`:''}</button>`).join('')}</div></fieldset>`;
        const price=(type,x,id)=>mine(type,id)?id?'Yours':'':bucks(x.price), screen=`<div class="screen">${bar()}<header>${face('pip')}<b>Pip</b></header><div class="talk"><p>Ride with us</p><p class="me">First chair?</p><p>Bring snacks</p></div></div>`;
        return `<div class="vanity">${handset(screen,{k})}${handset('',{k:{...k,charm:''},cls:'turned'})}</div><p class="msg" role="status">${esc(note)}</p>
          ${what?`<div class="planned"><b>${what.name}</b><footer><button class="main" data-get="${t[0]}:${t[1]}" ${cash()<what.price?'disabled':''}>Buy it for ${bucks(what.price)}</button><button data-back_>Put it back</button></footer>${cash()<what.price?`<small>You have ${bucks(cash())}. Side challenges pay.</small>`:''}</div>`:''}
          ${pick('color','Color',Object.entries(p.colors).map(([id,x])=>[id,x[0],`<i class="dot" style="background:linear-gradient(135deg,${x[1]} 55%,${x[2]})"></i>`]),colorOf(k,m))}
          ${pick('look','Chat style',Object.entries(p.looks).map(([id,x])=>[id,x.name,`<i class="duo2" style="background:${x.bg}"><i style="background:${x.a===x.bg?x.fg:x.a}"></i><i style="background:${x.b}"></i></i>`]),lookOf(k,m))}
          ${pick('case','Case',[['','None',mini(k,m,'')],...Object.entries(CASES).map(([id,x])=>[id,x.name,mini(k,m,id),price('case',x,id)])],k.case)}
          ${pick('charm','Keychain',[['','None',''],...Object.entries(CHARMS).map(([id,x])=>[id,x.name,charm(id),price('charm',x,id)])],k.charm)}
          ${pick('ring','Ring',[['','The phone’s own',''],...Object.entries(PHONES).filter(([id])=>id!==m).map(([id,x])=>[id,x.name,''])],k.ring)}
          ${pick('loud','When it rings',Object.entries(LOUD).map(([id,n])=>[id,n,'']),k.loud)}
          <small>${bucks(cash())} in your pocket. Cash is play money, and it can’t be bought.</small>`;
      },
      wire(root,redraw){
        root.onclick=e=>{
          const b=e.target.closest('button'), d=b?.dataset;if(!b||b.disabled)return;note='';keep_=d.put?`[data-put="${d.put}"][data-id="${d.id}"]`:'';
          if(d.get){const [type,id]=d.get.split(':'), x=(type==='case'?CASES:CHARMS)[id];if(!spend(x.price,x.name)){note='Not enough cash for that yet.';redraw();return;}own(d.get);c.kit[type]=id;trying=null;note=`${x.name}, yours.`;done();snd.sent(c.model);return;}
          if('back_' in d){trying=null;redraw();return;}
          if(!d.put)return;const {put:key,id}=d;
          if((key==='case'||key==='charm')&&id&&!owns(`${key}:${id}`)){trying={[key]:id};snd.key(c.model);if(id==='bell')snd.jingle();redraw();root.querySelector('.vanity')?.scrollIntoView({block:'nearest'});return;}
          trying=null;if(key==='color'||key==='look')c.kit[key][c.model]=id;else c.kit[key]=id;
          if(key==='ring'||key==='loud'&&id==='ring')snd.try(tone());else if(key==='charm'&&id==='bell')snd.jingle();else snd.key(c.model);done();
          function done(){app.hold(c.model,inHand(c.kit,c.model));app.save();redraw();}
        };
        const k=keep_;keep_='';if(k)root.querySelector(k)?.focus({preventScroll:true});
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
  /* The real phone (phone.js, padcell.js). It shows what is on this one, as plain words, and a press there is a press here.
     `log` is what stands in the chat, or the list of chats, and phone.js sends only what is new in it. */
  const listen=()=>app.voices?.share?.(line2&&far()?0:1);
  const mug=k=>k==='crew'?{w:k}:palOf(k)?{l:nameOf(k)[0]||'',c:TINTS.indexOf((face(k).match(/--who:(#\w+)/)||[])[1])}:{w:k,l:nameOf(k)[0]};
  const keysOf=root=>[...root.querySelectorAll('button')], label=b=>b.textContent.trim().slice(0,90);
  function view(){
    listen();const kit=c.kit, m=c.model, base={model:m,color:colorOf(kit,m),look:lookOf(kit,m),ring:tone(),loud:kit.loud};
    if(ringing&&!buzz.hidden){const o=ringing;return $('sheet').open?null:{...base,at:o.call?'ring':'text',key:(o.call?.id||o.room)+o.at,name:nameOf(o.room),mug:mug(o.room),text:o.call?'':((o.room==='crew'&&o.who?who(o.who)+': ':'')+o.text).slice(0,200)};}
    if(line2?.root.isConnected){
      const l=line2, picks=l.root.querySelector('.picks'), all=keysOf(l.root);
      return {...base,at:'call',key:l.key,name:nameOf(l.room),mug:mug(l.room),n:l.n,say:picks.hidden?l.say:null,age:Math.floor((performance.now()-l.t0)/1e4)*10,picks:picks.hidden?[]:keysOf(picks).map(b=>[all.indexOf(b),label(b)]),log:l.log.map(([w,t])=>({c:w==='you'?'me':'',t}))};
    }
    if(!lifted?.isConnected)return null;
    const all=keysOf(lifted), key=b=>[all.indexOf(b),label(b)], back=lifted.querySelector('[data-list]'), wallet=lifted.querySelector('header span');
    const rows=[...lifted.querySelectorAll('.contacts button')].map(b=>({k:key(b),mug:mug(b.dataset.chat),n:b.querySelector('b').textContent,t:b.querySelector('small').textContent,w:b.querySelector('.when').firstChild?.nodeType===3?b.querySelector('.when').firstChild.textContent:'',new:+b.querySelector('em')?.textContent||0}));
    if(!back)return {...base,at:'list',key:'list',cash:wallet?.textContent||'',log:rows.length?rows:[{t:lifted.querySelector('.none')?.textContent||''}],away:key(lifted.querySelector('[data-away]'))};
    const text=p=>[...p.childNodes].filter(x=>x.nodeName!=='BUTTON').map(x=>x.textContent).join(p.matches('.plan')?'\n':'').trim();
    return {...base,at:'chat',key:'chat:'+room,name:nameOf(room),sub:room==='crew'?`${CREW.map(who).join(', ')}, you`:'',mug:mug(room),back:key(back),away:key(lifted.querySelector('[data-away]')),picks:keysOf(lifted.querySelector('.say')).map(key),
      log:[...lifted.querySelectorAll('.talk>p')].map(p=>{const by=p.dataset.who&&p.querySelector(':scope>b');return {c:p.className,t:by?text(p).slice(by.textContent.length):text(p),...p.dataset.who?{w:p.dataset.who}:{},...by?{n:by.textContent}:{},...p.querySelector('button')?{k:keysOf(p).map(key)}:{}};})};
  }
  function press(d){
    if(d.what==='route')listen();
    else if(d.what==='open'){if(can())lift();}
    else if(d.what==='answer'||d.what==='later'){if(ringing&&!buzz.hidden)buzz.querySelector(d.what==='later'?'[data-later]':'[data-open]')?.click();}
    else if(d.what==='said')line2?.heard?.(d.n);
    else if(d.what==='hang')line2?.root.querySelector('[data-skipscene]').click();
    else if(d.what==='hurry')lifted?.querySelector('.talk')?.click();
    else if(d.what==='tap'){const root=line2?.root||lifted, b=root?.isConnected&&Number.isInteger(d.i)?keysOf(root)[d.i]:null;if(b&&label(b)===d.t&&!b.closest('[hidden]'))b.click();}
  }
  const can=()=>!playing&&!c.cracked&&!!c.model&&!app.no()&&!app.hush?.()&&!$('sheet').open;
  // The account has swapped the rider's data for a new copy: carry on in that one.
  const swap=()=>{const m=c.model;owed=null;trying=null;Object.assign(c,calls(app.saved()));c.model||=m;app.put(c);settle();};
  // Something the story has people say, as a short scene. False when one is already playing.
  const talk=(lines,last,then,more)=>scene({kind:'scene',lines,next:last,then,...more});
  // The hat full of money at the end of act one, and off to pick a phone with it.
  const gift=()=>{if(hat(c,pay)){settle();app.save();setTimeout(()=>app.page('texts'));}};
  return {tick,pages,mine,take:get_,sound:snd,unread:news,swap,talk,gift,lift,view,press,can,crew(){c.n.over++;app.keep();},get state(){return c;}};
}
