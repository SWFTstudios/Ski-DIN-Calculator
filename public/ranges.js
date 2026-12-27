/* Sorting, and filters with two ends you set yourself. The mountain menu uses it for its cards and for the trails on a map.
   A field is {key, title, step, say, curve}: `key` is the number on each thing, `step` what the ends snap to, `say` turns a value into words,
   and `curve` gives the small values more room on the slider. */
export const FULL=1000; // steps on a slider
const steepOf=l=>Math.round(Math.asin(Math.min(1,(l.fall||0)/(l.length||1)))*180/Math.PI);
export const numbers=l=>({length:l.length,fall:l.fall,steep:steepOf(l),top:l.top}); // of one trail
// The lowest and highest value there is of each field, on whole steps. A field that is the same for everything is left out.
export function limitsOf(list,fields){
  const out={};for(const f of fields){const v=list.map(o=>o[f.key]).filter(Number.isFinite);if(!v.length)continue;const lo=Math.floor(Math.min(...v)/f.step)*f.step, hi=Math.ceil(Math.max(...v)/f.step)*f.step;if(hi>lo)out[f.key]=[lo,hi];}
  return out;
}
export const valueAt=(f,[lo,hi],t)=>{const k=(t/FULL)**(f.curve||1);return t<=0?lo:t>=FULL?hi:Math.max(lo,Math.min(hi,Math.round((lo+(hi-lo)*k)/f.step)*f.step));};
export const placeOf=(f,[lo,hi],v)=>Math.round(FULL*((Math.max(lo,Math.min(hi,v))-lo)/(hi-lo))**(1/(f.curve||1)));
// Does this one fit? `set` holds only the ranges you narrowed. Something without that number has no place in a narrowed range.
export const fits=(o,set)=>Object.entries(set).every(([k,[lo,hi]])=>Number.isFinite(o[k])&&o[k]>=lo&&o[k]<=hi);
// `sorts` is [[id, words, key, direction]]. No key leaves the order as it was. What has no number goes last.
export function sorted(list,sorts,id,of=o=>o){
  const s=sorts.find(s=>s[0]===id);if(!s?.[2])return [...list];const [,,key,way=1]=s, n=o=>of(o)[key];
  return [...list].sort((a,b)=>typeof n(a)==='string'?way*n(a).localeCompare(n(b)):(Number.isFinite(n(b))-Number.isFinite(n(a)))||way*(n(a)-n(b))||0);
}
/* The panel itself. `state` is {sort, set, ...}, kept by whoever asks, and `changed()` runs on every move of a slider. */
export function panel(el,{fields,limits,sorts,state,changed}){
  const shown=fields.filter(f=>limits[f.key]);
  el.innerHTML=`<label class="sortBy"><span>Sort by</span><select data-sort>${sorts.map(([id,words])=>`<option value="${id}"${state.sort===id?' selected':''}>${words}</option>`).join('')}</select></label>${shown.map(f=>`<fieldset class="range" data-range="${f.key}"><legend>${f.title}</legend><output></output><div><span></span><input type="range" min="0" max="${FULL}" step="1" data-end="0" aria-label="${f.title}, lowest"><input type="range" min="0" max="${FULL}" step="1" data-end="1" aria-label="${f.title}, highest"></div></fieldset>`).join('')}<button data-clear>Clear filters</button>`;
  const draw=()=>{for(const f of shown){
    const box=el.querySelector(`[data-range="${f.key}"]`), lim=limits[f.key], now=state.set[f.key]||lim, [a,b]=box.querySelectorAll('input'), at=now.map(v=>placeOf(f,lim,v));
    if(document.activeElement!==a)a.value=at[0];if(document.activeElement!==b)b.value=at[1];[a,b].forEach((i,k)=>i.setAttribute('aria-valuetext',f.say(now[k])));
    // Both handles at the far right would leave the left one out of reach underneath.
    a.style.zIndex=at[0]>FULL/2?2:1;b.style.zIndex=at[0]>FULL/2?1:2;
    box.querySelector('output').textContent=state.set[f.key]?`${f.say(now[0])} to ${f.say(now[1])}`:'Any';box.querySelector('div').style.cssText=`--a:${at[0]/FULL};--b:${at[1]/FULL}`;
  }el.querySelector('[data-clear]').disabled=!Object.keys(state.set).length;};
  el.querySelector('[data-sort]').onchange=e=>{state.sort=e.target.value;changed();};
  el.querySelectorAll('input').forEach(i=>{i.oninput=()=>{
    const f=shown.find(f=>f.key===i.closest('[data-range]').dataset.range), lim=limits[f.key], now=[...(state.set[f.key]||lim)], end=+i.dataset.end;
    now[end]=valueAt(f,lim,+i.value);now[end]=end?Math.max(now[0],now[1]):Math.min(now[0],now[1]);
    if(now[0]===lim[0]&&now[1]===lim[1])delete state.set[f.key];else state.set[f.key]=now;draw();changed();};
    i.onchange=()=>{i.blur();draw();};});
  el.querySelector('[data-clear]').onclick=()=>{state.set={};draw();changed();};
  draw();
}
