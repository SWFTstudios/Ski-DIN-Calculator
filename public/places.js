/* Every place on the mountain menu: which shelf it stands on, its card and its words. No graphics in here; picker.js draws it.
   A mountain in MOUNTAINS (course.js) and a run in RUNS get a card by themselves. An entry in NOTES only gives them better words.
   How to add one, a contest or a player's world: docs/mountain-menu.md. */
import {PAINTED,SIZES} from './painted.js';
import {decode,sizeOf} from './realm.js';
import {saved} from './mylibrary.js';
// The shelves, top to bottom. One with nothing on it is not shown.
export const SHELVES={worlds:'Made-up worlds',city:'City streets',contests:'Contests',resorts:'Real mountains',parks:'Parks and single runs',library:'Your library',yours:'Built by riders'};
/* Words for a card, by the id of its mountain or run: {shelf, name, place, say}. */
export const NOTES={
  mall:{place:'Made up: seven floors, all downhill',say:'Closing time. Find the back rooms.'},
  toys:{place:'Made up: you are toy size',say:'Top shelf to shop window. Mind the train.'},
  heli:{place:'Made-up backcountry, by helicopter',say:'No lifts, no signs. Fly up with your crew.'},
  leviathan:{place:'Made up: a giant’s bones',say:'Three peaks. Race it top to bottom.'},
  cinder:{place:'Made up: a volcano',say:'The vents blow you into the sky.'},
  tilt:{place:'Made up: a pinball table',say:'You are the ball.'},
  moon:{place:'Made up: low gravity',say:'You weigh almost nothing. Jump.'},
  sugar:{place:'Made up: all sweets',say:'Bounce off the jelly, try the cannon.'},
  mammoth:{say:'Volcano up top, parks all the way down.'},
  copper:{say:'Easy on one side, wild on the other.'},
  breckenridge:{say:'Five peaks in a row, bowls above the trees.'},
  keystone:{say:'Three mountains, one behind the other.'},
  parkcity:{say:'The giant. You could ride for days.'},
  bigbear:{say:'Two hills and a whole lot of park.'},
  buttermilk:{say:'Mellow hill, contest-size jumps.'},
  tremblant:{say:'Four sides, one village.'},
  ruka:{say:'Floodlights and northern lights.'},
  laps:{name:'SWFT Mountain',place:'Our own hill',say:'Jumps and rails, top to bottom.'},
  jibline:{name:'The Jib Line',place:'Our own hill',say:'Ledges, logs and a line through the trees.'},
  steelyard:{name:'The Steel Yard',place:'Our own hill',say:'Rails and barrels in every size and bend.'},
  needle:{name:'The Needle',place:'Made-up backcountry',say:'Rock chutes, tight trees, deep snow.'},
  foundry:{shelf:'city',name:'Foundry Hill',place:'Made-up city streets',say:'A packed street jam: rails side by side, wall rides, ledges, stairs and a crowd.'},
  hollow:{shelf:'city',name:'Lantern Hollow',place:'A made-up mountain town',say:'Streets, steps, roofs and lodges with their doors open. Pick your own way.'},
  newyork:{shelf:'city',name:'New York, snowed in',place:'A dream of the city',say:'Pick your own way: streets, a tower, the subway, a park on the roofs.'},
  academy:{name:'SWFT SNOW Academy',place:'Our own hill',say:'Gentle and wide. Learn it here.'},
  knuckle:{name:'Knuckle Hill',place:'Our own hill',say:'Butter it, pop it, float low over the edge.'},
  superpipe:{name:'Superpipe',place:'22 ft walls',say:'Drop in and hold on.'},
  freeway:{name:'Freeway',place:'Breckenridge, Colorado',say:'Big jumps, one after another.'},
  payday:{name:'PayDay',place:'Park City, Utah',say:'A long one with a park in it.'},
  dreammaker:{name:'Dream Maker',place:'Killington, Vermont',say:'Park first, superpipe after.'},
  superstar:{name:'Superstar',place:'Killington, Vermont',say:'Steep. Really steep.'},
  bigsnow:{name:'Big SNOW',place:'New Jersey, indoors',say:'Winter all year, under a roof.'}
};
/* Places worth starting at that aren't a jump or a rail: [name, metres down the run]. You start right there. */
export const SPOTS={needle:[['First chute',100],['The drop',262],['Tight trees',334],['Narrow chute',454]]};
/* Cards that open something other than a mountain: {id, shelf, name, place, say, link}. `link` is a place in the app, such as '#contest'.
   With `page` in its place the card opens that page of the menu (MENU in hub.js), and is only shown while that page is. */
export const LINKS=[
  {id:'contest',shelf:'contests',name:'Contests',place:'Against the computer or friends',say:'Slopestyle, halfpipe and races at three levels.',link:'#contest',pic:'relief/contest-card.webp'},
  {id:'gallery',shelf:'yours',name:'Rider worlds',place:'Built by players',say:'Ride, race and hang out on what others made.',page:'gallery'},
  {id:'worlds',shelf:'yours',name:'Build a world',place:'Your own mountain',say:'Shape it, ride it, send it to friends.',page:'worlds'}
];
// The runs that have a picture in relief/, made by tools/shots.mjs.
export const PICTURED=new Set(['laps','jibline','steelyard','needle','foundry','newyork','hollow','academy','superpipe','freeway','payday','dreammaker','superstar','bigsnow','knuckle']);
const km=m=>m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km', some=(n,one,more)=>n?`${n} ${n===1?one:more}`:'';
// Something another player built that you kept (mylibrary.js) has a shelf of its own.
const shelfOf=run=>saved(run)?'library':'yours', by=run=>saved(run)?.maker?`By ${saved(run).maker}`:'';
/* All the cards, shelf by shelf: [{id, title, cards}]. A card is {id, kind, run, name, place, say, facts, pic}: `kind` is 'hill' for a mountain with a map,
   'run' for one run, or 'link'. `runs` are the names of every run as world.js tells them, own parks included. */
export function shelves(COURSE,runs,{party=false,can=()=>true}={}){
  const cards=LINKS.filter(l=>l.page&&can(l.page)).map(l=>({kind:'link',facts:[],pic:'',...l}));
  for(const m of COURSE.MOUNTAINS){
    if(m.made&&party)continue; // made-up worlds are free roam only, which follows one rider at a time
    const groups=COURSE.trailsOf(m.id), ids=[...new Set(groups.flatMap(g=>g[1].map(t=>t[0])))].filter(id=>!COURSE.RUNS[id]?.open), parks=ids.filter(id=>COURSE.levelOf(id)==='park').length, trails=ids.length||SIZES[m.id]?.[2]||0; // the trails of a made-up world are only on its map
    cards.push({id:m.id,kind:'hill',trails,parks,shelf:m.made?'worlds':'resorts',name:m.name,place:m.place,facts:[some(trails,'trail','trails'),some(parks,'park','parks'),COURSE.roamOf(m.id)&&!party?'Ride anywhere':''].filter(Boolean),pic:PAINTED.includes(m.id)?`relief/${m.id}-card.webp`:'',...NOTES[m.id]});
  }
  for(const [run,name] of Object.entries(runs)){
    if(COURSE.RUNS[run]?.school||COURSE.mountainOf(run)||COURSE.RUNS[run]?.open)continue;
    // A world a player built is a whole mountain with a map. It is free roam too, so not in split screen.
    if(run.startsWith('own2')){const w=!party&&decode(run);if(w){const [drop,longest]=sizeOf(w);cards.push({id:run,run,kind:'hill',trails:w.routes.length,parks:0,drop,longest,shelf:shelfOf(run),name,place:by(run),facts:[some(w.routes.length,'route','routes'),some(w.items.length,'piece','pieces')].filter(Boolean),pic:''});}continue;}
    const own=run.startsWith('own'), way=COURSE.wayOf(run), n=way?.features?.length||0;if(!way)continue;
    cards.push({id:run,run,kind:'run',trails:1,parks:run==='superpipe'||n>1?1:0,shelf:own?shelfOf(run):'parks',name,place:own?by(run)||'Built by you':'',facts:[km(way.finish),n>1?n+' features':''].filter(Boolean),pic:PICTURED.has(run)?`relief/${run}-card.webp`:'',...NOTES[run]});
  }
  for(const c of cards)if(c.kind!=='link'&&!c.longest)[c.drop,c.longest]=SIZES[c.id]||[undefined,COURSE.wayOf(c.run)?.finish];
  if(!party)for(const l of LINKS)if(!l.page)cards.push({kind:'link',facts:[],pic:'',...l});
  return Object.entries(SHELVES).map(([id,title])=>({id,title,cards:cards.filter(c=>c.shelf===id)})).filter(s=>s.cards.length);
}
/* The spot on a trail nearest to a spot on the map: {k, far, at}. `k` is how far down it is, 0 to 1. */
export function onLine(at,p){
  let gone=0, best={far:1e9,k:0,at:at[0]};const legs=at.slice(1).map((b,i)=>[at[i],b,Math.hypot(b[0]-at[i][0],b[1]-at[i][1])]), whole=legs.reduce((n,l)=>n+l[2],0)||1;
  for(const [a,b,long] of legs){const t=long?Math.max(0,Math.min(1,((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/long/long)):0, q=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], far=Math.hypot(q[0]-p[0],q[1]-p[1]);if(far<best.far)best={far,k:(gone+long*t)/whole,at:q};gone+=long;}
  return best;
}
/* The peaks of a mountain, by the highest trail on each: [{name, top, count, line}]. The trail map calls them sides. One side is no choice, so none then. */
export function peaksOf(own){
  const by=new Map();for(const l of own){if(!l.side)continue;const p=by.get(l.side)||{name:l.side,top:-1e9,count:0};p.count++;if(l.top>p.top){p.top=l.top;p.line=l;}by.set(l.side,p);}
  return by.size>1?[...by.values()].sort((a,b)=>b.top-a.top):[];
}
// Is this spot inside the ground that was measured? `rim` is its four corners on the trail map.
export const inside=(rim,p)=>{if(!rim)return false;let n=0;for(let i=0;i<4;i++){const [a,b]=[rim[i],rim[(i+1)%4]];n+=Math.sign((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]));}return Math.abs(n)===4;};
