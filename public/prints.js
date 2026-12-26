/* Prints in the snow: boots, mittens, knees, and the dent you leave where you sat or fell. Each one is a small hollow of its own, pressed as
   deep as whatever made it went in, so on a groomed trail you see the sole and in powder a hole you could lose a boot in.
   It works the way the powder trench does (powder.js): the hollow is drawn first, then an unseen lid over it keeps the hill from covering it. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, ease=t=>{t=clamp(t);return t*t*(3-2*t);};
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n);}, wrap=a=>a-Math.round(a/6.2832)*6.2832;
const MOST=150, S=20, RINGS=7, V=S*RINGS+2, TRIS=((RINGS-1)*2+1)*S;

/* What makes a print: half its width and length in metres, and where its sole is in the picture (soleMap in mountain.js), if it has one. */
export const KINDS={
  ski:{w:.056,l:.165,sole:0}, board:{w:.062,l:.16,sole:.4}, hand:{w:.062,l:.095}, knee:{w:.07,l:.1}, seat:{w:.2,l:.17}, side:{w:.23,l:.46}
};
// The outline of each kind, walked round from the front: [across, ahead] as shares of its half size.
const round=(a,k)=>{const s=Math.sin(a), c=Math.cos(a);return [Math.sign(s)*Math.abs(s)**k,Math.sign(c)*Math.abs(c)**k];};
const LINE=Object.fromEntries(Object.keys(KINDS).map(kind=>[kind,Array.from({length:S},(_,i)=>{
  const a=i/S*2*Math.PI, boot=kind==='ski'||kind==='board';let [x,z]=round(a,boot?.62:.9);
  if(boot)x*=(1-.2*Math.exp(-(((z+.12)/.3)**2)))*(z<0?.9:1); // narrow at the arch, and the heel narrower than the toes
  if(kind==='hand'){x*=.82+.18*z;if(i===4||i===5)x*=1.5;}   // the thumb
  return [x,z];
})]));

/* Where a triangle of the drawn hill is at x,z. The hill is worked out as a smooth shape but drawn in half metre steps, and a print two
   centimetres deep has to sit on what is drawn. a, b are one row of the grid, c, d the next; the square is cut from b to c. */
export function onSquare(pos,a,b,c,d,x,z){
  const on=(p,q,r)=>{const px=pos[p*3],pz=pos[p*3+2],ux=pos[q*3]-px,uz=pos[q*3+2]-pz,vx=pos[r*3]-px,vz=pos[r*3+2]-pz,n=ux*vz-uz*vx||1e-9,s=((x-px)*vz-(z-pz)*vx)/n,t=(ux*(z-pz)-uz*(x-px))/n;return [s,t,pos[p*3+1]+s*(pos[q*3+1]-pos[p*3+1])+t*(pos[r*3+1]-pos[p*3+1])];};
  const [s,t,y]=on(a,b,c);return s+t<=1?y:on(d,c,b)[2];
}

/* `top(x,z)` is the height of the snow you see, `sun` the way to the sun. */
export function makePrints(scene,material,top,sun){
  const N=MOST*V, pos=new Float32Array(N*3), nor=new Float32Array(N*3), col=new Float32Array(N*3), uv=new Float32Array(N*2), soft=new Float32Array(N).fill(.3);
  const at={position:new THREE.BufferAttribute(pos,3),normal:new THREE.BufferAttribute(nor,3),color:new THREE.BufferAttribute(col,3),uv:new THREE.BufferAttribute(uv,2),soft:new THREE.BufferAttribute(soft,1)};
  const one=[], lids=[];for(let r=0;r<RINGS-1;r++)for(let j=0;j<S;j++){const a=r*S+j,b=r*S+(j+1)%S;one.push(a,b,a+S,b,b+S,a+S);}
  for(let j=0;j<S;j++){one.push((RINGS-1)*S+j,(RINGS-1)*S+(j+1)%S,S*RINGS);lids.push(2*S+j,S*RINGS+1,2*S+(j+1)%S);}
  const all=(list)=>{const o=new Uint32Array(MOST*list.length);for(let i=0;i<MOST;i++)for(let k=0;k<list.length;k++)o[i*list.length+k]=list[k]+i*V;return new THREE.BufferAttribute(o,1);};
  const shape=(list,m,order)=>{const g=new THREE.BufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(all(list));g.setDrawRange(0,0);const o=new THREE.Mesh(g,m);o.frustumCulled=false;o.renderOrder=order;scene.add(o);return o;};
  const cut=shape(one,material,0), lid=shape(lids,new THREE.MeshBasicMaterial({colorWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}),1);cut.receiveShadow=true;
  const made=Array(MOST).fill(null);let next=0, used=0, tint=null, aged=0, turn=0;
  // How far out and how high each ring is: tucked under the hill, the snow pushed up round the edge, the edge, the wall and the floor.
  function draw(i){
    const o=made[i], K=KINDS[o.kind], line=LINE[o.kind], {x,z,d}=o, c=Math.cos(o.yaw), n=Math.sin(o.yaw), deep=clamp((d-.04)/.12), flat_=o.kind==='seat'||o.kind==='side', pile=mix(flat_?.002:.005,.05,deep)*(o.pile??1)*Math.min(1,d/.02), wide=mix(flat_?.09:.015,.07,deep), k0=i*V, light=tint?.(z,x);
    // A leg goes in and out at a slant, so a deep hole is longer at the top than the boot is, and longest in front where the toe was dragged out.
    const pull=o.kind==='ski'||o.kind==='board'?deep*d*.34:0, rough=deep*Math.min(.05,d*.13), sole=K.sole;
    for(let r=0;r<RINGS;r++)for(let j=0;j<S;j++){
      const [lx,lz]=line[j], len=Math.hypot(lx,lz)||1, g=hash(o.n+j,r)-.5, slow=hash(o.n,j>>1)-.5;
      const out=[wide*2.1,wide*1.15,wide*.45,0,-mix(.004,.012,deep),-mix(.009,.03,deep),0][r], k=r===6?.55:1, up=r<3?1:r===3?.9:r===4?.5:0;
      const a=(lx*K.w+lx/len*(out+(r<5?rough*(slow*1.6+g*.8):0)))*k, b=(lz*K.l+lz/len*(out+(r<5?rough*(slow*1.6+g*.8):0)))*k+(lz>0?pull*1.25:-pull)*Math.abs(lz)*up;
      const px=x+a*c+b*n, pz=z-a*n+b*c, h=r===0?-.03-.02*deep:r===1?pile*(.4+.5*slow):r===2?pile*(1+.9*slow+.4*g):r===3?pile*.35:r===4?-d*(.5+.2*g*deep):-d*(1+.06*g*deep), v=k0+r*S+j;
      put(v,px,(r<5?top(px,pz):o.y0+(px-x)*o.gx+(pz-z)*o.gz)+h,pz);
      // The deeper, the less sky and sun get in: blue grey at the bottom, white on the rim.
      const size=(K.w+K.l)/2, toSun=(lx*(c*sun.x-n*sun.z)+lz*(n*sun.x+c*sun.z))/len, tall=sun.y/Math.max(.2,Math.hypot(sun.x,sun.z)), rim=size*(1-toSun*(r<6?1:.55)), lit=r<3?1:ease((rim*tall+h)/(.012+d*.3)+.55), sky=r<3?1:1-clamp(-h/size*.42,0,.42)-(d<.06&&r>4?.07:0);
      shade(v,mix(.66,1,lit)*sky,sky*lit,light);
      // The sole is printed on the floor. Everywhere else the picture is blank.
      const flat=sole===undefined||deep>.5||r<4;uv[v*2]=flat?.9:sole+.2+lx*k*.185;uv[v*2+1]=flat?.5:.5+lz*k*.47;
    }
    const f=k0+S*RINGS;put(f,x,o.y0-d,z);shade(f,...(()=>{const s=1-clamp(d/((K.w+K.l)/2)*.42,0,.42)-(d<.06?.07:0), l=ease(((K.w+K.l)/2*sun.y/Math.hypot(sun.x,sun.z)-d)/(.012+d*.3)+.55);return [mix(.66,1,l)*s,s*l];})(),light);uv[f*2]=sole===undefined||deep>.5?.9:sole+.2;uv[f*2+1]=.5;
    put(f+1,x,o.y0+pile*1.3,z);
    // Smooth slopes across the rings, from the triangles themselves.
    nor.fill(0,k0*3,(k0+V)*3);for(let q=0;q<one.length;q+=3){const a=(k0+one[q])*3,b=(k0+one[q+1])*3,e=(k0+one[q+2])*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[e]-pos[a],vy=pos[e+1]-pos[a+1],vz=pos[e+2]-pos[a+2];
      let X=uy*vz-uz*vy,Y=uz*vx-ux*vz,Z=ux*vy-uy*vx;if(Y<0){X=-X;Y=-Y;Z=-Z;}for(const p of [a,b,e]){nor[p]+=X;nor[p+1]+=Y;nor[p+2]+=Z;}}
    for(let v=k0;v<k0+V;v++){const l=Math.hypot(nor[v*3],nor[v*3+1],nor[v*3+2]);if(l<1e-12){nor[v*3+1]=1;continue;}nor[v*3]/=l;nor[v*3+1]/=l;nor[v*3+2]/=l;}
    for(const k in at)if(k!=='soft'){const t=at[k];if(t.updateRanges.length>20)t.clearUpdateRanges(),t.whole=true;else if(!t.whole)t.addUpdateRange(k0*t.itemSize,V*t.itemSize);t.needsUpdate=true;}
  }
  cut.onAfterRender=()=>{for(const k in at)at[k].whole=false;};
  const put=(v,x,y,z)=>{pos[v*3]=x;pos[v*3+1]=y;pos[v*3+2]=z;}, shade=(v,m,b,t)=>{col[v*3]=m*mix(.87,.985,b)*(t?.[0]??1);col[v*3+1]=m*mix(.94,.99,b)*(t?.[1]??1);col[v*3+2]=Math.min(1,m*1.03)*(t?.[2]??1);};
  function press(kind,x,z,yaw,d,pile){
    const i=next;next=(next+1)%MOST;used=Math.max(used,i+1);const e=.12, o=made[i]={kind,x,z,yaw,d,pile,n:Math.random()*999|0,y0:top(x,z),gx:(top(x+e,z)-top(x-e,z))/2/e,gz:(top(x,z+e)-top(x,z-e))/2/e};
    cut.geometry.setDrawRange(0,used*TRIS*3);lid.geometry.setDrawRange(0,used*S*3);draw(i);return {i,o};
  }
  const deeper=(p,d)=>{if(made[p.i]===p.o){p.o.d=d;draw(p.i);}};
  return {
    /* One part of a rider, once a picture. `own` remembers what each part is standing in, by `id`. The part is at x,z with its underside at y,
       turned to `yaw`. `least` is how far it has to be in before it counts. Gives how far it has just gone in, in metres, so snow can fly. */
    touch(own,id,kind,x,y,z,yaw,dt,{least=.004,most=.6,firm=.02}={}){
      const was=own[id], snow=top(x,z), d=snow-y, v=was&&dt>0?Math.hypot(x-was.x,z-was.z)/dt:9, now=own[id]={x,z,print:was?.print,y};
      if(d<least){const p=was?.print;now.print=null;if(!p)return 0;const held=made[p.i]===p.o?p.o.d:0;settle(p);return -held;}
      const depth=clamp(Math.max(d,firm),0,most), p=now.print&&made[now.print.i]===now.print.o?now.print:null, far=p?Math.hypot(x-p.o.x,z-p.o.z):9;
      if(p&&far<KINDS[kind].l*.8&&Math.abs(wrap(yaw-p.o.yaw))<.6){const more=depth-p.o.d;if(more>.008){deeper(p,depth);return more;}return 0;}
      if(v>.8)return 0; // still sliding: it hasn't been put down yet
      if(p)settle(p);now.print=press(kind,x,z,yaw,depth);return depth;
    },
    // Snowfall slowly fills what is there. `fall` is 0 to 1.
    age(dt,fall=0){if(!fall||!used)return;aged+=dt*fall;for(;aged>.05;aged-=.05){turn=(turn+1)%used;const o=made[turn];if(!o||o.d<.004)continue;o.d*=.985;o.pile=(o.pile??1)*.985;draw(turn);}},
    get count(){return made.filter(Boolean).length;}, made, light(f){tint=f;}, show(on){cut.visible=lid.visible=on;},
    clear(){made.fill(null);next=used=0;cut.geometry.setDrawRange(0,0);lid.geometry.setDrawRange(0,0);},
    dispose(){for(const o of [cut,lid]){o.removeFromParent();o.geometry.dispose();}lid.material.dispose();}
  };
  // Once the boot is out, a little snow slides back in off the walls.
  function settle(p){if(made[p.i]===p.o&&p.o.d>.08)deeper(p,p.o.d*.86);}
}
