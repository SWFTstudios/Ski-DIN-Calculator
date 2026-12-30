/* What your phone sounds like: rings, text chimes, buttons, the snap of a flip phone, the motor when it buzzes, and the murmur of somebody
   on the other end. All of it is made here, so there is nothing to load or license, and no melody is a real phone's.
   A note is [beat, how many semitones from A4, beats long]. `score` turns one into times and pitches, for tests and for playing. */
export const TUNES={
  brick:{bpm:168,voice:'beep',every:4.2,ring:[[0,7,.5],[.5,7,.5],[1,12,.5],[1.5,10,.5],[2,7,1],[3,5,.5],[3.5,3,.5],[4,5,.5],[4.5,7,1.5]],text:[[0,12,.4],[.6,12,.4],[1.6,19,.8]]},
  flip:{bpm:150,voice:'poly',every:4.4,ring:[[0,3,1],[0,-9,2],[.5,7,.5],[1,10,.5],[1.5,15,1],[2,-4,2],[2.5,12,.5],[3,10,.5],[3.5,7,1],[4,-2,2],[4.5,5,.5],[5,8,.5],[5.5,14,1.5]],text:[[0,10,.5],[.5,15,.5],[1,22,1.5]]},
  slide:{bpm:126,voice:'fm',every:4.6,ring:[[0,-12,.5],[.5,0,.25],[.75,3,.25],[1.5,-12,.5],[2,5,.5],[2.5,3,.5],[3,-14,.5],[3.5,-2,.25],[3.75,3,.25],[4.5,-14,.5],[5,7,.5],[5.5,10,1]],text:[[0,3,.25],[.3,10,1]]},
  droid:{bpm:112,voice:'bell',every:4.8,ring:[[0,-2,2],[.5,5,2],[1,10,2],[1.5,14,2],[2.5,12,2],[3,5,2],[3.5,9,2],[4.5,10,3]],text:[[0,5,1.5],[.35,12,2]]},
  smart:{bpm:138,voice:'wood',every:4.4,ring:[[0,-5,.5],[.5,2,.5],[.75,7,.5],[1.5,9,.5],[2,7,.5],[2.5,2,.5],[3,4,.5],[3.5,-5,.5],[4,-3,.5],[4.5,4,.5],[4.75,9,.5],[5.5,11,.5],[6,9,.5],[6.5,4,1]],text:[[0,14,.5],[.3,19,.5],[.6,26,1]]}
};
export const score=(id,what='ring')=>{const t=TUNES[id]||TUNES.smart, b=60/t.bpm;return t[what].map(([at,n,len])=>({at:at*b,hz:440*2**(n/12),len:len*b}));};
export const length=(id,what='ring')=>Math.max(...score(id,what).map(n=>n.at+n.len));
// How each person sounds when there is no recording of a line: pitch, and how fast they go.
const MURMUR={pip:[190,8.5],juno:[225,6.5],moss:[112,4.6],tuck:[128,5.8],sal:[98,5.2]};
const LEVEL={off:0,low:.45,mid:.8,high:1.1};
export function makePhoneSound({volume=()=>'mid',mode=()=>'ring',session=()=>'ambient',Ctx=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
  let ctx=null, idle=0, out=null, noise=null, ringing=null, talking=null;const level=()=>LEVEL[volume()]??LEVEL.mid;
  // Browsers only let sound start from a tap or a key. "ambient" lets music from another app play on.
  function wake(){if(!Ctx||!level())return;try{if(!ctx){ctx=new Ctx();out=ctx.createDynamicsCompressor();out.connect(ctx.destination);}if(navigator.audioSession)navigator.audioSession.type=session();}catch{}if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});rest();}
  function rest(){clearTimeout(idle);if(ctx)idle=setTimeout(()=>{if(!ringing&&!talking)ctx.suspend?.().catch(()=>{});else rest();},6000);}
  const ready=()=>{if(!ctx||!level())return false;if(ctx.state!=='running')ctx.resume().catch(()=>{});rest();return true;};
  const gain=(v,to)=>{const g=ctx.createGain();g.gain.value=v;g.connect(to);return g;};
  // Everything of one sound goes through here, so it can be stopped, and muffled when the phone is in your pocket.
  function bus(v=1,pocket=false){const g=gain(v*level(),out);if(!pocket)return {to:g,stop:()=>{g.gain.setTargetAtTime(0,ctx.currentTime,.02);setTimeout(()=>g.disconnect(),200);}};
    const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=1900;f.connect(g);return {to:f,stop:()=>{g.gain.setTargetAtTime(0,ctx.currentTime,.02);setTimeout(()=>g.disconnect(),200);}};}
  function osc(type,hz,at,len,v,to,{attack=.004,fade=.3,mod}={}){
    const o=ctx.createOscillator(), g=ctx.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(v,at+attack);g.gain.setValueAtTime(v,at+Math.max(attack,len*(1-fade)));g.gain.exponentialRampToValueAtTime(.0001,at+len);
    if(mod){const m=ctx.createOscillator(), d=ctx.createGain();m.frequency.value=hz*mod[0];d.gain.setValueAtTime(hz*mod[1],at);d.gain.exponentialRampToValueAtTime(1,at+len);m.connect(d);d.connect(o.frequency);m.start(at);m.stop(at+len);}
    o.connect(g);g.connect(to);o.start(at);o.stop(at+len+.02);
  }
  const VOICE={
    beep:(n,t,to)=>osc('square',n.hz*2,t,n.len*.86,.075,to,{fade:.08}),
    poly:(n,t,to)=>{osc('triangle',n.hz,t,n.len+.25,.2,to,{fade:.95});osc('square',n.hz*2,t,n.len*.8,.025,to,{fade:.9});},
    fm:(n,t,to)=>osc('sine',n.hz,t,n.len+.3,.24,to,{fade:.97,mod:[2,1.6]}),
    bell:(n,t,to)=>{osc('sine',n.hz,t,n.len+.5,.2,to,{fade:.99});osc('sine',n.hz*2.76,t,.35,.05,to,{fade:.98});},
    wood:(n,t,to)=>{osc('sine',n.hz,t,.42,.3,to,{fade:.985,attack:.002});osc('sine',n.hz*3.93,t,.09,.1,to,{fade:.97,attack:.001});}
  };
  const play=(id,what,b,at=ctx.currentTime+.02)=>{const v=VOICE[(TUNES[id]||TUNES.smart).voice];for(const n of score(id,what))v(n,at+n.at,b.to);};
  function hiss(at,len,hz,q,v,to){
    if(!noise){noise=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
    const n=ctx.createBufferSource(), f=ctx.createBiquadFilter(), g=ctx.createGain();n.buffer=noise;f.type='bandpass';f.frequency.value=hz;f.Q.value=q;g.gain.setValueAtTime(v,at);g.gain.exponentialRampToValueAtTime(.0001,at+len);n.connect(f);f.connect(g);g.connect(to);n.start(at,Math.random()*.5,len+.02);
  }
  // The little motor, rattling against whatever it lies on.
  const motor=(at,len,b)=>{osc('sawtooth',158,at,len,.05,b.to,{fade:.1,attack:.03});osc('square',79,at,len,.035,b.to,{fade:.1,attack:.03});hiss(at,len,900,1.5,.03,b.to);};
  const click=(hz,v=.3)=>{if(!ready())return;const b=bus(), t=ctx.currentTime;hiss(t,.022,hz,1.2,v,b.to);osc('sine',hz*.14,t,.03,v*.4,b.to,{fade:.95});};
  function hush(){clearTimeout(ringing?.t);ringing?.b.stop();ringing=null;}
  return {
    wake,hush,
    // Rings until you answer. With nobody at the phone it gives up after a while and calls `missed`.
    ring(id,missed,times=6){
      hush();const how=mode(), on=how!=='off'&&ready(), b=on?bus():{stop(){}}, me=ringing={b}, gap=(TUNES[id]||TUNES.smart).every*1000;let n=0;
      const go=()=>{if(ringing!==me)return;if(n++>=times){hush();missed?.();return;}if(on){if(how==='ring')play(id,'ring',b);for(let i=0;i<2;i++)motor(ctx.currentTime+i*.75,.45,b);}me.t=setTimeout(go,gap);};go();
    },
    text(id,pocket=false){const how=mode();if(how==='off'||!ready())return;const b=bus(1,pocket);if(how==='ring')play(id,'text',b);motor(ctx.currentTime,.16,b);motor(ctx.currentTime+.24,.16,b);},
    // A taste of one, from the menu. It plays whatever the switch says.
    try(id,what='ring'){hush();if(!ready())return;const b=bus();ringing={b,t:setTimeout(hush,length(id,what)*1000+700)};play(id,what,b);},
    key(id){if(mode()!=='off')click(id==='brick'?1500:id==='flip'?2300:id==='slide'?2900:4200,id==='smart'||id==='droid'?.1:.28);},
    pop(id){if(mode()==='off'||!ready())return;const b=bus(.55), t=ctx.currentTime;if(id==='brick')osc('square',1760,t,.06,.06,b.to);else{osc('sine',id==='slide'?620:880,t,.09,.22,b.to,{fade:.95});osc('sine',id==='slide'?930:1320,t+.05,.1,.16,b.to,{fade:.95});}},
    sent(id){if(mode()==='off'||!ready())return;const b=bus(.6), t=ctx.currentTime;if(id==='brick'||id==='flip'){[0,.09,.18].forEach((d,i)=>osc('square',980+i*330,t+d,.07,.045,b.to));}else for(let i=0;i<7;i++)hiss(t+i*.024,.05,900+i*520,3,.16,b.to);},
    // Coming out of your pocket, and going back in.
    open(id,shut=false){
      if(!ready())return;const b=bus(), t=ctx.currentTime;
      if(id==='flip'){hiss(t,.05,1500,.9,.22,b.to);hiss(t+(shut?.07:.13),.05,shut?1100:2100,.8,.8,b.to);osc('sine',shut?170:240,t+(shut?.07:.13),.07,.4,b.to,{fade:.95});}
      else if(id==='slide'){for(let i=0;i<5;i++)hiss(t+i*.016,.04,2600+(shut?-1:1)*i*280,2,.13,b.to);hiss(t+.11,.04,3200,1,.6,b.to);osc('sine',310,t+.11,.05,.25,b.to,{fade:.95});}
      else {hiss(t,.14,700,.7,.16,b.to);if(id==='brick'&&!shut)osc('square',1320,t+.15,.05,.04,b.to);}
    },
    // The cowbell on the end of your keychain.
    jingle(){if(!ready())return;const b=bus(.5), t=ctx.currentTime+.18;for(const d of [0,.13,.31]){osc('square',562,t+d,.16,.05,b.to,{fade:.97});osc('square',845,t+d,.13,.05,b.to,{fade:.97});}},
    /* Calls. `pick` is the click of answering with the line open behind it, `bye` hangs up. `murmur` is somebody talking who has no recording:
       a voice without words, thin and close, like through the wall of a phone. */
    pick(){hush();if(!ready())return;const b=bus(), t=ctx.currentTime;hiss(t,.03,1800,1,.5,b.to);hiss(t+.05,.9,1500,.4,.03,b.to);},
    bye(){if(!ready())return;const b=bus(), t=ctx.currentTime;hiss(t,.03,1300,1,.4,b.to);[.15,.55].forEach(d=>osc('sine',425,t+d,.22,.1,b.to,{fade:.1}));},
    murmur(who,text){
      this.quiet();if(!ready())return;const [hz,rate]=MURMUR[who]||[150,6], b=bus(.9), t=ctx.currentTime+.12, lo=ctx.createBiquadFilter(), hi=ctx.createBiquadFilter();lo.type='lowpass';lo.frequency.value=2600;hi.type='highpass';hi.frequency.value=420;lo.connect(hi);hi.connect(b.to);
      let at=t;const words=text.split(/\s+/);words.forEach((w,i)=>{
        const beats=Math.max(1,Math.round(w.replace(/[^a-z]/gi,'').length/3)), end=/[.!?,]$/.test(w);
        for(let k=0;k<beats;k++){const len=1/rate, up=/\?$/.test(text)&&i>words.length-3?1.25:1, h=hz*up*(1+.16*Math.sin(i*2.3+k*1.7)-.1*i/words.length), f=ctx.createBiquadFilter();f.type='bandpass';f.Q.value=2.2;f.frequency.setValueAtTime(420+((w.charCodeAt(k)||97)*37)%900,at);f.frequency.linearRampToValueAtTime(500+((w.charCodeAt(k+1)||101)*53)%1100,at+len);f.connect(lo);osc('sawtooth',h,at,len*.92,.34,f,{attack:.02,fade:.45});at+=len;}
        at+=end?.26:.03;
      });
      talking={b,t:setTimeout(()=>{talking=null;},(at-t)*1000)};
    },
    quiet(){clearTimeout(talking?.t);talking?.b.stop();talking=null;}
  };
}
