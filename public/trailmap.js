/* The trail map of Ruka: every slope and lift where it really is, on real height lines. Tap a slope to ride it. */
import {SLOPES,LIFTS} from './ruka.js';
import CONTOURS from './contours.js';
const COLOURS={green:'#1c9a55',blue:'#1f63e0',red:'#dd2c1c',black:'#1b1f2a',free:'#c98a00',park:'#8a3fd0'};
const LEVELS={green:'First turns',blue:'Easy',red:'Medium',black:'Hard',free:'Never groomed',park:'Park'};
const BOX=[250,20,1790,2220], esc=s=>s.replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const lines=SLOPES.map(([id,no,title,level,length,fall,top,path])=>({id,no,title,level,length,fall,top,at:path.split(' ').map(p=>p.split(',').map(Number))}));

// A point part of the way along a line.
function along(at,k){
  const d=at.slice(1).map((p,i)=>Math.hypot(p[0]-at[i][0],p[1]-at[i][1]));let left=d.reduce((a,b)=>a+b)*k;
  for(const [i,n] of d.entries()){if(left<=n)return at[i].map((v,j)=>v+(at[i+1][j]-v)*left/n);left-=n;}return at.at(-1);
}
// Smooth corners: the line through the middle of each leg, bending at each point.
function curve(at){let d=`M${at[0]}`;for(let i=1;i<at.length-1;i++)d+=`Q${at[i]} ${at[i].map((v,j)=>(v+at[i+1][j])/2)}`;return d+`L${at.at(-1)}`;}
// Number plates go where there is most room, away from the ones already placed. Short slopes have least choice, so they go first.
for(const l of [...lines].sort((a,b)=>a.length-b.length)){
  const room=p=>Math.min(200,...lines.filter(o=>o.badge).map(o=>Math.hypot(o.badge[0]-p[0],o.badge[1]-p[1])));
  l.badge=[.5,.42,.58,.34,.66,.26,.74,.18,.82,.1,.9].map(k=>along(l.at,k)).reduce((a,p)=>room(p)>room(a)+8?p:a);
}
const toLine=(p,at)=>Math.min(...at.slice(1).map((b,i)=>{const a=at[i],x=b[0]-a[0],y=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1)));return Math.hypot(p[0]-a[0]-x*t,p[1]-a[1]-y*t);}));
/* Which slope a tap means: a number plate if you hit one, or else the nearest line. `reach` is how far off you may be, in metres. */
export function slopeAt(x,y,reach){
  const p=[x,y], far=l=>Math.hypot(l.badge[0]-x,l.badge[1]-y), near=lines.reduce((a,l)=>far(l)<far(a)?l:a);if(far(near)<reach*.55)return near.id;
  const best=lines.map(l=>[toLine(p,l.at),l.id]).sort((a,b)=>a[0]-b[0])[0];return best[0]<reach?best[1]:'';
}
const about=l=>`<b style="--c:${COLOURS[l.level]}">${esc(l.no||'•')}</b><span><strong>${esc(l.title)}</strong>${LEVELS[l.level]} · ${l.length} m long · ${l.fall} m down</span>`;
export function drawMap(el,now,pick){
  const on=lines.find(l=>l.id===now), order=on?[...lines.filter(l=>l!==on),on]:lines;
  el.innerHTML=`<div class="mapHead"><h4>Ruka trail map</h4><small>${lines.length} slopes, ${(lines.reduce((n,l)=>n+l.length,0)/1000).toFixed(1)} km</small></div>
  <svg viewBox="${BOX.join(' ')}" role="img" aria-label="Trail map of Ruka. The list above has the same slopes.">
    <rect x="${BOX[0]}" y="${BOX[1]}" width="${BOX[2]}" height="${BOX[3]}" fill="#eef4fa"/>
    <g fill="none" stroke="#b9c9da" stroke-width="3">${CONTOURS.map(([h,d])=>`<path d="${d}"${h%100?'':' stroke="#93a9c0" stroke-width="5"'}/>`).join('')}</g>
    <g stroke="#6b7889" stroke-width="5" stroke-dasharray="16 12">${LIFTS.map(([,,a,b,c,d])=>`<path d="M${a} ${b}L${c} ${d}"/><path d="M${a} ${b}h.1M${c} ${d}h.1" stroke-width="22" stroke-linecap="square" stroke-dasharray="none"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round">${order.map(l=>`<path d="${curve(l.at)}" stroke="#fff" stroke-width="${l===on?44:22}"/><path d="${curve(l.at)}" stroke="${COLOURS[l.level]}" stroke-width="${l===on?26:12}"${l.level==='free'?' stroke-dasharray="22 20"':''}/>`).join('')}</g>
    <g font-size="46" font-weight="800" text-anchor="middle" fill="#fff">${order.filter(l=>l.no||l===on).map(l=>`<g transform="translate(${l.badge.map(Math.round)})"><circle r="${l===on?52:38}" fill="${COLOURS[l.level]}" stroke="#fff" stroke-width="7"/><text y="15"${l.no.length>2?' font-size="36"':''}>${esc(l.no)}</text></g>`).join('')}</g>
  </svg>
  <p class="mapNow" aria-live="polite">${on?about(on):'<span>Tap a slope to ride it.</span>'}</p>
  <p class="mapKey">${Object.entries(LEVELS).map(([k,n])=>`<span style="--c:${COLOURS[k]}">${n}</span>`).join('')}<span class="lift">Lift</span></p>`;
  const svg=el.querySelector('svg');
  svg.onclick=e=>{const m=svg.getScreenCTM(), p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse()), id=slopeAt(p.x,p.y,26/m.a);
    if(!id||id===now)return;el.querySelector('.mapNow').innerHTML=about(lines.find(l=>l.id===id));pick(id);};
}
