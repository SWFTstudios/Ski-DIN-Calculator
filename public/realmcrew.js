/* The crew for a whole mountain: what each building style allows here, what the crew says about a world, how they mend it, and the mountain they lay out
   from a few answers. The styles are the park builder's (parkcrew.js). No graphics in here. What is real and what is our own: docs/building-worlds.md. */
import {STYLES as PARK} from './parkcrew.js';
import {PIECES,NAMES,LEVELS,MOST,THEMES,pieceOf,item,rideable,clash,settle,nearest,routeAt,routeX,crossAt,lastOf,copyOf} from './realm.js';
import {roll} from './roam.js';
export const STYLES={
  real:{name:PARK.real.name,note:'Only what a crew could build on a real mountain, and only as many crew days as the summer has. Riders have to get down every piece before it opens.',days:true,rules:'must'},
  mix:{name:PARK.mix.name,note:'Every piece, no clock. The crew gives tips and you decide.',days:false,rules:'tips'},
  free:{name:PARK.free.name,note:PARK.free.note,days:false,rules:''}
};
export const styleOf=k=>Object.hasOwn(STYLES,k)?k:'free';
const REAL='adegABCDE', LOOKS=[0,1]; // the pieces and the looks a real crew has
export const allowed=(style,id)=>style!=='real'||REAL.includes(id), looks=style=>THEMES.map((_,i)=>i).filter(i=>style!=='real'||LOOKS.includes(i));
const DAYS={Jumps:[2,4,6,9],Rails:[2,3,4,5],Boosts:[3,3,3],Land:[8,14,22],Scenery:[4,6,9]};
export const daysOf=o=>DAYS[pieceOf(o).group][o.size]||3;
export function budget(w,style){const used=w.items.reduce((n,o)=>n+daysOf(o),0), most=STYLES[styleOf(style)].days?30+w.drops.length*24:Infinity;return {used,most,left:most-used};}
// Why this change can't be made in this style, or ''. `was` is the piece it takes the place of.
export function afford(w,style,o,was){
  if(!allowed(style,o.id))return 'A real crew has nothing like that. Pick another style to use it.';
  const {left}=budget(w,style), c=daysOf(o), room=left+(was?daysOf(was):0);return c>Math.max(0,room)?`Not enough crew days left: it takes ${c} and you have ${Math.max(0,room)}.`:'';
}
/* ---------- what the crew says ---------- */
export const READY=2.2; // seconds to land, look and set up between two giant pieces
const spot=o=>[o.id,o.s,o.x,o.size].join(), on=(w,o)=>{const {r,off}=routeAt(w,o.s,o.x);return Math.abs(off)<30?r:-2;};
const lists=w=>w.routes.map((_,r)=>w.items.filter(o=>rideable(o)&&on(w,o)===r).sort((a,b)=>a.s-b.s));
/* `tests` is what the test rider found, from realmfit.js. A list, the worst first: {kind, must, say, why, o or r, fix}. `must` keeps a real mountain shut. */
export function check(w,tests={},style='mix'){
  const out=[], add=(kind,must,say,why,more)=>out.push({kind,must,say,why,fix:true,...more});
  for(const o of w.items){
    const name=pieceOf(o).name, t=tests[spot(o)];
    if(!allowed(style,o.id))add('toy',true,`${name}: nobody builds these for real`,'Take it out, or pick another style.',{o});
    else if(t?.says==='hard')add('hard',true,`${name}: the test rider fell`,'It is too big for the speed you have there, or something is in the way of the landing.',{o});
    else if(t?.says==='miss')add('miss',true,`${name}: the test rider missed it`,'It has to stand in the middle of a route, in line with the way riders come down.',{o});
  }
  for(const [r,list] of lists(w).entries()){
    const R=w.routes[r], name=NAMES[R.name];
    for(const [i,o] of list.entries()){
      const next=list[i+1], t=next&&tests[spot(next)];
      if(t?.speed&&!(pieceOf(o).group==='Boosts'&&pieceOf(next).group==='Boosts')&&Math.abs(next.x-o.x)<(pieceOf(o).box(o.size)[2]+pieceOf(next).box(next.size)[2])){const gap=(next.s-pieceOf(next).box(next.size)[0]-o.s-pieceOf(o).box(o.size)[1])/t.speed;if(gap<READY&&next.s-o.s>30)add('close',false,`${pieceOf(next).name}: too soon after the ${pieceOf(o).name.toLowerCase()}`,`Riders get ${Math.max(0,gap).toFixed(1)} s to land, look and set up. Give them ${READY} s or more.`,{o:next});}
      if(R.level===0&&pieceOf(o).group==='Jumps'&&/L/.test(pieceOf(o).sizes[o.size]))add('mixed',false,`${pieceOf(o).name}: a big one on an easy route`,`${name} is marked ${LEVELS[0][1].toLowerCase()}. People who are new will end up in front of it.`,{o});
    }
    if(!list.length)add('empty',false,`${name}: nothing to ride yet`,'Every way down wants something of its own, or nobody picks it.',{r});
  }
  if(!w.routes.some(r=>r.level<2))add('easy',false,'No easy way down','Real mountains keep one gentler way from the top, for whoever is having a bad day. Mark a route Easy or Medium and keep it mellow.',{r:0,fix:false});
  return out.sort((a,b)=>b.must-a.must);
}
/* What could put one of those right, the smallest change first: a list of whole new worlds to try. For a fall or a miss somebody has to ride each of them. */
export function cures(w,bad,style='free'){
  if(bad.kind==='empty'){const o=suggest(w,0,style,bad.r);return o?[withNew(w,o)]:[];}
  const i=w.items.findIndex(q=>spot(q)===spot(bad.o)), o=w.items[i];if(!o)return [];
  if(bad.kind==='toy'){const n=copyOf(w);n.items.splice(i,1);return [n];}
  const p=pieceOf(o), {r}=routeAt(w,o.s,o.x), mid=s=>r<0?o.x:Math.round(routeX(w,r,s)), out=[], got=new Set();
  const put=q=>{q=settle(w,q);if(q.size<0||!p.sizes[q.size]||got.has(spot(q))||spot(q)===spot(o)||clash(w,q,o)||afford(w,style,q,o))return;got.add(spot(q));const n=copyOf(w);n.items[i]=q;out.push(n);};
  if(bad.kind==='close')for(const d of [30,60,90,120,160,200,-60,-120])put({...o,s:o.s+d,x:o.x+mid(o.s+d)-mid(o.s)});
  else if(bad.kind==='mixed')put({...o,size:Math.max(0,p.sizes.findIndex(n=>n==='M'))});
  else{
    const lip=w.drops.reduce((a,d)=>Math.abs(d.s-o.s)<Math.abs(a-o.s)?d.s:a,1e9);
    put({...o,x:mid(o.s)});put({...o,size:o.size-1});put({...o,x:mid(o.s),size:o.size-1});if(p.lip)for(const z of [o.size,o.size-1,0])put({...o,s:lip,x:mid(lip),size:z});
    for(const d of [40,-40,90,-90])put({...o,s:o.s+d,x:mid(o.s+d)});put({...o,x:mid(o.s),size:0});
  }
  return out;
}
const withNew=(w,o)=>{const n=copyOf(w);n.items.push(o);return n;};

/* ---------- the crew lays out a mountain ---------- */
export const QUESTIONS=[
  {id:'style',ask:'How do you want to build?',from:Object.entries(STYLES).map(([k,s])=>[k,s.name,s.note])},
  {id:'size',ask:'How big is it?',from:[['small','A quick one','Three drops, two ways down.'],['mid','A proper mountain','Five drops, three ways down.'],['big','Enormous','Eight drops, four ways down.']]},
  {id:'who',ask:'Who is it for?',from:[['new','First-timers','Mellow, with small pieces.'],['all','Everyone','An easy way, a hard way and something in between.'],['pro','People who send it','Steep, rough and big.']]},
  {id:'feel',ask:'What should it feel like?',from:[['jumps','Big air','A giant jump off every drop.'],['jibs','Rails for days','Long steel all the way down.'],['flow','A wild ride','Gullies, peaks and canyons to surf through.'],['all','A bit of everything','Something new round every corner.']]},
  {id:'look',ask:'Where in the world is it?',when:a=>a.style!=='real',from:THEMES.map((t,i)=>[String(i),t.name,t.note])},
  {id:'help',ask:'How much should the crew set up?',from:[['full','Lay it all out','Then change what you like.'],['half','Start me off','The top half is done. The rest is yours.'],['none','Just the mountain','The ground and the routes. You build on it.']]}
];
const SIZE={small:[3,2],mid:[5,3],big:[8,4]}, HARD={new:[0,1,0,1],all:[0,2,1,3],pro:[3,1,2,3]};
const RAILS=['defh','defi','defh','defj','dfgl','dekg'], THROW=['nmp','nmo','nnm','oon','rrm','ppo'], SIGHTS=['EFI','EGH','KE','E','N','JL']; // what goes with each look
export function plan({style='free',size='mid',who='all',feel='all',look='0',help='full'}={},seed=1){
  let i=0;const u=()=>roll(seed,i++,911), any=l=>l[Math.floor(u()*l.length)], within=(a,b)=>a+(b-a)*u(), real=style==='real', [n,ways]=SIZE[size]||SIZE.mid, hard=HARD[who]||HARD.all;
  const theme=real?any(LOOKS):+look||0, w={theme,steep:{new:0,pro:2}[who]??1,wild:{new:1,pro:3}[who]??2,woods:any([1,2,2]),sights:real?1:any([1,2]),seed:Math.floor(u()*62),drops:[],routes:[],items:[]}, used=[];
  for(let k=0,s=600;k<n;k++){w.drops.push({s,face:who==='new'?0:k===n-1?1:who==='pro'?any([1,2,2]):any([0,1,1])});s+=10*Math.round(n>6?within(58,62):within(60,74));}
  for(let j=0;j<ways;j++){
    const l=[0,1,-1,2][j];let name;do name=Math.floor(u()*NAMES.length);while(used.includes(name));used.push(name);
    w.routes.push({level:hard[j],gully:hard[j]&&(feel==='flow'?j!==1:u()<.25)?1:0,name,x:Array.from({length:n-1},(_,k)=>{const out=Math.sin(Math.PI*(k+1.2)/(n+.6)), far=feel==='flow'?1.25:1;return Math.round(Math.max(-800,Math.min(800,(l===2?330+400*out:l*(190+300*out)*far)+within(-55,55))));})});
  }
  // The land first: everything else is set out on it.
  const land={flow:'ABCDCA',jumps:'AB',jibs:'AB',all:'ABCD'}[feel]||'AB', count=Math.max(2,Math.round(land.length*n/6));
  const add=(id,s,x,z,paint=0)=>{const p=pieceOf({id}), o=settle(w,item(id,s,Math.round(x),Math.max(0,Math.min(p.sizes.length-1,z)),p.paint===undefined?0:paint));if(w.items.length>=MOST||clash(w,o)||afford(w,style,o))return false;w.items.push(o);return true;};
  for(let q=0;q<count;q++)add(land[q%land.length],within(700,lastOf(w)-200),within(-800,800),Math.floor(u()*(who==='new'?1.6:2.6)));
  if(help==='none')return w;
  const end=help==='half'?(w.drops[Math.floor(n/2)-1]||w.drops[0]).s+60:1e9, rails=[...RAILS[theme]].filter(id=>allowed(style,id)), bigger=who==='pro'?1:0;
  for(let k=0;k<n;k++)for(const [j,r] of w.routes.entries()){
    const s=w.drops[k].s, last=k===n-1, x=last?0:crossAt(w,j,k), ink=(j+k)%5, easy=r.level===0;if(s>end||last&&j)continue;
    const jump=feel==='jumps'?true:feel==='jibs'?last||(k+j)%4===3:feel==='flow'?(k+j)%2===0:(k+j)%3!==1;
    if(easy)jump?add('a',s,x,0,ink):add('g',s-40,x-9,1,ink);
    else if(jump||last)add(!real&&u()<.4?'b':'a',s,x,Math.min(3,1+bigger+(feel==='jumps'&&u()<.5?1:0)),ink);
    else{const id=any(rails);add(id,s-46,x-8,Math.floor(u()*2)+bigger,ink);if(!'eij'.includes(id))add('a',s,x+11,1,(ink+1)%5);}
    // The flat before the next drop.
    if(last||w.drops[k+1].s-s<600||n<4&&k)continue; // on a short mountain the ways meet too soon after the second drop
    const at=s+345, X=q=>routeX(w,j,q);
    if(real)feel==='jibs'&&!easy&&add('g',at,X(at),0,ink);
    else if(feel!=='jibs'||u()<.4){const id=any([...THROW[theme]]);for(let q=0;q<(easy?1:2);q++)add(id,at+q*30,X(at+q*30)+(id==='m'||id==='p'?0:[0,-9,9][(q+k)%3]),0,(ink+q)%5);if(!easy&&u()<.3)add('s',s+300,X(s+300),1,ink);}
    else add('g',at,X(at),0,ink);
  }
  for(let k=1;k<n-1;k++){if(w.drops[k].s>end)break;const id=real?'E':any([...SIGHTS[theme]]), j=Math.floor(u()*ways), s=w.drops[k].s+280, x=routeX(w,j,s), o=nearest(w,item(id,s,Math.round(pieceOf({id}).off?x+(u()<.5?-1:1)*60:x)));if(o&&!afford(w,style,o))w.items.push(o);}
  return w;
}
/* One more piece: it goes on the drop or the flat nearest to `s` that has nothing yet, on the emptiest route or on route `only`, and is something there is little of. */
export function suggest(w,s,style='free',only=-1){
  if(w.items.length>=MOST)return null;const full=lists(w), order=w.routes.map((_,r)=>r).filter(r=>only<0||r===only).sort((a,b)=>full[a].length-full[b].length), have=id=>w.items.filter(o=>o.id===id).length;
  const few=ids=>[...ids].filter(id=>allowed(style,id)).sort((a,b)=>have(a)-have(b));
  for(const r of order){
    const easy=w.routes[r].level===0, spots=w.drops.flatMap((d,k)=>[[d.s,'drop'],...k<w.drops.length-1&&w.drops[k+1].s-d.s>560?[[d.s+345,'flat']]:[]]).sort((a,b)=>Math.abs(a[0]-s)-Math.abs(b[0]-s));
    for(const [at,kind] of spots){
      if(at===lastOf(w)&&r!==order[0]||full[r].some(o=>Math.abs(o.s-at)<120))continue;
      const tries=kind==='drop'?few(easy?'ag':'abd').map(id=>id==='a'||id==='b'?[id,at,0,easy?0:1]:[id,at-44,0,1]):few('gnm').map(id=>[id,at,0,0]);
      for(const [id,S,off,z] of tries){const o=settle(w,item(id,S,Math.round((S>lastOf(w)-40?0:routeX(w,r,S))+off),z));if(!clash(w,o)&&!afford(w,style,o))return o;}
    }
  }
  return null;
}
/* Rules of thumb for laying out a mountain, for the crew's page. Ours, after the sources in docs/park-crew.md: nobody is quoted here. */
export const SAID=[
  ['Follow the hill','Crews look for the way the mountain already goes, and move as little ground as they can.'],
  ['One easy way','Real mountains try to keep a gentler way down from the top of a lift.'],
  ['Give them a choice','Two ways side by side, one easier, keep a group of friends together.'],
  ['Land on the steep part','A jump feels soft when the slope falls away as fast as you do.'],
  ['Keep sizes apart','Small pieces and big ones share a mountain, not a line.']
];
export {spot};
