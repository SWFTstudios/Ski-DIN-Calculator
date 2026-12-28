/* What the ride feels like in your hands. `makeFeel` turns a rider into two motors: `strong`, the slow heavy one, and `weak`, the
   quick light one, both 0 to 1. `makeShake` plays that on a game controller, and `makeTell` packs it for a phone (see pad.js).
   A drone radio can only send over USB, so it gets nothing from here. No DOM. */
const RUMBLE=(()=>{
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), LEVELS={off:0,low:.55,mid:1};
  function makeFeel(){
    let was=null, kicks=[], full=false, now=false;
    const kick=(strong,weak,ms)=>kicks.push({strong,weak,left:ms/1000});
    return {
      forget(){was=null;kicks=[];full=now=false;},
      step(p,dt){
        const air=p.surface==='air', snow=p.surface==='snow', foot=!!p.foot, down=p.down||0, v=Math.max(0,p.v||0), go=clamp(v/18);
        let strong=0, weak=0, hit=0;
        const bump=(s,w,ms)=>{kick(s,w,ms);hit=Math.max(hit,Math.round(ms*(.4+.6*s)));};
        // Moments: a pop, a landing, a rail, a fall.
        if(was&&!foot){
          const thuds=Math.round(p.thuds||0);if(p.tumble>0&&thuds>was.thuds){const k=clamp(p.thud||0);bump(.35+.65*k,.25+.6*k,80+190*k);} // every knock of a fall, as hard as it was
          else if(down>was.down+.3)p.tumble>0?bump(.5,.5,110):bump(1,1,350);
          else if(!was.air&&air&&p.popped)bump(.85,.6,110);
          else if(was.air&&snow){const f=clamp(p.touchForce||0,0,1.25);bump(clamp(.3+.6*f),.25+.4*clamp(f),90+130*f);}
          else if(!snow&&!air&&(was.air||was.snow))bump(.55,.9,70);
        }
        was={air,snow,down,thuds:Math.round(p.thuds||0)};
        // The ground: a hum from the glide itself, chatter under the skis, the edge biting, and the push of a ramp or a dip.
        if(!foot&&!air&&v>.5){
          if(snow){
            weak+=.05+.11*go+.5*clamp(p.buzz||0,0,.7)+.32*Math.abs(p.edge||0)*go+.3*clamp(p.brake||0)*clamp(v/6);
            strong+=clamp(((p.load??1)-1.15)*.32,0,.5)*go+.1*Math.abs(p.edge||0)*go+.12*clamp(p.brake||0)*clamp(v/6);
          }else weak+=(p.rail?.box?.12:.26)*(.4+.6*go);
        }
        // The ski or board still ringing after a landing or a lip, and an edge that bites and lets go (tremor.js).
        if(!foot){weak+=.45*clamp((p.ringK||0)*Math.exp(-6*(p.ringT||0)))*(p.ringUp?.35:1);strong+=.22*clamp(p.judder||0);}
        if(air)weak+=.3*clamp(p.skim||0)+.25*clamp(p.hands||0); // an end or a hand brushing the snow
        /* Holding a pop: it tightens as it charges, clicks when it is full, and taps just ahead of the best moment to let go,
           because a thumb needs about .15 s to answer. */
        const low=!!p.low&&!air&&!foot, charge=low?clamp(p.charge??p.crouch??0):0, ripe=low&&(p.popNow||p.lipIn!=null&&p.lipIn<.28);
        weak+=.24*charge;strong+=.2*charge*charge;
        if(charge>.93&&!full)bump(.15,.8,45);full=charge>.93||full&&charge>.7;
        if(ripe&&!now)bump(.45,1,60);now=!!ripe;
        // Near the end of your balance: either way on a rail, only over the tip in a press, where -1 just means sinking back down.
        if(!air&&!foot&&Number.isFinite(p.balance))weak+=.7*clamp((p.rail?Math.abs(p.balance):p.balance)-.5,0,.5);
        for(const k of kicks){strong=Math.max(strong,k.strong);weak=Math.max(weak,k.weak);k.left-=dt;}
        kicks=kicks.filter(k=>k.left>0);
        return {strong:clamp(strong),weak:clamp(weak),hit,charge,now};
      }
    };
  }
  // Only some browsers can: Chrome, Edge and Safari on a computer. Firefox can't, nor can any browser on an iPhone.
  const can=pad=>typeof pad?.vibrationActuator?.playEffect==='function';
  const effect=(pad,strong,weak,ms)=>{try{pad.vibrationActuator.playEffect('dual-rumble',{startDelay:0,duration:ms,strongMagnitude:strong,weakMagnitude:weak})?.catch?.(()=>{});}catch{}};
  function makeShake(){
    let at=-1e9, last=0, on=false;
    return {
      // A new effect cuts the old one off, so each lasts longer than the wait for the next. If the game stops, so do the motors.
      play(pad,f,level,t){
        if(!can(pad))return;
        const s=f.strong*level, w=f.weak*level, now=s+w;
        if(now<.03){if(on){on=false;last=0;try{pad.vibrationActuator.reset?.()?.catch?.(()=>{});}catch{}}return;}
        if(t-at<(now>last+.25?16:90))return;
        at=t;last=now;on=true;effect(pad,s,w,190);
      }
    };
  }
  /* For a phone: {h: how much the snow hums, 0 to 4, c: how charged the pop is, 0 to 10, n: let go now, k: one knock, in ms}. Sent when it
     changes, at most 15 times a second, and once a second so a lost one never leaves it humming. */
  function makeTell(send){
    let was='', at=-1e9, knock=0;
    return {
      forget(){was='';},
      step(f,level,t){
        knock=Math.max(knock,f.hit);
        if(t-at<66)return;
        const d={h:level?Math.min(4,Math.round((f.strong*.6+f.weak)*level*4)):0,c:Math.round(f.charge*10),n:+f.now,k:level?Math.round(knock*level):0}, same=JSON.stringify([d.h,d.c,d.n]);
        if(!d.k&&same===was&&(t-at<1000||!d.h&&!d.c))return;
        was=same;at=t;knock=0;send({feel:d});
      }
    };
  }
  return {LEVELS,makeFeel,makeShake,makeTell,can,effect};
})();
if(typeof module!=='undefined')module.exports={RUMBLE};
