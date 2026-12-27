/* Learning a builder by finishing something. A card tells you the next thing to do, the button for it glows, and the card moves on when you have done it,
   however you did it. Any builder can use it: `host` is what the steps look at, `root` holds the buttons.
   A step is {say, more, glow: selector, or a function that gives one, begin(host), done(host, was), next: 'words on a button'}.
   `was` is whatever begin gave back. Call `update` after every change to the builder. */
export function makeLesson({steps,host,root,ended}){
  const card=document.createElement('div');card.className='lessonCard';card.setAttribute('role','status');let n=-1, was, over=false;
  const show=()=>{const s=steps[n];card.innerHTML=`<small>${n+1} of ${steps.length}</small><b></b><p></p><div>${s.next?'<button data-lesson="next" class="main"></button>':''}<button data-lesson="skip">Skip the lesson</button></div>`;
    card.querySelector('b').textContent=s.say;card.querySelector('p').textContent=s.more||'';if(s.next)card.querySelector('.main').textContent=s.next;};
  const go=()=>{n++;if(n>=steps.length)return stop(true);was=steps[n].begin?.(host);show();update();};
  function stop(finished=false){if(over)return;over=true;card.remove();root.querySelectorAll('.glow').forEach(e=>e.classList.remove('glow'));ended?.(finished);}
  function update(){
    if(over)return;if(steps[n].done?.(host,was))return go();
    if(card.parentNode!==root)root.append(card);const at=typeof steps[n].glow==='function'?steps[n].glow(host):steps[n].glow;
    root.querySelectorAll('.glow').forEach(e=>e.classList.remove('glow'));if(at)root.querySelectorAll(at).forEach(e=>e.classList.add('glow'));
  }
  card.addEventListener('click',e=>{const b=e.target.closest('[data-lesson]');if(!b)return;e.stopPropagation();b.dataset.lesson==='next'?go():stop();});
  go();return {update,stop,get step(){return over?-1:n;}};
}
