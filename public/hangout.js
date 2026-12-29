/* Hanging out at the base: what you can do where you stand, doing it, and talking with the people there. No graphics in here. lounge.js has the
   poses, smalltalk.js the people and what they say, basefolk.js where everyone is. You choose everything yourself: a button only shows up when there
   is something in reach, and pushing the stick always gets you up again. */
import {CAN,CHEER,DANCE,DANCES,FIVE,FOOD,LOUNGE,MUG,SIT,TOAST,WARM,WAVE} from './lounge.js';
import {gestOf,secsOf} from './gestures.js';
import {HOLDING,gapFor,meets} from './meet.js';
import {LEVELS,LINES,REST,askThem,asksFor,makeChat} from './smalltalk.js';
import {BACK as ELSE,DO,MOODS} from './talks.js';
import {SAL,makeShopping} from './shopping.js';
import {NUMBER} from './contacts.js';
import * as WALLET from './wallet.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), to=(v,k,by)=>v<k?Math.min(k,v+by):Math.max(k,v-by), wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI;
// What your hands say with each kind of answer.
const SPEAK={joke:'laughing',chill:'shrug',geek:'explaining',send:'yes',warm:'compliment',sweet:'shy-look'};
// And what they do when they hear it.
const HEARS={joke:'laughing',chill:'nod',geek:'explaining',send:'celebrate',warm:'big-smile',sweet:'big-smile'};
// What you can pick from the Gestures card: [what the button says, which one].
export const GESTURES=[['High five','high-five'],['High ten','both-hands'],['Fist bump','fist-bump'],['Handshake','handshake'],['Wave','wave'],['Big wave','big-wave'],['Come over','come-here'],['Look over there','over-there'],['Clap','clapping'],['Stomped it!','celebrate'],['Laugh','laughing'],['No idea','shrug'],['Yes','yes'],['No way','no'],['Bow','bow'],['Shy look','shy-look'],['Wink','wink'],['Arms crossed','arms-crossed'],['Freezing','shivering'],['Oh no','facepalm']];
const REACH={sit:2.1,eat:1.9,warm:1.9,dance:1.6}, NEAR=2.7, LEAVE=4.2, CALL=14, LOOKOUT=45, COUNTER=4.6, LIFT=5, DOOR=3.6, BUNK=1.7;
// What people do back when you do something near them, a moment later.
const BACK={bow:'bow','big-wave':'big-wave','come-here':'nod',clapping:'big-smile',celebrate:'clapping',laughing:'laughing',wink:'big-smile','shy-look':'shy-look','no':'shrug',yes:'nod',facepalm:'laughing',shivering:'blow-hands',shrug:'so-so'};
const SWING=DANCES.indexOf('Swing dance');
const FULL=100;
export const DONE=[.42,.8,1.05]; // how brown a marshmallow is once it is warm, golden and burnt
export const toastName=k=>k<DONE[0]?'pale':k<DONE[1]?'golden':k<DONE[2]?'very dark':'burnt';
// What the stalls sell: [name, dollars, energy it gives back]. Hot chocolate is free, so nobody is ever stuck.
export const FOODS={TACOS:['tacos',4,30],WAFFLES:['waffle',3,25],BURGERS:['burger',5,40],RAMEN:['ramen',5,35],PIZZA:['pizza',4,35]}, COCOA=['hot chocolate',0,8], MALLOW=4;
/* How often you tap until it is gone: a snack two bites, a meal three, a can one go. A cup is sips, or two quick taps for all of it. */
export const BITES={snack:2,meal:3,cup:4,can:1}, TWICE=.5, TAKES={bite:.85,sip:1.05,all:1.9};
const kindOf=(item,meal)=>item===MUG?'cup':item===CAN?'can':meal?.[3]||(meal?.[0]==='waffle'?'snack':'meal');
// The friend who becomes your crew gives you this. It is not for sale.
export const GIFT='gear:crew';

/* `P` is the rider, `place()` gives {base,folk} (baseview.js) or null where there is nothing to do, `haul` puts the skis down, `mates()` lists friends
   riding with you as [{s,x,gest,name}], `about()` says what is going on (see makeChat) and `lift()` opens the map. `door` is the lodge door near you (makeDoor in inside.js). */
export function makeHangout({P,place,friends,haul,mates=()=>[],about=()=>({}),lift=null,shop=null,door=null,height=()=>P.y,size=()=>1.75,room:den=()=>null,rand=Math.random}){
  // Set from outside: `shelf` is what the shop knows (hub.js), `phones` and `buyPhone` sell phones (callsui.js), `scene(who)` is a part of the story someone tells, or null.
  // `work(job)` starts a job at the counter or the lift (favorsui.js), or gives null when they don't need anybody.
  // `bunk()` gives what lying down does, or null while time stands still (clockui.js), and `social` is what is between you and everybody (social.js).
  // `needs` is what people want right now (needs.js), and `contacts` whose number you have (contacts.js).
  const more={shelf:null,phones:null,buyPhone:null,scene:null,bunk:null,work:null,vend:null,social:null,needs:null,contacts:null,over:false}, goods=makeShopping({P,room:den,rand,shelf:()=>more.shelf?.()||null,phones:()=>more.phones?.()||null,buyPhone:id=>!!more.buyPhone?.(id)});
  const ME={doing:'me',one:0,late:0}; // holds your seat, so nobody else takes it
  let spot=null, seated=null, want=null, at=null, up=false, eased=false, still=0, crowd=null, move=0, next=null, bites=0, sipAt=-1, takes=1, more_=0, all=false, tapAt=-9, talk=null, came=0, clapped=-9, clock=0, facing=null, meal=null, date=null, meet=null, calling=null, look_=0;
  const quiet=new Map(), waved=new Map(), gave=new Map();
  const say=(msg,ttl=2)=>Object.assign(P,{msg,ttl}), here=()=>P.foot&&!P.tumble&&!P.seated&&!P.crawling&&!(P.seat>0)&&!P.hop?place():null;
  const far=o=>Math.hypot(o.s-P.s,o.x-P.x), room=()=>place()?.folk;
  const fire=()=>!!(spot&&P.hangK>.9&&/ fire /.test(spot.group||''));
  const awake=p=>p.who&&!['in','glide','lift','door'].includes(p.doing);
  const free=()=>{if(spot?.who===ME)spot.who=null;spot=null;seated=null;};
  function take(o){free();spot=o;o.who=ME;seated=o.i;}
  function stop(){part();uncall();want=null;at=null;up=false;free();Object.assign(P,LOUNGE);bites=0;sipAt=-1;more_=0;all=false;next=null;meal=null;drop();close();goods.close();}
  function close(){if(talk)talk.p.with=false;talk=null;}
  function stand(){if(P.hang&&!up){up=true;close();part();}else if(want){want=null;at=null;free();}}

  /* ---------- what is in reach ---------- */
  function near(){
    const v=here(), list=[];if(!v||P.fix||goods.open)return list;const {base,folk}=v;
    if(P.item===TOAST&&P.itemIn>.9)list.push({id:'hand',rank:8,icon:'eat',label:P.itemK<.12?'Put it back':`Eat it, ${toastName(P.itemK)}`,run:eat});
    else if(P.item&&P.item!==TOAST&&next===null){const kind=kindOf(P.item,meal), left=BITES[kind]-bites;list.push({id:'hand',rank:8,icon:kind==='cup'||kind==='can'?'drink':'eat',label:kind==='can'?'Drink it':kind==='cup'?'Take a sip':'Take a bite',left,run:tap});}
    const who=nearest(folk);
    if(P.hang===DANCE&&!up&&!meet){const o=partner(folk,p=>!p.h&&far(p)<4);if(o)list.push({rank:5,icon:'dance',label:`Swing dance with ${o.who.name}`,run:()=>{move=SWING;join_(o,'swing');}});}
    if(P.hang===DANCE&&!up){list.push({rank:5,icon:'dance',label:'Next move',run:()=>{part();move=(move+1)%DANCES.length;say(DANCES[move],1.3);}});}
    if(who)list.push({rank:4,icon:'talk',label:'Talk to '+who.who.name,run:()=>open(who)});
    if(P.hang){if(fire()&&!P.item)list.unshift({rank:5,icon:'fire',label:'Toast a marshmallow',run:()=>hold(TOAST)});return list;}
    if(want||door?.busy)return list;
    const seats=folk.spots.filter(o=>REACH[o.do]&&!(o.y>.6)&&!(o.do==='eat'&&!o.h)&&(!o.who||o.who===ME)&&far(o)<REACH[o.do]).sort((a,b)=>far(a)-far(b)), kinds=new Set();
    for(const o of seats){const kind=o.do==='eat'?'sit':o.do;if(kinds.has(kind))continue;kinds.add(kind);
      list.push({rank:2.5,icon:kind==='dance'?'dance':kind==='warm'?'fire':'sit',label:kind==='dance'?'Dance':kind==='warm'?'Warm your hands':/ fire /.test(o.group)?'Sit by the fire':'Sit down',run:()=>{want={hang:kind==='dance'?DANCE:kind==='warm'?WARM:SIT,o};}});}
    if(more.vend&&!P.item&&base.pieces?.some(o=>o.kind==='vending'&&far(o)<2.2))list.unshift({rank:5,icon:'can',label:'Look at the vending machine',run:()=>more.vend()});
    if(!P.item){const c=folk.spots.filter(o=>o.do==='serve'&&!/ (shop|till) /.test(o.group)&&far(o)<COUNTER).sort((a,b)=>far(a)-far(b))[0];
      if(c){const food=FOODS[base.pieces?.[+/(\d+)( \w)?$/.exec(c.group)?.[1]]?.food], hi=()=>{if(c.who)c.who.hi=.9;}, order=[{rank:5,icon:'drink',label:'Hot chocolate, free',run:()=>{meal=COCOA;hold(MUG);hi();say('Tap to sip, tap twice to chug',2.6);}}];
        const treat=food&&WALLET.meals()>0;if(food){const buy={rank:5,icon:'eat',label:treat?`Get ${food[0]}, on a friend`:`Get ${food[0]}, $${food[1]}`,run:()=>{if(!(treat&&WALLET.treated())&&!WALLET.spend(food[1],food[0]))return say(`You have $${WALLET.cash()}. Hot chocolate is free`,2.6);meal=food;hold(FOOD);hi();say(kindOf(FOOD,food)==='snack'?'Two bites and it is gone':'Three bites and it is gone',2);}};!treat&&WALLET.cash()<food[1]?order.push(buy):order.unshift(buy);}
        const help=more.work?.('snack');if(help)order.push({rank:3,icon:'work',label:'Help at the snack stand',run:help});list.unshift(...order);}}
    // The shop is a counter in the room, or the lodge door where there is no room behind it.
    if(shop&&folk.spots.some(o=>o.do==='serve'&&/ shop /.test(o.group)&&far(o)<DOOR||!door?.room&&o.do==='door'&&/ lodge /.test(o.group)&&far(o)<DOOR))list.unshift({rank:6,icon:'shop',label:'Look round the gear shop',run:shop});
    list.unshift(...goods.offers().map(o=>({rank:6,icon:'shop',...o})));if(door)list.unshift(...door.offers().map(o=>({rank:6,icon:'door',...o})));
    if(!P.item&&folk.spots.some(o=>o.do==='rest'&&far(o)<BUNK)){const rest=more.bunk?.();if(rest)list.unshift({rank:6,icon:'rest',label:'Rest in your bunk',run:rest});}
    if(lift&&folk.spots.some(o=>o.do==='lift'&&far(o)<LIFT)){list.push({rank:4,icon:'lift',label:'Take the lift',run:lift});const help=more.work?.('lift');if(help)list.push({rank:3,icon:'work',label:'Help in the lift line',run:help});}
    return list;
  }
  function nearest(folk){let best=null, d=NEAR;for(const p of folk.folk){if(!awake(p))continue;const f=far(p)-(friends.level(p.who.id)>1?.5:0);if(f<d){d=f;best=p;}}return best;}

  /* ---------- in your hand ---------- */
  function hold(n){next=n;if(!P.item)P.itemK=0;bites=0;sipAt=-1;more_=0;all=false;}
  /* One tap is one bite or sip, and a tap while you chew counts too. A second quick tap on a drink means all of it, and a can is always all of it. */
  function tap(){
    const kind=kindOf(P.item,meal), left=BITES[kind]-bites, drink=kind==='cup'||kind==='can', twice=drink&&clock-tapAt<TWICE;tapAt=clock;
    if(kind==='can'||twice&&left>0){if(!all&&(sipAt<0||kind==='cup')){all=true;more_=0;if(sipAt<0)sip();else takes=Math.max(sipAt,.4)+TAKES.all-.4;}return;}
    if(all||left<1)return;if(sipAt<0&&P.itemIn>.9)sip();else more_=Math.min(left-(sipAt<0?0:1),more_+1);
  }
  function sip(){sipAt=0;takes=all?TAKES.all:[MUG,CAN].includes(P.item)?TAKES.sip:TAKES.bite;}
  // Something from elsewhere, a vending machine say, that has been paid for already.
  function serve({name,energy=0,kind='snack'}={}){
    if(!name||P.item||next||!P.foot||P.haul)return false;meal=[name,0,energy,kind];hold(kind==='can'?CAN:kind==='cup'?MUG:FOOD);
    say(kind==='can'?'One tap and it is gone':kind==='cup'?'Tap to sip, tap twice to chug':kind==='snack'?'Two bites and it is gone':'Three bites and it is gone',2.2);return true;
  }
  const give=()=>{meal=null;sipAt=-1;P.sip=0;more_=0;all=false;next=0;};
  function eat(){
    if(P.itemK<.12){next=0;return;}
    const k=P.itemK, name=toastName(k), good=name==='golden';all=true;sip();takes=1.4;say(good?'Golden all the way round. Perfect.':name==='pale'?'Warm, but still pale':name==='burnt'?'Burnt! Crunchy, though':'A bit dark. Still good',2);
    // People around the fire notice a good one.
    const g=good&&spot&&room()?.folk.filter(p=>awake(p)&&p.spot?.group===spot.group&&p.doing!=='walk')||[];
    if(g.length){const p=g.find(p=>friends.get(p.who.id))||g[0];p.hi=1;p.laugh=true;if(friends.get(p.who.id))friends.add(p.who,1);}
  }

  /* ---------- talking ---------- */
  const mine=()=>P.item&&next===null&&P.itemIn>.5?P.item===TOAST?toastName(P.itemK)==='golden'?'marshmallow':'':(meal||COCOA)[0]:'';
  // A place for two: round a fire, or on the dance floor.
  const pair=(folk,what)=>{const by=new Map();for(const o of folk.spots)if(!o.y&&!o.who&&(what==='dance'?o.do==='dance':o.do==='sit'&&/ fire /.test(o.group||''))&&far(o)<90){if(!by.has(o.g))by.set(o.g,[]);by.get(o.g).push(o);}return [...by.values()].filter(g=>g.length>1).map(g=>g.sort((a,b)=>far(a)-far(b))).sort((a,b)=>far(a[0])-far(b[0]))[0];};
  function asks(p){const folk=room();if(!folk||!P.foot)return [];const fresh=!((gave.get(p.who.id)??-99)>clock-REST);return asksFor(p.who,friends,{gift:fresh&&mine(),fire:!P.hang&&!!pair(folk,'sit'),floor:!P.hang&&!!pair(folk,'dance'),number:!!more.contacts?.can(p.who)});}
  // You do something for somebody: it fills up what they need (needs.js), and just the right thing at the right moment brings you closer.
  const helps=(who,what)=>{if(who.staff||!more.needs?.give(who.id,what))return '';friends.add(who,2);return `Just what ${who.name} needed`;};
  const wares=was=>was==='hot chocolate'?'cocoa':was==='marshmallow'?was:'eat', DOES={gift:()=>wares(mine()),sit:()=>'sit',dance:()=>'dance'};
  function swapped(who){more.contacts.add(who);talk.note=`${who.name} is in your phone now`;talk.p.hi=1.2;return NUMBER.yes[rand()*NUMBER.yes.length|0];}
  // The first time someone becomes your crew they have something for you.
  function welcome(who,before){if(before<3&&friends.level(who.id)===3&&!WALLET.owns(GIFT)){WALLET.own(GIFT);return 'Hey, and this is for you. We all wear one. It is the crew beanie, and you are crew now.';}return '';}
  const BEANIE='New in your wardrobe: Crew beanie';
  function ask(what){
    const p=talk.p, who=p.who, was=mine(), before=friends.level(who.id);if(what==='number'){talk.line=swapped(who);gesture('yes');return turn_();}
    talk.line=askThem(who,friends,what,was);put([]);talk.left=5;talk.heart=!!friends.get(who.id)?.heart;p.hi=1.2;talk.note='';
    if(what==='gift'){talk.note=helps(who,wares(was));gave.set(who.id,clock);give();p.look.mug=p.cup;}
    const more=welcome(who,before);if(more){talk.line+='\n'+more;talk.note=BEANIE;}talk.level=friends.level(who.id);
    if(what==='heart'&&talk.heart)talk.note=`${who.name} is your sweetheart now`;
    if(what==='sit'||what==='dance'){const two=pair(room(),what)||[], [yours,seat]=two;drop();p.with=false;if(seat&&room().go(p,seat)){yours.who=ME;date={p,yours,g:seat.g,what,till:clock+90};p.left=Infinity;quiet.set(who.id,clock+REST);talk.left=2.5;}else{p.with=true;talk.line='They are all taken right now. Later?';turn_();}}
    else turn_();
  }
  // `moves` is what you can pick: [what the button says, what it does, its mood, a few words more]. The card shows them in this order.
  function put(moves){talk.moves=moves;talk.answers=moves.map(m=>m[0]);talk.tags=moves.map(m=>[m[2]||'',m[3]||'']);}
  function open(p,hello=''){
    close();if(tell(p))return;const chat=makeChat(p.who,friends,{board:P.board,energy:WALLET.energy(),...about()},rand,{social:more.social,rest:(quiet.get(p.who.id)||0)>clock}), o=chat.say();p.with=true;p.hi=friends.level(p.who.id)>1?1.2:0;
    if(P.hang!==DANCE&&!P.hang)P.v=0;talk={p,chat,you:'',line:o?.line||(chat.cross()?chat.hello():chat.ask()),answers:[],level:chat.level,left:Infinity,note:'',heart:!!friends.get(p.who.id)?.heart,said:0};if(hello)talk.line=hello+'\n'+talk.line;
    o?theirs(o):turn_();
  }
  // They brought something up: one answer of every mood.
  const theirs=o=>{put(o.answers.map((a,i)=>[a,()=>heard(a,talk.chat.pick(i)),o.kinds[i]]));talk.left=Infinity;};
  // Your turn: what do you want to talk about? `YOURS` seconds without an answer and they get on with their day.
  const YOURS=60;
  function turn_(){const t=talk, own=t.chat.subjects().map(([id,name,hint])=>[name,()=>about_(id),'',hint]), more=asks(t.p).length;if(more)own.push([DO[0],doing,'',DO[1]]);put(own);t.left=own.length?YOURS:5;}
  function doing(){put([...asks(talk.p).map(a=>[a[1],()=>{talk.you=a[0]==='number'?NUMBER.ask:a[1];ask(a[0]);},'',DOES[a[0]]&&more.needs?.fits(talk.p.who.id,DOES[a[0]]())?'Just what they want':'']),[ELSE,turn_]]);talk.left=YOURS;}
  function about_(id){const l=talk.chat.about(id);if(!l.length)return turn_();put([...l.map(q=>[q.say,()=>heard(q.say,talk.chat.put(id,q.key),id),q.kind]),[ELSE,turn_]]);talk.left=YOURS;}
  /* Company does them good, and a joke makes them laugh. */
  let needed='';const helped=(who,r)=>!!(needed=helps(who,r.kind==='joke'?'joke':'talk'));
  // Somebody who likes you wants to swap numbers, once in a chat at the most.
  function offered(t,who,r,busy){
    if(busy||t.offered||r.no||!more.contacts?.can(who)||!(r.up>=2||t.said>=2&&rand()<.45))return false;t.offered=true;const ask=NUMBER.offer[rand()*NUMBER.offer.length|0];t.line+='\n'+ask;
    put([[NUMBER.take,()=>{t.you=NUMBER.take;t.line=swapped(who);turn_();},'warm'],[NUMBER.later,()=>{t.you=NUMBER.later;t.line=NUMBER.fine;t.note='';turn_();},'chill']]);t.left=YOURS;return true;
  }
  // What they say back, and what comes next. After every second question of yours they bring up something themselves.
  function heard(you,r,id=''){
    if(!r)return turn_();const t=talk, who=t.p.who, more=welcome(who,r.up?r.up-1:3);gesture(SPEAK[r.kind]);t.you=you;setTimeout_(.5,()=>{const p=t.p;if(!(p.gestT>0)&&!p.meeting&&!p.staff){p.gest=gestOf(r.no?'nod':HEARS[r.kind]);p.gestT=1e-3;}});t.line=r.line;if(++t.said>=3)quiet.set(who.id,clock+REST);
    t.level=friends.level(who.id);t.note=r.up?r.up===1?`You have met ${who.name}`:r.up===2?`${who.name} is your friend now`:`${who.name} is part of your crew now`:r.plus>1?'They liked that':'';
    if(r.plus>1)t.p.laugh=r.kind==='joke';if(r.up>1)t.p.hi=1.4;if(helped(who,r)&&!t.note)t.note=needed;if(more){t.line+='\n'+more;t.note=BEANIE;}
    if(offered(t,who,r,more))return;if(!id)return turn_();t.asked=(t.asked||0)+1;const o=!more&&t.asked%2===0&&t.chat.say();if(o){t.line+='\n'+o.line;theirs(o);}else about_(id);
  }
  /* You tapped on somebody: you want to talk to them. Close by it starts at once. Otherwise they come over to you, or, if they are sitting, working or
     in a line, they wave and it starts when you get to them. Nothing walks you there. It works on skis too, once you have stopped. */
  const still_=()=>!P.foot&&P.v<1.4&&P.surface==='snow'&&!P.tumble&&!P.seated&&!P.crawling&&!(P.seat>0)?place():null;
  function call(p,range=CALL,hello=''){
    if(!awake(p)||!(here()||still_())||P.fix||want||meet||goods.open||door?.busy||talk?.p===p)return false;uncall();if(far(p)<NEAR){open(p);return true;}
    const o=p.spot?.do, comes=!p.h&&!p.staff&&!p.on&&!p.carry&&!p.swing&&!p.meeting&&!(p.up>.1)&&!['queue','lift','door'].includes(o)&&far(p)<range, path=comes&&room().way.path([p.s,p.x],[P.s,P.x]);
    close();p.hi=1.4;calling={p,hello,path:path||null,range:Math.max(30,range+8),till:clock+(path?Math.max(18,range*1.2):30)};if(path){p.meeting=true;if(p.doing!=='walk')p.doing='stand';}say(path?`${p.who.name} is coming over`:`Go over to ${p.who.name} to talk`,2.4);return true;
  }
  function uncall(){if(calling?.path){calling.p.meeting=false;calling.p.v=0;}calling=null;}
  function coming(dt){
    const {p,path}=calling, d=far(p);if(clock>calling.till||!awake(p)||p.fell>0||d>calling.range)return uncall();
    if(d<(path?1.5:NEAR)&&P.v<1.4){const {hello}=calling;uncall();if(path)p.left=Math.min(p.left,6);open(p,hello);return;}
    if(!path)return;while(path.length&&Math.hypot(path[0][0]-p.s,path[0][1]-p.x)<.4)path.shift();
    const to=path.length>1||d>4&&path.length?path[0]:[P.s,P.x], a=to[0]-p.s, b=to[1]-p.x, off=wrap(Math.atan2(b,a)-p.way), go=Math.min(Math.abs(off)>1.1?.4:1.5,Math.hypot(a,b)/dt)*dt;p.way+=off*(1-Math.exp(-7*dt));
    const [s,x]=room().way.free(p.s+Math.cos(p.way)*go,p.x+Math.sin(p.way)*go), went=Math.hypot(s-p.s,x-p.x);p.s=s;p.x=x;p.v=went/dt;p.stride+=went;
  }
  // The clock of a talk: too far, too long or off again, and it is over.
  function talking(dt){talk.left-=dt;if(far(talk.p)>LEAVE||talk.left<0||P.v>1.4)close();else talk.p.saying=talk.answers.length?1:0;}
  // Nobody takes the place next to them while they wait for you.
  const drop=()=>{if(date?.yours.who===ME&&date.yours!==spot)date.yours.who=null;date=null;};
  /* A scene: {line, answers:[[what you say, what they say back, run?], …]}. It comes from the story, or from SAL at the till. */
  function tell(p){
    const sc=more.scene?.(p.who)||(p.who.id==='sal'?SAL(WALLET.cash(),P.board):null);if(!sc?.line)return false;p.with=true;P.v=0;
    talk={p,scene:sc,line:sc.line,answers:(sc.answers||[]).map(a=>a[0]),level:friends.level(p.who.id),left:Infinity,note:'',heart:false};return true;
  }
  function reply(i){const a=talk.scene.answers[i], left=talk.scene.answers.filter(o=>o!==a), t=talk;gesture('yes');a[2]?.();if(talk!==t)return true;t.scene={answers:a[2]?[]:left};t.you=a[0];t.line=a[1]||'';t.answers=t.scene.answers.map(o=>o[0]);t.left=t.answers.length?Infinity:6;if(!t.line)close();return true;}
  function answer(i){
    if(goods.open)return goods.answer(i);if(!talk||!talk.answers[i])return false;if(talk.scene)return reply(i);talk.moves[i][1]();return true;
  }
  // One gesture from start to end. Nothing starts while another is going.
  function gesture(id){if(P.gestT>0||!P.foot||door?.busy||meet&&meet.g!=='swing')return false;const g=id==='high-five'?FIVE:gestOf(id), folk=room();
    if(meets(g)&&!mates().some(m=>far(m)<2.2)){const p=folk&&!P.hang&&!P.item&&!P.fix&&partner(folk,p=>!p.h&&far(p)<3.2);if(p)return join_(p,g);}
    else if(folk&&BACK[id]){const p=partner(folk,p=>far(p)<4.5);if(p)setTimeout_(.7+rand()*.4,()=>{if(!(p.gestT>0)&&!p.meeting){p.gest=gestOf(BACK[id]);p.gestT=1e-3;}});}
    if(g===FIVE){P.gest=FIVE;P.gestT=1e-3;return true;}P.gest=id==='wave'?WAVE:gestOf(id);P.gestT=P.gest?1e-3:0;return !!P.gest;}
  /* Hands that meet. The other person comes up to the right distance and turns to you, you turn to them, and only then both of you start, so the hands
     arrive together (meet.js, closeup.js). `g` is the gesture, or 'swing' to dance hand in hand for as long as you like. */
  const partner=(folk,ok)=>folk.folk.filter(p=>awake(p)&&!p.staff&&!p.on&&!p.carry&&!p.swing&&ok(p)&&Math.abs((p.up||0))<.1).sort((a,b)=>(b===talk?.p)-(a===talk?.p)||far(a)-far(b))[0];
  function join_(p,g){part();meet={p,g,left:4,on:false,home:[p.s,p.x]};p.meeting=true;p.gest=p.gestT=0;return true;}
  function part(){if(!meet)return;const {p}=meet;p.meeting=p.swing=false;p.gest=p.gestT=0;p.v=0;meet=null;}
  function meeting(dt,push){
    const {p,g}=meet, swing=g==='swing', gap=(swing?HOLDING.gap*(size()+p.look.cm/100):gapFor(g,size(),p.look.cm/100)), face=(P.base||0)+P.turn, ds=p.s-P.s, dx=p.x-P.x, d=Math.hypot(ds,dx);
    if(push>.5||P.tumble||P.fix||!P.foot||swing&&(P.hang!==DANCE||up)||!awake(p)||d>6)return part();
    // In front of you, by the shorter way, or a bit to the side if a table or a wall is there.
    if(meet.way===undefined){const w=d<.05?face:Math.atan2(dx,ds);meet.way=[0,.5,-.5,1,-1,1.6,-1.6].map(o=>w+o).find(w=>!room()?.way.inside(P.s+Math.cos(w)*gap,P.x+Math.sin(w)*gap,-.2))??w;}
    const way=swing?face:meet.way, s=P.s+Math.cos(way)*gap, x=P.x+Math.sin(way)*gap, a=s-p.s, b=x-p.x, off=Math.hypot(a,b), home=Math.atan2(P.x-p.x,P.s-p.s);
    if(!meet.on){if((meet.left-=dt)<0||room()?.way.inside(s,x,-.2)){const near=p;part();near.hi=1.2;return;}}
    const go=Math.min(off,(off>.5?1.35:.25+2.2*off)*dt);if(off>1e-5){p.s+=a/off*go;p.x+=b/off*go;}p.v=dt?go/dt:0;if(p.v<.05)p.v=0;p.stride+=go;
    p.way+=wrap((off>.7&&d>1.2?Math.atan2(b,a):home)-p.way)*(1-Math.exp(-9*dt));
    const mine=wrap(Math.atan2(p.x-P.x,p.s-P.s)-face);
    if(!meet.on&&off<.03&&Math.abs(wrap(home-p.way))<.12&&Math.abs(mine)<.15){meet.on=true;p.v=0;if(swing){p.swing=true;p.meeting=false;}else{P.gest=p.gest=g;P.gestT=p.gestT=1e-3;}}
    else if(meet.on&&!swing){p.gestT=P.gestT;if(!(P.gestT>0)){const who=p.who, first=!((gave.get('hi'+who.id)??-99)>clock-REST);part();if(first){gave.set('hi'+who.id,clock);friends.add(who,1);helps(who,'five');}}}
  }
  function greet(){
    if(meet||P.gestT>0||!P.foot||door?.busy)return;const m=mates().find(m=>far(m)<2.2), p=room()?.folk.filter(p=>awake(p)&&far(p)<9).sort((a,b)=>far(a)-far(b))[0], five=m||p&&far(p)<1.9&&friends.level(p.who.id)>1;
    if(five&&!m&&!P.hang&&!P.item&&!P.fix&&!p.h&&!p.staff&&!p.on&&!(p.up>.1)){join_(p,FIVE);return;}P.gest=five?FIVE:P.hang===DANCE?CHEER:WAVE;P.gestT=1e-3;facing=five?m||p:null;if(p&&!m)setTimeout_(.35,()=>{p.hi=1.3;});
  }
  const later=[], setTimeout_=(t,run)=>later.push({t:clock+t,run});

  /* ---------- every frame, right after the walk ---------- */
  function step(dt){
    if(!(dt>0))return;clock+=dt;for(let i=later.length;i--;)if(later[i].t<clock)later.splice(i,1)[0].run();
    if(!here()&&(talk||calling)&&!P.hang&&!want&&still_()){if(calling)coming(dt);if(talk)talking(dt);return;}
    const v=here(), folk=v?.folk;if(!v&&calling)uncall();
    if(!v||at&&!P.hang&&!want){if(P.hang||P.item||want||talk||spot)stop();at=null;if(!v)return;}
    if(P.hang&&!spot||spot&&!P.hang&&!want&&P.hangK)stop(); // put somewhere else meanwhile
    if(up===false&&spot&&!P.hang&&!want)free();
    // The crowd was set out again (another device step, or another hour): keep your seat.
    if(crowd!==folk){crowd=folk;date=null;meet=null;if(calling&&!folk.folk.includes(calling.p))uncall();close();if(spot){const o=folk.spots[seated];if(o&&Math.hypot(o.s-spot.s,o.x-spot.x)<.01){if(o.who&&o.who!==ME)folk.away(o.who);spot=o;o.who=ME;}}}
    const push=Math.hypot(P.move||0,P.gas||0);if(push<.3)still+=dt;else if(push>.5&&still>.12&&(P.hang||want)){stand();still=0;}
    if(want){
      if(P.haul||P.fix){if(P.haul&&!P.fix)haul(P);at=null;}
      else if(want.o.who&&want.o.who!==ME)want=null;
      else{ // the last two steps to the seat
        if(!at){take(want.o);at={s:P.s,x:P.x};}
        const ds=spot.s-at.s, dx=spot.x-at.x, d=Math.hypot(ds,dx), go=Math.min(d,1.4*dt);if(d>1e-6){at.s+=ds/d*go;at.x+=dx/d*go;}
        const way=d>.35?Math.atan2(dx,ds):spot.way, off=wrap(way-(P.base||0)-P.turn);P.turn+=off*(1-Math.exp(-7*dt));P.v=d>.05?1.4:0;P.stride+=d>.05?dt*5.7:0;
        if(d<.03&&Math.abs(off)<.12){P.hang=want.hang;P.hangH=spot.h||0;P.hangT=Math.floor(P.hangT||0);P.hangA=move;want=null;up=false;came=clock+4+rand()*4;}
      }
    }
    if(P.hang&&!want){
      P.hangK=to(P.hangK,up?0:1,dt/(P.hang===SIT?.75:.5));P.v=0;P.turn+=wrap(spot.way-(P.base||0)-P.turn)*(1-Math.exp(-6*dt));
      if(P.hang===DANCE){P.hangT+=dt/(v.base.beat||.5);P.hangA=to(P.hangA,move,dt*Math.max(3,Math.abs(move-P.hangA)>1.01?20:0));}
      if(up&&!P.hangK){P.hang=0;up=false;at=null;free();}
    }
    if(at){P.s=at.s;P.x=at.x;P.y=height(at.s,at.x);P.yaw=P.turn;}
    else if(!P.hang&&!door?.busy){const [s,x]=door?.hold(P.s,P.x)||folk.way.free(P.s,P.x);if(s!==P.s||x!==P.x){P.s=s;P.x=x;P.y=height(s,x);}} // round the houses, tables and fires
    // What you hold. It changes only while the hand is empty.
    if(next!==null){P.itemIn=to(P.itemIn,0,dt*4);if(!P.itemIn){P.item=next;P.itemK=0;next=null;}}else if(P.item)P.itemIn=to(P.itemIn,1,dt*3);
    if(sipAt<0&&(more_>0||all)&&P.item&&P.itemIn>.9&&next===null){if(!all)more_--;sip();}
    if(sipAt>=0&&P.item){sipAt+=dt;P.sip=clamp(Math.min(sipAt/.28,(takes-sipAt)/.28));const kind=kindOf(P.item,meal), whole=BITES[kind];
      if(P.item!==TOAST)P.itemK=to(P.itemK,all?1:(bites+1)/whole,dt*(all?.6:1)); // it gets less while it is at your mouth
      if(sipAt>=takes){P.sip=0;sipAt=-1;bites=all?whole:bites+1;
        if(P.item===TOAST||bites>=whole){const m=P.item===TOAST?MALLOW:(meal||COCOA)[2], had=WALLET.energy(), wet=P.item===MUG||P.item===CAN;meal=null;more_=0;all=false;if(m)WALLET.eat(m);if(P.item!==TOAST||had<FULL)say(!m||had>=FULL?wet?'All gone. That was good':'That hit the spot':`Energy ${Math.round(WALLET.energy())} of ${FULL}`,1.8);next=0;}}}
    if(P.item===TOAST&&next===null&&sipAt<0){if(fire()){const was=toastName(P.itemK);P.itemK=Math.min(1.3,P.itemK+dt/17);const now=toastName(P.itemK);if(now!==was)say(now==='golden'?'Turning golden':now==='burnt'?'It is on fire!':'Getting dark',1.4);}else if(!P.hang)next=0;}
    if(P.gestT>0){P.gestT+=dt/secsOf(P.gest);if(P.gestT>=1){P.gestT=0;P.gest=0;}
      if(P.gest===FIVE&&clock-clapped>2&&P.gestT>.3)for(const m of mates())if(m.gest===FIVE&&far(m)<2.4){clapped=clock;say(`High five, ${m.name}!`,1.6);break;}}
    goods.step(dt,push);if(meet)meeting(dt,push);
    // Friends wave when they see you, and come over when you sit down.
    for(const p of folk.folk){if(!awake(p)||friends.level(p.who.id)<2)continue;const d=far(p);if(d<11&&!((waved.get(p.who.id)||-99)>clock-90)){waved.set(p.who.id,clock);p.hi=1.6;}}
    if(came&&clock>came&&P.hang&&P.hang!==DANCE){came=0;
      const seat=folk.spots.filter(o=>o.group===spot.group&&!o.who&&(o.do==='sit'||o.do==='warm'||o.do==='eat')).sort((a,b)=>far(a)-far(b))[0], p=seat&&folk.folk.filter(p=>awake(p)&&!p.staff&&!p.with&&p.spot?.group!==spot.group&&friends.level(p.who.id)>=2&&far(p)<60).sort((a,b)=>(friends.get(b.who.id).heart?1e6:0)+friends.get(b.who.id).p-(friends.get(a.who.id).heart?1e6:0)-friends.get(a.who.id).p)[0];
      if(p&&folk.go(p,seat)){say(`${p.who.name} comes over to join you`,2);came=clock+25;}}
    if(!P.hang)came=0;
    // You wrote that you would come by: whoever waits for you sees you, and comes over.
    if(more.contacts&&!talk&&!calling&&!meet&&!want&&!P.hang&&still>.6&&clock>look_){look_=clock+1.5;const id=more.contacts.waiting, p=id&&folk.folk.find(p=>p.who?.id===id&&awake(p)&&!p.with);if(p&&far(p)<LOOKOUT&&call(p,LOOKOUT,NUMBER.came[rand()*NUMBER.came.length|0])){more.contacts.met();friends.add(p.who,1);}}
    // Someone you asked along waits for you there, and likes that you came.
    if(date){const d=date;if(clock>d.till||!awake(d.p)){d.p.left=Math.min(d.p.left,3);drop();}else if(d.p.doing!=='walk'){d.p.left=Math.max(d.p.left,6);if(P.hang&&P.hangK>.9&&spot?.g===d.g){const was=friends.level(d.p.who.id);friends.add(d.p.who,2,{did:d.what});const just=helps(d.p.who,d.what);d.p.hi=1.4;d.p.laugh=true;d.p.left=60;drop();came=0;say(d.what==='dance'?`${d.p.who.name} is dancing with you`:`${d.p.who.name} is happy you came`,2);if(just)say(just,2.4);if(welcome(d.p.who,was))say(`${d.p.who.name} gives you a crew beanie. It is in your wardrobe`,3);}}}
    if(!P.gestT)facing=null;const o=meet?.p||talk?.p||calling?.p||facing;if(o&&!P.hang&&!want&&push<.3){P.turn+=wrap(Math.atan2(o.x-P.x,o.s-P.s)-(P.base||0)-P.turn)*(1-Math.exp(-5*dt));P.yaw=P.turn;} // face whoever you talk to, or high five
    if(calling)coming(dt);if(talk)talking(dt);
  }
  return Object.defineProperties(more,Object.getOwnPropertyDescriptors({step,stand,greet,gesture,call,serve,give,get beside(){const v=still_();return v&&!talk&&!calling?nearest(v.folk):null;},get holding(){return P.item||next?P.item===TOAST||next===TOAST?'marshmallow':(meal||COCOA)[0]:'';},get calling(){return calling?.p||null;},get folk(){return (here()||still_())?.folk.folk.filter(awake)||[];},place,answer,close(){goods.close();close();},stop,goods,get teller(){return talk?.scene?talk.p:null;}, get partner(){return talk?.p||null;}, blocked:(s,x)=>!!room()?.way.inside(s,x,.25),offers:()=>talk?[]:near(),
    get busy(){return !!(P.hang||want);}, lines:LINES, get on(){return !!here();}, get there(){return !!place();}, get dancing(){return P.hang===DANCE;}, get meeting(){return meet?.p||null;}, get five(){return mates().some(m=>far(m)<2.2);},
    // What is on the card: who is talking, how well you know them, what they say and what you can answer.
    get talk(){return goods.card||talk&&{name:talk.p.who.name,level:talk.level,levelName:talk.heart?'Sweetheart':LEVELS[talk.level][1],heart:talk.heart,mood:talk.chat&&!talk.p.who.staff?MOODS[talk.chat.mood][1]:'',you:talk.you||'',line:talk.line,answers:talk.answers,tags:talk.tags||[],over:more.over&&talk.line.length<300,note:talk.note,needs:talk.chat&&!talk.p.who.staff&&more.needs?{of:more.needs.of(talk.p.who.id),want:more.needs.want(talk.p.who.id)}:null,cup:talk.p.cup};}}));
}
