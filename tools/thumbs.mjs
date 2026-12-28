/* Draws public/wardrobe.webp from the real 3D rider. Run it after changing a hat, print or skin: node tools/thumbs.mjs (needs Playwright).
   Give it a file name to also save the pictures at double size. With --kiosk it draws the KIOSK rack instead, public/kioskrack.webp, and with --lodge the lodge shop, public/lodge.webp. */
import { createRequire } from 'node:module'; import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const require = createRequire(import.meta.url), { chromium } = require('playwright'), W = require('../public/wardrobe.js'), KIOSK = process.argv[2] === '--kiosk' && require('../public/kiosk.js'), LODGE = process.argv[2] === '--lodge' && require('../public/lodge.js'), FILE = KIOSK ? 'kioskrack.webp' : LODGE ? 'lodge.webp' : 'wardrobe.webp', root = path.join(import.meta.dirname, '../public'), SIZE = 192;
const base = { ...W.kit('night'), legs: 'plain', jacket: '#7d8f9c', pants: '#8b8673', helmet: '#c8432b', second: '#e9e6dc', skin: '#c98d62', cm: 178, kg: 74 };
const HEAD = { head: 1, dy: .02, d: .98, up: .1, a: .55 };
const TALL = { cone: { dy: .15, d: 1.75 }, bag: { dy: .03, d: 1.45 }, robot: { dy: .08, d: 1.75 }, pumpkin: { dy: .05, d: 1.4 }, snowman: { dy: .09, d: 1.6 }, astro: { dy: .02, d: 1.4 }, crown: { dy: .08, d: 1.3 }, viking: { dy: .08, d: 1.35 }, full: { dy: .02, d: 1.12 } }; // hats that need more room
const SHADES = { round: ['#3d8dff', '#d9a62a'], square: ['#22262b', '#17181a'], aviator: ['#2f8f4a', '#dfe5ea'], cat: ['#8a3fa0', '#d2314a'], visor: ['#ff7a1f', '#f2f1ec'] };
const shot = id => { const [t, k] = id.split('-');
  if (t === 'kit') return { o: W.dress({ ...base, second: undefined, ...W.kit(k), ...(k === 'plain' ? { jacket: '#ff5a2b', pants: '#101a3c', helmet: '#f4f6ff' } : {}) }), ty: .97, d: 4.05, a: .5 };
  if (t === 'hat') return { o: { ...base, hat: k, ...({ mohawk: { helmet: '#17181a', trim: '#7cc043' }, dino: { helmet: '#5c9a45', trim: '#f3c62f' }, bunny: { helmet: '#f1f1ee' }, prop: { helmet: '#c8432b', trim: '#35a7c9' } }[k] || {}) }, ...HEAD, dy: .05, d: 1.12, ...(k === 'cap' ? { a: 2.35 } : {}), ...TALL[k] };
  if (t === 'eyes') return { o: { ...base, eyes: k, hat: k === 'up' || k === 'visor' ? 'helmet' : 'beanie', helmet: '#2a2e2c', face: 'bare', ...(SHADES[k] ? { lens: SHADES[k][0], frame: SHADES[k][1] } : {}) }, ...HEAD, ...(k === 'up' || k === 'visor' ? { dy: .05, d: 1.12 } : {}), a: .4 };
  if (t === 'head') return { o: { ...base, head: k, face: 'bare', eyes: 'shades', hat: 'beanie', helmet: '#2a2e2c' }, ...HEAD, dy: -.02, d: .85, a: .5 };
  if (t === 'face') return { o: { ...base, face: k, helmet: '#2a2e2c', mask: k === 'bandana' ? '#b2322a' : '#1b1e1d' }, ...HEAD, dy: -.04, up: 0, a: .4 };
  if (t === 'fit') return { o: { ...base, fit: k, legs: 'cargo', jacket: '#5f7fa8' }, ty: .95, d: 3.7, up: .15, a: .5 };
  if (t === 'beneath') return { o: W.dress({ ...base, cut: 'vest', beneath: k, jacket: '#3a3f44', second: undefined, inner: k === 'tee' ? '#ece8dc' : '#b9452f' }), ty: 1.17, d: 2.45, up: .1, a: .4 };
  if (t === 'cut') return { o: W.dress({ ...base, cut: k, jacket: { flannel: '#a8322a', workvest: '#a87843' }[k] || '#5f7fa8', ...(/vest/.test(k) ? { second: undefined } : {}) }), ty: 1.17, d: 2.45, up: .1, a: .4 };
  if (t === 'legs') return { o: { ...base, legs: k, pants: { denim: '#5d7489', stripe: '#1d2f6b' }[k] || '#8b8673' }, ty: k === 'bibs' ? .82 : .62, d: k === 'bibs' ? 3 : 2.6, up: .15, a: .75 };
  if (t === 'art' || t === 'board') return { o: { ...base, art: k, ...(W.GROUND[k] ? { deck: W.GROUND[k] } : {}), sport: t === 'board' ? 'board' : 'ski' }, ty: .05, tz: t === 'board' ? .3 : .62, d: 1.35, up: 1.75, a: .45 };
  if (t === 'hands') return { o: { ...base, hands: k, mitts: { work: '#b98a4a', paws: '#7a4a2a', puffy: '#c8432b', bones: '#17181a' }[k] || '#2c3036', cut: 'shell', jacket: '#5f7fa8' }, hand: 1, d: .8, up: .1, a: -1.15 };
  const back = { ty: 1.15, d: 2.6, a: 3.7 };
  const near = { cape: back, wings: back, teddy: back, bumbag: { ty: .95, d: 1.7, a: .4 }, bib: { ty: 1.15, d: 1.9, up: .05, a: .3 }, pack: { ty: 1.2, d: 2.3, a: 3.7 }, scarf: { ty: 1.2, d: 2.5, a: 3.7 }, tail: { ty: .82, d: 2.5, a: 3.8 }, phones: { ...HEAD, dy: .05, d: 1.15 }, camera: { ...HEAD, dy: .09, d: 1.15 }, boombox: { ty: 1.42, d: 1.9, up: .05, a: .95 } }[k] || { ty: 1.23, d: 1.5, up: .05, a: .3 };
  return { o: { ...base, extras: [k], boom: 'high', cut: k === 'chain' ? 'hoodie' : 'shell', jacket: '#4d5a63', deck: '#c8432b', ink: '#f2b84b' }, ...near }; };
// KIOSK pieces are shown from the side their big print is on.
const kioskShot = ([id, o]) => { const top = o.slot === 'top', look = W.dress({ ...base, hat: 'beanie', helmet: '#2a2e2c', [{ top: 'ktop', hat: 'khat', neck: 'kneck' }[o.slot]]: id + '.0' });
  return { o: look, ...(top ? { ty: 1.17, d: 2.1, up: .1, a: o.back ? 3.3 : .25 } : o.type === 'cap' ? { ...HEAD, dy: .05, d: 1.12, a: 2.7 } : o.slot === 'hat' ? { ...HEAD, dy: .05, d: .95, a: .2 } : { ty: 1.23, d: 1.5, up: .05, a: .3 }) }; };
const lodgeShot = o => { const at = { top: { ty: 1.17, d: 2.45, up: .1, a: .4 }, eyes: { ...HEAD, a: .4 }, hat: { ...HEAD, dy: .05, d: 1.12 }, deck: { ty: .05, tz: .62, d: 1.35, up: 1.75, a: .45 }, hands: { hand: 1, d: .8, up: .1, a: -1.15 } }[o.slot];
  return { o: { ...base, ...(o.slot === 'hands' ? { cut: 'shell', jacket: '#5f7fa8' } : {}), ...(o.slot === 'eyes' ? { hat: 'beanie', helmet: '#2a2e2c', face: 'bare' } : {}), ...(o.wear.eyes === 'visor' ? { hat: 'helmet' } : {}), ...o.wear }, ...at, ...TALL[o.wear.hat] }; };
const SHOTS = LODGE ? Object.values(LODGE.items).map(lodgeShot) : KIOSK ? Object.entries(KIOSK.items).map(kioskShot) : W.PICTURES.map(shot);
const page = `<body style="margin:0"><canvas id=c></canvas><script type=module>
import * as THREE from '/vendor/three-0.170.0.module.min.js';import{makeRider}from'/rider.js';import{fetchCloth}from'/tailor.js';import{fetchFabrics}from'/stuff.js';import{fetchPrints}from'/kioskprint.js';import{artOf,PAINTED}from'/artwork.js';await fetchCloth();await fetchFabrics();await fetchPrints();
for(const a in PAINTED)for(const k of ['-ski','-board']){artOf(a+k);while(!artOf(a+k).here.value)await new Promise(r=>setTimeout(r,50));} // the painted graphics have to be here before their picture is taken
const S=${SIZE},X=2,shots=${JSON.stringify(SHOTS)},rows=Math.ceil(shots.length/8),gl=new THREE.WebGLRenderer({canvas:c,antialias:true,preserveDrawingBuffer:true});gl.setSize(S*X,S*X);gl.shadowMap.enabled=true;
const sheet=k=>{const e=document.createElement('canvas');e.width=S*8*k;e.height=S*rows*k;const g=e.getContext('2d');g.imageSmoothingQuality='high';return[e,g]},[small,sg]=sheet(1),[large,lg]=sheet(X);
const s=new THREE.Scene();s.background=new THREE.Color('#b9cbe0');s.add(new THREE.HemisphereLight('#c3dbff','#aebfe0',2.15));
const sun=new THREE.DirectionalLight('#fff0d6',2.35);sun.position.set(5,8,6);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-3,right:3,top:3,bottom:-3});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;s.add(sun);
const back=new THREE.DirectionalLight('#dfe9ff',1.1);back.position.set(-4,4,-6);s.add(back);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60).rotateX(-Math.PI/2),new THREE.MeshLambertMaterial({color:'#eef3f8'}));floor.receiveShadow=true;s.add(floor);const cam=new THREE.PerspectiveCamera(30,1,.05,100);
const used=[];for(const[i,o]of shots.entries()){await new Promise(r=>setTimeout(r));const r=makeRider(o.o);r.pose({crouch:.3});for(let n=0;n<20;n++)r.cloth(.05);r.root.traverse(m=>{if(m.isMesh)m.castShadow=m.receiveShadow=true});s.add(r.root);r.root.updateMatrixWorld(true);
const t=new THREE.Vector3(0,o.ty||0,o.tz||0);if(o.head){r.head.getWorldPosition(t);t.y+=o.dy}if(o.hand)r.hands[1].getWorldPosition(t);cam.position.set(t.x+Math.sin(o.a)*o.d,t.y+(o.up??.3),t.z+Math.cos(o.a)*o.d);cam.lookAt(t);gl.render(s,cam);
const x=i%8*S,y=Math.floor(i/8)*S;lg.drawImage(c,x*X,y*X);sg.drawImage(c,x,y,S,S);s.remove(r.root);used.push(r)} // kept to the end so shaders are only built once
window.done=[small.toDataURL('image/webp',.86),large.toDataURL('image/webp',.92)];</script>`;
const server = http.createServer((q, r) => { if (q.url === '/') { r.setHeader('content-type', 'text/html'); return r.end(page); } try { r.setHeader('content-type', q.url.endsWith('.js') ? 'text/javascript' : 'text/plain'); r.end(fs.readFileSync(path.join(root, path.normalize(q.url)))); } catch { r.statusCode = 404; r.end(); } }).listen(0, '127.0.0.1');
await new Promise(r => server.once('listening', r));
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage(); p.on('pageerror', e => console.error(e.message));
await p.goto(`http://127.0.0.1:${server.address().port}/`, { waitUntil: 'commit' }); await p.waitForFunction(() => window.done, null, { timeout: 300000 });
const [small, big] = await p.evaluate(() => window.done), save = (f, u) => fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64'));
const large = process.argv[KIOSK || LODGE ? 3 : 2]; save(path.join(root, FILE), small); if (large) save(large, big); console.log(SHOTS.length, 'pictures,', fs.statSync(path.join(root, FILE)).size, 'bytes'); await b.close(); server.close();
