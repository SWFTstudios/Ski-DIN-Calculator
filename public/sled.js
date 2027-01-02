/* The snowmobile. On an open mountain you ride it off piste and through the backcountry, with your skis or board strapped on behind you. No graphics in
   here: the machine is drawn by sledview.js. docs/snowmobiles.md says how it plays and where the numbers come from.
   It is ridden by somebody on foot: `p.foot` stays true, and `p.sled` goes from 0 to 1 as you climb on. Everything else is plain numbers on the rider too,
   so friends and replays see it by themselves. Nothing in here steers for you. */
import {send} from './sledcall.js';
const pi=Math.PI, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,k)=>a+(b-a)*k, ease=t=>{t=clamp(t);return t*t*(3-2*t);}, wrap=a=>a-2*pi*Math.round(a/(2*pi)), follow=(v,to,rate,dt)=>v+(to-v)*(1-Math.exp(-rate*dt));
/* sled: how far you are onto it, 1 is riding. sledV: speed along the machine, below zero backwards. sledSlip: speed sideways, to its left.
   sledGas and sledSteer: the thumb and the handlebars. sledP, sledR: nose up and left side up, in radians. sledAir: seconds off the snow.
   sledLean: how far you lean to the left. sledS, sledX, sledW: where yours is parked and which way it points, all 0 while there is none or you are on it. flung: thrown off. */
export const SLED={sled:0,sledV:0,sledSlip:0,sledGas:0,sledSteer:0,sledP:0,sledR:0,sledAir:0,sledLean:0,sledS:0,sledX:0,sledW:0,flung:0,sledY:null,sledTipV:0,sledTold:0,sledDug:0};
export const ON=.55, OFF=.4;          // seconds to get on and off
export const SIZE={nose:1.45,tail:1.5,half:.56};
export const REACH=2.9;               // metres from the middle of the machine to where you can get on
/* A mountain sled: about 215 kg with fuel, a rider of 84 and their gear. 120 kW in the engine, of which the belt and the track leave a little over half. */
export const MASS=310, POWER=66e3, G=9.81;
export const BACK=4.6;                // m/s: as fast as it goes backwards
export const PISTE=12.5;              // m/s. On groomed trails the throttle stops pulling here: this is a machine for off piste
const THROW=8.6, DROP=11;             // m/s: into something solid, and down onto the snow, that takes you off it
const TIP=.86;                        // radians: a side hill steeper than this rolls it over

// How much of the deep snow there is under the track, 0 on a trail.
const deepOf=soft=>{const t=clamp((soft-.3)/.6);return t*t*(3-2*t);};
/* What the track can push with, m/s² on the flat. On firm snow the studs bite. In deep snow the tall lugs need speed: slowly, they only dig a hole. */
export const grip=(deep,v)=>mix(6.6,mix(6.7,8.2,clamp(v/6)),deep);
// What holds it back: the track turning, the snow it ploughs and the air.
export const drag=(deep,v)=>mix(.55,1.05,deep)+mix(.0062,.0094,deep)*v*v+1.1*deep*clamp(1-v/7)*clamp(v/.6);
// How tight it turns, rad/s: as far as the skis can be turned at low speed, and as much as the snow can hold at high speed.
export const turning=(v,deep)=>Math.min(Math.abs(v)/3.9,1.55,mix(7.4,5.6,deep)/Math.max(1,Math.abs(v)));
/* The snow under it: how high, how steep along and across. Measured where the skis and the track are, so small bumps pass underneath. */
function under(course,s,x,way){
  const c=Math.cos(way), n=Math.sin(way), h=(u,v)=>course.height(s+u*c-v*n,x+u*n+v*c), f=h(1.1,0), b=h(-1.1,0), l=h(0,.5), r=h(0,-.5);
  return {y:h(0,0),along:(f-b)/2.2,across:l-r};
}
export const canPark=(course,s,x)=>{
  if(!course?.open)return false;const sp=course.span;if(sp&&(s<sp[0]+6||s>sp[1]-6||Math.abs(course.room(s,x)-x)>1e-6))return false;
  const g=under(course,s,x,0);if(Math.hypot(g.along,g.across)>.62||course.busy?.(s,x))return false;
  return !course.around(s,x,4).some(o=>Math.hypot(o.s-s,o.x-x)<(o.r||.3)+1.9);
};

/* ---------- riding it ----------
   One step of 1/120 s. `tell(t)` puts words on the screen, `off(v,hit,side,words)` throws you off, `edge()` keeps you on the map. */
export function drive(p,course,dt,{tell=()=>{},off=()=>{},edge=()=>{}}={}){
  p.wade=follow(p.wade||0,0,8,dt);p.jog=p.run=false;p.stride=p.hop=p.puff=0;p.time+=p.going?dt:0;
  if(p.sled<1){p.v=0;return;} // getting on or off: sleds (below) moves you
  const way=(p.base||0)+p.turn, c=Math.cos(way), n=Math.sin(way), deep=deepOf(course.snow(p.s,p.x)), g=under(course,p.s,p.x,way), flies=p.sledAir>0, v=p.sledV;
  p.soft=course.snow(p.s,p.x);
  p.sledGas=follow(p.sledGas,clamp(p.gas,-1,1),p.gas>p.sledGas?7:12,dt);p.sledSteer=follow(p.sledSteer,clamp(p.move,-1,1),7,dt);
  if(Math.abs(p.gas)>.1)p.going=true;
  p.sledLean=follow(p.sledLean,flies?0:clamp(p.sledSteer*clamp(Math.abs(v)/7)*.8-clamp(g.across,-.6,.6)*.9,-1,1),4,dt);
  if(!flies){
    const steep=Math.atan(g.along), side=Math.atan(g.across), press=Math.cos(steep)*Math.cos(side), groomed=deep<.05&&course.near?.(p.s,p.x,null,true)?.edge<0;
    let a=-G*Math.sin(steep);const gas=p.sledGas;
    if(gas>.04){
      let pull=Math.min(grip(deep,Math.abs(v))*press,POWER/MASS/Math.max(2,Math.abs(v)))*gas*(p.pep||1);
      if(groomed&&v>PISTE-2){pull*=clamp((PISTE-v)/2);if(v>PISTE-.6&&!p.ttl&&!(p.sledTold>0)){p.sledTold=25;tell('Slow on the trails. Open it up off piste');}}
      a+=pull;
    }
    const res=drag(deep,Math.abs(v))*press+(gas<-.04?(v>.25?mix(7.2,6,deep)*-gas:0):gas<.04?mix(1.5,2.2,deep):0);
    // Backwards: gently on the flat, and with all the track can do where it has to climb back up what it came down.
    if(gas<-.04&&v<=.25)a-=Math.min(grip(deep,Math.abs(v))*press,3.2+G*Math.max(0,-Math.sin(steep)))*-gas*clamp((v+BACK)/.8);
    // Friction never moves it: it slows it down, and holds it still on anything you could stand on.
    let to=v+a*dt;const stop=res*dt;
    if(gas>-.04||v>.25)to=Math.abs(gas)<.04&&Math.abs(v)<.35&&Math.abs(g.along)<.62?0:Math.abs(to)<stop?0:to-Math.sign(to)*stop;
    p.sledV=clamp(to,-6,42);
    // Across a hill it slides down sideways as soon as the snow can't hold it. Leaning into the hill and gas both help, as on a real one.
    const pullS=-G*Math.sin(side), hold=mix(5.6,6.3,deep)*press*dt;let slip=p.sledSlip+pullS*dt;slip=Math.abs(slip)<hold?0:slip-Math.sign(slip)*hold;p.sledSlip=clamp(slip,-9,9);
    if(Math.abs(side)>TIP&&Math.abs(v)>1.5){off(Math.abs(v),4,Math.sign(-side)||1,'It rolled over');return;}
    const rate=turning(v,deep)*p.sledSteer*Math.sign(v||1);p.turn+=rate*dt;p.rate=rate;
    // Bogged down: full gas, nose up the hill, going nowhere.
    p.sledDug=gas>.6&&Math.abs(p.sledV)<.5&&g.along>.2?(p.sledDug||0)+dt:0;if(p.sledDug>1.1){p.sledDug=-3;tell('Dug in. Let it roll back, or turn down the hill');}
  }else{
    // In the air the spinning track lifts the nose and the brake drops it. The bars do next to nothing.
    p.sledAir+=dt;p.sledTipV=(p.sledTipV||0)+((p.sledGas>0?.55:1.5)*p.sledGas-.12)*dt;p.turn+=.22*p.sledSteer*dt;p.rate=0;
  }
  p.sledTold=Math.max(0,(p.sledTold||0)-dt);
  const level=flies?1:1/Math.hypot(1,g.along), step=p.sledV*level*dt, aside=p.sledSlip*dt, s0=p.s, x0=p.x;
  p.s+=step*c-aside*n;p.x+=step*n+aside*c;edge();
  p.v=Math.hypot(p.sledV,p.sledSlip);
  if(knock(p,course,way,tell,off))return;
  // The hill, or the air if it drops away faster than you fall.
  const on=under(course,p.s,p.x,way), y=on.y, rise=p.sledY===null?0:(y-p.sledY)/dt;
  if(!flies){
    if(p.sledY===null||Math.hypot(p.s-s0,p.x-x0)>2){p.sledY=y;p.vy=0;}
    const falls=p.vy-G*dt, free=p.sledY+falls*dt;
    if(p.v>5&&free>y+.035&&falls-rise>1.1){p.sledAir=dt;p.vy=falls;p.sledY=free;p.sledTipV=clamp((Math.atan(on.along)-p.sledP)*.5,-.6,.3);}
    else{p.vy=follow(p.vy,clamp(rise,-30,30),30,dt);p.sledY=y;}
  }else{
    p.vy-=G*dt;p.sledY+=p.vy*dt;p.sledP=clamp(p.sledP+(p.sledTipV||0)*dt,-1.5,1.5);
    if(p.sledY<=y){
      const slope=on.along*p.sledV, hit=Math.max(0,slope-p.vy), off_=Math.abs(p.sledP-Math.atan(on.along)), soften=1-.25*deep, air=p.sledAir;
      p.sledY=y;p.sledAir=0;p.vy=slope;p.stats.air=Math.max(p.stats.air||0,air);p.impact=clamp(hit*soften/9);p.sledTipV=0;
      if(hit*soften>DROP||off_>.95&&p.v>4){off(p.v,hit*.7,p.sledSteer<0?-1:1,hit*soften>DROP?'Too hard a landing':p.sledP>0?'Over backwards':'Over the bars');return;}
      if(hit>3)p.sledV*=1-.03*hit;
      if(air>.7)tell(air.toFixed(1)+' s of air');
    }
  }
  // It floats up on deep snow with speed, and sits down in it when you stop (the snow is drawn .24 m above the firm hill).
  p.y=p.sledY+.24*deep*mix(.3,.9,clamp(p.v/9));
  if(!(p.sledAir>0)){const up=Math.atan(on.along)+deep*(.05+.07*Math.max(0,p.sledGas))*clamp(1-p.v/22);p.sledP=follow(p.sledP,up,11,dt);}
  p.sledR=follow(p.sledR,p.sledAir>0?p.sledR*.98:Math.atan(on.across)-.16*p.sledLean*deep-.05*p.sledLean,10,dt);
  p.grade=on.along;p.load=1;p.yaw=p.turn;p.stats.sled=(p.stats.sled||0)+Math.abs(step);
  // The camera comes round behind the machine, as it does behind skis in free roam. `turn` is measured from where it looks.
  const by=p.turn*(1-Math.exp(-2.6*dt));p.base+=by;p.turn-=by;p.yaw-=by;
}
/* What you run into. Trees, towers and walls stop you: slowly it is only a bump, fast it takes you off. People are never hit: the machine stops short. */
function knock(p,course,way,tell,off){
  const c=Math.cos(way), n=Math.sin(way), ahead=p.sledV<0?-1:1;
  for(const o of [...p.others||[],...p.folk||[]]){
    const a=o.s-p.s, b=o.x-p.x, u=(a*c+b*n)*ahead, w=b*c-a*n;if(u<0||u>2.6||Math.abs(w)>1||Math.abs((o.y??p.y)-p.y)>1.6)continue;
    if(p.v>.3&&!p.ttl)tell('Watch out for people');p.sledV=Math.min(Math.abs(p.sledV),Math.max(0,(u-1.9)*1.2))*ahead;if(u<1.9){p.s-=(1.9-u)*c*ahead*.2;p.x-=(1.9-u)*n*ahead*.2;}p.v=Math.hypot(p.sledV,p.sledSlip);
  }
  for(const u of [SIZE.nose*.75*ahead,0,-.9*ahead]){
    const s=p.s+u*c, x=p.x+u*n, o=course.block?.(s,x);if(!o)continue;
    const a=s-o.s, b=x-o.x, far=Math.hypot(a,b)||.01, r=(o.r||.3)+SIZE.half*.82;if(far>=r||p.y-course.height(o.s,o.x)>8.4*(o.k||1))continue;
    p.s+=a/far*(r-far);p.x+=b/far*(r-far);
    const into=-(a*c+b*n)/far*p.sledV, side=Math.sign((c*b-n*a))||1;if(into<=0)continue;
    if(into>THROW){off(Math.abs(p.sledV),into,side,o.what?'Into the '+o.what.toLowerCase():o.rock?'Into the rock':o.k===1.1&&o.r>.5?'Into a lift tower':'Into a tree');return true;}
    if(into>2.5)p.impact=clamp(into/9);
    p.sledV*=Math.max(0,1-1.15*into/Math.max(.01,Math.abs(p.sledV)));p.turn+=side*Math.min(.03,.004*into);p.v=Math.hypot(p.sledV,p.sledSlip);
  }
  return false;
}

/* ---------- how you sit on it ----------
   In shares of your height (x left, y up, z ahead), measured from the snow under the machine. You sit when you cruise, and stand on the boards
   to go hard, in the air and across a hill. `b` is the body onfoot.js gives. */
export const GRIPS=[.36,1.13,.36], BOARDS=[.27,.31,.02]; // metres: the left one of each
export function sledding(p,b,H){
  const k=ease(p.sled), up=ease(Math.max(clamp((p.sledGas-.55)*2.6),clamp(p.sledAir*6),clamp(Math.abs(p.sledR)*3-.5),clamp(-p.sledGas*1.4)*clamp(p.v/5))), lean=p.sledLean||0, soak=p.impact||0, h=1/H;
  const bars=.5*(p.sledSteer||0), cb=Math.cos(bars), sb=Math.sin(bars), buzz=.004*Math.sin((p.sway||0)*19)*clamp(p.v/6);
  const hip=[.17*lean,mix(.9,1.06,up)-.2*soak+buzz,mix(-.34,-.24,up)-.1*clamp(p.sledP,-.6,.6)], put={
    hip:hip.map(v=>v*h),lean:mix(.34,.62,up)+.25*soak+.3*clamp(p.sledP,-.5,.7),twist:.3*(p.sledSteer||0)*.5,tilt:-.22*lean,look:.25*(p.sledSteer||0),nod:-mix(.18,.42,up)-.2*clamp(p.sledP,-.5,.7),
    hands:[1,-1].map(i=>[(GRIPS[0]*i*cb+.06*sb)*h,GRIPS[1]*h,(GRIPS[2]-GRIPS[0]*i*sb)*h]),
    feet:[1,-1].map(i=>[BOARDS[0]*i*h,(BOARDS[1]+.02)*h,(BOARDS[2]+(i>0?.05:-.03)*up)*h,0,i*.06,0]),hips:0,drop:0,over:0,knee:0,lay:0,roll:0,sink:0};
  const out={...b,fold:undefined};for(const n of ['lean','twist','tilt','look','nod','hips','drop','over','lay','roll','sink','knee'])out[n]=mix(b[n]||0,put[n],k);
  out.hip=b.hip.map((v,i)=>mix(v,put.hip[i],k));for(const n of ['hands','feet'])out[n]=b[n].map((a,i)=>a.map((v,j)=>mix(v,put[n][i][j]??v,k)));
  out.fold=[k,k];out.swing=1+k;
  // A leg goes over the seat on the way on and off.
  const over=Math.sin(pi*k);out.feet[1][1]+=.34*over;out.feet[1][2]-=.1*over;out.hip[1]+=.04*over;
  return out;
}

/* ---------- where they stand, and getting on and off ---------- */
const AWAY_=46; // metres from a lift at most
/* Two stand ready beside the top and the bottom of every lift, off the trail. Worked out once for each mountain. */
const known=new WeakMap();
export function stands(course){
  let list=known.get(course);if(list)return list;known.set(course,list=[]);if(!course?.open)return list;
  const fits=(s,x)=>{const n=course.near(s,x,null,true);return (!n||n.edge>1.6)&&canPark(course,s,x);};
  for(const l of course.lifts||[]){if(l.carpet)continue;
    for(const [s0,x0] of [l.top,l.foot]){
      if(list.some(o=>Math.hypot(o.s-s0,o.x-x0)<70))continue;let got=null;
      for(let far=16;far<=AWAY_&&!got;far+=5)for(let i=0;i<14&&!got;i++){
        const a=i*2*pi/14, s=s0+far*Math.cos(a), x=x0+far*Math.sin(a), g=under(course,s,x,0);if(Math.hypot(g.along,g.across)>.34)continue;
        const c=Math.cos(a), n=Math.sin(a), pair=[1.05,-1.05].map(v=>({s:s-v*n,x:x+v*c,w:a}));if(pair.every(o=>fits(o.s,o.x)))got=pair;
      }
      if(got)list.push(...got);
    }
  }
  return list;
}
// The one somebody left standing, from the numbers on them: yours, a friend's, or the rider's in a replay.
export const parkedBy=p=>p.sledS||p.sledX?{s:p.sledS,x:p.sledX,w:p.sledW}:null;
const num=v=>typeof v==='number'&&Number.isFinite(v)&&Math.abs(v)<1e5;
/* `able()` says whether you may ride one just now, `afoot()` takes your skis or board off at once, `store` is localStorage or something like it, `heard(name)` plays a sound,
   `hidden(s,x)` is true where you can't see. */
export function makeSleds({P,course,where=()=>'',able=()=>true,say=()=>{},afoot=()=>{},heard=()=>{},hidden=()=>true,store=null}){
  const SAVED='steez-sled', book={};let was=null, mine=null, from=null, move=null, riding=false, due=0, last=null;
  try{const all=JSON.parse(store?.getItem(SAVED)||'{}');for(const run in all){const o=all[run];if(num(o?.s)&&num(o?.x)&&num(o?.w))book[run]={s:o.s,x:o.x,w:o.w};}}catch{}
  const save=()=>{if(mine)book[where()]={s:+mine.s.toFixed(2),x:+mine.x.toFixed(2),w:+mine.w.toFixed(3)};else delete book[where()];try{store?.setItem(SAVED,JSON.stringify(book));}catch{}};
  const park=o=>{mine=o;save();}, dist=o=>Math.hypot(o.s-P.s,o.x-P.x), here=()=>wrap((P.base||0)+P.turn);
  let wasAt='', comes=null, called=false, beep=0;
  function visit(){const c=course();if(was===c)return;const left=wasAt;was=c;wasAt=where();if(P.sled>0){if(left)delete book[left];return;}if(riding&&last&&left){book[left]={...last};riding=false;move=last=null;}due=0;from=null;called=false;comes?.stop();comes=null;const o=c?.open&&book[where()];mine=o&&canPark(c,o.s,o.x)?{...o}:null;}
  const spare=()=>{const c=course();if(!c?.open)return [];return stands(c).filter(o=>!(o===from&&(riding?dist(o)<60:mine&&Math.hypot(mine.s-o.s,mine.x-o.x)<60)));};
  const near=(far=REACH)=>{let best=null, least=far;for(const o of [...mine&&!riding?[mine]:[],...spare()]){const d=dist(o);if(d<least&&Math.abs(course().height(o.s,o.x)-P.y)<2){least=d;best=o;}}return best;};
  const calm=()=>!P.tumble&&!P.fix&&!P.hang&&!P.item&&!(P.seat>0)&&!P.seated&&!P.crawling&&!(P.fly>0)&&!P.act&&!P.hop&&(P.foot?true:P.surface==='snow'&&P.v<1.2&&!P.rail&&!P.pipe);
  function on(o=near()){
    if(!o||move||comes||P.sled>0||!able()||!calm())return false;
    if(!P.foot)afoot();from=o===mine?from:o;if(o!==mine){mine=null;save();}
    Object.assign(P,{sledV:0,sledSlip:0,sledGas:0,sledSteer:0,sledAir:0,sledLean:0,sledY:null,sledTipV:0,sledTold:0,sledDug:0,vy:0,v:0,haul:false,pockets:false,jog:false,run:false,spade:0,spadeK:0,gest:0,gestT:0});
    move={t:0,to:{...o},s:P.s,x:P.x,turn:P.turn,up:true};P.sled=1e-3;riding=true;last={...o};heard('sledStart');return true;
  }
  function off(){
    if(!(P.sled>=1)||move)return false;if(P.sledAir>0||Math.abs(P.sledV)>1.6){say('Stop first to get off',1.6);return false;}
    const c=course(), w=here(), cs=Math.cos(w), n=Math.sin(w), spot=(u,v)=>({s:P.s+u*cs-v*n,x:P.x+u*n+v*cs}), free=o=>!c.around(o.s,o.x,3).some(t=>Math.hypot(t.s-o.s,t.x-o.x)<(t.r||.3)+.45);
    const side=[1,-1].find(k=>free(spot(0,1.15*k)))||1, at=spot(0,1.15*side), lay=[spot(.2,2.15*side),spot(1.9,1.3*side),spot(-1.9,1.3*side)].find(free)||at, down=c.fall?.(lay.s,lay.x);
    park({s:P.s,x:P.x,w});P.sledV=P.sledSlip=P.v=0;riding=false;last=null;
    /* Your gear comes off the rack and lies beside you, across the hill, so you click in where you stopped. */
    const lies=down==null?w:down+(wrap(w-down)<0?-1:1)*1.2;P.kit={s:lay.s,x:lay.x,turn:wrap(lies-(P.base||0)),heading:0};
    move={t:0,s:P.s,x:P.x,to:at,turn:P.turn,up:false};heard('sledStop');return true;
  }
  /* It sets off from where you can't see it, or from where you left it, and comes to you. Only where there is no way for it does it turn up behind you. */
  function bring(){
    const c=course(), fits=(s,x)=>canPark(c,s,x);comes=send({course:c,who:P,engine:{drive,fresh:SLED,turning},fits,hidden,from:mine});
    if(comes){mine=null;from=null;heard('sledStart');return;}
    const back=(P.base||0)+(P.view||0)+pi;let best=null;
    for(const far of [3.4,5,7,9.5])for(let i=0;i<12&&!best;i++){const a=back+(i%2?1:-1)*Math.ceil(i/2)*pi/6, s=P.s+far*Math.cos(a), x=P.x+far*Math.sin(a);if(fits(s,x)&&(far>4||hidden(s,x)))best={s,x,w:wrap((P.base||0)+(P.view||0))};}
    if(!best){called=false;say('No room for a snowmobile here. Try a flatter, more open spot',2.6);return;}
    from=null;park(best);heard('sledStart');say('Snowmobile ready',2);
  }
  // On its way. If it can't get through it waits where it got to, and you see it on the map.
  function coming(dt){
    const q=comes.p, how=able()?comes.step(dt,P,P.others||[]):comes.stop();if(how==='comes')return;
    comes=null;park({s:q.s,x:q.x,w:wrap(q.base+q.turn)});if(how==='here'){heard('sledStop');say('Snowmobile ready',2);}else if(dist(mine)>12)say('Your snowmobile couldn’t get through. It’s on your map',3);
  }
  return {on,off,near,
    get riding(){return riding;},get mine(){return riding?null:mine;},
    // The one on its way to you, as a rider's numbers.
    get comes(){return comes?.p||null;},
    // The ones by the lifts that nobody has taken.
    ready(){return course()?.open?spare():[];},
    call(){if(due||comes||riding||!able())return;if(!canRideHere())return say('Snowmobiles can’t come here',2);due=.7;called=true;heard('whistle');say('Snowmobile on its way',2.2);},
    /* Every frame, right after the walk. */
    step(dt){
      if(!(dt>0))return;visit();
      if(riding&&!(P.sled>0)){riding=false;move=null;if(P.sledS||P.sledX)park({s:P.sledS,x:P.sledX,w:P.sledW});else if(last){mine=last;save();}last=null;} // thrown off it, or put somewhere else
      if(move){
        move.t=Math.min(1,move.t+dt/(move.up?ON:OFF));const k=ease(move.t), c=course();P.s=mix(move.s,move.to.s,k);P.x=mix(move.x,move.to.x,k);P.sled=move.up?Math.max(1e-3,move.t):1-move.t;
        if(move.up){P.turn=move.turn+wrap(move.to.w-(P.base||0)-move.turn)*k;P.yaw=P.turn;}
        P.y=c.height(P.s,P.x);P.v=0;
        if(move.t>=1){const up=move.up;move=null;if(up){P.sled=1;say(P.board?'Board strapped on':'Skis strapped on',1.8);}else{P.sled=0;P.sledP=P.sledR=P.sledLean=0;P.v=0;}}
      }else if(riding){last={s:P.s,x:P.x,w:here()};if(!able()&&!(P.sledAir>0)){P.sledV=0;off();}}
      if(due&&(due-=dt)<=0){due=0;if(able()&&!riding)bring();else called=false;}
      if(comes)coming(dt);
      // Your crew's come too, and they wait on them until you ride off on yours, or go on without it.
      if(called&&(riding||!comes&&!due&&(!mine||dist(mine)>40||P.v>4)))called=false;P.sledCall=called;
      if(P.sled>=1&&P.sledGas<-.2&&P.sledV<-.4){if((beep-=dt)<=0){beep=1;heard('sledBack');}}else beep=Math.min(beep,.25);
      const q=comes?.p, o=q?{s:q.s,x:q.x,w:q.base+q.turn}:riding?move?.up?move.to:null:mine;P.sledS=o?o.s:0;P.sledX=o?o.x:0;P.sledW=o?o.w:0;
    },
    /* The buttons: getting off is the only one while you ride. */
    acts(p){
      if(!course()?.open)return [];
      if(p.sled>0)return p.sled>=1&&Math.abs(p.sledV)<1.6&&!(p.sledAir>0)?[{id:'sled',label:'Get off',icon:'stand',rank:9,run:off}]:[];
      if(!able()||!calm()||due||comes)return [];
      if(near())return [{id:'sled',label:'Ride the snowmobile',icon:'sled',rank:p.haul?5.2:2.9,run:()=>on()}];
      return canRideHere()&&!near(9)?[{id:'sledCall',label:mine?'Call your snowmobile':'Call a snowmobile',icon:'sled',rank:1.7,run:()=>this.call()}]:[];
    }};
  function canRideHere(){const c=course();return !c.busy?.(P.s,P.x);}
}
