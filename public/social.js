/* What everybody on the mountain makes of you. Each person keeps a short list of what really happened between you, how warm or cross they feel, and
   whom they told. It is worked out here, on your own device, whenever the game is open. Nothing is sent anywhere and nothing runs while you are away:
   how much somebody has cooled off is worked out from the clock when you meet them again.
   No graphics in here. crowdlife.js notices what you do, chatter.js has the words, socialui.js shows the page. */
import {CAST} from './crowd.js';
const KEY='steez-people', DAY=864e5, HALF=2*DAY, MOST=220, KEEPS=6, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const hash=t=>{let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export const hillId=name=>'hill#'+name;
/* What can happen, and what it does: `heat` is how cross it makes somebody, `warm` how much they like you for it. */
export const DEEDS={
  snake:{heat:2.4}, cut:{heat:3.6}, bump:{heat:1.1}, crash:{heat:3}, land:{heat:4.2}, spray:{heat:1.3}, ball:{heat:.5},
  nice:{warm:1.5}, help:{warm:4,heat:-2.5}, sorry:{warm:.5}, beat:{warm:2}, lost:{warm:2}, hello:{warm:.5}, play:{warm:1}
};
export const BAD=['land','cut','crash','snake','spray','bump','ball'];
/* Everybody has a character of their own, always the same: how much a thing gets to them, and whether they feel like throwing snowballs. */
export const NATURES={easy:{much:.55,arm:.35},proud:{much:1,arm:.6},hot:{much:1.45,arm:.85},joker:{much:.6,arm:1}};
export const natureOf=id=>{const n=hash(id+'~')%100;return n<38?'easy':n<62?'proud':n<78?'hot':'joker';};
// The two people somebody tells everything to. Riders on the hill know riders on the hill, and each base is a place where people know each other.
export function buddies(id){
  const [base,name]=id.split('#'), h=hash(id), pick=(list,n)=>list[(h>>>(n*7))%list.length];
  if(base==='hill'){const rest=CAST.map(c=>c.name).filter(n=>n!==name);return [...new Set([pick(rest,0),pick(rest,1)])].map(hillId);}
  const i=+name;return Number.isInteger(i)?[i^1,(i+3)%48].map(n=>base+'#'+n):[];
}
/* From never met to best friends, by how it stands between you: -1 is as bad as it gets, 1 as good. */
export const FEELS=[[-.55,'Not talking to you'],[-.22,'Annoyed with you'],[-.06,'A bit wary of you'],[.12,'Knows your face'],[.5,'Friendly'],[.95,'Good friend'],[9,'Best friends']];
export const feelOf=g=>FEELS.find(([to])=>g<to)[1];

export function makeSocial({store=globalThis.localStorage,friends=null,now=Date.now}={}){
  let all={};try{const v=JSON.parse(store?.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))all=v;}catch{}
  for(const id of Object.keys(all))if(!all[id]||typeof all[id]!=='object'||!Array.isArray(all[id].log))delete all[id];
  let dirty=false, frozen=null, due=0;
  const save=()=>{const list=Object.entries(all);if(list.length>MOST){list.sort((a,b)=>b[1].h+b[1].w-a[1].h-a[1].w||b[1].t-a[1].t);all=Object.fromEntries(list.slice(0,MOST));}dirty=false;if(!frozen)try{store?.setItem(KEY,JSON.stringify(all));}catch{}};
  const one=(id,name)=>{const p=all[id]||={n:name||id.split('#')[1],h:0,w:0,t:now(),log:[]};if(name)p.n=name;return p;};
  // Nobody stays cross for ever: half of it is gone after two days.
  const cool=p=>{const t=now();if(t>p.t)p.h*=2**(-(t-p.t)/HALF);if(p.h<.05)p.h=0;p.t=Math.max(t,p.t);return p;};
  const warmth=id=>(friends?.get(id)?.p||0)+(all[id]?.w||0), heat=id=>all[id]?cool(all[id]).h:0;
  const gauge=id=>clamp(clamp(warmth(id)/16)-heat(id)/8,-1,1);
  /* Something happened between you and `id`. `where` is the trail, `about` a trick or a contest. The same thing twice within a minute counts once. */
  function did(id,what,{name='',where='',about='',k=1}={}){
    const d=DEEDS[what];if(!d||!id)return null;const p=cool(one(id,name)), much=NATURES[natureOf(id)].much, last=p.log.findLast(o=>o.w===what&&!o.by);
    if(last&&now()-last.t<6e4){last.t=now();return null;}
    const kind=1-.45*clamp(warmth(id)/16); // a good friend lets a lot go
    if(d.heat>0)p.h=clamp(p.h+d.heat*much*kind*k,0,10);else if(d.heat)p.h=Math.max(0,p.h+d.heat);
    if(d.warm)p.w=clamp(p.w+d.warm*k,0,40);
    if(what==='sorry'){p.h*=.4;for(const o of p.log)if(BAD.includes(o.w))o.even=o.said=1;}
    const o={w:what,t:now(),...where?{at:where}:{},...about?{of:about}:{}};if(!['sorry','hello','play'].includes(what)){p.log.push(o);trim(p);}
    // Word gets round, but only about the things worth telling.
    if(d.heat>=2.4&&p.h>2)for(const b of buddies(id)){const q=cool(one(b));q.h=clamp(q.h+.3*d.heat*NATURES[natureOf(b)].much,0,10);q.log=q.log.filter(x=>x.by!==p.n);q.log.push({...o,by:p.n,source:id});trim(q);}
    // Help travels a little later. The pending event lives in the save, never in a global timer.
    if(what==='help'&&!frozen)p.tip={at:now()+90000,where};
    save();return o;
  }
  const trim=p=>{while(p.log.length>KEEPS){const i=p.log.findIndex(o=>o.said);p.log.splice(i<0?0:i,1);}};
  // What they would bring up: the worst thing they have not told you yet, or the last good one.
  const sore=id=>{const l=(all[id]?.log||[]).filter(o=>!o.said&&BAD.includes(o.w));return l.sort((a,b)=>BAD.indexOf(a.w)-BAD.indexOf(b.w)||b.t-a.t)[0]||null;};
  const fond=id=>(all[id]?.log||[]).findLast(o=>!o.said&&!BAD.includes(o.w))||null;
  function advance(force=false){
    const t=now();if(frozen||(!force&&t<due))return;
    due=t+5000;let changed=false;
    for(const [id,p] of Object.entries(all)){
      if(!p.tip||!(p.tip.at<=t))continue;
      const tip=p.tip;delete p.tip;changed=true;
      // One hop. Only known friends of this rider hear it, with no chain reaction.
      for(const b of buddies(id)){
        const q=all[b];if(!q||b===id||!(q.seen||q.log.some(o=>!o.by)))continue;
        q.w=clamp(q.w+.75,0,40);
        q.log.push({w:'help',t:tip.at,at:tip.where,by:p.n,source:id});
        q.log.sort((a,b)=>a.t-b.t);trim(q);
      }
    }
    if(changed)save();
  }
  // Read the same memories the riders use, including secondhand stories.
  function network(){
    if(frozen)return [];
    advance(true);
    return [...new Set([...Object.keys(all),...(friends?.all?.()||[])])].map(id=>{
      const p=all[id],g=gauge(id),last=p?.log.at(-1);
      return {id,name:p?.n||friends?.get(id)?.n||id.split('#')[1],gauge:g,feel:feelOf(g),
        seen:!!(p?.seen||friends?.get(id)||p?.log.some(o=>!o.by)),last,
        links:buddies(id),heard:(p?.log||[]).filter(o=>o.by).map(o=>({from:o.source,by:o.by,what:o.w,t:o.t}))};
    }).sort((a,b)=>(b.last?.t||0)-(a.last?.t||0)||Math.abs(b.gauge)-Math.abs(a.gauge));
  }
  return {
    advance, network,
    did, gauge, heat, warmth, feel:id=>feelOf(gauge(id)), get:id=>all[id]||null, sore, fond, nature:natureOf,
    met:id=>!!friends?.get(id)||!!all[id]?.log.some(o=>!o.by)||!!all[id]?.seen,
    said(o){if(o){o.said=1;save();}}, last:id=>all[id]?.log.at(-1)||null,
    // They saw you just now. Gives the days since the last time, or null the first time.
    saw(id,name){const p=one(id,name), was=p.seen||0;p.seen=now();if(now()-was>6e4)save();else dirty=true;return was?(now()-was)/DAY:null;},
    /* Will they throw one at you? Only somebody who is still cross about something, or a friend who feels like it. */
    owes(id){return heat(id)>=1.6&&(all[id].log.filter(o=>!o.even&&o.w!=='ball'&&BAD.includes(o.w)).sort((a,b)=>BAD.indexOf(a.w)-BAD.indexOf(b.w)||b.t-a.t)[0])||null;},
    evened(id){const p=all[id];if(p){cool(p).h=Math.max(0,p.h*.5-.3);for(const o of p.log)if(BAD.includes(o.w))o.even=o.said=1;save();}},
    // Everyone you have had something to do with: friends and enemies first, strangers never.
    list(){const ids=new Set([...Object.keys(all),...(friends?.all?.()||[])]);return [...ids].filter(id=>this.met(id)).map(id=>({id,name:all[id]?.n||friends?.get(id)?.n||'',gauge:gauge(id),feel:feelOf(gauge(id)),last:(all[id]?.log||[]).findLast(o=>!o.by)||null})).filter(o=>o.name).sort((a,b)=>Math.abs(b.gauge)-Math.abs(a.gauge)||a.name.localeCompare(b.name));},
    // Back to nobody knowing you. Your cash, story, gear and tricks are kept somewhere else and are not touched.
    forget(){all={};save();friends?.forget();},
    // With real friends on the hill everyone else is a stranger, and nothing that happens is kept.
    strangers(on){if(on&&!frozen){frozen=all;all={};}else if(!on&&frozen){all=frozen;frozen=null;}},
    get alone(){return !frozen;}, flush(){if(dirty)save();}
  };
}
