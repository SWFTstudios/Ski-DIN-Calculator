/* Snowballs in the air: where to aim, how they fly and whom they hit. No graphics and no feelings in here, see crowdlife.js.
   Places are [across, up, down the hill] in metres, the way the picture has them. */
const G=9.81, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const SPEED=15, FAR=24, R=.055, POCKETS=5, PACK=1.1; // m/s off the hand, metres anyone will try, its size, how many you carry, and seconds to pack one
/* The throw that lands on `to`, which moves at `vel`, from `from`. Not a rocket: it goes up a little and comes down. Null if it is too far. */
export function throwAt(from,to,vel=[0,0,0],speed=SPEED){
  let t=0, d=null;for(let i=0;i<4;i++){d=to.map((v,k)=>v+vel[k]*t-from[k]);t=Math.hypot(d[0],d[2])/(speed*.96)||.02;}
  const far=Math.hypot(...d);if(far>FAR*1.4||t>2.4)return null;return [d[0]/t,d[1]/t+.5*G*t,d[2]/t];
}
/* The same from somebody on the move, on skis say: the ball leaves the hand with their speed on top, so what counts is how the other one moves from
   where they are. `own` is their speed over the snow. */
export function throwFrom(own,from,to,vel=[0,0,0]){
  const v=throwAt(from,to,vel.map((n,i)=>n-own[i]));return v&&v.map((n,i)=>n+own[i]);
}
// Whom you mean: the nearest to the middle of where you face, within about 25 degrees. Nothing turns you, only the ball leaves the hand that way.
export function aimed(from,way,list,wide=.45){
  let best=null, least=1e9;for(const o of list){const x=o.at[0]-from[0], z=o.at[2]-from[2], d=Math.hypot(x,z);if(d>FAR||d<.8)continue;const off=Math.abs(Math.atan2(Math.sin(Math.atan2(x,z)-way),Math.cos(Math.atan2(x,z)-way)));if(off>wide)continue;const cost=off*14+d*.35;if(cost<least){least=cost;best=o;}}
  return best;
}
export function makeBalls(most=16){
  const list=[];
  return {list,
    throw(from,vel,by,to=null){if(list.length>=most)list.shift();const b={at:[...from],vel:[...vel],by,to,t:0,gone:false};list.push(b);return b;},
    /* `people` are {at:[x,feet,z], tall, who}. `ground(x,z)` is how high the snow is. `hit(ball,person)` gets null when it lands in the snow. */
    step(dt,people,ground,hit){
      const n=Math.max(1,Math.ceil(dt/.012)), h=dt/n;
      for(const b of list)for(let i=0;i<n&&!b.gone;i++){
        b.t+=h;b.vel[1]-=G*h;for(let k=0;k<3;k++)b.at[k]+=b.vel[k]*h;
        const got=people.find(p=>p.who!==b.by&&Math.hypot(p.at[0]-b.at[0],p.at[2]-b.at[2])<.33&&b.at[1]>p.at[1]&&b.at[1]<p.at[1]+p.tall+.06);
        if(got){b.gone=true;hit(b,got);}else if(b.at[1]<ground(b.at[0],b.at[2])||b.t>5){b.gone=true;hit(b,null);}
      }
      for(let i=list.length;i--;)if(list[i].gone)list.splice(i,1);
    },
    clear(){list.length=0;}};
}
// How well somebody throws: a small mistake each time, bigger from further off.
export const wild=(vel,k,rand=Math.random)=>vel.map((v,i)=>v+(rand()-.5)*2*k*(i===1?.6:1));
