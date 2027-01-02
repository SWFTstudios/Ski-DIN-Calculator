/* The buttons and the talk card for hanging out at the base. hangout.js knows what is in reach, this puts it on screen and passes on your choice. */
import {LINES} from './smalltalk.js';
import {GESTURES} from './hangout.js';
import {MOODS} from './talks.js';
import * as WALLET from './wallet.js';
import {idOf,sorted} from './reach.js';
export function makeHangUI({world,online,about,lift,rest,shop,shelf,clear,card,purse}){
  const H=()=>world()?.hang;H().about=about;H().lift=lift;H().shop=shop;H().shelf=shelf;H().bunk=rest;
  let lines=false, at=0, drawn='', offers=[], hush=0;
  const talk=()=>lines==='gestures'?{name:'Gestures',level:-1,line:'',answers:GESTURES.map(g=>g[0])}:lines?{name:'To your group',level:-1,line:'',answers:LINES}:H()?.talk, many=()=>talk()?.answers.length||0;
  function shut(){if(lines)lines=false;else H().close();draw();}
  function pick(i){const t=talk();if(!t||i<0||i>=t.answers.length)return;at=0;if(lines==='gestures'){H().gesture(GESTURES[i][1]);lines=false;}else if(lines){if(online.line(i))Object.assign(world().stats(),{msg:`You: “${LINES[i]}”`,ttl:2});lines=false;}else H().answer(i);draw();}
  // Your cash and energy, while you are on foot at the base.
  let had='';
  function money(p){const on=!!(p?.foot&&!(p.sled>0)&&H()?.there), t=on?`${WALLET.owes()?`You owe $${WALLET.owes()}`:`$${WALLET.cash()}`} · Energy ${Math.round(WALLET.energy())}`:'';if(t===had)return;had=t;purse.hidden=!on;purse.textContent=t;}
  /* Everything in reach: what other things in the world offer (reach.js) and what the base has, the most useful first. */
  const free=p=>!!p?.foot&&!p.fix&&!p.tumble&&!p.seated&&!p.crawling;
  function look(p){const w=world();return offers=!free(p)||talk()?[]:sorted([...w.doable?.list(p)||[],...H()?.on&&!(p.sled>0)?H().offers():[]]);}
  function draw(){
    const p=world()?.stats();money(p);if(lines===true&&!online.company)lines=false;const t=talk(), key=t?JSON.stringify([t.name,t.level,t.you,t.line,t.answers,t.tags,t.over,t.note,t.heart,t.pic,t.needs?.of.map(n=>Math.round(n.v*20)),t.needs?.want?.k,at]):'';if(key===drawn)return;const was=!!drawn;drawn=key;
    card.hidden=!t;card.classList.toggle('small',!!t?.over);document.body.classList.toggle('duo',!!t?.over);document.body.classList.toggle('chatting',!!t);document.body.classList.toggle('shopping',!!t&&!!(H()?.goods?.open||H()?.teller));if(!!t!==was&&p){clear();hush=performance.now();}if(!t)return;
    const el=(tag,text,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text)e.textContent=text;return e;}, head=el('header'), name=el('b',t.name);
    if(t.line)name.translate=false;head.append(name);if(t.level>=0){const pips=el('span','','pips');pips.setAttribute('role','img');pips.setAttribute('aria-label',t.levelName);for(let i=1;i<4;i++)pips.append(el('i','',i<=t.level?'on':''));if(t.heart)pips.append(el('b','♥','love'));head.append(pips,el('small',t.note||(t.mood?`${t.levelName} · ${t.mood}`:t.levelName)));}else if(t.note)head.append(el('small',t.note));
    if(t.pic){const i=el('i','','pic');i.setAttribute('aria-hidden','true');i.style.cssText=t.pic;head.prepend(i);}
    const x=el('button',t.bye||'Bye','bye');x.onclick=shut;head.append(x);
    // What they want and need: four bars, and in words what would make their day.
    let wants=null;if(t.needs){wants=el('div','','needs');const {of,want}=t.needs;for(const n of of){const b=el('span','',n.k===want?.k?'low':''), i=el('i');b.setAttribute('role','img');b.setAttribute('aria-label',`${n.name}: ${n.v<.25?'very low':n.v<.42?'low':n.v<.75?'good':'full'}`);i.style.setProperty('--n',Math.max(.04,n.v).toFixed(2));b.append(el('b',n.name),i);wants.append(b);}if(want)wants.append(el('small',want.say));}
    const say=el('div','','say');say.setAttribute('aria-live','polite');if(t.you)say.append(el('p',t.you,'you'));for(const l of t.line.split('\n').filter(Boolean))say.append(el('p',l));
    const list=el('div','',lines?'answers lines':'answers');t.answers.forEach((a,i)=>{const b=el('button','',i===at?'at':''), [mood,hint]=t.tags?.[i]||[];b.append(el('span',a));if(hint)b.append(el('small',hint));if(mood){b.dataset.mood=mood;b.append(el('em',MOODS[mood][0]));}b.onclick=()=>pick(i);list.append(b);});
    card.replaceChildren(head,...wants?[wants]:[],...t.line?[say]:[],...t.answers.length?[list]:[]);
  }
  const run={hang0:()=>offers[0]?.run(),hang1:()=>offers[1]?.run(),hang2:()=>offers[2]?.run(),hangUp:()=>H().stand(),hail:()=>H().greet(),gestures:()=>{lines='gestures';at=0;draw();},lines:()=>{lines=true;at=0;draw();}};
  return {draw,run,
    /* Your kit bar has room for four buttons. What is in reach comes first, and the rest of the usual ones move to its second page. */
    rows(p,rows,more){
      if(!free(p)){offers=[];return rows;}if(talk())return [];look(p);if(!H().on&&!offers.length)return rows;
      const own=offers.map((o,i)=>['hang'+i,o.label]), say=online.company?[['lines','Say something']]:[], hail=['hail',H().five?'High five':'Wave'];
      if(H().busy)return [...own.slice(0,2),H().dancing?['hail','Cheer']:hail,['hangUp',H().dancing?'Stop dancing':'Stand up']];
      if(more)return [...rows.filter(r=>r[0]==='hop'),...say,H().five?hail:['gestures','Gestures'],['more','Back']];
      const kit=rows.filter(r=>['haul','bindings'].includes(r[0]));if(p.lost&3)return rows;
      return !own.length?rows:[...own.slice(0,kit.length?1:2),...kit.length?kit:rows.filter(r=>r[0]==='jog'),['more','Moves']];
    },
    // The pop button, twice the space bar's job on foot: whatever is offered first, or the answer that is lit up.
    press(p){if(performance.now()-hush<250)return true;if(talk()){many()?pick(at):shut();return true;}if(!free(p))return false;look(p);if(!H().on&&!offers.length)return false;const near=!H().busy&&!p.haul&&Math.hypot(p.s-p.kit.s,p.x-p.kit.x)<=world().reach;if(!offers.length||(near||p.haul)&&!((offers[0].rank??4)>=5))return H().busy;offers[0].run();return true;},
    cycle(by){if(!talk())return false;at=(at+by+Math.max(1,many()))%Math.max(1,many());draw();return true;},
    // Keys while the card is open: 1 to 9 answer, arrows and Enter choose, Escape says goodbye.
    key(e){if(!talk()||e.repeat)return !!talk();const n=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);if(n)pick(n[1]-1);else if(e.code==='Escape')shut();else if(['ArrowDown','ArrowRight','KeyS','KeyD','Tab'].includes(e.code))this.cycle(1);else if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(e.code))this.cycle(-1);else if(['Enter','Space'].includes(e.code))this.press(world().stats());else return false;return true;},
    /* For the round buttons (footpad.js): everything in reach, and running one by its id, so a press that arrives late never does something else. */
    acts:p=>look(p).map(o=>({id:idOf(o),label:o.label,icon:o.icon||'hand',rank:o.rank??4,left:o.left})),
    act(id){const o=offers.find(o=>idOf(o)===id)||look(world()?.stats()).find(o=>idOf(o)===id);if(!o)return false;o.run();draw();return true;},
    // What you can answer right now, for a phone in your hand while the talk is on the big screen.
    get choices(){const t=talk();return t?{title:t.name,bye:t.bye||'Bye',list:t.answers.map((a,i)=>[a,t.tags?.[i]?.[0]||''])}:null;},
    choose(i){if(!talk())return;i<0?shut():pick(i);},
    get open(){return !!talk();}};
}
