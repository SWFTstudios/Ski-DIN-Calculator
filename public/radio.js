/* The radio on a backcountry run: short lines from whoever is out there with you, as text on the screen with a click of the radio. `makeRadio` decides who says
   what and when, from plain numbers, so a test can ride it. Only people who are really on the hill talk: your crew, and the pilot when you are alone.
   Every line is a whole English sentence, so it can be translated (docs/languages.md) and recorded later (voices.js). docs/heli-skiing.md. */
import {DROPS} from './cloudbreak.js';
import {reading} from './voices.js';
export const NAMES={pip:'Pip',moss:'Moss',juno:'Juno',tuck:'Tuck',pilot:'Pilot'};
export const LINES={
  air:{pip:['Look at that. Not one track.'],moss:['Quiet up here.'],juno:['I call first tracks.'],tuck:['I am filming all of this.'],pilot:['Top of the clouds. Enjoy the view.']},
  drop:{pip:['Last one down makes dinner!'],moss:['Dropping.'],juno:['Try to keep up!'],tuck:['Camera is rolling. Make it look good.'],pilot:['You are clear to drop. See you at the bottom.']},
  cliff:{pip:['Cliff ahead! Keep your speed.'],moss:['Drop coming up.'],juno:['Cliff right below you. Do not go around it.'],tuck:['There is a drop below you. I want that shot.'],pilot:['There is a cliff below you. Your call.']},
  pillows:{pip:['Pillows! It is like jumping on a bed.'],moss:['Soft and slow through here.'],juno:['Pillows. Hit every single one.'],tuck:['Bounce through these, I have the angle.']},
  big:{pip:['That was huge!'],moss:['Nice float.'],juno:['Okay, that was good.'],tuck:['Got it. That one is going in the film.']},
  fell:{pip:['You okay? That was a lot of snow.'],moss:['You good?'],juno:['Shake it off. We are waiting.'],tuck:['Are you okay? I kept filming, sorry.'],pilot:['I saw that. Are you all right down there?']},
  mine:{pip:['I am fine! I have snow in my ears.'],moss:['Down. All good.'],juno:['Nobody saw that.'],tuck:['Fell over. The camera is okay!']},
  boast:{pip:['Did you see that one?'],moss:['That felt long.'],juno:['Beat that!'],tuck:['Somebody please tell me you saw that.']},
  cloud:{pip:['Into the cloud. Stay close!'],moss:['Can not see much. Go easy.'],juno:['Follow my voice through the cloud.'],tuck:['The lens is all white in here.'],pilot:['You are going into the cloud. Take it easy.']},
  trees:{pip:['Trees next. Shout if you stop.'],moss:['Trees. Look at the gaps.'],juno:['Trees! Pick a gap and go.'],tuck:['My favourite part. See you between the trees.']},
  wait:{pip:['Take your time. We are right here.'],moss:['No rush.'],juno:['Ready when you are!'],tuck:['Nice spot for a photo.']},
  bottom:{pip:['I can smell the hangar kitchen. One more?'],moss:['Good one. Again?'],juno:['Again! The helicopter is right there.'],tuck:['That is the best footage I have. Another flight?'],pilot:['I am on the pad. Ride over if you want another flight.']}
};
/* What to listen for. `now(w)` says whether it is happening, `once` that it is said one time on each run. The first in the list goes first. */
const GAP=6.5;
/* `rand` for tests. `step(dt, w)` gives back {who, text, kind} when somebody presses the button. `w`: {shot (of the flight, or ''), p (you), crew [{id, p}], line (the id of the line you are on),
   above (metres above the clouds)}. */
export function makeRadio(rand=Math.random){
  let quiet=0, said=new Set(), last='', was=null, still=0, air=0, mates={}, flew=false, order=[];
  const reset=()=>{said=new Set();still=0;was=null;mates={};quiet=.4;};
  const pick=(ids,kind)=>{const can=ids.filter(id=>LINES[kind][id]);if(!can.length)return '';const fresh=can.filter(id=>id!==last);return (fresh.length?fresh:can)[Math.floor(rand()*(fresh.length||can.length))];};
  function step(dt,w){
    const {p,crew,line,shot}=w, ids=crew.map(c=>c.id), folk=ids.length?ids:['pilot'];quiet-=dt;
    const say=(kind,from=folk,once=true)=>{if(once&&said.has(kind))return null;const who=pick(from,kind);if(!who)return null;if(once)said.add(kind);last=who;quiet=GAP;const l=LINES[kind][who];return {who,kind,text:l[Math.floor(rand()*l.length)]};};
    if(shot==='pad'){reset();flew=true;return null;}
    if(shot){if(!flew){reset();flew=true;}if(shot==='cabin'&&quiet<=0)return say('air');if(shot==='leave'){flew=true;return null;}return null;}
    if(flew||was&&p.s<was.s-120){reset();flew=false;} // a new run
    // What just happened is told at once or not at all.
    const before=was;was={s:p.s,falls:p.stats.falls,surface:p.surface,air:p.airTime,above:w.above};if(!before)return null;
    air=p.surface==='air'?Math.max(air,p.airTime):air;const landed=before.surface==='air'&&p.surface!=='air', flown=landed?air:0;if(p.surface!=='air')air=0;
    let theirs=null;for(const c of crew){const m=mates[c.id]||={falls:c.p.stats?.falls||0,air:0}, f=c.p.stats?.falls||0;if(f>m.falls)theirs=['mine',c.id];if(c.p.surface==='air')m.air=Math.max(m.air,c.p.airTime||0);else{if(m.air>1.5&&f===m.falls)theirs||=['boast',c.id];m.air=0;}m.falls=f;}
    still=p.v<.6&&!(p.tumble>0)&&p.s<3450?still+dt:0;
    if(p.stats.falls>before.falls&&quiet<GAP-1.5)return say('fell',folk,false);
    if(quiet>0)return null;
    const d=DROPS.find(d=>d.id===line), next=d?.cliffs?.find(s=>p.s>s-120&&p.s<s-45);
    if(!said.has('drop')&&p.s<420)return say('drop');
    if(next&&!said.has('cliff'+next)&&p.v>4){said.add('cliff'+next);return say('cliff',folk,false);}
    if(flown>1.35&&!(p.tumble>0))return say('big',folk,false);
    if(theirs)return say(theirs[0],[theirs[1]],false);
    if(d?.pillows&&p.s>d.pillows[0]&&p.s<d.pillows[1]&&!said.has('pillows'))return say('pillows');
    if(w.above<38&&w.above>-5&&!said.has('cloud'))return say('cloud');
    if(p.s>2260&&p.s<2700&&!said.has('trees'))return say('trees');
    if(p.s>3470&&!said.has('bottom'))return say('bottom');
    if(still>9&&crew.length){still=-40;return say('wait',folk,false);}
    return null;
  }
  return {step,reset};
}
/* On screen. `click(on)` is the sound of the button. */
export function makeRadioView(el,click=()=>{}){
  let off=0;
  const hide=()=>{clearTimeout(off);el.hidden=true;};
  return {hide,show({who,text}){
    if(!el.firstChild)el.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v5M7 8h10v12a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1zM10 11.500h4M10 14h4M14 17.500h.01"/></svg><p><b translate="no"></b><span></span></p>';
    const b=el.querySelector('b');b.textContent=NAMES[who];b.translate=who==='pilot';el.querySelector('span').textContent=text;el.hidden=false;el.classList.remove('in');void el.offsetWidth;el.classList.add('in');click(true);clearTimeout(off);off=setTimeout(()=>{hide();click(false);},1000*(1+reading(text)));
  }};
}
