/* Looking at your park while you build it: a camera over the hill, the piece you have hold of, and the arc a rider flies off each jump.
   world.js draws the hill. This file moves the camera, finds what you touch and shows where a piece will stand. builder.js has the buttons. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {snow,buildPiece,makeCourse} from './course.js';
import * as BEND from './bend.js';
import {pieceOf,shapeKey,reach,clash,encode,ownRun,HILLS,topOf,SIDE} from './parks.js';
import {speeds,testJump} from './parkfit.js';
import {scoreOf} from './scoresheet.js';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const LIME=new THREE.Color('#c8ff00'), RED=new THREE.Color('#ff3b30'), ARC={good:'#c8ff00',short:'#ffb21a',long:'#ff3b30',hard:'#ff3b30'};
/* o: {scene, cam, canvas, course(), again()}. `again` draws one picture when nothing is moving. */
export function makeParkView({scene,cam,canvas,course,again}){
  const group=new THREE.Group(), ray=new THREE.Raycaster(), at={s:90,x:0,far:46,up:.62,turn:0}, now={...at}, v=new THREE.Vector3(), q=new THREE.Vector2();
  let on=null, park=null, picked=null, held=null, arcs=[], shown='', body=null, moved=true;
  const clear=o=>{o.traverse(m=>{m.geometry?.dispose();m.material?.dispose?.();});o.removeFromParent();};
  /* ---------- the piece you have hold of ---------- */
  // Its real shape, see-through, on the snow as it is now.
  function ghost(o){
    const key=shapeKey(o);if(body?.key===key)return body;if(body)clear(body.mesh);
    const r=reach(o), list=pieceOf(o).make(0,0,o.size,'#fff',o.bend).map(f=>buildPiece({...(f.kind==='rail'?{ramp:7}:{}),...f})), step=Math.max(.5,r.long/70), n=Math.ceil(r.long/step), m=r.half>8?30:14, ups=[], idx=[], wide=r.half-.05;
    for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){const d=r.long*i/n, x=-wide+2*wide*j/m;ups.push([d,x,Math.max(0,...list.map(f=>f.kind==='rail'&&f.bare?0:d>f.s&&d<f.s+f.end?snow(f,d-f.s,x-f.x):0))]);if(i&&j){const k=i*(m+1)+j;idx.push(k-m-2,k-1,k-m-1,k-m-1,k-1,k);}}
    const top=ups.length;for(const f of list)if(f.kind==='rail')for(let i=0, n=o.bend?48:12;i<=n;i++){const d=f.s+f.on+(f.off-f.on)*i/n;for(const x of [-1,1])ups.push([d,f.x+(f.side?.(d-f.s)||0)+x*Math.max(.12,f.w/2),0,f,(f.off-f.on)*i/n]);if(i){const k=ups.length-2;idx.push(k-2,k,k-1,k-1,k,k+1);}}
    // A wall ride: the sheet you ride up, standing on the snow.
    for(const f of list)if(f.kind==='wall')for(let i=0;i<=6;i++)for(let j=0;j<=6;j++){const u=f.rim*j/6, q=f.at(u), [s,x]=f.put(f.long*i/6,q.b);ups.push([s,x,q.y,null,0,true]);if(i&&j){const k=ups.length-1;idx.push(k-8,k-7,k-1,k-1,k-7,k);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(ups.length*3),3));g.setIndex(idx);
    const mesh=new THREE.Group(), skin=new THREE.Mesh(g,new THREE.MeshBasicMaterial({transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false,fog:false}));
    const edge=new THREE.LineLoop(new THREE.BufferGeometry(),new THREE.LineBasicMaterial({fog:false,depthTest:false,transparent:true}));edge.geometry.setAttribute('position',new THREE.BufferAttribute(new Float32Array(64*3),3));
    skin.frustumCulled=edge.frustumCulled=false;skin.renderOrder=5;edge.renderOrder=6;mesh.add(skin,edge);group.add(mesh);return body={key,mesh,skin,edge,ups,r,top};
  }
  function lay(o,old){
    const c=course(), g=ghost(o), P=g.skin.geometry.attributes.position, lift=old?.05:.12, ok=!clash(park,o,held?.was);
    // Where the piece already stands its snow is in the ground: only the colour lies over it.
    const y0=(s,x)=>old?c.height(s,x):c.bare(s,x);
    g.ups.forEach(([d,x,h,f,along,built],i)=>{const s=o.s+d, X=o.x+x;let y;
      if(f){const a=o.s+f.s+f.on, b=o.s+f.s+f.off, k=along/(f.off-f.on);y=old?c.railY(c.rails.find(r=>Math.abs(r.s+r.on-o.s-f.s-f.on)<.01&&Math.abs(r.x-o.x-f.x)<.01)||f,s):y0(a,X)+(y0(b,X)-y0(a,X))*k+f.top(f.on+along);y+=.03;}
      else y=y0(s,X)+(old&&!built?0:h);
      P.setXYZ(i,c.centre(s)+X,y+(f?0:lift),s);});
    P.needsUpdate=true;
    const E=g.edge.geometry.attributes.position, {long,half}=g.r;
    for(let i=0;i<64;i++){const k=i/64*4, e=k|0, u=k-e, [d,x]=[[u*long,-half],[long,-half+2*half*u],[long-u*long,half],[0,half-2*half*u]][e];const s=o.s+d, X=o.x+x;E.setXYZ(i,c.centre(s)+X,Math.max(c.height(s,X),y0(s,X))+.15,s);}
    E.needsUpdate=true;for(const m of [g.skin.material,g.edge.material])m.color.copy(ok?LIME:RED);g.skin.material.opacity=old?.16:.45;g.mesh.visible=true;return ok;
  }
  /* ---------- bending a rail ---------- */
  // A ball at the end of every section of the steel you have picked. Pull one and the steel follows.
  const balls=[], ball=new THREE.SphereGeometry(1,16,12);let chosen=0;
  const steelOf=o=>ghost(o).ups.find(u=>u[3])?.[3];
  function drawBalls(o,old){
    const list=o?.bend?BEND.joints(o.bend):[], c=course();while(balls.length<list.length){const m=new THREE.Mesh(ball,new THREE.MeshBasicMaterial({depthTest:false,transparent:true,fog:false}));m.renderOrder=8;m.frustumCulled=false;group.add(m);balls.push(m);}
    balls.forEach((m,i)=>{const p=list[i];if(!(m.visible=!!p))return;const f=steelOf(o), s=o.s+f.s+f.on+p.d, x=o.x+p.x, a=o.s+f.s+f.on, b=o.s+f.s+f.off, k=(s-a)/(b-a), y0=old?c.height:c.bare, r=old&&c.rails.find(r=>Math.abs(r.s+r.on-a)<.01&&Math.abs(r.x-o.x)<.01);
      const y=r?c.railY(r,s):y0(a,o.x)+(y0(b,o.x)-y0(a,o.x))*k+o.bend[i][1];m.position.set(c.centre(s)+x,y+.08,s);m.scale.setScalar(now.far*(i===chosen?.013:.0095));m.material.color.set(i===chosen?'#ffffff':'#c8ff00');});
  }
  // Which ball your finger is on, or -1. They are bigger to the touch than they look.
  function ballAt(px,py){
    const b=canvas.getBoundingClientRect();let best=-1, least=24;cam.updateMatrixWorld();
    if(picked?.bend)balls.forEach((m,i)=>{if(!m.visible)return;v.copy(m.position).project(cam);const d=Math.hypot(b.left+(v.x+1)/2*b.width-px,b.top+(1-v.y)/2*b.height-py);if(d<least){least=d;best=i;}});
    return best;
  }
  /* ---------- arcs ---------- */
  let arcRun=null, tests=new Map();
  function drawArcs(){
    arcs.forEach(clear);arcs=[];tests=new Map();const c=course(), speed=speeds(c);arcRun=c;
    for(const f of c.features)if(f.kind==='jump'&&f.land>5){
      const t=testJump(c,f,false,speed);tests.set(f.s+','+f.x,{...t,f});if(t.path.length<3)continue;
      const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints(t.path.filter((_,i)=>i%4===0||i===t.path.length-1).map(([s,x,y])=>new THREE.Vector3(c.centre(s)+x,y+.9,s))),new THREE.LineDashedMaterial({color:ARC[t.says],dashSize:1,gapSize:.6,fog:false}));
      line.computeLineDistances();line.frustumCulled=false;group.add(line);arcs.push(line);
    }
    return speed;
  }
  let speed=()=>0;
  /* ---------- the best line ---------- */
  // A ribbon over the snow and the steel, the way flow() would send a rider down.
  let ribbon=null;
  function drawLine(line){
    if(ribbon){clear(ribbon);ribbon=null;}if(!line||line.length<2)return;const c=course(), P=[], I=[];
    const put=(s,x,y)=>{const n=P.length/3, X=c.centre(s)+x;P.push(X-.16,y,s,X+.16,y,s);if(n)I.push(n-2,n-1,n,n,n-1,n+1);};
    const on=(p,s)=>p.f.kind==='rail'?c.railY(p.f,s)+.1:c.height(s,p.x+(p.y-p.x)*(s-p.s)/Math.max(.1,p.to-p.s))+.14, across=(p,s)=>p.f.kind==='rail'?p.f.x+(p.f.side?.(s-p.f.s)||0):p.x+(p.y-p.x)*(s-p.s)/Math.max(.1,p.to-p.s);
    let from=line[0].s;line.forEach((p,i)=>{
      const q=line[i+1], to=q&&q.s<p.to?Math.max(from+.4,Math.min(p.to,Math.max(q.s,from)+1.2)):p.to;
      for(let s=from;s<to;s+=.5)put(s,across(p,s),on(p,s));put(to,across(p,to),on(p,to));if(!q)return;
      const a=to, b=Math.max(q.s,to+.8), n=Math.ceil((b-a)/.6), x0=across(p,to), y0=on(p,to), x1=across(q,b), y1=on(q,b), hop=q.how!=='snow';
      for(let k=1;k<n;k++){const u=k/n, s=a+(b-a)*u, x=x0+(x1-x0)*u*u*(3-2*u);put(s,x,hop?y0+(y1-y0)*u+1.4*u*(1-u):c.height(s,x)+.14);}from=b;
    });
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));g.setIndex(I);
    ribbon=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#ff2e88',side:THREE.DoubleSide,transparent:true,opacity:.92,depthWrite:false,fog:false}));ribbon.frustumCulled=false;ribbon.renderOrder=4;group.add(ribbon);
  }
  /* ---------- touch ---------- */
  // Where a point on the screen meets the snow.
  function hit(px,py){
    const c=course(), b=canvas.getBoundingClientRect();q.set((px-b.left)/b.width*2-1,1-(py-b.top)/b.height*2);cam.updateMatrixWorld();ray.setFromCamera(q,cam);
    const {origin:o,direction:d}=ray.ray;let t=1, was=1;
    const under=t=>o.y+d.y*t<c.height(o.z+d.z*t,o.x+d.x*t-c.centre(o.z+d.z*t));
    for(;t<420;t+=1.5){if(under(t)){let lo=was, hi=t;for(let i=0;i<9;i++){const m=(lo+hi)/2;under(m)?hi=m:lo=m;}t=hi;const s=o.z+d.z*t;return {s,x:o.x+d.x*t-c.centre(s)};}was=t;}
    return null;
  }
  const touched=p=>p&&park.items.map(o=>{const r=reach(o), a=Math.max(o.s-p.s,p.s-o.s-r.long,0), b=Math.max(Math.abs(p.x-o.x)-r.half,0);return [o,Math.hypot(a,b)];}).filter(([,d])=>d<1.6).sort((a,b)=>a[1]-b[1])[0]?.[0]||null;
  const fingers=new Map();let grab=null, far0=0, turn0=0;
  const spread=()=>{const [a,b]=[...fingers.values()];return {d:Math.hypot(a.x-b.x,a.y-b.y),a:Math.atan2(b.y-a.y,b.x-a.x)};};
  function down(e){
    if(!on)return;canvas.setPointerCapture?.(e.pointerId);fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fingers.size===2){if(held)letGo(true);const s=spread();grab={two:s};far0=at.far;turn0=at.turn;return;}
    if(fingers.size>2)return;
    const p=hit(e.clientX,e.clientY), j=ballAt(e.clientX,e.clientY), o=j<0?touched(p):picked;
    grab={x:e.clientX,y:e.clientY,from:p,o,joint:j,spin:e.button===2||e.shiftKey,still:true,turn:at.turn,up:at.up};
  }
  function move(e){
    if(!on||!fingers.has(e.pointerId))return;fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(!grab)return;
    if(grab.two){if(fingers.size<2)return;const s=spread();at.far=clamp(far0*grab.two.d/Math.max(20,s.d),14,150);let a=s.a-grab.two.a;a=Math.atan2(Math.sin(a),Math.cos(a));at.turn=clamp(turn0+a,-1.4,1.4);stir();return;}
    if(grab.still&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<7)return;grab.still=false;
    if(grab.spin){at.turn=clamp(grab.turn-(e.clientX-grab.x)*.005,-1.4,1.4);at.up=clamp(grab.up+(e.clientY-grab.y)*.004,.16,1.45);stir();return;}
    // Only the piece you have picked moves with your finger. Anywhere else you slide the hill along.
    if(grab.o&&grab.o===picked){
      const p=hit(e.clientX,e.clientY);if(!p||!grab.from)return;
      if(grab.joint>=0){
        if(!held)on.joint(chosen=grab.joint);held||={was:picked,o:{...picked},bent:true};
        held.o.bend=BEND.pull(picked.bend,grab.joint,p.s-grab.from.s,p.x-grab.from.x);on.hold(held.o,!clash(park,held.o,held.was));stir();return;
      }
      if(!held)held={was:picked,o:{...picked},off:{s:grab.from.s-picked.s,x:grab.from.x-picked.x}};
      const top=HILLS[park.hill].finish-34-reach(picked).long;
      held.o.s=clamp(Math.round(p.s-held.off.s),topOf(park.hill),Math.max(topOf(park.hill),top));held.o.x=pieceOf(picked).alone?0:clamp(Math.round((p.x-held.off.x)*2)/2,-SIDE,SIDE);
      on.hold(held.o,!clash(park,held.o,held.was));stir();return;
    }
    const b=canvas.getBoundingClientRect(), k=2*now.far*Math.tan(cam.fov*Math.PI/360)/b.height, dx=(e.clientX-grab.x)*k, dy=(e.clientY-grab.y)*k/Math.sin(Math.max(.3,now.up)), c=Math.cos(at.turn), n=Math.sin(at.turn);
    grab.x=e.clientX;grab.y=e.clientY;at.s+=dy*c+dx*n;at.x+=dx*c-dy*n;inside();stir();
  }
  function letGo(back){const h=held;held=null;if(h&&!back)on.drop(h.was,h.o,!clash(park,h.o,h.was));stir();}
  function up(e){
    if(!fingers.delete(e.pointerId)||!on)return;
    if(held)letGo(e.type==='pointercancel');
    else if(grab?.still&&!grab.two&&e.type==='pointerup')grab.joint>=0?on.joint(chosen=grab.joint):on.pick(grab.o);
    grab=null;
  }
  function wheel(e){if(!on)return;e.preventDefault();if(e.ctrlKey||!e.shiftKey)at.far=clamp(at.far*Math.exp(clamp(e.deltaY,-80,80)*.003),14,150);else at.turn=clamp(at.turn+e.deltaY*.003,-1.4,1.4);stir();}
  canvas.addEventListener('pointerdown',down);canvas.addEventListener('pointermove',move);for(const n of ['pointerup','pointercancel'])canvas.addEventListener(n,up);
  canvas.addEventListener('wheel',wheel,{passive:false});canvas.addEventListener('contextmenu',e=>{if(on)e.preventDefault();});
  const inside=()=>{const h=HILLS[park.hill];at.s=clamp(at.s,20,h.finish);at.x=clamp(at.x,-30,30);};
  const stir=()=>{moved=true;again();};
  return {
    get on(){return !!on;}, get at(){return now;}, get holding(){return !!held;}, pace:(c,s)=>speeds(c)(s),
    /* `ui` hears what your finger does: pick(item or null), hold(where it is now, fits), drop(item, where, fits). */
    open(ui,p){on=ui;park=p;scene.add(group);picked=held=null;speed=drawArcs();Object.assign(at,{s:p.items.length?Math.min(...p.items.map(o=>o.s))+20:90,x:0,far:46,up:.62,turn:0});Object.assign(now,at);},
    close(){on=park=picked=held=grab=null;drawBalls(null);fingers.clear();if(body){clear(body.mesh);body=null;}arcs.forEach(clear);arcs=[];drawLine(null);group.removeFromParent();},
    // How the park scores now, and its best line on the snow (null takes the line away).
    score:()=>scoreOf(course()), line(l){drawLine(l);stir();},
    // The park changed and the hill has been built again.
    set(p,o){park=p;picked=o;held=null;speed=drawArcs();stir();},
    pick(o){picked=o;stir();},
    // Which section of a bent rail the buttons are about.
    joint(i){chosen=i;stir();},
    // `low` is how much of the bottom of the screen the buttons cover, when the piece must stay in sight.
    look(o,low){const r=reach(o);if(low){at.far=Math.max(20,r.long*1.15+5);at.s=o.s+r.long*.55-at.far*.95*low;at.x=o.x;at.up=.85;at.turn=0;inside();return stir();}at.s=o.s+r.long*.4;at.x=o.x*.5;at.far=Math.max(at.far,Math.min(110,r.long*1.05+14));inside();stir();},
    go(s){at.s=s;inside();stir();}, zoom(k){at.far=clamp(at.far*k,14,150);stir();},
    // From above, from the side a rider comes, or along the hill from the side.
    turn(){const views=[[.62,0],[1.4,0],[.24,1.3],[.2,0]], i=views.findIndex(([u,t])=>Math.abs(u-at.up)<.06&&Math.abs(t-at.turn)<.06);[at.up,at.turn]=views[(i+1)%views.length];stir();},
    // The size of a new jump that lands well at the speed you have there. Its usual size when none does.
    suit(o){
      if(pieceOf(o).group!=='Jumps')return o.size;const n=pieceOf(o).sizes.length;
      for(const size of [0,-1,1,-2,2,-3,3,-4,4].map(d=>o.size+d)){
        const q={...o,size};if(size<0||size>=n||clash(park,q))continue;const c=makeCourse(ownRun(encode({...park,items:[...park.items,q]}))), f=c.features.find(f=>f.kind==='jump'&&f.s===q.s&&f.x===q.x);
        if(f&&testJump(c,f,false,speeds(c)).says==='good')return size;
      }
      return o.size;
    },
    // What to say about a piece: how fast you get there, and for a jump how it lands.
    tell(o){const t=tests.get(o.s+','+(pieceOf(o).alone?0:o.x));return {speed:t?t.speed:speed(o.s),says:t?.says||'',air:t?.air||0};},
    // Moves the camera. True while it still has somewhere to go.
    frame(dt){
      const c=course();if(!park)return false;if(arcRun!==c)speed=drawArcs();const k=moved&&!dt?1:1-Math.exp(-dt*10);let go=0;for(const n in at){const d=(at[n]-now[n])*k;now[n]+=d;go+=Math.abs(at[n]-now[n]);}
      const y=c.height(now.s,now.x), e=now.up, f=now.far;
      v.set(c.centre(now.s)+now.x+Math.sin(now.turn)*f*Math.cos(e),y+Math.sin(e)*f+f*.12,now.s-Math.cos(now.turn)*f*Math.cos(e));
      v.y=Math.max(v.y,c.height(v.z,v.x-c.centre(v.z))+2);cam.position.copy(v);cam.up.set(0,1,0);cam.lookAt(c.centre(now.s)+now.x,y,now.s);
      const o=held?.o||picked;if(o)lay(o,!held);else if(body)body.mesh.visible=false;drawBalls(o,!held);
      if(held&&!held.bent){const i=[...fingers.values()][0], b=canvas.getBoundingClientRect(), edge=b.height*.14;if(i&&dt){if(i.y<b.top+edge)at.s+=dt*22;else if(i.y>b.bottom-edge*1.6)at.s-=dt*22;inside();}}
      moved=false;return go>.02;
    }
  };
}
