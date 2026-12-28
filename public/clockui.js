/* Time in the single player game, on screen: it moves the clock while you ride alone, and it is the bed you rest in. clock.js has the numbers.
   app: {esc, world(), saved(), put(n), keep(), save(), sheet(html), shut(), pause(on), moving(), alone(), ate()} */
import {RATE,clean,read,rests,says,stamp} from './clock.js';
export function makeTime(app){
  let was=0, kept=0, saved=0, asleep=false;
  const now=()=>clean(app.saved());
  // The hour the light goes by, or null where the clock has no say. In a contest it stands still, and the light with it.
  const hour=()=>app.alone()?read(now()).hour:null, time=()=>app.alone()&&app.moving()?read(now()):null;
  // Once a picture while you ride.
  function tick(){
    const t=performance.now(), dt=Math.min(.25,(t-was)/1000);was=t;if(asleep||!time())return;app.put(now()+dt*RATE);
    // Kept often, so closing the game costs you seconds. The account hears of it every few minutes.
    if(t-saved>3e5){saved=kept=t;app.save();}else if(t-kept>15e3){kept=t;app.keep();}
  }
  addEventListener('pagehide',()=>{if(time())app.keep();});
  const wait=ms=>new Promise(ok=>setTimeout(ok,ms)), frame=()=>new Promise(ok=>{const t=setTimeout(ok,200);requestAnimationFrame(()=>{clearTimeout(t);ok();});});
  /* Lights out: the clock runs on in the dark, the mountain gets its new light, and you wake up with everything saved. */
  async function sleep(to,{fed=true,say=''}={}){
    if(asleep)return;asleep=true;app.pause(true);const from=now(), el=document.createElement('div');el.id='asleep';el.setAttribute('role','status');
    el.innerHTML='<p><b></b><span></span></p>';document.body.append(el);const [big,small]=el.querySelectorAll('b,span'), show=n=>{big.textContent=says(n);small.textContent=say||`Day ${read(n).day}`;};
    try{
      show(from);await frame();el.classList.add('dark');await wait(650);
      app.put(to);if(fed)app.ate();app.save();const world=app.world(), t0=performance.now(), SECS=1.8;let drawn=0;
      // The mountain is built again behind the dark, a piece with each picture.
      for(let k=0;k<1;){k=Math.min(1,(performance.now()-t0)/1000/SECS);show(from+(to-from)*k*k*(3-2*k));if(k>.15&&drawn++<12)world?.relight();await frame();}
      show(to);small.textContent=say||`Day ${read(to).day}. Your game is saved.`;await wait(say?1500:900);
    }finally{asleep=false;was=performance.now();app.pause(false);el.classList.remove('dark');setTimeout(()=>el.remove(),700);}
  }
  function ask(){
    if(!time())return;const n=now();
    app.sheet(`<div class="rideSettings bunk"><div class="brand"><h2>Your bunk</h2><button data-shut>Not tired</button></div><p>It’s ${says(n)} on day ${read(n).day}. How long do you want to rest?</p>
      <div class="naps">${rests(n).map(([,name,t])=>`<button data-until="${t}"><b>Until ${name}</b><small>${read(t).day>read(n).day?`Tomorrow, ${says(t)}`:says(t)}</small></button>`).join('')}</div>
      <small>You wake up full of energy. Your game is saved when you rest, and by itself while you ride.</small></div>`);
    document.querySelector('#sheet .naps').onclick=e=>{const b=e.target.closest('[data-until]');if(!b)return;app.shut();setTimeout(()=>sleep(+b.dataset.until));};
  }
  // Some hours go by while you do something else. That doesn't rest you.
  const pass=(hours,say)=>time()?sleep(now()+hours*60,{fed:false,say}):null;
  return {tick,pass,until:to=>time()&&to>now()?sleep(to):null,hour,time,ask,get asleep(){return asleep;},stamp:()=>stamp(now())};
}
