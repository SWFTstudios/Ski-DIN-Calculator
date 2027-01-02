/* Records a ride as movement, not as pixels: every number, word and yes/no on the rider's state, up to 60 times a second.
   Played back, the same rider rides the same line, so a replay can be filmed from any camera at any speed.
   A minute takes about 2 MB. New fields in freeride.js are picked up by themselves as long as they are plain values, or a small object of plain values. */
import {NAMED} from './handling.js';
const SKIP=new Set(['peek','onWall','wallGone','wallPush','capture','goes','help','turning','runners','holds','rail','stats','approach','missed','nextRail','railFlight','takeoff','grabs','boned','chain','windup','swap','others','sim','far','knew','sale','sold','path','soaked','soakBy','pushing','leap','touches','folk','walls','toPast','lookAt','waits','still','idleAt','idlePick','pocketFor','habitual','habitAt','eyed','lately','strolls','slowly','chilly','planting','plantFrom','plantT']);
const small=v=>v&&typeof v==='object'&&!Array.isArray(v);
const MOST=300; // seconds in one take

function read(p,course,nums,extra){
  const words={};
  for(const k in p){
    if(SKIP.has(k))continue;
    const v=p[k];
    if(typeof v==='number'){if(Number.isFinite(v))nums[k]=v;}
    // The numbers inside a small object go with the other numbers, so they blend and don't fill up the words.
    else if(small(v)){const o=words[k]={};for(const i in v)if(typeof v[i]==='number'){if(Number.isFinite(v[i]))nums[k+'.'+i]=v[i];}else o[i]=v[i];}
    else if(v!==undefined&&typeof v!=='function')words[k]=v;
  }
  p.runners.forEach((r,i)=>{nums['runners.'+i]=r.y;});
  for(const id in p.holds)nums['holds.'+id]=p.holds[id];
  if(p.rail)words.rail=(course.grinds||course.features).indexOf(p.rail);
  return JSON.stringify(Object.assign(words,extra));
}
export function track(every){
  const cols=[], index={}, rows=[], times=[], words=[];
  let last=-9;
  return {
    add(t,p,course,extra){
      if(t-last<every*.92)return;
      last=t;
      const nums={}, w=read(p,course,nums,extra), row=[];
      for(const k in nums){if(!(k in index)){index[k]=cols.length;cols.push(k);}row[index[k]]=nums[k];}
      rows.push(Float32Array.from(cols,(k,i)=>row[i]??0));times.push(t);
      if(words.at(-1)?.[1]!==w)words.push([rows.length-1,w]);
    },
    // Numbers that never changed are kept once.
    done(){
      const n=rows.length, at=(r,i)=>rows[r][i]??0, fixed={}, live=[];
      cols.forEach((k,i)=>{for(let r=1;r<n;r++)if(at(r,i)!==at(0,i)){live.push(i);return;}fixed[k]=at(0,i);});
      const data=new Float32Array(n*live.length);
      for(let r=0;r<n;r++)live.forEach((c,i)=>{data[r*live.length+i]=at(r,c);});
      return {cols:live.map(i=>cols[i]),fixed,data,time:Float32Array.from(times),words};
    }
  };
}
/* Everything that happens on one run. `info` is what the picture also needs: the mountain, the rider's look. */
export function makeTape(info,bots=0){
  const me=track(1/60), others=Array.from({length:bots},()=>({...track(1/30),away:false,next:0})), marks=[];
  let t=0, points=null, from=null, top=0, moved=0;
  return {
    get length(){return t;}, get full(){return t>=MOST;},
    add(dt,p,riders,course){
      if(from===null)from=p.s;
      me.add(t,p,course);
      // Someone far off is kept five times a second, and someone who isn't there only once.
      riders.forEach((b,i)=>{const o=others[i];if(!o||!b.shown&&o.away||b.shown&&!o.away&&t<o.next)return;o.add(t,b.p,course,{shown:!!b.shown});o.away=!b.shown;o.next=b.gap>130?t+.2:0;});
      if(points!==null&&p.points>points&&p.msg)marks.push({t,name:p.msg.split('  +')[0]});
      points=p.points;top=Math.max(top,p.v);moved=Math.max(moved,Math.abs(p.s-from));
      t+=dt;
    },
    // Too short to be worth keeping gives nothing.
    done(any){ // `any` keeps a take where nobody went anywhere, for films of people standing about
      if(!any&&(t<2||moved<12))return null;
      const main=me.done();
      return {...info,length:main.time.at(-1),top,marks,me:main,bots:others.map(o=>o.done())};
    }
  };
}
// Plays one rider's track back into a state object. `at` can jump anywhere.
const MUSCLE=new Set(['sway','flex','arm','reach','absorb','prepare','fold','balanceArm','shoulders','stand','phase']);
export function makePlayer(tr){
  const {cols,data,time,fixed,words}=tr, n=time.length, w=cols.length;
  const parsed=new Map(), col=k=>cols.indexOf(k), YAW=col('yaw'), PITCH=col('pitch'), S=col('s'), SS=col('sledS'), SX=col('sledX'), NAMES=[...new Set(Object.values(NAMED))].map(k=>[k,col(k)]);
  const wordAt=i=>{let lo=0,hi=words.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(words[m][0]<=i)lo=m;else hi=m-1;}return lo;};
  const wordsOf=i=>{if(!parsed.has(i))parsed.set(i,JSON.parse(words[i][1]));return parsed.get(i);};
  const jump=(i,c,most)=>c>=0&&Math.abs(data[(i+1)*w+c]-data[i*w+c])>most;
  return (p,t,course)=>{
    if(!n)return false;
    // Older takes have no motion channels. Clear any values from a previous take.
    p.balanceArm=p.prepare=p.fold=p.absorb=0;
    let lo=0,hi=n-1;while(lo<hi){const m=(lo+hi+1)>>1;if(time[m]<=t)lo=m;else hi=m-1;}
    const i=lo, wi=wordAt(i), state=wordsOf(wi);
    let u=i<n-1?Math.min(1,Math.max(0,(t-time[i])/(time[i+1]-time[i]))):0;
    // Landing sets the angles back in one step, and robots reappear elsewhere. Never blend across those.
    const next=u?wordsOf(wordAt(i+1)):state, teleport=u>0&&jump(i,S,6), snap=u>0&&(next.surface!==state.surface||jump(i,YAW,1.2)||jump(i,PITCH,1.2));
    const on=snap&&!jump(i,YAW,1.2)&&!jump(i,PITCH,1.2); // only leaving or touching the snow: the clock and the body carry on through it, or they would stand still for a picture and then leap
    // Which move over a rail or wall it is, is a name and not an amount: never show something between two of them.
    const other=u>0?new Set(NAMES.filter(([,c])=>jump(i,c,.01)).map(([k])=>k)):null; // the same goes for `pin`, where a pole tip stands: it is lifted and set down again, never dragged
    const away=u>0&&(jump(i,SS,5)||jump(i,SX,5)); // a snowmobile left somewhere else. One that was called drives up
    const holds={}, inner=[], set=(k,v)=>{
      if(k.startsWith('holds.')){if(v>.004)holds[k.slice(6)]=v;}
      else if(k.startsWith('runners.'))p.runners[+k.slice(8)].y=v;
      else if(k.includes('.'))inner.push([...k.split('.'),v]);
      else p[k]=v;
    };
    for(const k in fixed)set(k,fixed[k]);
    for(let c=0;c<w;c++){
      const k=cols[c], a=data[i*w+c], place=k==='s'||k==='x'||k==='y';
      set(k,!u||teleport||k==='gestT'&&data[(i+1)*w+c]<a||snap&&!place&&!(on&&MUSCLE.has(k))||other?.has(NAMED[k])||away&&(k==='sledS'||k==='sledX'||k==='sledW')||k.startsWith('pin')&&jump(i,c,.3)?a:a+(data[(i+1)*w+c]-a)*u);
    }
    p.rail=null;
    for(const k in state)p[k]=typeof state[k]==='object'?structuredClone(state[k]):state[k]; // copies, because the ride may write in them
    for(const [k,i,v] of inner)if(small(state[k])&&!(i in state[k]))p[k][i]=v;
    if(typeof state.rail==='number')p.rail=(course.grinds||course.features)[state.rail]||null;
    p.holds=holds;
    return true;
  };
}

// Index first downhill crossings once per comparison. A stationary start
// or a short backtrack must not put the lookup out of order.
export function distanceIndex(track){
  const col=track.cols.indexOf('s'), n=track.cols.length, xs=[],times=[];
  if(col<0)return ()=>null;
  for(let i=0;i<track.time.length;i++){
    const s=track.data[i*n+col];
    if(Number.isFinite(s)&&(!xs.length||s>xs.at(-1))){xs.push(s);times.push(track.time[i]);}
  }
  return s=>{
    if(!xs.length||s<xs[0]||s>xs.at(-1))return null;
    let lo=0,hi=xs.length-1;
    while(lo<hi){const m=(lo+hi)>>1;if(xs[m]<s)lo=m+1;else hi=m;}
    if(xs[lo]===s)return times[lo];
    const gap=xs[lo]-xs[lo-1];
    if(gap>6)return null;
    return times[lo-1]+(times[lo]-times[lo-1])*(s-xs[lo-1])/gap;
  };
}
