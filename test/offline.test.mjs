import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
// The site is only the files the Worker names. A script missing there works on your computer and breaks the live game.
test('Every script the game loads is served by the Worker and kept in the offline copy',()=>{
  const dir=new URL('../public/',import.meta.url),read=(f,d=dir)=>readFileSync(new URL(f,d),'utf8'),sw=read('sw.js'),worker=read('../src/worker.js');
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='sw.js'))
    for(const [,path] of read(file).matchAll(/(?:from|import\()\s*'\.(\/[^']+)'/g)){
      assert.ok(sw.includes(`'${path}'`),`${file} loads ${path}, which sw.js does not keep`);
      const name=worker.match(new RegExp(`'${path.replaceAll('.','\\.')}': \\[(\\w+),`))?.[1];
      assert.ok(name,`${file} loads ${path}, which src/worker.js does not serve`);
      assert.ok(worker.includes(`import ${name} from '../public${path}'`),`src/worker.js serves the wrong file as ${path}`);
    }
  // the plain scripts index.html names
  for(const [,name] of read('index.html').matchAll(/<script src="([\w.]+)"/g)){
    assert.ok(sw.includes(`'/${name}'`),`sw.js does not keep ${name}`);assert.ok(worker.includes(`'/${name}': [`)&&worker.includes(`from '../public/${name}'`),`src/worker.js does not serve ${name}`);
  }
});
// A lost import passes every other test, and then Cloudflare refuses the whole Worker.
test('Everything the Worker serves is imported',()=>{
  const worker=readFileSync(new URL('../src/worker.js',import.meta.url),'utf8'),has=new Set([...worker.matchAll(/^import (\w+) from/gm)].map(m=>m[1])),served=[...worker.matchAll(/'(\/[^']*)': \[(\w+),/g)];
  assert.ok(served.length>100);assert.deepEqual(served.filter(m=>!has.has(m[2])).map(m=>m[1]),[]);
});

test('Every script the game loads can be read by a browser',()=>{ // world.js is never loaded by the other tests, so a name used twice would slip through
  const bad=readdirSync(new URL('../public/',import.meta.url)).filter(f=>f.endsWith('.js')).filter(f=>{const input=readFileSync(new URL('../public/'+f,import.meta.url)), module=/^\s*(import|export)\b/m.test(input);
    return spawnSync(process.execPath,[...(module?['--input-type=module']:['--input-type=commonjs']),'--check'],{input}).status;});
  assert.deepEqual(bad,[]);
});
// It was once used without being declared, and every drag on the picture threw an error instead of turning the camera.
test('Dragging the picture declares what it remembers between touches',()=>{
  const world=readFileSync(new URL('../public/world.js',import.meta.url),'utf8');
  for(const name of ['py','finger','rubbing'])assert.match(world,new RegExp(`let px = null[^;]*\\b${name} = `),name);
});
// A merge once cut the file off after its first line, and every other test still passed.
test('The offline copy still installs, tidies up and answers',()=>{
  const sw=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');for(const on of ['install','activate','fetch'])assert.ok(sw.includes(`addEventListener('${on}'`),on);
});
