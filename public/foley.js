/* Recorded and worked-out sounds for boots, rails and the air, all in one file, foley.mp3. foleymap.js says where each one is.
   This says which of them belongs to what: the snow or floor under a boot, and what a rail is made of. tools/foley/make.py makes the file.
   Until it has loaded, or if it can't, sound.js makes a plainer sound itself. */
import {MAP} from './foleymap.js';
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
export const KINDS=['rail','handrail','tube','barrel','box','edge','stone','wood','bin','wall'];
export const FLOORS=['wood','concrete','stone','box','metal'], SNOWS=['groomed','powder','crud','crust','ice','slush','water','grass']; // what isn't snow, and what is
/* What a rail, box or ledge is made of. */
export function madeOf(f){
  if(f.log||['table','roof','piano'].includes(f.look))return 'wood';
  if(['bin','train','cabs'].includes(f.look))return 'bin'; // hollow sheet metal
  if(f.look==='beam')return 'rail';
  if(f.look==='barrier')return 'stone';
  if(f.ledge)return f.colour==='#8d99a8'||/steel/i.test(f.name||'')?'edge':'stone'; // the park's own ledges are timber with steel edges, the city's are stone
  if(f.box)return 'box';
  if(f.tube)return f.w>=.55?'barrel':'tube';
  return f.street||f.bars||f.colour==='#26303a'||/hand ?rail/i.test(f.name||'')?'handrail':'rail';
}
/* Its number in KINDS, from 1, and how much higher or lower than usual it sounds: long and fat ones are lower, and no two are tuned quite alike. */
const heard=new WeakMap();
export function railSound(f){
  if(heard.has(f))return heard.get(f);
  const kind=madeOf(f), long=clamp((f.off-f.on)||f.long||9,2,30), fat=kind==='tube'?.4:kind==='barrel'?.75:0, own=Math.sin(((f.s||0)*12.9898+(f.x||0)*78.233))*.045;
  const o={kind:1+KINDS.indexOf(kind),rate:clamp((9/long)**.2*(fat?(fat/(f.w||fat))**.4:1)*(1+own),.68,1.4)};heard.set(f,o);return o;
}
/* When each boot lands. onfoot.js puts its `footfalls` in here, because the sound must load without the rest of the game. */
export const feet={falls:null};
/* What a boot goes down on: one of FLOORS, or else one of SNOWS. `soft`, `wet` and `hard` are the snow as skis feel it (sound.js). The rest is what only
   feet notice (`underfoot` in onfoot.js): water, dry grass, a crust to break through, and a cold night, when slush freezes again. */
export const stepOn=o=>o.floor||(o.melt>.6?'water':o.melt>.2?'slush':o.soft>.18&&o.grass?'grass':o.soft>.18&&o.crust?'crust':o.soft>.62?'powder':o.wet>.3?o.cold?'ice':'slush':o.soft>.18?'crud':o.hard>.6?'ice':'groomed');

/* ---------- the file ---------- */
let bank=null, asked=null;
export const ready=()=>bank;
/* Finds the click at the start, because each browser leaves a different bit of silence before an MP3. */
export function open(buffer){
  const a=buffer.getChannelData(0), n=Math.min(a.length,buffer.sampleRate*.4);let i=0;while(i<n&&Math.abs(a[i])<.4)i++;
  return bank=i<n?{buffer,zero:i/buffer.sampleRate}:null;
}
export function load(ctx,url='/foley.mp3'){
  return asked||=fetch(url).then(r=>{if(!r.ok)throw Error('foley '+r.status);return r.arrayBuffer();}).then(b=>ctx.decodeAudioData(b)).then(open).catch(e=>{console.warn(e);asked=null;return null;});
}
/* A way to play it into `out`. Never the same take twice in a row. */
export function player(ctx,out,R=Math.random){
  const last={};
  return {
    /* One sound once. `hz` takes the top off it, for something soft or far away. */
    one(name,t,{gain=1,rate=1,hz=0,pan=0}={}){
      const list=bank&&MAP[name];if(!list)return false;
      let i=Math.floor(R()*list.length);if(i===last[name])i=(i+1)%list.length;last[name]=i;
      const s=ctx.createBufferSource(), g=ctx.createGain(), [at,long]=list[i];s.buffer=bank.buffer;s.playbackRate.value=rate;g.gain.value=gain;let end=s;
      if(hz){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=hz;end.connect(f);end=f;}
      end.connect(g);end=g;if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=pan;end.connect(p);end=p;}
      end.connect(out);s.start(t,bank.zero+at,long);return true;
    },
    /* One that goes on until `stop`. */
    loop(name,t,{rate=1,from=R(),pan=null}={}){
      const e=bank&&MAP[name]?.[0];if(!e)return null;
      const s=ctx.createBufferSource(), g=ctx.createGain(), f=ctx.createBiquadFilter(), a=bank.zero+e[0];s.buffer=bank.buffer;s.loop=true;s.loopStart=a;s.loopEnd=a+e[1];s.playbackRate.value=rate;g.gain.value=0;f.type='lowpass';f.frequency.value=16000;
      s.connect(f);f.connect(g);let end=g, side=null;if(pan!==null&&ctx.createStereoPanner){side=ctx.createStereoPanner();side.pan.value=pan;g.connect(side);end=side;}
      end.connect(out);s.start(t,a+from*e[1]);return {src:s,gain:g,f,side,stop(t){g.gain.setTargetAtTime(0,t,.02);s.stop(t+.15);}};
    }
  };
}
