/* The lesson on a trick's page: the motion library's 3D rider doing that trick, cut into moments. For each one you see where to look, what the
   shoulders, legs and feet do, where the weight sits under your soles, how far every joint bends, and which control does it in the game.
   The ride comes from trickmoves.js, the moments from trickcoach.js and the picture from showroom.js. It draws on the game's own canvas
   (W.guest in world.js), so a phone keeps one 3D view. Tricks the game can't ride keep the older demo in hub.js. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {moveOf} from './trickmoves.js';
import {lessonOf,stepAt,lookAt,controlOf,soles,soleWords,weightAt} from './trickcoach.js';
import {from} from './coachview.js';
import {dial} from './rider.js';
import {fetchCloth} from './tailor.js';
import {scene,cam,LEFT,RIGHT,SIGHT,PRESS,rideOf,makeShow,frame,angleOf,farOf,makeMarks,tilts,spotOf,newEyes,throughGoggles,fromOutside,placeEye} from './showroom.js';
import {makeLens} from './views.js';
import {advice,PARTS,reading} from './coach.js';
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const BODY=[['eyes','Eyes',SIGHT],['shoulders','Shoulders','#8f9ba3'],['legs','Legs',LEFT],['feet','Feet',PRESS]];
const ICON={play:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>',pause:'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14" stroke="currentColor" stroke-width="3" fill="none"/></svg>'};
const HOLD=1.3, SLOW=.35; // how long the picture stands still on the moment itself, and how slowly a single moment plays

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

export function makeTeach({world,school,calm=false}){
  const $=id=>document.getElementById(id), stage=$('stage'), canvas=$('canvas'), lessons=new Map();
  let L=null, show=null, marks=null, lens=null, seen=newEyes(), step=-1, t=0, playing=!calm, slow=false, skin='dressed', yaw=.8, tilt=.16, zoom=1, held=0, was=0, told=0, cut=true, ready=false, live=false;
  const bar=document.createElement('div');bar.id='tBar';bar.hidden=true;
  bar.innerHTML=`<div id="tTop"><button data-back>‹ Tricks</button><div class="tSeg" role="group" aria-label="What to show">${[['dressed','Dressed'],['body','Body'],['joints','Joints'],['goggles','Goggles']].map(([k,n])=>`<button data-tskin="${k}">${n}</button>`).join('')}</div></div>
    <div id="tTags" aria-hidden="true"><span data-k="eyes"></span><span data-k="shoulders"></span></div><div id="tEye" hidden><i></i><b></b></div>
    <div id="tEnd"><p id="tDo"></p><div id="tTime"><div id="tTicks" aria-hidden="true"></div><input type="range" min="0" max="1000" value="0" aria-label="Moment in the trick"></div>
    <div class="tRow"><button data-tgo="-1" aria-label="Previous moment">‹</button><button id="tPlay"></button><button id="tSlow" aria-pressed="false">Slow</button><button data-tgo="1" aria-label="Next moment">›</button></div></div>`;
  stage.append(bar);const time=bar.querySelector('input');

  function lesson(tr){
    if(!lessons.has(tr.id)){const plan=HOWTO.plan(tr,dial(tr.sport==='board')), move=moveOf(tr,plan);lessons.set(tr.id,move&&{tr,move,plan});}
    return lessons.get(tr.id);
  }
  const can=tr=>{try{return !!tr&&!!lesson(tr);}catch(e){console.warn(e);return false;}};
  // The words need the ride but no 3D view, so they are there even when the browser can't draw.
  function enter(tr){
    const l=lesson(tr);if(!l.coach)l.coach=lessonOf(rideOf(l.move),tr.motion,tr.name);
    if(L===l)return;show?.off();show=null;L=l;step=-1;t=0;yaw=tr.motion.kind==='pipe'?l.move.view:angleOf(l.move);tilt=.16;zoom=1;playing=!calm;held=0;cut=true;
  }
  /* ---------- the words ---------- */
  function page(tr){
    enter(tr);const c=L.coach;
    return `<section id="lesson" aria-label="How to do it"><div class="tSteps" role="group" aria-label="Moments of the trick"><button data-ts="-1">Whole trick</button>${c.steps.map((s,i)=>`<button data-ts="${i}"><i>${i+1}</i>${esc(s.name)}</button>`).join('')}</div>
      <div id="tNow" aria-live="polite"></div>
      <section id="tFeet" aria-label="Under your feet"><h2>Under your feet</h2><div id="tSoles"></div><p id="tSoleWords"></p><p class="soft">Pink shows where to press and which edge works. It is worked out from the ride, not measured in a boot.</p></section>
      <section id="inGame" data-trick="${tr.id}" aria-label="In the game">${school.howto(tr)}</section>
      <section id="tJoints" aria-label="Every joint"><h2>Every joint</h2><p class="tKey"><i style="background:${LEFT}"></i>Left <i style="background:${RIGHT}"></i>Right</p><dl></dl><p class="soft">Angles come from the 3D rider, 0° is a straight joint. Use them as a guide. Try each position at home first, then on easy snow, and learn bigger tricks with a coach.</p></section></section>`;
  }
  function words(){
    const now=$('tNow');if(!now||!L)return;const c=L.coach, all=step<0, s=c.steps[all?stepAt(c,t):step];
    document.querySelectorAll('[data-ts]').forEach(b=>{const on=+b.dataset.ts===step;b.setAttribute('aria-pressed',on);b.classList.toggle('now',all&&+b.dataset.ts===c.steps.indexOf(s));if(on&&b.parentElement.scrollWidth>b.parentElement.clientWidth)b.parentElement.scrollTo({left:b.offsetLeft-b.parentElement.clientWidth/2+b.offsetWidth/2,behavior:calm?'auto':'smooth'});});
    const list=[...BODY].sort((a,b)=>(b[0]===s.first)-(a[0]===s.first)), cited=[...new Map(BODY.flatMap(([k])=>from(s.tips[k],c.board)).map(o=>[o[1],o])).values()];
    now.innerHTML=`<h2><span>${c.steps.indexOf(s)+1}/${c.steps.length}</span>${esc(s.name)}</h2><ul>${list.map(([k,n,color])=>`<li${k===s.first?' class="first"':''}><b style="--c:${color}">${n}</b><span>${esc(s.tips[k][0])}</span></li>`).join('')}</ul>
      <p class="soft">${cited.length?`From ${cited.map(([n,u])=>`<a target="_blank" rel="noopener" href="${u}">${esc(n)}</a>`).join(', ')}. Anything else is our own advice.`:'This is our own advice.'}</p>`;
    const cues=advice(c.board,s.joints).cues, dl=$('tJoints').querySelector('dl');dl.innerHTML=PARTS.map(([id,n],i)=>`<div><dt>${n}<output id="tj-${id}"></output></dt><dd>${esc(cues[i])}</dd></div>`).join('');
    control(s);told=0;if(!live)numbers();
  }
  // Which thumb, key or button this moment is, over the picture and in the list below it.
  function control(s){
    const rows=school.moves(L.tr), own=controlOf(s,rows), way=L.coach.kind==='turns'&&rows.length&&/^(left|right) turn/i.exec(s.name)?.[1].toLowerCase(), row=way?school.turnTo(way):own, el=$('tDo');el.hidden=!row;if(row)el.innerHTML=`<b>In the game</b><span>${esc(row.text)}</span>${row.html?`<i>${row.html}</i>`:''}`;
    document.querySelectorAll('#inGame .moves li').forEach((li,i)=>li.classList.toggle('now',rows[i]===own&&step>=0));
  }
  function numbers(){
    if(!L)return;const c=L.coach, w=weightAt(c,t), body=show?.r.touch.body, feet=soles(w,show?tilts(show):[0,0]), box=$('tSoles');if(!box)return;
    box.innerHTML=feetPicture(w,feet)+`<div class="tShare"><span>Left ${w.air?'':Math.round(w.left*100)+'%'}</span><span>Right ${w.air?'':Math.round(w.right*100)+'%'}</span></div>`;$('tSoleWords').textContent=soleWords(w,feet);
    if(body)for(const [id] of PARTS){const o=$('tj-'+id), v=reading(id,body);if(o&&o.textContent!==v)o.textContent=v;}
  }
  /* ---------- the picture ---------- */
  function wear(){show?.off();if(!L||!live)return;show=makeShow(L.move,skin==='goggles'?'dressed':skin);show.on();seen=newEyes();cut=true;}
  function draw(gl,dt){
    if(!L||!show||!ready)return;const c=L.coach, s=c.steps[step], lo=s?s.from:0, hi=s?s.to:c.end, before=t;
    if(playing){
      if(held>0)held-=dt;else{t+=dt*(slow||s&&!slowOff?SLOW:1);if(s&&before<s.t&&t>=s.t){t=s.t;held=HOLD;}if(t>=hi){t=lo;cut=true;}}
    }
    if(t<before||t-before>.3)cut=true;
    show.to(t);const goggles=skin==='goggles', w=canvas.clientWidth, h=canvas.clientHeight, aim=spotOf(show,lookAt(c,t));cam.aspect=w/h;
    const old=[gl.toneMapping,gl.toneMappingExposure,gl.shadowMap.enabled];gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.shadowMap.enabled=true;
    marks||=makeMarks();marks.group.visible=!goggles;
    if(goggles){if(cut)seen=newEyes();throughGoggles(show,seen,cut?.5:Math.max(0,t-before),calm);(lens||=makeLens(gl))(scene,cam,0,[],dt,cut,{o:show.look,me:show.r,every:1,moving:playing,wet:null});placeEye($('tEye'),cam,aim,lookAt(c,t).target,w,h,.33);}
    else{
      fromOutside(show);$('tEye').hidden=true;const tall=cam.aspect<1;cam.updateProjectionMatrix();frame(show,yaw,tilt,farOf(L.move)*(tall?1.45:1.05)*zoom,tall?.12:.1);cam.updateMatrixWorld();
      marks.update(show,aim,soles(weightAt(c,t),tilts(show)),cam);gl.render(scene,cam);tags(w,h,lookAt(c,t).target);
    }
    $('tTags').hidden=goggles;[gl.toneMapping,gl.toneMappingExposure,gl.shadowMap.enabled]=old;cut=false;
    if(document.activeElement!==time||playing)time.value=1000*t/c.end;
    const at=stepAt(c,t);if(step<0&&at!==was){was=at;words();}
    const now=performance.now();if(now-told>120){told=now;numbers();}
  }
  const v3=new THREE.Vector3();
  function tags(w,h,eyes){
    const twist=Math.round(show.r.touch.body?.shoulders||0), text={eyes:'Eyes: '+eyes[0].toLowerCase()+eyes.slice(1),shoulders:Math.abs(twist)<5?'Shoulders square to hips':`Shoulders ${Math.abs(twist)}° ${twist>0?'left':'right'} of hips`};let first=null;
    for(const {key,at} of marks.tags){const el=$('tTags').querySelector(`[data-k=${key}]`);v3.copy(at).project(cam);const wide=el.offsetWidth/2+6;let x=(v3.x+1)/2*w, y=(1-v3.y)/2*h;if(key==='shoulders')x+=x<w/2?-wide-14:wide+14;x=clamp(x,wide,w-wide);y=clamp(y,92,h-150);
      if(first&&Math.abs(first[1]-y)<30&&Math.abs(first[0]-x)<first[2]+wide)y=first[1]+32;first||=[x,y,wide];
      if(el.textContent!==text[key])el.textContent=text[key];el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-140%)`;}
  }
  let slowOff=false;
  const poke=()=>{if(live)world().guest(draw);};
  const play=on=>{playing=on;held=0;$('tPlay').innerHTML=ICON[on?'pause':'play'];$('tPlay').setAttribute('aria-label',on?'Pause':'Play');};
  function go(i,at){
    const n=L.coach.steps.length;step=clamp(i,-1,n-1);const s=L.coach.steps[step];t=s?at??s.from:0;was=-1;cut=true;held=0;slowOff=false;pace();if(calm){t=s?s.t:0;play(false);}else play(true);words();poke();
  }
  const pace=()=>$('tSlow').setAttribute('aria-pressed',slow||step>=0&&!slowOff);
  bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.tskin){skin=d.tskin;skins();wear();poke();}
    else if(d.tgo)move(+d.tgo);
    else if(b.id==='tPlay'){play(!playing);poke();}
    else if(b.id==='tSlow'){if(step>=0){slowOff=!slowOff;slow=false;}else slow=!slow;pace();}});
  document.addEventListener('click',e=>{const b=e.target.closest?.('[data-ts]');if(b&&L)go(+b.dataset.ts);});
  const skins=()=>bar.querySelectorAll('[data-tskin]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tskin===skin));
  time.addEventListener('input',()=>{const c=L.coach, at=time.value/1000*c.end;play(false);if(step>=0&&(at<c.steps[step].from||at>c.steps[step].to)){step=-1;was=-1;}t=at;poke();if(calm)words();});
  // One finger turns the picture, two bring it nearer. Through the goggles a drag moves your eyes.
  const on=new Map();let gap=0;
  canvas.addEventListener('pointerdown',e=>{if(!live)return;on.set(e.pointerId,[e.clientX,e.clientY]);});
  addEventListener('pointermove',e=>{const old=on.get(e.pointerId);if(!live||!old)return;on.set(e.pointerId,[e.clientX,e.clientY]);const dx=e.clientX-old[0], dy=e.clientY-old[1];
    if(on.size===1){if(skin==='goggles'){seen.look.a=clamp(seen.look.a+dx*.004,-1.2,1.2);seen.look.e=clamp(seen.look.e+dy*.004,-.7,.7);}else{yaw-=dx*.009;tilt=clamp(tilt+dy*.007,-.35,1.5);}}
    else{const [a,b]=[...on.values()], now=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)zoom=clamp(zoom*gap/now,.35,2.2);gap=now;}if(!playing)poke();});
  for(const k of ['pointerup','pointercancel'])addEventListener(k,e=>{on.delete(e.pointerId);gap=0;});
  canvas.addEventListener('wheel',e=>{if(!live)return;e.preventDefault();zoom=clamp(zoom*Math.exp(e.deltaY*.0012),.35,2.2);if(!playing)poke();},{passive:false});

  const move=d=>{const n=L.coach.steps.length, to=step+d;go(to>=n?-1:to<-1?n-1:to);};
  // For tests and for taking pictures: one moment, from any side.
  window.TEACHING=()=>({L,show,step,t,skin,playing,at(i,sec,y,ti,z){go(i,sec);play(false);const s=L.coach.steps[step];t=sec??(s?s.t:0);if(y!==undefined)yaw=y;if(ti!==undefined)tilt=ti;if(z)zoom=z;cut=true;poke();}});
  return {
    can,page,words,move,
    // Puts the picture on the stage. `goggles` opens it through the rider's own eyes.
    async open(tr,goggles){
      if(goggles!==undefined)skin=goggles?'goggles':skin==='goggles'?'dressed':skin;enter(tr);skins();play(playing);pace();was=-1;
      const c=L.coach;$('tTicks').innerHTML=c.steps.map(s=>`<i style="left:${(100*s.t/c.end).toFixed(1)}%"></i>`).join('');words();
      if(!world())return;bar.hidden=false;document.body.classList.add('teaching');live=true;
      if(!ready){await fetchCloth().catch(e=>console.warn(e));ready=true;}
      if(live&&!show)wear();poke();
    },
    close(){if(!live&&!L)return;live=false;bar.hidden=true;document.body.classList.remove('teaching');on.clear();if(show)fromOutside(show);show?.off();show=null;L=null;world()?.guest(null);},
    get on(){return live;},
  };
}
