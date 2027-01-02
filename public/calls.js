/* Your phone: who texts and calls, when, and what they want. Also the side challenges and what they pay. No DOM and no graphics in here.
   Everything is one plain object kept with the player, and it goes on in Free Ride as well as in the story. callsui.js shows it. */
import {PHONES,kit} from './phonekit.js';
import {worth} from './favors.js';
export const PEOPLE={pip:'Pip',moss:'Moss',juno:'Juno',tuck:'Tuck',sal:'Sal',dot:'Dot',rook:'Rook',hollis:'Hollis',home:'Home',starter:'Starter',you:'You'}, SHOP='Second Chair';
// The crew have a group chat. You are added to it once each of them has your number.
export const CREW=['pip','moss','juno','tuck'], CHAT='First Chair';
export {PHONES};
export const FIRST='droid', BASIC=['brick','flip']; // the phone you come with, and the two Sal lets you pick from when it breaks
export const GIFT=90, CREDIT=20, // the hat, and how much Sal lets you owe on a phone
  OWN_BEST=1, JOB=25;

/* Side challenges. `live` reads the try going on now, `got` the one just finished. Each mark belongs to a local and pays once.
   After the last one, beating yourself by a twentieth pays a little. */
const press=end=>({unit:' s',live:p=>p.loaded===end&&!p.rail&&p.surface==='snow'?p.pressTime:0,got:e=>e.hold?.end===end?e.hold.time:0});
export const DARES={
  nose:{title:'Longest nose press',how:'On snow. Hold pop, push up, and find the balance.',...press(1),marks:[['juno',2,2],['moss',4,5],['tuck',7,10]]},
  tail:{title:'Longest tail press',how:'On snow. Hold pop, pull back, and find the balance.',...press(-1),marks:[['pip',2,2],['juno',4,5],['moss',7,10]]},
  rail:{title:'Longest slide',how:'Any rail, box or ledge. It counts when you ride away.',unit:' m',live:p=>p.rail?p.slid:0,got:e=>e.feat?.kind==='rail'?e.feat.slid||0:0,marks:[['tuck',6,2],['pip',12,5],['juno',20,10]]},
  air:{title:'Biggest air',how:'Any jump, or out of the pipe. You have to land it.',unit:' s',live:p=>p.surface==='air'?p.airTime:0,got:e=>e.feat?.air||0,marks:[['moss',1.2,2],['tuck',1.7,5],['pip',2.2,10]]}
};
export const says=(k,v)=>v.toFixed(1)+DARES[k].unit;
export const nextMark=(c,k)=>DARES[k].marks[c.dares[k].tier]||null;

/* What happens, in order of how much it matters. `when(c,t)` says it is time. kind: a text waits on your phone, a call rings, a scene plays at the bottom
   of the hill, or anywhere you stand still with `any`. `act` runs once, when you get it.
   A text has `from`, or `in:'crew'` for the group chat, where every line is [who, text]. `replies` are [what you say, what comes back].
   Time of day comes from the game's clock, t={day, hour, now}, with `now` in game minutes. It is null wherever time stands still, and then only beats with
   `clock` wait for it. `hours:[from, to]` are the hours it can come, and `WAIT` is how many game hours a text leaves after the last one, unless it is `soon`.
   A beat with `meet` asks you to come and ride: the first reply says yes. `run` is where, `steps` are [what, how many, does this landing count], and `done`
   is what they write afterwards. These come again and again, the one you had longest ago first. */
const n=c=>c.n, has=(c,id)=>c.got.some(g=>g.id===id);
// Your number is out: you have a phone that works, and the crew paid for it. Somebody who got texts before that was how it went keeps getting them.
export const reach=c=>has(c,'crack')?!c.cracked:c.got.some(g=>beat(g.id).kind==='text');
const air=x=>x.f?.kind==='air', slide=x=>x.f?.kind==='rail', down=x=>x.down, butter=x=>/butter|press/i.test(x.f?.name||'');
export const LATE=4, ON_TIME=5, TOO_LATE=2; // game hours to get a meet-up done, and what it pays
export const BEATS=[
  {id:'crack',kind:'scene',when:c=>n(c).lands>=3&&n(c).runs>=2,act:c=>{c.cracked=true;},pays:GIFT,go:'phones',next:'Pick a phone',lines:[
    ['pip','Yo, is this yours? It flew out of your pocket up there. I skied over it. My bad, bro.','crack'],['juno','That thing is done. You can’t even see who’s calling.'],['pip',`So we passed the hat round. Here’s ${GIFT} bucks, we got you. Go get yourself a new one.`,'hat']]},
  {id:'number',kind:'scene',any:true,when:c=>has(c,'crack')&&!c.cracked&&!c.got.some(g=>beat(g.id).kind==='text'),next:'Nice',lines:[
    ['pip','Oh, that’s a nice one. Give it here a second.','two'],['pip','There. That’s me in there. First name in your phone.'],['pip','I’ll pass your number round. Moss texts like a grandparent. Don’t laugh.']]},
  {id:'crew',kind:'scene',when:c=>n(c).over>0,lines:[['tuck','I watched that film lap back three times.','camera'],['moss','Me too. Nobody rides that hill like that.'],['pip','You’re crew now. Lift line, first chair, every morning. Don’t be late.','lift']]},
  {id:'sponsor',kind:'call',when:c=>c.job==='paid',act:c=>{c.sponsor=SHOP;},lines:[['sal','It’s Sal. I showed your lap to everybody who came in today.','sal'],['sal',`I want you riding for ${SHOP}. Your name goes on the wall, right by the till.`],['sal','Keep doing what you’re doing.']]},
  {id:'hi',kind:'text',from:'pip',soon:true,when:c=>has(c,'number')||!has(c,'crack'),lines:['Testing testing','It’s Pip. Does it work??'],replies:[['It works. Thank you, for real','Don’t thank me, everybody chipped in. Ride with us'],['Who’s this?','The one in the lift line who never shuts up'],['Same time tomorrow?','First chair. Bring snacks']]},
  {id:'new',kind:'text',from:'moss',when:c=>n(c).lands>=7&&!!c.model&&!c.cracked,lines:['New phone who dis','Jk it’s Moss. Pip gave me your number. Send clips'],replies:[['On my way up now','Film it or it didn’t happen'],['How do I save a contact','I have never known']]},
  {id:'seen',kind:'text',from:'sal',when:c=>n(c).lands>=12,lines:[`Hey, Sal here. I run ${SHOP}, the shop by the lift`,'I’ve been seeing you around at the hill. You’ve been crushing it','Just keep doing what you’re doing'],replies:[['Appreciate it, Sal','Any time. I’m watching from the window'],['You need a rider?','Ha. Maybe. Keep landing stuff and we’ll talk']]},
  {id:'dares',kind:'text',from:'juno',when:c=>n(c).lands>=15,lines:['Juno. Pip is handing out your number like candy','Bet you can’t hold a nose press longer than me','Everybody puts in a few bucks. Longest one takes it'],replies:[['You’re on','Look under Side challenges'],['What else is there?','Tail press, longest slide, biggest air. All of us have a mark up']]},
  {id:'tuck',kind:'text',from:'tuck',when:c=>n(c).lands>=20,lines:['It’s Tuck. The one with the camera','I’ve got you on film from today. You don’t look terrible'],replies:[['Send it','When it’s edited. I have standards'],['Not terrible??','That’s the nicest thing I say']]},
  {id:'added',kind:'text',in:'crew',when:c=>met(c).length===CREW.length,note:'Pip added you',lines:[['pip','EVERYBODY SAY HI'],['moss','hi'],['juno','We all know each other, Pip'],['tuck','Welcome. Mute it now, trust me']],replies:[['Hi everybody',[['pip','THEY TALK'],['juno','Pip.']]],['Who named this chat?',[['moss','Pip'],['juno','Pip'],['pip','It’s a good name']]]]},
  {id:'job',kind:'text',from:'sal',when:c=>n(c).lands>=30&&has(c,'seen'),act:c=>{c.job={grabs:[]};},lines:['Got a small job for you',`Land 3 different grabs, any hill you like. There’s ${JOB} bucks in it`],replies:[['On it','That’s what I like to hear']]},
  {id:'paid',kind:'text',from:'sal',when:c=>c.job?.grabs?.length>=3,act:c=>{c.job='paid';},pays:JOB,lines:['Saw all three. Clean',`${JOB} bucks, as promised. I’ll call you`],replies:[['Easy money','Don’t get cocky. Okay, get a little cocky']]},
  {id:'terms',kind:'text',from:'sal',soon:true,when:c=>!!c.sponsor,lines:['Forgot to say. Land something new and there’s a dollar in it. Two or three if it’s big','It’s a small shop'],replies:[['Deal','Don’t spend it all in one place. Spend it here'],['A dollar?','I also have stickers']]},
  {id:'wall',kind:'text',in:'crew',when:c=>!!c.sponsor&&has(c,'added'),lines:[['moss','Anybody been past the shop today'],['tuck','There’s a new name on the wall'],['pip','THERE’S A NEW NAME ON THE WALL']],replies:[['It’s spelled right and everything',[['juno','Don’t get weird about it'],['pip','I’m getting weird about it']]],['We all got there together',[['moss','Okay that’s nice'],['tuck','Screenshotted']]]]},
  // Somebody rings, just to talk. Your answer goes anywhere in the middle, so whatever you say fits what comes next.
  {id:'dial',kind:'call',when:c=>has(c,'added')&&n(c).lands>=34,lines:[['pip','Hello? Oh! It rang. I didn’t think it would actually ring.'],['you',['What’s up, Pip?','Did you mean to call me?']],['pip','Nothing. I just wanted to hear if your phone works.'],['pip','Okay, it works. See you at the lift. Bye. Bye! How do I hang up?']]},
  {id:'brag',kind:'call',when:c=>has(c,'dares')&&Object.keys(DARES).some(k=>DARES[k].marks.slice(0,c.dares[k].tier).some(m=>m[0]==='juno')),lines:[['juno','So you beat my mark.'],['juno','I’m not mad. I’m calling to say I’m not mad.'],['you',['You sound a little mad','Want it back?']],['juno','I’m going back up right now. Don’t answer if I call again.']]},
  {id:'fan',kind:'call',when:c=>has(c,'tuck')&&n(c).lands>=48,lines:[['tuck','It’s Tuck. Are you sitting down?'],['you',['I’m on a chairlift, so yes','Just tell me']],['tuck','Somebody in the lodge saw my video and asked who that was.'],['tuck','I said, that’s my friend. So. Now you know that.']]},
  {id:'lost',kind:'call',when:c=>has(c,'added')&&n(c).lands>=60,lines:[['moss','Hey. Random question. Which lift goes back to the parking lot?'],['you',['None of them, Moss','They all go up. That’s what lifts do']],['moss','That explains a lot.'],['moss','I’m going to walk toward the music. If I’m not back by dark, Pip gets my fries.']]},
  {id:'king',kind:'text',from:'tuck',when:c=>Object.keys(DARES).some(k=>c.dares[k].tier>=3),lines:['You took every mark on the board??','Okay. Now beat yourself'],replies:[['Watch me','I am. That’s the problem']]},
  {id:'jib',kind:'text',from:'moss',hours:[8,17],when:again,meet:{run:'jibline',place:'the Jib Line',steps:[['Slide 3 things',3,slide],['Land a butter',1,butter],['Ride to the bottom',1,down]]},lines:['Yo, meet up. Jib Line','Gotta slide 3 things, butter one, and get to the bottom before my fries are cold'],replies:[['On my way','I’m the one with the fries'],['Not now','More fries for me']],done:['That was a session','The fries were cold. Worth it']},
  {id:'walls',kind:'text',from:'juno',hours:[8,20],when:again,meet:{run:'superpipe',place:'the superpipe',steps:[['Get out of the pipe 3 times',3,x=>!!x.f?.pipe],['Land a grab',1,x=>!!x.f?.grab],['Ride to the bottom',1,down]]},lines:['Pipe. Now','Out of the top 3 times, one grab, then the bottom. I’m counting'],replies:[['Coming','Good. Walls are perfect'],['Later','They won’t be perfect later']],done:['I counted. You’re fine','More than fine. Don’t tell Pip I said that']},
  {id:'camera',kind:'text',from:'tuck',hours:[9,17],when:again,meet:{run:'laps',place:'the top of SWFT Mountain',steps:[['Land 3 tricks off jumps',3,air],['Slide a rail',1,slide],['Ride to the bottom',1,down]]},lines:['Light’s good. Meet me at the top of SWFT Mountain','I need 3 jumps, 1 rail, and you getting to the bottom. That’s the whole shot'],replies:[['On my way','Wear something bright'],['Can’t right now','The sun can’t wait. I’ll ask again']],done:['Got it. All of it','Nobody talk to me, I’m editing']},
  {id:'first',kind:'text',in:'crew',clock:true,hours:[6,10],when:again,meet:{run:'laps',place:'the top of SWFT Mountain',steps:[['Land 3 tricks',3,x=>!!x.f?.name],['Ride to the bottom twice',2,down]]},lines:[['pip','FIRST CHAIR WHO’S UP'],['moss','I’m up. I’m not happy, but I’m up'],['pip','2 laps before it gets busy. 3 tricks. Loser buys breakfast']],replies:[['I’m up',[['pip','LETS GO'],['juno','Why is Pip like this in the morning']]],['Five more minutes',[['tuck','Same'],['pip','Cowards']]]],done:[['pip','BEST MORNING'],['juno','You say that every morning'],['moss','It’s true every morning though']]},
  {id:'night',kind:'text',in:'crew',clock:true,hours:[18,23],when:again,meet:{run:'laps',place:'the top of SWFT Mountain',steps:[['Land 2 spins, 180 or more',2,x=>air(x)&&x.f.spun>=180],['Slide 2 rails',2,slide],['Ride to the bottom',1,down]]},lines:[['juno','Lifts are still running. Night laps?'],['tuck','I’m bringing the big light'],['pip','2 spins, 2 rails, bottom. Then hot chocolate']],replies:[['Be right there',[['moss','Saving you a chair'],['pip','NIGHT CREW']]],['I’m going to bed',[['pip','It’s not even late'],['juno','Let them sleep, Pip']]]],done:[['tuck','That last lap under the light. Wow'],['pip','Hot chocolate is on me'],['juno','Pip has never once paid for hot chocolate']]}
];
export const beat=id=>BEATS.find(b=>b.id===id);
// Whose number you have, out of the crew.
export const met=c=>CREW.filter(k=>c.got.some(g=>beat(g.id).kind==='text'&&beat(g.id).from===k));
// Which chat a message is in, what it says and what comes back, always as [who, text].
export const senderOf=b=>b.from||b.lines[0][0], roomOf=b=>b.in||senderOf(b);
const said=(b,x)=>Array.isArray(x)?x.map(l=>Array.isArray(l)?l:[senderOf(b),l]):[[senderOf(b),x]];
export const linesOf=b=>said(b,b.lines), answerTo=(b,i)=>said(b,b.replies[i][1]), doneOf=b=>said(b,b.done);
// Meet-ups come once the whole crew has your number, one at a time, and leave you a while in between.
function again(c,t){
  const last=c.rest;if(!has(c,'added')||c.plan)return false;if(!last)return true;
  return t&&last.m?t.now-last.m>=REST*60:Date.now()-last.at>=REST*120000;
}
const REST=3, rested=(c,t)=>{c.rest={at:Date.now(),m:t?.now||0};}; // game hours, from the last one asked or done

const count=x=>Number.isFinite(+x)&&+x>0?+x:0, list=x=>Array.isArray(x)?x.filter(v=>typeof v==='string'):[];
// Whatever was saved, made safe to use.
export function calls(o){
  o=o&&typeof o==='object'&&!Array.isArray(o)?o:{};const d=o.dares&&typeof o.dares==='object'?o.dares:{};
  const plan=o.plan&&typeof o.plan==='object'&&beat(o.plan.id)?.meet;
  // Keep first-season memories even after a thread rotates out its older invitations.
  const rides={};for(const id of ['walls','camera','jib']){
    const paid=(Array.isArray(o.got)?o.got:[]).some(g=>g?.id===id&&g.paid>0&&(id!=='camera'||g.paid>=ON_TIME));
    if(o.rides?.[id]===1||paid)rides[id]=1;
  }
  return {rides,got:(Array.isArray(o.got)?o.got:[]).filter(g=>g&&beat(g.id)).map(g=>({id:g.id,at:count(g.at),read:!!g.read,...Number.isInteger(g.reply)&&beat(g.id).replies?.[g.reply]?{reply:g.reply}:{},...count(g.m)?{m:count(g.m),day:count(g.day),hour:count(g.hour)}:{},...beat(g.id).meet&&count(g.paid)?{paid:count(g.paid),told:!!g.told}:{}})),
    rest:o.rest&&typeof o.rest==='object'?{at:count(o.rest.at),m:count(o.rest.m)}:null,
    plan:plan?{id:o.plan.id,m:count(o.plan.m),did:plan.steps.map((s,i)=>Math.min(s[1],Math.floor(count(o.plan.did?.[i]))))}:null,
    n:Object.fromEntries(['runs','lands','slams','over'].map(k=>[k,count(o.n?.[k])])),
    dares:Object.fromEntries(Object.keys(DARES).map(k=>[k,{best:count(d[k]?.best),tier:Math.min(3,Math.floor(count(d[k]?.tier)))}])),
    names:list(o.names).slice(0,300),cracked:!!o.cracked,owes:Math.min(CREDIT,count(o.owes)),model:PHONES[o.model]?o.model:'',kit:kit(o.kit),sponsor:o.sponsor===SHOP?SHOP:'',job:o.job==='paid'?'paid':o.job?{grabs:list(o.job.grabs).slice(0,3)}:null,pin:DARES[o.pin]?o.pin:''};
}
const isNew=g=>!g.read||!!g.paid&&!g.told;
export const unread=(c,room='')=>c.got.filter(g=>isNew(g)&&beat(g.id).kind!=='scene'&&(!room||roomOf(beat(g.id))===room)).length;
const WAIT=.5;
const between=(h,[a,b])=>a<b?h>=a&&h<b:h>=a||h<b;
// The next thing that is due and may happen here. Scenes only play at the bottom, and while you move there are only texts.
// `open` says which hills there are to meet on: the demo has only one.
export function due(c,bottom,t=null,moving=false,open=()=>true){
  const lately=c.got.at(-1)?.m, here=reach(c), can=b=>(b.kind==='text'?here:!moving&&(b.kind==='call'?here:bottom||b.any))&&(!b.clock||t)&&!(t&&b.hours&&!between(t.hour,b.hours))&&!(t&&lately&&b.kind!=='scene'&&!b.soon&&t.now-lately<WAIT*60)&&b.when(c,t);
  const once=BEATS.find(b=>!b.meet&&!has(c,b.id)&&can(b));if(once)return once;
  const age=b=>c.got.findLastIndex(g=>g.id===b.id);return BEATS.filter(b=>b.meet&&open(b.meet.run)&&can(b)).sort((a,b)=>age(a)-age(b))[0]||null;
}
export function get(c,b,pay,t=null){
  if(b.meet){const old=c.got.filter(g=>g.id===b.id);if(old.length>1)c.got.splice(c.got.indexOf(old[0]),1);rested(c,t);} // the last two of each are plenty to look back at
  const g={id:b.id,at:Date.now(),read:b.kind==='scene',...t?{m:t.now,day:t.day,hour:t.hour}:{}};c.got.push(g);b.act?.(c);if(b.pays)pay(b.pays,PEOPLE[senderOf(b)]);return g;
}
// What you answer. Saying yes to a meet-up puts it on, and it is late a few game hours from now.
export function reply(c,g,i,t=null){g.reply=i;const b=beat(g.id);if(b.meet&&i===0)c.plan={id:b.id,m:t?.now||0,did:b.meet.steps.map(()=>0)};}
// What is left of the meet-up: {b, i, text, far, late}.
export function planNow(c,t=null){
  if(!c.plan)return null;const b=beat(c.plan.id), i=b.meet.steps.findIndex((s,k)=>c.plan.did[k]<s[1]), [text,of]=b.meet.steps[i]||b.meet.steps[0];
  return {b,i,text,far:of>1?`${c.plan.did[i]} of ${of}`:'',late:!!t&&!!c.plan.m&&t.now-c.plan.m>LATE*60};
}
// How much Sal has to put in for you to get this phone with what you have. Null when that is more than Sal will, and for a dear one while yours is broken.
export function short(c,model,have){if(c.cracked&&!BASIC.includes(model))return null;const n=Math.max(0,PHONES[model].price-have);return n>(c.owes?0:CREDIT)?null:n;}
// Buy a phone. `spend` is the wallet's, and says no when there isn't enough. Sal can put in the last bit, and takes it back from your first job.
export function buy(c,model,spend,have=Infinity){
  const n=PHONES[model]?short(c,model,have):null;if(n===null||!spend(PHONES[model].price-n,PHONES[model].name))return false;
  if(n)c.owes=n;c.model=model;c.cracked=false;return true;
}
// Act one of the story ends with the same cracked phone and the same hat, so it happens once, there or in Free Ride. False when you had it already.
export function hat(c,pay){if(c.got.some(g=>g.id==='crack'))return false;get(c,beat('crack'),pay);return true;}

/* Watches one rider, once a picture. Gives what just happened: [{dare, value, beat, pay}, {trick, pay}, {step}, {met, pay}]. */
export function makeWatch(c,clock=()=>null){
  let feat=null, hold=null, stats=null, was=false, down=false;
  return (p,run='')=>{
    if(p.stats!==stats){stats=p.stats;feat=p.feat;hold=p.hold;was=p.done;}
    const f=p.feat&&p.feat!==feat?p.feat:null, h=p.hold&&p.hold!==hold?p.hold:null, news=[];feat=p.feat;hold=p.hold;
    const bottom=p.done&&!was;if(bottom)c.n.runs++;was=p.done;
    if(p.tumble>0&&!down&&p.hurt>.25)c.n.slams++;down=p.tumble>0;
    if(f?.name){
      c.n.lands++;if(c.job?.grabs&&f.grab&&!c.job.grabs.includes(f.grab)&&c.job.grabs.length<3)c.job.grabs.push(f.grab);
      if(!c.names.includes(f.name)&&c.names.length<300){c.names.push(f.name);if(c.sponsor)news.push({trick:f.name,pay:Math.max(1,worth(f)),why:SHOP});}
    }
    if(c.plan&&(f?.name||bottom)&&beat(c.plan.id).meet.run===run){
      const b=beat(c.plan.id), steps=b.meet.steps, last=steps.length-1, x={f:f?.name?f:null,down:bottom};
      // The way down is the end of it, so it only counts once the rest is done.
      steps.forEach(([,of,hit],i)=>{if(c.plan.did[i]<of&&(i<last||steps[last][1]>1||c.plan.did.every((d,k)=>k===last||d>=steps[k][1]))&&hit(x)){c.plan.did[i]++;news.push({step:i});}});
      if(c.plan.did.every((d,i)=>d>=steps[i][1])){const t=clock(), pay=planNow(c,t).late?TOO_LATE:ON_TIME, g=c.got.findLast(g=>g.id===b.id);if(g)Object.assign(g,{paid:pay,told:false});
        if(['jib','walls','camera'].includes(b.id)&&(b.id!=='camera'||pay===ON_TIME))(c.rides??={})[b.id]=1;
        c.plan=null;rested(c,t);news.push({met:b.id,pay,why:PEOPLE[senderOf(b)]});}
    }
    if(f||h)for(const [k,d] of Object.entries(DARES)){
      const v=d.got({feat:f,hold:h}), my=c.dares[k], old=my.best;if(!(v>old))continue;my.best=v;
      let pay=0, beaten='';while(my.tier<3&&v>d.marks[my.tier][1]){pay+=d.marks[my.tier][2];beaten=d.marks[my.tier][0];my.tier++;}
      if(!beaten&&my.tier>=3&&v>old*1.05)pay=OWN_BEST;
      if(pay||c.pin===k)news.push({dare:k,value:v,beat:beaten,pay,why:d.title});
    }
    return news;
  };
}
