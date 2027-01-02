/* Presses on skis, held against footage and photos of real ones. On the nose: tails high, the front of the skis bent flat on the
   snow, chest folded forward, arms wide, and the weight right over the bend. On the tail: tips high, sitting back over the bend. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {spawn,advance,animateRide,pop,loadPad,neutral} from '../public/freeride.js';
import {plainSlope} from '../public/course.js';
import {makeRider} from '../public/rider.js';
const deg=180/Math.PI;
const ride=(hill,o={})=>{const p=Object.assign(spawn(hill,50),{going:true,level:'beginner',v:10},o);p.grade=hill.pitch(50);p.vy=p.v*p.grade/Math.hypot(1,p.grade);return p;};
const skis=r=>{const list=[];r.root.traverse(m=>{if(m.isMesh&&m.material.defines?.WIDE)list.push(m);});return list;};

test('A held nose press lifts the tails high, lies the bent tips on the snow and folds the body over them',()=>{
  for(const cm of [110,175,205])for(const slope of [8,18]){
    const hill=plainSlope(slope),r=makeRider({sport:'ski',cm,kg:cm*.42}),p=ride(hill,{pressure:1}),v=new T.Vector3(),name=cm+' cm on '+slope+'°';
    for(let i=0;i<60;i++){advance(p,hill,1/60);animateRide(p,r,hill);}
    r.root.updateMatrixWorld(true);
    for(const m of skis(r)){
      const a=m.geometry.attributes.position,over=[];
      for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);over.push([a.getZ(i),v.y-hill.height(v.z,v.x)]);}
      const low=Math.min(...over.map(x=>x[1])),flat=over.filter(x=>x[1]<low+.03).map(x=>x[0]);
      assert.ok(Math.abs(low)<.03,name+' leaves the snow by '+low);
      assert.ok(Math.max(...over.filter(x=>x[0]<0).map(x=>x[1]))>.38*r.H,name+' tails too low');
      assert.ok(Math.max(...flat)-Math.min(...flat)>.15*r.half,name+' stands on a point instead of lying flat');
    }
    const b=r.touch.body;
    assert.ok(b.back>50&&b.back<75,name+' back '+b.back);assert.ok(Math.max(...b.knees)<75,name+' knees '+b.knees);assert.ok(b.ankles.every(a=>a>-2&&a<20),name+' ankles '+b.ankles);
    // Rough weight of the body, measured along the snow from where the skis touch: legs, back, then head and arms.
    const j=r.joints(),at=q=>r.body.localToWorld(q.clone()),hip=at(j.hip),neck=at(j.neck),mid=hip.clone().multiplyScalar(.62).addScaledVector(neck,.38);
    v.set(0,0,0);for(const i of [0,1])v.addScaledVector(at(j.knees[i]),.16);v.addScaledVector(mid,.48).addScaledVector(neck,.2);
    const lie=Math.atan(hill.pitch(50)),off=(v.z-p.s)*Math.cos(lie)+(v.y-p.y)*Math.sin(lie);
    assert.ok(Math.abs(off)<.16*r.H,name+' weight is '+off.toFixed(2)+' m from the bend');
    r.dispose();
  }
});
test('A tail press lifts the tips, lies the bent tails on the snow and sits you back over them, further with the stick pulled back',()=>{
  for(const cm of [110,175,205])for(const heading of [0,Math.PI]){
    const hill=plainSlope(12),v=new T.Vector3(),name=cm+' cm'+(heading?' switch':'');
    const look=gas=>{
      const r=makeRider({sport:'ski',cm,kg:cm*.42}),p=ride(hill,{pressure:-1,gas,heading});
      for(let i=0;i<80;i++){advance(p,hill,1/60);animateRide(p,r,hill);}
      r.root.updateMatrixWorld(true);let tips=9;
      for(const m of skis(r)){
        const a=m.geometry.attributes.position,over=[];
        for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);over.push([a.getZ(i),v.y-hill.height(v.z,v.x)]);}
        const low=Math.min(...over.map(x=>x[1])),flat=over.filter(x=>x[1]<low+.03).map(x=>x[0]);
        assert.ok(Math.abs(low)<.03,name+' leaves the snow by '+low);assert.ok(Math.max(...flat)<0,name+' is not on the tails');
        assert.ok(Math.max(...flat)-Math.min(...flat)>.15*r.half,name+' stands on a point instead of lying flat');
        tips=Math.min(tips,Math.max(...over.filter(x=>x[0]>0).map(x=>x[1]))/r.H);
      }
      const b=r.touch.body,j=r.joints(),at=q=>r.body.localToWorld(q.clone()),hip=at(j.hip),neck=at(j.neck),mid=hip.clone().multiplyScalar(.62).addScaledVector(neck,.38);
      assert.ok(b.back>5&&b.back<32,name+' back '+b.back);assert.ok(Math.max(...b.knees)>40&&Math.max(...b.knees)<85,name+' knees '+b.knees);
      v.set(0,0,0);for(const i of [0,1])v.addScaledVector(at(j.knees[i]),.16);v.addScaledVector(mid,.48).addScaledVector(neck,.2);
      const lie=Math.atan(hill.pitch(50)),off=((v.z-p.s)*Math.cos(lie)+(v.y-p.y)*Math.sin(lie))/r.H*(heading?-1:1);
      assert.ok(Math.abs(off)<.15,name+' weight is '+off.toFixed(2)+' from the bend');r.dispose();
      return {tips,off,back:b.back};
    };
    const easy=look(0),deep=look(-1);
    assert.ok(easy.tips>.36,name+' tips too low '+easy.tips);assert.ok(deep.tips>easy.tips+.07,name+' bends no more when pulled back');
    assert.ok(deep.off<easy.off&&deep.back<easy.back,name+' does not lean further back');
  }
});
test('Pulling back in a tail press or butter leans you back and never brakes, however it was started, and brakes work again after',()=>{
  const hill=plainSlope(8);
  for(const board of [false,true])for(const how of ['key','rim','pop'])for(const move of [0,.7]){
    const p=ride(hill,{board}),name=[how,board,move].join(' ');p.gas=how==='pop'?-1:0;
    if(how==='key')p.pressure=-1;else if(how==='rim')p.padPressure=-1;else loadPad(p,0,0,hill);
    advance(p,hill,.3,board);const v=p.v;p.gas=-1;let most=0;
    for(let i=0;i<48;i++){p.move=i>12?move:0;advance(p,hill,1/60,board);most=Math.max(most,p.brake,Math.abs(p.slash),p.plow);}
    assert.ok(most<.02,name+' brakes '+most);assert.ok(p.sitBack>.9,name);assert.ok(p.v>v-.4,name+' slows down');
    neutral(p);p.pressure=0;advance(p,hill,.9,board);assert.ok(p.sitBack<.01);assert.ok(Math.abs(p.press)<.05);
    p.gas=-1;advance(p,hill,.5,board);assert.ok(p.brake>.8,name+' has no brakes afterwards');
  }
  // Let the press go but keep the stick back: a moment to let go of it, and then it is asking to stop.
  const p=ride(hill,{pressure:-1,gas:-1});advance(p,hill,.6);p.pressure=0;advance(p,hill,.3);assert.ok(p.brake<.05);advance(p,hill,1);assert.ok(p.brake>.8);
});
// Riding along the back is about 6 degrees over, so 24 by a third of the press means the chest went first.
test('The chest leads into a press and nothing jumps going in, holding, popping off or landing',()=>{for(const end of [1,-1]){
  const hill=plainSlope(9),r=makeRider({sport:'ski'}),p=ride(hill),v=new T.Vector3();let last=null,most=0,lead=false;
  for(let i=0;i<180;i++){
    p.pressure=i>20&&i<80?end:0;p.gas=end<0&&i>35&&i<60?-1:0;if(i===70)pop(p,hill);
    advance(p,hill,1/60);animateRide(p,r,hill);r.root.updateMatrixWorld(true);
    if(i<40&&end>0&&p.press>.2&&p.press<.4&&r.touch.body.back>24)lead=true;
    const now=[r.head,...r.hands].map(h=>h.getWorldPosition(new T.Vector3()).sub(v.set(p.x,p.y,p.s)));
    if(last)now.forEach((n,k)=>{most=Math.max(most,n.distanceTo(last[k]));});
    last=now;
  }
  assert.ok(lead||end<0);assert.ok(most<.16,end+' moved '+most.toFixed(3)+' m in one frame');r.dispose();
}});
test('The skis are straight again after a press, and slides across a rail keep their own shape',()=>{
  const r=makeRider({sport:'ski'}),a=skis(r).map(m=>[m.geometry.attributes.position,m.geometry.attributes.normal]),was=a.map(x=>x.map(y=>y.array.slice()));
  r.pose({press:1});assert.notDeepEqual(a[0][0].array,was[0][0]);assert.ok(r.bite({press:1})>.3);
  r.pose({press:-1});assert.ok(r.bite({press:-1})<-.3);assert.ok(r.bite({press:-1,sitBack:1})<0);
  r.pose({});a.forEach((x,i)=>x.forEach((y,k)=>assert.deepEqual(y.array,was[i][k])));
  for(const press of [-1,1])assert.equal(r.bite({press,crossRail:1}),0);r.dispose();
  const b=makeRider({sport:'board'});assert.equal(b.bite({press:1}),0);b.dispose();
});
test('A pop pushes square to the snow: none of it is lost along the slope, however steep',()=>{
  for(const slope of [0,8,18,30])for(const press of [0,1]){
    const hill=plainSlope(slope),p=ride(hill,{press});
    const lie=p.grade,c=1/Math.hypot(1,lie),along=[c,lie*c],out=[-lie*c,c],before=[p.v*c,p.v*c*lie];
    pop(p,hill);assert.equal(p.surface,'air');
    const kick=[p.v-before[0],p.vy-before[1]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
    assert.ok(dot(kick,out)>2);assert.ok(Math.abs(dot(kick,along))<1e-9,slope+'° slips '+dot(kick,along));
  }
});
