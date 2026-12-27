/* Seeing your own body at the edge of first person: how far down it reaches, that the middle never changes, and when it opens and closes. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {bent,sighted,makeSight,SIGHT} from '../public/sight.js';
const views=[[80,16/9],[96,.47]].map(([fov,aspect])=>{const c=new T.PerspectiveCamera(fov,aspect,.05,900);c.updateMatrixWorld();return c;});
const see=(cam,down,side=0)=>{const v=new T.Vector3(side,-Math.tan(down*Math.PI/180),-1).project(cam);return [v.x,v.y];};
test('The edge takes in what is 70° down, as eyes do, on a wide screen and on a phone',()=>{
  for(const cam of views){
    assert.ok(see(cam,70)[1]<-1.5,'a plain picture never shows it');
    const [,y]=bent(...see(cam,70),1,cam);assert.ok(y>-1&&y<-.6,'70° down is at '+y);
    assert.ok(bent(...see(cam,78),1,cam)[1]<-1,'nothing past what eyes see');
  }
});
test('The middle and everything above it stay where they were, and lower points keep their order',()=>{
  for(const cam of views){
    for(const p of [[0,.1],[.6,.5],[-1,1]])assert.deepEqual(bent(...p,1,cam),p);
    let was=1;for(let d=0;d<76;d+=3){const [x,y]=bent(...see(cam,d,.5),1,cam);assert.ok(y<was&&Number.isFinite(x)&&x>0);was=y;}
    assert.deepEqual(bent(.3,-.8,0,cam),[.3,-.8]);
  }
});
test('It closes in quickly for a trick, never all the way, and opens slowly after',()=>{
  const mem={}, ride={surface:'snow',v:10}, trick={surface:'air',v:14,spin:6,gr:true};
  const start=sighted(ride,mem,1/60);assert.ok(start>.85);
  let n=0;while(sighted(trick,mem,1/60)>.4)n++;assert.ok(n<40,'took '+n);
  for(let i=0;i<300;i++)sighted(trick,mem,1/60);assert.ok(mem.sight>.2&&mem.sight<.3);
  let m=0;while(sighted(ride,mem,1/60)<.7)m++;assert.ok(m>n&&m<120,'took '+m);
  assert.equal(sighted(trick,{sight:.3},1/60,true),sighted(ride,{},1/60,true),'less motion: it never moves');
});
test('The wide drawing covers everything the bent picture asks for, and leaves the renderer as it was',()=>{
  const gl={shadowMap:{autoUpdate:true},at:'screen',drawn:[],getRenderTarget(){return this.at;},setRenderTarget(t){this.at=t;},render(s,c){this.drawn.push(c.projectionMatrix.clone());}};
  for(const cam of views){
    const s=makeSight(gl);s.set({},cam,1,900,0);const u=s.uniforms, a=u.lowAt.value, b=u.bends.value;
    assert.ok(a.x>=1+b.y&&a.z<=-(1+b.x)&&a.y>.1);assert.equal(gl.at,'screen');assert.equal(gl.shadowMap.autoUpdate,true);
  }
  assert.match(SIGHT,/vec4 picture/);
});
