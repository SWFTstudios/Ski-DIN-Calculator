/* The people at the base as people: names, characters, what they say, and who your friends are. No graphics and no network in here.
   Everything they say is written below. Nothing is typed, nothing is made up on the spot, and nothing leaves this device. */
import {ASK_ME,CROSS,EXTRA,KINDLY,SUBJECTS,SWEET,SWEETS,US,moodOf,usList} from './talks.js';
const NAMES=['Maya','Jonas','Priya','Theo','Lumi','Mateo','Saga','Kofi','Hana','Felix','Noor','Oskar','Ines','Wren','Dario','Aiko','Benno','Zuri','Elio','Freya','Tariq','Nell','Sami','Lotte','Ravi','Juno','Emil','Paloma','Kai','Anya','Moses','Tilda','Yuki','Rafa','Greta','Idris','Clem','Suki','Arlo','Leila','Pascal','Runa','Omar','Bea','Tomas','Nia','Viggo','Esme','Jamal','Alma','Ziggy','Marit','Cruz','Hetty','Luca','Amara','Finn','Rosa','Dev','Ylva','Hugo','Mina','Axel','Thandi','Remy','Ida','Koa','Vera','Niko','Pia','Sol','Bruno'];
/* Five characters. `likes` are the kinds of answer that land best. Nobody is ever put off by an answer, some just click more than others. */
export const TEMPERS={mellow:{likes:['chill','warm'],hey:['Hey. Good to slow down for a bit.','Hey there. No rush today.']},hyped:{likes:['send','joke'],hey:['Yo! What a day!','Hey hey! You looked quick coming in!']},
  dry:{likes:['joke','chill'],hey:['Oh good, someone else who smells like campfire.','Hi. My boots hurt, so I live here now.']},kind:{likes:['warm','chill'],hey:['Hi! Come on over, there is room.','Hello! Get yourself warm.']},
  nerd:{likes:['geek','warm'],hey:['Hi! I was just reading the snow report.','Hey. I like how your {gear} {are} set up.']}};
const KINDS=Object.keys(TEMPERS);
const hashOf=t=>{let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
export const dice=seed=>{let a=seed>>>0;return ()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};};
/* Who the i-th person of a base is. Always the same person, with the same clothes, whenever you come back. */
export function whoIs(base,i,staff){const id=`${base}#${staff?'s':''}${i}`, h=hashOf(id), first=hashOf(base)%NAMES.length;return {id,name:NAMES[(first+(staff?NAMES.length-1-i:i)*5)%NAMES.length],temper:KINDS[(h>>>5)%KINDS.length],seed:h,staff:!!staff};}
/* Who is about at a base: first the ones you know (`own`, their numbers), then everybody else in turn, nobody twice, however big the crowd. */
export function whosHere(base,own=[]){const order=[...own], met=new Set(own);let next=0;return (i,staff)=>{while(!staff&&order.length<=i){if(!met.has(next))order.push(next);next++;}return whoIs(base,staff?i:order[i],staff);};}

/* Sal, who runs Second Chair at every base and turns up in the story: always the same person, whoever else is about. `look` goes over how people.js would
   dress a stranger, and `look.body` over the detailed rider of closeup.js. */
export const SAL_IS={id:'sal',name:'Sal',temper:KINDS[0],seed:58,staff:true,look:{cm:176,jacket:'#8a4632',pants:'#3a3f45',hat:'#2f4a5c',helmet:null,lens:null,up:false,skin:'#c98f68',hair:'#c9c5bb',gloves:'#5a3d28',sport:'ski',
  body:{head:'two',face:'beard',hair:'#c9c5bb',hat:'beanie',helmet:'#2f4a5c',cut:'flannel',legs:'work',hands:'bare',kg:84}}};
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
    // Your sweetheart, or null. One at a time.
    heart(){return Object.keys(all).find(id=>all[id].heart)||null;},
    all:()=>Object.keys(all),
    // Starting over with everybody. How many people you have met counts in the story, so that number stays (hub.js).
    forget(){try{const n=Object.keys(all).length;if(n>(+store?.getItem('steez-met')||0))store.setItem('steez-met',n);}catch{}all={};save();}};
}

/* ---------- what there is to talk about ----------
   Each topic has a line, and answers as [what you say, the kind of answer, what they say back]. `when` keeps a topic for the right moment,
   Two more answers for each are in talks.js, so there is one of every mood. `back` is how they bring up one of the first three another day. `level` keeps it for people who know you that well, `who` for one person by name. In lines, {trail}, {points}, {trick}, {gear} and {name} are filled in. */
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
  {id:'tired',when:c=>c.energy<35,say:'You look worn out. Have you eaten anything today?',a:[['Not yet. Good idea','chill','Go on, I will keep your seat warm.'],['Snow counts as a snack','joke','It does not! Go and get a waffle.'],['Thanks for looking out for me','warm','Always. Now eat something.']]},
  {id:'jacket',when:c=>c.top,say:'Wait, is that the {top}? I have been looking at it in the shop for weeks!',a:[['It is even better up close','warm','It is. It really suits you.'],['I ride faster in it. Honest','joke','Science! I knew it.'],['Every run paid for a bit of it','send','Then you earned it.']]},
  {id:'dream',level:2,say:'Can I tell you something? I want to ride a line nobody has a name for yet.',a:[['Then you get to name it','warm','I would name it after the friend who believed me.'],['Start with a good map','geek','You would help me read it, right?'],['When do we leave?','send','I knew you would say that.']],back:['I am still thinking of a name for that line.','I bought a map! A real paper one.','My bag is packed. Just saying.']},
  {id:'quit',level:2,say:'I nearly stopped riding last year. I was bored of being bad at it.',a:[['What made you stay?','warm','Evenings like this, mostly.'],['Being bad at it is half the fun','joke','Then I have twice the fun of anyone here.'],['You have come a long way since','send','You think so? Thank you. Really.']]},
  {id:'letter',level:2,say:'I wrote home about you. Only good things, promise.',a:[['What did you say?','geek','That you listen. Not everyone does.'],['You left out the crashes?','joke','I drew a picture of one.'],['That is really kind','warm','You are easy to write about.']]},
  {id:'quiet',level:2,say:'You know what I like? That we do not have to talk all the time.',a:[['Same here','chill','See? Perfect.'],['Shh','joke','Ha! Fine, fine.'],['I like the talking too','warm','Me too. Do not tell anyone.']]},
  {id:'you',heart:true,say:'I looked for you on the hill all day. Is that silly?',a:[['I was looking for you too','warm','Then we both ski in circles. Good.'],['A bit. I like it','joke','Good, because I will do it tomorrow as well.'],['Ride with me next time','send','Yes. Side by side, all the way down.']]},
  {id:'mitten',heart:true,say:'My hands are freezing. I forgot my mittens again.',a:[['Here, take one of mine','warm','One each. That is perfect.'],['Again? That is four times','joke','Maybe I do it on purpose.'],['Come closer to the fire','chill','Only if you come too.']]},
  {id:'snowing',when:c=>c.fall>.1,say:'Look at it come down. Tomorrow is going to be good.',a:[['First tracks, who is in?','send','Me. I am already in.'],['I could watch it all evening','chill','Same. Pass the marshmallows.'],['How cold does it need to stay?','geek','Just under freezing. It is a bit colder than that now.']]},
  {id:'night',when:c=>c.night,say:'I love this place with the lights on.',a:[['It feels like it is all ours','chill','For an hour or so it is.'],['Night laps are the fastest','send','Icy and quick. Careful out there!'],['Good place to share a fire','warm','Move in, there is room.']]},
  {id:'points',when:c=>c.points>=1500,say:'Was that you? {points} points on {trail}?',a:[['I was just having fun with it','chill','That is why it looked good.'],['Did you see the landing?','send','See it? I spilled my cocoa!'],['It was someone in my jacket','joke','Tell them it was great, then.']]},
  {id:'trick',when:c=>c.trick&&c.score>=300,say:'People over there are talking about your {trick}.',a:[['It took me ages to learn','warm','That makes it even better.'],['Next time, bigger','send','I am going to stand right there and watch.'],['It is all in the takeoff','geek','Set it early, then leave it alone. Got it.']]},
  {id:'crash',when:c=>c.falls>=2,say:'I saw you go down on {trail}. You popped right back up!',a:[['Snow is softer than it looks','joke','Tell that to my hip.'],['You only learn by falling','warm','True. We are all learning a lot.'],['I will get it next time','send','I know you will.']]},
  {id:'clean',when:c=>c.done&&!c.falls,say:'You made it all the way down {trail} without a fall?',a:[['Slow and smooth','chill','Smooth is the hard part.'],['I picked a good line','geek','Left side, off the ice? I thought so.'],['Nobody was more surprised than me','joke','I would have it framed.']]}
];
for(const t of TOPICS)t.a.push(...EXTRA[t.id]);
const TIPS=[t=>`Between us, try ${t} early in the day.`,t=>`If you want a good one next, take ${t}.`,t=>`My favorite is still ${t}. Do not tell everyone.`];
const AGAIN=['Hey, {name}! Sit down, tell me everything.','There you are! I was hoping you would come by.','Hey, friend! Good to see you.'], MET=['Oh hey, you again!','Hi again!'], HEART=['There you are. I saved you a seat.','Hey, you. I was hoping it was you.','I just told everyone about your last run. Twice.'],
  DID={gift:'That {gave} you gave me made my whole day.',sit:'That was nice, just sitting there with you.',dance:'My feet still hurt from dancing with you!'}, LONG='It has been days! I missed having you around.', RAN='Last time you had just come off {ran}. Still riding it?', BYE=['See you on the hill.','Catch you later!','Ride safe.'], SERVE='Hi! What can I get you? It is on the house for riders.', DJ='Good crowd today! Any wishes? I only have the one record.';
export const REST=150, ROUND=3; // seconds before someone has something new to say, and how many things they bring up in one chat

/* One chat. `ctx` is what is going on: {name,trail,points,trick,score,falls,done,fall,night,board,trails}. `say()` gives {line,answers,kinds}, and
   `pick(i)` gives {line,plus} for the answer, after which `say()` has the next thing, or null once they have said what they had to say.
   Your own turn: `subjects()` is what you can talk about, `about(id)` what you can say on it, and `put(id,key)` says it and gives {line,plus}.
   `social` is what is between you (social.js). Somebody who is annoyed with you has nothing to chat about until you clear the air. `rest` is for coming straight back. */
export const EARNS=3, SHOWN=4; // how many of your own questions bring you closer in one chat, and how many of them you see at once
export function makeChat(who,friends,ctx,rand=Math.random,{social=null,rest=false}={}){
  const f=friends.get(who.id), level=friends.level(who.id), any=l=>l[rand()*l.length|0], mood=moodOf(who,ctx.now), likes=[...TEMPERS[who.temper].likes,mood], cross=()=>!who.staff&&(social?.gauge(who.id)??0)<-.06;
  const fill=t=>t.replace(/\{(\w+)\}/g,(m,k)=>k==='gear'?ctx.board?'board':'skis':k==='are'?ctx.board?'is':'are':k==='was'?ctx.board?'was':'were':k==='name'?ctx.name||'you':k==='points'?Number(ctx.points||0).toLocaleString('en-US'):ctx[k]||'that run');
  const used=new Set(f?.k||[]), fit=TOPICS.filter(t=>(!t.when||t.when(ctx))&&level>=(t.level||0)&&(!t.heart||f?.heart)&&(!t.who||t.who===who.name)), fresh=fit.filter(t=>!used.has(t.id)), pool=(fresh.length>=ROUND?fresh:fit).map(t=>[rand()-(t.when||t.who?.6:t.heart?.4:t.level?.25:0),t]).sort((a,b)=>a[0]-b[0]).map(o=>o[1]);
  const topics=pool.slice(0,who.staff?1:ROUND), old=f?.last&&TOPICS.find(t=>t.id===f.last[0]&&t.back)?.back[f.last[1]];
  let hello=who.staff?SERVE:level>=2?any(AGAIN):f?any(MET):any(TEMPERS[who.temper].hey);if(who.dj)hello=DJ;if(f?.heart)hello=any(HEART);
  // What they remember about the last time.
  const did=!who.staff&&level?[f.t<(ctx.now||Date.now())-3*864e5&&LONG,DID[f.did]?.replace('{gave}',f.gave||'cocoa'),f.ran&&f.ran!==ctx.trail&&RAN.replace('{ran}',f.ran)].filter(Boolean):[];
  if(did.length&&(!old||rand()<.5))hello=(level>=2?'Hey! ':'Hi again. ')+did[0];
  else if(old&&!who.staff)hello=(level>=2?'Hey! ':'Hi again. ')+old;
  if(cross())hello=any(CROSS);
  let at=-1, now=null, earned=rest?EARNS:0, tip=level>=2&&ctx.trails?.length&&rand()<.6?any(TIPS)(any(ctx.trails)):'';
  const asked=new Set(), kinds=Object.keys(SUBJECTS), us=()=>usList(who,social,ctx).filter(q=>!asked.has('us'+q[0]));
  const sweet=()=>{const f=friends.get(who.id), h=friends.heart();return !who.staff&&!cross()&&!!f&&friends.level(who.id)>0&&(f.heart||!f.asked)&&(!h||h===who.id);};
  const open=id=>id==='us'?us():(id==='sweet'?sweet()?SWEETS:[]:SUBJECTS[id][2]).filter(q=>!asked.has(id+q[0]));
  const order=(id,l)=>id==='us'?l:l.map(q=>[hashOf(who.id+id+q[0]+Math.floor((ctx.now||Date.now())/864e5)),q]).sort((a,b)=>a[0]-b[0]).map(o=>o[1]);
  return {who,level,mood,cross,hello:()=>fill(hello),ask:()=>any(ASK_ME),get left(){return topics.length-at-1;},
    subjects(){const l=kinds.map(id=>[id,...SUBJECTS[id].slice(0,2)]);if(!who.staff){l[cross()?'unshift':'push'](['us',...US]);l.push(['sweet',...SWEET]);}return l.filter(([id])=>open(id).length);},
    about(id){return order(id,open(id)).slice(0,SHOWN).map(q=>({key:q[0],say:fill(q[1]),kind:q[2]}));},
    put(id,key){const q=open(id).find(q=>q[0]===key);if(!q)return null;asked.add(id+key);if(id==='sweet'&&!fond(who)){friends.add(who,0,{asked:true});return {line:any(KINDLY),plus:0,up:0,kind:'sweet',no:true};}
      if(id==='sweet')friends.add(who,0,{sw:true});
      const was=friends.level(who.id), sad=cross(), a=typeof q[3]==='function'?q[3](rand):q[3][who.temper], plus=earned++<EARNS&&!sad?likes.includes(q[2])?2:1:0;
      if(plus)friends.add(who,plus,{did:''});const up=friends.level(who.id);return {line:fill(a),plus,up:up>was?up:0,kind:q[2]};},
    say(){now=rest||cross()?null:topics[++at];if(!now)return null;return {line:(at?'':fill(hello)+' ')+fill(now.say),answers:now.a.map(a=>a[0]),kinds:now.a.map(a=>a[1])};},
    pick(i){const a=now?.a[i];if(!a)return null;const plus=likes.includes(a[1])?2:1, was=friends.level(who.id), k=[...(friends.get(who.id)?.k||[]).filter(k=>k!==now.id),now.id].slice(-(TOPICS.length-8));
      const g=friends.add(who,plus,{k,did:'',...ctx.done?{ran:ctx.trail}:{},...now.back?.[i]?{last:[now.id,i]}:{}});if(!at)friends.add(who,0,{m:(g.m||0)+1});
      const up=friends.level(who.id);return {line:fill(a[2]),plus,up:up>was?up:0,kind:a[1]};},
    bye(){return tip||any(BYE);}};
}
/* Asking them something yourself, once they have said what they wanted to say. `can` says what is possible here: {gift:'waffle',fire,floor}. */
export function asksFor(who,friends,can={}){
  const f=friends.get(who.id), level=friends.level(who.id), list=[];if(!f||!level||who.staff)return list;
  if(can.gift)list.push(['gift',`Here, have my ${can.gift}`]);if(can.fire)list.push(['sit','Come and sit by the fire']);if(can.floor)list.push(['dance','Let us go and dance']);if(can.number)list.push(['number','Swap numbers']);
  if(f.heart)list.push(['part','Can we go back to being friends?']);else if(level>=3&&!f.asked&&!friends.heart())list.push(['heart','I like you. A lot.']);
  return list;
}
/* What they say to it. Not everyone likes you that way, and that is fine: they say so kindly and stay your friend. */
export const fond=who=>who.seed%4!==0;
export function askThem(who,friends,what,gave=''){
  if(what==='gift'){friends.add(who,3,{did:'gift',gave});return `For me? You are the best. Thank you!`;}
  if(what==='sit')return 'Yes! Lead the way, I will be right there.';
  if(what==='dance')return 'I thought you would never ask. Come on!';
  if(what==='part'){friends.add(who,0,{heart:false});return 'Thank you for telling me. Friends is good. We are good at friends.';}
  if(what==='heart'){if(!fond(who)){friends.add(who,0,{asked:true});return 'Oh! That is so sweet of you. I want to stay the best of friends, though. Is that all right?';}
    friends.add(who,2,{asked:true,heart:true});return 'I like you too. I have for a while. Hot chocolate, two straws?';}
  return '';
}
// What friends in a group can say to each other at the base. They travel as a number, so no typed words are ever sent.
export const LINES=['Come sit by the fire','Hot chocolate?','Nice run!','One more run?','Meet me at the lift','Dance floor, now','Race you down','Wait for me','That was huge!','Good game','I need a break','See you next time'];
