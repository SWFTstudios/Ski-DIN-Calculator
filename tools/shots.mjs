/* Takes the card pictures for places that are one run: the parks, the pipe, the city. The game itself is opened and photographed from the air.

       node tools/shots.mjs laps superpipe      takes these again (none named: all of them)
       node tools/relief.mjs --list             then this, so the game's server knows about new files

   How to add one: docs/mountain-menu.md. Needs Playwright, and Python with Pillow. */
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)('playwright'), at=p=>new URL(p,import.meta.url);
// stop: which dot on the run's own map the rider stands at. from, side, up: where the camera is, metres on from the rider, across the run and above the snow. to, across, over: what it looks at.
// at: metres down the run to count from in place of the rider, where the rider starts out rolling.
const SHOTS={
  laps:{stop:14,time:'evening',from:-16,side:9,up:9,to:60,over:0},
  jibline:{stop:4,time:'day',from:-13,side:-8,up:7,to:40,over:0},
  steelyard:{stop:1,at:118,time:'day',from:-9,side:-13,up:6,to:22,across:5,over:0},
  needle:{stop:0,time:'morning',from:-2,side:0,up:7,to:60,over:4},
  foundry:{stop:3,at:242,time:'evening',from:22,side:5,up:1.7,to:0,over:1.6,across:-2.5},
  academy:{stop:1,time:'morning',from:22,side:7,up:6,to:75,over:3},
  superpipe:{stop:0,time:'night',from:8,side:0,up:15,to:110,over:0},
  freeway:{stop:3,time:'day',from:18,side:-9,up:9,to:75,over:2},
  payday:{stop:7,time:'evening',from:14,side:9,up:9,to:75,over:2},
  dreammaker:{stop:4,time:'morning',from:16,side:-8,up:8,to:70,over:3},
  superstar:{stop:2,time:'morning',from:14,side:8,up:9,to:75,over:2},
  knuckle:{stop:2,time:'morning',from:12,side:9,up:6,to:62,over:1},
  bigsnow:{stop:3,from:2,side:4,up:5,to:55,over:0},
  contest:{event:'superstar',time:'morning',from:11,side:2.5,up:2.2,to:-3,over:2.2} // the riders at a contest's start gate, seen from below
};
const TYPE={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png'}, HOOK='\n    drift(dt);\n';
const server=http.createServer(async(q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/play')p='/index.html';
  try{let b=await readFile(at('../public'+p));if(p==='/world.js'){b=String(b);if(b.split(HOOK).length!==2)throw Error('world.js has changed: find where the camera is set');b=b.replace(HOOK,'globalThis.aimShot?.(cam,course,P);'+HOOK);}r.writeHead(200,{'content-type':TYPE[p.split('.').pop()]||'application/octet-stream'});r.end(b);}catch(e){if(p==='/world.js')console.error(e);r.writeHead(404);r.end();}});
await new Promise(ok=>server.listen(0,ok));
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function take(run){
  const o=SHOTS[run], c=await browser.newContext({viewport:{width:540,height:680}});
  await c.addInitScript(s=>localStorage.setItem('laps-v1',s),JSON.stringify({name:'Steez',intro:true,run:o.event?'laps':run,crowd:'off',time:o.time,sky:o.sky}));const p=await c.newPage();p.setDefaultTimeout(40000);
  await p.goto(`http://localhost:${server.address().port}/play#${o.event?'contest-'+o.event:'ride'}`);await p.waitForFunction(()=>window.lapsReady);
  if(o.event)await p.waitForFunction(()=>!document.querySelector('#crewCount').hidden);
  else{await p.waitForTimeout(500);await p.keyboard.press('Escape');await p.click('[data-door=mountain]');await p.click(`[data-place=${run}]`);await p.click(`.stop[data-n="${o.stop}"]`);await p.waitForFunction(()=>!document.querySelector('.pauseMenu'));}
  await p.addStyleTag({content:'body *{visibility:hidden!important}#canvas{visibility:visible!important}'});
  await p.evaluate(o=>{window.aimShot=(cam,course,P)=>{const S=o.at??P.s, s=S+o.from, x=(o.at?0:P.x)+o.side, t=S+o.to, put=(s,x,y)=>[course.centre(s)+x,course.height(s,x)+y,s];
    cam.position.set(...put(s,x,o.up));cam.fov=o.fov||50;cam.updateProjectionMatrix();cam.lookAt(...put(t,o.across||0,o.over));cam.updateMatrixWorld();};},o);
  await p.waitForTimeout(o.event?700:3500);const file=at(`../public/relief/${run}-card.webp`).pathname, png=await p.screenshot();await c.close();
  const r=spawnSync('python3',['-c',"import sys;from PIL import Image;Image.open(sys.stdin.buffer).convert('RGB').save(sys.argv[1],quality=66,method=6)",file],{input:png});if(r.status)throw Error(String(r.stderr));console.log(run);
}
const list=process.argv.slice(2).length?process.argv.slice(2):Object.keys(SHOTS);
await Promise.all([0,1,2].map(async()=>{while(list.length)await take(list.shift());}));
await browser.close();server.close();
