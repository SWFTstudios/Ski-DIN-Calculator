/* Edits like the ones people stop scrolling for, made from your own ride: a hook in the first second, shots that get shorter as the music
   climbs, your best trick exactly on the drop, the same trick again slowly, and every cut on a beat. It only writes an ordinary edit, so
   everything can be changed afterwards. Also here: moving words, the cuts between shots, and where phone apps put their buttons. */
const PROCUT=(()=>{
  const S_=globalThis.SOUNDTRACK||(typeof require!=='undefined'?require('./soundtrack.js'):null);
  /* `air` and `ride`: how fast time runs in a trick and between them. `hook`, `lead`, `shot` in seconds, rounded to beats later. */
  const STYLES={
    hype:{name:'Full send',about:'Fast cuts, big bass, a punch on the drop',song:'send',fx:'pop',type:'bold',say:'Wait for it',hook:1.6,lead:.8,shot:1.2,air:.9,ride:1,slow:.42,most:2.5,quick:true,pulse:1,cuts:['whip','','zoom','','flash',''],onto:'zoom',hit:'punch',land:'rumble',
      jump:['chase','landing','lip','behind','runin'],rail:['trail','exit','beside','down'],view:['pole','slope','snow','chase'],end:'valley'},
    cinema:{name:'Cinematic',about:'Big views, slow motion, room to breathe',song:'light',fx:'cine',type:'fine',say:'',hook:2.8,lead:1.4,shot:2.8,air:.55,ride:.7,slow:.4,most:4.4,bars:true,fps:24,cuts:['','dark','',''],onto:'dark',hit:'',land:'',
      jump:['runin','lip','landing','behind'],rail:['whole','down','exit','trail'],view:['valley','slope','cliff','runin'],end:'valley'},
    chill:{name:'Good day',about:'Warm, easy, a little dusty',song:'cord',fx:'faded',type:'hand',say:'one of those days',hook:2,lead:1,shot:2,air:.75,ride:.85,slow:.5,most:3.2,cuts:['','burn','',''],onto:'burn',hit:'',land:'',
      jump:['behind','runin','lip','landing'],rail:['beside','whole','trail','down'],view:['slope','pole','valley','snow'],end:'valley'},
    street:{name:'Cold steel',about:'Tight shots, hard cuts, all rhythm',song:'steel',fx:'city',type:'stack',say:'No warm up',hook:1.4,lead:.7,shot:1,air:1,ride:1.1,slow:.45,most:2.2,quick:true,pulse:.7,cuts:['','spin','','flash','whip'],onto:'flash',hit:'glitch',land:'jolt',
      jump:['landing','chase','lip','behind'],rail:['exit','boots','beside','trail','down'],view:['pole','snow','chase','slope'],end:'behind'},
    night:{name:'Night lap',about:'Dark and driving, lamp on',song:'neon',fx:'flood',lamp:true,type:'bold',say:'Last one of the night',hook:1.9,lead:.95,shot:1.4,air:.8,ride:1,slow:.42,most:2.6,quick:true,pulse:.8,cuts:['','flash','','zoom'],onto:'flash',hit:'snow',land:'rumble',
      jump:['glued','against','landing','ahead'],rail:['steel','against','exit','beside'],view:['glued','ahead','burst','against'],end:'against'}
  };
  const LENGTHS=[15,30,60], clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const span=c=>EDIT.span(c), plain=(from,to,rate,id)=>({from,to,rate,cam:'angle',look:[0,0],size:0,angle:{id}});
  // How good a trick is to look at: how far round, and how long in the air.
  const worth=(t,fell)=>(fell?.(t)?-50:0)+(t.land-t.off)*2+Math.min(6,Math.max(0,...(String(t.name).match(/\d{3,4}/g)||[]).map(Number))/360)*1.1+(/flip|cork|misty|rodeo|bio/i.test(t.name)?1.5:0)+(t.rail?.4:0);
  /* One trick with its take-off `lead` beats in, its landing on a beat too, and `tail` beats after it. Nothing if the recording has no room. */
  function trick(t,b,{lead,tail,pace,id,ends:[a,z]}){
    const air=t.land-t.off, m=Math.max(1,Math.round(air/pace/b)), c=plain(t.off,t.land,1,id);if(t.off-a<.06||z-t.land<.06)return null;
    const ramp=(g,f,h)=>{c.ramp=[[t.off-.02,g],[t.off+air*.12,f],[t.land-air*.12,f],[t.land+.02,h]];};
    // Speed in the air: try, compare with the beat, try again.
    const time=(g,f,h)=>{ramp(g,f,h);c.from=t.off;c.to=z;return EDIT.time(c,t.land);};let lo=.08,hi=6;
    const solve=(g,h)=>{lo=.08;hi=6;for(let i=0;i<34;i++){const f=Math.sqrt(lo*hi);time(g,f,h)>m*b?lo=f:hi=f;}return Math.sqrt(lo*hi);};
    let g=1,h=1;while(lead>1&&(t.off-a)/(lead*b)<.55)lead--;while(tail>1&&(z-t.land)/(tail*b)<.55)tail--;
    g=Math.min(1,(t.off-a)*.97/(lead*b));h=Math.min(1,(z-t.land)*.97/(tail*b));const f=solve(g,h);ramp(g,f,h);
    c.from=a;const before=EDIT.time(c,t.off);c.from=a+find(s=>{c.from=a+s;return EDIT.time(c,t.off)<=lead*b;},0,t.off-a-.001,before<=lead*b);
    c.to=z;const want=(lead+m+tail)*b;c.to=find(s=>{c.to=s;return span(c)>=want;},t.land+.001,z);
    return c;
  }
  // The place between two numbers where something becomes true.
  function find(ok,lo,hi,done){if(done)return lo;for(let i=0;i<40;i++){const m=(lo+hi)/2;ok(m)?hi=m:lo=m;}return hi;}
  // A shot of plain riding round a moment, so many beats long. It runs slower where there is too little of it.
  function ride(mid,beats,b,rate,id,[a,z]){const r=Math.min(rate,(z-a)/(beats*b));if(r<.3||beats<1)return null;const long=beats*b*r, from=clamp(mid-long/2,a,z-long);return plain(from,from+long,r,id);}
  // The stretches with nothing but riding in them, and the good moments there: hard turns first, then every couple of seconds.
  function moments(tricks,spans){
    const out=[];for(const [a,z] of spans){
      const inn=tricks.filter(t=>t.off>=a&&t.land<=z).sort((p,q)=>p.off-q.off);let from=a;
      for(const t of [...inn,{off:z+.35,land:z}]){const to=t.off-.35;if(to-from>.9){const ends=[from,to], turns=(tricks.slashes||[]).filter(q=>q.best>from+.4&&q.best<to-.3);for(const q of turns)out.push({mid:q.best,ends,turn:true});
        const n=Math.max(1,Math.round((to-from)/2.4));for(let i=0;i<n;i++){const mid=from+(to-from)*(i+.5)/n;if(!turns.some(q=>Math.abs(q.best-mid)<1))out.push({mid,ends});}}from=Math.max(from,t.land+.45);}
    }
    return out;
  }
  const dice=seed=>{let s=(Math.imul(seed+1,2654435761)>>>0)%2147483646+1;return ()=>(s=s*16807%2147483647)/2147483647;};
  /* Writes the whole edit into `e`. o: {secs, seed, fell(t), spans: [[from, to] of each run], music: a song of your own to cut to}. */
  function make(e,style,tricks,length,o={}){
    const s=STYLES[style]||STYLES.hype, secs=o.secs||15, seed=o.seed||0, roll=dice(seed*7+style.length), music=o.music?{level:.85,ride:.45,...o.music}:{id:s.song,level:.85,ride:.45}, b=S_.tempo(music), n=x=>Math.max(1,Math.round(x/b)), spans=o.spans||[[0,length]];
    const ends=t=>spans.find(([a,z])=>t>=a-.001&&t<=z+.001)||spans[0], N=n(secs), good=tricks.filter(t=>t.land-t.off>.18), rank=[...good].sort((p,q)=>worth(q,o.fell)-worth(p,o.fell)), best=rank[0], turnBy=Math.floor(roll()*4)+seed;
    // No angle twice on one trick until all have been used, and never the same one twice in a row.
    const used={}, last=()=>clips.at(-1)?.angle.id;let looks=turnBy, clips=[];
    const angle=(list,key)=>{const was=used[key]||=new Set();if(was.size>=list.length)was.clear();for(let i=0;i<list.length*2;i++){const id=list[looks++%list.length];if(!was.has(id)&&(id!==last()||i>=list.length)){was.add(id);return id;}}return list[0];};
    const of=t=>angle(t.rail?s.rail:s.jump,t.off), pool=moments(good,spans);for(let i=pool.length-1;i>0;i--){const j=Math.floor(roll()*(i+1));[pool[i],pool[j]]=[pool[j],pool[i]];}
    pool.sort((p,q)=>!!q.turn-!!p.turn);let views=0;
    const view=beats=>{if(views>=pool.length*2)return null;const m=pool[views++%pool.length];for(let k=beats;k>=Math.max(1,Math.min(beats,n(s.shot*.45)));k--){const c=ride(m.mid,k,b,s.ride,angle(s.view,'v'+m.mid),m.ends);if(c)return c;}return null;};
    const shot=(t,q)=>trick(t,b,{lead:n(s.quick?.45:.8),tail:n(s.quick?.4:.7),pace:s.air,id:of(t),ends:ends(t.off),...q}), put=c=>{if(c)clips.push(c);return !!c;}, beats=()=>clips.reduce((m,c)=>m+Math.round(span(c)/b),0);
    // The same trick once more, slowly, and from a second side halfway through when there is time for two.
    const slowly=t=>{const c=shot(t,{lead:1,tail:1,pace:Math.max(s.slow,(t.land-t.off)/s.most)});if(!c)return false;c.quiet=true;const k=Math.round(span(c)/b);if(k*b<2.2||k<4)return put(c);
      const at=EDIT.src(c,Math.round(k/2)*b), d=structuredClone(c);d.from=at;c.to=at;put(c);d.angle={id:of(t)};return put(d);};
    const marks=()=>{const c=clips.at(-1);c.drop=best?best.off:c.from;};
    let big=null;
    if(best){
      // The hook: the best trick, cut off before it lands.
      const [a]=ends(best.off), to=best.land-(best.land-best.off)*.14, want=n(s.hook), rate=Math.min(1,Math.max(.35,Math.min(s.air+.1,(to-a)/(want*b))));
      for(let k=want;k>=1;k--)if(to-k*b*rate>=a){const c=plain(to-k*b*rate,to,rate,of(best));c.quiet=true;if(s.say)c.texts=[{t:c.from+.001,text:s.say,secs:+(k*b-.08).toFixed(3),place:'top'}];put(c);break;}
      const lead=n(s.lead), rest=rank.slice(1).filter(t=>!o.fell?.(t)), up=Math.round(N*.32)-lead, before=rest.slice(Math.ceil(rest.length*.6)).sort((p,q)=>worth(p)-worth(q)), after=rest.filter(t=>!before.includes(t)).sort((p,q)=>p.off-q.off);
      if(seed%2)after.reverse();
      // The climb. Each shot of riding is a little shorter than the one before.
      for(let i=0;beats()<up&&i<24;i++){const left=up-beats(), k=Math.min(left,Math.max(n(.5),n(s.shot*(1.25-.75*beats()/Math.max(1,up)))));const t=i%2&&before.length?before.shift():null, c=t&&shot(t);if(c&&Math.round(span(c)/b)<=left+2)put(c);else if(t){after.unshift(t);if(!put(view(k)))break;}else if(!put(view(k)))break;}
      big=shot(best,{lead,tail:n(s.quick?.5:1)});
      // Cut to the side it is best seen from at the very moment it leaves the lip.
      if(big&&s.quick&&lead>1){const to=structuredClone(big);big.to=best.off;big.angle={id:s.view[0]==='glued'?'glued':'chase'};put(big);big=to;big.from=best.off;big.angle={id:of(best)};}
      put(big||ride(best.best??best.off,n(s.shot),b,1,of(best),ends(best.off)));marks();
      slowly(best);
      const close=n(s.shot*1.6), goes={};let i=0;
      const more=()=>{const l=rank.filter(t=>!o.fell?.(t)&&(goes[t.off]||0)<2&&(t!==best||!goes[t.off]));return l.sort((p,q)=>(goes[p.off]||0)-(goes[q.off]||0))[0];};
      while(beats()<N-close&&i++<70){
        if(i%3===0&&put(view(n(s.shot))))continue;
        const t=after.length?after.shift():before.length?before.shift():null;if(t){put(shot(t));continue;}
        // Everything has been seen once: the same tricks from another side, slowly.
        const r=more();if(r){goes[r.off]=(goes[r.off]||0)+1;slowly(r);continue;}
        if(!put(view(n(s.shot))))break;
      }
      const tail=pool.filter(m=>m.mid>Math.max(...good.map(t=>t.land))).at(-1)||pool.at(-1);
      if(tail)for(let k=close;k>=1;k--){const c=ride(tail.mid,k,b,s.ride,s.end,tail.ends);if(c){put(c);break;}}
    }else{
      // No trick in this ride: turns and views, and the hardest turn on the drop.
      const top=pool[0];for(let i=0,up=Math.round(N*.3);beats()<up&&i<12;i++)if(!put(view(n(s.shot*(1.2-.5*beats()/Math.max(1,up))))))break;
      if(top&&put(ride(top.mid,n(s.shot*1.3),b,s.slow+.1,s.view[0],top.ends)))marks();while(beats()<N)if(!put(view(n(s.shot))))break;
      if(!clips.length){const k=Math.max(1,Math.floor((spans[0][1]-spans[0][0])/b));put(ride((spans[0][0]+spans[0][1])/2,Math.min(N,k),b,1,s.view[0],spans[0])||plain(...spans[0],1,s.view[0]));marks();}
      if(s.say)clips[0].texts=[{t:clips[0].from+.001,text:s.say,secs:Math.max(.9,+(span(clips[0])-.08).toFixed(3)),place:'top'}];
    }
    // Cuts you can feel, but not every time, and none on a shot too short to show one.
    clips.forEach((c,i)=>{if(!i)return;const k=c===big?s.onto:s.cuts[(i+seed)%s.cuts.length];if(k&&span(c)>.45&&span(clips[i-1])>.45)c.into=k;});
    for(const c of clips)for(const t of good){if(c.quiet&&c===clips[0])continue;const hit=(at,kind)=>{if(kind&&at>=c.from&&at<c.to-.05)(c.hits||=[]).push({t:at,kind});};if(c===big)hit(t.off,s.hit);if(!c.quiet)hit(t.land,c===big||i_(t,good)%2===0?s.land:'');c.hits?.sort((p,q)=>p.t-q.t);}
    for(const k of ['fxAmount','lamp','bars','pulse','tune','shutter'])delete e[k];
    Object.assign(e,{clips,shape:o.shape||'tall',fx:s.fx,grade:'natural',soft:false,stamp:false,type:s.type,callouts:'text',fps:s.fps||60,music,pro:{style,secs,seed}});if(s.lamp)e.lamp=true;if(s.bars)e.bars=true;if(s.pulse)e.pulse=s.pulse;
    return e;
  }
  const i_=(t,l)=>l.indexOf(t);

  /* ---------- the beat ---------- */
  // When the music goes off: on the moment you chose, or else on the first bar after a third of the film.
  function drop(e){let at=0;for(const c of e.clips){if(Number.isFinite(c.drop)&&c.drop>=c.from&&c.drop<c.to)return at+EDIT.time(c,c.drop);at+=span(c);}const bar=S_.tempo(e.music)*4;return at>bar*3?Math.round(at*.3/bar)*bar:0;}
  const on=e=>!!e.music?.id&&e.music.id!=='none';
  function beats(e){if(!on(e))return [];const b=S_.tempo(e.music), d=drop(e), all=EDIT.length(e), out=[];for(let k=Math.ceil(-d/b-1e-6);d+k*b<=all+1e-6;k++)out.push({at:d+k*b,bar:((k%4)+4)%4===0,drop:k===0});return out;}
  // The part of every other clip that decides how long it is moves, until each cut is on a beat. The drop keeps its moment.
  function snap(e,ends){
    if(!on(e))return false;const b=S_.tempo(e.music);let some=false;
    const set=(c,side,want,time)=>{const [a,z]=ends(c), keep=c[side];for(let k=Math.max(1,Math.round(want/b));k>=1;k--){
        const ok=side==='to'?(c.to=z,time()>=k*b-1e-6):(c.from=a,time()>=k*b-1e-6);if(!ok)continue;
        if(side==='to')c.to=find(x=>{c.to=x;return time()>=k*b;},Math.max(c.from,keepIn(c))+.001,z);else{let lo=a,hi=keepIn(c)-.001;for(let i=0;i<40;i++){const m=(lo+hi)/2;c.from=m;time()>=k*b?lo=m:hi=m;}c.from=lo;}
        if(Math.abs(c[side]-keep)>.002)some=true;else c[side]=keep;return;}c[side]=keep;};
    const keepIn=c=>holds(c)?c.drop:c.from, holds=c=>Number.isFinite(c.drop)&&c.drop>=c.from&&c.drop<c.to;let found=false;
    for(const c of e.clips){if(!found&&holds(c)){found=true;const d=c.drop, lead=EDIT.time(c,d);if(lead>.02)set(c,'from',lead,()=>EDIT.time(c,d));set(c,'to',span(c)-EDIT.time(c,d),()=>span(c)-EDIT.time(c,d));}else set(c,'to',span(c),()=>span(c));}
    return some;
  }
  /* What pushes the picture at a moment besides the hits: the cut before or after it, and the beat. */
  const CUTS={whip:'Whip',zoom:'Zoom',spin:'Spin',flash:'Flash',dark:'Dip to dark',burn:'Light leak'}, IN=.16, OUT=.24;
  function going(e,t){
    const {i,start}=EDIT.at(e,t), c=e.clips[i], next=e.clips[i+1], age=t-start, left=start+span(c)-t, out=[];
    if(CUTS[c.into]&&age<OUT&&(i||c.into==='dark'))out.push(['cut:'+c.into,age/OUT]);if(CUTS[next?.into]&&left<IN&&span(c)>.35)out.push(['cut:'+next.into,left/IN-1]);
    if(e.pulse&&on(e)){const b=S_.tempo(e.music), d=drop(e), a=t-d;if(a>=0)out.push(['beat',(a%b)/b,e.pulse]);}
    return out;
  }

  /* ---------- words ---------- */
  /* Where nothing of an app lies over a tall film: its name and tabs at the top, your caption at the bottom, its buttons down the right.
     Shares of the picture, the widest of TikTok, Reels and Shorts in 2026. */
  const SAFE={top:.115,bottom:.175,left:.056,right:.13};
  const tall=(w,h)=>h>w*1.6, room=(w,h)=>tall(w,h)?{x:w*SAFE.left,y:h*SAFE.top,w:w*(1-SAFE.left-SAFE.right),h:h*(1-SAFE.top-SAFE.bottom)}:{x:w*.06,y:h*.07,w:w*.88,h:h*.86};
  const lift=(w,h)=>tall(w,h)?h*SAFE.bottom-Math.min(w,h)*.04:0;
  const TYPES={plain:'Plain',bold:'Bold',fine:'Fine',hand:'Handwritten',stack:'Blocks'}, PLACES={top:'Top',mid:'Middle',low:'Low'};
  const ease=u=>1-(1-clamp(u,0,1))**3, back=u=>{u=clamp(u,0,1);return 1+2.2*(u-1)**3+1.2*(u-1)**2;};
  /* One piece of text, `age` seconds after it came and `left` before it goes. Long text breaks into lines and shrinks until it fits. */
  function write(g,w,h,text,{type='bold',place='mid',age,left}){
    const u=Math.min(w,h)/100, R=room(w,h), parts=String(text).split(' · '), fine=type==='fine', hand=type==='hand', stack=type==='stack', caps=type!=='hand', out=clamp(left/.16,0,1);if(age<0||left<=0)return;
    const font=k=>({bold:`italic 800 ${k*15}px "Barlow Condensed", Archivo, sans-serif`,fine:`600 ${k*6.4}px Archivo, system-ui, sans-serif`,hand:`400 ${k*13}px "Caveat Brush", Archivo, sans-serif`,stack:`800 ${k*9}px Archivo, system-ui, sans-serif`,plain:`800 ${k*9}px Archivo, system-ui, sans-serif`}[type]||`800 ${k*9}px Archivo, sans-serif`);
    const size={bold:15,fine:6.4,hand:13,stack:9,plain:9}[type]||9, gap={bold:.92,fine:1.75,hand:.95,stack:1.42,plain:1.15}[type]||1.1;
    g.save();g.textBaseline='alphabetic';g.textAlign='left';g.shadowColor='transparent';if('letterSpacing' in g)g.letterSpacing=fine?u*1.5+'px':'0px';
    const lines=[];
    parts.forEach((p,n)=>{const k=n?(fine?.8:.62):1, words=(caps?p.toUpperCase():p).split(' ');g.font=font(u*k);let line='';for(const x of words){const next=line?line+' '+x:x;if(line&&g.measureText(next).width>R.w){lines.push({s:line,k,n});line=x;}else line=next;}lines.push({s:line,k,n});});
    let shrink=1;for(const l of lines){g.font=font(u*l.k);l.w=g.measureText(l.s).width;shrink=Math.min(shrink,R.w/l.w);}
    shrink=Math.min(shrink,R.h*.5/lines.reduce((m,l)=>m+u*size*l.k*gap,0));for(const l of lines){l.w*=shrink;l.h=u*size*l.k*gap*shrink;}
    const all=lines.reduce((m,l)=>m+l.h,0), side=place==='low', top=place==='top'?R.y:place==='low'?R.y+R.h-all-(tall(w,h)?R.h*.06:R.h*.02):h*.36-all/2;let y=top, word=0;
    lines.forEach((l,n)=>{
      const k=u*l.k*shrink, base=y+k*size*(stack?1.02:.86), x0=side?R.x:clamp(w/2-l.w/2,R.x,Math.max(R.x,R.x+R.w-l.w)), after=age-n*.09;y+=l.h;g.font=font(k);g.globalAlpha=out;
      if(type==='bold'){ // each word lands on its own
        let x=x0;for(const s of l.s.split(' ')){const a=(age-word++*.075)/.17, wide=g.measureText(s+' ').width;if(a>0){const z=1+.5*(1-ease(a));g.save();g.globalAlpha=out*clamp(a*2,0,1);g.translate(x+wide/2,base-k*size*.34);g.scale(z,z);g.textAlign='center';const word_=s;
          g.fillStyle='#0b0e0fb8';g.fillText(word_,k*.7,k*size*.34+k*.7);g.fillStyle=l.n?'#ceff29':'#fff';g.fillText(word_,0,k*size*.34);g.restore();}x+=wide;}
      }else if(stack){
        const a=ease(after/.22), pad=k*2.1;if(after<=0)return;g.save();g.beginPath();g.rect(x0-pad,base-k*size*1.02,(l.w+pad*2)*a,k*size*1.32);g.clip();g.fillStyle=l.n?'#14181b':'#ceff29';g.fillRect(x0-pad,base-k*size*1.02,l.w+pad*2,k*size*1.32);g.fillStyle=l.n?'#fff':'#14181b';g.fillText(l.s,x0+(1-a)*-k*6,base-k*size*.06);g.restore();
      }else if(fine){
        const a=ease(after/.55);g.globalAlpha=out*a;g.shadowColor='#0b0e0f90';g.shadowBlur=k*2;g.fillStyle=l.n?'#ffffffc8':'#fff';if('letterSpacing' in g){g.letterSpacing=k*(1.5+(1-a)*1.6)+'px';const now=g.measureText(l.s).width;g.fillText(l.s,side?x0:clamp(w/2-now/2,0,w),base);}else g.fillText(l.s,x0,base);
        if(!n){const long=l.w*a;g.shadowColor='transparent';g.fillRect(side?x0:w/2-long/2,y-k*.6,long,Math.max(1,k*.35));}
      }else if(hand){
        if(after<=0)return;g.save();const a=ease(after/.45);g.translate(x0,base);g.rotate(-.035);g.beginPath();g.rect(-k*3,-k*size*1.1,(l.w+k*8)*a,k*size*1.6);g.clip();g.fillStyle='#0b0e0f70';g.fillText(l.s,k*.45,k*.5);g.fillStyle=l.n?'#ffe9a8':'#fff';g.fillText(l.s,0,0);g.restore();
      }else{const a=clamp(age/.3,0,1);g.globalAlpha=out*a;g.shadowColor='#0b1830a0';g.shadowBlur=k*1.6;g.fillStyle='#fff';g.fillText(l.s,x0,base);}
    });
    g.restore();
  }
  // Every text you put in, with its place in the film.
  function texts(e){let at=0;const out=[];for(const c of e.clips){for(const x of c.texts||[])if(x.t>=c.from&&x.t<c.to)out.push({at:at+EDIT.time(c,x.t),secs:x.secs,text:x.text,place:x.place,ref:x});at+=span(c);}return out;}
  // The name of a trick as you leave the ground, the first time it is shown. `calls` comes from CALLOUTS.read.
  function tags(e,calls){
    const out=[], had=new Set();let at=0;
    for(const c of e.clips){const end=at+span(c);if(!c.quiet)for(const k of calls)if(!k.plain&&!k.fell&&k.off>=c.from&&k.off<c.to&&!had.has(k.off)){had.add(k.off);const from=at+EDIT.time(c,k.off);if(out.length)out.at(-1).to=Math.min(out.at(-1).to,from);out.push({at:from,to:Math.max(from+.9,Math.min(from+2.2,end)),text:k.text});}at=end;}
    return out;
  }
  const styled=e=>!!e.type&&e.type!=='plain';
  function draw(g,w,h,e,t,names=[]){
    if(e.bars){const b=Math.round(tall(w,h)?h*.085:Math.max(0,(h-w/2.35)/2));if(b>1){g.save();g.globalAlpha=1;g.shadowColor='transparent';g.fillStyle='#000';g.fillRect(0,0,w,b);g.fillRect(0,h-b,w,b);g.restore();}}
    const type=e.type||'plain';for(const x of texts(e))if(t>=x.at&&t<x.at+x.secs)write(g,w,h,x.text,{type,place:x.place,age:t-x.at,left:x.at+x.secs-t});
    if(styled(e)&&names.length){const x=names.findLast(x=>t>=x.at&&t<x.to);if(x)write(g,w,h,x.text,{type,place:'low',age:t-x.at,left:x.to-t});}
  }
  // Only while you edit: what TikTok, Reels and Shorts put over the film.
  function guide(g,w,h){
    if(!tall(w,h))return;const u=w/100, R=room(w,h);g.save();g.shadowColor='transparent';g.globalAlpha=1;g.fillStyle='#0b0e0f59';g.fillRect(0,0,w,R.y);g.fillRect(0,R.y+R.h,w,h-R.y-R.h);g.fillRect(R.x+R.w,h*.45,w,R.y+R.h-h*.45);
    g.fillStyle='#ffffffd0';for(let i=0;i<4;i++){g.beginPath();g.arc(w-u*6.4,h*.5+i*h*.082,u*3.6,0,7);g.fill();}g.beginPath();g.roundRect(u*5,h-u*23,u*34,u*3.4,u);g.roundRect(u*5,h-u*17,u*58,u*3.4,u);g.fill();
    g.font=`600 ${u*3.6}px Archivo, system-ui, sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('The app’s buttons and caption go here',w/2,R.y*.62);g.restore();
  }
  // Takes out what an old or broken file can't have.
  function tidy(e){
    for(const c of e.clips){if(c.into&&!CUTS[c.into])delete c.into;if(c.drop!==undefined&&!Number.isFinite(c.drop))delete c.drop;if(c.texts){c.texts=(Array.isArray(c.texts)?c.texts:[]).filter(x=>x&&Number.isFinite(x.t)&&typeof x.text==='string'&&x.text).map(x=>({t:x.t,text:x.text.slice(0,60),secs:clamp(+x.secs||2,.4,8),place:PLACES[x.place]?x.place:'mid'}));if(!c.texts.length)delete c.texts;}}
    if(e.type&&!TYPES[e.type])delete e.type;if(e.music&&!(S_.has(e.music.id)||S_.OWN(e.music.id)))delete e.music;
    if(e.music){const m=e.music, lim=(v,d)=>Number.isFinite(v)?clamp(v,0,1.2):d;m.level=lim(m.level,.85);m.ride=lim(m.ride,.45);if(S_.OWN(m.id))m.bpm=clamp(+m.bpm||120,50,220);}
    if(e.tune)for(const k of Object.keys(e.tune))if(!['light','contrast','warm','color'].includes(k)||!Number.isFinite(e.tune[k]))delete e.tune[k];else e.tune[k]=clamp(e.tune[k],-1,1);
    return e;
  }
  return {STYLES,LENGTHS,CUTS,TYPES,PLACES,SAFE,make,drop,beats,snap,going,texts,tags,draw,write,guide,lift,room,tidy,on,styled};
})();
globalThis.PROCUT=PROCUT;
if(typeof module!=='undefined')module.exports=PROCUT;
