/* The replay studio: plays a recorded line back, cuts it into clips, and saves it as a video.
   An edit is a list of clips. Each one is a stretch of the recording with its own speed and camera.
   An action camera clip also keeps its `shot`: the camera, lens, mount and look, as actioncam.js describes them. Times are in seconds. */
const EDIT={
  // Landing timer resets when a jump or rail exit reaches snow. Preserve
  // the source time when an edit changes speed, trims or repeats a trick.
  landings(take){
    if(take.parts)return take.parts.flatMap(p=>EDIT.landings(p).map(e=>({...e,src:e.src+p.base})));
    const {data,time,cols}=take.me, n=cols.length, col=cols.indexOf('reviewTime');
    const events=[];
    const number=(i,k)=>{
      const c=cols.indexOf(k);
      return c<0?take.me.fixed?.[k]:data[i*n+c];
    };
    if(col<0)return (take.marks||[]).map(m=>({src:m.t,name:m.name}));
    let prev=0;
    for(let j=0;j<time.length;j++){
      const timer=data[j*n+col];
      if(timer>prev+.5){
        const src=time[j],mark=take.marks?.find(m=>Math.abs(m.t-src)<.08);
        const hit=number(j,'review.hit'), error=number(j,'review.error');
        const report=Number.isFinite(hit)&&Number.isFinite(error)?
          (typeof SPEED==='undefined'?Math.round(number(j,'v')*3.6)+' km/h':SPEED.text(number(j,'v')))+' on exit · '+Math.round(error)+'° off · '+hit.toFixed(1)+' m/s impact':'';
        events.push({src,name:mark?.name||'Landing',report});
      }
      prev=timer;
    }
    return events;
  },
  windows(edit,events){
    const out=[];let base=0;
    for(const c of edit.clips){
      for(const e of events)if(e.src>=c.from&&e.src<c.to){
        const at=s=>base+EDIT.time(c,s);
        out.push({...e,time:at(e.src),from:at(Math.max(c.from,e.src-1.6)),
          to:at(Math.min(c.to,e.src+1.1)),rate:EDIT.pace(c,e.src)});
      }
      base+=EDIT.span(c);
    }
    return out;
  },
  cameras:live=>[['follow','Real filmer'],['angle','Angle library'],...Object.entries(live),['filmer','Chase cam'],['cell','Phone'],['side','Side by side'],['knuckle','Under the jump'],['long','Long lens']],
  SHAPES:{wide:['Wide 16:9',1920,1080],tall:['Tall 9:16',1080,1920],square:['Square',1080,1080],post:['Post 4:5',1080,1350],tape:['Old TV 4:3',1440,1080]},
  SPEEDS:[.25,.5,1,2],
  start:(take,cam='mid',shape='wide',shot)=>EDIT.dress({shape,stamp:true,title:'',clips:[{from:0,to:take.length,rate:1,cam,look:[0,0]}]},shot,take.rider),
  // Give every action camera clip settings: the ones already in this video, or else yours from the ride.
  dress(e,shot,whose){if(typeof FILMER!=='undefined')for(const c of e.clips)if(c.cam==='follow'){const k=e.clips.find(k=>k.filmer)?.filmer;c.filmer=FILMER.tidy(c.filmer||k&&{...k,keys:[]});}if(typeof ANGLES!=='undefined')for(const c of e.clips)if(c.cam==='angle')c.angle=ANGLES.tidy(c.angle||e.clips.find(k=>k.angle)?.angle);if(typeof LOOKS!=='undefined')LOOKS.tidy(e);if(typeof PROCUT!=='undefined')PROCUT.tidy(e);for(const c of e.clips){const rider=typeof whose==='function'?whose(c):whose, worn=rider?.selfie;if(c.cam==='self'&&!worn?.on)c.cam='mid';if(c.cam==='self')c.self=SELFIE.tidy(c.self||e.clips.find(k=>k.self)?.self&&{...e.clips.find(k=>k.self).self,keys:null},worn);if(c.cam==='cell')c.cell=CELL.tidy(c.cell||e.clips.find(k=>k.cell)?.cell,rider?.cell,rider?.sport==='board',rider?.goofy);}for(const c of e.clips)if(c.cam==='action'&&!c.shot){const s=e.clips.find(k=>k.shot)?.shot||shot;if(s)c.shot=structuredClone(s);}return e;},
  /* Speed. `rate` goes for the whole clip. A clip can also have a `ramp`: moments of the ride and how fast time runs there, [[seconds, factor], …],
     with an even change in between. Kept against the ride and not the clip, so splitting or trimming never moves the slow part. */
  pace(c,s){
    const r=c.ramp;if(!r?.length)return c.rate;
    if(s<=r[0][0])return c.rate*r[0][1];
    for(let i=1;i<r.length;i++)if(s<r[i][0]){const [a,f]=r[i-1],[b,g]=r[i];return c.rate*(f+(g-f)*(s-a)/(b-a));}
    return c.rate*r.at(-1)[1];
  },
  // The stretches of a clip between two moments of the ride: from, to, and the speed at either end.
  legs(c,from,to){const cuts=[from,...(c.ramp||[]).map(k=>k[0]).filter(s=>s>from&&s<to),to];return cuts.slice(1).map((b,i)=>[cuts[i],b,EDIT.pace(c,cuts[i]),EDIT.pace(c,b)]);},
  // How long after the clip starts a moment of the ride is on screen, and the other way round.
  time(c,s){
    if(!c.ramp?.length)return (s-c.from)/c.rate;if(s<=c.from)return (s-c.from)/EDIT.pace(c,c.from);
    return EDIT.legs(c,c.from,s).reduce((n,[a,b,f,g])=>n+(b-a)/(Math.abs(g-f)<1e-6?f:(g-f)/Math.log(g/f)),0);
  },
  src(c,t){
    if(!c.ramp?.length)return c.from+t*c.rate;
    for(const [a,b,f,g] of EDIT.legs(c,c.from,c.to)){
      const same=Math.abs(g-f)<1e-6, d=(b-a)/(same?f:(g-f)/Math.log(g/f));if(t>=d){t-=d;continue;}
      const m=(g-f)/(b-a);return a+(same?f*t:f*(Math.exp(m*t)-1)/m);
    }
    return c.to;
  },
  RAMPS:[['none','Even'],['slow','Slow in the air'],['rush','Fast, then slow']],
  // Ease into slow motion for each trick in the clip, or around the moment on screen when there is none.
  ramp(c,kind,tricks,now){
    delete c.ramp;delete c.ramped;if(kind==='none')return;
    const base=kind==='rush'?1.8:1, list=tricks.filter(t=>t.land>c.from+.2&&t.off<c.to-.2), at=list.length?list:[{off:now-.45,land:now+.45}], out=[], put=(s,f)=>{if(!out.length||s>out.at(-1)[0]+.02)out.push([s,f]);};
    for(const t of at){const d=t.land-t.off, in_=Math.min(.35,d*.3);if(out.length&&t.off-.45<out.at(-1)[0])out.pop();put(t.off-.4,base);put(t.off+in_,.3);put(t.land-in_*.6,.3);put(t.land+.4,base);}
    c.ramp=out;c.ramped=kind;
  },
  span:c=>EDIT.time(c,c.to),
  length:e=>e.clips.reduce((n,c)=>n+EDIT.span(c),0),
  // Which clip is on screen at a moment of the finished video, and which moment of the ride it shows.
  at(e,t){
    let start=0;
    for(let i=0;i<e.clips.length;i++){
      const c=e.clips[i], d=EDIT.span(c);
      if(t<start+d||i===e.clips.length-1)return {i,start,src:EDIT.src(c,Math.min(d,Math.max(0,t-start)))};
      start+=d;
    }
  },
  CREW:['side','knuckle','long'], SIZES:[[-1,'Wide'],[0,'Medium'],[1,'Close']],
  GRADES:[['natural','Natural'],['film','Film'],['dusk','Dusk'],['mono','Mono']],
  /* Cut a trick the way ski films do: ride in with the skier next to you, then see it once more, slowly, from under the jump. */
  film(t,length){
    const part=(a,b,rate,cam,size=0)=>({from:Math.max(0,a),to:Math.min(length,b),rate,cam,look:[0,0],size});
    return [part(t.off-1.6,t.land+1.3,1,'side'),part(t.off-(t.rail?.1:.3),t.land+.5,.5,'knuckle')];
  },
  // The whole line: only the tricks, a new angle each time, and the longest one twice.
  montage(tricks,length){
    const cams=['side','knuckle','side','long'], big=tricks.reduce((a,b)=>b.land-b.off>a.land-a.off?b:a,tricks[0]), out=[];let last=0;
    tricks.forEach((t,i)=>{
      const [first,again]=EDIT.film(t,length);
      const cam=cams[i%cams.length], lead=cam==='side'||t.rail?1.3:.6; // from below, the jump hides you until you are nearly at the lip
      if(t===big)out.push({...first,from:Math.min(t.off-.2,Math.max(last,first.from))},again);
      else out.push({...first,cam,from:Math.max(0,Math.min(t.off-.2,Math.max(last,t.off-lead))),to:Math.min(length,t.land+1)});
      last=out.at(-1).to;
    });
    return out;
  },
  // What a photographer would shoot of one trick, best first.
  proofs(t){
    const d=t.land-t.off, p=(src,cam,size,look=[0,0])=>({src,cam,size,look});
    return [p(t.best,'side',1),p(t.best,'knuckle',0),p(t.best,'long',0),p(t.off+d*.2,'side',0),p(t.best,'side',0,[-.75,0]),p(t.land+.12,'side',0)];
  },
  // When a moment of the ride is first on screen, or nothing if it was cut out.
  when(e,src){let at=0;for(const c of e.clips){if(src>=c.from&&src<=c.to)return at+EDIT.time(c,src);at+=EDIT.span(c);}return null;},
  // The same for a trick's name and the rider's voice: a teaser or a second look at it doesn't count.
  loud:(e,src)=>{let at=0;for(const c of e.clips){if(!c.quiet&&src>=c.from&&src<=c.to)return at+EDIT.time(c,src);at+=EDIT.span(c);}return null;},
  /* The 180 degree rule: a film camera's shutter is open for half of each frame, so whatever moves is smeared over half the way it
     goes before the next one. At 24 frames a second that is 1/48 s, the look of cinema. A fast shutter freezes each picture. */
  RATES:[[24,'24 cinema'],[30,'30'],[60,'60 smooth']], SHUTTERS:[['180','180° natural'],['fast','Fast, crisp']],
  shutter(e){
    const fps=[24,30,60].includes(e.fps)?e.fps:24, turn=e.shutter==='fast'?1/8:1/2;
    return {fps,turn,open:turn/fps,parts:turn<.5?1:{24:4,30:3,60:2}[fps]}; // `parts`: pictures laid over each other for one saved frame
  },
  LEAST:.1,
  // Each change returns false when there is nothing to do, so a button can say so.
  split(e,t){
    const {i,src}=EDIT.at(e,t), c=e.clips[i];
    if(src-c.from<EDIT.LEAST||c.to-src<EDIT.LEAST)return false;
    const {into,...rest}=structuredClone(c);e.clips.splice(i,1,{...structuredClone(c),to:src},{...rest,from:src});return true;
  },
  trim(e,t,side){
    const {i,src}=EDIT.at(e,t), c=e.clips[i];
    if(side==='start'?c.to-src<EDIT.LEAST||src<=c.from:src-c.from<EDIT.LEAST||src>=c.to)return false;
    c[side==='start'?'from':'to']=src;return true;
  },
  // Drag one end of a clip to another moment of the ride. It can go back out over what was cut off before.
  pull(e,i,side,src,length,least=0){
    const c=e.clips[i];
    if(side==='from')c.from=Math.max(least,Math.min(c.to-EDIT.LEAST,src));else c.to=Math.min(length,Math.max(c.from+EDIT.LEAST,src));
  },
  // How much the picture shakes: 0 not at all, 1 like someone good filming by hand, 2 wild. Until you move the slider it is what that camera does by itself.
  shake:c=>c.shake??(c.cam==='action'?({off:1,on:.2}[c.shot?.stable]??.1):c.cam==='self'?+(c.self?.steady===false):c.cam==='angle'?ANGLES.shake(c.angle):1),
  // The same camera on every clip.
  match(e,i){const {cam,look,size,shake,shot,self,filmer,cell,angle,from}=e.clips[i];for(const c of e.clips){if(shake===undefined)delete c.shake;else c.shake=shake;if(filmer&&c!==e.clips[i])c.filmer={...structuredClone(filmer),keys:[]};Object.assign(c,{cam,look:[...look],size});if(shot)c.shot=structuredClone(shot);if(cell)c.cell={...cell};if(angle)c.angle={...angle};
    if(self&&c!==e.clips[i])c.self={...structuredClone(self),keys:[SELFIE.key(c.from,self.keys.length>1?SELFIE.at(self,from):self.keys[0])]};}}, // keys belong to a moment, so another clip gets the framing and not the moves
  remove(e,i){if(e.clips.length<2)return false;e.clips.splice(i,1);return true;},
  copy(e,i){e.clips.splice(i+1,0,structuredClone(e.clips[i]));return true;},
  move(e,i,to){if(to<0||to>=e.clips.length||to===i)return false;e.clips.splice(to,0,...e.clips.splice(i,1));return true;},
  /* Hits are short effects on one moment, kept on the clip as {t, kind} with `t` in the ride, so trimming, splitting and moving take them along. */
  hit(e,t,kind){const {i,src}=EDIT.at(e,t), c=e.clips[i], on=(c.hits||[]).findIndex(h=>h.kind===kind&&Math.abs(EDIT.time(c,h.t)-EDIT.time(c,src))<.08);if(on>=0)return false;(c.hits||=[]).push({t:src,kind});c.hits.sort((a,b)=>a.t-b.t);return true;},
  // Every hit you can see, with its place in the video.
  hits(e){let at=0;const out=[];for(const c of e.clips){for(const h of c.hits||[])if(h.t>=c.from&&h.t<c.to)out.push({at:at+EDIT.time(c,h.t),kind:h.kind,ref:h});at+=EDIT.span(c);}return out;},
  // The ones going on at a moment: [kind, seconds since it began]. A cut ends them.
  going(e,t){const {i,start}=EDIT.at(e,t), c=e.clips[i];return (c.hits||[]).filter(h=>h.t>=c.from&&h.t<c.to).map(h=>[h.kind,t-start-EDIT.time(c,h.t)]).filter(([,a])=>a>=0);},
  unhit(e,ref){for(const c of e.clips)if(c.hits?.includes(ref)){c.hits=c.hits.filter(h=>h!==ref);if(!c.hits.length)delete c.hits;return true;}return false;},
  // The same hit on every trick: as it takes off, in the middle, or as it lands.
  strike(e,kind,tricks,when){
    let n=0;for(const c of e.clips)for(const k of tricks){const t=k[when];if(t<c.from||t>=c.to||c.hits?.some(h=>h.kind===kind&&Math.abs(h.t-t)<.05))continue;(c.hits||=[]).push({t,kind});c.hits.sort((a,b)=>a.t-b.t);n++;}
    return n>0;
  },
  /* Whole edits made with one tap. Each starts from the ride, never from what you did before, and every part of it can be changed afterwards. */
  MIXES:{
    buddy:['Follow cam','A real filmer rides down with you'], tape:['VHS session','Old tape, old TV, every trick'], skate:['Fisheye','Close and low, like a skate video'],
    hype:['Hype edit','Fast, slow, flash'], movie:['Ski movie','Every trick on real film'], shift:['Night shift','Night vision, all sneaky'],
    park:['Park session','Each trick once, then slow with a freeze'], powder:['Backcountry','Big views, deep snow'], street:['Street part','City colors, low and close'],
    flood:['Floodlit','Dark, close and fast, with snow on the lens'], moment:['Best trick','One trick, three angles'], raw:['Raw run','The whole line, no cuts']
  },
  mix(e,name,tricks,length,real){
    const all=()=>tricks.length?EDIT.montage(tricks,length):[{from:0,to:length,rate:1,cam:'side',look:[0,0]}], put=o=>Object.assign(e,{grade:'natural',soft:false,stamp:false},o);
    delete e.fx;delete e.fxAmount;delete e.lamp;
    if(e.pro)for(const k of ['pro','music','type','bars','pulse','tune','callouts','fps'])delete e[k]; // what came with a pro edit goes with it
    if(name==='buddy'){e.clips=[{from:Math.max(0,(tricks[0]?.off??3)-3),to:Math.min(length,(tricks.at(-1)?.land??length)+2.5),rate:1,cam:real?'follow':'side',look:[0,0],...(real?{filmer:{who:'buddy'}}:{})}];put({grade:'film',stamp:true});}
    else if(name==='tape'){e.clips=all();put({fx:'vhs',shape:'tape'});for(const c of e.clips)(c.hits||=[]).push({t:c.from+.001,kind:'glitch'});EDIT.strike(e,'jolt',tricks,'land');}
    else if(name==='skate'){e.clips=all().map(c=>({...c,cam:'side',size:1}));put({fx:'fisheye'});EDIT.strike(e,'rumble',tricks,'land');}
    else if(name==='movie'){e.clips=all();put({fx:'super8',shape:'wide'});}
    else if(name==='shift'){e.clips=all();put({fx:'night'});EDIT.strike(e,'jolt',tricks,'land');}
    else if(name==='hype'){
      e.clips=(tricks.length?tricks:[{off:length/2-1,land:length/2}]).map((t,i)=>({from:Math.max(0,t.off-1),to:Math.min(length,t.land+.7),rate:1,cam:['side','knuckle','side','long'][i%4],look:[0,0],size:0}));
      for(const c of e.clips)EDIT.ramp(c,'rush',tricks,(c.from+c.to)/2);put({grade:'film',shape:'tall'});EDIT.strike(e,'punch',tricks,'best');EDIT.strike(e,'flash',tricks,'land');
    }
    else if(name==='moment'){
      const t=tricks.reduce((a,b)=>!a||b.land-b.off>a.land-a.off?b:a,null)||{off:length/2-1,land:length/2+1}, part=(a,b,rate,cam,size)=>({from:Math.max(0,a),to:Math.min(length,b),rate,cam,look:[0,0],size});
      e.clips=[part(t.off-1.6,t.land+1,1,'side',0),part(t.off-.3,t.land+.4,.5,'knuckle',0),part(t.off-.2,t.land+.8,.5,'side',1)];put({grade:'film',soft:true});EDIT.strike({clips:[e.clips[0]]},'rumble',[t],'land');
    }
    else if(name==='park'||name==='street'){
      // The four longest, in the order you did them: first at real speed, then the same thing at a third of it, held still for a moment at its best.
      const four=[...tricks].sort((a,b)=>b.land-b.off-a.land+a.off).slice(0,4).sort((a,b)=>a.off-b.off), list=four.length?four:[{off:length/2-.6,land:length/2+.6,best:length/2}];
      e.clips=list.flatMap((t,i)=>{
        const id=ANGLES.pick(name,t,i), first=name==='park'?id:'street', from=Math.max(0,t.off-(name==='park'?1.6:2.2)), again={from:Math.max(0,t.off-.3),to:Math.min(length,t.land+.5),rate:.35,cam:'angle',look:[0,0],size:0,angle:{id}};
        if(t.best-again.from>.1&&again.to-t.best>.1)again.ramp=[[t.best-.06,1],[t.best-.004,.04],[t.best+.004,.04],[t.best+.06,1]];
        return [{from,to:Math.min(length,t.land+.9),rate:1,cam:'angle',look:[0,0],size:0,angle:{id:first}},again];
      });
      put({fx:name==='park'?'sun':'city',shape:name==='park'?'wide':'tall'});
    }
    else if(name==='flood'){
      /* Short shots, low and close, never two alike in a row. Every trick gets one, now and then slowly. Between them the riding itself: turns,
         slashes, the way in. Snow on the glass or a whip hides most of the cuts, and one shot is all in red. */
      const cuts=[], add=(a,b,id,more)=>{a=Math.max(0,a);b=Math.min(length,b);if(b-a>=.3)cuts.push({from:a,to:b,rate:1,cam:'angle',look:[0,0],size:0,angle:{id},...more});};
      const list=[...tricks].sort((a,b)=>b.land-b.off-a.land+a.off).slice(0,11).sort((a,b)=>a.off-b.off), ways=['against','glued','burst','ahead'];let at=0, n=0;
      const plain=(from,to)=>{const room=to-from;if(room<.7)return;const m=Math.min(3,Math.max(1,Math.round(room/2.6)));for(let i=0;i<m;i++){const mid=from+room*(i+.5)/m, long=Math.min(1.5,room/m)/2;add(mid-long,mid+long,ways[n++%4]);}};
      const ride=(from,to)=>{for(const q of tricks.slashes||[])if(q.best>from+.5&&q.best<to-.3){plain(from,q.best-.9);add(Math.max(from,q.best-.9),Math.min(to,q.best+.6),'burst');from=Math.min(to,q.best+.6);}plain(from,to);};
      list.forEach((t,i)=>{
        const a=Math.max(at,t.off-(t.rail?.35:.55)), b=Math.min(t.land+.75,(list[i+1]?.off??1e9)-.1);ride(at,a);
        const slow=i%4===2;add(a,b,t.rail?(i%2?'against':'steel'):['against','glued','ahead'][i%3],slow?{ramp:[[t.off+.05,1],[t.off+.2,.42],[t.land-.2,.42],[t.land,1]]}:{});at=b;
      });
      ride(at,length);if(!cuts.length)add(0,length,'glued');
      e.clips=cuts.slice(0,30);put({fx:'flood',shape:'tall'});e.lamp=true;
      e.clips.forEach((c,i)=>{if(i===e.clips.length-1)return;const kind=c.angle.id==='burst'||i%3===1?'snow':i%3===2?'whip':null;if(kind)(c.hits||=[]).push({t:c.to-Math.min(.16,(c.to-c.from)/3),kind});});
      const red=e.clips[Math.min(e.clips.length-1,Math.floor(e.clips.length*.4))];if(e.clips.length>3)red.fx='red';
    }
    else if(name==='powder'){
      // The biggest three, and in between the mountain: long views and turns, no shot much longer than four seconds.
      const big=[...tricks].sort((a,b)=>b.land-b.off-a.land+a.off).slice(0,3), views=['valley','slope','pole','snow'], shots=big.map((t,i)=>({from:Math.max(0,t.off-1),to:Math.min(length,t.land+1),rate:.6,id:ANGLES.pick('steep',t,i)})), m=Math.max(1,Math.min(6,Math.floor(length/4.5)));
      for(let i=0;i<m;i++){const mid=length*(i+.5)/m, long=Math.min(4,length/m)/2, a=mid-long, b=mid+long;if(!shots.some(s=>s.from<b&&s.to>a))shots.push({from:Math.max(0,a),to:Math.min(length,b),rate:1,id:views[i%4]});}
      e.clips=shots.sort((a,b)=>a.from-b.from).map(({id,...s})=>({...s,cam:'angle',look:[0,0],size:0,angle:{id}}));put({fx:'shade',shape:'wide'});
    }
    else{e.clips=[{from:0,to:length,rate:1,cam:'mid',look:[0,0]}];put({stamp:true});}
    return e;
  }
};
const clock=t=>{const n=Math.round(t*10)/10;return Math.floor(n/60)+':'+(n%60).toFixed(1).padStart(4,'0');};

// Short enough to read whole in the top bar: "Today 2:46 AM · 0:39".
const lineName=(x,now=Date.now())=>{
  if(x.parts)return `${x.name} · ${x.cards.length} shot${x.cards.length===1?'':'s'}`;
  const d=new Date(x.at), s=Math.round(x.length);
  return (d.toDateString()===new Date(now).toDateString()?'Today':d.toLocaleDateString([],{month:'short',day:'numeric'}))+' '+d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})+' · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
const ICON=(()=>{
  const line=d=>`<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  return {
    play:line('<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>'), pause:line('<path d="M8 5v14M16 5v14" stroke-width="3.5"/>'),
    back:line('<path d="M15 5l-7 7 7 7"/>'), on:line('<path d="M9 5l7 7-7 7"/>'),
    undo:line('<path d="M8 5L4 9l4 4M4 9h10a5.5 5.5 0 010 11h-3"/>'),
    photo:line('<path d="M4 8h3.5L9 5.5h6L16.5 8H20v11H4z"/><circle cx="12" cy="13" r="3.4"/>'),
    big:line('<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>'), small:line('<path d="M20 10h-6V4M4 14h6v6M14 10l7-7M10 14l-7 7"/>'),
    tricks:line('<path d="M12 3l2.2 5.6L20 11l-5.8 2.4L12 19l-2.2-5.6L4 11l5.8-2.4zM19 17v4M17 19h4"/>'),
    selfie:line('<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.6" ry="8.5"/><path d="M3.5 12h17"/>'),
    camera:line('<rect x="3" y="7" width="12" height="11" rx="2"/><path d="M15 11l6-3v9l-6-3"/>'),
    clip:line('<circle cx="6" cy="6.5" r="2.6"/><circle cx="6" cy="17.5" r="2.6"/><path d="M8.2 8.2L20 18M8.2 15.8L20 6"/>'),
    music:line('<path d="M9 18V5.500l10-2V16"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="16" r="2.500"/>'),
    look:line('<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 000-17z" fill="currentColor"/>'),
    text:line('<path d="M5 7V5h14v2M12 5v14M9 19h6"/>'), redo:line('<path d="M16 5l4 4-4 4M20 9H10a5.5 5.5 0 000 11h3"/>'),
    fx:line('<path d="M13 3L5 13.5h6L10 21l9-11.5h-6.5z"/>'), bin:line('<path d="M5 7h14M10 7V4.5h4V7M7 7l1 13h8l1-13"/>'), phone:line('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 17.500h2"/>'), tv:line('<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 20.5h8"/>'),
    inn:line('<path d="M7 4v16M20 12H11M14.5 8.5L11 12l3.5 3.5"/>'), out:line('<path d="M17 4v16M4 12h9M9.5 8.5L13 12l-3.5 3.5"/>'), more:line('<path d="M12 5v14M5 12h14"/>'), less:line('<path d="M5 12h14"/>'), help:line('<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 114 2c-1 .7-1.6 1.200-1.600 2.400M12 16.800v.1"/>'),
    learn:line('<path d="M12 5L2.5 9.500 12 14l9.500-4.500zM6.500 11.500V16c3 2.600 8 2.600 11 0v-4.500"/>'),
    video:line('<rect x="3" y="7" width="18" height="10" rx="1.5"/><path d="M8 3.5h8M8 20.5h8"/>')
  };
})();

/* The last lines you rode, on this device. An edited line stays until you delete it. */
const TAKES=(()=>{
  let db;const KEEP=8;
  const open=()=>db||=new Promise((ok,no)=>{const r=indexedDB.open('laps-takes',1);r.onupgradeneeded=()=>r.result.createObjectStore('takes',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error);};});
  const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('takes',mode),q=f(t.objectStore('takes'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'));});};
  return {
    all:async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>b.at-a.at),
    put:t=>run('readwrite',s=>s.put(t)), remove:id=>run('readwrite',s=>s.delete(id)),
    // Which of these are too old to keep. Tries from your marker are counted apart, so they never push out a whole run.
    old:list=>[false,true].flatMap(again=>list.filter(t=>!t.edit&&!t.parts&&!!t.again===again).slice(KEEP))
  };
})();

/* app: {world(), cameras, camera(), esc, sheet(html), shut(), leave(), keepClip(file), changed(), cloud} */
function makeStudio(app){
  const $=id=>document.getElementById(id), root=$('v-replay'), over=$('over');
  let takes=[], take=null, edit=null, undo=[], t=0, playing=false, cut=true, busy=null, link='', saveAt=0, noteAt=0;
  const ready=(async()=>{try{takes=[...takes,...await TAKES.all()];}catch{}app.changed();})();
  const W=()=>app.world(), here=()=>EDIT.at(edit,t), total=()=>EDIT.length(edit);
  let tricks=[], speed=1, redo=[], pose=null; // `pose` is a photo being taken: it says what to show in place of the video
  let unsaved=null,loop=null,events=[],windows=[];
  function endLoop(){
    loop=null;
    if($('stLoop'))$('stLoop').textContent='Loop at ¼×';
  }
  /* What the rider calls out (callouts.js). The plan is made again after every edit, and once more when the voice is here and its real lengths are known. */
  const voice=CALLOUTS.makeVoice();
  let calls=[], spoken=[], lines=null, callNo=0, names=[];
  /* The music (soundtrack.js). `song` is the track of this edit, ready to play, and `tunes` plays it along with the preview. */
  const tunes=SOUNDTRACK.player();let song=null, songId='', mySongs=null, guiding=false, tuning=false, quietSave=false, proSecs=15;
  function score(){
    const id=edit?.music?.id||'';if(id===songId)return;songId=id;song=null;tunes.hush();if(!id||id==='none')return;
    SOUNDTRACK.ready(edit.music).then(s=>{if(songId!==id)return;song=s;if(!s)say('That song isn’t on this device. Add it again, or pick another track.');},e=>{console.warn(e);if(songId===id)say('The music couldn’t be made on this device.');});
  }
  const playsAt=length=>({drop:PROCUT.drop(edit),total:length,level:edit.music.level,talk:lines?spoken.filter(x=>x.say).map(x=>[x.at,x.end]):[]});
  const calling=()=>edit.callouts??'voice', whose=()=>edit.voice||app.voice?.()||CALLOUTS.VOICES[0][0];
  async function callOut(){
    const mine=++callNo;lines=null;spoken=[];names=[];voice.hush();if(!edit||calling()==='off')return;if(PROCUT.styled(edit))names=PROCUT.tags(edit,calls);
    const make=length=>CALLOUTS.plan(calls,{when:src=>EDIT.loud(edit,src),total:total(),seed:String((take.parts?take.id:take.at)||''),length});
    calls.forEach((c,i)=>{c.how=CALLOUTS.tone(c,i,whose(),edit.tone,String(take.at||''));c.after=c.how==='whisper'&&edit.tone!=='whisper'?'':c.how;}); // a whispered call still gets a cheer out loud
    spoken=make();if(calling()!=='voice'||!calls.length)return;
    // Every way a line could be said, so the plan can choose by how long each really takes.
    try{const got=await voice.ready(whose(),CALLOUTS.every(calls),calls.flatMap(c=>[c.how,c.after]));if(mine!==callNo||!edit)return;spoken=make(got.length);lines=got;}
    catch(e){console.warn(e);if(mine===callNo&&playing)say('The voice needs signal the first time. The words still show.');}
  }
  const flush=()=>{clearTimeout(saveAt);const x=unsaved;unsaved=null;if(x)TAKES.put(x).catch(()=>say('This browser couldn’t save your edit. Save the video before you leave.'));};
  const store=later=>{if(unsaved!==take)flush();unsaved=take;clearTimeout(saveAt);if(later)saveAt=setTimeout(flush,250);else flush();};

  /* The world asks for one picture: which moment of the ride, from where, and how much time has passed since the last. */
  // Clips and photos the studio makes for you start with film color and a blurred background, unless you picked something else.
  const film=pro=>({grade:edit.grade||(pro?'film':'natural'),soft:edit.soft??!!pro,lamp:edit.lamp?1:0}), looking=()=>LOOKS.of(edit,edit.clips[here().i]);
  let oneClip=false; // looks go on every clip, or only on the one you are at
  const framed=(c,src)=>c.cam==='self'&&c.self?{...SELFIE.at(c.self,src),cam:c.self.cam,track:c.self.track,horizon:c.self.horizon,steady:c.self.steady}:null;
  const ringing=(c,src)=>c.cam==='cell'&&c.cell?{...c.cell,pace:c.rate?EDIT.pace(c,src):1}:null;
  function step(real){
    if(coach&&!pose&&!busy)return coached(real);
    if(pose){const p=pose, first=!p.on;p.on=true;p.t=first?p.t:Math.min(p.src,p.t+real);return {exporting:true,src:p.t,dt:first?0:real,cut:first,cam:p.cam,look:p.look,size:p.size,shake:p.shake,shot:p.cam==='action'?p.shot:null,self:framed(p,p.src),cell:ringing(p,p.src),filmer:p.cam==='follow'?p.filmer:null,angle:p.cam==='angle'?p.angle:null,film:p.film||film(p.pro)};}
    const was=here(), before=t;let jumped=cut;cut=false;
    if(playing||busy){
      if(loop&&!busy){
        t+=real*.25/loop.rate;
        if(t>=loop.to){t=loop.from;jumped=true;}
      }else{
        const heard=!busy&&speed===1&&song?tunes.at():null, off=heard===null?0:heard-t-real;
        t+=Math.max(0,real*(busy?1:speed)+(Math.abs(off)>.3?0:off*(Math.abs(off)>.05?.6:.1)))+(speed<0?real*speed:0);if(speed<0){jumped=true;if(t<=0){t=0;stop();}}}
      if(t>=total()){t=total();if(!busy)stop();}
    }
    const now=here(), c=edit.clips[now.i];
    if(now.i!==was.i&&(Math.abs(c.from-edit.clips[was.i].to)>.05||c.cam!==edit.clips[was.i].cam))jumped=true;
    const pace=EDIT.pace(c,now.src), dt=jumped||t<before?0:c.ramp&&now.i===was.i?Math.max(0,now.src-was.src):(t-before)*pace, {fps,turn}=EDIT.shutter(edit), open=busy?.slice?busy.slice*pace:turn*Math.min(dt,pace/fps);
    return {open,exporting:!!busy,src:now.src,dt,cut:jumped,cam:c.cam,look:c.look,size:c.size||0,shake:c.shake,film:film(),shot:c.cam==='action'?c.shot:null,self:framed(c,now.src),cell:ringing(c,now.src),hear:busy?.hear,filmer:c.cam==='follow'?c.filmer:null,angle:c.cam==='angle'?c.angle:null};
  }
  // A card of the storyboard that isn't ridden yet, so the film plays from start to end all the same.
  function slate(g,w,h,{n,name,sub}){
    const u=Math.min(w,h)/100, face='Archivo, system-ui, sans-serif', fit=(text,size,weight)=>{g.font=`${weight} ${size}px ${face}`;const long=g.measureText(text).width;if(long>w*.86)g.font=`${weight} ${size*w*.86/long}px ${face}`;g.fillText(text,w/2,0);};
    g.save();g.shadowColor='transparent';g.fillStyle='#14181b';g.fillRect(0,0,w,h);g.textAlign='center';g.textBaseline='alphabetic';
    g.translate(0,h*.5-u*5);g.fillStyle='#b9c2c8';fit(n,u*5,600);g.translate(0,u*11);g.fillStyle='#fff';fit(name,u*10,800);if(sub){g.translate(0,u*8);g.fillStyle='#b9c2c8';fit(sub,u*4.4,600);}
    g.restore();
  }
  /* What is written on the picture. The same drawing goes on the preview and into the video. */
  function draw(g,w,h){
    const c=edit.clips[here().i];if(c.slate)slate(g,w,h,FILM.words(take,c.card));
    const p=W().stats(), u=Math.min(w,h)/100, face='Archivo, system-ui, sans-serif', up=PROCUT.lift(w,h), styled=PROCUT.styled(edit); // on a tall film everything stays above the app's own words
    PROCUT.draw(g,w,h,edit,t,calling()==='off'?[]:names);
    g.textBaseline='alphabetic';g.fillStyle='#fff';g.shadowColor='#0b1830a0';g.shadowBlur=u*1.6;g.shadowOffsetY=u*.25;
    if(edit.stamp&&!c.slate){
      g.textAlign='left';g.font=`800 ${u*13}px ${face}`;
      const n=String(Math.round(SPEED.of(p.v))), y=h-u*6-up;g.fillText(n,u*6,y);
      const x=u*7.5+g.measureText(n).width;g.font=`600 ${u*4}px ${face}`;g.fillText(SPEED.name,x,y);
      if(p.ttl>0&&p.msg){
        g.textAlign='right';g.fillStyle='#f2b84b';
        const lines=p.msg.split('  +')[0].split(' · ').slice(-3);let size=u*5.4;g.font=`700 ${size}px ${face}`;
        const wide=Math.max(...lines.map(l=>g.measureText(l).width)), room=w-u*10-x-u*10;if(wide>room)g.font=`700 ${size*=Math.max(.45,room/wide)}px ${face}`;
        g.shadowColor='transparent';
        lines.forEach((l,i)=>{const by=y-(lines.length-1-i)*size*1.55, lw=g.measureText(l).width, pad=size*.4;g.fillStyle='#14181be0';g.beginPath();g.rect(w-u*6-lw-pad*2,by-size*1.02,lw+pad*2,size*1.42);g.fill();g.fillStyle='#f2b84b';g.fillText(l,w-u*6-pad,by);});
        g.shadowColor='#0b1830a0';
      }
    }
    const show=Math.min(1,t/.35,(3-t)/.5);
    if(edit.title&&styled&&t<3&&!c.slate)PROCUT.write(g,w,h,edit.title,{type:edit.type,place:PROCUT.texts(edit).some(x=>x.at<3&&x.place!=='low')?'top':'mid',age:t,left:3-t});
    else if(edit.title&&show>0&&!c.slate){
      g.globalAlpha=Math.max(0,show);g.fillStyle='#fff';g.textAlign='center';let size=u*9;g.font=`800 ${size}px ${face}`;
      const wide=g.measureText(edit.title).width;if(wide>w*.86)g.font=`800 ${size*=w*.86/wide}px ${face}`;
      g.fillText(edit.title,w/2,h*.3);g.globalAlpha=1;
    }
    g.shadowColor='transparent';
    if(!styled){g.save();g.translate(0,-up);CALLOUTS.draw(g,w,h,spoken,t);g.restore();}
    LOOKS.words(g,w,h,looking(),t,new Date(take.at||Date.now()));
  }
  /* The look and the hits go on last, over the picture and the words together. Gives back the finished picture, or nothing if there is
     nothing to do (or this device can't), and then the plain picture stays. */
  const finish=makeLooks($('stFinal')), pushed=()=>LOOKS.push([...EDIT.going(edit,t),...PROCUT.going(edit,t)]);
  function finished(image,words,w,h,still){
    const push=still?null:pushed(), tune=LOOKS.tuned(edit)?edit.tune:null;if(looking()==='none'&&!push?.on&&!tune)return null;
    return finish.draw(image,words,w,h,{look:looking(),amount:edit.fxAmount??1,time:still?1.3:t,push,tune})?finish.canvas:null;
  }
  function drawn(){
    if(busy||pose)return;
    if(coach){tunes.hush();voice.hush();voice.hill(false);return marked();}
    if(playing&&speed===1&&!loop&&song)tunes.tick(t,song,playsAt(total()));else tunes.hush();
    if(playing&&speed===1&&!loop){voice.tick(t,spoken,lines);voice.hill(calling()==='voice');}else{voice.hush();voice.hill(false);}
    const k=Math.min(2,devicePixelRatio||1), w=Math.round(over.clientWidth*k), h=Math.round(over.clientHeight*k);
    if(over.width!==w||over.height!==h){over.width=w;over.height=h;}
    const g=over.getContext('2d');g.clearRect(0,0,w,h);if(w&&h){draw(g,w,h);if(guiding)PROCUT.guide(g,w,h);const c=$('canvas'), z=Math.min(1,1400/Math.max(w,h));finish.canvas.hidden=!finished(c,over,Math.round(w*z),Math.round(h*z));}
    tick();
  }
  let coach=null, COACH=null; // the lesson on screen, in place of the edit
  const refresh=()=>{if(take&&W()&&!playing&&!busy&&!pose)W().shoot(0);};
  function go(to){voice.hush();tunes.hush();endLoop();t=Math.min(total(),Math.max(0,to));cut=true;refresh();}
  function play(){if(busy)return;if(calling()==='voice')voice.wake();if(PROCUT.on(edit)){tunes.wake();app.rideLevel?.(edit.music.ride);}clearTimeout(tasting);if(t>=total()-.02&&speed>0){t=0;cut=true;}playing=true;W().run(true);buttons();}
  let tasting=0, showing=0;
  const shaky=v=>+v?Math.round(v)+'%':'None';
  function stop(){voice.hush();voice.hill(false);tunes.hush();app.rideLevel?.(1);clearTimeout(tasting);clearTimeout(showing);playing=false;speed=1;W()?.run(false);buttons();line?.films();}
  // Play a second or so around a change, so you see at once what it does.
  function taste(from,secs){stop();t=Math.max(0,from);cut=true;play();tasting=setTimeout(stop,secs*1000);}

  /* ---------- the screen ---------- */
  // A few words over the picture. They leave by themselves, so they never push the controls around.
  function say(text){clearTimeout(noteAt);const el=$('stNote');if(!el)return;el.textContent=text;if(text)noteAt=setTimeout(()=>{el.textContent='';},6000);}
  const did=was=>{undo.push(was);redo=[];if(undo.length>80)undo.shift();};
  function step_(from,to){if(!from.length)return;stop();to.push(JSON.stringify(edit));edit=take.edit=JSON.parse(from.pop());fit();store();t=Math.min(t,total());cut=true;parts();refresh();}
  function change(f,no){
    const was=JSON.stringify(edit);
    if(f()===false){say(no||'');return;}
    if(JSON.stringify(edit)===was)return;
    did(was);
    take.edit=edit;store();say('');t=Math.min(t,total());cut=true;parts();refresh();
  }
  // One row of choices with its name in front. On a phone a long row slides sideways.
  const pick=(name,items,on,label=name)=>`<div class="stRowOf"><span>${label}</span><div class="stChips" role="group" aria-label="${label}" data-keep="${name}">${items.map(([v,n])=>`<button data-${name.toLowerCase()}="${v}" aria-pressed="${String(v)===String(on)}">${n}</button>`).join('')}</div></div>`;
  const TABS=[['tricks','Edits'],['music','Music'],['camera','Camera'],['selfie','360°'],['clip','Clip'],['look','Looks'],['fx','Effects'],['text','Text'],['video','Shape']];
  let tab='', line=null, lastHit='jolt';
  const LIB=['tricks','music','look','fx'];
  function show(name){
    tab=name;root.dataset.tab=name;root.dataset.tray=LIB.includes(name)?'lib':'ins';
    root.querySelectorAll('[data-goto]').forEach(b=>b.setAttribute('aria-selected',b.dataset.goto===name));
    reveal();if(name==='study')tick();
  }
  // A mouse on a big window gets a film that stays put. A finger or a remote gets one that slides under the playhead.
  const desk=matchMedia('(min-width:900px) and (min-height:561px) and (hover:hover) and (pointer:fine)');
  // Bring the choice in use into sight when its row is longer than the screen.
  function reveal(){root.querySelectorAll('.stChips [aria-pressed=true]').forEach(b=>{const row=b.parentElement;if(row.scrollWidth>row.clientWidth)row.scrollLeft=b.offsetLeft-row.offsetLeft-(row.clientWidth-b.offsetWidth)/2;});}
  function enlarge(on){
    document.body.classList.toggle('stBig',on);const b=$('stFit');if(!b)return;
    b.innerHTML=on?ICON.small:ICON.big;b.setAttribute('aria-label',on?'Show the editing tools':'Make the picture bigger');
  }
  let panel=null, filming=null; // the clip whose action camera is being set up
  function setup(c){stop();filming={c,was:JSON.stringify(edit)};panel.show();}
  function build(){
    const tool=(act,icon,name,more='')=>`<button data-do="${act}" aria-label="${name}" title="${name}" ${more}>${ICON[icon]}</button>`;
    root.innerHTML=`<header><button id="stBack" aria-label="Back to the mountain">${ICON.back}</button>
      <select id="stTake" aria-label="Recorded line"></select>
      <button id="stPhone" class="extra_" title="Use your phone to edit">${ICON.phone}<span>Edit with phone</span></button><button id="stTv" class="extra_" aria-pressed="false" title="Big buttons for a TV, a remote or a game controller">${ICON.tv}<span>TV mode</span></button>
      <button id="stSave" class="main">Save video</button></header>
      <p id="stNote" role="status"></p><button id="stFit"></button>
      <div class="desk"><div class="stTop">
        <div class="stRow"><button id="stPlay"></button><button data-nudge="-.1" aria-label="Back a tenth of a second">${ICON.back}</button><button data-nudge=".1" aria-label="Forward a tenth of a second">${ICON.on}</button><b id="stTime"></b>
          <span class="cutters">${tool('split','clip','Split here (S)')}${tool('start','inn','Trim the start to here (Q)')}${tool('end','out','Trim the end to here (W)')}${tool('remove','bin','Delete this clip (Delete)')}</span>
          <button data-do="photo" aria-label="Take a photo" title="Take a photo">${ICON.photo}</button><button id="stUndo" data-do="undo" aria-label="Undo" title="Undo">${ICON.undo}</button><button id="stRedo" data-do="redo" aria-label="Redo" title="Redo">${ICON.redo}</button>
          <span class="zooms">${tool('out','less','Zoom the timeline out (-)')}<button data-do="whole" title="Show the whole video">Fit</button>${tool('in','more','Zoom the timeline in (+)')}${tool('keys','help','Keyboard shortcuts (?)')}</span></div>
        <div id="stLine" role="slider" tabindex="0" aria-label="Position in the video" aria-valuemin="0"></div></div>
      <div class="tray" id="stLib"></div><div class="tray" id="stIns"></div>
      <div id="studyRun"><div class="head"><h3>Trick analysis &amp; ghost</h3><button id="stStudied">Done</button></div>
        <label>Review a landing<select id="stEvent"></select></label>
        <p id="stReport"></p><div class="two"><button id="stJump">Go to contact</button><button id="stLoop">Loop at ¼×</button></div>
        <output id="stNumbers"></output>
        <label>Ghost run<select id="stGhost"></select></label>
        <p id="ghostHelp"></p>
      </div>
      <div id="coachRun"></div>
      <div class="stTabs" role="tablist" aria-label="Editing tools">${TABS.map(([k,n])=>`<button role="tab" data-goto="${k}">${ICON[k]}<span>${n}</span></button>`).join('')}</div></div>
      <div id="stCam" role="dialog" aria-label="Action camera for this clip" hidden></div>`;
    panel=makeCamPanel($('stCam'),{done:'Done',slow:false,get:()=>ACTIONCAM.clean(filming?.c.shot),
      set:o=>{if(!filming)return;filming.c.shot=o;take.edit=edit;store(true);cut=true;refresh();},
      // However much you try in the panel, it is one step to undo.
      close:()=>{if(!filming)return;const {was}=filming;filming=null;if(was!==JSON.stringify(edit)){did(was);flush();}parts();root.querySelector('[data-setup]')?.focus({preventScroll:true});}});
    $('stBack').onclick=()=>coach?dismiss():app.leave();
    $('stTake').onchange=e=>load(takes.find(x=>x.id===e.target.value));
    $('stEvent').onchange=$('stJump').onclick=()=>{
      const w=windows[+$('stEvent').value];if(w){$('stReport').textContent=w.report||'';stop();go(w.time);}
    };
    $('stLoop').onclick=()=>{
      if(loop){stop();endLoop();return;}
      const w=windows[+$('stEvent').value];if(!w)return;
      loop=w;t=w.from;cut=true;$('stLoop').textContent='End loop';play();
    };
    $('stGhost').onchange=e=>{
      W().compare(takes.find(x=>x.id===e.target.value));
      cut=true;refresh();
    };
    $('stSave').onclick=ask;$('stFit').onclick=()=>enlarge(!document.body.classList.contains('stBig'));enlarge(false);
    $('stStudied').onclick=()=>show('tricks');
    $('stPlay').onclick=()=>playing?stop():play();$('stPhone').onclick=pair;$('stTv').onclick=()=>television(!tv);television(tv);
    let pull=null;
    line=makeTimeline($('stLine'),{
      total, now:()=>t, go:(to,hit)=>{go(to);if(hit)show(hit.words?'text':'fx');}, beats:()=>PROCUT.beats(edit), stop:()=>{stop();endLoop();}, centre:()=>tv||!desk.matches, ratio:()=>{const [,w,h]=EDIT.SHAPES[edit.shape];return w/h;},
      clips:()=>{let at=0;return edit.clips.map(c=>{const span=EDIT.span(c), x={at,span,key:look_(c),name:c.slate?FILM.words(take,c.card).name:(c.cam==='angle'&&c.angle?ANGLES.LIST[c.angle.id].name:cams().find(([k])=>k===camName(c))?.[1]||'')+(c.rate!==1?` ${c.rate}×`:'')+(c.ramp?' ⤳':''),into:c.into};at+=span;return x;});},
      marks:()=>{let at=0;return edit.clips.flatMap(c=>{const s=at;at+=EDIT.span(c);return take.marks.filter(m=>m.t>=c.from&&m.t<=c.to).map(m=>({at:s+EDIT.time(c,m.t),name:m.name}));});},
      keys, hits:()=>[...EDIT.hits(edit).map(h=>({...h,name:LOOKS.HITS[h.kind].name,secs:LOOKS.HITS[h.kind].secs})),...PROCUT.texts(edit).map(x=>({...x,name:x.text,words:true}))],
      pic:(i,u)=>{const c=edit.clips[i];return thumb(c,EDIT.src(c,u*EDIT.span(c)));},
      pull(i,side,by){
        const c=edit.clips[i];pull||={src:c[side],was:JSON.stringify(edit)};root.classList.add('pulling');
        EDIT.pull(edit,i,side,pull.src+by*EDIT.pace(c,pull.src),...(take.parts?FILM.ends(take,c).reverse():[take.length]));
        let start=0;for(let k=0;k<i;k++)start+=EDIT.span(edit.clips[k]);t=side==='from'?start+.001:start+EDIT.span(c)-.001;cut=true;refresh();
      },
      pulled(){const was=pull?.was;pull=null;root.classList.remove('pulling');if(was&&was!==JSON.stringify(edit)){did(was);take.edit=edit;store();}parts();},
      move:(i,to)=>change(()=>{if(!EDIT.move(edit,i,to))return false;t=edit.clips.slice(0,to).reduce((n,c)=>n+EDIT.span(c),0)+.001;}),
      shift:(ref,to)=>change(()=>{if('text' in ref){for(const c of edit.clips)c.texts=c.texts?.filter(x=>x!==ref);const a=EDIT.at(edit,to);(edit.clips[a.i].texts||=[]).push({...ref,t:a.src});t=to;PROCUT.tidy(edit);return;}const kind=ref.kind;EDIT.unhit(edit,ref);t=to;return EDIT.hit(edit,to,kind);})
    });
    root.querySelector('.desk').addEventListener('click',e=>{
      const b=e.target.closest('button');if(!b)return;const d=b.dataset, i=here().i, c=edit.clips[i];
      if(d.goto)show(d.goto);
      else if(d.nudge)nudge(+d.nudge);
      else if(d.do)act[d.do]?.();
      else if(d.mix)mix(d.mix);
      else if(d.reel)pro(d.reel.slice(2));
      else if(d.secs){proSecs=+d.secs;if(edit.pro)pro(edit.pro.style,edit.pro.seed);else options();}
      else if(d.song)pickSong(d.song);
      else if(d.pulse)change(()=>{if(d.pulse==='on')edit.pulse=1;else delete edit.pulse;});
      else if(d.into)change(()=>{if(d.into==='none')delete c.into;else c.into=d.into;},'')||d.into!=='none'&&taste(here().start-.6,1.3);
      else if(d.type)change(()=>{if(d.type==='plain')delete edit.type;else edit.type=d.type;});
      else if(d.place)change(()=>{const x=wording();if(!x)return false;x.ref.place=d.place;});
      else if(d.bars)change(()=>{if(d.bars==='on')edit.bars=true;else delete edit.bars;});
      else if(d.guide){guiding=d.guide==='on';options();refresh();}
      else if(d.face)face(d.face);
      else if(d.hit)hit(d.hit);
      else if(d.strike)change(()=>EDIT.strike(edit,lastHit,tricks,d.strike),tricks.length?'It is on all of them already.':'There are no jumps or rails on this line.');
      else if(d.camera)change(()=>{const v=cams().find(([k])=>String(k)===d.camera);c.cam=v[2]??v[0];c.look=[0,0];EDIT.dress(edit,app.shot(),dressing(take));});
      else if(d.aim)change(()=>{c.look=[0,0];});
      else if(d.all)change(()=>EDIT.match(edit,i));
      else if(d.framing)change(()=>{c.size=+d.framing;});
      else if(d.puton){oneClip=d.puton==='one';options();}
      else if(d.cameralamp)change(()=>{edit.lamp=d.cameralamp==='on'||undefined;});
      else if(d.background)change(()=>{edit.soft=d.background==='soft';});
      else if(d.setup)setup(c);
      else if(d.speed)change(()=>{const a=here();c.rate=+d.speed;t=a.start+EDIT.time(c,a.src);});
      else if(d.ramp)change(()=>{const a=here();EDIT.ramp(c,d.ramp,tricks,a.src);t=a.start+EDIT.time(c,a.src);});
      else if(b.closest('.filmer'))directing(b,c);
      else if(d.pack!==undefined){adjust=!d.pack;if(d.pack)pack=d.pack;options();}
      else if(d.angle)useAngle(d.angle,c);
      else if(b.closest('[data-tab=selfie]'))reframing(b,c);
      else if(d.shape)change(()=>{edit.shape=d.shape;fit();});
      else if(d.callouts)change(()=>{edit.callouts=d.callouts;});
      else if(d.voice){change(()=>{edit.voice=d.voice;});hearVoice();}
      else if(d.tone){change(()=>{edit.tone=d.tone;});hearVoice();}
      else if(d.words)change(()=>{edit.stamp=d.words==='on';});
      else if(d.drop){if(b.dataset.sure){const x=take;takes=takes.filter(k=>k!==x);clearTimeout(saveAt);unsaved=null;TAKES.remove(x.id).catch(()=>{});app.changed();const on=takes.find(k=>!k.parts||k.parts.length);if(on)load(on);else app.leave();}else{b.dataset.sure=1;b.textContent='Tap again to delete it for good';}}
    });
  }
  /* ---------- what every button, key, remote and paired phone can do ---------- */
  const chosen=()=>tricks[+$('stTrick')?.value]||tricks[0];
  const nudge=by=>{stop();go(t+by);};
  const direct=(clips,said)=>{stop();change(()=>{edit.clips=clips;edit.stamp=false;Object.assign(edit,film(true));t=0;});say(said);play();};
  function mix(name){
    stop();const before=JSON.stringify(edit);
    change(()=>{if(take.parts)FILM.mix(take,edit,(e,k,long)=>EDIT.mix(e,name,k,long,!!W().filming));else EDIT.mix(edit,name,tricks,take.length,!!W().filming);EDIT.dress(edit,app.shot(),dressing(take));fit();t=0;});
    if(before!==JSON.stringify(edit))say(`${EDIT.MIXES[name][0]}: ${EDIT.MIXES[name][1].toLowerCase()}. Change anything you like, or undo it.`);
    t=0;cut=true;play();
  }
  // A whole film cut to music. `seed` picks another version of it.
  function pro(style,seed=0){
    if(!Object.hasOwn(PROCUT.STYLES,style))return;stop();const S=PROCUT.STYLES[style], again=edit.pro?.style===style, own=edit.music&&SOUNDTRACK.OWN(edit.music.id)?edit.music:null;
    change(()=>{
      PROCUT.make(edit,style,tricks,take.length,{secs:proSecs,seed,music:own,shape:edit.pro?edit.shape:'tall',fell:k=>calls.some(c=>c.fell&&Math.abs(c.off-k.off)<.02),spans:take.parts?.map(p=>[p.base,p.base+p.length])});
      if(take.parts)for(const c of edit.clips){const p=FILM.at(take,c.from), k=take.cards.find(k=>FILM.partOf(take,k)===p)||take.cards.find(k=>k.tries?.includes(p.id));if(k)c.card=k.id;}
      EDIT.dress(edit,app.shot(),dressing(take));fit();t=0;
    });
    say(total()<proSecs*.7?`${S.name}, ${Math.round(total())} seconds: that is all this ride has in it. Ride a longer line for a longer film.`:again?`${S.name}, another version. Undo brings the last one back.`:`${S.name}: ${S.about.toLowerCase()}. Change anything you like, or undo it.`);
    t=0;cut=true;play();
  }
  /* Music. Picking a track plays the moment it goes off. */
  function pickSong(id){
    if(id==='add'){$('stSongFile').click();return;}
    const mine=mySongs?.find(s=>s.id===id);stop();change(()=>{if(id==='none'){delete edit.music;return;}edit.music={level:.85,ride:.45,...edit.music,id};delete edit.music.bpm;delete edit.music.name;if(mine)Object.assign(edit.music,{bpm:mine.bpm,name:mine.name});});
    if(id!=='none')hearDrop();
  }
  const hearDrop=()=>{const id=edit.music?.id;tunes.wake();SOUNDTRACK.ready(edit.music).then(s=>{if(s&&edit?.music?.id===id&&!playing)taste(Math.max(0,PROCUT.drop(edit)-2.2),6);},()=>{});};
  async function addSong(file){
    if(!file)return;say('Finding the beat in your song…');
    try{const s=await SOUNDTRACK.add(file);mySongs=[...(mySongs||[]),s];if(!edit)return;pickSong(s.id);say(`Found the beat, ${Math.round(s.bpm)} a minute. Only post songs you are allowed to use.`);}
    catch(e){console.warn(e);say('That file couldn’t be read as music. Try an MP3, M4A or WAV.');}
  }
  // The words under the playhead.
  const wording=()=>PROCUT.texts(edit).findLast(x=>t>=x.at-.02&&t<x.at+x.secs);
  const typing=()=>['stTitle','stWords'].includes(document.activeElement?.id);
  // One look at a time: a colour, or a whole camera.
  const face=k=>change(()=>{const c=edit.clips[here().i];if(oneClip){if(k!=='none'&&LOOKS.LIST.some(([n])=>n===k))c.fx=k;else delete c.fx;return;}for(const c of edit.clips)delete c.fx;if(k!=='none'&&LOOKS.LIST.some(([n])=>n===k)){edit.fx=k;edit.grade='natural';}else{delete edit.fx;edit.grade=k==='none'?'natural':k;}});
  // Drop a hit where the playhead is, and show what it does.
  function hit(kind){const at=t;stop();lastHit=kind;let ok=false;change(()=>ok=EDIT.hit(edit,at,kind),`There is a ${LOOKS.HITS[kind].name.toLowerCase()} here already.`);if(!ok)return;taste(at-.4,LOOKS.HITS[kind].secs+.7);setTimeout(()=>{if(take&&!playing&&!busy)go(at+.001);},LOOKS.HITS[kind].secs*1000+800);}
  const under=()=>EDIT.hits(edit).findLast(h=>t>=h.at-.03&&t<h.at+LOOKS.HITS[h.kind].secs);
  const jump=way=>{let at=0;const cuts=[0,...edit.clips.map(c=>at+=EDIT.span(c))], to=way>0?cuts.find(x=>x>t+.02):cuts.findLast(x=>x<t-.02);if(to!=null){stop();go(to>=total()-.001?to:to+.001);}};
  const shuttle=way=>{const v=playing&&Math.sign(speed)===way?Math.max(-4,Math.min(4,speed*2)):way;if(!playing)play();speed=v;};
  const act={project:()=>keepProject(),
    board:()=>{stop();app.film.open(take.id);}, ride:()=>{const c=edit.clips[here().i];if(c.slate){stop();app.film.ride(take.id,c.card);}}, begin:()=>{stop();app.film.begin(take,tricks);},
    play:()=>playing?stop():play(), undo:()=>step_(undo,redo), redo:()=>step_(redo,undo), prev:()=>jump(-1), next:()=>jump(1),
    photo(){const {i,src}=here(), c=edit.clips[i];photo({src,cam:c.cam,look:c.look,size:c.size||0,shake:c.shake,shot:c.shot,self:c.self,filmer:c.filmer,cell:c.cell,angle:c.angle});},
    split:()=>change(()=>EDIT.split(edit,t),'Move the playhead inside a clip to split it.'),
    start:()=>change(()=>{const a=here();if(!EDIT.trim(edit,t,'start'))return false;t=a.start;},'There is nothing to trim on that side.'),
    end:()=>change(()=>EDIT.trim(edit,t,'end'),'There is nothing to trim on that side.'),
    copy:()=>change(()=>EDIT.copy(edit,here().i)),
    remove:()=>change(()=>{const a=here();if(!EDIT.remove(edit,a.i))return false;t=a.start;},'This is the only clip. Split it first, then delete the part you don’t want.'),
    left:()=>shove(-1), right:()=>shove(1), unhit:()=>change(()=>{const h=under();return !!h&&EDIT.unhit(edit,h.ref);},'Move onto an effect first.'),
    in:()=>line.zoom(1.5), out:()=>line.zoom(1/1.5), whole:()=>line.whole(), keys:shortcuts, study:()=>show('study'), learn:()=>teach(),
    again:()=>edit.pro&&pro(edit.pro.style,edit.pro.seed+1),
    tune(){tuning=!tuning;options();}, untune:()=>change(()=>{delete edit.tune;}),
    drophere:()=>{const a=here();change(()=>{for(const c of edit.clips)delete c.drop;edit.clips[a.i].drop=Math.min(a.src,edit.clips[a.i].to-.001);});hearDrop();},
    snap:()=>change(()=>PROCUT.snap(edit,c=>take.parts?FILM.ends(take,c):[0,take.length]),'Every cut is on the beat already.'),
    words(){stop();change(()=>{const a=here();edit.type||='bold';(edit.clips[a.i].texts||=[]).push({t:a.src,text:'Your words',secs:2,place:'mid'});});const x=$('stWords');x?.focus();x?.select();},
    unword:()=>change(()=>{const x=wording();if(!x)return false;for(const c of edit.clips)if(c.texts){c.texts=c.texts.filter(k=>k!==x.ref);if(!c.texts.length)delete c.texts;}},'Move onto some words first.'),
    forget:()=>{const id=edit.music?.id;if(!SOUNDTRACK.OWN(id))return;mySongs=mySongs?.filter(s=>s.id!==id);SOUNDTRACK.forget(id);pickSong('none');},
    clip(){const k=chosen();if(!k)return;if(take.parts){const part=FILM.at(take,k.off), c=here(), card=edit.clips[c.i].card;change(()=>{edit.clips.splice(c.i+1,0,...EDIT.film(k,part.base+part.length).map(x=>({...x,from:Math.max(part.base,x.from),card})));t=c.start+EDIT.span(edit.clips[c.i])+.001;});say('Added after this clip: once beside you, once in slow motion.');play();return;}direct(EDIT.film(k,take.length),'Filmed from beside you, then again in slow motion. Change any clip, or undo it.');}, shoot:()=>shootTrick(chosen())
  };
  const shove=by=>change(()=>{const i=here().i;if(!EDIT.move(edit,i,i+by))return false;t=edit.clips.slice(0,i+by).reduce((n,c)=>n+EDIT.span(c),0)+.001;},'It is at the end already.');
  function shortcuts(){app.sheet(`<h2>Keyboard shortcuts</h2><dl class="stKeysList">${[['Space','Play or pause'],['J K L','Back, stop, forward. Press again to go faster'],['← →','A tenth of a second. Shift for a whole one'],['↑ ↓','The cut before, the cut after'],['S','Split'],['Q W','Trim the start or the end to here'],['Delete','Delete the clip'],['1 to 6','Drop an effect'],['⌘Z','Undo. Add Shift to redo'],['+ −','Zoom the timeline. Shift Z fits it all']].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><div class="row"><button data-shut class="main">Got it</button></div>`);}

  /* ---------- a TV ----------
     Big buttons, and the arrows of a remote, a keyboard or a game controller walk from one to the next. On the timeline, left and right move through the film. */
  const TVS=/SMART-?TV|SmartTV|Tizen|Web0S|webOS\.TV|GoogleTV|Android TV|AFT[A-Z]|BRAVIA|CrKey|HbbTV|NetCast/i, KEEP='laps-tv';
  let tv=TVS.test(navigator.userAgent);try{const v=localStorage.getItem(KEEP);if(v)tv=v==='1';}catch{}
  function television(on){
    if(on!==tv)try{localStorage.setItem(KEEP,on?'1':'0');}catch{}
    tv=on;document.body.classList.toggle('stTv',on);const b=$('stTv');b.setAttribute('aria-pressed',on);b.lastElementChild.textContent=on?'Leave TV mode':'TV mode';
    line?.whole();if(on){clearInterval(padTimer);padTimer=setInterval(controller,60);if(!root.contains(document.activeElement)||document.activeElement===document.body)$('stPlay').focus();}
  }
  function walk(way){
    const box=document.querySelector('dialog[open]')||(filming?$('stCam'):root), all=[...box.querySelectorAll('button,select,input,a[href],[role=slider]')].filter(e=>!e.disabled&&e.getClientRects().length), from=document.activeElement;
    if(!all.includes(from)){(box===root?$('stPlay'):all[0])?.focus();return;}
    const a=from.getBoundingClientRect(), flat=way==='left'||way==='right', sign=way==='left'||way==='up'?-1:1;let best=null, least=1e9;
    for(const e of all){
      if(e===from)continue;const b=e.getBoundingClientRect(), ahead=flat?sign>0?b.left-a.right:a.left-b.right:sign>0?b.top-a.bottom:a.top-b.bottom;if(ahead<-6)continue;
      const off=flat?Math.max(0,b.top-a.bottom,a.top-b.bottom):Math.max(0,b.left-a.right,a.left-b.right), mid=flat?Math.abs(b.top+b.bottom-a.top-a.bottom)/2:Math.abs(b.left+b.right-a.left-a.right)/2, cost=Math.max(0,ahead)+off*4+mid*.3;
      if(cost<least){least=cost;best=e;}
    }
    best?.focus({preventScroll:true});best?.scrollIntoView({block:'nearest',inline:'nearest'});
  }
  // Answers whether the key was for walking about.
  function remote(way){
    const on=document.activeElement, side=way==='left'||way==='right';
    if(way==='ok'){if(on?.id==='stLine'||!on||on===document.body)act.play();else if(on.matches('select'))on.showPicker?.();else on.click();return;}
    if(way==='back'){if(document.querySelector('dialog[open]'))document.querySelector('dialog[open]').close();else if(coach)dismiss();else app.leave();return;}
    if(side&&on?.id==='stLine')return nudge(way==='left'?-.5:.5);
    if(side&&on?.matches('select')){const i=on.selectedIndex+(way==='left'?-1:1);if(on.options[i]){on.selectedIndex=i;on.dispatchEvent(new Event('change'));return;}}
    if(side&&on?.type==='range'){way==='left'?on.stepDown(on.max>50?5:4):on.stepUp(on.max>50?5:4);on.dispatchEvent(new Event('input'));on.dispatchEvent(new Event('change'));return;}
    walk(way);
  }
  let padTimer=0, padWas='', padAt=0;
  function controller(){
    if(!take||!tv){clearInterval(padTimer);return;}if(document.hidden||busy)return;
    let now='';for(const p of navigator.getGamepads?.()||[]){if(!p||p.mapping!=='standard')continue;const b=i=>p.buttons[i]?.pressed, [x=0,y=0]=p.axes;
      now=b(0)?'ok':b(1)?'back':b(2)?'split':b(3)?'undo':b(4)?'prev':b(5)?'next':b(9)?'play':b(14)||x<-.6?'left':b(15)||x>.6?'right':b(12)||y<-.6?'up':b(13)||y>.6?'down':'';if(now)break;}
    const t_=performance.now();if(now!==padWas){padWas=now;padAt=t_+420;}else if(!['left','right','up','down'].includes(now)||t_<padAt)return;else padAt=t_+110;
    if(now&&coach&&!['ok','back','left','right','up','down'].includes(now)){if(now==='prev')moment(coach.i-1);else if(now==='next')moment(coach.i+1);else if(now==='play')slowly();return;}
    if(now)['ok','back','left','right','up','down'].includes(now)?remote(now):act[now]();
  }

  /* ---------- a phone as the editing pad ---------- */
  function pair(){const p=app.phones?.();if(!p?.scan)return;stop();app.sheet('<h2>Edit with your phone</h2><p class="soft">Swipe through the film, cut it and drop effects from the couch.</p><div id="stScan"></div><div class="row"><button data-shut class="main">Close</button></div>',()=>p.hidden());p.scan($('stScan'));}
  const tellPhone=()=>{
    if(!edit)return {};let at=0;const cuts=edit.clips.slice(0,80).map(c=>{const x=at;at+=EDIT.span(c);return +x.toFixed(2);}), d=x=>+x.toFixed(1);
    return {t:playing?Math.round(t):d(t),total:d(total()),playing,cuts,hits:EDIT.hits(edit).slice(0,80).map(h=>d(h.at)),look:looking()!=='none'?looking():edit.grade||'natural',undo:!!undo.length,redo:!!redo.length,wait:!!busy,lit:under()?.kind||''};
  };
  const PHONE_MAY=['play','split','start','end','copy','remove','undo','redo','prev','next','unhit','left','right'];
  function phoned(d){
    if(!take||busy||coach||document.querySelector('dialog[open]')&&!$('stScan'))return;if($('stScan'))document.querySelector('dialog[open]')?.close();
    const v=d.v;if(PHONE_MAY.includes(d.a))act[d.a]();
    else if(d.a==='scrub'&&Number.isFinite(v))nudge(Math.max(-60,Math.min(60,v)));
    else if(d.a==='hit'&&Object.hasOwn(LOOKS.HITS,v))hit(v);
    else if(d.a==='pro'&&Object.hasOwn(PROCUT.STYLES,v))pro(v,edit.pro?.style===v?edit.pro.seed+1:0);
    else if(d.a==='mix'&&Object.hasOwn(EDIT.MIXES,v))mix(v);
    else if(d.a==='look'&&[...EDIT.GRADES,...LOOKS.LIST].some(([k])=>k===v))face(v);
  }

  /* ---------- little pictures ----------
     Drawn by the game itself while nothing else is going on: one for each stretch of the timeline, and one for each look and edit. */
  const shots=new Map(), wantedPics=new Map(), faces={};let developing=0;
  const look_=c=>c.cam+'|'+(c.size||0)+'|'+(c.shake??'')+'|'+c.look.map(x=>x.toFixed(1))+(c.cam==='action'?JSON.stringify(c.shot):c.cam==='self'?JSON.stringify(c.self):c.cam==='follow'?JSON.stringify(c.filmer):c.cam==='cell'?JSON.stringify(c.cell):c.cam==='angle'?JSON.stringify(c.angle):'');
  const idle=()=>take&&!coach&&!playing&&!busy&&!pose&&!drag&&!line?.busy&&!filming&&!document.hidden;
  function thumb(c,src){
    if(c.slate)return '';
    const at=Math.round(src*2)/2, key=take.id+edit.shape+at+look_(c), have=shots.get(key);if(have)return have;
    if(!wantedPics.has(key))wantedPics.set(key,{src:Math.min(take.length,at),cam:c.cam,look:c.look,size:c.size||0,shake:c.shake,shot:c.shot,self:c.self,filmer:c.filmer,cell:c.cell,angle:c.angle});develop();return '';
  }
  // One picture from the game, cropped to w by h.
  function still(p,w,h){
    pose={...p,t:p.src,on:false};try{W().shoot(0);}finally{pose=null;}
    const from=$('canvas'), k=Math.max(w/from.width,h/from.height), c=document.createElement('canvas');c.width=w;c.height=h;
    c.getContext('2d',{alpha:false}).drawImage(from,(w-from.width*k)/2,(h-from.height*k)/2,from.width*k,from.height*k);return c;
  }
  function develop(){clearTimeout(developing);developing=setTimeout(()=>{
    if(!idle()||!wantedPics.size&&!facing?.length){if(take&&(wantedPics.size||facing?.length))develop();return;}
    try{
      const began=performance.now();
      if(facing?.length)facing.shift()();
      // Pictures from the run on screen come first. Fetching another run for a while costs time by itself, so more are made at once.
      const runOf=p=>take.parts?FILM.at(take,p.src).run:'', now=runOf(here().src<0?{src:0}:{src:here().src}), list=[...wantedPics], near=list.filter(([,p])=>runOf(p)===now), away=near.length?'':list[0]&&runOf(list[0][1]);
      for(const [key,p] of near.length?near:list.filter(([,p])=>runOf(p)===away)){
        if(performance.now()-began>(near.length?40:220))break;wantedPics.delete(key);
        const [,w,h]=EDIT.SHAPES[edit.shape], k=72/h;shots.set(key,still(p,Math.max(24,Math.round(w*k)),72).toDataURL('image/jpeg',.6));if(shots.size>600)shots.delete(shots.keys().next().value);
      }
    }catch(e){console.warn(e);wantedPics.clear();facing=[];}
    cut=true;refresh();line.films();develop();
  },60);}
  // The picture on every look and every one-tap edit is your own best trick.
  let facing=[];
  function portraits(){
    for(const k in faces)delete faces[k];asked.clear();
    const best=tricks.reduce((a,b)=>!a||b.land-b.off>a.land-a.off?b:a,null), src=best?best.best:take.length/2, w=192, h=128, id=take.id;
    const snap=(o,grade='natural')=>still({src,cam:'side',look:[0,0],size:1,film:{grade,soft:false},...o},w,h), put=(names,c)=>{if(take?.id!==id)return;const url=c.toDataURL('image/jpeg',.75);for(const n of names){faces[n]=url;root.querySelectorAll(`[data-pic="${n}"]`).forEach(b=>{b.style.backgroundImage=`url(${url})`;});}};
    const finishIn=(c,look,hits=[])=>finish.draw(c,null,w,h,{look,time:1.3,push:LOOKS.push(hits)})?finish.canvas:c;
    let base=null;
    facing=[()=>{base=snap({});put(['natural'],base);},...['vhs','fisheye','super8','night','pixel'].map(k=>()=>put([k,{vhs:'tape',fisheye:'skate',super8:'movie',night:'shift'}[k]],finishIn(base,k))),
      ()=>{const c=snap({},'film');put(['film'],c);put(['hype'],finishIn(c,'none',[['whip',.1]]));},()=>put(['dusk'],snap({},'dusk')),()=>put(['mono'],snap({},'mono')),...[['sun','park'],['shade','powder'],['storm'],['city','street'],['flood'],['red'],['deep'],['sodium'],['sunset'],['pop'],['cine'],['faded']].map(p=>()=>put([...p,...Object.entries(PROCUT.STYLES).filter(([,x])=>x.fx===p[0]).map(([k])=>'p-'+k)],finishIn(base,p[0]))),
      ()=>put(['moment'],snap({cam:'knuckle',size:0},'film')),()=>put(['raw'],snap({cam:'mid',size:0,src:Math.max(0,(best?.off??src)-.5)})),
      ()=>put(['buddy'],snap(W().filming?{cam:'follow',size:0,filmer:FILMER.tidy({who:'buddy'}),src:Math.max(0,(best?.off??src)-.6)}:{size:0},'film'))];
    // And a picture of every shot, for its card on the storyboard.
    if(take.parts)for(const c of take.cards){const k=edit.clips.find(k=>k.card===c.id&&!k.slate), key=k&&FILM.partOf(take,c)?.id+k.cam;if(k&&c.picOf!==key)facing.push(()=>{if(take?.id!==id)return;c.pic=still({src:(k.from+k.to)/2,cam:k.cam,look:k.look,size:k.size||0,shot:k.shot,self:k.self,filmer:k.filmer,angle:k.angle},160,90).toDataURL('image/jpeg',.7);c.picOf=key;store(true);});}
    develop();
  }
  const card=(attr,k,name,on)=>`<button class="card" ${attr}="${k}" data-pic="${k}" ${on===undefined?'':`aria-pressed="${on}"`} ${faces[k]?`style="background-image:url(${faces[k]})"`:''}><b>${name}</b></button>`;

  // The 360 camera is only there when you rode with it.
  const dressing=x=>x.parts?c=>(c.slate?x:FILM.at(x,c.from)).rider:x.rider, wornOn=c=>(take.parts?dressing(take)(c):take.rider)?.selfie, worn=()=>wornOn(edit.clips[here().i]), cams=()=>worn()?.on?[['self','360° selfie'],...app.cameras.filter(real_)]:app.cameras.filter(real_), real_=([k])=>k!=='follow'||!!W()?.filming;
  const camName=c=>cams().find(([k,,v])=>JSON.stringify(v??k)===JSON.stringify(c.cam))?.[0];
  // Picking a voice says the first trick of the line in it.
  async function hearVoice(){
    voice.wake();const first=calls.find(c=>!c.plain), s=(first?.a?'going for a ':'alright, ')+(first?.say||'here we go');
    try{const id=whose(), how=edit.tone==='mix'||!edit.tone||!CALLOUTS.WAYS[id]?'':edit.tone.replace('talk',''), got=await voice.ready(id,[s],[how]);if(edit&&whose()===id&&!playing)voice.taste(got,s,how);}catch{say('That voice needs signal the first time.');}
  }
  function parts(){
    endLoop();score();callOut();
    windows=EDIT.windows(edit,events);
    const pick=$('stEvent');
    pick.innerHTML=windows.map((w,i)=>`<option value="${i}">${clock(w.time)} · ${app.esc(w.name)}</option>`).join('')||'<option>No landings in this edit</option>';
    $('stReport').textContent=windows[0]?.report||'';
    pick.disabled=$('stLoop').disabled=$('stJump').disabled=!windows.length;
    const sum=total();
    const choice=x=>`<option value="${x.id}" ${x===take?'selected':''}>${lineName(x)}</option>`, films=takes.filter(x=>x.parts?.length), mine=takes.filter(x=>x.edit&&!x.parts), rest=takes.filter(x=>!x.edit&&!x.parts);
    $('stTake').innerHTML=(films.length?`<optgroup label="Your films">${films.map(choice).join('')}</optgroup>`:'')+(mine.length?`<optgroup label="Edited, kept until you delete them">${mine.map(choice).join('')}</optgroup>${rest.length?`<optgroup label="Last lines">${rest.map(choice).join('')}</optgroup>`:''}`:rest.map(choice).join(''));
    line.draw();
    $('stUndo').disabled=!undo.length;$('stRedo').disabled=!redo.length;shown=-1;
    if(!typing())options();
    buttons();
  }
  const shotName=o=>{const s=ACTIONCAM.clean(o);return [ACTIONCAM.CAMERAS[s.camera].name,ACTIONCAM.lensName(s.camera,s.lens),ACTIONCAM.MOUNTS[s.mount].name].join(' · ');};
  let shown=-1, worded;
  // Never swap the buttons under a finger: a button that is gone when you let go gets no click.
  let pressing=false;
  root.addEventListener('pointerdown',()=>{pressing=true;},true);root.addEventListener('click',()=>{pressing=false;},true);
  // The tools may have waited for your finger while the playhead went to another clip.
  const loosen=()=>{pressing=false;if(take&&line&&!playing&&!busy)tick();};
  for(const k of ['pointerup','pointercancel'])addEventListener(k,()=>setTimeout(loosen,80));
  addEventListener('pointermove',e=>{if(!e.buttons)pressing=false;},{passive:true}); // a list that opened may keep the pointerup to itself
  function options(){
    const held=root.contains(document.activeElement)&&document.activeElement.closest('.tray')?document.activeElement:null, mark=held&&(held.id?'#'+held.id:[...held.attributes].filter(a=>/^data-/.test(a.name)&&!['data-pic','data-sure'].includes(a.name)).map(a=>`[${a.name}="${a.value}"]`).join(''));
    const i=here().i, c=edit.clips[i], fresh=shown!==i, kept={}, text=wording(), pro_=edit.pro;shown=i;worded=text?.ref;if(!mySongs){mySongs=[];SOUNDTRACK.songs().then(l=>{if(!l.length)return;mySongs=l;if(take&&!typing()&&!pressing)options();});}
    const aimed=c.look[0]||c.look[1], more=`${aimed?'<button data-aim="1">Reset aim</button>':''}${edit.clips.length>1?'<button data-all="1">Use on all clips</button>':''}`;
    root.querySelectorAll('.tray [data-keep]').forEach(r=>{kept[r.dataset.keep]=r.scrollLeft;});
    const trick=$('stTrick')?.value||0, now=looking()!=='none'?looking():edit.grade||'natural', crew=EDIT.CREW.includes(c.cam)||c.cam==='angle';
    $('stLib').innerHTML=`<section data-tab="tricks"><h3>One-tap edits</h3><div class="cards" data-keep="mixes">${Object.entries(PROCUT.STYLES).map(([k,x])=>card('data-reel','p-'+k,x.name,pro_?.style===k).replace('class="card"','class="card reel"')).join('')}${Object.entries(EDIT.MIXES).map(([k,[n]])=>card('data-mix',k,n)).join('')}</div>
        <div class="stChips" data-keep="pro"><span class="says"><b>♪</b> Length</span>${PROCUT.LENGTHS.map(n=>`<button data-secs="${n}" aria-pressed="${n===proSecs}">${n} s</button>`).join('')}${pro_?'<button data-do="again">Another version</button>':''}</div>
        <p class="hint wideOnly">Edits with a ♪ come with music. They open on your best trick, and every cut lands on the beat.</p>
        <h3 class="next">One trick</h3><div class="stChips" data-keep="trick"><select id="stTrick" aria-label="Trick to film" ${tricks.length?'':'disabled'}>${tricks.map((k,i)=>`<option value="${i}">${app.esc(k.name)} · ${clock(k.off)}</option>`).join('')||'<option>No jumps or rails on this line</option>'}</select>
        ${tricks.length?'<button data-do="clip">Make a clip</button><button data-do="shoot">Photos</button>':''}<button data-do="study" id="stStudy">Analyze</button></div>
        ${app.film?`<h3 class="next">${take.parts?'Your film':'Make it a film'}</h3><div class="stChips">${take.parts?`<button data-do="board">Storyboard</button>${c.slate?'<button data-do="ride" class="to360">Ride this shot</button>':''}`:'<button data-do="begin">Start a film with this run</button>'}</div>`:''}
        <button data-do="learn" class="stLearn">${ICON.learn}<span><b>Learn it with the coach</b><small>Your ride, step by step: eyes, shoulders, legs, feet</small></span></button></section>
      <section data-tab="music"><h3>Music</h3><div class="stChips songs" data-keep="songs">${[['none','No music'],...Object.entries(SOUNDTRACK.LIST).map(([k,x])=>[k,x.name]),...mySongs.map(x=>[x.id,app.esc(x.name)])].map(([k,n])=>`<button data-song="${k}" aria-pressed="${k===(edit.music?.id||'none')}">${n}</button>`).join('')}<button data-song="add" class="addSong">+ Your song</button><input type="file" id="stSongFile" accept="audio/*,.mp3,.m4a,.wav" hidden></div>
        ${PROCUT.on(edit)?`<div class="stChips" data-keep="beat"><button data-do="drophere">Drop it here</button><button data-do="snap">Cuts on the beat</button><button data-pulse="${edit.pulse?'off':'on'}" aria-pressed="${!!edit.pulse}">Pulse</button>${SOUNDTRACK.OWN(edit.music.id)?'<button data-do="forget">Remove this song</button>':''}</div>
        <div class="slides">${[['level','Music'],['ride','Ride sounds']].map(([k,n])=>`<label class="slide"><span>${n}</span><input type="range" data-mixer="${k}" min="0" max="${k==='level'?100:120}" step="5" value="${Math.round(edit.music[k]*100)}"><output>${Math.round(edit.music[k]*100)}%</output></label>`).join('')}</div>
        <p class="hint">“Drop it here” makes the music go off where the playhead is.</p>`:'<p class="hint">All of these were made for this game, so you can post them anywhere.</p>'}</section>
      <section data-tab="look" class="${tuning?'tuning':''}"><h3>Looks</h3><div class="stChips tuneRow"><button data-do="tune" aria-pressed="${tuning}">Adjust color</button>${LOOKS.tuned(edit)?'<button data-do="untune">Reset color</button>':''}${pick('bars',[['off','Off'],['on','On']],edit.bars?'on':'off','Cinema bars')}</div>
        <div class="slides tuner">${Object.entries(LOOKS.TUNE).map(([k,n])=>{const v=Math.round((edit.tune?.[k]||0)*100);return `<label class="slide"><span>${n}</span><input type="range" data-tune="${k}" min="-100" max="100" step="5" value="${v}"><output>${v}</output></label>`;}).join('')}</div>
        <div class="cards" data-keep="looks">${[...EDIT.GRADES,...LOOKS.LIST.slice(1)].map(([k,n])=>card('data-face',k,n,k===now)).join('')}</div>
        ${pick('puton',[['all','The whole film'],['one','Only this clip']],oneClip?'one':'all','Goes on')}${pick('cameralamp',[['off','Off'],['on','On']],edit.lamp?'on':'off','Lamp on the camera')}
        ${looking()!=='none'?`<label class="slide"><span>Strength</span><input type="range" id="stAmount" min="20" max="100" value="${Math.round((edit.fxAmount??1)*100)}"><output>${Math.round((edit.fxAmount??1)*100)}%</output></label>`:pick('Background',[['sharp','Sharp'],['soft','Blurred']],edit.soft?'soft':'sharp')}</section>
      <section data-tab="fx"><h3>Effects</h3><div class="stChips hitters" data-keep="hitters">${Object.entries(LOOKS.HITS).map(([k,h])=>`<button data-hit="${k}">${h.name}</button>`).join('')}</div>
        <div class="stChips" data-keep="strikes"><button data-do="unhit" id="stUnhit" hidden></button><span class="says"><b id="stLast">${LOOKS.HITS[lastHit].name}</b> on every</span><button data-strike="off">take-off</button><button data-strike="land">landing</button><button data-strike="best">grab</button></div>
        <p class="hint">Tap one to drop it where the playhead is. Drag it on the timeline to move it.</p></section>`;
    if($('stTrick').options[trick])$('stTrick').value=trick;
    $('stIns').innerHTML=`<section data-tab="camera"><h3>Camera</h3>${pick('Camera',cams(),camName(c))}
        ${c.cam==='angle'&&c.angle?angleTools(c):''}${crew?pick('Framing',EDIT.SIZES,c.size||0):''}${c.cam==='follow'&&c.filmer?filmerTools(c):''}${c.cam==='cell'&&c.cell?phoneTools(c):''}
        <label class="slide shaker"><span>Camera shake</span><input type="range" id="stShake" min="0" max="200" step="5" value="${Math.round(EDIT.shake(c)*100)}"><output>${shaky(EDIT.shake(c)*100)}</output></label>
        <div class="stChips extra">${c.cam==='action'&&c.shot?`<button class="setup" data-setup="1">Set up · ${shotName(c.shot)}</button>`:''}${more}${crew||c.cam==='action'&&c.shot||c.cam==='follow'?'':c.cam==='self'?'<button data-goto="selfie" class="to360">Reframe</button>':'<p>Drag the picture to aim.</p>'}</div></section>
      ${worn()?.on?selfieTools(c):''}<section data-tab="clip"><h3>Clip ${i+1} of ${edit.clips.length}</h3>
        <div class="stChips" data-keep="cuts"><button data-do="split">Split</button><button data-do="remove">Delete</button><button data-do="start">Trim start</button><button data-do="end">Trim end</button><button data-do="copy">Repeat</button>${edit.clips.length>1?'<button data-do="left">Move back</button><button data-do="right">Move on</button>':''}</div>
        ${pick('Speed',EDIT.SPEEDS.map(v=>[v,v+'×']),c.rate)}${pick('Ramp',EDIT.RAMPS,c.ramped||'none','Speed ramp')}${i?pick('into',[['none','Straight cut'],...Object.entries(PROCUT.CUTS)],c.into||'none','Into this clip'):pick('into',[['none','Straight in'],['dark','From dark']],c.into||'none','Into this clip')}</section>
      <section data-tab="text"><h3>Text</h3><div class="stRowOf">${text?`<input id="stWords" maxlength="60" autocomplete="off" enterkeyhint="done" aria-label="Words on the picture" value="${app.esc(text.text)}"><button data-do="unword" aria-label="Remove these words">${ICON.bin}</button>`:'<button data-do="words" class="wordy">Add words here</button>'}</div>
        ${pick('type',Object.entries(PROCUT.TYPES),edit.type||'plain','Style')}${text?pick('place',Object.entries(PROCUT.PLACES),text.place,'Where')+`<label class="slide"><span>Stays for</span><input type="range" id="stStay" min="4" max="60" step="1" value="${Math.round(text.secs*10)}"><output>${text.secs.toFixed(1)} s</output></label>`:''}
        ${pick('Callouts',[['voice','Voice and words'],['text','Words'],['off','Off']],calling(),'Trick callouts')}
        ${calling()==='voice'?pick('Voice',CALLOUTS.VOICES,whose(),'Rider’s voice')+(CALLOUTS.WAYS[whose()]?pick('Tone',CALLOUTS.TONES,edit.tone||'mix','How they talk'):''):''}<label class="stRowOf"><span>Title</span><input id="stTitle" maxlength="40" autocomplete="off" enterkeyhint="done" placeholder="Opening title" value="${app.esc(edit.title)}"></label>
        ${pick('Words',[['on','Show'],['off','Hide']],edit.stamp?'on':'off','Speed and tricks')}</section>
      <section data-tab="video"><h3>Shape</h3>${pick('Shape',Object.entries(EDIT.SHAPES).map(([k,v])=>[k,`<i class="ratio" style="aspect-ratio:${v[1]}/${v[2]}"></i>${v[0]}`]),edit.shape)}
        ${edit.shape==='tall'?pick('guide',[['off','Hide'],['on','Show']],guiding?'on':'off','Where the apps put their buttons'):''}
        <div class="stChips">${app.cloud?'<button data-do="project" id="stProject">Save project to my account</button>':''}<button data-drop="1">${take.parts?'Delete this film':'Delete this line'}</button></div></section>`;
    if(fresh)reveal();root.querySelectorAll('.tray [data-keep]').forEach(r=>{if(!fresh||r.closest('#stLib'))r.scrollLeft=kept[r.dataset.keep]||0;});
    $('stTrick').onchange=()=>{const k=chosen(), at=k&&EDIT.when(edit,k.best);if(at!=null){stop();go(at);}};
    const shaker=$('stShake');{let was=null;
      shaker.oninput=()=>{was??=JSON.stringify(edit);c.shake=shaker.value/100;shaker.nextElementSibling.textContent=shaky(shaker.value);refresh();};
      // Let go, and it plays a moment of the clip: shake only shows when the film moves.
      shaker.onchange=()=>{const old=was;was=null;if(!old||old===JSON.stringify(edit))return;did(old);take.edit=edit;store();$('stUndo').disabled=false;
        if(!playing){const back=t;taste(Math.max(0,Math.min(t,total()-1.6)),1.6);showing=setTimeout(()=>{if(take&&!playing&&!busy)go(back);},1700);}};}
    const strong=$('stAmount');if(strong){let was=null;strong.oninput=()=>{was??=JSON.stringify(edit);edit.fxAmount=strong.value/100;strong.nextElementSibling.textContent=strong.value+'%';refresh();};strong.onchange=()=>{if(was&&was!==JSON.stringify(edit)){did(was);take.edit=edit;store();$('stUndo').disabled=false;}was=null;};}
    // A slider is one step to undo, however long you hold it.
    const slid=(x,set,show)=>{if(!x)return;let was=null;x.oninput=()=>{was??=JSON.stringify(edit);set(x.value);x.nextElementSibling.textContent=show(x.value);refresh();};x.onchange=()=>{if(was&&was!==JSON.stringify(edit)){did(was);take.edit=edit;store();$('stUndo').disabled=false;line.draw();}was=null;};};
    root.querySelectorAll('[data-tune]').forEach(x=>slid(x,v=>{(edit.tune||={})[x.dataset.tune]=v/100;if(!LOOKS.tuned(edit))delete edit.tune;},v=>v));
    root.querySelectorAll('[data-mixer]').forEach(x=>{slid(x,v=>{edit.music[x.dataset.mixer]=v/100;if(playing)app.rideLevel?.(edit.music.ride);},v=>v+'%');});
    slid($('stStay'),v=>{if(text)text.ref.secs=v/10;},v=>(v/10).toFixed(1)+' s');
    $('stSongFile').onchange=e=>{const f=e.target.files[0];e.target.value='';addSong(f);};
    wireFilmer(c);wireAngle(c);
    for(const [id,k] of [['cModel','model'],['cShot','shot'],['cHand','hand'],['cLens','ultra']])if($(id))$(id).onchange=e=>change(()=>{const v=e.target.value;c.cell[k]=k==='hand'?+v:k==='ultra'?v==='1':v;c.cell=CELL.tidy(c.cell);});
    for(const x of [$('stTitle'),$('stWords')])if(x){x.onkeydown=e=>{if(e.key==='Enter')e.target.blur();};x.onblur=()=>setTimeout(()=>{if(take&&!typing()){line.draw();if(!pressing)options();}},120);}
    if($('stWords')){let was=null;$('stWords').oninput=e=>{was??=JSON.stringify(edit);text.ref.text=e.target.value;take.edit=edit;store(true);refresh();};$('stWords').onchange=()=>{if(!text.ref.text.trim())text.ref.text='…';if(was&&was!==JSON.stringify(edit))did(was);was=null;};}
    wire360();
    if(mark)(root.querySelector('.tray '+mark)||root.querySelector('.tray .pages [aria-pressed=true]'))?.focus({preventScroll:true});
    let typed=false;
    $('stTitle').oninput=e=>{const v=e.target.value;if(!typed){typed=true;change(()=>{edit.title=v;});}else{edit.title=v;take.edit=edit;store(true);refresh();}};
  }
  /* ---------- the angle library ----------
     One kind of place at a time, each angle with a picture of you filmed that way, and three things to change about it. */
  let pack='', adjust=false;
  const NEAR={near:'Distance',high:'Height'}, times=v=>Math.round(v*100)+'%';
  function angleTools(c){
    const a=c.angle, here_=ANGLES.LIST[a.id];if(shown_!==c){pack=here_.group;adjust=false;shown_=c;}snapAngles();
    return `<div class="angles" data-part="${adjust?'set':'pick'}"><div class="stChips pages" role="group" aria-label="Kinds of angles" data-keep="packs">${Object.entries(ANGLES.GROUPS).map(([k,n])=>`<button data-pack="${k}" aria-pressed="${k===pack&&!adjust}">${n}</button>`).join('')}<button data-pack="" class="adjust" aria-pressed="${adjust}">Adjust</button></div>
      <div class="cards" data-keep="angles">${ANGLES.of(pack).map(([k,x])=>card('data-angle',k,x.name,k===a.id).replaceAll(`data-pic="${k}"`,`data-pic="a-${k}"`).replace('><b>',faces['a-'+k]?` style="background-image:url(${faces['a-'+k]})"><b>`:'><b>')).join('')}</div><p class="hint">${here_.about}</p>
      <div class="set"><label class="from">Films you from<select id="aSide">${Object.entries(ANGLES.SIDES).map(([k,n])=>`<option value="${k}" ${k===a.side?'selected':''}>${n}</option>`).join('')}</select></label><div class="slides">${Object.entries(NEAR).map(([k,n])=>`<label class="slide"><span>${n}</span><input type="range" data-aslide="${k}" min="${ANGLES.LIMITS[k][0]*100}" max="${ANGLES.LIMITS[k][1]*100}" step="5" value="${Math.round(a[k]*100)}"><output>${times(a[k])}</output></label>`).join('')}</div></div></div>`;
  }
  let shown_=null;
  function useAngle(id,c){
    const A=ANGLES.LIST[id];if(!A)return;
    change(()=>{if(A.shot){c.cam='action';c.shot=ACTIONCAM.clean({...ACTIONCAM.START,...A.shot});}else c.angle=ANGLES.tidy({id,side:c.angle?.side});delete c.shake;c.look=[0,0];});
    say(A.shot?`${A.name}: ${A.about} Pick Angle library again to come back.`:`${A.name}: ${A.about}`);
  }
  function wireAngle(c){
    if(!$('aSide')||c.cam!=='angle')return;let was=null, last=0;
    $('aSide').onchange=e=>change(()=>{c.angle.side=e.target.value;});
    root.querySelectorAll('[data-aslide]').forEach(x=>{const set=()=>{c.angle[x.dataset.aslide]=x.value/100;x.nextElementSibling.textContent=times(x.value/100);cut=!playing;refresh();};
      x.oninput=()=>{was??=JSON.stringify(edit);const now=performance.now();if(now-last>90){last=now;set();}};
      x.onchange=()=>{const old=was;was=null;set();if(old&&old!==JSON.stringify(edit)){did(old);take.edit=edit;store();$('stUndo').disabled=false;}};});
  }
  // The pictures on the angles you are looking at, taken at your best trick of that kind. Only once you open them: each is a whole picture of the game.
  function snapAngles(){
    const id=take.id, best=l=>l.reduce((a,b)=>!a||b.land-b.off>a.land-a.off?b:a,null), k=best(tricks.filter(t=>!!t.rail===(pack==='rail')))||best(tricks), src=k?k.best:take.length/2;
    for(const [n,A] of ANGLES.of(pack)){const key='a-'+n;if(faces[key]||asked.has(id+key))continue;asked.add(id+key);
      facing.push(()=>{if(take?.id!==id){asked.delete(id+key);return;}const url=still({src,look:[0,0],size:0,film:{grade:'natural',soft:false},...(A.shot?{cam:'action',shot:ACTIONCAM.clean({...ACTIONCAM.START,...A.shot})}:{cam:'angle',angle:ANGLES.tidy({id:n})})},192,128).toDataURL('image/jpeg',.75);faces[key]=url;root.querySelectorAll(`[data-pic="${key}"]`).forEach(b=>{b.style.backgroundImage=`url(${url})`;});});}
    develop();
  }
  const asked=new Set();
  // A phone in your hand, on any run: which one, which way round, and in which hand.
  function phoneTools(c){
    const s=c.cell, M=CELL.MODELS[s.model], menu=(id,name,opts,on)=>`<label>${name}<select id="${id}">${opts.map(([v,n])=>`<option value="${v}" ${String(v)===String(on)?'selected':''}>${n}</option>`).join('')}</select></label>`;
    return `<div class="phoneCam">${menu('cModel','Phone',Object.entries(CELL.MODELS).map(([k,m])=>[k,m.short]),s.model)}${menu('cShot','Shot',[['selfie','Selfie'],['pov','POV']],s.shot)}${menu('cHand','Hand',[[1,'Left'],[-1,'Right']],s.hand)}${M.ultra?menu('cLens','Lens',[[0,'Normal'],[1,'Wide']],+s.ultra):''}</div>`;
  }
  /* ---------- the 360 tools ----------
     The dial is you from above. The blue wedge is what is in the picture and the dot is the camera on its pole: turn it to turn the view. */
  let page='aim', sliding=null;
  const SLIDES={yaw:['Rotation','°',1],pitch:['Tilt','°',1],fov:['Field of view','°',1],len:['Pole',' cm',100],bend:['Lens distortion','%',1],roll:['Roll','°',1]};
  const shows=(k,v)=>Math.round(v*SLIDES[k][2])+SLIDES[k][1];
  const slide=(k,v)=>{const [a,b]=SELFIE.LIMITS[k];return `<label class="slide"><span>${SLIDES[k][0]}</span><input type="range" data-slide="${k}" min="${a}" max="${b}" step="${k==='len'?.05:1}" value="${v}" aria-label="${SLIDES[k][0]}"><output>${shows(k,v)}</output></label>`;};
  const tick_=(k,n,on)=>`<label class="tick"><input type="checkbox" data-tick="${k}" ${on?'checked':''}>${n}</label>`;
  function selfieTools(c){
    if(c.cam!=='self'||!c.self)return `<section data-tab="selfie"><h3>360° selfie</h3><div class="stChips"><button data-use="1">Use the 360° camera on this clip</button></div></section>`;
    const s=c.self, v=SELFIE.at(s,here().src);
    return `<section data-tab="selfie" data-page="${page}"><h3>360° selfie</h3>
      <div class="stChips pages" role="group" aria-label="360 tools">${[['aim','Aim'],['lens','Lens'],['views','Views'],['moves','Moves'],['look','Camera']].map(([k,n])=>`<button data-page360="${k}" aria-pressed="${k===page}">${n}</button>`).join('')}</div>
      <div class="of aim"><svg id="stDial" viewBox="-60 -60 120 120" role="img" aria-label="You from above, and where the camera looks"></svg><div class="slides">${slide('yaw',v.yaw)}${slide('pitch',v.pitch)}<div class="ticks">${tick_('track','Follow me',s.track)}${tick_('horizon','Level horizon',s.horizon)}</div></div></div>
      <div class="of lens slides">${slide('fov',v.fov)}${slide('len',v.len)}${slide('bend',v.bend)}</div>
      <div class="of views">${pick('Preset',Object.entries(SELFIE.PRESETS).map(([k,p])=>[k,p.name]),'','View')}<div class="stChips"><button data-auto="1">Auto reframe</button><p>Keys set for you, around your tricks.</p></div></div>
      <div class="of moves"><div class="stChips" data-keep="keys"><button data-key="prev" aria-label="Previous key">◂</button><button data-key="add" id="stKey">◆ Add key</button><button data-key="next" aria-label="Next key">▸</button><span id="stKeys"></span></div>
        ${pick('Ease',Object.entries(SELFIE.EASES),s.ease,'Between keys')}</div>
      
      <div class="of look">${pick('Profile',Object.entries(SELFIE.PROFILES).map(([k,p])=>[k,p.name.replace(' style','')]),s.cam,'Camera')}<div class="slides">${slide('roll',v.roll)}<div class="ticks">${tick_('steady','Stabilization',s.steady)}</div></div></div></section>`;
  }
  function dials(){
    const a=here(), c=edit?.clips[a.i];if(c?.cam!=='self'||!c.self)return;const v=SELFIE.at(c.self,a.src), n=c.self.keys.length;
    root.querySelectorAll('[data-slide]').forEach(x=>{if(x!==sliding)x.value=v[x.dataset.slide];x.nextElementSibling.textContent=shows(x.dataset.slide,v[x.dataset.slide]);});
    const at=$('stDial');if(at){
      // The pole is where your hand really has it at this moment, with the way you face at the top.
      const p=W().stats(), way=p.board?(p.goofy?-1:1):0, L=p.poleX||0, F=p.poleZ??1, x=way?F*way:-L, y=-(way?L*way:F), d=Math.hypot(x,y)||1, r=20+24*Math.sqrt(v.len/3), cx=x/d*r, cy=y/d*r;
      const to=(c.self.track?Math.atan2(-cy,-cx):p.yaw-p.turn-Math.PI/2)+v.yaw*Math.PI/180, half=Math.min(170,v.fov/2)*Math.PI/180, reach=40, e=b=>`${(cx+Math.cos(b)*reach).toFixed(1)} ${(cy+Math.sin(b)*reach).toFixed(1)}`;
      const you=p.board?'<rect x="-3.5" y="-17" width="7" height="34" rx="3.5"/>':'<rect x="-7" y="-17" width="4" height="34" rx="2"/><rect x="3" y="-17" width="4" height="34" rx="2"/>';
      at.innerHTML=`<circle r="58" class="ring"/><text y="-47">FRONT</text><text y="54">REAR</text><path class="see" d="M${cx.toFixed(1)} ${cy.toFixed(1)}L${e(to-half)}A${reach} ${reach} 0 ${half>Math.PI/2?1:0} 1 ${e(to+half)}Z"/><g class="you">${you}<ellipse rx="9" ry="6" ${p.board?'transform="rotate(90)"':''}/><circle r="4.5"/></g><path class="rod" d="M0 0L${cx.toFixed(1)} ${cy.toFixed(1)}"/><circle class="cam" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="5"/>`;
      at.dataset.x=cx;at.dataset.y=cy;
    }
    const i=SELFIE.on(c.self,a.src), b=$('stKey');if(b){const on=n>1&&i>=0;b.textContent=on?'◇ Remove key':'◆ Add key';b.dataset.key=on?'drop':'add';$('stKeys').textContent=n>1?(on?`Key ${i+1} of ${n}`:`${n} keys`):'Move to a moment and add a key';}
  }
  // One slide or one turn of the dial is one step to undo.
  function wire360(){
    let was=null;
    const begin=()=>{was??=JSON.stringify(edit);}, end=()=>{if(was!==null&&was!==JSON.stringify(edit)){did(was);take.edit=edit;store();$('stUndo').disabled=false;line.draw();}was=null;};
    const put=o=>{const a=here();SELFIE.put(edit.clips[a.i].self,a.src,o);cut=!playing;refresh();dials();};
    root.querySelectorAll('[data-slide]').forEach(x=>{x.oninput=()=>{sliding=x;begin();put({[x.dataset.slide]:+x.value});};x.onchange=()=>{sliding=null;end();};});
    root.querySelectorAll('[data-tick]').forEach(x=>{x.onchange=()=>change(()=>{edit.clips[here().i].self[x.dataset.tick]=x.checked;});});
    const at=$('stDial');if(at){
      const turn=e=>{const b=at.getBoundingClientRect(), k=120/b.width, x=(e.clientX-b.left)*k-60-at.dataset.x, y=(e.clientY-b.top)*k-60-at.dataset.y;return Math.atan2(y,x)*180/Math.PI;};let from=0;
      at.onpointerdown=e=>{at.setPointerCapture(e.pointerId);begin();from=turn(e);};
      at.onpointermove=e=>{if(!at.hasPointerCapture(e.pointerId))return;const now=turn(e), a=here(), v=SELFIE.at(edit.clips[a.i].self,a.src);put({yaw:SELFIE.turn(v.yaw+SELFIE.turn(now-from))});from=now;};
      at.onpointerup=at.onpointercancel=end;
    }
    dials();
  }
  // The keys of 360 clips and of the filmer, as diamonds on the timeline.
  function keys(){
    let at=0;const out=[];
    for(const c of edit.clips){const ks=c.cam==='self'?c.self.keys.length>1?c.self.keys:[]:c.cam==='follow'?c.filmer?.keys||[]:[];for(const k of ks)if(k.t>=c.from-.001&&k.t<=c.to+.001)out.push({at:at+EDIT.time(c,k.t)});at+=EDIT.span(c);}
    return out;
  }
  /* ---------- your filmer ----------
     Who holds the camera, how they take each jump, and where they ride. The map is seen from above with your way down pointing up. */
  let role='who';
  const FSLIDES={dist:['Distance',' m',1],high:['Height',' m',1],size:['Zoom','',1]}, fshow=(k,v)=>k==='size'?v<-.33?'Wide':v>.33?'Close':'Medium':v.toFixed(1)+' m';
  const inClip=c=>tricks.filter(k=>k.off>=c.from-.3&&k.off<c.to);
  const nearest=c=>{const s=here().src;return inClip(c).reduce((a,k)=>!a||Math.abs(k.best-s)<Math.abs(a.best-s)?k:a,null);};
  const doing=(c,k)=>W().filming(c.filmer,k.off)?.tricks.find(x=>Math.abs(x.off-k.off)<.02);
  function filmerTools(c){
    const f=c.filmer, k=nearest(c), now=k&&doing(c,k), opts=(o,on)=>Object.entries(o).map(([v,n])=>`<option value="${v}" ${v===on?'selected':''}>${n.name||n}</option>`).join('');
    return `<div class="filmer" data-role="${role}"><div class="stChips pages" role="group" aria-label="Filmer tools">${[['who','Who films'],['jumps','Jumps'],['moves','Moves']].map(([v,n])=>`<button data-role-to="${v}" aria-pressed="${v===role}">${n}</button>`).join('')}</div>
      <div class="of who"><div class="stChips" data-keep="who">${Object.entries(FILMER.WHO).map(([v,w])=>`<button data-who="${v}" aria-pressed="${v===f.who}">${w.name}</button>`).join('')}</div><p class="hint">${FILMER.WHO[f.who].about}</p>
        <div class="pair"><label>Films you from<select id="fSide">${opts(FILMER.SIDES,f.side)}</select></label><label>Camera<select id="fGear"><option value="auto">Their own</option>${opts(FILMER.GEAR,f.gear)}</select></label></div></div>
      <div class="of jumps">${k?`<div class="stChips"><select id="fTrick" aria-label="Which trick">${inClip(c).map(x=>`<option value="${x.off}" ${x===k?'selected':''}>${app.esc(x.name)} · ${clock(x.off)}</option>`).join('')}</select></div>
        <div class="stChips" data-keep="routes">${Object.entries(FILMER.ROUTES).map(([v,n])=>`<button data-route="${v}" aria-pressed="${v===FILMER.route(f,k.off)}">${n}</button>`).join('')}</div><p class="hint">${app.esc(now?.why||'')}</p>`:'<p class="hint">No jumps or rails in this clip.</p>'}</div>
      <div class="of moves"><svg id="fMap" viewBox="-60 -60 120 120" role="img" aria-label="You and your filmer from above. Drag the camera to move them"></svg><div class="slides"><div class="stChips"><button data-fkey="prev" aria-label="Previous spot">◂</button><button data-fkey="add" id="fKey">◆ Add spot</button><button data-fkey="next" aria-label="Next spot">▸</button><button data-fkey="stand" id="fStand" aria-pressed="false">Stand still</button></div>
        ${Object.keys(FSLIDES).map(p=>{const [a,b]=p==='dist'?[1.8,20]:FILMER.LIMITS[p];return `<label class="slide"><span>${FSLIDES[p][0]}</span><input type="range" data-fslide="${p}" min="${a}" max="${b}" step=".05" aria-label="${FSLIDES[p][0]}"><output></output></label>`;}).join('')}</div></div></div>`;
  }
  const ride=t=>{const a=here(), p=W().filming(edit.clips[a.i].filmer,a.src)?.path;return p?.length?p[Math.max(0,Math.min(p.length-1,Math.round((t-p[0].t)*10)))]:null;};
  // Turned so the way you travel points up. `back` goes from the map to the world.
  function above(src){const me=ride(src), a=ride(src-.3), b=ride(src+.3);if(!me)return null;let fx=b.me[0]-a.me[0], fz=b.me[1]-a.me[1];const n=Math.hypot(fx,fz);if(n<.05){fx=0;fz=1;}else{fx/=n;fz/=n;}
    const far=Math.hypot(me.them[0]-me.me[0],me.them[1]-me.me[1]), z=44/Math.max(7,Math.min(26,far*1.25));
    return {me,z,to:([x,y])=>{const dx=x-me.me[0], dy=y-me.me[1];return [(-dx*fz+dy*fx)*z,-(dx*fx+dy*fz)*z];},back:(x,y)=>{const r=x/z, u=-y/z;return [me.me[0]-r*fz+u*fx,me.me[1]+r*fx+u*fz];}};}
  let mapped=null, wantMap=0;
  function drawMap(){
    const at=$('fMap'), a=here(), c=edit.clips[a.i];if(!at||role!=='moves'||c.cam!=='follow'||!at.getClientRects().length)return;
    const m=mapped?.held?mapped:above(a.src);if(!m)return;if(!mapped?.held)mapped=m;const spot=mapped.spot||m.to(m.me.them), dots=k=>{let d='', pen='M';for(let q=a.src-3;q<=a.src+3;q+=.1){const p=ride(q);if(!p)continue;if(p.cut&&k==='them')pen='M';const [x,y]=m.to(p[k]);d+=pen+x.toFixed(1)+' '+y.toFixed(1);pen='L';}return d;};
    const see=Math.atan2(-spot[1],-spot[0]), p=b=>`${(spot[0]+Math.cos(b)*30).toFixed(1)} ${(spot[1]+Math.sin(b)*30).toFixed(1)}`;
    const map=`<path class="mine" d="${dots('me')}"/><path class="theirs" d="${dots('them')}"/><path class="see" d="M${spot[0].toFixed(1)} ${spot[1].toFixed(1)}L${p(see-.4)}L${p(see+.4)}Z"/><g class="you"><path d="M0 -8L5.500 6L0 3L-5.500 6Z"/></g><circle class="cam" cx="${spot[0].toFixed(1)}" cy="${spot[1].toFixed(1)}" r="7"/>`;
    if(at.dataset.map!==map){at.dataset.map=map;at.innerHTML=map;}
    const f=c.filmer, on=FILMER.on(f,a.src), v=on>=0?f.keys[on]:W().filming(f,a.src).at(a.src);
    root.querySelectorAll('[data-fslide]').forEach(x=>{const k=x.dataset.fslide;if(x!==sliding)x.value=v[k];x.nextElementSibling.textContent=fshow(k,v[k]);});
    const b=$('fKey');b.textContent=on>=0?'◇ Remove spot':'◆ Add spot';b.dataset.fkey=on>=0?'drop':'add';$('fStand').disabled=on<0;$('fStand').setAttribute('aria-pressed',on>=0&&!!f.keys[on].stand);
  }
  function wireFilmer(c){
    mapped=null;if(!$('fSide')||c.cam!=='follow')return;const f=c.filmer;let was=null, last=0;
    const begin=()=>{was??=JSON.stringify(edit);}, put=(o,sure)=>{const now=performance.now();if(!sure&&now-last<180)return;last=now;const {src}=here();FILMER.put(f,src,o,W().filming(f,src)?.at(src));cut=!playing;refresh();drawMap();},
      end=()=>{if(was!==null&&was!==JSON.stringify(edit)){did(was);take.edit=edit;store();was=null;parts();}was=null;};
    $('fSide').onchange=e=>change(()=>{f.side=e.target.value;});$('fGear').onchange=e=>change(()=>{f.gear=e.target.value;});
    if($('fTrick'))$('fTrick').onchange=e=>{const k=tricks.find(x=>String(x.off)===e.target.value), at=k&&EDIT.when(edit,Math.max(c.from,k.off));if(at!=null){stop();go(at+.001);options();}};
    root.querySelectorAll('[data-fslide]').forEach(x=>{const k=x.dataset.fslide;x.oninput=()=>{stop();sliding=x;begin();x.nextElementSibling.textContent=fshow(k,+x.value);put({[k]:+x.value});};x.onchange=()=>{put({[k]:+x.value},true);sliding=null;end();};});
    const at=$('fMap');let there=null;
    const drag_=(e,sure)=>{const b=at.getBoundingClientRect(), k=120/b.width;there=[Math.max(-56,Math.min(56,(e.clientX-b.left)*k-60)),Math.max(-56,Math.min(56,(e.clientY-b.top)*k-60))];mapped.spot=there;const {src}=here(), go_=W().filming(f,src)?.from(src,...mapped.back(...there));if(go_)put({ang:go_.ang,dist:go_.dist},sure);drawMap();};
    at.onpointerdown=e=>{stop();mapped=above(here().src);if(!mapped)return;mapped.held=true;at.setPointerCapture(e.pointerId);begin();drag_(e,true);};
    at.onpointermove=e=>{if(at.hasPointerCapture(e.pointerId))drag_(e);};
    at.onpointerup=at.onpointercancel=e=>{if(!mapped?.held)return;drag_(e,true);mapped=null;end();};
    drawMap();
  }
  function directing(b,c){
    const d=b.dataset, a=here(), f=c.filmer;
    if(d.roleTo){role=d.roleTo;options();return;}
    if(d.who)return change(()=>{f.who=d.who;f.gear='auto';});
    if(d.route){const k=nearest(c);change(()=>FILMER.setRoute(f,k.off,d.route));const at=EDIT.when(edit,Math.max(c.from,k.off-1.2));if(at!=null)taste(at,k.land-k.off+2.4);return;}
    const key=d.fkey;if(!key)return;
    if(key==='add')return change(()=>FILMER.add(f,a.src,W().filming(f,a.src)?.at(a.src)),'There is a spot here already.');
    if(key==='drop')return change(()=>FILMER.drop(f,a.src));
    if(key==='stand')return change(()=>{const i=FILMER.on(f,a.src);if(i<0)return false;if(f.keys[i].stand)delete f.keys[i].stand;else f.keys[i].stand=true;},'Add a spot first.');
    const k=FILMER.next(f,a.src,key==='next'?1:-1);if(k&&k.t>=c.from&&k.t<=c.to){stop();go(a.start+EDIT.time(c,k.t));}
  }
  function reframing(b,c){
    const d=b.dataset, a=here();
    if(d.page360){page=d.page360;options();return;}
    if(d.use)return change(()=>{c.cam='self';c.look=[0,0];EDIT.dress(edit,app.shot(),dressing(take));});
    if(d.auto)return change(()=>{SELFIE.reframe(c.self,tricks,c.from,c.to);say(c.self.keys.length>1?'Reframed around your tricks. Change any key with the tools below.':'No tricks in this clip, so the view stays on you.');});
    if(d.preset)return change(()=>{const {name,...p}=SELFIE.PRESETS[d.preset], look=SELFIE.PROFILES[c.self.cam];SELFIE.put(c.self,a.src,{fov:look.fov,bend:look.bend,len:worn().len,...p});});
    if(d.profile)return change(()=>{const was=SELFIE.PROFILES[c.self.cam], now=SELFIE.PROFILES[d.profile];c.self.cam=d.profile;for(const k of c.self.keys){if(k.fov===was.fov)k.fov=now.fov;if(k.bend===was.bend)k.bend=now.bend;}});
    if(d.ease)return change(()=>{c.self.ease=d.ease;});
    if(d.key==='add')return change(()=>SELFIE.add(c.self,a.src),'There is a key here already.');
    if(d.key==='drop')return change(()=>SELFIE.drop(c.self,a.src),'Move to a key first.');
    if(d.key){const k=SELFIE.next(c.self,a.src,d.key==='next'?1:-1);if(k&&k.t>=c.from&&k.t<=c.to){stop();go(a.start+EDIT.time(c,k.t));}}
  }
  function buttons(){const b=$('stPlay');if(b){b.innerHTML=playing?ICON.pause:ICON.play;b.setAttribute('aria-label',playing?'Pause':'Play');}}
  function tick(){
    if(!line||!$('stLine'))return;
    if(tab==='study'||$('studyRun').offsetParent){
      const p=W().stats(),g=W().comparison();
      const lines=[SPEED.text(p.v)+' · '+(p.surface==='air'?p.airTime.toFixed(2)+' s in air':p.surface)];
      if(p.reviewTime>0&&p.review&&p.surface==='snow'){
        const r=p.review;
        lines.push((r.miss?'Miss · ':'')+Math.round(r.error)+'° off · '+r.hit.toFixed(1)+' m/s impact');
        if(r.center!=null)lines.push(Math.round(r.center)+'% of slide centered');
      }
      if(g){
        const diff=SPEED.of(p.v-g.v);
        lines.push('You vs ghost · '+(diff>=0?'+':'')+diff.toFixed(1)+' '+SPEED.name+' · '+Math.abs(p.x-g.x).toFixed(1)+' m apart sideways');
      }else if($('stGhost').value)lines.push('Outside the shared section');
      const value=lines.join('\n');
      if($('stNumbers').textContent!==value)$('stNumbers').textContent=value;
    }
    const sum=total(), text=clock(t)+' / '+clock(sum);
    line.tick();if($('stTime').textContent!==text)$('stTime').textContent=text;
    const bar=$('stLine');bar.setAttribute('aria-valuemax',sum.toFixed(1));bar.setAttribute('aria-valuenow',t.toFixed(1));bar.setAttribute('aria-valuetext',text);
    const h=under(), un=$('stUnhit'), word=h?'Remove '+LOOKS.HITS[h.kind].name.toLowerCase():'';if(un&&un.textContent!==word){un.textContent=word;un.hidden=!h;}
    if(!pressing&&!line.busy&&(here().i!==shown||wording()?.ref!==worded)&&!typing())options();
    dials();if(role==='moves'&&!wantMap)wantMap=setTimeout(()=>{wantMap=0;if(take)drawMap();},playing?120:0);
  }
  function fit(){if(coach){const s=$('stage');s.style.setProperty('--ar',s.clientWidth/Math.max(1,s.clientHeight));return;}const [,w,h]=EDIT.SHAPES[edit.shape];$('stage').style.setProperty('--ar',w/h);line?.films();}

  let wanted=null;
  // The mountain a run was filmed on may still have to be fetched.
  async function load(x){
    if(!x)return;wanted=x;
    try{for(const run of new Set((x.parts||[x]).map(p=>p.run)))await W().fetchRun(run);}catch(e){console.warn(e);if(wanted!==x)return;if(root.firstChild)say('That mountain needs signal the first time. Try again in a moment.');else app.leave();return;}
    if(wanted!==x||document.body.dataset.view!=='replay')return;
    coach=null;panel?.hide();stop();take=x;undo=[];redo=[];wantedPics.clear();facing=[];t=0;cut=true;
    edit=x.edit?EDIT.dress(x.edit,app.shot(),dressing(x)):EDIT.start(x,x.rider?.selfie?.on?'self':app.camera(),innerWidth<innerHeight?'tall':'wide',app.shot());
    if(!root.firstChild)build();
    events=EDIT.landings(x);
    const peers=x.parts?[]:takes.filter(y=>!y.parts&&y.id!==x.id&&y.run===x.run);
    $('stGhost').innerHTML='<option value="">Off</option>'+peers.map(y=>`<option value="${app.esc(y.id)}">${new Date(y.at).toLocaleString()} · ${clock(y.length)}</option>`).join('');
    $('stGhost').disabled=!peers.length;
    $('ghostHelp').textContent=peers.length?'Cyan rider at the same downhill distance. Preview only.':'Record another run on this mountain to compare.';
    const pole=(x.parts||[x]).some(p=>p.rider?.selfie?.on);root.classList.toggle('has360',pole);if(!pole&&tab==='selfie')tab='';
    fit();tricks=W().film(x,{step,drawn,fps:()=>playing&&!busy&&!loop?EDIT.shutter(edit).fps:0})||[];
    // A film has the runs of its cards one after the other, each with its own rider.
    calls=(x.parts?x.parts.flatMap(p=>CALLOUTS.read(p,p.tricks,app.grab).map(c=>({...c,off:c.off+p.base,land:c.land+p.base}))):CALLOUTS.read(x,tricks,app.grab));
    app.phones?.()?.edit?.({state:tellPhone,command:phoned});
    say('');parts();show(tab&&tab!=='study'&&tab!=='coach'?tab:x.rider?.selfie?.on?'selfie':'tricks');refresh();portraits();
  }
  async function open(id){
    await ready;if(document.body.dataset.view!=='replay'||!W())return;
    const ready_=takes.filter(x=>!x.parts||x.parts.length);if(!ready_.length){app.leave();return;}
    if(!take)await load(ready_.find(x=>x.id===id)||ready_[0]);
  }
  function close(){wanted=null;callNo++;if(!take)return;coach=null;panel.hide();busy?.stop();stop();clearInterval(padTimer);app.phones?.()?.edit?.(null);clearTimeout(developing);wantedPics.clear();facing=[];take=edit=null;line=null;finish.canvas.hidden=true;enlarge(false);document.body.classList.remove('stTv');clearTimeout(noteAt);W()?.film(null);root.innerHTML='';over.width=0;}

  /* ---------- the coach ----------
     Your own ride, slowed down and stopped at each moment that counts (coachview.js). It has a clock and a camera of its own, so the edit stays as it was. */
  const COACHED=[['side','Beside you'],['mid','Behind'],['eye','Your eyes']];
  async function teach(){
    stop();endLoop();const x=take, k=chosen();
    try{COACH||=await import('./coachview.js');}catch(e){console.warn(e);say('The coach needs signal the first time. Try again in a moment.');return;}
    if(take!==x||busy)return;
    const list=COACH.lessons(take,tricks);if(!list.length){say('Hit a jump, a rail or a hard turn first. Then the coach has something to show you.');return;}
    panel.hide();enlarge(false);finish.canvas.hidden=true;say('');
    coach={list,back:tab,cam:'',look:[0,0],src:0,playing:false,cut:true};show('coach');W().compare?.(null);if($('stGhost'))$('stGhost').value='';
    lesson(Math.max(0,list.findIndex(l=>k&&l.steps.some(s=>s.t>=k.off&&s.t<=k.land)&&l.name===k.name)));fit();refresh();
  }
  function dismiss(){if(!coach)return;const {back}=coach;if(coach.playing)W().run(false);coach=null;$('coachRun').innerHTML='';cut=true;show(back&&back!=='coach'?back:'tricks');fit();buttons();refresh();develop();}
  function lesson(n){coach.n=n;coach.now=coach.list[n];moment(0);}
  function halt(){if(coach?.playing){coach.playing=false;W().run(false);}}
  function moment(i){if(!coach||i<0||i>=coach.now.steps.length)return;halt();coach.i=i;coach.src=coach.now.steps[i].t;coach.part=coach.now.steps[i].first;coach.look=[0,0];coach.cut=true;speak();refresh();}
  // A quarter of the speed, up to the next moment. From the last one it starts over.
  function slowly(){
    if(!coach)return;if(coach.playing){halt();speak();refresh();return;}
    if(coach.i>=coach.now.steps.length-1)moment(0);
    coach.playing=true;speak();W().run(true);
  }
  function coached(real){
    const c=coach, jumped=c.cut, was=c.src;c.cut=false;
    if(c.playing&&!jumped){const next=c.now.steps[c.i+1];c.src+=real*.25;if(c.src>=next.t){c.src=next.t;c.i++;c.part=next.first;halt();speak();}}
    return {open:0,src:c.src,dt:jumped?0:c.src-was,cut:jumped,cam:c.cam||c.now.cam,look:c.look,size:1,tight:.5,shake:0,film:{grade:'natural',soft:false}};
  }
  function speak(){
    const el=$('coachRun'), {now,i,part,playing}=coach, s=now.steps[i], tip=s.tips[part], from=COACH.from(tip,s.weight.board), cam=coach.cam||now.cam, esc=app.esc, had=el.contains(document.activeElement)&&document.activeElement.dataset.k;
    const chip=(k,v,name,on,more='')=>`<button data-${k}="${v}" data-k="${k+v}" aria-pressed="${on}">${name}${more}</button>`;
    el.innerHTML=`<div class="head"><select id="coTrick" aria-label="Trick or turn">${coach.list.map((l,n)=>`<option value="${n}" ${n===coach.n?'selected':''}>${esc(l.name)} · ${clock(l.at)}</option>`).join('')}</select><button data-co="done" data-k="done">Done</button></div>
      <div class="stChips coSteps" role="group" aria-label="Moments">${now.steps.map((x,n)=>chip('moment',n,x.name,n===i,x.find&&!x.find.good?'<i title="Something to fix here"></i>':'')).join('')}</div>
      <div class="coParts" role="group" aria-label="Part of your body">${COACH.PARTS.map(([k,n])=>chip('limb',k,n,k===part)).join('')}</div>
      <div class="coTip" aria-live="polite"><div><p class="cue">${esc(tip[0])}</p><button class="coWhy" data-co="why" data-k="why" aria-label="Where these tips come from">${from.length?`From ${esc(from[0][0])}`:'Our own advice'}</button></div>
        <figure>${COACH.dial(s.weight)}</figure></div>
      <p class="coHands"><b>Your hands</b> <span></span> <span></span></p>
      <p class="coFeel"><b>${s.weight.air?'':'Weight, estimated: '}</b>${esc(COACH.weightWords(s.weight))}</p>
      ${s.find?`<p class="coFind ${s.find.good?'good':'fix'}"><b>${s.find.good?'Good':s.find.main?'Work on this first':'Fix this'}</b> ${esc(s.find.text)}</p>`:''}
      ${now.note?`<p class="coFind">${esc(now.note)}</p>`:''}
      <div class="coGo"><button data-co="prev" data-k="prev" aria-label="Moment before" ${i?'':'disabled'}>${ICON.back}</button><button class="main" data-co="play" data-k="play">${playing?'Pause':i<now.steps.length-1?'Play slowly':'Start over'}</button><button data-co="next" data-k="next" aria-label="Next moment" ${i<now.steps.length-1?'':'disabled'}>${ICON.on}</button></div>
      <div class="stChips coCams" role="group" aria-label="Where you watch from">${COACHED.map(([k,n])=>chip('watch',k,n,k===cam)).join('')}</div>`;
    handled();
    $('coTrick').onchange=e=>{coach.look=[0,0];lesson(+e.target.value);};
    el.onclick=e=>{const b=e.target.closest('button');if(!b||!coach)return;const d=b.dataset;
      if(d.moment)moment(+d.moment);else if(d.limb){coach.part=d.limb;speak();refresh();}
      else if(d.watch){coach.cam=d.watch;coach.look=[0,0];coach.cut=true;speak();refresh();}
      else if(d.co)({done:dismiss,prev:()=>moment(coach.i-1),next:()=>moment(coach.i+1),play:slowly,why:sources})[d.co]();};
    if(had)(el.querySelector(`[data-k="${had}"]:not(:disabled)`)||el.querySelector('[data-k=play]')).focus({preventScroll:true});
    const row=el.querySelector('.coSteps'), on=row.querySelector('[aria-pressed=true]');if(row.scrollWidth>row.clientWidth)row.scrollLeft=on.offsetLeft-row.offsetLeft-(row.clientWidth-on.offsetWidth)/2;
  }
  // What both your thumbs do, in time with the slow picture. The words only change when what they say does.
  function handled(){
    const el=$('coachRun').querySelector('.coHands');if(!el||!coach)return;const h=coach.now.hands(coach.src);
    COACH.handWords(h).forEach((t,n)=>{const s=el.querySelectorAll('span')[n];if(s.dataset.t!==t)s.textContent=s.dataset.t=t;});return h;
  }
  const sources=()=>{halt();speak();app.sheet(`<h2>Where these tips come from</h2><p>Each tip is our short version of what these coaches and guides teach. Where it says “our own advice”, we found no guide to back it.</p><p>The weight on your feet is worked out from your ride in the game. Nothing measured it.</p><ul class="coSources">${Object.values(COACH.SOURCES).map(([n,u])=>`<li><a href="${u}" target="_blank" rel="noopener">${app.esc(n)}</a></li>`).join('')}</ul><p><b>On real snow:</b> start small, wear a helmet, and learn new tricks with a coach.</p><div class="row"><button data-shut class="main">Close</button></div>`);};
  // One thing at a time on the picture: the line of sight, your shoulders over your hips, your legs, or the weight on your feet.
  function marked(){
    const k=Math.min(2,devicePixelRatio||1), w=Math.round(over.clientWidth*k), h=Math.round(over.clientHeight*k);if(over.width!==w||over.height!==h){over.width=w;over.height=h;}
    const thumbs=handled(), g=over.getContext('2d');g.clearRect(0,0,w,h);finish.canvas.hidden=true;if(!w||!h||!coach)return;
    const s=coach.now.steps[coach.i], j=W().joints(s.look), chest=$('coachRun').querySelector('.turn'), b=W().body?.();if(!j)return;
    if(chest&&Number.isFinite(b?.shoulders))chest.setAttribute('transform',`rotate(${(chest.dataset.body-b.shoulders).toFixed(1)})`); // the turn of the shoulders as drawn, wind-up included
    const u=Math.min(w,h)/100, key='#ceff29', cool='#7fd4ff', at=p=>[p.x*w,p.y*h];g.lineCap=g.lineJoin='round';
    const line=(ps,color,wide=.9,dash=[])=>{if(ps.some(p=>!p.ahead))return;for(const [c,x] of [['#0b0e0fb0',wide+.7],[color,wide]]){g.beginPath();ps.forEach((p,n)=>g[n?'lineTo':'moveTo'](...at(p)));g.setLineDash(dash.map(d=>d*u));g.strokeStyle=c;g.lineWidth=x*u;g.stroke();}g.setLineDash([]);};
    const dot=(p,r,fill)=>{if(!p.ahead)return;g.beginPath();g.arc(...at(p),r*u,0,7);g.fillStyle=fill;g.fill();g.lineWidth=.5*u;g.strokeStyle='#0b0e0f';g.stroke();};
    const part=coach.part;
    if(thumbs)COACH.drawHands(g,w,h,u,thumbs,app.mirror?.());
    if(part==='eyes'){
      const p=j.at;
      if(!p)line([j.eyes,j.sight],key);
      else if(p.ahead){
        const q={ahead:true,x:Math.max(.08,Math.min(.92,p.x)),y:Math.max(.1,Math.min(.9,p.y))}, [x,y]=at(q);if(!j.inside)line([j.eyes,q],key,.5,[1.4,2.2]);
        for(const [c,wide] of [['#0b0e0fb0',1.6],[key,.9]]){g.beginPath();g.arc(x,y,3.4*u,0,7);g.strokeStyle=c;g.lineWidth=wide*u;g.stroke();}
        g.font=`700 ${Math.max(12*k,3.4*u)}px Archivo, system-ui, sans-serif`;const text='Look here', tw=g.measureText(text).width, tx=Math.max(tw/2+2*u,Math.min(w-tw/2-2*u,x)), ty=y+(y>h*.75?-6.4*u:8.600*u);
        g.textAlign='center';g.textBaseline='alphabetic';g.lineWidth=.9*u;g.strokeStyle='#0b0e0fcc';g.strokeText(text,tx,ty);g.fillStyle='#fff';g.fillText(text,tx,ty);
      }
    }else if(!j.inside){
      if(part==='shoulders'){line(j.hips,cool,1.1);line(j.shoulders,key,1.3);}
      else if(part==='legs')for(const n of [0,1])line([j.hips[n],j.knees[n],j.feet[n]],key,1);
      else{const b=coach.now.steps[coach.i].weight;const tall=Math.hypot((j.eyes.x-j.feet[0].x)*w,(j.eyes.y-j.feet[0].y)*h)/u;[b.left,b.right].forEach((v,n)=>dot(j.feet[n],tall*(b.air?.02:.02+v*.055),b.air?cool:key));}
    }
  }

  /* ---------- photos ---------- */
  /* Takes one picture. The half second before it is played first, so the snow in the air and the swing of the clothes are right.
     The last frame has no time in it, so nothing is smeared. */
  function expose(p,w,h,fine=false,raw=false){
    const world=W(), lead=Math.min(.5,p.src);pose={...p,t:p.src-lead};
    try{
      world.size(Math.round(w/4),Math.round(h/4));pose.on=false;pose.t=p.src-lead;
      for(let i=0;i<=15;i++)world.shoot(i?lead/15:0);
      pose.t=p.src;world.size(w,h);world.shoot(0);if(fine){const {photo,scene}=world.expose(undefined,true);if(raw)return {photo,scene};const g=photo.getContext('2d'), done=finished(photo,null,w,h,true);if(done)g.drawImage(done,0,0,w,h);return photo;}
      const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{alpha:false});g.drawImage($('canvas'),0,0,w,h);const done=finished(c,null,w,h,true);if(done)g.drawImage(done,0,0,w,h);return c;
    }finally{pose=null;}
  }
  const after=()=>{busy=null;cut=true;W()?.size(0,0);refresh();}, breath=()=>new Promise(ok=>setTimeout(ok,30));
  async function photo(p,back){
    if(busy)return;endLoop();panel.hide();stop();busy={stop(){}};
    app.sheet('<h2>Taking your photo</h2><p class="soft" role="status">One moment…</p>');
    let file=null, w, h;
    try{
      await breath();
      for(const k of [1.5,1]){ // smaller if the device can't draw the big one
        [,w,h]=EDIT.SHAPES[edit.shape].map(n=>typeof n==='number'?Math.round(n*k):n);
        try{const c=expose(p,w,h,true), blob=await new Promise(ok=>c.toBlob(ok,'image/jpeg',.94));if(blob?.size>9000){file=new File([blob],'my-trick.jpg',{type:'image/jpeg'});break;}}catch(e){console.warn(e);}
      }
    }finally{after();}
    if(!file){app.sheet('<h2>The photo wasn’t taken</h2><p>This device ran out of room for it. Close other apps and try again.</p><div class="row"><button data-shut class="main">Close</button></div>');return;}
    if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(file);
    const share=navigator.canShare?.({files:[file]});
    app.sheet(`<img class="shotBig" src="${link}" alt="Your photo"><p class="soft">${w} × ${h}</p>
      <div class="row">${app.edit?'<button id="stEdit" class="main">Edit photo</button>':''}${share?'<button id="stShare">Share</button>':''}<a class="btn" href="${link}" download="${file.name}">Download</a><button id="stKeep">Add to my clips</button>${back?'<button id="stMore">More angles</button>':''}<button data-shut>Done</button></div><p class="msg" id="stMsg" role="status"></p>`);
    given(file,share);if(back)$('stMore').onclick=back;
    // The editor starts from the plain picture, before any film look, and with the map of distances, so it can find the rider and the sky by itself.
    if($('stEdit'))$('stEdit').onclick=async e=>{
      const b=e.target;if(busy)return;b.disabled=true;$('stMsg').textContent='Opening the photo editor…';busy={stop(){}};let got=null;
      try{await breath();got=expose({...p,film:{...p.film,grade:'natural',soft:false}},w,h,true,true);}catch(x){console.warn(x);}finally{after();b.disabled=false;}
      $('stMsg').textContent='';if(got)app.edit.photo(got);else app.edit.file(file);
    };
  }
  function given(file,share){
    if(share)$('stShare').onclick=()=>navigator.share({files:[file]}).catch(()=>{});
    $('stKeep').onclick=async e=>{e.target.disabled=true;$('stMsg').textContent='Adding…';try{await app.keepClip(file);$('stMsg').textContent='Added. It’s on the Me tab under Clips.';}catch{e.target.disabled=false;$('stMsg').textContent='There isn’t room for it on this device. Download it instead.';}};
  }
  // Six small pictures of one trick to choose from.
  async function shootTrick(k){
    if(busy||!k)return;endLoop();panel.hide();stop();const job=busy={off:false,stop(){this.off=true;}};
    const list=EDIT.proofs(k).map(p=>({...p,pro:true,src:Math.min(p.src,take.length)})), [,w,h]=EDIT.SHAPES[edit.shape], z=520/Math.max(w,h);
    app.sheet(`<h2>${app.esc(k.name)}</h2><p class="soft" id="stPick" role="status">Taking photos…</p><div class="proofs">${list.map((p,i)=>`<button disabled data-proof="${i}" style="aspect-ratio:${w}/${h}" aria-label="Photo ${i+1}"></button>`).join('')}</div><div class="row"><button data-shut>Close</button></div>`,()=>job.stop());
    const cells=[...document.querySelectorAll('[data-proof]')];
    try{for(let i=0;i<list.length&&!job.off;i++){await breath();if(job.off)break;cells[i].append(expose(list[i],Math.round(w*z),Math.round(h*z)));}}
    catch(e){console.warn(e);}
    finally{after();}
    if(job.off)return;
    $('stPick').textContent='Tap one to get it full size.';
    cells.forEach((b,i)=>{b.disabled=!b.firstChild;b.onclick=()=>photo(list[i],()=>shootTrick(k));});
  }

  /* ---------- saving ---------- */
  // What the file will be, before the wait.
  function ask(){
    if(busy)return;stop();panel.hide();
    const [,w,h]=EDIT.SHAPES[edit.shape], {fps}=EDIT.shutter(edit);
    const size=()=>{const [,w,h]=EDIT.SHAPES[edit.shape];return `${clock(total())} long, ${w} × ${h}`;}, made=()=>FOR.find(([,,k])=>k===edit.shape)?.[0]||'';
    app.sheet(`<div class="stAsk"><h2>Save video</h2><p class="soft" id="stSize">${size()}</p>
      ${pick('For',FOR.map(([k,n])=>[k,n]),made(),'Made for')}
      ${PROCUT.on(edit)?pick('Tune',[['in','With music'],['out','Without']],quietSave?'out':'in','Music in the video')+`<p class="soft" id="stTune">${tuneWords()}</p>`:''}
      ${pick('Frames',EDIT.RATES,fps,'Frames a second')}${pick('Shutter',EDIT.SHUTTERS,edit.shutter||'180','Motion blur')}
      <p class="soft">Natural blur looks like film. Fast saves sooner.</p>
      ${app.pro?.marks()?'<p class="soft">Free films carry a small SWFT SNOW mark and a short end card. <button class="plain" data-pro>Save without the watermark</button></p>':''}
      <div class="row"><button id="stGoSave" class="main">Save</button><button data-shut>Cancel</button></div></div>`);
    $('stGoSave').onclick=save;
    document.querySelector('.stAsk').addEventListener('click',e=>{
      const b=e.target.closest('[data-frames],[data-shutter],[data-for],[data-tune]');if(!b)return;const d=b.dataset;
      if(d.tune){quietSave=d.tune==='out';$('stTune').textContent=tuneWords();}
      else change(()=>{if(d.for){edit.shape=FOR.find(([k])=>k===d.for)[2];fit();}else if(d.frames)edit.fps=+d.frames;else edit.shutter=d.shutter;});
      for(const x of b.parentElement.children)x.setAttribute('aria-pressed',x===b);$('stSize').textContent=size();
    });
  }
  // The same film in the shape each place shows it in. It is filmed again, not cropped, so nobody's head is missing.
  const FOR=[['story','TikTok, Reels, Shorts','tall'],['tube','YouTube, TV','wide'],['feed','Feed post','post']];
  const tuneWords=()=>quietSave?'The cuts stay on the beat. Add a sound in TikTok or Instagram and line it up with the first cut.':SOUNDTRACK.OWN(edit.music.id)?'This is your own song. Only post music you are allowed to use, or the app may mute your video.':'Made for this game, so no app will take it down for the music.';
  async function save(){
    if(busy)return;endLoop();panel.hide();stop();
    const job=busy={off:false,stop(){this.off=true;}}, keepT=t, [,w,h]=EDIT.SHAPES[edit.shape], {fps,open,parts}=EDIT.shutter(edit), marked=!!app.pro?.marks(), length=total(), scored=PROCUT.on(edit)&&!quietSave;
    app.sheet(`<canvas id="stPeek" aria-hidden="true"></canvas><h2>Saving your video</h2><p class="soft" id="stSaving" role="status">Getting ready…</p><progress id="stBar" max="1" value="0"></progress><div class="row"><button data-shut>Cancel</button></div>`,()=>job.stop());
    let file=null, problem='';
    try{
      const [{film},{makeFilmSound}]=await Promise.all([import('./video.js'),import('./sound.js')]), heard=makeFilmSound(), track=scored?await SOUNDTRACK.ready(edit.music).catch(()=>null):null, music=track&&playsAt(length);
      const says=spoken, said=lines, hill=said&&await voice.hillFor().catch(()=>null);job.hear=(p,env)=>heard.hear(p,env,t);
      await document.fonts?.load('800 40px Archivo').catch(()=>{});for(const f of ['600 40px Archivo','italic 800 40px "Barlow Condensed"','400 40px "Caveat Brush"'])await document.fonts?.load(f).catch(()=>{});
      const world=W(), began=performance.now(), sheet=document.createElement('canvas');let i=0;job.slice=open/parts;
      file=await film({
        width:w,height:h,seconds:length+(marked?MARK.END:0),fps,off:()=>job.off,
        size:(a,b)=>world.size(a,b), sound:seconds=>heard.make(seconds,(ctx,out)=>{if(said)voice.lay(ctx,out,says,said);hill?.(ctx,out,length);if(track)SOUNDTRACK.lay(ctx,out,track,music,0,0);},said?says.filter(x=>x.say).map(x=>[x.at,x.end]):[],length,track?edit.music.ride:1),
        // The first picture is a cut, so time only starts moving with the second.
        first(){i=0;t=0;cut=true;}, next(){i++;},
        /* One frame is a few moments from while the shutter was open, laid over each other, so arms, skis and snow all smear the way they
           really moved. A cut in the middle starts the frame again: two shots never show at once. */
        draw(g,a,b){
          if(marked&&i/fps>=length)return MARK.card(g,a,b,location.host);
          for(let k=0,n=0;k<parts;k++){
            if(world.shoot(Math.max(0,i/fps+job.slice*(k+.5)-t)))n=0;
            g.globalAlpha=1/++n;g.drawImage($('canvas'),0,0,a,b);
          }
          g.globalAlpha=1;
          if(looking()!=='none'||LOOKS.tuned(edit)||pushed().on){sheet.width=a;sheet.height=b;draw(sheet.getContext('2d'),a,b);const done=finished(g.canvas,sheet,a,b);g.drawImage(done||sheet,0,0,a,b);}
          else draw(g,a,b);
          if(marked)MARK.draw(g,a,b,{clip:here().i,t:i/fps,look:edit.fx});
          // Show the video as it is made.
          const peek=$('stPeek');if(peek&&i%4===0){if(!peek.width||peek.height!==240){peek.height=240;peek.width=Math.round(240*a/b);}peek.getContext('2d').drawImage(g.canvas,0,0,peek.width,peek.height);}
        },
        progress(k){const bar=$('stBar');if(!bar)return;bar.value=k;const left=(performance.now()-began)/k*(1-k)/1000;$('stSaving').textContent=k>.04?`${Math.round(k*100)}%. About ${left<60?Math.max(1,Math.round(left))+' s':Math.ceil(left/60)+' min'} left. Keep this open.`:'Drawing every frame. Keep this open.';}
      });
    }catch(e){console.warn(e);problem=e.known?e.message:'Something went wrong while saving. Try a shorter edit, or close other apps first.';}
    busy=null;t=keepT;cut=true;W()?.size(0,0);refresh();
    if(job.off)return;
    if(!file){app.sheet(`<h2>The video wasn’t saved</h2><p>${app.esc(problem)}</p><div class="row"><button data-shut class="main">Close</button></div>`);return;}
    if(link)URL.revokeObjectURL(link);link=URL.createObjectURL(file);
    const share=navigator.canShare?.({files:[file]});
    // A TV has no camera roll and no TikTok. The way to a phone goes through the account.
    const far=tv&&app.cloud, main=far?'':'main';
    app.sheet(`<video src="${link}" controls playsinline autoplay loop muted></video><h2>Your video is ready</h2><p class="soft">${w} × ${h}, ${fps} frames a second, ${(file.size/1e6).toFixed(0)} MB.</p>
      <div class="row">${far?'<button id="stCloud" class="main">Send to my phone</button>':''}${share?`<button id="stShare" class="${main}">Share</button>`:''}<a class="btn ${share?'':main}" href="${link}" download="${file.name}">Download</a>${app.cloud&&!far?'<button id="stCloud">Save to my account</button>':''}<button id="stKeep">Add to my clips</button>${app.edit?'<button id="stEdit">Edit colors and more</button>':''}<button data-shut>Done</button></div>${far?'<p class="soft">It goes to your account. On your phone, open the game, sign in, and look on the Me tab under Clips. Share it to any app from there.</p>':''}${marked?'<div class="row"><button data-pro>Save it without the watermark</button></div>':''}<p class="msg" id="stMsg" role="status"></p>`);
    given(file,share);if($('stEdit'))$('stEdit').onclick=()=>{document.querySelector('#sheet video')?.pause();app.edit.file(file);};
    if(app.cloud)$('stCloud').onclick=async e=>{
      const b=e.target, tell=m=>{if(b.isConnected)$('stMsg').textContent=m;};
      if(!app.cloud.room())return tell(far?'Sign in on the Me tab first. Tap Add to my clips now, so the video is still here when you come back.':'Sign in on the Me tab to save to your account. Download this one first, so you don’t lose it.');
      b.disabled=true;tell('Saving to your account…');
      try{await app.cloud.save(file,{},p=>tell(`Saving to your account, ${Math.round(p*100)}%. Keep this open.`));tell(far?'Sent. On your phone it’s on the Me tab under Clips.':'Saved to your account. It’s on the Me tab under Clips.');}
      catch(x){b.disabled=false;tell(x.known?x.message:'It wasn’t saved. Try again.');}
    };
  }
  // The run and its edit, so it can be finished on another device. It also stays here.
  async function keepProject(){
    const b=$('stProject'), x=take, tell=m=>{if(take===x)say(m);};
    if(!app.cloud.room())return say('Sign in on the Me tab to save projects to your account.');
    b.disabled=true;tell('Saving your project…');
    try{await app.cloud.projects.save({...x,edit},{name:edit.title||lineName(x)},p=>tell(`Saving your project, ${Math.round(p*100)}%.`));tell('Project saved. Open it on any device from the Me tab.');}
    catch(e){tell(e.known?e.message:'Your project wasn’t saved. Try again.');}
    const now=$('stProject');if(now)now.disabled=false;
  }

  const WAYS={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down',Enter:'ok',GoBack:'back',BrowserBack:'back',XF86Back:'back'}, BACK=new Set([10009,461]); // the back key of Samsung and LG remotes
  addEventListener('keydown',e=>{
    if(!take)return;const open=document.querySelector('dialog[open]'), typing=e.target.matches?.('input:not([type=range]),textarea'), way=WAYS[e.key]||(BACK.has(e.keyCode)?'back':'');
    if(tv&&way&&!busy&&!(typing&&['left','right'].includes(way))&&!(way==='ok'&&(typing||e.target.matches?.('button,a')))){e.preventDefault();remote(way);return;}
    if(busy||filming||open||e.altKey||typing)return;
    if(coach){
      const does={ArrowLeft:()=>moment(coach.i-1),ArrowRight:()=>moment(coach.i+1),Escape:dismiss,Space:slowly}[e.code];
      if(does&&!e.metaKey&&!e.ctrlKey&&!e.target.matches?.('select')&&!(e.code==='Space'&&e.target.matches?.('button'))){e.preventDefault();if(!e.repeat)does();}
      return;
    }
    if(e.metaKey||e.ctrlKey){if(e.code==='KeyZ'){e.preventDefault();e.shiftKey?act.redo():act.undo();}else if(e.code==='KeyY'){e.preventDefault();act.redo();}else if(e.code==='KeyK'||e.code==='KeyB'){e.preventDefault();act.split();}return;}
    if(e.target.matches?.('select,input'))return;
    const n=/^Digit([1-9])$/.exec(e.code)?.[1], kind=n&&Object.keys(LOOKS.HITS)[n-1], does={KeyJ:()=>shuttle(-1),KeyK:stop,KeyL:()=>shuttle(1),ArrowLeft:()=>nudge(e.shiftKey?-1:-.1),ArrowRight:()=>nudge(e.shiftKey?1:.1),ArrowUp:act.prev,ArrowDown:act.next,
      KeyS:act.split,KeyB:act.split,KeyQ:act.start,KeyW:act.end,Backspace:act.remove,Delete:act.remove,Equal:act.in,Minus:act.out,KeyZ:e.shiftKey?act.whole:act.undo,Home:()=>nudge(-1e6),End:()=>nudge(1e6)}[e.code];
    if(e.code==='Space'){if(e.target.matches?.('button')&&e.target.id!=='stPlay')return;e.preventDefault();if(!e.repeat)act.play();}
    else if(e.key==='?')shortcuts();
    else if(kind)hit(kind);
    else if(does){e.preventDefault();if(!e.repeat||/Arrow|Equal|Minus/.test(e.code))does();}
    else if(e.code==='Escape'&&document.body.classList.contains('stBig'))enlarge(false);
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){flush();if(playing)stop();}});
  addEventListener('pagehide',flush);
  // Turning the camera by dragging the picture. One drag is one step to undo.
  let drag=null;
  /* On 360 footage a drag turns the view, and a wheel or a pinch zooms. The picture follows the finger, however wide the lens is. */
  const fingers=new Map();let pinch=null, spun=0;
  const zoom=k=>{const {i,src}=here(), c=edit.clips[i];SELFIE.put(c.self,src,{fov:SELFIE.at(c.self,src).fov*k});cut=!playing;refresh();dials();};
  over.addEventListener('wheel',e=>{if(!take||busy||coach||edit.clips[here().i].cam!=='self')return;e.preventDefault();if(!spun)did(JSON.stringify(edit));clearTimeout(spun);zoom(Math.exp(e.deltaY*.0012));spun=setTimeout(()=>{spun=0;take.edit=edit;store();options();},300);},{passive:false});
  over.addEventListener('pointerdown',e=>{fingers.set(e.pointerId,e);if(fingers.size===2&&drag&&!coach&&edit.clips[here().i].cam==='self'){const [a,b]=[...fingers.values()];pinch=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);drag.moved=true;}});
  over.addEventListener('pointermove',e=>{if(!fingers.has(e.pointerId))return;fingers.set(e.pointerId,e);if(pinch&&fingers.size===2){const [a,b]=[...fingers.values()], d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(d>8){zoom(pinch/d);pinch=d;}}});
  for(const n of ['pointerup','pointercancel'])over.addEventListener(n,e=>{fingers.delete(e.pointerId);if(fingers.size<2)setTimeout(()=>{pinch=null;});});
  over.onpointerdown=e=>{if(!take||busy||drag)return;if(coach){over.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,y:e.clientY,look:[...coach.look],moved:false,coach:true};return;}over.setPointerCapture(e.pointerId);const c=edit.clips[here().i];drag={id:e.pointerId,x:e.clientX,y:e.clientY,c,look:[...c.look],was:JSON.stringify(edit),moved:false};};
  over.onpointermove=e=>{
    if(!drag||e.pointerId!==drag.id||pinch)return;const dx=e.clientX-drag.x, dy=e.clientY-drag.y;if(!drag.moved&&Math.hypot(dx,dy)<6)return;
    drag.moved=true;
    if(drag.coach){const k=coach?.cam==='eye'?.004:coach?.cam==='side'?.006:-.006;if(coach){coach.look=[Math.max(-3.1,Math.min(3.1,drag.look[0]+dx*k)),Math.max(-.32,Math.min(.8,drag.look[1]+dy*.004))];coach.cut=!coach.playing;refresh();}return;}
    if(drag.c.cam==='self'){
      const s=drag.c.self, src=here().src, v=SELFIE.at(s,src), px=Math.min(150,v.fov)/Math.max(over.clientWidth,over.clientHeight);
      SELFIE.put(s,src,{yaw:SELFIE.turn(v.yaw-(e.clientX-drag.x)*px),pitch:v.pitch+(e.clientY-drag.y)*px});drag.x=e.clientX;drag.y=e.clientY;cut=!playing;refresh();dials();return;
    }
    const eye=drag.c.cam==='eye'||drag.c.cam==='cell'||drag.c.cam==='action'&&!ACTIONCAM.MOUNTS[drag.c.shot?.mount]?.stick, k=eye?.004:EDIT.CREW.includes(drag.c.cam)?.006:-.006;
    drag.c.look=[Math.max(-3.1,Math.min(3.1,drag.look[0]+dx*k)),Math.max(eye?-1:-.32,Math.min(eye?.8:.95,drag.look[1]+dy*(eye?.004:.005)))];cut=!playing;refresh();
  };
  over.onpointerup=over.onpointercancel=e=>{if(!drag||e.pointerId!==drag.id)return;if(drag.coach){if(!drag.moved&&coach)slowly();drag=null;return;}if(drag.moved){did(drag.was);take.edit=edit;store();$('stUndo').disabled=false;options();}else if(drag&&!filming)playing?stop():play();drag=null;};

  return {
    open, close, takes:()=>takes.filter(x=>!x.parts), films:()=>takes.filter(x=>x.parts), has:id=>takes.some(x=>x.id===id), ready, resized:()=>{if(coach)fit();refresh();},
    // A project from the account. It takes the place of the same run here, so ask first if there is one.
    async bring(x){await ready;if(take?.id===x.id)close();takes=[x,...takes.filter(k=>k.id!==x.id)].sort((a,b)=>b.at-a.at);await TAKES.put(x).catch(()=>{});app.changed();},
    // A film that was started or changed in the storyboard. If it is open here, it is read again.
    async keepFilm(x){await ready;const on=take?.id===x.id;if(on){stop();unsaved=null;clearTimeout(saveAt);}shots.clear();takes=[x,...takes.filter(k=>k.id!==x.id)];try{await TAKES.put(x);}finally{app.changed();if(on){if(x.parts.length)await load(x);else app.leave();}}},
    async dropFilm(id){await ready;const on=take?.id===id;takes=takes.filter(k=>k.id!==id);if(on){unsaved=null;clearTimeout(saveAt);}await TAKES.remove(id).catch(()=>{});app.changed();if(on)app.leave();},
    // A new line, straight from the world.
    add(x){
      x.id=crypto.randomUUID();x.at=Date.now();takes.unshift(x);
      ready.then(()=>{takes.sort((a,b)=>b.at-a.at);TAKES.put(x).catch(()=>{});for(const o of TAKES.old(takes)){takes=takes.filter(k=>k!==o);TAKES.remove(o.id).catch(()=>{});}});
      return x;
    }
  };
}
if(typeof module!=='undefined'){globalThis.EDIT=EDIT;module.exports={EDIT,clock,lineName};}
