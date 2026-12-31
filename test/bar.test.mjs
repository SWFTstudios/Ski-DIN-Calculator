import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
const read=f=>readFileSync(new URL('../'+f,import.meta.url),'utf8');
// bar.js reads the page's root element as it loads
globalThis.document={documentElement:{style:{setProperty(){}}}};
const C=createRequire(import.meta.url)('../public/bar.js'), ratio=(a,b)=>{const [x,y]=[C.light(a),C.light(b)].sort((p,q)=>q-p);return (x+.05)/(y+.05);};

test('Every page of the app has the one navigation bar',()=>{
  const worker=read('src/worker.js'),sw=read('public/sw.js');
  for(const f of ['home','train','index','gear','privacy','terms','review']){const h=read(`public/${f}.html`);assert.equal(h.split('<app-bar>').length,2,f);assert.ok(h.indexOf('bar.js')<h.indexOf('<body'),f+' sets the colors before it draws');assert.ok(!h.includes('class="dock"'),f);}
  for(const f of ['bar.js','bar.css']){assert.ok(worker.includes(`'/${f}': [`),f);assert.ok(sw.includes(`'/${f}'`),f);}
  assert.match(worker,/'\/gear\.html' \? 'SAMEORIGIN' : 'DENY'/,'the game may show the gear page, no one else may');
});
test('Without a choice the colors are exactly lime and pine',()=>{
  assert.deepEqual(C.shades(),{'--acc':'#ceff29','--onacc':'#0b0e0f','--acct':'#ceff29','--alt':'#18343d'});
  assert.deepEqual(C.shades({main:'red;}',second:null}),C.shades(),'anything that is not a color is ignored');
});
test('Any color someone picks stays readable',()=>{
  for(const main of ['#000000','#ffffff','#0000ff','#ff0000','#7f7f7f','#1c1c20','#8b8673','#00ff00','#5a2b8c'])for(const second of ['#ffffff','#000000','#ffff00','#d3372f']){
    const s=C.shades({main,second}),at=main+' '+second;
    assert.ok(ratio(s['--acc'],s['--onacc'])>=4.5,at+' words on a key');assert.ok(ratio(s['--acc'],'#0b0e0f')>=3,at+' a key on the page');
    assert.ok(ratio(s['--acct'],'#0b0e0f')>=4.5,at+' words on the page');assert.ok(ratio(s['--acct'],s['--alt'])>=4.5,at+' words on the second color');assert.ok(ratio('#ffffff',s['--alt'])>=4.5,at+' white on the second color');
  }
});
test('Matching an outfit takes its strongest color and a different second one',()=>{
  assert.deepEqual(C.fromOutfit(['#1c1c20','#d3372f','#c8432b','#5f7fa8']),{main:'#d3372f',second:'#5f7fa8'});
  assert.equal(C.fromOutfit([]).main,'#ceff29');
});
test('Gear and the wardrobe are one section, and old links still open',()=>{
  const hub=read('public/hub.js'),gear=read('public/gear.html'),bar=read('public/bar.js');
  assert.match(hub,/fitting = \/\^#\(gear\|wardrobe\|merch\)\$\//,'#wardrobe and #merch open the same place as #gear');
  assert.ok(!hub.includes('href="#wardrobe"')&&!bar.includes('/gear.html\' : \'/play'),'one way in from every menu');
  assert.ok(hub.includes("${gearTop('gear')}")&&hub.includes("${gearTop('setup')}"),'both halves draw the same title and switch');
  assert.match(gear,/<nav class="gearTabs".*href="\/play#gear".*<\/nav>/);assert.match(read('public/bar.css'),/\.inside :is\(nav\.top,\.gearTabs\)\{display:none\}/,'no second bar inside the app');
});
