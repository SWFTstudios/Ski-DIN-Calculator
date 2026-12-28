// node flight.js <root> <out> <json>  job:{run,seed,pace,start,ride,bag,wear,w,h, list:true | frames:[{t,az,el,r,fov,up,tx..}]}
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [,,R,out,raw]=process.argv,ROOT=R+'/public',job={w:1280,h:720,seed:31,pace:16,start:4,ride:35,bag:[{spin:2,grab:2}],quality:6,...JSON.parse(raw.startsWith('@')?fs.readFileSync(raw.slice(1),'utf8'):raw)};
const wear=JSON.parse(fs.readFileSync(R+'/tools/landing/shots.json')).A.wear;
const page=`<!doctype html><body style="margin:0;background:#000"><canvas id="c" style="position:fixed;inset:0;width:100%;height:100%"></canvas>
<script src="/kiosk.js"></script><script src="/lodge.js"></script><script src="/wardrobe.js"></script><script src="/actioncam.js"></script><script src="/tricks.js"></script><script src="/angles.js"></script><script src="/filmers.js"></script><script src="/looks.js"></script><script type="module">
import {makeWorld} from '/world.js';import {spawn,advance,pilot} from '/freeride.js';import {makeCourse,RUNS,loadRun} from '/course.js';import {makeTape} from '/replay.js';import {fetchCloth} from '/tailor.js';
const J=${JSON.stringify(job)};let dice=J.seed;const real=Math.random;const roll=()=>(dice=dice*16807%2147483647)/2147483647;
await loadRun(J.run);await fetchCloth();
const look={sport:J.board?'board':'ski',goofy:!!J.goofy,cm:178,kg:74,poles:!!J.poles,skin:'#c98d62',...WARDROBE.kit(J.kit||'redhood'),...(J.kit?{}:${JSON.stringify(wear)}),...J.wear};
Math.random=roll;const c=makeCourse(RUNS[J.run]);
const friends=J.friends||[],fresh=(s,x,b)=>Object.assign(spawn(c,s,x),{going:true,level:'beginner',board:!!b,v:J.v||9});
const p=fresh(J.start,J.x||0,J.board),mind={pace:J.pace,bag:J.bag},crewP=friends.map(f=>({f,p:fresh(J.start+f.ds,f.x,f.board),mind:{pace:f.pace||J.pace,bag:f.bag||J.bag}}));
const tape=makeTape({run:J.run,rider:look},friends.length);
for(let t=0;t<J.ride&&!p.done;t+=1/60){pilot(p,c,mind,1/60,crewP.map(o=>o.p));advance(p,c,1/60,!!J.board,!!J.poles);crewP.forEach(o=>{pilot(o.p,c,o.mind,1/60,[p]);advance(o.p,c,1/60,!!o.f.board);o.shown=true;});tape.add(1/60,p,crewP,c);}
Math.random=real;const take=tape.done(),cv=document.getElementById('c');
const W=makeWorld(cv,{hud(){},taped(){},hear(){},run:J.run,input(){},graphics:'best',labels:{me:document.createElement('b')}});
W.setMe(look);W.setBots(friends.map(f=>({sport:f.board?'board':'ski',goofy:!!f.goofy,cm:176,kg:72,skin:f.skin||'#8a5a3c',...WARDROBE.kit(f.kit),name:'',ids:[],bag:[],air:[{}],lane:0,pace:12,el:document.createElement('b')})));
await new Promise(r=>setTimeout(r,1500));let want;const tricks=W.film(take,{step:()=>want,drawn(){},fps:()=>0});W.run(false);W.size(J.w,J.h);
const f=document.createElement('canvas');f.width=J.w;f.height=J.h;const g=f.getContext('2d');let last=null,F=null;const finish=makeLooks(document.createElement('canvas'));
const rad=d=>d*Math.PI/180;
// Camera: world offset from the rider. az 0 looks from uphill (behind), 90 from the side. The rider rides towards +z.
window.__aim=(src,P,me)=>{const q=me.root.position,C=F.cam,tx=q.x+(C.dx||0),ty=q.y+(C.up??1),tz=q.z+(C.dz||0),a=rad(C.az),e=rad(C.el);
  if(C.eye){const h=me.head.getWorldPosition(q.clone());}
  let ex=tx-Math.sin(a)*Math.cos(e)*C.r,ez=tz-Math.cos(a)*Math.cos(e)*C.r,ey=ty+Math.sin(e)*C.r;const low=c.height(ez,ex)+(C.low??.35);if(!C.free&&ey<low)ey=low;
  return {eye:[ex,ey,ez],at:[tx,ty,tz],roll:rad(C.roll||0),fov:C.fov||40,far:C.r,post:F.cut?Math.random():-2};};
window.shoot=fr=>{F=fr;if(fr.w&&fr.w!==J.w){J.w=f.width=fr.w;J.h=f.height=fr.h;W.size(J.w,J.h);}const n=fr.slices||1,src=fr.t,dt=last===null||Math.abs(src-last)>.4?0:src-last;const cam=fr.eye?'eye':'side';
  for(let i=1;i<=n;i++){want={open:0,exporting:true,src:last===null||!dt?src:last+dt*i/n,dt:dt/n,cut:!dt&&fr.cut!==false&&(last===null||Math.abs(src-last)>.4),cam,look:{a:0,e:0},size:1,film:{grade:fr.grade||'film',soft:false}};W.shoot(want.dt);g.globalAlpha=1/i;g.drawImage(cv,0,0,J.w,J.h);}
  last=src;g.globalAlpha=1;if(fr.look){let w=null;if(fr.words){w=document.createElement('canvas');w.width=J.w;w.height=J.h;LOOKS.words(w.getContext('2d'),J.w,J.h,fr.look,fr.lt,new Date(2026,11,26,16,20));}if(finish.draw(f,w,J.w,J.h,{look:fr.look,time:fr.lt}))return finish.canvas.toDataURL('image/jpeg',.94);}return f.toDataURL('image/jpeg',.94);};
window.face=t=>{want={open:0,exporting:true,src:t,dt:0,cut:true,cam:'side',look:{a:0,e:0},size:1,film:{grade:'film',soft:false}};let out;const old=window.__aim;window.__aim=(a,P,me)=>{const q=me.head.getWorldPosition(me.root.position.clone()),d=me.head.getWorldDirection(me.root.position.clone());out={az:Math.round(Math.atan2(-d.x,-d.z)*180/Math.PI),dy:+d.y.toFixed(2),head:[q.x-me.root.position.x,q.y-me.root.position.y,q.z-me.root.position.z].map(v=>+v.toFixed(2)),v:+P.v.toFixed(1),s:+P.s.toFixed(0)};return old(a,P,me)};F={cam:{az:0,el:0,r:5}};W.shoot(0);window.__aim=old;return out;};
window.tricks=tricks.map(t=>({off:+t.off.toFixed(2),best:+t.best.toFixed(2),land:+t.land.toFixed(2),name:t.name,rail:t.rail}));window.len=take.length;window.ready=true;
</script>`;
const T={'.js':'text/javascript','.webp':'image/webp','.css':'text/css'};
const lend=s=>s.replace('const c=reel.crew.shot(view,f.src,','const c=window.__aim&&view==="side"?window.__aim(f.src,P,me):reel.crew.shot(view,f.src,').replace('Math.max(4, guess(device))',String(job.quality));
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'){r.setHeader('content-type','text/html');return r.end(page);}try{let b=fs.readFileSync(path.join(ROOT,path.normalize(u)));if(u==='/world.js')b=lend(b.toString());r.setHeader('content-type',T[path.extname(u)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0,async function(){
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:job.w,height:job.h}});
 p.on('pageerror',e=>console.log('page:',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
 await p.goto('http://localhost:'+this.address().port);await p.waitForFunction('window.ready',null,{timeout:100000});
 if(!job.frames){console.log(job.run,await p.evaluate('window.len'),JSON.stringify(await p.evaluate('window.tricks')));for(const t of job.faces||[])console.log(t,JSON.stringify(await p.evaluate(t=>window.face(t),t)));}
 else{fs.mkdirSync(out,{recursive:true});const t0=Date.now();for(const [i,fr] of job.frames.entries()){if(fr.w)await p.setViewportSize({width:fr.w,height:fr.h});if(job.from!=null&&(i<job.from||i>=job.to))continue;fs.writeFileSync(path.join(out,String(fr.n??i).padStart(4,'0')+'.jpg'),Buffer.from((await p.evaluate(f=>window.shoot(f),fr)).split(',')[1],'base64'));}console.log('s/frame',((Date.now()-t0)/1000/(job.frames.length)).toFixed(2));}
 await b.close();process.exit(0);});
