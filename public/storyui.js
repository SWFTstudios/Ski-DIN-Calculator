/* The story on screen: its page in the pause menu, one quiet line while you ride, and what the crew says at the bottom. story.js has the story itself.
   app: {esc, world(), saved(), keep(), save(), sport(), no(), run(id), ride(), menu()} */
import {CHAPTERS,HOME,SKILLS,career,knack,makeStory,overall,rating,stepOf} from './story.js';
export function makeStoryScreen(app){
  const $=id=>document.getElementById(id), {esc}=app;
  let on=false, sport='', c=null, S=null, said='', till=0, drawn=0, fresh=[], before=null, busy=false, ended=false, note='';
  // One career for skis and one for the board, both kept with the rider.
  // Signing in and saving to the account swap the rider's data for a new copy. The career moves into that copy, or everything from then on is lost.
  function load(){
    const k=app.sport(), all=app.saved();if(k===sport&&c){if(all[k]!==c)all[k]=Object.assign(c,career(all[k]));return;}
    sport=k;c=all[k]=career(all[k]);S=makeStory(c);fresh=[];before=null;
  }
  // Whether you were in the story, for as long as this tab lives: a phone loads the page again whenever it likes, and so does a new version.
  const TAB='steez-in-story', stay=v=>{try{v?sessionStorage.setItem(TAB,'1'):sessionStorage.removeItem(TAB);}catch{}};
  let back=false;try{back=sessionStorage.getItem(TAB)==='1';}catch{}
  const line=t=>{const el=$('storyLine');if(el.textContent!==t)el.textContent=t;};
  const say=t=>{said=t;till=performance.now()+4200;};
  const playing=()=>on&&!!app.world()&&!app.no()&&app.world().currentRun() in HOME;
  function leave(){back=false;stay(false);if(!on&&!document.body.classList.contains('story'))return;on=false;line('');document.body.classList.remove('story');const p=app.world()?.stats();if(p)delete p.knack;}

  function status(){
    const at=stepOf(c);if(!at)return 'The Local, done';
    const here=at.left.filter(g=>g.run===app.world().currentRun()), g=here[0]||at.left[0], far=S.far(g);
    return `${g.title}${far?' · '+far:''}${here.length?'':' · '+HOME[g.run]}`;
  }
  // Once a picture while you ride. Leaving the home hill, or starting a lesson, ends the story until you come back to it.
  function tick(p){
    if(back&&!app.no()){back=false;if(app.world().currentRun() in HOME){on=true;document.body.classList.add('story');}else stay(false);}
    if(!on)return;if(!playing()){leave();return;}load();
    p.knack=knack(c);if(ended&&!p.done){ended=false;fresh=[];}const now=performance.now(), news=S.tick(p,app.world().currentRun());
    for(const n of news){
      if(n.goal){fresh.push(n.goal);say('Done: '+n.goal.title);}
      else if(n.step)say('Next: '+n.step.name);
      else if(n.over){say('You’re in the crew');app.over?.();}
      else if(n.up&&now>till)say(n.up.map(k=>`${SKILLS[k].name} ${rating(c,k)}`).join(' · '));
    }
    if(news.length)news.some(n=>n.goal)?app.save():app.keep();
    if(news.length||now-drawn>250){drawn=now;line(p.done?'':now<till?said:status());}
  }

  // `here` is the hill the big button already takes you to, so only goals somewhere else get a button of their own.
  const goal=(g,here='')=>`<li class="${c.done[g.id]?'ok':''}"><i aria-hidden="true">${c.done[g.id]?'✓':''}</i><span><b>${esc(g.title)}</b>${c.done[g.id]?'<small class="hush">Done</small>':`<small>${esc(g.how)}</small>`}</span>${here&&g.run!==here&&!c.done[g.id]?`<button data-to="${g.run}" aria-label="Go to ${esc(HOME[g.run])}: ${esc(g.title)}">${esc(HOME[g.run].replace(/^The /,''))}</button>`:''}</li>`;
  const quote=w=>`<blockquote><b>${esc(w.who)}</b>${esc(w.say)}</blockquote>`;
  const skills=()=>`<dl class="skills">${Object.entries(SKILLS).map(([k,s])=>{const r=rating(c,k), up=before&&r-before[k];return `<div><dt>${s.name}<small>${s.about}</small></dt><dd>${r}${up>0?`<em>+${up}</em>`:''}</dd><i aria-hidden="true" style="--at:${((c.skills[k]-55)/44).toFixed(3)}"></i></div>`;}).join('')}</dl>`;

  // The bottom of the hill: what you got done, what the crew says, and where to go next. Drawn again when the recording is ready, so `fresh` stays until you ride off.
  function finish(){
    if(!playing()||!c)return '';ended=true;
    const at=stepOf(c), here=app.world().currentRun(), todo=at?.left.map(g=>`<li><i aria-hidden="true"></i><span><b>${esc(g.title)}</b></span>${g.run!==here?`<button data-to="${g.run}">${esc(HOME[g.run].replace(/^The /,''))}</button>`:''}</li>`).join('');
    const next=at?`${quote(at.step)}<ul class="goals">${todo}</ul>`:`${quote(CHAPTERS[0].end)}<p>Chapter one is done. The next one starts with your first contest.</p>`;
    const html=`<div class="storyEnd"><p class="evName">${esc(at?at.step.name:CHAPTERS[0].name)} · Rating ${overall(c)}</p>${fresh.length?`<p class="got"><b>Done</b> ${fresh.map(g=>esc(g.title)).join(', ')}</p>`:''}${next}</div>`;
    return html;
  }
  function wire(el){el.querySelector('.storyEnd')?.addEventListener('click',e=>{const b=e.target.closest('[data-to]');if(b){e.stopPropagation();go(b.dataset.to,b);}});}
  // Up to the top of one of the three hills, with the story on.
  async function go(run='laps',b=null){
    const no=app.no();if(no)return no;if(busy)return '';busy=true;if(b)b.textContent='Riding up…';
    try{
      if(!await app.run(run))return 'Couldn’t load that hill. Check your signal and try again.';
      load();on=true;back=false;stay(true);before=Object.fromEntries(Object.keys(SKILLS).map(k=>[k,rating(c,k)]));fresh=[];till=0;document.body.classList.add('story');
      app.world().stats().knack=knack(c);app.world().resetRun();app.ride();return '';
    }finally{busy=false;}
  }

  const menu={
    title:'Story',note:()=>{load();return stepOf(c)?.step.name||'';},
    html(){
      load();const at=stepOf(c), started=Object.keys(c.log).length||Object.keys(c.done).length, chapter=at?.chapter||CHAPTERS[0], i=at?chapter.steps.indexOf(at.step):-1;
      return `${started?`<div class="rated"><b>${overall(c)}</b><span>${sport==='board'?'Snowboarder':'Skier'}<small>${at?'Local at Steez Mountain':'One of the crew'}</small></span></div>`:'<p>You’re a local at Steez Mountain, and nobody has heard of you yet. Land tricks, get better, and ride your way up to the biggest contests there are.</p>'}
        <button class="main" data-to="${at?.left[0].run||'laps'}">${on?'Back to the top':started?'Carry on':'Start the story'}</button>${on?'<button data-quit>Leave the story</button>':''}
        <p class="msg" role="alert">${esc(note)}</p>
        <h3>1. ${esc(chapter.name)}</h3>${at?`<p class="soft">${esc(at.step.name)}, part ${i+1} of ${chapter.steps.length}</p>${quote(at.step)}<ul class="goals">${at.step.goals.map(g=>goal(g,at.left[0].run)).join('')}</ul>`:quote(chapter.end)}
        <h3>Your skills</h3>${skills()}<small>They grow with what you land. New tricks teach you most. At 99 you ride just like in Free Ride, and until then a little below it. Free Ride itself never changes.</small>
        <h3>Still to come</h3><ol class="chapters" start="2">${CHAPTERS.slice(1).map(x=>`<li><b>${esc(x.name)}</b><small>${esc(x.about)}</small></li>`).join('')}</ol>`;
    },
    wire(el,redraw){
      note='';el.onclick=async e=>{
        const b=e.target.closest('button');if(!b)return;if('quit' in b.dataset){leave();redraw();return;}
        if(!b.dataset.to)return;el.setAttribute('aria-busy','true');const why=await go(b.dataset.to,b);el.removeAttribute('aria-busy');if(why&&el.isConnected){note=why;redraw();}
      };
    }
  };
  return {menu,tick,finish,wire,leave,go,get on(){return on;}};
}
