/* The pause menu's picture cards (rideOptions in hub.js puts them in place, pausemenu.css dresses them).
   They fill the screen as a bento grid: the most important biggest, then smaller and smaller, beside a window on the moment you stopped in. */
(function(root){
'use strict';
const PIC=k=>`relief/${k}-card.webp`;
// A picture for each section: the game itself, photographed by tools/doorshots.mjs. `at` is the part of it a narrow card shows.
const PICS={story:['door-story','56% 62%'],calls:['door-calls','22% 70%'],mountain:['copper','50% 30%'],contests:['contest','50% 40%'],friends:['door-friends','52% 72%'],film:['door-film','44% 48%'],
  rider:['door-rider','70% 34%'],learn:['academy','50% 60%'],controls:['door-controls','40% 90%'],settings:['superpipe','50% 45%']};
// Where the camera goes while a section is lit or open: r metres away, e how high (in radians), front how far round from the rider's face.
const VIEWS={story:{r:5.6,e:.1,front:2.5},calls:{r:3.1,e:.16,front:-.7},mountain:{r:10,e:.3,front:2.7},contests:{r:4.8,e:.02,front:.6},friends:{r:6.4,e:.14,front:1.1},film:{r:4.6,e:.03,front:-1.5},rider:{r:3,e:.1,front:.45},learn:{r:4.6,e:.3,front:-2.4},controls:{r:3,e:.3,front:-1.1}};
// The shade behind the words takes the color of the light on the mountain, so it reads as evening or night and not as grey.
const SHADES={morning:'28 38 66',day:'10 36 64',evening:'44 26 62',night:'9 16 42'};
const COURSE_PICS={laps:'laps',superpipe:'superpipe',superstar:'superstar',payday:'payday',jibline:'jibline',freeway:'freeway',dreammaker:'dreammaker',needle:'needle',foundry:'foundry',newyork:'newyork',hollow:'hollow',academy:'academy',bigsnow:'bigsnow'};

/* What stands on the front of the menu, the most important first. A name is a section (DOORS in hub.js), `page:` a page of its own, `go:` another part of the app.
   Whatever is not there right now is left out, and the rest move up. */
const FRONT={solo:['page:map','mountain','story','contests','film','rider','learn','calls','go:gear','go:tricks','page:saves','controls','settings','go:me'],
  multi:['page:online','page:party','page:map','mountain','contests','page:ghosts','page:match','rider','film','go:gear','controls','settings','go:me']};
/* How they fill the grid: one big tile with two beside it, a row of up to four, and small ones for the rest. */
function bento(list){const l=[...list], big=l.shift(), beside=l.splice(0,2), mid=l.splice(0,l.length>8?4:Math.min(4,Math.max(0,l.length-3)));return {big,beside,mid,small:l};}
const picOf=(d,hill)=>d==='mountain'&&hill?hill:PICS[d]?.[0]||'copper';
/* One tile. `d` is a section, or a page or link when `kind` says so. Small ones have no picture. */
function card(d,i,{title,line,note,hill,kind='door',size='mid',pic},esc){
  const go=kind==='go'?`a href="#${d}" data-leave`:`button data-${kind}="${d}"`, face=size==='small'?'':d==='map'?'<canvas></canvas>':`<img src="${PIC(pic||picOf(d,hill))}" alt="" decoding="async" style="object-position:${PICS[d]?.[1]||'50% 50%'}">`;
  return `<${go} class="tile ${size}" style="--i:${i}"><span class="face">${face}</span><span class="words"><b>${esc(title)}</b>${size==='small'?'':`<small>${esc(note||line)}</small>`}</span></${kind==='go'?'a':'button'}>`;
}
// The picture of the place a contest is held at.
const placeOf=(run,mountain)=>PIC(COURSE_PICS[run]||mountain||'contest');

/* Brings a menu to life: the light snow in front of it, everything leaning a little with the pointer, and `seen` for the section you point at. Returns {stop}. */
function wake(menu,{calm=()=>false,seen=()=>{}}={}){
  const canvas=menu.querySelector('.flakes'), ink=canvas.getContext('2d');let last='', wait=0, loop=0, then=0, tx=0, ty=0, x=0, y=0, w=0, h=0;
  menu.addEventListener('error',e=>{const i=e.target, other=PIC('copper');if(i.tagName==='IMG'&&!i.src.endsWith(other))i.src=other;},true);
  const over=e=>{const d=e.target.closest?.('[data-door]')?.dataset.door;if(!d||d===last||menu.classList.contains('inPage')||e.type!=='focusin'&&e.pointerType!=='mouse')return;last=d;clearTimeout(wait);wait=setTimeout(()=>menu.isConnected&&!menu.classList.contains('inPage')&&seen(d),550);};
  menu.addEventListener('pointerover',over);menu.addEventListener('focusin',over);
  const lean=e=>{if(e.pointerType==='mouse'){tx=e.clientX/innerWidth*2-1;ty=e.clientY/innerHeight*2-1;}};addEventListener('pointermove',lean);
  const size=()=>{const k=Math.min(2,devicePixelRatio||1);w=innerWidth;h=innerHeight;canvas.width=w*k;canvas.height=h*k;ink.setTransform(k,0,0,k,0,0);};size();addEventListener('resize',size);
  // Near flakes are big, soft and quick, far ones small and slow.
  const flakes=Array.from({length:46},()=>{const z=Math.random()**2;return {z,x:Math.random(),y:Math.random(),t:Math.random()*6.3};});
  const dot=document.createElement('canvas');dot.width=dot.height=32;{const c=dot.getContext('2d'), g=c.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'#fff');g.addColorStop(.35,'#ffffffb0');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,32,32);}
  const step=now=>{
    loop=0;if(!menu.isConnected)return;const dt=Math.min(.05,(now-then)/1000||0);then=now;
    if(calm()){ink.clearRect(0,0,w,h);menu.style.removeProperty('--px');menu.style.removeProperty('--py');return;}
    const k=1-Math.exp(-dt*4);x+=(tx-x)*k;y+=(ty-y)*k;menu.style.setProperty('--px',x.toFixed(3));menu.style.setProperty('--py',y.toFixed(3));
    ink.clearRect(0,0,w,h);
    for(const f of flakes){f.y+=dt*(.018+.06*f.z);f.t+=dt*(.5+f.z);if(f.y>1.06){f.y=-.06;f.x=Math.random();}
      const r=3+f.z*15, fx=((f.x+Math.sin(f.t)*.008+x*-.03*f.z+1)%1)*w, fy=f.y*h-y*18*f.z;ink.globalAlpha=.75-.42*f.z;ink.drawImage(dot,fx-r/2,fy-r/2,r,r);}
    loop=requestAnimationFrame(step);
  };
  loop=requestAnimationFrame(step);
  return {stop(){cancelAnimationFrame(loop);clearTimeout(wait);removeEventListener('pointermove',lean);removeEventListener('resize',size);}};
}
/* Bent glass: a picture that tells the browser how far to move what is behind a pane, nothing in the middle and more towards the rim, with a slight ripple
   like old window ice. Only Chromium on a computer can do this behind an element. Everyone else gets plain frosted glass. */
const canBend=n=>!!n.userAgentData?.brands?.some(b=>b.brand==='Chromium')&&!n.userAgentData.mobile;
function makeLens(doc){
  const N=128, c=doc.createElement('canvas');c.width=c.height=N;const g=c.getContext('2d'), im=g.createImageData(N,N), rim=u=>Math.sign(u)*Math.max(0,(Math.abs(u)-.55)/.45)**2;
  for(let y=0;y<N;y++)for(let x=0;x<N;x++){const u=x/(N-1)*2-1, v=y/(N-1)*2-1, w=.1*Math.sin(u*7+3*Math.sin(v*4)), z=.1*Math.sin(v*8+3*Math.sin(u*5));im.data.set([128-118*rim(u)+w*127,128-118*rim(v)+z*127,128,255],(y*N+x)*4);}
  g.putImageData(im,0,0);const box=doc.createElement('div');box.setAttribute('aria-hidden','true');box.style.cssText='position:absolute;width:0;height:0;overflow:hidden';
  const lens=(id,much)=>`<filter id="${id}" x="0" y="0" width="1" height="1" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="100%" height="100%" preserveAspectRatio="none" result="bend"/><feDisplacementMap in="SourceGraphic" in2="bend" scale="${much}" xChannelSelector="R" yChannelSelector="G"/></filter>`;
  box.innerHTML=`<svg width="0" height="0">${lens('iceLens',34)}${lens('icePane',110)}</svg>`; // small buttons, and whole pages
  doc.body.append(box);
}
root.DECK={card,bento,FRONT,wake,canBend,makeLens,picOf,placeOf,PIC,PICS,VIEWS,SHADES};if(typeof module!=='undefined')module.exports=root.DECK;
})(globalThis);
