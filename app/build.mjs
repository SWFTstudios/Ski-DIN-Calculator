/* Copies the game in public/ into app/www/, ready to go inside the Mac, Windows, iPhone and Android apps. See docs/apps.md.
       node app/build.mjs desktop|android|ios [--no-sounds] [--check]
   The game itself is never changed for an app: only the copy is, here, and only as much as each kind needs. */
import {cpSync,existsSync,mkdirSync,readFileSync,readdirSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {versions} from '../src/updates.js';
import {CAST,packName} from '../public/voices.js';
const root=fileURLToPath(new URL('..',import.meta.url)), www=join(root,'app/www'), kind=process.argv[2], APP=JSON.parse(readFileSync(join(root,'app/app.json')));
if(!['desktop','android','ios'].includes(kind))throw new Error('Say which app: desktop, android or ios');
// The landing page, the offline copy and the pages for parents and reviewers stay on the website.
const WEB=['sw.js','home.html','parent.html','parent.js','shared.html','review.html','review.js','manifest.webmanifest'];
rmSync(www,{recursive:true,force:true});cpSync(join(root,'public'),www,{recursive:true,filter:f=>!WEB.some(w=>f===join(root,'public',w))});
const text=(f,change)=>writeFileSync(join(www,f),change(readFileSync(join(www,f),'utf8')));

// The list of versions, numbered the way the Worker numbers it.
writeFileSync(join(www,'updates.json'),JSON.stringify(versions(readFileSync(join(root,'public/updates.json'),'utf8'),readFileSync(join(root,'public/sw.js'),'utf8'))));

// Every page starts with shell.js, before any script of the game.
cpSync(join(root,'app/shell.js'),join(www,'shell.js'));
text('shell.js',s=>`window.STEEZ_SITE='https://${APP.host}';${kind==='desktop'?'':`window.STEEZ_APP='${kind}';`}\n`+s);
for(const f of readdirSync(www).filter(f=>f.endsWith('.html')))text(f,s=>{if(!/<head>/i.test(s))throw new Error(f+' has no <head>');return s.replace(/<head>/i,m=>m+'<script src="/shell.js"></script>').replace(/<link rel="manifest"[^>]*>/,'');});

// On an iPhone the game can't be at the website's own address, so links to share and to pair a phone name the website instead.
if(kind==='ios')for(const f of readdirSync(www).filter(f=>f.endsWith('.js')&&!['shell.js','loading.js'].includes(f)))
  text(f,s=>s.replace(/(?<![\w.])location\.(origin|host)(?!\w)/g,(_,k)=>k==='origin'?'STEEZ_SITE':'STEEZ_SITE.slice(8)'));

// Voices and the sound of the hill live in the website's store, not in public/. --no-sounds leaves them and the lettering out, and the app then gets them while online.
if(!process.argv.includes('--no-sounds')){
  const calls=readFileSync(join(root,'public/callouts.js'),'utf8'), ids=[...new Set([...calls.matchAll(/voice-([a-z]+)-1\.bin/g)].map(m=>m[1]))];
  const names=['air-outside-1.mp3','air-inside-1.mp3',...ids.map(i=>`voice-${i}-1.bin`),...Object.entries(CAST).flatMap(([who,langs])=>Object.keys(langs).map(l=>packName(who,l)))];
  mkdirSync(join(www,'media'),{recursive:true});
  for(const n of names){const r=await fetch(`https://${APP.host}/media/${n}`);if(!r.ok)throw new Error(`${n}: ${r.status}`);writeFileSync(join(www,'media',n),Buffer.from(await r.arrayBuffer()));}
}
// The lettering, so it is right without a signal too. All four families are under the Open Font License.
if(!process.argv.includes('--no-sounds')){
  const page=readFileSync(join(root,'public/index.html'),'utf8').match(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/)[0].replaceAll('&amp;','&'), saved=new Map();
  const get=async u=>{const r=await fetch(u,{headers:{'user-agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36'}});if(!r.ok)throw new Error(`${u}: ${r.status}`);return r;};
  let css=await (await get(page)).text();mkdirSync(join(www,'fonts'),{recursive:true});
  for(const [,u] of css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g))if(!saved.has(u)){const n=saved.size+'.woff2';saved.set(u,n);writeFileSync(join(www,'fonts',n),Buffer.from(await (await get(u)).arrayBuffer()));}
  for(const [u,n] of saved)css=css.replaceAll(u,'/fonts/'+n);
  writeFileSync(join(www,'fonts/fonts.css'),css);
  for(const f of readdirSync(www).filter(f=>f.endsWith('.html')))text(f,s=>s.replace(/<link rel="preconnect"[^>]*>/g,'').replace(/https:\/\/fonts\.googleapis\.com\/css2[^"]+/g,'/fonts/fonts.css'));
}
// For the automatic tests only: the app checks itself once the mountain is there and writes down what it found.
if(process.argv.includes('--check'))text('shell.js',s=>s+readFileSync(join(root,'app/check.js'),'utf8'));
if(!existsSync(join(www,'index.html')))throw new Error('no game was copied');
console.log(`The game is in app/www for ${kind}`);
