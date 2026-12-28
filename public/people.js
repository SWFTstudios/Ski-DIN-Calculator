/* People drawn cheaply: each one is about twenty moving pieces, and every piece of the same shape is drawn in one go for the whole crowd.
   Used for everyone at the base (basefolk.js) and for riders too far off to need a full body (crowdview.js).
   The further off somebody is, the plainer they get: close by the pieces above, then a smooth simple shape, and from afar a handful of blocks
   (blocks.js). The few right next to you get a real body on top of that (closeup.js). */
import {makeBlocks} from './blocks.js';
import * as THREE from './vendor/three-0.170.0.module.min.js';
/* A pose is a list of numbers, so two of them can be mixed. Angles are in radians. Limbs hang straight down at 0.
   For each leg: forward, out, knee. For each arm: forward, out, elbow, hand towards the other side. Side 0 is the person's left (+x). */
export const LEAN=0,TILT=1,TWIST=2,LOOK=3,NOD=4,LEG=5,ARM=11,SEAT=19,SIT=20,HOP=21,SIZE=22;
export const newPose=()=>new Float32Array(SIZE);
export const mixPose=(out,a,b,k)=>{for(let i=0;i<SIZE;i++)out[i]=a[i]+(b[i]-a[i])*k;return out;};
const THIGH=.43, SHIN=.42, FOOT=.1, BACK=.5, UPPER=.28, FORE=.25;
function join(list){
  const pos=[],nor=[];for(const g of list){const f=g.index?g.toNonIndexed():g;pos.push(...f.attributes.position.array);nor.push(...f.attributes.normal.array);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));return g;
}
// A round shape from [radius, height] pairs, bottom to top.
const turned=(pts,sx=1,sz=1,n=9)=>new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),n).scale(sx,1,sz);
const limb=(a,b,long)=>turned([[0,-long-b*.7],[b*.8,-long-b*.35],[b,-long],[(a+b)/2*1.06,-long*.5],[a,-.02],[a*.8,a*.55],[0,a*.85]],1,1,8);
const box=(w,h,d,x=0,y=0,z=0)=>new THREE.BoxGeometry(w,h,d).translate(x,y,z), ball=(r,sx=1,sy=1,sz=1,n=9)=>new THREE.SphereGeometry(r,n,7).scale(sx,sy,sz);
const PIECES=()=>({
  // A puffy jacket: quilted rings, a collar, and a hem over the hips.
  torso:join([turned([[0,-.17],[.22,-.18],[.248,-.14],[.232,-.07],[.252,-.01],[.236,.06],[.258,.13],[.24,.2],[.264,.27],[.246,.34],[.25,.4],[.2,.49],[.112,.535],[.118,.6],[.095,.62],[0,.61]],1,.7,14),ball(.13,1.05,.7,.5).translate(0,.5,-.1)]),
  // A contest bib over the jacket: seen from far off, it is what tells riders apart.
  bib:join([turned([[.262,.1],[.275,.14],[.262,.2],[.278,.27],[.264,.34],[.262,.41],[.236,.45]],1,.72,14),ball(.137,1.05,.7,.5).translate(0,.5,-.1)]),
  hips:join([turned([[0,-.12],[.13,-.11],[.19,-.03],[.185,.08],[.15,.14],[0,.15]],1,.74,10)]),
  upper:limb(.096,.083,UPPER), fore:limb(.083,.066,FORE), glove:join([ball(.062,.85,1.25,.75).translate(0,-.05,0),ball(.026,1,1.6,1).translate(0,-.03,.05)]),
  thigh:limb(.128,.11,THIGH), shin:turned([[0,-SHIN-.055],[.128,-SHIN-.05],[.13,-SHIN+.02],[.112,-SHIN*.55],[.11,-.03],[.09,.05],[0,.08]],1,1,9), boot:join([box(.115,.13,.2,0,-.02,0),box(.11,.09,.3,0,-.055,.05)]),
  head:join([ball(.103,.88,1.12,1,12),ball(.022,.8,1.2,1.1,6).translate(0,-.012,.105),turned([[.055,-.17],[.052,-.05]],1,1,8)]),
  hair:join([ball(.112,1,1.05,.95,10).translate(0,.01,-.022),turned([[0,-.2],[.05,-.19],[.085,-.1],[.09,0]],1,.6,8).translate(0,0,-.055)]),
  beanie:join([turned([[.112,.018],[.118,.05],[.112,.062],[.108,.1],[.075,.148],[0,.165]],.93,1.04,12),ball(.034).translate(0,.178,0)]),
  helmet:join([turned([[.118,-.03],[.132,0],[.134,.06],[.112,.125],[.06,.16],[0,.168]],.92,1.08,12),box(.17,.018,.035,0,.05,.132)]),
  lens:join([ball(.108,.95,.52,.5,12).translate(0,.018,.07)]), strap:join([turned([[.119,.004],[.119,.04]],.93,1.04,12)]),
  ski:join([box(.092,.02,1.55,0,0,-.02),new THREE.BoxGeometry(.092,.02,.2).rotateX(-.45).translate(0,.04,.83),box(.07,.05,.34,0,.03,0)]),
  board:join([box(1.2,.022,.265),new THREE.CylinderGeometry(.1325,.1325,.022,12,1,false).translate(.6,.012,0),new THREE.CylinderGeometry(.1325,.1325,.022,12,1,false).translate(-.6,.012,0),box(.12,.05,.26,.25,.03,0),box(.12,.05,.26,-.25,.03,0)]),
  pole:join([new THREE.CylinderGeometry(.009,.007,1.12,5).translate(0,-.45,0),new THREE.CylinderGeometry(.04,.04,.01,8).translate(0,-.93,0)]),
  mug:join([turned([[0,-.05],[.036,-.05],[.04,.05],[.033,.05],[.03,.03],[0,.03]],1,1,10),new THREE.TorusGeometry(.026,.007,5,8).translate(.045,0,0)]),
  plate:join([turned([[0,0],[.07,0],[.105,.018],[.1,.022],[0,.012]],1,1,12),ball(.05,1,.55,.8).translate(0,.03,0)]),
  ball:join([ball(.055)]), stick:join([new THREE.CylinderGeometry(.007,.01,.95,5).translate(0,-.47,0),new THREE.CylinderGeometry(.022,.022,.05,8).translate(0,-.96,0)]),
  cans:join([new THREE.TorusGeometry(.125,.013,5,12,Math.PI),ball(.045,.5,1,1).translate(.122,0,0),ball(.045,.5,1,1).translate(-.122,0,0)])
});
const MANY={upper:2,fore:2,glove:2,thigh:2,shin:2,boot:2,ski:2,pole:2};
/* `cam` is where you look from, and `reach` how many metres off the plainer shapes begin. `most` is everyone, `near` how many may have all their pieces. */
export const REACH={phone:[11,30],computer:[22,55]};
export function makePeople({scene,most=60,shadows=false,cam=null,reach=null,near=reach?Math.min(most,reach===REACH.phone?22:56):most}){
  const colour=new THREE.Color(), mat=new THREE.MeshLambertMaterial(), shiny=new THREE.MeshPhongMaterial({shininess:90,specular:'#8a8f98'});
  const meshes=Object.fromEntries(Object.entries(PIECES()).map(([k,g])=>{const n=near*(MANY[k]||1), o=new THREE.InstancedMesh(g,k==='lens'||k==='helmet'?shiny:mat,n);o.count=0;o.frustumCulled=false;o.castShadow=shadows;for(let i=0;i<n;i++)o.setColorAt(i,colour);o.visible=false;scene.add(o);return [k,o];}));
  const e=new THREE.Euler(), q=new THREE.Quaternion(), v=new THREE.Vector3(), one=new THREE.Vector3(1,1,1), step=new THREE.Matrix4(), pool=Array.from({length:8},()=>new THREE.Matrix4());
  // `out` is `from` moved by x, y, z and then turned.
  const joint=(out,from,x,y,z,rx=0,ry=0,rz=0,order='YXZ')=>out.multiplyMatrices(from,step.compose(v.set(x,y,z),q.setFromEuler(e.set(rx,ry,rz,order)),one));
  const blocks=reach?[makeBlocks({scene,most,fine:true,shadows}),makeBlocks({scene,most,fine:false})]:[];let to=null;
  const put=(k,m,c)=>{if(to){to.piece(k,m,colour.set(c));return;}const o=meshes[k];if(o.count>=o.instanceMatrix.count)return;const i=o.count++;o.setMatrixAt(i,m);o.setColorAt(i,colour.set(c));};
  let from=cam?.position;const [root,hip,back,head,a,b,c,d]=pool, size=new THREE.Vector3(), place=new THREE.Vector3();
  return {
    start(){for(const o of Object.values(meshes))o.count=0;for(const b of blocks)b.start();},
    // Where the distance is measured from, when it is not the camera.
    from(at){from=at;},
    // How plain somebody at this place is drawn: 0 with all their pieces, 1 simple, 2 blocks.
    level(at){if(!reach)return 0;const d=Math.hypot(at.x-from.x,at.y+1-from.y,at.z-from.z);return d<reach[0]?0:d<reach[1]?1:2;},
    // The same picture of somebody as last time, for those too far off to need a new one. Says whether there was one.
    again(old){const b=old&&blocks[old.level-1];if(!b)return false;b.again(old.cells);return true;},
    /* Gives back what `again` needs, when they were drawn plainly. One person. `at` is where their feet are and how they are turned: x, y, z, yaw, pitch, roll. `look` is their clothes. */
    put(look,at,p,old=null){
      let level=this.level(at);if(!level&&reach&&meshes.torso.count>=near)level=1;to=level?blocks[level-1]:null;to?.begin(old?.level===level?old.cells:null);
      const k=(look.cm||175)/175, board=look.sport==='board';
      root.compose(place.set(at.x,at.y,at.z),q.setFromEuler(e.set(at.pitch||0,at.yaw,at.roll||0,'YXZ')),size.setScalar(k));
      // The hips are as high as the straighter leg makes them, so the feet stay on the snow. When sitting, the seat holds them up.
      let tall=0;for(let i=0;i<2;i++){const f=p[LEG+i*3],o=Math.cos(p[LEG+1+i*3]);tall=Math.max(tall,(THIGH*Math.cos(f)+SHIN*Math.cos(f-p[LEG+2+i*3]))*o);}
      const high=(FOOT+tall)*(1-p[SIT])+(p[SEAT]/k+.12)*p[SIT]+p[HOP];
      joint(hip,root,0,high,0,p[LEAN]*.3,p[TWIST]*.35,p[TILT]);put('hips',hip,look.pants);
      joint(back,hip,0,.1,0,p[LEAN]*.7,p[TWIST]*.65,-p[TILT]*1.4);put('torso',back,look.jacket);if(look.bib)put('bib',back,look.bib);
      joint(head,back,0,BACK+.2,.015,p[NOD]-p[LEAN]*.75,p[LOOK]-p[TWIST]*.8,p[TILT]*.4);put('head',head,look.skin);
      if(look.hair)put('hair',head,look.hair);
      put(look.helmet?'helmet':'beanie',head,look.helmet||look.hat);
      if(look.lens){if(look.up){joint(d,head,0,.055,.012,-.35);put('lens',d,look.lens);}else{put('lens',head,look.lens);if(!look.helmet)put('strap',head,'#22262c');}}
      if(look.cans)put('cans',joint(d,head,0,.01,0),'#17191d');
      for(let i=0;i<2;i++){
        const s=i?-1:1, L=LEG+i*3, A=ARM+i*4;
        joint(a,hip,s*.098,-.02,0,-p[L],0,s*p[L+1]);put('thigh',a,look.pants);
        joint(b,a,0,-THIGH,0,p[L+2]);put('shin',b,look.pants);
        joint(c,b,0,-SHIN-.0,0,(p[L]-p[L+2])*.85,look.sport&&at.on&&board?s*.2:s*.12,-s*p[L+1]*.9);put('boot',c,look.boots||'#24272d');
        if(at.on&&!board&&look.sport){joint(d,c,0,-FOOT+.01,.02);put('ski',d,look.deck||'#d8dce2');}
        joint(a,back,s*.225,BACK-.085,0,-p[A],0,s*(p[A+1]+.08));put('upper',a,look.jacket);
        joint(b,a,0,-UPPER,0,-p[A+2],-s*p[A+3],0);put('fore',b,look.jacket);
        joint(c,b,0,-FORE-.03,0);put('glove',c,look.gloves||'#1c1f24');
        if(at.on&&!board&&look.sport&&look.poles){joint(d,c,0,-.05,.02,p[A]+p[A+2]+.55);put('pole',d,'#3b4049');}
        // What is in the hand stays level: turn it back by as much as the arm leans.
        if(i===1&&look.mug){joint(d,c,0,-.06,.05,p[A]+p[A+2]-Math.max(0,p[A]+p[A+2]-1.75)*.9);put('mug',d,look.mug);}
        if(i===1&&look.toast){joint(d,c,0,-.06,.03,p[A]+p[A+2]-1.25);put('stick',d,'#c9a578');put('ball',joint(d,d,0,-.97,0),'#fff4e2');}
        if(i===0&&look.plate){joint(d,c,0,-.07,.09,p[A]+p[A+2]);put('plate',d,'#f2efe6');}
      }
      if(at.on&&board&&look.sport){joint(d,root,0,.03,.02);put('board',d,look.deck||'#33383d');}
      // Skis over the shoulder, or the board under the arm.
      if(at.carry&&!board)for(const s of [0,1]){joint(d,back,.2+s*.02,BACK+.05,.1+s*.03,-.3,.12,s*.05);put('ski',d,look.deck||'#d8dce2');}
      if(at.carry&&board){joint(d,back,.31,.06,.05,Math.PI/2,Math.PI/2);put('board',d,look.deck||'#33383d');}
      if(!to)return null;const cells=to.end();to=null;return {level,cells};
    },
    // A snowball in the air, or anything else that is only one piece.
    loose(k,x,y,z,c,size=1){put(k,step.compose(v.set(x,y,z),q.identity(),place.setScalar(size)),c);},
    done(){for(const b of blocks)b.done();for(const o of Object.values(meshes)){o.visible=o.count>0;if(o.count){o.instanceMatrix.needsUpdate=true;o.instanceColor.needsUpdate=true;}}},
    hide(){for(const o of Object.values(meshes))o.visible=false;for(const b of blocks)b.hide();},
    shade(on){for(const b of blocks)b.shade(on);for(const o of Object.values(meshes))o.castShadow=on;},
    get count(){return (meshes.torso.visible?meshes.torso.count:0)+blocks.reduce((n,b)=>n+b.count,0);}, get levels(){return [meshes.torso.visible?meshes.torso.count:0,...blocks.map(b=>b.count)];}
  };
}
/* ---------- clothes ---------- */
const JACKETS=['#d6452b','#1f5fbf','#f0b429','#2c8c6a','#e9e4d8','#22262e','#7c4fb0','#e26d9f','#4fb3c9','#8a5a34','#5c7a3a','#c94f7c','#30425e','#ef7f3a'], PANTS=['#1f2329','#2b3a4f','#5b5346','#3b4c3a','#7a7f86','#c9bfa8','#432d3a','#22262e','#22262e'],
  HATS=['#f2efe6','#c8372d','#1d2a44','#e2b13c','#2d6b57','#8b8f96','#d98bb0','#202227'], HAIR=['#2a1c14','#4a3122','#7a5230','#c9a25e','#15120f','#8a3d22'], SKIN=['#f0cdb0','#e2b08d','#c98f68','#a06a45','#7a4c30','#57341f'], LENS=['#ff9a3c','#4aa3df','#b85cd6','#2c2f36','#58c08a'], DECKS=['#e2502f','#2d6cd2','#f1f1ee','#1d1f24','#f2c230','#38a889'];
export function dress(rand=Math.random){
  const of=l=>l[rand()*l.length|0], helmet=rand()<.5;
  return {cm:158+rand()*32,jacket:of(JACKETS),pants:of(PANTS),hat:of(HATS),helmet:helmet?of(['#1b1d21','#f0f0ee','#39424f','#b8322a','#2f5c8f']):null,lens:helmet||rand()<.35?of(LENS):null,up:rand()<.75,skin:of(SKIN),hair:rand()<.45?of(HAIR):null,gloves:of(['#1c1f24','#1c1f24','#5a3d28','#8d9299']),
    boots:of(['#24272d','#e8e8e6','#c23b2c','#24272d']),sport:rand()<.62?'ski':'board',deck:of(DECKS),poles:true};
}
/* ---------- poses ---------- */
const S=Math.sin, up=x=>Math.max(0,x), smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);};
const leg=(p,i,f,o,k)=>{const n=LEG+i*3;p[n]=f;p[n+1]=o;p[n+2]=k;}, arm=(p,i,f,o,b,n=0)=>{const m=ARM+i*4;p[m]=f;p[m+1]=o;p[m+2]=b;p[m+3]=n;};
/* `o` is the person: `way` of doing it (0 to 1, theirs alone), `talk` while they are the one speaking, `stride` how far they have walked,
   `h` how high the seat is, `beat` where the music is. `t` is seconds. */
// An arm up in greeting, over whatever else they do. The left one, if there is a mug in the right.
export function waveOver(p,t,k,mug){const m=ARM+(mug?0:4), to=[2.75,.35+.28*S(t*9),.35,0];for(let i=0;i<4;i++)p[m+i]+=(to[i]-p[m+i])*k;}
// The thigh and the knee of a strolling person through one stride, from a heel landing, in 20 steps.
const THIGHS=[30,28,23,17,10,5,3,2,-2,-7,-11,-14,-14,-8,2,13,24,30,32,31].map(v=>v/57.3), KNEES=[14,18,19,17,13,10,10,11,11,11,10,12,20,35,55,69,72,62,42,22].map(v=>v/57.3);
const along=(c,u)=>{const n=c.length, x=u*n, i=Math.floor(x), k=x-i, q=j=>c[(i+j+n)%n], a=q(-1), b=q(0), d=q(1), e=q(2);return b+.5*k*(d-a+k*(2*a-5*b+4*d-e+k*(3*(b-d)+e-a)));}; // through all of them, round and round
export const TOSS=3.6; // seconds from one snowball to the next
export const POSES={
  stand(p,t,o){
    const w=S(t*.35+o.way*20)*.07;p[TILT]=w*.55;p[LEAN]=.03+S(t*1.7+o.way*9)*.008;p[TWIST]=S(t*.23+o.way*30)*.12;p[LOOK]=S(t*.4+o.way*50)*.3;p[NOD]=.03+(o.hear?up(S(t*4.4+o.way*7))*up(S(t*.7+o.way*5))*.12:0);
    leg(p,0,.05+w*.5,.09-w*.3,.1+up(w)*2.4);leg(p,1,.02-w*.5,.09+w*.3,.1+up(-w)*2.4);
    const kind=o.mug?0:o.way<.35?1:o.way<.65?2:3;
    if(kind===1)for(const i of [0,1])arm(p,i,-.1,.3,.75,.9); // hands in the front pocket
    else if(kind===2){arm(p,0,.42,.05,1.62,1.02);arm(p,1,.5,.05,1.5,.98);} // arms folded
    else{arm(p,0,.02,.12,.35,.1);arm(p,1,.02,.12,.35,.1);}
    if(o.mug){const sip=smooth(S(t*.5+o.way*40)*6-4.7);arm(p,1,.3+sip*.5,.1+sip*.12,1.45+sip*.72,.25+sip*.35);p[NOD]-=sip*.2;}
    if(o.talk){const g=S(t*3.1+o.way*8), h=S(t*2.3+o.way*3);arm(p,0,.45+g*.2,.22+h*.12,1.25+h*.35,.15-g*.3);if(!o.mug)arm(p,1,.4-h*.2,.22+g*.1,1.2+g*.35,.1+h*.3);p[NOD]+=S(t*5)*.05;p[LEAN]+=.04;}
    if(o.laugh){p[LEAN]+=-.06+S(t*17)*.02;p[NOD]-=.16;}
  },
  walk(p,t,o){
    /* Curves of a real person strolling (tools/motion/walks.py, the same recordings as walks.js): the leg you stand on is nearly straight, the knee folds late and only
       once, the arms hang and follow. Everybody has their own amount of it, one arm always swings less, and no step is quite like the last. */
    const a=o.stride*4.1, w=o.way*30, own=.85+.3*(o.way*7%1), s=S(a), c=Math.cos(a), odd=S(a*.31+w), late=S(a-.45);
    p[LEAN]=.045+.05*(o.way*3%1);p[TILT]=c*.05*own+odd*.012;p[TWIST]=s*.075*own;p[LOOK]=S(t*.4+w)*.22-p[TWIST]*.7;p[NOD]=.07+.1*(o.way*5%1)+.015*Math.cos(2*a);p[HOP]=0;
    for(const i of [0,1]){const u=((a/(2*Math.PI)+i/2-.3)%1+1)%1;leg(p,i,along(THIGHS,u),.05+.02*(o.way*11%1),along(KNEES,u));}
    const left=.55+.45*(o.way*13%1), right=1.45-left;
    arm(p,0,.03-late*.2*own*left,.1,.24+up(-late)*.22*left,.12);arm(p,1,.03+late*.2*own*right,.1,.24+up(late)*.22*right,.12);
    if(o.mug)arm(p,1,.35,.12,1.45,.25);if(o.plate)arm(p,0,.35,.12,1.35,.2);if(o.carry)if(o.sport==='board')arm(p,0,.05,.45,.25,.1);else arm(p,0,1.15,.1,1.35,0);
  },
  sit(p,t,o){
    const w=S(t*.3+o.way*20);p[SIT]=1;p[SEAT]=o.h||.45;p[LEAN]=.12+w*.05;p[TILT]=0;p[TWIST]=w*.1;p[LOOK]=S(t*.4+o.way*50)*.35;p[NOD]=.04;
    leg(p,0,1.42,.1+o.way*.1,1.3);leg(p,1,1.42,.12,1.2+w*.08);arm(p,0,.45,.1,.9,.35);arm(p,1,.45,.1,.9,.35);
    if(o.mug){const sip=smooth(S(t*.45+o.way*40)*6-4.4);arm(p,1,.55+sip*.3,.1+sip*.1,1.2+sip*.9,.2+sip*.35);p[NOD]-=sip*.2;}
    if(o.talk){const g=S(t*3+o.way*8);arm(p,0,.7+g*.2,.2,1.2+S(t*2.2)*.35,.1-g*.3);p[NOD]+=S(t*5)*.05;}
  },
  eat(p,t,o){
    POSES.sit(p,t,{...o,mug:false});if(!o.h){POSES.stand(p,t,{...o,mug:false,talk:false});p[SIT]=0;}
    const bite=smooth(S(t*1.15+o.way*30)*2.2-.6);p[LEAN]+=.1+bite*.08;p[NOD]=.22-bite*.1;arm(p,0,.55,.12,1.05,.45);arm(p,1,.55+bite*.42,.14+bite*.1,1.05+bite*1.1,.4+bite*.15);if(!o.h){arm(p,0,.35,.1,1.4,.35);}
  },
  warm(p,t,o){
    if(o.h)POSES.sit(p,t,{...o,mug:false});else POSES.stand(p,t,{...o,mug:false,talk:false});
    if(o.mug||o.talk){if(o.h)POSES.sit(p,t,o);else POSES.stand(p,t,o);return;}
    if(o.toast){const turn=S(t*.4+o.way*20)*.12;arm(p,0,.35,.1,1.1,.4);arm(p,1,.75+turn,.1,.75,.12);p[LEAN]+=.08;p[NOD]=.14;return;}
    const rub=up(S(t*.33+o.way*30))*S(t*13)*.12;p[LEAN]+=.1;p[NOD]=.18;arm(p,0,.72+rub,.08,.62-rub,.28);arm(p,1,.72-rub,.08,.62+rub,.28);
  },
  dance(p,t,o){
    const b=o.beat*Math.PI, k=Math.abs(S(b)), s=S(b), slow=S(b/4+o.way*6), style=o.way*4|0;
    p[LEAN]=.08+k*.06;p[TILT]=s*.1;p[TWIST]=S(b/2)*.25;p[LOOK]=slow*.3;p[NOD]=.06+k*.16;p[HOP]=style===1?up(S(b*2-.6))*.07:0;
    leg(p,0,.24+k*.18+up(s)*.12,.13,.48+k*.36+up(s)*.3);leg(p,1,.24+k*.18+up(-s)*.12,.13,.48+k*.36+up(-s)*.3);
    const high=smooth(slow*1.6+.4);
    if(style===0){arm(p,0,.5+s*.3,.25,1.3,.2);arm(p,1,.4+high*2.2+k*.14,.2,1.3-high*.85+k*.2,.1);} // a fist in the air
    else if(style===1){arm(p,0,.6+high*2.05,.28,1.1-high*.75+k*.2,.1);arm(p,1,.6+high*2.05,.28,1.1-high*.75+k*.2,.1);} // both hands up, jumping
    else if(style===2){arm(p,0,.5+s*.45,.3,1.5+s*.2,.3);arm(p,1,.5-s*.45,.3,1.5-s*.2,.3);}
    else{arm(p,0,.35+k*.2,.55+s*.25,1.1,.2-s*.3);arm(p,1,.35+k*.2,.55-s*.25,1.1,.2+s*.3);}
    if(o.mug)arm(p,1,.5+high*1.6,.2,1.4-high*.6,.15);
  },
  /* Watching a contest. `hype` runs from 0, waiting, to 1, somebody just landed something. Each has their own way: clapping, both arms up,
     a fist, ringing a cowbell, or filming it on a phone. */
  cheer(p,t,o){
    const h=smooth((o.hype||0)*1.25-.12+(o.way-.5)*.35), kind=o.kind||0, w=S(t*.5+o.way*20)*.06, k=up(S(t*(8.2+o.way*2)+o.way*30));
    p[TILT]=w;p[LEAN]=.05+h*.06;p[NOD]=.02;p[TWIST]=S(t*.4+o.way*30)*.08*(1-h);p[HOP]=kind!==4&&o.way>.3?h*k*.16:0;
    leg(p,0,.08+h*(1-k)*.22,.1,.14+h*(1-k)*.42);leg(p,1,.08+h*(1-k)*.22,.1,.14+h*(1-k)*.42);
    const c=S(t*11+o.way*9)*.5+.5;
    if(kind===0){arm(p,0,.72+h*.5,.06,1.35-h*.3,.35+c*.32);arm(p,1,.72+h*.5,.06,1.35-h*.3,.35+c*.32);}
    else if(kind===1){const sw=S(t*5+o.way*9)*.22;for(const i of [0,1])arm(p,i,.3+h*2.45,.16+h*.25+(i?-sw:sw)*h,.9-h*.6,.2*(1-h));}
    else if(kind===2){arm(p,0,.25,.14,.9,.4);arm(p,1,.35+h*2.3+h*k*.25,.16,1.2-h*.7+h*k*.4,.1);}
    else if(kind===3){arm(p,0,.2,.12,.7,.3);arm(p,1,.9+h*.9,.2,.9,S(t*(10+h*8))*(.12+h*.4));}
    else{arm(p,0,1.05,.02,1.05,.42);arm(p,1,1.05,.02,1.05,.42);p[NOD]=.06;}
  },
  // Two people throwing snow at each other: bend down for some, wind up, let it go, and laugh or turn away when the next one comes. `u` is where they are in it, 0 to 1.
  throw(p,t,o){
    POSES.stand(p,t,{way:.9});const u=o.u??(t/TOSS+o.way)%1, dip=smooth(u*5)*smooth((.42-u)*8), wind=smooth((u-.42)*9)*smooth((.62-u)*16), out=smooth((u-.56)*18)*smooth((.86-u)*6), hit=u>.05&&u<.3?S((u-.05)/.25*Math.PI):0;
    p[LEAN]=.08+dip*.75-wind*.12+out*.28;p[NOD]=dip*.35-out*.05;p[TWIST]=-wind*.5+out*.45;p[LOOK]=0;leg(p,0,.2+dip*.75,.12,.35+dip*1.05);leg(p,1,.12+dip*.7-out*.15,.12,.35+dip*1.05);
    arm(p,0,.35+dip*.5+wind*.8,.2,.8-dip*.4,.3);arm(p,1,.35+dip*.5+wind*1.9+out*1.1,.2+wind*.4,.8-dip*.4+wind*.9-out*.6,.2);
    if(hit){p[LEAN]-=hit*.2;p[TWIST]+=hit*.5;p[NOD]+=hit*.3;arm(p,0,.35+hit*1.3,.2,.8+hit*.9,.5);}
  },
  // In front of a phone, arms out or up, and all of them jump for the last one.
  pose(p,t,o){
    const u=(t/9+(o.shot||0))%1, j=smooth((u-.78)*14)*smooth((.93-u)*14), k=up(S(j*Math.PI*.5)), kind=o.way*3|0;POSES.stand(p,t,{way:.9});p[LOOK]=0;p[TWIST]=0;p[NOD]=-.03;p[TILT]=(o.way-.5)*.16;
    p[HOP]=j*.2;leg(p,0,.05+j*.3,.12+j*.15,.1+j*.8);leg(p,1,.02-j*.1,.12+j*.15,.1+j*.7);
    if(kind===0){arm(p,0,.15,.85,.35,0);arm(p,1,.15,.85,.35,0);}else if(kind===1){arm(p,0,.1,.2,.4,.2);arm(p,1,1.5,.35,1.9,.25);}else{arm(p,0,2.5,.35,.35,0);arm(p,1,.1,.6,1.5,.1);}
    if(k>.02)for(const i of [0,1])for(const [n,v] of [2.7,.45,.2,0].entries())p[ARM+i*4+n]+=(v-p[ARM+i*4+n])*k;
  },
  photo(p,t,o){POSES.stand(p,t,{way:.9});p[LOOK]=0;p[NOD]=.06;const w=S(t*.7+o.way*9);p[LEAN]=.1+w*.05;p[TILT]=w*.05;leg(p,0,.35,.14,.6);leg(p,1,.3,.14,.6);arm(p,0,1.15,.02,.95,.45);arm(p,1,1.15,.02,.95,.45);},
  // Patting a snowman into shape.
  build(p,t,o){
    const w=S(t*.45+o.way*30), low=smooth(w*1.4+.3), pat=S(t*7+o.way*9)*.13;POSES.stand(p,t,{way:.9});p[LEAN]=.2+low*.5;p[NOD]=.12;p[LOOK]=S(t*.5+o.way*20)*.25;leg(p,0,.25+low*.8,.14,.4+low*1.15);leg(p,1,.2+low*.75,.14,.4+low*1.15);
    arm(p,0,1.05+pat,.12,.55-pat,.3);arm(p,1,1.05-pat,.12,.55+pat,.3);
  },
  dj(p,t,o){
    const k=Math.abs(S(o.beat*Math.PI)), listen=smooth(S(t*.35)*4-1.6), hype=smooth(S(t*.21+2)*6-4.4);POSES.stand(p,t,{way:.9});
    p[LEAN]=.2-hype*.12;p[NOD]=.18+k*.17;p[TILT]=S(o.beat*Math.PI/2)*.05;leg(p,0,.15+k*.08,.12,.28+k*.16);leg(p,1,.15+k*.08,.12,.28+k*.16);
    arm(p,0,.75+S(t*1.9)*.1,.12,.7+S(t*2.6)*.1,.15);arm(p,1,.75+listen*.5+hype*1.9,.12+listen*.45,.7+listen*1.7-hype*.4+k*hype*.2,.15+listen*.2);
  },
  serve(p,t,o){POSES.stand(p,t,{...o,way:.9,mug:false,talk:o.talk});p[LEAN]=.12;p[NOD]=.12;arm(p,0,.6+S(t*1.3+o.way*9)*.2,.12,.85+S(t*1.9)*.2,.25);arm(p,1,.6+S(t*1.5+2)*.2,.12,.85+S(t*2.3+1)*.2,.25);},
  // Riding: `crouch` 0 to 1, `down` when sitting or fallen, and `across` for a snowboarder looking over the shoulder.
  ride(p,t,o){
    const c=o.crouch||0, f=.42+c*.5, k=f*2.0, sw=S(t*1.3+o.way*20)*.06;p[LEAN]=.42+c*.3;p[TILT]=0;p[TWIST]=o.across?o.across*.45:0;p[LOOK]=o.across?o.across*1.25:0;p[NOD]=-.02;
    if(o.across){leg(p,0,f*.75,.33,k*.8);leg(p,1,f*.75,.33,k*.8);p[LEAN]=.2+c*.4;arm(p,0,.2+sw,.75,.55,.1);arm(p,1,.2-sw,.75,.55,.1);}
    else{leg(p,0,f,.1,k);leg(p,1,f,.1,k);arm(p,0,.5+sw,.42,.95,.05);arm(p,1,.5-sw,.42,.95,.05);}
    if(o.down){p[SIT]=o.down;p[SEAT]=.02;const d=o.down;for(const i of [0,1]){p[LEG+i*3]+=(1.25-p[LEG+i*3])*d;p[LEG+2+i*3]+=(.7-p[LEG+2+i*3])*d;p[ARM+i*4]+=(-.5-p[ARM+i*4])*d;}p[LEAN]+=(-.15-p[LEAN])*d;}
  }
};
POSES.queue=POSES.lift=POSES.door=(p,t,o)=>POSES.stand(p,t,o);POSES.glide=(p,t,o)=>POSES.ride(p,t,{...o,across:o.sport==='board'?-1:0});POSES.rack=(p,t,o)=>{POSES.stand(p,t,{way:.9});p[LEAN]=.3;p[NOD]=.2;arm(p,0,.8,.1,.5+S(t*2)*.15,.1);arm(p,1,.8,.1,.5+S(t*2+1)*.15,.1);};
