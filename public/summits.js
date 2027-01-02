/* The names of the mountains you can see, when you stand still on an open mountain. Tap one and it is your waypoint, and standing on top of one is
   counted. It only ever points: nothing here touches the steering or the camera. The first half is plain sums, tested in test/openworld.test.mjs. */
const FAR=24000, NEAR=150, TOP=38;
/* Is anything in the way between your eyes and the top? Looked at every so often along the line, closer together near you. */
export function clearTo(course,from,eye,to){
  const top=course.ground(to.s,to.x)+6, n=40;
  for(let i=1;i<n;i++){const k=(i/n)**1.6*.985, s=from.s+(to.s-from.s)*k, x=from.x+(to.x-from.x)*k;if(course.ground(s,x)>eye+(top-eye)*k)return false;}
  return true;
}
// The summits worth naming from here, the ones that stand tallest in your view first: {peak, far}.
export function inView(course,p,most=14){
  const eye=course.ground(p.s,p.x)+3;
  return (course.peaks||[]).map(peak=>{const far=Math.hypot(peak.s-p.s,peak.x-p.x);return {peak,far,rise:(course.ground(peak.s,peak.x)-eye)/Math.max(400,far)+700/Math.max(700,far)*.12};})
    .filter(o=>o.far<FAR&&o.far>NEAR).sort((a,b)=>b.rise-a.rise).filter(o=>clearTo(course,p,eye,o.peak)).slice(0,most);
}
// The summit you stand on, if you do.
export const onTop=(course,p)=>(course.peaks||[]).find(k=>Math.hypot(k.s-p.s,k.x-p.x)<TOP)||null;
export const tall=(m,feet)=>feet?Math.round(m*3.28084).toLocaleString('en-US')+' ft':Math.round(m).toLocaleString('en-US')+' m';
const away=(m,feet)=>feet?(m/1609.34).toFixed(1)+' mi':(m/1000).toFixed(1)+' km';

/* `see(s,x,up)` is where a spot is on the screen, `feet()` whether they count in feet, `pick(peak)` is a tap on a name, `goal()` the name that is the
   waypoint now, `under()` the boxes on the screen a name may not hide under, and `top(peak)` is called each time you get up one. */
export function makePeaks({box,see,feet,pick,goal,top,under=()=>[]}){
  const els=[];let still=0, last=0, boxed=-1e9, rects=[], list=[], looked=0, from=null, was=null;
  box.onclick=e=>{const b=e.target.closest('button');if(b?.peak)pick(b.peak);};
  return {
    draw(ride,show,w,h,taken=[]){
      const now=performance.now(), dt=Math.min(.1,(now-last)/1000);last=now;
      const p=ride?.p, course=ride?.course, on=show&&course?.peaks?.length;
      if(on){const k=onTop(course,p);if(k&&k.name!==was&&p.surface!=='air'){was=k.name;top(k);}else if(was&&!k)was=null;}
      still=on&&p.v<.6&&!p.tumble&&p.surface!=='air'?still+dt:0;
      if(still<.9){if(!box.hidden)box.hidden=true;from=null;return;}
      if(!from||from.course!==course||now-looked>1500&&Math.hypot(from.s-p.s,from.x-p.x)>25){looked=now;from={course,s:p.s,x:p.x};list=inView(course,p);}
      if(now-boxed>1000){boxed=now;rects=under();}
      box.hidden=false;const put=taken.map(t=>[...t]), most=w<700?4:7;let n=0;
      for(const {peak,far} of list){
        if(n>=most)break;const v=see(peak.s,peak.x,4);if(!v?.front||v.x<8||v.x>w-8||v.y<h*.06||v.y>h*.62)continue;
        const el=els[n]||=box.appendChild(Object.assign(document.createElement('button'),{type:'button',innerHTML:'<b translate="no"></b><small></small>'}));
        if(el.peak!==peak){el.peak=peak;el.firstChild.textContent=peak.name;el.wide=0;}
        const text=tall(peak.height,feet())+' · '+away(far,feet());if(el.lastChild.textContent!==text){el.lastChild.textContent=text;el.wide=0;}
        el.hidden=false;const wide=el.wide||=el.offsetWidth, x=Math.max(wide/2+6,Math.min(w-wide/2-6,v.x));
        // Names that would lie over each other stand one above the other, on a longer line.
        let y=v.y-14;for(let i=0;i<5;i++)for(const s of put)if(Math.abs(s[0]-x)<(s[2]+wide)/2+5&&Math.abs(s[1]-y)<44)y=s[1]-45;
        // No room above it: then it hangs below the top.
        const hid=y=>y<46||rects.some(r=>x+wide/2>r.left-4&&x-wide/2<r.right+4&&y>r.top&&y-42<r.bottom), low=hid(y);
        if(low){y=v.y+56;if(hid(y)||put.some(s=>Math.abs(s[0]-x)<(s[2]+wide)/2+5&&Math.abs(s[1]-y)<44)){el.hidden=true;el.peak=null;continue;}}
        el.classList.toggle('low',low);
        put.push([x,y,wide]);n++;el.classList.toggle('goal',goal()===peak.name);el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;el.style.setProperty('--d',(low?12:v.y-y-3).toFixed(0)+'px');el.style.setProperty('--x',(v.x-x).toFixed(0)+'px');
      }
      for(let i=n;i<els.length;i++){els[i].hidden=true;els[i].peak=null;}
    }
  };
}
