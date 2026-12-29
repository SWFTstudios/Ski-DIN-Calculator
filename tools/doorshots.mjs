/* Takes the pictures on the pause menu's section cards (public/pausedeck.js): the game itself, posed and photographed.

       node tools/doorshots.mjs story film      takes these again (none named: all of them)
       node tools/doorshots.mjs loading         the big square pictures of the loading screen (public/loading.js), about 5 minutes
       node tools/relief.mjs --list             then this, so the game's server knows about new files

   Needs Playwright, and Python with Pillow. Pictures of places are taken by tools/shots.mjs. */
import {createRequire} from 'node:module';import http from 'node:http';import {readFile} from 'node:fs/promises';import {spawnSync} from 'node:child_process';
const {chromium}=createRequire(import.meta.url)('playwright'), at=p=>new URL(p,import.meta.url);
// from and to: where the camera is and what it looks at, [metres on down the hill, across, up] from the rider's feet. With `town` they are measured on the run itself.
// fly: the picture is taken in the air over the first big jump.
const SHOTS={
  story:{run:'needle',kit:'retro',time:'evening',from:[-3.6,.9,1.7],to:[8,-1.2,1.2],fov:46},
  calls:{run:'laps',kit:'puffer',time:'day',cell:{on:true,model:'smart',shot:'selfie'},from:[-1.2,1,1.9],to:[1,-.3,1.4],fov:50},
  friends:{run:'laps',kit:'puffer',time:'evening',town:1050,from:[1073.5,9.5,1.6],to:[1083,14.6,1.5],fov:46},
  film:{run:'laps',kit:'puffer',time:'evening',fly:true,from:[-3,3.5,-.5],to:[0,0,.9],fov:55},
  rider:{run:'laps',kit:'puffer',time:'evening',from:[2.4,-.9,.9],to:[0,0,1.15],fov:40},
  controls:{run:'laps',kit:'puffer',time:'morning',from:[1.5,1,.5],to:[0,0,.35],fov:45}
};
const LOADING={
  film:{...SHOTS.film},
  rider:{...SHOTS.rider,fov:52},
  foundry:{run:'foundry',kit:'puffer',time:'evening',town:380,from:[386,-2.6,2.9],to:[412,-1,1.4],fov:66},
  hollow:{run:'hollow',kit:'puffer',time:'evening',town:30,from:[46,-16.6,3.4],to:[104,-13,2],fov:62},
  newyork:{run:'newyork',kit:'puffer',time:'morning',town:50,from:[74,29.6,3.2],to:[124,30.5,7],fov:66},
  leviathan:{run:'levroam',kit:'puffer',time:'evening',town:4400,from:[4356,14,17],to:[4460,4,8],fov:62}
};
const big=process.argv[2]==='loading';if(big){process.argv.splice(2,1);for(const k in SHOTS)delete SHOTS[k];Object.assign(SHOTS,LOADING);}
const TYPE={js:'text/javascript',css:'text/css',html:'text/html',webp:'image/webp',png:'image/png'}, HOOK='\n    drift(dt);\n';
const server=http.createServer(async(q,r)=>{let p=new URL(q.url,'http://x').pathname;if(p==='/play')p='/index.html';
  try{let b=await readFile(at('../public'+p));if(p==='/world.js'){b=String(b);if(b.split(HOOK).length!==2)throw Error('world.js has changed: find where the camera is set');b=b.replace(HOOK,'globalThis.aimShot?.(cam,course,P,me);'+HOOK);}r.writeHead(200,{'content-type':TYPE[p.split('.').pop()]||'application/octet-stream'});r.end(b);}catch(e){if(p==='/world.js')console.error(e);r.writeHead(404);r.end();}});
await new Promise(ok=>server.listen(0,ok));
const browser=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
async function take(id){
  const o=SHOTS[id], c=await browser.newContext({viewport:big?{width:640,height:640}:{width:540,height:680},deviceScaleFactor:big?2:1});
  await c.addInitScript(s=>{localStorage.setItem('laps-v1',s);localStorage.setItem('steez-news','2026-12-29');localStorage.setItem('steez-version','99999');},JSON.stringify({name:'Steez',ready:true,intro:true,run:o.run,kit:o.kit,time:o.time,cell:o.cell,crowd:o.town?'real':'off',graphics:'best'}));
  const p=await c.newPage();p.setDefaultTimeout(90000);
  await p.goto(`http://localhost:${server.address().port}/play#ride`);await p.waitForFunction(()=>window.lapsReady&&!/Loading/.test(document.getElementById('surface').textContent));await p.waitForTimeout(2500);
  await p.addStyleTag({content:'body *{visibility:hidden!important}#canvas{visibility:visible!important;filter:none!important}'});
  if(o.fly){await p.evaluate(()=>{let set=0;window.aimShot=(cam,course,P,me)=>{if(!set&&P.v>1){set=1;P.s=258;P.x=0;P.v=14;}if(!window.flown&&P.surface==='air'&&!P.rail&&me.root.position.y-course.height(P.s,P.x)>1.6){window.flown=true;document.getElementById('rideHelp').click();}};});await p.keyboard.down('KeyW');await p.waitForFunction(()=>window.flown);} // paused, so it hangs there in slow motion
  await p.evaluate(o=>{window.aimShot=(cam,course,P,me)=>{const r=me.root.position;if(o.town){P.s=o.town;P.x=P.v=0;}
    const put=([s,x,y])=>o.town?[course.centre(s)+x,course.height(s,x)+y,s]:[r.x+x,r.y+y,r.z+s];
    cam.clearViewOffset();cam.position.set(...put(o.from));cam.fov=o.fov;cam.near=.05;cam.updateProjectionMatrix();cam.lookAt(...put(o.to));cam.updateMatrixWorld();};},o);
  await p.waitForTimeout(o.town?16000:o.fly?600:2500);const file=at(big?`../public/art/load-${id}.webp`:`../public/relief/door-${id}-card.webp`).pathname, png=await p.screenshot();await c.close();
  const r=spawnSync('python3',['-c',"import sys;from PIL import Image;Image.open(sys.stdin.buffer).convert('RGB').save(sys.argv[1],quality=70,method=6)",file],{input:png});if(r.status)throw Error(String(r.stderr));console.log(id);
}
const list=process.argv.slice(2).length?process.argv.slice(2):Object.keys(SHOTS);
await Promise.all((big?[0]:[0,1,2]).map(async()=>{while(list.length)await take(list.shift());}));
await browser.close();server.close();
