import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const src=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'), hub=src('public/hub.js'), loading=src('public/loading.js');
const body=(from,to='\n}')=>{const i=hub.indexOf(from);assert.ok(i>=0,from);return hub.slice(i,hub.indexOf(to,i));}, asked=s=>[...s.matchAll(/import\('(\.\/[\w-]+\.js)'\)/g)].map(m=>m[1]);

test('Everything the start waits for is fetched up front, where a lost file is asked for again',()=>{
  const parts=new Set(asked(body('const PARTS = [','];'))), start=body('async function start3d()'), steps=start.match(/const steps = \[(.*?)\];/)[1].match(/(?:load|open)[A-Z]\w+/g);
  assert.ok(steps.length>=7);
  for(const f of steps)for(const file of asked(body(`async function ${f}(`)))assert.ok(parts.has(file),`${f} loads ${file}, which PARTS in hub.js does not name`);
  for(const line of start.split('\n'))for(const [,file] of line.matchAll(/await import\('(\.\/[\w-]+\.js)'\)/g))assert.ok(parts.has(file),`start3d loads ${file}, which PARTS does not name`);
});
test('The loading screen comes before every other script, and its pictures are served',()=>{
  const page=src('public/index.html'), worker=src('src/worker.js'), at=page.indexOf('<script src="loading.js">');
  assert.ok(at>page.indexOf('id="loading"')&&at<page.indexOf('id="stage"'));
  const list=loading.match(/PICTURES=\[(.*?)\]/)[1].match(/\w+/g);assert.ok(list.length>4);
  for(const n of list){assert.ok(existsSync(new URL(`../public/art/load-${n}.webp`,import.meta.url)),n);assert.ok(worker.includes(`'/art/load-${n}.webp': [`),n);}
});
test('What the loading screen says is there in every language',()=>{
  const said=[...loading.matchAll(/'([A-Z][^'\n]+\.)'/g)].map(m=>m[1]).filter(s=>s.includes(' '));assert.ok(said.length>=5);
  for(const id of ['fr','de','es','ja'])for(const s of [...said,'Getting the mountain ready','The 3D didn’t load. Tap to try again.','Open trick tips','Try again'])assert.ok(src(`public/lang-${id}.js`).includes(`'${s}': '`),`${id}: ${s}`);
});
