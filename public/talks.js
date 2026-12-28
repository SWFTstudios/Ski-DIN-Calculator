/* More to talk about at the base: what you can bring up yourself, sorted by subject, and two more ways to answer everything people bring up (smalltalk.js).
   Every answer has a mood. No graphics in here, nothing is made up on the spot, and nothing leaves this device. Elombe approves the lines (docs/hangout.md). */
const hash=t=>{let h=2166136261;for(const c of String(t)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
/* The five moods an answer can have: [its name on the button, how somebody in that mood is described]. The mood somebody is in today is an extra kind of answer they like. */
export const MOODS={warm:['Kind','In a warm mood'],chill:['Chill','Feeling relaxed'],send:['Hyped','Full of energy'],joke:['Joke','In a playful mood'],geek:['Curious','Curious today'],sweet:['Sweet','In a sweet mood']};
export const moodOf=(who,now=Date.now())=>['warm','chill','send','joke','geek'][hash(who.id+'@'+Math.floor(now/864e5))%5];

/* Two more answers for every topic, so that each has one of every mood. */
export const EXTRA={
  park:[['Whatever you’re riding, I’m in','warm','Then we’re doing both.'],['Depends how much it snowed','geek','Less than a boot deep and I’m in the park.']],
  first:[['I mostly remember the quiet','chill','Me too. Then somebody fell on me.'],['Is there a trick to that first turn?','geek','Lean where it feels wrong. Every time.']],
  snack:[['Anything I can eat on the chair','send','No time to lose. I respect that.'],['Something salty after a long run','geek','You sweat more than you think up here.']],
  fear:[['No rush. It’ll be there tomorrow','chill','That takes the pressure off. Thanks.'],['Tell the jump it’s the small one','joke','It didn’t believe me.']],
  wax:[['You could do mine one day','warm','Bring it over. I’ll show you how.'],['I like it slow, honestly','chill','Fair. More time to look around.']],
  dawn:[['How many runs before the crowd?','geek','Seven. I counted.'],['Tomorrow I’ll beat you to it','send','You can try!']],
  song:[['What’s yours? Sing it','warm','La la la, and then I forget the words.'],['Something at my turning speed','geek','You count beats? So do I.']],
  turns:[['Try one run without looking down','send','One whole run. Okay. Okay!'],['Feet are fine. Breathe out more','chill','Huh. My shoulders just dropped.']],
  fall:[['It happens. Then you get cocoa','chill','That was my plan exactly.'],['Which edge caught?','geek','The one I wasn’t thinking about.']],
  carve:[['A big smile','warm','That’s the best answer so far.'],['Speed!','send','And then you want more of it.']],
  home:[['One with room for everybody','warm','You’d need a bigger kettle.'],['Whichever gets the morning sun','geek','South side. Good eye.']],
  crew:[['My crew is me and my snacks','joke','That’s a loyal crew.'],['Three is the best number, I think','geek','Two on the chair, one always early.']],
  stars:[['It makes the day feel far away','chill','It does. Breathe in.'],['I counted them. All of them','joke','And? No, don’t tell me.']],
  switch:[['Take it slow and look around','chill','Slow is where I live.'],['Do it all day tomorrow!','send','All day? All right, you’re on!']],
  cat:[['Did you ask for a ride?','send','Next time I will!'],['How do they climb that slope?','geek','There’s a cable on the steep parts.']],
  gear:[['Sleep on it, then see','chill','Good. My wallet says thank you.'],['Both. Then go find some work','send','Ha! Up early, two jobs, let’s go.']],
  plan:[['Whatever you feel like','warm','Then let’s have one gentle one.'],['How are your legs, one to ten?','geek','Four. That’s a no, isn’t it.']],
  dog:[['I could sit with that dog all day','chill','I did, on Sunday.'],['Let’s go say hi right now!','send','Yes! Gently, though. Working dog.']],
  tired:[['I’m fine! One more run!','send','Eat first. Then one more.'],['How can you tell?','geek','You’ve been looking at that waffle sign.']],
  jacket:[['It was just hanging there','chill','And now it’s hanging on you. Perfect.'],['Feel the sleeve, it’s doubled','geek','Oh, that’s why it lasts.']],
  dream:[['It’ll come when it comes','chill','You’re right. No hurry.'],['Call it The Long Way Home','joke','That’s annoyingly good.']],
  quit:[['Breaks are part of it','chill','I wish somebody had told me that.'],['What changed how you ride?','geek','I stopped counting the falls.']],
  letter:[['I’ve never had a letter written about me','chill','Well, now you have.'],['Tell them to come and ride!','send','They’re already packing!']],
  quiet:[['Okay. Race you to the lift, no words','send','…'],['It’s how I know a good friend','geek','That’s a good test.']],
  you:[['You found me now','chill','I did. No hurry to go anywhere.'],['Which run did you check first?','geek','Your favorite one. Of course.']],
  mitten:[['Race me, that warms you up','send','You just want to win.'],['Hands under your arms, it’s quickest','geek','Oh! That works.']],
  snowing:[['I hope everyone gets home safe','warm','You’re sweet. The road crew is out.'],['I’ll need a longer pole','joke','Or a snorkel.']],
  night:[['Is that a lamp or the moon?','joke','One of them has a switch.'],['See how it shows every bump?','geek','Low light. Best way to read snow.']],
  points:[['Thanks for noticing','warm','Hard not to!'],['I linked the last three tricks','geek','So that’s where it came from.']],
  trick:[['It just sort of happened','chill','The good ones do.'],['They’re paid to say that','joke','In waffles, I heard.']],
  crash:[['I needed a lie down anyway','chill','Nice spot for it.'],['I was leaning back too far','geek','You could see it. Easy fix, though.']],
  clean:[['Come with me next time','warm','I’d like that.'],['And fast!','send','I heard you go by!']]
};

/* What you can bring up: a subject, a few words about it, and [id, what you say, the mood of it, {what each character says back}]. The five characters are
   in TEMPERS (smalltalk.js). {trail}, {gear}, {trick} and {name} are filled in. */
export const SUBJECTS={
  ride:['Riding','Tricks, gear and getting better',[
    ['trick','What trick are you working on?','geek',{mellow:'A slow, clean 180. No rush.',hyped:'A 540! I’ve landed it once. Sort of!',dry:'Standing up all the way down.',kind:'A little nose press. I’d love some tips.',nerd:'A 360, but with the grab held to the end.'}],
    ['best','What’s the best run you ever had?','warm',{mellow:'A Tuesday. Nobody there, sun on the snow.',hyped:'Today! It’s always today!',dry:'The one where the lift was broken and we hiked for a cookie.',kind:'The first one with my little sister.',nerd:'Minus six, light wind, fresh wax. I wrote it down.'}],
    ['bail','What was your funniest crash?','joke',{mellow:'I fell asleep on a chair and missed the ramp.',hyped:'I high-fived a tree! At speed!',dry:'I crashed waiting in line. Standing still.',kind:'I slid into a picnic. They gave me a sandwich.',nerd:'I was explaining balance at the time.'}],
    ['race','Race you down later?','send',{mellow:'If we can stop halfway to look around.',hyped:'YES. Winner picks the next run!',dry:'I’ll come second. I’m good at that.',kind:'Sure! I’ll wait for you at the bottom, or you wait for me.',nerd:'Same line or free choice? It matters.'}],
    ['calm','How do you stay loose on your {gear}?','chill',{mellow:'Hum something. You can’t hum and be stiff.',hyped:'I shake it out at the top. Like this!',dry:'I’m too tired to be stiff.',kind:'I breathe out before every drop.',nerd:'Soft ankles. Everything above just follows.'}],
    ['kit','What do you change first when it’s icy?','geek',{mellow:'My plans.',hyped:'Nothing! Just hold on!',dry:'The subject.',kind:'I sharpen my edges, and I slow down a bit.',nerd:'One degree more edge, and fewer big ideas.'}]]],
  hill:['This mountain','Secret spots, snow and stories',[
    ['spot','Any secret spots around here?','geek',{mellow:'Between the trees, when the light is low.',hyped:'There’s a side hit you have to see! Look left!',dry:'Yes. They’re secret.',kind:'Follow the side of the trail. There’s always one more little jump.',nerd:'Shady side, after lunch. The snow stays cold there.'}],
    ['warmup','Where do you go to warm up?','chill',{mellow:'The fire. Oh, you mean riding?',hyped:'Straight to the top, warm up on the way!',dry:'Inside.',kind:'Something green, twice. It’s good for your knees.',nerd:'A wide one, ten long turns each side.'}],
    ['view','Where’s the best view?','warm',{mellow:'Top of the lift, facing away from everyone.',hyped:'In the air! For about a second!',dry:'From this seat, with cocoa.',kind:'Go up right before sunset. You’ll see.',nerd:'You can see the next valley on a dry day.'}],
    ['tale','Got a good story about this place?','joke',{mellow:'A fox used to ride the first chair down. True story.',hyped:'Somebody jumped a whole picnic table once! With the picnic!',dry:'A glove has been hanging on that lift for nine years.',kind:'When the power went out, everybody sang till it came back.',nerd:'The oldest trail here was a cow path.'}],
    ['big','What’s the biggest thing to hit here?','send',{mellow:'I only look at it. It’s nice to look at.',hyped:'The one everybody films! Go go go!',dry:'My phone bill.',kind:'Watch a few people first, then ask someone to go with you.',nerd:'Check the landing before you check the jump.'}],
    ['snow','How’s the snow today?','chill',{mellow:'Soft enough.',hyped:'So good I forgot lunch!',dry:'Cold. White. Everywhere.',kind:'Lovely on the sides, a bit scraped in the middle.',nerd:'Dry on top, firm below. Trust your edges.'}]]],
  fun:['Fun stuff','Food, music and silly questions',[
    ['eat','What should I eat here?','warm',{mellow:'Soup. Hold it with both hands.',hyped:'Everything! Start with waffles!',dry:'Not the snow. I checked.',kind:'The waffles. Tell them I sent you.',nerd:'Something warm with salt in it.'}],
    ['music','What have you been listening to?','chill',{mellow:'Something with rain in it.',hyped:'The same song for six days!',dry:'The lift. It squeaks in tune.',kind:'My friend’s band. They’re nearly good!',nerd:'Old film music. Everything feels bigger.'}],
    ['yeti','Do you believe in the yeti?','joke',{mellow:'If there is one, I hope it’s happy.',hyped:'I’ve SEEN it! Or it was my uncle!',dry:'We share a locker.',kind:'I leave a cookie out. It’s always gone.',nerd:'The footprints don’t match. I measured.'}],
    ['power','Pick a superpower. Go!','send',{mellow:'Stop time, take a nap.',hyped:'Flying! No, wait, double flying!',dry:'Dry socks.',kind:'Making everybody’s hands warm.',nerd:'Seeing the wind.'}],
    ['pet','If your {gear} had a name, what would it be?','joke',{mellow:'Pancake.',hyped:'Lightning Thunder Junior!',dry:'Kevin.',kind:'Biscuit. It suits them, look.',nerd:'It has one. It’s on the serial number.'}],
    ['dance','Do you dance?','send',{mellow:'Only slowly, and only near a fire.',hyped:'I never stopped! Look at my feet!',dry:'These boots do it for me.',kind:'If you do, I will!',nerd:'I know the steps. My legs don’t.'}]]],
  life:['About them','Who they are and what they dream of',[
    ['from','Where are you from?','warm',{mellow:'A flat place. You can see the weather coming all day.',hyped:'The beach! I’d never seen snow until I was ten!',dry:'Over there. Behind the lodge.',kind:'A little town with one bakery. I miss the bakery.',nerd:'A city with one hill. I know every meter of it.'}],
    ['why','What got you into this?','geek',{mellow:'The quiet, I think.',hyped:'I saw one trick on a video and that was it!',dry:'I took the wrong bus.',kind:'My grandpa. He still rides better than me.',nerd:'I wanted to know why it turns.'}],
    ['dream','What’s your big dream?','send',{mellow:'A cabin with a door that opens onto a trail.',hyped:'My name on a big contest board! Top line!',dry:'To find my other glove.',kind:'To teach kids who’ve never seen snow.',nerd:'To design my own shapes one day.'}],
    ['good','What made you smile today?','warm',{mellow:'The sun came round the corner just now.',hyped:'You asking me that!',dry:'Somebody else’s hat.',kind:'A kid did a first turn and shouted the whole way.',nerd:'My turns lined up. All of them.'}],
    ['rest','What do you do when you’re not here?','chill',{mellow:'I sit somewhere else.',hyped:'Skateboard! Climb! Swim! Sleep a bit!',dry:'I tell people I was here.',kind:'I cook too much and invite everybody.',nerd:'I fix bikes. It’s the same thing, but dry.'}],
    ['odd','Tell me something nobody knows','joke',{mellow:'I talk to the trees. They’re good about it.',hyped:'I’m scared of escalators! They bite!',dry:'I’ve never worn matching socks.',kind:'I name every snowman I walk past.',nerd:'I can tell you the wax by its smell.'}]]]
};
/* Sweet talk, for somebody you have met. Children play, so it stays a little crush: kind words and time together, never looks, bodies or touching. Anybody may
   kindly say no (`fond` in smalltalk.js), and then it is not offered again. With a sweetheart it is only for them. */
export const SWEET=['Sweet talk','For somebody you like'], SWEETS=[
  ['laugh','You have the best laugh on this hill','sweet',{mellow:'Oh. Now I can’t stop smiling.',hyped:'Ha! Wait, now I can’t laugh normally!',dry:'I’ve been saving it for somebody funny.',kind:'That’s the nicest thing I’ve heard all week.',nerd:'Statistically, you’re the one causing it.'}],
  ['chair','I’ll save the next chair for you','sweet',{mellow:'Good. I like quiet rides with you.',hyped:'Yes! Best chair of the day!',dry:'I suppose I could sit there.',kind:'Then I’ll bring the snacks.',nerd:'Eleven minutes to the top. I counted. I’m glad.'}],
  ['here','I was hoping you’d be here today','sweet',{mellow:'I may have stayed a bit longer. Just in case.',hyped:'I was hoping you were hoping!',dry:'What a coincidence. I only checked the door ten times.',kind:'Me too. My day just got better.',nerd:'I noticed you usually come about now.'}],
  ['nervous','I get a bit nervous talking to you','sweet',{mellow:'Me too. Let’s be nervous slowly.',hyped:'Same! My knees are doing a drum solo!',dry:'You hide it well. I walked into a rack.',kind:'Aw. Don’t be. I like talking to you.',nerd:'My words come out in the wrong order as well.'}],
  ['cocoa','Hot chocolate, just the two of us?','sweet',{mellow:'By the window. Yes.',hyped:'YES. Extra marshmallows!',dry:'If you insist. Please insist.',kind:'I’d love that. My treat next time.',nerd:'I know the exact right temperature.'}],
  ['song','That song made me think of you','sweet',{mellow:'Now it’s my favorite song.',hyped:'The loud one? Tell me it’s the loud one!',dry:'I hope it wasn’t the one about the goat.',kind:'Really? I’ll listen to it all the way home.',nerd:'Which part? I need to know which part.'}]];
export const KINDLY=['Aw, thank you. You’re a really good friend. Let’s stay just that, okay?','That’s so sweet of you. I like us as friends, though.','You’re kind. Friends is what I’m good at. Is that all right?'];
// Between the two of you. What is offered and what they say comes from what really happened (social.js).
const SORRY={snake:'Sorry I snaked you',cut:'Sorry I took your turn at that jump',crash:'Sorry I knocked you over',land:'Sorry I landed on you',spray:'Sorry about the snow down your neck',bump:'Sorry I bumped into you',ball:'Sorry about the snowball'};
export const US=['You and them','How things are between you'], DO=['Do something','Together, right now'], BACK='Something else';
export const CROSS=['Oh. It’s you.','Hm. Make it quick.','You’ve got something to say?'], ASK_ME=['What’s on your mind?','So, what’s up?','Go on, your turn.'];
const GOOD=[[-.22,'Not really. You could start with a sorry.'],[-.06,'Getting there. Just give me a bit of room out there.'],[.12,'Sure. We only just met!'],[.5,'Yeah, we’re good. I like having you around.'],[9,'Always. You’re one of my favorite people here.']];
const ACCEPT=['All right. We’re good.','Thanks for saying it. Forgotten.','That’s big of you. Okay.'];

export function usList(who,social,ctx={}){
  const list=[], log=social?.get(who.id)?.log||[], bad=log.findLast(o=>SORRY[o.w]&&!o.even&&!o.by), told=log.findLast(o=>SORRY[o.w]&&!o.even&&o.by), g=social?.gauge(who.id)??0;
  if(bad)list.push(['sorry',SORRY[bad.w],'warm',rand=>{social.did(who.id,'sorry',{name:who.name});return ACCEPT[rand()*ACCEPT.length|0];}]);
  else if(told)list.push(['heard','You heard about me and '+told.by+'?','warm',()=>{social.did(who.id,'sorry',{name:who.name});return 'I did. Thanks for being straight about it. Talk to them too, okay?';}]);
  list.push(['good','Are we good?','chill',()=>GOOD.find(([to])=>g<to)[1]]);
  list.push(['word','What do people say about me?','geek',()=>{const all=(social?.list()||[]).filter(o=>o.id!==who.id), foe=all.find(o=>o.gauge<-.22), pal=all.find(o=>o.gauge>.4);
    return foe?`${foe.name} is still annoyed with you. A sorry goes a long way.`:pal?`${pal.name} talks about you all the time. Good things!`:'Not much yet. Go make some noise out there.';}]);
  list.push(['saw','Did you see me ride today?','send',()=>ctx.trick&&ctx.score>=300?`I saw that ${ctx.trick}. Do it again when I’m filming!`:ctx.falls>=2?'I saw you fall, and I saw you get up. I liked the second part.':ctx.done?`I saw you come off ${ctx.trail||'that run'}. Looking good!`:'Not yet. Go show me something!']);
  if(g>.12)list.push(['thanks','I’m glad I met you','warm',()=>'Hey. Same here. Really.']);
  return list;
}
