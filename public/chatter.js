/* What people on the hill say in speech bubbles, all written here by hand. Short, friendly even when cross, and fine for children.
   {trail}, {trick}, {event} and {who} are filled in. Every line is a whole sentence, so it can be translated (docs/languages.md). */
export const SAY={
  hey:['Hey there!','Nice day for it!','Morning!'],
  yo:['Yo, what’s up?','Hey, it’s you! What’s up?','Yo! Good to see you out here.'],
  ages:['Hey, haven’t seen you in a while!','Look who’s back! It’s been days.','There you are! Where have you been?'],
  best:['There’s my favorite person!','Best day already, you’re here!','Yes! Ride with us!'],
  wary:['Oh. Hey.','Just give me some room, okay?'],
  cold:['Not talking to you right now.','Hmph.'],
  left:['On your left!','Coming by on your left!'], right:['On your right!','Coming by on your right!'],
  watch:['Watch out!','Whoa, whoa, whoa!','Heads up!'],
  // Right after it happens.
  snake:['Hey! You just snaked me!','Whoa! That was my line!','Look uphill first, please!'],
  cut:['Hey! I was lined up for that jump!','Come on, I was about to hit that!'],
  brush:['It’s all right. It happens.','No worries. Just look uphill next time.','Ah, brush it off. We’re good.'],
  bump:['Oof! Careful!','Hey, room for two here!','Sorry! Or wait, was that you?'],
  crash:['Ow! What was that?','Watch where you’re going!','You wiped me out!'],
  land:['You landed on me!','I was just sitting here!','Did you just fall out of the sky?'],
  spray:['Hey! Snow down my neck!','Brrr! Thanks a lot!'],
  mine:['Sorry! My fault!','Oh no, are you okay? Sorry!'], // they ran into you
  nice:['Yes! That was sick!','Whoa, nice one!','Do that again!','Clean!'],
  niceOf:['Nice {trick}!','That {trick} was so smooth!'],
  down:['You okay?','Shake it off!','That looked worse than it was, right?'],
  help:['Thanks for stopping. You’re all right.','You waited! That’s kind of you.'],
  // Another day.
  soreOf:{snake:['I remember when you snaked me on {trail}.','You’re the one who snaked me on {trail}!'],cut:['I remember that jump on {trail}. It was my turn.','You cut me off at the jump on {trail}.'],crash:['You knocked me over on {trail}. I still feel it.','Oh, it’s you. You wiped me out on {trail}.'],
    land:['You landed on me on {trail}! Who does that?','I still look up before I sit down, because of you.'],spray:['I still have snow in my jacket from you.'],bump:['Try not to bump into me this time.'],ball:['I haven’t forgotten that snowball.']},
  told:{snake:['{who} told me you snaked them.'],cut:['{who} says you cut them off at a jump.'],crash:['{who} told me you knocked them over.'],land:['{who} says you landed on them. Really?']},
  fondOf:{nice:['I keep telling people about your {trick}.','That {trick} of yours was so good!'],help:['You stopped for me when I crashed. I remember that.'],beat:['You were great at {event}. No hard feelings!','Good win at {event}! I want a rematch.'],lost:['Good contest at {event}! That was close.','You rode so well at {event}. That was fun.']},
  // Snowballs.
  why:{snake:['That’s for snaking me on {trail}!','Because you snaked me on {trail}!'],cut:['That’s for my jump on {trail}!'],crash:['That’s for knocking me over on {trail}!'],land:['That’s for landing on me!'],spray:['You sprayed me first!'],bump:['You bumped me first!'],ball:['You started it!'],
    told:['That one is from {who}!'],fun:['Snowball fight!','Got you!','Hahaha! Right on the jacket!','You looked too dry!']},
  hit:['Hey! Who threw that?','Oh, it’s on!','Good shot!','Ha! Okay, you got me!'], hitCold:['Hey! What was that for?','Seriously?'], back:['Now you!','Here, have one back!'], missed:['Missed me!','Not even close!'],
  even:['Okay, now we’re even.','Good. All square again.'], sorry:['All right. We’re good.','Thanks for saying it. Forgotten.'], sorryHot:['Hm. Okay. Just look uphill next time.']
};
export const any=(l,rand=Math.random)=>l[rand()*l.length|0];
// Fills a line in. Without a word for something it takes another line that doesn't need it, or none.
export function line(list,words={},rand=Math.random){
  const fit=(list||[]).filter(t=>[...t.matchAll(/\{(\w+)\}/g)].every(m=>words[m[1]]));return fit.length?any(fit,rand).replace(/\{(\w+)\}/g,(m,k)=>words[k]):'';
}
// What they remember, in their words. `o` is from the list social.js keeps.
export const words=o=>({trail:o?.at,trick:o?.of,event:o?.of,who:o?.by});
export const memory=(o,rand)=>!o?'':line(o.by?SAY.told[o.w]:SAY.soreOf[o.w]||SAY.fondOf[o.w],words(o),rand);
export const reason=(o,rand)=>line(o?o.by?SAY.why.told:SAY.why[o.w]||SAY.why.fun:SAY.why.fun,words(o),rand);
