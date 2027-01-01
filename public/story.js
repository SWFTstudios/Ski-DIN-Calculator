/* The story: you start as a local and land your way up. The chapters, their goals and how skills grow. No DOM and no graphics in here.
   A career is one plain object per sport, kept with the rider: {skills, xp, earned, done, log, told, over, past, picks}. storyui.js shows it, and the plan is in docs/story.md. */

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

export const blank=()=>({skills:Object.fromEntries(keys.map(k=>[k,LOW])),xp:0,earned:0,done:{},log:{},told:{},over:0,past:0,picks:{},due:{}});
// Whatever was saved, made safe to use.
export function career(o){
  const c=blank(), obj=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
  for(const k of keys)if(Number.isFinite(obj(o?.skills)[k]))c.skills[k]=clamp(o.skills[k],LOW,TOP);
  for(const k of ['xp','earned'])if(o?.[k]>0&&o[k]<1e7)c[k]=Math.floor(o[k]);
  for(const [id,v] of Object.entries(obj(o?.done)))if(v)c.done[id]=v;
  for(const [id,v] of Object.entries(obj(o?.told)))if(v)c.told[id]=1;
  for(const [n,v] of Object.entries(obj(o?.log)).slice(0,MOST))if(v>0)c.log[n]=v;
  c.due={};for(const [id,v] of Object.entries(obj(o?.due)))if(Number.isFinite(v))c.due[id]=v;
  c.over=+o?.over||0;for(const [id,v] of Object.entries(obj(o?.picks)))if(v===0||v===1)c.picks[id]=v;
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
   A step with `jam` is ridden as a contest (JAM in contest.js), and `between` is the scene before its last run. `bout` is that contest: {run, over}, and `fell` is a crash going on.
   `invite` is what somebody at the bottom asks once the rest of the step is done.
   A step with `cut` starts with its scene right away, even in the middle of a jump, and then you are back at the top. `again` is the scene when a run
   ends without the goal. A step opens with `lines`, a short scene. Every line is one whole sentence with who says it, because lines get voices and translations. */
export const HOME={laps:'Steez Mountain',jibline:'The Jib Line',superpipe:'The superpipe'};
const butter=f=>/butter/i.test(f.name);
const jump=f=>f.kind==='jump', rail=f=>f.kind==='rail', any=f=>jump(f)||rail(f);
export const FILM=5;
/* Where act one happens on Steez Mountain: the lip of the last big jump, and the snow before it. */
export const BIG={name:'Large table',from:760,lip:826,to:905};
// Whatever you do there ends it: any trick you land, a real crash, or riding round the jump.
const last=x=>x.fell&&x.s>BIG.from||x.s>BIG.lip&&(x.f?.kind==='air'||x.s>=BIG.to&&!x.air);
const GATE=['starter','Last rider. Whenever you’re ready.'];
/* A line is [who, what, panel, more]. No who is the story itself, 'card' is big words, and a list instead of words is something you say: pick one.
   The panel is a drawing in ink.js and stays until another line changes it. more: {when(c)} for a line only some hear, {save} keeps what you picked. */
const contest=(id,event,title,how)=>({id,title,how,event,has:o=>!!o.contests[event]}), podium=(id,event,title,how='Top three, on any level.')=>({id,title,how,event,has:o=>o.contests[event]<=3});
// One week of the choice. The last thing said is yours, and it is kept: 0 trains, 1 films.
const week=(id,name,who,lines,train,film)=>({id,name,who,say:'Which one is it?',ask:true,lines:[...lines,['you',['Train with Hollis','Film with the crew'],'split',{save:id}]],goals:[{...train,if:c=>c.picks[id]===0},{...film,if:c=>c.picks[id]!==0}]});
const missed=c=>['week1','week2','week3'].filter(w=>c.picks[w]===0).length>=2||c.picks.week3===0; // the night that mattered
// Next winter is derived from the three weeks and this career's locked memories.
// Phone history belongs to the active save. Lock it per sport at tour departure.
export function departure(c,phone){
  if(!phone||c.picks.departed)return false;
  const step=stepOf(c,true);
  if(step&&['shot','local','bib'].includes(step.chapter.id))return false;
  const p=c.picks;
  for(const id of ['walls','camera','jib'])p[id]=+(phone.rides?.[id]===1);
  p.departed=1;
  return true;
}
const weeks=[
  "Hollis shows you a clean run. You play it twice to hear the van outside.",
  "You make the shoot. Moss has already handed the keys to Pip.",
  "Juno taps the rail twice. You hear it again at the gate in Ruka.",
  "Your face is missing from the poster. You took the picture.",
  "Hollis freezes the Jib Line clip. The trick he wanted was in it.",
  "Juno sends her solo take. You watch it with Moss in the van.",
  "Moss leaves a seat empty. Tuck keeps the shot running.",
  "Tuck finally puts the camera down. You take the crew photo."
];
export function winter(c){
  const p=c.picks,film=[p.week1,p.week2,p.week3].map(v=>+(v===1)),index=film[0]*4+film[1]*2+film[2];
  const partner=!!(p.walls||film[1]),reel=!!(p.camera||film[0]),tour=!!(p.board&&reel);
  const path=film.reduce((a,b)=>a+b,0)>=2?(tour?2:3):(partner?1:0);
  const [title,quote,what,panel,run,task]=[
    ['First Bib','Pick a stop.','You circle Ruka on the calendar. While you fly out, Juno starts a night session back home.','plane','laps','Land three different tricks in a clean lap from the top for Hollis.'],
    ['Two Gates','Count me in.','Juno taps twice. You trade your solo start for a run on her count.','pipe','superpipe','Land three pipe hits in one run on Juno’s count.'],
    ['Spin Cycle','Dryer six is free.','The film rolls above a row of dryers in Copper. Sal books two more towns. Pip runs opening day back home.','van','jibline','Slide three rails or boxes in one lap for the touring cut.'],
    ['House Lights','Leave one light on.','The lodge gives you a key. A kid asks if a fall counts as a film. You hand over the camera. The van stays put.','premiere','laps','Show the rookie a grab and a spin in one lap.']
  ][path];
  return {path,title,quote,what,panel,run,task,partner,reel,tour,scene:weeks[index]};
}
export function nextWinterLines(c,lines){
  const w=winter(c),p=c.picks,at=lines.findIndex(l=>l[1]==='Next winter');
  if(at<0)return lines;
  const guest=p.board?(w.tour?(w.path===2?'The night manager saved us a wall in Copper.':'The night manager wants the film. I’ll take it to Copper while you ride.'):'The night manager put our poster right above dryer six.'):'Pip opens the show with a picture of the van.';
  return [...lines.slice(0,at),['sal',guest,'premiere'],lines[at],['card',w.title,w.panel],
    [['hollis','juno','sal','pip'][w.path],w.quote,w.panel],['',w.what,w.panel],...lines.slice(at+1)];
}
// The first lap after the credits is optional and never blocks the original ending.
export function winterLap(c,x){
  if(!c.told['ender-end']||c.picks.firstDay||!x.down||!x.lap.top)return false;
  const w=winter(c),l=x.lap;if(x.run!==w.run)return false;
  if(![!l.falls&&l.tricks.size>=3,l.pipe>=3,l.rails>=3,l.grab&&l.spin][w.path])return false;
  c.picks.firstDay=1;return true;
}
const stop=(id,place,events,who,say,lines)=>({id,name:place,who,say,lines,goals:events.flatMap((e,i)=>[
  {id:'tour-'+e,title:events.length>1?['Ride the first contest','Ride the second one'][i]:'Battle the local crew',how:`One contest, against the riders who live here. Any place will do.`,event:e,has:o=>!!o.contests[e]},
  {id:'top-'+e,title:events.length>1?['Podium in the first','Podium in the second'][i]:'Get on the podium here',how:'Top three, on any level. That’s a part for the film.',event:e,has:o=>o.contests[e]<=3}])});
export const CHAPTERS=[
  {id:'shot',opener:true,name:'One Shot',place:'Steez Mountain',about:'The first competition you ever enter, and what it costs you.',steps:[
    /* First you just ride. Then somebody at the bottom asks, and saying yes is where the story begins. Free Ride asks the same (storyui.js). */
    {id:'roam',name:'Free roam',who:'Home',say:'Have fun out there.',invite:[
      ['pip','Hey! Hey, you!','third'],['pip','Are you entering the competition?','poster'],['you',['Yes. I’m in.','Not yet.'],null,{save:'enter'}],
      ['pip','No stress. Ride around. I’ll ask you again.','third',{when:c=>c.picks.enter===1}],['pip','YES! Okay! It starts right now. Go, go, go!','third',{when:c=>c.picks.enter===0}]
    ],goals:[
      {id:'warm',title:'Land 3 different tricks',how:'Go anywhere, try everything. Jumps, rails, butters: once each.',run:'laps',at:any,met:x=>known(x.c)>=3,far:x=>`${Math.min(3,known(x.c))} of 3`},
      {id:'foot',title:'Ride to the bottom',how:'All the way down. Falling is fine.',run:'laps',met:x=>x.down},
      {id:'enter',title:'See what they want at the bottom',how:'Somebody down there is waving at you.',run:'laps',live:true,quiet:true,met:x=>x.c.picks.enter===0&&!!x.c.done.warm&&!!x.c.done.foot}
    ]},
    {id:'comp',jam:true,name:'The Open Jam',who:'Rook',say:'Who do you even know here?',cut:true,lines:[
      ['card','The Open Jam','poster'],['','Your first competition. Two runs, one rider at a time, and the better one counts.','view'],['','A rider at the start looks you up and down.','rook'],['rook','Who do you even know here?'],['','You have no answer. You put your headphones on.','headsup'],['','They read your name out. They read it wrong.','hands']
    ],between:[
      ['pip','That was your first one? Ever? Dude! You get one more!','third'],['','At the fence, somebody in a gray coat opens a notebook.','coat'],['pip','That’s Hollis. Hollis never writes anything down.'],['','One run left, and one big jump at the end of it.','view'],['','Two gloves on a start gate. They’re shaking.','hands'],GATE
    ],goals:[
      {id:'run1',title:'Put down your first run',how:'Ride it like any other lap. The better of two runs counts.',run:'laps',live:true,quiet:true,at:any,met:x=>x.bout?.run>1||x.bout?.run===1&&x.bout.over},
      {id:'throw',title:'Throw it down off the last jump',how:'Your last run. Anything you’ve got.',run:'laps',live:true,quiet:true,at:f=>f.name===BIG.name,met:x=>x.bout?.run>1&&last(x)}
    ]}
  ],fall:[
    ['','The whole fence goes up. You’ve won. You know you’ve won. You start to lift your arms.','won',{when:c=>c.picks.fell!==1}],['','Your edge catches.','tumble',{when:c=>c.picks.fell!==1}],['','For a second you think you have it.','tumble',{when:c=>c.picks.fell===1}],['','You go down at full speed, over and over, and stop against the fence.'],['','Something under you goes crack.','crack'],['','Silence. The headphones lie in the snow, still playing.','cans'],['','Then one ski, slapped on the snow. Then another. Then the whole fence, for somebody whose name they don’t know.','slap'],['','Hollis writes one line, closes the notebook and walks to a car.','leaves'],['card','Fourth','fourth'],
    ['','Behind the lodge, that night. Party noise through the wall. You’re on an upturned crate.','crates'],['','You hold the phone up to the light. Half the screen is gone. On the other half, one message, cut off by the crack.','didyou'],['','You press it. You press it again. The screen goes out.','dead'],['','Boots on snow. A plate comes down next to you. A burger.','plate'],
    ['pip','You could have coasted in.','two'],['','You eat.'],['pip','Like, waved at people. And you went for it.'],['','You eat.'],['pip','That’s the dumbest thing I ever saw.'],['pip','I can’t stop thinking about it.'],['','Pip puts a hat on the crate between you. It’s full of money. Ones, fives, two twenties folded very small.','hat'],['pip','Phone sounded expensive. People chipped in.'],
    ['you',['I can’t take that.','Why?','They don’t know me.']],['pip','They saw you get up.','gotup'],['','Ninety dollars.','hat'],['pip','You got somewhere to be tomorrow?','two'],['','Your bunk runs out in the morning. The bus is at seven. You don’t say any of it. Pip hears it anyway.'],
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
      ['juno','Somebody asked me for a sticker. We don’t have stickers.','van'],['sal','You do now. I printed five hundred. The shop’s name is on them, and so is the crew’s.','stickers'],['pip','We’re sponsored? All of us?'],['sal','All of you. That was the deal.'],['moss','My gloves are in the dryer. Where do you want the last sticker?','stickers'],['you',['On the van.','Ask to put it on the laundromat board.'],'stickers',{save:'board'}],['home','You sound tired. Good tired?','kitchen'],['you',['Good tired.','I’ve never laughed this much.','I should be training.']],['home','You went all that way. Make it something you’ll remember.','sofa']]),
    stop('breck','Breckenridge, Colorado',['imperial'],'Rook','You think I’m mad because you’re new. I’m not.',[
      ['','Two in the morning. Everybody is asleep in the van but you and Rook.','twoam'],['rook','You think I’m mad because you’re new.','talk'],['you',['Aren’t you?','I never wanted your crew.','I like how you ride.']],['rook','I had a plan once. Go pro. Then I got comfortable being the best one here.'],['rook','Then you showed up, and everybody talked about who came fourth.'],['','Neither of you says anything for a while.'],['rook','Race you down in the morning.','push']]),
    stop('finland','Ruka, Finland',['rukaslope','rukafis'],'Tuck','Night, floodlights, northern lights. This is the shot.',[
      ['tuck','Floodlights. Northern lights. Nobody touch anything, this is the shot.','aurora'],['pip','I can’t feel my face! I love it here!'],['rook','That thing you do off the lip. Show me.','swap'],['you',['You already do it better.','Only if you show me yours.'],'swap',{save:'swap'}],['juno','Are they being nice to each other?','aurora'],['moss','Don’t look at them. You’ll scare it away.']]),
    stop('invite','Buttermilk, Colorado',['bttrslopestyle','bttrpipe'],'Hollis','You went down, and you got up. I wrote that down.',[
      ['','The gray coat. The notebook. This time it walks up to you.','offer'],['hollis','You went down, and you got up. I wrote that down.'],['hollis','I coach one rider at a time. I think you could be the best in the world.'],['pip','That’s us! We’re the best in the world!','crew'],['hollis','I said one.'],['','Behind you, nobody says anything. It’s the first time Pip has ever been quiet.','quiet']])
  ],end:{who:'Hollis',say:'Think about it. But not for long.'}},
  {id:'offer',name:'The Offer',place:'Everywhere at once',about:'A coach, a plan, and a season with your name on it. The film isn’t finished.',steps:[
    {id:'coach',name:'The plan',who:'Hollis',say:'Same time tomorrow. And the day after.',lines:[
      ['','You say yes to Hollis. You say yes to the crew. You tell both of them it’s fine.','split'],['hollis','Same time tomorrow. And the day after.','gym'],['hollis','You do the trick until it’s boring. Then you do it some more.'],['home','A coach! Is that the dream?','kitchen'],['you',['I think so.','It’s the thing next to it.','Ask me later.']],['home','Okay. I’ll ask you later.']],goals:[
      {id:'twenty',title:'Land 20 different tricks',how:'Everything you have landed in the story counts, once each. Hollis is counting.',run:'laps',at:any,met:x=>known(x.c)>=20,far:x=>`${Math.min(20,known(x.c))} of 20`},
      contest('big','bttrair','Ride the biggest jump there is','Big air at Buttermilk. Any place will do.'),
      podium('bigtop','bttrair','Get on the podium at Buttermilk')]},
    {id:'face',name:'Your face up there',who:'Pip',say:'Dude! You’re on a bus! Like, on the side of one!',lines:[
      ['pip','Dude! You’re on a bus! Like, on the side of one!','screen'],['','You look at yourself for a while. It’s a good picture. You’re the only one in it.'],['tuck','We’re filming Thursday. You’re in, right?','camera'],['you',['I’ll try.','I’m in.'],'camera',{save:'promise'}]],goals:[
      contest('dream','dreamair','Ride the big air in Breckenridge','One jump, and everybody is watching you. Any place will do.'),
      podium('dreamtop','dreamair','Get on that podium')]},
    {id:'thursday',wait:{days:2,hour:16},name:'Thursday',who:'Juno',say:'We waited till the light went.',lines:[
      ['','Thursday.','shootA'],['juno','We waited till the light went.'],
      ['tuck','I’ve still got that run we shot before the tour. Listen to the lift.','camera',{when:c=>!!c.picks.camera}],
      ['tuck','I’ve got stills for a poster. I need one unbroken take for the reel.','camera',{when:c=>!c.picks.camera}],
      ['sal','Somebody called the shop from a laundromat. They want a short reel.','stickers',{when:c=>!!c.picks.board}],['moss','It’s fine. We got other stuff.'],['','It isn’t fine. Moss is a bad liar.'],['rook','You said you’d be here.','faceoff',{when:c=>!!c.picks.promise}],['rook','Next time give me a time I can put on a call sheet.','faceoff',{when:c=>!c.picks.promise}],['you',['I’ll make it up to you.','It was one day.','I know.']]],goals:[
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
      ['moss','I saved you the last fry. Same as the Jib Line.','van',{when:c=>!!c.picks.jib&&!missed(c)}],
      ['pip','Moss left your fries on the dashboard. They’re in the picture.','photo',{when:c=>!!c.picks.jib&&missed(c)}],
      ['','You find out from a photo. It was Moss’s last night. Everybody is in it, even Tuck.','photo',{when:missed}],['','You walk through your new place. A whole wall of skis. A fridge full of food. You’re not hungry.','loft',{when:missed}],
      ['','You were there. It was Moss’s last night, and Moss only told you when it was over.','crew',{when:c=>!missed(c)}],['hollis','You weren’t. I waited an hour. I can’t coach half a rider.','gym',{when:c=>!missed(c)}],
      ['rook','Sit down. You should see this.','talk'],['rook','Watch our takeoffs in Finland. I started copying yours.','swap',{when:c=>!!c.picks.swap}],['rook','I cut the two runs side by side. Watch the tracks.','footage',{when:c=>!c.picks.swap}],['','Tuck’s footage, all of it. Your very first day. You drop in with your headphones up.','footage'],['','Something flashes past your shoulder. It’s Rook. You cut Rook off, and you never knew.','cutoff'],['you',['You never said.','I’m sorry.','That was me?']],['rook','You had headphones on.'],
      ['','The hat is on there too. Two twenties, folded very small. You watch who puts them in.','twenties'],['rook','Shut up.','talk'],['','You keep watching. In every good shot of one of you, the other one is just behind.','footage'],['rook','I’d stopped trying, you know. Then I had to keep up with you.'],['you',['I was keeping up with you.','Why didn’t you say?','Show me the 540.']],['rook','Come on. Before the light goes.','push']],goals:[
      {id:'rook540',title:'Land a 540 with Rook',how:'One and a half turns or more, off any jump. Rook goes first.',run:'laps',at:f=>jump(f)&&f.s>250,met:x=>x.f?.kind==='air'&&x.f.spun>=540}]},
    {id:'back',name:'The shovel',who:'Dot',say:'Rakes are where you left them.',lines:[
      ['','You go back with nothing to say and a shovel in your hand.','shovel'],['dot','Rakes are where you left them.','dot'],['','You dig until it’s dark. Around seven somebody puts a burger on the fence post. Nobody says who.','plate']],goals:[
      {id:'clean',title:'One clean lap for Dot',how:'Steez Mountain from the top: no falls, and 4 different tricks.',run:'laps',at:any,met:x=>x.down&&x.run==='laps'&&x.lap.top&&!x.lap.falls&&x.lap.tricks.size>=4,far:x=>x.lap.falls?'You fell. Start again from the top':x.lap.top?`${Math.min(4,x.lap.tricks.size)} of 4 tricks`:'Start at the top'}]}
  ],end:{who:'Pip',say:'You’re still crew. You were always crew.'}},
  {id:'ender',name:'The Ender',place:'Steez Mountain',about:'What did you want to do this for?',steps:[
    {id:'final',name:'The world final',who:'Rook',say:'Who do you even know here?',cut:true,lines:[
      ['','The world final. This year they gave it to a small mountain nobody had heard of.','view'],['home','When were you happiest this year? You don’t have to tell me.','kitchen'],['','You think about it for longer than you expected.','sofa'],
      ['','Two runs down. You’re third. Third is safe.','board'],['','At the fence there’s a van. They drove all night.','drove'],['hollis','I wrote one line about you, that first day.','coat'],['','Hollis holds the notebook open. Went down. Got up.'],['juno','Two taps. Just like the pipe.','pipe',{when:c=>winter(c).partner}],['pip','I kept these for you.','cans'],['','Your headphones. You hang them on the post. This time you want to hear everybody.','finalgate'],['rook','Who do you even know here?'],['starter','Last rider. Whenever you’re ready.','hands']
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
let short=()=>false;export const onlyAct=f=>{short=f;}; // in the demo the story stops after act one (demo.js)
export function stepOf(c,all=false){for(const chapter of CHAPTERS)if(!(chapter.opener?c.past:!all&&short()))for(const step of chapter.steps||[]){const left=goalsIn(step,c).filter(g=>!c.done[g.id]);if(left.length)return {chapter,step,left};}return null;}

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
/* Saying yes at the bottom, wherever you were riding: the free roam is behind you, and the competition is next. */
export function join(c){for(const g of OPENER.steps[0].goals)c.done[g.id]=Date.now();c.picks.enter=0;}
// Act one again, from the competition. What you learned, and the acts after it, stay as they are.
export function replay(c){for(const s of OPENER.steps){delete c.told[s.id];for(const g of s.goals)delete c.done[g.id];}delete c.told.fall;delete c.told.between;delete c.picks.fell;c.past=0;join(c);}

/* Watches one rider. `tick(p,run)` looks at the ride once a picture and says what happened: [{xp}, {goal}, {step}, {over}, {again: step}]. */
export function makeStory(c){
  let hour=null, out={contests:{},lands:0,marks:0,met:0}, stats=null, feat=null, was=false, lap={top:false,falls:0,tricks:new Set()}, x={f:null,c,run:'',lap,down:false};
  const met=(g,x)=>g.has?g.has(out):g.met(x);
  function tick(p,run,now=null,bout=null){
    hour=now;
    // A new set of numbers means a new lap: from the top, or dropped in somewhere below it.
    if(p.stats!==stats||run!==x.run){stats=p.stats;feat=p.feat;was=p.done;lap={top:p.s<40&&!p.done,falls:0,tricks:new Set(),pipe:0,rails:0,grab:false,spin:false};}
    const f=p.feat&&p.feat!==feat?p.feat:null, down=p.done&&!was;feat=p.feat;was=p.done;lap.falls=stats.falls;
    const at=stepOf(c);if(waiting(c,at?.step,now))at.left=[];x={f,c,run,lap,down,s:run==='laps'?p.s:0,v:p.v||0,air:p.surface==='air',done:!!p.done,bout,fell:p.tumble>0};if(!f&&!down&&!at?.left.some(g=>g.live&&g.met(x)))return [];
    const news=[];
    if(f){if(f.pipe)lap.pipe++;if(f.kind==='rail')lap.rails++;if(f.grab)lap.grab=true;if(f.spun>=180)lap.spin=true;if(f.name)lap.tricks.add(nameOf(f));news.push({xp:earn(c,f)});}
    if(winterLap(c,x))news.push({winter:winter(c).title});
        settle(news);if(down&&at?.step.again&&stepOf(c)?.step===at.step)news.push({again:at.step});return news;
  }
  // Finishing a step can finish something in the next one too, such as tricks you already have. What you just landed counts only once.
  function settle(news){
    for(let at=stepOf(c),same=x;at&&!waiting(c,at.step,hour);){
      const now=at.left.filter(g=>met(g,same));if(!now.length)break;
      for(const g of now){if(g.id==='throw')c.picks.fell=+!!x.fell;c.done[g.id]=Date.now();news.push({goal:g});}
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
