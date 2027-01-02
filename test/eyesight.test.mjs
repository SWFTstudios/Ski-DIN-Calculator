/* The POV picture on the trick pages: your own shoulders, chest and upper arms stay low, as they do for real eyes. Hands and skis out in front may be anywhere. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../public/vendor/three-0.170.0.module.min.js';
import TRICKS from '../public/tricks.js';
import HOWTO from '../public/howto.js';
import {dial} from '../public/rider.js';
import {moveOf} from '../public/trickmoves.js';
import {cam,makeShow,newEyes,throughGoggles} from '../public/showroom.js';
const IDS=['swmisty5','swmisty7','sw900','sw180','cork5-mute','360safety','b-frontflip','b-backflip','b-fs900-tail','b-switch-bs540','b-butter','b-fs-50'];
/* The highest any near part of the trunk or an upper arm stands in the picture, in degrees from its middle, for every thirtieth of a second. */
function heights(id,aspect){
  const t=TRICKS.all.find(t=>t.id===id), show=makeShow(moveOf(t,HOWTO.plan(t,dial(t.sport==='board')))), mem=newEyes(), v=new T.Vector3(), out=[];cam.aspect=aspect;
  for(let u=0;u<show.length;u+=1/30){
    show.to(u);throughGoggles(show,mem,u?1/30:.5);show.r.root.updateMatrixWorld(true);cam.updateMatrixWorld();const j=show.r.joints();let top=-90;
    for(const i of [0,1])for(const [a,b,k] of [['shoulders','shoulders',0],['shoulders','elbows',.5],['elbows','elbows',0],['shoulders','hips',.4]]){
      v.copy(j[a][i]).lerp(j[b][i],k).applyMatrix4(show.r.body.matrixWorld).applyMatrix4(cam.matrixWorldInverse);
      const wide=Math.atan(Math.tan(cam.fov*Math.PI/360)*aspect);if(v.z<-.06&&v.length()<.45&&Math.abs(Math.atan2(v.x,-v.z))<wide)top=Math.max(top,Math.atan2(v.y,-v.z)*180/Math.PI);
    }
    out.push([u,top]);
  }
  return out;
}
test('In the POV view your own shoulders, chest and upper arms stay low in the picture, on a phone and on a computer',()=>{
  const high=[];let n=0;
  for(const aspect of [.56,1.7])for(const id of IDS)for(const [t,top] of heights(id,aspect)){n++;if(top>-20)high.push(`${id} ${aspect} at ${t.toFixed(2)} s: ${top.toFixed()}°`);}
  assert.ok(high.length<n*.01,high.length+' of '+n+' moments: '+high.slice(0,12).join(', '));
});
