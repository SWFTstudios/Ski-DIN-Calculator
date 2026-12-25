import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import A from '../public/actioncam.js';
import {aim,memory,plan} from '../public/actionview.js';
import {makeRider} from '../public/rider.js';
import {makeCourse,RUNS} from '../public/course.js';
import './fixtures/load-runs.mjs';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeLook,eyes} from '../public/views.js';

const HD=16/9, near=(a,b,by,msg)=>assert.ok(Math.abs(a-b)<=by,`${msg||''} ${a} should be about ${b}`), of=(o,screen=HD)=>A.optics(A.clean({stable:'off',...o}),screen);
test('Lens angles match what the makers publish',()=>{
  // Corner to corner on the full sensor, before any crop.
  near(A.field(of({camera:'hero13',lens:'wide',frame:'8:7'})).corner,156,.5);
  near(A.field(of({camera:'mission1',lens:'wide',frame:'4:3'})).corner,159,.5);
  near(A.field(of({camera:'action6',lens:'wide',frame:'4:3'})).corner,155,.5);
  // SuperView is a third taller than Wide and no wider. HyperView is just over half as tall again.
  const [w,s,h]=['wide','super','hyper'].map(lens=>A.field(of({lens})));
  near(s.up/w.up,4/3,.01);near(s.across,w.across,.5);near(h.up/w.up,1.555,.01);
});
test('Straight lines stay straight in Linear and bend in Wide',()=>{
  const bow=lens=>{const o=of({lens}),y=x=>{const [,v,f]=A.ray(o,x,.8);return v/f;};return Math.abs(y(.9)-y(0));};
  assert.ok(bow('linear')<1e-9);assert.ok(bow('wide')>.05);
});
test('SuperView and HyperView never fold the picture over, on any screen',()=>{
  for(const screen of [.46,.75,1,4/3,HD,2.2])for(const camera in A.CAMERAS)for(const lens of A.CAMERAS[camera].lenses)for(const frame in A.FRAMES){
    const o=of({camera,lens,frame},screen);let last=-9;
    for(let x=-1;x<=1.0001;x+=.05){const u=o.ax*x+(1-o.ax)*x**3;assert.ok(u>last,[camera,lens,frame,screen].join());last=u;}
    assert.ok(o.box.every(v=>v>0&&v<=1.0001));
  }
});
test('Every lens is fully covered by the flat views it is made from',()=>{
  for(const screen of [.46,1.4,HD])for(const camera in A.CAMERAS)for(const lens of A.CAMERAS[camera].lenses){
    const o=of({camera,lens},screen),tiles=plan(o);assert.ok(tiles.length>=1&&tiles.length<=6);
    const inv=tiles.map(t=>t.q.clone().invert());
    for(let x=-1;x<=1;x+=.09)for(let y=-1;y<=1;y+=.09){const v=A.ray(o,x,y);if(!v)continue;const d=new T.Vector3(v[0],v[1],-v[2]);
      let best=-1,at=-2;inv.forEach((q,i)=>{const k=-d.clone().applyQuaternion(q).z;if(k>at){at=k;best=i;}});const t=tiles[best],p=d.clone().applyQuaternion(inv[best]),u=p.x/-p.z,w=p.y/-p.z;
      assert.ok(u>=t.l&&u<=t.r&&w>=t.b&&w<=t.t,`${camera} ${lens} ${screen} misses ${x.toFixed(2)},${y.toFixed(2)}`);}
  }
});
test('Saved settings are repaired, and each camera only gets what it has',()=>{
  assert.deepEqual(A.clean(null),A.START);assert.equal(A.clean({camera:'nope',tilt:'x',zoom:99}).zoom,2);
  assert.equal(A.clean({camera:'action6',lens:'hyper'}).lens,'wide');assert.equal(A.clean({camera:'x6',stable:'off'}).stable,'on');assert.equal(A.clean({camera:'hero13',stable:'balance'}).stable,'lock');
  for(const p of Object.values(A.SETS)){const s=A.clean(p);for(const k in p)if(k!=='name')assert.equal(s[k],p[k],p.name+' '+k);assert.deepEqual(A.clean(JSON.parse(JSON.stringify(s))),s);}
});
const course=makeCourse(RUNS.laps);
function film(set,{sport='ski',yaw=0,spin=0,n=60,state={}}={}){
  const r=makeRider({sport}),p=spawn(course,150,0),s=A.clean(set),mem=memory(),eye=eyes(),look=makeLook(),cam=new T.PerspectiveCamera(),out=[];
  const scene=new T.Scene();scene.add(r.root);
  Object.assign(p,{v:12,going:true,yaw,heading:yaw,level:'advanced',board:sport==='board'},state);p.y=course.height(p.s,p.x)+(spin?6:0);
  if(spin)Object.assign(p,{surface:'air',vy:3,popped:true,startYaw:yaw,spin});
  for(let i=0;i<n;i++){
    if(spin){p.yaw+=spin/60;p.s+=.2;}else advance(p,course,1/60,sport==='board',true);
    animateRide(p,r,course);aim(cam,r,p,course,s,mem,eye,look,1/60,{cut:!i,ground:course.height});
    out.push({pos:cam.position.clone(),q:cam.quaternion.clone(),f:new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),up:new T.Vector3(0,1,0).applyQuaternion(cam.quaternion),body:r.body.getWorldPosition(new T.Vector3()),chest:new T.Vector3(0,0,1).transformDirection(r.head.parent.matrixWorld)});
  }
  r.dispose();return out;
}
test('Every mount gives a real picture, close to the rider and above the snow, on skis and a board',()=>{
  for(const sport of ['ski','board'])for(const mount in A.MOUNTS)for(const stable of ['off','on','boost','lock']){
    const f=film({mount,stable},{sport,n:30});
    for(const x of f){assert.ok([...x.pos,...x.q].every(Number.isFinite),mount);assert.ok(x.pos.distanceTo(x.body)<4,mount);assert.ok(x.pos.y>course.height(x.pos.z,x.pos.x-course.centre(x.pos.z))-.05,sport+' '+mount+' under the snow');}
  }
});
test('Tilt moves the view up and down by the angle you pick',()=>{
  const pitch=o=>{const x=film({mount:'chest',stable:'lock',...o}).at(-1);return Math.asin(x.f.y)*180/Math.PI;};
  near(pitch({tilt:20})-pitch({tilt:0}),20,1.5);near(pitch({tilt:0})-pitch({tilt:-20}),20,1.5);
});
test('A chest camera faces where the chest faces, riding switch and through a spin',()=>{
  const flat=v=>new T.Vector3(v.x,0,v.z).normalize();
  for(const o of [{},{yaw:Math.PI},{spin:6},{spin:-8,n:90}])for(const x of film({mount:'chest',stable:'on'},o))assert.ok(flat(x.f).angleTo(flat(x.chest))<.45,JSON.stringify(o)+' '+flat(x.f).angleTo(flat(x.chest)).toFixed(2));
  assert.ok(film({mount:'chest'},{yaw:Math.PI})[30].f.z<-.6,'switch looks back up the hill');
});
test('A stick keeps its place while you spin, and horizon lock keeps the picture level',()=>{
  const f=film({camera:'x6',mount:'behind',stable:'lock'},{spin:8});for(let i=1;i<f.length;i++)assert.ok(f[i].f.angleTo(f[i-1].f)<.08);
  for(const mount of ['helmet','chest','tip'])for(const x of film({mount,stable:'lock'},{state:{edge:.8,turn:.5}}))if(Math.abs(x.f.y)<.8)assert.ok(Math.abs(new T.Vector3(1,0,0).applyQuaternion(x.q).y)<.08,mount);
});
test('Stabilization smooths the ride: less shake the more you ask for',()=>{
  const shake=stable=>{const f=film({mount:'helmet',stable},{state:{v:20}});let sum=0;for(let i=20;i<f.length-1;i++)sum+=f[i].q.clone().multiply(f[i-1].q.clone().invert()).angleTo(f[i+1].q.clone().multiply(f[i].q.clone().invert()));return sum;};
  const [off,on,boost]=['off','on','boost'].map(shake);assert.ok(off>on*2&&on>boost,[off,on,boost].join());
});
test('Starting again gives the same picture, so a replay can jump about',()=>{
  const a=film({mount:'helmet'}),b=film({mount:'helmet'});near(a.at(-1).q.angleTo(b.at(-1).q),0,1e-6);
});
