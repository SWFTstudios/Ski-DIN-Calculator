// Films real runs of the game for the landing page, using the game's own physics, riders and film crew cameras.
//   node tools/landing/film.js <out folder> '<json job>'
// job: {run, kit, board, goofy, seed, pace, bag:[{spin,grab}], from, secs, w, h, cam, size, rate, fps, grade, soft, find, start, slices, look, shot}
//   walk:1 goes on foot instead, and walk:2 runs.
//   lesson:'360safety' draws the trick library's demo of that trick instead, `frames` pictures from `lo` to `hi`, seen from `orbit`.
//   times:[seconds] with find:true takes a still at each of those moments.
//   cam:'follow:rookie' films with that person from filmers.js, and filmer:{side, tricks, keys} holds the rest of their settings.
//   cam:'angle:beside' films with that angle from angles.js, and angle:{side, near, high} holds the rest.
//   find:true only looks for tricks: it writes one still of each, taken at its best moment, and prints when they happen.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../../public'), [,,out,raw]=process.argv, job={w:1280,h:720,fps:24,secs:3,rate:1,cam:'side',size:0,seed:7919,pace:17,start:4,ride:45,slices:3,bag:[{spin:1,grab:2}],...JSON.parse(raw)};
const page=`<!doctype html><body style="margin:0;background:#000"><canvas id="c" style="position:fixed;inset:0;width:100%;height:100%"></canvas>
<script src="/kiosk.js"></script><script src="/lodge.js"></script><script src="/wardrobe.js"></script><script src="/actioncam.js"></script><script src="/tricks.js"></script><script type="module">
import {makeWorld} from '/world.js';import {spawn,advance,pilot} from '/freeride.js';import {makeCourse,RUNS,loadRun} from '/course.js';import {makeTape} from '/replay.js';import {fetchCloth} from '/tailor.js';
const J=${JSON.stringify(job)};let dice=J.seed;const real=Math.random;const roll=()=>(dice=dice*16807%2147483647)/2147483647;
await loadRun(J.run);await fetchCloth();
const look={sport:J.board?'board':'ski',goofy:!!J.goofy,cm:178,kg:74,poles:!!J.poles,skin:J.skin||'#c98d62',...WARDROBE.kit(J.kit||'redhood'),...J.wear};
Math.random=roll;
const c=makeCourse(RUNS[J.run]), friends=(J.friends||[]), fresh=(s,x,board)=>Object.assign(spawn(c,s,x),{going:true,level:'beginner',board:!!board,v:J.v||9});
const p=fresh(J.start,J.x||0,J.board), mind={pace:J.pace,bag:J.bag}, crewP=friends.map(f=>({f,p:fresh(J.start+f.ds,f.x,f.board),mind:{pace:f.pace||J.pace,bag:f.bag||J.bag}}));
const tape=makeTape({run:J.run,rider:look},friends.length);
for(let t=0;t<J.ride&&!p.done;t+=1/60){if(J.walk){if(!t)Object.assign(p,{foot:true,surface:'foot',jog:J.walk>1,kit:{s:p.s,x:p.x,turn:0,heading:0}});p.gas=1;}else pilot(p,c,mind,1/60,crewP.map(o=>o.p));advance(p,c,1/60,!!J.board,!!J.poles);
  crewP.forEach(o=>{pilot(o.p,c,o.mind,1/60,[p,...crewP.map(q=>q.p)]);advance(o.p,c,1/60,!!o.f.board);o.shown=true;});tape.add(1/60,p,crewP,c);}
Math.random=real;const take=tape.done();
const W=makeWorld(document.getElementById('c'),{hud(){},taped(){},hear(){},run:J.run,input(){},labels:{me:document.createElement('b')}});
W.setMe(look);W.setBots(friends.map(f=>({sport:f.board?'board':'ski',goofy:!!f.goofy,cm:176,kg:72,skin:f.skin||'#8a5a3c',...WARDROBE.kit(f.kit),name:'',ids:[],bag:[],air:[{}],lane:0,pace:12,el:document.createElement('b')})));
await new Promise(r=>setTimeout(r,1500));
if(J.lesson){W.setBots([]);W.show?.();W.demo(TRICKS.byId[J.lesson].motion,()=>{});W.run(false);W.size(J.w,J.h);const cv=document.getElementById('c'),f=document.createElement('canvas');f.width=J.w;f.height=J.h;
  for(let i=0;i<8&&J.zoom;i++){W.camera('zoom');break;}
  window.shoot=d=>{W.seek(d);f.getContext('2d').drawImage(cv,0,0,J.w,J.h);return f.toDataURL('image/jpeg',.95);};window.ready=true;throw 0;}
let want=null;const tricks=W.film(take,{step:()=>want,drawn(){},fps:()=>0});W.run(false);W.size(J.w,J.h);
const film={grade:J.grade||'film',soft:J.soft??true},canvas=document.getElementById('c'),flat=document.createElement('canvas');flat.width=J.w;flat.height=J.h;const g=flat.getContext('2d');
let last=null;
window.shoot=(src,cam=J.cam,open=0)=>{const first=last===null||Math.abs(src-last)>.5,dt=first?0:src-last,n=first?1:J.slices;
  for(let i=1;i<=n;i++){want={open:first?0:dt/2/n,exporting:true,src:first?src:last+dt/2+dt/2*i/n,dt:first?0:i===1?dt/2+dt/2/n:dt/2/n,cut:first,cam:cam.split(':')[0],filmer:cam.includes(':')?{who:cam.split(':')[1],...J.filmer}:J.filmer,angle:{id:cam.split(':')[1],...J.angle},look:J.look||{a:0,e:0},size:J.size,film,shot:J.shot||null};W.shoot(want.dt);g.globalAlpha=1/i;g.drawImage(canvas,0,0,J.w,J.h);}
  last=src;g.globalAlpha=1;return flat.toDataURL('image/jpeg',.93);};
window.reset=()=>{last=null;};window.tricks=tricks;window.len=take.length;window.ready=true;
</script>`;
const TYPES={'.js':'text/javascript','.webp':'image/webp','.css':'text/css'};
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'){r.setHeader('content-type','text/html');return r.end(page);}try{const b=fs.readFileSync(path.join(ROOT,path.normalize(u)));r.setHeader('content-type',TYPES[path.extname(u)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0,async function(){
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:job.w,height:job.h}});
  p.on('pageerror',e=>e&&e.message&&console.log('page:',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
  await p.goto('http://localhost:'+this.address().port);await p.waitForFunction('window.ready',null,{timeout:120000});
  fs.mkdirSync(out,{recursive:true});const save=(n,d)=>fs.writeFileSync(path.join(out,n),Buffer.from(d.split(',')[1],'base64'));
  if(job.lesson){for(let i=0;i<job.frames;i++)save(String(i).padStart(4,'0')+'.jpg',await p.evaluate(d=>window.shoot(d),job.lo+(job.hi-job.lo)*i/(job.frames-1)));}
  else if(job.find){const T=job.times?job.times.map(t=>({off:t,best:t,land:t,name:'at'})):await p.evaluate('window.tricks.map(t=>({off:t.off,best:t.best,land:t.land,rail:t.rail,name:t.name}))');console.log('length',await p.evaluate('window.len'));
    for(const [i,t] of T.entries()){console.log(i,t.name,t.rail?'rail':'',t.off.toFixed(1),t.best.toFixed(2),t.land.toFixed(1));for(const cam of job.cams||[job.cam]){await p.evaluate(()=>window.reset());save(`${String(i).padStart(2,'0')}-${cam.replace(':','-')}.jpg`,await p.evaluate(([t,c])=>window.shoot(t,c),[t.best,cam]));}}}
  else{const n=Math.round(job.secs*job.fps);const t0=Date.now();for(let i=0;i<n;i++){save(String(i).padStart(4,'0')+'.jpg',await p.evaluate(t=>window.shoot(t),job.from+i/job.fps*job.rate));if(i===5)console.log('sec/frame',((Date.now()-t0)/6000).toFixed(2));}}
  await b.close();process.exit(0);
});
