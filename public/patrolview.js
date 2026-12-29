/* Ski patrol on the snow: a rope with flags and a sign over every closed trail, crossed poles down its sides, and the patroller who stands
   there or rides after you. patrol.js has the rules, patrolui.js says when. Nothing in here touches the player or the camera. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {makeCrowdView} from './crowdview.js';
import {spawn} from './freeride.js';
import {poster} from './villageview.js';
import {MOODS,makeChase} from './patrol.js';
const LOOK={cut:'shell',legs:'plain',face:'bare',jacket:'#d11f2a',second:'#15181c',pants:'#15181c',helmet:'#f2f4f6',hat:'helmet',mitts:'#15181c'}, UP=new THREE.Vector3(0,1,0);
export function makePatrolView({scene,cam,P,course,ground,build,undo,looks,phone=false}){
  /* ---------- ropes and signs ---------- */
  const group=new THREE.Group();scene.add(group);let drawn=null;
  const wipe=()=>{for(const m of [...group.children]){m.removeFromParent();m.geometry.dispose();for(const t of [m.material].flat()){t.map?.dispose();t.dispose();}m.dispose?.();}};
  function ropes(list){
    wipe();drawn=list;if(!list?.length)return;const c=course(), sticks=[], flags=[], a=new THREE.Vector3(), b=new THREE.Vector3(), o=new THREE.Object3D();
    const at=(s,x,up)=>new THREE.Vector3(c.centre(s)+x,ground(s,x)+up,s), stick=(p,q,w,col)=>sticks.push([p,q,w,col]);
    for(const r of list){const faces=c.open?r.way:c.turned(r.s), cs=Math.cos(r.way), n=Math.sin(r.way), over=(v,back=0)=>[r.s-n*v-cs*back,r.x+cs*v-n*back];
      // A pole every three metres or so. In the middle the rope lies on the snow: somebody rode through before you.
      const from=-r.r+.4, to=r.l-.4, k=Math.max(4,Math.round((to-from)/3.2)), posts=Array.from({length:k+1},(_,i)=>from+(to-from)*i/k).filter(v=>Math.abs(v)>1.1);
      posts.forEach((v,i)=>{const [s,x]=over(v);stick(at(s,x,-.3),at(s,x,1.35),.022,'#c9a35a');if(!i)return;const u=posts[i-1], low=u<0&&v>0, N=5;let was=null;for(let j=0;j<=N;j++){const t=j/N, [q,y]=over(u+(v-u)*t), h=low?.03+1.02*Math.abs(2*t-1)**3:1.05-.16*4*t*(1-t), p=at(q,y,h);if(was)stick(was,p,.012,'#ff6a13');if(j&&j<N&&!low){const w=p.clone();w.y-=.11;flags.push([w,faces]);}was=p;}});
      // The signs: one each side of the gap, looking up the hill.
      for(const v of r.l+r.r>9?[-2.6,2.6]:[2.2]){const [s,x]=over(v,.12), m=poster('CLOSED',1.7,.82,'#e4002b','#ffffff',.28,r.why.toUpperCase());m.position.copy(at(s,x,1.5));m.rotation.y=faces+Math.PI;m.material.side=THREE.DoubleSide;group.add(m);for(const e of [-.7,.7]){const [q,y]=over(v+e,.08);stick(at(q,y,-.3),at(q,y,1.95),.03,'#c9a35a');}}
      for(const [s,x] of r.edges)for(const e of [-1,1])stick(at(s,x-e*.45,-.2),at(s,x+e*.45,1.5),.022,'#ff6a13');
    }
    const rod=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5,1),new THREE.MeshLambertMaterial(),sticks.length), ink=new THREE.Color();
    sticks.forEach(([p,q,w,col],i)=>{a.subVectors(q,p);const long=a.length();o.position.copy(p).add(q).multiplyScalar(.5);o.quaternion.setFromUnitVectors(UP,a.normalize());o.scale.set(w,long,w);o.updateMatrix();rod.setMatrixAt(i,o.matrix);rod.setColorAt(i,ink.set(col));});
    const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-.09,.11,0,.09,.11,0,0,-.13,0],3));tri.setAttribute('normal',new THREE.Float32BufferAttribute([0,0,1,0,0,1,0,0,1],3));
    const cloth=new THREE.InstancedMesh(tri,new THREE.MeshLambertMaterial({side:THREE.DoubleSide}),flags.length);flags.forEach(([p,w],i)=>{o.position.copy(p);o.quaternion.setFromAxisAngle(UP,w);o.scale.setScalar(1);o.updateMatrix();cloth.setMatrixAt(i,o.matrix);cloth.setColorAt(i,ink.set(i%2?'#ffd21f':'#ff6a13'));});
    for(const m of [rod,cloth]){m.frustumCulled=false;group.add(m);}
  }

  /* ---------- the patroller ---------- */
  const view=makeCrowdView({scene,cam,most:1,build}), chase=makeChase();let man=null, of=null, side=1.7, hold=false, post=null;
  // Somebody of the crowd in a patrol jacket, always the same one for the same name.
  function dress(who){
    if(man?.key===who.name)return true;off();let n=0;for(const k of who.name)n=n*31+k.charCodeAt(0)>>>0;const all=looks(who.sport), like=all[n%(all.length||1)];if(!like)return false;
    man={...like,...LOOK,name:who.name,sport:who.sport,r:null,key:who.name,mood:who.mood,guest:null,by:null,gap:1e9,bib:null,bibId:null,el:null};return true;
  }
  function put(q){const c=course(), was=man.p, p=man.p=was&&of===c?was:spawn(c,q.s,q.x);of=c;p.s=q.s;p.x=q.x;if('base' in p&&c.open){p.base=q.way;p.turn=0;}else p.turn=q.way;p.heading=p.yaw=q.yaw??p.turn;p.board=man.sport==='board';p.goofy=!!man.goofy;p.edge=q.edge||0;p.v=q.v||0;p.going=p.v>.5;p.surface='snow';p.y=c.height(q.s,q.x);p.grade=c.pitch(q.s,q.x);p.time=(p.time||0)+(q.dt||0);return p;}
  function off(){if(man){view.hide([man]);undo(man);}man=null;post=null;hold=false;chase.stop();}
  return {
    ropes,off,
    // They stand here, looking up the hill.
    stand(who,s,x,way=0){if(!dress(who))return;chase.stop();post={s,x,way,yaw:(course().open?0:way)+Math.PI*.8,v:0};put(post);},
    /* They come after you. `back` is how many metres behind they start. False when there is nowhere to start from yet. */
    chase(who,back=45){if(!dress(who)||!chase.begin(back))return false;post=null;hold=false;side=Math.random()<.5?1.7:-1.7;put(chase.at());return true;},
    rest(){hold=true;}, go(){hold=false;},
    get gap(){return chase.gap;}, get on(){return !!man&&(chase.on||!!post);}, get name(){return man?.name||'';}, get place(){return man?.p||null;},
    // Once a frame. With dt 0 they only stay in the picture.
    frame(dt,show=true){
      if(of&&man&&of!==course())off();if(dt>0)chase.mark(P);
      group.visible=show;if(!man)return;if(!show){view.hide([man]);return;}
      if(chase.on&&dt>0){const q=chase.step(dt,P.v,MOODS[man.mood].top,hold), beside=side*Math.max(0,Math.min(1,(9-q.gap)/6)), c=course(), s=q.s-Math.sin(q.way)*beside, x=q.x+Math.cos(q.way)*beside;put({...q,dt,...c.block?.(s,x)?{}:{s,x}});}
      if(!man.r&&man.gap<120)view.ready([man]);view.draw([man],course(),1);
    },
    hide(){group.visible=false;if(man)view.hide([man]);}, get drawn(){return drawn;}
  };
}
