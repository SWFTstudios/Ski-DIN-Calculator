/* What the rider says in a replay: the trick that is coming, just before it comes, and now and then a word after it.
   A finished run already knows its tricks, so `read` turns each one into words, `plan` finds room for them in the edited
   video, `draw` writes them on the picture and `makeVoice` says them. The voices are recorded once by tools/voices and
   joined here from short pieces: any words the pack knows, longest first. */
const CALLOUTS=(()=>{
  const DEG={90:'ninety',180:'one-eighty',270:'two-seventy',360:'three',450:'four-fifty',540:'five',630:'six-thirty',720:'seven',810:'eight-ten',900:'nine',1080:'ten',1260:'twelve',1440:'fourteen',1620:'sixteen',1800:'eighteen'};
  const GRABS={'Screamin’ seaman':'screaming seaman'};
  // Openers that end in "a" need a trick that can follow "a".
  const OPEN=['alright','okay','watch this','here we go','next one','yo, check it','alright, dropping'], OPEN_A=['going for a','i\'m about to do a','gonna try a','let\'s get a','alright, gonna send a','about to hit a'];
  const GOOD=['yeah!','let\'s go!','woo!','stomped it!','oh, that felt good','got it!','yes!'], BAD=['oh no!','ah!','ow, okay','i\'m good, i\'m good'], EFFORT=['hup!','hah!','huh!'];
  const VOICES=[['rowan','Rowan'],['skye','Skye'],['marlo','Marlo'],['june','June'],['cass','Cass'],['dex','Dex'],['elombe','Elombe']];
  // Voices that can also yell and whisper. Each way of talking is a pack of its own. "Mix" yells for the big ones, and whispers now and then before a rail.
  const WAYS={elombe:['yell','whisper']}, TONES=[['mix','Mix'],['talk','Talking'],['yell','Yelling'],['whisper','Whispering']];
  const tone=(c,i,id,mode='mix',seed='')=>!WAYS[id]?'':mode!=='mix'?(WAYS[id].includes(mode)?mode:''):/\b(?:seven|nine|ten|twelve|fourteen|sixteen|eighteen|double|triple|quad)\b/.test(c.say)?'yell':c.rail&&dice(seed,i+.2)<.3?'whisper':'';
  const grabWord=g=>(GRABS[g]||g).toLowerCase(), isDeg=/^(?:(Switch) )?(?:(Left|Right) )?(?:(.+?) )?(\d+)°$/;
  /* One piece of a trick's name, as [words to say, words to read]. o: {board, goofy, side}; `side` is the way you turned onto a rail. */
  function part(s,o,i,rail){
    let m;const hand=(left,sw)=>o.board?(left!==!!o.goofy)!==sw?'frontside':'backside':left?'left':'right';
    if(s==='Ride-on'||/^(Clean|Heavy) landing/.test(s))return null;
    if(s==='Air to fakie')return ['air to fakie',s];
    if(m=/^(Tweaked )?(.+?)( to .+)$/.exec(s)){const all=s.split(' to ').map(g=>g.replace('Tweaked ',''));return [all.map((g,k)=>(k?'to ':'')+grabWord(g)).join(', '),all.join(' to '),'grab'];}
    if(/^270° off$/.test(s))return null; // the second half of a K-Fed
    if(m=/^(?:(Left|Right) )?(Pretzel )?(\d+)° off$/.exec(s))return [(m[2]?'pretzel ':'')+(DEG[m[3]]==='three'?'three-sixty':DEG[m[3]])+' out',(m[2]?'Pretzel ':'')+m[3]+' out'];
    if(m=/^(\d+)° swap$/.exec(s))return [(+m[1]===360?'three-sixty':DEG[m[1]])+' swap',m[1]+' swap'];
    if(m=/^(Switch )?(Frontside |Backside )?(?:Left |Right )?(\d+)° on$/.exec(s)){const n=+m[3]===360?'three-sixty':DEG[m[3]];return [((m[1]||'')+(m[2]||'')).toLowerCase()+n+' on',(m[1]||'')+(m[2]||'')+m[3]+' on'];}
    if(m=/^(Switch )?(Frontside |Backside )?(50-50|Railslide|Boardslide|Lipslide)$/.exec(s)){
      const w={'50-50':'fifty-fifty',Railslide:'rail slide',Boardslide:'board slide',Lipslide:'lip slide'}[m[3]], side=!o.board&&!m[2]&&/^(Rail|Lip)/.test(m[3])&&o.side?(o.side>0?'left side ':'right side '):'';
      return [((m[1]||'')+(m[2]||'')).toLowerCase()+side+w,(m[1]||'')+(m[2]||'')+(side&&side[0].toUpperCase()+side.slice(1))+m[3]];
    }
    if(m=/^(Nose|Tail) butter(?: (\d+)°)?$/.exec(s)||/^(Butter) (\d+)°$/.exec(s)){const b=m[1]==='Butter'?'butter':m[1].toLowerCase()+' butter';return [b+(m[2]?' '+(+m[2]===360?'three-sixty':DEG[m[2]]):''),s.replace('°','')];}
    if(/^Alley-oop /.test(s)){const r=part(s.slice(10),o,i,rail);return r&&['alley-oop, '+r[0],'Alley-oop '+r[1]];}
    if(m=isDeg.exec(s)){
      const way=(m[1]?'switch ':'')+(m[2]?hand(m[2]==='Left',!!m[1]):''), style=(m[3]||'').toLowerCase(), n=DEG[m[4]];if(!n)return null;
      return [way+(style?', '+style:'')+' '+n,(m[1]?'Switch ':'')+(m[2]?way.replace('switch ','').replace(/^./,c=>c.toUpperCase())+' ':'')+(style?style+' ':'')+m[4]];
    }
    if(/flip$|swap$|press$|air$/i.test(s))return [s.toLowerCase(),s];
    if(/^K-Fed/.test(s))return ['k-fed','K-Fed'];
    if(s==='Locked in')return null; // praise for the whole rail, known only at its end
    if(/^(Stump bonk|Transfer|Zero spin|One ski)$/.test(s))return [s.toLowerCase(),s];
    if(/^(Rail|Jump|Tree line|Perfect|Good|Late|Popped|Landing)/.test(s)||/\d/.test(s))return null;
    const g=s.replace('Tweaked ','');return [grabWord(g)+(i?'':' grab'),s,'grab'];
  }
  /* A name like "Switch Left 540° · Mute" as {say, text}. Nothing at all gives a plain word for what is ahead. */
  function words(name,o={}){
    const got=name.split(' · ').map((s,i,a)=>part(s,o,a.slice(0,i).some(x=>part(x,o,0,o.rail))?1:0,o.rail)).filter(Boolean);
    // More than four things is a mouthful. Nobody says all of it.
    if(got.length>4)got.splice(3,got.length-4);
    if(!got.length)return o.rail?{say:'hitting this rail',text:'Rail',plain:true}:{say:'just gonna air this one out',text:'Straight air',plain:true};
    return {say:got.map(g=>g[0]).join(', '),text:got.map(g=>g[1]).join(' · '),a:got[0][2]!=='grab'&&!/^(alley|air)/.test(got[0][0])};
  }
  const col=(tr,k)=>{const c=tr.cols.indexOf(k), n=tr.cols.length;return c<0?()=>tr.fixed?.[k]??0:i=>tr.data[i*n+c];};
  // A trick you didn't land has no name, but the recording shows how far round you got. That is what you were going for.
  function tried(tr,t,o){
    const time=tr.time, yaw=col(tr,'yaw'), pitch=col(tr,'pitch'), heading=col(tr,'heading');let a=0;while(a<time.length-1&&time[a]<t.off+.03)a++;let b=a;while(b<time.length-1&&time[b+1]<t.land-.04)b++;
    if(Math.abs(pitch(b)-pitch(a))>3.6)return '';
    const turn=yaw(b)-yaw(a), n=Math.round((Math.abs(turn)*180/Math.PI+70)/180)*180, held={};
    for(const c of tr.cols)if(c.startsWith('holds.')){const f=col(tr,c);for(let i=a;i<=b;i++)if(f(i)>.5)held[c.slice(6)]=(held[c.slice(6)]||0)+1;}
    const grab=Object.entries(held).sort((x,y)=>y[1]-x[1])[0]?.[0];
    return [n&&Math.abs(turn)>.9?(Math.cos(heading(a))<0?'Switch ':'')+(turn>0?'Left ':'Right ')+n+'°':'',grab&&o.grab?.(o.board,grab)?.name||''].filter(Boolean).join(' · ');
  }
  /* The tricks of a take, as things to call out. `tricks` is what W.film() found: {off, land, rail, name}, in seconds of the ride. */
  function read(take,tricks,grab){
    const tr=take.me, board=take.rider?.sport==='board', yaw=col(tr,'yaw'), down=col(tr,'down'), at=s=>{let lo=0,hi=tr.time.length-1;while(lo<hi){const m=(lo+hi+1)>>1;if(tr.time[m]<=s)lo=m;else hi=m-1;}return lo;};
    return tricks.map(t=>{
      const o={board,goofy:!!take.rider?.goofy,rail:t.rail,grab}, named=!/^(Rail|Jump)$/.test(t.name);
      if(t.rail){const from=yaw(at(t.off-.05)), on=yaw(at(t.off+(t.land-t.off)*.45)), d=on-from;o.side=Math.abs(d)>.6?Math.sign(d):0;}
      let fell=false;for(let i=at(t.land-.1);i<tr.time.length&&tr.time[i]<t.land+.7;i++)if(down(i)>.3)fell=true;
      return {off:t.off,land:t.land,rail:!!t.rail,fell,...words(named?t.name:t.rail?'':tried(tr,t,o),o)};
    });
  }
  const dice=(seed,i)=>{let h=2166136261;for(const c of seed+':'+i)h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return ((h^h>>>15)>>>0)/4294967296;};
  // Before the voice has arrived, a guess at how long the words take.
  const guess=s=>.12+.27*s.split(/[\s-]+/).length;
  /* Where everything goes in the finished video. `when(src)` is EDIT.when: seconds into the video, or nothing if it was cut out.
     A trick that is shown twice is only called the first time. Gives [{at, end, say, text, from, to}], in order; `say` can be empty. */
  function plan(calls,{when,total,seed='',length=guess}){
    const list=calls.map((c,i)=>({c,i,T:when(c.off)})).filter(x=>x.T!=null).sort((a,b)=>a.T-b.T), out=[];let free=0,last='';
    for(const {c,i,T} of list){
      const pool=c.a?[...OPEN_A,...OPEN]:OPEN, how=c.how||'', bare=length(c.say,how), k=Math.floor(dice(seed,i)*pool.length), open=pool[k]===last?pool[(k+1)%pool.length]:pool[k];
      const lead=length(open,how)+(OPEN_A.includes(open)?0:.12);let at=T-.22-lead-bare, say='';
      if(at>=free&&!c.plain)say=open+(OPEN_A.includes(open)?' ':', ')+c.say;
      else if((at=T-.22-bare)>=free)say=c.plain&&dice(seed,i+.3)<.5?'':c.say;
      else if((at=free)+bare<T+.3)say=c.say; // tight: the last word leaves with you off the lip
      if(say&&say!==c.say)last=open;
      const end=say?at+(say===c.say?bare:lead+bare):0, from=Math.max(0,say?at:Math.max(out.at(-1)?.to??0,T-1.1));
      out.push({how,at:say?at:from,end:end||from,say,text:c.text,from,to:Math.min(total,Math.max(T+.25,from+.9)),i});
      if(say)free=end+.3;
    }
    // Then the noises, where nobody is talking.
    const quiet=(at,s,n)=>at>=0&&at+n<=total&&!out.some(o=>o.say&&at<o.end+.12&&at+n>o.at-.15);
    for(const {c,i,T} of list){
      const how=c.after??c.how??'', put=(at,s)=>{const n=length(s,how);if(quiet(at,s,n))out.push({how,at,end:at+n,say:s,text:'',from:0,to:0,i});};
      if(!c.plain&&dice(seed,i+.5)<.55)put(T+.02,EFFORT[Math.floor(dice(seed,i+.6)*EFFORT.length)]);
      const L=when(c.land);if(L==null||L<T)continue;
      if(c.fell)put(L+.1,BAD[Math.floor(dice(seed,i+.7)*BAD.length)]);else if(!c.plain&&dice(seed,i+.8)<.45)put(L+.35,GOOD[Math.floor(dice(seed,i+.9)*GOOD.length)]);
    }
    return out.sort((a,b)=>a.at-b.at);
  }
  // Every line `plan` could choose for these tricks.
  const every=calls=>[...calls.flatMap(c=>[c.say,...OPEN.map(o=>o+', '+c.say),...(c.a?OPEN_A.map(o=>o+' '+c.say):[])]),...OPEN,...OPEN_A,...GOOD,...BAD,...EFFORT];
  /* The words of the call, low in the picture like a subtitle, above the speed. */
  function draw(g,w,h,list,t){
    const c=list.findLast(c=>c.text&&t>=c.from&&t<c.to);if(!c)return;
    const u=Math.min(w,h)/100, a=Math.min(1,(t-c.from)/.12+.01,(c.to-t)/.18), pop=1+.12*Math.max(0,1-(t-c.from)/.16);
    let size=u*7*pop;const s=c.text.toUpperCase();g.save();g.globalAlpha=Math.max(0,a);g.textAlign='center';g.textBaseline='alphabetic';g.font=`800 ${size}px Archivo, system-ui, sans-serif`;
    const wide=g.measureText(s).width;if(wide>w*.88)g.font=`800 ${size*=w*.88/wide}px Archivo, system-ui, sans-serif`;
    g.lineJoin='round';g.lineWidth=size*.2;g.strokeStyle='#14181b';g.fillStyle='#fff';g.shadowColor='transparent';g.strokeText(s,w/2,h-u*25);g.fillText(s,w/2,h-u*25);g.restore();
  }
  // The fewest pieces that say it. `has` tells whether the pack knows some words. A piece it doesn't know is left out.
  function pieces(say,has){
    const w=say.replace(/,/g,'').split(' '), out=[];
    for(let i=0;i<w.length;){let n=w.length-i;while(n&&!has(w.slice(i,i+n).join(' ')))n--;if(n)out.push(w.slice(i,i+n).join(' '));i+=n||1;}
    return out;
  }
  /* ---------- the sound ---------- */
  // A pack is a small list of where each piece is, and then the pieces, each an MP3 of its own. A film says about ten things out of
  // hundreds, so only the list and those pieces are fetched, unless a server sends the whole file anyway.
  const LIST=16384;
  async function openPack(url){
    const part=async(from,to)=>{const r=await fetch(url,{headers:{range:`bytes=${from}-${to-1}`}});if(!r.ok)throw new Error('voice '+r.status);const b=await r.arrayBuffer();return r.status===206?{b,from}:{b,from:0,all:true};};
    let head=await part(0,LIST);const n=new DataView(head.b).getUint32(0);if(!head.all&&4+n>LIST)head=await part(0,4+n);
    const at=JSON.parse(new TextDecoder().decode(new Uint8Array(head.b,4,n)));
    return {has:k=>k in at,async bytes(k){const a=4+n+at[k][0], z=a+at[k][1], p=head.all||z<=head.b.byteLength?head:await part(a,z);return p.b.slice(a-p.from,z-p.from);}};
  }
  // The small microphone on a helmet: no lows, a bit hard, and always about as loud.
  function mic(ctx,out){
    const f=(type,frequency,gain=0,Q=.7)=>Object.assign(ctx.createBiquadFilter(),{type}), low=f('highpass'), bite=f('peaking'), top=f('lowpass'), hold=ctx.createDynamicsCompressor(), g=ctx.createGain();
    low.frequency.value=170;bite.frequency.value=2600;bite.gain.value=4;top.frequency.value=9500;hold.threshold.value=-22;hold.ratio.value=4;hold.attack.value=.004;hold.release.value=.12;g.gain.value=1.5;
    low.connect(bite);bite.connect(top);top.connect(hold);hold.connect(g);g.connect(out);return low;
  }
  const JOIN=.035, COMMA=.11;
  function makeVoice(){
    const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext, packs=new Map(), sounds=new Map();let ctx=null, bus=null, on=[], was=null, hill=null;
    const pack=id=>{if(!packs.has(id)){const p=openPack(`/media/voice-${id}-1.bin`);packs.set(id,p);p.catch(()=>packs.delete(id));}return packs.get(id);};
    // Cut the silence an MP3 starts and ends with, so pieces sit against each other the way they were spoken.
    async function sound(id,k){
      const key=id+'/'+k;if(sounds.has(key))return sounds.get(key);
      const b=await new (globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext)(1,1,24000).decodeAudioData(await (await pack(id)).bytes(k)), d=b.getChannelData(0);let a=0,z=d.length-1;while(a<z&&Math.abs(d[a])<.012)a++;while(z>a&&Math.abs(d[z])<.008)z--;
      const s={b,from:a/b.sampleRate,len:Math.max(.05,(z-a)/b.sampleRate)};sounds.set(key,s);return s;
    }
    // Everything a list of lines needs, decoded. Gives back how long each takes.
    async function ready(id,lines,ways=['']){
      const made=new Map();
      for(const how of new Set(ways)){const from=how?id+'-'+how:id, p=await pack(from);await Promise.all([...new Set([...new Set(lines)].flatMap(say=>say.split(', ').flatMap(x=>pieces(x,p.has))))].map(k=>sound(from,k)));for(const say of new Set(lines)){let at=0;const seq=[];for(const [i,part] of say.split(', ').entries()){if(i)at+=COMMA-JOIN;for(const k of pieces(part,p.has)){const s=await sound(from,k);seq.push([at,s]);at+=s.len+JOIN;}}made.set(how+'/'+say,{seq,len:Math.max(.05,at-JOIN)});}}
      return {length:(s,how='')=>made.get(how+'/'+s)?.len??guess(s),get:(s,how='')=>made.get(how+'/'+s)};
    }
    function say(c,to,line,at,skip=0){
      if(!line)return [];
      return line.seq.filter(([s,x])=>s+x.len>skip).map(([s,x])=>{const n=c.createBufferSource(), cut=Math.max(0,skip-s);n.buffer=x.b;n.connect(to);n.start(at+Math.max(0,s-skip),x.from+cut,x.len-cut);return n;});
    }
    const hush=()=>{for(const n of on)try{n.stop();}catch{}on=[];was=null;};
    return {
      ready, hush,
      // From a tap: browsers only let sound start from one. "ambient" lets music from another app keep playing.
      wake(){if(!Ctx)return;if(!ctx){ctx=new Ctx();bus=mic(ctx,ctx.destination);}try{if(navigator.audioSession)navigator.audioSession.type='ambient';}catch{}if(ctx.state!=='running')ctx.resume().catch(()=>{});},
      // Once a picture while the preview plays. A jump in time says nothing until the next line starts.
      tick(t,list,lines){
        if(!ctx||!lines)return;if(was===null||t<was||t-was>.6){if(was!==null)hush();was=t-.05;}
        for(const c of list)if(c.say&&c.at>was&&c.at<=t)on.push(...say(ctx,bus,lines.get(c.say,c.how),ctx.currentTime+.01));
        was=t;
      },
      taste(lines,s,how){this.wake();hush();if(ctx)on=say(ctx,bus,lines.get(s,how),ctx.currentTime+.03);},
      // The same lines laid into a sound that is made all at once, for a saved video.
      lay(c,out,list,lines){const to=mic(c,out);for(const x of list)if(x.say)say(c,to,lines.get(x.say,x.how),Math.max(0,x.at));},
      // The hill around you while the preview plays: call it once a picture, with whether it should be heard. `hillFor` lays it under a saved video.
      hill(want){
        if(!ctx||want===!!hill)return;if(!want){hill.stop?.();hill=null;return;}
        const mine=hill={};import('./air.js').then(async A=>{const b=await A.airBuffer(ctx,'outside');if(b&&hill===mine)Object.assign(mine,A.air(ctx,ctx.destination,b,'outside'));}).catch(()=>{});
      },
      async hillFor(){const A=await import('./air.js'), C=globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext, b=await A.airBuffer(new C(1,1,48000),'outside');return (c,out,over)=>{if(b)A.air(c,out,b,'outside',{at:0,gain:.6}).stop(Math.max(0,over-.3));};}
    };
  }
  /* Everything a voice has to be able to say. tools/voices records exactly this list. */
  function script(grabs){
    const out=new Set([...OPEN,...OPEN_A,...GOOD,...BAD,...EFFORT].flatMap(s=>s.split(', '))), add=(...a)=>a.forEach(s=>out.add(s)), spins=[180,360,540,720,900,1080,1260,1440].map(n=>DEG[n]);
    add('hitting this rail','just gonna air this one out','alley-oop','air to fakie','straight air','switch straight air','k-fed','front swap','blind swap','three-sixty swap','five swap','nose press','tail press');
    for(const sw of ['','switch ']){
      for(const w of ['left','right','frontside','backside']){add(sw+w);for(const n of spins)add(sw+w+' '+n);}
      for(const w of ['frontside','backside'])add(sw+w+' air');
      for(const w of ['','frontside ','backside ']){add(sw+w+'fifty-fifty',sw+w+'board slide',sw+w+'lip slide');for(const n of ['one-eighty','two-seventy','three-sixty','four-fifty'])add(sw+w+n+' on');}
      for(const w of ['left side ','right side ',''])add(sw+w+'rail slide',sw+w+'lip slide');
      for(const f of ['backflip','front flip','double backflip','double front flip','triple backflip','triple front flip'])add(sw+f);
    }
    for(const s of ['cork','bio','rodeo','flatspin','misty'])for(const n of [540,720,900,1080])add(s+' '+DEG[n]);
    for(const s of ['double cork','double misty'])for(const n of [900,1080,1260,1440])add(s+' '+DEG[n]);
    add('switch','cork','bio','rodeo','flatspin','misty','double cork','double misty','double rodeo','triple cork','triple misty','triple rodeo','quad cork','quad misty');for(const n of Object.values(DEG))add(n);
    for(const n of ['ninety','one-eighty','two-seventy','three-sixty','four-fifty','six-thirty'])add(n+' out');for(const n of ['two-seventy','three-sixty','four-fifty'])add('pretzel '+n+' out');
    for(const b of ['butter','nose butter','tail butter'])for(const n of ['',' ninety',' one-eighty',' two-seventy',' three-sixty',' five'])add(b+n);
    for(const g of grabs.map(grabWord))add(g,g+' grab','to '+g);
    // Names that came later go last, so the lines already recorded keep their numbers.
    for(const f of ['underflip','double underflip','triple underflip','quad underflip'])add(f);for(const n of [540,720,900,1080])add('underflip '+DEG[n]);for(const n of [900,1080,1260,1440])add('double underflip '+DEG[n]);
    add('stump bonk','transfer','zero spin','one ski');
    return [...out].map(s=>s.replace(/,/g,''));
  }
  return {VOICES,WAYS,TONES,tone,words,read,plan,every,draw,pieces,script,makeVoice,openPack,guess};
})();
if(typeof module!=='undefined')module.exports=CALLOUTS;
