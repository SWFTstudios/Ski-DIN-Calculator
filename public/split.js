/* Split screen: up to four riders on one screen, each in their own pane with their own camera. The first rider is the one world.js already has,
   so the group online, the sound and everything else that asks about "you" keeps working. The others live here.
   `w` is what world.js lends: its scene and mountain, and the parts of a frame that are the same for everyone. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {chase,firstPerson,eyes,makeLook,makeFollower,makeHand,strength,carried} from './views.js';
import {advance,animateRide,doubleTap,loadPad,neutral,release,spawn,thumbPad} from './freeride.js';

export const SEATS=4, SPLITVIEWS=['near','mid','far','eye'];
/* Where the panes go, as shares of the screen from the top left. Side by side shows the most of the hill below, so a wide screen
   gets columns, a tall one gets rows, and four make a square. */
export function panes(n,w,h){
  if(n>=4)return Array.from({length:4},(_,i)=>({x:i%2/2,y:(i>>1)/2,w:.5,h:.5}));
  const wide=w>=h;
  return Array.from({length:n},(_,i)=>wide?{x:i/n,y:0,w:1/n,h:1}:{x:0,y:i/n,w:1,h:1/n});
}
// Next to each other at the top, evenly round the middle.
export const lane=(i,n,gap=1.7)=>(i-(n-1)/2)*gap;

export function makeSplit(w){
  const {gl,scene,canvas}=w, v=new THREE.Vector3(), to=new THREE.Vector3(), aimed=new THREE.Vector3(), feet=new THREE.Vector3();
  let seats=[], on=false, use=null, rects=[], ear=0;
  const seat=(p,r,view='mid')=>({p,r,view,cam:new THREE.PerspectiveCamera(50,1,.15,900),look:new THREE.Vector3(),gaze:makeLook(),trail:makeFollower(),hand:makeHand(),t:0,mem:eyes(),snap:true,roll:0,air:0,mark:{last:null}});
  const put=(q,s,x)=>{const c=w.course(), half=c.half(s)-1;Object.assign(q.p,spawn(c,s,Math.max(-half,Math.min(half,x))));q.p.grade=c.pitch(s,q.p.x);q.snap=true;q.air=q.roll=0;q.mem=eyes();q.trail.reset();q.mark.last=null;q.gaze.a=q.gaze.e=0;};
  const drop=q=>{q.r.shadow.removeFromParent();q.r.dispose();};
  function clear(){seats.slice(1).forEach(drop);seats=[];}
  const all=()=>{if(seats[0])seats[0].r=w.me();return seats;};
  /* one rider, `dt` seconds on. The same steps as the ride for one in world.js. */
  function move(q,i,dt){
    const {p,r}=q;
    p.own=true;if(dt)use.input?.(i,dt,p);
    q.gaze.step(dt,p,q.view==='eye');p.view=q.gaze.a;p.peek=q.gaze.back;
    w.fit(p,r);const was=p.surface;
    p.steered=true;advance(p,w.course(),dt,r.board,r.o.poles);
    p.twoTap=p.surface==='air'&&p.held?doubleTap(p):'';
    animateRide(p,r,w.course());r.shadow.visible=false;
    if(dt){w.effects(was,p,r);w.breathe(dt,p,r);w.mark(p,r,q.mark,dt);}
  }
  function film(q,real,aspect){
    const {p,r,cam}=q, course=w.course(), x=r.root.position.x, tall=aspect<.8, steady=w.steady(), set=w.shake?.(), much=set===undefined?steady?0:1:strength(set);
    q.air+=((p.surface==='air'?Math.max(0,p.y-course.height(p.s,p.x)):0)-q.air)*(1-Math.exp(-real*5));
    const near=q.view==='eye'?.05:.15;let fov;
    if(cam.aspect!==aspect||cam.near!==near){cam.aspect=aspect;cam.near=near;cam.updateProjectionMatrix();}
    const seen=q.gaze.seen(q.view==='eye',p.foot), cut=q.snap||q.was!==undefined&&q.was!==q.gaze.back;q.was=q.gaze.back; // looking back is a cut, not a swing
    if(q.view==='eye'){firstPerson(cam,r,p,course,seen,q.mem,real,steady,much);fov=(tall?96:80)+Math.min(1,p.v/24)*6;}
    else{
      if(q.snap)q.trail.reset();if(cut)q.hand.reset();q.trail.step(real,p,x);q.t+=real;
      const held=carried(much), c=chase(q.view,p,course,w.mountain().ground,x,q.air,seen,tall,steady||held.steady,q.trail);
      to.set(...c.eye);aimed.set(...c.at);fov=c.fov;
      const k=cut?1:1-Math.exp(-real*c.k);q.hand.lift(cam);
      cam.position.lerp(to,k);q.look.lerp(aimed,k);cam.lookAt(q.look);
      const bank=(p.rail?p.tip*.026:p.edge*.047)*(q.view==='near'?1:q.view==='mid'?.65:.3);
      q.roll+=(bank-q.roll)*(1-Math.exp(-real*6));if(!steady)cam.rotateZ(q.roll+p.ripple*.12*held.hand);
      q.hand.step(cam,real,p,q.t,{much:held.hand,loose:steady?0:held.loose});
    }
    if(Math.abs(cam.fov-fov)>.05){cam.fov+=(fov-cam.fov)*(q.snap?1:1-Math.exp(-real*3));cam.updateProjectionMatrix();}
    q.snap=false;cam.updateMatrixWorld();
  }
  // Everyone else's name, where it belongs in this pane.
  function names(q,others,W,H){
    return others.filter(o=>o.r.root.visible).map(o=>{
      v.copy(o.r.root.position);v.y+=o.r.H*1.12+.2;v.project(q.cam);
      const x=(v.x+1)/2*W, y=(1-v.y)/2*H;
      return v.z>1||x<10||x>W-10||y<40||y>H-20?null:{id:o.id,name:o.name,x,y,far:Math.hypot(o.p.s-q.p.s,o.p.x-q.p.x)};
    }).filter(Boolean);
  }
  return {
    get on(){return on;}, get count(){return seats.length;},
    // `riders` is what makeRider needs for each seat. The first is only there to be counted: world.js has that one already.
    start(riders,callbacks){
      use=callbacks||use;const had=seats;on=true;seats=[];
      riders.forEach((o,i)=>{
        const old=had[i];
        if(!i){seats.push(old||seat(w.P,w.me()));return;}
        if(old&&old.o===o){seats.push(old);return;}
        if(old)drop(old);
        const q=seat(old?.p||spawn(w.course(),4,0),w.rider(o),old?.view);q.o=o;if(!old)put(q,4,0);seats.push(q);
      });
      had.slice(riders.length).forEach((q,i)=>{if(i+riders.length)drop(q);});
      seats.forEach(q=>{q.snap=true;});
    },
    stop(){
      if(!on)return;on=false;clear();use=null;
      gl.setScissorTest(false);gl.setViewport(0,0,canvas.clientWidth,canvas.clientHeight);
    },
    /* Everyone side by side at the top. World.js has put the first rider there. `xs` places them one by one instead. */
    line(s=w.P.s,xs=null){
      if(!on)return;const n=seats.length, c=w.course(), mid=xs?0:w.P.x;
      seats.forEach((q,i)=>{
        const x=xs?.[i]??mid+lane(i,n); // `xs` is where the group online has put each of them
        if(i)put(q,s,x);else{q.p.x=x;q.p.y=c.height(s,x);q.snap=true;q.air=q.roll=0;q.mem=eyes();q.trail.reset();q.mark.last=null;q.gaze.a=q.gaze.e=0;}
      });
    },
    // One rider back to the top while the others ride on.
    again(i){const q=seats[i];if(!q)return;const line=q.p.startLine;put(q,4,(w.lane()||0)+lane(i,seats.length));q.p.startLine=line;w.mountain().build(-60,130);},
    stats:i=>seats[i]?.p, view(i,name){const q=seats[i];if(q&&SPLITVIEWS.includes(name)&&q.view!==name){q.view=name;q.snap=true;q.gaze.a=q.gaze.e=0;}return q?.view;},
    // What keys, a controller or a phone does to one rider. The same calls the touch pads make in world.js.
    hands(i){
      const p=()=>seats[i]?.p, ok=()=>on&&w.running()&&p();
      return {
        drive(x,y){const q=p();if(q){q.move=x;q.gas=y;}},
        load(x,y,tweak){if(ok())loadPad(p(),x,y,w.course(),tweak);},
        thumb(x,y){if(ok())thumbPad(p(),x,y,w.course());},
        release(){if(ok())release(p(),w.course());},
        look(x,y){const q=seats[i];if(q){q.gaze.x=x;q.gaze.y=y;}},
        turn(dx,dy,held){const q=seats[i];if(q){q.gaze.drag=!!held;if(dx||dy)q.gaze.swipe(dx,dy,q.view==='eye',q.p.foot,2.2);}},
        back(on){const q=seats[i];if(q)q.gaze.back=!!ok()&&(on==='flip'?!q.gaze.back:!!on);},
        centre(){const q=seats[i];if(q)q.gaze.home=true;},
        cancel(){const q=seats[i];if(q){neutral(q.p);q.gaze.x=q.gaze.y=0;q.gaze.back=false;}}
      };
    },
    /* One picture: everyone moves once, then the scene is drawn once for each pane. `dt` is 0 while the ride waits. */
    draw(real,dt){
      use.frame?.(real);if(!on)return; // reads the controllers, and may change who is riding
      const list=all(), W=canvas.clientWidth, H=canvas.clientHeight, mountain=w.mountain(), gate=w.gated();
      if(!list.length||!W||!H)return;
      list.forEach((q,i)=>move(q,i,gate?0:dt));
      const friends=w.company(dt,s=>Math.min(...list.map(q=>Math.abs(q.p.s-s))));
      const people=[...list.map((q,i)=>({id:i,r:q.r,p:q.p,seat:true})),...friends.map(f=>({id:'f'+f.id,name:f.name,r:f.r,p:f.p}))], shown=people.map(o=>o.seat||o.r.root.visible);
      w.drift(dt);people.forEach((o,i)=>{if(shown[i]){o.r.cloth(dt,w.outside?.());o.r.stick(dt,w.snowAt);}});
      rects=panes(list.length,W,H);gl.setScissorTest(true);
      const huds=list.map((q,i)=>{
        const a=rects[i], left=Math.round(a.x*W), top=Math.round(a.y*H), wide=Math.round((a.x+a.w)*W)-left, high=Math.round((a.y+a.h)*H)-top;
        film(q,real,wide/high);
        // Nobody blocks the view, and only you see out of your own helmet.
        people.forEach((o,k)=>{o.r.root.visible=shown[k]&&(o.r===q.r||o.r.root.position.distanceTo(q.cam.position)>2.4);});
        const inside=q.view==='eye';q.r.inside(inside);
        mountain.update(q.p.s,i?0:dt);w.surround(q.cam,q.r.root.getWorldPosition(feet),q.p,i?0:dt,q.view==='eye');
        gl.setViewport(left,H-top-high,wide,high);gl.setScissor(left,H-top-high,wide,high);gl.render(scene,q.cam);
        if(inside)q.r.inside(false);
        return {p:q.p,names:names(q,people.filter(o=>o.r!==q.r),wide,high)};
      });
      people.forEach((o,k)=>{o.r.root.visible=shown[k];});gl.setScissorTest(false);
      // One pair of speakers: hear the first rider still on the way down.
      const next=Math.max(0,list.findIndex(q=>!q.p.done));w.hear(list[next].p,real,dt,next!==ear,list[next].view==='eye');ear=next;
      use.hud?.(huds,rects);
    }
  };
}
