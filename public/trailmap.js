/* The trail map of each mountain: every slope and lift where it really is, on real height lines. Tap a slope to ride it.
   Big mountains also have a close view of each side, and any map can be zoomed and dragged. The maps of the resorts in resorts.js are
   fetched from maps/ when you look at them. */
import {SLOPES,LIFTS} from './ruka.js';
import CONTOURS from './contours.js';
import {TRAILS} from './tremblant.js';
import * as T from './tremblantmap.js';
import {RUNS,PEAKS,mountainOf,loadRun,landOf} from './course.js';
import {RESORTS} from './resorts.js';
import {CLOSED_INK,closedWhy} from './closed.js';
export const COLOURS={green:'#1c9a55',blue:'#1f63e0',red:'#dd2c1c',black:'#1b1f2a',free:'#c98a00',park:'#8a3fd0',double:'#1b1f2a'};
const esc=s=>s.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const read=list=>list.map(([id,no,title,level,length,fall,top,path,side,kind,,size])=>({id,no,title,level,length,fall,top,side,kind,size,at:path.split(' ').map(p=>p.split(',').map(Number))}));
// The part of the map that holds these trails, with room around them, never much wider or taller than a phone shows well.
function frame(list,room=130){
  const x=list.flatMap(l=>l.at.map(p=>p[0])), y=list.flatMap(l=>l.at.map(p=>p[1])), a=Math.min(...x)-room, b=Math.min(...y)-room;let w=Math.max(...x)+room-a, h=Math.max(...y)+room-b;
  const W=Math.max(w,h/1.25), H=Math.max(h,W*.72);return [a-(W-w)/2,b-(H-h)/2,W,H].map(Math.round);
}
const MAPS={
  ruka:{name:'Ruka',lines:read(SLOPES),contours:CONTOURS,major:100,lifts:LIFTS,links:[],levels:{green:'First turns',blue:'Easy',red:'Medium',black:'Hard',free:'Never groomed',park:'Park'}},
  tremblant:{name:'Tremblant',lines:read(TRAILS),contours:T.CONTOURS,major:200,lifts:T.LIFTS,links:T.LINKS,sides:{'':'All',South:'South',Soleil:'Soleil',North:'North',Edge:'Edge'},
    levels:{green:'Easy',blue:'Difficult',black:'Very difficult',double:'Extreme ◆◆',park:'Snowpark'}}
};
function ready(m){
  m.own=m.lines.filter(l=>l.kind!=='top'); // several trails in a row are drawn only when picked
  m.box={'':m.name==='Ruka'?[250,20,1790,2220]:frame(m.own)};for(const k in m.sides)if(k)m.box[k]=frame(m.own.filter(l=>l.side===k));
  // Number plates go where there is most room, away from the ones already placed. Short slopes have least choice, so they go first.
  for(const l of [...m.own].sort((a,b)=>a.length-b.length)){
    const room=p=>Math.min(200,...m.own.filter(o=>o.badge).map(o=>Math.hypot(o.badge[0]-p[0],o.badge[1]-p[1])));
    l.badge=[.5,.42,.58,.34,.66,.26,.74,.18,.82,.1,.9].map(k=>along(l.at,k)).reduce((a,p)=>room(p)>room(a)+8?p:a);
  }
  return m;
}
Object.values(MAPS).forEach(ready);
// The map of a resort, fetched the first time.
export async function loadMap(id){
  const r=RESORTS.find(r=>r.id===id), peak=PEAKS.find(p=>p.id===id);
  if(!MAPS[id]&&peak){const m=(await import('./peaks.js')).peakMap(id);return MAPS[id]=ready({name:peak.name,named:true,...m,lines:read(m.lines),major:200,levels:{green:'Easy',black:'Hard',double:'Biggest jumps'}});}
  // A world somebody built: only the last one is kept.
  if(!MAPS[id]&&id.startsWith('own2')){await loadRun(id);const m=(await import('./peaks.js')).mapOf(landOf(id));for(const k in MAPS)if(k.startsWith('own2'))delete MAPS[k];return MAPS[id]=ready({name:'This world',named:true,...m,lines:read(m.lines),major:200,levels:{green:'Easy',blue:'Medium',black:'Hard',double:'Expert'}});}
  if(MAPS[id]||!r)return MAPS[id];
  const M=await import(`./maps/${id}.js`), sides=Object.keys(r.sides);
  return MAPS[id]=ready({name:r.name,named:true,lines:read(r.trails.map(t=>[...t.slice(0,7),M.LINES[t[0]],...t.slice(8)])),contours:M.CONTOURS,major:200,lifts:M.LIFTS,links:M.LINKS,
    sides:sides.length>1?{'':'All',...Object.fromEntries(sides.map(s=>[s,s]))}:undefined,levels:{green:'Easy',blue:'Intermediate',black:'Advanced',double:'Experts only ◆◆',park:'Terrain park'}});
}
// A point part of the way along a line.
export function along(at,k){
  const d=at.slice(1).map((p,i)=>Math.hypot(p[0]-at[i][0],p[1]-at[i][1]));let left=d.reduce((a,b)=>a+b)*k;
  for(const [i,n] of d.entries()){if(left<=n)return at[i].map((v,j)=>v+(at[i+1][j]-v)*left/n);left-=n;}return at.at(-1);
}
// Smooth corners: the line through the middle of each leg, bending at each point.
function curve(at){let d=`M${at[0]}`;for(let i=1;i<at.length-1;i++)d+=`Q${at[i]} ${at[i].map((v,j)=>(v+at[i+1][j])/2)}`;return d+`L${at.at(-1)}`;}
// The trails you ride on down after this one, each from where you come onto it.
export function onward(id){
  return (RUNS[id]?.legs||[]).slice(1).map(({id,at})=>{
    const l=MAPS[mountainOf(id)].lines.find(l=>l.id===id), k=Math.min(.98,at/l.length), from=along(l.at,k), whole=l.at.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-l.at[i][0],p[1]-l.at[i][1]),0);let gone=0;
    return {...l,at:[from,...l.at.filter((p,i)=>i&&(gone+=Math.hypot(p[0]-l.at[i-1][0],p[1]-l.at[i-1][1]))>whole*k)]};
  });
}
const toLine=(p,at)=>Math.min(...at.slice(1).map((b,i)=>{const a=at[i],x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t);}));
/* Which slope a tap means: a number plate if you hit one, or else the nearest line. `reach` is how far off you may be, in metres. */
export function slopeAt(x,y,reach,map='ruka',side='',plates=true){
  const lines=MAPS[map].own.filter(l=>!side||l.side===side);
  const p=[x,y], far=l=>Math.hypot(l.badge[0]-x,l.badge[1]-y), near=lines.reduce((a,l)=>far(l)<far(a)?l:a);if(plates&&far(near)<reach*.55)return near.id;
  const best=lines.map(l=>[toLine(p,l.at),l.id]).sort((a,b)=>a[0]-b[0])[0];return best[0]<reach?best[1]:'';
}
const KIND={glade:'Glade',mogul:'Moguls',park:'Snowpark',top:'Top to bottom',bowl:'Open bowl, never groomed'}, SIZE={S:'Small park',M:'Medium park',L:'Large park',XL:'Expert park',pipe:'22 ft halfpipe'};
const ink=l=>l.kind==='park'||l.kind==='pipe'?COLOURS.park:COLOURS[l.level];
const km=m=>m<1000?m+' m':(m/1000).toFixed(1)+' km';
const wayDown=l=>{const on=onward(l.id);return on.length?`<em>${km(RUNS[l.id].finish)} to the bottom: on down ${on.map(o=>esc(o.title)).join(', ')}</em>`:'';};
const shutLine=l=>closedWhy(l.id)?`<em class="shut">Closed: ${esc(closedWhy(l.id))}</em>`:'';
const about=(l,m)=>`<b style="--c:${ink(l)}">${esc(l.no||'•')}</b><span><strong>${esc(l.title)}</strong>${[m.levels[l.level],SIZE[l.size]||KIND[l.kind],`${l.length} m long`,`${l.fall} m down`].filter(Boolean).join(' · ')}${shutLine(l)}${wayDown(l)}</span>`;
/* A trail's name along its line, for resorts that don't number their trails. Parks come first, then long trails, and a name that would
   run into another is left out until you look closer. */
function names(list,w,box,on,far){
  const size=w(far?50:44), room=size*(far?2.6:1.2), out=[], taken=[];
  for(const l of [...list].sort((a,b)=>(b===on)-(a===on)||!!b.size-!!a.size||b.length-a.length)){
    const long=l.title.length*size*.56, d=l.at.slice(1).map((p,i)=>Math.hypot(p[0]-l.at[i][0],p[1]-l.at[i][1])), whole=d.reduce((a,b)=>a+b,0);if(whole<long*1.05&&l!==on)continue;
    // Try the middle of the line first, then higher and lower.
    for(const mid of [.5,.35,.65,.2,.8]){
      const k=[mid-long/whole/2,mid+long/whole/2];if((k[0]<.01||k[1]>.99)&&l!==on)continue;
      const spots=Array.from({length:Math.ceil(long/size/1.2)+1},(_,i,a)=>along(l.at,Math.max(0,Math.min(1,k[0]+(k[1]-k[0])*i/Math.ceil(long/size/1.2)))));
      if(spots.some(p=>p[0]<box[0]+size||p[0]>box[0]+box[2]-size||p[1]<box[1]+size||p[1]>box[1]+box[3]-size)||taken.some(t=>spots.some(p=>Math.hypot(p[0]-t[0],p[1]-t[1])<room)))continue;
      // A name only sits where the line is fairly straight, and on a smoothed copy of it, so its letters never bunch up in a bend.
      const from=Math.max(0,k[0]-.15*long/whole), to=Math.min(1,k[1]+.15*long/whole), n=Math.max(3,Math.ceil(long/size/2));let way=Array.from({length:n+1},(_,i)=>along(l.at,from+(to-from)*i/n));
      for(let r=0;r<3;r++)way=way.map((p,i)=>i&&i<n?[0,1].map(j=>(way[i-1][j]+2*p[j]+way[i+1][j])/4):p);
      const turn=way.slice(1,-1).map((p,i)=>{const a=Math.atan2(p[1]-way[i][1],p[0]-way[i][0]), b=Math.atan2(way[i+2][1]-p[1],way[i+2][0]-p[0]);return Math.abs(Math.atan2(Math.sin(b-a),Math.cos(b-a)));});
      if(l!==on&&(Math.max(...turn)>.45||turn.reduce((a,b)=>a+b,0)>1.6))continue;
      const past=(p,q)=>{const d=Math.hypot(p[0]-q[0],p[1]-q[1])||1;return [0,1].map(j=>p[j]+(p[j]-q[j])/d*long/2);};way=[past(way[0],way[1]),...way,past(way[n],way[n-1])];  // room for every letter
      taken.push(...spots);const back=way.at(-1)[0]<way[0][0], path=curve(back?way.reverse():way);
      const text=more=>`<text font-size="${size}" dy="${-w(on===l?30:14)}"${more}><textPath href="#n-${l.id}" startOffset="50%">${esc(l.title)}</textPath></text>`;
      out.push(`<path id="n-${l.id}" d="${path}" fill="none"/>${text(` stroke="#eef4fa" stroke-width="${w(12)}"`)}${text(` fill="${ink(l)}"`)}`);break;
    }
  }
  return `<g font-weight="700" text-anchor="middle" stroke-linejoin="round">${out.join('')}</g>`;
}
let last='', side='', drawn='', zoom=1, mid=null, you=null;
/* Draws one mountain. In free roam `me` is where you are: {at:[right,down], way}, and every trail is a place to drop in. `now` is the run you are on, and `pick` is called with the run you tap. */
export async function drawMap(el,now,pick,which=mountainOf(now)||'ruka',me=you){
  you=me;
  // A newly picked run brings up its side of the mountain.
  const own=MAPS[which]||await loadMap(which);if(!own)return;
  if(which!==last||now!==drawn){
    const l=own.lines.find(l=>l.id===now);if(which!==last){side='';zoom=1;mid=null;}
    last=which;drawn=now;if(l&&zoom===1)side=l.kind==='top'?'':l.side||'';
  }
  const m=own, on=m.lines.find(l=>l.id===now), mine=l=>!side||l.side===side||l===on, full=m.box[side], box=[full[0],full[1],full[2]/zoom,full[3]/zoom], close=!m.sides||!!side||zoom>1.5;
  const hold=()=>{for(const i of [0,1])box[i]=Math.max(full[i],Math.min(full[i]+full[i+2]-box[i+2],box[i]));mid=[box[0]+box[2]/2,box[1]+box[3]/2];};
  if(zoom>1){const c=mid||[full[0]+full[2]/2,full[1]+full[3]/2];box[0]=c[0]-box[2]/2;box[1]=c[1]-box[3]/2;}hold();
  const k=box[2]/1790, w=n=>+(n*k).toFixed(1);
  const order=[...m.own.filter(l=>l!==on&&!mine(l)),...m.own.filter(l=>l!==on&&mine(l)),...on?[on]:[]], shown=side?m.own.filter(mine):m.own;
  // At the top of the mountain many trails start side by side. Plates that would cover another one are left off.
  const size=l=>w(l===on?52:38), plates=[];if(close)for(const l of [...on&&(on.no||!m.named)?[on]:[],...order.filter(l=>l!==on&&l.no&&mine(l))]){if(!l.badge)continue;if(l===on||plates.every(o=>Math.hypot(o.badge[0]-l.badge[0],o.badge[1]-l.badge[1])>(size(o)+size(l))*.9))plates.unshift(l);}
  const tabs=(list,at,key)=>`<div class="mapTabs">${Object.entries(list).map(([k,n])=>`<button data-${key}="${k}" aria-pressed="${k===at}">${n}</button>`).join('')}</div>`;
  el.style.minHeight='auto';
  el.innerHTML=`<div class="mapHead"><h4>${m.name} trail map</h4><small>${shown.length} ${m.sides?'trails':'slopes'}, ${(shown.reduce((n,l)=>n+l.length,0)/1000).toFixed(1)} km</small></div>${m.sides?tabs(m.sides,side,'side'):''}
  <div class="mapFrame"><div class="mapZoom"><button data-zoom="2" aria-label="Closer" ${zoom>=8?'disabled':''}>+</button><button data-zoom=".5" aria-label="Further away" ${zoom<=1?'disabled':''}>−</button></div>
  <svg viewBox="${box.join(' ')}" style="aspect-ratio:${box[2]}/${box[3]}" role="img" aria-label="Trail map of ${m.name}. The list above has the same slopes.">
    <rect x="${box[0]}" y="${box[1]}" width="${box[2]}" height="${box[3]}" fill="#eef4fa"/>
    <g fill="none" stroke="#b9c9da" stroke-width="${w(3)}">${m.contours.map(([h,d])=>`<path d="${d}"${h%m.major?'':` stroke="#93a9c0" stroke-width="${w(5)}"`}/>`).join('')}</g>
    <g fill="none" stroke="#a9b6c6" stroke-width="${w(7)}">${m.links.map(d=>`<path d="M${d.replaceAll(' ','L')}"/>`).join('')}</g>
    <g stroke="#6b7889" stroke-width="${w(5)}" stroke-dasharray="${w(16)} ${w(12)}">${m.lifts.map(([,,a,b,c,d])=>`<path d="M${a} ${b}L${c} ${d}"/><path d="M${a} ${b}h.1M${c} ${d}h.1" stroke-width="${w(22)}" stroke-linecap="square" stroke-dasharray="none"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">${order.map(l=>`<g${mine(l)?'':' opacity=".3"'}><path d="${curve(l.at)}" stroke="#fff" stroke-width="${w(l===on?44:22)}"/><path d="${curve(l.at)}" stroke="${ink(l)}" stroke-width="${w(l===on?26:12)}"${l.level==='free'||l.kind==='glade'?` stroke-dasharray="${w(22)} ${w(20)}"`:''}/></g>`).join('')}</g>
    ${on&&onward(now).length?`<g fill="none" stroke-linecap="round" stroke-linejoin="round">${onward(now).map(l=>`<path d="${curve(l.at)}" stroke="#fff" stroke-width="${w(44)}"/>`).join('')}${onward(now).map(l=>`<path d="${curve(l.at)}" stroke="${ink(l)}" stroke-width="${w(26)}"/>`).join('')}<path d="${curve(on.at)}" stroke="${ink(on)}" stroke-width="${w(26)}"/></g>`:''}
    <g fill="none" stroke-linecap="round">${order.filter(l=>closedWhy(l.id)).map(l=>`<path d="${curve(l.at)}" stroke="#fff" stroke-width="${w(42)}"/><path d="${curve(l.at)}" stroke="${CLOSED_INK}" stroke-width="${w(30)}"/><path d="${curve(l.at)}" stroke="#fff" stroke-width="${w(30)}" stroke-linecap="butt" stroke-dasharray="${w(9)} ${w(26)}"/>`).join('')}</g>
    <g font-size="${w(46)}" font-weight="800" text-anchor="middle" fill="#fff">${plates.map(l=>`<g transform="translate(${l.badge.map(Math.round)})"><circle r="${size(l)}" fill="${ink(l)}" stroke="#fff" stroke-width="${w(7)}"/><text y="${w(15)}"${l.no.length>2?` font-size="${w(36)}"`:''}>${esc(l.no)}</text></g>`).join('')}</g>
    ${m.named?names(shown,w,box,on,!!m.sides&&!side&&zoom===1):''}
    ${you?`<g transform="translate(${you.at.map(Math.round)}) rotate(${Math.round(-you.way*180/Math.PI)})"><path d="M0 ${w(-58)}L${w(40)} ${w(44)}L0 ${w(20)}L${w(-40)} ${w(44)}Z" fill="#e4002b" stroke="#fff" stroke-width="${w(10)}" stroke-linejoin="round"/><title>You are here</title></g>`:''}
  </svg></div>
  <p class="mapNow" aria-live="polite">${on?about(on,m):`<span>${you?'The red arrow is you. Tap a trail to drop in at its top, then ride anywhere.':`Tap a ${m.sides?'trail':'slope'} to ride it.`}</span>`}</p>
  <p class="mapKey">${Object.entries(m.levels).map(([k,n])=>`<span style="--c:${COLOURS[k]}">${n}</span>`).join('')}${m.sides?'<span style="--c:repeating-linear-gradient(90deg,#1f63e0 0 4px,#fff 4px 7px)">Glade</span>':''}<span class="lift">Lift</span>${m.own.some(l=>closedWhy(l.id))?`<span style="--c:repeating-linear-gradient(90deg,${CLOSED_INK} 0 5px,#fff 5px 7px)">Closed</span>`:''}</p>`;
  const svg=el.querySelector('svg');
  let from=null, dragged=false;
  svg.classList.toggle('near',zoom>1);
  svg.onclick=e=>{if(dragged)return;const q=svg.getScreenCTM(), p=new DOMPoint(e.clientX,e.clientY).matrixTransform(q.inverse()), id=slopeAt(p.x,p.y,26/q.a,last,side,close);
    if(!id||id===now)return;el.querySelector('.mapNow').innerHTML=about(m.lines.find(l=>l.id===id),m);pick(id);};
  // Looking at another map or side changes nothing about the ride.
  const look=(key,set)=>el.querySelectorAll(`[data-${key}]`).forEach(b=>b.onclick=()=>{set(b.dataset[key]);drawMap(el,now,pick,which);el.querySelector(`[data-${key}="${b.dataset[key]}"]`)?.focus({preventScroll:true});});
  look('side',v=>{side=v;zoom=1;mid=null;});look('zoom',v=>{
    // The first step closer goes to the trail you are on.
    if(zoom===1&&+v>1&&(you||on))mid=you?you.at:along(on.at,.5);zoom=Math.max(1,Math.min(8,zoom*v));});
  svg.onpointerdown=e=>{if(zoom>1){from=[e.clientX,e.clientY,...box];svg.setPointerCapture?.(e.pointerId);}dragged=false;};
  svg.onpointermove=e=>{if(!from)return;const a=box[2]/svg.clientWidth, dx=e.clientX-from[0], dy=e.clientY-from[1];if(Math.hypot(dx,dy)>6)dragged=true;if(!dragged)return;
    box[0]=from[2]-dx*a;box[1]=from[3]-dy*a;hold();svg.setAttribute('viewBox',box.join(' '));};
  svg.onpointerup=svg.onpointercancel=()=>{from=null;if(dragged)setTimeout(()=>{if(el.isConnected)drawMap(el,now,pick,which);},0);};
}
