/* The music under the laps film: the film editor's own tracks (soundtrack.js), one for each part of the day, each starting on a cut.
     node tools/clips/laps-music.mjs <out.wav> <track>@<from>,… <to> [seconds that start calm]      cord@0,neon@49,send@172.4 257.66 */
import fs from 'node:fs';import vm from 'node:vm';
const [,,out,list,to,calm='8']=process.argv,parts=list.split(',').map(q=>q.split('@')).map(([id,t])=>({id,t:+t}));
const SOUND=vm.runInThisContext(fs.readFileSync(new URL('../../public/soundtrack.js',import.meta.url),'utf8')+';SOUNDTRACK'),R=SOUND.RATE,N=Math.ceil(+to*R),mix=[new Float32Array(N),new Float32Array(N)];
for(const [k,p] of parts.entries()){
  const s=await SOUND.compose(p.id),end=parts[k+1]?.t??+to,a=Math.round(p.t*R),z=Math.min(N,Math.round(end*R)),n=s.full[0].length,bar=Math.round(s.bar*R),soft=k?0:Math.round(+calm/s.bar)*bar,last=Math.max(soft,z-a-bar);
  for(const c of [0,1]){
    for(let i=0;a+i<z;i++){const quiet=i<soft||i>=last,fade=Math.min(1,i/200,(z-a-i)/(k===parts.length-1?R*2:400));mix[c][a+i]+=(quiet?s.calm:s.full)[c][i%n]*fade*(quiet?1.5:1);}
    // A rise into the next part, and a hit where a part begins.
    if(k<parts.length-1){const r=s.rise[c],b=z-r.length;for(let i=0;i<r.length;i++)if(b+i>=a)mix[c][b+i]+=r[i];}
    for(const h of [a+soft,...(k?[a]:[])])for(let i=0;i<s.hit[c].length&&h+i<N;i++)mix[c][h+i]+=s.hit[c][i]*.7;
  }}
const b=Buffer.alloc(44+N*4);b.write('RIFF',0);b.writeUInt32LE(36+N*4,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(2,22);b.writeUInt32LE(R,24);b.writeUInt32LE(R*4,28);b.writeUInt16LE(4,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(N*4,40);
for(let i=0;i<N;i++)for(const c of [0,1])b.writeInt16LE(Math.round(Math.max(-1,Math.min(1,mix[c][i]*.8))*32767),44+i*4+c*2);fs.writeFileSync(out,b);
