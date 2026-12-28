/* Films shots from shots.mjs. A clip of ten seconds takes about ten minutes to make.
     node tools/clips/film.mjs <out> <w> <h> <pictures a second> <step> [ids]      step 10 draws every tenth picture, to check a shot in a minute
   N=4 is how many at once, EARS=<folder> takes the sounds of another version. Then tools/clips/join.sh puts them together. */
import {spawn as run} from 'node:child_process';import fs from 'node:fs';const {CUT,W}=await import(`./${process.env.LIST||'shots'}.mjs`); // LIST=scenes films the night film of scenes.mjs instead
const [,,out,w,h,fps,step,ids]=process.argv;fs.mkdirSync(out,{recursive:true});
if(+w>+h){const f=CUT.find(q=>q.id==='follow');if(f)f.to=7.9;}
const list=CUT.filter(q=>!ids||ids.split(',').includes(q.id));let k=0;
const work=async()=>{while(k<list.length){const q=list[k++];
 let job;if(q.job)job={...q.job,sound:+step>1?0:1,w:+w,h:+h,fps:+fps,step:+step,slices:+(process.env.SL||1),only:[0,q.long]};else{const clip={from:q.from,to:q.to,rate:q.rate||1,cam:'angle',look:[0,0],size:q.size||0,shake:q.shake??.45,angle:{id:q.ang,side:q.side||'auto',near:q.near||1,high:q.high||1}};if(q.hit)clip.hits=[{t:q.to-.12,kind:q.hit}];
 job={kit:'stealth',seed:7,...q.s,...W[q.w],friends:q.pals||[],clean:1,sound:+step>1?0:1,poles:false,w:+w,h:+h,fps:+fps,step:+step,slices:+(process.env.SL||1),clips:[clip,...(q.hit?[{...clip,hits:[],from:q.from,to:q.from+.34}]:[])],lamp:q.lamp??1,fx:q.fx===undefined?'flood':q.fx||undefined,grade:'film',only:[0,(q.to-q.from)/(q.rate||1)]};}
 const dir=out+'/'+q.id;fs.rmSync(dir,{recursive:true,force:true});
 await new Promise(r=>{const p=run('node',[new URL('../landing/film.js',import.meta.url).pathname,dir,JSON.stringify(job)]);let o='';p.stdout.on('data',d=>o+=d);p.stderr.on('data',d=>o+=d);p.on('exit',()=>{console.log(q.id,fs.existsSync(dir)?fs.readdirSync(dir).length:0,o.split('\n').filter(l=>/page:|rror|said|sec/.test(l)).join(' ').slice(0,1500));r();});});}};
await Promise.all(Array.from({length:+(process.env.N||4)},work));
