// Draws the app icons, the favicon and the picture shown when a link is shared.
//   1. node tools/landing/film.js <folder> "$(cat tools/brand/still.json)"      takes the still from the game
//   2. NODE_PATH=<node_modules with playwright, @fontsource/archivo> node tools/brand/make.js <folder>/01-side.jpg
const {chromium}=require('playwright'),fs=require('fs'),path=require('path');
const at=f=>path.join(__dirname,'../..',f), still='data:image/jpeg;base64,'+fs.readFileSync(process.argv[2]).toString('base64');
const logo=fs.readFileSync(at('public/home.html'),'utf8').match(/<symbol id="logo".*?<\/symbol>/)[0], S=logo.match(/<path d="[^"]*"\/>/)[0];
const font=fs.readFileSync(require.resolve('@fontsource/archivo/files/archivo-latin-600-normal.woff2')).toString('base64');
// The still is 3584 wide. Places it at `k` of its size with the point (x,y), the middle of the skier, at (cx,cy).
const shot=(k,cx,cy,x=1772,y=716)=>`<img src="${still}" style="width:${3584*k}px;left:${cx-x*k}px;top:${cy-y*k}px;filter:brightness(1.22) saturate(1.08)">`;
const word=(x,y,w,r=-5)=>`<svg viewBox="0 0 461 119" style="left:${x}px;top:${y}px;width:${w}px;color:#fff;transform:rotate(${r}deg);filter:drop-shadow(0 4px 10px #000a)"><use href="#logo"/></svg>`;
const shade=c=>`<div style="inset:0;background:${c}"></div>`;
const art={
  'public/icon.png':[512,512,shot(.52,272,196)+shade('linear-gradient(0deg,#050912 20%,transparent 52%)')+word(38,358,434)],
  // Android cuts this one to a circle or other shape, so everything stays in the middle
  'public/icon-mask.png':[512,512,shot(.42,264,216)+shade('linear-gradient(0deg,#050912 26%,transparent 56%)')+word(100,332,312)],
  'public/favicon.png':[96,96,`<svg viewBox="0 0 64 64" style="inset:0;width:96px;height:96px"><rect width="64" height="64" rx="12" fill="#0b0e0f"/><g fill="#ceff29" transform="translate(16.5 4.5) skewX(-14) scale(.475)">${S}</g></svg>`],
  'site/media/thumb.jpg':[1200,630,shot(.66,850,300)+shade('linear-gradient(90deg,#050912d9,transparent 58%)')+word(58,176,500,-3)+`<p style="left:64px;top:352px;width:470px;font:600 34px/1.28 A;color:#fff">Learn the trick here.<br>Land it out there.</p><p style="left:64px;top:470px;font:600 24px A;color:#ceff29">The freeski and snowboard sim</p>`]
};
(async()=>{const b=await chromium.launch(),p=await b.newPage();
  for(const [f,[width,height,body]] of Object.entries(art)){await p.setViewportSize({width,height});
    await p.setContent(`<style>@font-face{font-family:A;font-weight:600;src:url(data:font/woff2;base64,${font})}*{margin:0}body{overflow:hidden}svg,img,div,p{position:absolute}</style><svg width="0" height="0">${logo}</svg>${body}`);
    await p.evaluate(()=>document.fonts.ready);await p.waitForTimeout(200);
    await p.screenshot({path:at(f),omitBackground:f.includes('favicon'),...(f.endsWith('jpg')?{type:'jpeg',quality:86}:{})});}
  await b.close();})();
