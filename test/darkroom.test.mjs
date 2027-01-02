// The photo and video editor: what an edit keeps, how looks and sliders add up, and where a crop puts things.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPEC,LOOKS2,tidy,curve,part,auto,measure,placing,through,back,WHOLE} from '../public/develop.js';
import {clean,whole,fitted,RATIOS,SELECTS} from '../public/retouch.js';
const near=(a,b,d=1e-6)=>assert.ok(Math.abs(a-b)<=d,`${a} is not ${b}`), src=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
test('Every look has its own name and only moves sliders that exist, within their limits',()=>{
  assert.equal(new Set(LOOKS2.map(l=>l.id)).size,LOOKS2.length);assert.equal(new Set(LOOKS2.map(l=>l.name)).size,LOOKS2.length);
  for(const l of LOOKS2)assert.deepEqual(tidy(l.dev),l.dev,l.id+' has a setting that would be dropped or cut off');
  assert.ok(LOOKS2.some(l=>l.id==='real'),'photos from the game open in this one');
});
test('A damaged or strange edit opens as one that can be drawn',()=>{
  for(const d of [undefined,{},{dev:{exposure:1e9,nope:4,contrast:'x'},masks:[null,{kind:'laser'}],layers:[{kind:'text',text:5},7],heals:[{x:1}],crop:{w:-5}}]){
    const c=clean(d);assert.deepEqual(clean(structuredClone(c)),c);assert.ok(c.crop.w>0);assert.equal(c.masks.length,0);assert.equal(c.heals.length,0);assert.ok(!('nope' in c.dev));
  }
  assert.equal(clean({dev:{exposure:1e9}}).dev.exposure,SPEC.exposure[2]);
});
test('An edit survives being saved, with its layers and selections',()=>{
  const d=clean({look:{id:'film',much:.5},dev:{exposure:12},masks:[{kind:'sky',dev:{exposure:-20}}],layers:[{kind:'text',text:'Hi'},{kind:'add',add:'snow'}]});
  assert.deepEqual(clean(JSON.parse(JSON.stringify(d))),d);assert.equal(d.layers.length,2);assert.equal(d.masks[0].dev.exposure,-20);
});
test('Your sliders add to the look, and half a look is half as strong',()=>{
  const d=clean({dev:{contrast:10}});assert.equal(whole(d,{contrast:20}).contrast,30);assert.equal(whole(d,null).contrast,10);assert.equal(part({contrast:20},.5).contrast,10);
});
test('A curve goes through its points, and never turns back on itself',()=>{
  const t=curve([[0,0],[.25,.1],[.75,.95],[1,1]]);assert.equal(t.length,256);near(t[0],0,.01);near(t[255],1,.01);near(t[64],.1,.02);for(let i=1;i<256;i++)assert.ok(t[i]>=t[i-1]-1e-6,'dips at '+i);
});
test('A point in the finished picture finds its place in the photo and back, turned and mirrored too',()=>{
  for(const c of [WHOLE,{...WHOLE,w:.5,h:.5,x:.1,y:-.1,angle:12},{...WHOLE,angle:90,flipX:true}]){const m=placing(c,1600,1000);for(const p of [[0,0],[.3,.8],[1,1]]){const q=back(m,...through(m,...p));near(q[0],p[0],1e-9);near(q[1],p[1],1e-9);}}
});
test('A straightened crop keeps its shape and never shows an empty corner',()=>{
  for(const [ratio] of RATIOS)for(const angle of [0,7,-30,90]){const c=fitted({...WHOLE,ratio,angle},1600,1000), m=placing(c,1600,1000);
    for(const p of [[0,0],[1,0],[0,1],[1,1]]){const q=through(m,...p);assert.ok(q.every(v=>v>-.002&&v<1.002),`${ratio} at ${angle}: ${q}`);}
    const r=/^(\d+):(\d+)$/.exec(ratio);if(r)near(c.w*1600/(c.h*1000),r[1]/r[2],.01);}
});
test('Auto opens up a dark photo and leaves a good one nearly alone',()=>{
  const px=(lo,hi)=>{const a=new Uint8ClampedArray(4*4096);for(let i=0;i<4096;i++){a.fill(lo+(hi-lo)*i/4095,i*4,i*4+3);a[i*4+3]=255;}return measure(a);};
  assert.ok((auto(px(5,90)).exposure||0)>10);assert.ok(Math.abs(auto(px(0,255)).exposure||0)<12);
});
test('Selections that need the map of the game say so, the others work on any photo',()=>{
  assert.deepEqual(Object.keys(SELECTS).filter(k=>SELECTS[k][1]),['rider','sky','back','depth']);assert.ok(Object.keys(SELECTS).length>=10);
});
// The game's own stylesheet gives every dialog a layout, and a closed editor once lay over the mountain as a black sheet.
test('The editor is gone when it is closed, and keeps its keys and taps to itself',()=>{
  assert.match(src('darkroom.css'),/&:not\(\[open\]\)\{display:none\}/);
  const all=src('darkroom.js').match(/for \(const n of \[([^\]]+)\]\) dlg\.addEventListener\(n, e => e\.stopPropagation/)[1];for(const k of ['click','keydown','keyup','pointerdown'])assert.ok(all.includes(`'${k}'`),k);
});
test('Nothing in it carries another company’s name',()=>{for(const f of ['darkroom.js','develop.js','retouch.js','darkroom.css'])assert.doesNotMatch(src(f),/adobe|photoshop|lightroom/i,f);});
