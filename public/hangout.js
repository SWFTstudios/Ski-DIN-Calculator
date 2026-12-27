/* Hanging out at the base: what you can do where you stand, doing it, and talking with the people there. No graphics in here. lounge.js has the
   poses, smalltalk.js the people and what they say, basefolk.js where everyone is. You choose everything yourself: a button only shows up when there
   is something in reach, and pushing the stick always gets you up again. */
import {CHEER,DANCE,DANCES,FIVE,FOOD,LOUNGE,MUG,SIT,TOAST,WARM,WAVE} from './lounge.js';
import {LEVELS,LINES,REST,makeChat} from './smalltalk.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), to=(v,k,by)=>v<k?Math.min(k,v+by):Math.max(k,v-by), wrap=a=>a-Math.round(a/(2*Math.PI))*2*Math.PI;
const REACH={sit:2.1,eat:1.9,warm:1.9,dance:1.6}, NEAR=2.7, LEAVE=4.2, COUNTER=4.6, LIFT=5;
export const DONE=[.42,.8,1.05]; // how brown a marshmallow is once it is warm, golden and burnt
export const toastName=k=>k<DONE[0]?'pale':k<DONE[1]?'golden':k<DONE[2]?'very dark':'burnt';
const FOODS={TACOS:'tacos',WAFFLES:'a waffle',BURGERS:'a burger',RAMEN:'ramen',PIZZA:'pizza'};

/* `P` is the rider, `place()` gives {base,folk} (baseview.js) or null where there is nothing to do, `haul` puts the skis down, `mates()` lists friends
   riding with you as [{s,x,gest,name}], `about()` says what is going on (see makeChat) and `lift()` opens the map. */
export function makeHangout({P,place,friends,haul,mates=()=>[],about=()=>({}),lift=null,height=()=>P.y,rand=Math.random}){
  const ME={doing:'me',one:0,late:0}; // holds your seat, so nobody else takes it
  let spot=null, seated=null, want=null, at=null, up=false, eased=false, still=0, crowd=null, move=0, next=null, bites=0, sipAt=-1, talk=null, came=0, clapped=-9, clock=0, facing=null;
  const quiet=new Map(), waved=new Map();
  const say=(msg,ttl=2)=>Object.assign(P,{msg,ttl}), here=()=>P.foot&&!P.tumble&&!P.seated&&!P.crawling&&!(P.seat>0)&&!P.hop?place():null;
  const far=o=>Math.hypot(o.s-P.s,o.x-P.x), room=()=>place()?.folk;
  const fire=()=>!!(spot&&P.hangK>.9&&/ fire /.test(spot.group||''));
  const awake=p=>p.who&&!['in','glide','lift','door'].includes(p.doing);
  const free=()=>{if(spot?.who===ME)spot.who=null;spot=null;seated=null;};
  function take(o){free();spot=o;o.who=ME;seated=o.i;}
  function stop(){want=null;at=null;up=false;free();Object.assign(P,LOUNGE);bites=0;sipAt=-1;next=null;close();}
  function close(){if(talk)talk.p.with=false;talk=null;}
  function stand(){if(P.hang&&!up){up=true;close();}else if(want){want=null;at=null;free();}}

  /* ---------- what is in reach ---------- */
  function near(){
    const v=here(), list=[];if(!v||P.fix)return list;const {base,folk}=v;
    if(P.item===TOAST&&P.itemIn>.9)list.push({label:P.itemK<.12?'Put it back':`Eat it, ${toastName(P.itemK)}`,run:eat});
    else if(P.item&&P.itemIn>.9&&sipAt<0)list.push({label:P.item===MUG?'Take a sip':'Take a bite',run:()=>{sipAt=0;}});
    const who=nearest(folk);
    if(P.hang===DANCE&&!up){list.push({label:'Next move',run:()=>{move=(move+1)%DANCES.length;say(DANCES[move],1.3);}});}
    if(who)list.push({label:'Talk to '+who.who.name,run:()=>open(who)});
    if(P.hang){if(fire()&&!P.item)list.unshift({label:'Toast a marshmallow',run:()=>hold(TOAST)});return list;}
    if(want)return list;
    const seats=folk.spots.filter(o=>REACH[o.do]&&!o.y&&!(o.do==='eat'&&!o.h)&&(!o.who||o.who===ME)&&far(o)<REACH[o.do]).sort((a,b)=>far(a)-far(b)), kinds=new Set();
    for(const o of seats){const kind=o.do==='eat'?'sit':o.do;if(kinds.has(kind))continue;kinds.add(kind);
      list.push({label:kind==='dance'?'Dance':kind==='warm'?'Warm your hands':/ fire /.test(o.group)?'Sit by the fire':'Sit down',run:()=>{want={hang:kind==='dance'?DANCE:kind==='warm'?WARM:SIT,o};}});}
    if(!P.item){const c=folk.spots.filter(o=>o.do==='serve'&&far(o)<COUNTER).sort((a,b)=>far(a)-far(b))[0];
      if(c){const food=FOODS[base.pieces?.[+/(\d+)( \w)?$/.exec(c.group)?.[1]]?.food];list.unshift({label:food?'Get '+food:'Get a hot chocolate',run:()=>{hold(food?FOOD:MUG);const p=c.who;if(p)p.hi=.9;say(food?'Careful, it is hot':'Hot chocolate, on the house',1.8);}});}}
    if(lift&&folk.spots.some(o=>o.do==='lift'&&far(o)<LIFT))list.push({label:'Take the lift',run:lift});
    return list;
  }
  function nearest(folk){let best=null, d=NEAR;for(const p of folk.folk){if(!awake(p)||(quiet.get(p.who.id)||0)>clock)continue;const f=far(p)-(friends.level(p.who.id)>1?.5:0);if(f<d){d=f;best=p;}}return best;}

  /* ---------- in your hand ---------- */
  function hold(n){next=n;if(!P.item)P.itemK=0;bites=0;sipAt=-1;}
  function eat(){
    if(P.itemK<.12){next=0;return;}
    const k=P.itemK, name=toastName(k), good=name==='golden';sipAt=0;bites=9;say(good?'Golden all the way round. Perfect.':name==='pale'?'Warm, but still pale':name==='burnt'?'Burnt! Crunchy, though':'A bit dark. Still good',2);
    // People around the fire notice a good one.
    const g=good&&spot&&room()?.folk.filter(p=>awake(p)&&p.spot?.group===spot.group&&p.doing!=='walk')||[];
    if(g.length){const p=g.find(p=>friends.get(p.who.id))||g[0];p.hi=1;p.laugh=true;if(friends.get(p.who.id))friends.add(p.who,1);}
  }

  /* ---------- talking ---------- */
  function open(p){
    close();const chat=makeChat(p.who,friends,{board:P.board,...about()},rand), o=chat.say();p.with=true;p.hi=friends.level(p.who.id)>1?1.2:0;
    if(P.hang!==DANCE&&!P.hang)P.v=0;talk={p,chat,line:o.line,answers:o.answers,level:chat.level,left:Infinity,note:''};
  }
  function answer(i){
    if(!talk||!talk.answers[i])return false;const r=talk.chat.pick(i), o=talk.chat.say();if(!r)return false;
    talk.level=friends.level(talk.p.who.id);talk.note=r.up?r.up===1?`You have met ${talk.p.who.name}`:r.up===2?`${talk.p.who.name} is your friend now`:`${talk.p.who.name} is part of your crew now`:r.plus>1?'They liked that':'';
    if(r.plus>1)talk.p.laugh=r.kind==='joke';if(r.up>1)talk.p.hi=1.4;
    talk.line=o?`${r.line}\n${o.line}`:`${r.line}\n${talk.chat.bye()}`;talk.answers=o?.answers||[];
    if(!o){talk.left=5;quiet.set(talk.p.who.id,clock+REST);}
    return true;
  }
  function greet(){
    if(P.gestT>0||!P.foot)return;const m=mates().find(m=>far(m)<2.2), p=room()?.folk.filter(p=>awake(p)&&far(p)<9).sort((a,b)=>far(a)-far(b))[0], five=m||p&&far(p)<1.9&&friends.level(p.who.id)>1;
    P.gest=five?FIVE:P.hang===DANCE?CHEER:WAVE;P.gestT=1e-3;facing=five?m||p:null;if(p&&!m)setTimeout_(.35,()=>{p.hi=1.3;});
  }
  const later=[], setTimeout_=(t,run)=>later.push({t:clock+t,run});

  /* ---------- every frame, right after the walk ---------- */
  function step(dt){
    if(!(dt>0))return;clock+=dt;for(let i=later.length;i--;)if(later[i].t<clock)later.splice(i,1)[0].run();
    const v=here(), folk=v?.folk;
    if(!v||at&&!P.hang&&!want){if(P.hang||P.item||want||talk||spot)stop();at=null;if(!v)return;}
    if(P.hang&&!spot||spot&&!P.hang&&!want&&P.hangK)stop(); // put somewhere else meanwhile
    if(up===false&&spot&&!P.hang&&!want)free();
    // The crowd was set out again (another device step, or another hour): keep your seat.
    if(crowd!==folk){crowd=folk;close();if(spot){const o=folk.spots[seated];if(o&&Math.hypot(o.s-spot.s,o.x-spot.x)<.01){if(o.who&&o.who!==ME)folk.away(o.who);spot=o;o.who=ME;}}}
    const push=Math.hypot(P.move||0,P.gas||0);if(push<.3)still+=dt;else if(push>.5&&still>.12&&(P.hang||want)){stand();still=0;}
    if(want){
      if(P.haul||P.fix){if(P.haul&&!P.fix)haul(P);at=null;}
      else if(want.o.who&&want.o.who!==ME)want=null;
      else{ // the last two steps to the seat
        if(!at){take(want.o);at={s:P.s,x:P.x};}
        const ds=spot.s-at.s, dx=spot.x-at.x, d=Math.hypot(ds,dx), go=Math.min(d,1.5*dt);if(d>1e-6){at.s+=ds/d*go;at.x+=dx/d*go;}
        const way=d>.35?Math.atan2(dx,ds):spot.way, off=wrap(way-(P.base||0)-P.turn);P.turn+=off*(1-Math.exp(-7*dt));P.v=d>.05?1.2:0;P.stride+=d>.05?dt*5:0;
        if(d<.03&&Math.abs(off)<.12){P.hang=want.hang;P.hangH=spot.h||0;P.hangT=Math.floor(P.hangT||0);P.hangA=move;want=null;up=false;came=clock+4+rand()*4;}
      }
    }
    if(P.hang&&!want){
      P.hangK=to(P.hangK,up?0:1,dt/(P.hang===SIT?.75:.5));P.v=0;P.turn+=wrap(spot.way-(P.base||0)-P.turn)*(1-Math.exp(-6*dt));
      if(P.hang===DANCE){P.hangT+=dt/(v.base.beat||.5);P.hangA=to(P.hangA,move,dt*3);}
      if(up&&!P.hangK){P.hang=0;up=false;at=null;free();}
    }
    if(at){P.s=at.s;P.x=at.x;P.y=height(at.s,at.x);P.yaw=P.turn;}
    else if(!P.hang){const [s,x]=folk.way.free(P.s,P.x);if(s!==P.s||x!==P.x){P.s=s;P.x=x;P.y=height(s,x);}} // round the houses, tables and fires
    // What you hold. It changes only while the hand is empty.
    if(next!==null){P.itemIn=to(P.itemIn,0,dt*4);if(!P.itemIn){P.item=next;P.itemK=0;next=null;}}else if(P.item)P.itemIn=to(P.itemIn,1,dt*3);
    if(sipAt>=0){sipAt+=dt;P.sip=clamp(Math.min(sipAt/.5,(1.7-sipAt)/.5));if(sipAt>1.7){P.sip=0;sipAt=-1;if(++bites>=(P.item===MUG?5:4)){if(P.item!==TOAST)say(P.item===MUG?'All gone. That was good':'That hit the spot',1.6);next=0;}}}
    if(P.item===TOAST&&next===null&&sipAt<0){if(fire()){const was=toastName(P.itemK);P.itemK=Math.min(1.3,P.itemK+dt/17);const now=toastName(P.itemK);if(now!==was)say(now==='golden'?'Turning golden':now==='burnt'?'It is on fire!':'Getting dark',1.4);}else if(!P.hang)next=0;}
    if(P.gestT>0){P.gestT+=dt/1.15;if(P.gestT>=1){P.gestT=0;P.gest=0;}
      if(P.gest===FIVE&&clock-clapped>2&&P.gestT>.3)for(const m of mates())if(m.gest===FIVE&&far(m)<2.4){clapped=clock;say(`High five, ${m.name}!`,1.6);break;}}
    // Friends wave when they see you, and come over when you sit down.
    for(const p of folk.folk){if(!awake(p)||friends.level(p.who.id)<2)continue;const d=far(p);if(d<11&&!((waved.get(p.who.id)||-99)>clock-90)){waved.set(p.who.id,clock);p.hi=1.6;}}
    if(came&&clock>came&&P.hang&&P.hang!==DANCE){came=0;
      const seat=folk.spots.filter(o=>o.group===spot.group&&!o.who&&(o.do==='sit'||o.do==='warm'||o.do==='eat')).sort((a,b)=>far(a)-far(b))[0], p=seat&&folk.folk.filter(p=>awake(p)&&!p.staff&&!p.with&&p.spot?.group!==spot.group&&friends.level(p.who.id)>=2&&far(p)<60).sort((a,b)=>friends.get(b.who.id).p-friends.get(a.who.id).p)[0];
      if(p&&folk.go(p,seat)){say(`${p.who.name} comes over to join you`,2);came=clock+25;}}
    if(!P.hang)came=0;
    if(!P.gestT)facing=null;const o=talk?.p||facing;if(o&&!P.hang&&!want&&push<.3){P.turn+=wrap(Math.atan2(o.x-P.x,o.s-P.s)-(P.base||0)-P.turn)*(1-Math.exp(-5*dt));P.yaw=P.turn;} // face whoever you talk to, or high five
    if(talk){talk.left-=dt;if(far(talk.p)>LEAVE||talk.left<0||P.v>1.4)close();else talk.p.saying=talk.answers.length?1:0;}
  }
  return {step,stand,greet,place,answer,close,stop,offers:()=>talk?[]:near(),
    get busy(){return !!(P.hang||want);}, lines:LINES, get on(){return !!here();}, get there(){return !!place();}, get dancing(){return P.hang===DANCE;}, get five(){return mates().some(m=>far(m)<2.2);},
    // What is on the card: who is talking, how well you know them, what they say and what you can answer.
    get talk(){return talk&&{name:talk.p.who.name,level:talk.level,levelName:LEVELS[talk.level][1],line:talk.line,answers:talk.answers,note:talk.note,cup:talk.p.cup};}};
}
