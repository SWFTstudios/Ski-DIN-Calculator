import test from 'node:test'; import assert from 'node:assert/strict';
import qr from '../public/qr.js'; import link from '../public/link.js'; import {read} from '../public/qrscan.js'; import {decodeQR} from '../public/qrread.js';
const {QR}=qr, {LINK}=link, here='steez.example', say=t=>read(t,here,LINK.tidy,LINK.good);
// A code as a camera might see it: turned, a bit grey, and not filling the picture.
function photo(text,turn=0,px=7){
  const g=QR.grid(text), n=g.length, size=560, data=new Uint8ClampedArray(size*size*4), c=Math.cos(turn), s=Math.sin(turn);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const a=x-size/2, b=y-size/2, u=Math.floor((a*c+b*s)/px+n/2), v=Math.floor((b*c-a*s)/px+n/2), edge=u<-4||v<-4||u>=n+4||v>=n+4, i=(y*size+x)*4, k=edge?70:g[v]?.[u]?45:225;data[i]=data[i+1]=data[i+2]=k;data[i+3]=255;}
  return {width:size,height:size,data};
}
test('the camera reads the very code the big screen shows, straight or tilted',()=>{
  const text=`https://ski-din-calculator.elombe.workers.dev/pad.html#KT88HH`;
  for(const [turn,px] of [[0,7],[.2,7],[-.5,9],[1.6,5]])assert.equal(decodeQR(photo(text,turn,px)),text,`${turn} ${px}`);
});
test('only a code of this very game opens the controller',()=>{
  assert.deepEqual(say(`https://${here}/pad.html#kt88hh`),{code:'KT88HH'});assert.deepEqual(say(`https://${here}/pad#KT88HH`),{code:'KT88HH'});
  for(const t of ['','hello','WIFI:S:home;P:x;;',`https://${here}/play#KT88HH`,`https://${here}/pad.html`,`https://${here}/pad.html#KT8`,'javascript:alert(1)//pad.html#KT88HH'])assert.match(say(t).why,/isn’t a code/,t);
  assert.match(say('https://other.example/pad.html#KT88HH').why,/another version/);
});
