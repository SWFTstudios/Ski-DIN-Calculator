/* Ghosts: a line someone really rode, small enough to send as a link, and drawn riding beside you with its path on the snow.
   A saved line is made of the same moves friends send each other live (net.js), fifteen a second, squeezed to well under 1 KB a second.
   The file: "STG1", the length of the text part, the text part (JSON), then the numbers one column at a time. src/ghosts.js checks and rewrites the text part. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {LAYOUT,pack,blend,far} from './net.js';
import {grabIds,makeRider} from './rider.js';
import {spawn,animateRide} from './freeride.js';
import {makePlayer} from './replay.js';
export const HZ=15, MOST=300*HZ+2;
const VERSION=1, N=LAYOUT.length, C=Object.fromEntries(LAYOUT.map((k,i)=>[k,i]));
// How finely each number is kept. Places to 4 mm, whole numbers whole, and everything else (angles, bends) to a thousandth.
const WHOLE=/^(bits|rail|points|lost|hold\d|joint_\w+)$/, PLACE=/^(s|x|y|leg\d)$/;
const fine=k=>WHOLE.test(k)?1:PLACE.test(k)?.004:k==='time'?.01:1/1024;
const known=m=>Object.assign(new Error(m),{known:true}), bad=()=>{throw known('This line can’t be opened.');};

/* ---------- a line as a file ---------- */
function squeeze(list,twice){ // the changes, or for places the changes of the changes, as short numbers. A run of zeros is a zero and how many
  const out=[], put=v=>{while(v>127){out.push(v%128+128);v=Math.floor(v/128);}out.push(v);};
  let a=0,d=0,none=0;const end=()=>{if(none){out.push(0);put(none);none=0;}};
  for(const v of list){const step=v-a,q=twice?step-d:step;a=v;d=step;if(!q){none++;continue;}end();put(q>0?q*2:-q*2-1);}
  end();return out;
}
function spread(bytes,at,n,twice,each){
  const get=()=>{let v=0,k=1;for(let i=0;i<7;i++){const b=bytes[at++];if(b===undefined)bad();v+=(b&127)*k;if(b<128)return v;k*=128;}return bad();};
  let a=0,d=0;
  for(let i=0;i<n;){const v=get();let many=1,q=0;if(v)q=v%2?-(v+1)/2:v/2;else{many=get();if(!many||many>n-i)bad();}
    while(many--){d=twice?d+q:q;a+=d;each(i++,a);}}
  return at;
}
/* A recorded take (replay.js) as a file. `card` is what your friend sees: name, sport, stance and clothes. */
export function makeLine(take,course,card){
  const read=makePlayer(take.me), p=spawn(course,0,0), n=Math.min(MOST,Math.floor(take.length*HZ)+1), rows=[], rails={};
  p.board=(take.rider?.sport||card.sport)==='board';
  for(let i=0;i<n;i++){read(p,i/HZ,course);p.board=(take.rider?.sport||card.sport)==='board';rows.push(new Float32Array(pack(p,course,i/HZ)));if(p.rail)rails[(course.grinds||course.features).indexOf(p.rail)]=[p.rail.s,p.rail.x];}
  const cols=LAYOUT.slice(1), body=cols.flatMap(k=>{const c=C[k],f=fine(k);return squeeze(rows.map(r=>Math.round(r[c]/f)),PLACE.test(k));});
  const words=new TextEncoder().encode(JSON.stringify({v:VERSION,hz:HZ,n,cols,grabs:grabIds(p.board),rails,run:take.run,points:Math.round(p.points)||0,top:+take.top.toFixed(1),...card,sport:p.board?'board':'ski',goofy:!!take.rider?.goofy,poles:!!take.rider?.poles&&!p.board}));
  const out=new Uint8Array(8+words.length+body.length);out.set([83,84,71,49]);new DataView(out.buffer).setUint32(4,words.length);out.set(words,8);out.set(body,8+words.length);
  return out.buffer;
}
export function openLine(buffer){
  const b=new Uint8Array(buffer), words=b.length>8&&String.fromCharCode(...b.subarray(0,4))==='STG1'?new DataView(buffer).getUint32(4):0;
  if(!words||words>16384||8+words>b.length)bad();
  let h;try{h=JSON.parse(new TextDecoder().decode(b.subarray(8,8+words)));}catch{bad();}
  if(h?.v>VERSION)throw known('This line was made in a newer STEEZ!. Reload the page and try again.');
  const {n,hz,cols,grabs}=h||{};
  if(!Number.isInteger(n)||n<2||n>MOST||hz!==HZ||!Array.isArray(cols)||cols.length>200||!Array.isArray(grabs))bad();
  const data=new Float32Array(n*N), ids=grabIds(h.sport==='board');let at=8+words;
  for(let i=0;i<n;i++)for(let k=0;k<4;k++)data[i*N+C['hold'+k]]=-1;
  for(const k of ['pinL','pinR'])if(!cols.includes(k))for(let i=0;i<n;i++)data[i*N+C[k]]=-9; // lines from before poles stayed planted: no tip in the snow
  for(const k of cols){const c=C[k],f=fine(String(k)),hold=/^hold\d$/.test(k);at=spread(b,at,n,PLACE.test(k),(i,v)=>{if(c>0)data[i*N+c]=hold?ids.indexOf(grabs[v]):v*f;});}
  for(let i=0;i<n;i++)data[i*N]=i/hz;
  for(const v of data)if(!Number.isFinite(v)||Math.abs(v)>1.7e7)bad();
  return {...h,length:(n-1)/hz,frames:Array.from({length:n},(_,i)=>data.subarray(i*N,i*N+N))};
}

/* ---------- where it can be shown ---------- */
const turnsIn=run=>{const [root,...t]=run.split('~'),out=[];for(let i=0;i<t.length;i+=3)out.push(t.slice(i,i+3).join('~'));return {root,turns:out};};
// How far down two runs are the same hill: all the way, up to where one of them turns off, or not at all.
export function sharedUntil(a,b){
  const A=turnsIn(a),B=turnsIn(b);if(A.root!==B.root)return 0;
  let i=0;while(i<A.turns.length&&A.turns[i]===B.turns[i])i++;
  const cut=[A.turns[i],B.turns[i]].filter(Boolean).map(t=>parseFloat(t));return cut.length?Math.min(...cut)-40:Infinity;
}
/* Lay a line on this mountain. Gives back the frames that belong on it, with rails found by where they stand, or null if the hill has changed
   since it was ridden or the numbers make no sense. */
export function layLine(line,course,run){
  const until=sharedUntil(line.run,run), map=new Map(Object.entries(line.rails||{}).map(([i,r])=>[+i,Array.isArray(r)?course.features.findIndex(f=>f.kind==='rail'&&Math.abs(f.s-r[0])<.1&&Math.abs(f.x-r[1])<.1):-1])), frames=[];
  let off=0,on=0;
  for(const a of line.frames){
    const s=a[C.s],x=a[C.x];if(s>until)break;
    if(s<-50||s>course.finish+400||Math.abs(x)>(course.wide||200)||Math.abs(a[C.v])>80||Math.abs(a[C.y]-course.height(s,x))>80)return null;
    if(a[C.bits]&1<<20&&a[C.rail]<0){on++;if(Math.abs(a[C.y]-course.height(s,x))>.6)off++;}
    const f=a.slice();if(f[C.rail]>=0)f[C.rail]=map.get(f[C.rail])??-1;frames.push(f);
  }
  return frames.length<HZ||off>on*.1?null:frames;
}

/* ---------- on the mountain ---------- */
export const TINTS=['#4fd8ff','#ff8be0','#b69cff','#ffc55c','#6dffa6'];
const REST=2, NEAR=22; // seconds a ghost stands at the end, and how close to where they dropped in counts as there
// See-through, with brighter edges, so the shape reads against snow without hiding what is behind.
function mist(colour){
  const m=new THREE.MeshLambertMaterial({color:colour,emissive:colour,emissiveIntensity:.35,transparent:true,opacity:1});
  m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','float rim=pow(1.-abs(dot(normalize(vViewPosition),normal)),1.6);outgoingLight=mix(outgoingLight*.8,diffuse*1.25,rim);diffuseColor.a=.34+.56*rim;\n#include <opaque_fragment>');};
  return m;
}
// Their path as one flat ribbon: bright where they were on the snow, thin where they were in the air.
export function makePath(frames,course,ground,colour){
  const at=[], pos=[], col=[], idx=[], c=new THREE.Color(colour);
  for(const a of frames){const s=a[C.s],x=a[C.x],snow=!!(a[C.bits]&1<<20)&&a[C.rail]<0,q=[course.centre(s)+x,snow?Math.max(a[C.y],ground(s,x))+.05:a[C.y]+.03,s,snow],l=at.at(-1);if(!l||Math.hypot(q[0]-l[0],q[1]-l[1],q[2]-l[2])>.5)at.push(q);}
  at.forEach((q,i)=>{
    const a=at[Math.max(0,i-1)],b=at[Math.min(at.length-1,i+1)],dx=b[0]-a[0],dz=b[2]-a[2],l=Math.hypot(dx,dz)||1,w=q[3]?.13:.045,ox=dz/l*w,oz=-dx/l*w;
    // Each side sits on the snow under it, so the ribbon doesn't sink into a slope that falls away sideways.
    const y=(x,z)=>q[3]?Math.max(q[1],ground(z,x-course.centre(z))+.05):q[1];
    pos.push(q[0]+ox,y(q[0]+ox,q[2]+oz),q[2]+oz,q[0]-ox,y(q[0]-ox,q[2]-oz),q[2]-oz);for(let k=0;k<2;k++)col.push(c.r,c.g,c.b,q[3]?.8:.5);
    if(i&&Math.hypot(q[0]-at[i-1][0],q[2]-at[i-1][2])<8){const n=i*2;idx.push(n-2,n,n-1,n-1,n,n+1);}
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,4));g.setIndex(idx);
  const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}));m.frustumCulled=false;m.renderOrder=1;return m;
}
/* The ghosts in the scene. `world` is {scene, cam, P, course(), ground(s,x), run()}. A ghost goes when you go, so you ride against them from the
   top. Drop in part way down and they pass that spot as you leave it. In free roam they wait where they dropped in and go when you do. */
export function makeGhosts(world){
  const all=new Map(), {scene,cam,P}=world;let was='',time=0,shown=true;
  const drop=g=>{g.path?.removeFromParent();g.path?.geometry.dispose();g.path?.material.dispose();g.path=g.frames=null;};
  const gone=g=>{drop(g);if(g.r){g.r.root.removeFromParent();g.r.dispose();g.tint.dispose();g.r=null;}if(g.el)g.el.hidden=true;};
  function lay(g){
    drop(g);const course=world.course();g.changed=false;if(!sharedUntil(g.line.run,world.run()))return;
    g.frames=layLine(g.line,course,world.run());g.changed=!g.frames;if(!g.frames)return;
    g.path=makePath(g.frames,course,world.ground,g.colour);scene.add(g.path);
  }
  const wait=g=>{g.t=null;g.over=0;};
  // When they first came past this far down.
  const passed=(g,s)=>{const i=g.frames.findIndex(a=>a[C.s]>=s);return i<0?null:i/HZ;};
  function body(g){
    if(g.r)return;const r=g.r=makeRider({...g.o,lite:true});g.tint=mist(g.colour);
    r.root.traverse(o=>{if(o.isMesh){o.material=g.tint;o.castShadow=o.receiveShadow=false;}});r.root.visible=false;scene.add(r.root);
    g.p=spawn(world.course(),0,0);g.p.board=r.board;g.p.goofy=!!g.o.goofy;g.fresh=true;
  }
  function go(g,dt,course){
    const f=g.frames[0], open=!!course.open, gap=Math.hypot(P.s-f[C.s],P.x-f[C.x]);
    if(g.t===null){
      if(open?gap<NEAR&&P.v>.5:P.going&&!P.done&&P.s>=f[C.s]-3){const at=open?0:P.s<f[C.s]+6?0:passed(g,P.s);if(at===null)g.over=REST;g.t=at??0;g.fresh=true;}
    }else if(open&&gap<NEAR&&P.v<.5&&g.t>4){wait(g);g.fresh=true;}
    else if(g.t<(g.frames.length-1)/HZ)g.t+=dt;else g.over+=dt;
  }
  return {
    // [{id, name, colour, el, line, o}]: `line` from openLine, `o` the rider to draw, `el` the name over their head.
    set(list){
      const keep=new Set(list.map(g=>g.id));for(const [id,g] of all)if(!keep.has(id)){gone(g);all.delete(id);}
      for(const g of list){const old=all.get(g.id);if(old){if(old.colour!==g.colour){old.colour=g.colour;gone(old);lay(old);}continue;}const n={...g,t:null,over:0,r:null,gap:1e9};all.set(g.id,n);lay(n);}
    },
    step(dt,most){
      const course=world.course(), run=world.run(), here=[];
      if(run!==was){was=run;all.forEach(lay);}
      if(P.time<time||P.time===0&&!course.open)all.forEach(g=>{if(g.t!==null){wait(g);g.fresh=true;}});
      time=P.time;
      for(const g of all.values()){g.gap=1e9;if(!g.frames){if(g.r)g.r.root.visible=false;continue;}go(g,dt,course);const a=g.frames[Math.min(g.frames.length-1,Math.floor((g.t||0)*HZ))];if(g.over<REST)g.gap=Math.hypot(a[C.s]-P.s,a[C.x]-P.x);here.push(g);}
      let made=false;
      here.sort((a,b)=>a.gap-b.gap).forEach((g,i)=>{
        const near=i<most&&g.gap<160;
        if(near&&!g.r){if(made)return;body(g);made=true;} // one new rider a picture, so nothing stutters
        if(!g.r)return;g.r.root.visible=near;if(!near){g.fresh=true;return;}
        const at=Math.min(g.frames.length-1,(g.t||0)*HZ), k=Math.floor(at), a=g.frames[k], b=g.frames[Math.min(k+1,g.frames.length-1)], u=at-k;
        if(far(a,b))blend(g.p,u<.5?a:b,u<.5?a:b,0,course);else blend(g.p,a,b,u,course);
        if(g.bare!==g.p.foot){g.bare=g.p.foot;g.r.equip(!g.p.foot);}
        if(g.fresh)g.r.moved=null;animateRide(g.p,g.r,course);if(g.fresh){g.r.rest();g.fresh=false;}
        if(g.r.root.position.distanceTo(cam.position)<2.2)g.r.root.visible=false; // never fills the picture
      });
      return here;
    },
    show(on){if(on===shown&&on)return;shown=on;for(const g of all.values()){if(g.path)g.path.visible=on;if(!on){if(g.r)g.r.root.visible=false;if(g.el)g.el.hidden=true;}}},
    // Where they dropped in, to start there yourself.
    start(id){const f=all.get(id)?.frames?.[0];return f?{s:f[C.s],x:f[C.x],base:f[C.base]}:null;},
    state(id){const g=all.get(id);return g?{here:!!g.frames,changed:!!g.changed,t:g.t,gap:g.gap,drawn:!!g.r?.root.visible}:null;},
    get list(){return [...all.values()];}, get here(){return [...all.values()].some(g=>g.frames);}
  };
}
