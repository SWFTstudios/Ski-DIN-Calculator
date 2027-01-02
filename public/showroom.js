/* The studio that every looping clip is drawn in: light, snow with a metre grid, the set under one move, the rider, and the bones over them.
   The motion library (library.js) and the trick pages (teach.js) share it. It never makes a canvas: whoever draws brings their own renderer. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {rideMove} from './movelist.js';
import {makePlayer} from './replay.js';
import {spawn,animateRide,depthOf,COVER} from './freeride.js';
import {twistOf} from './takeoff.js';
import {eyeTo,join,standing} from './meet.js';
import {throwFor,pieceAt} from './yard.js';
import {makeRider,restAs} from './rider.js';
import {sighted,bent} from './sight.js';
import {drawRail,drawLegs} from './jibs.js';
import {drawWalls} from './rocks.js';
import {firstPerson,eyes} from './views.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), pi=Math.PI, deg=180/pi;
export const INK='#131b1f', LEFT='#ceff29', RIGHT='#ff8a3d', MIDDLE='#f3f2ec';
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
export const PEOPLE=new Set(['faces','hello','talk','shy','moods','dance','together']), close=m=>m.group==='faces';

/* ---------- the studio ---------- */
export const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(32,1,.1,120);scene.background=new THREE.Color(INK);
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
function riderOf(sport,skin,who,bare){
  const folk=FOLK[who], k=sport+skin+(who??'')+(bare?'-':'');if(riders.has(k))return riders.get(k);
  const r=makeRider({...(folk||LOOKS[sport]),...(bare?{poles:false}:{}),...(skin==='dressed'?{}:skin==='open'?{open:true}:{base:true,eyes:'none',...(folk?{}:{hat:'none',face:'none'})})});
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
export function rideOf(m){
  if(!rides.has(m.id)){const ride=rideMove(m);ride.move=m;ride.set=buildSet(ride);rides.set(m.id,ride);
    if(rides.size>RIDES)for(const [k,o] of rides){if(o.set.parent||k===m.id)continue;for(const g of [o.set,o.hillside])g?.traverse(x=>x.geometry?.dispose());rides.delete(k);break;}}
  else{const r=rides.get(m.id);rides.delete(m.id);rides.set(m.id,r);}
  return rides.get(m.id);
}
/* `with_` is the ride of the other person, when two of them meet: their hands go to the same spot (meet.js). */
export function makeShow(m,skin='dressed',with_=null){
  const ride=rideOf(m), {course:c}=ride, p=spawn(c,0,0), play=makePlayer(ride.tape), r=riderOf(m.sport,skin,m.who,m.poles===false), mate=m.mate&&makeShow(m.mate,skin,ride), left=[], hip=V(), centre=V();let t=null, laidDown=null, still=null;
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
  return {ride,p,r,mate,move:m,look:FOLK[m.who]||LOOKS[m.sport],length:ride.length,get t(){return t;},hip,centre,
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
// `at` turns the camera round another spot than the middle of the rider, for a close look at the feet or the hands.
export function frame(show,yaw,tilt,far,drop=0,at=null){
  const near=close(show.move);if(tight!==near){tight=near;const c=key.shadow.camera, w=near?.55:3.2;Object.assign(c,{left:-w,right:w,top:w,bottom:near?-w:-6});c.updateProjectionMatrix();key.shadow.normalBias=near?.004:.015;} // a face needs sharper shadows than a jump
  const c=at||show.centre;heart.value.copy(show.centre);fade.value=Math.max(6.5,far*1.5);
  cam.position.set(c.x+Math.sin(yaw)*Math.cos(tilt)*far,c.y+Math.sin(tilt)*far,c.z+Math.cos(yaw)*Math.cos(tilt)*far);
  const ground=show.ride.course.height(cam.position.z,cam.position.x)+.25;cam.position.y=Math.max(cam.position.y,ground);cam.lookAt(c.x,c.y-drop,c.z);
  light(show.centre);
}
function light(c){key.position.set(c.x+3.5,c.y+8,c.z+4.5);key.target.position.copy(c);rim.position.set(c.x-5,c.y+4,c.z-6);rim.target.position.copy(c);}
export const angleOf=m=>m.view??({rails:.95,takeoffs:1.05,knuckle:1.05,air:.75,grabs:.7,landings:1.05,turns:.55,foot:.85,about:.6,carry:.8,faces:.35})[m.group]??.5, farOf=m=>({rails:4.7,takeoffs:4.8,knuckle:5,air:5.2,grabs:4.4,landings:5,turns:4.8,foot:4.2,about:4,carry:5.2,faces:.92,together:4.8})[m.group]??4.7;

/* ---------- what a coach points at, drawn over the rider ----------
   The line of the shoulders and of the hips, where the eyes go, where the feet press and which edge is working. */
export const SIGHT='#59d3ff', PRESS='#ff5fa8', TWIST='#f3f2ec', WIND='#ffc23d';
/* How the shoulders sit against the hips right now, in degrees, + to the rider's left: `now`, and `from`, where this part of the move started.
   Winding up, that is square. Throwing, it is as far back as they were wound, so the line between the two is the whole sweep. */
export function twistNow({r,p}){
  const now=r.touch.body?.shoulders||0, own=twistOf(p)*deg, rest=now-own, thrown=p.surface==='air'||p.unwound>-.9&&!!p.windup, full=twistOf({set:p.set,unwound:-1})*deg;
  return {now,from:thrown?rest+full:rest,thrown,strong:clamp((Math.abs(full)-4)/14)};
}
/* How far each ski (or the board, twice) is tipped against the snow in the picture, in degrees, + toward the rider's right. */
export function tilts(show){
  const {r,p,ride:{course:c}}=show, h=(a,b)=>c.height(p.s+a,p.x+b), n=V(h(0,-.4)-h(0,.4),.8,h(-.4,0)-h(.4,0)).normalize();
  return [0,1].map(i=>{const f=footOf(r,i);return Math.asin(clamp(-f.right.dot(n),-1,1))*deg;});
}
// One foot in the world: its middle under the sole, and which way toes, right and up are.
export function footOf(r,i){
  const j=r.bones15(), up=V(0,1,0).transformDirection(r.boots[i].matrixWorld), ahead=V(...j[13+i]).sub(V(...j[11+i]));ahead.addScaledVector(up,-ahead.dot(up)).normalize();
  return {up,ahead,right:V().crossVectors(ahead,up).normalize(),at:V(...j[11+i]).addScaledVector(up,-.1).addScaledVector(ahead,.045)};
}
export function makeMarks(){
  const g=new THREE.Group(), up=V(0,1,0), d=V(), rod=new THREE.CylinderGeometry(1,1,1,8), disc=new THREE.CircleGeometry(1,24), hoop=new THREE.RingGeometry(.78,1,40), dot=new THREE.CircleGeometry(.24,20);
  const paint=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,opacity,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,side:THREE.DoubleSide});
  const add=(geo,mat,n=60)=>{const m=new THREE.Mesh(geo,mat);m.renderOrder=n;m.frustumCulled=false;g.add(m);return m;}, white=paint(TWIST), sight=paint(SIGHT), press=paint(PRESS);
  const line=(m,a,b,w)=>{d.subVectors(b,a);const l=d.length();m.visible=l>.01;m.scale.set(w,l,w);m.position.copy(a).addScaledVector(d,.5);m.quaternion.setFromUnitVectors(up,d.normalize());};
  const chest=[add(rod,white),add(rod,paint(LEFT)),add(rod,paint(RIGHT))], hips=[add(rod,white),add(rod,paint(LEFT)),add(rod,paint(RIGHT))], dash=Array.from({length:9},()=>add(rod,sight)), ring=add(hoop,sight), heart_=add(dot,sight), edges=[add(rod,press),add(rod,press)];
  const pads=[0,1].map(()=>['heel','ball'].map(()=>add(disc,paint(PRESS,.8),58)));
  // Round the chest, at the height of the shoulders: the way they have turned since the wind-up or the throw began, with a point at the end that moves.
  const gold=paint(WIND), sweep=[0,1].map(()=>({bits:Array.from({length:12},()=>add(rod,gold,59)),tip:add(new THREE.ConeGeometry(1,2.4,12),gold,59)})), axis=V(), out=V(), A=V(), B=V(), C=V();
  function swept(j,show){
    const {now,from,strong}=twistNow(show), turn=(now-from)/deg, on=strong>.05&&Math.abs(turn)>.12;gold.opacity=strong;
    C.addVectors(j[2],j[3]).multiplyScalar(.5);axis.subVectors(C,V().addVectors(j[0],j[1]).multiplyScalar(.5)).normalize();
    sweep.forEach(({bits,tip},k)=>{for(const m of [...bits,tip])m.visible=on;if(!on)return;out.subVectors(j[2+k],C).addScaledVector(axis,-out.dot(axis)).setLength(.43);
      const at=(a,o)=>o.copy(out).applyAxisAngle(axis,a-turn).add(C), end=turn-Math.sign(turn)*Math.min(.16,Math.abs(turn)*.5);
      bits.forEach((m,i)=>line(m,at(end*i/12,A),at(end*(i+1)/12,B),.011+.011*i/12));
      at(turn,B);at(end,A);d.subVectors(B,A).normalize();tip.position.copy(A).lerp(B,.5);tip.quaternion.setFromUnitVectors(up,d);tip.scale.setScalar(.048);});
  }
  // A bar through two joints that sticks out past both, so a twist between shoulders and hips shows from any side.
  const bar=(set,a,b,out)=>{const v=V().subVectors(b,a), A=a.clone().addScaledVector(v,-out), B=b.clone().addScaledVector(v,out);line(set[0],a,b,.011);line(set[1],A,a,.015);line(set[2],b,B,.015);};
  scene.add(g);g.visible=false;
  // `room`: the free part of the picture, [left,right,bottom,top] from -1 to 1. The ring comes nearer along the same line until it is inside. `false` leaves the ring and its line out.
  const spot=V(), inside=(p,eye,[l,r,b,t])=>{spot.copy(p).project(eye);return spot.x>l&&spot.x<r&&spot.y>b&&spot.y<t;};
  /* `look`: where the eyes go, a place in the world. `feet`: soles() from trickcoach.js. */
  return {group:g,update(show,look,feet,eye,room){
    const j=show.joints().map(a=>V(...a)), {r}=show, board=r.board;swept(j,show);bar(chest,j[2],j[3],.55);bar(hips,j[0],j[1],.6);
    const head=j[4].clone(), to=V().subVectors(look,head), far=to.length();to.normalize();let away=far>2.4?1.75:far;const place=()=>head.clone().addScaledVector(to,away);if(room)while(away>.45&&!inside(place(),eye,room))away-=.05;const long=Math.min(far-.12,away-.25);
    dash.forEach((m,i)=>{const a=.24+i*.15;m.visible=room!==false&&a+.08<long;if(m.visible)line(m,head.clone().addScaledVector(to,a),head.clone().addScaledVector(to,a+.08),.009);});
    const near=place(), size=.028*near.distanceTo(eye.position);
    for(const m of [ring,heart_]){m.visible=room!==false;m.position.copy(near);m.quaternion.copy(eye.quaternion);m.scale.setScalar(size);}
    const f=[footOf(r,0),footOf(r,1)];
    f.forEach((o,i)=>{const z=feet[i].zones, basis=new THREE.Matrix4().makeBasis(o.right,o.ahead,o.up), side=i?-1:1;
      [[z.heelIn+z.heelOut,-.1,z.heelIn],[z.ballIn+z.ballOut+z.toeIn+z.toeOut,.085,z.ballIn+z.toeIn]].forEach(([v,along,inner],k)=>{const m=pads[i][k];m.visible=v>.06;m.position.copy(o.at).addScaledVector(o.ahead,along).addScaledVector(o.right,side*.03*(v?inner/v*2-1:0));m.quaternion.setFromRotationMatrix(basis);const s=.02+.042*Math.sqrt(Math.min(2,v));m.scale.set(s,s*1.15,1);});});
    // The edge that is working, along the whole ski or board.
    if(board){const e=feet[0].edge, on=Math.abs(e)>.2, along=V().subVectors(f[0].at,f[1].at), mid=V().addVectors(f[0].at,f[1].at).multiplyScalar(.5);along.normalize();edges[1].visible=false;edges[0].visible=on;
      if(on){mid.addScaledVector(f[0].ahead,Math.sign(e)*.135).addScaledVector(f[0].up,-.02);line(edges[0],mid.clone().addScaledVector(along,-.62),mid.clone().addScaledVector(along,.62),.013);}
    }else f.forEach((o,i)=>{const e=feet[i].edge*(i?-1:1), m=edges[i], on=Math.abs(e)>.3&&feet[i].share>.12;m.visible=on;if(on){const c=o.at.clone().addScaledVector(o.right,Math.sign(e)*.05);line(m,c.clone().addScaledVector(o.ahead,-.72),c.clone().addScaledVector(o.ahead,.82),.011);}});
  }};
}
/* Where the eyes go, in the world. `o` is lookAt() from trickcoach.js: a spot on the snow, or over a shoulder until the landing comes round. */
export function spotOf(show,o){
  const c=show.ride.course, j=show.joints();
  if(o.over){const a=V(...j[2]), b=V(...j[3]), lead=o.over>0?a.clone().sub(b):b.clone().sub(a), front=V().crossVectors(V().subVectors(b,a),V(0,-1,0)).normalize();lead.normalize();return V(...j[4]).addScaledVector(lead,4.4).addScaledVector(front,2.2).add(V(0,-.5,0));}
  return V(c.centre(o.s)+o.x,Math.max(o.y??-1e9,c.height(o.s,o.x))+.05,o.s);
}

/* ---------- through the goggles ----------
   The same ride from the rider's own eyes (firstPerson in views.js, the view the game itself uses), on a hill in daylight. */
const DAY='#a9c6e6', outside=new THREE.Group();
function hillside(show){ // the rest of the hill: coarse, and only made for moves you look at through the goggles
  const {course:c,tape}=show.ride, n=tape.cols.length, col=tape.cols.indexOf('s'), s=Array.from(tape.time,(_,r)=>col<0?tape.fixed.s:tape.data[r*n+col]), s0=Math.min(...s)-9, s1=Math.max(...s)+9, rows=[], across=[];
  for(let v=s0-20;v<s1;v+=1)rows.push(v);for(let v=s1;v<s1+230;v*=1.02)rows.push(v);for(const f of c.features)if(f.lip)rows.push(f.s+f.lip-.01,f.s+f.lip+.05);rows.sort((a,b)=>a-b);
  for(let x=-60;x<=60;x+=Math.abs(x)<12?1:4)across.push(x);
  const p=[], q=[], w=across.length;rows.forEach((v,j)=>across.forEach((x,i)=>{p.push(c.centre(v)+x,c.height(v,x)-.03,v);if(i&&j){const k=j*w+i;q.push(k-1,k-w-1,k,k,k-w-1,k-w);}}));
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(q);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<q.length;i+=3)[q[i],q[i+1]]=[q[i+1],q[i]];g.setIndex(q);g.computeVertexNormals();}
  const all=new THREE.Group(), snow=new THREE.Mesh(g,snowMat);snow.receiveShadow=true;all.add(snow);
  const cone=new THREE.ConeGeometry(1,1,7).translate(0,.5,0), firs=new THREE.InstancedMesh(cone,new THREE.MeshLambertMaterial({color:'#3e5a4c'}),180), m=new THREE.Matrix4(), dice=i=>{const v=Math.sin(i*127.1)*43758.5453;return v-Math.floor(v);};
  for(let i=0;i<60;i++){const v=s0+(s1+200-s0)*dice(i+1), x=(i%2?1:-1)*(15+30*dice(i+90)), tall=5+5*dice(i+300);for(let k=0;k<3;k++)firs.setMatrixAt(i*3+k,m.makeScale(tall*(.2-.05*k),tall*(.5-.05*k),tall*(.2-.05*k)).setPosition(c.centre(v)+x,c.height(v,x)+tall*.24*k,v));}
  firs.frustumCulled=false;all.add(firs);return all;
}
export const canSee=m=>!PEOPLE.has(m.group);
/* Points the camera out of the goggles. `mem` keeps the small movements of the head; make a new one with newEyes() after a jump in time. */
export const newEyes=()=>({...eyes(),look:{a:0,e:0}});
// Gives back how much of your own body to take in at the edges (sight.js). It draws the scene twice, so a device that can't keep up goes without.
let edge=0, pace=0, frames=0, count=0, heavy=false;
export function throughGoggles(show,mem,dt,still=false){
  const ride=show.ride, hill=ride.hillside||=hillside(show);if(hill.parent!==outside){outside.clear();outside.add(hill);}
  if(!outside.parent)scene.add(outside);outside.visible=true;scene.background.set(DAY);bgc.value.set(DAY);fade.value=150;heart.value.copy(show.centre);sky.intensity=1.9;
  cam.near=.03;cam.far=400;cam.fov=(cam.aspect<.8?92:cam.aspect<1.25?84:76);cam.updateProjectionMatrix();
  firstPerson(cam,show.r,show.p,ride.course,mem.look,mem,dt,still);light(show.centre);
  const now=performance.now();if(pace&&now-pace<400){frames=frames*.95+(now-pace)*.05;if(++count>90&&frames>32)heavy=true;}pace=now;
  return edge=heavy?0:sighted(show.p,mem,dt,still);
}
// Back outside, in the dark studio.
export function fromOutside(show){cam.clearViewOffset();if(!outside.visible&&cam.fov===32)return;outside.visible=false;show?.r.inside(false);scene.background.set(INK);bgc.value.set(INK);sky.intensity=1.25;cam.near=.1;cam.far=120;cam.fov=32;cam.updateProjectionMatrix();}

/* The ring over the spot to look at, in a picture through the goggles. When the spot is outside the picture, an arrow at the edge says which
   way to turn your eyes. `room` is the share of the height that buttons cover at the bottom. */
const aimed=V();
export function placeEye(el,cam,at,words,w,h,room=.12,top=.72){
  aimed.copy(at).applyMatrix4(cam.matrixWorldInverse);const behind=aimed.z>-.05, side=aimed.x, rise=aimed.y;aimed.applyMatrix4(cam.projectionMatrix);
  let [x,y]=behind?[aimed.x,aimed.y]:bent(aimed.x,aimed.y,edge,cam);const low=-1+2*room+.12, out=behind||Math.abs(x)>.86||y>top||y<low;
  if(out){if(behind){x=side<0?-.86:.86;y=clamp(rise*.2,low,top);}else{x=clamp(x,-.86,.86);y=clamp(y,low,top);}}
  el.hidden=false;el.classList.toggle('away',out);el.style.setProperty('--turn',(behind?side<0?180:0:Math.atan2(-(aimed.y-y),(aimed.x-x)*w/h)*deg).toFixed(0)+'deg');
  el.style.transform=`translate(${((x+1)/2*w).toFixed(1)}px,${((1-y)/2*h).toFixed(1)}px)`;const b=el.lastElementChild, text=(out?'Look here: ':'')+(out?words[0].toLowerCase()+words.slice(1):words);if(b.textContent!==text)b.textContent=text;
  b.dataset.side=x>.35?'left':x<-.35?'right':'';return x;
}
