/* Finding a move in the motion library: search, filters and order. No page in here, so it can be tested on its own. */
export const EMPTY={q:'',sport:'',type:'',sort:''};
export const SORTS=[['','Sections'],['az','A to Z'],['za','Z to A'],['seen','Last viewed']];
export const kindOf=m=>m.who!==undefined?'people':m.sport;
export const KINDS=[['','All'],['ski','Skis'],['board','Snowboard'],['people','People']];
// "50-50", "5050" and "K-Fed", "kfed" are the same thing to someone typing. So are a few words riders swap around.
const plain=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g,''), words=s=>plain(s).split(/[^a-z0-9]+/).filter(Boolean);
const SAME={sw:'switch',bs:'backside',fs:'frontside',snowboarding:'snowboard',boarding:'snowboard',skiing:'ski',skis:'ski',skier:'ski',crash:'fall',bail:'fall',slam:'fall',box:'boxes',rail:'rails',emotion:'mood',expression:'face',flirt:'crush',flirting:'crush',dance:'dancing'};
const off1=(a,b)=>{ // one letter wrong, missing, extra or swapped
  if(Math.abs(a.length-b.length)>1)return false;let i=0;while(i<a.length&&a[i]===b[i])i++;
  const x=a.slice(i),y=b.slice(i);return x.slice(1)===y.slice(1)||x===y.slice(1)||x.slice(1)===y||x[0]===y[1]&&x[1]===y[0]&&x.slice(2)===y.slice(2);};
const made=new WeakMap();
function read(m,titles){if(!made.has(m)){const w=words(m.name), more=words(`${m.note} ${titles.get(m.group)||''} ${kindOf(m)==='board'?'snowboard board':kindOf(m)==='ski'?'ski':'people person'}`);made.set(m,{name:w.join(' '),joined:w.join(''),w,more});}return made.get(m);}
/* How well a move fits what was typed: 0 is not at all. Every word has to be found somewhere. `loose` forgives one wrong letter. */
function score(m,q,titles,loose){
  const o=read(m,titles), all=q.join(''), line=q.join(' ');let sum=0;
  if(o.name===line||o.joined===all)return 100;if(o.name.startsWith(line)||o.joined.startsWith(all))sum=30;else if(all.length>2&&o.joined.includes(all))sum=20;
  for(const w of q){const also=SAME[w], hit=(list,a,b)=>list.some(x=>x===w||x===also)?a:list.some(x=>x.startsWith(w)||also&&x.startsWith(also))?b:0;
    const s=hit(o.w,10,7)||hit(o.more,4,2)||(loose&&w.length>3&&[...o.w,...o.more].some(x=>off1(w,x)||x.length>w.length&&off1(w,x.slice(0,w.length)))?1:0);
    if(!s&&!sum)return 0;if(!s&&sum<20)return 0;sum+=s;}
  return sum;
}
/* The moves that fit, in order. `flat` says they are one list and not split in sections. `counts` is how many each section would show. */
export function find(moves,groups,state,seen=[]){
  const {q,sport,type,sort}={...EMPTY,...state}, typed=words(q), titles=new Map(groups), pool=moves.filter(m=>!sport||kindOf(m)===sport);
  let hits=pool.map(m=>[m,1]);
  if(typed.length){hits=pool.map(m=>[m,score(m,typed,titles,false)]).filter(h=>h[1]);if(!hits.length)hits=pool.map(m=>[m,score(m,typed,titles,true)]).filter(h=>h[1]);}
  const counts=Object.fromEntries(groups.map(g=>[g[0],0]));for(const [m] of hits)counts[m.group]++;
  const all=hits.length;if(type)hits=hits.filter(([m])=>m.group===type);
  const by=(a,b)=>a.name.localeCompare(b.name,'en',{numeric:true}), last=m=>{const i=seen.indexOf(m.id);return i<0?1e9:i;};
  if(sort==='az')hits.sort((a,b)=>by(a[0],b[0]));else if(sort==='za')hits.sort((a,b)=>by(b[0],a[0]));else if(sort==='seen')hits.sort((a,b)=>last(a[0])-last(b[0]));
  else if(typed.length)hits.sort((a,b)=>b[1]-a[1]);else{const at=new Map(groups.map((g,i)=>[g[0],i]));hits.sort((a,b)=>at.get(a[0].group)-at.get(b[0].group));}
  return {list:hits.map(h=>h[0]),flat:!!(sort||typed.length),counts,all};
}
// What you picked is in the address, so a link or a reload brings it back.
export function toQuery(s){const p=new URLSearchParams();for(const k in EMPTY)if(s[k])p.set(k,s[k]);const t=p.toString();return t?'?'+t:'';}
export function fromQuery(text,groups){const p=new URLSearchParams(text), pick=(k,list)=>list.some(o=>o[0]===p.get(k))?p.get(k):'';return {q:(p.get('q')||'').slice(0,60),sport:pick('sport',KINDS),type:pick('type',groups),sort:pick('sort',SORTS)};}
