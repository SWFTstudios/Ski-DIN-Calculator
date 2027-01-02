/* Painted artwork: the pictures on skis and boards, printed wraps on park boxes and barrels, and the tall flags beside the course.
   All of it is made for this game by tools/art and tools/firstlight and lies in public/art. A picture is fetched the first time something shows it. Until then,
   or without signal, a ski shows a plain drawn graphic and a box its own paint. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
// What each painted graphic is called, and the color of its plain ground. Another base color in the wardrobe repaints only that ground.
export const PAINTED = { koi: '#0d4450', serpent: '#e6d9bd', moth: '#1c1630', ridge: '#f0a058', bloom: '#121513', xray: '#071a2b', chrome: '#c9b8ff', kiosk: '#121214', corvid: '#ede8d9', daybreak: '#101c32', timber: '#3068d6', comet: '#ece3cf', tide: '#7fc0b3', spray: '#14161a' };
const blank = () => { const t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; };
const shelf = new Map();
/* {picture, here}, two shader values. `here` turns 1 once the picture has come. Shared by everyone who shows it. */
export function artOf(name) {
  if (shelf.has(name)) return shelf.get(name);
  const a = { picture: { value: blank() }, here: { value: 0 }, then: [] }; shelf.set(name, a);
  if (typeof document === 'undefined') return a;
  const get = () => fetch(`/art/${name}.webp`).then(r => { if (!r.ok) throw Error('No ' + name); return r.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then(i => {
    const t = new THREE.Texture(i); Object.assign(t, { flipY: false, colorSpace: THREE.SRGBColorSpace, wrapS: (name === 'park' || name === 'firstlight') ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: true, anisotropy: 8, needsUpdate: true });
    a.picture.value.dispose(); a.picture.value = t; a.here.value = 1; a.then.splice(0).forEach(f => f(t)); });
  get().catch(() => new Promise(ok => setTimeout(ok, 8000)).then(get)).catch(e => { shelf.delete(name); console.warn(e.message); });
  return a;
}
/* The part of a ski's shader that shows its picture. The sheet holds the top and the underside side by side, tip up, then a narrow column that says
   where only the plain ground shows. A pair of skis shares one picture: `half` says which side of it this ski is, and a board has all of it. */
export const deckShader = `
uniform sampler2D artA;uniform float artHere,half_;uniform vec3 ground;
vec3 painted(vec2 at,bool top,vec3 deck,vec3 plain){
  float u=top?.5-at.x*.5:.5+at.x*.5,h=top?half_:1.-half_;u=clamp(u,.012,.988);if(half_>-.5)u=(u+h)*.5;float v=clamp(.5-at.y*.5,.002,.998);
  vec3 c=texture2D(artA,vec2((u+(top?0.:1.))*.4,v)).rgb;
  if(top){float m=texture2D(artA,vec2(.8+clamp(u,.01,.99)*.2,v*.498+.001)).r,l=dot(c,vec3(.2126,.7152,.0722))/max(.004,dot(ground,vec3(.2126,.7152,.0722)));vec3 off=abs(deck-ground);if(off.r+off.g+off.b>.006)c=mix(c,deck*clamp(l,.45,1.7),m);}
  return mix(plain,c,artHere);}
`;
export const deckArt = (look, flip, board) => { const a = artOf(look.art + (board ? '-board' : '-ski')); return { artA: a.picture, artHere: a.here, half_: { value: board ? -1 : flip ? 1 : 0 }, ground: { value: new THREE.Color(PAINTED[look.art]) } }; };

/* ---------- the park ----------
   park.webp: rows of print that repeat along a box, `[top, height]` as shares of the picture, one row being LONG metres. Then the tall flags. */
export const ROWS = { tall: [[0, .125], [.125, .125], [.25, .125], [.375, .125]], thin: [[.5, .0469], [.5469, .0469], [.5938, .0469], [.6407, .0469]] }, LONG = 6, FLAGS = 6;
const FLAG = i => [i / 8, .6876, 1 / 8, .3124];
const parkMaterials = new Map();
function materials(firstLight = false) {
  const name = firstLight ? 'firstlight' : 'park';
  if (parkMaterials.has(name)) return parkMaterials.get(name);
  const shown = []; const make = o => { const m = new THREE.MeshPhongMaterial({ visible: false, ...o }); shown.push(m); return m; };
  const mats = { wrap: make({ shininess: 45, specular: '#3a4048', side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }), flag: make({ shininess: 8, specular: '#1c2026', side: THREE.DoubleSide }) };
  parkMaterials.set(name, mats);
  const a = artOf(name), show = t => { for (const m of shown) { m.map = t; m.visible = true; m.needsUpdate = true; } }; a.here.value ? show(a.picture.value) : a.then.push(show); return mats; }
const steady = (a, b) => { const n = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return n - Math.floor(n); };
// Which print a feature gets, or -1 for its own paint. The same one every time you come by.
export const wrapOf = f => f.ledge || f.street || f.giant || f.glass || f.log || f.bone || f.bonk || !(f.box || f.tube && f.w > .5) ? -1 : (n => n < .3 ? -1 : Math.floor((n - .3) / .7 * 4))(steady(Math.round(f.s), Math.round(f.x * 2)));
/* A skin of print. list: [points from the top down, metres since the last one], one after another along the feature. `span` is how much of the row's height
   the points cover, and `back` runs the print the other way, so words read from both sides. */
export function strip(list, kind, which, parent, back, span = 1, firstLight = false) {
  const p = [], u = [], q = [], [v, h] = ROWS[kind][which], n = list[0][0].length; let far = 0;
  list.forEach(([pts, step], i) => { far += step; pts.forEach((a, k) => { p.push(a.x, a.y, a.z); u.push(far / LONG * (back ? -1 : 1), v + h * (.015 + .97 * span * k / (n - 1))); if (i && k) { const b = i * n + k; q.push(b - n - 1, b - n, b - 1, b - 1, b - n, b); } }); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); const m = new THREE.Mesh(g, materials(firstLight).wrap); m.receiveShadow = true; parent.add(m); return m;
}
/* Tall feather flags on bent poles: [{x, y, z, way, art}]. The cloth is one mesh, the poles another. */
export function feathers(spots, parent, firstLight = false) {
  if (!spots.length) return; const p = [], u = [], q = [], pp = [], pq = [], tall = 3.1, wide = .72, N = 14;
  for (const o of spots) { const c = Math.cos(o.way), s = Math.sin(o.way), put = (l, a, x, y, z = 0) => a.push(o.x + x * c + z * s, o.y + y, o.z - x * s + z * c), [U, T, W, H] = FLAG(o.art % FLAGS), base = p.length / 3, arch = t => t < .8 ? 0 : wide * .55 * ((t - .8) / .2) ** 2;
    for (const back of [0, 1]) for (let i = 0; i <= N; i++) { const t = i / N, y = .55 + (tall - .55) * t, l = arch(t), r = wide * (t > .84 ? Math.sqrt(Math.max(0, 1 - ((t - .84) / .16) ** 2)) * .45 + .55 : .86 + .14 * Math.min(1, t * 2)), ripple = .05 * Math.sin(t * 7 + o.x) ; for (const [x, k] of [[l, 0], [Math.max(l + .01, r), 1]]) { put(3, p, x, y, k * ripple + (back ? -.004 : .004)); const m = x / wide; u.push(U + W * (.02 + .96 * (back ? 1 - m : m)), T + H * (.99 - .98 * t)); } if (i) { const a = base + back * (N + 1) * 2 + i * 2; back ? q.push(a - 2, a, a - 1, a - 1, a, a + 1) : q.push(a - 2, a - 1, a, a - 1, a + 1, a); } }
    const b = pp.length / 3; for (let i = 0; i <= 12; i++) { const t = i / 12, y = t * tall - .3 * (1 - t), k = (y - .55) / (tall - .55), x = arch(Math.max(0, k)), r = .021 - .011 * t; for (const [a, z] of [[-r, 0], [0, r], [r, 0], [0, -r]]) put(3, pp, x + a - .012, y, z); if (i) for (let j = 0; j < 4; j++) { const n = b + (i - 1) * 4 + j, m = b + (i - 1) * 4 + (j + 1) % 4; pq.push(n, m, n + 4, m, m + 4, n + 4); } } }
  const mesh = (p, u, q, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (u) g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); const x = new THREE.Mesh(g, m); x.castShadow = true; parent.add(x); };
  mesh(p, u, q, materials(firstLight).flag); mesh(pp, null, pq, pole ||= new THREE.MeshPhongMaterial({ color: '#1d2126', shininess: 60 }));
}
let pole = null;
