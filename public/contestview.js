/* What an event adds to the mountain: a start gate, a finish line you can see from far off, flags along the trail where a course has no edges of
   its own, fences with banners on them, and the people behind them, who cheer. arena.js says where it all stands. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {gatesAt,layout,makeHeat} from './arena.js';
import {LOOK,POSES,TWIST,dress,makePeople,newPose} from './people.js';
import {OPEN,timed} from './contest.js';
import {spray,BIB_COLOURS} from './bib.js';
const SEEN=170;
const seeded=a=>()=>{a=a*16807%2147483647;return (a-1)/2147483646;};
// Somebody far off, in one piece: legs, a jacket that takes the colour of whoever it is, and a head.
function standIn(head){
  const parts=head?[[new THREE.SphereGeometry(.128,6,4).scale(1,1.12,1).translate(0,1.58,0),[1,1,1]]]:[[new THREE.BoxGeometry(.3,.78,.2).translate(0,.4,0),[.16,.17,.2]],[new THREE.CylinderGeometry(.21,.25,.66,6,1).scale(1,1,.72).translate(0,1.1,0),[1,1,1]],[new THREE.BoxGeometry(.13,.5,.15).translate(.27,1.14,.03),[.9,.9,.9]],[new THREE.BoxGeometry(.13,.5,.15).translate(-.27,1.14,.03),[.9,.9,.9]]];
  const pos=[],nor=[],col=[];for(const [g,c] of parts){const f=g.toNonIndexed(), p=f.attributes.position;pos.push(...p.array);nor.push(...f.attributes.normal.array);for(let i=0;i<p.count;i++)col.push(...c);g.dispose();}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));return g;
}
export function makeContestView({scene}){
  const post=new THREE.CylinderGeometry(.16,.2,1,10), dark=new THREE.MeshStandardMaterial({color:0x15191b,roughness:.7});
  const gateFabric=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const pole=new THREE.CylinderGeometry(.022,.022,1.7,6), cloth=new THREE.PlaneGeometry(.75,.5);
  const wand=new THREE.CylinderGeometry(.028,.028,1.06,8).rotateZ(Math.PI/2).translate(.53,0,0), stub=new THREE.CylinderGeometry(.06,.07,1.25,10), lime=new THREE.MeshStandardMaterial({color:0xceff29,roughness:.6,emissive:0xceff29,emissiveIntensity:.2});
  const white=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.6,side:THREE.DoubleSide}), panel=new THREE.PlaneGeometry(.5,.55), UP=new THREE.Matrix4().makeTranslation(0,.85,0), TIPL=new THREE.Matrix4().makeTranslation(.22,1.35,0), TIPR=new THREE.Matrix4().makeTranslation(-.22,1.35,0);
  let group=null, of=null, stalls=[], placed=null, slalom=null;const signs=new Map();
  function sign(text){
    if(signs.has(text))return signs.get(text);
    const c=document.createElement('canvas');c.width=1024;c.height=96;const g=c.getContext('2d');g.fillStyle='#15191b';g.fillRect(0,0,1024,96);g.fillStyle='#ceff29';g.font='italic 800 72px "Barlow Condensed",Archivo,system-ui';g.textAlign='center';g.textBaseline='middle';
    for(const x of [170,512,854])g.fillText(text,x,52);
    const map=new THREE.CanvasTexture(c);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;const m=new THREE.MeshStandardMaterial({map,roughness:.8,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.35});signs.set(text,m);return m;
  }
  // One textured mesh for both dyed boundaries and all the arrows. Sample the
  // rendered snow, including its cross slope, on both sides of each stroke.
  let dye;
  function racePaint(way,put,event,course){
    const slalom=event.kind==='slalom', judged=!timed(event);
    if(!dye){
      const canvas=document.createElement('canvas'), rng=seeded(73);
      canvas.width=128;canvas.height=256;
      const ctx=canvas.getContext('2d'), pixels=ctx.createImageData(128,256);
      for(let i=0;i<pixels.data.length;i+=4){
        const edge=Math.abs((i/4%128)-63.5)/64;
        pixels.data.set([255,255,255,255*Math.max(0,1-edge**3*1.2)*(.58+.42*rng())],i);
      }
      ctx.putImageData(pixels,0,0);
      const map=new THREE.CanvasTexture(canvas);
      map.wrapT=THREE.RepeatWrapping;map.anisotropy=4;
      dye=new THREE.MeshBasicMaterial({color:0x0068ec,map,transparent:true,depthWrite:false,
        polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,side:THREE.DoubleSide});
      dye.forceSinglePass=true;
    }
    const pos=[],uv=[],indices=[];
    function stroke(at,x,d,width,join){
      const n=pos.length/3;
      for(const side of [-1,1]){
        const p=put(at,x+side*width/2);
        pos.push(p.x,p.y+.045,p.z);uv.push((side+1)/2,d/2);
      }
      if(join)indices.push(n-2,n,n-1,n-1,n,n+1);
    }
    const count=Math.ceil(way.long/1.25);
    for(const side of [-1,1])for(let i=0,wet=false;i<=count;i++){
      const d=i*way.long/count, at=way.line(d);
      // A park course is dyed right along its nets, and the walls of a halfpipe are their own edge.
      const dry=judged&&(course.pipes||[]).some(f=>at.s>f.s-4&&at.s<f.s+f.end+4);
      if(!dry)stroke(at,side*(judged?at.half-.8:paintWidth(at,slalom)),d,.62,wet);
      wet=!dry;
    }
    // Keep slalom lanes clear for their own moving poles.
    if(!slalom&&!judged)for(let d=14;d<way.long-9;d+=38){
      for(const side of [-1,1])for(let j=0;j<=6;j++){
        const s=d+j*.5;
        stroke(way.line(s),side*(1.8-j*.3),s,.66,j>0);
      }
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geo.setIndex(indices);
    const mesh=new THREE.Mesh(geo,dye);
    mesh.userData.own=true;group.add(mesh);
  }
  function paintWidth(at,slalom){
    return Math.max(1,Math.min(at.half-1,slalom?14:10));
  }
  function raceGates(way,put){
    const spots=[];
    for(const d of gatesAt(way)){
      const at=way.line(d);
      for(const side of [-1,1])spots.push({p:put(at,side*paintWidth(at,false)),side,angle:at.way});
    }
    if(!spots.length)return;
    const sticks=new THREE.InstancedMesh(pole,dark,spots.length);
    const flags=new THREE.InstancedMesh(cloth,gateFabric,spots.length);
    const o=new THREE.Object3D(), tint=new THREE.Color();
    spots.forEach(({p,side,angle},i)=>{
      o.rotation.y=angle;o.position.copy(p);o.position.y+=1.45;
      o.scale.set(2.6,1.95,2.6);o.updateMatrix();sticks.setMatrixAt(i,o.matrix);
      o.position.copy(p);o.position.y+=2.32;o.translateX(side*.76);
      o.scale.set(2,2.7,1);o.updateMatrix();flags.setMatrixAt(i,o.matrix);
      flags.setColorAt(i,tint.set(i%4<2?0xff3025:0x005aff));
    });
    group.add(sticks,flags);
  }
  /* ---------- fences ---------- */
  const netsByMode=new Map();const PANELS=4;
  function netting(racing){
    if(netsByMode.has(racing))return netsByMode.get(racing);
    const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.strokeStyle='#e8501f';g.lineWidth=6;for(let i=-64;i<128;i+=16){g.beginPath();g.moveTo(i,0);g.lineTo(i+64,64);g.moveTo(i+64,0);g.lineTo(i,64);g.stroke();}
    if(racing){g.fillStyle='#ff4815';g.fillRect(0,0,64,6);}
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;const Material=racing?THREE.MeshBasicMaterial:THREE.MeshLambertMaterial;
    const material=new Material({map:t,alphaTest:.4,side:THREE.DoubleSide});
    netsByMode.set(racing,material);
    return material;
  }
  // Four banners in a row on one picture: the game, the event, a sprayed one and stripes.
  function banners(title){
    const c=document.createElement('canvas'), W=384, H=128;c.width=W*PANELS;c.height=H;const g=c.getContext('2d');g.textAlign='center';g.textBaseline='middle';
    const face=(i,back,ink,text)=>{g.fillStyle=back;g.fillRect(i*W,0,W,H);g.fillStyle=ink;let z=84;do g.font=`italic 800 ${z}px "Barlow Condensed","Arial Narrow",sans-serif`;while(g.measureText(text).width>W-40&&(z-=4)>20);g.fillText(text,(i+.5)*W,H*.54);};
    face(0,'#15191b','#ceff29','SWFT SNOW');face(1,'#f3f2ec','#15191b',title.toUpperCase());face(2,'#2b3138','#fff','');spray(g,'SWFT','bubble',BIB_COLOURS.pink,2*W+14,10,W-28,H-26);face(3,'#ceff29','#15191b','SWFT SNOW');
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return new THREE.MeshLambertMaterial({map:t,side:THREE.DoubleSide});
  }
  function fence(list,course,ground,title,racing=false){
    const nets={p:[],u:[],q:[]}, signs_={p:[],u:[],q:[]}, posts=[];
    const at=(o,up)=>[course.centre(o.s)+o.x,ground(o.s,o.x)+up,o.s];
    const quad=(k,a,b,lo,hi,u0,u1,v1)=>{const n=k.p.length/3;k.p.push(...at(a,lo),...at(b,lo),...at(b,hi),...at(a,hi));k.u.push(u0,0,u1,0,u1,v1,u0,v1);k.q.push(n,n+1,n+2,n,n+2,n+3);};
    for(const f of list)f.line.forEach((a,i)=>{posts.push(at(a,.55));const b=f.line[i+1];if(!b)return;
      if(f.banner){const k=(i+(f.side>0?0:2))%PANELS, l=k/PANELS+.002, r=(k+1)/PANELS-.002;quad(signs_,a,b,.1,1.02,f.side>0?l:r,f.side>0?r:l,1);} // reads the right way round from the snow
      else quad(nets,a,b,.12,1.12,0,9,3);});
    const mesh=(k,m)=>{if(!k.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(k.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(k.u,2));g.setIndex(k.q);g.computeVertexNormals();const o=new THREE.Mesh(g,m);o.userData.own=true;o.castShadow=o.receiveShadow=true;group.add(o);return o;};
    mesh(nets,netting(racing));const b=mesh(signs_,banners(title));if(b)b.userData.paint=true;
    const stick=new THREE.InstancedMesh(pole,dark,posts.length), o=new THREE.Object3D();posts.forEach((p,i)=>{o.position.set(...p);o.scale.y=.8;o.updateMatrix();stick.setMatrixAt(i,o.matrix);});stick.frustumCulled=false;group.add(stick);
  }
  /* ---------- people ----------
     The nearest are real figures that clap, jump and wave (people.js). Everyone else is a stand-in, all of them drawn in one go. */
  const MOST=100;const LONG=70;let folk=null, far=[], crowd=[], near=[], picked=0, clock=0;const heat=makeHeat(), pose=newPose(), body={x:0,y:0,z:0,yaw:0,pitch:0,roll:0}, how={}, M=new THREE.Matrix4(), O=new THREE.Object3D(), none=new THREE.Matrix4().makeScale(0,0,0);let doll=null, ball=null, skin=null;
  function gather(list,course,ground){
    const R=seeded(4177), tint=new THREE.Color(), face=new THREE.Color();folk||=makePeople({scene,most:MOST});
    crowd=list.map((p,i)=>{const X=course.centre(p.s)+p.x, to=course.centre(p.face.s)+p.face.x;return {...p,i,X,Y:ground(p.on??p.s,p.on===undefined?p.x:Math.sign(p.x)*Math.min(Math.abs(p.x),12))+(p.up??p.row*.16),yaw:Math.atan2(to-X,p.face.s-p.s),look:{...dress(R),sport:null},hype:0,far:0};});
    doll||=standIn();ball||=standIn(true);skin||=new THREE.MeshLambertMaterial({vertexColors:true});
    // Drawn in stretches of 70 metres, so that what is far down the street costs nothing.
    const sets=new Map();for(const p of crowd){const k=Math.floor(p.s/LONG);if(!sets.has(k))sets.set(k,[]);p.n=sets.get(k).push(p)-1;}
    far=[...sets].map(([k,list])=>{const c={from:k*LONG,dolls:new THREE.InstancedMesh(doll,skin,list.length),tops:new THREE.InstancedMesh(ball,skin,list.length)};c.dolls.frustumCulled=c.tops.frustumCulled=false;for(const p of list){p.set=c;stand(p,true);c.dolls.setColorAt(p.n,tint.set(p.look.jacket));c.tops.setColorAt(p.n,tint.set(p.look.helmet||p.look.hat).lerp(face.set(p.look.skin),.35));}group.add(c.dolls,c.tops);return c;});near=[];picked=0;
  }
  function stand(p,on){const {dolls,tops}=p.set;dolls.instanceMatrix.needsUpdate=tops.instanceMatrix.needsUpdate=true;if(!on){dolls.setMatrixAt(p.n,none);tops.setMatrixAt(p.n,none);return;}O.position.set(p.X,p.Y,p.s);O.rotation.set(0,p.yaw,0);O.scale.setScalar(p.look.cm/175);O.updateMatrix();dolls.setMatrixAt(p.n,O.matrix);tops.setMatrixAt(p.n,O.matrix);}
  const Q=new THREE.Object3D();function lean(i){const o=slalom.all[i], [stick,flag]=slalom.meshes, a=o.lean*1.1;Q.rotation.set(a,0,-a*.5*o.way);Q.scale.set(1.3,1,1.3);Q.position.copy(o.at);Q.updateMatrix();Q.matrix.multiply(UP);stick.setMatrixAt(i,Q.matrix);Q.updateMatrix();Q.matrix.multiply(o.k<0?TIPL:TIPR);flag.setMatrixAt(i,Q.matrix);stick.instanceMatrix.needsUpdate=flag.instanceMatrix.needsUpdate=true;}
  function clear(){if(!group)return;group.removeFromParent();group.traverse(o=>{if(o.isInstancedMesh)o.dispose();else if(o.isMesh&&o.userData.own){o.geometry.dispose();if(o.userData.paint){o.material.map.dispose();o.material.dispose();}}});group=null;stalls=[];placed=null;slalom=null;of=null;crowd=[];near=[];far=[];folk?.hide();heat.rest(0);}
  return {
    clear, get on(){return !!group;}, get size(){return crowd.length;},
    // A street that always has people along it: `dress` is what urban.js made for it, and on a small device every second one comes.
    get of(){return of;},street(dress,course,ground,every=1){clear();group=new THREE.Group();gather(every>1?dress.people.filter((_,i)=>i%every===0):dress.people,course,ground);heat.rest(.22);scene.add(group);of=dress;},
    // Something happened in front of them. `v` is how good it was, 0 to 1.
    cheer(v){heat.hit(v);},
    /* Once a picture. `eye` is the camera, `riders` who they are watching as {s,x}, `room` how many of them this device can draw properly. */
    draw(dt,{eye,riders=[],room=60}){
      if(!group||!crowd.length)return;clock+=dt;const h=heat.step(dt);
      if((picked-=dt)<=0||!near.length){
        picked=.35;for(const p of crowd)p.far=Math.hypot(p.X-eye.x,p.Y+1-eye.y,p.s-eye.z);
        const list=crowd.filter(p=>p.far<SEEN).sort((a,b)=>a.far-b.far).slice(0,Math.min(room,MOST)), was=new Set(near), now=new Set(list);
        for(const p of near)if(!now.has(p))stand(p,true);for(const p of list)if(!was.has(p))stand(p,false);
        near=list;for(const c of far)c.dolls.visible=c.tops.visible=c.from<eye.z+190&&c.from+LONG>eye.z-190;
      }
      folk.start();
      for(const p of near){
        if(Math.hypot(p.X-eye.x,p.Y+1-eye.y,p.s-eye.z)<1.3)continue; // nobody blocks the view
        let who=null,best=60;for(const r of riders){const d=Math.hypot(r.s-p.s,r.x-p.x);if(d<best){best=d;who=r;}}
        const want=Math.max(h,who&&best<26?.35+.5*(1-best/26):0);p.hype+=(want-p.hype)*(1-Math.exp(-dt*(want>p.hype?5:1.4)));
        how.hype=p.hype;how.way=p.way;how.kind=p.kind;pose.fill(0);POSES.cheer(pose,clock+p.way*40,how);
        if(who){let a=Math.atan2(who.x-p.x,who.s-p.s)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));p.see=(p.see||0)+(Math.max(-1.15,Math.min(1.15,a))-(p.see||0))*(1-Math.exp(-dt*6));}else p.see=(p.see||0)*Math.exp(-dt*2);
        pose[LOOK]+=p.see;pose[TWIST]+=p.see*.3;body.x=p.X;body.y=p.Y;body.z=p.s;body.yaw=p.yaw;folk.put(p.look,body,pose);
      }
      folk.done();
    },
    hide(){folk?.hide();},
    // How loud they are from here, and on which side: for sound.js.
    noise(eye,right){
      if(!crowd.length)return null;let n=0,side=0;for(let i=0;i<crowd.length;i+=3){const p=crowd[i], a=p.X-eye.x, b=p.s-eye.z, d=Math.hypot(a,b);if(d>80)continue;const w=(1-d/80)**2;n+=w;side+=w*(a*right.x+b*right.z)/(d+4);}
      return {near:Math.min(1,Math.sqrt(n/14)),pan:n?side/n*.8:0,heat:heat.now};
    },
    /* The start gate: two posts and a bar across for everybody who stands in it, `list` of {x, wait}. `open(t)` swings each bar away when it is their time. */
    gates(list){
      if(!placed)return;stalls.forEach(o=>o.root.removeFromParent());const at=placed.way.line(0);
      stalls=list.map(({x,wait=0})=>{const root=new THREE.Group(), bar=new THREE.Group(), l=placed.put({...at,s:at.s+Math.cos(at.way)*.95,x:at.x+Math.sin(at.way)*.95},x);root.position.copy(l);root.rotation.y=at.way;
        for(const k of [-1,1]){const p=new THREE.Mesh(stub,dark);p.position.set(k*.58,.5,0);p.castShadow=true;const cap=new THREE.Mesh(stub,lime);cap.scale.set(1.15,.16,1.15);cap.position.set(k*.58,1.12,0);root.add(p,cap);}
        bar.position.set(-.53,.62,0);const b=new THREE.Mesh(wand,lime);b.castShadow=true;bar.add(b);root.add(bar);group.add(root);return {root,bar,wait};});
    },
    open(t,dt){for(const o of stalls){const to=t>=o.wait-.05?-1.5:0;o.bar.rotation.y+=(to-o.bar.rotation.y)*(1-Math.exp(-dt*14));}},
    /* The poles of a slalom, two to a gate with a cloth between them. Your own line is red and blue in turn, the ones beside it are pale. They give way when somebody brushes past. */
    poles(list,lane){
      if(!placed||!list?.length)return;slalom?.meshes.forEach(m=>{m.removeFromParent();m.dispose();});const all=list.flatMap(g=>[-1,1].map(k=>({g,k,x:g.x+k*OPEN,lean:0,way:0})));
      const stick=new THREE.InstancedMesh(pole,white,all.length), flag=new THREE.InstancedMesh(panel,gateFabric,all.length), tint=new THREE.Color();
      all.forEach((o,i)=>{const c=o.g.lane===lane?o.g.i%2?0x2f6fe0:0xe0392f:0xb9c0c4;stick.setColorAt(i,tint.set(c));flag.setColorAt(i,tint);const f=placed.ground(o.g.s,o.x);o.at=new THREE.Vector3(placed.course.centre(o.g.s)+o.x,f,o.g.s);});
      stick.castShadow=flag.castShadow=true;stick.frustumCulled=flag.frustumCulled=false;group.add(stick,flag);slalom={all,meshes:[stick,flag]};all.forEach((_,i)=>lean(i));
    },
    brush(riders,dt){
      if(!slalom)return;slalom.all.forEach((o,i)=>{let hit=0;for(const r of riders)if(Math.abs(r.s-o.g.s)<.9&&Math.abs(r.x-o.x)<.55){hit=1;o.way=r.x<o.x?1:-1;}
        const was=o.lean;o.lean=hit?1:o.lean*Math.exp(-dt*3);if(o.lean<.004)o.lean=0;if(o.lean!==was)lean(i);});
    },
    set(way,course,ground,wide,own,event){
      clear();group=new THREE.Group();
      const put=(at,off)=>{const s=at.s-Math.sin(at.way)*off, x=at.x+Math.cos(at.way)*off;return new THREE.Vector3(course.centre(s)+x,ground(s,x),s);};
      const arch=(d,text)=>{
        const at=way.line(d), half=Math.max(4.5,Math.min(wide||at.half,13)), l=put(at,-half), r=put(at,half), top=Math.max(l.y,r.y,put(at,0).y)+5.4, turn=Math.atan2(-(r.z-l.z),r.x-l.x), mid=l.clone().lerp(r,.5);
        for(const p of [l,r]){const m=new THREE.Mesh(post,dark), h=top-p.y+1.4;m.scale.y=h;m.position.set(p.x,p.y+h/2-.8,p.z);m.castShadow=true;group.add(m);}
        const len=l.distanceTo(r), b=new THREE.Mesh(new THREE.BoxGeometry(len,1.15,.12),[dark,dark,dark,dark,sign(text),sign(text)]);b.userData.own=true;b.position.set(mid.x,top,mid.z);b.rotation.y=turn;b.castShadow=true;group.add(b);
      };
      // The start stands a little uphill of the gate, so nobody waits inside its posts.
      arch(0,'START');if(!own)arch(way.long,'FINISH'); // most runs already have a finish of their own
      placed={way,put,course,ground};
      if(event)racePaint(way,put,event,course);
      if(event?.kind==='race')raceGates(way,put);
      if(event){const l=layout(event,way,course);fence(l.fences,course,ground,event.title,timed(event));gather(l.people,course,ground);heat.rest(.12);}
      scene.add(group);
    }
  };
}
