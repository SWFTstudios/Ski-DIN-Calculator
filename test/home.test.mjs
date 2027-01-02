import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import vm from 'node:vm';
import {createRequire} from 'node:module';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'), html=read('public/home.html'), train=read('public/train.html'), both=html+train, T=createRequire(import.meta.url)('../public/tricks.js');
const {data,jump}=vm.runInNewContext(read('public/homedata.js')+read('public/homejump.js')+';({data:HOMEDATA,jump:HOMEJUMP})');

test('Links made before the game moved to /play still reach it, and the page\'s own links stay',()=>{
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const goes=(hash,search='',app=false)=>{let to='';vm.runInNewContext(script,{location:{hash,search,replace:u=>{to=u;}},navigator:{standalone:false},matchMedia:()=>({matches:app}),addEventListener(){}});return to;};
  for(const h of ['#signin='+'a'.repeat(64),'#join-ABC234','#u-elombe','#t-b-indy','#pov-mute','#ride','#tricks','#me','#replay','#gear','#setup','#wardrobe','#colors'])assert.equal(goes(h),'/play'+h);
  assert.equal(goes('','?park=bigsnow'),'/play?park=bigsnow');assert.equal(goes('','',true),'/play','the home screen app opens the game');
  for(const [,h] of html.matchAll(/href="(#[a-z]+)"/g))assert.equal(goes(h),'',h+' should stay on the page');
  assert.equal(goes(''),'');
});
test('Everything the landing page names is served',()=>{
  const worker=read('src/worker.js'), sw=read('public/sw.js');
  for(const [,f] of both.matchAll(/(?:src|href)="\/?((?:home|train)[\w.]+)"/g)){assert.ok(worker.includes(`'/${f}': [`),f);assert.ok(sw.includes(`'/${f}'`),f);}
  const media=[...(both+['home','homeflight','train'].map(f=>read(`public/${f}.js`)).join('')).matchAll(/\/media\/([\w.-]+\.\w+)/g)].map(m=>m[1]).concat(data.tricks.map(t=>'lesson2-'+t.id+'.webp'));
  for(const f of media)assert.ok(existsSync(new URL('../site/media/'+f,import.meta.url)),f+' is missing');
});
test('The icons and the shared picture carry the SWFT SNOW name and are served',()=>{
  const worker=read('src/worker.js'),m=JSON.parse(read('public/manifest.webmanifest'));assert.equal(m.short_name,'SWFT SNOW');assert.equal(m.id,'/','the same id keeps apps already on a home screen');
  for(const f of [...m.icons.map(i=>i.src),'/favicon.png']){assert.ok(existsSync(new URL('../public'+f,import.meta.url)),f);assert.ok(worker.includes(`'${f}': [`),f);}
  for(const f of ['home','index']){const pic=read(`public/${f}.html`).match(/og:image" content="[^"]*\/media\/([\w.-]+)/)[1];assert.ok(existsSync(new URL('../site/media/'+pic,import.meta.url)),pic);}
});
test('What the page says matches the game',()=>{
  assert.ok(html.includes(T.all.length+' tricks'),'the number of tricks');
  for(const t of data.tricks){assert.equal(T.byId[t.id].name,t.name);assert.equal(T.byId[t.id].fix,t.fix);assert.ok(t.steps[t.show]);}
  const {runs,table}=jump;runs.slice(1).forEach((r,i)=>{assert.ok(r.v>runs[i].v&&r.far>runs[i].far,'faster goes further');});
  assert.ok(runs[0].far<table&&runs.at(-1).flat&&runs.some(r=>r.far>table&&r.fall<2),'the slider has a short, a good and a long landing');
});
test('The jump seen both ways has its films, and its numbers make sense',()=>{
  const S=vm.runInNewContext(read('public/homesame.js')+';HOMESAME');
  for(const q of ['ski','board']){const d=S[q];for(const f of [`same2-${q}.mp4`,`same2-${q}.webp`])assert.ok(existsSync(new URL('../site/media/'+f,import.meta.url)),f);
    assert.ok(Math.abs(d.rows.length/d.fps-d.secs)<.1,'a row for every moment of the film');assert.ok(d.at.length===5&&d.at.every((v,i)=>!i||v>d.at[i-1]),'run-in, pop, grab, landing in sight, landing');
    for(const r of d.rows)assert.equal(r.length,35);const [off,land]=[d.at[1],d.at[4]];assert.equal(d.rows[off-2][31],0);assert.equal(d.rows.at(-1)[31],0);assert.ok(Math.max(...d.rows.map(r=>r[31]))>200,'the rider leaves the snow');assert.ok(Math.abs(d.rows[land][32]-540)<20,'and turns the 540 the page names');}
});
test('The training part has every picture it asks for, and its numbers are the rider\'s',()=>{
  const K=vm.runInNewContext(read('public/homecoach.js')+';HOMECOACH');
  for(const f of ['coach2-model','coach2-athlete','fit2-ski','fit2-board',...[145,160,175,190,205].map(cm=>'eyes2-'+cm)])assert.ok(existsSync(new URL(`../site/media/${f}.webp`,import.meta.url)),f);
  assert.equal(K.model.length,24);assert.equal(K.athlete.length,24);
  assert.ok(K.athlete[20].knee>K.model[20].knee+20,'the page opens on a landing the athlete rides too straight');
  for(const k of ['fit-ski','fit-board'])for(const j of ['head','hipL','hipR','footL','footR'])assert.ok(K[k].two[j].every(v=>v>0&&v<100),k+' '+j);
  for(const page of [html,train]){const ids=[...page.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length,'no id is used twice');}
});
test('The flight has all its pictures, in both sizes, and the page asks for as many as there are',()=>{
  const js=read('public/homeflight.js');
  for(const [kind,at] of [['tall',0],['wide',1]]){
    const [night,day]=['NIGHT','DAY'].map(k=>+js.match(new RegExp(k+'=tall\\?(\\d+):(\\d+)'))[1+at]),ids=[];
    for(let c=0;c<8;c++){const b=readFileSync(new URL(`../site/media/flight-${kind}-${c}.bin`,import.meta.url)),n=b.readUInt32LE(0);let size=4+n*8;for(let i=0;i<n;i++){ids.push(b.readUInt32LE(4+i*8));const long=b.readUInt32LE(8+i*8);assert.equal(b.toString('latin1',size+8,size+12),'WEBP');size+=long;}assert.equal(size,b.length);}
    assert.deepEqual(ids.sort((a,b)=>a-b),[...Array(night+day).keys()],kind);assert.ok(existsSync(new URL(`../site/media/lens-${kind}.webp`,import.meta.url)));
  }
});
test('The opening jump has all its films, and its numbers match them',()=>{
  const js=read('public/homedrop.js'), has=f=>assert.ok(existsSync(new URL('../site/media/'+f,import.meta.url)),f+' is missing');
  for(const k of ['wide','tall']){has(`drop-${k}.webp`);for(const q of ['run','roll','spin','grab','flip'])has(`drop-${k}-${q}.mp4`);}
  for(const [,w] of html.matchAll(/data-world="(\w+)"/g)){has(`world-${w}.webp`);has(`world-${w}.mp4`);}
  const D=vm.runInNewContext('('+js.match(/const D=(\{.*?\});/)[1]+')'), lip=+js.match(/LIP=([\d.]+)/)[1], land=+js.match(/LAND=([\d.]+)/)[1];
  assert.ok(Math.abs(D.run.length/10-lip)<.11,'a speed for every moment up to the lip');
  for(const q of ['roll','spin','grab','flip']){assert.ok(D[q][Math.floor(land*10)-1][1]>0,q+' is still in the air');assert.equal(D[q][Math.ceil(land*10)+1][1],0,q+' has landed');}
});
test('The page only names a price when the server says it can be bought',()=>{
  assert.ok(!/\$\d/.test(html),'no price is written into the page');assert.match(html,/id="price" hidden/);assert.match(read('public/home.js'),/if\(!me\?\.sale/);
});
test('Every device gets a way to keep the game',()=>{
  const A=createRequire(import.meta.url)('../public/homeapp.js'), ip='Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1', mac='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', win='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36', droid='Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';
  for(const [ua,touch,os,way] of [[ip,5,'ios','share'],[mac,5,'ios','share'],[mac,0,'mac','dock'],[win,0,'windows','chrome'],[win+' Edg/140.0.0.0',0,'windows','edge'],[droid,5,'android','menu'],[ip+' Instagram 300.0',5,'ios','inside'],['Mozilla/5.0 (Windows NT 10.0; rv:140.0) Gecko/20100101 Firefox/140.0',0,'windows','other']]){assert.deepEqual(A.device(ua,touch),{os,way},ua);assert.ok(A.STEPS[way].length>1);}
  for(const u of Object.values(A.FILES))assert.ok(!u||u.startsWith('https://')||u.startsWith('/'));
  assert.ok((html.match(/data-app="/g)||[]).length>=3);assert.match(html,/rel="manifest"/);
});
