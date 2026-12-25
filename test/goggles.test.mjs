/* The goggle view: it wears the rider's own lens, and only in first person. The picture itself needs a graphics card, so it is checked by eye. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import '../public/wardrobe.js';
import {tintOf,makeGoggles} from '../public/goggles.js';
import {SUN} from '../public/mountain.js';
const lensesIn=f=>[...fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8').matchAll(/lens: '(#[0-9a-f]{6})'/g)].map(m=>m[1]);

test('Every lens color gives a tint you can still see through',()=>{
  const all=new Set([...lensesIn('wardrobe.js'),...lensesIn('hub.js'),'#000000','#ffffff']);
  assert.ok(all.size>10);
  for(const hex of all){
    const t=tintOf(hex), through=t.toArray().map(c=>c**.1); // the middle of the lens
    assert.ok(t.toArray().every(c=>c>0&&c<=1),hex);
    if(hex!=='#000000')assert.ok(Math.max(...t.toArray())>.999,hex);
    assert.ok(Math.min(...through)>.65,hex+' is too strong');
  }
});
test('The tint keeps the color of the lens, and an odd value falls back to the default',()=>{
  const [r,,b]=tintOf('#4aa3d8').toArray();assert.ok(b>r);
  const [r2,,b2]=tintOf('#ff7a1f').toArray();assert.ok(r2>b2);
  assert.deepEqual(tintOf('nonsense').toArray(),tintOf('#ff7a1f').toArray());
  assert.deepEqual(tintOf(undefined).toArray(),tintOf('#ff7a1f').toArray());
});
const fake=()=>{const drawn=[];return {drawn,shadowMap:{autoUpdate:true},target:null,getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},render(s,c){drawn.push({c:c.clone(),me:me.root.visible,shadows:this.shadowMap.autoUpdate,into:this.target});}};};
const me={root:{visible:true}}, eye=new T.PerspectiveCamera(80,1.7,.05,900);
test('The reflection is what is behind you, without you in it, and leaves everything as it was',()=>{
  const gl=fake(), g=makeGoggles(gl);eye.position.set(1,2,3);eye.rotation.set(-.2,.7,0);eye.updateMatrixWorld();
  g.set({},eye,{lens:'#4aa3d8',eyes:'goggles'},me,2,true);
  const [d]=gl.drawn, way=q=>new T.Vector3(0,0,-1).applyQuaternion(q);
  assert.ok(way(d.c.quaternion).dot(way(eye.quaternion))<-.999);assert.deepEqual(d.c.position.toArray(),[1,2,3]);
  assert.equal(d.me,false);assert.equal(d.shadows,false);assert.ok(d.into);
  assert.equal(me.root.visible,true);assert.equal(gl.shadowMap.autoUpdate,true);assert.equal(gl.target,null);
});
test('Slow phones draw it less often, then not at all',()=>{
  for(const [every,times] of [[2,6],[4,3],[0,0]]){const gl=fake(), g=makeGoggles(gl);for(let i=0;i<12;i++)g.set({},eye,{},me,every);assert.equal(gl.drawn.length,times);assert.equal(g.uniforms.seen.value,every?1:0);}
});
test('Sun only shines into the lens when you face it',()=>{
  const g=makeGoggles(fake());
  eye.position.set(0,0,0);eye.lookAt(SUN);eye.updateMatrixWorld();g.set({},eye,{},me,0);
  const s=g.uniforms.sun.value;assert.ok(Math.abs(s.x-.5)<.01&&Math.abs(s.y-.5)<.01&&s.w===1);
  eye.lookAt(SUN.clone().negate());eye.updateMatrixWorld();g.set({},eye,{},me,0);assert.equal(s.w,0);
});
test('The goggle mask and replay aperture use separate shader uniforms',()=>{
  const src=fs.readFileSync(new URL('../public/views.js',import.meta.url),'utf8');
  assert.doesNotMatch(src,/uniform float [^;]*\bopen\b/);
  assert.match(src,/uniforms\.aperture\.value/);
});
