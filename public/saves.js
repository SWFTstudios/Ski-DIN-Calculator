/* Saves of the game: the ones it makes by itself, the ones you make, going back to one, and a new game. No DOM in here. docs/saves.md says how.
   The game you are in is always kept as you go. A save is a copy of everything that is your progress, so you can go back to that moment.
   Going back puts the copy aside and loads the page again: `start` puts it in place before anything has read the old game, so nothing can write over it. */
(root=>{
const LIST='steez-saves', NEXT='steez-load', PROFILE='laps-v1', AUTOS=4, ASIDE=2, MOST=20;
// What is progress in the rider (`S` in hub.js). Everything else is about you and your device: settings, controls, your body, your own gear, and the tricks you ticked off. It stays.
const FIELDS=['story','calls','favors','patrol','crew','clock','cell','compete','run','sport','kit','wear','jacket','pants','helmet','poles'];
// And what other parts of the game keep beside it: pocket, friends, what people remember, who is in your phone and what they need, contests, what you dug (dig.js) and where you left a snowmobile (sled.js).
const KEYS=['steez-wallet','steez-friends','steez-met','steez-people','steez-contacts','steez-needs','steez-contests','steez-dug','steez-sled'];
const BOUGHT=['gtop','geyes','ghat','gdeck','ghands']; // pieces of an outfit that came out of the shop or a trunk (SLOTS in lodge.js)
const obj=o=>!!o&&typeof o==='object'&&!Array.isArray(o), copy=o=>JSON.parse(JSON.stringify(o));
const read=(st,k)=>{try{return JSON.parse(st.getItem(k));}catch{return null;}};

const good=s=>obj(s)&&typeof s.id==='string'&&obj(s.p)&&obj(s.k);
const list=st=>{const l=read(st,LIST);return Array.isArray(l)?l.filter(good).sort((a,b)=>b.at-a.at):[];};
const write=(st,l)=>{try{st.setItem(LIST,JSON.stringify(l));return true;}catch{return false;}};
/* A copy of the game now. `me` is the rider as yourself. kind: 'mine' you made it, 'auto' the game did, 'aside' the game you were in when you went back. */
function take(st,me,{kind='mine',name='',line='',mark='',at=Date.now()}={}){
  const p={}, k={};for(const f of FIELDS)if(me[f]!==undefined)p[f]=me[f];for(const f of KEYS){const v=st.getItem(f);if(v!==null)k[f]=v;}
  return {id:at.toString(36)+Math.random().toString(36).slice(2,6),at,kind,name:String(name).slice(0,60),line,mark,p:copy(p),k};
}
/* Keeps one. The game's own make room for each other and never push out yours. '' when it worked, or why it didn't. */
function keep(st,save){
  const l=list(st), room={auto:AUTOS,aside:ASIDE};
  if(save.kind==='mine'&&l.filter(s=>s.kind==='mine').length>=MOST)return 'full';
  let left=room[save.kind]??1e9;const next=[save,...l].filter(s=>s.kind!==save.kind||left-->0);
  if(write(st,next))return '';
  // No room on the device: the game's own older ones go first.
  for(let i=next.length-1;i>0;i--)if(next[i].kind==='auto'){next.splice(i,1);if(write(st,next))return '';}
  return 'room';
}
const drop=(st,id)=>write(st,list(st).filter(s=>s.id!==id));
const later=(st,o)=>{try{st.setItem(NEXT,JSON.stringify(o));return true;}catch{return false;}};
const back=(st,id)=>{const s=list(st).find(s=>s.id===id);return !!s&&later(st,{p:s.p,k:s.k,name:s.name});};
// Nothing done yet: no story, cash, bought gear, friends or skills, on day one. You keep your clothes, but not what you bought.
function fresh(st,me){
  const p={run:'laps'};for(const f of ['sport','kit','jacket','pants','helmet','poles'])if(me[f]!==undefined)p[f]=me[f];
  p.wear=Object.fromEntries(Object.entries(obj(me.wear)?me.wear:{}).filter(([k])=>!BOUGHT.includes(k)));
  return later(st,{p,k:{},name:'',fresh:true});
}
/* The first thing the page does. Gives back {name, fresh} when it put a game in place. */
function start(st){
  const n=read(st,NEXT);if(n===null)return null;
  if(!obj(n)||!obj(n.p)||!obj(n.k)){st.removeItem(NEXT);return null;}
  const was=read(st,PROFILE), me=obj(was)?was:{};
  if(obj(me.self))Object.assign(me,me.self);delete me.self;delete me.as;delete me.asFor; // you were riding as one of the crew
  const ride=me.wear?.ride;
  for(const f of FIELDS)if(f in n.p)me[f]=n.p[f];else delete me[f];
  me.wear={...me.wear};if(ride)me.wear.ride=ride;else delete me.wear.ride; // your own skis or board are gear, not progress
  me.spot='';
  try{for(const f of KEYS)if(typeof n.k[f]==='string')st.setItem(f,n.k[f]);else st.removeItem(f);st.setItem(PROFILE,JSON.stringify(me));}catch{return null;} // tried again next time
  st.removeItem(NEXT);return {name:n.name||'',fresh:!!n.fresh};
}
root.SAVES={LIST,NEXT,FIELDS,KEYS,AUTOS,ASIDE,MOST,list,take,keep,drop,back,fresh,start};if(typeof module!=='undefined')module.exports=root.SAVES;
})(globalThis);
