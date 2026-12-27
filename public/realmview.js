/* The model of a world while you build it: the whole mountain on a table, seen from the bottom with the summit at the back. It has its own small picture
   over the ride, moves with your fingers, and says which pin you touched. realmbuilder.js has the buttons, realm.js the world. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {raise,KICKERS} from './peaks.js';
import {planOf,longOf,lastOf,routeX,pieceOf,THEMES,LEVELS,HALF} from './realm.js';
import {COLOURS} from './trailmap.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), SIDE=1200, FOV=38, QUICK=32, FINE=16;
const TREE=['#2f5a45','#54465e','#2a2024','','',''];
/* ui: {tap(pin or null), hold(pin,s,x), drop(pin)}. A pin is {key,kind,s,x,ink,icon,text,warn,moves}; the one with `on` is picked and follows your finger. */
export function makeRealmView(canvas,ui){
  const gl=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'low-power'}), scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(FOV,1,20,30000);
  const ground=new THREE.Group(), ways=new THREE.Group(), things=new THREE.Group(), marks=new THREE.Group();scene.add(ground,ways,things,marks);
  const sun=new THREE.DirectionalLight('#fff6e8',2.8);sun.position.set(-.85,.5,.12);scene.add(sun,new THREE.HemisphereLight('#dfe9ff','#7f88a2',1.5));
  const at={s:2000,x:0,far:6000,up:.8,turn:0}, now={...at};let world=null, L=null, pins=[], raf=0, was=0, dead=false, landKey='', finer=0, cost=60, next=0, waiting=0;
  const clear=g=>{g.traverse(o=>{if(o!==g){if(!o.geometry?.kept)o.geometry?.dispose();if(!o.material?.kept)o.material?.dispose?.();}if(o.isInstancedMesh)o.dispose();});g.clear();};
  // The height of the model at a spot, between its points.
  function height(s,x){
    if(!L)return 0;const r=clamp(s/L.step,0,L.rows-1.001), q=clamp((x+SIDE)/L.step,0,L.cols-1.001), i=r|0, j=q|0, u=r-i, v=q-j, k=i*L.cols+j;
    return (L.H[k]*(1-v)+L.H[k+1]*v)*(1-u)+(L.H[k+L.cols]*(1-v)+L.H[k+L.cols+1]*v)*u;
  }
  /* ---------- the ground ---------- */
  function build(step){
    const t=performance.now();L=raise(planOf(world),step);clear(ground);
    const {rows,cols,H}=L, P=new Float32Array(rows*cols*3), C=new Float32Array(rows*cols*3), I=[], T=THEMES[world.theme], snow=new THREE.Color(T.ground), rock=new THREE.Color(T.rock), c=new THREE.Color();
    for(let r=0,k=0;r<rows;r++)for(let q=0;q<cols;q++,k++){
      P[k*3]=q*step-SIDE;P[k*3+1]=H[k];P[k*3+2]=r*step;
      const a=H[Math.min(rows-1,r+1)*cols+q]-H[Math.max(0,r-1)*cols+q], b=H[r*cols+Math.min(cols-1,q+1)]-H[r*cols+Math.max(0,q-1)], steep=Math.hypot(a,b)/2/step;
      c.copy(snow).lerp(rock,.28*clamp((steep-.27)/.14,0,1)+.72*clamp((steep-.55)/.45,0,1));C.set([c.r,c.g,c.b],k*3);
      if(r&&q){const n=k-cols;I.push(n-1,k-1,n,n,k-1,k);}
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(P,3));g.setAttribute('color',new THREE.BufferAttribute(C,3));g.setIndex(I);g.computeVertexNormals();
    ground.add(new THREE.Mesh(g,new THREE.MeshLambertMaterial({vertexColors:true})));
    // Cut like a slice of cake, so you see it is a model and where it ends.
    let low=1e9;for(const h of H)low=Math.min(low,h);low-=120;const V=[], F=[], wall=(n,spot)=>{for(let i=0;i<n;i++){const [x,y,z]=spot(i), k=V.length/3;V.push(x,y,z,x,low,z);if(i)F.push(k-2,k-1,k,k,k-1,k+1);}};
    const edge=(r,q)=>[q*step-SIDE,H[r*cols+q],r*step];wall(cols,q=>edge(rows-1,q));wall(cols,q=>edge(0,q));wall(rows,r=>edge(r,0));wall(rows,r=>edge(r,cols-1));
    const s=new THREE.BufferGeometry();s.setAttribute('position',new THREE.BufferAttribute(new Float32Array(V),3));s.setIndex(F);s.computeVertexNormals();
    ground.add(new THREE.Mesh(s,new THREE.MeshLambertMaterial({color:rock.clone().multiplyScalar(.8),side:THREE.DoubleSide})));
    trees();cost=cost*.5+(performance.now()-t)*.5;routes();pieces();
  }
  function trees(){
    const ink=TREE[world.theme];if(!ink)return;const wide=Math.ceil(L.cols/2)*2, got=[], every=FINE/L.step;let n=0;
    for(let r=1;r<L.rows-1;r++)for(let q=1;q<L.cols-1;q++){n+=L.cover[r*wide+q]/8*.55/every/every*.5;while(n>=1){n--;const a=Math.sin(r*127.1+q*311.7+n)*43758.5, b=a*1.7;got.push([(r+a-Math.floor(a)-.5)*L.step,(q+b-Math.floor(b)-.5)*L.step-SIDE,a-Math.floor(a)]);}}
    const m=new THREE.InstancedMesh(new THREE.ConeGeometry(8,30,5),new THREE.MeshLambertMaterial({color:ink}),got.length), M=new THREE.Matrix4();got.forEach(([s,x,k],i)=>{const z=.6+k*.7;M.makeScale(z,z,z).setPosition(x,height(s,x)+13*z,s);m.setMatrixAt(i,M);});ground.add(m);
  }
  /* ---------- the ways down ---------- */
  function strip(from,to,mid,half,ink,opacity){
    const P=[], I=[], n=Math.ceil((to-from)/14);for(let i=0;i<=n;i++){const s=from+(to-from)*i/n, x=mid(s);for(let j=0;j<=4;j++){const X=x+half*(j/2-1);P.push(X,height(s,X)+5,s);if(i&&j){const k=i*5+j;I.push(k-6,k-1,k-5,k-5,k-1,k);}}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:ink,transparent:true,opacity,side:THREE.DoubleSide,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}));ways.add(m);
  }
  let chosen=-1;
  function routes(){
    clear(ways);const last=lastOf(world);
    world.routes.forEach((r,i)=>strip(130,last+12,s=>routeX(world,i,s),HALF*.8,COLOURS[LEVELS[r.level][0]],chosen===i?1:r.level>1?.6:.8));strip(last+12,longOf(world)-60,()=>0,HALF*.8,COLOURS.blue,.78);
    for(const d of world.drops){const xs=world.routes.map((_,i)=>routeX(world,i,d.s)), a=Math.min(...xs)-70, b=Math.max(...xs)+70, p=[];for(let x=a;x<=b;x+=12)p.push(new THREE.Vector3(x,height(d.s,x)+9,d.s));
      const l=new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:'#14181b',transparent:true,opacity:.7}));ways.add(l);}
    for(const [,,a,b,c,d] of L.lifts){const p=[];for(let i=0;i<=40;i++){const s=a+(c-a)*i/40, x=b+(d-b)*i/40;p.push(new THREE.Vector3(x,height(s,x)+22,s));}ways.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p),new THREE.LineBasicMaterial({color:'#4f5c6d'})));}
  }
  /* ---------- what stands on it ---------- */
  const shapes=new Map(), shape=(k,make)=>{let g=shapes.get(k);if(!g){g=make();g.kept=true;shapes.set(k,g);}return g;}, paints=new Map();
  const paint=(ink,see=1)=>{const k=ink+see;let m=paints.get(k);if(!m){m=new THREE.MeshLambertMaterial({color:ink,flatShading:true,side:THREE.DoubleSide,...see<1?{transparent:true,opacity:see,depthWrite:false}:{}});m.kept=true;paints.set(k,m);}return m;};
  const put=(g,ink,s,x,up=0,{way=0,size=[1,1,1],see=1,lean=0,on=things}={})=>{const m=new THREE.Mesh(g,paint(ink,see));m.position.set(x,height(s,x)+up,s);m.rotation.set(lean,way,0,'YXZ');m.scale.set(...size);on.add(m);return m;};
  const ball=()=>shape('ball',()=>new THREE.IcosahedronGeometry(1,2)), cone=()=>shape('cone',()=>new THREE.ConeGeometry(1,1,7).translate(0,.5,0)), post=()=>shape('post',()=>new THREE.CylinderGeometry(1,1,1,14).translate(0,.5,0)), box=()=>shape('box',()=>new THREE.BoxGeometry(1,1,1).translate(0,.5,0)), hoop=(t,all)=>shape('hoop'+t+all,()=>new THREE.TorusGeometry(1,t,6,28,all?Math.PI*2:Math.PI));
  // The ramp of a kicker, one metre wide, long and high.
  const ramp=()=>shape('ramp',()=>{const g=new THREE.BufferGeometry(), p=[];for(const x of [-.5,.5])p.push(x,0,0,x,.18,.5,x,1,1,x,0,1.6);g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(p),3));g.setIndex([0,1,4,4,1,5,1,2,5,5,2,6,2,3,6,6,3,7,0,2,1,0,3,2,4,5,6,4,6,7]);const f=g.toNonIndexed();f.computeVertexNormals();return f;});
  const hues=['#8be9ff','#a855f7','#ff3d81'];
  function pieces(){
    clear(things);const W=planOf(world), T=THEMES[world.theme], O={kicks:[],steel:[],sights:[],blocks:[],pads:[],panes:[]};W.plan({...O,KICKERS});
    for(const f of O.kicks){const run=f.h/Math.tan(f.angle*Math.PI/360);put(ramp(),f.colour,f.s,f.x,-1,{way:f.way,size:[f.width*1.5,f.h*2.2,run*1.25]});for(let i=0;i<f.ring;i++)put(hoop(.06,true),'#ffd84d',f.s+run+22+i*22,f.x,f.h*2+13,{way:f.way,size:[9,9,9]});}
    for(const f of O.steel){
      const long=f.parts[0][1], c=Math.cos(f.way), n=Math.sin(f.way), p=[], a=height(f.s,f.x), end=height(f.s+long*c,f.x+long*n);
      for(let i=0;i<=24;i++){const u=i/24, d=24+(long-24)*u, e=(f.sway||0)*Math.sin(Math.PI*2*(f.waves||1)*u), s=f.s+d*c-e*n, x=f.x+d*n+e*c;p.push(new THREE.Vector3(x,Math.max(height(s,x)+4,a+(end-a)*d/long+3)+f.rise*Math.sin(Math.PI*u),s));}
      things.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),24,f.w>1?3.4:2.4,5),paint(f.colour||'#cfd6df')));
    }
    for(const o of O.pads){
      if(o.kind==='boost'||o.kind==='jelly'){const m=put(box(),o.colour,o.s,o.x,0,{size:[o.w*1.2,o.kind==='jelly'?5:2.5,o.l]});m.rotation.x=Math.atan2(height(o.s-o.l/2,o.x)-height(o.s+o.l/2,o.x),o.l);}
      else if(o.kind==='bumper')put(post(),o.colour,o.s,o.x,-1,{size:[6,7,6]});
      else if(o.kind==='cannon')put(post(),o.colour,o.s,o.x,2,{size:[5,20,5],lean:.95});
      else{put(post(),'#3a3f4a',o.s,o.x,-1,{size:[5,3,5]});put(cone(),o.kind==='jet'?'#9fe8ff':'#ffffff',o.s,o.x,30,{size:[6,-30,6],see:.55});}
    }
    for(const o of O.panes)put(box(),o.colour,o.s,o.x,o.up+1,{size:[o.w,o.h*1.6,1.2]});
    for(const o of O.sights){const h=hues[Math.floor((o.hue||0)*3)%3], r=o.r, w={way:o.way||0};
      if(o.kind==='spire')put(cone(),T.rock,o.s,o.x,-6,{size:[r*1.25,o.tall,r*1.25],way:o.seed||0});else if(o.kind==='basalt'||o.kind==='post')put(post(),o.kind==='post'?hues[(o.hue||0)*3|0]:T.rock,o.s,o.x,-4,{size:[r,o.tall,r]});
      else if(o.kind==='cone')put(cone(),'#d9a066',o.s,o.x,o.tall,{size:[r,-o.tall,r]});else if(o.kind==='scoop'||o.kind==='ball')put(ball(),o.kind==='ball'?'#c9ced8':hues[(o.hue||0)*3|0],o.s,o.x,r*.6,{size:[r,r,r]});else if(o.kind==='boulder')put(ball(),T.rock,o.s,o.x,0,{size:[r*1.1,r*.8,r]});
      else if(o.kind==='crystal')put(cone(),h,o.s,o.x,-2,{size:[o.tall*.28,o.tall*1.6,o.tall*.28]});else if(o.kind==='arch')put(hoop(.09),'#8be9ff',o.s,o.x,0,{...w,size:[o.wide,o.tall,o.wide]});
      else if(o.kind==='donut')put(hoop(.3,true),'#ff8cc6',o.s,o.x,18,{size:[28,28,28]});else if(o.kind==='ribs')for(let i=0;i<=o.n;i+=2){const u=i/o.n, k=.55+.45*Math.sin(Math.PI*u)**.7;put(hoop(.06),'#efe6d2',o.s0+o.long*u,o.x,0,{size:[o.wide*k,o.tall*k*1.2,o.wide*k]});}
      else if(o.kind==='skull'){put(ball(),'#efe6d2',o.s,o.x,26,{size:[20,17,22]});for(const k of [-1,1]){put(ball(),'#2a2226',o.s+17,o.x+k*8,27,{size:[5,5,5]});put(post(),'#efe6d2',o.s,o.x+k*17,0,{size:[2.5,20,2.5]});}}
      else if(o.kind==='fang')for(const k of [-1,1])put(cone(),'#fff6e2',o.s,o.x+k*o.wide,-2,{size:[6,o.tall*1.3,6]});else if(o.kind==='lolly'){put(post(),'#fff',o.s,o.x,0,{size:[1.4,o.tall,1.4]});put(ball(),h,o.s,o.x,o.tall+5,{size:[8,8,3]});}
      else if(o.kind==='domes')for(const [d,e,q] of [[0,0,15],[4,24,9]])put(ball(),'#dfe5ee',o.s+d,o.x+e,0,{size:[q,q,q]});
      else if(o.kind==='gate')for(const k of [-1,1])put(post(),o.colour,o.s,o.x+k*o.wide/2,0,{size:[3,o.tall*1.4,3]});
    }
    again();
  }
  /* ---------- pins ---------- */
  const art=new Map();
  function face(o){
    const k=[o.kind,o.ink,o.icon,o.text,o.warn,o.on].join('|');if(art.has(k))return art.get(k);
    const c=document.createElement('canvas'), g=c.getContext('2d'), pill=o.kind==='drop';c.width=pill?256:128;c.height=pill?96:160;const edge=o.on?'#c8ff00':'#fff';
    if(pill){g.beginPath();g.roundRect(6,6,244,84,42);g.fillStyle='#14181b';g.fill();g.lineWidth=8;g.strokeStyle=edge;g.stroke();g.fillStyle='#fff';g.font='800 46px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('↕ '+o.text,128,50);}
    else if(o.kind==='way'){g.beginPath();g.arc(64,96,44,0,7);g.fillStyle=o.ink;g.fill();g.lineWidth=12;g.strokeStyle=edge;g.stroke();g.strokeStyle='#fff';g.lineWidth=8;g.lineCap=g.lineJoin='round';g.stroke(new Path2D('M50 82 36 96l14 14M78 82l14 14-14 14M38 96h52'));}
    else{g.beginPath();g.arc(64,60,48,Math.PI*.78,Math.PI*2.22);g.lineTo(64,154);g.closePath();g.fillStyle=o.on?'#c8ff00':'#14181b';g.fill();g.lineWidth=8;g.strokeStyle=o.warn?'#ffb21a':o.on?'#14181b':'#fff';g.stroke();
      g.save();g.translate(22,37);g.scale(1.75,1.75);g.strokeStyle=o.on?'#14181b':o.ink;g.lineWidth=3.2;g.lineCap=g.lineJoin='round';g.stroke(new Path2D(o.icon));g.restore();
      if(o.warn){g.beginPath();g.arc(102,24,21,0,7);g.fillStyle='#ffb21a';g.fill();g.fillStyle='#14181b';g.font='900 34px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('!',102,26);}}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;art.set(k,t);return t;
  }
  const sizeOf=o=>{const k=clamp(2300/now.far,.5,1)*(o.on?1.15:1);return o.kind==='drop'?[84*Math.max(.85,k),31.5*Math.max(.85,k)]:o.kind==='way'?[38,47.5]:[38*k,47.5*k];};
  function showPins(){
    for(const m of marks.children)m.material.dispose();marks.clear();
    for(const o of pins){const m=new THREE.Sprite(new THREE.SpriteMaterial({map:face(o),sizeAttenuation:false,depthTest:false,fog:false,toneMapped:false}));m.center.set(.5,o.kind==='item'?.04:o.kind==='way'?.4:.5);m.renderOrder=o.on?9:5;m.pin=o;marks.add(m);}again();
  }
  /* ---------- touch ---------- */
  const v=new THREE.Vector3(), q=new THREE.Vector2(), ray=new THREE.Raycaster();
  const aim=(px,py)=>{const b=canvas.getBoundingClientRect();q.set((px-b.left)/b.width*2-1,1-(py-b.top)/b.height*2);cam.updateMatrixWorld();ray.setFromCamera(q,cam);return ray.ray;};
  // Where a point of the picture meets the mountain.
  function hit(px,py){
    const {origin:o,direction:d}=aim(px,py);let a=0;const over=t=>o.y+d.y*t-height(o.z+d.z*t,o.x+d.x*t);
    for(let t=0,i=0;i<400&&t<3e4;i++){const h=over(t);if(h<=0){let lo=a, hi=t;for(let j=0;j<14;j++){const m=(lo+hi)/2;over(m)<0?hi=m:lo=m;}const s=o.z+d.z*hi, x=o.x+d.x*hi;return s<-60||s>longOf(world)+60||Math.abs(x)>SIDE+60?null:{s,x,y:o.y+d.y*hi};}a=t;t+=Math.max(6,h*.5);}
    return null;
  }
  const flat=(px,py,y)=>{const {origin:o,direction:d}=aim(px,py);if(d.y>-.03)return null;const t=(y-o.y)/d.y;return {s:o.z+d.z*t,x:o.x+d.x*t};};
  function touched(px,py){
    const b=canvas.getBoundingClientRect();let best=null, least=26;
    for(const o of pins){const m=marks.children.find(m=>m.pin===o);if(!m)continue;v.copy(m.position).project(cam);if(v.z>1)continue;const [w,h]=sizeOf(o), x=b.left+(v.x+1)/2*b.width, y=b.top+(1-v.y)/2*b.height-(o.kind==='item'?h*.6:0);
      const far=Math.max(0,Math.hypot(Math.max(0,Math.abs(px-x)-(o.kind==='drop'?w/2-10:4)),py-y))-(o.on?6:0);if(far<least){least=far;best=o;}}
    return best;
  }
  const fingers=new Map();let grab=null, held=null;
  const span=()=>{const [a,b]=[...fingers.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x),y:(a.y+b.y)/2};};
  const end=()=>{const o=held;held=null;if(o)ui.drop(o);};
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){end();grab={two:span(),far:at.far,turn:at.turn,up:at.up};return;}if(fingers.size>2)return;
    const pin=touched(e.clientX,e.clientY), p=hit(e.clientX,e.clientY);grab={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,p,pin,spin:e.button===2||e.shiftKey,still:true,turn:at.turn,up:at.up,off:pin&&p?{s:pin.s-p.s,x:pin.x-p.x}:null};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!fingers.has(e.pointerId)){if(e.pointerType==='mouse')canvas.style.cursor=touched(e.clientX,e.clientY)?'pointer':'grab';return;}fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!grab)return;
    if(grab.two){if(fingers.size<2)return;const s=span();let a=s.a-grab.two.a;a=Math.atan2(Math.sin(a),Math.cos(a));at.far=clamp(grab.far*grab.two.d/Math.max(20,s.d),240,9500);at.turn=grab.turn+a;at.up=clamp(grab.up+(s.y-grab.two.y)*.003,.2,1.5);again();return;}
    if(grab.still&&Math.hypot(e.clientX-grab.x0,e.clientY-grab.y0)<8)return;
    if(grab.still){grab.still=false;canvas.style.cursor='grabbing';if(grab.pin?.moves&&(grab.pin.on||grab.pin.kind!=='item')&&!grab.spin){held=grab.pin;if(!held.on)ui.tap(held);}}
    if(grab.spin){at.turn=grab.turn-(e.clientX-grab.x0)*.006;at.up=clamp(grab.up+(e.clientY-grab.y0)*.005,.2,1.5);again();return;}
    if(held){const p=hit(e.clientX,e.clientY);if(p){grab.off??={s:held.s-p.s,x:held.x-p.x};ui.hold(held,p.s+grab.off.s,p.x+grab.off.x);}return;}
    // The spot you took hold of stays under your finger.
    const y=grab.p?.y??height(now.s,now.x), a=flat(grab.x,grab.y,y), b=flat(e.clientX,e.clientY,y);grab.x=e.clientX;grab.y=e.clientY;if(!a||!b)return;
    const far=Math.hypot(a.s-b.s,a.x-b.x), k=Math.min(1,at.far*.25/Math.max(1,far));at.s+=(a.s-b.s)*k;at.x+=(a.x-b.x)*k;inside();now.s=at.s;now.x=at.x;again();
  });
  for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,e=>{if(!fingers.delete(e.pointerId))return;if(held)end();else if(grab?.still&&!grab.two&&n==='pointerup')ui.tap(grab.pin);grab=null;canvas.style.cursor='grab';});
  canvas.addEventListener('wheel',e=>{e.preventDefault();if(e.shiftKey)at.turn+=(e.deltaY||e.deltaX)*.002;else at.far=clamp(at.far*Math.exp(clamp(e.deltaY,-80,80)*.003),240,9500);again();},{passive:false});
  canvas.addEventListener('contextmenu',e=>e.preventDefault());
  const inside=()=>{at.s=clamp(at.s,0,longOf(world));at.x=clamp(at.x,-SIDE,SIDE);};
  /* ---------- the picture ---------- */
  const again=()=>{if(!raf&&!dead)raf=requestAnimationFrame(frame);};
  let wide=0, tall=0;
  function frame(t){
    raf=0;if(dead||!world)return;const dt=Math.min(.05,(t-was)/1000||.016);was=t;
    const w=canvas.clientWidth, h=canvas.clientHeight;if(!w||!h)return;if(w!==wide||h!==tall){wide=w;tall=h;gl.setPixelRatio(Math.min(2,devicePixelRatio||1));gl.setSize(w,h,false);cam.aspect=w/h;}
    const k=1-Math.exp(-dt*12);let go=0;for(const n in at){const d=(at[n]-now[n])*k;now[n]+=d;go+=Math.abs(at[n]-now[n])/(n==='up'||n==='turn'?.002:1);}
    // The buttons along the bottom cover part of the picture, so its middle is a little higher.
    const foot=clamp(low,0,h*.5), side=clamp(right,0,w*.5);cam.setViewOffset(w,h,side/2,foot/2,w,h);
    const y=height(now.s,now.x), c=Math.cos(now.up)*now.far;v.set(now.x+Math.sin(now.turn)*c,y+Math.sin(now.up)*now.far,now.s+Math.cos(now.turn)*c);v.y=Math.max(v.y,height(v.z,v.x)+30);
    cam.position.copy(v);cam.near=Math.max(10,now.far*.02);cam.updateProjectionMatrix();cam.lookAt(now.x,y,now.s);
    const u=2*Math.tan(FOV*Math.PI/360)/h;for(const m of marks.children){const o=m.pin, [a,b]=sizeOf(o);m.scale.set(a*u,b*u,1);m.position.set(o.x,height(o.s,o.x)+3,o.s);}
    gl.render(scene,cam);if(go>1.5)again();
  }
  let low=0, right=0;const seen=new ResizeObserver(()=>again());seen.observe(canvas);
  // The parts of a world the ground depends on. A new jump needs no new mountain.
  const landOf=w=>JSON.stringify([w.theme,w.drops,w.steep,w.wild,w.woods,w.sights,w.seed,w.routes.map(r=>[r.x,r.gully]),w.items.filter(o=>pieceOf(o).land)]);
  function lay(quick){
    const k=landOf(world);clearTimeout(waiting);clearTimeout(finer);
    if(k!==landKey||L.step!==FINE&&!quick){
      const t=performance.now();if(quick&&t<next){routes();pieces();waiting=setTimeout(()=>lay(true),next-t);return;}
      landKey=k;build(quick||!L?QUICK:L.step);next=performance.now()+cost*1.5;if(!quick)finer=setTimeout(()=>{if(!dead){build(FINE);showPins();}},L.step===FINE?0:260);
    }else{routes();pieces();}
  }
  return {
    // The world as it is now. `quick` while your finger is still moving something: the ground is rougher then, and only as often as this device manages.
    set(w,quick,r=-1){const first=!world, theme=world?.theme;world=w;chosen=r;if(theme!==w.theme)scene.background=new THREE.Color(THEMES[w.theme].sky);lay(quick);if(first){this.whole(true);}again();},
    pins(list){pins=list;showPins();},
    room(foot,side=0){low=foot;right=side;again();},
    get at(){return {s:at.s,x:at.x,far:at.far};},
    whole(jump){const w=canvas.clientWidth||1, h=Math.max(200,(canvas.clientHeight||1)-low), long=longOf(world), t=Math.tan(FOV*Math.PI/360), tall=canvas.clientHeight||1;at.s=long*.52;at.x=0;at.turn=0;at.up=w-right>h*1.1?.5:.72;at.far=clamp(Math.max((long*Math.sin(at.up)+1300*Math.cos(at.up))*.98/2/t*tall/h,2350/2/t/((w-right)/tall)),1500,9500);if(jump)Object.assign(now,at);again();},
    look(s,x,far=at.far){at.s=s;at.x=x;at.far=clamp(far,240,9500);inside();again();}, zoom(k){at.far=clamp(at.far*k,240,9500);again();}, go(ds,dx){at.s+=ds*at.far;at.x+=dx*at.far;inside();again();},
    turn(){const l=[[.72,0],[.34,0],[.5,1.2],[.5,-1.2],[1.5,0]], i=l.findIndex(([u,t])=>Math.abs(u-at.up)<.08&&Math.abs(t-at.turn)<.08);[at.up,at.turn]=l[(i+1)%l.length];again();},
    close(){dead=true;cancelAnimationFrame(raf);clearTimeout(waiting);clearTimeout(finer);seen.disconnect();for(const g of [ground,ways,things,marks])clear(g);for(const t of art.values())t.dispose();for(const g of shapes.values())g.dispose();for(const m of paints.values())m.dispose();gl.dispose();gl.forceContextLoss();}
  };
}
