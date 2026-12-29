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
  foundry:{stop:1,at:386,time:'evening',from:0,side:-2.6,up:2.9,to:26,over:1.4,across:-1,fov:66},
  newyork:{stop:0,at:4,time:'morning',from:70,side:29.6,up:3.2,to:120,across:30.5,over:7,fov:66},
  hollow:{stop:0,at:4,time:'evening',from:42,side:-16.6,up:3.4,to:100,across:-13,over:2,fov:62},
  academy:{stop:1,time:'morning',from:22,side:7,up:6,to:75,over:3},
  superpipe:{stop:0,time:'night',from:8,side:0,up:15,to:110,over:0},
  freeway:{stop:3,time:'day',from:18,side:-9,up:9,to:75,over:2},
  payday:{stop:7,time:'evening',from:14,side:9,up:9,to:75,over:2},
  dreammaker:{stop:4,time:'morning',from:16,side:-8,up:8,to:70,over:3},
  superstar:{stop:2,time:'morning',from:14,side:8,up:9,to:75,over:2},
  knuckle:{stop:2,time:'morning',from:12,side:9,up:6,to:62,over:1},
  // Made-up worlds: `run` is the free roam, and the rider stands at `s` and `x`. eye and look: metres right, up and on from there.
  mall:{run:'mallroam',s:1210,x:60,eye:[4,5,-14],look:[-70,14,60],fov:62},
  toys:{run:'toyroam',s:1985,x:44,eye:[-2,7,-24],look:[-22,13,70],fov:62},
  heli:{run:'heliroam',s:160,x:230,eye:[3,13,20],look:[0,150,420],fov:66},
  leviathan:{run:'levroam',s:4400,x:0,eye:[14,17,-44],look:[4,8,60],fov:62},
  cinder:{run:'cinroam',s:1240,x:-20,eye:[22, 16, -30],look:[-6, 0, 70],fov:62},
  tilt:{run:'tiltroam',s:900,x:0,eye:[8, 9, -26],look:[0, 0, 40],fov:62},
  moon:{run:'moonroam',s:2620,x:50,eye:[16, 10, -50],look:[-10, 14, 60],fov:62},
  sugar:{run:'sugroam',s:1470,x:-50,eye:[10, 14, -50],look:[0, 10, 60],fov:62},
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
  await c.addInitScript(s=>{localStorage.setItem('laps-v1',s);localStorage.setItem('steez-news','2026-12-29');localStorage.setItem('steez-version','99999');},JSON.stringify({name:'Steez',intro:true,run:o.event?'laps':o.run||run,crowd:'off',time:o.time,sky:o.sky}));const p=await c.newPage();p.setDefaultTimeout(40000);
  await p.goto(`http://localhost:${server.address().port}/play#${o.event?'contest-'+o.event:'ride'}`);await p.waitForFunction(()=>window.lapsReady);if(!o.event){await p.waitForTimeout(500);await p.keyboard.press('Escape');}
  if(o.run){
    await p.waitForFunction(r=>document.querySelector('.pauseMenu')&&window.lapsReady,o.run);await p.evaluate(()=>document.querySelectorAll('dialog[open]').forEach(d=>d.close()));
    await p.evaluate(o=>{window.aimShot=(cam,course,P)=>{P.s=o.s;P.x=o.x;P.v=0;P.y=course.height(o.s,o.x);const put=([x,y,s])=>[o.x+x,course.height(o.s+s,o.x+x)+y,o.s+s];cam.position.set(...put(o.eye));cam.fov=o.fov||50;cam.updateProjectionMatrix();cam.lookAt(...put(o.look));cam.updateMatrixWorld();};},o);
  }else{
  if(o.event)await p.waitForFunction(()=>!document.querySelector('#crewCount').hidden);
  else{await p.click('[data-door=mountain]');await p.click('.hub [data-page=mountain]');await p.click(`[data-place=${run}]`);await p.click(`.stop[data-n="${o.stop}"]`);await p.waitForFunction(()=>!document.querySelector('.pauseMenu'));}
  await p.addStyleTag({content:'body *{visibility:hidden!important}#canvas{visibility:visible!important}'});
  await p.evaluate(o=>{window.aimShot=(cam,course,P)=>{const S=o.at??P.s, s=S+o.from, x=(o.at?0:P.x)+o.side, t=S+o.to, put=(s,x,y)=>[course.centre(s)+x,course.height(s,x)+y,s];
    cam.position.set(...put(s,x,o.up));cam.fov=o.fov||50;cam.updateProjectionMatrix();cam.lookAt(...put(t,o.across||0,o.over));cam.updateMatrixWorld();};},o);
  }
  if(o.run)await p.addStyleTag({content:'body *{visibility:hidden!important}#canvas{visibility:visible!important}'});
  await p.waitForTimeout(o.event?700:3500);const file=at(`../public/relief/${run}-card.webp`).pathname, png=await p.screenshot();await c.close();
  const r=spawnSync('python3',['-c',"import sys;from PIL import Image;Image.open(sys.stdin.buffer).convert('RGB').save(sys.argv[1],quality=66,method=6)",file],{input:png});if(r.status)throw Error(String(r.stderr));console.log(run);
}
const list=process.argv.slice(2).length?process.argv.slice(2):Object.keys(SHOTS);
await Promise.all([0,1,2].map(async()=>{while(list.length)await take(list.shift());}));
await browser.close();server.close();
