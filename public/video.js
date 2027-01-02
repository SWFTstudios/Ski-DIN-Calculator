/* Turns pictures into an MP4 on the device, frame by frame, so a slow phone takes longer but never drops a frame.
   The browser does the compressing (WebCodecs). The file around it is written here. */
const TICKS=90000;
const known=m=>Object.assign(new Error(m),{known:true});
const bytes=(...parts)=>{const all=parts.map(p=>typeof p==='string'?Uint8Array.from(p,c=>c.charCodeAt(0)):p instanceof Uint8Array?p:Uint8Array.from(p)), out=new Uint8Array(all.reduce((n,a)=>n+a.length,0));let o=0;for(const a of all){out.set(a,o);o+=a.length;}return out;};
const u16=n=>[n>>8&255,n&255], u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
const box=(name,...parts)=>{const b=bytes(...parts);return bytes(u32(b.length+8),name,b);}, full=(name,v,...parts)=>box(name,[v,0,0,0],...parts);
const list=a=>{const out=new Uint8Array(a.length*4), v=new DataView(out.buffer);a.forEach((n,i)=>v.setInt32(i*4,n));return out;};
const MATRIX=[1,0,0,0,1,0,0,0,0x4000].flatMap((n,i)=>u32(i===8?0x40000000:n?0x10000:0));

/* A sound track beside the pictures. `audio`: {codec, rate, channels, config, sizes, each: samples in one packet, count: samples in all}. */
function soundTrack({codec,rate,channels,config,sizes,each},blocks,length){
  const aac=codec.startsWith('mp4a'), tag=(n,...p)=>{const b=bytes(...p);return bytes([n,0x80,0x80,0x80,b.length],b);};
  const about=aac?full('esds',0,tag(3,u16(0),[0],tag(4,[0x40,0x15,0,0,0],u32(192000),u32(160000),tag(5,config)),tag(6,[2]))):box('dOps',[0,channels],u16(312),u32(rate),u16(0),[0]);
  const entry=box(aac?'mp4a':'Opus',new Uint8Array(6),u16(1),new Uint8Array(8),u16(channels),u16(16),u32(0),u32(rate*65536),about), n=sizes.length*each;
  return box('trak',box('tkhd',[0,0,0,3],u32(0),u32(0),u32(2),u32(0),u32(length),new Uint8Array(12),u16(0x100),u16(0),MATRIX,u32(0),u32(0)),
    box('mdia',full('mdhd',0,u32(0),u32(0),u32(rate),u32(n),u16(0x55c4),u16(0)),full('hdlr',0,u32(0),'soun',new Uint8Array(12),'Sound\0'),
      box('minf',full('smhd',0,u32(0)),box('dinf',full('dref',0,u32(1),box('url ',[0,0,0,1]))),
        box('stbl',full('stsd',0,u32(1),entry),full('stts',0,u32(1),u32(sizes.length),u32(each)),spread(blocks,'sounds'),
          full('stsz',0,u32(0),u32(sizes.length),list(sizes)),full('stco',0,u32(blocks.length),list(blocks.map(b=>b.soundAt)))))));
}
// How many samples each block holds, said once for every run of equal ones.
const spread=(blocks,k)=>{const runs=[];blocks.forEach((b,i)=>{if(!i||blocks[i-1][k]!==b[k])runs.push([i+1,b[k],1]);});return full('stsc',0,u32(runs.length),list(runs.flat()));};
/* The order the file is in: about a second of pictures, then the sound that goes with them, and so on, so a player never has to look far ahead.
   Without sound it is all one block. */
export function weave(frames,fps,audio){
  if(!audio)return [{pictures:frames.length,sounds:0}];
  const out=[];let s=0;
  for(let i=0;i<frames.length;i+=fps){
    const pictures=Math.min(fps,frames.length-i), end=i+pictures>=frames.length, upto=end?audio.sizes.length:Math.min(audio.sizes.length,Math.floor((i+pictures)/fps*audio.rate/audio.each));
    out.push({pictures,sounds:upto-s});s=upto;
  }
  // A block with no sound in it can't be described, so the one before takes its pictures.
  return out.reduce((a,b)=>{if(a.length&&(!b.sounds||!a.at(-1).sounds)){a.at(-1).pictures+=b.pictures;a.at(-1).sounds+=b.sounds;}else a.push(b);return a;},[]);
}
/* frames: [{size, key, at}] in the order they were compressed, `at` being each one's place in the video. */
export function mp4({width,height,fps=60,codec,config,frames,audio}){
  const each=TICKS/fps, length=frames.length*each, h264=codec.startsWith('avc1');
  const entry=box(h264?'avc1':'vp09',new Uint8Array(6),u16(1),new Uint8Array(16),u16(width),u16(height),u32(0x480000),u32(0x480000),u32(0),u16(1),new Uint8Array(32),u16(24),[255,255],
    h264?box('avcC',config):full('vpcC',1,[+codec.split('.')[1],+codec.split('.')[2],8<<4|1<<1,1,1,1,0,0]));
  const shift=frames.map((f,i)=>(f.at-i)*each), keys=frames.flatMap((f,i)=>f.key?[i+1]:[]);
  const blocks=weave(frames,fps,audio), sum=a=>a.reduce((n,x)=>n+x,0);let f=0,s=0,far=0;
  for(const b of blocks){b.pictureAt=far;far+=sum(frames.slice(f,f+=b.pictures).map(x=>x.size));b.soundAt=far;if(audio)far+=sum(audio.sizes.slice(s,s+=b.sounds));}
  const moov=start=>{const at=blocks.map(b=>({...b,pictureAt:start+b.pictureAt,soundAt:start+b.soundAt}));return box('moov',
    full('mvhd',0,u32(0),u32(0),u32(TICKS),u32(length),u32(0x10000),u16(0x100),new Uint8Array(10),MATRIX,new Uint8Array(24),u32(audio?3:2)),
    box('trak',box('tkhd',[0,0,0,3],u32(0),u32(0),u32(1),u32(0),u32(length),new Uint8Array(16),MATRIX,u32(width*65536),u32(height*65536)),
      box('mdia',full('mdhd',0,u32(0),u32(0),u32(TICKS),u32(length),u16(0x55c4),u16(0)),full('hdlr',0,u32(0),'vide',new Uint8Array(12),'Video\0'),
        box('minf',box('vmhd',[0,0,0,1],new Uint8Array(8)),box('dinf',full('dref',0,u32(1),box('url ',[0,0,0,1]))),
          box('stbl',full('stsd',0,u32(1),entry),full('stts',0,u32(1),u32(frames.length),u32(each)),
            shift.some(n=>n)?full('ctts',1,u32(frames.length),list(shift.flatMap(n=>[1,n]))):new Uint8Array(0),
            full('stss',0,u32(keys.length),list(keys)),spread(at,'pictures'),
            full('stsz',0,u32(0),u32(frames.length),list(frames.map(f=>f.size))),full('stco',0,u32(at.length),list(at.map(b=>b.pictureAt))))))),audio?soundTrack(audio,at,length):new Uint8Array(0));};
  // The index goes first, so the video starts before it has all arrived.
  const ftyp=box('ftyp','isom',u32(512),'isomiso2',h264?'avc1':'iso6','mp41'), size=far;
  return bytes(ftyp,moov(ftyp.length+moov(0).length+8),u32(size+8),'mdat');
}
async function setup(width,height,fps){
  if(typeof VideoEncoder==='undefined')throw known('This browser can’t make videos. Update it, or try Chrome, Edge or Safari.');
  const rate=Math.round(width*height*.11*(20+fps*2/3)); // fewer pictures, but each one differs more from the last
  for(const codec of ['avc1.64002A','avc1.4D402A','avc1.42E02A','vp09.00.41.08']){
    const c={codec,width,height,bitrate:rate,framerate:fps,latencyMode:'quality',...(codec.startsWith('avc1')?{avc:{format:'avc'}}:{})};
    if((await VideoEncoder.isConfigSupported(c).catch(()=>null))?.supported)return c;
  }
  throw known('This device can’t make a video this size.');
}
/* Compresses a finished recording. Gives nothing when this browser can't, and then the video is silent. */
async function pack(sound,off){
  if(typeof AudioEncoder==='undefined')return null;
  const rate=sound.sampleRate, channels=sound.numberOfChannels;let conf=null;
  for(const codec of ['mp4a.40.2','opus']){const c={codec,sampleRate:rate,numberOfChannels:channels,bitrate:160000};if((await AudioEncoder.isConfigSupported(c).catch(()=>null))?.supported){conf=c;break;}}
  if(!conf)return null;
  const data=[], sizes=[], times=[];let config=null, broke=null;
  const coder=new AudioEncoder({error:e=>{broke=e;},output:(chunk,meta)=>{
    const d=meta?.decoderConfig?.description;if(d&&!config)config=ArrayBuffer.isView(d)?new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)):new Uint8Array(d.slice(0));
    const b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);data.push(b);sizes.push(b.length);times.push(chunk.timestamp);
  }});
  coder.configure(conf);
  const sides=Array.from({length:channels},(_,c)=>sound.getChannelData(c)), step=rate/2;
  for(let i=0;i<sound.length&&!broke&&!off();i+=step){
    const n=Math.min(step,sound.length-i), flat=new Float32Array(n*channels);sides.forEach((s,c)=>flat.set(s.subarray(i,i+n),c*n));
    const a=new AudioData({format:'f32-planar',sampleRate:rate,numberOfFrames:n,numberOfChannels:channels,timestamp:Math.round(i/rate*1e6),data:flat});coder.encode(a);a.close();
  }
  await coder.flush();coder.close();if(broke||!data.length)return null;
  const aac=conf.codec!=='opus';if(aac&&!config)return null;
  return {codec:conf.codec,rate,channels,config,sizes,data,each:aac?1024:Math.round((times[1]-times[0]||20000)*rate/1e6)};
}
/* Draws `seconds` of video. `sound(seconds)` may give an AudioBuffer once the last picture is drawn. `first` and `next` put a picture on the stage, `draw` copies it onto ours. */
export async function film({width,height,seconds,fps=60,off,size,first,next,draw,progress,sound}){
  const conf=await setup(width,height,fps), n=Math.max(1,Math.round(seconds*fps)), chunks=[], frames=[];
  let broke=null, config=null;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const g=canvas.getContext('2d',{alpha:false});
  const coder=new VideoEncoder({error:e=>{broke=e;},output:(chunk,meta)=>{
    const d=meta?.decoderConfig?.description;if(d&&!config)config=ArrayBuffer.isView(d)?new Uint8Array(d.buffer.slice(d.byteOffset,d.byteOffset+d.byteLength)):new Uint8Array(d.slice(0));
    const b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);chunks.push(b);frames.push({size:b.length,key:chunk.type==='key',at:Math.round(chunk.timestamp*fps/1e6)});
  }});
  // A short rest between frames keeps the Cancel button working. A timer would be slowed down in a background tab.
  const rest=()=>new Promise(ok=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();ok();};c.port2.postMessage(0);});
  const room=()=>new Promise(ok=>{coder.addEventListener('dequeue',ok,{once:true});setTimeout(ok,100);});
  try{
    coder.configure(conf);size(width,height);
    for(let i=0;i<n;i++){
      if(off())return null;
      if(broke)throw broke;
      await (i?next(1/fps):first()); // a video being edited has to be wound to the next picture first
      draw(g,width,height);
      const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});
      coder.encode(f,{keyFrame:i%(fps*2)===0});f.close();
      if(i%6===0)progress((i+1)/n);
      while(coder.encodeQueueSize>6&&!broke&&!off())await room();
      await rest();
    }
    await coder.flush();if(broke)throw broke;
  }finally{if(coder.state!=='closed')coder.close();}
  if(conf.codec.startsWith('avc1')&&!config)throw new Error('no H.264 setup');
  // A video without its sound is better than no video.
  let audio=null;if(sound&&!off())try{audio=await pack(await sound(n/fps),off);}catch(e){console.warn(e);}
  if(off())return null;
  const parts=[];let a=0,s=0;for(const b of weave(frames,fps,audio)){parts.push(...chunks.slice(a,a+=b.pictures));if(audio)parts.push(...audio.data.slice(s,s+=b.sounds));}
  return new File([mp4({width,height,fps,codec:conf.codec,config,frames,audio}),...parts],'my-line.mp4',{type:'video/mp4'});
}
