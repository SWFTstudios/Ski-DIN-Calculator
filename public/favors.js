/* Helping out: favors people ask on a mountain, jobs at the bottom, and what comes back for it. No DOM and no graphics in here; favorsui.js shows it.
   A favor is somebody at the bottom who asks, and somebody on a trail who waits for it. `kind` is how it goes:
     carry   bring them something            still    bring it without falling, or start over from the top            dig   shovel them out of the snow
   In what people say, {trail} is the trail's name, {who} the one who waits and {me} the one who asks. */
import {dice} from './smalltalk.js';
/* Every mountain has somebody with a small story of their own, in three favors. The first is worth a meal, the second a few dollars, the last a piece of gear. */
const ask=(kind,item,who,say,thanks)=>({kind,item,who,say,thanks});
export const LOCALS={
  steez:{name:'Bunny',about:'Bunny has worked the ticket window for thirty winters. This is the last one.',gear:'superstar',asks:[
    ask('carry','a lift pass','Teo','Teo went up without a pass again. Can you bring it? Somewhere on {trail}.','Oh no. Did Bunny see? Bunny always sees.'),
    ask('still','a slice of cake','Dot','It’s Dot’s birthday. Dot thinks nobody knows. Take this up to {trail}, and please don’t fall on it.','Who told you? Bunny told you. Don’t look at me, it’s the wind.'),
    ask('dig','the old sign','Teo','My first sign from the window is up on {trail}, under the snow. Teo is digging. Help Teo, would you?','There it is. Bunny painted this. Look, it says two dollars a day.')]},
  superstar:{name:'Walt',about:'Walt drives the snowcat at night and never sees anybody ride.',gear:'deepice',asks:[
    ask('carry','a thermos','Marge','Marge forgot the coffee. If Marge has no coffee, nobody has a good day. {trail}, please.','You’re my favorite person. Don’t tell Walt.'),
    ask('carry','a radio','Marge','Marge’s radio is dead, so take mine up to {trail}. I’ll be fine. I’ll sing.','Walt sings on this thing, you know. All night.'),
    ask('dig','the groomer’s flag','Marge','I lost a flag on {trail} last night. Marge is looking. Bring your arms.','Got it! Walt wants you to have something. Walt says you ride the way it should look.')]},
  parkcity:{name:'Odile',about:'Odile is trying to get one whole family onto one chairlift.',gear:'boom',asks:[
    ask('carry','a tiny mitten','Gus','Gus is six. Gus has one mitten. Gus is on {trail}.','That’s mine! I wasn’t cold. I was a little cold.'),
    ask('dig','Gus','Gus','Gus jumped in the deep part of {trail}. On purpose. Would you?','Again! Can we do it again?'),
    ask('carry','a family photo','Grandpa Lou','We finally got the photo. All nine of us! Take it to Grandpa Lou on {trail}.','Look at that. Everybody. Nobody is even crying.')]},
  copper:{name:'Fitz',about:'Fitz fixes the lifts and owes everybody a tool.',gear:'berry',asks:[
    ask('carry','a big wrench','Nadia','I borrowed Nadia’s wrench in November. Can you take it back? {trail}. Say it was you.','It was Fitz. It’s always Fitz.'),
    ask('carry','three small screws','Bo','Bo’s binding fell apart on {trail}. These should fit. Two of them, anyway.','Two fit! That’s better than Fitz usually does.'),
    ask('dig','the toolbox','Nadia','My whole toolbox slid down {trail}. Nadia is standing on it, I think.','Found it. Half of this is mine. Take something, before Fitz lends it out.')]},
  breckenridge:{name:'Pearl',about:'Pearl bakes for the whole ski patrol and trusts no one with the frosting.',gear:'sunset',asks:[
    ask('still','twelve cinnamon rolls','Ansel','Twelve cinnamon rolls for patrol, on {trail}. Twelve. I counted, and I will ask.','Twelve! The last one brought us nine and a story.'),
    ask('carry','a rescue sled strap','Ansel','Ansel left this on my counter. It has frosting on it now. {trail}, quick.','Is that frosting? It’s fine. It’s good frosting.'),
    ask('still','the big cake','Ansel','Somebody they pulled out last winter is coming to say thank you. {trail}. Don’t you dare fall.','That’s the one we dug out. Walking around. Hey, Pearl made this for you too.')]},
  buttermilk:{name:'Cricket',about:'Cricket teaches the smallest skiers and has lost one of their stuffed bears.',gear:'goldlens',asks:[
    ask('carry','a small helmet','Miss Ito','Somebody’s helmet stayed at lunch. Miss Ito has the class on {trail}.','Thank you! Everybody say thank you! Okay, that was very loud.'),
    ask('dig','a stuffed bear','Miss Ito','The bear is somewhere under {trail}. There are tears. Please hurry.','Mister Pancake! Everybody, it’s Mister Pancake!'),
    ask('carry','ten gold stars','Miss Ito','It’s the last day. Every one of them gets a star. {trail}, they’re waiting.','There’s one star left over. They voted. It’s yours.')]},
  mammoth:{name:'Rusty',about:'Rusty measures the snow every morning and nobody believes the number.',gear:'swell',asks:[
    ask('carry','a snow stake','Imani','The stake on {trail} is buried. I need a longer one up there. Imani has the hammer.','A longer one? Again? How much did it snow?'),
    ask('dig','the old stake','Imani','Imani found the top of the old one. Can you get it out? {trail}.','Look at the mark. Rusty was right. I owe Rusty five dollars.'),
    ask('carry','the record book','Imani','It’s a record. Someone else has to sign it, or it doesn’t count. Imani, on {trail}.','Signed. Rusty has waited twenty years for this page.')]},
  keystone:{name:'Hal',about:'Hal lights the lamps for night skiing and is a little bit scared of the dark.',gear:'matinee',asks:[
    ask('carry','a lamp bulb','Juniper','Lamp nine is out on {trail}. Juniper has the ladder. I have the bulb. See the problem?','And there was light. Tell Hal it’s safe now.'),
    ask('carry','a warm hat','Juniper','Juniper is up there with wet hair. On {trail}. In this!','Hal worries. It’s nice, isn’t it? Somebody worrying.'),
    ask('dig','the ladder','Juniper','The ladder fell over and it snowed. {trail}. I’d go, but it’s getting dark.','Got it. Hal climbed up here last night, you know. In the dark. For me.')]},
  bigbear:{name:'Coco',about:'Coco rents out skis and has never once got the same pair back.',gear:'slats',asks:[
    ask('carry','a left ski boot','Dez','Dez walked out with two right boots. On {trail}, by now. Imagine.','I thought my feet had just changed.'),
    ask('dig','a rental ski','Dez','A ski came off on {trail} and went under. Dez is poking around with a pole.','There! Number forty one. Coco cried about this one.'),
    ask('carry','a thank you card','Dez','Dez brought everything back. Clean! Nobody does that. Take this card to {trail}.','A card? From Coco? I’m keeping this forever.')]},
  tremblant:{name:'Margot',about:'Margot plays the accordion in the village and needs an audience.',gear:'sweetheart',asks:[
    ask('carry','sheet music','Luc','Luc plays with me tonight and has the wrong song. {trail}, please, before Luc learns it.','I learned the wrong one already. Beautifully.'),
    ask('still','a pot of soup','Luc','Luc has not eaten. Luc never eats before we play. {trail}, and keep it level.','You carried soup down a mountain? For me? Sit. No, you can’t sit. Thank you.'),
    ask('carry','two front row tickets','Luc','Somebody has to sit in the front row. Take these to {trail}. Luc knows who.','They’re for you. Margot said you’d carry them all the way up without looking.')]},
  ruka:{name:'Eero',about:'Eero has waited eleven nights for the northern lights.',gear:'ridge',asks:[
    ask('carry','a camera battery','Aino','Batteries die in this cold. Aino is on {trail} with the camera and a very cold face.','Quick, in the pocket. Batteries sleep with me now.'),
    ask('still','hot berry juice','Aino','Something hot for Aino. {trail}. If you fall, it freezes before it lands.','My hands can feel things again. Oh, that hurts. Thank you.'),
    ask('dig','the tripod','Aino','The tripod is under the snow on {trail}, and the sky is turning green. Go!','Up, up, up. Look. Eleven nights. Look at it.')]}
};
/* What anybody might need, anywhere. */
export const ASKS={
  pass:ask('carry','a lift pass','','{who} forgot a pass and is on {trail} by now. Can you bring it over for me?','My pass! I didn’t even know. You just saved my day.'),
  buried:ask('dig','a friend','','My buddy {who} went off the side of {trail} and is stuck up to the chest. Can you go help?','I’m okay! I’m okay. I was starting to like it in there.'),
  glove:ask('carry','a glove','','Somebody left one glove at the lift. {who}, I think. Up on {trail}.','I’ve had my hand in my armpit for an hour. Thank you.'),
  fries:ask('still','a paper boat of fries','','{who} ordered fries and then got on the lift. {trail}. Don’t spill them.','They’re still warm? How are they still warm?'),
  tool:ask('carry','a screwdriver','','{who} has a loose binding on {trail} and no tool. Would you?','Quarter turn. Another. There. I was going to walk down.'),
  skis:ask('dig','a lost ski','','{who} lost a ski in the deep stuff on {trail}. Four hands are better than two.','That’s it! I was digging in completely the wrong place.'),
  keys:ask('carry','the van keys','','I’ve got the van keys and {who} has the van. {trail}. It’s a long story.','You are the reason we’re going home tonight.'),
  cocoa:ask('still','two hot chocolates','','{who} is up on {trail} with a cold kid. Two hot chocolates, no falling.','Look, somebody brought us chocolate. On skis! Wave!')
};
const NAMES=['Remy','Sol','Birdie','Cass','Otis','Lark','Mika','Joss','Fern','Dante','Pia','Wes','Noa','Hank','Ivy','Beau'];
/* ---------- what it is worth ---------- */
/* One landing, from nothing for a straight air to 3 for the big ones. */
export function worth(f){
  if(!f)return 0;const turns=Math.abs(f.spun||0)/360, v=turns+1.1*Math.abs(f.flips||0)+(f.grab?.35:0)+(f.kind==='rail'?.4:f.kind==='butter'?.45:0);
  return v<.3?0:v<1.3?1:v<2.4?2:3;
}
export const GAP=60; // game minutes between two favors at one mountain
/* People who saw that. Now and then somebody throws you a dollar, bets you one, or buys you lunch. `at` and `last` are real seconds.
   A bet is won by landing something just as good within a minute. Losing costs nothing: they just keep talking. */
export const TIP_GAP=210, BET=60;
export const CHEERS=[['Yo, that was cool. Here’s a dollar.',1],['Okay, I felt that one. Dollar’s yours.',1],['I said nobody would land that today. Here.',2]], TREATS=['Dude, you stomped that. Food’s on me.','That was so clean I’m buying you lunch.'], BETS=['Bet you a dollar you can’t do that again.','A dollar says that was luck.'];
export const WON='Fine. Fine! Here’s your dollar.';
export function crowd(k,f,at,rand=Math.random,crew=[]){
  const v=worth(f);if(!v)return null;
  if(k.bet&&at<k.bet.till){if(v>=k.bet.v){const who=k.bet.who;k.bet=null;k.last=at;return {who,say:WON,pay:1};}return null;}
  k.bet=null;if(at-(k.last??-150)<TIP_GAP||rand()>[0,.12,.3,.55][v])return null;k.last=at;
  const n=rand(), any=l=>l[Math.floor(rand()*l.length)], who=any(crew.length?crew:NAMES);
  if(n<.4){const [say,pay]=any(CHEERS);return {who,say,pay:Math.min(pay,v)};}
  if(n<.7){k.bet={who,v,till:at+BET};return {who,say:any(BETS),bet:true};}
  return {who,say:any(TREATS),meal:true};
}
/* ---------- favors ---------- */
const STEEZ=['laps','jibline','superpipe'], num=v=>Number.isFinite(+v)&&+v>0?+v:0, obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
/* Which mountain this is for favors: {id, trails}, or null where nobody needs anything. */
export function hillOf(run,course){
  if(STEEZ.includes(run))return {id:'steez',trails:STEEZ};const id=course.mountainOf(run);
  if(!id)return LOCALS[run]?{id:run,trails:[run]}:run==='payday'?{id:'parkcity',trails:[run]}:null;if(!course.RUNS[run]||course.MOUNTAINS.find(m=>m.id===id)?.made)return null;
  const trails=course.trailsOf(id).flatMap(g=>g[1].map(t=>t[0])).filter(r=>!course.RUNS[r]?.open&&course.RUNS[r]?.finish>500);return trails.length?{id,trails}:null;
}
export const askOf=o=>o?.local?LOCALS[o.hill]?.asks[o.part]:ASKS[o?.ask];
// Whatever was saved, made safe to use.
export function favors(o){
  o=obj(o);const on=obj(o.on);
  return {on:askOf(on)&&typeof on.run==='string'&&typeof on.who==='string'?{hill:String(on.hill),local:!!on.local,part:num(on.part),ask:String(on.ask||''),run:on.run,at:Math.min(.8,Math.max(.2,num(on.at)||.5)),side:on.side<0?-1:1,me:String(on.me||''),who:on.who,lost:!!on.lost}:null,
    far:Object.fromEntries(Object.entries(obj(o.far)).filter(([k])=>LOCALS[k]).map(([k,v])=>[k,Math.min(3,Math.floor(num(v)))])),
    n:Math.floor(num(o.n)),next:Object.fromEntries(Object.entries(obj(o.next)).slice(-30).map(([k,v])=>[k,num(v)])),jobs:Object.fromEntries(Object.keys(JOBS).map(k=>[k,Math.floor(num(obj(o.jobs)[k]))])),worked:num(o.worked)};
}
/* Who needs a hand here now: the local's next part, and somebody else. `now` is the game clock in minutes. */
export function asking(c,hill,now){
  if(!hill)return [];const out=[], make=(k,more)=>{const r=dice([...hill.id+k].reduce((h,x)=>Math.imul(h,31)+x.charCodeAt(0)|0,7)), any=l=>l[Math.floor(r()*l.length)];return {hill:hill.id,run:any(hill.trails),at:.35+.4*r(),side:r()<.5?-1:1,lost:false,...more(any)};};
  const L=LOCALS[hill.id], part=c.far[hill.id]||0;if(L&&part<L.asks.length)out.push(make('local'+part,()=>({local:true,part,ask:'',me:L.name,who:L.asks[part].who})));
  if(now>=(c.next[hill.id]||0))out.push(make('any'+c.n,any=>{const me=any(NAMES);return {local:false,part:0,ask:any(Object.keys(ASKS)),me,who:any(NAMES.filter(n=>n!==me))};}));
  return out;
}
export const fill=(t,o,course)=>t.replaceAll('{trail}',nameOf(course,o.run)).replaceAll('{who}',o.who).replaceAll('{me}',o.me);
const HERE={laps:'Steez Mountain',jibline:'the Jib Line',superpipe:'the superpipe'};
export const nameOf=(course,run)=>{if(HERE[run])return HERE[run];const n=course.RUNS[run]?.name||run;return n.includes(' · ')?n.split(' · ').pop():n.split(',')[0];};
/* What you get: {cash}, {meal} or {gear}. It turns with every favor, so it isn't always money. */
export function thanks(c,o,has=()=>false){
  if(o.local){const L=LOCALS[o.hill];if(o.part===2)return has(L.gear)?{cash:15}:{gear:L.gear};return o.part===1?{cash:6}:{meal:1};}
  const dig=askOf(o).kind==='dig';return [{cash:dig?5:3},{meal:1},{cash:dig?6:4}][c.n%3];
}
export function finish(c,now,has){const o=c.on, r=thanks(c,o,has);if(o.local)c.far[o.hill]=o.part+1;else c.next[o.hill]=now+GAP;c.n++;c.on=null;return r;}
/* Where they stand: at the side of the trail, or beside the top of it where the whole mountain is open. Null when this isn't the way there. */
export function waits(o,run,course,long){
  if(course.open){const t=course.spots?.find(t=>t.id===o.run);if(!t)return null;const c=Math.cos(t.base||0), k=Math.sin(t.base||0);return {s:t.s+9*c-3*o.side*k,x:t.x+9*k+3*o.side*c};}
  if(run!==o.run)return null;// Beside the way down, clear of the jumps and rails.
  let s=Math.max(60,Math.min(long-60,long*o.at));const x=s=>o.side*Math.max(1.5,course.half(s)-4.2), blocked=s=>course.features?.some(f=>f.kind!=='roller'&&s>f.s-4&&s<f.s+(f.end||0)+4&&Math.abs(f.x-x(s))<(f.width||f.w||2)/2+1.5);
  for(let i=0;i<30&&blocked(s)&&s<long-50;i++)s+=5;return {s,x:x(s)};
}
/* ---------- jobs at the bottom ---------- */
/* Real work, for real play money. It takes some of the day, and they only need you now and then: `REST` in between, in real milliseconds, whichever job it was. */
export const REST=720e3, HOURS=3;
export const JOBS={
  snack:{at:'Snack stand',name:'Help at the snack stand',how:'People order, you hand it over. Mix nothing up.',most:14},
  lift:{at:'Lift line',name:'Help in the lift line',how:'Look at the pass. Let the right ones on.',most:14}
};
export const wage=(job,good,of)=>of?Math.round(5+(JOBS[job].most-5)*Math.max(0,Math.min(1,good/of))):0;
export const hiring=(c,at)=>at-c.worked>=REST||at<c.worked;
/* The snack stand: who comes, and what they want. */
export const MENU={cocoa:'Cocoa',fries:'Fries',waffle:'Waffle',burger:'Burger',soup:'Soup',cookie:'Cookie'};
export function order(i,rand=Math.random){const n=i<3?1:i<9?2:3, all=Object.keys(MENU), out=[];while(out.length<n)out.push(all[Math.floor(rand()*all.length)]);return out;}
/* The lift line. A pass has a name, the place and a day. `ok` says whether it is good here today, `why` what is wrong with it. */
export const DAYS=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export function ticket(day,place,rand=Math.random){
  const name=NAMES[Math.floor(rand()*NAMES.length)], n=rand(), else_=l=>l[Math.floor(rand()*l.length)];
  if(n<.18)return {name,place,day:'Season',ok:true,why:''};if(n<.58)return {name,place,day,ok:true,why:''};
  if(n<.82)return {name,place,day:else_(DAYS.filter(d=>d!==day)),ok:false,why:'Wrong day'};
  return {name,place:else_(['Pine Bowl','Lake Hill','Old Mill'].filter(p=>p!==place)),day:n<.9?day:'Season',ok:false,why:'Wrong mountain'};
}
