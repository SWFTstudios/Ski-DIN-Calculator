// Films real runs of the game for the landing page, using the game's own physics, riders and film crew cameras.
//   node tools/landing/film.js <out folder> '<json job>'
// keep:'ride.json' writes the ride itself down instead of filming it (coachshots.js opens it in the game).
// job: {run, kit, board, goofy, seed, pace, bag:[{spin,grab}], from, secs, w, h, cam, size, rate, fps, grade, soft, find, start, slices, look, shot}
//   walk:1 goes on foot instead, and walk:2 runs.  haul:1 carries the skis or the board.
//   lesson:'360safety' draws the trick library's demo of that trick instead, `frames` pictures from `lo` to `hi`, seen from `orbit`.
//   times:[seconds] with find:true takes a still at each of those moments.
//   cam:'follow:rookie' films with that person from filmers.js, and filmer:{side, tricks, keys} holds the rest of their settings.
//   cam:'angle:beside' films with that angle from angles.js, and angle:{side, near, high} holds the rest.
//   a clip with spot:{s, x, up, at:[s, x, up], turn, fov, roll} is filmed from a tripod put down there (tripod() in crew.js).
//   mix:'flood' films a whole one-tap edit from studio.js, clips:[…] an edit of your own (clips as in studio.js, with looks and hits),
//   and only:[from,to] just those seconds of it. fx is the look for all of it, lamp:1 the lamp on the camera, drive:[[seconds, {move, gas, hand:[right, up]}], …] rides with
//   the player's own controls instead of the pilot: the left stick, and the pop thumb pushed to a side (null lets go, which pops).
//   A moment of 1000 or more is a place instead: 1143 is 143 m down the trail. to:x steers to that line across the trail, the way a player would.
//   line:[{move, on, lead, v, x, ds}, …] rides moves from the motion library (movelist.js) on the features of a real run, one after the other: the same thumbs
//   as in library.html. `on` is the feature's name (or metres down the trail), `lead` how many seconds before it the move takes over, `v` the speed there,
//   and `drive` in one of them is what the player does from its landing on. A friend can have a line too.
//   friends:[{ds, x, board, kit, wear, late, drive}] ride along, ds metres ahead or behind. drive:1 has them ride the same moves, `late` seconds after.
//   pro:'hype' films one of the edits cut to music (procut.js), with its words, and proSecs, proSeed and shape:'wide' as in the editor. sound:1 puts the music in too.
//   sound:1 also writes sound.wav: what the ride sounds like (sound.js), in time with the pictures of an edit, slow motion included.
//   EARS=<folder> takes the sound from the public/ of another version of the game.
//   marks:1 also writes marks.json, one line per picture of an edit: where the rider's joints are in it (shares of its width and height), and what the
//   recording holds at that moment: speed, height off the snow, knee and hip angle, and how far round the rider is.
//   find:true only looks for tricks: it writes one still of each, taken at its best moment, and prints when they happen.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'../../public'), [,,out,raw]=process.argv, job={w:1280,h:720,fps:24,secs:3,rate:1,cam:'side',size:0,seed:7919,pace:17,start:4,ride:45,slices:3,bag:[{spin:1,grab:2}],...JSON.parse(raw)};
const page=`<!doctype html><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&family=Barlow+Condensed:ital,wght@1,800&family=Caveat+Brush&display=swap"><body style="margin:0;background:#000"><canvas id="c" style="position:fixed;inset:0;width:100%;height:100%"></canvas>
<script src="/kiosk.js"></script><script src="/lodge.js"></script><script src="/wardrobe.js"></script><script src="/actioncam.js"></script><script src="/tricks.js"></script><script src="/angles.js"></script><script src="/filmers.js"></script><script src="/looks.js"></script><script src="/callouts.js"></script><script src="/soundtrack.js"></script><script src="/studio.js"></script><script src="/procut.js"></script><script type="module">
import {makeWorld} from '/world.js';import {spawn,advance,pilot,loadPad,release} from '/freeride.js';import {makeCourse,RUNS,loadRun} from '/course.js';import {makeTape} from '/replay.js';import {fetchCloth} from '/tailor.js';import {MOVES} from '/movelist.js';
const J=${JSON.stringify(job)};let dice=J.seed;const real=Math.random;const roll=()=>(dice=dice*16807%2147483647)/2147483647;
await loadRun(J.run);await fetchCloth();
const look={sport:J.board?'board':'ski',goofy:!!J.goofy,cm:178,kg:74,poles:!!J.poles,skin:J.skin||'#c98d62',...WARDROBE.kit(J.kit||'redhood'),...J.wear};
Math.random=roll;
const c=makeCourse(RUNS[J.run]), friends=(J.friends||[]), fresh=(s,x,board)=>Object.assign(spawn(c,s,x),{going:true,level:'beginner',board:!!board,v:J.v||9});
const p=fresh(J.start,J.x||0,J.board), mind={pace:J.pace,bag:J.bag}, crewP=friends.map(f=>({f,p:fresh(J.start+f.ds,f.x,f.board),mind:{pace:f.pace||J.pace,bag:f.bag||J.bag}}));
const tape=makeTape({run:J.run,rider:look},friends.length);
/* The player's own controls, from a list of what to do from when. shift moves the line sideways and late starts it later, for friends who ride it too. */
const byHand=(p,drive,t,shift=0,late=0)=>{let o={};for(const [at,q] of drive)if(at<1000?at<=t-late:p.s>=at-1000)o={...o,...q};if(J.free)p.free=true;p.own=true;p.level=J.level||'intermediate';p.going=true;p.move=o.to!=null&&p.surface!=='air'?Math.max(-.9,Math.min(.9,(o.to+shift-p.x)*.16-p.turn*.9)):o.move||0;p.gas=o.gas||0;if(o.hand)loadPad(p,o.hand[0],o.hand[1],c);else if(p.held)release(p,c);};
/* A line of moves from the library. Steers to the next feature like a player, then hands the thumbs to the move's own script. */
const lined=(p,line)=>{
  const all=line.map(o=>{const m=MOVES.find(m=>m.id===o.move);if(!m)throw Error('no move '+o.move);const f=typeof o.on==='string'?[...c.features,...c.rails].find(f=>f.name===o.on):null;if(o.on&&typeof o.on==='string'&&!f)throw Error('no feature '+o.on+': '+c.features.map(f=>f.name));
    const rail=f&&c.rails.find(r=>r.name===f.name),v=o.v||J.v||11,s=f?f.s+(rail?rail.on||0:0):o.on;return {o,m,f,s,x:o.x??(f?f.x:0),v,mem:{},lead:o.lead??(rail?1.2:1.8),hill:Object.create(c,rail?{rails:{value:[rail,...c.rails.filter(r=>r!==rail)]}}:{})};});
  const first=all[0], st=first.m.start?.()||{}, foot=!!st.foot;let i=0,t0=0;
  if(foot){const ds=first.s-(st.s??60);Object.assign(p,st,{s:first.s,x:first.x,own:true,going:true,kit:st.kit===null?null:{...(st.kit||{turn:0,heading:0}),s:(st.kit?.s??60)+ds,x:(st.kit?.x??0)-(st.x??0)+first.x}});p.y=c.height(p.s,p.x);}
  else{const {s,x,v,...rest}=st;Object.assign(p,{own:true,going:true,level:J.level||'intermediate'},rest,{s:first.s-first.v*(first.lead+(first.o.run??.6)),x:first.x+(first.o.dx||0),v:first.v});p.grade=c.pitch(p.s);p.y=c.height(p.s,p.x);p.vy=p.v*p.grade/Math.hypot(1,p.grade);}
  return t=>{let q=all[i];const n=all[i+1];if(n&&q.mem.landed!==undefined&&p.surface==='snow'&&p.s>n.s-n.v*n.lead-20)q=all[++i];
    if(!q.go){if(foot||p.s>=q.s-p.v*q.lead){q.go=true;t0=t;}else{byHand(p,[[0,{to:q.x,gas:p.v<q.v?.5:p.v>q.v+1.5?-.3:0}]],t);return;}}
    if(q.mem.landed!==undefined&&(q.o.drive||n)&&p.surface==='snow'&&t-t0>q.mem.landed+.25){byHand(p,q.o.drive||[[0,{to:n.x}]],t-t0-q.mem.landed);return;}
    q.m.act?.(p,q.hill,t-t0,q.mem);};
};
const ways=[J.line&&lined(p,J.line),...crewP.map(o=>o.f.line&&lined(o.p,o.f.line))];window.said=[];let msg='';
for(let t=0;t<J.ride&&!p.done;t+=1/60){if(p.msg&&p.msg!==msg)window.said.push([+t.toFixed(1),msg=p.msg]);if(ways[0]){ways[0](t);if(p.stats?.falls&&!window.fell)window.fell=t.toFixed(1);}else if(J.walk){if(!t)Object.assign(p,{foot:true,surface:'foot',jog:J.walk>1,haul:!!J.haul,kit:{s:p.s,x:p.x,turn:0,heading:0}});p.gas=1;}else if(J.drive&&t>=(J.drive[0][0]))byHand(p,J.drive,t);else pilot(p,c,mind,1/60,crewP.map(o=>o.p));advance(p,c,1/60,!!J.board,!!J.poles);
  crewP.forEach((o,k)=>{if(ways[k+1])ways[k+1](t);else if(o.f.drive)byHand(o.p,o.f.drive===1?J.drive:o.f.drive,t,o.f.x-(J.x||0),o.f.late||0);else pilot(o.p,c,o.mind,1/60,[p,...crewP.map(q=>q.p)]);advance(o.p,c,1/60,!!o.f.board);o.shown=true;});tape.add(1/60,p,crewP,c);}
Math.random=real;const take=tape.done(true);if(J.time||J.sky)take.air={time:J.time||'own',sky:J.sky||'own'};
const W=makeWorld(document.getElementById('c'),{hud(){},taped(){},hear(){},run:J.run,weather:{time:J.time,sky:J.sky},input(){},helmetLamp:J.helmet!==0,labels:{me:document.createElement('b')}});
W.setMe(look);W.setBots(friends.map(f=>({sport:f.board?'board':'ski',goofy:!!f.goofy,cm:176,kg:72,skin:f.skin||'#8a5a3c',...WARDROBE.kit(f.kit),...f.wear,name:'',ids:[],bag:[],air:[{}],lane:0,pace:12,el:document.createElement('b')})));
await new Promise(r=>setTimeout(r,1500));
if(friends.length){W.dressBots();await W.rivals(friends.map((_,i)=>i));} // friends get a whole body before the first picture
if(J.lesson){W.begin();W.setBots([]);W.show?.();W.demo(TRICKS.byId[J.lesson].motion,()=>{});W.run(false);W.size(J.w,J.h);const cv=document.getElementById('c'),f=document.createElement('canvas');f.width=J.w;f.height=J.h;
  for(let i=0;i<8&&J.zoom;i++){W.camera('zoom');break;}
  window.shoot=d=>{W.seek(d);f.getContext('2d').drawImage(cv,0,0,J.w,J.h);return f.toDataURL('image/jpeg',.95);};window.ready=true;throw 0;}
let want=null;const tricks=W.film(take,{step:()=>want,drawn(){},fps:()=>0});W.run(false);W.size(J.w,J.h);
const film={grade:J.grade||'film',soft:J.soft??true,lamp:J.lamp||0},canvas=document.getElementById('c'),flat=document.createElement('canvas');flat.width=J.w;flat.height=J.h;const g=flat.getContext('2d');
let last=null;
window.shoot=(src,cam=J.cam,open=0)=>{const first=last===null||Math.abs(src-last)>.5,dt=first?0:src-last,n=first?1:J.slices;
  for(let i=1;i<=n;i++){want={open:first?0:dt/2/n,exporting:true,src:first?src:last+dt/2+dt/2*i/n,dt:first?0:i===1?dt/2+dt/2/n:dt/2/n,cut:first,cam:cam.split(':')[0],filmer:cam.includes(':')?{who:cam.split(':')[1],...J.filmer}:J.filmer,angle:{id:cam.split(':')[1],...J.angle},look:J.look||{a:0,e:0},size:J.size,film,shot:J.shot||null};W.shoot(want.dt);g.globalAlpha=1/i;g.drawImage(canvas,0,0,J.w,J.h);}
  last=src;g.globalAlpha=1;return flat.toDataURL('image/jpeg',.93);};
if(J.mix||J.clips||J.pro){
  const calls=J.pro?CALLOUTS.read(take,tricks,(b,id)=>W.grab(b,id)):[];
  const e=J.pro?{clips:[],title:'',shape:J.shape||'tall'}:J.mix?EDIT.mix({clips:[],title:''},J.mix,tricks,take.length,true):{clips:J.clips,lamp:!!J.lamp,fx:J.fx};if(J.pro){PROCUT.make(e,J.pro,tricks,take.length,{secs:J.proSecs||15,seed:J.proSeed||0,shape:e.shape,fell:k=>calls.some(c=>c.fell&&Math.abs(c.off-k.off)<.02)});await Promise.all(['italic 800 40px "Barlow Condensed"','600 40px Archivo','400 40px "Caveat Brush"'].map(f=>document.fonts.load(f)));}
  LOOKS.tidy(e);if(J.pro)PROCUT.tidy(e);const names=J.pro?PROCUT.tags(e,calls):[],words=document.createElement('canvas');words.width=J.w;words.height=J.h;for(const c of e.clips){c.rate??=1;c.look??=[0,0];if(c.cam==='angle')c.angle=ANGLES.tidy(c.angle);}
  const done=makeLooks(document.createElement('canvas'));film.lamp=e.lamp?1:0;film.grade=e.grade||'natural';film.soft=!!e.soft;let was=-1,at=-9;
  window.edit=e;window.total=EDIT.length(e);
  window.frame=(t,dtOut)=>{const {i,src}=EDIT.at(e,t),c=e.clips[i],cut=i!==was||Math.abs(t-at)>.2,pace=EDIT.pace(c,src),dt=cut?0:dtOut*pace,n=cut?1:J.slices;
    for(let k=1;k<=n;k++){want={open:cut?0:dt/2/n,exporting:true,src:cut?src:src-dt/2+dt/2*k/n,dt:cut?0:k===1?dt/2+dt/2/n:dt/2/n,cut,cam:c.cam,angle:c.angle,filmer:c.filmer,look:c.look,size:c.size||0,shake:c.shake,spot:c.spot||null,film,shot:c.shot||null};W.shoot(want.dt);if(cut&&friends.length)W.shoot(0);g.globalAlpha=1/k;g.drawImage(canvas,0,0,J.w,J.h);}
    g.globalAlpha=1;was=i;at=t;done.canvas.width=J.w;done.canvas.height=J.h;if(J.pro){const x=words.getContext('2d');x.clearRect(0,0,J.w,J.h);PROCUT.draw(x,J.w,J.h,e,t,names);}
    const ok=done.draw(flat,J.pro?words:null,J.w,J.h,{look:LOOKS.of(e,c),amount:1,time:t,tune:LOOKS.tuned(e)?e.tune:null,push:LOOKS.push([...EDIT.going(e,t),...PROCUT.going(e,t)])});if(!ok&&J.pro)g.drawImage(words,0,0);return (ok?done.canvas:flat).toDataURL('image/jpeg',.94);};
}
/* What a coach would measure, at the last picture drawn. */
const {makePlayer:reader}=await import('/replay.js'),reads=reader(take.me),held=spawn(c,0,0);
window.marks=t=>{const src=EDIT.at(window.edit,t).src;reads(held,src,c);const {j,two}=W.measured(), r=v=>+v.toFixed(3), sub=(a,b)=>a.map((v,i)=>v-b[i]), ang=(a,b,c)=>{const u=sub(a,b),v=sub(c,b);return Math.round(Math.acos(Math.max(-1,Math.min(1,u.reduce((n,x,i)=>n+x*v[i],0)/Math.hypot(...u)/Math.hypot(...v))))*180/Math.PI);};
  const up=Math.min(...[11,12].map(i=>j[i][1]-c.height(j[i][2],j[i][0]-c.centre(j[i][2]))));
  return {src:r(src),two,v:r(held.v*3.6),up:r(up),knee:[ang(j[0],j[9],j[11]),ang(j[1],j[10],j[12])],hip:[ang(j[2],j[0],j[9]),ang(j[3],j[1],j[10])],yaw:r(held.yaw*180/Math.PI),pitch:r((held.pitch||0)*180/Math.PI),on:held.surface,s:r(held.s),load:r(held.load??1)};};
/* The sound of the edit, made without playing it. Every moment is read from the same recording as the pictures. */
window.sound=async(from,to)=>{
  const {makeDesk,mix,events,keep,snowUnder}=await import('/ears/sound.js'),foley=await import('/ears/foley.js').catch(()=>null),{makePlayer}=await import('/replay.js');
  const rate=48000,e=window.edit,ctx=new OfflineAudioContext(2,Math.ceil((to-from)*rate),rate);if(foley)await foley.load(ctx,'/ears/foley.mp3');const song=PROCUT.on(e)?await SOUNDTRACK.ready(e.music):null,ride=ctx.createGain();ride.gain.value=song?e.music.ride:1;ride.connect(ctx.destination);if(song)SOUNDTRACK.lay(ctx,ctx.destination,song,{drop:PROCUT.drop(e),total:window.total,level:e.music.level},from,0);
  const desk=makeDesk(ctx,ride),play=makePlayer(take.me),q=spawn(c,0,0),step=1/60;let was=null,i=-1,at=-1;
  const near=friends.length?.16:0;q.board=!!J.board;desk.level(1.1,0,.03);
  for(let t=from;t<to;t+=step){const o=EDIT.at(e,t),k=e.clips[o.i],pace=EDIT.pace(k,o.src),cut=o.i!==i||Math.abs(o.src-at)>.4;i=o.i;at=o.src;play(q,o.src,c);
    const env={rate:Math.min(1,pace),down:q.s/c.finish,off:Math.abs(q.x)-c.half(q.s),soft:c.snow?.(q.s,q.x),indoor:false,inside:false,cut,snow:'packed',woods:.5,other:near?{near:near*Math.min(1,q.v/12),pan:Math.sin(t*.7)*.6}:null};
    desk.set(mix(q,env),t-from,step,env.rate);if(cut)was=null;for(const [n,g,more] of events(was,q))desk.hit(n,g,{...snowUnder(q,env),...more},t-from+.005);was=keep(q);}
  desk.level(0,to-from-.06,.02);const b=await ctx.startRendering(),L=b.getChannelData(0),R=b.getChannelData(1);let top=.97;for(const d of [L,R])for(const v of d)top=Math.max(top,Math.abs(v));if(top>.97)for(const d of [L,R])for(let n=0;n<d.length;n++)d[n]*=.97/top;
  const pcm=new Int16Array(L.length*2);for(let n=0;n<L.length;n++){pcm[2*n]=Math.max(-1,Math.min(1,L[n]))*32767;pcm[2*n+1]=Math.max(-1,Math.min(1,R[n]))*32767;}
  const u=new Uint8Array(pcm.buffer);let x='';for(let n=0;n<u.length;n+=32768)x+=String.fromCharCode(...u.subarray(n,n+32768));return btoa(x);
};
window.reset=()=>{last=null;};window.take=take;window.tricks=tricks;window.len=take.length;window.ready=true;
</script>`;
// clean:1 takes away what is only there to help you ride: the little flags, the dye on the lips and the size signs.
const tidied=s=>[['drawFlags(flags, all);',''],["const dye = M('#3f7fe0', { ","const dye = M('#3f7fe0', { visible: false, "],["const sign = place(f.s - 3,","const sign = place(-900,"],['for (const o of decor.signs) sign(...o);','']].reduce((s,[a,b])=>{if(!s.includes(a))throw Error('film.js: '+a+' is gone from mountain.js');return s.replace(a,b);},s);
// No names on a film that goes out: the prints with lettering give way to the painted ones.
const unnamed=s=>[['/ .7 * 4))(','/ .7 * 3))('],['FLAG(o.art % FLAGS)','FLAG(2 + o.art % 4)']].reduce((s,[a,b])=>{if(!s.includes(a))throw Error('film.js: '+a+' is gone from artwork.js');return s.replace(a,b);},s);
// The stage keeps its rider and camera to itself, so lend this page a way to measure them.
const lent=s=>{const a='    joints(at){\n';if(!s.includes(a))throw Error('film.js: joints() is gone from world.js');return s.replace(a,"    measured(){me.root.updateWorldMatrix(true,true);cam.updateMatrixWorld();const j=me.bones15();return {j,two:j.map(a=>{v3.set(...a).project(cam);return [+((v3.x+1)/2).toFixed(4),+((1-v3.y)/2).toFixed(4)];})};},\n"+a);};
const TYPES={'.js':'text/javascript','.webp':'image/webp','.css':'text/css','.mp3':'audio/mpeg'};
http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u==='/'){r.setHeader('content-type','text/html');return r.end(page);}try{let b=u.startsWith('/ears/')?fs.readFileSync(path.join(process.env.EARS||ROOT,path.normalize(u.slice(5)))):fs.readFileSync(path.join(ROOT,path.normalize(u)));if(job.marks&&u==='/world.js')b=lent(b+'');if(job.clean&&u==='/mountain.js')b=tidied(b+'');if(job.clean&&u==='/artwork.js')b=unnamed(b+'');if(job.clean&&u.endsWith('view.js'))b=(b+'').replace(/(['"`])SWFT SNOW\1/g,"'PARK'");r.setHeader('content-type',TYPES[path.extname(u)]||'application/octet-stream');r.end(b);}catch{r.statusCode=404;r.end();}}).listen(0,async function(){
  const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:job.w,height:job.h}});
  let up=false;p.on('pageerror',e=>{if(!e?.message||e.message==='0')return;console.log('page:',e.message,(e.stack||'').split('\n')[1]||'');if(!up)process.exit(1);});p.on('console',m=>m.type()==='error'&&console.log(m.text().slice(0,300)));
  await p.goto('http://localhost:'+this.address().port);await p.waitForFunction('window.ready',null,{timeout:45000});up=true;
  fs.mkdirSync(out,{recursive:true});const save=(n,d)=>fs.writeFileSync(path.join(out,n),Buffer.from(d.split(',')[1],'base64'));
  if(job.keep)return fs.writeFileSync(job.keep,await p.evaluate(()=>JSON.stringify(window.take,(k,v)=>ArrayBuffer.isView(v)?{kind:v.constructor.name,all:[...v]}:v))),console.log(JSON.stringify(await p.evaluate('window.said'))),process.exit();
  if(job.lesson){for(let i=0;i<job.frames;i++)save(String(i).padStart(4,'0')+'.jpg',await p.evaluate(d=>window.shoot(d),job.lo+(job.hi-job.lo)*i/(job.frames-1)));}
  else if(job.find){const T=job.times?job.times.map(t=>({off:t,best:t,land:t,name:'at'})):await p.evaluate('window.tricks.map(t=>({off:t.off,best:t.best,land:t.land,rail:t.rail,name:t.name}))');console.log('length',await p.evaluate('window.len'),JSON.stringify(await p.evaluate('window.said')),'fell',await p.evaluate('window.fell||0'));
    for(const [i,t] of T.entries()){console.log(i,t.name,t.rail?'rail':'',t.off.toFixed(1),t.best.toFixed(2),t.land.toFixed(1));for(const cam of job.cams||[job.cam]){await p.evaluate(()=>window.reset());save(`${String(i).padStart(2,'0')}-${cam.replace(':','-')}.jpg`,await p.evaluate(([t,c])=>window.shoot(t,c),[t.best,cam]));}}}
  else if(job.mix||job.clips||job.pro){const total=await p.evaluate('window.total'),[a,z]=job.only||[0,total];console.log('said',JSON.stringify(await p.evaluate('window.said')),'fell',await p.evaluate('window.fell||0'));if(job.pro)console.log('cuts',JSON.stringify(await p.evaluate('let n=0;window.edit.clips.map(c=>+(n+=EDIT.span(c)).toFixed(3))')));console.log('film',total.toFixed(1),JSON.stringify(await p.evaluate('window.edit.clips.map(c=>[+c.from.toFixed(1),+c.to.toFixed(1),c.angle?.id||c.cam,c.fx||"",(c.hits||[]).map(h=>h.kind).join()])')));
    const n=Math.round((Math.min(z,total)-a)*job.fps),t0=Date.now(),step=job.step||1,marks=[];for(let i=0;i<n;i+=step){save(String(i).padStart(4,'0')+'.jpg',await p.evaluate(([t,d])=>window.frame(t,d),[a+i/job.fps,1/job.fps]));if(job.marks)marks.push({i,...await p.evaluate(t=>window.marks(t),a+i/job.fps)});}if(job.marks)fs.writeFileSync(path.join(out,'marks.json'),JSON.stringify(marks));console.log('sec/frame',((Date.now()-t0)/1000/Math.ceil(n/step)).toFixed(2));
    if(job.sound){const pcm=Buffer.from(await p.evaluate(([a,z])=>window.sound(a,z),[a,Math.min(z,total)]),'base64'),h=Buffer.alloc(44);h.write('RIFF',0);h.writeUInt32LE(36+pcm.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(2,22);h.writeUInt32LE(48000,24);h.writeUInt32LE(192000,28);h.writeUInt16LE(4,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(pcm.length,40);fs.writeFileSync(path.join(out,'sound.wav'),Buffer.concat([h,pcm]));}}
  else{const n=Math.round(job.secs*job.fps);const t0=Date.now();for(let i=0;i<n;i++){save(String(i).padStart(4,'0')+'.jpg',await p.evaluate(t=>window.shoot(t),job.from+i/job.fps*job.rate));if(i===5)console.log('sec/frame',((Date.now()-t0)/6000).toFixed(2));}}
  await b.close();process.exit(0);
});
