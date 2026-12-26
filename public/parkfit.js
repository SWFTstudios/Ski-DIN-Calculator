/* How a jump in your own park rides: the crew's test run. A rider who stands up and lets it run from the top reaches the piece at the speed the hill
   gives, and the real ride physics take it from there, so the arc you see while building is the one you will fly. No graphics in here. */
import {spawn,advance,pop} from './freeride.js';
// Speed at each metre down the hill, in m/s. Each jump landed on the way costs a little.
export function speeds(course){
  const jumps=course.features.filter(f=>f.kind==='jump'&&f.land>5), v2=[4];
  for(let s=1;s<=course.finish;s++){const v=v2[s-1]*(jumps.some((f,i)=>Math.round(f.s+20)===s&&!jumps.slice(0,i).some(o=>Math.abs(o.s-f.s)<20))?.93:1);v2.push(Math.max(4,v+2*(9.81*(course.base(s-1)-course.base(s))-.045*9.81-.00357*v)));}
  return s=>Math.sqrt(v2[Math.max(0,Math.min(v2.length-1,Math.round(s)))]);
}
/* Ride one jump: {path:[[s,x,y],...], air, speed, says}, where `says` is 'good', 'short', 'long' or 'hard'. The path starts at the lip. */
export function testJump(course,f,popped=false,speed=speeds(course)){
  // Start in clear snow: just past whatever stands above it on the same line.
  const clear=Math.max(4,...course.features.filter(o=>o!==f&&o.s<f.s&&Math.abs(o.x-f.x)<((o.width||o.w)+f.width)/2).map(o=>o.s+o.end)), from=Math.min(f.s-1,Math.max(clear,f.s-22));
  const p=Object.assign(spawn(course,from,f.x),{going:true,v:speed(from),level:'beginner'}), path=[], lip=f.s+f.lip;let done=!popped, air=0, v=0, down=null;
  p.grade=course.pitch(from);p.vy=p.v*p.grade/Math.hypot(1,p.grade);
  for(let t=0;t<9&&p.s<f.s+f.end+30;t+=1/120){
    if(!done&&p.s>lip-1.2&&p.surface==='snow'){pop(p,course);done=true;}
    if(p.s<lip)v=p.v;
    advance(p,course,1/120);
    if(p.surface==='air'&&p.s>=lip-1.5){air+=1/120;if(path.length<400)path.push([p.s,p.x,p.y]);}
    else if(air>.15){down=p.s;break;}
  }
  const fell=p.stats.falls>0||p.down>0, at=down===null?0:down-f.s;
  return {path,air,speed:v||speed(f.s),says:at<f.knuckle-1.5?'short':at>f.knuckle+f.land*.8?'long':fell?'hard':'good'};
}
