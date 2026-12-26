import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import FIND from '../public/find.js';
import TRICKS from '../public/tricks.js';
test('Every filter choice says exactly how many tricks it leaves, whatever else is on',()=>{
  const st=id=>id.length%3;
  for(const sport of ['ski','board']){
    const pool=TRICKS.all.filter(t=>t.sport===sport),opts=FIND.options(pool);
    for(const on of [{},{type:'grab'},{stance:'switch'},{grab:'mute',level:'3'},{status:'landed',place:'rail'}]){
      const f={...FIND.EMPTY,...on};
      for(const key in opts){const c=FIND.counts(pool,f,key,st);for(const v in opts[key])assert.equal(c[v],FIND.filter(pool,{...f,[key]:v},st).length,`${sport} ${key} ${v}`);}
    }
  }
});
test('Every stylesheet the game loads is served by the Worker and kept in the offline copy',()=>{
  const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8'),sw=read('public/sw.js'),worker=read('src/worker.js');
  for(const [,file] of read('public/index.html').matchAll(/href="(\w+\.css)"/g)){assert.ok(sw.includes(`'/${file}'`),file);assert.match(worker,new RegExp(`'/${file}': \\[`));}
});
test('The page cannot be zoomed by accident in the game, and can still be pinched elsewhere',()=>{
  const css=readFileSync(new URL('../public/menu.css',import.meta.url),'utf8'),html=readFileSync(new URL('../public/index.html',import.meta.url),'utf8');
  assert.match(css,/body\.steady,body\.steady \*\{touch-action:pan-x pan-y\}/);
  assert.match(css,/^body\{touch-action:manipulation\}/m);
  assert.doesNotMatch(html,/user-scalable=no|maximum-scale/);
});
