// Pictures and joint positions for the training part of the landing page, drawn by the game's own rider.
//   node tools/landing/coach.js <out folder>
// It writes model/ and athlete/ (the same trick twice, the second with stiffer legs and a straighter back), fit-ski and fit-board (standing, to be measured),
// eyes-<cm>.jpg (the same jump from riders of different height) and coach.json (where the joints are in each picture).
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../../public'), out=process.argv[2], only=process.argv[3], shots=require('./shots.json');
const ME={sport:'ski',cm:178,kg:74,skin:'#c98d62',...shots.A.wear}, N=24, LO=8.5, HI=20.5, TALL=[145,160,175,190,205];
const JOB={N,LO,HI,
  model:ME, athlete:{...ME,skin:'#8a5a3c',jacket:'#e9e4d8',second:'#d8632b',pants:'#2b3a42',hat:'beanie',helmet:'#d8632b',deck:'#d8632b',lens:'#ff8a3c',extras:[]}};
const page=`<!doctype html><body style="margin:0;background:#000"><canvas id="c" style="position:fixed;inset:0;width:100%;height:100%"></canvas>
<script src="/kiosk.js"></script><script src="/lodge.js"></script><script src="/wardrobe.js"></script><script src="/actioncam.js"></script><script src="/tricks.js"></script><script src="/angles.js"></script><script src="/filmers.js"></script><script type="module">
import {makeWorld} from '/world.js';import {loadRun} from '/course.js';import {fetchCloth} from '/tailor.js';
const J=${JSON.stringify(JOB)};await loadRun('laps');await fetchCloth();
const cv=document.getElementById('c'),W=makeWorld(cv,{hud(){},taped(){},hear(){},run:'laps',input(){},labels:{me:document.createElement('b')}});
const kit=(o,extra)=>({...WARDROBE.kit('redhood'),...o,...extra}), f=document.createElement('canvas');let w,h;
const size=(a,b)=>{w=f.width=a;h=f.height=b;W.run(false);W.size(a,b);}, grab=()=>{f.getContext('2d').drawImage(cv,0,0,w,h);return f.toDataURL('image/jpeg',.95);};
const settle=()=>new Promise(r=>setTimeout(r,1200));
function joints(){const {me,cam}=window.__stage();me.root.updateWorldMatrix(true,true);cam.updateMatrixWorld();const j=me.joints(), P=me.root.position.constructor, at=v=>me.body.localToWorld(new P().copy(v));
  const all={neck:at(j.neck),head:me.head.getWorldPosition(new P()),hipL:at(j.hips[0]),hipR:at(j.hips[1]),kneeL:at(j.knees[0]),kneeR:at(j.knees[1]),footL:at(j.feet[0]),footR:at(j.feet[1]),elbowL:at(j.elbows[0]),elbowR:at(j.elbows[1]),shL:at(j.shoulders[0]),shR:at(j.shoulders[1]),handL:at(j.hands[0]),handR:at(j.hands[1])};
  const bend=(a,b,c)=>a.clone().sub(b).angleTo(c.clone().sub(b))*180/Math.PI, two={}, r=x=>Math.round(x);
  for(const k in all){const p=all[k].clone().project(cam);two[k]=[+((p.x+1)/2*100).toFixed(1),+((1-p.y)/2*100).toFixed(1)];}
  return {two,knee:r((bend(all.hipL,all.kneeL,all.footL)+bend(all.hipR,all.kneeR,all.footR))/2),hip:r((bend(all.neck,all.hipL,all.kneeL)+bend(all.neck,all.hipR,all.kneeR))/2)};}
const m=TRICKS.byId['360safety'].motion;
// The athlete rides the same trick with legs that bend less, a back that stays up and arms that hang.
const stiffen=()=>{const {me}=window.__stage(),pose=me.pose;me.pose=p=>pose({...p,crouch:(p.crouch||0)*.42,tuck:(p.tuck||0)*.5,lean:(p.lean||0)*.3-.1,arms:(p.arms||0)*.4});};
window.trick=async who=>{size(600,640);W.begin();W.setMe(kit(J[who]));await settle();if(who==='athlete')stiffen();W.show();W.demo(m,()=>{});W.run(false);W.size(600,640);};
window.frame=i=>{const d=J.LO+(J.HI-J.LO)*i/(J.N-1);W.seek(d);return [grab(),joints(),d];};
window.fit=async board=>{size(900,1100);W.begin();W.setMe(kit(board?{...J.athlete,sport:'board'}:J.model,{cm:178}));await settle();W.still(true);W.show();W.focus('');W.run(false);W.size(900,1100);return [grab(),joints()];};
window.eyes=async(cm,d)=>{size(1600,900);W.begin();W.setMe(kit(J.model,{cm}));await settle();W.show();W.demo(m,()=>{});W.eye('line',()=>{});W.run(false);W.size(1600,900);W.seek(d);return grab();};
window.ready=true;
</script>`;
// The stage keeps its rider and camera to itself, so lend this page a copy that hands them over.
const lend=s=>s.replace('    begin(){',"    _:window.__stage=()=>({me,cam}), begin(){");
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'){r.setHeader('content-type','text/html');return r.end(page);}try{let b=fs.readFileSync(path.join(ROOT,path.normalize(u)));if(u==='/world.js')b=lend(b.toString());r.setHeader('content-type',{'.js':'text/javascript','.webp':'image/webp'}[path.extname(u)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0,async function(){
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1000,height:1100}});
  p.on('pageerror',e=>console.log('page:',e.message));p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
  await p.goto('http://localhost:'+this.address().port);await p.waitForFunction('window.ready',null,{timeout:120000});
  const save=(n,d)=>{fs.mkdirSync(path.dirname(path.join(out,n)),{recursive:true});fs.writeFileSync(path.join(out,n),Buffer.from(d.split(',')[1],'base64'));}, note={};
  if(!only||only==='trick')for(const who of ['model','athlete']){await p.evaluate(w=>window.trick(w),who);note[who]=[];for(let i=0;i<N;i++){const [d,j]=await p.evaluate(i=>window.frame(i),i);save(`${who}/${String(i).padStart(4,'0')}.jpg`,d);note[who].push(j);}}
  if(!only||only==='fit')for(const x of ['ski','board']){const [d,j]=await p.evaluate(x=>window.fit(x),x==='board');save(`fit-${x}.jpg`,d);note['fit-'+x]=j;}
  if(!only||only==='eyes')for(const cm of TALL)save(`eyes-${cm}.jpg`,await p.evaluate(c=>window.eyes(c,8.6),cm));
  fs.writeFileSync(path.join(out,`coach${only?'-'+only:''}.json`),JSON.stringify(note));await b.close();process.exit(0);
});
