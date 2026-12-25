/* Turns pictures into an MP4 on the device, frame by frame, so a slow phone takes longer but never drops a frame.
   The browser does the compressing (WebCodecs). The file around it is written here. */
const TICKS=90000;
const known=m=>Object.assign(new Error(m),{known:true});
const bytes=(...parts)=>{const all=parts.map(p=>typeof p==='string'?Uint8Array.from(p,c=>c.charCodeAt(0)):p instanceof Uint8Array?p:Uint8Array.from(p)), out=new Uint8Array(all.reduce((n,a)=>n+a.length,0));let o=0;for(const a of all){out.set(a,o);o+=a.length;}return out;};
const u16=n=>[n>>8&255,n&255], u32=n=>[n>>>24,n>>>16&255,n>>>8&255,n&255];
const box=(name,...parts)=>{const b=bytes(...parts);return bytes(u32(b.length+8),name,b);}, full=(name,v,...parts)=>box(name,[v,0,0,0],...parts);
const list=a=>{const out=new Uint8Array(a.length*4), v=new DataView(out.buffer);a.forEach((n,i)=>v.setInt32(i*4,n));return out;};
const MATRIX=[1,0,0,0,1,0,0,0,0x4000].flatMap((n,i)=>u32(i===8?0x40000000:n?0x10000:0));

/* frames: [{size, key, at}] in the order they were compressed, `at` being each one's place in the video. */
export function mp4({width,height,fps=60,codec,config,frames}){
  const each=TICKS/fps, length=frames.length*each, h264=codec.startsWith('avc1');
  const entry=box(h264?'avc1':'vp09',new Uint8Array(6),u16(1),new Uint8Array(16),u16(width),u16(height),u32(0x480000),u32(0x480000),u32(0),u16(1),new Uint8Array(32),u16(24),[255,255],
    h264?box('avcC',config):full('vpcC',1,[+codec.split('.')[1],+codec.split('.')[2],8<<4|1<<1,1,1,1,0,0]));
  const shift=frames.map((f,i)=>(f.at-i)*each), keys=frames.flatMap((f,i)=>f.key?[i+1]:[]);
  const moov=start=>box('moov',
    full('mvhd',0,u32(0),u32(0),u32(TICKS),u32(length),u32(0x10000),u16(0x100),new Uint8Array(10),MATRIX,new Uint8Array(24),u32(2)),
    box('trak',box('tkhd',[0,0,0,3],u32(0),u32(0),u32(1),u32(0),u32(length),new Uint8Array(16),MATRIX,u32(width*65536),u32(height*65536)),
      box('mdia',full('mdhd',0,u32(0),u32(0),u32(TICKS),u32(length),u16(0x55c4),u16(0)),full('hdlr',0,u32(0),'vide',new Uint8Array(12),'Video\0'),
        box('minf',box('vmhd',[0,0,0,1],new Uint8Array(8)),box('dinf',full('dref',0,u32(1),box('url ',[0,0,0,1]))),
          box('stbl',full('stsd',0,u32(1),entry),full('stts',0,u32(1),u32(frames.length),u32(each)),
            shift.some(n=>n)?full('ctts',1,u32(frames.length),list(shift.flatMap(n=>[1,n]))):new Uint8Array(0),
            full('stss',0,u32(keys.length),list(keys)),full('stsc',0,u32(1),u32(1),u32(frames.length),u32(1)),
            full('stsz',0,u32(0),u32(frames.length),list(frames.map(f=>f.size))),full('stco',0,u32(1),u32(start)))))));
  // The index goes first, so the video starts before it has all arrived.
  const ftyp=box('ftyp','isom',u32(512),'isomiso2',h264?'avc1':'iso6','mp41'), size=frames.reduce((n,f)=>n+f.size,0);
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
/* Draws `seconds` of video. `first` and `next` put a picture on the stage, `draw` copies it onto ours. */
export async function film({width,height,seconds,fps=60,off,size,first,next,draw,progress}){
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
      if(i)next(1/fps);else first();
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
  return new File([mp4({width,height,fps,codec:conf.codec,config,frames}),...chunks],'my-line.mp4',{type:'video/mp4'});
}
