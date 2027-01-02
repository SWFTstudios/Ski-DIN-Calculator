// Standing still in a storm turns you into a snowman, and moving bursts it.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../public/vendor/three-0.170.0.module.min.js';
import {icing,makeSnowman,makeShards,reach,WHOLE} from '../public/snowman.js';
import {makeCaked} from '../public/caked.js';

const DT=1/30, stands=()=>({surface:'snow',v:0,iced:0}), go=(p,secs,fall)=>{const said=[];for(let t=0;t<secs;t+=DT){const s=icing(p,DT,fall);if(s)said.push(s);}return said;};
test('a storm buries you in about a minute and a half, and says so once',()=>{
  const p=stands();assert.deepEqual(go(p,WHOLE*.5,1),[]);assert.ok(p.iced>.45&&p.iced<.55);
  assert.deepEqual(go(p,WHOLE,1),['done']);assert.equal(p.iced,1);
});
test('ordinary snow takes longer, and clear air, mist and a roof never do it',()=>{
  const p=stands();go(p,WHOLE,.45);assert.ok(p.iced>.2&&p.iced<.5);
  for(const fall of [0,.3]){const q=stands();go(q,300,fall);assert.equal(q.iced,0);}
});
test('it stays when the snow stops, and anything you do breaks it',()=>{
  for(const act of [{v:1},{surface:'air'},{tumble:1},{hop:.2},{toss:.1},{gestT:.2},{seat:1},{fix:{}}]){
    const p=stands();go(p,WHOLE+5,1);go(p,30,0);assert.equal(p.iced,1);
    Object.assign(p,act);assert.equal(icing(p,DT,1),'free',JSON.stringify(act));assert.equal(p.iced,0);
  }
  const p=stands();assert.equal(icing({...p,v:5},DT,1),'','nobody breaks out of nothing');
});
test('you can be snowed in sitting down too',()=>{const p={...stands(),seat:0};go(p,1,1);p.seat=1;go(p,WHOLE+5,1);assert.equal(p.iced,1);});
test('the snow only ever grows, and ends up whole all the way round',()=>{
  for(const part of [0,1,2])for(const up of [-1,0,1])for(const wind of [-1,1])for(const n of [0,1]){
    let was=0;for(let k=0;k<=1;k+=.05){const r=reach(k,part,up,wind,n);assert.ok(r>=was-1e-9);was=r;}
    assert.ok(Math.abs(reach(1,part,up,wind,n)-1)<1e-6);
  }
});
test('every corner is a real number, standing or sitting, and the face comes last',()=>{
  const H=1.75, man=makeSnowman(H), o={hip:new THREE.Vector3(0,.9,0),neck:new THREE.Vector3(0,1.42,.05),head:new THREE.Vector3(0,1.6,.06),turn:0,look:.3,wind:new THREE.Vector3(3,0,1),goggles:true};
  for(const hip of [.9,.15])for(const k of [.05,.4,.8,1]){
    o.hip.y=hip;o.neck.y=hip+.52;o.head.y=hip+.7;man.show(k,o);
    for(const b of man.balls)for(const n of ['position','normal','color'])assert.ok(b.g.attributes[n].array.every(Number.isFinite),n);
    assert.ok(man.lumps().every(l=>l.every(Number.isFinite)));
    assert.equal(man.head.children[0].visible,k===1,'carrot at '+k);
  }
  // No gap at the waist of somebody who stands.
  o.hip.y=.9;o.neck.y=1.42;o.head.y=1.6;man.show(1,o);const [low,mid]=man.balls.map(b=>{const p=b.g.attributes.position.array;let a=9,z=-9;for(let i=1;i<p.length;i+=3){a=Math.min(a,p[i]);z=Math.max(z,p[i]);}return [a+b.mesh.position.y,z+b.mesh.position.y];});
  assert.ok(low[1]>mid[0]+.04,`${low[1]} ${mid[0]}`);assert.ok(low[0]<-.05,'it stands in the snow');
  man.show(0,o);assert.equal(man.on,false);man.dispose();
});
test('the pieces fly, land and melt away',()=>{
  const scene=new THREE.Scene(), s=makeShards(scene);s.burst([[0,1,0,.4],[0,1.5,0,.2]],0,2,1);s.step(DT,()=>0);assert.ok(s.mesh.visible);
  for(let t=0;t<3;t+=DT){s.step(DT,()=>0);assert.ok(s.all.every(x=>x.y>-.2));}assert.equal(s.mesh.visible,false);
});
test('clothes are white under it',()=>{const c=makeCaked();c.cover(1);assert.ok(c.on.dust>.9&&c.on.crown===1);c.cover(.1);assert.ok(c.on.dust>.9);for(const k in c.on)assert.ok(c.on[k]<=1);});
