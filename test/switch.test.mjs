import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,advance,animateRide} from '../public/freeride.js';
import {makeRider} from '../public/rider.js';
import {plainSlope} from '../public/course.js';
// Skiing backwards, checked on the drawn body. Body space: the ski tips point to +z, and the hill runs away behind, to -z.
const hill=plainSlope(13);
function ride(act,secs,{v=11,poles=true,switched=true}={}){
  const r=makeRider({sport:'ski',poles}), a=switched?Math.PI:0, p=Object.assign(spawn(hill,40,0),{going:true,v,heading:a,yaw:a,gasReady:true}), out=[];
  let q;const draw=r.pose;r.pose=x=>{q={...x};return draw(x);};
  for(let t=0;t<secs;t+=1/60){act(p,t);advance(p,hill,1/60,false,poles);animateRide(p,r,hill);const j=r.joints();
    out.push({t,p:{...p},q,hands:j.hands?.map(h=>h.clone())??r.hands.map(h=>h.position.clone()),knees:j.knees.map(k=>k.clone()),feet:j.feet.map(k=>k.clone()),hip:j.hip.clone()});}
  r.dispose();return out;
}
test('Cruising switch the knees stay over the feet, and the foot under the shoulder you look over is the one that leads',()=>{
  const x=ride(p=>{p.v=11;},2).at(-1), over=x.p.neck>0?0:1;
  const knees=x.knees[0].x-x.knees[1].x, feet=x.feet[0].x-x.feet[1].x;
  assert.ok(knees<feet+.08,'bow legs: knees '+knees.toFixed(2)+' m apart, feet '+feet.toFixed(2));
  assert.ok(x.feet[1-over].z-x.feet[over].z>.06,'feet are level');
  assert.ok(x.hands[over].z<x.hands[1-over].z-.15,'the hand on that side is not behind the other');
  for(const h of x.hands)assert.ok(h.y<x.hip.y+.2,'hands are held up');
});
test('A switch wedge opens at the tips, because the tails lead. A forward one opens at the tails',()=>{
  const pull=p=>{p.gas=-.65;};
  assert.ok(ride(pull,1.5).at(-1).q.wedge<-.1);
  assert.ok(ride(pull,1.5,{switched:false}).at(-1).q.wedge>.1);
});
test('A switch hockey stop swings round to the side you are looking over, and you see down the hill all the way',()=>{
  for(const lead of [0,.9,-.9]){
    const all=ride((p,t)=>{p.move=t<.5?lead:0;p.gas=t>1?-1:0;},2.4), side=Math.sign(all[55].p.neck);
    for(const x of all)if(x.t>1.5&&x.p.v>.5){
      assert.equal(Math.sign(x.p.slash),side);assert.equal(Math.sign(x.p.neck),side);
      const off=Math.abs(Math.atan2(Math.sin(x.p.yaw+x.p.neck-x.p.turn),Math.cos(x.p.yaw+x.p.neck-x.p.turn)));
      assert.ok(off<.25,'looking '+off.toFixed(2)+' rad away from the way you slide');
      assert.ok(x.q.twist*side>.6,'the chest does not open down the hill');
    }
  }
});
test('Starting switch with poles, both hands push in front of you, not behind',()=>{
  for(const x of ride(p=>{p.gas=1;},.9,{v:.01}))if(x.t>.5&&x.q.push>.9)for(const h of x.hands)assert.ok(h.z>x.hip.z+.1,'a hand is '+(h.z-x.hip.z).toFixed(2)+' m from the hips at '+x.t.toFixed(2)+' s');
});
test('Carving switch the chest stays quieter than the skis',()=>{
  const all=ride((p,t)=>{p.v=11;p.move=.8*Math.sin(t*2);},8).slice(200), span=f=>{const a=all.map(f);return Math.max(...a)-Math.min(...a);};
  assert.ok(span(x=>x.p.turn+x.q.twist)<.85*span(x=>x.p.turn),'chest swings '+span(x=>x.p.turn+x.q.twist).toFixed(2)+', skis '+span(x=>x.p.turn).toFixed(2));
});
