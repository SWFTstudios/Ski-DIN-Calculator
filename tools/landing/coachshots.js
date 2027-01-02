// The two phone pictures of the coach on the landing page, taken in the real game: node tools/landing/coachshots.js <out folder>, then look at them and
//   for i in turn land; do ffmpeg -y -i <out>/$i.png -c:v libwebp -quality 82 site/media/coach2-$i.webp; done
// It rides one 540 that comes up short with film.js, opens that ride with the coach, and stops at the turn (shoulders) and at the landing (legs).
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path'),{execFileSync}=require('child_process');
const ROOT=path.join(__dirname,'../../public'),out=path.resolve(process.argv[2]);fs.mkdirSync(out,{recursive:true});
const job={run:'rukapark',time:'day',sky:'blue',kit:'olive',line:[{move:'spin-540',on:'Last booter',v:13.5}],ride:8,keep:out+'/ride.json',...JSON.parse(process.argv[3]||'{}')};
console.log(execFileSync('node',[__dirname+'/film.js',out,JSON.stringify(job)])+'');
const TYPES={'.js':'text/javascript','.webp':'image/webp','.css':'text/css','.html':'text/html','.woff2':'font/woff2','.svg':'image/svg+xml','.json':'application/json'};
http.createServer((q,r)=>{let u=q.url.split('?')[0];if(u==='/play')u='/index.html';try{let b=fs.readFileSync(path.join(ROOT,path.normalize(u)));
  if(u==='/hub.js')b=(b+'').replace("function watch(id='')",'window.coachMe=x=>{STUDIO.add(x);watch(x.id);};function watch(id=\'\')');r.setHeader('content-type',TYPES[path.extname(u)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0,async function(){
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:390,height:796},deviceScaleFactor:2,hasTouch:true,isMobile:true});
  p.on('pageerror',e=>console.log('page:',e.message));p.setDefaultTimeout(90000);
  await p.goto('http://localhost:'+this.address().port+'/play#me');await p.waitForFunction('window.coachMe');await p.waitForTimeout(6000);
  await p.evaluate(s=>window.coachMe(JSON.parse(s,(k,v)=>v&&v.kind&&v.all?new window[v.kind](v.all):v)),fs.readFileSync(job.keep,'utf8'));
  await p.waitForTimeout(8000);await p.screenshot({path:out+'/editor.png'});
  await p.evaluate(()=>document.querySelector('[data-do=learn]').click());await p.waitForSelector('#coachRun [data-moment]');
  console.log(await p.$$eval('#coTrick option',l=>l.map(e=>e.textContent)));const pick=await p.$$eval('#coTrick option',l=>l.findIndex(e=>/540/.test(e.textContent)));if(pick>0)await p.selectOption('#coTrick',String(pick));await p.waitForTimeout(1500);
  const steps=await p.$$eval('#coachRun [data-moment]',l=>l.map(e=>e.textContent.trim()));console.log(steps.join(' | '));
  for(const [name,step,limb] of [['turn',/turn/i,'shoulders'],['land',/land/i,'legs']]){
    await p.evaluate(([n])=>document.querySelector(`#coachRun [data-moment="${n}"]`).click(),[steps.findIndex(s=>step.test(s))]);
    await p.evaluate(l=>document.querySelector(`#coachRun [data-limb="${l}"]`)?.click(),limb);await p.waitForTimeout(6000);
    console.log(name,(await p.$eval('#coachRun',e=>e.innerText)).replace(/\s+/g,' ').slice(0,500));await p.screenshot({path:`${out}/${name}.png`});}
  await b.close();process.exit();});
