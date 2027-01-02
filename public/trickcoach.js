/* A trick as a lesson: the 3D rider's own ride (trickmoves.js or movelist.js) cut into the few moments that decide it, with where to look,
   what each part of the body does, where the weight sits under each foot and which control does it in the game. No DOM, so tests can run it.
   Jumps, rails and turns use the replay coach's words and sources (coachview.js). The rest is our own advice, and says so. */
import {reader,trick,turns,weight} from './coachview.js';
const {abs,min,max,cos,sin,sign,PI}=Math, clamp=(v,a=0,b=1)=>max(a,min(b,v)), wrap=a=>a-2*PI*Math.round(a/(2*PI));

/* ---------- moments that are not a jump, a rail or a turn ---------- */
// [name, when (share of the clip), which joint list (coach.js), what comes first, eyes, shoulders, legs, feet, where to look]
const OWN={
  wedge:[['Ride in',.1,'stand','eyes','Look ahead, down the slope.','Level and relaxed, hands in front.','Ankles, knees and hips soft, feet hip width apart.','Skis flat and side by side.'],
    ['Make the wedge',.5,'wedge','feet','Keep looking ahead, not at your tips.','Still level, facing down the slope.','Legs push the heels out. Knees stay apart, not knocked together.','Tips close, tails wide. Tip both skis onto their inside edges, big toe side.'],
    ['Slow down',.85,'wedge','feet','Pick the spot where you will stop.','Quiet. Don’t lean back.','Push both heels out the same, a little wider.','More pressure on both inside edges. The same on each foot, or you turn.']],
  stop:[['Ride in',.12,'stand','eyes','Look down the slope at where you will stop.','Square to the slope, hands in front.','Soft and tall, so you can sink.','Skis flat.'],
    ['Turn across',.4,'stop','legs','Eyes stay down the slope while your feet turn.','Chest stays facing down the slope. Only your legs turn.','Rise a touch, then turn both legs across together.','Skis go light and flat, and swing round side by side.'],
    ['Bite and hold',.62,'stop','feet','Still looking down the slope.','Over your feet, not back up the hill.','Sink down and push. Both knees tip up the hill.','Tip both skis onto their uphill edges. More weight on the downhill ski.']],
  boardstop:[['Ride in',.12,'stand','eyes','Look over your front shoulder, down the slope.','In line with the board.','Both knees soft.','Base flat.'],
    ['Turn across',.4,'stop','shoulders','Look down the slope while the board turns.','Open your front shoulder and let the board follow.','Back leg pushes the tail round.','Flat and light until it is across the hill.'],
    ['Bite and hold',.62,'stop','feet','Look down the slope, not at the board.','Level, arms out for balance.','Sit down as if into a chair.','Lift your toes and press your heels, so the heel edge bites.']],
  slip:[['Stand across',.15,'stop','eyes','Look down the slope, not at your board.','In line with the board, arms out.','Knees bent, as if sitting on a chair.','Heels down, toes lifted. The heel edge holds you.'],
    ['Let it slide',.55,'stop','feet','Keep your eyes far down the slope.','Quiet and level.','Stay low. Small moves in the ankles do the work.','Lower your toes a little to slide. Never so far that the toe edge touches.'],
    ['Slow down',.88,'stop','feet','Look at where you will stop.','Still over the board.','Sink a little lower.','Lift your toes again and press the heel edge in.']],
  leaf:[['Stand across',.08,'stop','feet','Look the way you want to drift.','In line with the board.','Knees bent and soft.','On your heel edge, both feet the same.'],
    ['Drift one way',.3,'stop','eyes','Turn your head to that side and keep looking there.','Lean a little toward that foot.','Bend that knee a bit more.','Press more on the foot you want to go toward. Stay on the heel edge.'],
    ['Drift back',.62,'stop','eyes','Look to the other side first.','Lean the other way, slowly.','Bend the other knee.','Move the weight to the other foot. The same edge all the time.']],
  skate:[['Ready',.08,'stand','eyes','Look ahead, not at your feet.','Over your feet, arms loose.','Bent and soft.','Front foot strapped in, back foot free.'],
    ['Push',.4,'stand','legs','Keep looking ahead.','Stay over your front foot.','Front knee bent. Push with the back leg, small steps.','All your weight on the front foot when you push.'],
    ['Glide',.75,'stand','feet','Look where you want to stop.','Quiet and level.','Both knees soft.','Set the back foot on the board. Base flat.']],
  absorb:[['Before the bump',.2,'bump','eyes','Look three bumps ahead, not at this one.','Quiet, facing down the slope.','Long and ready to fold.','Even on both feet, shins on the boot tongues.'],
    ['Fold',.46,'bump','legs','Eyes stay far ahead and level.','Your head stays at the same height.','Knees come up toward your chest. Let the bump push them.','Feel the push grow under your whole foot, and give way to it.'],
    ['Stretch',.6,'bump','feet','Already on the next bumps.','Hands stay in front.','Reach down with your legs to keep the snow.','Press the tips down the back of the bump.']],
  press:[['Load',.08,'load','legs','Look ahead down the slope.','Level, over your feet.','Sink low on both legs.','Even on both feet, flat.'],
    ['Press',.45,'stand','shoulders','Look ahead, past the nose.','Lean out over the nose, and stay there.','Front knee bent, back leg long.','All your weight on the front foot. The tail lifts by itself.'],
    ['Come back',.8,'stand','feet','Look down the slope to where you ride out.','Move back to the middle, slowly.','Soft on both legs.','Set the tail down flat. Weight on both feet again.']],
  butter:[['Load',.07,'load','shoulders','Look ahead down the slope.','Wind up a little, away from the turn.','Sink low on both legs.','Even on both feet, flat.'],
    ['Press and turn',.35,'spin','eyes','Look over your leading shoulder.','Lead with your shoulders. The rest follows.','Front knee bent, back leg long.','Stand on the nose. Keep the base flat, an edge would catch.'],
    ['Come round',.72,'stand','feet','Find the slope ahead again.','Square up and stop the turn.','Soft on both legs.','Set the tail down flat as you face down the slope.']],
  short:[['Edge set',.3,'arc','feet','Look three turns ahead, straight down the hill.','Facing down the hill, still, hands in front.','Legs turn back and forth under a quiet body.','Press the downhill ski on its inside edge, short and firm.'],
    ['Let go',.42,'change','legs','Stay far ahead.','Touch the next pole.','Soften both legs and let your feet cross under you.','Both skis flat for a moment.'],
    ['Next turn',.54,'arc','feet','Already on the turn after this one.','Still facing down the hill.','Tip knees and ankles the other way, right away.','Weight moves to the new outside ski, big toe side.']],
  chop:[['Set the edge',.2,'stop','feet','Look two turns ahead, down the line.','Facing down the hill, even when the skis are across.','Low and strong, ready to spring.','Weight on the downhill ski, on its uphill edge.'],
    ['Hop',.42,'pop','legs','Keep looking down the line.','Still facing down the hill. Plant the pole below you.','Spring up off both legs and turn them in the air.','Both skis leave together.'],
    ['Catch it',.6,'land','feet','Already on the next turn.','Hands in front.','Land soft and bend.','Both skis across the hill at once, edges in.']]
};
const PARTS=['eyes','shoulders','legs','feet'];
// Which list of joint cues (coach.js) goes with a moment.
const JOINTS={wind:'spin',throw:'spin',line:'stand',load:'load',pop:'pop',spin:'spin',flip:'flip',air:'air',grab:'grab',spot:'air',land:'land',rline:'stand',on:'air',slide:'slide',swap:'slide',weight0:'slide',weight1:'slide',off:'air',change:'change',start:'arc',middle:'arc',finish:'arc'};
const TARGET={wind:'The lip',throw:'Your landing',line:'The lip',load:'The lip',pop:'Your landing',flip:'Your landing',air:'Your landing',grab:'Your landing',spot:'Your landing',land:'Down the run',rline:'End of the rail',on:'End of the rail',slide:'End of the rail',swap:'End of the rail',weight0:'End of the rail',weight1:'End of the rail',off:'Your landing',change:'Next turn',start:'Through the turn',middle:'Through the turn',finish:'Next turn'};
// Which line of "In the game" (howto.js) belongs to a moment, best first.
const CONTROL={line:['Approach'],rline:['Approach'],load:['Takeoff','Load up'],wind:['Takeoff'],throw:['Rotation','Takeoff'],pop:['Takeoff'],on:['Rotation','Takeoff'],spin:['Rotation'],flip:['Rotation'],air:['Landing'],grab:['Grab'],spot:['Landing'],land:['Landing'],slide:['Slide'],swap:['Swap'],off:['Landing']};

const ownOf=(kind,m,board)=>kind==='wedge'?'wedge':kind==='stop'?board?'boardstop':'stop':kind==='slip'?'slip':kind==='leaf'?'leaf':kind==='switch'&&m.still?'skate':kind==='bumps'&&m.freq!==2?'absorb':kind==='butter'?m.spin?'butter':'press':kind==='short'?m.hop?'chop':'short':'';
/* Weight on one end of a snowboard while it slides: -1 the tail, 1 the nose, 0 back to the middle. Our own advice. */
const WEIGHT={'-1':['On the tail','End of the rail, never down at the tail.','Slide your hips back over the back boot. Shoulders stay level with the board.','Back knee bent under you, front leg long, so the nose comes up.','Nearly all your weight on the back foot. Keep the board flat, not on an edge.'],
  0:['Back to the middle','End of the rail.','Hips back between your feet, slowly.','Both knees bend the same.','The same weight on both feet, board flat.'],
  1:['On the nose','End of the rail, over your front hand.','Slide your hips forward over the front boot. Shoulders stay level with the board.','Front knee bent under you, back leg long, so the tail comes up.','Nearly all your weight on the front foot. Keep the board flat, not on an edge.']};
function pressed(steps,r,m){
  const old=steps.find(s=>s.id==='slide')||steps.find(s=>s.id==='swap'), steel=[];if(!old)return steps;
  for(let i=0;i<r.n;i++)if(['rail','box'].includes(r.surface(i)))steel.push(i);
  // Each one runs for as long as the thumb asks for it, and is shown at its strongest.
  const runs=[];for(const i of steel){const g=r.num(i,'gas'), w=g<-.25?-1:g>.25?1:0, l=runs.at(-1);if(l&&l.w===w&&i-l.b<3)l.b=i;else runs.push({w,a:i,b:i});}
  let k=0;const out=m.stand.map((w,n)=>{while(k<runs.length&&(runs[k].w!==w||r.time[runs[k].b]-r.time[runs[k].a]<.12))k++;const u=runs[k++];if(!u)return null;
    const [title,...t]=WEIGHT[w];return {id:'weight'+n,name:title,t:r.time[u.a]+(r.time[u.b]-r.time[u.a])*.7,first:'feet',tips:Object.fromEntries(PARTS.map((p,i)=>[p,[t[i]]])),look:old.look};}).filter(Boolean);
  return [...steps.filter(s=>s.id!=='slide'),...out];
}
/* The wind-up and the throw, as moments of their own. Where they are is read off the ride: takeoff.js keeps how far the chest is wound away from the
   spin and when it lets go. Film and sources: docs/wind-up.md. Gives back the steps and the stretch of the ride that is worth slowing down for. */
function windSteps(steps,r,lip,m){
  let most=0, at=0;for(let i=0;i<r.n&&r.time[i]<lip;i++){const v=-r.num(i,'set')*r.num(i,'unwound'), a=abs(v);if(r.num(i,'unwound')<0&&a>most+.004){most=a;at=i;}}
  const pop=steps.find(s=>s.id==='pop'), load=steps.find(s=>s.id==='load');if(!pop||!load)return {steps,wind:null};
  if(most<.25){ // a straight flip has nothing to wind up: both arms go up together and take the chest with them
    if(!m?.flip||m.spin||!steps.some(s=>s.id==='flip'))return {steps,wind:null};const back=m.flip<0;
    return {wind:null,steps:[...steps,{id:'throw',name:'Throw',t:lip+.2,first:'shoulders',look:pop.look,tips:{eyes:[back?'Look out first, then back for the snow as you go over.':'Look out first, then tuck your chin.'],
      shoulders:[back?'Swing both arms up together and lift your chest. Shoulders level, so you don’t twist.':'Both arms up together, then drive your chest over. Shoulders level, so you don’t twist.'],
      legs:['Legs long from the pop. Hips go up before you turn over.'],feet:['Leave the lip with both feet at the same moment.']}}]};
  }
  const way=sign(r.num(at,'set')), {board,goofy}=r.word(at), lead=way>0?'left':'right', away=way>0?'right':'left', plain=steps.some(s=>s.id==='spin'), heel=way*(goofy?-1:1)*(cos(r.num(at,'yaw')-r.num(at,'turn'))<0?-1:1)>0, Lead=lead[0].toUpperCase()+lead.slice(1);
  const wind={id:'wind',name:'Wind up',t:min(load.t-.12,lip-.3),first:'shoulders',look:load.look,tips:{eyes:['Eyes stay on the lip while your shoulders turn.'],
    shoulders:[board?`Turn chest and arms to the ${away}, against the spin. Hips stay with the board.`:`Turn chest and arms to the ${away}, against the spin. ${Lead} hand reaches across, the other goes back.`,...(board?[]:['usc'])],
    legs:['Knees soft, hips still. The twist is stored in your middle, like a spring.'],
    feet:board?[`Stand on your ${heel?'heel':'toe'} edge and hold it right to the lip.`]:['Feet apart, both inside edges biting. That is what you turn from.','usc']}};
  const go={id:'throw',name:'Throw',t:lip+.16,first:'shoulders',look:plain?null:pop.look,tips:{eyes:[plain?`Look over your ${lead} shoulder as it opens.`:'Head goes with your chest. Don’t throw it on its own.'],
    shoulders:[`Throw your ${lead} arm and shoulder round to the ${lead}, open and high. The other arm follows across.`],
    legs:['Legs long from the pop. Hips follow your shoulders a moment later.'],
    feet:[board?'The edge lets go last. Then the board follows your hips.':'Skis leave the lip apart and come together as you turn.']}};
  for(const s of steps){if(s.id==='line'){s.first='eyes';s.tips={...s.tips,shoulders:['Level and quiet, hands low in front. The wind-up comes later.']};}if(s.id==='spin')s.t=max(s.t,lip+.42);}
  return {steps:[...steps,wind,go],wind:{way,lip,from:lip-.75,to:lip+.4}};
}
/* The moments of one ride. `m` is the trick's own motion (tricks.js); without it, as for a clip in the motion library, the ride itself decides. */
export function lessonOf(ride,m=null,name=''){
  const r=reader(ride.tape), board=!!r.word(0).board, end=ride.length, own=m?ownOf(m.kind,m,board):'', off=i=>r.surface(i)!=='snow';
  let steps=[], dir=1, kind='own', wind=null;
  // Over bumps, the moments are where the legs really are shortest and then longest.
  // The longest time off the snow is the trick.
  let best=null;for(let i=1;i<r.n;i++)if(off(i)&&!off(i-1)){const a=i;let steel=false;while(i<r.n-1&&off(i)){steel||=r.surface(i)!=='air';i++;}if(!best||r.time[i]-r.time[a]>best.z-best.a)best={a:r.time[a],z:r.time[i],i:a,steel};}
  if(own){steps=OWN[own].map(([title,at,joints,first,...tips],i)=>({id:own+i,name:title,t:at*end,first,joints,tips:Object.fromEntries(PARTS.map((p,n)=>[p,[tips[n]]])),look:null,target:'Down the slope'}));
    if(own==='absorb'){let f=0, e=0;for(let i=0;i<r.n;i++)if(r.time[i]>end*.3&&r.time[i]<end*.62&&!off(i)&&r.num(i,'flex')>r.num(f,'flex',-1))f=i;for(let i=f;i<r.n&&r.time[i]<r.time[f]+1.2;i++)if(!off(i)&&(!e||r.num(i,'flex')<r.num(e,'flex')))e=i;steps[0].t=max(.2,r.time[f]-.7);steps[1].t=r.time[f];steps[2].t=r.time[e];}
  }else if(best&&(best.steel||best.z-best.a>.4)&&best.i>1){
    kind='trick';let hold=[1e9,0];for(let i=0;i<r.n;i++)if(r.holds.some(h=>r.num(i,h)>.5))hold=[min(hold[0],r.time[i]),r.time[i]];
    let turn=0;for(let i=max(1,r.at(best.a));i<=r.at(best.z);i++)turn+=wrap(r.num(i,'yaw')-r.num(i-1,'yaw'));dir=turn<0?-1:1;
    steps=trick(r,{name,off:best.a,land:best.z,best:(hold[0]+hold[1])/2||0}).steps;
    if(!best.steel)({steps,wind}=windSteps(steps,r,best.a,m));
    if(m?.stand)steps=pressed(steps,r,m);
  }else{
    kind='turns';const list=turns(r,0,9), pick=list.length>1?list.slice(1,3):list; // one to each side, once the ride is under way
    // The body rolls over a moment after the edge is asked for, so the change and the start are read off the rider and not off the stick.
    for(const {steps:[c,s,m,f]} of pick){c.t=s.t+.07;s.t=c.t+.42*(m.t-c.t);f.t+=.08;}
    steps=pick.flatMap((k,n)=>k.steps.map(s=>({...s,name:pick.length>1?`${/left/i.test(k.name)?'Left':'Right'} turn: ${s.name.toLowerCase()}`:s.name})));
    if(!steps.length)steps=[['line','Ready',.15],['middle','Ride',.6]].map(([id,n,at])=>({id,name:n,t:at*end,first:'eyes',tips:{eyes:['Look well ahead, not at your feet.'],shoulders:['Level and quiet.'],legs:['Soft at the ankles, knees and hips.'],feet:['Even on both feet.']},look:null}));
  }
  for(const s of steps)if(['line','load','wind','rline'].includes(s.id)&&cos(r.num(r.at(s.t),'yaw')-r.num(r.at(s.t),'turn'))<0)s.tips={...s.tips,eyes:[`You ride in backwards here, so look over one shoulder at ${s.id==='rline'?'the rail':'the lip'}.`]};
  steps=steps.map(s=>({...s,joints:s.joints||JOINTS[s.id]||'stand',target:s.target||(s.look?TARGET[s.id]:s.id==='spin'||s.id==='throw'?`Over your ${dir>0?'left':'right'} shoulder`:'Down the slope')})).sort((a,b)=>a.t-b.t);
  // Each moment gets the stretch of the ride around it, long enough to see the move into it and out of it.
  steps.forEach((s,i)=>{const a=steps[i-1], b=steps[i+1];s.from=max(0,min(a?(a.t+s.t)/2:0,s.t-.25));s.to=min(end,max(b?(b.t+s.t)/2:end,s.t+.25));if(!a)s.from=max(0,s.t-.9);if(!b)s.to=min(end,s.t+1);});
  return {r,board,dir,kind,steps,end,wind};
}
export const stepAt=(l,t)=>{let k=0;l.steps.forEach((s,i)=>{if(t>=(l.steps[i-1]?(l.steps[i-1].t+s.t)/2:0))k=i;});return k;};
/* Where to look at a moment: a spot on the snow, or over a shoulder until the landing comes round. */
export function lookAt(l,t){
  const s=l.steps[stepAt(l,t)];if(s.id==='land'){const i=l.r.at(min(l.end,t));return {s:l.r.num(i,'s')+20,x:l.r.num(i,'x')*.5,y:null,target:s.target};} // it stays ahead of you as you ride away
  if(s.look)return {...s.look,target:s.target};if(s.id==='spin'||s.id==='throw')return {over:l.dir,target:s.target};
  const i=l.r.at(min(l.end,t));return {s:l.r.num(i,'s')+9,x:l.r.num(i,'x')*.4,y:null,target:s.target};
}
/* The trick as things to press: when each line of "In the game" starts on this ride. A line starts when the thumbs really do it. Lines without a control,
   or that the 3D rider didn't need, start at the moment they belong to. `pressed` comes from howto.js. */
export function playRows(l,rows,pressed){
  const {r}=l, now=i=>{const w=r.word(i);return pressed({surface:r.surface(i),held:w.held,low:w.low,move:r.num(i,'move'),gas:r.num(i,'gas'),sector:w.sector===null?null:r.num(i,'sector')});}, out=[];let last=-1;
  rows.forEach((row,k)=>{
    const after=last+(k?.12:0);let t=null;
    if(row.part!=='Approach'&&row.do.length)for(let i=r.at(max(0,after))+1;i<r.n;i++){const on=now(i);if(row.do.some(([a])=>on[a])){t=r.time[i];break;}}
    if(t===null&&row.part==='Approach')t=0;
    if(t===null)t=l.steps.find(s=>s.t>after&&controlOf(s,rows)===row)?.t??null;
    if(t===null&&row.part==='Landing')t=l.steps.at(-1).t;
    if(t===null)t=after+(l.end-after)/(rows.length-k+1);
    last=clamp(t,max(0,after),l.end);out.push({row:k,t:last});
  });
  out.forEach((o,i)=>{o.from=i?o.t:0;o.to=out[i+1]?.t??l.end;if(o.to-o.from<.5)o.to=min(l.end,o.from+.5);});return out;
}
/* The line of "In the game" that goes with a moment. `rows` come from howto.js. */
export function controlOf(s,rows){
  for(const part of CONTROL[s.id]||[]){const row=rows.find(r=>r.part===part);if(row)return row;}
  const nth=/^weight(\d)$/.exec(s.id);if(nth)return rows.filter(r=>/^(Tail|Nose|Flat)$/.test(r.part))[+nth[1]]||null;
  const own=/^(press|butter)(\d)$/.exec(s.id);return own?rows[min(+own[2],rows.length-1)]:rows.length===1?rows[0]:null;
}

/* ---------- under the feet ----------
   Shares of what each sole carries: heel, the ball behind the big toe and behind the little toe, and the two toes. An estimate from the ride:
   the weight between the feet and between heel and toe is the coach's (weight in coachview.js), and `tilt` is how far each ski or the board is
   tipped in the picture, in degrees, + toward the rider's right. */
export function soles(w,tilt=[0,0]){
  return [0,1].map(i=>{
    const share=i?w.right:w.left, size=w.air?0:w.size, tip=clamp(tilt[i]/28,-1,1), inward=w.board||w.steel?0:clamp((i?-tip:tip)+1.3*(w.plow||0),-1,1); // the inside of the left foot is its right side
    const front=w.board?.5+.45*w.fore:clamp(.5+.38*w.fore,.08,.92), big=clamp(.55+.42*inward,.06,.96), v=share*2*size;
    const o={heelIn:(1-front)*big,heelOut:(1-front)*(1-big),ballIn:front*big*.62,ballOut:front*(1-big)*.72,toeIn:front*big*.38,toeOut:front*(1-big)*.28};
    return {share,size,zones:Object.fromEntries(Object.entries(o).map(([k,n])=>[k,n*v])),inward,edge:w.air||w.steel?0:w.board?w.fore:inward};
  });
}
// In words, so nobody has to read it from color.
export function soleWords(w,f){
  if(w.air)return 'In the air, so there is no weight on your feet.';
  const heavy=w.left>=w.right?0:1, share=Math.round(max(w.left,w.right)*100), foot=share<57?'Both feet the same':`${share}% on your ${heavy?'right':'left'} foot`;
  if(w.steel)return `${foot}, flat on the steel.`;
  if(w.board)return `${foot}, ${w.fore>.2?'on the toe edge: feel your big toes and shins':w.fore<-.2?'on the heel edge: lift your toes':'board flat'}.`;
  const a=f[0].inward, b=f[1].inward, edge=v=>v>.3?'inside':v<-.3?'outside':'', where=a>.3&&b>.3?'both inside edges, big toe side':!edge(a)&&!edge(b)?'skis flat':`${heavy?'right':'left'} ski on its ${edge(heavy?b:a)||'flat'} ${edge(heavy?b:a)==='inside'?'edge, big toe side':edge(heavy?b:a)?'edge, little toe side':'base'}`;
  return `${foot}, ${where}.${w.fore<-.25?' More on the heels.':w.fore>.25?' More on the balls of your feet.':''}`;
}
export function weightAt(l,t){
  t=clamp(t,0,l.end);const w=weight(l.r,t), i=l.r.at(t), plow=l.r.num(i,'plow'), slash=l.r.num(i,'slash');if(w.board||w.air||w.steel)return w;
  // Braking on skis is done on the edges with the shins forward. Sideways, the lower ski carries more.
  if(plow>.05||abs(slash)>.2)w.fore=0;w.plow=plow;if(abs(slash)>.4){w.left=.5-.15*sign(slash);w.right=1-w.left;}return w;
}
/* The trick page that teaches a clip in the motion library, for the link between the two. Grabs are named after their trick. */
const SAME={pizza:'wedge','hockey-stop':'stop',cruise:'parallel',switch:'switch',carves:'carve','hard-carves':'highcarve',powder:'powturn',chop:'steep','spin-180':'180','spin-360':'360','spin-540':'540','spin-720':'720','spin-900':'900','spin-1080':'1080',backflip:'backflip',cork:'cork7',misty:'misty5',flatspin:'flat5',pop:'pop',
  'box-straight':'box','rail-straight':'rail',railslide:'slide','front-swap':'swap','blind-swap':'blind-swap','double-swap':'double-swap','k-fed':'kfed','270-out':'270out','grab-nose':'nosegrab','grab-tail':'tailgrab',
  'b-heel-stop':'b-stop','b-cruise':'b-turn','b-switch':'b-switch','b-carves':'b-carve','b-powder':'b-pow','b-skating':'b-skate','b-nose-butter':'b-butter','b-ollie':'b-ollie','b-pop':'b-air','b-fifty':'b-5050','b-boardslide':'b-board','b-270-out':'b-270out',
  'b-spin-180':'b-fs180','b-spin-360':'b-fs360','b-spin-720':'b-fs720','b-spin-900':'b-fs900','b-spin-1080':'b-fs1080','b-backflip':'b-backflip','b-front-flip':'b-frontflip','b-air-wildcat':'b-wildcat','b-air-tamedog':'b-tamedog','b-cork':'b-fs-cork7','b-misty':'b-fs-misty5','b-flatspin':'b-fs-flat5',
  'spin-360-safety':'360safety','spin-back-360-mute':'360mute-right','spin-540-mute':'540mute','spin-720-japan':'720japan','spin-back-720-tail':'720tail-right','spin-900-safety':'900','spin-1080-mute':'1080mute',
  'b-spin-180-indy':'b-fs180-indy','b-spin-back-180-method':'b-bs180-method','b-spin-360-indy':'b-fs360-indy','b-spin-back-360-mute':'b-bs360-mute','b-spin-540-melon':'b-540-melon','b-spin-back-540-mute':'b-bs540','b-spin-720-indy':'b-fs720','b-spin-back-720-melon':'b-bs720-melon','b-spin-900-tail':'b-fs900-tail','b-spin-back-1080-mute':'b-bs1080','b-grab-nose':'b-nose','b-grab-tail':'b-tailgrab'};
export const LEARN=id=>{const k=id.replace(/-tweaked$/,'');return SAME[k]||k.replace('grab-','');};
