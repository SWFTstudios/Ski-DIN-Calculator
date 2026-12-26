/* The goggle view: it wears the rider's own lens, and only in first person. The picture itself needs a graphics card, so it is checked by eye. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import '../public/wardrobe.js';
import {tintOf,makeGoggles} from '../public/goggles.js';
import {makeLens} from '../public/views.js';
import {SUN} from '../public/mountain.js';
const lensesIn=f=>[...fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8').matchAll(/lens: '(#[0-9a-f]{6})'/g)].map(m=>m[1]);

test('Every lens color gives a tint you can still see through',()=>{
  const all=new Set([...lensesIn('wardrobe.js'),...lensesIn('hub.js'),'#000000','#ffffff']);
  assert.ok(all.size>10);
  for(const hex of all){
    const t=tintOf(hex), through=t.toArray().map(c=>c**.1); // the middle of the lens
    assert.ok(t.toArray().every(c=>c>0&&c<=1),hex);
    assert.ok(Math.min(...through)>.65,hex+' is too strong');
  }
});
test('What you see through a lens is the color of that lens, about as strongly for every color, and dark glass is darker',()=>{
  const hsl={}, own={};
  for(const hex of ['#ff7a1f','#e33b2f','#a0389a','#4aa3d8','#58b04a','#e8b23a']){
    const t=tintOf(hex).toArray();new T.Color(...t).getHSL(hsl,T.LinearSRGBColorSpace);new T.Color(hex).getHSL(own,T.LinearSRGBColorSpace);
    assert.ok(Math.abs((hsl.h-own.h+1.5)%1-.5)<.06,hex+' looks like another color');
    const seen=t.map(c=>c**.1);assert.ok(Math.max(...seen)>.99&&Math.min(...seen)<.75,hex+' is too faint');
  }
  assert.ok(Math.min(...tintOf('#c9ced2').toArray().map(c=>c**.1))>.95,'silver is nearly clear');
  assert.ok(Math.max(...tintOf('#24282c').toArray().map(c=>c**.1))<.8,'smoke is dark');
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

/* A stand-in for the renderer. It hands over every lens shader, and can turn one down the way a phone's graphics card might. */
const screenOf=refuse=>{
  const seen=[], props=new Map();
  return {seen,shadowMap:{autoUpdate:true},capabilities:{maxSamples:4},target:null,direct:0,
    properties:{get:m=>props.get(m)||{}},getDrawingBufferSize:v=>v.set(90,160),getRenderTarget(){return this.target;},setRenderTarget(t){this.target=t;},
    render(s){const m=s.children[0]?.material;if(m?.isShaderMaterial){seen.push(m);props.set(m,{currentProgram:{diagnostics:refuse?.(m)?{runnable:false}:undefined}});}else if(!this.target)this.direct++;}};
};
const hill=new T.Scene(), worn={o:{},me,every:1,moving:true}, soft={grade:'film',soft:true,focus:5};
test('No lens shader names the same thing twice, or uses something it is never given',()=>{
  const gl=screenOf(), lens=makeLens(gl);
  lens(hill,eye,1);lens(hill,eye,1);lens(hill,eye,1,[],1/60,false,worn);lens(hill,eye,1,[],1/60,false,null,soft);
  const kinds=new Set(gl.seen);assert.equal(kinds.size,3);
  for(const m of kinds){
    const on=Object.keys(m.defines), stack=[], names=[];
    for(const line of m.fragmentShader.replace(/\/\*[\s\S]*?\*\//g,'').split('\n').map(l=>l.replace(/\/\/.*/,''))){
      const d=line.match(/^\s*#ifdef (\w+)/);if(d){stack.push(on.includes(d[1]));continue;}
      if(/^\s*#endif/.test(line)){stack.pop();continue;}
      if(stack.includes(false))continue;
      const u=line.match(/^\s*uniform\s+(?:(?:highp|mediump|lowp)\s+)?\w+\s+([^;]+);/);
      if(u)names.push(...u[1].split(',').map(n=>n.trim().replace(/\[.*/,'')));
    }
    assert.ok(names.length>8);
    assert.deepEqual(names.filter((n,i)=>names.indexOf(n)!==i),[],on+' names a uniform twice');
    for(const n of names)assert.ok(n in m.uniforms,n+' is never set');
  }
});
test('If a phone turns the goggle shader down, first person still draws the hill',()=>{
  const gl=screenOf(m=>'GOGGLES' in m.defines), lens=makeLens(gl), warn=console.warn;console.warn=()=>{};
  try{
    lens(hill,eye,0,[],1/60,false,worn);assert.equal(gl.direct,1,'the first picture');
    lens(hill,eye,0,[],1/60,false,worn);assert.equal(gl.direct,2);assert.equal(gl.seen.length,1,'not tried again');
    lens(hill,eye,1,[],1/60,false,worn);assert.equal(gl.seen.at(-1).defines.GOGGLES,undefined,'the blur still works');
  }finally{console.warn=warn;}
});
test('The goggle shader never raises a number that can be negative to a power',()=>{
  assert.doesNotMatch(fs.readFileSync(new URL('../public/goggles.js',import.meta.url),'utf8'),/pow\(p\./);
});
