/* The computer asks what you are going for, one question at a time, and hands over the answers. Any builder can use it: it knows nothing of parks.
   A question is {id, ask, from: [[value, title, note], ...], when(answers)}. Put `html` on a page and give `press` the button that was pressed. */
export function makeAsk({questions,done,quit,esc=t=>t,roll=Math.random}){
  let answers={}, asked=[];
  const next=()=>questions.find(q=>!Object.hasOwn(answers,q.id)&&(!q.when||q.when(answers)));
  const left=()=>{const all=questions.filter(q=>asked.includes(q.id)||!q.when||q.when(answers));return [asked.length+1,all.length];};
  return {
    get answers(){return {...answers};},
    get html(){const q=next();if(!q)return '';const [n,of]=left();
      return `<div class="ask"><small>Question ${n} of ${of}</small><h4 tabindex="-1">${esc(q.ask)}</h4><div class="parkNew">${q.from.map(([v,title,note])=>`<button data-ask="${v}"><b>${esc(title)}</b><small>${esc(note||'')}</small></button>`).join('')}</div>
        <div class="row"><button data-ask-do="back">${asked.length?'Back':'Not now'}</button>${asked.length?'<button data-ask-do="rest">Surprise me</button>':''}</div></div>`;},
    press(b){const {ask,askDo}=b.dataset, q=next();
      if(askDo==='back'){if(!asked.length)return quit();delete answers[asked.pop()];return;}
      if(askDo==='rest'){for(let o;o=next();){answers[o.id]=o.from[Math.floor(roll()*o.from.length)][0];asked.push(o.id);}return done({...answers});}
      if(!q||!q.from.some(f=>f[0]===ask))return;answers[q.id]=ask;asked.push(q.id);if(!next())return done({...answers});}
  };
}
