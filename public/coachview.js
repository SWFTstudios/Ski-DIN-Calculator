/* The coach in the replay. It takes your own run apart into the few moments that decide a trick, says what to do with your eyes,
   shoulders, legs and feet in each, and what your ride shows. Nothing here draws or changes the ride, so tests can run it.
   Only things the recording really holds are judged: timing, angles, balance, weight. Where you looked and how you held your arms are
   animated the same way for everybody, so those get a tip and never a verdict.
   People may take this to a real hill: every tip names its source, or says that it is our own advice. */
const {abs,min,max,round,PI,cos,sin,sign,hypot}=Math, DEG=180/PI, clamp=(v,a=0,b=1)=>max(a,min(b,v));
export const PARTS=[['eyes','Eyes'],['shoulders','Shoulders'],['legs','Legs'],['feet','Feet']];
export const SOURCES={
  psia:['PSIA-AASI, Freestyle Specialist guide','https://www.psia-rm.org/download/resources/freestyle/fs3/Freestyle_FS_PG-Nov2022.pdf'],
  bca:['Miles Clark, Backcountry Access: 360s','https://backcountryaccess.com/en-us/blog/p/backcountry-ski-tricks-101-backcountry-360-skis'],
  usc:['US Sports Camps: 540s and 720s','https://www.ussportscamps.com/tips/how-to-spin-540s-and-720s-on-skis'],
  usl:['US Sports Camps: landing a 360','https://www.ussportscamps.com/tips/ski-snowboard/how-to-land-a-360-on-skis'],
  usg:['US Sports Camps: three grabs','https://www.ussportscamps.com/tips/three-basic-freestyle-grabs-for-skiing'],
  red:['Natalie Hamingson, Red Bull: safety grab','https://www.redbull.com/us-en/how-to-safety-grab-on-skis'],
  kink:['Stomp It: kinked rails','https://newschoolers.com/news/read/How-slide-kinked-rails-skis-european-freeski-open-special'],
  rail:['Newschoolers: sliding rails on skis','https://www.newschoolers.com/news/read/How-slide-rails-skis'],
  carv:['Laurie Todd, Carv: carving','https://getcarv.com/blog/how-to-carve-on-skis'],
  rei:['REI: carved turns','https://www.rei.com/learn/expert-advice/skiing-carved-turns.html'],
  sa3:['Alex McCann, Snowboard Addiction: frontside 360','https://snowboardaddiction.com/blogs/training-education/how-to-frontside-360-on-park-jumps'],
  sa5:['Hannah Paquette, Snowboard Addiction: frontside 540','https://snowboardaddiction.com/blogs/training-education/how-to-frontside-540'],
  sab:['James Topp, Snowboard Addiction: boardslides','https://snowboardaddiction.com/blogs/training-education/improve-your-frontside-boardslides'],
  wl:['Aimee Fuller, Whitelines: frontside 360','https://whitelines.com/trick-tips/kicker-trick-tips/slo-mo-trick-tips-frontside-360.html'],
  reb:['REI: first snowboard tricks','https://www.rei.com/learn/expert-advice/beginner-snowboarding-tricks.html'],
  load:['Löfquist and Björklund 2020: landing loads','https://pmc.ncbi.nlm.nih.gov/articles/PMC7745909']
};

/* ---------- reading a recording ---------- */
const PI2=2*PI, wrap=(a,m=PI2)=>a-m*round(a/m);
export function reader(track){
  const {cols,data,time,fixed={},words}=track, w=cols.length, n=time.length, col=new Map(cols.map((k,i)=>[k,i])), parsed=new Map();
  const at=t=>{let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;if(time[m]<=t+1e-4)lo=m;else hi=m-1;}return lo;};
  const num=(i,k,none=0)=>{const c=col.get(k), v=c===undefined?fixed[k]:data[i*w+c];return Number.isFinite(v)?v:none;};
  const word=i=>{let lo=0,hi=words.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(words[m][0]<=i)lo=m;else hi=m-1;}if(!parsed.has(lo))parsed.set(lo,JSON.parse(words[lo]?.[1]||'{}'));return parsed.get(lo);};
  return {n,time,at,num,word,holds:cols.filter(k=>k.startsWith('holds.')),end:time[n-1]||0,surface:i=>word(i).surface||'snow'};
}

/* Where your weight is, as shares and directions. Worked out from the ride, not measured in a boot.
   left, right: share on each foot. fore: -1 heels to 1 toes. side: -1 to 1, which way the feet tip, + to the rider's own right. size: 0 in the air, 1 standing. */
export function weight(r,t){
  const i=r.at(t), g=(k,d)=>r.num(i,k,d), w=r.word(i), on=r.surface(i), air=on==='air', steel=on==='rail'||on==='box', board=!!w.board;
  const across=cos(g('yaw')-(steel?0:g('turn'))), new_=Number.isFinite(g('footL',NaN))&&Number.isFinite(g('footR',NaN));
  let left=.5, fore=clamp(g('ball',g('press')*.8),-1,1), side=0;
  if(board){
    const s=w.goofy?-1:1;
    // On a board the feet stand across it: toes and heels are the edges, left and right are nose and tail.
    fore=steel?0:clamp(-g('edge')*s*cos(g('yaw'))-g('brake')*.7,-1,1);
    left=clamp(.5+g('press')*.4*s,.05,.95);
  }else{
    const steelOn=g('railSupport');
    left=steel&&steelOn===1?1:steel&&steelOn===2?0:clamp((1+g('edgeBias'))/2,0,1);
    if(new_&&g('footL')+g('footR')>.05)left=clamp(g('footL')/(g('footL')+g('footR')));
    side=clamp(-g('edge')*across,-1,1);
  }
  return {air,steel,board,left,right:1-left,fore,side,size:air?0:clamp(g('load',1),.2,3.6),turned:wrap(g('yaw')-g('turn')),twist:g('shoulders'),neck:g('neck'),pedal:steel?clamp(g('pedal'),-1,1):0,goofy:!!w.goofy};
}
export function weightWords(w){
  if(w.air)return 'In the air: no weight on your feet.';
  const heavy=w.left>=w.right?'left':'right', share=round(max(w.left,w.right)*100), even=share<58;
  const depth=w.fore>.2?', toward the toes':w.fore<-.2?', toward the heels':'';
  if(w.board)return abs(w.fore)>.2?`${w.fore>0?'Toe':'Heel'} edge, ${even?'both feet':`more on the ${heavy} foot`}.`:`Flat base, ${even?'both feet the same':`${share}% on the ${heavy} foot`}.`;
  const edge=abs(w.side)<.15?'flat':(w.side>0)===(heavy==='left')?'inside edge':'outside edge';
  if(abs(w.pedal)>.35)return `Pedaling, ${w.pedal>0?'left':'right'} foot ahead. ${even?'Even on both skis':`${share}% on the ${heavy} ski`}.`;
  return `${even?'Even on both skis':`${share}% on the ${heavy} ski`}, ${edge}${depth}.`;
}

/* ---------- the tips ---------- */
// [words, ...sources]. No source means it is our own advice, and the screen says so.
function tips(k){
  const {board:b,dir,spin,big,flip,grab,sideways,fs,edge}=k, lead=dir>0?'left':'right', away=dir>0?'right':'left', out=edge>0?'right':'left', turns=spin>=135, gear=b?'board':'skis';
  return {
    line:{
      eyes:b?['Look ahead to where you will land.','reb']:['Head up, eyes on the lip and past it. Looking down tips you off axis.','usl'],
      shoulders:!turns?['Level and quiet. Nothing to wind up on a straight jump.']:b?fs?['Wind up gently: front shoulder forward, back arm behind you.','wl']:['Wind up gently, away from the spin.']:[`Wind your arms across you, to the ${away}. Skis stay straight.`,'bca'],
      legs:b?['Ride in low and move as little as you can.','wl']:['Ankles, knees and hips soft. Low and quiet.'],
      feet:b&&turns?fs?['Ride a small heel, toe, heel line, so you leave on your heel edge.','sa3']:['Set a light toe edge for a backside spin.']:['Get your speed right first. Then let the '+gear+' run flat.','psia']},
    load:{
      eyes:b?['Eyes on the lip and beyond it.']:['Eyes up on the horizon, not on your ski tips.','usl'],
      shoulders:turns?[`Stay wound up. The turn does not start on the ramp.`,'psia']:['Square to the jump, hands low and in front.'],
      legs:['Sink into ankles, knees and hips together. This is your spring.'],
      feet:b?['Whole foot down, both feet pressing the same.']:big?['For a big spin, let your edges bite a little, so you have something to turn from.','usc']:['Press through the whole foot, shins on the boot tongues. Never on your heels.']},
    pop:{
      eyes:b?['Look out to where you will land.','reb']:['Head up. Look out, not down.','usl'],
      shoulders:turns?b?['Let arms and shoulders go right as you leave the lip.','sa3']:['Chest faces forward while you pop. It turns once you clear the lip.','bca']:['Rise straight up. Leaning back here lands you on your tails.'],
      legs:turns?['Stand up hard at the lip. Pop first, turn second.','bca','psia']:['Stand up hard and tall, right at the lip.','usl'],
      feet:b?['Push off the tail with your back foot, then level the board.']:['Push off both feet at the same moment.']},
    spin:{
      eyes:b&&fs?['Turn your head toward your front shoulder and keep looking that way.','sa3','sa5']:[`Look over your ${lead} shoulder. Your eyes lead the spin.`,'bca'],
      shoulders:[`${lead==='left'?'Left':'Right'} shoulder and arm lead. Hips and ${gear} follow.`,'bca'],
      legs:b?['Pull your legs up toward your chest.','wl']:['Knees up and together. Small turns faster.'],
      feet:b?['Keep the board level under you.']:['Skis side by side, tips level.']},
    flip:{
      eyes:['Look for the snow as early as you can.'],shoulders:['Both shoulders turn over together, so you don’t twist by accident.'],
      legs:['Knees to your chest to turn faster. Stretch out to slow down.'],feet:[b?'Keep the board under your hips.':'Skis together and parallel.']},
    air:{
      eyes:['Find your landing and keep looking at it.','usl'],shoulders:['Level, arms out in front.','usl'],
      legs:['Pull your knees up. A small shape is a steady shape.'],feet:[b?'Keep the board flat to the landing.':'Lift your toes, so the tips stay level.']},
    grab:{
      eyes:['Look at the landing, not at your hand.'],shoulders:['Stay over your feet. Let your legs bring it up to your hand.','red'],
      legs:['Knees as close to your body as you can.','usg'],feet:[`Bring the ${b?'board':'ski'} to your hand. Hold it, then let go before you land.`,'psia','red']},
    spot:{
      eyes:turns?[`Find the landing over your ${lead} shoulder. Now keep your eyes on it.`,'bca']:['Eyes stay on the landing.','usl'],
      shoulders:turns?['Chest goes quiet. Your hips finish the turn under you.','usc']:['Level with the slope you land on.'],
      legs:['Reach your legs down to meet the snow.','wl'],feet:[`Bring the ${gear} flat to the landing.`,'psia']},
    land:{
      eyes:['Look down the run, not at your feet.'],shoulders:['Hands in front, chest over your feet.'],
      legs:['Touch down long, then bend and soak it up. A big landing is about twice your weight.','load'],
      feet:b?['Both feet at once, board flat.','reb']:['Whole foot, both at once. Feel your shins press the boots.']},
    rline:{
      eyes:['Look along the rail to its far end.',b?'reb':'rail'],shoulders:['Square and level, straight at the rail.'],
      legs:['Low and soft. Slow enough to feel every metre of it.'],feet:[`${b?'Board':'Skis'} flat before you hop. An edge sends you off to the side.`,'psia']},
    on:{
      eyes:['As you pop, your eyes go to the end of the rail.',b?'reb':'kink'],
      shoulders:sideways?[`Twist against yourself: legs turn across, chest stays down the rail.`,b?'sab':'rail']:['Level, right over the rail.'],
      legs:['Hop up and come down on top of it. Don’t reach for it.'],feet:['Both feet touch together, flat.','psia']},
    slide:{
      eyes:['Stay on the end of the rail. That holds your balance.',b?'reb':'rail'],
      shoulders:sideways?b?['Chest and hips turned opposite ways, held still.','sab']:['One arm on each side of the rail, chest turned down it.','kink']:['Level. Small moves only.'],
      legs:sideways&&!b?['Front leg relaxed, so a kink can push it up.','kink']:['Bent, soft and right over the rail.','sab'],
      feet:b?['Base completely flat, no edge.','sab']:sideways?['Flat, with a little more on the front foot.','kink','psia']:['Flat and centred, all the way along.','psia']},
    swap:{
      eyes:['Find the end of the rail again as soon as you can.','rail'],
      shoulders:['Chest starts the turn. Then it turns back a little to stop it.'],
      legs:['Light and bent, so your feet can move under you.'],
      feet:b?['Flat all the way round. Any edge will catch.','sab']:['Pedal: one foot pushes ahead, the other draws back. That starts the turn, and stops it.']},
    off:{
      eyes:['Look to your landing before the rail ends.','reb'],shoulders:sideways?['Let the twist go. Chest and '+gear+' face down the run again.']:['Stay level as the rail ends.'],
      legs:['Small hop off, then reach for the snow.'],feet:['Flat to the very end.','psia']},
    change:{
      eyes:['Eyes already on the next turn.'],shoulders:b?['Quiet. Stay in line with the board.']:['Quiet on top, loose below.','rei'],
      legs:['Soften and let yourself cross over.'],feet:b?['Let the board go flat for a moment.']:['Skis go flat, then your ankles roll to the new edges.','carv']},
    start:{
      eyes:['Look where the turn is going.'],shoulders:b?['Front hand points through the turn.']:['Arms forward. The turn starts in your feet, not up here.','carv','rei'],
      legs:b?['Bend a little and lean with the board.']:[`Tip your knees and ankles, not your hips.`,'carv'],
      feet:b?[edge*(k.goofy?-1:1)*k.way<0?'Press your shins and big toes down, toe side.':'Lift your toes and sit over your heels, heel side.']:[`Roll your ${out} foot onto its big toe side. That is the inside edge.`,'rei']},
    middle:{
      eyes:['Look through the turn, not at the snow under you.'],shoulders:b?['In line with the board.']:['Level and quiet, hands in front.','rei'],
      legs:b?['Bend more as the turn builds up.']:[`Long, strong ${out} leg. The other knee bends out of the way.`],
      feet:b?['Even pressure from the front foot to the back one.']:[`Stand on the ${out} ski, on its inside edge. Shin into the front of the boot.`,'carv','rei']},
    finish:{
      eyes:['Pick the next turn now.'],shoulders:['Still facing down the run.'],
      legs:['Let the push of the turn stand you up.'],feet:b?['Ease off the edge smoothly.']:['Keep the shin pressure to the end, then ease off the edge.']}
  };
}
const NAMES={line:'Line up',load:'Load',pop:'Pop',spin:'Turn',flip:'Flip',air:'Air',grab:'Grab',spot:'Spot it',land:'Land',rline:'Line up',on:'Get on',slide:'Slide',swap:'Swap',off:'Get off',change:'Change',start:'Start',middle:'Middle',finish:'Finish'};
// The one thing that matters most in each moment comes first.
const FIRST={line:'shoulders',load:'legs',pop:'legs',spin:'eyes',flip:'legs',air:'eyes',grab:'legs',spot:'eyes',land:'legs',rline:'eyes',on:'eyes',slide:'feet',swap:'shoulders',off:'eyes',change:'feet',start:'feet',middle:'feet',finish:'eyes'};

/* ---------- one trick ---------- */
const good=text=>({good:true,text}), fix=(text,rank)=>({good:false,text,rank});
const spot=(r,i)=>({s:r.num(i,'s'),x:r.num(i,'x'),y:r.num(i,'y')});
const secs=v=>v.toFixed(1)+' s';
export function trick(r,k,base=0){
  const up=i=>r.surface(i)!=='snow', steel=i=>['rail','box'].includes(r.surface(i));
  let a=r.at(k.off-.12), z;while(a<r.n-1&&!up(a))a++;
  z=max(a,r.at(k.land-.1));while(z>a&&!up(z))z--;while(z<r.n-1&&up(z+1)&&r.time[z]<k.land+.4)z++; // a: first moment off the snow, z: the last
  const t0=r.time[a], t1=r.time[min(r.n-1,z+1)], w=r.word(a), long=t1-t0, before=max(0,a-1), out=[];
  let turn=0, peak=0;const yaw=[0];for(let i=a+1;i<=z;i++){const d=wrap(r.num(i,'yaw')-r.num(i-1,'yaw'));turn+=d;yaw.push(turn);peak=max(peak,abs(r.num(i,'pitch')));}
  let on=-1, last=-1;for(let i=a;i<=z;i++)if(steel(i)){if(on<0)on=i;last=i;}
  const spin=abs(turn)*DEG, dir=turn<0?-1:1, wayIn=cos(r.num(before,'yaw')-r.num(before,'turn'))<0||cos(r.num(before,'yaw'))<0?-1:1;
  let sideways=false, swung=0, swapAt=0, wob=0, wobAt=0;
  if(on>=0){let y=0,from=0;for(let i=on;i<=last;i++){if(i>on)y+=wrap(r.num(i,'yaw')-r.num(i-1,'yaw'));if(abs(sin(r.num(i,'yaw')))>.7)sideways=true;if(abs(y)>abs(swung))swung=y;if(!swapAt&&abs(y-from)>.6)swapAt=i;if(abs(r.num(i,'tip'))>wob){wob=abs(r.num(i,'tip'));wobAt=i;}}}
  const grabbed=r.holds.map(h=>{let from=0,to=0;for(let i=a;i<=z;i++)if(r.num(i,h)>.5){from||=r.time[i];to=r.time[i];}return {from,to,long:to-from};}).sort((p,q)=>q.long-p.long)[0]||{long:0}, grab=grabbed.long>.05;
  const kind={board:!!w.board,goofy:!!w.goofy,dir,spin,big:spin>=500,flip:peak>1.6,grab,sideways,fs:dir*(w.goofy?-1:1)*wayIn>0,edge:0}, say=tips(kind);
  const add=(id,t,look,find)=>{t=clamp(t,0,r.end);if(out.length&&t<=out.at(-1).t+.02)t=min(r.end,out.at(-1).t+.05);out.push({id,name:NAMES[id],t:t+base,first:id==='line'&&spin<135?'eyes':FIRST[id],tips:say[id],look,find,weight:weight(r,t)});};
  const lip=spot(r,a), end=spot(r,min(r.n-1,z+1)), msg=(()=>{for(let i=a;i<=z&&r.time[i]<t0+.35;i++){const m=r.word(i).msg||'';if(/pop/i.test(m)&&!/popped off/.test(m))return m;}return '';})();
  const after=r.at(t1+.12), hit=r.num(after,'review.hit',NaN), rv=r.word(after).review, fell=!!(rv?.miss||r.word(after).slip||r.num(r.at(t1+.5),'down')>0);
  // Deepest bend in the last second before the lip
  let low=before, deep=0;for(let i=r.at(t0-.9);i<=before;i++){const f=r.num(i,'flex');if(f>=deep){deep=f;low=i;}}
  const popFind=/Perfect/.test(msg)?good('Perfect timing at the lip.'):/Good/.test(msg)?good('Good timing at the lip.'):/early/.test(msg)?fix('You popped too early. Wait until your feet reach the lip.',3):/Late/.test(msg)?fix('You popped after the lip. Start to stand up a moment sooner.',3):null;
  const edgy=abs(r.num(before,'edge')), wound=abs(wrap(r.num(before,'yaw')-r.num(before,'turn')))*DEG%180, twisted=min(wound,180-wound);
  // How far off straight you were on touching down, and on which side of it.
  const lean=wrap(r.num(z,'yaw')-r.num(min(r.n-1,z+1),'turn'),PI)*dir*DEG, over=sign(lean)*r.num(after,'review.error',abs(lean));
  const landed=()=>{
    if(fell)return fix(abs(over)>30?`You crashed ${round(abs(over))}° ${over>0?'past':'short of'} straight.`:'You crashed on this one. Go smaller and slower first.',9);
    if(abs(over)>18)return fix(`${round(abs(over))}° ${over>0?'too far round. Open up and slow the spin sooner':'short. Pop harder, or let the wind-up go sooner'}.`,6);
    if(hit>6.5)return fix('A hard hit. Land further down the slope, and bend deeper.',4);
    return good(spin>=135||hit>=0?`Straight within ${max(1,round(abs(over)))}°${hit<4?', and soft':''}.`:'Clean.');
  };
  if(on<0){
    add('line',t0-1.2,lip,edgy>.5&&spin<135?fix('You were still on an edge at the lip. Flatten out earlier.',4):null);
    add('load',min(r.time[low],t0-.12),lip,t0-r.time[low]>.55?fix(`You were lowest ${secs(t0-r.time[low])} before the lip, so the spring was gone. Sink later.`,3):null);
    add('pop',r.time[before],end,popFind);
    if(kind.flip)add('flip',t0+long*.4,end,null);
    else if(spin>=135){
      let s=0;while(s<yaw.length&&abs(yaw[s])<.35)s++;const wait=(r.time[min(z,a+s)]||t0)-t0;
      add('spin',t0+min(.3,long*.25),null,twisted>12?fix('Your turn began on the ramp. Pop first, then turn.',5):wait>long*.35?fix('The turn started late. Let the wind-up go as soon as you clear the lip.',4):good('You popped first and turned second.'));
    }else if(!grab)add('air',t0+long*.45,end,null);
    if(grab){const mid=clamp(k.best-base,grabbed.from,grabbed.to);add('grab',max(out.at(-1).t-base+.08,mid),end,t1-grabbed.to<.12?fix('You held the grab into the landing. Let go sooner.',4):grabbed.long<.4?fix(`Held for ${secs(grabbed.long)}. Reach for it sooner to hold it longer.`,2):good(`Held for ${secs(grabbed.long)}, and let go in time.`));}
    let sp=z;while(sp>a&&abs(yaw[sp-a]-turn)*DEG<100)sp--;
    const see=clamp(r.time[sp],t0+long*.45,t1-.18);if(see>out.at(-1).t-base+.05)add('spot',see,end,null);
  }else{
    const hop=r.time[on]-t0, there=r.time[last], long_=there-r.time[on], c=r.num(after,'review.center',NaN), alone=(()=>{let n=0;for(let i=on;i<=last;i++){const s=r.num(i,'railSupport');if(s===1||s===2)n++;}return n/(last-on+1);})(), far=spot(r,last);
    add('rline',t0-1.1,far,edgy>.5?fix('You came at the rail on an edge. Straighten up earlier.',4):null);
    if(hop>.12)add('pop',r.time[before],far,popFind);
    add('on',r.time[on]+.01,far,null);
    const how=wob>.75?fix('You nearly tipped off here. Bend more and stand over the rail.',6):alone>.4&&!kind.board?fix('Only one ski was on the rail. Set both down flat.',5):c>=0&&c<60?fix(`Balanced for ${round(c)}% of the slide. Move less, look at the end.`,5):long_<.6?fix(`Only ${secs(long_)} on the rail. Come in slower to feel it.`,3):c>=0?good(`Balanced for ${round(c)}% of the slide.`):null;
    const mid=wob>.45?r.time[wobAt]:(r.time[on]+there)/2;
    if(abs(swung)>1)add('swap',min(r.time[swapAt],there-.1),far,null);else add('slide',clamp(mid,r.time[on]+.1,max(r.time[on]+.1,there-.08)),far,how);
    if(abs(swung)>1&&how&&!how.good)out.at(-1).find=how;
    add('off',there,end,null);
  }
  let sunk=min(r.n-1,z+1), most=-1;for(let i=sunk;i<r.n&&r.time[i]<t1+.4;i++)if(r.num(i,'flex')>most){most=r.num(i,'flex');sunk=i;}
  const ahead=spot(r,r.at(min(r.end,t1+1.2)));
  add('land',fell?t1:max(t1+.05,min(r.time[sunk],t1+.3)),ahead,landed());
  return finish({name:k.name,at:t0+base,cam:'side',steps:out,note:kind.flip?'Learn flips on a trampoline or an airbag with a coach before snow.':''});
}
function finish(x){const worst=x.steps.filter(s=>s.find&&!s.find.good).sort((a,b)=>b.find.rank-a.find.rank)[0];if(worst)worst.find.main=true;return x;}

/* ---------- your best turns ---------- */
export function turns(r,base=0,most=2){
  const list=[], hard=.3;
  for(let i=0;i<r.n;i++){
    const e=r.num(i,'edge');if(abs(e)<hard||r.surface(i)!=='snow'||r.word(i).foot)continue;
    const a=i, s=sign(e);let top=i;while(i+1<r.n&&r.surface(i+1)==='snow'&&r.num(i+1,'edge')*s>=hard){i++;if(r.num(i,'edge')*s>r.num(top,'edge')*s)top=i;}
    if(r.time[i]-r.time[a]>=.6&&r.num(top,'v')>3)list.push({a,z:i,top,s,score:(r.time[i]-r.time[a])*abs(r.num(top,'edge'))});
  }
  return list.sort((p,q)=>q.score-p.score).slice(0,most).sort((p,q)=>p.a-q.a).map(({a,z,top,s})=>{
    const board=!!r.word(a).board, goofy=!!r.word(a).goofy, back=cos(r.num(top,'yaw')-r.num(top,'turn'))<0, out=(s>0)!==back?'right':'left', side=s>0?'Left':'Right', say=tips({board,goofy,edge:back&&!board?-s:s,dir:s,spin:0,way:cos(r.num(a,'yaw'))<0?-1:1});
    let c=a;while(c>0&&r.time[a]-r.time[c]<1&&r.num(c,'edge')*s>.04&&r.surface(c-1)==='snow')c--;
    const w=weight(r,r.time[top]), outside=round((out==='right'?w.right:w.left)*100), slip=r.num(top,'skid'), lean=round(abs(r.num(top,'edge'))*53);
    const mid=board?good(`You leaned over about ${lean}° here.`):slip>.35?fix('Your skis slid sideways here. Roll them over sooner, and push less.',4):outside<60?fix(`Only ${outside}% of your weight was on the outside ski. Stand on it more.`,5):good(`${outside}% on the outside ski, leaning about ${lean}°.`);
    const steps=[], add=(id,t,find)=>{t=clamp(t,0,r.end);if(steps.length&&t<=steps.at(-1).t-base+.05)t=min(r.end,steps.at(-1).t-base+.08);steps.push({id,name:NAMES[id],t:t+base,first:FIRST[id],tips:say[id],look:spot(r,r.at(min(r.end,t+1.1))),find,weight:weight(r,t)});};
    add('change',r.time[c],null);add('start',r.time[a],null);add('middle',max(r.time[a]+.1,r.time[top]),mid);add('finish',r.time[z],null);
    return finish({name:back?`Switch ${side.toLowerCase()} turn`:`${side} turn`,at:r.time[a]+base,cam:'side',steps,note:'',outside:out});
  });
}
/* Everything on a recording that can be coached, in the order you rode it. `tricks` come from the film crew, in the take's own time. */
export function lessons(take,tricks){
  const parts=take.parts||[{...take,base:0}], out=[];
  parts.forEach((p,n)=>{
    if(!p.me?.time?.length)return;const base=p.base||0, end=parts[n+1]?.base??Infinity, r=reader(p.me);
    for(const k of tricks)if(k.off>=base&&k.off<end)try{const l=trick(r,{...k,off:k.off-base,land:k.land-base},base);l.hands=t=>hands(r,t-base);l.steps.length>2&&out.push(l);}catch(e){console.warn(e);}
    out.push(...turns(r,base).map(l=>Object.assign(l,{hands:t=>hands(r,t-base)})));
  });
  return out.sort((a,b)=>a.at-b.at);
}
// Who a tip comes from. A ski guide is no source for a snowboard tip, nor the other way round. PSIA and the landing study count for both.
const SPORT={bca:'ski',usc:'ski',usl:'ski',usg:'ski',red:'ski',kink:'ski',rail:'ski',carv:'ski',rei:'ski',sa3:'board',sa5:'board',sab:'board',wl:'board',reb:'board'};
export const from=(tip,board)=>tip.slice(1).filter(id=>SOURCES[id]&&(!SPORT[id]||SPORT[id]===(board?'board':'ski'))).map(id=>SOURCES[id]);

/* ---------- the little drawing: you from above ----------
   Up is the way you ride. Your feet with the weight on them, the line of your shoulders, and an arrow for your eyes. */
export function dial(w){
  const f=v=>v.toFixed(1), blob=(x,y,share)=>{const k=clamp(share*w.size/1.6,0,1);return w.air||share<.03?'':`<circle class="press" cx="${f(x)}" cy="${f(y)}" r="${f(3+k*8)}"/>`;};
  let gear, press;
  if(w.board){ // seen from above with the nose up. A regular rider faces right, so toes are right.
    const s=w.goofy?-1:1, x=w.fore*7*s, front=w.goofy?w.right:w.left;
    gear='<rect class="ski" x="-11" y="-46" width="22" height="92" rx="11"/><path class="tip" d="M-8 -39Q0 -50 8 -39z"/><path class="boot" d="M-10 -20h20M-10 20h20"/>';press=blob(x,-20,front)+blob(x,20,1-front);
  }else{
    gear=[-17,17].map(x=>`<g transform="translate(0 ${f(x<0?-w.pedal*8:w.pedal*8)})"><path class="ski" d="M${x-5} 46V-34Q${x-5} -47 ${x} -50Q${x+5} -47 ${x+5} -34V46z"/><path class="tip" d="M${x-5} -35Q${x-5} -47 ${x} -50Q${x+5} -47 ${x+5} -35z"/><rect class="boot" x="${x-4}" y="-13" width="8" height="26" rx="4"/></g>`).join('');
    press=[[-17,w.left],[17,w.right]].map(([x,n])=>blob(x+w.side*4,-w.fore*9+(x<0?-1:1)*w.pedal*8,n)).join('');
  }
  const turned=-w.turned*DEG, body=w.board?(w.goofy?-90:90):0, eyes=body-w.neck*DEG;
  return `<svg viewBox="-60 -60 120 120" role="img" aria-label="${weightWords(w)}"><g transform="rotate(${f(turned)})">${gear}<g class="turn" data-body="${body}" transform="rotate(${f(body-w.twist*DEG)})"><path class="chest" d="M-22 0H22"/></g>${press}<g transform="rotate(${f(eyes)})"><circle class="head" r="7"/><path class="gaze" d="M0 -10V-32M-6 -25L0 -33L6 -25"/></g></g></svg>`;
}

/* ---------- your hands ----------
   Both thumbs as they were on the pads, sticks or keys: one rides, the other holds, pops and grabs. In a recording since the start, so old takes have them too. */
export function hands(r,t){
  const i=r.at(t), g=k=>r.num(i,k), air=r.surface(i)==='air', w=r.word(i), on=!!w.held;
  // Let go within the last fifth of a second: that is the pop.
  let let_=false;for(let j=i;j>0&&t-r.time[j]<.2;j--)if(!r.word(j).held&&r.word(j-1).held){let_=true;break;}
  return {ride:[clamp(g('move'),-1,1),clamp(g('gas'),-1,1)],trick:on?[clamp(g('hand'),-1,1),clamp(g('weight'),-1,1)]:[0,0],on,let:let_&&!on,air,grab:air&&on?w.grabbed||'':''};
}
const way=([x,y])=>hypot(x,y)<.25?'':abs(x)>2*abs(y)?(x<0?'left':'right'):abs(y)>2*abs(x)?(y>0?'up':'down'):`${y>0?'up':'down'} and ${x<0?'left':'right'}`;
export function handWords(h){
  const a=way(h.ride), b=way(h.trick);
  return [a?`Riding hand: ${a}.`:'Riding hand: resting.',
    h.let?'Trick hand: just let go.':!h.on?'Trick hand: off.':b?'Trick hand: holding, pushed to one side.':h.air?'Trick hand: holding the grab.':'Trick hand: holding, loaded to pop.'];
}
/* Drawn over the picture, in its bottom corners, so you see the trick and your thumbs together. u is a hundredth of its short side.
   mirror: they play left-handed, so the hands swap sides. */
export function drawHands(g,w,h,u,k,mirror=false){
  const R=8.5*u, y=h-R-3*u, spots=[R+3*u,w-R-3*u];if(mirror)spots.reverse();
  const disc=(x,y,r,fill,line,wide)=>{g.beginPath();g.arc(x,y,r,0,7);if(fill){g.fillStyle=fill;g.fill();}if(line){g.lineWidth=wide*u;g.strokeStyle=line;g.stroke();}};
  [[k.ride,hypot(...k.ride)>.15,false],[k.trick,k.on,k.let]].forEach(([[a,b],on,gone],n)=>{
    disc(spots[n],y,R,'#0b0e0f99',gone?'#ceff29':'#ffffffb0',gone?1.1:.4);
    disc(spots[n]+a*R*.62,y-b*R*.62,R*.36,on?'#ceff29':'',on?'#0b0e0f':'#ffffffb0',.45);
  });
}
