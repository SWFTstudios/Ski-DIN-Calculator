/* Draws the computer riders (crowd.js). The nearest few get a full body with clothes that move. Everyone further off is a simple figure in the
   same colours, all of them drawn together (people.js), so a full mountain costs a phone hardly more than an empty one. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import {animateRide} from './freeride.js';
import {shovel} from './shovelview.js';
import {POSES,makePeople,newPose} from './people.js';
// Moving riders stay articulated through typical follow-camera distances. Beyond
// that use one rounded batch, never the distant town crowd's box silhouettes.
const RIDER_REACH=[55,Infinity];
const CLOSE=75, ROOM=3.6; // metres: how near someone gets a full body, and how near the camera they step out of the picture
// Keep a bounded wardrobe. Swap only hidden, ordinary riders for someone
// approaching the camera. Crew and replay actors can be in use elsewhere.
export function nextBody(all,active,cap){
  const dressed=all.filter(b=>b.r);
  const next=active.filter(b=>!b.r&&!b.vacant&&b.gap<CLOSE).sort((a,b)=>a.priority-b.priority)[0];
  if(dressed.length<cap)return {next:next||all.find(b=>!b.r&&!b.vacant)};
  if(!next)return {};
  const drop=dressed.find(b=>!b.r.root.visible&&!b.lead&&!b.crew&&!b.guest&&!b.by&&
    (!active.includes(b)||b.gap>CLOSE+15));
  return drop?{next,drop}:{};
}
export function makeCrowdView({scene,cam,build,ready=()=>true,most=20}){
  const spot=new THREE.Vector3(), people=makePeople({scene,most,cam,reach:RIDER_REACH,near:Math.min(most,10)}), pose=newPose(), at={x:0,y:0,z:0,yaw:0,pitch:0,roll:0,on:true}, how={}, looks=new WeakMap();
  const where=(p,course)=>spot.set(course.centre(p.s)+p.x,p.y,p.s);
  const lookOf=b=>{let l=looks.get(b);if(!l)looks.set(b,l={cm:b.cm,sport:b.sport,skin:b.skin||'#d9a98a',jacket:b.jacket,pants:b.pants,helmet:b.helmet||null,hat:b.hat||b.jacket,lens:'#2c2f36',deck:b.deck||'#33383d',poles:b.sport!=='board'});l.bib=b.bib||null;return l;};
  function figure(b,course){
    const p=b.p, sled=p.sled>0, board=b.sport==='board'&&!sled, down=Math.max(p.seat||0,p.tumble>0?.9:0), side=b.goofy?-1:1;course.at?.(p);where(p,course);
    at.on=!p.foot;at.x=spot.x;at.y=spot.y+(sled?.38:0);at.z=spot.z;at.yaw=course.turned(p.s)+p.yaw+(board?side*Math.PI/2:0);at.pitch=board?side*-p.edge*.6:(p.surface==='air'?0:-Math.atan(p.grade)*.5)+(p.pitch||0);at.roll=board?0:-p.edge*.6;
    how.crouch=sled?.75:p.surface==='air'?.6:p.crouch||0;how.down=down;how.across=board?-side:0;how.way=(b.cm||175)%7/7;pose.fill(0);POSES.ride(pose,p.time||0,how);people.put(lookOf(b),at,pose);
  }
  let previous=[];
  const off=b=>{if(b.r)b.r.root.visible=false;};
  return {
    /* `list` is everyone out now. `full` of them get a body, and `room` is how close to the lens they may come, nearer in a film than in play. Making a body takes long enough to see (gloves most of all), so it
       never happens here: someone without one yet stays a simple figure until ready() has made it. */
    draw(list,course,full,room=ROOM){
      for(const b of previous)if(!list.includes(b))off(b);
      previous=list.slice();
      people.start();
      const near=[];
      for(const b of list){b.gap=where(b.p,course).distanceTo(cam.position);// A skier behind the camera should not take the place of one right in front.
        spot.y+=1;spot.project(cam);
        const visible=spot.z>=-1&&spot.z<=1&&Math.abs(spot.x)<1.15&&Math.abs(spot.y)<1.3;
        b.priority=b.gap+(visible?0:100)-(b.r?.root.visible?2:0);near.push(b);}
      let used=0;
      near.sort((a,b)=>a.priority-b.priority).forEach(b=>{
        if(used>=full||b.gap>CLOSE||!b.r||!ready(b.r)){off(b);if(b.gap>=room)figure(b,course);return;}
        const was=b.r.root.visible;b.r.root.visible=true;if(!was)b.r.moved=null;
        if(!!b.r.bare!==!!b.p.foot){b.r.bare=!!b.p.foot;b.r.equip(!b.p.foot);} // on foot, nothing stays under the boots
        animateRide(b.p,b.r,course);shovel(b.p,b.r);if(!was)b.r.rest();
        if(b.r.root.position.distanceTo(cam.position)<room)off(b);else used++; // hidden riders never take a full-body slot
      });
      people.done();
    },
    // Getting a body ready while nothing moves, so it is there when you need it. Whoever is nearest goes first.
    ready(list){const b=list.filter(b=>!b.r).sort((a,b)=>a.gap-b.gap)[0];if(b){build(b);off(b);}return !!b;},
    hide(list){people.hide();previous.forEach(off);previous=[];list.forEach(off);},
    figures:()=>people.count
  };
}
