/* The people at the base as people: names, characters, what they say, and who your friends are. No graphics and no network in here.
   Everything they say is written below. Nothing is typed, nothing is made up on the spot, and nothing leaves this device. */
const NAMES=['Maya','Jonas','Priya','Theo','Lumi','Mateo','Saga','Kofi','Hana','Felix','Noor','Oskar','Ines','Wren','Dario','Aiko','Benno','Zuri','Elio','Freya','Tariq','Nell','Sami','Lotte','Ravi','Juno','Emil','Paloma','Kai','Anya','Moses','Tilda','Yuki','Rafa','Greta','Idris','Clem','Suki','Arlo','Leila','Pascal','Runa','Omar','Bea','Tomas','Nia','Viggo','Esme','Jamal','Alma','Ziggy','Marit','Cruz','Hetty','Luca','Amara','Finn','Rosa','Dev','Ylva','Hugo','Mina','Axel','Thandi','Remy','Ida','Koa','Vera','Niko','Pia','Sol','Bruno'];
/* Five characters. `likes` are the kinds of answer that land best. Nobody is ever put off by an answer, some just click more than others. */
export const TEMPERS={mellow:{likes:['chill','warm'],hey:['Hey. Good to slow down for a bit.','Hey there. No rush today.']},hyped:{likes:['send','joke'],hey:['Yo! What a day!','Hey hey! You looked quick coming in!']},
  dry:{likes:['joke','chill'],hey:['Oh good, someone else who smells like campfire.','Hi. My boots hurt, so I live here now.']},kind:{likes:['warm','chill'],hey:['Hi! Come on over, there is room.','Hello! Get yourself warm.']},
  nerd:{likes:['geek','warm'],hey:['Hi! I was just reading the snow report.','Hey. I like how your {gear} {are} set up.']}};
const KINDS=Object.keys(TEMPERS);
const hash=t=>{let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export const dice=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
/* Who the i-th person of a base is. Always the same person, with the same clothes, whenever you come back. */
export function whoIs(base,i,staff){const id=`${base}#${staff?'s':''}${i}`, h=hash(id), first=hash(base)%NAMES.length;return {id,name:NAMES[(first+(staff?NAMES.length-1-i:i)*5)%NAMES.length],temper:KINDS[(h>>>5)%KINDS.length],seed:h,staff:!!staff};}

/* ---------- how well you know them ---------- */
export const LEVELS=[[0,'New face'],[2,'You have met'],[8,'Friend'],[16,'Crew']], KEY='steez-friends', MOST=200;
export const levelOf=p=>LEVELS.reduce((n,[at],i)=>p>=at?i:n,0);
export function makeFriends(store=globalThis.localStorage){
  let all={};try{const v=JSON.parse(store?.getItem(KEY));if(v&&typeof v==='object'&&!Array.isArray(v))all=v;}catch{}
  const save=()=>{const list=Object.entries(all);if(list.length>MOST){list.sort((a,b)=>b[1].p-a[1].p||b[1].t-a[1].t);all=Object.fromEntries(list.slice(0,MOST));}try{store?.setItem(KEY,JSON.stringify(all));}catch{}};
  return {get:id=>all[id]||null, level:id=>levelOf(all[id]?.p||0),
    add(who,n,more){const f=all[who.id]||={p:0,m:0,k:[]};f.n=who.name;f.p+=n;f.t=Date.now();Object.assign(f,more);save();return f;},
    // Friends first, best ones on top.
    list(base){return Object.entries(all).filter(([id,f])=>f.p>=LEVELS[2][0]&&(!base||id.startsWith(base+'#'))).map(([id,f])=>({id,...f})).sort((a,b)=>b.p-a.p);},
    forget(){all={};save();}};
}

/* ---------- what there is to talk about ----------
   Each topic has a line, and answers as [what you say, the kind of answer, what they say back]. `when` keeps a topic for the right moment,
   `back` is how they bring up your answer another day. In lines, {trail}, {points}, {trick}, {gear} and {name} are filled in. */
export const TOPICS=[
  {id:'park',say:'Park or powder? You only get one.',a:[['Park, every time','send','Ha! See you at the rails, then.'],['Powder, no question','chill','Deep and quiet. Yes.'],['Whichever has the shorter line','joke','Finally, an honest answer.']],back:['Still a park rider?','Any powder since we talked?','Found any short lines lately?']},
  {id:'first',say:'Do you remember your very first day on snow?',a:[['I fell all day and loved it','warm','That is exactly how it gets you.'],['I went straight to the top','send','No way! Did you make it down?'],['My legs still remember','joke','Mine send me a card every year.']]},
  {id:'snack',say:'What is the best thing to eat on a mountain?',a:[['Waffles, still warm','warm','With the snow melting on them. Perfect.'],['Whatever is squashed in my pocket','joke','Pocket sandwich. A classic.'],['Hot chocolate counts as food','chill','It does. I will hear no arguments.']],back:['I had waffles and thought of you.','How is the pocket sandwich?','Hot chocolate again? Same here.']},
  {id:'fear',say:'I keep riding up to the big jump and stopping. Any advice?',a:[['Watch the speed of someone landing it','geek','Match their speed. That makes sense.'],['Start on the small one, then build up','warm','No shame in that. Thanks.'],['One day you just go','send','One day. Maybe tomorrow!']],back:['I matched the speed, like you said. I landed it!','I did ten small ones. The big one is next.','I just went! I actually went!']},
  {id:'wax',say:'I waxed my {gear} last night and today felt like riding on glass.',a:[['What temperature wax?','geek','Cold blue. You get it.'],['I always forget to wax','joke','Your {gear} told me.'],['Nice, free speed','send','Free speed is the best speed.']]},
  {id:'dawn',say:'I was on the first chair today. Nobody else up there.',a:[['Sounds peaceful','chill','You could hear the snow settle.'],['How do you even wake up?','joke','Three alarms and a loud neighbor.'],['Save me a seat next time','warm','Deal. Bring gloves, it is cold.']],back:['Quiet up there again this morning.','Four alarms now.','I saved you a seat this morning!']},
  {id:'song',say:'What song goes around in your head when you ride?',a:[['Something slow with a good beat','chill','Yes. Long turns to that.'],['Loud and fast','send','Straight into the steep part!'],['The one playing right now, sadly','joke','It has been in here for two hours.']]},
  {id:'turns',say:'My coach says I look at my feet too much.',a:[['Look where you want to go','geek','Eyes first, then the shoulders. Right.'],['They are nice boots, though','joke','Thank you! Somebody noticed.'],['Everyone does it at first','warm','That helps, thanks.']],back:['Eyes up all day today!','New laces. Just saying.','I only looked down twice today.']},
  {id:'fall',say:'I had such a slow, silly fall today. In front of the whole lift line.',a:[['Did they give you a score?','joke','Nine point five. I bowed.'],['Are you all right?','warm','Only my pride. Kind of you to ask.'],['At least you were trying something','send','That is what I told my knee!']]},
  {id:'carve',say:'When a carve really holds, what do you feel first?',a:[['The pressure under my foot','geek','Yes! Then you wait, and let it come round.'],['The wind changing side','chill','I never noticed. I will listen for it.'],['Surprise, mostly','joke','Same. Every single time.']]},
  {id:'home',say:'If you could live in any of these cabins, which one?',a:[['The one closest to the lift','send','First chair every day. Smart.'],['The one with the biggest fireplace','chill','Socks drying, feet up. Yes.'],['The one with the waffles','joke','You would never leave.']]},
  {id:'crew',say:'Do you ride with a crew or on your own?',a:[['With friends, always','warm','It is better when someone sees it.'],['On my own, my own pace','chill','I get that. Nobody to wait for.'],['With whoever keeps up','send','Ooh. Is that a challenge?']],back:['How is your crew doing?','Another quiet day by yourself?','I have been practising. I might keep up now.']},
  {id:'stars',say:'On clear nights you can see everything from up there.',a:[['We should stay and look','warm','I have a spare blanket.'],['Which ones can you name?','geek','The Plough, and then I start guessing.'],['I would ride by starlight','send','Bring a lamp. And tell someone!']]},
  {id:'switch',say:'I am trying to learn to ride backwards. My neck disagrees.',a:[['Turn your shoulders, not only your head','geek','Oh. Oh! That is a lot easier.'],['It clicks one day, promise','warm','I will hold you to that.'],['Just walk home backwards','joke','I tried. I met a tree.']],back:['Shoulders! You were right.','It clicked! Yesterday, on a green.','Met another tree.']},
  {id:'cat',say:'I waved at the groomer driver last night and they flashed the lights back.',a:[['That makes the whole day','warm','It really did.'],['Best job on the mountain','chill','Heated cabin, fresh snow, no lines.'],['Do they do requests?','joke','I asked for my name. No luck yet.']]},
  {id:'gear',say:'New {gear}, or a new jacket? Help me decide.',a:[['Gear first, look second','geek','You sound like my wax bench.'],['The jacket. Style is half of it','joke','Then I will fall in style.'],['Whatever gets you out more','warm','Good way to see it.']]},
  {id:'plan',say:'One more run or call it a day?',a:[['One more. Always','send','That is what I hoped you would say.'],['Sit a little longer first','chill','You read my mind.'],['Never say last run out loud','joke','Right! Second to last run, then.']]},
  {id:'dog',say:'Did you meet the avalanche dog by the lodge? Best listener here.',a:[['I would tell that dog everything','joke','It keeps every secret.'],['They train for years, right?','geek','About two, and it all looks like play to them.'],['I hope they get a warm bed','warm','Right by the heater. I checked.']]},
  {id:'snowing',when:c=>c.fall>.1,say:'Look at it come down. Tomorrow is going to be good.',a:[['First tracks, who is in?','send','Me. I am already in.'],['I could watch it all evening','chill','Same. Pass the marshmallows.'],['How cold does it need to stay?','geek','Just under freezing. It is a bit colder than that now.']]},
  {id:'night',when:c=>c.night,say:'I love this place with the lights on.',a:[['It feels like it is all ours','chill','For an hour or so it is.'],['Night laps are the fastest','send','Icy and quick. Careful out there!'],['Good place to share a fire','warm','Move in, there is room.']]},
  {id:'points',when:c=>c.points>=1500,say:'Was that you? {points} points on {trail}?',a:[['I was just having fun with it','chill','That is why it looked good.'],['Did you see the landing?','send','See it? I spilled my cocoa!'],['It was someone in my jacket','joke','Tell them it was great, then.']]},
  {id:'trick',when:c=>c.trick&&c.score>=300,say:'People over there are talking about your {trick}.',a:[['It took me ages to learn','warm','That makes it even better.'],['Next time, bigger','send','I am going to stand right there and watch.'],['It is all in the takeoff','geek','Set it early, then leave it alone. Got it.']]},
  {id:'crash',when:c=>c.falls>=2,say:'I saw you go down on {trail}. You popped right back up!',a:[['Snow is softer than it looks','joke','Tell that to my hip.'],['You only learn by falling','warm','True. We are all learning a lot.'],['I will get it next time','send','I know you will.']]},
  {id:'clean',when:c=>c.done&&!c.falls,say:'You made it all the way down {trail} without a fall?',a:[['Slow and smooth','chill','Smooth is the hard part.'],['I picked a good line','geek','Left side, off the ice? I thought so.'],['Nobody was more surprised than me','joke','I would have it framed.']]}
];
const TIPS=[t=>`Between us, try ${t} early in the day.`,t=>`If you want a good one next, take ${t}.`,t=>`My favorite is still ${t}. Do not tell everyone.`];
const AGAIN=['Hey, {name}! Sit down, tell me everything.','There you are! I was hoping you would come by.','Hey, friend! Good to see you.'], MET=['Oh hey, you again!','Hi again!'], BYE=['See you on the hill.','Catch you later!','Ride safe.'], SERVE='Hi! What can I get you? It is on the house for riders.', DJ='Good crowd today! Any wishes? I only have the one record.';
export const REST=150, ROUND=3; // seconds before someone has something new to say, and how many things they bring up in one chat

/* One chat. `ctx` is what is going on: {name,trail,points,trick,score,falls,done,fall,night,board,trails}. `say()` gives {line,answers}, and
   `pick(i)` gives {line,plus} for the answer, after which `say()` has the next thing, or null once they have said what they had to say. */
export function makeChat(who,friends,ctx,rand=Math.random){
  const f=friends.get(who.id), level=friends.level(who.id), any=l=>l[rand()*l.length|0], likes=TEMPERS[who.temper].likes;
  const fill=t=>t.replace(/\{(\w+)\}/g,(m,k)=>k==='gear'?ctx.board?'board':'skis':k==='are'?ctx.board?'is':'are':k==='was'?ctx.board?'was':'were':k==='name'?ctx.name||'you':k==='points'?Number(ctx.points||0).toLocaleString('en-US'):ctx[k]||'that run');
  const used=new Set(f?.k||[]), fit=TOPICS.filter(t=>!t.when||t.when(ctx)), fresh=fit.filter(t=>!used.has(t.id)), pool=(fresh.length>=ROUND?fresh:fit).map(t=>[rand()-(t.when?.6:0),t]).sort((a,b)=>a[0]-b[0]).map(o=>o[1]);
  const topics=pool.slice(0,who.staff?1:ROUND), old=f?.last&&TOPICS.find(t=>t.id===f.last[0]&&t.back)?.back[f.last[1]];
  let hello=who.staff?SERVE:level>=2?any(AGAIN):f?any(MET):any(TEMPERS[who.temper].hey);if(who.dj)hello=DJ;if(old&&!who.staff)hello=(level>=2?'Hey! ':'Hi again. ')+old;
  let at=-1, now=null, tip=level>=2&&ctx.trails?.length&&rand()<.6?any(TIPS)(any(ctx.trails)):'';
  return {who,level,get left(){return topics.length-at-1;},
    say(){now=topics[++at];if(!now)return null;return {line:(at?'':fill(hello)+' ')+fill(now.say),answers:now.a.map(a=>a[0])};},
    pick(i){const a=now?.a[i];if(!a)return null;const plus=likes.includes(a[1])?2:1, was=friends.level(who.id), k=[...(friends.get(who.id)?.k||[]).filter(k=>k!==now.id),now.id].slice(-(TOPICS.length-8));
      const g=friends.add(who,plus,{k,...now.back?{last:[now.id,i]}:{}});if(!at)friends.add(who,0,{m:(g.m||0)+1});
      const up=friends.level(who.id);return {line:fill(a[2]),plus,up:up>was?up:0,kind:a[1]};},
    bye(){return tip||any(BYE);}};
}
// What friends in a group can say to each other at the base. They travel as a number, so no typed words are ever sent.
export const LINES=['Come sit by the fire','Hot chocolate?','Nice run!','One more run?','Meet me at the lift','Dance floor, now','Race you down','Wait for me','That was huge!','Good game','I need a break','See you next time'];
