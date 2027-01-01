/* Music for your films. Every track is worked out here from numbers, so it is ours: no download, nothing to clear, and nobody takes your
   video down for it. Your own song works too: `listen` finds its beat and the moment it goes off.
   A track is two loops of four bars, `calm` and `full`, and a few single sounds. `lay` puts them against a film so the full part starts
   exactly at the drop, and the same call plays the preview and goes into the saved video. */
const SOUNDTRACK=(()=>{
  const R=44100, TAU=Math.PI*2, hz=m=>440*2**((m-69)/12);
  const LIST={
    send:{name:'Full send',about:'Hard drums, big bass',bpm:150,bars:2}, neon:{name:'Night lap',about:'Driving, electronic',bpm:124,bars:1},
    light:{name:'First light',about:'Wide and slow, for big views',bpm:84,bars:1}, cord:{name:'Corduroy',about:'Laid back, dusty',bpm:88,bars:1}, steel:{name:'Cold steel',about:'Fast breaks, for rails',bpm:170,bars:2}
  };
  const OWN=k=>typeof k==='string'&&k.startsWith('own:'), has=k=>Object.hasOwn(LIST,k||'');
  /* The same numbers every time, so a saved film sounds like its preview. */
  const noise=seed=>()=>(seed=Math.imul(seed,48271)%2147483647)/2147483647;
  const buffer=s=>[new Float32Array(Math.ceil(s*R)),new Float32Array(Math.ceil(s*R))];
  // Adds a sound at a moment. What runs over the end comes round to the start, so a loop never clicks.
  function put(out,at,x,g=1,pan=0,wrap=true){
    const n=out[0].length, i=Math.round(at*R), l=g*Math.min(1,1-pan), r=g*Math.min(1,1+pan);
    for(let k=0;k<x.length;k++){let j=i+k;if(j>=n){if(!wrap)break;j%=n;}out[0][j]+=x[k]*l;out[1][j]+=x[k]*r;}
  }
  const make=(s,f)=>{const x=new Float32Array(Math.ceil(s*R));for(let i=0;i<x.length;i++)x[i]=f(i/R,i);return x;};
  // One pole each, enough to take the edge or the mud off a sound.
  const low=(x,f)=>{const a=1-Math.exp(-TAU*f/R);let y=0;for(let i=0;i<x.length;i++)x[i]=y+=a*(x[i]-y);return x;};
  const high=(x,f)=>{const a=1-Math.exp(-TAU*f/R);let y=0;for(let i=0;i<x.length;i++){y+=a*(x[i]-y);x[i]-=y;}return x;};
  const saw=p=>2*(p-Math.floor(p))-1, ends=(t,s,a=.004,z=.02)=>Math.min(1,t/a,Math.max(0,(s-t)/z));
  function kit(rnd,o={}){
    const kick=make(.42,t=>Math.tanh(1.7*Math.sin(TAU*((o.kick||46)*t+4.6*(1-Math.exp(-t/.032))))*Math.exp(-t/.14))*ends(t,.42)+(rnd()-.5)*.5*Math.exp(-t/.0025));
    const snap=high(make(.34,t=>(rnd()*2-1)*Math.exp(-t/(o.snap||.075))*ends(t,.34,.001)),700), body=make(.34,t=>Math.sin(TAU*(188*t+1.1*(1-Math.exp(-t/.02))))*Math.exp(-t/.06));
    const snare=snap.map((v,i)=>v*.8+body[i]*.6), hat=high(high(make(.07,t=>(rnd()*2-1)*Math.exp(-t/.014)),6500),6500), open=high(high(make(.3,t=>(rnd()*2-1)*Math.exp(-t/.08)*ends(t,.3)),6000),6000);
    const clap=high(make(.3,t=>(rnd()*2-1)*([0,.011,.023].reduce((n,d)=>n+(t>=d?Math.exp(-(t-d)/.006):0),0)*.6+Math.exp(-t/.07)*.7)*ends(t,.3)),1100);
    return {kick,snare,hat,open,clap};
  }
  const sub=(m,s,grit=1.4)=>make(s,t=>Math.tanh(grit*(Math.sin(TAU*hz(m)*t)+.22*Math.sin(TAU*hz(m)*2*t)))*ends(t,s,.008,.05)*.8);
  // Several saws a hair apart, with the top taken off: the wide chord under everything.
  const pad=(notes,s,f,seed)=>[0,1].map(side=>{const ds=notes.flatMap((m,i)=>[-.0042,.0042].map((d,k)=>[hz(m)*(1+d*(side?1:-1.15)),((seed+i*3+k*5+side*7)%11)/11]));return low(low(make(s,t=>{let v=0;for(const [q,p] of ds)v+=saw(q*t+p);return v/ds.length*Math.min(1,t/.25,Math.max(0,(s-t)/.5));}),f),f*1.4);});
  const bell=(m,s=1)=>make(s,t=>Math.sin(TAU*hz(m)*t+1.7*Math.exp(-t/.07)*Math.sin(TAU*hz(m)*2*t))*Math.exp(-t/(s*.26))*ends(t,s));
  const pluck=(m,s=.5,f=1800)=>low(make(s,t=>(saw(hz(m)*t)+saw(hz(m)*1.006*t+.3))*.5*Math.exp(-t/(s*.3))*ends(t,s)),f);
  // A room made of a few echoes. It wraps round like everything else.
  function room(out,g,times=[.031,.047,.083,.127,.191,.283]){const n=out[0].length, src=out.map(x=>x.slice());times.forEach((d,k)=>{const o=Math.round(d*R), v=g*.72**k;for(let i=0;i<n;i++){const j=(i+o)%n;out[k%2][j]+=src[1-k%2][i]*v;}});}
  const echo=(out,s,g)=>{const n=out[0].length, o=Math.round(s*R), src=out.map(x=>x.slice());for(let k=1,v=g;k<4;k++,v*=g)for(let i=0;i<n;i++)out[k%2][(i+o*k)%n]+=src[1-k%2][i]*v;};
  function duck(out,hits,depth,back){const n=out[0].length;for(const h of hits){const a=Math.round(h*R), m=Math.round(back*3*R);for(let k=0;k<m;k++){const v=1-depth*Math.exp(-k/R/back), j=(a+k)%n;out[0][j]*=v;out[1][j]*=v;}}}
  const mixIn=(out,x,g=1)=>{for(const c of [0,1])for(let i=0;i<out[c].length;i++)out[c][i]+=x[c][i]*g;};
  // Every track ends up as loud as the next: the full part sits at the same level, the calm one well under it.
  function level(out,want){let s=0;for(const x of out)for(let i=0;i<x.length;i+=3)s+=x[i]*x[i];const g=want/Math.sqrt(s/(out[0].length*2/3)||1);for(const x of out)for(let i=0;i<x.length;i++)x[i]=Math.tanh(x[i]*g*1.05)*.95;return out;}

  // Chords of each bar, the bass under them and a tune of eight steps a bar (0 is a rest), all written for this.
  const SCORE={
    send:{chords:[[57,60,64],[57,60,64],[53,57,60],[55,59,62]],bass:[33,33,29,31],tune:[69,0,72,71,0,69,64,0, 69,0,72,76,0,74,72,0, 69,0,72,71,0,69,65,0, 71,0,74,71,0,67,68,0]},
    neon:{chords:[[57,60,64,67],[53,57,60,64],[60,64,67,71],[55,59,62,66]],bass:[33,29,36,31],tune:[76,72,69,72,76,72,79,72, 77,72,69,72,77,72,81,72, 76,71,67,71,76,71,79,71, 74,71,67,71,74,71,78,71]},
    light:{chords:[[50,57,62,66],[47,54,62,66],[43,55,62,69],[45,57,61,64]],bass:[38,35,31,33],tune:[74,0,0,78,0,0,81,0, 78,0,0,74,0,0,73,0, 74,0,0,79,0,0,83,0, 81,0,0,76,0,0,73,0]},
    cord:{chords:[[53,57,60,64],[52,55,59,62],[50,53,57,60],[48,52,55,59]],bass:[29,28,26,24],tune:[72,0,69,0,0,67,64,0, 71,0,67,0,0,64,62,0, 69,0,65,0,0,64,60,0, 67,0,64,0,0,62,59,0]},
    steel:{chords:[[52,59,64,67],[52,59,64,67],[48,55,60,64],[50,57,62,66]],bass:[28,28,24,26],tune:[76,0,0,79,0,0,83,0, 0,0,79,0,76,0,74,0, 76,0,0,79,0,0,84,0, 0,0,81,0,78,0,74,0]}
  };
  // Where the drums go in one bar, in beats: k kick, s snare, h hat, o open hat.
  const DRUMS={
    send:b=>({k:b%2?[0,.75,2.5]:[0,1.5,2.75],s:[2],h:[0,.5,1,1.5,2,2.5,3,...(b%2?[3.25,3.5,3.625,3.75,3.875]:[3.333,3.667])],o:b===3?[3.5]:[]}),
    neon:b=>({k:[0,1,2,3],s:[1,3],h:[.25,.75,1.25,1.75,2.25,2.75,3.25,3.75],o:[.5,1.5,2.5,3.5]}),
    light:b=>({k:[0,2.5],s:b===3?[2,3,3.5]:[2],h:[1,3],o:[]}),
    cord:b=>({k:b%2?[0,1.75,2.5]:[0,2.58],s:[1,3],h:[0,.58,1,1.58,2,2.58,3,3.58],o:b===3?[3.58]:[]}),
    steel:b=>({k:b%2?[0,2.5]:[0,1.5,2.5],s:b===3?[1,2.25,3,3.5]:[1,3],h:[0,.5,1,1.5,2,2.5,3,3.5],o:b%2?[3.5]:[]})
  };
  const rest=()=>new Promise(ok=>setTimeout(ok,0));
  async function compose(id){
    const T=LIST[id], S=SCORE[id], b=60/T.bpm, bar=b*4, len=bar*4, rnd=noise(7+id.length*131+T.bpm), K=kit(rnd,{send:{kick:42,snap:.1},light:{kick:38,snap:.16},cord:{kick:50,snap:.05},steel:{kick:54,snap:.055},neon:{kick:48}}[id]);
    const calm=buffer(len), full=buffer(len), drums=buffer(len), bass=buffer(len), air=buffer(len), tune=buffer(len), kicks=[];
    for(let n=0;n<4;n++){
      const at=n*bar, c=S.chords[n], P=pad(c,bar+.5,{send:620,neon:1500,light:1100,cord:700,steel:900}[id],n);for(const side of [0,1])put(air,at,P[side],.5,side?1:-1);
      for(let i=0;i<8;i++){const m=S.tune[n*8+i];if(!m)continue;const x={send:()=>bell(m,.55),neon:()=>pluck(m-12,.32,2600),light:()=>bell(m-12,2.2),cord:()=>bell(m-12,.9),steel:()=>pluck(m,.5,3200)}[id]();put(tune,at+i*b/2+(id==='cord'&&i%2?.04:0),x,.3,(i%4-1.5)*.24);}
      const D=DRUMS[id](n);for(const k of D.k){put(drums,at+k*b,K.kick,.95);kicks.push(at+k*b);}
      for(const k of D.s){put(drums,at+k*b,id==='neon'?K.clap:K.snare,.62);if(id==='send'||id==='light')put(drums,at+k*b,K.clap,.3);}
      D.h.forEach((k,i)=>put(drums,at+k*b,K.hat,(i%2?.2:.3)*(id==='light'?.6:1),.18));for(const k of D.o)put(drums,at+k*b,K.open,.2,-.15);
      const m=S.bass[n];
      if(id==='neon')for(let i=0;i<8;i++)put(bass,at+(i+.5)*b/2,sub(m+(i%4===3?12:0),b*.42,2.2),.5);
      else if(id==='steel'){for(const [k,d,u] of [[0,1.4,0],[1.5,.9,0],[2.5,1,12],[3.5,.5,7]]){const q=hz(m+u), s=d*b, x=low(make(s,t=>Math.tanh(1.8*(saw(q*t)*.6+saw(q*1.012*t+.4)*.6))*ends(t,s,.01,.04)),420);put(bass,at+k*b,x,.55);put(bass,at+k*b,sub(m+u,s),.4);}}
      else for(const [k,d] of {send:[[0,1.4],[1.5,1.15],[2.75,1.2]],light:[[0,2.4],[2.5,1.4]],cord:[[0,1.5],[1.75,.7],[2.58,1.3]]}[id])put(bass,at+k*b,sub(m+(m<29?12:0),d*b,id==='send'?2.4:1.3),.55);
      await rest();
    }
    if(id==='send'||id==='neon'||id==='steel')echo(tune,b*.75,.38);else echo(tune,b*1.5,.3);room(tune,.3);room(air,.35);await rest();
    mixIn(calm,air,.9);mixIn(calm,tune,.8);for(const x of calm)if(id!=='light')low(x,2600); // the calm part sounds as if it came from the next room
    duck(air,kicks,.6,b*.28);duck(bass,kicks,.45,.06);
    mixIn(full,drums);mixIn(full,bass);mixIn(full,air,id==='light'?1:.62);mixIn(full,tune,.8);room(drums,.06);
    // Snow-dry noise that climbs for a bar, the boom at the drop, and the last hit of the film.
    const up=high(make(bar,t=>(rnd()*2-1)*(t/bar)**2.2*(.6+.4*Math.cos(TAU*t/b*(t>bar/2?4:2)))*ends(t,bar,.01,.01)),900), rise=[up,up.slice()];
    const s=2.6, boom=make(s,t=>Math.sin(TAU*(34*t+5*(1-Math.exp(-t/.07))))*Math.exp(-t/.55)*ends(t,s,.002,.3)), wash=high(make(s,t=>(rnd()*2-1)*Math.exp(-t/.5)*ends(t,s,.001,.4)),2400);
    const hit=[0,1].map(side=>boom.map((v,i)=>v*.75+wash[(i+side*211)%wash.length]*.22));
    return {id,beat:b,bar,calm:level(calm,.075),full:level(full,.2),rise:level(rise,.07),hit:hit.map(x=>x.map(v=>v*.62))};
  }
  const made=new Map();
  const parts=id=>{if(!made.has(id)){const p=compose(id);made.set(id,p);p.catch(()=>made.delete(id));if(made.size>3)made.delete(made.keys().next().value);}return made.get(id);};

  /* ---------- your own song ---------- */
  /* The beat of a recording: how fast, where the first one falls, and where it goes off. Counts how much louder each hundredth of a second is
     than the one before, the low end above all because that is where the kick is, then tries every tempo and keeps the one most of those jumps agree with. */
  function listen(x,rate){
    const H=100, hop=Math.floor(rate/H), n=Math.floor(x.length/hop), jump=new Float32Array(n), loud=new Float32Array(n);let was=0, y=0;const a=1-Math.exp(-TAU*160/rate);
    for(let i=0;i<n;i++){let lo=0,all=0;for(let k=i*hop,z=k+hop;k<z;k+=2){y+=a*(x[k]-y);lo+=y*y;all+=x[k]*x[k];}const e=Math.sqrt(lo)+.18*Math.sqrt(all);if(i)jump[i]=Math.max(0,e-was);was=e;loud[i]=all;}
    const mean=jump.reduce((s,v)=>s+v,0)/n||1;for(let i=0;i<n;i++)jump[i]=Math.min(8,jump[i]/mean);
    const m=Math.min(n,H*90), score=(p,o)=>{let s=0,c=0;for(let t=o;t<m-1;t+=p){const i=Math.floor(t), f=t-i;s+=Math.max(jump[i]*(1-f)+jump[i+1]*f,.6*(jump[i+1]||0),.6*(jump[i-1]||0));c++;}return s/Math.max(1,c);};
    let best={s:-1};for(let bpm=70;bpm<=180;bpm+=.5){const p=H*60/bpm;let top=0,at=0;for(let o=0;o<p;o+=1){const s=score(p,o);if(s>top){top=s;at=o;}}const s=top*(1-.0016*Math.abs(bpm-118));if(s>best.s)best={s,bpm,p,at};}
    // A hair finer, or a long song walks away from the cuts.
    for(let pass=0,step=.1;pass<3;pass++,step/=3){const {bpm,at}=best;for(let d=-4;d<=4;d++)for(let o=-2;o<=2;o+=.5){const q=bpm+d*step, p=H*60/q, s=score(p,Math.max(0,at+o))*(1-.0016*Math.abs(q-118));if(s>best.s)best={s,bpm:q,p,at:Math.max(0,at+o)};}}
    // It goes off on the beat where the eight beats after are the most louder than the eight before, and then stay that way.
    const beats=Math.floor((n-best.at)/best.p), sum=i=>{let s=0,a=Math.round(best.at+i*best.p), z=Math.min(n,Math.round(a+best.p));for(let k=a;k<z;k++)s+=loud[k];return s;}, e=Array.from({length:beats},(_,i)=>sum(i));let drop=0, gain=0;
    const far=Math.min(beats-8,Math.floor(H*100/best.p));for(let i=8;i<far;i++){let p=0,q=0;for(let k=0;k<8;k++){p+=e[i-1-k];q+=e[i+k];}const v=(q-p)/Math.sqrt(q+p+1e-6)*(i%4===0?1.06:1);if(v>gain){gain=v;drop=i;}}
    return {bpm:+best.bpm.toFixed(2),first:best.at/H,drop:+((best.at+drop*best.p)/H).toFixed(3)};
  }
  const SONGS=(()=>{let db;const open=()=>db||=new Promise((ok,no)=>{const r=indexedDB.open('laps-songs',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>{db=null;no(r.error);};});
    const run=async(mode,f)=>{const d=await open();return new Promise((ok,no)=>{const t=d.transaction('songs',mode), q=f(t.objectStore('songs'));t.oncomplete=()=>ok(q?.result);t.onerror=t.onabort=()=>no(t.error||new Error('storage'));});};
    return {get:id=>run('readonly',s=>s.get(id)),all:async()=>(await run('readonly',s=>s.getAll())).map(({id,name,bpm,drop})=>({id,name,bpm,drop})),put:x=>run('readwrite',s=>s.put(x)),remove:id=>run('readwrite',s=>s.delete(id))};})();
  const Off=()=>globalThis.OfflineAudioContext||globalThis.webkitOfflineAudioContext, decoded=new Map();
  const decode=async bytes=>new (Off())(2,1,R).decodeAudioData(bytes.slice(0));
  /* Keeps a song you picked on this device. Gives {id, name, bpm, drop}. */
  async function add(file){
    const bytes=await file.arrayBuffer(), b=await decode(bytes), l=b.getChannelData(0), r=b.numberOfChannels>1?b.getChannelData(1):l, x=new Float32Array(l.length);for(let i=0;i<x.length;i++)x[i]=(l[i]+r[i])/2;
    const song={id:'own:'+crypto.randomUUID().slice(0,8),name:(file.name||'My song').replace(/\.\w+$/,'').slice(0,40),...listen(x,b.sampleRate)};
    decoded.set(song.id,{...song,b});await SONGS.put({...song,bytes}).catch(()=>{});return {id:song.id,name:song.name,bpm:song.bpm,drop:song.drop};
  }
  /* A track ready to play: {id, beat, bar} with its sounds as AudioBuffers, which any AudioContext can use. */
  const ready_=new Map();
  function ready(m){
    const id=m?.id;if(!id||id==='none')return Promise.resolve(null);if(ready_.has(id))return ready_.get(id);
    const p=(async()=>{
      if(OWN(id)){let s=decoded.get(id);if(!s){const k=await SONGS.get(id);if(!k)return null;s={...k,b:await decode(k.bytes)};decoded.set(id,s);}return {id,own:true,beat:60/s.bpm,bar:240/s.bpm,drop:s.drop,b:s.b};}
      if(!has(id))return null;const p=await parts(id), c=new (Off())(2,1,R), buf=x=>{const b=c.createBuffer(2,x[0].length,R);x.forEach((d,i)=>b.copyToChannel(d,i));return b;};
      return {id,beat:p.beat,bar:p.bar,calm:buf(p.calm),full:buf(p.full),rise:buf(p.rise),hit:buf(p.hit)};
    })();ready_.set(id,p);p.then(x=>{if(!x)ready_.delete(id);},()=>ready_.delete(id));if(ready_.size>4)ready_.delete(ready_.keys().next().value);return p;
  }
  const tempo=m=>OWN(m?.id)?60/(m.bpm||120):has(m?.id)?60/LIST[m.id].bpm:.5;
  /* What sounds when: [which, from (seconds of the film), to, where in the sound it starts, loops]. Pure, so a test can look at it. */
  function plan(s,{drop,total}){
    if(s.own){const at=s.drop-drop;return [['b',Math.max(0,-at),total,Math.max(0,at),false]];}
    const round=s.bar*4, out=[], D=Math.max(0,Math.min(total,drop)), gap=D>s.bar?s.beat*.96:0;
    if(D>.05)out.push(['calm',0,D-gap,((-D%round)+round)%round,true]);if(D>s.bar*1.5)out.push(['rise',D-s.bar,D-gap*.5,0,false]);
    if(total-D>.05)out.push(['full',D,total,0,true]);if(D>.3)out.push(['hit',D,Math.min(total,D+2.6),0,false]);return out;
  }
  /* Starts the music `from` seconds into the film, at `at` on the clock of `ctx`. Gives back a way to stop it. */
  function lay(ctx,to,s,{drop,total,level=.8,talk=[]},from=0,at=ctx.currentTime){
    const main=ctx.createGain(), on=[];main.gain.value=level;main.connect(to);
    // It steps back while you talk.
    for(const [a,z] of talk)if(z>from){main.gain.setTargetAtTime(level*.42,at+Math.max(0,a-.1-from),.05);main.gain.setTargetAtTime(level,at+Math.max(0,z-from),.18);}
    const out=at+total-from;main.gain.setTargetAtTime(0,Math.max(at,out-.28),.08);
    for(const [k,a,z,off,loop] of plan(s,{drop,total})){
      if(z<=from)continue;const b=s[k], n=ctx.createBufferSource(), skip=Math.max(0,from-a), g=ctx.createGain(), t0=at+Math.max(0,a-from), t1=at+z-from, d=b.duration;n.buffer=b;n.loop=loop;
      let pos=off+skip;if(loop)pos%=d;else if(pos>=d)continue;
      g.gain.setValueAtTime(skip>.001?0:1,t0);if(skip>.001)g.gain.linearRampToValueAtTime(1,t0+.02);g.gain.setValueAtTime(1,Math.max(t0+.02,t1-.02));g.gain.linearRampToValueAtTime(0,Math.max(t0+.03,t1));
      n.connect(g);g.connect(main);n.start(t0,pos);n.stop(Math.max(t0+.03,t1)+.01);on.push(n);
    }
    return {stop(){for(const n of on)try{n.stop();}catch{}try{main.disconnect();}catch{}}};
  }
  /* The preview. `tick` starts the music where the film is. From then on the film follows the music (`at` is where you hear it now), because
     a picture can be skipped and nobody sees it, but a skipped beat is heard. A jump in the film starts the music again. */
  function player(){
    const Ctx=globalThis.AudioContext||globalThis.webkitAudioContext;let ctx=null, now=null, t0=0, key='';
    const hush=()=>{now?.stop();now=null;key='';}, late=()=>Math.min(.3,ctx.outputLatency||ctx.baseLatency||0);
    return {hush,at:()=>now&&ctx.state==='running'?ctx.currentTime-t0-late():null,
      wake(){if(!Ctx)return;ctx||=new Ctx();try{if(navigator.audioSession)navigator.audioSession.type='ambient';}catch{}if(ctx.state!=='running')ctx.resume().catch(()=>{});},
      tick(t,s,o){
        if(!ctx||!s||ctx.state!=='running')return;const k=s.id+'|'+o.drop.toFixed(3)+'|'+o.total.toFixed(3)+'|'+o.level;
        if(now&&k===key&&Math.abs(ctx.currentTime-t0-late()-t)<.35)return;hush();now=lay(ctx,ctx.destination,s,o,t,ctx.currentTime+.02);t0=ctx.currentTime+.02-t;key=k;
      }};
  }
  return {LIST,OWN,has,tempo,compose,listen,add,songs:()=>SONGS.all().catch(()=>[]),forget:id=>{decoded.delete(id);ready_.delete(id);return SONGS.remove(id).catch(()=>{});},ready,plan,lay,player,RATE:R};
})();
globalThis.SOUNDTRACK=SOUNDTRACK;
if(typeof module!=='undefined')module.exports=SOUNDTRACK;
