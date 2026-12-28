/* Puts the people at the base (basefolk.js) in the picture: how many there are today, what each one is doing, and how they move. */
import {lying,makeFolk} from './basefolk.js';
import {deckAt} from './inside.js';
import {HOP,LOOK,POSES,TWIST,makePeople,mixPose,newPose,waveOver} from './people.js';
const SEEN=420, FINE=130; // metres: how near the base has to be to draw anyone, and to move them on every frame
export function makeBaseView({scene,cam,most=130,close=null}){
  const people=makePeople({scene,most,shadows:true}), pose=newPose(), at={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};let base=null, folk=null, mid=null, clock=0, turn=0, ground=null, course=null;
  return {
    /* Fill a base with `count` people. `village` is one of the bases of this mountain (village.js), or null. `snow` says how high the ground is. */
    fill(c,village,count,snow,cast){course=c;ground=snow;base=village;folk=base?makeFolk(base,{count:Math.min(count,most),nobody:!(count>0),cast}):null;people.hide();close?.clear();
      if(base){const n=base.spots.length;mid=[base.spots.reduce((a,o)=>a+o.s,0)/n,base.spots.reduce((a,o)=>a+o.x,0)/n];}},
    get room(){return base?base.spots.length:0;}, get out(){return folk?folk.folk.filter(p=>p.doing!=='in').length:0;}, get folk(){return folk;},
    /* `me` is the player, or null when there is nobody to look at. `beat` is the music, in beats, if there is any. */
    draw(dt,{me=null,hidden,eye=cam.position,tall=1.75,alone=false,clear=null}={}){
      if(!folk)return;const x=course.centre(mid[0])+mid[1], away=Math.hypot(eye.x-x,eye.z-mid[0]);
      if(away>SEEN){people.hide();close?.hide();return;}
      clock+=dt;turn++;folk.step(dt,{me,hidden});if(away>FINE&&turn%3)return; // far off, every third frame will do
      const b=clock/(base.beat||.5);people.start();
      const all=clear?folk.folk.filter(p=>!clear(course.centre(p.s)+p.x,p.s)):folk.folk; // `clear` keeps people out of the picture while you look at something
      const real=close?.draw(all,dt,{c:course,me,tall,beat:b,on:!!me?.foot&&!alone}); // the ones near you have a real body (closeup.js)
      for(const p of all){
        if(p.doing==='in'||real?.has(p))continue;const X=course.centre(p.s)+p.x, y=Math.max(ground(p.s,p.x)+(p.up||0),deckAt(course,p.s,p.x)??-1e9);
        if(Math.hypot(X-cam.position.x,y+1-cam.position.y,p.s-cam.position.z)<1.1)continue; // nobody blocks the view
        if(!p.pose){p.pose=newPose();p.from=newPose();p.mix=1;p.was=p.doing;}
        const doing=p.with&&p.doing==='walk'?'stand':p.doing;if(p.was!==doing){p.from.set(p.pose);p.was=doing;p.mix=0;}
        p.mix=Math.min(1,p.mix+dt*(away>FINE?3:1)*(doing==='walk'?2.8:1.6));const k=p.mix*p.mix*(3-2*p.mix), l=p.look;
        pose.fill(0);(POSES[doing]||POSES.stand)(pose,clock+p.one*40,{way:p.one,talk:p.talk,hear:p.hear,laugh:p.laugh,stride:p.stride,h:p.h,beat:b+(p.one-.5)*.12,mug:l.mug,plate:l.plate,sport:l.sport,carry:p.carry});
        if(p.see!=null&&p.doing!=='glide'){pose[LOOK]=Math.max(-1.1,Math.min(1.1,p.see));pose[TWIST]+=pose[LOOK]*.2;}
        p.wave=(p.wave||0)+((p.hi>0?1:0)-(p.wave||0))*Math.min(1,dt*9);if(p.wave>.01)waveOver(pose,clock,p.wave,!!l.mug);
        mixPose(p.pose,p.from,pose,k);if(p.path)p.pose[HOP]=pose[HOP];
        p.high=p.high===undefined?y:p.high+(y-p.high)*Math.min(1,dt*9);
        const board=l.sport==='board'&&p.on;at.x=X;at.y=p.high;at.z=p.s;at.yaw=(course.open?0:course.turned(p.s))+p.way+(board?Math.PI/2:0);at.roll=p.on&&!board?-(p.edge||0)*.5:0;at.pitch=(board?-(p.edge||0)*.5:0)+1.35*lying(p);at.on=!!p.on;at.carry=!!p.carry;
        people.put(l,at,p.pose);
      }
      people.done();
    },
    get base(){return base;}, hide(){people.hide();close?.hide();}, get close(){return close;}, shade(on){people.shade(on);}
  };
}
