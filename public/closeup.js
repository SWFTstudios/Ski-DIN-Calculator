/* The people at the base from close by. Further off they are simple figures (people.js), which costs next to nothing. The few who are near you get the
   same body, clothes and moving face as you have, and stand, sit, walk, dance and talk with them. basefolk.js still says where everyone is and what
   they do, and hangout.js who shakes your hand. This only turns that into the numbers a rider is made of. */
import {animateRide,gait,spawn} from './freeride.js';
import {gestOf,secsOf} from './gestures.js';
import {deckAt} from './inside.js';
import {lying} from './basefolk.js';
import {moodAt} from './feelings.js';
import {eyeTo,join,standing} from './meet.js';
import {DANCE,DANCES,FOOD,LOUNGE,MUG,SIT,WARM,WAVE} from './lounge.js';
const to=(v,k,by)=>v<k?Math.min(k,v+by):Math.max(k,v-by), wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const NEAR=13, FAR=16, APART=['glide','lift','in','door','rack','throw','pose','photo','build']; // metres, and what people do with skis on, behind a door, or in a way only people.js knows
const HANGS={sit:SIT,eat:SIT,warm:WARM,dance:DANCE,dj:DANCE}, DARK=['#57341f','#7a4c30'], MID=['#a06a45','#c98f68'];
// Haircuts for people on the hill, by hair and by face. Nobody gets a wacky one: those are for players.
const CURLY=[['fade','skinfade','waves','curls','twists','locs','cornrows'],['boxbraids','locs','puffs','afro','pony','braids']], STRAIGHT=[['crop','fade','slick','curtains','mullet','buzz'],['long','wavy','bob','pony','braids','highpony','fringe']];
const TOPS=['hoodie','flannel','hoodie','puffer','shell','anorak','knit'], CAPS=['beanie','pom','ears','cuff','cap'];
/* The rider for somebody dressed by people.js: same colours and height, and always the same face for the same person. */
export function bodyFor(look,seed=0){
  const n=k=>(seed>>>k)%97, of=(l,k)=>l[n(k)%l.length], dark=DARK.includes(look.skin), head=of(dark?['one','four']:MID.includes(look.skin)?['one','four','six','three']:['two','five','three','six'],3);
  const hat=look.helmet?'helmet':of(CAPS,7);
  return {sport:look.sport,cm:Math.round(look.cm),kg:Math.round((look.cm/100)**2*(21+n(5)%5)),head,skin:look.skin,hair:dark||MID.includes(look.skin)?of(['#17110f','#1d1512','#2a1c14'],11):look.hair||of(['#2a1c14','#5a3620','#a5672f','#c9a25e'],11),
    style:of((dark?CURLY:STRAIGHT)[['four','five','six'].includes(head)?1:0],15),hat:hat==='cuff'?'beanie':hat,helmet:look.helmet||look.hat,cut:of(TOPS,9),jacket:look.jacket,second:look.hat,pants:look.pants,mitts:look.gloves,boots:look.boots,hands:look.mug||n(13)%3?'gloves':'bare',
    face:head==='two'||head==='one'&&n(4)%3===0?'beard':'bare',mask:null,eyes:'none',poles:false,lite:'face',...(look.cans?{extras:['phones']}:{}),...look.body};
}
/* Everything about person `p` as the numbers of a rider. `beat` is where the music is, `me` where you stand, `snap` puts them there at once. */
export function act(q,p,dt,{beat=0,y=0,snap=false}={}){
  q.prone=lying(p);q.toss=p.toss||0;q.tossHand=p.tossHand;q.ouch=p.ouch||0;q.ouchAt=p.ouchAt;q.ouchSide=p.ouchSide;q.ouchFront=p.ouchFront;
  const idle=p.meeting||p.with&&p.doing==='walk', doing=idle&&!p.swing?'stand':p.doing, hang=p.swing?DANCE:p.with||p.meeting?(p.h?HANGS[doing]||0:0):doing==='eat'&&!p.h?0:HANGS[doing]||0, slow=snap?1e9:dt;
  Object.assign(q,{foot:true,surface:'snow',s:p.s,x:p.x,y,base:0,turn:p.way,yaw:p.way,v:p.v||0,haul:0});q.sway+=dt*2.8;
  q.time=(q.time||0)+dt;if(q.v>.02)q.stride+=dt*gait(q).beat*Math.min(1,q.v/.2);
  // One thing fades out before the next begins, as it does for you.
  if(q.hang!==hang){q.hangK=to(q.hangK,0,slow*2);if(!q.hangK){q.hang=hang;q.hangH=p.h||0;}}if(q.hang===hang)q.hangK=to(q.hangK,hang?1:0,slow*(hang===SIT?1.3:2));
  if(hang===DANCE){q.hangT=beat+(p.swing?0:(p.one-.5)*.12);const style=p.swing?DANCES.indexOf('Swing dance'):p.doing==='dj'?0:Math.floor(p.one*991+Math.floor(beat/32))%(DANCES.length-1);if(q.style!==style){q.style=style;q.from=q.hangA;q.go=0;}
    q.go=Math.min(1,(q.go||0)+slow*1.4);if(Math.abs(q.from-style)<=1)q.hangA=q.from+(style-q.from)*q.go;else{if(q.go<.5)q.dip=1-2*q.go;else{q.hangA=style;q.dip=2*q.go-1;}q.hangK=Math.min(q.hangK,Math.max(0,q.dip));}}
  const item=p.meeting?0:p.look.plate&&!p.h?FOOD:p.look.mug?MUG:0;if(q.item!==item){q.itemIn=to(q.itemIn,0,slow*4);if(!q.itemIn)q.item=item;}else if(item)q.itemIn=to(q.itemIn,1,slow*3);
  if(q.item)q.sip=Math.max(0,Math.min(1,(Math.sin(q.time*.5+p.one*40)*6-4.7)))*(p.talk?0:1);
  // What the hands say. hangout.js may ask for something (`gest`), otherwise it goes with the talking.
  if(p.gestT>0){if(q.gest!==p.gest&&q.gestT>0&&!p.meeting)q.gestT=0;q.gest=p.gest;q.gestT=p.gestT;q.asked=true;}
  else if(q.asked){q.gest=0;q.gestT=0;q.asked=false;}
  else if(q.gestT>0){q.gestT+=dt/secsOf(q.gest)*(p.meeting?4:1);if(q.gestT>=1){q.gest=0;q.gestT=0;}}
  else if(!p.meeting&&!p.swing&&!snap&&hang!==DANCE&&(q.wait=(q.wait||0)-dt)<0){q.gest=p.hi>0?WAVE:p.laugh?gestOf('laughing'):p.talk?gestOf(p.one<.5?'explaining':'big-story'):0;if(q.gest)q.gestT=1e-3;q.wait=q.gest?2.5+p.one*3:.3;}
  q.say=to(q.say,p.talk?1:0,slow*3);q.mood=moodAt(p.hi>0||p.meeting?'happy':p.laugh?'laughing':p.with?'happy':hang===DANCE?'happy':p.talk?'happy':'calm');
  return q;
}
/* Nobody blocks the view of a camera behind you. Through your own eyes somebody may stand right in front of you, so only who you stand inside is left out. */
export const ownEyes=(cam,x,s)=>Math.hypot(x-cam.x,s-cam.z)<.6;
export const inTheWay=(cam,x,y,s,own)=>own?Math.hypot(x-cam.x,s-cam.z)<.3:Math.hypot(x-cam.x,y+1-cam.y,s-cam.z)<1.1;
/* `make(look)` builds a rider and puts it in the picture, `most()` is how many this device can draw, `cloth(rider,dt)` moves the clothes.
   `ready(rider)` says that the graphics card has every part of it (ready.js). Until then they stay a simple figure, so nobody goes missing or stands there without a head. */
export function makeCloseUp({cam,make,most=()=>3,keep=8,cloth=(r,dt)=>r.cloth(dt),ready=()=>true}){
  const built=new Map();let course=null, wait=0;
  const hide=b=>{b.r.root.visible=false;b.shown=false;};
  function release(r){
    r.shadow?.removeFromParent();
    if(r.dispose)r.dispose();
    else{r.root.removeFromParent();r.root.traverse(o=>{o.geometry?.dispose();o.skeleton?.dispose();});}
  }
  function build(p){
    const b={p,r:make(bodyFor(p.look,p.who?.seed??Math.floor(p.one*1e9))),q:spawn(course,p.s,p.x),shown:false};Object.assign(b.q,LOUNGE,{sway:p.one*30,board:b.r.board});b.r.equip(false);b.r.buckles?.(true);
    b.on={__proto__:course,whole:course,height:(s,x)=>Math.max(course.height(s,x)+(p.up||0),deckAt(course,s,x)??-1e9)};built.set(p,b); // `on` a deck the boards are the ground
    if(built.size>keep){const old=[...built.values()].filter(o=>!o.shown&&o!==b).sort((a,b)=>b.gap-a.gap)[0];if(old){release(old.r);built.delete(old.p);}}
    return b;
  }
  return {
    /* Returns who has a body on this frame. The others are still simple figures. */
    draw(list,dt,{c,me=null,tall=1.75,beat=0,on=true,inFrame=()=>true}={}){
      if(c!==course){this.clear();course=c;}
      const shown=new Set();if(!me||!on){for(const b of built.values())hide(b);return shown;}
      const X=p=>c.centre(p.s)+p.x, near=[];
      for(const p of list){if(APART.includes(p.doing)&&!p.with&&!p.meeting||p.on||p.carry)continue;const b=built.get(p), gap=Math.hypot(p.s-me.s,p.x-me.x);if(b)b.gap=gap;if(gap<(b?.shown?FAR:NEAR))near.push([gap+(inFrame(p)?0:30)-(p.with||p.meeting?100:0)-(b?.shown?1.5:0),p]);}
      near.sort((a,b)=>a[0]-b[0]);near.length=Math.min(near.length,most());wait-=dt;
      // A body takes a moment to make, so it is one at a time, and while you stand still if that can wait.
      const next=wait<0&&dt>0&&near.find(([d,p])=>!built.has(p)&&(d<5||me.v<.4));if(next){build(next[1]);wait=me.v<.4?.16:.4;}
      const you=standing(me,tall,c.centre(me.s));
      const own=ownEyes(cam.position,X(me),me.s);
      for(const [,p] of near){
        const b=built.get(p);if(!b)continue;if(!b.seen||!ready(b.r)){b.seen=true;hide(b);continue;}const {r,q}=b, first=!b.shown;shown.add(p);b.shown=true;
        act(q,p,first?0:dt,{beat,y:b.on.height(p.s,p.x),snap:first});
        const him=standing(q,r.H,c.centre(q.s));q.meet=p.meeting||p.swing?join(him,you)[0]:null;q.eyes=p.with||p.meeting||p.see!=null?eyeTo(him,you):null;
        if(first)r.moved=null;r.root.visible=true;animateRide(q,r,b.on);if(first)r.rest();else if(dt)cloth(r,dt);
        if(inTheWay(cam.position,X(p),q.y,p.s,own))r.root.visible=false;
      }
      for(const b of built.values())if(b.shown&&!shown.has(b.p))hide(b);
      return shown;
    },
    /* Your half of it: whose eyes you look into, and where your hands go. */
    you(me,tall,c){let best=null;for(const b of built.values())if(b.shown&&(b.p.with||b.p.meeting||b.p.swing)&&(!best||b.gap<best.gap))best=b;if(!best||c!==course)return null;const a=standing(me,tall,c.centre(me.s)), him=standing(best.q,best.r.H,c.centre(best.q.s));return {meet:best.p.meeting||best.p.swing?join(a,him)[0]:null,eyes:eyeTo(a,him)};},
    clear(){for(const b of built.values()){hide(b);release(b.r);}built.clear();}, hide(){for(const b of built.values())hide(b);}, get out(){return [...built.values()].filter(b=>b.shown);}
  };
}
