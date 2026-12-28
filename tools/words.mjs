/* What still has no translation. Opens the main screens of the game in one language and lists the English it still shows.

       node tools/words.mjs fr            the main screens
       node tools/words.mjs fr --shots D  and a picture of each, phone and desktop, in the folder D

   Add the lines worth translating to public/lang-<id>.js. How: docs/languages.md. Needs Playwright. */
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';
const {chromium}=createRequire(import.meta.url)('playwright'), id=process.argv[2]||'fr', at=process.argv.indexOf('--shots'), dir=at>0?process.argv[at+1]:'';
const TYPE={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png'};
const server=http.createServer(async(q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/play')p='/index.html';if(p==='/')p='/home.html';try{const b=await readFile(new URL('../public'+p,import.meta.url));r.writeHead(200,{'content-type':TYPE[p.split('.').pop()]||'application/octet-stream'});r.end(b);}catch{r.writeHead(404);r.end();}});
await new Promise(ok=>server.listen(0,ok));const url=`http://localhost:${server.address().port}`;
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const found=new Map();
const jobs=[];
for(const [size,view] of [['phone',{viewport:{width:402,height:874},hasTouch:true,isMobile:true}],['desktop',{viewport:{width:1280,height:760}}]]){
  const ask=(...a)=>jobs.push(()=>open(...a)), open=async(set,path,name,then)=>{
    const c=await browser.newContext(view);await c.addInitScript(([l,s])=>{localStorage.setItem('steez-lang',l);if(s)localStorage.setItem('laps-v1',s);},[id,set&&JSON.stringify(set)]);
    const p=await c.newPage();p.setDefaultTimeout(60000);p.on('pageerror',e=>console.error('page error on',name,e.message));
    // From the start, so nothing is missed: collect from the moment lang.js is there.
    await p.addInitScript(()=>{let v;Object.defineProperty(window,'LANG',{configurable:true,get:()=>v,set:x=>{v=x;x.missed=new Set();}});});
    const note=async n=>{await p.waitForTimeout(350);for(const w of await p.evaluate(()=>{const l=[...LANG.missed];LANG.missed.clear();return l;}))if(!found.has(w)&&(!w.includes('<1>')||w.replace(/<\d>.*?<\/\d>/g,'').split(' ').length>3))found.set(w,n); // short labels with a number or key in them are listed by their words alone
     if(dir)await p.screenshot({path:`${dir}/${size}-${n}.png`});};
    try{await p.goto(url+path);await p.waitForTimeout(900);await note(name);await then?.(p,note);}catch(e){console.error(name,String(e).slice(0,200));}await c.close();
  };
  const me={name:'Steez',ready:true,intro:true,run:'laps'};
  ask(null,'/','landing');
  ask(null,'/play#start','welcome',async(p,note)=>{await p.click('[data-go=sport]');await note('welcome-sport');await p.click('[data-go=ski]');await note('welcome-level');await p.click('[data-go=beginner]');await note('welcome-controls');});
  ask(me,'/play#tricks','tricks',async(p,note)=>{await p.click('#filter');await note('tricks-filter');});
  ask(me,'/play#t-360safety','trick tip',async(p,note)=>{
    await p.waitForFunction(()=>window.TEACHING?.().show);await note('tip');await p.click('[data-tmode=game]');await note('tip-game');await p.click('[data-tmode=real]');
    for(const k of ['feet','grab','think','more']){await p.evaluate(k=>document.querySelector(`#tRail [data-tcard=${k}]`).click(),k);await note('tip-'+k);}
  });
  for(const v of ['me','learn','gear','colors','setup'])ask(me,'/play#'+v,v);
  ask({...me,run:'copproam'},'/play#ride','ride',async(p,note)=>{
    await p.waitForFunction(()=>window.lapsReady&&!/^Loading/.test(document.getElementById('surface').textContent));await p.waitForTimeout(1500);await note('ride');
    await p.evaluate(()=>document.getElementById('rideHelp').click());await p.waitForTimeout(900);await note('pause');
    for(const d of await p.$$eval('[data-door]',l=>l.map(b=>b.dataset.door))){
      await p.evaluate(d=>document.querySelector(`[data-door="${d}"]`).click(),d);await note('pause-'+d);
      for(const k of (await p.$$eval('.hub [data-page],.menuTabs [data-page]:not([aria-current])',l=>l.map(b=>b.dataset.page)))){await p.evaluate(k=>document.querySelector(`.hub [data-page="${k}"],.menuTabs [data-page="${k}"]`).click(),k);await note('pause-'+k);}
      for(let i=0;i<2;i++)await p.evaluate(()=>{const b=document.getElementById('menuBack');if(b?.offsetParent)b.click();});await p.waitForTimeout(120);
    }
    await p.evaluate(()=>document.querySelector('[data-side=multi]').click());await note('pause-multiplayer');
  });
}
await Promise.all([0,1,2,3].map(async()=>{while(jobs.length)await jobs.pop()();})); // the rides last on the list, so first here
await browser.close();server.close();
let last='';for(const [w,n] of found){if(n!==last)console.log('\n## '+(last=n));console.log(w);}
console.error(found.size+' without a translation');
