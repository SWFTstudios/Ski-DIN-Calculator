/* The story: you start as a local and land your way up. The chapters, their goals and how skills grow. No DOM and no graphics in here.
   A career is one plain object per sport, kept with the rider: {skills, xp, earned, done, log, told, over, tries, past, picks}. storyui.js shows it, and the plan is in docs/story.md. */

// Six skills from 60 to 99. You land tricks for XP and choose which skill to build with it. `knack` is what the ride (freeride.js) gets: a share of the real thing, 1 at 99 and never more.
// `sure` is how big a trick you can land without squaring it up perfectly, 0 to 1 (learning() in catch.js).
export const LOW=60, TOP=99;
export const SKILLS={
  pop:{name:'Pop',about:'Big airs',least:.93},
  spin:{name:'Spin',about:'Spins and flips',least:.92},
  rails:{name:'Rails',about:'Rails and boxes',least:.92},
  butters:{name:'Butters',about:'Presses and butters',least:.8},
  landing:{name:'Landing',about:'Riding big tricks away',least:.84},
  style:{name:'Style',about:'More XP from every trick',least:1}
};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), keys=Object.keys(SKILLS);
export const rating=(c,k)=>Math.floor(c.skills[k]);
export const overall=c=>Math.round(keys.reduce((n,k)=>n+c.skills[k],0)/keys.length);
const part=(c,k)=>(c.skills[k]-LOW)/(TOP-LOW);
export const knack=c=>({...Object.fromEntries(keys.map(k=>[k,SKILLS[k].least+(1-SKILLS[k].least)*part(c,k)])),sure:(part(c,'spin')+part(c,'landing'))/2});
// What one more point in a skill costs. The closer to 99, the more.
export const cost=(c,k)=>c.skills[k]>=TOP?0:10*Math.round(10/Math.max(.15,1-part(c,k)));
export const canBuild=c=>keys.some(k=>cost(c,k)&&cost(c,k)<=c.xp);
export function build(c,k){const n=keys.includes(k)?cost(c,k):0;if(!n||c.xp<n)return false;c.xp-=n;c.skills[k]=Math.min(TOP,c.skills[k]+1);return true;}

export const blank=()=>({skills:Object.fromEntries(keys.map(k=>[k,LOW])),xp:0,earned:0,done:{},log:{},told:{},over:0,tries:0,past:0,picks:{},due:{}});
// Whatever was saved, made safe to use.
export function career(o){
  const c=blank(), obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  for(const k of keys)if(Number.isFinite(obj(o?.skills)[k]))c.skills[k]=clamp(o.skills[k],LOW,TOP);
  for(const k of ['xp','earned'])if(o?.[k]>0&&o[k]<1e7)c[k]=Math.floor(o[k]);
  for(const [id,v] of Object.entries(obj(o?.done)))if(v)c.done[id]=v;
  for(const [id,v] of Object.entries(obj(o?.told)))if(v)c.told[id]=1;
  for(const [n,v] of Object.entries(obj(o?.log)).slice(0,MOST))if(v>0)c.log[n]=v;
  c.due={};for(const [id,v] of Object.entries(obj(o?.due)))if(Number.isFinite(v))c.due[id]=v;
  c.over=+o?.over||0;c.tries=+o?.tries||0;for(const [id,v] of Object.entries(obj(o?.picks)))if(v===0||v===1)c.picks[id]=v;
  // Somebody who was already on their way when act one was added carries on where they were. They can still play it from the Story page.
  c.past=o?.past===undefined?+(Object.keys(c.done).length>0):+!!o.past;return c;
}
const MOST=300; // different tricks remembered

/* What one landing is worth, skill by skill, and as XP. The first time you land something counts in full, and less each time after, so the way up is to
   learn the next trick. Landing it perfectly pays half as much again, and stumbling out of it less than half. */
const nameOf=f=>f.name.replace(/Ride-on · | · Locked in|Locked in · /g,'');
export function lesson(f,times=0){
  const n=Math.max(.12,1/(1+.6*times)), first=times?0:1, butter=/butter|press/i.test(f.name), clean=clamp(1-f.off/50,.2,1);
  return {
    pop:f.air>.6?n*clamp(f.air/1.4,.4,1.3):0,
    spin:n*Math.min(1.5,f.spun/360+.8*f.flips),
    rails:f.kind==='rail'?n*(.5+.6*(f.centre??50)/100):0,
    butters:butter?n*clamp(f.score/260,.5,1.3):0,
    landing:f.air>.6?n*clean**2:0,
    style:f.name?n*(f.grab?.8:0)+.5*first:0
  };
}
const PAYS=100;
export const worth=(c,f,times=0)=>5*Math.max(1,Math.round(PAYS/5*Object.values(lesson(f,times)).reduce((a,b)=>a+b,0)*(f.shaky?.4:f.perfect?1.5:1)*(1+.5*part(c,'style'))));
// Puts one landing in the bank and gives back its XP.
export function earn(c,f){
  const name=nameOf(f), xp=worth(c,f,name?c.log[name]||0:4);c.xp+=xp;c.earned+=xp;
  if(name&&(c.log[name]||Object.keys(c.log).length<MOST))c.log[name]=(c.log[name]||0)+1;
  return xp;
}
export const known=c=>Object.keys(c.log).length;

/* ---------- the chapters ----------
   A goal is {id, title, how, run, met(x)}, where x is {f, c, run, lap, down}: what you just landed (or null), your career, where you are,
   this lap so far {top, falls, tricks}, and whether you have just reached the bottom. `far(x)` says how far along it is, in words.
   A goal about something off the snow has `has(o)` instead of `met`, where o is what storyui.js looks up: {sponsor, job, lands, marks, met, contests}.
   `at(feature)` says which jumps and rails on the hill are good for it, so one can be pointed out. `event` or `page` is where its button goes.
   `live` goals are looked at all the time, not only when you land or finish: x also has {s, v, air}. `quiet` goals get no tick, because the story answers them.
   A step with `jam` is ridden as a contest (JAM in contest.js), 'heat' or 'final'.
   A step with `cut` starts with its scene right away, even in the middle of a jump, and then you are back at the top. `again` is the scene when a run
   ends without the goal, and `moment` is one line on the way down. A step opens with `lines`, a short scene. Every line is one whole sentence with who says it, because lines get voices and translations. */
export const HOME={laps:'Steez Mountain',jibline:'The Jib Line',superpipe:'The superpipe'};
const butter=f=>/butter/i.test(f.name);
const jump=f=>f.kind==='jump', rail=f=>f.kind==='rail', any=f=>jump(f)||rail(f);
export const FILM=5;
/* Where act one happens on Steez Mountain: the lip of the last big jump, and the snow before it. */
// After this many runs without it, a 180 is enough.
export const BIG={name:'Large table',from:760,lip:826,to:905}, EASIER=3;
const big=x=>x.f?.kind==='air'&&x.s>BIG.lip&&x.s<BIG.to&&(x.f.spun>=(x.c.tries>=EASIER?180:360)||x.f.flips>0);
const GATE=['starter','Last rider. Whenever you’re ready.'];
/* A line is [who, what, panel, more]. No who is the story itself, 'card' is big words, and a list instead of words is something you say: pick one.
   The panel is a drawing in ink.js and stays until another line changes it. more: {when(c)} for a line only some hear, {save} keeps what you picked. */
const contest=(id,event,title,how)=>({id,title,how,event,has:o=>!!o.contests[event]}), podium=(id,event,title,how='Top three, on any level.')=>({id,title,how,event,has:o=>o.contests[event]<=3});
// One week of the choice. The last thing said is yours, and it is kept: 0 trains, 1 films.
const week=(id,name,who,lines,train,film)=>({id,name,who,say:'Which one is it?',ask:true,lines:[...lines,['you',['Train with Hollis','Film with the crew'],'split',{save:id}]],goals:[{...train,if:c=>c.picks[id]===0},{...film,if:c=>c.picks[id]!==0}]});
const missed=c=>['week1','week2','week3'].filter(w=>c.picks[w]===0).length>=2||c.picks.week3===0; // the night that mattered
const stop=(id,place,events,who,say,lines)=>({id,name:place,who,say,lines,goals:events.flatMap((e,i)=>[
  {id:'tour-'+e,title:events.length>1?['Ride the first contest','Ride the second one'][i]:'Battle the local crew',how:`One contest, against the riders who live here. Any place will do.`,event:e,has:o=>!!o.contests[e]},
  {id:'top-'+e,title:events.length>1?['Podium in the first','Podium in the second'][i]:'Get on the podium here',how:'Top three, on any level. That’s a part for the film.',event:e,has:o=>o.contests[e]<=3}])});
export const CHAPTERS=[
  {id:'shot',opener:true,name:'One Shot',place:'Steez Mountain',about:'Six days, a hundred dollars and one trick.',steps:[
    {id:'gate',jam:'final',name:'The gate',who:'Starter',say:'Last rider. Whenever you’re ready.',cut:true,lines:[
      ['','Breathing. A beat, tinny, inside headphones.','hands'],['','Two gloves on a start gate. They’re shaking.'],['','Below, the course, the fence and a few hundred people. One gray coat with a notebook.','view'],GATE,['','The gloves stop shaking.','drop']
    ],goals:[{id:'gate',title:'Drop in',how:'All the way down to the last big jump, and off it.',run:'laps',live:true,quiet:true,at:f=>f.name===BIG.name,met:x=>!x.done&&(x.s>BIG.lip&&x.s<BIG.to&&x.air||x.s>=BIG.to)}]},
    {id:'tuesday',name:'Practice',who:'Pip',say:'That one’s new.',cut:true,lines:[
      ['card','Six days earlier','leap'],['','The bus. Monday, dawn. Your forehead on cold glass.','bus'],['','You watch the same six seconds on your phone, over and over. You, at night, on a small hill with bad lights, landing one trick. Once.','clip'],['','Everybody who filmed it is screaming.'],
      ['home','You there yet?','home'],['you',['Almost.','I can see it.','You should be asleep.']],['home','You got enough money?'],['','You look at five twenties.','money'],['you','Plenty.'],
      ['','The lodge. A poster: Open Jam, Saturday. Under it somebody has written: Hollis is coming.','poster'],['','The entry is fifty-five dollars. You slide it across and don’t look at what’s left.'],['','The burger is thirty. You do the math. You order it. It’s the best thing you have ever eaten.','burger'],['','Fifteen dollars, and five days to go.'],
      ['','Through the window, four people in the park are laughing so hard one of them has to sit down in the snow.','window'],['card','Tuesday'],['','First chair to last chair. Crackers for lunch.','practice']
    ],goals:[
      {id:'warm',title:'Land 3 different tricks',how:'Jumps, rails, butters. Anything counts, once each.',run:'laps',at:any,met:x=>known(x.c)>=3,far:x=>`${Math.min(3,known(x.c))} of 3`},
      {id:'pull',title:'Pull out of the big jump',how:'Ride up to the last big jump and stop before the lip. You’re not ready.',run:'laps',live:true,at:f=>f.name===BIG.name,met:x=>!x.air&&x.s>BIG.from&&x.s<BIG.lip&&x.v<1.5}
    ]},
    {id:'wednesday',name:'Headphones up',who:'Pip',say:'That one’s kinda good.',cut:true,lines:[
      ['','Every run ends at the same jump, and every time you pull out.','practice'],['','People start to look.','lift'],['pip','That one’s new.'],['pip','That one’s kinda good.'],['card','Wednesday'],['','Headphones up. You drop in.','headsup']
    ],moment:{s:330,text:'Something flashes past your shoulder.'},goals:[{id:'wed',title:'Ride to the bottom',how:'One lap, headphones up. Falling is fine.',run:'laps',quiet:true,met:x=>x.down&&x.lap.top}]},
    {id:'saturday',jam:'heat',name:'The jam',who:'Rook',say:'Who do you even know here?',cut:true,lines:[
      ['','A rider pulls up next to you, breathing hard, and says something. You see the mouth move.','rook'],['','By the time the headphones are off, it’s only this.'],['rook','Who do you even know here?'],['','You have no answer. You put the headphones back on.'],['','Up the hill, somebody lowers a camera. It was recording.','tuck'],
      ['card','Friday night'],['','You lay your money on the blanket. Four dollars.','blanket'],['','You watch the six seconds again. The phone is at nine percent.'],['','You dream you’re late. Everybody is ahead of you and the gate is closing. You wake up with your boots on.','dream'],['card','Saturday'],['','The Open Jam. Everybody gets one run to make the final, one rider at a time.','poster'],['','They read your name out. They read it wrong.','hands']
    ],again:[['','No. That’s not how it went.','hands']],goals:[{id:'jam',title:'Qualify for the final',how:'One run, top to bottom, with 2 different tricks on the way.',run:'laps',quiet:true,at:any,met:x=>x.down&&x.lap.top&&x.lap.tricks.size>=2,far:x=>x.lap.top?`${Math.min(2,x.lap.tricks.size)} of 2 tricks`:'Start at the top'}]},
    {id:'last',jam:'final',name:'The final',who:'Pip',say:'Third gets paid! Just stand up on this one!',cut:true,lines:[
      ['card','The final','race1'],['','You’re in. You and Rook, back and forth, all afternoon. Then the board stops moving.'],['','Rook is first. You’re third.','board'],['pip','Yo! Third! Third gets paid!','third'],['pip','Just stand up on this one!'],['','It’s good advice. Third is a check. Third is a bus ticket and a burger.'],['','You look at the gray coat. Hollis isn’t watching third.','coat'],['','One run left in the final. One jump at the end of it.','view'],['','The gate. The gloves. You’ve been here before.','hands'],GATE
    ],again:[['','No. That’s not how it went.','hands'],GATE],goals:[{id:'throw',title:'Throw a 360 or a flip off the last jump',how:'The very last jump of the final. Land it.',run:'laps',quiet:true,at:f=>f.name===BIG.name,met:big,far:x=>x.c.tries>=EASIER?'A 180 will do':''}]}
  ],fall:[
    ['','The whole fence goes up. You’ve won. You know you’ve won. You start to lift your arms.','won'],['','Your edge catches.','tumble'],['','You go down at full speed, over and over, and stop against the fence.'],['','Something under you goes crack.','crack'],['','Silence. The headphones lie in the snow, still playing.','cans'],['','Then one ski, slapped on the snow. Then another. Then the whole fence, for somebody whose name they don’t know.','slap'],['','Hollis writes one line, closes the notebook and walks to a car.','leaves'],['card','Fourth','fourth'],
    ['','Behind the lodge, that night. Party noise through the wall. You’re on an upturned crate.','crates'],['','You hold the phone up to the light. Half the screen is gone. On the other half, one message, cut off by the crack.','didyou'],['','You press it. You press it again. The screen goes out.','dead'],['','Boots on snow. A plate comes down next to you. A burger.','plate'],
    ['pip','You had third.','two'],['','You eat.'],['pip','Like, you had it. In your pocket. And you threw that.'],['','You eat.'],['pip','That’s the dumbest thing I ever saw.'],['pip','I can’t stop thinking about it.'],['','Pip puts a hat on the crate between you. It’s full of money. Ones, fives, two twenties folded very small.','hat'],['pip','Phone sounded expensive. People chipped in.'],
    ['you',['I can’t take that.','Why?','They don’t know me.']],['pip','They saw you get up.','gotup'],['','Ninety dollars. You came here with a hundred.','hat'],['pip','You got somewhere to be tomorrow?','two'],['','The bunk runs out in the morning. The bus is at seven. You don’t say any of it. Pip hears it anyway.'],
    ['pip','Dot needs somebody on the rakes. There’s a bed with it. It’s a bad bed.'],['pip','Come on. Come meet everybody.'],['','The door opens. Warm light, noise, faces turning round.','door'],['','You leave the headphones on the crate.','left'],['card','STEEZ!','title']
  ],end:{who:'Pip',say:'Come on. Come meet everybody.'}},
  {id:'local',name:'The Busted Phone',place:'Steez Mountain',about:'A bad bed, a rake, and a try at the crew’s video.',steps:[
    {id:'up',name:'Show up',who:'Dot',say:'Rakes go back where you found them. Then you can ride.',lines:[['dot','You’re the one with the busted phone.','dot'],['dot','I run this park. You rake at dawn, you ride after. No holes.'],['pip','Rakes are done! Take a lap with us.','crew'],['juno','Hit a jump, slide something, get to the bottom. Then we’ll see.']],goals:[
      {id:'jump',title:'Land a jump',how:'Any jump. Ride off it straight and come down on your feet.',run:'laps',at:jump,met:x=>x.f?.air>.7},
      {id:'steel',title:'Slide a rail or box',how:'The wide box after the first jumps is the friendly one.',run:'laps',at:f=>rail(f)&&(f.box||f.s>300),met:x=>x.f?.kind==='rail'},
      {id:'lap',title:'Ride to the bottom',how:'Start at the top of Steez Mountain and make it all the way down. Falling is fine.',run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top}
    ]},
    {id:'style',name:'Find your style',who:'Juno',say:'You can ride. Now show us something that’s yours.',lines:[['juno','Okay. You can ride.','crew'],['juno','Now show us something that’s yours.'],['tuck','A grab, a spin and a butter. I’ll be watching.','camera']],goals:[
      {id:'grab',title:'Land a grab',how:'In the air, push the pop pad any way and hold it, then land.',run:'laps',at:jump,met:x=>!!x.f?.grab},
      {id:'half',title:'Land a 180 or more',how:'Spin off a jump and ride away.',run:'laps',at:jump,met:x=>x.f?.kind==='air'&&x.f.spun>=180},
      {id:'butter',title:'Land a butter',how:'Hold pop, lean onto the nose or tail, then let it back down.',run:'laps',met:x=>!!x.f&&butter(x.f)}
    ]},
    {id:'crew',name:'Earn the crew',who:'Moss',say:'Not bad. Try the other two hills, that’s where the crew hangs out.',lines:[['moss','Not bad.','pipe'],['moss','There’s two more hills back there. The Jib Line, and the pipe.'],['moss','That’s where we hang out. Come find us.']],goals:[
      {id:'three',title:'Land a 360 with a grab',how:'A full turn or more, with a hand on your gear.',run:'laps',at:f=>jump(f)&&f.s>250,met:x=>x.f?.kind==='air'&&x.f.spun>=360&&!!x.f.grab},
      {id:'jib',title:'Slide something on the Jib Line',how:'A ledge, a rail or a log. Hop on, ride it out.',run:'jibline',at:rail,met:x=>x.f?.kind==='rail'&&x.run==='jibline'},
      {id:'pipe',title:'Get out of the superpipe',how:'Ride up the wall, pop at the lip, and land back on it.',run:'superpipe',at:f=>f.kind==='pipe',met:x=>!!x.f?.pipe&&x.f.air>.5},
      {id:'eight',title:'Land 8 different tricks',how:'Everything you have landed in the story counts, once each.',run:'laps',at:any,met:x=>known(x.c)>=8,far:x=>`${Math.min(8,known(x.c))} of 8`}
    ]},
    {id:'film',wait:{days:2,hour:9},name:'The film lap',who:'Tuck',say:'Camera’s on. One lap, top to bottom. Make it count.',lines:[['tuck','I’ve got battery for one lap.','camera'],['tuck','Top to bottom, five different tricks. Fall once, that’s fine, it looks real.'],['pip','No pressure! Okay, a little pressure.']],goals:[
      {id:'film',title:'Film lap',how:`Steez Mountain from the top in one go: ${FILM} different tricks, and no more than one fall.`,run:'laps',met:x=>x.down&&x.run==='laps'&&x.lap.top&&x.lap.falls<2&&x.lap.tricks.size>=FILM,
        far:x=>x.run!=='laps'||!x.lap.top?'Start at the top':x.lap.falls>1?'Two falls. Start again from the top':`${Math.min(FILM,x.lap.tricks.size)} of ${FILM} tricks${x.lap.falls?', 1 fall':''}`}
    ]}
  ],end:{who:'Tuck',say:'That’s going in the edit. What’s your name?'}},
  {id:'bib',name:'Own This Mountain',place:'Steez Mountain',about:'Free gear, first contests, and a crew that needs you there.',steps:[
    {id:'noticed',name:'Get noticed',who:'Sal',say:'I see the whole hill from the shop window. Keep giving me something to look at.',lines:[['moss','Sal’s been watching you from the shop.','shop'],['juno','Sal never watches anybody.'],['pip','Keep landing stuff. And check your phone, bro.','crew']],goals:[
      {id:'shop',title:'Get your first sponsor',how:'Keep landing tricks, on any hill. Sal texts you, gives you a job, and then calls. Answer.',page:'texts',go:'Your phone',has:o=>!!o.sponsor,far:o=>o.job==='paid'?'Sal is about to call':o.job?`${o.job.grabs.length} of 3 different grabs`:`${Math.min(30,o.lands)} of 30 landings`},
      {id:'mark',title:'Beat a mark',how:'Every local has one up: longest press, longest slide, biggest air. Pick one and ride.',page:'dares',go:'Pick one',has:o=>o.marks>0},
      {id:'meet',title:'Meet somebody at the base',how:'Ride out at the bottom, press Hang out, walk up to somebody and talk.',has:o=>o.met>0}
    ]},
    {id:'bib',wait:{days:1,hour:10},name:'Bib on',who:'Juno',say:'I put your name down. Don’t make it weird.',lines:[['juno','There’s a contest on our hill.','bib'],['juno','I put your name down. Don’t make it weird.'],['pip','You’re not riding, Juno?'],['juno','No.']],goals:[
      {id:'first',title:'Ride your first contest',how:'Two runs on Steez Mountain, and the better one counts. Start on Easy.',event:'steezslope',has:o=>!!o.contests.steezslope},
      {id:'podium',title:'Get on the podium',how:'Finish in the top three of any contest.',event:'steezslope',has:o=>Object.values(o.contests).some(n=>n<=3)},
      {id:'pipebib',title:'Take your bib to the pipe',how:'Ride the superpipe contest. Any place will do.',event:'steezpipe',has:o=>!!o.contests.steezpipe}
    ]}
  ],end:{who:'Sal',say:'That bib goes on the wall, right by the till.'}},
  /* The tour is the middle of the story and the longest part. A stop is one step: somewhere new, a crew that lives there, and a contest to settle it.
     `stop(id, place, contests, who, say, lines)`. More stops and more to do at each are what makes it long: see docs/story.md. */
  {id:'tour',name:'The World Tour',place:'Vermont, Utah, Colorado and Finland',about:'One van, one film, and a crew to battle on every mountain.',steps:[
    stop('vermont','Killington, Vermont',['superstar'],'Moss','Everybody in. I’m not stopping till Vermont.',[
      ['moss','The van starts if you ask nicely. Everybody in.','van'],['tuck','So here’s the idea. One film. Every mountain, everybody in it.','inside'],['pip','A real one? With an ending?'],['tuck','With an ender so big nobody asks what the plot was.'],['rook','And who gets the ender?','rookwin'],['tuck','We’ll see who’s earned it.'],['','Rook looks out of the window. So do you.']]),
    stop('utah','Park City, Utah',['payday'],'Pip','They’ve got matching jackets. We’ve got Moss’s van.',[
      ['pip','That crew over there has matching jackets.','jackets'],['juno','That crew has a bus.'],['rook','You took my line this morning.','faceoff'],['you',['I didn’t see you.','There’s room for two.','It’s not your mountain.']],['rook','That’s what I mean. You never see anybody.'],['pip','Okay! Racing! Let’s go racing!','race']]),
    stop('copper','Copper, Colorado',['encore'],'Juno','People know the van now. Somebody asked me for a sticker. We don’t have stickers.',[
      ['juno','Somebody asked me for a sticker. We don’t have stickers.','van'],['sal','You do now. I printed five hundred. The shop’s name is on them, and so is the crew’s.','stickers'],['pip','We’re sponsored? All of us?'],['sal','All of you. That was the deal.'],['home','You sound tired. Good tired?','kitchen'],['you',['Good tired.','I’ve never laughed this much.','I should be training.']],['home','You went all that way. Make it something you’ll remember.','sofa']]),
    stop('breck','Breckenridge, Colorado',['imperial'],'Rook','You think I’m mad because you’re new. I’m not.',[
      ['','Two in the morning. Everybody is asleep in the van but you and Rook.','twoam'],['rook','You think I’m mad because you’re new.','talk'],['you',['Aren’t you?','I never wanted your crew.','I like how you ride.']],['rook','I had a plan once. Go pro. Then I got comfortable being the best one here.'],['rook','Then you showed up and threw away third.'],['','Neither of you says anything for a while.'],['rook','Race you down in the morning.','push']]),
    stop('finland','Ruka, Finland',['rukaslope','rukafis'],'Tuck','Night, floodlights, northern lights. This is the shot.',[
      ['tuck','Floodlights. Northern lights. Nobody touch anything, this is the shot.','aurora'],['pip','I can’t feel my face! I love it here!'],['rook','That thing you do off the lip. Show me.','swap'],['you',['Only if you show me yours.','You already do it better.']],['juno','Are they being nice to each other?','aurora'],['moss','Don’t look at them. You’ll scare it away.']]),
    stop('invite','Buttermilk, Colorado',['bttrslopestyle','bttrpipe'],'Hollis','You threw away third. I wrote that down.',[
      ['','The gray coat. The notebook. This time it walks up to you.','offer'],['hollis','You threw away third. I wrote that down.'],['hollis','I coach one rider at a time. I think you could be the best in the world.'],['pip','That’s us! We’re the best in the world!','crew'],['hollis','I said one.'],['','Behind you, nobody says anything. It’s the first time Pip has ever been quiet.','quiet']])
  ],end:{who:'Hollis',say:'Think about it. But not for long.'}},
  {id:'offer',name:'The Offer',place:'Everywhere at once',about:'A coach, a plan, and a season with your name on it. The film isn’t finished.',steps:[
    {id:'coach',name:'The plan',who:'Hollis',say:'Same time tomorrow. And the day after.',lines:[
      ['','You say yes to Hollis. You say yes to the crew. You tell both of them it’s fine.','split'],['hollis','Same time tomorrow. And the day after.','gym'],['hollis','You do the trick until it’s boring. Then you do it some more.'],['home','A coach! Is that the dream?','kitchen'],['you',['I think so.','It’s the thing next to it.','Ask me later.']],['home','Okay. I’ll ask you later.']],goals:[
      {id:'twenty',title:'Land 20 different tricks',how:'Everything you have landed in the story counts, once each. Hollis is counting.',run:'laps',at:any,met:x=>known(x.c)>=20,far:x=>`${Math.min(20,known(x.c))} of 20`},
      contest('big','bttrair','Ride the biggest jump there is','Big air at Buttermilk. Any place will do.'),
      podium('bigtop','bttrair','Get on the podium at Buttermilk')]},
    {id:'face',name:'Your face up there',who:'Pip',say:'Dude! You’re on a bus! Like, on the side of one!',lines:[
      ['pip','Dude! You’re on a bus! Like, on the side of one!','screen'],['','You look at yourself for a while. It’s a good picture. You’re the only one in it.'],['tuck','We’re filming Thursday. You’re in, right?','camera'],['you',['I’m in.','I’ll try.','What’s Thursday?']]],goals:[
      contest('dream','dreamair','Ride the big air in Breckenridge','One jump, and everybody is watching you. Any place will do.'),
      podium('dreamtop','dreamair','Get on that podium')]},
    {id:'thursday',wait:{days:2,hour:16},name:'Thursday',who:'Juno',say:'We waited till the light went.',lines:[
      ['','Thursday.','shootA'],['juno','We waited till the light went.'],['moss','It’s fine. We got other stuff.'],['','It isn’t fine. Moss is a bad liar.'],['rook','You said you’d be here.','faceoff'],['you',['I’ll make it up to you.','It was one day.','I know.']]],goals:[
      {id:'makeup',title:'Film with them on the Jib Line',how:'4 different tricks in one go. Tuck has the camera on.',run:'jibline',at:rail,met:x=>x.run==='jibline'&&x.lap.tricks.size>=4,far:x=>x.run==='jibline'?`${Math.min(4,x.lap.tricks.size)} of 4`:''}]}
  ],end:{who:'Hollis',say:'The world final. You’re in.'}},
  /* Three weeks, and each one is a choice: train or film. What you pick is kept in c.picks and decides the goal, and later what the week cost you. */
  {id:'rock',name:'Two Dreams',place:'The van, or the plane',about:'Train alone for the biggest day of your life, or be there when the film gets made. There aren’t enough days for both.',steps:[
    week('week1','Week one','Tuck',[['hollis','The world final. You’re in.','offer'],['tuck','The ender. We shoot it that same week. It’s the only week with snow.','weeks'],['','You look at the calendar for a long time.'],['hollis','I need you all of this week.','plane'],['pip','We’re at the Jib Line! Come on! It’ll be so good!','crew']],
      podium('w1train','bttrbest','Win back the trick with Hollis','Best trick at Buttermilk. Top three.'),
      {id:'w1film',title:'Film the Jib Line with the crew',how:'5 different tricks in one go.',run:'jibline',at:rail,met:x=>x.run==='jibline'&&x.lap.tricks.size>=5,far:x=>x.run==='jibline'?`${Math.min(5,x.lap.tricks.size)} of 5`:''}),
    week('week2','Week two','Juno',[['hollis','You’re landing it nine times out of ten. I want the tenth.','gym'],['juno','I’m riding the pipe tonight. On camera.','pipe'],['juno','I froze in a start gate two years ago. I’d like somebody there who knows what that is.'],['','You didn’t know. Nobody had told you, because you hadn’t asked.']],
      podium('w2train','freewayair','Find the tenth one with Hollis','Big air at Freeway. Top three.'),
      {id:'w2film',title:'Ride the pipe with Juno',how:'3 different tricks out of the superpipe in one run.',run:'superpipe',at:f=>f.kind==='pipe',met:x=>x.run==='superpipe'&&x.lap.tricks.size>=3,far:x=>x.run==='superpipe'?`${Math.min(3,x.lap.tricks.size)} of 3`:''}),
    week('week3','Week three','Moss',[['hollis','Last session before the final. Don’t be late.','gym'],['tuck','Biggest shoot of the year is tonight. Everybody’s coming.','camera'],['moss','Would be good if you came.'],['','Moss says it like it’s nothing.','quiet']],
      podium('w3train','rukabest','The last session','Best trick in Ruka, at night. Top three.'),
      {id:'w3film',title:'The biggest shoot of the year',how:`Steez Mountain from the top in one go: 6 different tricks, and no more than one fall.`,run:'laps',at:any,met:x=>x.down&&x.run==='laps'&&x.lap.top&&x.lap.falls<2&&x.lap.tricks.size>=6,far:x=>x.run!=='laps'||!x.lap.top?'Start at the top':x.lap.falls>1?'Two falls. Start again from the top':`${Math.min(6,x.lap.tricks.size)} of 6 tricks`}),
    {id:'tape',name:'The tape',who:'Rook',say:'Sit down. You should see this.',lines:[
      ['','You find out from a photo. It was Moss’s last night. Everybody is in it, even Tuck.','photo',{when:missed}],['','You walk through your new place. A whole wall of skis. A fridge full of food. You’re not hungry.','loft',{when:missed}],
      ['','You were there. It was Moss’s last night, and Moss only told you when it was over.','crew',{when:c=>!missed(c)}],['hollis','You weren’t. I waited an hour. I can’t coach half a rider.','gym',{when:c=>!missed(c)}],
      ['rook','Sit down. You should see this.','talk'],['','Tuck’s footage, all of it. That first Wednesday. You drop in with your headphones up.','footage'],['','Something flashes past your shoulder. It’s Rook. You cut Rook off, and you never knew.','cutoff'],['you',['You never said.','I’m sorry.','That was me?']],['rook','You had headphones on.'],
      ['','The hat is on there too. Two twenties, folded very small. You watch who puts them in.','twenties'],['rook','Shut up.','talk'],['','You keep watching. In every good shot of one of you, the other one is just behind.','footage'],['rook','I’d stopped trying, you know. Then I had to keep up with you.'],['you',['I was keeping up with you.','Why didn’t you say?','Show me the 540.']],['rook','Come on. Before the light goes.','push']],goals:[
      {id:'rook540',title:'Land a 540 with Rook',how:'One and a half turns or more, off any jump. Rook goes first.',run:'laps',at:f=>jump(f)&&f.s>250,met:x=>x.f?.kind==='air'&&x.f.spun>=540}]},
    {id:'back',name:'The shovel',who:'Dot',say:'Rakes are where you left them.',lines:[
      ['','You go back with nothing to say and a shovel in your hand.','shovel'],['dot','Rakes are where you left them.','dot'],['','You dig until it’s dark. Around seven somebody puts a burger on the fence post. Nobody says who.','plate']],goals:[
      {id:'clean',title:'One clean lap for Dot',how:'Steez Mountain from the top: no falls, and 4 different tricks.',run:'laps',at:any,met:x=>x.down&&x.run==='laps'&&x.lap.top&&!x.lap.falls&&x.lap.tricks.size>=4,far:x=>x.lap.falls?'You fell. Start again from the top':x.lap.top?`${Math.min(4,x.lap.tricks.size)} of 4 tricks`:'Start at the top'}]}
  ],end:{who:'Pip',say:'You’re still crew. You were always crew.'}},
  {id:'ender',name:'The Ender',place:'Steez Mountain',about:'What did you want to do this for?',steps:[
    {id:'final',name:'The world final',who:'Rook',say:'Who do you even know here?',cut:true,lines:[
      ['','The world final. This year they gave it to a small mountain nobody had heard of.','view'],['home','When were you happiest this year? You don’t have to tell me.','kitchen'],['','You think about it for longer than you expected.','sofa'],
      ['','Two runs down. You’re third. Third is safe.','board'],['','At the fence there’s a van. They drove all night.','drove'],['hollis','I wrote one line about you, that first day.','coat'],['','Hollis holds the notebook open. Had third. Threw it anyway.'],['pip','I kept these for you.','cans'],['','Your headphones. You hang them on the post. This time you want to hear everybody.','finalgate'],['rook','Who do you even know here?'],['starter','Last rider. Whenever you’re ready.','hands']
    ],goals:[{id:'finaldrop',title:'Drop in',how:'All the way down to the last big jump, and off it.',run:'laps',live:true,quiet:true,at:f=>f.name===BIG.name,met:x=>!x.done&&(x.s>BIG.lip&&x.s<BIG.to&&x.air||x.s>=BIG.to)}]},
    {id:'lastshot',name:'The ender',who:'Tuck',say:'One shot left. Both of you, in one frame.',cut:true,lines:[
      ['','You leave the ground.','black'],['card','Four days later','lastpeak'],['moss','I took the week off. Told them it was important.','van'],['tuck','One shot left. Both of you, in one frame.','camera'],['rook','You go first.','swap'],['you',['Together.','You go first.']],['rook','Together, then.','push']
    ],again:[['tuck','Again! It’s fine! We’ve got light!','camera']],goals:[{id:'ender',title:'Shoot the ender',how:'From the top in one go: 7 different tricks, and no more than one fall.',run:'laps',quiet:true,at:any,met:x=>x.down&&x.run==='laps'&&x.lap.top&&x.lap.falls<2&&x.lap.tricks.size>=7,
      far:x=>!x.lap.top?'Start at the top':x.lap.falls>1?'Two falls. Start again from the top':`${Math.min(7,x.lap.tricks.size)} of 7 tricks`}]}
  ],outro:{button:'Make your crew',lines:[
    ['','The two of you, in one frame.','ender'],['','The lodge. Everybody you ever rode with is in here.','premiere'],['','Every mountain is in it. Vermont, Utah, Colorado, Finland. The van. Pip’s face.','footage'],['','Then the names. Yours is in the middle. It’s the same size as the others.','premiere'],['home','Did you eat today?','kitchen'],['you',['Yeah. We all did.']],
    ['card','Next winter','lastpeak'],['','Behind the lodge. A kid you’ve never seen is sitting on a crate, counting coins.','kid'],['','A plate comes down. A burger. This time the boots are yours.','plate'],['','You put down a hat.','yours'],['you','You got somewhere to be tomorrow?'],['card','Make your crew','yourcrew']]},
  end:{who:'Home',say:'Did you eat today?'}}
];
export const goalsOf=ch=>ch.steps.flatMap(s=>s.goals);
export const goalsIn=(step,c)=>step.goals.filter(g=>!g.if||g.if(c)); // without the ones on the road you didn't take
/* The one thing to do now: a goal on this hill if there is one, otherwise the first one left. And how far down the chapter you are. */
export function nextGoal(c,run='',now=null){const at=stepOf(c);if(!at)return null;at.wait=waiting(c,at.step,now);const all=at.chapter.steps.flatMap(s=>goalsIn(s,c)), goal=at.left.find(g=>g.run===run)||at.left[0];return {...at,goal,n:all.filter(g=>c.done[g.id]).length+1,of:all.length};}
// The next jump or rail on the way down that is good for a goal, or null.
export const aimOf=(g,features,s)=>g?.at?features.filter(f=>!f.gap&&f.s-s>4&&g.at(f)).sort((a,b)=>a.s-b.s)[0]||null:null;
// Where you are: the first step with something left in it, or null once everything there is so far is done.
export function stepOf(c){for(const chapter of CHAPTERS)if(!(chapter.opener&&c.past))for(const step of chapter.steps||[]){const left=goalsIn(step,c).filter(g=>!c.done[g.id]);if(left.length)return {chapter,step,left};}return null;}

/* Some things happen on a day of their own: a step with `wait` begins that many days on, at that hour. Until then you ride, help out or rest.
   Gives the time it begins on the game clock (clock.js), or 0 when it isn't waiting. Without a clock nothing ever waits. */
export function waiting(c,step,now=null){
  if(!step?.wait||now===null||c.told[step.id]||step.goals.some(g=>c.done[g.id]))return 0;
  const due=c.due[step.id]??=(Math.floor(now/1440)+step.wait.days)*1440+step.wait.hour*60;return now<due?due:0;
}

export const OPENER=CHAPTERS.find(x=>x.opener), opening=c=>!c.past&&!c.told.fall; // act one is still going on, up to its last scene
export const fallen=c=>!c.past&&!!c.done.throw&&!c.told.fall; // the trick is landed, and what comes after it isn't told yet
// A chapter that is all done and has a last scene nobody has seen yet.
export const outroOf=c=>CHAPTERS.find(x=>x.outro&&!c.told[x.id+'-end']&&x.steps.every(s=>goalsIn(s,c).every(g=>c.done[g.id])))||null;
// Act one from the start again. What you learned, and the acts after it, stay as they are.
export function replay(c){for(const s of OPENER.steps){delete c.told[s.id];for(const g of s.goals)delete c.done[g.id];}delete c.told.fall;c.tries=0;c.past=0;}

/* Watches one rider. `tick(p,run)` looks at the ride once a picture and says what happened: [{xp}, {goal}, {step}, {over}, {again: step}]. */
export function makeStory(c){
  let hour=null, out={contests:{},lands:0,marks:0,met:0}, stats=null, feat=null, was=false, lap={top:false,falls:0,tricks:new Set()}, x={f:null,c,run:'',lap,down:false};
  const met=(g,x)=>g.has?g.has(out):g.met(x);
  function tick(p,run,now=null){
    hour=now;
    // A new set of numbers means a new lap: from the top, or dropped in somewhere below it.
    if(p.stats!==stats||run!==x.run){stats=p.stats;feat=p.feat;was=p.done;lap={top:p.s<40&&!p.done,falls:0,tricks:new Set()};}
    const f=p.feat&&p.feat!==feat?p.feat:null, down=p.done&&!was;feat=p.feat;was=p.done;lap.falls=stats.falls;
    const at=stepOf(c);if(waiting(c,at?.step,now))at.left=[];x={f,c,run,lap,down,s:run==='laps'?p.s:0,v:p.v||0,air:p.surface==='air',done:!!p.done};if(!f&&!down&&!at?.left.some(g=>g.live&&g.met(x)))return [];
    const news=[];
    if(f){if(f.name)lap.tricks.add(nameOf(f));news.push({xp:earn(c,f)});}
    settle(news);if(down&&at?.step.again&&stepOf(c)?.step===at.step){if(at.step.id==='last')c.tries++;news.push({again:at.step});}return news;
  }
  // Finishing a step can finish something in the next one too, such as tricks you already have. What you just landed counts only once.
  function settle(news){
    for(let at=stepOf(c),same=x;at&&!waiting(c,at.step,hour);){
      const now=at.left.filter(g=>met(g,same));if(!now.length)break;
      for(const g of now){c.done[g.id]=Date.now();news.push({goal:g});}
      const next=stepOf(c);if(next?.step===at.step)break;
      if(!next||next.chapter!==at.chapter){if(!at.chapter.opener)c.over++;news.push({over:at.chapter});break;}
      news.push({step:next.step});at=next;same={...x,f:null,down:false,s:0};
    }
    return news;
  }
  // What happened off the snow, looked at now and then: a sponsor, a contest, somebody you met.
  function look(o,now=null){hour=now;out=o;x={...x,f:null,down:false};return stepOf(c)?.left.some(g=>g.has?.(out))?settle([]):[];}
  return {tick,look,get x(){return x;},far:g=>g.far?.(g.has?out:x)||''};
}
