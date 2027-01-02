/* The lesson on a trick's page: the motion library's 3D rider doing that trick, cut into moments. For each one you see where to look, what the
   shoulders, legs and feet do, where the weight sits under your soles, how far every joint bends, and which control does it in the game.
   The picture fills the screen. What to know is one tap away on small cards over it (Feet, Grab, Think), and "Read more" makes the picture
   smaller and puts the whole page beside or under it. The ride comes from trickmoves.js, the moments from trickcoach.js and the picture from showroom.js. It draws on the game's own canvas
   (W.guest in world.js), so a phone keeps one 3D view. Tricks the game can't ride keep the older demo in hub.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {moveOf} from './trickmoves.js';
import {rideMove} from './movelist.js';
import {lessonOf,stepAt,lookAt,playRows,soles,soleWords,weightAt} from './trickcoach.js';
import {from} from './coachview.js';
import {dial} from './rider.js';
import {fetchCloth} from './tailor.js';
import {scene,cam,LEFT,RIGHT,SIGHT,PRESS,rideOf,makeShow,frame,angleOf,farOf,makeMarks,footOf,tilts,spotOf,twistNow,newEyes,throughGoggles,fromOutside,placeEye} from './showroom.js';
import {makeLens} from './views.js';
import {advice,PARTS,reading} from './coach.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const BODY=[['eyes','Eyes',SIGHT],['shoulders','Shoulders','#8f9ba3'],['legs','Legs',LEFT],['feet','Feet',PRESS]];
const ICON={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" fill="none"/></svg>'};
const RAIL={steps:['Steps','<path d="M9 6h11M9 12h11M9 18h11M4 5l1-.6V8M3.6 11h1.8l-1.8 2.6h1.9M3.6 16.4h1.8L4.6 18c1.2 0 1.2 1.8-.9 1.7"/>'],
  feet:['Feet','<path d="M7 20c-3 0-3-4-2.5-8S5 4 8 4s3 4 2.5 7S10 20 7 20ZM17 20c3 0 3-4 2.5-8S19 4 16 4s-3 4-2.5 7S14 20 17 20Z"/>'],
  grab:['Grab','<path d="M7 12V6.5a1.5 1.5 0 0 1 3 0V11 5a1.5 1.5 0 0 1 3 0v6-4.5a1.5 1.5 0 0 1 3 0V12v-2.5a1.5 1.5 0 0 1 3 0V15c0 4-2.5 6-6 6s-5-1.5-7-5l-2-3c-.8-1.5 1-2.5 2-1.5z"/>'],
  think:['Think','<path d="M9 18h6M10 21h4M8 14.5C4.5 11.5 6 4 12 4s7.5 7.5 4 10.5c-.8.7-1 1.5-1 2H9c0-.5-.2-1.3-1-2Z"/>'],
  more:['Read more','<path d="M5 6h14M5 12h14M5 18h9"/>']};
const drawn=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const VIEWS=[['dressed','Rider','Any angle'],['goggles','POV','First person'],['body','Body','No jacket'],['joints','Joints','Angles']];
const HOLD=1.3, SLOW=.35, WOUND=.4; // how long the picture stands still on the moment itself, and how slowly a single moment plays, and the wind-up and throw inside the whole trick
// "In the game": how long each control is shown, how fast the ride plays on, and the camera behind the rider, so left is left.
const SHOW=1.7, EASY=.45, BEHIND=Math.PI-.45;

/* ---------- under your feet, drawn from above ---------- */
const FOOT='M-4 62C-21 62-23 44-20 22-18 6-26-12-25-33-24-51-11-62 6-63 20-64 25-51 24-33 23-14 14 4 15 24 17 46 14 62-4 62Z';
const ZONES={heelOut:[-9,43,13],heelIn:[3,43,13],ballOut:[-13,-20,14],ballIn:[11,-24,15],toeOut:[-9,-45,10],toeIn:[12,-50,11]};
export function feetPicture(w,feet){
  const board=w.board, f=v=>v.toFixed(2), at=[82,218], hot=(x1,y1,x2,y2,on)=>`<path class="tEdge${on?' on':''}" d="M${x1} ${y1}L${x2} ${y2}"/>`;
  const under=board?`<rect class="tDeck" x="4" y="22" width="292" height="122" rx="61"/>${hot(58,22,242,22,feet[0].edge>.2)}${hot(58,144,242,144,feet[0].edge<-.2)}<text x="150" y="16" text-anchor="middle">Toe edge</text><text x="150" y="160" text-anchor="middle">Heel edge</text>`
    :at.map((x,i)=>{const e=feet[i].edge, s=i?-1:1, inner=x+s*37, outer=x-s*37;return `<path class="tDeck" d="M${x-37} 166V10Q${x-37} -14 ${x} -14Q${x+37} -14 ${x+37} 10V166z"/>${hot(inner,8,inner,166,e>.3&&feet[i].share>.12)}${hot(outer,8,outer,166,e<-.3&&feet[i].share>.12)}`;}).join('')+'<text x="150" y="86" text-anchor="middle">Inside</text>';
  const prints=at.map((x,i)=>`<g transform="translate(${x} 83) scale(${i?-1:1} 1)"><path class="tFoot" d="${FOOT}"/><g clip-path="url(#tSole)">${Object.entries(ZONES).map(([k,[a,b,r]])=>{const v=clamp(feet[i].zones[k]*1.5);return v<.04?'':`<circle class="tPress" cx="${a}" cy="${b}" r="${f(r*(.75+.5*v))}" opacity="${f(.15+.85*v)}"/>`;}).join('')}</g></g>`).join('');
  return `<svg viewBox="0 -16 300 ${board?182:190}" role="img" aria-label="${esc(soleWords(w,feet))}"><defs><clipPath id="tSole"><path d="${FOOT}"/></clipPath></defs>${under}${prints}</svg>`;
}

export function makeTeach({world,school,thoughts=()=>[],care=()=>'',calm=false,spin={pace:()=>0,set(){}}}){
  const $=id=>document.getElementById(id), stage=$('stage'), canvas=$('canvas'), lessons=new Map();
  let L=null, show=null, marks=null, lens=null, seen=newEyes(), step=-1, t=0, playing=!calm, slow=false, skin='dressed', yaw=.8, tilt=.16, zoom=1, fit=1, room=null, held=0, was=0, mode='real', acts=[], actsFor='', circle=0, told=0, cut=true, ready=false, live=false, card='', wordy=false, near=0, upper=0, endH=150;
  const bar=document.createElement('div');bar.id='tBar';bar.hidden=true;
  bar.innerHTML=`<div id="tTop"><button data-back aria-label="Back to all tricks">‹</button><button id="tName" data-tcard="care"><span><b>Trick tip</b></span><strong translate="no"></strong></button><button id="tBig">Bigger picture</button></div>
    <div id="tMode" role="group" aria-label="What to learn"><button data-tmode="real">In real life</button><button data-tmode="game">In the game</button></div>
    <div class="tSeg" role="group" aria-label="How to see it">${VIEWS.map(([k,n,about])=>`<button data-tskin="${k}"><b>${n}</b><small>${about}</small></button>`).join('')}</div>
    <div id="tTags" aria-hidden="true"><span data-k="eyes"></span><span data-k="shoulders"></span></div><div id="tSide"><div id="tTwist" role="img" hidden></div></div><div id="tEye" hidden><i></i><b></b></div>
    <div id="tEnd"><section id="tCard" aria-live="polite" hidden></section><div id="tRail" role="group" aria-label="Look closer">${Object.entries(RAIL).map(([k,[n,d]])=>`<button data-tcard="${k}"><i>${drawn(d)}</i>${n}</button>`).join('')}</div><p id="tSay"></p><div id="tTime"><div id="tTicks" aria-hidden="true"></div><input type="range" min="0" max="1000" value="0" aria-label="Moment in the trick"></div>
    <div class="tRow"><button data-tgo="-1" aria-label="Previous moment">‹</button><button id="tPlay"></button><button id="tSlow" aria-pressed="false">Slow</button><button id="tCircle" aria-pressed="false">Spin</button><button data-tgo="1" aria-label="Next moment">›</button></div><div id="tGame" hidden></div></div>`;
  stage.append(bar);const time=bar.querySelector('input');

  function lesson(tr){
    if(!lessons.has(tr.id)){const plan=HOWTO.plan(tr,dial(tr.sport==='board')), move=moveOf(tr,plan);lessons.set(tr.id,move&&{tr,move,plan});}
    return lessons.get(tr.id);
  }
  const can=tr=>{try{return !!tr&&!!lesson(tr);}catch(e){console.warn(e);return false;}};
  // The words need the ride but no 3D view, so they are there even when the browser can't draw.
  const list=()=>mode==='game'&&acts.length?acts:L.coach.steps, inGame=()=>mode==='game'&&acts.length>0;
  function enter(tr){
    const l=lesson(tr);if(!l.coach)l.coach=lessonOf(rideOf(l.move),tr.motion,tr.name);
    if(L===l)return;show?.off();show=null;L=l;step=-1;t=0;actsFor='';yaw=side();tilt=.16;zoom=1;playing=!calm;held=0;cut=true;
  }
  /* ---------- the words ---------- */
  function page(tr){
    enter(tr);const c=L.coach;
    return `<section id="lesson" aria-label="How to do it"><div class="tSteps" role="group" aria-label="Moments of the trick"><button data-ts="-1">Whole trick</button>${c.steps.map((s,i)=>`<button data-ts="${i}"><i>${i+1}</i>${esc(s.name)}</button>`).join('')}</div>
      <div id="tNow" aria-live="polite"></div>
      <details id="tFeet" open><summary>Under your feet</summary><div data-soles></div><p class="soft">Pink shows where to press and which edge works. It is worked out from the ride, not measured in a boot.</p></details>
      <details id="tJoints"><summary>Every joint</summary><p class="tKey"><i style="background:${LEFT}"></i>Left <i style="background:${RIGHT}"></i>Right</p><dl></dl><p class="soft">Angles come from the 3D rider, 0° is a straight joint. Use them as a guide. Try each position at home first, then on easy snow, and learn bigger tricks with a coach.</p></details></section>`;
  }
  /* ---------- small cards over the picture ---------- */
  // When the hand gets there and when it lets go, from the ride on the screen.
  function reach(){
    const {r}=L.coach, k=L.coach.steps.find(s=>s.id==='grab');if(!k)return '';let a=r.at(k.t);while(a>0&&r.surface(a)==='air')a--;
    let from=0,to=0,down=0;for(let i=a+1;i<r.n;i++){down=r.time[i];if(i>a+1&&r.surface(i)!=='air')break;if(r.holds.some(h=>r.num(i,h)>.5)){from||=r.time[i];to=r.time[i];}}
    return from?`On this jump the hand arrives ${max1(from-r.time[a])} s after take-off and lets go ${max1(down-to)} s before landing.`:'';
  }
  const max1=v=>Math.max(.1,v).toFixed(1);
  const CARD={
    care:()=>['For real life too',`<p>Use this tip as an aid on the mountain, to help you land your trick. It is only assistance. Always get help from a professional.</p><p>${esc(care(L.tr))}</p>`],
    // The whole trick at a glance. Tap a line to see that moment.
    steps:()=>['Do this, then this',`<ol class="tList">${L.coach.steps.map((x,i)=>`<li><button data-ts="${i}"><i>${i+1}</i><span><b>${esc(x.name)}</b> ${esc(x.tips[x.first][0])}</span></button></li>`).join('')}</ol>`],
    feet:s=>['Your feet',`<p>${esc(s.tips.feet[0])}</p><div data-soles></div>`],
    grab:()=>{const s=L.coach.steps.find(s=>s.id==='grab');return s?['When to grab',`<p><b>${esc(reach())}</b></p><p>${esc(s.tips.legs[0])}</p><p>${esc(s.tips.shoulders[0])}</p>`]:null;},
    think:()=>['What to think',`<ol>${thoughts(L.tr).map(x=>`<li><b>${esc(x.title)}</b><span>${esc(x.thought)}</span></li>`).join('')}</ol>`]
  };
  const now=()=>L.coach.steps[step<0?stepAt(L.coach,t):step];
  let cardKey='';
  function drawCard(){
    const el=$('tCard'), c=card&&L?CARD[card](now()):null;if(!c)card='';el.hidden=!card;el.dataset.is=card;bar.classList.toggle('carded',!!card);bar.querySelectorAll('[data-tcard]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tcard===card));
    const key=c?c.join('|'):'';if(key===cardKey)return;cardKey=key;el.innerHTML=c?`<header><h3>${c[0]}</h3><button data-tcard="" aria-label="Close">×</button></header>${c[1]}`:'';el.scrollTop=0;if(card==='feet')numbers();
  }
  function open(k){
    if(inGame())return;if(k==='more')return read(true);
    card=k===card?'':k;if(k==='care')seenCare();
    if(card&&skin==='goggles'&&['feet','grab'].includes(card)){skin='dressed';skins();wear();}
    if(card==='grab'){const i=L.coach.steps.findIndex(s=>s.id==='grab');if(i!==step)go(i);}
    drawCard();if(card==='steps')words();poke();
  }
  // The page with everything on it, next to a smaller picture.
  function read(on,quiet){
    if(on)card='';wordy=on;document.body.classList.toggle('reading',on);drawCard();if(!quiet){scrollTo(0,0);if(on){$('v-trick').tabIndex=-1;$('v-trick').focus({preventScroll:true});}else bar.querySelector('[data-tcard=more]').focus({preventScroll:true});}poke();
  }
  const KNOWN='steez-tip-care', seenCare=()=>{try{localStorage.setItem(KNOWN,'1');}catch{}};
  function words(){
    if(!L)return;if(inGame()){play1();return;}const c=L.coach, all=step<0, s=now(), box=$('tNow');
    $('tSay').innerHTML=`<b>${c.steps.indexOf(s)+1}/${c.steps.length} ${esc(s.name)}</b><span>${esc(s.tips[s.first][0])}</span>`;if(card)drawCard();if(!box)return;
    document.querySelectorAll('[data-ts]').forEach(b=>{const on=+b.dataset.ts===step;b.setAttribute('aria-pressed',on);b.classList.toggle('now',all&&+b.dataset.ts===c.steps.indexOf(s));if(on&&b.parentElement.scrollWidth>b.parentElement.clientWidth)b.parentElement.scrollTo({left:b.offsetLeft-b.parentElement.clientWidth/2+b.offsetWidth/2,behavior:calm?'auto':'smooth'});});
    const list=[...BODY].sort((a,b)=>(b[0]===s.first)-(a[0]===s.first)), cited=[...new Map(BODY.flatMap(([k])=>from(s.tips[k],c.board)).map(o=>[o[1],o])).values()];
    box.innerHTML=`<h2><span>${c.steps.indexOf(s)+1}/${c.steps.length}</span>${esc(s.name)}</h2><ul>${list.map(([k,n,color])=>`<li${k===s.first?' class="first"':''}><b style="--c:${color}">${n}</b><span>${esc(s.tips[k][0])}</span></li>`).join('')}</ul>
      <p class="soft">${cited.length?`From ${cited.map(([n,u])=>`<a target="_blank" rel="noopener" href="${u}">${esc(n)}</a>`).join(', ')}. Anything else is our own advice.`:'This is our own advice.'}</p>`;
    const cues=advice(c.board,s.joints).cues, dl=$('tJoints').querySelector('dl');dl.innerHTML=PARTS.map(([id,n],i)=>`<div><dt>${n}<output id="tj-${id}"></output></dt><dd>${esc(cues[i])}</dd></div>`).join('');
    told=0;if(!live)numbers();
  }
  /* ---------- in the game: only the controls ---------- */
  const side=()=>mode==='game'?BEHIND:L.tr.motion.kind==='pipe'?L.move.view:angleOf(L.move);
  // The lines come from howto.js for whatever is in your hands now, and the ride on the screen says when each one starts.
  function learnActs(){
    const rows=school.moves(L.tr), key=L.tr.id+rows.map(r=>r.text+r.html).join('|');if(key===actsFor)return;actsFor=key;
    acts=rows.length?playRows(L.coach,rows,HOWTO.pressed).map(o=>({...o,...rows[o.row]})):[];
    const {kind,mirror}=school.hands(), times=school.landings(L.tr), pads=['Left thumb','Right thumb'];
    $('tGame').innerHTML=`<div id="tNowDo" aria-live="polite"></div>
      ${kind==='touch'?`<div class="tPads">${pads.map(n=>`<span class="tPad"><i></i><small>${n}</small></span>`).join('')}</div>`:`<ol class="labKeys">${acts.filter(a=>a.html).map(a=>`<li data-row="${a.row}"><span>${a.html}</span><b>${a.name}</b></li>`).join('')}</ol>`}
      <div class="tRow"><button data-tgo="-1" aria-label="Previous control">‹</button><button id="tPlay2"></button><button data-tgo="1" aria-label="Next control">›</button></div>
      ${HOWTO.spot(L.tr)?`<a class="btn main" id="tTry" href="#practice-${L.tr.id}"><small>Want to try it?</small><b>Into the lab</b></a>`:''}${times?`<p id="tTimes">Landed in the lab: ${times}</p>`:''}`;
    $('tGame').dataset.steer=mirror?1:0;
  }
  function play1(){
    learnActs();if(!inGame())return;const a=acts[step<0?Math.max(0,actAt(t)):step], key=actsFor+a.row, el=$('tNowDo');if(el.dataset.v===key)return;el.dataset.v=key;
    el.innerHTML=`<b><i>${a.row+1}/${acts.length}</i> <em>${esc(a.name)}</em></b><span>${esc(a.text)}</span>`;
    for(const li of $('tGame').querySelectorAll('[data-row]'))li.classList.toggle('now',+li.dataset.row===a.row);
  }
  const actAt=t=>{let k=0;acts.forEach((a,i)=>{if(t>=a.t-1e-4)k=i;});return k;};
  const DIR={push:[0,1],brake:[0,-1],left:[1,0],right:[-1,0]};
  // The two thumbs as they are on this ride. While a control is being shown its thumb does it, even where the 3D rider got by without.
  function thumbs(){
    const {r}=L.coach, i=r.at(t), w=r.word(i), a=acts[actAt(t)], shown=held>0?1-held/SHOW:-1, p={surface:r.surface(i),held:w.held,low:w.low,move:r.num(i,'move'),gas:r.num(i,'gas'),hand:r.num(i,'hand'),weight:r.num(i,'weight'),sector:w.sector===null?null:r.num(i,'sector')};
    let more=[];if(shown>=0&&a.do.length){more=a.turns?[a.do[shown<.45?0:a.do.length-1]]:a.do;}else if(a.part==='Approach')more=a.do;
    if(school.hands().kind!=='touch'){school.glow($('tGame'),p,more.map(([k,s])=>k+(s===undefined?'':s)));return;}
    let x=p.move, y=p.gas, down=!!(p.held||p.low), gx=p.surface==='air'&&down?p.hand:0, gy=p.surface==='air'&&down?p.weight:0;
    if(more.length){x=y=0;for(const [k,s] of more){if(DIR[k]){x+=DIR[k][0];y+=DIR[k][1];}else down=true;if(k==='grab'){gx=Math.sin(s*Math.PI/4);gy=Math.cos(s*Math.PI/4);}}
      const m=Math.hypot(x,y);if(m>1){x/=m;y/=m;}if(more.length>1&&!a.turns&&x*y===0&&a.do.length>1&&!x)x=Math.sin(shown*2*Math.PI);} // left and right together are small nudges
    const pads=$('tGame').querySelectorAll('.tPad'), flip=$('tGame').dataset.steer==='1', put=(e,x,y,on)=>{if(!e)return;e.firstElementChild.style.transform=`translate(${(x*26).toFixed(1)}px,${(-y*26).toFixed(1)}px)`;e.classList.toggle('on',on);};
    put(pads[flip?1:0],-x,y,Math.hypot(x,y)>.2);put(pads[flip?0:1],gx,gy,down);
  }
  function numbers(){
    if(!L)return;const c=L.coach, w=weightAt(c,t), body=show?.r.touch.body, feet=soles(w,show?tilts(show):[0,0]);
    const html=feetPicture(w,feet)+`<div class="tShare"><span>Left ${w.air?'':Math.round(w.left*100)+'%'}</span><span>Right ${w.air?'':Math.round(w.right*100)+'%'}</span></div><p class="tSoleWords">${esc(soleWords(w,feet))}</p>`;
    for(const box of document.querySelectorAll('[data-soles]'))if(box.offsetParent)box.innerHTML=html;
    if(body)for(const [id] of PARTS){const o=$('tj-'+id), v=reading(id,body);if(o&&o.textContent!==v)o.textContent=v;}
  }
  /* ---------- the picture ---------- */
  function wear(){show?.off();if(!L||!live)return;show=makeShow(L.move,skin==='goggles'?'dressed':skin);show.on();seen=newEyes();cut=true;}
  function draw(gl,dt){
    if(!L||!show||!ready)return;const c=L.coach, gaming=inGame(), s=list()[step], lo=s?s.from:0, hi=s?s.to:c.end, before=t;
    if(playing){
      if(held>0)held-=dt;
      else if(gaming){t+=dt*EASY;const next=(s?[s]:acts).find(a=>a.t>before&&a.t<=t);if(next){t=next.t+1e-4;held=SHOW;}if(t>=hi){t=lo;cut=true;held=s&&s.t>lo?0:SHOW;}}
      else{t+=dt*(slow||s&&!slowOff?SLOW:c.wind&&t>c.wind.from&&t<c.wind.to?WOUND:1);if(s&&before<s.t&&t>=s.t){t=s.t;held=HOLD;}if(t>=hi){t=lo;cut=true;}}
    }
    if(t<before||t-before>.3)cut=true;
    show.to(t);const goggles=skin==='goggles', w=canvas.clientWidth, h=canvas.clientHeight, aim=spotOf(show,lookAt(c,t));cam.aspect=w/h;
    const old=[gl.toneMapping,gl.toneMappingExposure,gl.shadowMap.enabled];gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.enabled=true;
    marks||=makeMarks();marks.group.visible=!goggles&&!gaming;
    if(goggles){if(cut)seen=newEyes();const edge=throughGoggles(show,seen,cut?.5:Math.max(0,t-before),calm);(lens||=makeLens(gl))(scene,cam,0,[],dt,cut,{o:show.look,me:show.r,every:1,moving:playing,wet:null},null,null,0,edge);const ex=placeEye($('tEye'),cam,aim,lookAt(c,t).target,w,h,wordy?.33:(endH+70)/h-.06,Math.min(.72,1-2*((w>=700?48:112)+26)/h));if(ex>.25)bar.classList.add('flip');else if(ex<0)bar.classList.remove('flip');}
    else{
      fromOutside(show);$('tEye').hidden=true;place(w,h,dt);
      if(!gaming)marks.update(show,aim,soles(weightAt(c,t),tilts(show)),cam,near>.3||upper>.3||card==='steps'&&w<700?false:room);gl.render(scene,cam);if(!gaming)tags(lookAt(c,t).target);
    }
    twist(c);$('tTags').hidden=gaming||goggles||wordy||card==='steps'&&w<700;[gl.toneMapping,gl.toneMappingExposure,gl.shadowMap.enabled]=old;cut=false;
    if(document.activeElement!==time||playing)time.value=1000*t/c.end;
    const at=gaming?actAt(t):stepAt(c,t);if(step<0&&at!==was){was=at;words();}if(gaming)thumbs();
    const now=performance.now();if(!gaming&&now-told>120){told=now;numbers();}
  }
  // For the wind-up and the throw the camera moves in on the shoulders and looks down on them a little. It moves out again for the turn.
  const close=()=>{const w=L.coach.wind, s=L.coach.steps[step];return !w||inGame()||card||wordy?0:s?+['wind','throw'].includes(s.id):+(t>w.from&&t<w.to-.1);};
  // The rider as big as the room between the words above and below allows. On the Feet card the camera goes down to the feet.
  const heels=new THREE.Vector3(), chest=new THREE.Vector3();
  function place(w,h,dt){
    near+=((card==='feet'?1:0)-near)*(cut||calm?1:1-Math.exp(-dt*7));upper+=(close()-upper)*(cut||calm?1:1-Math.exp(-dt*5));const snug=1-.42*upper, wide=w>=700, beside=inGame()&&h<520, top=wordy?0:beside?104:!wide?(inGame()?112:192):h<520?48:70, low=wordy||beside?0:endH, tallest=Math.max(120,h-top-low), aside=beside?480:wide&&card?Math.min(180,w*.2):!wide&&L.coach.wind&&!inGame()&&!wordy&&!card?70:0, big=farOf(L.move)/4.9;
    const tall=(2.2*big*(1-near)+.95*near)*h/tallest, broad=(2.1*big*(1-near)+1.05*near)*h/(w-aside*(beside?1.05:1.4)), far=Math.max(tall,broad)/(2*Math.tan(cam.fov*Math.PI/360))*zoom*snug, j=show.joints();
    heels.set(...j[11]).add(new THREE.Vector3(...j[12])).multiplyScalar(.5);heels.y+=.08;heels.lerpVectors(show.centre,heels,near);chest.set(...j[2]).add(new THREE.Vector3(...j[3])).multiplyScalar(.5);heels.lerp(chest,.6*upper);
    cam.setViewOffset(w,h,aside/2,h/2-(top+tallest/2),w,h);cam.updateProjectionMatrix();if(circle&&!on.size&&!card)yaw+=dt*.45*circle;frame(show,yaw,tilt+.26*upper,far*fit,0,heels);cam.updateMatrixWorld();
    // Steps back when a hand, the head or a ski tip would go under the words, and comes in again slowly. Your own zoom still counts on top.
    const midX=w/2-aside/2, midY=top+tallest/2, r=show.r;let need=1;
    if(near<.02&&upper<.02){for(const p of [...j.map(a=>new THREE.Vector3(...a)),...[0,1].flatMap(i=>{const o=footOf(r,i);return [-.8,.9].map(k=>o.at.clone().addScaledVector(o.ahead,k));})]){p.project(cam);const k=fit*zoom;need=Math.max(need,k*Math.abs((p.x+1)*w/2-midX)/((w-aside)/2-10),k*(Math.abs((1-p.y)*h/2-midY)+16)/(tallest/2));}}
    need=Math.min(need,1.8);if(cut&&need>fit){fit=need;cut=false;place(w,h,dt);cut=true;return;}fit+=(need-fit)*(1-Math.exp(-dt*(need>fit?9:.8)));
    const ring=cam.fov?.028/Math.tan(cam.fov*Math.PI/360):.1, y=1-2*top/h;room=[-1+ring*h/w*1.15,1-ring*h/w*1.15-2*Math.max(aside,show&&L.coach.wind&&!wide?118:0)/w,-1+2*low/h+ring*1.15,(wide&&!wordy?1-2*Math.max(top,w>=900?210:165)/h:y)-ring*1.15];
  }
  // The words sit in a row above the rider, in the colors of the lines on the body, so they never cover it.
  function tags(eyes){
    const inside=skin==='body'||skin==='joints', bars=$('tTags').lastElementChild;if(bars.hidden===inside)bars.hidden=!inside;
    const twist=Math.round(show.r.touch.body?.shoulders||0), text={eyes:'Eyes: '+eyes[0].toLowerCase()+eyes.slice(1),shoulders:Math.abs(twist)<5?'Shoulders square to hips':`Shoulders ${Math.abs(twist)}° ${twist>0?'left':'right'} of hips`};
    for(const el of $('tTags').children)if(el.textContent!==text[el.dataset.k])el.textContent=text[el.dataset.k];
  }
  /* Shoulders over hips, seen from above, the way you face is up. It is there in every view, because through your own eyes you can't see your shoulders. */
  let dialFor='';
  const ARC=(a,b,r)=>{const p=v=>{const k=v*Math.PI/180;return `${(-r*Math.cos(k)).toFixed(1)} ${(r*Math.sin(k)).toFixed(1)}`;};return `M${p(a)}A${r} ${r} 0 0 ${b>a?0:1} ${p(b)}`;};
  function twist(c){
    const el=$('tTwist'), w=c.wind, on=!!w&&!inGame()&&!wordy&&!(card==='steps'&&canvas.clientWidth<700);if(el.hidden===on)el.hidden=!on;if(!on)return;
    if(dialFor!==c.board+''){dialFor=c.board+'';el.innerHTML=`<svg viewBox="-50 -46 100 92" aria-hidden="true">${c.board?'<rect class="gear" x="-44" y="-7" width="88" height="14" rx="7"/>':'<rect class="gear" x="-13" y="-42" width="7" height="82" rx="3.5"/><rect class="gear" x="6" y="-42" width="7" height="82" rx="3.5"/>'}<path class="hips" d="M-17 0H17"/><path class="arc"/><path class="arc b"/><g class="sh"><path d="M-30 0H30"/><circle cx="-30" r="6" fill="${LEFT}"/><circle cx="30" r="6" fill="${RIGHT}"/></g><g class="hd"><path d="M-5 -8L0 -19L5 -8z"/><circle r="9"/></g></svg><b></b><span></span>`;}
    const {now,from,thrown,strong}=twistNow(show), u=t-w.lip, side=now>0?'left':'right', lead=w.way>0?'left':'right', far=Math.abs(Math.round(now)), arcs=el.querySelectorAll('.arc');
    el.querySelector('.sh').setAttribute('transform',`rotate(${(-now).toFixed(1)})`);el.querySelector('.hd').setAttribute('transform',`rotate(${(-show.p.neck*180/Math.PI).toFixed(1)})`);
    arcs.forEach((a,i)=>{a.setAttribute('d',Math.abs(now-from)<4?'':ARC(from,now,41));a.style.opacity=strong;if(i)a.setAttribute('transform','rotate(180)');});
    const say=u<w.from-w.lip?'Ready':!thrown?'Wind up':u<.34?`Throw ${lead}`:u<c.steps.at(-1).t-w.lip?'Turn':'Land', more=far<5?'Square to hips':`${far}° ${side} of hips`;
    el.dataset.is=say[0];const [b,s]=[el.children[1],el.children[2]];if(b.textContent!==say)b.textContent=say;if(s.textContent!==more)s.textContent=more;el.setAttribute('aria-label',`Shoulders: ${say}, ${more}`);
  }
  let slowOff=false;
  const poke=()=>{if(live)world().guest(draw);};
  const play=on=>{playing=on;held=0;for(const b of [$('tPlay'),$('tPlay2')])if(b){b.innerHTML=ICON[on?'pause':'play'];b.setAttribute('aria-label',on?'Pause':'Play');}};
  function go(i,at){
    const n=list().length;step=clamp(i,-1,n-1);const s=list()[step];t=s?at??s.from:0;was=-1;cut=true;held=0;slowOff=false;pace();if(calm){t=s?s.t:0;play(false);}else{play(true);if(inGame())held=SHOW;}words();poke();
  }
  // Going round by itself follows the one switch for the whole game. In the lab the camera stays behind you, so the buttons keep their sides.
  const circles=()=>{circle=inGame()?0:spin.pace();$('tCircle').setAttribute('aria-pressed',!!circle);};
  // The two halves of a trick tip: how it is done on snow, and what to press here.
  function mode_(to,quiet){
    mode=to==='game'&&L&&!school.moves(L.tr).length?'real':to;if(!L)return;if(!quiet||mode==='game'){card='';drawCard();}if(mode==='game'){learnActs();if(skin!=='dressed'){skin='dressed';skins();if(live)wear();}}circles();
    const on=inGame();bar.classList.toggle('gaming',on);$('tGame').hidden=!on;bar.querySelectorAll('[data-tmode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tmode===mode));yaw=side();tilt=on?.26:.16;zoom=1;fit=1;if(!quiet)go(-1);
  }
  const pace=()=>$('tSlow').setAttribute('aria-pressed',slow||step>=0&&!slowOff);
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.tmode)mode_(d.tmode);
    else if('tcard' in d){d.tcard?open(d.tcard):open(card);}
    else if(b.id==='tBig')read(false);
    else if(d.tskin){if(d.tskin==='goggles'&&['feet','grab'].includes(card)){card='';drawCard();}skin=d.tskin;skins();wear();poke();}
    else if(d.tgo)move(+d.tgo);
    else if(b.id==='tPlay'||b.id==='tPlay2'){play(!playing);poke();}
    else if(b.id==='tCircle'){spin.set(!circle);if(circle&&skin==='goggles'){skin='dressed';skins();wear();}poke();}
    else if(b.id==='tSlow'){if(step>=0){slowOff=!slowOff;slow=false;}else slow=!slow;pace();}});
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ts]');if(!b||!L)return;if(card==='steps'&&canvas.clientWidth<700)open(card);go(+b.dataset.ts);}); // on a phone the list steps aside, so you see the moment you picked
  addEventListener('keydown',e=>{if(e.key!=='Escape'||!live||document.querySelector('dialog[open]')||!card&&!wordy)return;e.preventDefault();card?open(card):read(false);});
  if(self.ResizeObserver)new ResizeObserver(()=>{endH=$('tEnd').offsetHeight||endH;if(live&&!playing)poke();}).observe(bar.querySelector('#tEnd'));
  // Through your own eyes the bottom of the picture is your body, so the round buttons move up beside the view.
  const skins=()=>{const pov=skin==='goggles';bar.querySelectorAll('[data-tskin]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tskin===skin));bar.classList.toggle('pov',pov);if(!pov)bar.classList.remove('flip');
    const rail=$('tRail'), home=pov?$('tSide'):$('tEnd');if(rail.parentElement!==home)pov?home.append(rail):$('tCard').after(rail);};
  time.addEventListener('input',()=>{const c=L.coach, at=time.value/1000*c.end;play(false);if(step>=0&&(at<c.steps[step].from||at>c.steps[step].to)){step=-1;was=-1;}t=at;poke();if(calm)words();});
  // One finger turns the picture, two bring it nearer. Through the goggles a drag moves your eyes.
  const on=new Map();let gap=0;
  canvas.addEventListener('pointerdown',e=>{if(!live)return;on.set(e.pointerId,[e.clientX,e.clientY]);});
  addEventListener('pointermove',e=>{const old=on.get(e.pointerId);if(!live||!old)return;on.set(e.pointerId,[e.clientX,e.clientY]);const dx=e.clientX-old[0], dy=e.clientY-old[1];
    if(on.size===1){if(skin==='goggles'){seen.look.a=clamp(seen.look.a+dx*.004,-1.2,1.2);seen.look.e=clamp(seen.look.e+dy*.004,-.7,.7);}else{yaw-=dx*.009;tilt=clamp(tilt+dy*.007,-.35,1.5);}}
    else{const [a,b]=[...on.values()], now=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom=clamp(zoom*gap/now,.35,2.2);gap=now;}if(!playing)poke();});
  for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{on.delete(e.pointerId);gap=0;});
  canvas.addEventListener('wheel',e=>{if(!live)return;e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0012),.35,2.2);if(!playing)poke();},{passive:false});

  const move=d=>{const n=list().length, to=step+d;go(to>=n?-1:to<-1?n-1:to);};
  // For tests and for taking pictures: one moment, from any side.
  window.TEACHING=()=>({open,read,mode:mode_,acts,L,show,step,t,skin,playing,at(i,sec,y,ti,z){go(i,sec);play(false);const s=list()[step];t=sec??(s?s.t:0);if(y!==undefined)yaw=y;if(ti!==undefined)tilt=ti;if(z)zoom=z;cut=true;poke();}});
  return {
    spun(){if(L)circles();},can,page,words,move,mode:to=>{mode=to;},
    // What the game calls the trick when the 3D rider does it.
    called(tr){try{return can(tr)?rideMove(lesson(tr).move).p.feat?.name??'':null;}catch(e){console.warn(e);return null;}},
    // Puts the picture on the stage. `goggles` opens it through the rider's own eyes.
    async open(tr,goggles){
      if(goggles!==undefined)skin=goggles?'goggles':skin==='goggles'?'dressed':skin;enter(tr);skins();play(playing);pace();was=-1;
      const c=L.coach;bar.querySelector('#tName strong').textContent=tr.name;bar.querySelector('#tRail [data-tcard=grab]').hidden=!c.steps.some(s=>s.id==='grab');bar.querySelector('[data-tmode=game]').hidden=!school.moves(tr).length;
      mode_(mode,true);if(!live){card='';try{if(!inGame()&&!localStorage.getItem(KNOWN)){card='care';seenCare();}}catch{}}cardKey='';drawCard();$('tTicks').innerHTML=c.steps.map(s=>`<i style="left:${(100*s.t/c.end).toFixed(1)}%"></i>`).join('');words();
      if(!world())return;bar.hidden=false;document.body.classList.add('teaching');live=true;
      if(!ready){await fetchCloth().catch(e=>console.warn(e));ready=true;}
      if(live&&!show)wear();poke();
    },
    close(){if(!live&&!L)return;live=false;bar.hidden=true;document.body.classList.remove('teaching','reading');wordy=false;card='';on.clear();if(show)fromOutside(show);show?.off();show=null;L=null;world()?.guest(null);},
    get on(){return live;},
  };
}
