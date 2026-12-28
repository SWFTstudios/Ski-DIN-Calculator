/* Water and breath on the goggles in first person, and the glove that wipes them. It only keeps count: goggles.js draws the lens and
   rider.js lifts the hand. Snow you throw up sticks to the lens in clumps that melt into drops, wind dries it slowly, and breath fogs the bottom edge.
   A wipe comes by itself once there is enough to be in the way and nothing tricky is going on, or whenever the player rubs for one. */
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)), smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export const WIPE=1.25, UP=.34, DOWN=.9; // seconds in all, when the glove reaches the lens and when it leaves it
const MOST=.9, MIST=.7, REST=12, WAIT=3; // most water, most fog, seconds between wipes that come by themselves, how long a rub waits for a free hand

// How fast snow is landing on the lens, a second. The same moments that throw up spray in world.js.
export function splash(p){
  if(p.surface!=='snow'||p.foot||!(p.v>1.4))return 0;
  const fast=Math.min(1,p.v/12), across=Math.abs(p.slash||0), edge=Math.abs(p.edge||0), deep=clamp(p.soft||0);
  return across*(p.brake||0)*fast*.4+Math.max(0,edge-.34)*fast*(.05+.3*deep)+deep*fast*.035;
}
// Snow falling from the sky lands on the lens too, `fall` from 0 to 1. Riding fast runs you into more of it.
export const caught=(p,fall)=>fall*(.012+.003*Math.min(20,p.v||0));
// A hand is free: standing, walking or cruising, with no jump, rail or trick in the next moment.
export const free=p=>p.surface!=='air'&&!p.rail&&!p.held&&!(p.down>0)&&!p.slip&&!p.fix&&!(p.haul>0)&&Math.abs(p.edge||0)<.4&&Math.abs(p.press||0)<.25&&(p.brake||0)<.5&&!(p.lipIn!=null&&p.lipIn<1.6);
const able=p=>!(p.down>0)&&!p.slip&&!p.fix&&!(p.haul>0)&&!Object.values(p.holds||{}).some(v=>v>.05); // enough for a wipe the player asked for

/* Breathing you can see, in the cold. One slow breath about every four seconds, quicker when you work. `blow` is how hard you are breathing out now,
   `age` runs from 0 to 1 while that cloud lasts, and `power` is how thick it is: moving air thins it. */
export const effort=p=>clamp(Math.max(p.brake||0,p.foot?.5:0,p.v<4?p.gas||0:0,p.surface==='air'?.6:0));
export function makeBreath(){
  let at=.8, work=0;const out={blow:0,age:1,power:0,seed:1,rush:0};
  return {step(dt,p){
    dt=clamp(dt,0,.1);work+=(effort(p)-work)*(1-Math.exp(-dt*.4));const each=4-1.8*work;
    at+=dt/each;if(at>=1){at-=1;out.seed=out.seed%97+1;}
    out.rush=clamp(p.v/18);out.blow=at<.4?Math.sin(Math.PI*at/.4):0;
    out.age=clamp(at*each/Math.min(each*.97,3.2-1.4*out.rush));out.power=(.75+.25*work)*(1-.4*out.rush);return out;
  }};
}

export function makeWet(){
  let snow=0, wet=0, fog=.15, t=-1, asked=0, since=REST, breath=0, smear=0, seed=1, air=false, fell=false, hand=1, still=false, waited=0;
  const out={snow:0,wet:0,fog:0,seed:1,smear:0,front:2,k:0,x:1,hand:1};
  const done=()=>{snow=wet=0;fog*=.2;seed=seed%97+1;};
  const reset=()=>{snow=wet=0;fog=.15;t=-1;asked=0;since=REST;smear=0;air=fell=still=false;waited=0;};
  return {
    reset, get wiping(){return t>=0;}, get amount(){return {snow,wet,fog};},
    rub(){if(t<0)asked=WAIT;},
    splat(k=.5){snow+=k;}, // a snowball in the face
    /* `auto`: wipe without being asked. `calm`: the player wants less movement, so the lens just clears. `near`: the only hand that reaches, if just one does. `fall`: how hard it snows. Gives back what to draw. */
    step(dt,p,{auto=true,calm=false,near=null,fall=0}={}){
      dt=clamp(dt,0,.1);
      if(dt){
        const flying=p.surface==='air', down=p.down>0, deep=clamp(p.soft||0);
        snow+=(splash(p)*1.9+caught(p,fall))*dt;
        if(air&&!flying)snow+=(.06+.3*(p.impact||0))*(1+1.5*deep);
        if(down&&!fell)snow+=.8;
        air=flying;fell=down;
        // It melts within a few seconds. Some of it blows off instead.
        snow=Math.min(1,snow);const melt=snow*(1-Math.exp(-dt*.2));snow-=melt;if(snow<.01&&!fall)snow=0;wet+=melt*.6;
        wet=clamp(wet-dt*(.006+.0007*p.v)*(wet>0),0,MOST);
        // Moving air clears breath; standing still or working hard brings it on. It takes the better part of a minute either way.
        const work=clamp(Math.max(p.brake||0,p.foot?.5:0,p.v<4?p.gas||0:0)), goal=Math.min(MIST,.2+.38*Math.exp(-p.v/4)+.2*work);
        fog+=(goal-fog)*(1-Math.exp(-dt*.05));breath+=dt*(1.5+.9*work);
        since+=dt;asked=Math.max(0,asked-dt);smear=Math.max(0,smear-dt*.7);waited=wet+snow>.3?waited+dt:0;
        if(t<0&&(asked>0&&able(p)||auto&&since>REST&&(wet+snow*.6>.5||fog>.5||waited>10)&&free(p))){
          const full=p.pole?(p.poleHand??1)<0?1:0:-1; // the hand with the camera pole, the only one that can't
          t=0;asked=0;hand=near??(full===1?0:1);still=calm||hand===full;
        }
        if(t>=0){
          t+=dt;
          if(t>=WIPE){t=-1;since=0;if(!still)smear=1;done();}
          else if(!still&&down){t=-1;} // you fell, so the hand has other things to do
        }
      }
      const go=t>=0?smooth((t-UP)/(DOWN-UP)):0, side=hand?1:-1;
      out.snow=snow;out.wet=wet;out.fog=fog*(.86+.14*Math.sin(breath));out.seed=seed;out.smear=t>=0&&!still?smooth((t-UP)*4):smear;
      if(still&&t>=0){const left=1-smooth(t/WIPE);out.snow*=left;out.wet*=left;out.fog*=.2+.8*left;out.smear=0;}
      // Where the glove is across the picture, 1 on its own side. What it has passed is clean.
      out.x=side*(1.15-2.3*go);out.front=t>=UP&&!still?out.x:2*side;out.hand=hand;
      out.k=t>=0&&!still?Math.min(smooth(t/UP),smooth((WIPE-t)/(WIPE-DOWN))):0;
      return out;
    }
  };
}
