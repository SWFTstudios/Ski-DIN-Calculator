import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import {makeLight,makeNight} from '../public/mountain.js';
import {makeCourse,RUNS} from '../public/course.js';

test('night lamps stay on the hill, snow scales down and day restores the original light',()=>{
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(),far=new T.Group(),light=makeLight(scene);
  const sky=scene.background.clone();
  globalThis.document={createElement:()=>({getContext:()=>({createRadialGradient:()=>({addColorStop(){}}),fillRect(){}})})};
  const draw=makeNight(scene,light,far);
  delete globalThis.document;
  const group=scene.children.at(-1),snow=group.children[0];
  for(const run of Object.values(RUNS)){
    const course=makeCourse(run);
    for(const z of [0,4,8,60,course.finish-2]){
      cam.position.z=z;
      draw(true,course,cam,400,1,640,0,false);
      assert.equal(far.visible,false);
      assert.equal(snow.visible,!course.decor.indoor);
      for(const post of group.children.filter(k=>k.isGroup&&k.visible)){
        const {x,y,z}=post.position;
        assert.ok(Number.isFinite(y));
        assert.ok(Math.abs(x-course.centre(z))>course.half(z));
      }
    }
    draw(true,course,cam,400,2,640,2,true);
    assert.equal(snow.geometry.drawRange.count,450);
    draw(false,course,cam,400,2,640,2,false);
    assert.ok(scene.background.equals(sky)&&far.visible&&!group.visible);
    assert.equal(scene.fog.far,400);
    assert.equal(light.sun.intensity,2.35);
  }
});
