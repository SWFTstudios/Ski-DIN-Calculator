/* The voices of the people in the story. Their lines live in the story as [who, text]; a recording is found by who says it and the exact
   English sentence, so a line without one still works: `say` then only waits as long as it takes to read. The words on screen are the
   story's own, so everything can be followed with the sound off. Recordings come from tools/voices, one small file for each person and
   language, fetched the first time that person has something to say. */
import {air,airBuffer,room} from './air.js';
export const CAST={pip:{en:1},juno:{en:1},sal:{en:1},tuck:{en:1},moss:{en:1}}; // the version of each file; a new number when lines are recorded again
const LOUD={off:0,low:.45,mid:.8,high:1};
export const reading=text=>Math.min(9,Math.max(1.6,.7+text.length*.055)); // seconds
export const packName=(who,lang='en')=>{const c=CAST[who], l=c?.[lang]?lang:'en';return c?`say-${who}-${l}-${c[l]}.bin`:'';};
export function unpack(buf){
  const n=new DataView(buf).getUint32(0), at=JSON.parse(new TextDecoder().decode(new Uint8Array(buf,4,n)));
  return text=>Object.hasOwn(at,text)?buf.slice(4+n+at[text][0],4+n+at[text][0]+at[text][1]):null;
}
export function makeVoices({volume=()=>'mid',session=()=>'ambient',lang=()=>'en',get=url=>fetch(url).then(r=>{if(!r.ok)throw new Error('voice '+r.status);return r.arrayBuffer();}),Ctx=globalThis.AudioContext||globalThis.webkitAudioContext}={}){
  const packs=new Map();let ctx=null, end=null, turn=0, idle=0, share=1, now=null;
  const pack=who=>{const f=packName(who,lang());if(!f)return Promise.resolve(null);if(!packs.has(f)){const p=get('/media/'+f).then(unpack).catch(()=>{packs.delete(f);return null;});packs.set(f,p);}return packs.get(f);};
  const loud=()=>LOUD[volume()]??LOUD.mid;
  // Browsers only let sound start from a tap or a key, so the first one anywhere opens it. "ambient" lets music from another app play on.
  function wake(){if(!Ctx||!loud())return;try{ctx??=new Ctx();if(navigator.audioSession)navigator.audioSession.type=session();}catch{}if(ctx&&ctx.state!=='running')ctx.resume().catch(()=>{});rest();}
  // Nobody talking: the phone gets its audio back, which saves the battery. Once a tap has opened it, a line can start it again.
  function rest(){clearTimeout(idle);if(ctx)idle=setTimeout(()=>{if(!end&&!here)ctx.suspend?.().catch(()=>{});},3000);}
  function line(buffer,phone,place,yell){
    const n=ctx.createBufferSource(), g=ctx.createGain();n.buffer=buffer;g.gain.value=loud()*share;now=g;let to=g;
    if(phone){const a=ctx.createBiquadFilter(), b=ctx.createBiquadFilter();a.type='highpass';a.frequency.value=380;b.type='lowpass';b.frequency.value=3300;a.connect(b);b.connect(g);to=a;}
    n.connect(to);g.connect(place?room(ctx,ctx.destination,place,yell):ctx.destination);n.start();return n;
  }
  const stop=()=>{turn++;end?.();};
  // The sound of the place stays on from line to line, until `around` is called with nothing.
  let here='', loop=null;
  async function around(place=''){
    if(place===here)return;here=place;loop?.stop();loop=null;if(!place||!ctx||!loud())return;
    const b=await airBuffer(ctx,place);if(!b||here!==place)return;if(ctx.state!=='running')await ctx.resume().catch(()=>{});if(here===place)loop=air(ctx,ctx.destination,b,place,{gain:loud()});
  }
  return {
    wake, stop, around, get open(){return ctx?.state==='running';},
    /* How much of a line is heard from here, from 0 to 1. On a call both the big screen and the phone play it, and only one of them is let through,
       so you can go from one to the other in the middle of a word. */
    share(v=1){share=v;if(now&&ctx)now.gain.setTargetAtTime(loud()*share,ctx.currentTime,.03);},
    ready:(...who)=>Promise.all(who.map(pack)), // so the first line of a scene doesn't wait for the network
    /* Says a line and settles when it is over: true when it was heard, false when it only waited or was stopped. A new line, or `stop`, ends the one before. */
    async say(who,text,{phone=false,place='',yell=false}={}){
      stop();if(place)around(place);clearTimeout(idle);const mine=turn, from=performance.now(), off=!loud()||!ctx;
      const buffer=off?null:await Promise.race([pack(who).then(find=>{const b=find?.(text);return b&&ctx.decodeAudioData(b);}).catch(()=>null),new Promise(r=>setTimeout(r,1500,null))]);
      if(buffer&&ctx.state!=='running')await Promise.race([ctx.resume().catch(()=>{}),new Promise(r=>setTimeout(r,300))]);
      if(mine!==turn)return false;
      const heard=!!buffer&&ctx.state==='running'&&!!loud();
      return new Promise(done=>{
        let node=null, timer=0;const over=ok=>{if(end!==cut)return;end=null;clearTimeout(timer);rest();try{node?.stop();}catch{}done(ok);}, cut=()=>over(false);end=cut;
        if(heard){node=line(buffer,phone,place,yell);node.onended=()=>over(true);timer=setTimeout(over,(buffer.duration+1)*1000,true);}
        else timer=setTimeout(over,Math.max(400,reading(text)*1000-(performance.now()-from)),false);
      });
    }
  };
}
