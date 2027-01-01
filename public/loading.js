/* The loading screen of the ride: pictures from the game fade in and out while the 3D arrives, with a bar that shows how far along it is.
   It also looks after a start that goes wrong. The 3D is about 300 small files, and one that got lost on a weak signal, or came from the version before in
   the middle of a publish, used to end in "3D isn't available" for good. Now a part is asked for again, then the page starts over by itself, and only
   then does it ask you. How it works: docs/loading.md. Runs before everything else, so it is there from the first moment. */
{
const box=document.getElementById('loading'), $=q=>box.querySelector(q), art=$('.art'), bar=$('[role=progressbar]'), PICTURES=['film','hollow','newyork','rider','foundry','leviathan'];
const COUNT='steez-files', TRIES='steez-again', keep=(store,k,v)=>{try{return v===undefined?store.getItem(k):v===null?store.removeItem(k):store.setItem(k,v);}catch{return null;}}; // private windows may refuse
const wait=ms=>new Promise(ok=>setTimeout(ok,ms)), riding=()=>document.body.dataset.view==='ride';
const STAGES={parts:[0,.7],pieces:[.7,.8],world:[.8,.92],picture:[.92,1]}; // how much of the bar each stage takes
let at=0, files=0, stage='parts', over=false, shown=-1, turn=0, slow=0;
const total=Math.max(120,+keep(localStorage,COUNT)||300);

// The bar never goes back.
function show(p){
  at=Math.max(at,Math.min(1,p));const n=Math.floor(at*100);if(n===shown)return;shown=n;
  box.style.setProperty('--ride-progress',at);bar.style.setProperty('--p',at);bar.setAttribute('aria-valuenow',n);$('b').textContent=n+'%';
}
const within=k=>{const [a,b]=STAGES[stage];show(a+(b-a)*k);};
const say=t=>{if($('p').textContent!==t)$('p').textContent=t;};
const seen=new PerformanceObserver(l=>{for(const e of l.getEntries())if(e.name.startsWith(location.origin)&&!/\/(api|media|art)\//.test(e.name))files++;if(stage==='parts')within(Math.min(.98,files/total));});
try{seen.observe({type:'resource',buffered:true});}catch{}

// The pictures. The next one is only fetched once this one is up, so they never hold up the game itself.
let first=(+keep(localStorage,'steez-art')||0)%PICTURES.length;keep(localStorage,'steez-art',first+1);
async function slides(){
  for(let i=first;!over;i++){
    const img=new Image();img.alt='';img.src='/art/load-'+PICTURES[i%PICTURES.length]+'.webp';
    try{await img.decode();}catch{await wait(1500);continue;}
    if(over)return;const old=[...art.children];art.append(img);img.getBoundingClientRect();img.classList.add('on');
    await wait(1300);old.forEach(o=>o.remove());await wait(2200);
  }
}
const open=()=>{if(!turn){turn=1;slides();}clearTimeout(slow);slow=setTimeout(()=>{if(!over&&stage==='parts'&&$('.loadActs').hidden)say('Your signal is slow. Still loading.');},15000);};

/* Ask for a part again when it doesn't arrive. Some browsers remember that a script failed and won't fetch it twice on one page, then `failed` starts the page over. */
async function sure(get,times=3){for(let n=0;;n++)try{return await get();}catch(e){if(n>=times-1||e instanceof SyntaxError)throw e;console.warn(e);await wait([600,1800,4000][n]);}}

function ask(e){
  const gl=/webgl/i.test(e?.message), off=navigator.onLine===false;
  say(off?'You are offline. The ride needs a signal the first time.':gl?'Your device could not start the 3D. Close other tabs and apps, then try again.':'Part of the game did not arrive. Check your signal, then try again.');
  $('.why').textContent=String(e?.message||e||'').replaceAll(location.origin,'').slice(0,140);$('.loadActs').hidden=false;box.classList.add('stuck');bar.hidden=$('b').hidden=true;
  addEventListener('online',()=>again(),{once:true});
}
const again=()=>{keep(sessionStorage,TRIES,null);location.reload();};
/* The start went wrong. On the ride the page starts over by itself, twice at most, a little later each time. On any other page nothing is interrupted: it starts over once you go to ride. */
function failed(e){
  over=over||!riding();
  const go=async()=>{const n=+keep(sessionStorage,TRIES)||0, kept=keep(sessionStorage,TRIES,n+1)!==null&&+keep(sessionStorage,TRIES)===n+1;
    if(n<2&&kept&&navigator.onLine!==false){say('Trying again.');await wait(n?6000:1200);if(riding())return location.reload();}
    ask(e);};
  if(riding())go();else addEventListener('hashchange',function back(){if(!riding())return;removeEventListener('hashchange',back);location.reload();});
}
function done(){
  if(over)return;show(1);over=true;clearTimeout(slow);seen.disconnect();keep(sessionStorage,TRIES,null);keep(localStorage,COUNT,files);
  box.classList.add('gone');setTimeout(()=>{box.hidden=true;art.replaceChildren();},700);
}
$('[data-again]').onclick=again;$('[data-tips]').onclick=()=>{location.hash='tricks';};

/* An iPhone takes the 3D away from a page when memory runs out, or after a long time in the background, and mostly gives it back. */
let gone=0;
function watch(canvas){
  canvas.addEventListener('webglcontextlost',()=>{gone=1;if(!document.hidden)late();});
  document.addEventListener('visibilitychange',()=>{if(gone&&!document.hidden)late();});
  canvas.addEventListener('webglcontextrestored',()=>{gone=0;clearTimeout(slow);if(over)box.hidden=true;});
  // Hand the 3D back when the page goes, or an iPhone can count it as still in use and refuse the next one.
  addEventListener('pagehide',e=>{if(!e.persisted)(canvas.getContext('webgl2')||canvas.getContext('webgl'))?.getExtension('WEBGL_lose_context')?.loseContext();});
}
const late=()=>{clearTimeout(slow);slow=setTimeout(()=>{if(!gone)return;box.hidden=false;box.classList.remove('gone');ask(Error('WebGL was taken away'));},4000);};

globalThis.LOADING={sure,failed,done,watch,
  stage(s,k=0){stage=s;within(k);if(s!=='parts'&&$('.loadActs').hidden)say('Getting the mountain ready');},
  begin(){box.classList.remove('early');if(riding())open();else addEventListener('hashchange',()=>{if(!over&&riding())open();});}};
// The page doesn't know yet where you are going, so look at the address. Someone new gets the welcome instead.
let known=false;try{known=!!JSON.parse(localStorage.getItem('laps-v1'))?.intro;}catch{}
if(/^#(lesson-|practice-|run-)/.test(location.hash)||known&&location.hash==='#ride'){box.classList.add('early');open();}
}
