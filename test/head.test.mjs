/* First person in Free Ride: the picture has to be what the rider's own head could see, whatever the body is doing.
   Every ride here is checked frame by frame against the drawn body, not against the numbers that moved it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,animateRide,pop,loadPad} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {makeRider} from '../public/rider.js';
import {firstPerson,eyes,makeLook} from '../public/views.js';
import CAM from '../public/actioncam.js';
import {aim,memory} from '../public/actionview.js';
const deg=180/Math.PI, near=a=>Math.atan2(Math.sin(a),Math.cos(a));
const RAIL={kind:'rail',name:'Rail',s:100,x:0,path:[[0,.5],[18,.5]]}, hill=plainSlope(10), steel=plainSlope(9,[RAIL]);
const riders={};
const rider=(sport,goofy=false)=>riders[sport+goofy]||=makeRider({sport,goofy});
/* Rides for some seconds with `act(p,t)` on the controls. Angles are flat ones, in degrees, 0 down the hill. */
function film({sport='ski',goofy=false,sw=false,course=hill,s=50,v=13,aspect=1.7,secs=3,look={},mount=''}={},act=()=>{}){
  const r=rider(sport,goofy),board=sport==='board',cam=new T.PerspectiveCamera(aspect<.8?96:80,aspect,.05,900),mem=eyes(),turn=makeLook(),out=[],set=mount&&CAM.clean({mount}),shake=memory();
  const p=Object.assign(spawn(course,s,0),{going:true,level:'beginner',v,goofy,board});
  p.heading=p.yaw=sw?Math.PI:0;p.grade=course.pitch(p.s);p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  let total=0,last,seat;
  for(let i=0;i<secs*60;i++){
    const t=i/60;act(p,t,course);advance(p,course,1/60,board);animateRide(p,r,course);Object.assign(turn,look);
    if(set)aim(cam,r,p,course,set,shake,mem,turn,1/60,{cut:!i,ground:course.height});else firstPerson(cam,r,p,course,turn,mem,1/60,true);
    r.root.updateWorldMatrix(true,true);
    const flat=o=>{const d=new T.Vector3(0,0,1).transformDirection(o.matrixWorld);return Math.atan2(d.x,d.z);};
    const f=new T.Vector3(0,0,-1).applyQuaternion(cam.quaternion),view=Math.atan2(f.x,f.z);
    const line=new T.Vector3(cam.position.x+30*Math.sin(p.turn),cam.position.y-1.5,cam.position.z+30*Math.cos(p.turn)).project(cam),step=last===undefined?0:near(view-last);
    total+=step;last=view;
    const spot=cam.position.clone().sub(r.root.position),hop=seat?spot.distanceTo(seat):0;seat=spot;
    out.push({t,p:{turn:p.turn,surface:p.surface,rail:!!p.rail,yaw:p.yaw,heading:p.heading,neck:p.neck,down:p.down,slip:p.slip},view:view*deg,total:total*deg,speed:Math.abs(step)*60*deg,hop,
      hands:r.hands.map(h=>{const q=h.getWorldPosition(new T.Vector3()).project(cam);return q.z<1?[q.x,q.y]:null;}),shoulders:[1,-1].map(s=>r.head.parent.localToWorld(new T.Vector3(s*.2,r.head.position.y-.15,0)).applyMatrix4(cam.matrixWorldInverse).x),chest:near(view-flat(r.head.parent))*deg,head:near(view-flat(r.head))*deg,line:line.z<1?line.x:9});
  }
  return out;
}
const spin=(way,secs,at=.4)=>(p,t,c)=>{if(!p.did&&t>=at){pop(p,c);p.vy+=3;p.did=true;}p.move=p.surface==='air'&&p.airTime<secs?way:0;};
const butter=(way,end=1)=>(p,t)=>{p.pressure=t>.3&&t<2.2?end:0;p.gas=end<0&&t>.6&&t<1.8?-1:0;p.move=t>.6&&t<2.2?way:0;};
const worst=(f,k)=>f.reduce((a,b)=>Math.abs(b[k])>Math.abs(a[k])?b:a);
const RIDES={};
for(const sport of ['ski','board'])for(const goofy of sport==='board'?[false,true]:[false])for(const sw of [false,true]){
  const who={sport,goofy,sw},name=sport+(goofy?' goofy':'')+(sw?' switch':'');
  RIDES[name+' straight']=[who];
  RIDES[name+' carving']=[who,(p,t)=>{p.move=Math.sin(t*2.4);}];
  RIDES[name+' braking']=[who,(p,t)=>{p.gas=t>.5?-1:0;}];
  RIDES[name+' small pop']=[who,(p,t,c)=>{if(!p.did&&t>.4){pop(p,c);p.did=true;}}];
  for(const way of [1,-1]){
    for(const secs of [.12,.3,.6,1.2])RIDES[name+' spin '+way*secs]=[who,spin(way,secs)];
    RIDES[name+' butter '+way]=[who,butter(way)];
    RIDES[name+' tail butter '+way]=[who,butter(way,-1)];
    RIDES[name+' rail '+way]=[{...who,course:steel,s:92,v:10},(p,t,c)=>{if(!p.did&&p.nextRail){pop(p,c);p.did=true;}p.move=p.surface==='air'&&p.airTime<.35?way:p.rail?Math.max(-1,Math.min(1,-p.tip*1.4-p.tipV*.46)):0;}]; // you have to balance, or you fall off
  }
}
const films=Object.fromEntries(Object.entries(RIDES).map(([k,a])=>[k,film(...a)]));
const each=f=>{for(const [name,frames] of Object.entries(films))f(name,frames);};
const at=(name,x)=>name+' at '+x.t.toFixed(2)+' s';

test('The picture never looks further round than the neck and shoulders in the drawing can',()=>{
  each((name,f)=>{
    const c=worst(f,'chest'),h=worst(f,'head');
    assert.ok(Math.abs(c.chest)<142,at(name,c)+': view is '+c.chest.toFixed()+'° from the chest');
    assert.ok(Math.abs(h.head)<62,at(name,h)+': view is '+h.head.toFixed()+'° from where the drawn head points');
  });
});
test('The view never snaps, and the eyes stay on the neck',()=>{
  each((name,f)=>{
    const v=worst(f,'speed'),h=worst(f,'hop');
    assert.ok(v.speed<1050,at(name,v)+': '+v.speed.toFixed()+'°/s');
    assert.ok(h.hop<.3,at(name,h)+': jumped '+h.hop.toFixed(2)+' m');
  });
});
test('Skiing switch you look over a shoulder, and where you are going stays in the picture on a computer and a phone',()=>{
  for(const aspect of [1.7,.47])for(const act of [()=>{},(p,t)=>{p.move=.4*Math.sin(t*2);}])
    for(const x of film({sw:true,aspect},act)){
      const off=Math.abs(near(x.view/deg))*deg;
      assert.ok(Math.abs(x.line)<.95,aspect+' '+at('line out of the picture',x)+': '+x.line.toFixed(2));
      if(!x.p.turn)assert.ok(off>10,at('looks straight back',x)+': '+off.toFixed());
    }
});
test('Skiing switch, the arm you look over is low in the picture, coming in from its own side, as in helmet footage',()=>{
  for(const aspect of [1.7,.47]){
    const x=film({sw:true,aspect}).at(-1),h=x.hands[x.p.neck>0?0:1];
    assert.ok(h&&Math.abs(h[0])<.95&&h[1]<-.1&&h[1]>-1,aspect+': hand at '+h);
    // Over the left shoulder, that shoulder is right of the middle, and the other way round.
    assert.ok(x.shoulders[x.p.neck>0?0:1]*Math.sign(x.p.neck)>.1,aspect+': shoulder on the wrong side');
  }
});
test('Spinning turns the view with you, both ways, forwards and switch',()=>{
  for(const sport of ['ski','board'])for(const sw of ['',' switch'])for(const way of [1,-1]){
    const f=films[sport+sw+' spin '+way*.6],body=(f.at(-1).p.yaw-f[0].p.yaw)*deg;
    assert.ok(Math.abs(body)>=360,'only span '+body);
    assert.ok(f.at(-1).total*way>=355,sport+sw+' '+way+': body '+body.toFixed()+'°, view '+f.at(-1).total.toFixed()+'°');
  }
  // A 180 on skis ends looking over a shoulder, not straight ahead as if nothing had happened.
  for(const way of [1,-1]){const x=films['ski spin '+way*.3].at(-1);assert.equal(Math.cos(x.p.yaw)<0,true);assert.ok(Math.abs(near(x.view/deg))*deg>25);}
});
test('Buttering all the way round brings the view round too',()=>{
  for(const way of [1,-1])assert.ok(films['ski butter '+way].at(-1).total*way>300);
});
test('Looking around with the arrows or mouse stops where the neck does',()=>{
  for(const sw of [false,true])for(const a of [-1.75,1.75])for(const x of film({sw,secs:1,look:{a}}))assert.ok(Math.abs(x.chest)<146,'looked '+x.chest.toFixed()+'° round');
});
test('Snowboarders look the way they are going, and stop on their heels, in both stances and switch',()=>{
  for(const goofy of ['',' goofy'])for(const sw of ['',' switch'])for(const ride of [' straight',' braking']){
    const x=films['board'+goofy+sw+ride].at(-1);assert.ok(Math.abs(near(x.view/deg))*deg<5,goofy+sw+ride+' looks '+x.view.toFixed());assert.ok(Math.abs(x.head)<30,goofy+sw+ride+' head '+x.head.toFixed());
  }
});
test('Action cameras on the helmet follow the same neck, through switch, spins, butters and rails',()=>{
  for(const mount of ['helmet','chin'])for(const [name,[who,act]] of Object.entries(RIDES)){
    if(!/straight|spin -?0\.6|butter|rail/.test(name))continue;
    const f=film({...who,mount},act),eye=films[name],c=worst(f,'chest'),h=worst(f,'head');
    assert.ok(Math.abs(c.chest)<155,mount+' '+at(name,c)+': '+c.chest.toFixed()+'° from the chest');
    assert.ok(Math.abs(h.head)<75,mount+' '+at(name,h)+': '+h.head.toFixed()+'° from the head');
    assert.ok(Math.abs(f.at(-1).total-eye.at(-1).total)<20,mount+' '+name+' ends '+f.at(-1).total.toFixed()+'°, first person '+eye.at(-1).total.toFixed()+'°');
  }
});
test('Switch keeps both ski tails low in portrait and landscape and restores the rider after a camera cut',()=>{
  for(const aspect of [1.7,.47]){
    const r=makeRider({sport:'ski',poles:true}),cam=new T.PerspectiveCamera(aspect<1?96:80,aspect,.05,900);
    const p=Object.assign(spawn(hill,50,0),{v:13,going:true,heading:Math.PI,yaw:Math.PI}),mem=eyes();
    for(let i=0;i<90;i++){
      advance(p,hill,1/60);animateRide(p,r,hill);
      firstPerson(cam,r,p,hill,makeLook(),mem,1/60,true);
    }
    assert.equal(r.head.visible,false);
    const tails=[];
    for(const m of r.kit){
      m.geometry.computeBoundingBox();
      const z=m.geometry.boundingBox.min.z;
      if(z<-.6)tails.push(m.localToWorld(new T.Vector3(0,0,z)).project(cam));
    }
    assert.equal(tails.length,2);
    for(const q of tails)assert.ok(Math.abs(q.x)<1&&q.y> -1&&q.y<-.6&&q.z<1);
    r.inside(false);assert.equal(r.head.visible,true);
    r.dispose();
  }
});
test('Your own clothes never cut into the first person view: the eyes stay out of the legs and nothing is see-through',()=>{
  const legs=(r,at)=>{const j=r.joints(),d=[];for(const i of [0,1])for(const [a,b] of [[j.hips[i],j.knees[i]],[j.knees[i],j.feet[i]]])d.push(new T.Line3(a,b).closestPointToPoint(at,true,new T.Vector3()).distanceTo(at));return Math.min(...d);};
  for(const sport of ['ski','board'])for(const sw of [false,true])for(const act of [(p,t)=>{p.gas=1;},butter(1),...[0,2,4,6].map(g=>(p,t,c)=>{if(!p.did&&t>.3){pop(p,c);p.vy+=4;p.did=true;}if(p.surface==='air'&&!p.gr){p.gr=true;loadPad(p,Math.sin(g*Math.PI/4),Math.cos(g*Math.PI/4),c);}})]){
    const r=rider(sport),cam=new T.PerspectiveCamera(80,1.7,.05,900),mem=eyes(),board=sport==='board';
    const p=Object.assign(spawn(hill,50,0),{going:true,level:'beginner',v:13,board,heading:sw?Math.PI:0,yaw:sw?Math.PI:0});
    for(let i=0;i<130;i++){
      act(p,i/60,hill);advance(p,hill,1/60,board);animateRide(p,r,hill);firstPerson(cam,r,p,hill,makeLook(),mem,1/60,true);
      const d=legs(r,r.body.worldToLocal(cam.position.clone()));
      assert.ok(d>.2*r.H/1.75,sport+(sw?' switch':'')+' at '+(i/60).toFixed(2)+' s: '+d.toFixed(2)+' m from a leg');
    }
  }
  const cloth=[];rider('ski').body.traverse(m=>{if(m.isSkinnedMesh)cloth.push(...m.material.filter(x=>x.onBeforeCompile.toString().includes('COLLAR')));});
  assert.ok(cloth.length>5&&cloth.every(m=>m.side===T.DoubleSide&&m.shadowSide===T.BackSide));
});
