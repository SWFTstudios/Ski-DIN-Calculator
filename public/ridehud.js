/* What the ride tells you: how fast, how many points, how loaded your pop is, and whether you are playing or paused.
   Only the showing lives here. Points and speed themselves come from freeride.js. */
const SPEED={
  units:{kmh:['km/h',3.6],mph:['mph',2.23694]},unit:'kmh',
  use(u){SPEED.unit=Object.hasOwn(SPEED.units,u)?u:'kmh';},
  get name(){return SPEED.units[SPEED.unit][0];},
  of:v=>v*SPEED.units[SPEED.unit][1], // from metres a second
  text:v=>Math.round(SPEED.of(v))+' '+SPEED.name
};
const SIGNS={bold:1,light:.72,faint:.42};
/* A trick on its way into the total. `more(points)` says how much was just earned, 0 for nothing. A new run starts from nothing without a fuss. */
function makeTally(){
  let was=null, shown=0;const due=[];
  return {
    clear(){was=null;due.length=0;},
    more(points){const n=was===null||points<was?0:points-was;if(was===null||points<was){due.length=0;shown=points;}was=points;return n;},
    add(n,at){due.push({n,at,left:n});},
    // The number to show now. Each trick counts in over .6 s from its own moment.
    at(t){for(const d of due)if(t>=d.at){const k=Math.min(1,(t-d.at)/.6), left=Math.round(d.n*(1-k)**3);shown+=d.left-left;d.left=left;}while(due[0]&&!due[0].left)due.shift();return shown;},
    get busy(){return due.length>0;}
  };
}
/* How loaded the pop is, 0 to 1, and whether this is the moment to let go. */
const popLoad=(p,end)=>({
  fill:p.charge??(p.low&&p.surface!=='air'?Math.min(1,p.crouch*1.05):0),
  now:p.popNow??(p.rail?end<.2:p.surface==='snow'&&p.lipIn!=null&&p.lipIn<.12)
});
/* Moving or not. It takes a moment of standing still before the menus come back, so a slow turn doesn't make them flicker. */
function makeGoing(){let still=9;return(p,dt)=>{still=!p.going&&p.v<.1?9:p.surface==='air'||p.rail||p.v>1?0:still+dt;return !p.done&&still<1.2;};}
function makeRideHud(o){
  const $=id=>document.getElementById(id), {esc}=o, body=document.body, tally=makeTally(), moving=makeGoing();
  const score=$('score'), gauge=$('popGauge'), read={};
  let last=performance.now(), key='', away=0, state='', peek=0, flash=0, bank=0, run=null, told='';
  const put=(el,k,v)=>{if(read[k]!==v){read[k]=v;el.textContent=v;}};
  const mode=v=>{if(v!==state)body.dataset.ride=state=v;};
  // One quiet line under your status: what you did and what it earned.
  function line(kind,names,pts){score.className=kind;score.innerHTML=`<span>${names.map(esc).join(' · ')}</span> <b>+${pts.toLocaleString('en-US')}</b>`;}
  function points(p,t){
    if(p.stats!==run){run=p.stats;bank=0;key=told='';tally.clear();score.className='';}
    const got=tally.more(p.points);
    if(got){line('won',(p.msg||'').split('  ')[0].split(' · ').filter(Boolean),got);told=p.msg;key='';bank=0;away=t+2.2;tally.add(got,t+.25);}
    else if(p.chain.length&&p.bank>0){ // still on the rail or in the air: earned once you ride away
      const k=p.chain.join('·')+p.bank;if(k!==key){key=k;bank=Math.round(p.bank);line('open',p.chain,bank);}away=Infinity;
    }else if(bank){score.className=p.down||p.tumble||p.review?.miss||p.slip?'lost':'';bank=0;key='';away=t+1;}
    if(t>away&&score.className)score.className='';
    put($('points'),'points',tally.at(t).toLocaleString('en-US'));
  }
  function speed(p){
    put($('velocity'),'velocity',String(Math.round(SPEED.of(p.v))));put($('speedUnit'),'unit',SPEED.name);
    const pace=Math.min(1,p.v/28).toFixed(2);if(read.pace!==pace){read.pace=pace;const s=$('v-ride').style;s.setProperty('--pace',pace);} // the bar is full at 100 km/h
    const fast=p.v>19.4;if(read.fast!==fast){read.fast=fast;$('v-ride').classList.toggle('fast',fast);}
  }
  function pop(p,end){
    const {fill,now}=popLoad(p,end), closing=p.surface==='snow'&&!p.rail&&p.lipIn!=null&&p.lipIn<1.8&&!p.done, on=fill>.04||closing;
    gauge.classList.toggle('on',on);if(!on)return;gauge.classList.toggle('lip',closing);gauge.classList.toggle('go',!!now);gauge.classList.toggle('full',fill>.95);
    gauge.style.setProperty('--fill',fill.toFixed(2));if(closing)gauge.style.setProperty('--lip',Math.min(1,p.lipIn/1.8).toFixed(2));
  }
  // The camera list stands beside the pause button, whose width follows the name of its key.
  new ResizeObserver(()=>{const w=$('rideHelp').offsetWidth;if(w)$('v-ride').style.setProperty('--pauseWide',w+'px');}).observe($('rideHelp'));
  // The hints for each thing you do stay for ten seconds of doing it, then leave the view alone until you stand still. H has them all.
  const seen={};
  // While you ride, moving the mouse brings the bars back for a moment. A held button is a pop or a look around, not that.
  addEventListener('mousemove',e=>{if(state==='go'&&!e.buttons&&Math.hypot(e.movementX,e.movementY)>2){peek=performance.now()+2200;body.classList.add('peek');}});
  // On a phone a touch on the mountain does the same, and using one of the buttons keeps them there.
  addEventListener('pointerdown',e=>{if(state!=='go'||e.pointerType==='mouse'||!e.target.closest)return;if(peek?e.target.closest('#rec'):!e.target.closest('button,a,[role=dialog]')){peek=performance.now()+3500;body.classList.add('peek');}},true);
  let busyTill=0, namedTill=0, calm=false;
  return {
    /* Nothing to say just now, so the box with your trail and status leaves the picture. It stays a second after the last thing it said,
       and four when you come onto another trail. Contests, the story and your points keep it there (ridehud.css). */
    calm(on){const now=performance.now();if(!on)busyTill=now+1000;const v=on&&now>busyTill&&now>namedTill;if(v!==calm){calm=v;body.classList.toggle('calm',v);}},
    named(){namedTill=performance.now()+4000;},
    // Once a picture while the ride runs. `end` is how far the end of the rail is.
    tick(p,end){
      const now=performance.now(), dt=Math.min(.1,(now-last)/1000);last=now;const go=moving(p,dt);
      mode(go?'go':p.done?'done':p.going||p.foot?'stand':'wait');
      if(peek&&now>peek){peek=0;body.classList.remove('peek');}if(flash&&now>flash){flash=0;$('camPick').classList.remove('flash');}
      const does=p.surface==='air'?p.airTime>.4&&p.left<.6?'land':'air':p.rail?'rail':p.foot?'foot':p.way?'press':'snow';seen[does]=(seen[does]||0)+(go?dt:0);
      const quiet=go&&seen[does]>10;if(read.quiet!==quiet){read.quiet=quiet;body.classList.toggle('hintsRead',quiet);}
      speed(p);points(p,now/1000);pop(p,end);
    },
    paused(on){if(on){mode('paused');gauge.classList.remove('on');}else if(state==='paused')mode('stand');},
    // Said by the score in the middle, so the top line need not say it too.
    // What a landing paid towards your skills (storyui.js), after its points.
    xp(n){if(score.className==='won')score.insertAdjacentHTML('beforeend',` <i>${n} XP</i>`);},
    says:msg=>!!msg&&(msg===told||score.className==='open'&&score.firstChild.textContent===msg),
    camera(){flash=performance.now()+1500;$('camPick').classList.add('flash');},
    unit(){read.unit='';},
    // How strongly signs and popups show over the mountain. Warnings and buttons always show in full.
    signs(v){document.documentElement.style.setProperty('--signs',SIGNS[v]||SIGNS.light);}
  };
}
if(typeof module!=='undefined')module.exports={SPEED,SIGNS,makeTally,popLoad,makeGoing};
