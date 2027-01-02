/* The pause menu's picture cards (rideOptions in hub.js puts them in place, pausemenu.css dresses them).
   They fill the screen as a bento grid: the most important biggest, then smaller and smaller, beside a window on the moment you stopped in. */
(function(root){
'use strict';
const PIC=k=>`relief/${k}-card.webp`;
// A picture for each section: the game itself, photographed by tools/doorshots.mjs. `at` is the part of it a narrow card shows.
const PICS={demo:['laps','50% 50%'],story:['door-story','56% 62%'],calls:['door-calls','22% 70%'],mountain:['copper','50% 30%'],contests:['contest','50% 40%'],friends:['door-friends','52% 72%'],film:['door-film','44% 48%'],
  rider:['door-rider','70% 34%'],learn:['academy','50% 60%'],controls:['door-controls','40% 90%'],settings:['superpipe','50% 45%']};
// Where the camera goes while a section is lit or open: r metres away, e how high (in radians), front how far round from the rider's face.
const VIEWS={story:{r:5.6,e:.1,front:2.5},calls:{r:3.1,e:.16,front:-.7},mountain:{r:10,e:.3,front:2.7},contests:{r:4.8,e:.02,front:.6},friends:{r:6.4,e:.14,front:1.1},film:{r:4.6,e:.03,front:-1.5},rider:{r:3,e:.1,front:.45},learn:{r:4.6,e:.3,front:-2.4},controls:{r:3,e:.3,front:-1.1}};
// The shade behind the words takes the color of the light on the mountain, so it reads as evening or night and not as grey.
const SHADES={morning:'28 38 66',day:'10 36 64',evening:'44 26 62',night:'9 16 42'};
const COURSE_PICS={laps:'laps',superpipe:'superpipe',superstar:'superstar',payday:'payday',jibline:'jibline',freeway:'freeway',dreammaker:'dreammaker',needle:'needle',foundry:'foundry',newyork:'newyork',hollow:'hollow',academy:'academy',bigsnow:'bigsnow'};

/* What stands on the front of the menu, the most important first. Few enough to read at a glance, for a child or for somebody who never plays: whatever is wanted less often
   is in MORE, one press away. A name is a section (DOORS in hub.js), `page:` a page of its own, `go:` another part of the app. Whatever is not there right now is left out. */
const FRONT={solo:['page:map','mountain','story','contests','rider','learn','settings','more'],multi:['page:online','page:party','page:map','mountain','contests','rider','settings','more'],demo:['page:demo','story','page:weather','rider','film','learn','page:full','more']};
const RIDER_LINKS=['go:gear','go:me'];
const MORE={solo:['film','page:photo','calls','go:tricks','page:pals','page:share','page:saves','controls'],multi:['page:pals','page:share','page:ghosts','page:match','film','page:photo','go:tricks','learn','controls'],demo:['page:map','calls','go:tricks','page:saves','settings','controls']};
/* One line about every page, for its tile: what you do there, in a rider's words, but clear to somebody who has never been on snow. Say what it is before being funny, and keep it under
   55 characters. A new page needs a line here, and the line needs its words in the four languages (docs/languages.md). `more`, `gear`, `tricks` and `me` are no pages of the menu but have tiles too. */
const SAY={pals:'Your homies’ newest clips. Drop them a cheer', demo:'Tick off everything there is to try',full:'Every mountain, all seven acts, and your friends',
  share:'Bring a friend, rate the game, test new stuff first', saves:'Save your spot, go back, or start fresh', skills:'Land tricks, stack XP, level up', crew:'The homies who ride with you',
  map:'Tap your next spot and signs lead the way', online:'Up to eight homies, one mountain', party:'Everybody on one screen. Couch session!',
  ghosts:'Chase a friend’s best line', match:'Call a trick, pass the phone. Can they match it?', story:'See what’s next and get after it',
  texts:'See what the crew is up to', kit:'Give your phone some style: colors, cases, ringtones', dares:'Pull off a dare, get paid',
  favors:'Help people out for food, cash and gear', patrol:'Know the rules, ride safe, keep your pass', people:'Who’s stoked to see you, and who isn’t',
  mountain:'Find your next mountain and drop in', hill:'Packed or empty, signs, and how you get up there', finds:'Hunt for secret gear and lost mittens',
  weather:'Blue sky, snowstorm or night laps. You pick', gallery:'Ride whole mountains other players built', worlds:'Shape your own mountain, top to bottom',
  parks:'Set up jumps and rails, then session them', practice:'Hit one jump or rail till it’s dialed', riders:'The computer rides like your friends do',
  record:'Catch every run on camera', film:'Plan your shots, ride them, make a movie', photo:'Make your shots look real, then share them', aid:'From full help to all on you',
  rider:'Skis or board, your stance, poles and bindings', flag:'Rep your nation on your jacket', colors:'Two colors that make the game yours', academy:'Short lessons, no stress. Falling costs nothing',
  news:'The freshest stuff in the game', help:'Every move, in plain words', keyboard:'See every key and make it yours',
  controls:'Set up the thumb pads your way', controller:'Plug in, then set the buttons your way', phone:'Turn your phone into the controller',
  rumble:'Feel the snow in your hands', sound:'Crunchy snow, wind, and the DJ at the lodge', camera:'Follow close, or look through the goggles',
  graphics:'Extra pretty or extra smooth', speed:'Pick km/h or mph, and how signs look', language:'Play in the language you shred in',
  privacy:'What we count, and your say in it', screen:'Just you and the mountain', landing:'How your body soaks up a landing', gear:'Skis, boards and fits with style',
  tricks:'How to do every trick, step by step', me:'Your tricks, your clips, your style', more:'All the other good stuff',
  contests:'Slopestyle, pipe and races. Go get that podium'};
/* How they fill the grid: one big tile with two beside it, a row of up to four, and a bar for the last one, which is More. */
function bento(list){const l=[...list], last=l.length>3?[l.pop()]:[], big=l.shift(), beside=l.splice(0,2), mid=l.splice(0,4);return {big,beside,mid,small:[...l,...last]};}
const picOf=(d,hill)=>d==='mountain'&&hill?hill:PICS[d]?.[0]||'copper';
/* A drawing on every tile, so you can find your way without reading. 24 by 24, lines only. A page without one gets its section's. */
const gear='<circle cx="12" cy="12" r="3.4"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>', people='<circle cx="8.5" cy="8.5" r="3.2"/><path d="M2.5 19.5c.5-4 2.7-5.8 6-5.8s5.5 1.8 6 5.8M15 5.6a3.2 3.2 0 0 1 0 5.9M17.3 14.2c2.4.6 3.8 2.4 4.2 5.3"/>', phone='<rect x="7" y="2.5" width="10" height="19" rx="2.4"/><path d="M11 18.4h2"/>', pad='<path d="M7.5 7h9c3 0 4.5 3.5 5 8 .3 3-2.6 3.6-4.2 1.200L15.8 14H8.200l-1.5 2.200C5.1 18.6 2.2 18 2.5 15 3 10.5 4.5 7 7.5 7zM8 9v3M6.5 10.500h3M16 10.500h.01"/>', peaks='<path d="M2 19.5 9 6l4.5 8L16 10l6 9.500zM7 10l2 1.5 2-1.5"/>', person='<circle cx="12" cy="8" r="3.6"/><path d="M5 20c.6-4.6 3.2-6.6 7-6.600s6.4 2 7 6.6"/>', flag='<path d="M5 21.500V3.500M5 4.500c5-2.5 8 2.5 14 0v9c-6 2.5-9-2.5-14 0"/>';
const ICONS={flag,photo:'<path d="M3 7.5h4.500L9 5h6l1.500 2.500H21v12H3z"/><circle cx="12" cy="13" r="3.600"/>',pals:'<path d="M12 20.500S3.500 15.500 3.500 9.300A4.600 4.600 0 0 1 12 6.700a4.600 4.600 0 0 1 8.500 2.600c0 6.200-8.500 11.200-8.500 11.200z"/>',demo:'<path d="M4 6.5l1.8 1.8L9 5M4 13l1.8 1.8L9 11.500M4 19.500l1.8 1.8L9 18M12.5 7H20M12.5 13.500H20M12.5 20H20"/>',full:peaks,share:'<path d="M12 15V3M7.5 7.500 12 3l4.5 4.500M6 11H4v10h16V11h-2"/>',map:'<path d="M12 21.500s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="9.5" r="2.5"/>',mountain:peaks,story:'<path d="M12 6.500C9.5 4.5 6 4.2 3 4.800v13.700c3-.6 6.5-.3 9 1.7 2.5-2 6-2.3 9-1.700V4.800c-3-.6-6.5-.3-9 1.700zM12 6.500v13.7"/>',
  contests:'<path d="M7 3.500h10V9a5 5 0 0 1-10 0zM7 5H3.500c0 3.5 1.5 5 3.8 5.300M17 5h3.500c0 3.5-1.5 5-3.8 5.300M12 14v4M8 20.500h8M9.5 18h5"/>',rider:'<path d="M4 14a8 8 0 0 1 16 0v3.500a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4.5 12h15v3.500H13l-1-1.2-1 1.200H4.500z"/>',learn:'<path d="M1.5 9.5 12 5l10.5 4.500L12 14zM6 11.500V17c3.5 2.7 8.5 2.7 12 0v-5.500M22.5 9.500V15"/>',settings:gear,
  more:'<path d="M4.5 7h15M4.5 12h15M4.5 17h15"/>',film:'<rect x="2.5" y="6.5" width="13" height="11" rx="2"/><path d="m15.5 11 6-3.500v9l-6-3.5"/>',calls:phone,friends:people,controls:pad,gear:'<path d="M7 21.500V6c0-2 .5-3 1.5-3.500M12 21.500V6c0-2 .5-3 1.5-3.500M5.5 13h3M10.5 13h3M19 3v18.500M17 18h4"/>',tricks:'<path d="M20 12a8 8 0 1 1-2.5-5.800M20 2.500v4.500h-4.5"/><path d="m9.5 12 2 2 3.5-4"/>',me:person,
  saves:'<path d="M4 4h13l3 3v13H4zM8 4v5h7V4M8 20v-6h8v6"/>',online:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.200M12 3.400c5 5.2 5 12 0 17.200M12 3.400c-5 5.2-5 12 0 17.2"/>',party:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/>',match:people,riders:people,crew:people,people:people,ghosts:'<path d="M5 20.500V11a7 7 0 0 1 14 0v9.500l-2.4-2-2.3 2-2.3-2-2.3 2-2.3-2zM9.5 10.500v1M14.5 10.500v1"/>',
  sound:'<path d="M3.5 9.500v5h3.500l5 4.500V5L7 9.500zM15.5 9a4.5 4.5 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/>',camera:'<path d="M3 7.500h4L8.5 5h7L17 7.500h4v12H3z"/><circle cx="12" cy="13" r="3.6"/>',graphics:'<rect x="3" y="4.5" width="18" height="12" rx="1.5"/><path d="M8.5 20.500h7M12 16.500v4"/>',speed:'<path d="M4 18a9 9 0 1 1 16 0M12 14l4-5.5"/>',language:'<path d="M3 5h18v11.500H11l-4.5 4v-4H3zM7.5 9h9M7.5 12.500h6"/>',screen:'<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>',landing:'<path d="M12 3v11M7.5 10l4.5 4.5 4.5-4.500M4 20c5-2.5 11-2.5 16 0"/>',
  weather:'<path d="M12 2.500v19M3.8 7.200l16.4 9.600M20.2 7.2 3.8 16.800M9.5 4.5 12 7l2.5-2.500M9.5 19.5 12 17l2.5 2.5"/>',worlds:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.200M12 3.400c5 5.2 5 12 0 17.200M12 3.400c-5 5.2-5 12 0 17.2"/>',gallery:'<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.200M12 3.400c5 5.2 5 12 0 17.200M12 3.400c-5 5.2-5 12 0 17.2"/>',finds:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5.5 5.5"/>',parks:'<path d="M2.5 19.500c6 0 8-2.5 11-9l3-.5v9.500zM19 19.500h2.5"/>',practice:'<path d="M2.5 19.500c6 0 8-2.5 11-9l3-.5v9.500zM19 19.500h2.5"/>',
  aid:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.500a2.6 2.6 0 1 1 3.7 2.400c-.8.4-1.2.9-1.2 1.800M12 16.800v.01"/>',help:'<path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9.5 9.500a2.6 2.6 0 1 1 3.7 2.400c-.8.4-1.2.9-1.2 1.800M12 16.800v.01"/>',colors:'<path d="M12 3s6.5 7 6.5 11.500a6.5 6.5 0 0 1-13 0C5.5 10 12 3 12 3z"/>',record:'<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="3.5"/>',texts:'<path d="M3 5h18v11.500H11l-4.5 4v-4H3z"/>',
  keyboard:'<rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7.5 14h9"/>',phone,rumble:'<rect x="8" y="4" width="8" height="16" rx="2"/><path d="M4.5 8.500v7M19.5 8.500v7"/>',news:'<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.100L6.4 20l1.2-6.200L3 9.500l6.3-.8z"/>',skills:'<path d="m12 3 2.7 5.7 6.3.8-4.6 4.3 1.2 6.2-5.6-3.100L6.4 20l1.2-6.200L3 9.500l6.3-.8z"/>',patrol:'<path d="M9 3.500h6V9h5.500v6H15v5.500H9V15H3.500V9H9z"/>',dares:flag,academy:flag,hill:people};
const icon=(...ids)=>`<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[ids.find(k=>ICONS[k])]||gear}</svg>`;
/* One tile: a drawing, a word or two, and a line about it where there is room. `d` is a section, or a page or link when `kind` says so. Bars (small) and slabs have no picture. */
function card(d,i,{title,line,note,hill,kind='door',size='mid',pic,door,more},esc){
  const go=kind==='go'?`a href="#${d}" data-leave`:`button data-${kind}="${d}"`, bare=size==='small'||(size==='slab'&&door!=='rider'), face=bare?'':d==='map'?'<canvas></canvas>':`<img src="${PIC(pic||(door==='rider'&&({me:'door-friends',aid:'academy',flag:'contest',colors:'door-story',rider:'mammoth'})[d])||picOf(door||d,hill))}" alt="" decoding="async" style="object-position:${PICS[door||d]?.[1]||'50% 50%'}">`, say=kind==='page'&&(size==='mid'||size==='beside')?note||line:line||note, now=line&&note&&(size==='slab'||size==='big')?note:''; // where there is room: what it is, and under it what it is set to now
  return `<${go} class="tile ${size}" style="--i:${i}">${bare?'':`<span class="face">${face}</span>`}<span class="words">${icon(d.replace('@',''),door)}<b>${esc(title)}</b>${more?`<small class="inside">${more.map(t=>`<span>${esc(t)}</span>`).join('')}</small>`:say?`<small>${esc(say)}</small>`:''}${now?`<small class="now">${esc(now)}</small>`:''}</span></${kind==='go'?'a':'button'}>`;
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
root.DECK={card,SAY,bento,FRONT,MORE,RIDER_LINKS,icon,wake,canBend,makeLens,picOf,placeOf,PIC,PICS,VIEWS,SHADES};if(typeof module!=='undefined')module.exports=root.DECK;
})(globalThis);
