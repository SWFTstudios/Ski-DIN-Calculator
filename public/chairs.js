/* What hangs on a lift: a quad chair and a cabin. Metres, 0 is the grip on the cable, and you ride towards +z. Each comes as a few shapes with a
   color, so a whole line of them can be drawn at once (roamview.js), or as one with a bar and doors that move, for the one you sit in (rideup.js). */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {HANG} from './liftline.js';
const INK='#14191d', LIME='#ceff29', STEEL='#77828c', PAD='#20262b';
const V=(...a)=>new THREE.Vector3(...a);
let lite=false; // far away a pipe needs only three sides
const tube=(pts,r,n=pts.length*5)=>new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p)),false,'centripetal'),lite?Math.max(1,Math.ceil(n/3)):n,lite?r*1.15:r,lite?3:6);
const box=(w,h,d,x,y,z,rx=0)=>new THREE.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z);
export function join(list){ // several shapes as one
  const pos=[], nor=[];for(const g of list){const f=g.index?g.toNonIndexed():g;pos.push(f.attributes.position.array);nor.push(f.attributes.normal.array);if(f!==g)f.dispose();g.dispose();}
  const flat=a=>{const o=new Float32Array(a.reduce((n,x)=>n+x.length,0));let i=0;for(const x of a){o.set(x,i);i+=x.length;}return o;}, g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.BufferAttribute(flat(pos),3));g.setAttribute('normal',new THREE.BufferAttribute(flat(nor),3));return g;
}
export const SEATS=[-.84,-.28,.28,.84], WIDE=1.16; // where the four of you sit, and half the chair
const Y=-HANG; // the top of the seat
const frame=()=>join([box(.16,.2,.5,0,.02,0),tube([[0,0,0],[0,-.5,-.02],[0,-1.25,-.34],[0,Y+.98,-.42]],.045),
  tube([[-WIDE,Y-.02,.3],[-WIDE,Y-.04,-.2],[-WIDE,Y+.2,-.33],[-WIDE,Y+.92,-.42],[-WIDE+.12,Y+1.0,-.42],[WIDE-.12,Y+1.0,-.42],[WIDE,Y+.92,-.42],[WIDE,Y+.2,-.33],[WIDE,Y-.04,-.2],[WIDE,Y-.02,.3]],.03,60),tube([[-WIDE,Y-.06,-.05],[WIDE,Y-.06,-.05]],.03,2)]);
const pads=()=>join(SEATS.flatMap(x=>[box(.53,.09,.5,x,Y-.045,.02,.05),box(.53,.56,.07,x,Y+.36,-.33,-.14)]));
const bar=()=>join([tube([[-WIDE,.0,0],[-WIDE+.05,-.3,.62],[-WIDE+.12,-.32,.7],[WIDE-.12,-.32,.7],[WIDE-.05,-.3,.62],[WIDE,0,0]],.024,50),tube([[-.56,-.32,.7],[-.56,-.78,.72],[-.56,-1.12,.55]],.02,8),tube([[.56,-.32,.7],[.56,-.78,.72],[.56,-1.12,.55]],.02,8),tube([[-1.0,-1.12,.55],[1.0,-1.12,.55]],.022,2)]);
const HINGE=[0,Y+.62,-.38];
/* The cabin: eight of you, big windows, skis in the rack on the door. */
const R=1.12, TOP=-.95, FLOOR=-3.12, L=1.18;
const ring=(y,k,r=.035)=>tube([[R*k,y,L*k-.3],[R*k-.25,y,L*k],[-R*k+.25,y,L*k],[-R*k,y,L*k-.3],[-R*k,y,-L*k+.3],[-R*k+.25,y,-L*k],[R*k-.25,y,-L*k],[R*k,y,-L*k+.3],[R*k,y,L*k-.3]],r,64);
function shell(y0,k0,y1,k1){ // a band round the cabin with rounded corners, from one height to another. It has two sides
  const n=lite?20:48, at=(i,k)=>{const a=i/n*Math.PI*2, c=Math.cos(a), s=Math.sin(a), f=v=>Math.sign(v)*Math.abs(v)**.42;return [R*k*f(c),L*k*f(s)];}, pos=[], idx=[];
  for(let i=0;i<=n;i++){const [a,b]=at(i,k0), [c,d]=at(i,k1);pos.push(a,y0,b,c,y1,d);if(i){const q=i*2;idx.push(q-2,q-1,q,q-1,q+1,q);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const cap=(y,k,up)=>{const g=new THREE.CircleGeometry(1,48);g.rotateX(up?-Math.PI/2:Math.PI/2);const p=g.attributes.position;for(let i=0;i<p.count;i++){const a=p.getX(i),b=p.getZ(i),f=v=>Math.sign(v)*Math.abs(v)**.42;p.setXYZ(i,R*k*f(a),y,L*k*f(b));}return g;};
const arm=()=>join([box(.2,.24,.7,0,.02,0),tube([[0,0,0],[.02,-.3,0],[0,-.62,0],[0,TOP+.04,0]],.06),box(.5,.08,1.1,0,TOP+.06,0)]);
const body=()=>join([shell(FLOOR,.93,FLOOR+.72,1),shell(TOP-.2,.97,TOP,.8),cap(TOP,.8,true),cap(FLOOR+.03,.93,true),cap(FLOOR,.93,false)]);
const trim=()=>join([shell(FLOOR+.72,1.004,FLOOR+.8,1.006),shell(TOP-.26,.98,TOP-.2,.975)]);
const posts=()=>join([-1,1].flatMap(a=>[...[-1,1].map(b=>tube([[a*R*.9,FLOOR+.75,b*L*.9],[a*R*.87,TOP-.2,b*L*.87]],.05,3)),...[-.42,.42].map(z=>tube([[a*R*1.0,FLOOR+.75,z],[a*R*.97,TOP-.22,z]],.028,3))]));
const glass=()=>shell(FLOOR+.76,1.0,TOP-.2,.97);
const bench=()=>join([-1,1].flatMap(b=>[box(1.7,.09,.42,0,FLOOR+.5,b*.78),box(1.7,.42,.06,0,FLOOR+.84,b*.99)]));
const drawn=cabin=>cabin?[[arm(),STEEL],[body(),INK],[trim(),LIME],[join([posts()]),INK],[bench(),PAD],[glass(),'#9fc3dc',.32]]:[[frame(),STEEL],[pads(),PAD],[bar().translate(...HINGE),STEEL]];
export const partsOf=(cabin,far=false)=>{lite=far;try{return drawn(cabin);}finally{lite=false;}};
export const FLOORAT=FLOOR+.03, BENCH=FLOOR+.545;
const material=([,color,glass])=>new THREE.MeshPhongMaterial({color,specular:'#4a545c',shininess:glass?120:45,side:THREE.DoubleSide,...glass?{transparent:true,opacity:glass,depthWrite:false}:{}});

/* The one you are on. `open(k)` lifts the bar out of the way, 0 to 1. */
export function makeCarrier(cabin){
  const root=new THREE.Group(), all=[], turn=new THREE.Group();
  const add=(g,m,to=root)=>{const o=new THREE.Mesh(g,m);o.castShadow=!m.transparent;o.receiveShadow=true;to.add(o);all.push(g,m);return o;};
  const list=partsOf(cabin);if(!cabin){list.pop()[0].dispose();turn.position.set(...HINGE);root.add(turn);add(bar(),material([0,STEEL]),turn);}
  for(const p of list)add(p[0],material(p));
  // The name on the back of the chair, or on both sides of the cabin.
  const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle=LIME;x.beginPath();x.moveTo(26,0);x.lineTo(512,0);x.lineTo(486,128);x.lineTo(0,128);x.fill();x.fillStyle=INK;x.font='italic 800 88px "Barlow Condensed","Arial Narrow",sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText('SWFT SNOW',252,70);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;const m=new THREE.MeshPhongMaterial({map:t,transparent:true,side:THREE.FrontSide});all.push(t);
  if(cabin)for(const s of [-1,1]){const o=add(new THREE.PlaneGeometry(1.3,.325),m);o.position.set(s*(R*.985+.012),FLOOR+.38,0);o.rotation.set(0,s*Math.PI/2,0);}
  else{const o=add(new THREE.PlaneGeometry(1.5,.375),m);o.position.set(0,Y+.42,-.385);o.rotation.set(.14,Math.PI,0,'YXZ');}
  return {root,cabin,bench:BENCH,open(k){turn.rotation.x=-1.75*k;},dispose(){root.removeFromParent();all.forEach(o=>o.dispose());}};
}
