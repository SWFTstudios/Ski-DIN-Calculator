/* Markers on what is ahead of you: a label over the next jumps and rails, and a red warning on a tree or lift tower you are about to ride into.
   The first half is plain sums, tested in test/marks.test.mjs. The rest draws. */
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const kindOf=f=>f.kind==='rail'?f.bonk?'Stump':f.log?f.jam?'Leaning trunk':'Log':f.ledge?'Ledge':f.jam?'Pole jam':f.tube?'Tube':f.box?'Box':'Rail':{jump:'Jump',roller:'Rollers',banks:'Banks',pipe:'Halfpipe',mound:'Bump',knuckle:'Knuckle',spine:'Long bump',wall:'Wall ride',tower:'Tower'}[f.kind]||f.name||'Feature';
/* The features you will reach in the next four and a half seconds, nearest first: {key,name,short,icon,s,x,far}. Only what is in front of you
   and near your line, the nearest row before the next, so a full park never fills the picture. */
export function featuresAhead({course,p},most=3){
  const far=clamp(p.v*4.5,45,130);
  if(course.open){
    const w=p.base+p.turn, c=Math.cos(w), n=Math.sin(w);
    const spot=(h,to,more)=>{const s=h.s+h.c*to, x=h.x+h.n*to, a=s-p.s, b=x-p.x, u=a*c+b*n;return {...more,s,x,up:2.4,far:u,off:Math.abs(b*c-a*n),same:h.c*c+h.n*n};};
    return [...course.hits.map(h=>spot(h,h.lip,{key:'hit'+h.s+','+h.x,name:h.dug?h.dug.by?h.dug.by+'’s booter':'Your booter':h.giant?h.name:'Side hit',short:h.dug?'Booter':h.giant?h.size+' jump':'Side hit',icon:'jump'})),...(course.rails||[]).map(f=>spot(f,f.on,{key:'jib'+f.s+','+f.x,big:f.giant,name:f.name,short:kindOf(f),icon:'rail'}))]
      .filter(o=>o.far>7&&o.far<far&&o.off<6+o.far*.3&&o.same>.5).sort((a,b)=>a.far-b.far).slice(0,Math.min(2,most));
  }
  const list=course.features.filter(f=>!f.gap&&f.kind!=='stand'&&f.kind!=='tower'&&f.s-p.s>7&&f.s-p.s<far&&(f.kind==='pipe'||f.kind==='roller'||Math.abs(f.x-p.x)<17)).sort((a,b)=>a.s-b.s), edge=(list[0]?.s||0)+14, first=f=>f.s<edge;
  return list.sort((a,b)=>first(b)-first(a)||(first(a)?Math.abs(a.x-p.x)-Math.abs(b.x-p.x):a.s-b.s)).slice(0,most).map(f=>{const gap=f.kind==='jump'&&/ kicker$/.test(f.name), kind=gap?'Gap':kindOf(f), size=f.kind==='jump'&&f.size&&!gap?f.size+' ':'';
    return {key:f.kind+f.s+','+f.x,name:f.name?f.name.replace(/ kicker$/,'')+(size?' · '+f.size:''):size+kind,short:size?size+'jump':kind,icon:f.kind==='rail'?'rail':'jump',s:f.s+(f.lip||0),x:f.x,up:f.kind==='jump'?1.6:2.4,far:f.s-p.s};});
}
/* A tree or lift tower on the line you are riding, close enough that you have to act: {what,s,x,far,go}, where `go` is 1 to pass it on its
   left and -1 on its right. Among the trees there is always one ahead, so there it speaks up later. */
export function hazardAhead({course,p}){
  if(!course.block||p.foot||p.v<4||p.surface==='air'||p.rail)return null;
  const w=(p.base||0)+p.turn, c=Math.cos(w), n=Math.sin(w), far=Math.min(48,p.v*(course.woods(p.s,p.x)>.3?1.2:2.2));
  for(let u=2.5;u<far;u+=1.3){const o=course.block(p.s+c*u,p.x+n*u);if(!o)continue;const a=o.s-p.s, b=o.x-p.x, off=b*c-a*n, on=a*c+b*n;if(on>1.5&&Math.abs(off)<.75+o.r)return {what:o.what||(o.r>.5?'Lift tower':'Tree'),s:o.s,x:o.x,far:on,go:off>0?-1:1};}
  return null;
}
/* A sign lets go of the picture as you reach what it names: full from 1.8 seconds out, gone at .7. */
export const signFade=(far,v)=>clamp((far/Math.max(v,3)-.7)/1.1,0,1);
export function makeMarks({box,see}){
  const els=[];let looked=0, now=[], danger=null, seen=0, course=null;
  const put=(i,cls,icon,text,small,x,y,near=1)=>{const el=els[i]||=box.appendChild(Object.assign(document.createElement('span'),{innerHTML:'<i></i><em></em><small></small>'})), key=cls+icon+text;el.hidden=false;
    if(el.key!==key){el.key=key;el.className=cls;el.firstChild.className=icon;el.children[1].textContent=text;el.wide=0;}if(el.lastChild.textContent!==small)el.lastChild.textContent=small;
    near=near.toFixed(2);if(el.near!==near){el.near=near;el.style.setProperty('--near',near);}
    el.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`;return el.wide||=el.offsetWidth;};
  return {
    // Once a picture. Gives back where the labels are, as [x, y, width], so the trail signs keep off them.
    draw(ride,on,w,h){
      const spots=[];if(!ride||!on||ride.p.done){box.hidden=true;return spots;}box.hidden=false;const p=ride.p, time=performance.now(), phone=w<900;
      if(ride.course!==course){course=ride.course;now=[];danger=null;looked=0;}
      if(time-looked>90){looked=time;now=featuresAhead(ride,phone?2:3);const d=hazardAhead(ride);if(d){danger=d;seen=time;}else if(time-seen>350)danger=null;}
      let i=0;
      if(danger){const v=see(danger.s,danger.x,2.6);if(v.front&&v.x>30&&v.x<w-30){const y=clamp(v.y,h*.2,h*.6);spots.push([v.x,y,put(i++,'danger',danger.go>0?'left':'right',danger.what,danger.go>0?'Go left':'Go right',v.x,y)]);}}
      let said=0; // only the nearest to your line is named, the others are a small sign
      for(const o of now){const v=see(o.s,o.x,o.up);if(!v.front||v.x<24||v.x>w-24)continue;let y=clamp(v.y,h*.2,h*.62);
        const name=phone?o.short:o.name, more=said++>0, wide=more?32:name.length*8+60;for(const q of spots)if(Math.abs(q[0]-v.x)<(q[2]+wide)/2+4&&Math.abs(q[1]-y)<32)y=q[1]-34;
        spots.push([v.x,y,put(i++,more?'more':'',o.icon,name,Math.round(o.far/5)*5+' m',v.x,y,signFade(o.far,p.v)*(more?.7:1))]);}
      for(;i<els.length;i++)els[i].hidden=true;
      return spots;
    }
  };
}
