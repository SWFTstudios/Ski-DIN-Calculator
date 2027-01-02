/* Rides a line on a park without drawing it. ride({hill,items},line,job) gives when each feature is met and left, what the game called out, and any fall. */
import {spawn,advance} from '../../public/freeride.js';import {makeCourse,wayOf} from '../../public/course.js';import {encode,decode} from '../../public/parks.js';import {rider} from '../landing/line.mjs';
export function ride(park,line,J={}){
  const run=encode(park);if(!/^own1[a-d]/.test(run)||!decode(run))throw Error('this park cannot be built: '+JSON.stringify(park));
  let dice=J.seed||7;const real=Math.random;Math.random=()=>(dice=dice*16807%2147483647)/2147483647;
  try{
    const c=makeCourse(wayOf(run)),{lined}=rider(c,J),p=Object.assign(spawn(c,46,0),{going:true,level:'beginner',board:false,v:9}),go=lined(p,line),marks=[],said=[];let was='snow',msg='',fell=0;
    for(let t=0;t<(J.ride||60)&&!p.done;t+=1/60){go(t);advance(p,c,1/60,false,true);
      if(p.msg&&p.msg!==msg)said.push([+t.toFixed(2),msg=p.msg]);if(!fell&&p.stats?.falls)fell=+t.toFixed(2);
      if(p.surface!==was){marks.push([+t.toFixed(2),p.surface,+p.s.toFixed(1),+p.v.toFixed(1),+p.x.toFixed(1),+((p.yaw-p.turn)*57.3).toFixed(0)]);was=p.surface;}
    }
    return {run,marks,said,fell,end:+p.s.toFixed(0)};
  }finally{Math.random=real;}
}
