/* The people you know: a page in the menu with a gauge for each of them, starting over with everybody, and the buttons for snowballs.
   What they feel is in social.js, what happens on the hill in crowdlife.js. */
import {ASKS} from './crowdlife.js';
// The last thing between you, for the page. Whole sentences, so they can be translated.
const LAST={snake:'You snaked them.',cut:'You cut them off at a jump.',bump:'You bumped into them.',crash:'You knocked them over.',land:'You landed on them.',spray:'You sprayed them with snow.',ball:'You hit them with a snowball.',nice:'They saw you land a good one.',help:'You stopped to help them.',beat:'You beat them in a contest.',lost:'They beat you in a contest.'};
const SHOWN=12;
export function makePeopleUI({world,choice,esc,state,save}){
  const L=()=>world()?.life, S=state;let more=false, sure=false;
  const apply=()=>{const on=L()?.on;if(on){on.solid=S().solid!=='through';on.bubbles=S().bubbles!=='off';on.balls=S().snowballs!=='off';}};
  const pick=(key,v)=>{S()[key]=v;save();apply();};
  const ago=t=>{const d=Math.floor((Date.now()-t)/864e5);return d<1?'Today':d<2?'Yesterday':`${d} days ago`;};
  function person(o){
    const g=Math.round(o.gauge*50), side=g<0?`right:50%;width:${-g}%`:`left:50%;width:${g}%`, last=o.last&&LAST[o.last.w];
    return `<li><b translate="no">${esc(o.name)}</b><em>${o.feel}</em><i class="gauge ${g<0?'cross':''}" aria-hidden="true"><i style="${side}"></i></i>${last?`<small>${last} <span>${ago(o.last.t)}${o.last.at?` · <span translate="no">${esc(o.last.at)}</span>`:''}</span></small>`:''}</li>`;
  }
  function list(){
    const all=L()?.social.list()||[], some=more?all:all.slice(0,SHOWN);
    if(!L()?.social.alone)return '<p>You are riding with friends, so everyone else out here is a stranger today. The people you know are waiting for you when you ride alone.</p>';
    return all.length?`<ul class="folk">${some.map(person).join('')}</ul>${all.length>some.length?`<button type="button" data-folk="more">Show all ${all.length}</button>`:''}`:'<p>Nobody knows you yet. Go for a ride, talk to people at the base, and watch whose line you cut.</p>';
  }
  const again=()=>`<div class="again">${sure?'<p>Everyone forgets you, friends too. Your cash, gear, tricks and story stay.</p><div class="two"><button type="button" data-folk="yes">Yes, start over</button><button type="button" data-folk="no">Keep them</button></div>':'<button type="button" data-folk="ask">Start over with everyone</button>'}</div>`;
  const body=()=>`${list()}
      ${choice('solid','Running into people',{on:'You bump and crash',through:'Ride through them'},S().solid||'on')}
      ${choice('bubbles','Speech bubbles',{on:'On',off:'Off'},S().bubbles||'on')}
      ${choice('snowballs','Snowballs',{on:'On',off:'Off'},S().snowballs||'on')}<small>Friends online always pass through each other.</small>
      ${L()?.social.alone&&L().social.list().length?again():''}`;
  return {apply,
    set:{solid:v=>pick('solid',v),bubbles:v=>pick('bubbles',v),snowballs:v=>pick('snowballs',v)},
    note(){const l=L()?.social.list()||[], n=l.filter(o=>o.gauge>=.12).length, bad=l.filter(o=>o.gauge<-.22).length;return [n&&(n===1?'1 friend':n+' friends'),bad&&`${bad} annoyed`].filter(Boolean).join(', ');},
    html:()=>`<div id="folkPage">${body()}</div>`,
    wire(el){sure=more=false;const page=el.querySelector('#folkPage');page.onclick=e=>{const k=e.target.closest('[data-folk]')?.dataset.folk;if(!k)return;if(k==='more')more=true;else if(k==='ask')sure=true;else{if(k==='yes'){L().social.forget();world().hang.contacts?.forget();world().hang.needs?.forget();more=false;}sure=false;}page.innerHTML=body();if(sure)page.querySelector('.again').scrollIntoView({block:'nearest'});};},
    run:{ball:()=>L()?.pitch(),say0:()=>L()?.answer(0),say1:()=>L()?.answer(1),say2:()=>L()?.answer(2)},
    // Standing still, a snowball is a button. After somebody hits you with one, your answers take the row for a moment.
    rows(p,rows,moves){
      const l=L();if(!l?.can||p.fix||p.tumble||p.crawling||p.hang||document.body.classList.contains('chatting'))return rows;
      if(l.asks)return l.asks.map((t,i)=>['say'+i,t]);
      if(p.foot?!moves&&!l.target:!rows.length||p.seated)return rows;
      return p.foot&&!moves?[['ball','Throw a snowball'],...rows.filter(r=>r[0]!=='jog')].slice(0,4):[...rows.slice(0,moves?4:3),['ball','Throw a snowball'],...rows.slice(moves?4:3)];
    },
    key(e){if(e.repeat||!L()?.asks)return false;const n=/^(?:Digit|Numpad)([1-3])$/.exec(e.code);return n?L().answer(n[1]-1):false;}
  };
}
