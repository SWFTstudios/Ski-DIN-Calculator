/* Riding help on the screen: its page in the menu, the line that says what your hands did, and the offer of the next step. The steps themselves are in help.js. */
import {STEPS,SKILLS,helpOf,allOn,overall,nameOf,word,makeTeacher,say,offer} from './help.js';
const KEY='steez-help', SLOW={auto:'With full help',on:'Always',off:'Off'}, SHOWN=2600, SHORT=['Full help','Beginner','Easy','Medium','Hard','Expert','No help'];
/* o: state() the player, save(), redraw() dresses the rider again, world(), quiet() true when nobody should be taught, choice and choose from the menu,
   note the line's element and tip the offer's. */
export function makeHelpUI(o){
  let kept={};try{kept=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
  const teacher=makeTeacher(kept.log||{}), keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({log:teacher.log}));}catch{}};
  let till=0, shown='', offered='';
  const now=()=>helpOf(o.state());
  function set(h){const S=o.state();S.help=h;S.assist=word(h.air);o.save();o.redraw();}
  function tell(text,t=performance.now()){o.note.textContent=text;till=t+SHOWN;}
  function take(a){set({...now(),[a.skill]:a.to});teacher.clear(a.skill);keep();tell(`${SKILLS.find(s=>s.id===a.skill).name}: ${a.to} of 7, ${STEPS[a.to-1].name}`);}
  function draw(a){
    const id=a?a.skill+a.to:'';if(id===offered)return;offered=id;o.tip.hidden=!a;if(!a)return;
    o.tip.innerHTML=`<p>${offer(a)}</p><div><button class="main" data-help="yes">${a.to} of 7 · ${STEPS[a.to-1].name}</button><button data-help="no">Not now</button></div>`;
    o.tip.onclick=e=>{const k=e.target.closest('[data-help]')?.dataset.help;if(!k)return;if(k==='yes')take(a);else{teacher.clear(a.skill);keep();}draw(null);};
  }
  return {
    now,word:()=>word(now().air),
    slow(){const k=o.state().slowAir||'auto';return k==='on'||k==='auto'&&now().air===1?1.7:1;},
    // Once a picture while you ride: reads what the ride noted down, says it, and offers a step when you have come to a stop.
    tick(p,paused){
      const t=performance.now(), S=o.state(), quiet=o.quiet(), got=p.goes?.splice(0)||[];
      if(got.length&&!quiet){
        const h=now();for(const e of got)teacher.see(e,h);keep();if(S.hands!==false)tell(say(got.find(e=>!e.ok)||got.at(-1)),t);
        const a=S.grow==='auto'&&teacher.advice(h);if(a)take(a);
      }
      if(till&&t>till){till=0;o.note.textContent='';}
      const still=!paused&&!quiet&&(S.grow||'ask')==='ask'&&(p.v<.6&&p.surface==='snow'&&!p.down||p.done);
      draw(still?teacher.advice(now()):null);
    },
    set:{
      help:v=>{teacher.clear();keep();set(allOn(+v));},
      ...Object.fromEntries(SKILLS.map(s=>['help_'+s.id,v=>{teacher.clear(s.id);keep();set({...now(),[s.id]:+v});}])),
      grow:v=>{o.state().grow=v;o.save();},slowAir:v=>{o.state().slowAir=v;o.save();o.redraw();},hands:v=>{o.state().hands=v==='1';o.save();if(v!=='1')o.note.textContent='';}
    },
    menu:{title:'Riding help',note:()=>nameOf(now()),
      html(){
        const h=now(), n=overall(h), S=o.state(), names=Object.fromEntries(STEPS.map(s=>[String(s.id),`${s.id} · ${s.name}`]));
        return `${o.choice('help','How much help',STEPS.map(s=>[String(s.id),`${s.id} · ${SHORT[s.id-1]}`]),n)}<small>${n?STEPS[n-1].about:'Each skill has its own step. Pick one above to put them all on the same step.'}</small>
          <small>Nothing steers you or your camera on any step. The help is only in your pops, your balance, your landings and getting onto rails.</small>
          <h3>One skill at a time</h3>${SKILLS.map(s=>o.choose('help_'+s.id,s.name,names,h[s.id])).join('')}
          ${o.choice('grow','As you get better',{ask:'Ask me',auto:'Change by itself',off:'Leave it'},S.grow||'ask')}<small>Once most of your last eight goes would have worked a step up, you’re ready for less help with that skill. If it keeps going wrong, you’re offered more.</small>
          ${o.choice('hands','Say what your hands did',{1:'On',0:'Off'},+(S.hands!==false))}<small>After a pop, a rail or a spin: how early you let go, how far off you were. To see your hands next to the trick in slow motion, open a replay and tap the coach.</small>
          ${o.choice('slowAir','Slow motion in the air',SLOW,S.slowAir||'auto')}<small>Time to watch the trick while your hands do it. Not with friends, on a split screen or in contests, where everyone shares one clock.</small>`;
      }}
  };
}
