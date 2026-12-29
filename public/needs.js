/* What the people at the base want and need right now: four bars on the card while you talk (hangui.js), from empty to full. They go up and down by
   themselves in the course of the day, always the same for one person at one moment, and what you do for somebody fills them up for a while.
   Nobody is ever unwell and nobody blames you: a low bar is only a hint what would make their day. No graphics in here. */
const KEY='steez-needs', SLOT=25*6e4, LASTS=45*6e4, MOST=80, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hash=t=>{let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}h=Math.imul(h^h>>>15,2246822507);return ((h^h>>>13)>>>0)/4294967296;};
// [its name, what they want when it is the lowest].
export const NEEDS={food:['Food','Wants something to eat'],warm:['Warmth','Wants to warm up by the fire'],fun:['Fun','Wants to dance or have a laugh'],company:['Company','Wants somebody to talk to']};
/* What helps, and how much. */
export const GIVES={eat:{food:.6},cocoa:{warm:.45,food:.1},marshmallow:{food:.25,fun:.2},sit:{warm:.55,company:.25},dance:{fun:.6,company:.2,warm:.1},talk:{company:.26},joke:{fun:.26,company:.1},five:{fun:.12,company:.06},text:{company:.1}};
export const LOW=.42;
export function makeNeeds(store=globalThis.localStorage,now=Date.now){
  let all={};try{const v=JSON.parse(store?.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))all=v;}catch{}
  const save=()=>{const l=Object.entries(all).map(([id,o])=>[Math.max(...Object.values(o).map(b=>+b?.[1]||0)),id,o]).filter(([t])=>t>now()-LASTS).sort((a,b)=>b[0]-a[0]).slice(0,MOST);all=Object.fromEntries(l.map(([,id,o])=>[id,o]));try{store?.setItem(KEY,JSON.stringify(all));}catch{}};
  const boost=(id,k)=>{const b=all[id]?.[k];return Array.isArray(b)?clamp(1-(now()-b[1])/LASTS)*(+b[0]||0):0;};
  const one=(id,k)=>{const t=now()/SLOT+hash(id+k)*7, n=Math.floor(t), f=t-n, e=f*f*(3-2*f), at=n=>hash(id+k+n);return clamp(.12+.78*(at(n)*(1-e)+at(n+1)*e)+boost(id,k));};
  const of=id=>Object.keys(NEEDS).map(k=>({k,name:NEEDS[k][0],v:one(id,k)})), lowest=id=>of(id).sort((a,b)=>a.v-b.v)[0];
  return {of,
    // What they would like most, or null when they are fine.
    want(id){const l=lowest(id);return l.v<LOW?{k:l.k,say:NEEDS[l.k][1]}:null;},
    // Would this be just the thing?
    fits(id,what){const w=this.want(id);return !!w&&(GIVES[what]?.[w.k]||0)>=.25;},
    /* You did something for them. True when it was just what they wanted. */
    give(id,what){const g=GIVES[what];if(!g||!id)return false;const just=this.fits(id,what);for(const [k,n] of Object.entries(g))(all[id]||={})[k]=[Math.min(.9,boost(id,k)+n),now()];save();return just;},
    forget(){all={};save();}};
}
