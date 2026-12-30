/* The people you know: a page in the menu with a gauge for each of them, starting over with everybody, and the buttons for snowballs.
   What they feel is in social.js, what happens on the hill in crowdlife.js. */
import {ASKS} from './crowdlife.js';
// The last thing between you, for the page. Whole sentences, so they can be translated.
const LAST={snake:'You snaked them.',cut:'You cut them off at a jump.',bump:'You bumped into them.',crash:'You knocked them over.',land:'You landed on them.',spray:'You sprayed them with snow.',ball:'You hit them with a snowball.',nice:'They saw you land a good one.',help:'You stopped to help them.',beat:'You beat them in a contest.',lost:'They beat you in a contest.'};

// Project 3D positions into the menu's canvas. No second WebGL context on phones.
const mapHTML=`<section data-circle style="background:#101f35;color:#f3f7ff;border-radius:20px;overflow:hidden;margin:12px 0 20px;text-align:left;line-height:1.35">
  <div style="padding:16px 16px 4px"><strong style="color:#fff;font-size:21px">Social web</strong>
    <div style="font-size:14px;color:#bfd2ed">Drag to orbit · Tap a rider to see what they remember</div></div>
  <canvas tabindex="0" aria-label="3D social web. Rotate with arrow keys or use the rider list below." style="display:block;width:100%;height:clamp(255px,38vh,420px);touch-action:none;cursor:grab"></canvas>
  <div style="padding:4px 16px 16px">
    <div style="display:flex;gap:8px 14px;flex-wrap:wrap;font-size:13px;margin-bottom:12px"><span style="color:#65ecd4">● Friendly</span><span style="color:#ff9b83">● Tense</span><span style="color:#c5dafa">● Familiar</span><span style="color:#d1b2ff">● Crew</span><span style="color:#ffdc72">┄ Word spread</span></div>
    <div style="display:flex;gap:6px"><select aria-label="Focus on a rider" style="min-width:0;flex:1;width:100px;background:#203757;color:white;border:1px solid #587191;border-radius:12px;padding:8px;font:inherit"></select>
    ${['−','+','Reset'].map((s,i)=>'<button type="button" data-orbit="'+i+'" aria-label="'+['Zoom out','Zoom in','Reset view'][i]+'" style="min-width:38px;width:auto;min-height:42px;padding:5px 10px;margin:0;border-radius:12px;background:#304b6c;color:#fff">'+s+'</button>').join('')}</div>
    <div data-memory style="margin-top:12px;font-size:15px;color:#e4efff" aria-live="polite"></div>
  </div></section>`;
function crewLinks(state){
  const c=state.story?.[state.sport==='board'?'board':'ski'],p=c?.picks||{},r=p.departed?p:state.calls?.rides||{};
  if(!c?.done?.film)return [];
  const rows=[
    ['Pip','The first voice you heard at the jam.',[1,3]],
    ['Moss',r.jib?'You shared fries on the Jib Line.':'The driver who got the crew on the road.',[0]],
    ['Juno',r.walls||p.week2?'You know her two-tap count.':'She challenged you in the pipe.',[3]],
    ['Tuck',r.camera||p.week1?'He kept your continuous take.':'He filmed your first lap.',[1,2]],
    ['Rook',p.swap?'You traded takeoffs in Ruka.':'Rook asked who you knew at the jam.',[3]]
  ];
  if(c.told?.copper||p.board!==undefined)rows.push(['Sal',p.board?'The laundromat has the shop number.':'The van carries the shop name.',[1]]);
  return rows.map(([name,feel,links],i)=>({name,feel,id:'crew'+i,links:links.map(n=>'crew'+n),crew:true,seen:true,heard:[]}));
}
export function mountCircle(root,social,state){
  if(!root||!social?.alone)return;
  const canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');if(!ctx)return;
  const select=root.querySelector('select'),memory=root.querySelector('[data-memory]'),you={id:'me',name:'You',links:[],heard:[]};
  let nodes=[],edges=[],focus='me',yaw=0,tilt=.12,zoom=1,drag=null,targets=[],refresh=-Infinity,paint=true,old='',W=0,H=0,last=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const color=o=>o===you?'#ffe589':o.crew?'#d1b2ff':o.gauge<-.06?'#ff9b83':o.gauge>=.12?'#65ecd4':'#c5dafa';
  function read(){
    const all=[...crewLinks(state()),...social.network()];
    if(!all.some(o=>o.id===focus))focus='me';
    const selected=all.find(o=>o.id===focus),near=new Set(selected?.links||[]);
    for(const o of all)if(o.heard.some(h=>h.from===focus)||selected?.heard.some(h=>h.from===o.id))near.add(o.id);
    const pool=[...all].sort((a,b)=>Number(b===selected)-Number(a===selected)||Number(near.has(b.id))-Number(near.has(a.id))).slice(0,32);
    const ids=new Set(pool.map(o=>o.id)),seen=new Set();
    // Stable slots while inspecting different people. A highlighted edge records an actual retelling.
    nodes=[you,...pool.sort((a,b)=>a.id.localeCompare(b.id))];edges=[];
    function join(a,b,heard=false){const k=[a,b].sort().join('|');if(!ids.has(b)||a===b||seen.has(k))return;seen.add(k);edges.push({a,b,heard});}
    for(const o of pool)for(const h of o.heard)join(h.from||pool.find(n=>n.name===h.by)?.id,o.id,true);
    for(const o of pool){if(o.seen)join('me',o.id);for(const b of o.links)join(o.id,b);}
    const key=JSON.stringify(all.map(o=>[o.id,o.name]));
    if(key!==old){select.replaceChildren(new Option('You · '+all.length,'me'),...all.map(o=>new Option(o.name+(o.crew?' · crew':''),o.id)));old=key;}
    select.value=focus;
    const n=selected,l=n?.last,from=l?.by,words=l&&LAST[l.w],told=n?all.filter(o=>o.heard.some(h=>h.from===n.id)).map(o=>o.name):[];
    const msg=n?[n.name+' · '+n.feel,from?'Heard from '+from+'.':null,words,l?.at?'At '+l.at+'.':null,told.length?'Told '+told.join(', ')+'.':null].filter(Boolean).join(' '):
      all.length?(all.length>32?'Showing 32 of '+all.length+'. Choose any rider above. ':'')+'Solid lines show people you met and their connections. Gold dashes show a story passing between riders.':
      'Your first connection starts on the hill. Meet a rider or stop to help someone up.';
    if(memory.textContent!==msg)memory.textContent=msg;
    paint=true;
  }
  function draw(t){
    const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
    const d=Math.min(2,devicePixelRatio||1);
    if(W!==w||H!==h){W=w;H=h;canvas.width=w*d;canvas.height=h*d;ctx.setTransform(d,0,0,d,0,0);}
    const x=w/2,y=h/2,R=Math.min(x,y)*.78*zoom,grad=ctx.createRadialGradient(x,y,0,x,y,w*.72);
    grad.addColorStop(0,'#214265');grad.addColorStop(1,'#101f35');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    const pts=new Map(),n=Math.max(1,nodes.length-1);
    for(let i=0;i<=n;i++){
      const o=nodes[i];if(!o)break;
      const u=i?1-2*(i-.5)/n:0,lat=i?Math.sqrt(1-u*u):0,a=i*2.39996+yaw,
        X=lat*Math.cos(a),Z=lat*Math.sin(a),Y=u*Math.cos(tilt)-Z*Math.sin(tilt),z=Z*Math.cos(tilt)+u*Math.sin(tilt),k=3.5/(3.5-z);
      pts.set(o.id,{o,x:x+X*R*k,y:y+Y*R*k,z,k});
    }
    const ring=R*1.04;ctx.strokeStyle='#ffffff16';ctx.lineWidth=1;
    for(const angle of [0,1.04,2.09]){ctx.beginPath();ctx.ellipse(x,y,ring,ring*.39,yaw+angle,0,7);ctx.stroke();}
    for(const e of edges){
      const a=pts.get(e.a),b=pts.get(e.b);if(!a||!b)continue;
      const active=focus!==you.id&&(e.a===focus||e.b===focus);
      ctx.strokeStyle=e.heard?'#ffdc72':active?'#fff':e.a==='me'?color(b.o)+'88':'#a6c6f74a';
      ctx.lineWidth=active?2.4:e.heard?1.8:1;ctx.setLineDash(e.heard?[5,5]:[]);ctx.lineDashOffset=reduced?0:-t/95;
      ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();
    }
    ctx.setLineDash([]);targets=[...pts.values()].sort((a,b)=>a.z-b.z);
    const textBoxes=[];ctx.font='bold 13px system-ui';ctx.textAlign='center';
    for(const p of targets){
      const o=p.o,c=color(o),on=o.id===focus,r=on?10:o===you?8:6*p.k;
      ctx.fillStyle=c+'25';ctx.beginPath();ctx.arc(p.x,p.y,r+5,0,7);ctx.fill();
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(p.x,p.y,r,0,7);ctx.fill();
      if(on){ctx.strokeStyle='white';ctx.lineWidth=2;ctx.stroke();}
    }
    for(const p of [...targets].reverse().sort((a,b)=>Number(b.o.id===focus)-Number(a.o.id===focus))){
      const name=String(p.o.name).slice(0,18),len=ctx.measureText(name).width+12;
      const X=Math.max(len/2,Math.min(w-len/2,p.x)),Y=Math.min(h-6,p.y+26);
      if(p.y<0||p.x<0||p.x>w||p.y>h||textBoxes.some(b=>Math.abs(X-b.X)<(len+b.len)/2&&Math.abs(Y-b.Y)<20))continue;
      textBoxes.push({X,Y,len});ctx.fillStyle='#101f35df';ctx.fillRect(X-len/2,Y-14,len,19);ctx.fillStyle=color(p.o);ctx.fillText(name,X,Y);
    }
  }
  function choose(id){focus=id;read();if(id!=='me'){const i=nodes.findIndex(o=>o.id===id);if(i>0){yaw=Math.PI/2-i*2.39996;tilt=Math.asin(1-2*(i-.5)/(nodes.length-1))-.48;zoom=1;}}}
  select.onchange=()=>choose(select.value);
  root.querySelectorAll('[data-orbit]').forEach((b,i)=>b.onclick=()=>{if(i===2){yaw=0;tilt=.12;zoom=1;choose('me');}else zoom=Math.max(.6,Math.min(1.8,zoom+(i?.2:-.2)));paint=true;});
  canvas.onkeydown=e=>{if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;e.preventDefault();e.stopPropagation();yaw+=e.key==='ArrowLeft'?-.16:e.key==='ArrowRight'?.16:0;tilt+=e.key==='ArrowUp'?-.16:e.key==='ArrowDown'?.16:0;paint=true;};
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,yaw,tilt,moved:false};};
  canvas.onpointermove=e=>{if(!drag)return;const dx=e.clientX-drag.x,dy=e.clientY-drag.y;if(Math.hypot(dx,dy)>5)drag.moved=true;yaw=drag.yaw+dx*.012;tilt=drag.tilt-dy*.012;paint=true;};
  canvas.onpointercancel=()=>drag=null;
  canvas.onpointerup=e=>{if(drag&&!drag.moved){const r=canvas.getBoundingClientRect(),dist=p=>Math.hypot(p.x-(e.clientX-r.left)*W/r.width,p.y-(e.clientY-r.top)*H/r.height),p=targets.slice().sort((a,b)=>dist(a)-dist(b))[0];if(p&&dist(p)<29)choose(p.o.id);}drag=null;};
  function frame(t){
    if(!root.isConnected||!social.alone)return;
    if(canvas.getClientRects().length){
      if(t-refresh>=2500){read();refresh=t;}
      if(paint||W!==canvas.clientWidth||H!==canvas.clientHeight||(!reduced&&t-last>65&&edges.some(e=>e.heard))){draw(t);paint=false;last=t;}
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

const SHOWN=12;
export function makePeopleUI({world,choice,esc,state,save}){
  const L=()=>world()?.life, S=state;let more=false, sure=false;
  const apply=()=>{const on=L()?.on;if(on){on.solid=S().solid!=='through';on.bubbles=S().bubbles!=='off';on.balls=S().snowballs!=='off';}};
  const pick=(key,v)=>{S()[key]=v;save();apply();};
  const ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<1?'Today':d<2?'Yesterday':`${d} days ago`;};
  function person(o){
    const g=Math.round(o.gauge*50), side=g<0?`right:50%;width:${-g}%`:`left:50%;width:${g}%`, last=o.last&&LAST[o.last.w];
    return `<li><b translate="no">${esc(o.name)}</b><em>${o.feel}</em><i class="gauge ${g<0?'cross':''}" aria-hidden="true"><i style="${side}"></i></i>${last?`<small>${last} <span>${ago(o.last.t)}${o.last.at?` · <span translate="no">${esc(o.last.at)}</span>`:''}</span></small>`:''}</li>`;
  }
  function list(){
    const all=L()?.social.list()||[], some=more?all:all.slice(0,SHOWN);
    if(!L()?.social.alone)return '<p>You are riding with friends, so everyone else out here is a stranger today. The people you know are waiting for you when you ride alone.</p>';
    return all.length?`<ul class="folk">${some.map(person).join('')}</ul>${all.length>some.length?`<button type="button" data-folk="more">Show all ${all.length}</button>`:''}`:'<p>Nobody knows you yet. Go for a ride, talk to people at the base, and watch whose line you cut.</p>';
  }
  const again=()=>`<div class="again">${sure?'<p>Everyone forgets you, friends too. Your cash, gear, tricks and story stay.</p><div class="two"><button type="button" data-folk="yes">Yes, start over</button><button type="button" data-folk="no">Keep them</button></div>':'<button type="button" data-folk="ask">Start over with everyone</button>'}</div>`;
  const body=()=>`${L()?.social.alone?mapHTML:''}${list()}
      ${choice('solid','Running into people',{on:'You bump and crash',through:'Ride through them'},S().solid||'on')}
      ${choice('bubbles','Speech bubbles',{on:'On',off:'Off'},S().bubbles||'on')}
      ${choice('snowballs','Snowballs',{on:'On',off:'Off'},S().snowballs||'on')}<small>Friends online always pass through each other.</small>
      ${L()?.social.alone&&L().social.list().length?again():''}`;
  return {apply,
    set:{solid:v=>pick('solid',v),bubbles:v=>pick('bubbles',v),snowballs:v=>pick('snowballs',v)},
    note(){const l=L()?.social.list()||[], n=l.filter(o=>o.gauge>=.12).length, bad=l.filter(o=>o.gauge<-.22).length;return [n&&(n===1?'1 friend':n+' friends'),bad&&`${bad} annoyed`].filter(Boolean).join(', ');},
    html:()=>`<div id="folkPage">${body()}</div>`,
    wire(el){sure=more=false;const page=el.querySelector('#folkPage');const mount=()=>mountCircle(page.querySelector('[data-circle]'),L()?.social,S);mount();page.onclick=e=>{const k=e.target.closest('[data-folk]')?.dataset.folk;if(!k)return;if(k==='more')more=true;else if(k==='ask')sure=true;else{if(k==='yes'){L().social.forget();world().hang.contacts?.forget();world().hang.needs?.forget();more=false;}sure=false;}page.innerHTML=body();mount();if(sure)page.querySelector('.again').scrollIntoView({block:'nearest'});};},
    run:{ball:()=>L()?.pitch(),say0:()=>L()?.answer(0),say1:()=>L()?.answer(1),say2:()=>L()?.answer(2)},
    // Standing still, a snowball is a button. After somebody hits you with one, your answers take the row for a moment.
    rows(p,rows,moves){
      const l=L();if(!l?.can||p.fix||p.tumble||p.crawling||p.hang||document.body.classList.contains('chatting'))return rows;
      if(l.asks)return l.asks.map((t,i)=>['say'+i,t]);
      if(p.foot?!moves&&!l.target:!rows.length||p.seated)return rows;
      return p.foot&&!moves?[['ball','Throw a snowball'],...rows.filter(r=>r[0]!=='jog')].slice(0,4):[...rows.slice(0,moves?4:3),['ball','Throw a snowball'],...rows.slice(moves?4:3)];
    },
    key(e){if(e.repeat||!L()?.asks)return false;const n=/^(?:Digit|Numpad)([1-3])$/.exec(e.code);return n?L().answer(n[1]-1):false;}
  };
}
