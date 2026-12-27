// Draws the frost on the menus: node tools/frost.mjs [out folder]
// frost.webp is a frame cut in nine (200 px corners). The pattern along each edge repeats every 200 px, so CSS can lay it round a panel of any size.
// rime.webp is a small tile of snow grain.
import {writeFile} from 'node:fs/promises';import {createRequire} from 'node:module';
const {chromium}=createRequire(import.meta.url)('playwright'), out=process.argv[2]||new URL('../public',import.meta.url).pathname, br=await chromium.launch(), p=await br.newPage();
const got=await p.evaluate(()=>{
  const S=600, T=200, make=(w,h=w)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const seeded=n=>()=>{n|=0;n=n+0x6D2B79F5|0;let t=Math.imul(n^n>>>15,1|n);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
  const c=make(S), g=c.getContext('2d');g.lineCap='round';
  // One feather of ice: a bent stem with barbs at sixty degrees, the way ice grows.
  const feather=(R,x,y,a,len,w,deep)=>{
    const n=Math.max(4,len/5|0), bend=(R()-.5)*.09;
    for(let i=0;i<n;i++){
      const k=i/n, nx=x+Math.cos(a)*len/n, ny=y+Math.sin(a)*len/n;
      g.strokeStyle=`rgba(255,255,255,${(.62*(1-k)**1.1+.05).toFixed(3)})`;g.lineWidth=Math.max(.5,w*(1-k*.8));g.beginPath();g.moveTo(x,y);g.lineTo(nx,ny);g.stroke();x=nx;y=ny;a+=bend+(R()-.5)*.05;
      if(deep&&i>0)for(const s of [1,-1])if(R()>.16)feather(R,x,y,a+s*(1.02+R()*.12),len*(.36*(1-k)+.05)*(.6+R()*.6),w*.58,deep-1);
    }
  };
  const edge=(seed,turn)=>{ // drawn once for each repeat, from the same numbers, so the ends meet
    for(let r=-1;r<4;r++){const R=seeded(seed);g.save();g.translate(S/2,S/2);g.rotate(turn*Math.PI/2);g.translate(-S/2,-S/2);
      for(let i=0;i<9;i++)feather(R,r*T+T*(i+R()*.8)/9,-3,Math.PI/2+(R()-.5)*1.1,34+R()*R()*96,1.7,2);
      g.restore();}
  };
  [11,12,13,14].forEach(edge);
  for(let q=0;q<4;q++){const R=seeded(40+q);g.save();g.translate(S/2,S/2);g.rotate(q*Math.PI/2);g.translate(-S/2,-S/2);for(let i=0;i<7;i++)feather(R,-2+R()*16,-2+R()*16,Math.PI/4+(i-3)*.23,95+R()*70,2.2,2);g.restore();}
  // Milky ice under the feathers, thick at the rim, and a soft copy of the feathers so they have some depth.
  const o=make(S), h=o.getContext('2d'), im=h.createImageData(S,S), wave=(t,k)=>Math.sin(t*2*Math.PI/T*k);
  for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=Math.min(x,S-1-x), dy=Math.min(y,S-1-y), near=(d,t)=>Math.max(0,1-d/(58+13*wave(t,1)+9*wave(t+31,3)+4*wave(t+70,7)))**2, k=1-(1-near(dx,y))*(1-near(dy,x));im.data.set([236,246,255,k*150*(.9+.1*Math.random())],(y*S+x)*4);}
  h.putImageData(im,0,0);h.filter='blur(3px)';h.globalAlpha=.6;h.drawImage(c,0,0);h.filter='none';h.globalAlpha=.8;h.drawImage(c,0,0);h.globalCompositeOperation='destination-in';h.globalAlpha=1;h.fillStyle='rgba(0,0,0,.66)';h.fillRect(0,0,S,S);h.globalCompositeOperation='source-over';
  // Snow grain: soft grey-white specks with a few bright crystals.
  const G=192, r=make(G), rg=r.getContext('2d'), R=seeded(5), n=rg.createImageData(G,G);
  for(let i=0;i<G*G;i++){const v=R();n.data.set(v>.5?[255,255,255,(v-.5)*46]:[6,24,48,(.5-v)*40],i*4);}rg.putImageData(n,0,0);
  for(let i=0;i<70;i++){const x=R()*G,y=R()*G,s=.4+R()*.9;for(const [a,b] of [[0,0],[G,0],[-G,0],[0,G],[0,-G]]){rg.fillStyle=`rgba(255,255,255,${.25+R()*.5})`;rg.beginPath();rg.arc(x+a,y+b,s,0,7);rg.fill();}}
  return {frost:o.toDataURL('image/webp',.72),rime:r.toDataURL('image/webp',.6)};
});
for(const k in got){const b=Buffer.from(got[k].split(',')[1],'base64');await writeFile(`${out}/${k}.webp`,b);console.log(k,b.length);}
await br.close();
