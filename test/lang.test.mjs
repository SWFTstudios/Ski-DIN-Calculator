import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');

const LANG=createRequire(import.meta.url)('../public/lang.js'), ids=Object.keys(LANG.LIST).filter(id=>id!=='en');

test('Finished English is found again with its numbers and names',()=>{
  const read=LANG.reader({'Nice run':'Belle descente','# trails':'# pistes','# of # done':'# sur #','Press {0} to start':'Appuie sur {0}','Space':'Espace','{0} · # m left':'encore # m · {0}','{0}: {1}. Change':'{1} pour {0}','360 spin':'rotation 360'});
  assert.equal(read('Nice run'),'Belle descente');assert.equal(read('1,240 trails'),'1,240 pistes');assert.equal(read('3 of 12 done'),'3 sur 12');
  assert.equal(read('Press Space to start'),'Appuie sur Espace');assert.equal(read('Press W to start'),'Appuie sur W');assert.equal(read('Flat rail · 4 m left'),'encore 4 m · Flat rail');
  assert.equal(read('Jump: Space. Change'),'Espace pour Jump');assert.equal(read('360 spin'),'rotation 360');
  for(const s of ['Nice','Something new','42','','constructor','toString'])assert.equal(read(s),undefined,s); // English stays, and so do bare numbers
});
for(const id of ids)test(`Every ${id} line keeps the numbers, names and links of its English`,async()=>{
  const file=src(`public/lang-${id}.js`), dict=(await import('data:text/javascript,'+encodeURIComponent(file))).default, marks=s=>(s.replace(/@[\w-]+$/,'').match(/#|\{\d\}|<\/?\d>/g)||[]).sort().join();
  assert.ok(Object.keys(dict).length>200);
  for(const [en,to] of Object.entries(dict)){assert.ok(to.trim(),en);assert.equal(marks(to),marks(en),en);}
  const keys=[...file.matchAll(/(?:^ +|', )'([^'\n]+)': '/gm)].map(m=>m[1]);
  assert.ok(keys.length>=Object.keys(dict).length-5);assert.deepEqual(keys.filter((k,i)=>keys.indexOf(k)!==i),[],'written twice');
});
test('Each language is served, and every page of the game but the legal ones can change language',()=>{
  const worker=src('src/worker.js');
  for(const id of ids)assert.match(worker,new RegExp(`'/lang-${id}\\.js': \\[(\\w+), JS\\]`));
  for(const page of ['index','home','gear','train','library','pad'])assert.ok(src(`public/${page}.html`).includes('<script src="lang.js">'),page);
  for(const page of ['privacy','terms','shared','parent'])assert.ok(!src(`public/${page}.html`).includes('lang.js'),page+' stays exactly as the lawyer reads it');
});
