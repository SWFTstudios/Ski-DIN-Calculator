/* Your story crew: Pip, Moss, Juno and Tuck. Once you have met them at the film lap in the story they ride with you in single player. In the menu you
   choose who comes along, what they wear and whether they ski or snowboard, and in free ride you can ride as one of them. docs/story-crew.md says how.
   Everything is kept with the rider in `S.crew`: {met, told, pip: {...what you changed}, ...}. While you ride as one of them their things are in the
   rider's own fields, so the wardrobe and the ski or snowboard switch work on them, and yours wait in `S.self`. */
(root=>{
const CREW=['pip','moss','juno','tuck'];
// What belongs to one rider and not to the player.
const OWN=['sport','goofy','poles','kit','wear','scan','jacket','pants','helmet','skin','boardLen'];
const pick=(o,copy=structuredClone)=>copy(Object.fromEntries(OWN.filter(k=>o[k]!==undefined).map(k=>[k,o[k]])));
const plain=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
const crewOf=S=>plain(S.crew)?S.crew:S.crew={};
const isCrew=id=>CREW.includes(id);

// Met for good: the film lap is done, on skis or on a snowboard. Playing act one again doesn't undo it.
const hasMet=S=>!!(plain(S.crew)&&S.crew.met)||Object.values(plain(S.story)?S.story:{}).some(c=>plain(c)&&(c.over>0||!!c.done?.film));
function meet(S){if(!hasMet(S)||S.crew?.met)return false;crewOf(S).met=Date.now();return true;}
const told=S=>!!S.crew?.told, tell=S=>{crewOf(S).told=1;};
// In the story they come along once that career has met them too.
const inStory=(S,sport)=>{const c=S.story?.[sport];return !!c&&(c.over>0||!!c.done?.film);};

const kept=(S,id)=>plain(S.crew?.[id])?S.crew[id]:{};
const comes=(S,id)=>kept(S,id).with!==false;
const setComes=(S,id,yes)=>{crewOf(S)[id]={...kept(S,id),with:!!yes};};
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null), bare=o=>Object.fromEntries(Object.entries(o||{}).sort(([a],[b])=>a<b?-1:1));
// Whether anything about them differs from how you met them.
const changed=(S,id,home)=>{const m=member(S,id,home);return OWN.some(k=>k==='wear'||k==='scan'?!same(bare(m[k]),bare(home[k])):k==='goofy'||k==='poles'?!!m[k]!==!!home[k]:!same(m[k],home[k]));};
// One of them as they are now. `home` is how you met them.
const member=(S,id,home)=>S.as===id?pick(S):{...pick(home),...pick(kept(S,id))};
function put(S,id,o,home){
  if(S.as===id){Object.assign(S,structuredClone(o));return;}
  const next={...member(S,id,home),...structuredClone(o)};crewOf(S)[id]={...next,...'with' in kept(S,id)&&{with:kept(S,id).with}};
}
function reset(S,id,home){
  if(S.as===id){for(const k of OWN)delete S[k];Object.assign(S,pick(home));return;}
  const w=kept(S,id).with;crewOf(S)[id]=w===undefined?{}:{with:w};
}
/* Ride as one of them, or `''` for yourself. `why` is 'ride', or 'kit' while you only change their clothes. */
function become(S,id,homes,why='ride'){
  if(S.as===id&&id){S.asFor=why;return;}
  if(S.as){const w=kept(S,S.as).with;crewOf(S)[S.as]={...pick(S),...w!==undefined&&{with:w}};for(const k of OWN)delete S[k];Object.assign(S,S.self);delete S.self;delete S.as;delete S.asFor;}
  if(!isCrew(id)||!homes[id])return;
  const to=member(S,id,homes[id]);S.self=pick(S);for(const k of OWN)delete S[k];Object.assign(S,to);S.as=id;S.asFor=why;
}
// What goes into the account: always you, with the crew beside you, whoever you are riding as just now.
function asYourself(S,homes){if(S.as||S.self)become(S,'',homes);return S;}
// Saved by a game that stopped halfway, or damaged: back to yourself.
function mend(S,homes){
  if(S.as&&(!isCrew(S.as)||!plain(S.self))||!S.as&&S.self){if(plain(S.self))Object.assign(S,S.self);delete S.as;delete S.self;delete S.asFor;}
  if(S.as&&S.asFor==='kit')become(S,'',homes);return S;
}
/* How good each of them is, on the same scale as your story skills (60 to 99). All four are comfortable in the park and a few points above you, and they get
   better along with you, so there is always somebody just ahead to chase. Only near the top do you pass them, and at 99 you are the best of the five. */
const TOP=99, LOW=60, AHEAD={pip:3,moss:6,juno:8,tuck:5}, TO={pip:93,moss:95,juno:97,tuck:94};
const level=(id,you=TOP)=>{const t=Math.max(0,Math.min(1,(you-LOW)/(TOP-LOW)));return Math.round(you+AHEAD[id]-(AHEAD[id]+TOP-TO[id])*t**3);};
// How they ride with that, for the hill (crowd.js). `rails` is how often a rail beats a jump. The name brings their own spins and grabs along (STYLES in contest.js).
const RAILS={pip:.65,moss:.25,juno:.3,tuck:.5}, WAY={pip:'Pip',moss:'Moss',juno:'Juno',tuck:'Tuck'};
const mind=(id,you)=>({name:WAY[id],able:+(.5+.5*Math.max(0,level(id,you)-LOW)/(TOP-LOW)).toFixed(2),bold:+(1.15+.35*Math.max(0,level(id,you)-LOW)/(TOP-LOW)).toFixed(2),rails:RAILS[id]});
// The tricks they know on the other kind of gear.
const OTHER={ski:['pop','safety','180','box','slide','360'],board:['b-air','b-indy','b-fs180','b-fs360','b-5050','b-board']};
root.SQUADS={CREW,OWN,isCrew,hasMet,meet,told,inStory,kept,comes,setComes,changed,member,put,reset,become,asYourself,mend,OTHER,tell,level,mind};if(typeof module!=='undefined')module.exports=root.SQUADS;
})(globalThis);
