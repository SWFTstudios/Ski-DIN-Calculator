/* Your phone on screen: a card when somebody texts or calls, short scenes at the bottom of the hill, and two pages in the pause menu,
   one with your messages and one with the side challenges. calls.js has what happens and when, wallet.js has the money.
   app: {esc, world(), saved(), put(c), keep(), save(), sheet(html), shut(), pause(on), page(name), phone(), hold(model), no()} */
import {DARES,PEOPLE,PHONES,beat,buy,calls,due,get,makeWatch,nextMark,says,unread} from './calls.js';
import {cash,earn,own,owns,spend} from './wallet.js';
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
  // Once a picture while you ride. Messages wait until you have stood still for a moment, so nothing ever covers a jump.
  function tick(p){
    if(app.no()){line('');hush();return;}
    const now=performance.now(), dt=Math.min(.25,(now-was)/1000), before=c.n.runs+c.n.lands+c.n.slams;was=now;let changed=false;
    for(const e of watch(p)){
      changed=true;if(e.pay)pay(e.pay,e.why);
      say(e.trick?`New trick. ${bucks(e.pay)} from Sal`:e.beat?`${says(e.dare,e.value)}. You beat ${who(e.beat)}, ${bucks(e.pay)}`:e.pay?`${says(e.dare,e.value)}. Your best yet, ${bucks(e.pay)}`:`${says(e.dare,e.value)}. Your best yet`);
    }
    if(changed)app.save();else if(c.n.runs+c.n.lands+c.n.slams!==before)app.keep();
    if(changed||now-drawn>120){drawn=now;line(now<till?said:p.done?'':status(p));}
    const quiet=p.v<.4&&p.surface==='snow'&&!p.rail&&!p.tumble&&!p.down&&!p.fix&&(p.done||p.going||p.foot)&&!app.world().hang?.talk; // nor in the middle of a chat at the base
    still=quiet?still+dt:0;if(!quiet){if(!buzz.hidden)hush();return;}
    if(still<1.6||now<quietTo||playing)return;
    const b=due(c,p.done&&!p.foot);if(!b)return;
    if(b.kind==='scene'&&!$('finish').hidden||b.kind!=='scene'){quietTo=now+GAP*1000;get(c,b,pay);app.save();b.kind==='scene'?scene(b):ring(b);}
  }
  function ring(b){
    const call=b.kind==='call', from=who(b.from||b.lines[0][0]);ringing=b.id;buzz.className=call?'call':'';
    buzz.innerHTML=`<i aria-hidden="true">${esc(from[0])}</i><span><b>${call?`${esc(from)} is calling`:esc(from)}</b>${call?'Tap to answer':esc(b.lines[0])}</span>`;
    buzz.hidden=false;if(document.hasFocus())navigator.vibrate?.(call?[180,120,180]:60);
  }
  buzz.onclick=()=>{const b=beat(ringing);hush();if(!b)return;if(b.kind==='call'){read(b.id);scene(b);}else app.page('texts');};
  const read=id=>{const g=c.got.find(g=>g.id===id);if(g&&!g.read){g.read=true;app.keep();}};

  /* A short scene: the mountain holds still, the camera drifts round you, and people talk. Next goes on, Skip or Back ends it. */
  function scene(b){
    if(playing)return;playing=true;let i=-1;const call=b.kind==='call';
    document.body.classList.add('inScene');app.pause(true);
    app.sheet(`<div class="scene${call?' onCall':''}"><button data-skip>Skip</button><div class="lines"><p><b></b><span></span></p>${b.pays?`<p class="cash" hidden>+${bucks(b.pays)}</p>`:''}<button data-on class="main">Next</button></div></div>`);
    const sheet=$('sheet'), root=sheet.querySelector('.scene'), [name,words]=root.querySelectorAll('.lines p:first-child>*'), on=root.querySelector('[data-on]');
    let after='';
    const next=()=>{
      if(++i>=b.lines.length){after=b.go||'';app.shut();return;}
      const [w,t]=b.lines[i], end=i===b.lines.length-1;name.textContent=who(w)+(call?', on the phone':'');words.textContent=t;on.textContent=end?b.next||(call?'Hang up':'Ride on'):'Next';
      if(end&&b.pays)root.querySelector('.cash').hidden=false;
    };
    on.onclick=next;root.querySelector('[data-skip]').onclick=()=>app.shut();
    sheet.addEventListener('close',()=>{playing=false;document.body.classList.remove('inScene');app.world()?.rest();app.pause(false);if(after)setTimeout(()=>app.page('texts'));},{once:true});
    next();app.world()?.rest({y:innerHeight>innerWidth?-.12:-.06});on.focus({preventScroll:true});
  }

  const shop=()=>`<ul class="phones">${Object.entries(PHONES).map(([k,p])=>{const mine=owns('phone:'+k)||k===c.model&&!c.cracked, price=p.price;return `<li><i class="shape is-${k}" aria-hidden="true"></i><span><b>${p.name}</b><small>${p.note}</small></span>${k===c.model&&!c.cracked?'<em>Yours</em>':`<button data-buy="${k}" ${mine||cash()>=price?'':'disabled'}>${mine?'Use':bucks(price)}</button>`}</li>`;}).join('')}</ul>`;
  const message=g=>{
    const b=beat(g.id), from=b.from||b.lines[0][0], talk=b.kind!=='text';
    return `<li class="${g.read?'':'new'}"><b>${esc(who(from))}${talk?`<small>${b.kind==='call'?'Call':'At the lift'}</small>`:''}</b>
      ${talk?`<p>${esc(b.lines[b.lines.length-1][1])}</p>${b.kind==='call'?`<button data-back="${b.id}">${g.read?'Hear it again':'Call back'}</button>`:''}`:b.lines.map(t=>`<p>${esc(t)}</p>`).join('')}
      ${b.pays?`<p class="sent">${bucks(b.pays)} from ${esc(who(from))}</p>`:''}
      ${b.replies?g.reply===undefined?`<div class="replies">${b.replies.map((r,i)=>`<button data-say="${b.id}" data-i="${i}">${esc(r[0])}</button>`).join('')}</div>`:`<p class="me">${esc(b.replies[g.reply][0])}</p><p>${esc(b.replies[g.reply][1])}</p>`:''}</li>`;
  };
  const pages={
    texts:{
      note:()=>{const n=unread(c);return n?`${n} new`:bucks(cash());},
      html:()=>`<p class="msg" role="alert">${esc(note)}</p>
        ${c.cracked?`<h3>Pick a new phone</h3><p>Yours is cracked. You have ${bucks(cash())}.</p>${shop()}`:''}
        <div class="myPhone is-${c.model}${c.cracked?' cracked':''}"><header><b>Messages</b><span>${bucks(cash())}</span></header>
        ${c.got.length?`<ol>${[...c.got].reverse().slice(0,20).map(message).join('')}</ol>`:'<p class="none">Nothing yet. Take a lap, somebody might notice.</p>'}</div>
        ${c.cracked?'':`<h3>Your phone</h3>${shop()}`}<small>Cash is play money. You win it on the snow, and it can’t be bought.</small>`,
      wire(root,redraw){
        note='';const seen=c.got.filter(g=>!g.read&&beat(g.id).kind==='text');if(seen.length){seen.forEach(g=>{g.read=true;});app.keep();}hush();
        root.onclick=e=>{
          const b=e.target.closest('button');if(!b)return;const d=b.dataset;
          if(d.say){const g=c.got.find(g=>g.id===d.say);if(g&&g.reply===undefined){g.reply=+d.i;app.save();redraw();}}
          else if(d.back){read(d.back);app.shut();setTimeout(()=>scene(beat(d.back)));}
          else if(d.buy){
            const had=owns('phone:'+d.buy);if(had){c.model=d.buy;c.cracked=false;}else if(!buy(c,d.buy,spend)){note='Not enough cash for that one yet.';redraw();return;}
            own('phone:'+d.buy);app.hold(d.buy);app.save();note=had?'':`${PHONES[d.buy].name}, yours. Hold it while you ride under Gear.`;redraw();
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
  return {tick,pages,swap,crew(){c.n.over++;app.keep();},get state(){return c;}};
}
