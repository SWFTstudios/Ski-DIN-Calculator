/* What your hands can do while you are off your skis or board: a small panel of tiles. Open it with J, the Hands button or a click of the left stick.
   Every tile has a number, so it is J, then 2 for a high five. The gestures themselves are in gestures.js and hangout.js, the snowballs in crowdlife.js. */
import {SAY,line} from './chatter.js';
const svg=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`, P=d=>svg(`<path d="${d}"/>`);
const PALM='M8 13V6.2a1.3 1.3 0 0 1 2.6 0V11V4.6a1.3 1.3 0 0 1 2.6 0V11V5.4a1.3 1.3 0 0 1 2.6 0V12V8a1.3 1.3 0 0 1 2.6 0v6.5a6.5 6.5 0 0 1-6.5 6.5c-2.6 0-4-1.2-5.2-3.2L4 13.6a1.35 1.35 0 0 1 2.2-1.5L8 14.4';
export const ICONS={
  wave:P(PALM+'M20.5 3.2a5 5 0 0 1 1.7 3.3M3.6 3.4A5.4 5.4 0 0 0 2 6.8'),
  five:P(PALM+'M20.6 2.4l-1 1.7M23 5.4l-1.9.8M3.6 2.8l1.2 1.6'),
  fist:P('M4.5 10.5a2 2 0 0 1 2-2h.6a2 2 0 0 1 3.4-1 2 2 0 0 1 3.4 0 2 2 0 0 1 3.4 1 2 2 0 0 1 2.2 2V14a5 5 0 0 1-5 5H10a5.5 5.5 0 0 1-5.5-5.5zM8.5 8.7v3M12 8v3.7M15.5 8.5v3.2M4.8 13.4h6.4a1.6 1.6 0 0 0 0-3.1'),
  point:P('M3 9.5h11.5M14.5 7.2h5.2a1.4 1.4 0 0 1 0 2.8H12M14 10h1.8a1.4 1.4 0 0 1 0 2.8h-1.3a1.4 1.4 0 0 1 0 2.8h-1.2a1.4 1.4 0 0 1-.2 2.7H9.5A6.5 6.5 0 0 1 3 12'),
  clap:P('M7.5 20.5l-3-5.2a1.3 1.3 0 0 1 2.2-1.3l1.4 2.2L5 10.6a1.3 1.3 0 0 1 2.2-1.3l3 4.8L6.7 8a1.3 1.3 0 0 1 2.2-1.3l3.7 6-2-4a1.3 1.3 0 0 1 2.3-1.2l3 5.6c1.6 3 .6 5.8-1.8 7.2-2.2 1.2-4.7 1.3-6.6.2M15 6.5l.6-3M18 8l2.2-2.2M19 11.2l3-.4'),
  cheer:P('M12 8.5a2.3 2.3 0 1 0 0-4.6 2.3 2.3 0 0 0 0 4.6zM12 10v6M12 11.5L6.5 7 5 2.8M12 11.5L17.5 7 19 2.8M12 16l-3 5.5M12 16l3 5.5'),
  come:P('M9 14.5a5.5 5.5 0 1 0 5.5-5.5H4M7.5 5.2L3.7 9l3.8 3.8'),
  ball:svg('<circle cx="14.5" cy="9.5" r="6"/><path d="M11.8 8a3 3 0 0 1 2.2-1.7M2 15.5l4.5-1.8M3.5 20l5-3.2M2.5 11l3.5-1"/>'),
  pocket:P('M5 4h14v9a7 7 0 0 1-14 0zM5 8h14M9 12.5h6'),
  sit:svg('<circle cx="9" cy="4.5" r="2.2"/><path d="M9 8.5v6.5h6l1.5 6M9 11.5h5M4 18.5h6"/>'),
  hop:svg('<circle cx="12" cy="4.2" r="2.2"/><path d="M12 7.5v5.5l-4 2 1 3M12 13l4 1.5-1 3.5M7 9l5 0 5-2M7 21.5h10"/>'),
  crawl:svg('<circle cx="19" cy="9" r="2.2"/><path d="M16 11.5L7.5 12 5 18.5H2M15.5 11.7L17 18.5h3M8 12.2l2.5 6.3"/>'),
  more:svg('<circle cx="6" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18" cy="12" r="1.3"/>'),
  say:P('M4 5h16v11h-9l-4.5 4v-4H4z')
};
/* The tiles for this moment. `p` is you, `w` has what the world says: snowballs left, someone near enough for a high five, and what the base adds. */
export function tiles(p,w={}){
  return [
    ['wave','Wave','wave'],['five','High five','high-five'],['fist','Fist bump','fist-bump'],['point','Point','over-there'],['clap','Clap','clapping'],
    ['cheer','Cheer','celebrate'],['come','Come over','come-here'],
    ...w.balls==null?[]:[['ball','Snowball','',String(w.balls)]],
    ['pocket',p.haul?'Change hold':p.pockets?'Hands out':'Pockets'],['sit','Sit'],['hop','Jump'],['crawl','Crawl'],
    ...w.say?[['say','Say something']]:[],...w.base?[['more','More']]:[]
  ].filter(([k])=>!(p.haul&&k==='crawl'||w.base&&k==='come'||w.say&&k==='fist')); // twelve fit, and `more` has these two as well
}
export function makeHandsUI({world,host,run,hang,company=()=>false,names,esc,open:opened,rand=Math.random}){
  const el=document.createElement('div');el.id='hands';el.hidden=true;el.setAttribute('role','group');el.setAttribute('aria-label','What your hands can do');host.append(el);
  let drawn='', list=[];
  const free=p=>!!p?.foot&&!(p.sled>0)&&!p.fix&&!p.tumble&&!p.down&&!p.seated&&!p.crawling;
  const around=()=>{const W=world(), H=W?.hang;return {balls:W?.life?.can?W.life.pocket:null,base:!!H?.on,say:!!company()};};
  function draw(){
    if(el.hidden)return;const p=world()?.stats();if(!free(p)||hang()?.open)return shut();
    list=tiles(p,around());const n=names(), key=JSON.stringify([list,n.rodeoR,n.keys]);if(key===drawn)return;drawn=key;const at=[...el.children].indexOf(document.activeElement);
    el.innerHTML=list.map(([k,t,,c],i)=>`<button data-hand="${k}">${ICONS[k]}<span>${t}</span>${c?`<em>${esc(c)}</em>`:''}${n.keys&&i<10?`<kbd>${(i+1)%10}</kbd>`:''}</button>`).join('');if(at>=0)el.children[at]?.focus();
  }
  function shut(){if(el.hidden)return;el.hidden=true;drawn='';document.body.classList.remove('handsOpen');}
  function toggle(){
    if(!el.hidden)return shut();const p=world()?.stats();if(!free(p)||hang()?.open)return;
    el.hidden=false;document.body.classList.add('handsOpen');opened();draw();
  }
  // Someone you know, or a friendly stranger, says hello when you wave from close by.
  function greet(){
    const W=world(), p=W?.stats();if(!p?.foot||p.gestT>0)return false;W.hang?.greet();const L=W.life;if(!L?.people)return true;
    const o=L.people.filter(o=>Math.hypot(o.p.s-p.s,o.p.x-p.x)<14&&!(o.p.tumble>0)).sort((a,b)=>Math.hypot(a.p.s-p.s,a.p.x-p.x)-Math.hypot(b.p.s-p.s,b.p.x-p.x))[0];
    if(o)setTimeout(()=>{if(world()?.life===L)L.say(o,line(L.social.gauge(o.id)<-.22?SAY.cold:L.social.met(o.id)?SAY.yo:SAY.hey,{},rand),{now:true});},600);return true;
  }
  function pick(k){
    const t=list.find(t=>t[0]===k);if(!t)return;shut();
    if(k==='wave')greet();else if(t[2])world().hang?.gesture(t[2]);else run({pocket:'regrip',say:'lines',more:'gestures'}[k]||k);
  }
  el.onclick=e=>{const k=e.target.closest('[data-hand]')?.dataset.hand;if(k)pick(k);};
  return {el,draw,shut,toggle,greet,
    // The same tiles for a phone in your hand (pad.js).
    get choices(){return el.hidden?null:{title:'Hands',bye:'Close',list:list.map(t=>[t[1],''])};},choose(i){i<0?shut():list[i]&&pick(list[i][0]);},get open(){return !el.hidden;},
    // While it is open: a number picks, Escape closes, and Enter or Space press the tile you have moved to.
    key(e,move){
      if(el.hidden||e.repeat)return false;const n=/^(?:Digit|Numpad)([0-9])$/.exec(e.code);
      if(n){const t=list[(+n[1]+9)%10];if(t)pick(t[0]);return true;}
      if(e.code==='Escape'){shut();return true;}
      const way={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'}[e.code];if(way){move(way);return true;}
      if(['Enter','Space'].includes(e.code)&&el.contains(document.activeElement)){document.activeElement.click();return true;}
      return false;
    }};
}
