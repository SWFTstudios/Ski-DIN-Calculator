// Periodic height fields in millimetres. +Y points toward the top of the image.
const {createCanvas}=require('@napi-rs/canvas'),fs=require('node:fs');
const n=1024, tau=2*Math.PI, {cos,sin,pow}=Math;
let seed=6587;
function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5}
const ix=(x,y)=>(x&1023)+n*(y&1023);
const field=new Float32Array(n*n);
for(let d=2;d<=1024;d*=2){
 const cells=Float32Array.from({length:d*d},noise),at=(x,y)=>cells[(x%d)+d*(y%d)];
 const smooth=x=>x*x*(3-2*x),mix=(a,b,t)=>a+t*(b-a);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  let i=x*d/n,j=y*d/n,u=i|0,v=j|0;
  field[ix(x,y)]+=mix(mix(at(u,v),at(u+1,v),smooth(i-u)),mix(at(u,v+1),at(u+1,v+1),smooth(i-u)),smooth(j-v))*pow(2/d,.45);
 }
}
for(const [name,span,rgb,rough] of [['powder',1800,[239,244,247],212],['groom',960,[233,240,245],197],['ripstop',96,[222,222,222],167],['steel',450,[146,153,160],107]]){
 const h=new Float32Array(n*n),color=new Float32Array(n*n);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=ix(x,y),u=x*tau/n,v=y*tau/n,f=field[i],grain=noise(),wind=field[ix(x,6*y+Math.round(40*sin(2*u)))];
  if(name==='powder'){h[i]=15*f+3*wind+grain*.54;color[i]=9*f+7*wind+grain*12}
  if(name==='groom'){
   const rib=cos(32*u+.25*sin(3*v)+.22*f);
   h[i]=4.5*rib+1.8*f+.5*grain;color[i]=6*grain+6*f+5*rib;
  }
  if(name==='ripstop'){
   const seam=pow(cos(8*u),32)+pow(cos(8*v),32),weave=cos(128*u)*cos(128*v);
   h[i]=.045*seam+.022*weave+.018*grain;color[i]=11*seam+13*weave+10*grain+14*f;
  }
  if(name==='steel'){
   const scrape=field[ix(x*42,y)]+field[ix(x*140,y*2)];
   h[i]=.025*scrape+.04*grain;color[i]=24*scrape+9*f+14*grain;
  }
 }
 for(const channel of ['base','normal','roughness']){
  const c=createCanvas(n,n),g=c.getContext('2d'),im=g.createImageData(n,n);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
   const i=ix(x,y),dx=(h[ix(x-1,y)]-h[ix(x+1,y)])*n/(2*span),dy=(h[ix(x,y+1)]-h[ix(x,y-1)])*n/(2*span),k=127/Math.hypot(dx,dy,1);
   const pixel=channel==='normal'?[128+k*dx,128+k*dy,128+k]:rgb.map(t=>channel==='base'?t+color[i]:rough-color[i]*1.55);
   im.data.set([...pixel,255],4*i);
  }
  g.putImageData(im,0,0);fs.writeFileSync('tools/firstlight/'+name+'-'+channel+'.png',c.toBuffer('image/png'));
 }
}
