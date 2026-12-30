/* Your phone in the game, on the phone in your hand. callsui.js on the big screen runs every call and chat and says what is on it; this draws the same,
   and a press here is a press there. The sound comes out here, quiet like against your ear or out loud, or out of the big screen.
   pad.js hands over what arrives and asks what is up. */
import {PHONES,colorOf,lookOf,paint} from './phonekit.js';
import {makePhoneSound} from './phonesound.js';
import {makeVoices} from './voices.js';
export const ROUTES={phone:'Phone',speaker:'Speaker',tv:'TV'};
const PEOPLE=['pip','juno','moss','tuck','sal'], TINTS=['#c2542d','#2d7fb8','#7a4fc0','#2f8a55','#b03a6b','#8a6a1f','#3f5f8a'];
// Only plain words and numbers from the screen, whoever sent them.
const word=(v,n=120)=>typeof v==='string'?v.slice(0,n):'', whole=v=>Number.isInteger(v)&&v>=0?v:0, list=(v,n)=>Array.isArray(v)?v.slice(0,n):[];
const keyOf=k=>Array.isArray(k)&&Number.isInteger(k[0])&&typeof k[1]==='string'?[k[0],k[1].slice(0,90)]:null, keysOf=(v,n=8)=>list(v,n).map(keyOf).filter(Boolean);
const mugOf=m=>({w:PEOPLE.includes(m?.w)||m?.w==='crew'?m.w:'',l:word(m?.l,2),c:whole(m?.c)%TINTS.length});
const KINDS=['me','pop','dots','note','time','plan','sent','got'];
const row=r=>({c:word(r?.c,40).split(' ').filter(k=>KINDS.includes(k)),t:word(r?.t,600),who:PEOPLE.includes(r?.w)?r.w:'',by:word(r?.n,40),keys:keysOf(r?.k),
  ...keyOf(r?.k)?{open:keyOf(r.k),mug:mugOf(r.mug),name:word(r.n,40),when:word(r.w,20),fresh:whole(r.new)}:{}});
/* What came in, on top of what is there. The log arrives in parts: `from` is where a new part starts. null when there is nothing on the phone,
   and false when a part is missing. */
export function merge(was,v){
  if(!v||typeof v!=='object'||!['ring','text','call','list','chat'].includes(v.at))return null;
  const model=Object.hasOwn(PHONES,word(v.model))?v.model:'droid', key=word(v.key,80), from=whole(v.from), old=was?.key===key?was.log:[];if(from>old.length)return false;
  return {at:v.at,key,model,kit:{color:{[model]:Object.hasOwn(PHONES[model].colors,word(v.color))?v.color:''},look:{[model]:Object.hasOwn(PHONES[model].looks,word(v.look))?v.look:''}},ring:Object.hasOwn(PHONES,word(v.ring))?v.ring:model,loud:['ring','buzz','off'].includes(v.loud)?v.loud:'ring',
    name:word(v.name,40),sub:word(v.sub),text:word(v.text,200),mug:mugOf(v.mug),cash:word(v.cash,20),n:whole(v.n),age:whole(v.age),say:Array.isArray(v.say)?[word(v.say[0],12),word(v.say[1],600)]:null,
    picks:keysOf(v.picks),back:keyOf(v.back),away:keyOf(v.away),log:[...old.slice(0,from),...list(v.log,60).map(row)].slice(0,400)};
}
const ICON={answer:'<path d="M7 3l3 5-2.5 2q2 4 6.5 6.5l2-2.5 5 3q0 4-3.5 4.5Q5 20 3 6.5 3 3 7 3z"/>',phone:'<path d="M9 3h6q3 0 3 3v12q0 3-3 3H9q-3 0-3-3V6q0-3 3-3zM10.5 6h3"/>',speaker:'<path d="M4 9h4l5-4v14l-5-4H4zM16 9q2 3 0 6M18.5 6.5q4 5.5 0 11"/>',tv:'<path d="M3 5h18v12H3zM8 21h8"/>'};
const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;

export function makeCell({el,banner,say,changed=()=>{},store=globalThis.localStorage}){
  const KEEP='laps-pad-sound';let v=null, open=false, route='speaker', start=0, spoken='', ringing=null, armed=0, told='';
  try{const r=store?.getItem(KEEP);if(r in ROUTES)route=r;}catch{}
  // A call is heard with the mute switch on, as on any phone. A ring isn't.
  const session=()=>v?.at==='call'&&route!=='tv'?'playback':'ambient', here=()=>open&&route!=='tv';
  const snd=makePhoneSound({volume:()=>v?.at==='call'&&route==='phone'?'low':'high',mode:()=>v?.loud||'ring',session}), voices=makeVoices({volume:()=>'high',session,lang:()=>globalThis.LANG?.id||'en'});
  // Until you have touched this page once it can't make a sound, so the big screen does.
  const tell=()=>{const to=open?route:'tv';if(told!==to){told=to;say({what:'route',to});}}, share=()=>voices.share(!here()?0:route==='phone'?.35:1);
  async function wake(){snd.wake();voices.wake();if(open)return;for(let i=0;i<10&&!voices.open;i++)await new Promise(r=>setTimeout(r,50));if(voices.open&&!open){open=true;share();tell();if(v?.at==='ring')ring();}}
  for(const e of ['pointerup','keydown'])globalThis.addEventListener?.(e,wake,{capture:true});

  const make=(tag,cls='',text='')=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;};
  const button=(text,cls,go)=>{const b=make('button',cls,text);b.type='button';b.onclick=()=>{if(performance.now()<armed)return;navigator.vibrate?.(8);go();};return b;}, tap=k=>()=>{if(here())snd.key(v.model);say({what:'tap',i:k[0],t:k[1]});};
  const mug=(m,big)=>{const e=make('i','cMug'+(big?' big':''),m.w==='crew'?'':m.l);e.setAttribute('aria-hidden','true');e.translate=false;if(m.w)e.dataset.who=m.w;else e.style.setProperty('--who',TINTS[m.c]);return e;};
  const named=(tag,name)=>{const e=make(tag,'',name);e.translate=false;return e;};
  const round=(kind,text,go)=>{const b=button('',`cRound ${kind}`,go);b.innerHTML=`<i>${svg('answer')}</i>`;b.append(make('span','',text));return b;};

  function ring(){
    stopRing();if(v?.at!=='ring')return;if(here())snd.ring(v.ring,null,99);
    const buzz=()=>{if(v?.loud!=='off')navigator.vibrate?.([450,200,450]);};buzz();ringing=setInterval(buzz,2600);
  }
  function stopRing(){if(ringing===null)return;clearInterval(ringing);ringing=null;snd.hush();navigator.vibrate?.(0);}
  // What they are saying right now. The big screen waits for `said` before it goes on, so nobody talks over themselves.
  function speak(){
    const id=v?.at==='call'&&v.say?`${v.key} ${v.n}`:'';if(id===spoken)return;spoken=id;snd.quiet();voices.stop();el.classList.remove('talking');if(!id)return;
    const [who,text]=v.say, n=v.n;share();if(who!=='you')el.classList.add('talking');
    voices.say(who,text,{phone:true}).then(()=>{if(spoken!==id)return;el.classList.remove('talking');say({what:'said',n});});
    if(who!=='you')Promise.race([voices.ready(who),new Promise(r=>setTimeout(r,1500))]).catch(()=>null).then(f=>{if(spoken===id&&here()&&!f?.[0]?.(text))snd.murmur(who,text);});
  }
  function pick(to){if(!(to in ROUTES))return;route=to;try{store?.setItem(KEEP,to);}catch{}if(to==='tv')snd.quiet();share();snd.wake();voices.wake();tell();for(const b of el.querySelectorAll('[data-route]'))b.setAttribute('aria-pressed',b.dataset.route===to);if(v?.at==='ring')ring();}

  const line=r=>{
    if(r.open){const b=button('','cRow'+(r.fresh?' fresh':''),tap(r.open)), s=make('span');s.append(named('b',r.name),make('small','',r.t));b.append(mug(r.mug),s,make('em','',r.fresh?String(r.fresh):r.when));return b;}
    const p=make('p',r.c.join(' '));if(r.who)p.dataset.who=r.who;if(r.c.includes('dots')){p.innerHTML='<i></i><i></i><i></i>';return p;}
    if(r.by)p.append(named('b',r.by));p.append(r.t);for(const k of r.keys)p.append(button(k[1],'',tap(k)));return p;
  };
  // Lines that are the same stay where they are, so a chat grows instead of blinking.
  function fill(box,rows){
    const was=box.rows||[], now=rows.map(r=>JSON.stringify(r));let i=0;while(i<was.length&&was[i]===now[i])i++;if(i===was.length&&i===now.length)return;
    while(box.children.length>i)box.lastChild.remove();box.append(...rows.slice(i).map(line));box.rows=now;if(v.at!=='list')box.scrollTop=box.scrollHeight;
  }
  let frame='', parts={};
  function build(){
    parts={log:make('div','cLog'),picks:make('div','cPicks'),time:make('time')};const {log,picks,time}=parts;
    if(v.at==='ring'){
      const row=make('div','cAnswer');row.append(round('no','Decline',()=>say({what:'later'})),round('yes','Answer',()=>say({what:'answer'})));
      const top=make('div','cWho');top.append(mug(v.mug,true),named('h2',v.name),make('p','','Incoming call'));top.setAttribute('role','status');el.replaceChildren(top,row);
    }else if(v.at==='call'){
      const top=make('div','cWho'), wave=make('div','cWave'), out=make('div','cRoutes');wave.innerHTML='<i></i>'.repeat(9);top.append(mug(v.mug,true),named('h2',v.name),time,wave);log.setAttribute('role','log');
      out.setAttribute('role','group');out.setAttribute('aria-label','Where you hear the call');
      for(const [k,t] of Object.entries(ROUTES)){const b=button('','',()=>pick(k));b.dataset.route=k;b.setAttribute('aria-pressed',route===k);b.innerHTML=svg(k);b.append(make('span','',t));out.append(b);}
      el.replaceChildren(top,log,picks,out,round('no','End call',()=>say({what:'hang'})));
    }else{
      const head=make('header'), title=make('span');
      if(v.at==='list')title.append(make('h2','','Messages'),make('small','',v.cash));else{title.append(named('h2',v.name));if(v.sub)title.append(make('small','',v.sub));const b=button('‹','cBack',()=>v.back&&tap(v.back)());b.setAttribute('aria-label','All messages');head.append(b,mug(v.mug));log.setAttribute('role','log');}
      head.append(title,button('Put it away','',()=>v.away&&tap(v.away)()));log.onclick=e=>{if(!e.target.closest('button'))say({what:'hurry'});};el.replaceChildren(head,log,picks);
    }
  }
  function draw(){
    const up=v&&v.at!=='text', id=up?v.at+v.key:'';
    if(id!==frame){frame=id;armed=performance.now()+450;if(up){el.className=`is-${v.model} at-${v.at}`;el.style.cssText=paint(v.kit,v.model);build();}else el.replaceChildren();} // a thumb that was steering doesn't answer by itself
    if(up&&v.at!=='ring'){
      fill(parts.log,v.log);const k=JSON.stringify(v.picks);if(parts.picks.was!==k){parts.picks.was=k;parts.picks.replaceChildren(...v.picks.map(p=>button(p[1],'',()=>{if(here())snd.sent(v.model);tap(p)();})));parts.log.scrollTop=v.at==='list'?0:parts.log.scrollHeight;}
    }
    clock();
    const b=v?.at==='text'?v.key:'';if(banner.was!==b){banner.was=b;banner.hidden=!b;banner.replaceChildren();if(b){
      const open=button('','cNote',()=>say({what:'answer'})), s=make('span');s.append(named('b',v.name),make('small','',v.text));open.append(mug(v.mug),s);banner.append(open,button('Later','',()=>say({what:'later'})));}}
  }
  const clock=()=>{if(v?.at!=='call'||!parts.time)return;const s=Math.floor((performance.now()-start)/1000), t=Math.floor(s/60)+':'+String(s%60).padStart(2,'0');if(parts.time.textContent!==t)parts.time.textContent=t;};
  globalThis.setInterval&&setInterval(clock,500)?.unref?.();

  function hear(m){
    const was=v, next=merge(was,m);if(next===false)return;v=next;const same=was&&v&&was.key===v.key&&was.at===v.at;
    if(!same){
      if(v?.at==='call')start=performance.now()-v.age*1000;
      if(v?.at==='ring')ring();else stopRing();
      if(v?.at==='text'){if(here())snd.text(v.ring);if(v.loud!=='off')navigator.vibrate?.(60);}
      if(v?.at==='call'&&here())snd.pick();if(was?.at==='call'&&here())snd.bye();
    }else if(v.at==='chat'&&here()&&v.log.length>=was.log.length){const l=v.log.at(-1), o=was.log[v.log.length-1];if(l&&l.c.includes('pop')&&!l.c.includes('me')&&JSON.stringify(l)!==JSON.stringify(o))snd.pop(v.model);}
    draw();speak();changed();
  }
  return {hear,tell,pick,
    // A new connection: the screen on the other end knows nothing about this phone yet.
    met(){told='';tell();},
    end(){v=null;told='';stopRing();draw();speak();},
    get up(){return !!v&&v.at!=='text';}, get view(){return v;}, get route(){return route;}};
}
