import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
const at=p=>fileURLToPath(new URL('../'+p,import.meta.url)), www=at('app/www'), read=f=>readFileSync(www+'/'+f,'utf8'), copy=kind=>execFileSync(process.execPath,[at('app/build.mjs'),kind,'--no-sounds']);
test('The iPhone copy never names the app as the place to send friends',()=>{
  copy('ios');
  for(const f of readdirSync(www).filter(f=>f.endsWith('.js')&&!['shell.js','loading.js'].includes(f)))assert.doesNotMatch(read(f),/(?<![\w.])location\.(origin|host)(?!\w)/,f);
  assert.match(read('online.js'),/\$\{STEEZ_SITE\}\/play#join-/);
});
test('Every page in an app starts with shell.js, which knows which app it is',()=>{
  copy('android');
  for(const f of readdirSync(www).filter(f=>f.endsWith('.html')))assert.match(read(f),/<head><script src="\/shell\.js"><\/script>/i,f);
  assert.match(read('shell.js'),/^window\.STEEZ_SITE='https:\/\/[\w.-]+';window\.STEEZ_APP='android';/);assert.ok(!existsSync(www+'/sw.js'));assert.ok(JSON.parse(read('updates.json'))[0].v>0);
  for(const f of readdirSync(at('public')).filter(f=>f.endsWith('.html')))assert.ok(!readFileSync(at('public/'+f),'utf8').includes('shell.js'),'the website itself must not load it');
});
test('The desktop app answers for the game and lets only accounts and riding online out',async()=>{
  copy('desktop');const {makeServe}=createRequire(import.meta.url)('../app/desktop/serve.js'), out=[], serve=makeServe({www,host:'game.test',app:'windows',net:r=>{out.push(r.url);return new Response('net');}}), ask=(p,o)=>serve(new Request(p.startsWith('http')?p:'https://game.test'+p,o));
  const page=await ask('/play');assert.equal(page.status,200);assert.match(await page.text(),/shell\.js/);
  assert.match(await (await ask('/shell.js')).text(),/^window\.STEEZ_APP='windows';/);
  for(const p of ['/no.js','/api/live','/..%2f..%2fpackage.json','/%2e%2e/app.json','/..%5capp.json'])assert.equal((await ask(p)).status,404,p);
  assert.equal((await ask('/play',{method:'POST'})).status,405);assert.deepEqual(out,[]);
  for(const p of ['/api/me','/media/film.mp4','https://elsewhere.test/x'])await ask(p);assert.equal(out.length,3);
});
