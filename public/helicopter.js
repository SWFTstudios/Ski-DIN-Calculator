/* The SWFT SNOW helicopter: our own machine, sized like the light single-engine ones that fly skiers in the Alps and in Alaska. The numbers are
   metres. It points along +z, its left side is +x, and 0 is the bottom of the skids. The sliding door on the left is open.
   Everything is drawn here, the paint included, so there is no file to load and nothing to license. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
export const HELI={rotor:5.35,floor:.98,door:.93,sill:[.93,.98,-.1],long:10.9,rpm:394};
const INK='#14191d', LIME='#ceff29', clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), ease=t=>{t=clamp(t);return t*t*(3-2*t);};
/* The body, nose to tail, as slices: [z, middle height, half width, up from the middle, down from the middle, how square]. */
const HULL=[
  [3.02,1.42,.03,.03,.03,2],[2.96,1.42,.24,.17,.17,2],[2.8,1.44,.46,.34,.3,2.1],[2.5,1.5,.68,.6,.46,2.3],[2.1,1.58,.83,.86,.6,2.5],[1.65,1.66,.91,1.02,.7,2.8],
  [1.2,1.7,.935,1.06,.74,3],[.9,1.7,.94,1.07,.74,3.1],[.5,1.7,.94,1.07,.74,3.1],[.15,1.7,.94,1.07,.74,3.1],[-.25,1.7,.94,1.07,.74,3.1],[-.62,1.7,.94,1.06,.74,3.1],
  [-.95,1.72,.92,1.02,.74,3],[-1.35,1.78,.84,.93,.7,2.7],[-1.8,1.9,.68,.78,.6,2.4],[-2.3,2.04,.46,.56,.42,2.2],[-2.8,2.12,.31,.36,.28,2],[-3.6,2.18,.24,.26,.22,2],[-5,2.27,.18,.19,.17,2],[-6.5,2.37,.13,.14,.13,2],[-7.1,2.41,.1,.11,.1,2]
];
const SIDES=40, DOOR=[.9,-.95]; // the doorway runs between these two slices
const slice=([,y,w,up,down,q],a)=>{const c=Math.cos(a), s=Math.sin(a), f=v=>Math.sign(v)*Math.abs(v)**(2/q);return [w*f(c),y+(s>0?up:down)*f(s)];};
// 0 is the left side, a quarter turn is the roof. The door is cut from the cabin floor to just under the roof.
const open=(z,y,x)=>z<=DOOR[0]+.01&&z>=DOOR[1]-.01&&x>0&&y>.96&&y<2.5;

/* The paint: ink with a lime belly line that sweeps up to the tail, dark glass, door seams and rivets. u goes round the body, v from nose to tail. */
function paint(){
  const c=document.createElement('canvas');c.width=2048;c.height=1024;const x=c.getContext('2d'), Z=z=>(3.02-z)/10.12*2048, U=u=>u*1024; // across: nose to tail. down: round the body, from the left side over the roof
  x.fillStyle=INK;x.fillRect(0,0,2048,1024);
  const poly=(style,pts)=>{x.fillStyle=style;x.beginPath();pts.forEach(([z,u],i)=>x[i?'lineTo':'moveTo'](Z(z),U(u)));x.closePath();x.fill();};
  // Both flanks: the left one runs from u 0 down to .25 (roof) and 1 up to .75 (belly), the right one from .5.
  const flank=(f)=>{for(const m of [u=>(u+1)%1,u=>(.5-u+1)%1])f(m);};
  // Lime sweep. Drawn in pieces, because on the left the seam of the picture runs right along the middle of the side.
  const band=(from,to,lo,hi,style)=>{for(let z=from;z>to;z-=.02){const a=lo(z), b=hi(z);flank(m=>{for(let u=a;u<b;u+=.002){x.fillStyle=style;x.fillRect(Z(z),U(m(u)),4,3);}});}};
  band(2.9,-7,z=>z>-1?-.115:-.115+.12*ease((-1-z)/2.6),z=>z>-1?-.07+.02*(2.9-z)/3.9:-.05+.13*ease((-1-z)/2.6),LIME);
  band(2.7,-7,z=>z>-1?-.057+.02*(2.9-z)/3.9:-.037+.13*ease((-1-z)/2.6),z=>z>-1?-.051+.02*(2.9-z)/3.9:-.031+.13*ease((-1-z)/2.6),'#eef3f6');
  // Glass, with a sky in it that is light at the top and dark at the bottom.
  const sky=x.createLinearGradient(0,0,0,U(.25));sky.addColorStop(0,'#26323c');sky.addColorStop(.35,'#5f7f97');sky.addColorStop(.75,'#a9c6da');sky.addColorStop(1,'#33424e');
  const glass=(z0,z1,lo,hi,slant=0)=>flank(m=>{for(let z=z0;z>z1;z-=.008){const k=(z0-z)/(z0-z1), a=lo+slant*(1-ease(k*2.2)), b=hi-.02*Math.max(0,1-k*8)-.02*Math.max(0,1-(1-k)*8);for(let u=a;u<b;u+=.0015){const g=clamp((u-lo)/(hi-lo)), t=.5+.5*Math.sin(z*2.1+u*9);
    const l=g<.3?.14+.35*g:g<.85?.24+.42*(g-.3)+.12*t*g:.45-.8*(g-.85);x.fillStyle=`rgb(${l*165+8|0},${l*215+12|0},${l*255+16|0})`;x.fillRect(Z(z),U(m(u)),3,2);}}});
  glass(2.78,1.5,-.01,.2);glass(1.4,.98,.012,.165);glass(-1.02,-1.42,.03,.13);
  // The right side has its own door window. On the left that door stands open.
  for(let z=.8;z>-.85;z-=.008)for(let u=.012;u<.165;u+=.0015){const l=.2+.9*Math.max(0,u-.02)+.05*Math.sin(z*3+u*12);x.fillStyle=`rgb(${l*165+8|0},${l*215+12|0},${l*255+16|0})`;x.fillRect(Z(z),U(.5-u),3,2);}
  // Seams and rivets.
  x.fillStyle='rgba(0,0,0,.55)';for(const z of [1.45,.93,-.98,-1.5,-2.35,-3.6])x.fillRect(Z(z),0,3,1024);x.fillStyle='rgba(255,255,255,.1)';for(const z of [-1.55,-2.4,-3.65,-5])for(let u=0;u<1;u+=.012)x.fillRect(Z(z)+7,U(u),2,2);
  // The post down the middle of the windscreen.
  x.fillStyle='#0c1013';x.fillRect(Z(2.9),U(.25)-7,Z(1.5)-Z(2.9),14);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
// Words on a clear picture: the name down the tail, and the number under it.
function words(text,w,h,ink,font){const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);const x=c.getContext('2d');let z=c.height*.92;x.textAlign='center';x.textBaseline='middle';x.fillStyle=ink;do x.font=`italic 800 ${z}px ${font||"'Barlow Condensed',Saira,sans-serif"}`;while(x.measureText(text).width>980&&(z-=4)>8);x.fillText(text,512,c.height*.54);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;}

export function makeHelicopter(){
  const root=new THREE.Group(), all=[], keep=o=>(all.push(o),o);
  const M=(color,o={})=>keep(new THREE.MeshPhongMaterial({color,shininess:40,specular:'#39424a',...o}));
  const dark=M('#1b2126'), metal=M('#59636b',{shininess:70}), black=M('#0b0e10',{shininess:12}), inside=M('#2b3238',{side:THREE.DoubleSide,shininess:8}), lime=M(LIME), seat=M('#20262b',{shininess:6}), skin=M('#c79a7b'), white=M('#eef3f6');
  const add=(g,m,x=0,y=0,z=0,to=root)=>{const q=new THREE.Mesh(keep(g),m);q.position.set(x,y,z);q.castShadow=true;q.receiveShadow=true;to.add(q);return q;};
  const box=(w,h,d,m,x,y,z,to)=>add(new THREE.BoxGeometry(w,h,d),m,x,y,z,to);
  const tube=(pts,r,m,to)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)),false,'centripetal'),pts.length*8,r,8),m,0,0,0,to);
  /* the body */
  {
    const rows=[];for(let i=0;i<HULL.length-1;i++){const n=HULL[i][0]-HULL[i+1][0]>.6?3:1;for(let k=0;k<n;k++)rows.push(HULL[i].map((v,j)=>v+(HULL[i+1][j]-v)*k/n));}rows.push(HULL.at(-1));
    const pos=[], uv=[], idx=[], W=SIDES+1;
    for(const r of rows)for(let j=0;j<W;j++){const [x,y]=slice(r,j/SIDES*Math.PI*2);pos.push(x,y,r[0]);uv.push((3.02-r[0])/10.12,1-j/SIDES);}
    for(let i=0;i<rows.length-1;i++)for(let j=0;j<SIDES;j++){
      const a=i*W+j,b=a+1,c=a+W,d=c+1, mid=n=>(pos[a*3+n]+pos[b*3+n]+pos[c*3+n]+pos[d*3+n])/4;if(open(mid(2),mid(1),mid(0)))continue;idx.push(a,c,b,b,c,d);}
    const g=keep(new THREE.BufferGeometry());g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    // The seam runs down the left side, so both edges get the same light.
    const nn=g.attributes.normal;for(let i=0;i<rows.length;i++){const a=i*W,b=a+SIDES,v=new THREE.Vector3(nn.getX(a)+nn.getX(b),nn.getY(a)+nn.getY(b),nn.getZ(a)+nn.getZ(b)).normalize();nn.setXYZ(a,v.x,v.y,v.z);nn.setXYZ(b,v.x,v.y,v.z);}
    const skinned=keep(new THREE.MeshPhongMaterial({map:keep(paint()),shininess:85,specular:'#6b7780'})), hull=new THREE.Mesh(g,skinned);hull.castShadow=true;hull.receiveShadow=true;root.add(hull);
    const lining=new THREE.Mesh(g,keep(new THREE.MeshPhongMaterial({color:'#343c43',side:THREE.BackSide,shininess:4})));lining.scale.set(.985,.99,.995);lining.position.y=.017;root.add(lining);
  }
  /* the cabin you can see into */
  box(1.76,.05,2.2,black,0,.955,.05);box(1.5,1.3,.05,inside,0,1.65,-1);box(1.5,.12,.5,seat,-.05,1.36,-.7);box(1.5,.62,.1,seat,-.05,1.72,-.94);box(.06,1.3,.08,inside,-.05,1.62,.98);
  for(const x of [.42,-.42]){box(.5,.12,.5,seat,x,1.32,1.45);box(.5,.72,.1,seat,x,1.7,1.18);}box(1.3,.42,.3,black,0,1.35,2.3);
  // Door sill, the rail the door slides on, the door itself pushed back, and a handle to hold on to.
  box(.05,.05,1.9,metal,.925,.975,-.03);box(.04,.05,3,metal,.955,2.42,-.9);
  {const door=new THREE.Group();door.position.set(1.0,0,-1.95);root.add(door);const panel=box(.05,1.42,1.62,dark,0,1.72,0,door);panel.rotation.x=0;box(.056,.6,1.2,keep(new THREE.MeshPhongMaterial({color:'#51697a',shininess:120,specular:'#c8d8e4'})),0,2.02,.02,door);box(.058,.09,1.62,lime,0,1.24,0,door);}
  tube([[.86,1.2,.86],[.93,1.25,.86],[.93,1.95,.86],[.86,2,.86]],.018,lime);
  // The pilot, in a helmet, with a head that looks out for you.
  const pilot=new THREE.Group();pilot.position.set(-.42,1.38,1.46);root.add(pilot);
  add(new THREE.CapsuleGeometry(.17,.34,6,12),dark,0,.33,0,pilot);for(const s of [1,-1]){const arm=add(new THREE.CapsuleGeometry(.055,.4,4,8),dark,s*.22,.32,.17,pilot);arm.rotation.x=1.15;}
  const head=new THREE.Group();head.position.set(0,.74,.02);pilot.add(head);add(new THREE.SphereGeometry(.105,16,12),skin,0,-.02,.03,head);add(new THREE.SphereGeometry(.145,20,14,0,7,0,1.75),white,0,.02,0,head);const visor=add(new THREE.SphereGeometry(.148,20,8,Math.PI*1.15,Math.PI*.7,1.15,.62),black,0,.02,0,head);visor.rotation.y=Math.PI;
  /* engine, mast and exhaust */
  {const cowl=add(new THREE.CapsuleGeometry(.44,1.5,8,20),dark,0,2.86,-.72);cowl.rotation.x=Math.PI/2;cowl.scale.set(1,1,.62);const lip=add(new THREE.TorusGeometry(.26,.035,8,20),metal,0,2.88,.42);lip.scale.y=.6;add(new THREE.CircleGeometry(.25,20),black,0,2.88,.445).scale.y=.6;
   const ex=add(new THREE.CylinderGeometry(.15,.17,.55,16,1,true),keep(new THREE.MeshPhongMaterial({color:'#6b6259',side:THREE.DoubleSide,shininess:60})),0,2.82,-1.95);ex.rotation.x=Math.PI/2-.25;}
  add(new THREE.CylinderGeometry(.075,.13,.5,14),metal,0,3.25,0);
  /* tail: fin, tailplane and the small rotor on its right */
  const fin=(pts,m,x=0)=>{const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(...p))), g=new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.025,bevelThickness:.02,bevelSegments:2});g.rotateY(-Math.PI/2);return add(g,m,x+.035,0,0);};
  fin([[-6.5,2.42],[-7.15,3.62],[-7.55,3.62],[-7.2,2.36]],dark);fin([[-7.42,3.5],[-7.46,3.62],[-7.15,3.62],[-7.1,3.5]],lime);fin([[-6.55,2.32],[-7.2,1.48],[-7.42,1.48],[-7.1,2.36]],dark);
  {const w=box(2.5,.05,.42,dark,0,2.36,-5.55);w.receiveShadow=true;for(const s of [1,-1])box(.05,.34,.44,lime,s*1.25,2.36,-5.55);}
  const tail=new THREE.Group();tail.position.set(-.26,2.5,-7.02);root.add(tail);box(.2,.07,.07,metal,.1,0,0,tail);const small=new THREE.Group();tail.add(small);for(const r of [0,1])box(.02,1.8,.12,r?black:dark,0,0,0,small).visible=!r;
  const smear=(r,k)=>keep(new THREE.MeshBasicMaterial({map:keep(disc(k)),color:'#20262b',transparent:true,opacity:.55,depthWrite:false,side:THREE.DoubleSide}));
  const tailDisc=new THREE.Mesh(keep(new THREE.CircleGeometry(.93,40)),smear(.93,.1));tailDisc.rotation.y=Math.PI/2;tail.add(tailDisc);
  /* skids, and the basket for skis on the right */
  for(const s of [1,-1]){tube([[s*1.05,.32,2.5],[s*1.05,.12,2.28],[s*1.05,.045,1.95],[s*1.05,.045,0],[s*1.05,.045,-1.45]],.045,metal);for(const z of [1.3,-.75])tube([[s*.45,.98,z],[s*.8,.72,z],[s*1.0,.38,z],[s*1.05,.06,z]],.038,metal);}
  {const b=new THREE.Group();b.position.set(-1.16,.98,-.2);root.add(b);for(const y of [0,.32])for(const x of [.16,-.16]){const r=add(new THREE.CylinderGeometry(.014,.014,2.1,6),metal,x,y,0,b);r.rotation.x=Math.PI/2;}for(let i=0;i<8;i++)box(.34,.33,.012,metal,0,.16,-1.04+i*.297,b).scale.set(1,1,1);
   ['#ff6a3d','#7fd0ff',LIME,'#eef3f6'].forEach((c,i)=>{const k=box(.03,.09,1.75,M(c),-.1+i*.065,.12,.02,b);k.rotation.z=.2*(i%2?1:-1);});b.children.slice(4,12).forEach(q=>{q.material=keep(new THREE.MeshPhongMaterial({color:'#59636b',wireframe:true}));q.castShadow=false;});}
  /* the big rotor: three blades and the smear they make at speed */
  const main=new THREE.Group();main.position.set(0,3.5,0);root.add(main);add(new THREE.CylinderGeometry(.17,.2,.14,16),metal,0,0,0,main);
  const blades=new THREE.Group();main.add(blades);for(let i=0;i<3;i++){const arm=new THREE.Group();arm.rotation.y=i*Math.PI*2/3;blades.add(arm);const g=new THREE.BoxGeometry(HELI.rotor-.35,.035,.3,10,1,1);g.translate((HELI.rotor+.35)/2,0,0);{const p=g.attributes.position;for(let k=0;k<p.count;k++){const u=p.getX(k)/HELI.rotor;p.setY(k,p.getY(k)+.26*u*u);}g.computeVertexNormals();}add(g,black,0,0,0,arm);const tip=box(.32,.04,.305,lime,HELI.rotor-.16,.25,0,arm);tip.rotation.z=.09;}
  const big=new THREE.Mesh(keep(new THREE.CircleGeometry(HELI.rotor,64)),smear(HELI.rotor,.06));big.rotation.x=-Math.PI/2;big.position.y=.14;main.add(big);
  /* lights and names */
  const lamp=(c,x,y,z,r=.05)=>{const l=new THREE.Mesh(keep(new THREE.SphereGeometry(r,10,8)),keep(new THREE.MeshBasicMaterial({color:c})));l.position.set(x,y,z);root.add(l);return l;};
  lamp('#ff3b30',1.27,2.56,-5.5);lamp('#43e06b',-1.27,2.56,-5.5);const strobe=lamp('#ffffff',0,3.68,-7.4,.06), beam=lamp('#fff6d8',0,.92,2.05,.1);
  {const id=new THREE.Mesh(keep(new THREE.PlaneGeometry(1.55,.5)),keep(new THREE.MeshLambertMaterial({map:keep(words('SWFT SNOW',1.55,.5,LIME)),transparent:true,depthWrite:false})));id.position.set(1.032,1.55,-1.95);id.rotation.y=Math.PI/2;root.add(id);}
  let turn=0;
  return {
    root,head,sill:new THREE.Vector3(...HELI.sill),
    /* Turn the blades for `dt` seconds. `power` is 0 to 1. Fast blades are mostly a smear, so `calm` shows only that. */
    spin(dt,power=1,calm=false){turn+=dt*HELI.rpm/60*Math.PI*2*power;blades.rotation.y=calm?0:turn*.137*Math.PI;small.rotation.x=calm?0:turn*1.9;blades.visible=!calm||power<.2;big.material.opacity=.5*power;tailDisc.material.opacity=.5*power;strobe.visible=!calm&&(turn/45%1)<.12;},
    dispose(){all.forEach(o=>o.dispose?.());root.removeFromParent();}
  };
}
// What a spinning rotor looks like: a grey haze, denser near the hub and at the tips, with faint blades in it.
function disc(hub){
  const n=256,c=document.createElement('canvas');c.width=c.height=n;const x=c.getContext('2d'),d=x.createImageData(n,n);
  for(let i=0;i<n*n;i++){const u=(i%n-n/2+.5)/(n/2),v=(Math.floor(i/n)-n/2+.5)/(n/2),r=Math.hypot(u,v),a=Math.atan2(v,u);let k=r>1||r<hub?0:.2+.2*Math.exp(-(((r-.95)/.05)**2))+.2*Math.exp(-r*5);k*=.75+.45*Math.max(0,Math.cos(a*3+r*.6))**6;k*=clamp((1-r)*40);d.data.set([255,255,255,255*k],i*4);}
  x.putImageData(d,0,0);return new THREE.CanvasTexture(c);
}
