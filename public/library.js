/* The motion library page: a wall of small looping clips, and one big view you can walk round.
   Every clip is performed by movelist.js with the game's own ride code and drawn with the game's own rider. A phone can't draw a hundred
   riders at once, so there is one 3D view. Clips you scroll to are drawn once, frame by frame, into a sheet of small pictures, and the sheet
   is what loops on the wall. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {EMPTY,KINDS,SORTS,find,fromQuery,kindOf,toQuery} from './libfind.js';
import {MOVES,GROUPS,moveById,realOf} from './movelist.js';
import {scene,cam,LEFT,RIGHT,PEOPLE,close,makeShow,frame,angleOf,farOf,canSee,newEyes,throughGoggles,fromOutside,spotOf,placeEye} from './showroom.js';
import {lessonOf,lookAt,LEARN} from './trickcoach.js';
import {makeLens} from './views.js';
import {fetchCloth} from './tailor.js';
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), pi=Math.PI, deg=180/pi;
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the picture ---------- */
let gl;
try{gl=new THREE.WebGLRenderer({canvas:$('stage'),antialias:true,powerPreference:'high-performance'});}
catch(e){$('trouble').hidden=false;$('trouble').textContent='This browser can’t draw 3D right now. Close some tabs or try another browser.';throw e;}
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.setPixelRatio(1);

/* ---------- the wall ---------- */
const CELL=200, COLS=8, MOST=64, cards=new Map(), queue=new Set();
const label=m=>PEOPLE.has(m.group)?{faces:'Face',dance:'Dance',together:'Two people'}[m.group]||'Gesture':m.sport==='board'?'Snowboard':'Skis';
for(const [g,title] of GROUPS){
  const list=MOVES.filter(m=>m.group===g), sec=document.createElement('section');sec.id='g-'+g;
  const h=document.createElement('h2');h.textContent=title;const ul=document.createElement('ul');ul.className='grid';sec.append(h,ul);
  for(const m of list){const li=document.createElement('li'), b=document.createElement('button'), c=document.createElement('canvas'), s=document.createElement('small');c.width=c.height=CELL;c.setAttribute('aria-hidden','true');s.textContent=label(m);b.append(c,m.name,s);b.addEventListener('click',()=>open(m));li.append(b);ul.append(li);
    cards.set(m.id,{m,li,canvas:c,ctx:c.getContext('2d'),seen:false,blob:null,sheet:null,frames:0,time:1});}
  $('shelves').append(sec);
}
const byEl=new Map([...cards.values()].map(c=>[c.li,c]));
const eye=new IntersectionObserver(es=>{for(const e of es){const c=byEl.get(e.target);c.seen=e.isIntersecting;
  if(!c.seen){c.sheet?.close?.();c.sheet=null;queue.delete(c);}else if(c.blob)unpack(c);else queue.add(c);}},{rootMargin:'120px'});
byEl.forEach((_,li)=>eye.observe(li));
async function unpack(c){const s=await createImageBitmap(c.blob);if(c.seen&&!c.sheet)c.sheet=s;else s.close();}
const paper=document.createElement('canvas'), pen=paper.getContext('2d',{alpha:false});
let job=null;
// Draws the clips that are on screen, a few frames at a time, so scrolling stays smooth.
function work(){
  const until=performance.now()+14;
  do{
    if(!job){
      const c=queue.values().next().value;if(!c)return;queue.delete(c);
      try{
        const show=makeShow(c.m), long=Math.min(show.length,c.m.id.includes('fall')?9:PEOPLE.has(c.m.group)?8:4), n=Math.min(MOST,Math.max(12,Math.round(long*(long>5?10:12.5))));
        c.frames=n;c.time=long;paper.width=COLS*CELL;paper.height=Math.ceil(n/COLS)*CELL;gl.setSize(CELL,CELL,false);cam.aspect=1;cam.updateProjectionMatrix();show.on();job={c,show,i:0,n,from:show.length-long};
      }catch(e){console.error(c.m.id,e);continue;}
    }
    const {c,show,i,n,from}=job;show.to(from+c.time*i/n);frame(show,angleOf(c.m),close(c.m)?.03:.2,farOf(c.m));gl.render(scene,cam);
    pen.drawImage(gl.domElement,(i%COLS)*CELL,(i/COLS|0)*CELL);if(!i||i===n>>1)c.ctx.drawImage(gl.domElement,0,0);
    if(++job.i===n){show.off();job=null;paper.toBlob(b=>{c.blob=b;if(c.seen)unpack(c);},'image/jpeg',.82);return;} // the paper is needed for the next one, so wait a frame
  }while(performance.now()<until);
}
function wall(now){
  for(const c of cards.values())if(c.sheet&&!calm){const i=Math.floor(now/1000/c.time*c.frames)%c.frames;if(i!==c.shown){c.shown=i;c.ctx.drawImage(c.sheet,(i%COLS)*CELL,(i/COLS|0)*CELL,CELL,CELL,0,0,CELL,CELL);}}
}

/* ---------- finding a move ---------- */
const SEEN='steez-library-seen', wide=matchMedia('(min-width:900px)'), names=new Map(GROUPS), sheet=$('filters');
let seen=[];try{seen=JSON.parse(localStorage.getItem(SEEN))||[];}catch{}
const state=fromQuery(location.search,GROUPS);{const g=/^#g-(\w+)$/.exec(location.hash)?.[1];if(names.has(g))state.type=g;} // #g-faces goes to a section
const one=document.createElement('ul');one.className='grid';$('shelves').prepend(one);
const kinds=KINDS.filter(([k])=>!k||MOVES.some(m=>kindOf(m)===k)), rows={sort:['sorts',SORTS],sport:['kinds',kinds],type:['types',[['','All sections'],...GROUPS]]};
for(const [key,[box,list]] of Object.entries(rows))for(const [v,text] of list){const b=document.createElement('button'), t=document.createElement('span');t.textContent=text;b.append(t);if(key==='type')b.append(document.createElement('small'));b.dataset.v=v;b.addEventListener('click',()=>set({[key]:v}));$(box).append(b);}
let found=find(MOVES,GROUPS,state,seen);
function set(o){Object.assign(state,o);history.replaceState(null,'',location.pathname+toQuery(state));lay();const top=$('shelves').getBoundingClientRect().top;if(top<0)scrollTo({top:Math.max(0,scrollY+top-180)});}
function lay(){
  found=find(MOVES,GROUPS,state,seen);const {list,flat,counts,all}=found, shown=new Set(list), n=list.length;
  for(const c of cards.values())c.li.hidden=!shown.has(c.m);
  if(flat)one.append(...list.map(m=>cards.get(m.id).li));else for(const m of MOVES)$('g-'+m.group).lastChild.append(cards.get(m.id).li);
  one.hidden=!flat;for(const [g] of GROUPS)$('g-'+g).hidden=flat||!list.some(m=>m.group===g);
  for(const [key,[box]] of Object.entries(rows))for(const b of $(box).children){const v=b.dataset.v;b.setAttribute('aria-pressed',state[key]===v);if(key==='type'){const k=v?counts[v]:all;b.lastChild.textContent=k;b.disabled=!k&&state.type!==v;}}
  $('sorts').firstChild.firstChild.textContent=state.q.trim()?'Best match':'Sections';
  $('count').textContent=n===1?'1 move':n+' moves';$('showThem').textContent=n===1?'Show 1 move':`Show ${n} moves`;
  const on=[['q',state.q.trim()&&`“${state.q.trim()}”`],['sport',state.sport&&kinds.find(k=>k[0]===state.sport)[1]],['type',names.get(state.type)],['sort',state.sort&&SORTS.find(k=>k[0]===state.sort)[1]]].filter(o=>o[1]);
  $('picked').replaceChildren(...on.map(([key,text])=>{const b=document.createElement('button');b.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';b.firstChild.textContent=text;b.setAttribute('aria-label','Remove '+text);b.addEventListener('click',()=>{if(key==='q')$('q').value='';set({[key]:''});(wide.matches||key==='q'?$('q'):$('openFilters')).focus({preventScroll:true});});return b;}));
  const many=on.filter(o=>o[0]!=='q').length;$('howMany').hidden=!many;$('howMany').textContent=many;$('clearAll').disabled=!on.length;
  $('none').hidden=!!n;if(!n){const b=document.createElement('button');b.textContent='Show every move';b.addEventListener('click',clear);$('none').replaceChildren(state.q.trim()?`No move fits “${state.q.trim()}”${state.type||state.sport?' with these filters':''}. `:'No move fits these filters. ',b);}
}
function clear(){$('q').value='';set({...EMPTY});}
$('q').value=state.q;$('q').addEventListener('input',()=>set({q:$('q').value}));$('q').addEventListener('keydown',e=>{if(e.key==='Enter')$('q').blur();else if(e.key==='Escape'&&$('q').value){e.preventDefault();$('q').value='';set({q:''});}});
addEventListener('keydown',e=>{if(e.key==='/'&&!$('viewer').open&&!e.target.matches('input')){e.preventDefault();$('q').focus();}});
// On a wide screen the filters stand beside the moves. On a phone they come up as a sheet.
function place(){const from=document.activeElement, y=scrollY;if(sheet.open)sheet.close();if(!wide.matches)return;sheet.show();if(from!==document.body)from.focus({preventScroll:true});else document.activeElement.blur();scrollTo(0,y);} // opening it takes the focus and scrolls to it, which nobody asked for
wide.addEventListener('change',place);place();
$('openFilters').addEventListener('click',()=>sheet.showModal());for(const id of ['shutFilters','showThem'])$(id).addEventListener('click',()=>sheet.close());$('clearAll').addEventListener('click',clear);
sheet.addEventListener('click',e=>{if(e.target===sheet&&!wide.matches)sheet.close();});sheet.addEventListener('cancel',e=>{if(wide.matches)e.preventDefault();});
const saw=m=>{seen=[m.id,...seen.filter(id=>id!==m.id)].slice(0,60);try{localStorage.setItem(SEEN,JSON.stringify(seen));}catch{}};
lay();

/* ---------- the big view ---------- */
const view={show:null,playing:true,speed:1,skin:'dressed',spin:0,yaw:.8,tilt:.2,zoom:1,t:0};
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
const playing=on=>{view.playing=on;$('play').innerHTML=on?PAUSE:PLAY;$('play').setAttribute('aria-label',on?'Pause':'Play');};
// Whether the camera goes round by itself, and how fast, is one choice for the whole game: the same one as in the menu and on the Gear page (hub.js).
const GAME='laps-v1', settings=()=>{try{return JSON.parse(localStorage.getItem(GAME))||{};}catch{return {};}}, pace=()=>{const s=settings();return s.circle===true?s.circleSpeed||1:0;};
const spinning=(on,keep)=>{if(keep)try{localStorage.setItem(GAME,JSON.stringify({...settings(),circle:on}));}catch{}view.spin=on?pace()||1:0;$('spin').setAttribute('aria-pressed',!!on);};
const listed=()=>found.list.length?found.list:MOVES;
function dropJob(){if(job){job.show.off();queue.add(job.c);job=null;}}
let lens=null, sees=newEyes(), jumped=true;
function wear(t){
  const goggles=view.skin==='goggles'&&canSee(view.move);$('skins').querySelector('[data-skin=goggles]').hidden=!canSee(view.move);
  view.show?.off();view.show=makeShow(view.move,view.skin==='goggles'?'dressed':view.skin);view.goggles=goggles;view.coach=null;jumped=true;if(!goggles)$('eye').hidden=true;view.show.on();view.t=t;$('readout').textContent='';$('viewer').classList.toggle('day',goggles);$('readout').style.top=$('viewer').querySelector('header').getBoundingClientRect().bottom+10+'px';}
function open(m,push=true){
  dropJob();saw(m);const fresh=!$('viewer').open;view.move=m;$('moveName').textContent=m.name;$('moveNote').textContent=m.note;{const real=realOf(m.id),a=$('moveReal');a.hidden=!real;if(real){a.href=real.url;$('moveBy').textContent=real.by;}}{const id=LEARN(m.id), a=$('moveLearn'), t=typeof TRICKS!=='undefined'&&TRICKS.all.find(t=>t.id===id);a.hidden=!t;if(t)a.href='/play#t-'+id;}view.yaw=angleOf(m);view.zoom=1;if(fresh)view.tilt=.2;
  if(fresh)$('viewer').showModal();if(push)history.replaceState(null,'',location.pathname+location.search+'#'+m.id);document.title=m.name+' · SWFT SNOW';size();wear(0);playing(true);if(fresh)$('stage').focus({preventScroll:true});
}
function shut(){fromOutside(view.show);$('eye').hidden=true;view.show?.off();view.show=null;history.replaceState(null,'',location.pathname+location.search);document.title='Motion library · SWFT SNOW';gl.setPixelRatio(1);cards.get(view.move?.id)?.li.querySelector('button').focus({preventScroll:true});}
$('viewer').addEventListener('close',shut);$('close').addEventListener('click',()=>$('viewer').close());
function size(){if(!$('viewer').open)return;const w=innerWidth,h=$('viewer').clientHeight||innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
addEventListener('resize',size);
const go=by=>{const l=listed(), i=l.indexOf(view.move);open(l[(i+by+l.length)%l.length]);}, step=by=>{playing(false);view.t=clamp(view.t+by/60,0,view.show.length);};
$('play').addEventListener('click',()=>playing(!view.playing));$('back').addEventListener('click',()=>step(-1));$('next').addEventListener('click',()=>step(1));$('before').addEventListener('click',()=>go(-1));$('after').addEventListener('click',()=>go(1));$('spin').addEventListener('click',()=>spinning(!view.spin,true));
$('time').addEventListener('input',()=>{playing(false);view.t=$('time').value*view.show.length;});
const choose=(box,name,f)=>$(box).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$(box).querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b));f(b.dataset[name]);});
choose('speeds','speed',v=>{view.speed=+v;});choose('skins','skin',v=>{view.skin=v;wear(view.t);});
const held=new Map();let gap=0;
$('stage').addEventListener('pointerdown',e=>{$('stage').setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);spinning(false);});
$('stage').addEventListener('pointermove',e=>{const was=held.get(e.pointerId);if(!was)return;held.set(e.pointerId,[e.clientX,e.clientY]);
  if(held.size===1&&view.goggles){sees.look.a=clamp(sees.look.a+(e.clientX-was[0])*.004,-1.2,1.2);sees.look.e=clamp(sees.look.e+(e.clientY-was[1])*.004,-.7,.7);}
  else if(held.size===1){view.yaw-=(e.clientX-was[0])*.009;view.tilt=clamp(view.tilt+(e.clientY-was[1])*.007,-.5,1.5);}
  else{const [a,b]=[...held.values()], now=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)view.zoom=clamp(view.zoom*gap/now,.3,2.4);gap=now;}});
for(const k of ['pointerup','pointercancel'])$('stage').addEventListener(k,e=>{held.delete(e.pointerId);gap=0;});
$('stage').addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(e.deltaY*.0012),.3,2.4);},{passive:false});
$('viewer').addEventListener('keydown',e=>{const typing=e.target.matches('input');if(e.key===' '&&!e.target.matches('button')){e.preventDefault();playing(!view.playing);}else if(e.key==='ArrowLeft'&&!typing){e.preventDefault();step(-1);}else if(e.key==='ArrowRight'&&!typing){e.preventDefault();step(1);}});
addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.classList.add('keys');});playing(true);spinning(pace()>0);
// The angles a coach would ask for, measured on the joints you see.
const bend=(a,b,c)=>180-V(...a).sub(V(...b)).angleTo(V(...c).sub(V(...b)))*deg;
let told=0;
function tell(now){
  if(view.skin!=='joints'||now-told<100)return;told=now;const j=view.show.joints(), p=view.show.p, c=view.show.ride.course, L=`<i style="background:${LEFT}"></i>`, R=`<i style="background:${RIGHT}"></i>`, two=(a,b)=>`${L}${Math.round(a)}° ${R}${Math.round(b)}°`;
  const line=(a,b)=>V(...j[a]).sub(V(...j[b])).setY(0), h=line(0,1), s=line(2,3), twist=Math.atan2(h.clone().cross(s).y,h.dot(s))*deg, up=Math.min(...[11,12].map(i=>j[i][1]-c.height(j[i][2],j[i][0]-c.centre(j[i][2]))));
  $('readout').innerHTML=[['Knee bend',two(bend(j[0],j[9],j[11]),bend(j[1],j[10],j[12]))],['Elbow bend',two(bend(j[2],j[5],j[7]),bend(j[3],j[6],j[8]))],['Upper body twist',`${Math.abs(Math.round(twist))}° ${Math.abs(twist)<2?'':twist>0?'left':'right'}`],['Off the snow',Math.max(0,up-.1).toFixed(1)+' m'],['Speed',Math.round(p.v*3.6)+' km/h']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
// Through the rider's goggles, with a ring on the spot to look at.
function look(s,on,dt){
  view.coach||=lessonOf(s.ride);if(jumped)sees=newEyes();const edge=throughGoggles(s,sees,jumped?.5:Math.max(0,on),calm);
  (lens||=makeLens(gl))(scene,cam,0,[],dt,jumped,{o:s.look,me:s.r,every:1,moving:view.playing,wet:null},null,null,0,edge);jumped=false;
  const o=lookAt(view.coach,view.t);placeEye($('eye'),cam,spotOf(s,o),o.target,innerWidth,$('viewer').clientHeight||innerHeight,.3);
}
let last=0;
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;requestAnimationFrame(tick);
  if(!view.show){work();wall(now);return;}
  const s=view.show;if(view.playing){view.t+=dt*view.speed;if(view.t>=s.length)view.t=0;}
  if(view.spin)view.yaw+=dt*.45*view.spin;
  if(view.t<(s.t??0)||view.t-(s.t??0)>.3)jumped=true;const was=s.t??view.t;s.to(view.t);
  if(view.goggles){look(s,view.t-was,dt);if(document.activeElement!==$('time')||view.playing)$('time').value=view.t/s.length;return;}
  fromOutside(s);const tall=cam.aspect<.8;frame(s,view.yaw,view.tilt,farOf(s.move)*(tall?1.6:1.05)*view.zoom,tall?.18:.08);gl.render(scene,cam);
  if(document.activeElement!==$('time')||view.playing)$('time').value=view.t/s.length;tell(now);
}
await fetchCloth().catch(e=>console.warn(e));
const asked=()=>moveById(decodeURIComponent(location.hash.slice(1)));
addEventListener('hashchange',()=>{const m=asked();if(m)open(m,false);});
if(asked())open(asked(),false);else $(location.hash.slice(1))?.scrollIntoView(); // #g-faces goes to a shelf
requestAnimationFrame(tick);
// For tests and for taking pictures: one move at one moment, from any side.
window.library={open:id=>open(moveById(id)),at(t,yaw,tilt,zoom){playing(false);spinning(false);view.t=t;if(yaw!==undefined)view.yaw=yaw;if(tilt!==undefined)view.tilt=tilt;if(zoom)view.zoom=zoom;},view,cards,get busy(){return queue.size+!!job;}};
