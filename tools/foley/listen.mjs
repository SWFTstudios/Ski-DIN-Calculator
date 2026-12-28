/* Records what the game would sound like, to compare two versions by ear or by number:   node tools/foley/listen.mjs <folder with public/> <where to put the wavs>
   It drives the game's own mixing desk with made-up moments: walking on each floor, a rail of each kind, and standing still outdoors. */
import {createServer} from 'node:http';import {readFileSync,writeFileSync} from 'node:fs';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright'), [root,out]=process.argv.slice(2), TYPE={js:'text/javascript',mp3:'audio/mpeg'};
const web=createServer((q,r)=>{try{const f=q.url.slice(1);if(!f){r.setHeader('content-type','text/html');return r.end('<!doctype html>');}const b=readFileSync(`${root}/public/${f}`);r.setHeader('content-type',TYPE[f.split('.').pop()]||'');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0);await new Promise(r=>web.on('listening',r));
const browser=await chromium.launch(), page=await browser.newPage();page.on('pageerror',e=>console.error(e.message));await page.goto(`http://localhost:${web.address().port}/`);
const clips=await page.evaluate(async()=>{
  await import('/freeride.js').catch(()=>null);const m=await import('/sound.js'), foley=await import('/foley.js').catch(()=>null), base={v:0,surface:'snow',load:1,airTime:1,vy:0}, env={down:.3,off:-5,snow:'auto',indoor:false,woods:.9};
  if(foley)await foley.load(new OfflineAudioContext(1,44100,44100));
  async function run(secs,at,e={}){
    const ctx=new OfflineAudioContext(2,secs*44100,44100), desk=m.makeDesk(ctx);desk.level(.7,0,.02);let was=null;
    for(let t=0;t<secs-.05;t+=1/60){const p={...base,...at(t)}, n={...env,...typeof e==='function'?e(t):e};desk.set(m.mix(p,n),t,1/60,1);for(const [name,k,more] of m.events(was,p))desk.hit(name,k,{...m.snowUnder(p,n),...more},t+.005);was=m.keep(p);}
    const b=await ctx.startRendering(), a=b.getChannelData(0), c=b.getChannelData(1), i=new Int16Array(a.length*2);for(let k=0;k<a.length;k++){i[2*k]=Math.max(-1,Math.min(1,a[k]))*32767;i[2*k+1]=Math.max(-1,Math.min(1,c[k]))*32767;}
    const u=new Uint8Array(i.buffer);let s='';for(let k=0;k<u.length;k+=32768)s+=String.fromCharCode(...u.subarray(k,k+32768));return btoa(s);
  }
  const feet=await import('/onfoot.js').catch(()=>null), beat=v=>feet?.strides?feet.strides(v).beat:Math.PI*1.9, out={}; // the walk's own pace, heel and toe
  const walk=v=>t=>({surface:'foot',foot:true,v,run:v>2.4,yaw:0,stride:1.36+t*beat(v)}), ground={packed:{snow:'packed'},powder:{snow:'powder'},crud:{soft:.4},crust:{soft:.9,under:{crust:true}},ice:{snow:'ice'},slush:{snow:'slush'},water:{under:{melt:1}},grass:{soft:.9,under:{grass:true}}};
  for(const k of ['wood','concrete','stone','box','metal'])ground[k]={floor:k==='concrete'&&!foley?.SNOWS?'stone':k,den:k==='wood'};
  for(const [k,e] of Object.entries(ground))out['step-'+k]=await run(5.6,walk(1.6),e);
  out['run-packed']=await run(3.6,walk(4.4),ground.packed);out['stroll-packed']=await run(5.6,walk(1.2),ground.packed);out['board-packed']=await run(5.6,t=>({...walk(1.6)(t),board:true}),ground.packed);
  const f=o=>({on:0,off:9,w:.08,s:40,x:3,...o}), rails={rail:f({}),handrail:f({street:true,colour:'#26303a'}),tube:f({tube:true,w:.4}),barrel:f({tube:true,w:.9}),box:f({box:true,w:.6}),edge:f({box:true,ledge:true,colour:'#8d99a8',w:1}),stone:f({box:true,ledge:true,colour:'#9b9a96',w:.6}),wood:f({tube:true,log:true,w:.42}),bin:f({box:true,look:'bin',w:1.3})};
  for(const [k,r] of Object.entries(rails))out['rail-'+k]=await run(4.2,t=>t<.7?{v:9}:t<1?{v:9,surface:'air',popped:true,vy:3,airTime:t-.7}:t<2.7?{v:9-.4*(t-1),surface:r.box?'box':'rail',rail:r,load:1.4}:t<3.05?{v:8,surface:'air',airTime:t-2.7+.01,vy:2,popped:true}:{v:8,impact:.5,airTime:.4},{town:k==='handrail'||k==='stone'||k==='bin'});
  out['rail-wall']=await run(3.6,t=>t<.8?{v:9}:t<2.4?{v:8,surface:'snow',wallHold:1,impact:.4}:{v:7});
  out['air-forest']=await run(10,()=>({}));out['air-ridge']=await run(10,()=>({}),{woods:0});out['air-town']=await run(10,()=>({}),{town:true});
  const near=n=>({near:n,pan:.3});out['base']=await run(14,()=>({}),{base:.9,down:1,fire:near(.35),lift:near(.4)});out['base-walk']=await run(8,walk(1.6),{base:.9,down:1,lift:near(.2)});out['passers']=await run(8,()=>({}),t=>({other:near(Math.max(0,Math.sin(t*1.6))**2)}));out['by-fire']=await run(8,()=>({}),{fire:near(.8),base:.5,down:1});
  out['ride-groomed']=await run(6,t=>({v:14,edge:.45*Math.sin(t*2.1)}));
  return out;
});
for(const [k,b] of Object.entries(clips)){const d=Buffer.from(b,'base64'), h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(176400,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);writeFileSync(`${out}/${k}.wav`,Buffer.concat([h,d]));}
await browser.close();web.close();
