/* The place somebody talks in: outside on the hill or inside the lodge. The far-off sound of it is a loop from tools/voices/air.py, and `room`
   makes a voice bounce off what is around it. Used by the story's voices and by the calls in a replay. */
const PLACES={outside:.5,inside:.55}, FROM=.2, ROUND=16; // the file runs a little over a round, so going from 16.2 s back to 0.2 s can't be heard
const files=new Map();
export function airBuffer(ctx,place){
  if(!(place in PLACES))return Promise.resolve(null);
  if(!files.has(place)){const p=fetch(`/media/air-${place}-1.mp3`).then(r=>{if(!r.ok)throw new Error('air '+r.status);return r.arrayBuffer();});files.set(place,p);p.catch(()=>files.delete(place));}
  return files.get(place).then(b=>ctx.decodeAudioData(b.slice(0))).catch(()=>null);
}
/* Starts the loop and lets it come up. Gives back {stop(at)}. */
export function air(ctx,out,buffer,place,{at=ctx.currentTime,gain=1,swell=.6}={}){
  const n=ctx.createBufferSource(), g=ctx.createGain();n.buffer=buffer;n.loop=true;n.loopStart=FROM;n.loopEnd=FROM+ROUND;
  g.gain.value=0;g.gain.setTargetAtTime(PLACES[place]*gain,at,swell/3);n.connect(g);g.connect(out);n.start(at,FROM);
  return {stop(when=ctx.currentTime){g.gain.cancelScheduledValues(when);g.gain.setTargetAtTime(0,when,.12);n.stop(when+.7);}};
}
const rooms=new WeakMap();
function hall(ctx){
  if(rooms.has(ctx))return rooms.get(ctx);
  const n=Math.round(ctx.sampleRate*.55), b=ctx.createBuffer(2,n,ctx.sampleRate);let s=1;
  for(let c=0;c<2;c++){const d=b.getChannelData(c);for(let i=0,low=0;i<n;i++){s=s*16807%2147483647;low+=.35*((s/1073741823.5-1)-low);d[i]=low*Math.exp(-6.9*i/n);}}
  rooms.set(ctx,b);return b;
}
/* Where to connect a voice. Inside, wood walls answer at once. Outside, only the trees and the hill do, late and quiet, and louder for somebody who yells. */
export function room(ctx,out,place,loud=false){
  const way=ctx.createGain(), back=ctx.createGain();way.connect(out);back.connect(out);
  if(place==='inside'){const c=ctx.createConvolver();c.buffer=hall(ctx);back.gain.value=.5;way.connect(c);c.connect(back);}
  else if(place==='outside'){const d=ctx.createDelay(1), f=ctx.createBiquadFilter();d.delayTime.value=.27;f.type='lowpass';f.frequency.value=1500;back.gain.value=loud?.16:.04;way.connect(d);d.connect(f);f.connect(back);}
  return way;
}
