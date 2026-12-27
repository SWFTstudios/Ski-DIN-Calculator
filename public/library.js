/* The motion library page: a wall of small looping clips, and one big view you can walk round.
   Every clip is performed by movelist.js with the game's own ride code and drawn with the game's own rider. A phone can't draw a hundred
   riders at once, so there is one 3D view. Clips you scroll to are drawn once, frame by frame, into a sheet of small pictures, and the sheet
   is what loops on the wall. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {EMPTY,KINDS,SORTS,find,fromQuery,kindOf,toQuery} from './libfind.js';
import {MOVES,GROUPS,moveById,rideMove,realOf} from './movelist.js';
import {makePlayer} from './replay.js';
import {spawn,animateRide,depthOf,COVER} from './freeride.js';
import {eyeTo,join,standing} from './meet.js';
import {throwFor,pieceAt} from './yard.js';
import {makeRider,restAs} from './rider.js';
import {fetchCloth} from './tailor.js';
import {drawRail,drawLegs} from './jibs.js';
import {drawWalls} from './rocks.js';
const $=id=>document.getElementById(id), V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), pi=Math.PI, deg=180/pi;
const INK='#131b1f', LEFT='#ceff29', RIGHT='#ff8a3d', MIDDLE='#f3f2ec', calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOKS={
  ski:{sport:'ski',poles:true,cm:178,kg:74,hat:'helmet',cut:'anorak',legs:'plain',jacket:'#e4ddcb',second:'#c43a2c',pants:'#5b6775',helmet:'#d9d6cc',mask:'#23282b',hands:'gloves',mitts:'#c43a2c',lens:'#ff7a1f',frame:'#1a1b1d',strap:'#1a1b1d',deck:'#ceff29',ink:'#17191c',boots:'#e4ddcb'},
  board:{sport:'board',cm:178,kg:76,hat:'beanie',cut:'hoodie',legs:'plain',leg:'wide',jacket:'#7f9bb8',pants:'#c9b48a',helmet:'#c43a2c',mask:'#23282b',hands:'gloves',mitts:'#c43a2c',lens:'#ff8a3a',frame:'#17181a',strap:'#d8d2c3',deck:'#ceff29',ink:'#17191c',boots:'#8a6f4d'}
};

// Six people with nothing over their faces, for everything that is about people and not about riding.
const BARE={mask:null,eyes:'none',face:'bare',poles:false}, FOLK=[
  {...LOOKS.ski,...BARE,head:'one',skin:'#7a4c30',hair:'#1b1310',hat:'pom',helmet:'#23282b',second:'#23282b',cut:'hoodie',jacket:'#d9a12b',pants:'#2f3a44',hands:'bare'},
  {...LOOKS.ski,...BARE,head:'two',skin:'#e2b08d',hair:'#5a3620',face:'beard',hat:'beanie',helmet:'#2e5d4b',cut:'flannel',jacket:'#a5372c',second:'#23282b',pants:'#4a4f55',hands:'bare'},
  {...LOOKS.ski,...BARE,head:'six',skin:'#dba982',hair:'#1d1512',hat:'ears',helmet:'#e4ddcb',cm:166,kg:58,cut:'hoodie',jacket:'#5fa39a',second:'#e4ddcb',pants:'#e4ddcb',hands:'bare'},
  {...LOOKS.board,...BARE,head:'three',skin:'#e0b48f',hair:'#17110f',hat:'cap',helmet:'#23282b',second:'#23282b',cut:'hoodie',jacket:'#6a5acd',pants:'#23282b',hands:'bare'},
  {...LOOKS.board,...BARE,head:'four',skin:'#57341f',hair:'#120c0a',hat:'beanie',helmet:'#ff7a1f',cm:170,kg:62,cut:'flannel',jacket:'#e4ddcb',second:'#7b3f61',pants:'#7b3f61',hands:'bare'},
  {...LOOKS.board,...BARE,head:'five',skin:'#f0cdb0',hair:'#a5672f',hat:'beanie',helmet:'#e9b23a',cm:168,kg:60,cut:'hoodie',jacket:'#c43a2c',pants:'#5b6775',hands:'bare'},
  // and one in the Afterbang outfit from Gear, for the tricks that belong to it
  {...LOOKS.ski,head:'three',face:'bare',eyes:'up',fit:'baggy',legs:'cargo',jacket:'#efece2',second:'#1b1c1f',pants:'#c4ab7e',helmet:'#1b1c1f',lens:'#f2c230',frame:'#17181a',strap:'#f2c230',mask:'#17181a',mitts:'#efece2',deck:'#f2c230',boots:'#efece2'}
];
const PEOPLE=new Set(['faces','hello','talk','shy','moods','dance','together']), close=m=>m.group==='faces';

/* ---------- the studio ---------- */
let gl;
try{gl=new THREE.WebGLRenderer({canvas:$('stage'),antialias:true,powerPreference:'high-performance'});}
catch(e){$('trouble').hidden=false;$('trouble').textContent='This browser can’t draw 3D right now. Close some tabs or try another browser.';throw e;}
gl.shadowMap.enabled=true;gl.shadowMap.type=THREE.PCFSoftShadowMap;gl.toneMapping=THREE.ACESFilmicToneMapping;gl.toneMappingExposure=1.15;gl.setPixelRatio(1);
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(32,1,.1,120);scene.background=new THREE.Color(INK);
const key=new THREE.DirectionalLight('#fff1df',3.1), rim=new THREE.DirectionalLight('#a9ccff',2.4), sky=new THREE.HemisphereLight('#b9cfe4','#6d7c86',1.25);
key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-3.2,right:3.2,top:3.2,bottom:-6,near:1,far:30});key.shadow.bias=-.0005;key.shadow.normalBias=.015;
scene.add(key,key.target,rim,rim.target,sky);
/* Snow that fades into the dark a few metres out, with a line every metre and a stronger one every five, so you can read speed and distance off it. */
const heart={value:V()}, fade={value:7}, bgc={value:new THREE.Color(INK)};
function snowStuff(cover){
  const m=new THREE.MeshStandardMaterial({color:'#b4c3d2',roughness:.95,transparent:!!cover,opacity:cover?.42:1,depthWrite:!cover,side:cover?THREE.DoubleSide:THREE.FrontSide});
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,{heart,fade,bgc});
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>','#include <begin_vertex>\nvAt=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAt;uniform vec3 heart,bgc;uniform float fade;\nfloat rule(float v,float wide){float w=fwidth(v);return 1.-smoothstep(wide,wide+w*1.4,abs(fract(v+.5)-.5));}')
      .replace('#include <color_fragment>',`#include <color_fragment>
diffuseColor.rgb*=1.-.2*max(rule(vAt.x,.008),rule(vAt.z,.008))-.22*rule(vAt.z/5.,.004);`)
      .replace('#include <opaque_fragment>',`float away=smoothstep(.35,1.,distance(vAt.xz,heart.xz)/fade);${cover?'diffuseColor.a*=1.-away;':''}\n#include <opaque_fragment>`)
      .replace('#include <colorspace_fragment>',`#include <colorspace_fragment>\n${cover?'':'gl_FragColor.rgb=mix(gl_FragColor.rgb,sRGBTransferOETF(vec4(bgc,1.)).rgb,away);'}`);};
  m.customProgramCacheKey=()=>'studio'+!!cover;return m;
}
const snowMat=snowStuff(false), coverMat=snowStuff(true);
// The piece of hill one move uses, and what stands on it.
function buildSet(show){
  const {course:c,tape}=show, set=new THREE.Group(), n=tape.cols.length, at=k=>{const i=tape.cols.indexOf(k);return i<0?[tape.fixed[k]||0]:Array.from(tape.time,(_,r)=>tape.data[r*n+i]);};
  const s=at('s'), x=at('x'), s0=Math.min(...s)-9, s1=Math.max(...s)+9, x0=Math.min(...x)-8, x1=Math.max(...x)+8, rows=[];
  for(let v=s0;v<=s1;v+=.3)rows.push(v);
  for(const f of c.features)if(f.lip&&f.s+f.lip>s0&&f.s+f.lip<s1)rows.push(f.s+f.lip-.004,f.s+f.lip+.02);
  rows.sort((a,b)=>a-b);const across=Math.ceil((x1-x0)/.4);
  const sheet=up=>{const p=[],q=[];rows.forEach((v,j)=>{for(let i=0;i<=across;i++){const X=x0+(x1-x0)*i/across;p.push(c.centre(v)+X,c.height(v,X)+(up?up(v,X):0)-(c.city?.sunk?.(v,X)||0),v);if(i&&j){const k=j*(across+1)+i;q.push(k-1,k,k-across-2,k,k-across-1,k-across-2);}}});
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(q);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]];g.setIndex(q);g.computeVertexNormals();}return g;};
  const snow=new THREE.Mesh(sheet(),snowMat);snow.receiveShadow=true;set.add(snow);
  // Stairs stand on the slope of the snow: each step is a block with its top where the boots go.
  if(c.city?.flights){const mat=new THREE.MeshLambertMaterial({color:'#a9b1ba'}), {tread:T,rise:R}=c.city;for(const f of c.city.flights)for(let i=0;i<f.n;i++){const b=new THREE.Mesh(new THREE.BoxGeometry(5,R*3,T),mat);b.position.set(0,f.y-(i+1)*R-R*1.5,f.s+(i+.5)*T);set.add(b);}}
  const deep=(v,X)=>COVER*depthOf(c.snow(v,X));if(s.some((v,i)=>deep(v,x[i]??x[0])>.02))set.add(new THREE.Mesh(sheet((v,X)=>deep(v,X)-.01),coverMat));
  if(c.walls)drawWalls(c,set,()=>[.34,.38,.44]); // dimmed, so the name on top of it can be read
  const legs=[];for(const f of c.rails)drawRail(f,(d,X,y)=>V(c.centre(f.s+d)+f.x+X,y,f.s+d),d=>c.railY(f,f.s+d),(d,X)=>c.height(f.s+d,f.x+X),(...a)=>legs.push(a),set);
  drawLegs(legs,set);set.traverse(o=>{if(o.isMesh&&o!==snow)o.castShadow=o.receiveShadow=true;});return set;
}

/* ---------- the riders ---------- */
const riders=new Map();
function riderOf(sport,skin,who){
  const folk=FOLK[who], k=sport+skin+(who??'');if(riders.has(k))return riders.get(k);
  const r=makeRider({...(folk||LOOKS[sport]),...(skin==='dressed'?{}:skin==='open'?{open:true}:{base:true,eyes:'none',...(folk?{}:{hat:'none',face:'none'})})});
  r.root.traverse(o=>{if(o.isMesh)o.castShadow=o.receiveShadow=true;});r.root.visible=false;scene.add(r.root);
  if(skin==='joints'){const gear=new Set([...r.kit,...r.poles]);r.root.traverse(o=>{if(!o.isMesh||gear.has(o))return;o.castShadow=false;for(const m of [].concat(o.material)){m.transparent=true;m.opacity=.4;m.depthWrite=false;m.emissive?.set('#55656e');}});r.bonesDrawn=drawBones();}
  riders.set(k,r);return r;
}
// The rig itself, drawn over the body: left side lime, right side orange, spine and head white.
function drawBones(){
  const g=new THREE.Group(), rod=new THREE.CylinderGeometry(.011,.011,1,8), ball=new THREE.SphereGeometry(.026,14,10), mats={}, paint=c=>mats[c]||=new THREE.MeshBasicMaterial({color:c,depthTest:false,depthWrite:false,toneMapped:false,transparent:true}), up=V(0,1,0), d=V();
  const add=(geo,c,n)=>{const m=new THREE.Mesh(geo,paint(c));m.renderOrder=n;m.frustumCulled=false;g.add(m);return m;}, rods=[], balls=[];let r=0, b=0;
  const line=(p,q,c)=>{const m=rods[r]||=add(rod,c,50);r++;m.material=paint(c);d.subVectors(q,p);m.scale.set(1,d.length(),1);m.position.copy(p).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.normalize());}, dot=(p,c,size=1)=>{const m=balls[b]||=add(ball,c,51);b++;m.material=paint(c);m.position.copy(p);m.scale.setScalar(size);};
  scene.add(g);
  return {group:g,update(rider){
    r=b=0;const j=rider.bones15().map(a=>V(...a)), bones=rider.body.children.filter(o=>o.isBone), at=i=>rider.body.localToWorld(bones[i].position.clone());
    const spine=[at(0),at(10),at(11),at(1),at(12),j[4]];
    spine.forEach((p,i)=>{if(i)line(spine[i-1],p,MIDDLE);dot(p,MIDDLE,i===5?1.5:.8);});
    for(const i of [0,1]){const c=i?RIGHT:LEFT;j[13+i].sub(j[11+i]).setLength(.2).add(j[11+i]);const arm=[spine[3],j[2+i],j[5+i],j[7+i]], leg=[spine[0],j[i],j[9+i],j[11+i],j[13+i]];
      for(const l of [arm,leg])l.forEach((p,n)=>{if(n)line(l[n-1],p,c);if(n)dot(p,c,n===4?.6:1);});}
  }};
}

/* ---------- one move, played at any moment ---------- */
const rides=new Map(), RIDES=14;
function rideOf(m){
  if(!rides.has(m.id)){const ride=rideMove(m);ride.move=m;ride.set=buildSet(ride);rides.set(m.id,ride);
    if(rides.size>RIDES)for(const [k,o] of rides){if(o.set.parent||k===m.id)continue;o.set.traverse(x=>x.geometry?.dispose());rides.delete(k);break;}}
  else{const r=rides.get(m.id);rides.delete(m.id);rides.set(m.id,r);}
  return rides.get(m.id);
}
/* `with_` is the ride of the other person, when two of them meet: their hands go to the same spot (meet.js). */
function makeShow(m,skin='dressed',with_=null){
  const ride=rideOf(m), {course:c}=ride, p=spawn(c,0,0), play=makePlayer(ride.tape), r=riderOf(m.sport,skin,m.who), mate=m.mate&&makeShow(m.mate,skin,ride), left=[], hip=V(), centre=V();let t=null, laidDown=null, still=null;
  p.board=m.sport==='board';
  const two=mate?mate.ride:with_, q2=two&&spawn(two.course,0,0), play2=two&&makePlayer(two.tape), tall2=two&&riderOf(two.move.sport,skin,two.move.who).H;
  const UP=V(0,1,0), n=V(), q=new THREE.Quaternion(), e=new THREE.Euler();
  const flat=(o,s,x)=>{const h=(a,b)=>c.height(s+a,x+b);o.quaternion.setFromUnitVectors(UP,n.set(h(0,-.4)-h(0,.4),.8,h(-.4,0)-h(.4,0)).normalize());};
  // What isn't on the rider: skis left in the snow while you walk, and gear that flew off in a fall.
  function gear(){
    r.equip(!p.foot);const lies=p.foot&&!p.haul&&p.kit&&!(p.lost&3)&&m.who===undefined;
    if(lies){if(!laidDown)scene.add(laidDown=r.leave());const {s,x}=p.kit;laidDown.position.set(c.centre(s)+x,c.height(s,x)-.02,s);flat(laidDown,s,x);restAs(laidDown,p.kit,q.copy(laidDown.quaternion),p.kit.heading+p.kit.turn+c.turned(s),1/60);}
    if(laidDown)laidDown.visible=!!lies;
    for(let i=0;i<8;i++){const o=p.lost>>i&1?throwFor(p,i):null;if(!o){if(left[i])left[i].visible=false;continue;}
      const g=left[i]||=r.piece(i), f=pieceAt(o,i,c.height);if(!g.parent)scene.add(g);g.visible=true;g.position.set(c.centre(f.s)+f.x,f.y,f.s);if(f.down)flat(g,f.s,f.x);else g.quaternion.identity();g.quaternion.multiply(q.setFromEuler(e.set(f.pitch,f.yaw+c.turned(f.s),f.roll)));}
  }
  function draw(at,dt){play(p,at,c);gear();if(two){play2(q2,at,two.course);const me=standing(p,r.H,c.centre(p.s)), you=standing(q2,tall2,two.course.centre(q2.s));p.meet=with_?join(you,me)[1]:join(me,you)[0];p.eyes=eyeTo(me,you);}animateRide(p,r,c);r.root.updateMatrixWorld(true);if(dt>0)r.cloth(dt,{snow:(x,z)=>c.height(z,x-c.centre(z))});}
  return {ride,p,r,mate,move:m,length:ride.length,get t(){return t;},hip,centre,
    on(){scene.add(ride.set);for(const o of riders.values()){o.root.visible=o===r;if(o.bonesDrawn)o.bonesDrawn.group.visible=o===r;}
      if(mate){mate.r.root.visible=true;if(mate.r.bonesDrawn)mate.r.bonesDrawn.group.visible=true;}},
    off(){mate?.off();ride.set.removeFromParent();laidDown?.removeFromParent();left.forEach(o=>o?.removeFromParent());r.root.visible=false;if(r.bonesDrawn)r.bonesDrawn.group.visible=false;},
    /* Arms, cloth and hands trail behind the body, so a jump to another moment first plays the second before it. */
    to(at){
      at=clamp(at,0,ride.length);mate?.to(at);const gone=t===null?-1:at-t;
      if(gone<0||gone>.25){r.moved=null;r.rest();let u=Math.max(0,at-.8);draw(u,0);still=null;for(;u<at-1e-6;){const d=Math.min(1/60,at-u);u+=d;draw(u,d);}}
      else if(gone>0){for(let u=t;u<at-1e-6;){const d=Math.min(1/40,at-u);u+=d;draw(u,d);}}
      const j=r.bones15();hip.set((j[0][0]+j[1][0])/2,(j[0][1]+j[1][1])/2,(j[0][2]+j[1][2])/2);
      // The camera keeps the middle of the body in the frame, gently, so a flip turns round it and not with it.
      centre.set(0,0,0);for(const k of [0,1,4,11,12])centre.add(n.set(...j[k]));centre.multiplyScalar(.2);if(close(m))centre.set(j[4][0],j[4][1]-.03,j[4][2]);if(mate)centre.lerp(mate.centre,.5);
      if(!still||gone<0||gone>.25)still=centre.clone();else{const k=1-Math.exp(-gone*16);still.x+=(centre.x-still.x)*k;still.y+=(centre.y-still.y)*k;still.z=centre.z;}
      centre.copy(still);r.bonesDrawn?.update(r);t=at;
    },
    joints(){return r.bones15();}
  };
}
let tight=null;
function frame(show,yaw,tilt,far,drop=0){
  const near=close(show.move);if(tight!==near){tight=near;const c=key.shadow.camera, w=near?.55:3.2;Object.assign(c,{left:-w,right:w,top:w,bottom:near?-w:-6});c.updateProjectionMatrix();key.shadow.normalBias=near?.004:.015;} // a face needs sharper shadows than a jump
  const c=show.centre;heart.value.copy(c);fade.value=Math.max(6.5,far*1.5);
  cam.position.set(c.x+Math.sin(yaw)*Math.cos(tilt)*far,c.y+Math.sin(tilt)*far,c.z+Math.cos(yaw)*Math.cos(tilt)*far);
  const ground=show.ride.course.height(cam.position.z,cam.position.x)+.25;cam.position.y=Math.max(cam.position.y,ground);cam.lookAt(c.x,c.y-drop,c.z);
  key.position.set(c.x+3.5,c.y+8,c.z+4.5);key.target.position.copy(c);rim.position.set(c.x-5,c.y+4,c.z-6);rim.target.position.copy(c);
}
const angleOf=m=>m.view??({rails:.95,takeoffs:1.05,knuckle:1.05,air:.75,grabs:.7,landings:1.05,turns:.55,foot:.85,about:.6,carry:.8,faces:.35})[m.group]??.5, farOf=m=>({rails:4.7,takeoffs:4.8,knuckle:5,air:5.2,grabs:4.4,landings:5,turns:4.8,foot:4.2,about:4,carry:5.2,faces:.92,together:4.8})[m.group]??4.7;

/* ---------- the wall ---------- */
const CELL=200, COLS=8, MOST=64, cards=new Map(), queue=new Set();
const label=m=>PEOPLE.has(m.group)?{faces:'Face',dance:'Dance',together:'Two people'}[m.group]||'Gesture':m.sport==='board'?'Snowboard':'Skis';
for(const [g,title] of GROUPS){
  const list=MOVES.filter(m=>m.group===g), sec=document.createElement('section');sec.id='g-'+g;
  const h=document.createElement('h2');h.textContent=title;const ul=document.createElement('ul');ul.className='grid';sec.append(h,ul);
  for(const m of list){const li=document.createElement('li'), b=document.createElement('button'), c=document.createElement('canvas'), s=document.createElement('small');c.width=c.height=CELL;c.setAttribute('aria-hidden','true');s.textContent=label(m);b.append(c,m.name,s);b.addEventListener('click',()=>open(m));li.append(b);ul.append(li);
    cards.set(m.id,{m,li,canvas:c,ctx:c.getContext('2d'),seen:false,blob:null,sheet:null,frames:0,time:1});}
  $('shelves').append(sec);
}
const byEl=new Map([...cards.values()].map(c=>[c.li,c]));
const eye=new IntersectionObserver(es=>{for(const e of es){const c=byEl.get(e.target);c.seen=e.isIntersecting;
  if(!c.seen){c.sheet?.close?.();c.sheet=null;queue.delete(c);}else if(c.blob)unpack(c);else queue.add(c);}},{rootMargin:'120px'});
byEl.forEach((_,li)=>eye.observe(li));
async function unpack(c){const s=await createImageBitmap(c.blob);if(c.seen&&!c.sheet)c.sheet=s;else s.close();}
const paper=document.createElement('canvas'), pen=paper.getContext('2d',{alpha:false});
let job=null;
// Draws the clips that are on screen, a few frames at a time, so scrolling stays smooth.
function work(){
  const until=performance.now()+14;
  do{
    if(!job){
      const c=queue.values().next().value;if(!c)return;queue.delete(c);
      try{
        const show=makeShow(c.m), long=Math.min(show.length,c.m.id.includes('fall')?9:PEOPLE.has(c.m.group)?8:4), n=Math.min(MOST,Math.max(12,Math.round(long*(long>5?10:12.5))));
        c.frames=n;c.time=long;paper.width=COLS*CELL;paper.height=Math.ceil(n/COLS)*CELL;gl.setSize(CELL,CELL,false);cam.aspect=1;cam.updateProjectionMatrix();show.on();job={c,show,i:0,n,from:show.length-long};
      }catch(e){console.error(c.m.id,e);continue;}
    }
    const {c,show,i,n,from}=job;show.to(from+c.time*i/n);frame(show,angleOf(c.m),close(c.m)?.03:.2,farOf(c.m));gl.render(scene,cam);
    pen.drawImage(gl.domElement,(i%COLS)*CELL,(i/COLS|0)*CELL);if(!i||i===n>>1)c.ctx.drawImage(gl.domElement,0,0);
    if(++job.i===n){show.off();job=null;paper.toBlob(b=>{c.blob=b;if(c.seen)unpack(c);},'image/jpeg',.82);return;} // the paper is needed for the next one, so wait a frame
  }while(performance.now()<until);
}
function wall(now){
  for(const c of cards.values())if(c.sheet&&!calm){const i=Math.floor(now/1000/c.time*c.frames)%c.frames;if(i!==c.shown){c.shown=i;c.ctx.drawImage(c.sheet,(i%COLS)*CELL,(i/COLS|0)*CELL,CELL,CELL,0,0,CELL,CELL);}}
}

/* ---------- finding a move ---------- */
const SEEN='steez-library-seen', wide=matchMedia('(min-width:900px)'), names=new Map(GROUPS), sheet=$('filters');
let seen=[];try{seen=JSON.parse(localStorage.getItem(SEEN))||[];}catch{}
const state=fromQuery(location.search,GROUPS);{const g=/^#g-(\w+)$/.exec(location.hash)?.[1];if(names.has(g))state.type=g;} // #g-faces goes to a section
const one=document.createElement('ul');one.className='grid';$('shelves').prepend(one);
const kinds=KINDS.filter(([k])=>!k||MOVES.some(m=>kindOf(m)===k)), rows={sort:['sorts',SORTS],sport:['kinds',kinds],type:['types',[['','All sections'],...GROUPS]]};
for(const [key,[box,list]] of Object.entries(rows))for(const [v,text] of list){const b=document.createElement('button'), t=document.createElement('span');t.textContent=text;b.append(t);if(key==='type')b.append(document.createElement('small'));b.dataset.v=v;b.addEventListener('click',()=>set({[key]:v}));$(box).append(b);}
let found=find(MOVES,GROUPS,state,seen);
function set(o){Object.assign(state,o);history.replaceState(null,'',location.pathname+toQuery(state));lay();const top=$('shelves').getBoundingClientRect().top;if(top<0)scrollTo({top:Math.max(0,scrollY+top-180)});}
function lay(){
  found=find(MOVES,GROUPS,state,seen);const {list,flat,counts,all}=found, shown=new Set(list), n=list.length;
  for(const c of cards.values())c.li.hidden=!shown.has(c.m);
  if(flat)one.append(...list.map(m=>cards.get(m.id).li));else for(const m of MOVES)$('g-'+m.group).lastChild.append(cards.get(m.id).li);
  one.hidden=!flat;for(const [g] of GROUPS)$('g-'+g).hidden=flat||!list.some(m=>m.group===g);
  for(const [key,[box]] of Object.entries(rows))for(const b of $(box).children){const v=b.dataset.v;b.setAttribute('aria-pressed',state[key]===v);if(key==='type'){const k=v?counts[v]:all;b.lastChild.textContent=k;b.disabled=!k&&state.type!==v;}}
  $('sorts').firstChild.firstChild.textContent=state.q.trim()?'Best match':'Sections';
  $('count').textContent=n===1?'1 move':n+' moves';$('showThem').textContent=n===1?'Show 1 move':`Show ${n} moves`;
  const on=[['q',state.q.trim()&&`“${state.q.trim()}”`],['sport',state.sport&&kinds.find(k=>k[0]===state.sport)[1]],['type',names.get(state.type)],['sort',state.sort&&SORTS.find(k=>k[0]===state.sort)[1]]].filter(o=>o[1]);
  $('picked').replaceChildren(...on.map(([key,text])=>{const b=document.createElement('button');b.innerHTML='<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';b.firstChild.textContent=text;b.setAttribute('aria-label','Remove '+text);b.addEventListener('click',()=>{if(key==='q')$('q').value='';set({[key]:''});(wide.matches||key==='q'?$('q'):$('openFilters')).focus({preventScroll:true});});return b;}));
  const many=on.filter(o=>o[0]!=='q').length;$('howMany').hidden=!many;$('howMany').textContent=many;$('clearAll').disabled=!on.length;
  $('none').hidden=!!n;if(!n){const b=document.createElement('button');b.textContent='Show every move';b.addEventListener('click',clear);$('none').replaceChildren(state.q.trim()?`No move fits “${state.q.trim()}”${state.type||state.sport?' with these filters':''}. `:'No move fits these filters. ',b);}
}
function clear(){$('q').value='';set({...EMPTY});}
$('q').value=state.q;$('q').addEventListener('input',()=>set({q:$('q').value}));$('q').addEventListener('keydown',e=>{if(e.key==='Enter')$('q').blur();else if(e.key==='Escape'&&$('q').value){e.preventDefault();$('q').value='';set({q:''});}});
addEventListener('keydown',e=>{if(e.key==='/'&&!$('viewer').open&&!e.target.matches('input')){e.preventDefault();$('q').focus();}});
// On a wide screen the filters stand beside the moves. On a phone they come up as a sheet.
function place(){const from=document.activeElement, y=scrollY;if(sheet.open)sheet.close();if(!wide.matches)return;sheet.show();if(from!==document.body)from.focus({preventScroll:true});else document.activeElement.blur();scrollTo(0,y);} // opening it takes the focus and scrolls to it, which nobody asked for
wide.addEventListener('change',place);place();
$('openFilters').addEventListener('click',()=>sheet.showModal());for(const id of ['shutFilters','showThem'])$(id).addEventListener('click',()=>sheet.close());$('clearAll').addEventListener('click',clear);
sheet.addEventListener('click',e=>{if(e.target===sheet&&!wide.matches)sheet.close();});sheet.addEventListener('cancel',e=>{if(wide.matches)e.preventDefault();});
const saw=m=>{seen=[m.id,...seen.filter(id=>id!==m.id)].slice(0,60);try{localStorage.setItem(SEEN,JSON.stringify(seen));}catch{}};
lay();

/* ---------- the big view ---------- */
const view={show:null,playing:true,speed:1,skin:'dressed',spin:!calm,yaw:.8,tilt:.2,zoom:1,t:0};
const PLAY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" fill="currentColor"/></svg>', PAUSE='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
const playing=on=>{view.playing=on;$('play').innerHTML=on?PAUSE:PLAY;$('play').setAttribute('aria-label',on?'Pause':'Play');};
const spinning=on=>{view.spin=on;$('spin').setAttribute('aria-pressed',on);};
const listed=()=>found.list.length?found.list:MOVES;
function dropJob(){if(job){job.show.off();queue.add(job.c);job=null;}}
function wear(t){view.show?.off();view.show=makeShow(view.move,view.skin);view.show.on();view.t=t;$('readout').textContent='';}
function open(m,push=true){
  dropJob();saw(m);const fresh=!$('viewer').open;view.move=m;$('moveName').textContent=m.name;$('moveNote').textContent=m.note;{const real=realOf(m.id),a=$('moveReal');a.hidden=!real;if(real){a.href=real.url;$('moveBy').textContent=real.by;}}view.yaw=angleOf(m);view.zoom=1;if(fresh)view.tilt=.2;
  if(fresh)$('viewer').showModal();if(push)history.replaceState(null,'',location.pathname+location.search+'#'+m.id);document.title=m.name+' · STEEZ!';size();wear(0);playing(true);if(fresh)$('stage').focus({preventScroll:true});
}
function shut(){view.show?.off();view.show=null;history.replaceState(null,'',location.pathname+location.search);document.title='Motion library · STEEZ!';gl.setPixelRatio(1);cards.get(view.move?.id)?.li.querySelector('button').focus({preventScroll:true});}
$('viewer').addEventListener('close',shut);$('close').addEventListener('click',()=>$('viewer').close());
function size(){if(!$('viewer').open)return;const w=innerWidth,h=$('viewer').clientHeight||innerHeight;gl.setPixelRatio(Math.min(devicePixelRatio||1,2));gl.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();}
addEventListener('resize',size);
const go=by=>{const l=listed(), i=l.indexOf(view.move);open(l[(i+by+l.length)%l.length]);}, step=by=>{playing(false);view.t=clamp(view.t+by/60,0,view.show.length);};
$('play').addEventListener('click',()=>playing(!view.playing));$('back').addEventListener('click',()=>step(-1));$('next').addEventListener('click',()=>step(1));$('before').addEventListener('click',()=>go(-1));$('after').addEventListener('click',()=>go(1));$('spin').addEventListener('click',()=>spinning(!view.spin));
$('time').addEventListener('input',()=>{playing(false);view.t=$('time').value*view.show.length;});
const choose=(box,name,f)=>$(box).addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;$(box).querySelectorAll('button').forEach(o=>o.setAttribute('aria-pressed',o===b));f(b.dataset[name]);});
choose('speeds','speed',v=>{view.speed=+v;});choose('skins','skin',v=>{view.skin=v;wear(view.t);});
const held=new Map();let gap=0;
$('stage').addEventListener('pointerdown',e=>{$('stage').setPointerCapture(e.pointerId);held.set(e.pointerId,[e.clientX,e.clientY]);spinning(false);});
$('stage').addEventListener('pointermove',e=>{const was=held.get(e.pointerId);if(!was)return;held.set(e.pointerId,[e.clientX,e.clientY]);
  if(held.size===1){view.yaw-=(e.clientX-was[0])*.009;view.tilt=clamp(view.tilt+(e.clientY-was[1])*.007,-.5,1.5);}
  else{const [a,b]=[...held.values()], now=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap)view.zoom=clamp(view.zoom*gap/now,.3,2.4);gap=now;}});
for(const k of ['pointerup','pointercancel'])$('stage').addEventListener(k,e=>{held.delete(e.pointerId);gap=0;});
$('stage').addEventListener('wheel',e=>{e.preventDefault();view.zoom=clamp(view.zoom*Math.exp(e.deltaY*.0012),.3,2.4);},{passive:false});
$('viewer').addEventListener('keydown',e=>{const typing=e.target.matches('input');if(e.key===' '&&!e.target.matches('button')){e.preventDefault();playing(!view.playing);}else if(e.key==='ArrowLeft'&&!typing){e.preventDefault();step(-1);}else if(e.key==='ArrowRight'&&!typing){e.preventDefault();step(1);}});
addEventListener('keydown',e=>{if(e.key==='Tab')document.documentElement.classList.add('keys');});playing(true);spinning(view.spin);
// The angles a coach would ask for, measured on the joints you see.
const bend=(a,b,c)=>180-V(...a).sub(V(...b)).angleTo(V(...c).sub(V(...b)))*deg;
let told=0;
function tell(now){
  if(view.skin!=='joints'||now-told<100)return;told=now;const j=view.show.joints(), p=view.show.p, c=view.show.ride.course, L=`<i style="background:${LEFT}"></i>`, R=`<i style="background:${RIGHT}"></i>`, two=(a,b)=>`${L}${Math.round(a)}° ${R}${Math.round(b)}°`;
  const line=(a,b)=>V(...j[a]).sub(V(...j[b])).setY(0), h=line(0,1), s=line(2,3), twist=Math.atan2(h.clone().cross(s).y,h.dot(s))*deg, up=Math.min(...[11,12].map(i=>j[i][1]-c.height(j[i][2],j[i][0]-c.centre(j[i][2]))));
  $('readout').innerHTML=[['Knee bend',two(bend(j[0],j[9],j[11]),bend(j[1],j[10],j[12]))],['Elbow bend',two(bend(j[2],j[5],j[7]),bend(j[3],j[6],j[8]))],['Upper body twist',`${Math.abs(Math.round(twist))}° ${Math.abs(twist)<2?'':twist>0?'left':'right'}`],['Off the snow',Math.max(0,up-.1).toFixed(1)+' m'],['Speed',Math.round(p.v*3.6)+' km/h']].map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('');
}
let last=0;
function tick(now){
  const dt=Math.min(.05,(now-last)/1000);last=now;requestAnimationFrame(tick);
  if(!view.show){work();wall(now);return;}
  const s=view.show;if(view.playing){view.t+=dt*view.speed;if(view.t>=s.length)view.t=0;}
  if(view.spin)view.yaw+=dt*.45;
  s.to(view.t);const tall=cam.aspect<.8;frame(s,view.yaw,view.tilt,farOf(s.move)*(tall?1.6:1.05)*view.zoom,tall?.18:.08);gl.render(scene,cam);
  if(document.activeElement!==$('time')||view.playing)$('time').value=view.t/s.length;tell(now);
}
await fetchCloth().catch(e=>console.warn(e));
const asked=()=>moveById(decodeURIComponent(location.hash.slice(1)));
addEventListener('hashchange',()=>{const m=asked();if(m)open(m,false);});
if(asked())open(asked(),false);else $(location.hash.slice(1))?.scrollIntoView(); // #g-faces goes to a shelf
requestAnimationFrame(tick);
// For tests and for taking pictures: one move at one moment, from any side.
window.library={open:id=>open(moveById(id)),at(t,yaw,tilt,zoom){playing(false);spinning(false);view.t=t;if(yaw!==undefined)view.yaw=yaw;if(tilt!==undefined)view.tilt=tilt;if(zoom)view.zoom=zoom;},view,cards,get busy(){return queue.size+!!job;}};
