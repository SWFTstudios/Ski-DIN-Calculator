import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
test('Every script the game loads is in the offline copy',()=>{
  const dir=new URL('../public/',import.meta.url),sw=readFileSync(new URL('sw.js',dir),'utf8');
  for(const file of readdirSync(dir).filter(f=>f.endsWith('.js')&&f!=='sw.js'))
    for(const [,path] of readFileSync(new URL(file,dir),'utf8').matchAll(/(?:from|import\()\s*'\.(\/[^']+)'/g))assert.ok(sw.includes(`'${path}'`),`${file} loads ${path}, which sw.js does not keep`);
});
