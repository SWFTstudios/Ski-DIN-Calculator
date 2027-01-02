/* The round buttons on the right: one big green one that always does the most useful thing where you stand, and Run, Jump and Throw above it.
   The game's own screen (hub.js) and a phone used as a controller (pad.js) draw the same buttons from the same few facts, so they never differ:
     {on:'foot'|'ride', acts:[[id,label,icon,left]], balls, run, held, free}
   `acts` has the most useful first. `press(what)` gets an id, or hop, run+, run-, ball+, ball- and ballx (the throw was called off).
   Every button is a picture and a word. No game logic in here. */
const FOOTPAD=(()=>{
  const p=d=>`<path d="${d}"/>`, c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`;
  const ICONS={
    hand:p('M8 13V6.2a1.3 1.3 0 0 1 2.6 0V11V4.6a1.3 1.3 0 0 1 2.6 0V11V5.4a1.3 1.3 0 0 1 2.6 0V12V8a1.3 1.3 0 0 1 2.6 0v6.5a6.5 6.5 0 0 1-6.5 6.5c-2.6 0-4-1.2-5.2-3.2L4 13.6a1.35 1.35 0 0 1 2.2-1.5L8 14.4'),
    door:p('M6 21V4.5L15 3v18zM15 5h3.5v16M3 21h18M11.8 12v1.6'),
    talk:p('M4 5h16v11h-9l-4.5 4v-4H4zM8 9h8M8 12h5'),
    eat:p('M3.5 11a8.5 6.5 0 0 1 17 0zM3 14.2h18M4.5 17.2h15a3 3 0 0 1-3 2.8h-9a3 3 0 0 1-3-2.8zM9 7.7h.1M13 6.7h.1'),
    drink:p('M6 8h11l-1.2 12.5H7.2zM5 8h13M12 8l1.5-5.5H17'),
    can:p('M7 6l1.5-2.5h7L17 6v12.5L15.5 21h-7L7 18.5zM7 6h10M7 18.5h10M10.5 3.5l2 1.4'),
    buy:p('M4 7.5h16v9H4zM7 7.5a3 3 0 0 1-3 3M17 7.5a3 3 0 0 0 3 3M7 16.5a3 3 0 0 0-3-3M17 16.5a3 3 0 0 1 3-3')+c(12,12,2),
    shop:p('M5 8h14l-1 12.5H6zM8.5 10.5V7a3.5 3.5 0 0 1 7 0v3.5'),
    sit:c(9,4.5,2.2)+p('M9 8.5v6.5h6l1.5 6M9 11.5h5M4 18.5h6'),
    stand:c(12,4.2,2.2)+p('M12 7.8v6.7M8 11.5l4-3 4 3M12 14.5L9 21.5M12 14.5l3 7'),
    dance:c(13,4.2,2.2)+p('M12.5 7.8l-1.5 6 4 2.5-.5 5M11 13.8L7.5 21M12.5 8.5L7 7.5 5 4M12.5 9l5 2.5 2.5-3'),
    fire:p('M12 3c.6 3.4 5.5 5.6 5.5 10.6A5.5 5.5 0 0 1 12 19.4a5.5 5.5 0 0 1-5.5-5.8c0-2.2 1.2-3.4 2.2-4.8.4 1.4 1 2 1.8 2.4C10.2 8 10.8 5 12 3zM5 21.5h14'),
    lift:p('M2.5 6.5L21.5 3M12 4.8V10M7 10h10v3M7 10v8h10M9 18v3M15 18v3'),
    work:p('M4 8h16v11H4zM9 8V5h6v3M4 13h16'),
    rest:p('M3 19v-12M3 16h18v3M21 16v-2.5a3 3 0 0 0-3-3H10V16')+c(6.5,12,1.8),
    clip:p('M3 17.5h15.5a2.5 2.5 0 0 0 2.3-1.7M8 14V6h4v4.5l4 1.2V14zM12.5 1.5v0'),
    skins:p('M5 20.5L16 3.5M9 21L20 4M3 11V4.5M.8 6.7L3 4.5l2.2 2.2'),
    unclip:p('M3 20h15.5a2.5 2.5 0 0 0 2.3-1.7M8 13V5h4v4.5l4 1.2V13zM6 16.5h.1M11 16.5h.1M16 16.5h.1'),
    carry:c(9,4.5,2.2)+p('M9 8.2v6.3M9 14.5l-2.5 7M9 14.5l2.5 7M4 12.5L21 5.5M9 9.5l4.5 1.2'),
    drop:p('M12 3v10M8 9.5l4 4 4-4M3 18h16a2 2 0 0 0 2-1.5'),
    ball:c(14.5,9.5,6)+p('M11.8 8a3 3 0 0 1 2.2-1.7M2 15.5l4.5-1.8M3.5 20l5-3.2M2.5 11l3.5-1'),
    run:c(15,4.2,2.2)+p('M13.5 7.8l-3 5.7 4 2.5-1 5.5M10.5 13.5L8 17.5H3.5M13.5 8l-4.5.5-2.5 3M13.5 8.5l2.5 3.5h3.5'),
    jump:c(12,4.2,2.2)+p('M12 7.5v5.5l-4 2 1 3M12 13l4 1.5-1 3.5M7 9l5 0 5-2M7 21.5h10'),
    again:p('M5 12a7 7 0 1 0 2.3-5.2M4 4v4.5h4.5'),
    film:p('M3 7h12v10H3zM15 10.5l6-3v9l-6-3z'),
    view:p('M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z')+c(12,12,2.8),
    flag:p('M6 21V3.5M6 4.5h12l-3 4 3 4H6'),
    phone:p('M7 2.5h10v19H7zM11 18.5h2'),
    help:p('M10 3.5h4V10h6.5v4H14v6.5h-4V14H3.5v-4H10z'),
    shovel:p('M14.5 9.5L20 4M17.8 2.4l3.8 3.8M14.5 9.5l-2-2-7.2 5.4c-2 2-2.4 5-2 8 3 .4 6 0 8-2l5.2-7.4zM14.5 9.5l-4.6 4.6'),
    sled:p('M2 17h11.5a2 2 0 0 0 1.9-1.4M3 17v-3.5l6-.6 3.5-3.4h3l4 4.5-2.3 1.6H9M14 9.5l-1.3-3h-2M14.5 20.5h5.5a2 2 0 0 0 2-1.8M17.5 15.6l.8 4.9')+c(5.5,17,1.1)+c(10.5,17,1.1),
    broom:p('M19.5 3L12 11M8.5 10.5l5 4.5-5.5 6.5L3 17.5zM6 19.8l2.5-3.3'),
    more:c(6,12,1.3)+c(12,12,1.3)+c(18,12,1.3)
  };
  const svg=k=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[k]||ICONS.hand}</svg>`;
  const GUARD=420; // ms in which a second tap may not land on something else that just took the button's place
  /* `el` is an empty box. `buzz(ms)` shakes the phone, where it can. */
  function make(el,{press,buzz=()=>{},now=()=>performance.now(),names=t=>t}){
    const D=el.ownerDocument, box=(tag,cls,html='')=>{const e=D.createElement(tag);e.className=cls;e.innerHTML=html;return e;};
    const btn=(cls,k,text)=>{const b=box('button','fp '+cls,`${k?svg(k):''}<span>${text||''}</span><em></em>`);b.type='button';return b;};
    const alts=box('div','fpAlts'), trio=box('div','fpTrio'), main=btn('fpMain','hand'), side=[btn('fpAlt','hand'),btn('fpAlt','hand')], ball=btn('fpBall','ball',names('Throw')), jump=btn('fpJump','jump',names('Jump')), run=btn('fpRun','run',names('Run'));
    alts.append(...side);trio.append(ball,jump,run);el.append(alts,trio,main);el.hidden=true;
    let s=null, was='', last={id:'',t:-1e9};
    const act=(b,i)=>{b.id_='';tapped(b,()=>{const id=b.id_, t=now();if(!id||last.id!==id&&t-last.t<GUARD)return;last={id,t};buzz(8);press(id);});};
    // A press counts when the finger comes down, as on a real pad. Click is for keyboards and screen readers.
    function tapped(b,down,up=null,gone=up){
      let id=null;
      b.addEventListener('pointerdown',e=>{if(id!==null||e.button)return;e.preventDefault();id=e.pointerId;try{b.setPointerCapture(id);}catch{}b.classList.add('on');down();});
      const end=f=>e=>{if(e.pointerId!==id)return;id=null;b.classList.remove('on');f?.();};
      b.addEventListener('pointerup',end(up));for(const n of ['pointercancel','lostpointercapture'])b.addEventListener(n,end(gone));
      b.addEventListener('click',e=>{if(e.detail===0){down();up?.();}});b.addEventListener('contextmenu',e=>e.preventDefault());
    }
    act(main);side.forEach(act);
    tapped(jump,()=>{buzz(8);press('hop');});tapped(run,()=>{buzz(8);press('run+');},()=>press('run-'));tapped(ball,()=>{buzz(8);press('ball+');},()=>press('ball-'),()=>press('ballx'));
    const fill=(b,a)=>{b.hidden=!a;const id=a?.[0]||'', key=JSON.stringify(a||0);if(b.key===key)return;b.key=key;b.id_=id;if(!a)return;b.firstElementChild.outerHTML=svg(a[2]);b.children[1].textContent=names(a[1]);b.classList.toggle('long',a[1].length>17);const n=b.children[2];n.textContent=a[3]>1&&a[3]<10?'×'+a[3]:'';};
    return {el,
      draw(next){
        const key=JSON.stringify(next||0);if(key===was)return;was=key;s=next;el.hidden=!s;if(!s)return;
        const foot=s.on==='foot', acts=s.acts||[];el.dataset.on=s.on;el.classList.toggle('bare',!acts.length&&s.balls==null);
        fill(main,acts[0]);fill(side[0],acts[1]);fill(side[1],acts[2]);alts.hidden=!acts[1];
        jump.hidden=run.hidden=!foot||s.free===false;ball.hidden=s.balls==null||s.free===false;trio.hidden=jump.hidden&&ball.hidden;
        run.classList.toggle('lit',!!s.run);run.setAttribute('aria-pressed',!!s.run);run.children[1].textContent=names('Run');
        ball.children[2].textContent=s.balls??'';ball.classList.toggle('out',s.balls===0);ball.classList.toggle('lit',!!s.held);
      }};
  }
  return {ICONS,svg,make,GUARD};
})();
if(typeof module!=='undefined')module.exports={FOOTPAD};
