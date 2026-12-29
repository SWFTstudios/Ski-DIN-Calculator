/* The people from the mountain in your phone. You swap numbers when you like each other, and from then on they send you a message now and then. Every
   message and every answer is written below: you pick one, nothing is typed, and nothing leaves this device. callsui.js shows them on your phone,
   under the people of the story, who always come first. */
const KEY='steez-contacts', MIN=6e4, MOST=40, KEEPS=14;
export const EVERY=4*MIN, REST=10*MIN, FIRST=.7*MIN, WAITS=40*MIN; // between two messages from anybody, from the same person, until their first one, and how long they look out for you
/* [id, who sends it and when, what they write, answers as [what you write, what they write back, how much closer it brings you, what comes of it]].
   `o` is {level,heart,want,trail,near,night}. `near` is when their base is on the mountain you are on. 'meet' means they come over to you there. */
export const TEXTS=[
  ['hi',()=>false,'Hi, it is {me}! Now you have my number too.',[['Saved! See you up there','See you up there!',1],['Who is this? Just kidding','Ha! You got me for a second.',1],['Thank you! Write to me any time','I will. It will mostly be about snow.',1]]],
  ['by',o=>o.near,'I am down at {base}. Are you coming by?',[['On my way','Great, I will look out for you.',1,'meet'],['After one more run','Make it a good one. Come and find me after.',1,'meet'],['Not today, sorry','No problem at all. Another day.',0]]],
  ['lunch',o=>o.want==='food','I forgot my lunch. My stomach is louder than the lift.',[['I will bring you something','You are a lifesaver.',1,'meet'],['The snack stand is right there','True! I am walking over now.',0,'eat'],['Mine too. We should both eat','Deal. I am getting two of everything.',1,'eat']]],
  ['toes',o=>o.want==='warm','I cannot feel my toes. Is it just me?',[['Meet me by the fire','Best idea all day.',1,'meet'],['Hot chocolate fixes that','You are right. I am holding one now.',1,'cocoa'],['Dance until they come back','Ha! I am trying it right now. People are looking.',1,'dance']]],
  ['same',o=>o.want==='fun','I did the same run six times today. Tell me something fun.',[['What do snowmen eat? Ice crispies','That is terrible. I am telling everyone.',1,'joke'],['Try it once with your eyes on the trees','I did! I saw an owl. Best run today.',1,'joke'],['Come and dance with me later','Yes! I get to pick the song.',1,'meet']]],
  ['quiet',o=>o.want==='company','Everybody I know is up on the hill. What are you up to?',[['I am coming down to you','That makes my day.',1,'meet'],['Riding. Tell me about your day','It was good. I waved at a dog and the dog waved back.',1,'text'],['Snacks. It is always snacks','I respect that.',1,'text']]],
  ['trail',o=>o.trail,'Did you ride {trail} today? How was the snow?',[['Perfect. Go before it is gone','I am already putting my boots on.',1],['A bit icy on the left side','Good to know. I will stay right.',1],['I mostly saw it from very close','Ha! Then you know it better than anyone.',1]]],
  ['liftfall',()=>true,'I just fell getting off the lift. In front of everybody.',[['We have all done that','That helps. Thank you.',1],['Did you at least look good?','I looked amazing. For one second.',1],['Are you all right?','All fine. Only my pride is cold.',1]]],
  ['landed',()=>true,'I landed it! I finally landed it!',[['I knew you would!','You really did say that. Thank you!',1],['Show me next time','I will. Stand well back.',1],['What did it feel like?','Very quiet, and then very loud.',1]]],
  ['glove',()=>true,'I found one glove. Is it yours?',[['No, I have both of mine','Then the search goes on.',0],['What color is it?','Orange, with a bite in it. I have questions.',1],['Keep it. Now find its friend','A glove needs a friend. That is a good way to see it.',1]]],
  ['dog',()=>true,'A dog just stole my hat. It was a very good dog.',[['The hat belongs to the dog now','That is the law up here.',1],['Did you get a photo?','It is all tail. I love it.',1],['Do you need a new hat?','No, the dog gave it back. It is a bit wet.',1]]],
  ['moon',o=>o.night,'Look up. The moon is right over the peak.',[['Wow. I see it too','I like that we are looking at the same moon.',1],['Best floodlight there is','And it never breaks.',1],['Do you ride at night?','Only when the snow is quiet. So yes.',1]]],
  ['snow',()=>true,'Do you think it will snow tonight?',[['I can smell it','Me too! Everybody says you cannot smell it.',1],['I hope so','I am leaving a spoon under my pillow. It helps.',1],['Clear sky, I think','Then we get a sunny morning. Also good.',1]]],
  ['wax',()=>true,'I spent an hour on my bases. Now I am too fast for myself.',[['That is a good problem','It is, until the lift line.',1],['Teach me how you do it','Any time. Bring an old shirt and some patience.',1],['Wide turns help','You are right. Wide turns it is.',1]]],
  ['tracks',o=>o.level>=2,'I saw tracks next to the trees and thought they were yours. Were they?',[['If they were nice, yes','They were very nice.',1],['If there is a hole at the end, yes','There was a hole. I did not want to say it.',1],['Not mine, but I want to see them','Then come along next time and I will show you.',1]]],
  ['chair',o=>o.level>=2,'I am saving you a seat on the first chair tomorrow.',[['I will be there','I knew it. I will bring the snacks.',1],['First chair? That is early','The snow is worth it. I promise.',1],['Save me the second one','Fine. Second chair, but I get the window side.',1]]],
  ['crew',o=>o.level>=3,'Somebody asked me who my crew is. I said your name first.',[['I would have said yours','Now I have to go and hug a tree.',2],['We need a handshake','I have one. It takes about a minute.',2],['Did you say it out loud?','Very loud. The whole lift line knows.',2]]],
  ['snowman',o=>o.heart,'I built a snowman and it looks a little bit like you.',[['Is it handsome?','It is the best one on the mountain.',1],['Does it have a hat?','It has my hat.',1],['I am coming to see it','Hurry, it is a sunny day.',1,'meet']]],
  ['straws',o=>o.heart&&o.near,'Hot chocolate, two straws?',[['Always','I will find us a place.',1,'meet'],['Only with marshmallows','I already asked for extra.',1,'meet'],['Later, I am on a run','Ride safe. I will keep it warm.',1]]],
  ['night',o=>o.heart&&o.night,'Today was a good day. You were in it.',[['It was good because of you','Now I am smiling at my phone.',2],['Same time tomorrow?','Same time tomorrow.',2],['Sleep well','You too. Dream of deep snow.',2]]]
];
// What is said about it at the base.
export const NUMBER={ask:'Can I have your number?',say:'Swap numbers',yes:['Sure! Give me your phone for a second. There, now I am in it.','I thought you would never ask. There you go.','Yes! I put a snowflake next to my name.'],
  offer:['Hey, do you want my number? Then we can find each other up here.','We should swap numbers. I never know which lift you are on.'],take:'Yes, please',later:'Maybe another time',fine:'Of course. You know where to find me.',came:['You came! I was looking out for you.','There you are! I hoped you would write back.']};
const title=t=>t.replace(/ INSIDE$/,'').toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()), baseOf=id=>id.split('#')[0].replace(/ INSIDE$/,'');
export function makeContacts({friends,needs=null,store=globalThis.localStorage,now=Date.now,rand=Math.random}={}){
  let d={next:0,list:{},wait:null};try{const v=JSON.parse(store?.getItem(KEY));if(v&&typeof v.list==='object'&&v.list)d={next:+v.next||0,list:v.list,wait:v.wait||null};}catch{}
  for(const [id,o] of Object.entries(d.list))if(!o||!Array.isArray(o.log))delete d.list[id];else o.log=o.log.filter(m=>Array.isArray(m)&&TEXTS.some(t=>t[0]===m[0]));
  const save=()=>{try{store?.setItem(KEY,JSON.stringify(d));}catch{}}, text=k=>TEXTS.find(t=>t[0]===k), last=o=>o.log.at(-1);
  // A message is [which one, your answer or -1, when it came, 1 once you have seen it, the trail it was about].
  const words=(id,t,at='')=>t.replace('{me}',d.list[id].n).replace('{base}',title(baseOf(id))).replace('{trail}',at||'that run');
  const lines=id=>d.list[id].log.map(m=>{const t=text(m[0]), a=t[3][m[1]];return {at:m[2],read:!!m[3],text:words(id,t[2],m[4]),replies:t[3].map(r=>r[0]),you:a?a[0]:'',back:a?a[1]:''};});
  const like=who=>{const f=friends?.get(who.id);return !!f&&(friends.level(who.id)>=2||!!f.heart||!!f.sw&&friends.level(who.id)>=1);}; // friends, a sweetheart, or sweet talk they liked
  return {
    has:id=>!!d.list[id], can:who=>!who.staff&&!d.list[who.id]&&like(who), get size(){return Object.keys(d.list).length;},
    add(who){if(d.list[who.id])return false;const ids=Object.keys(d.list);if(ids.length>=MOST)delete d.list[ids.sort((a,b)=>(last(d.list[a])?.[2]||d.list[a].at)-(last(d.list[b])?.[2]||d.list[b].at))[0]];
      d.list[who.id]={n:who.name,at:now(),log:[]};save();return true;},
    remove(id){delete d.list[id];if(d.wait?.id===id)d.wait=null;save();},
    /* For the phone. Newest first. */
    rooms(){return Object.entries(d.list).map(([id,o])=>{const m=last(o), l=m&&lines(id).at(-1);return {id,name:o.n,at:m?.[2]||o.at,unread:o.log.filter(m=>!m[3]).length,latest:l?l.back||l.text:'Say hello next time you meet'};}).sort((a,b)=>b.at-a.at);},
    name:id=>d.list[id]?.n||'', lines, unread:()=>Object.values(d.list).reduce((n,o)=>n+o.log.filter(m=>!m[3]).length,0),
    read(id){for(const m of d.list[id]?.log||[])m[3]=1;save();},
    // Your answer to their last message. Gives what they write back.
    reply(id,i){const o=d.list[id], m=o&&last(o);if(!m||m[1]>=0)return '';const r=text(m[0])[3][i];if(!r)return '';m[1]=i;m[3]=1;if(r[2])friends?.add({id,name:o.n},r[2],{});
      if(r[3]==='meet')d.wait={id,till:now()+WAITS};else if(r[3])needs?.give(id,r[3]);needs?.give(id,'text');save();return r[1];},
    /* Somebody writes to you, or null. At most one message every few minutes, and nobody writes again before you have answered. `about(id)` is what is going on. */
    due(about=()=>({})){
      const t=now(), all=Object.entries(d.list);if(!all.length)return null;let who=all.find(([,o])=>!o.log.length&&t-o.at>FIRST), key='hi', o={};
      if(!who){
        if(t<d.next)return null;const free=all.filter(([,o])=>o.log.length&&last(o)[1]>=0&&t-last(o)[2]>REST);d.next=t+EVERY;if(!free.length)return null;
        const best=free.map(e=>[rand()*(1+(friends?.level(e[0])||0)+(friends?.get(e[0])?.heart?3:0)),e]).sort((a,b)=>b[0]-a[0])[0][1], [id,c]=best;
        o={level:friends?.level(id)||0,heart:!!friends?.get(id)?.heart,want:needs?.want(id)?.k||'',...about(id)};const had=new Set(c.log.map(m=>m[0])), fit=TEXTS.filter(t=>t[1](o)&&!had.has(t[0]));if(!fit.length)return null;
        // What they need comes up first, then what only fits right now.
        const special=fit.filter(t=>!t[1]({level:0})), pool=special.length&&rand()<.65?special:fit;who=best;key=pool[rand()*pool.length|0][0];
      }
      const [id,c]=who;c.log.push([key,-1,t,0,...key==='trail'?[o.trail]:[]]);c.log=c.log.slice(-KEEPS);d.next=t+EVERY;save();return {id,name:c.n,text:lines(id).at(-1).text};
    },
    // Who looks out for you at the base, after you said you would come by.
    get waiting(){if(d.wait&&now()>d.wait.till){d.wait=null;save();}return d.wait?.id||null;}, met(){d.wait=null;save();},
    forget(){d={next:0,list:{},wait:null};save();}};
}
