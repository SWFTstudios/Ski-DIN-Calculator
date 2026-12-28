/* Your own film: a storyboard of cards, one card for each shot, and the runs you rode for them. No screen in here (storyboard.js has that).
   A film sits next to the recorded runs and opens in the same editor. It has `parts` where a run has `me`: a part is the piece of a run that
   was kept for a card. Every part has its own stretch of the film's recording time, starting at `base`, and a new one always goes after the
   last, so a clip never has to move when a run is added or thrown away. Moments of the film are `base` plus seconds into the part. */
const FILM=(()=>{
  const GAP=10, EDGE=6, TRIES=3, MOST=12, id=()=>crypto.randomUUID().slice(0,8);
  // What a shot is about. `cut` says which piece of the run is kept: the last trick, the end of the run, or all of it.
  const IDEAS={
    trick:{name:'A trick',tip:'Land any trick you like.',cut:'trick'}, big:{name:'Biggest air',tip:'Go as big as you can.',cut:'trick'},
    grab:{name:'A grab',tip:'Hold the grab as long as you can.',cut:'trick'}, rail:{name:'A rail',tip:'Slide any rail or box.',cut:'rail'},
    cruise:{name:'Just riding',tip:'Nice easy turns.',cut:'end'}, crash:{name:'A crash',tip:'Fall, get up, laugh.',cut:'end'}, line:{name:'A whole run',tip:'Ride a line top to bottom.',cut:'all'}
  };
  const CAMS={side:'Beside you',follow:'Friend with a camera',knuckle:'Under the jump',long:'From far away',filmer:'Chase cam',mid:'Behind you',eye:'Through your eyes'};
  const BOARDS={
    tricks:{name:'Three tricks and a crash',about:'Two warm-ups, the big one, and a fall to laugh at.',cards:[['trick','side','Warm-up'],['grab','knuckle','With style'],['big','long','The big one'],['crash','follow','Oops']]},
    angles:{name:'One line, three angles',about:'Ride once. We film it from three places.',cards:[['line','side','Top of the line',[0,1/3]],['line','follow','The middle',[1/3,2/3]],['line','eye','The finish',[2/3,1]]],once:true},
    friends:{name:'Me and my friends',about:'Pass the phone. Everyone gets a shot.',cards:[['cruise','follow','Here we go'],['trick','side','First up',,'Rider 1'],['trick','knuckle','Your turn',,'Rider 2'],['trick','side','And you',,'Rider 3'],['crash','long','Bloopers',,'Anyone']]},
    blank:{name:'Blank',about:'Start with one empty card.',cards:[['trick','side','']]}
  };
  const card=([what='trick',cam='side',name='',slice,who='']=[],place={})=>({id:id(),what,cam,name,who,run:place.run||'',spot:place.spot||'',tries:[],pick:'',...(slice?{slice}:{})});
  function make(board='blank',place={},now=Date.now()){
    const b=BOARDS[board]||BOARDS.blank, cards=b.cards.map(c=>card(c,place));
    if(b.once)for(const c of cards.slice(1))c.of=cards[0].id; // ridden once, used on every card
    const film={id:crypto.randomUUID(),at:now,name:board==='blank'?'My film':b.name,cards,parts:[],length:0,marks:[],bots:[]};
    film.edit={shape:'wide',stamp:false,title:film.name,clips:cards.flatMap(c=>clips(film,c))};return film;
  }

  /* ---------- the piece of a run that is kept ---------- */
  function cropTrack(tr,from,to){
    const n=tr.time.length, w=tr.cols.length;let a=0;while(a<n-1&&tr.time[a+1]<=from)a++;let b=a;while(b<n-1&&tr.time[b]<to)b++;
    const time=tr.time.slice(a,b+1).map(t=>Math.max(0,t-from)), words=[];
    for(const [i,s] of tr.words){if(i<=a)words[0]=[0,s];else if(i<=b)words.push([i-a,s]);}
    return {cols:tr.cols,fixed:tr.fixed,data:tr.data.slice(a*w,(b+1)*w),time,words};
  }
  function crop(take,from,to){
    from=Math.max(0,from);to=Math.min(take.length,to);const me=cropTrack(take.me,from,to);
    return {run:take.run,rider:take.rider,top:take.top,...(take.guests?{guests:take.guests}:{}),...(take.air?{air:{...take.air,at:(take.air.at||0)+from,...(Number.isFinite(take.air.hour)?{hour:take.air.hour+from/120}:{})}}:{}),length:me.time.at(-1),me,bots:(take.bots||[]).map(b=>b.time.length?cropTrack(b,from,to):b),marks:(take.marks||[]).filter(m=>m.t>=from&&m.t<=to).map(m=>({...m,t:m.t-from}))};
  }
  // Which piece of a run a card would keep by itself.
  function piece(c,take,tricks){
    const cut=IDEAS[c.what]?.cut, all=[0,take.length], of=k=>[Math.max(0,k.off-1.8),Math.min(take.length,k.land+1.6)], last=(cut==='rail'?tricks.filter(k=>k.rail):tricks).at(-1)||(cut==='rail'?tricks.at(-1):null);
    return cut==='all'?all:(cut==='trick'||cut==='rail')&&last?of(last):[Math.max(0,take.length-6),take.length];
  }

  /* ---------- cards and clips ---------- */
  const find=(film,key)=>film.cards.find(c=>c.id===key), source=(film,c)=>c.of&&find(film,c.of)||c, partOf=(film,c)=>film.parts.find(p=>p.id===source(film,c).pick), number=(film,c)=>film.cards.indexOf(c)+1;
  // The words on a card that is not ridden yet. They are looked up while the film plays, so a changed card needs no new clip.
  const words=(film,key)=>{const c=find(film,key);return c?{n:'Shot '+number(film,c),name:c.name||IDEAS[c.what]?.name||'Shot',sub:[c.who,CAMS[c.cam]].filter(Boolean).join(' · ')}:{n:'',name:'Shot',sub:''};};
  function clips(film,c){
    const p=partOf(film,c);if(!p)return [{card:c.id,slate:true,from:-10,to:-7.8,rate:1,cam:'mid',look:[0,0]}];
    const [a,b]=c.slice||[0,1], from=p.base+p.from+(p.to-p.from)*a, to=p.base+p.from+(p.to-p.from)*b;
    return [{card:c.id,from,to,rate:1,cam:c.cam,look:[0,0],size:0,...(c.cam==='follow'?{filmer:{who:'buddy'}}:{})}];
  }
  // Put a card's shot into the film: where that card's clips are now, or else after the card before it.
  function place(film,c){
    const list=film.edit.clips;let i=list.findIndex(k=>k.card===c.id);film.edit.clips=list.filter(k=>k.card!==c.id);
    if(i<0){i=0;for(let n=film.cards.indexOf(c)-1;n>=0&&!i;n--)i=film.edit.clips.findLastIndex(k=>k.card===film.cards[n].id)+1;}
    film.edit.clips.splice(i,0,...clips(film,c));
  }
  const users=(film,c)=>film.cards.filter(k=>k===c||k.of===c.id);
  // What the editor reads from a film as if it were a run. Runs nothing uses any more are let go.
  function tidy(film){
    const used=new Set(film.cards.flatMap(c=>c.tries));
    film.parts=film.parts.filter(p=>used.has(p.id)||film.edit.clips.some(k=>!k.slate&&k.from>=p.base&&k.to<=p.base+p.length+1e-6));
    const last=film.parts.at(-1), first=film.parts[0];film.length=last?last.base+last.length:0;film.run=first?.run;film.rider=first?.rider;
    film.marks=film.parts.flatMap(p=>p.marks.map(m=>({...m,t:m.t+p.base})));film.at=Date.now();return film;
  }
  /* Keep a run for a card. `piece` is [from, to] in the run; a few seconds on both sides stay too, so the clip can be made longer later. */
  function keep(film,key,take,[from,to],tricks=[]){
    const c=source(film,find(film,key)), start=Math.max(0,from-EDGE), p=crop(take,start,to+EDGE);
    Object.assign(p,{id:id(),base:film.parts.length?Math.ceil(film.parts.at(-1).base+film.parts.at(-1).length+GAP):0,from:from-start,to:Math.min(p.length,to-start),
      tricks:tricks.filter(k=>k.off>=start&&k.land-start<=p.length).map(k=>({...k,off:k.off-start,land:k.land-start,best:k.best-start}))});
    film.parts.push(p);c.tries.push(p.id);c.pick=p.id;if(c.tries.length>TRIES)c.tries.splice(0,c.tries.length-TRIES);
    for(const k of users(film,c))place(film,k);tidy(film);return p;
  }
  function choose(film,key,part){const c=find(film,key);if(!c?.tries.includes(part)||c.pick===part)return false;c.pick=part;for(const k of users(film,c))place(film,k);tidy(film);return true;}
  function add(film,from){if(film.cards.length>=MOST)return null;const last=film.cards.at(-1), c=card(undefined,from||last||{});film.cards.push(c);place(film,c);tidy(film);return c;}
  function drop(film,key){
    if(film.cards.length<2)return false;const c=find(film,key);if(!c)return false;
    // Cards that used this one's run keep it: the first of them takes the run over.
    const rest=film.cards.filter(k=>k.of===key);if(rest.length){const [heir,...others]=rest;delete heir.of;heir.tries=c.tries;heir.pick=c.pick;for(const k of others)k.of=heir.id;}
    film.cards=film.cards.filter(k=>k!==c);const left=film.edit.clips.filter(k=>k.card!==key);film.edit.clips=left.length?left:clips(film,film.cards[0]);tidy(film);return true;
  }
  function move(film,key,by){
    const i=film.cards.findIndex(c=>c.id===key), j=i+by;if(i<0||j<0||j>=film.cards.length)return false;
    film.cards.splice(j,0,...film.cards.splice(i,1));const mine=film.edit.clips.filter(k=>k.card===key);if(!mine.length)return true;
    const others=film.edit.clips.filter(k=>k.card!==key);let at=0;for(let n=j-1;n>=0&&!at;n--)at=others.findLastIndex(k=>k.card===film.cards[n].id)+1;
    others.splice(at,0,...mine);film.edit.clips=others;return true;
  }
  // Change what is on a card. Another camera shows in the film at once; the rest is only the plan.
  function set(film,key,o){const c=find(film,key);if(!c)return;Object.assign(c,o);if('cam' in o)for(const k of film.edit.clips)if(k.card===key&&!k.slate){k.cam=o.cam;k.look=[0,0];if(o.cam==='follow')k.filmer||={who:'buddy'};}}
  const done=film=>film.cards.filter(c=>partOf(film,c)).length, next=film=>film.cards.find(c=>!partOf(film,c)&&!c.of);

  /* ---------- for the editor ---------- */
  const at=(film,src)=>film.parts.findLast(p=>src>=p.base-GAP/2)||film.parts[0];
  // How far a clip can be pulled out: to the ends of its own run.
  const ends=(film,c)=>{if(c.slate)return [-30,0];const p=at(film,(c.from+c.to)/2);return [p.base,p.base+p.length];};
  /* A one-tap edit on every shot of the film. `cut(clipless edit, tricks, seconds)` makes the clips for one shot as if it were a ride by itself. */
  function mix(film,edit,cut){
    const out=[];let look=null;
    for(const c of film.cards){
      const p=partOf(film,c);if(!p){out.push(...clips(film,c));continue;}
      const [whole]=clips(film,c), a=whole.from, long=whole.to-a, tricks=p.tricks.map(k=>({...k,off:k.off+p.base-a,land:k.land+p.base-a,best:k.best+p.base-a})).filter(k=>k.off>=0&&k.land<=long), e=cut({...structuredClone(edit),clips:[]},tricks,long);
      for(const k of e.clips){k.card=c.id;k.from+=a;k.to+=a;if(k.ramp)k.ramp=k.ramp.map(([t,f])=>[t+a,f]);if(k.hits)k.hits=k.hits.map(h=>({...h,t:h.t+a}));}
      look=e;out.push(...e.clips);
    }
    if(!look)return edit;for(const k of ['fx','fxAmount'])delete edit[k];Object.assign(edit,look,{clips:out,title:edit.title});return edit;
  }
  return {IDEAS,CAMS,BOARDS,MOST,make,crop,piece,find,source,partOf,number,words,clips,keep,choose,add,drop,move,set,done,next,at,ends,mix,tidy};
})();
globalThis.FILM=FILM;
if(typeof module!=='undefined')module.exports=FILM;
