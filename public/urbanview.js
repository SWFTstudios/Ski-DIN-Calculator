/* What the shapes in urban.js look like, and everything that stands along a street event. Painted plywood on scaffolding, containers, concrete barriers,
   tables, bins, lights, loudspeakers. All of it is drawn by code, and nothing on it is a real brand. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { drawSignature } from './signatures.js';
import { drawTownThing } from './townjibs.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), mix = (a, b, t) => a + (b - a) * t;
const mats = new Map(), paint = (color, o = {}) => { const k = color + JSON.stringify(o); if (!mats.has(k)) mats.set(k, new THREE.MeshPhongMaterial({ color, shininess: 10, specular: '#20262e', ...o })); return mats.get(k); };
const steel = () => paint('#9aa4b2', { shininess: 70, specular: '#8a96a8' }), dark = () => paint('#1b1f25'), wood = () => paint('#b98a54'), white = () => paint('#eef3fb');
const canvas = (w, h, draw, wrap) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wrap) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };
const rand = k => { const n = Math.sin(k * 127.1 + 11.7) * 43758.5453; return n - Math.floor(n); };
const put = (g, m, parent, shade = true) => { const x = new THREE.Mesh(g, m); x.castShadow = shade; x.receiveShadow = true; parent.add(x); return x; };
const box = (w, h, d, m, p, parent, way = 0) => { const x = put(new THREE.BoxGeometry(w, h, d), m, parent); x.position.copy(p); x.rotation.y = way; return x; };
const pole = (a, b, r, m, parent) => { const d = V().subVectors(b, a), x = put(new THREE.CylinderGeometry(r, r, d.length(), 6), m, parent); x.position.addVectors(a, b).multiplyScalar(.5); x.quaternion.setFromUnitVectors(UP, d.normalize()); return x; };
const fontOf = (px, more = '') => `${more}italic 800 ${px}px "Barlow Condensed","Arial Narrow",system-ui,sans-serif`;
/* The paint on wall rides: four designs in one picture, two by two. Sheets of plywood 1.22 m wide show through as seams with a row of screws. */
let murals = null;
const LOOKS = [['#15191b', '#ceff29', '#f3f2ec'], ['#e2408f', '#ffd23a', '#1d2b53'], ['#1f5fb8', '#f3f2ec', '#ff6a13'], ['#f3f2ec', '#15191b', '#e0392f']];
const mural = () => murals ||= new THREE.MeshPhongMaterial({ vertexColors: true, side: THREE.DoubleSide, shininess: 22, specular: '#2a2f36', map: canvas(2048, 1024, (x, W, H) => LOOKS.forEach(([back, a, b], i) => {
  const w = W / 2, h = H / 2, X = i % 2 * w, Y = (i >> 1) * h; x.save(); x.beginPath(); x.rect(X, Y, w, h); x.clip(); x.translate(X, Y); x.fillStyle = back; x.fillRect(0, 0, w, h);
  x.fillStyle = a; if (i === 0) { for (let k = -2; k < 9; k++) { x.beginPath(); x.moveTo(k * 170, h); x.lineTo(k * 170 + 60, h); x.lineTo(k * 170 + 300, 0); x.lineTo(k * 170 + 240, 0); x.fill(); } }
  else if (i === 1) { for (let k = 0; k < 7; k++) { x.beginPath(); x.arc(90 + k * 160, 130 + 230 * rand(k + 3), 40 + 80 * rand(k), 0, 7); x.fill(); } }
  else if (i === 2) { for (let k = 0; k < 6; k++) { x.beginPath(); x.moveTo(k * 200 - 60, h); x.lineTo(k * 200 + 60, 60 + 180 * rand(k)); x.lineTo(k * 200 + 190, h); x.fill(); } } else for (let k = 0; k < 48; k++) if ((k + (k / 12 | 0)) % 2) x.fillRect(k % 12 * 86, (k / 12 | 0) * 128, 86, 128);
  x.fillStyle = b; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = fontOf(190); x.lineWidth = 26; x.lineJoin = 'round'; x.strokeStyle = back; x.strokeText('SWFT SNOW', w / 2, h * .46); x.fillText('SWFT SNOW', w / 2, h * .46);
  x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; for (let k = 1; k < 6; k++) { x.beginPath(); x.moveTo(k * w / 6, 0); x.lineTo(k * w / 6, h); x.stroke(); for (let y = 16; y < h; y += 46) { x.fillStyle = 'rgba(0,0,0,.4)'; x.fillRect(k * w / 6 - 9, y, 4, 4); x.fillRect(k * w / 6 + 6, y, 4, 4); } }
  for (let k = 0; k < 90; k++) { x.strokeStyle = `rgba(${rand(k) < .5 ? '255,255,255' : '20,20,20'},.16)`; x.lineWidth = 1 + 2 * rand(k + 9); const u = rand(k + 20) * w, v = h * (.35 + .6 * rand(k + 40)); x.beginPath(); x.moveTo(u, v); x.lineTo(u + 60 + 160 * rand(k + 60), v - 40 + 60 * rand(k + 80)); x.stroke(); } // where bases and edges have been
  x.restore(); })) });
/* A wall ride: the sheet you ride, snow packed into its foot, and the scaffolding that holds it up. `place(s, x, y)` is a spot in the world, `ground(s, x)` the snow. */
export function drawWall(f, place, ground, parent, seed = 0) {
  const base = a => { const [s, x] = f.put(Math.max(0, Math.min(f.long, a)), -.15); return ground(s, x); }, spot = (a, b, y) => { const [s, x] = f.put(a, b); return place(s, x, base(a) + y); };
  const N = Math.ceil(f.long / .6), us = [...Array.from({ length: 8 }, (_, i) => f.curl * i / 7), ...Array.from({ length: 6 }, (_, i) => mix(f.curl, f.rim, (i + 1) / 6))], M = us.length, p = [], u = [], c = [], q = [], k = seed % 4, U = k % 2 / 2, W = 1 - (k >> 1) / 2 - .5;
  for (let i = 0; i <= N; i++) us.forEach((v, j) => { const a = f.long * i / N, o = f.at(v), w = spot(a, o.b - .01, o.y + .015); p.push(w.x, w.y, w.z); u.push(U + .5 * (f.side > 0 ? i / N : 1 - i / N), W + .5 * v / f.rim); c.push(1, 1, 1);
    if (i && j) { const n = i * M + j; f.side > 0 ? q.push(n - M - 1, n - 1, n - M, n - M, n - 1, n) : q.push(n - M - 1, n - M, n - 1, n - M, n, n - 1); } });
  const sheet = new THREE.BufferGeometry(); for (const [n, v, s] of [['position', p, 3], ['uv', u, 2], ['color', c, 3]]) sheet.setAttribute(n, new THREE.Float32BufferAttribute(v, s)); sheet.setIndex(q); sheet.computeVertexNormals(); put(sheet, mural(), parent);
  // Snow over the first bit of the curve, ragged at the top.
  { const p = [], q = [], n = Math.ceil(f.long / .35); for (let i = 0; i <= n; i++) { const a = f.long * i / n, top = f.curl * (.3 + .16 * rand(i + seed * 40)); [-.5, 0, .5, 1].forEach((t, j) => { const o = f.at(Math.max(0, t) * top), w = spot(a, o.b + Math.min(0, t) - .02, o.y + (t < 0 ? -.03 : .035)); p.push(w.x, w.y, w.z); if (i && j) { const m = i * 4 + j; f.side > 0 ? q.push(m - 5, m - 1, m - 4, m - 4, m - 1, m) : q.push(m - 5, m - 4, m - 1, m - 4, m, m - 1); } }); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); put(g, paint('#eef3fb', { side: THREE.DoubleSide }), parent, false); }
  const top = f.at(f.rim); pole(spot(0, top.b, top.y + .03), spot(f.long, top.b, top.y + .03), .045, paint('#ff6a13', { emissive: '#7a2600' }), parent); // the top edge
  if (f.back === false) return;
  const n = Math.max(2, Math.round(f.long / 2)), B = f.deep + .55, m = steel();
  for (let i = 0; i <= n; i++) { const a = mix(.06, f.long - .06, i / n); pole(spot(a, B, -.4), spot(a, B, f.h + .1), .03, m, parent); pole(spot(a, .25, -.05), spot(a, B, .1), .03, m, parent); const mid = f.at(f.rim * .62); pole(spot(a, mid.b + .03, mid.y), spot(a, B, mid.y), .03, m, parent); pole(spot(a, mid.b + .03, mid.y), spot(a, B, .1), .03, m, parent); pole(spot(a, top.b, top.y - .05), spot(a, B, top.y - .05), .03, m, parent);
    if (i) { const b = mix(.06, f.long - .06, (i - 1) / n); for (const y of [.35, f.h * .55, f.h]) pole(spot(b, B, y), spot(a, B, y), .025, m, parent); pole(spot(b, B, .35), spot(a, B, f.h * .55), .022, m, parent); } }
}
/* Rails that are something else: a barrier, tables, a roof, a bin. Says whether it drew it. */
export function drawLook(f, at, top, floor, parent) {
  if (f.look === 'barrier') {
    const prof = [[-.3, 0], [-.3, .08], [-.17, .33], [-.12, .81], [.12, .81], [.17, .33], [.3, .08], [.3, 0]], n = Math.max(1, Math.round((f.off - f.on) / 3));
    for (let i = 0; i < n; i++) { const a = mix(f.on, f.off, i / n) + .02, b = mix(f.on, f.off, (i + 1) / n) - .02, p = [], q = [], K = prof.length; for (const d of [a, b]) for (const [x, y] of prof) { const o = at(d, x, top(d) - .81 + y - (y ? 0 : .3)); p.push(o.x, o.y, o.z); }
      for (let j = 0; j < K; j++) { const k = (j + 1) % K; q.push(j, k, j + K, k, k + K, j + K); } for (const o of [0, K]) for (let j = 1; j < K - 1; j++) q.push(...(o ? [o, o + j, o + j + 1] : [o, o + j + 1, o + j]));
      const g0 = new THREE.BufferGeometry(); g0.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g0.setIndex(q); const g = g0.toNonIndexed(); g.computeVertexNormals(); put(g, paint(i % 2 ? '#d9d6cc' : f.colour, { side: THREE.DoubleSide }), parent);
      for (const s of [-1, 1]) box(.03, .16, (b - a) * .8, paint(i % 2 ? '#e0392f' : '#ff8a1f', { emissive: '#5a1a00' }), at((a + b) / 2, s * .145, top((a + b) / 2) - .2), parent).rotation.x = Math.atan2(top(a) - top(b), b - a); }
    for (const s of [-1, 1]) pole(at(f.on, s * .115, top(f.on)), at(f.off, s * .115, top(f.off)), .02, steel(), parent); return true;
  }
  if (f.look === 'desk') { // a long top on closed sides, snow blown up to it
    const m = paint(f.colour), a = f.on, b = f.off, mid = (a + b) / 2, tip = Math.atan2(top(a) - top(b), b - a);
    box(f.w, .05, b - a, m, at(mid, 0, top(mid) - .025), parent).rotation.x = tip; box(f.w - .1, .7, b - a - .1, paint('#5c6169'), at(mid, 0, top(mid) - .4), parent).rotation.x = tip;
    for (const s of [-1, 1]) pole(at(a, s * f.w / 2, top(a)), at(b, s * f.w / 2, top(b)), .02, steel(), parent); return true;
  }
  if (f.look === 'table') {
    const n = Math.max(1, Math.round((f.off - f.on) / 2.1)), m = paint(f.colour), tip = Math.atan2(top(f.on) - top(f.off), f.off - f.on);
    for (let i = 0; i < n; i++) { const a = mix(f.on, f.off, i / n) + .04, b = mix(f.on, f.off, (i + 1) / n) - .04, mid = (a + b) / 2, y = top(mid);
      for (let k = 0; k < 5; k++) box(.14, .04, b - a, m, at(mid, -.3 + k * .15, y - .02), parent).rotation.x = tip;
      for (const s of [-1, 1]) { for (const o of [-.07, .08]) box(.13, .04, b - a, m, at(mid, s * .72 + o, y - .29), parent).rotation.x = tip; for (const d of [a + .3, b - .3]) pole(at(d, s * .2, top(d) - .05), at(d, s * .66, top(d) - .95), .035, dark(), parent); }
      for (const d of [a + .3, b - .3]) pole(at(d, -.72, top(d) - .33), at(d, .72, top(d) - .33), .03, dark(), parent); }
    for (const s of [-1, 1]) pole(at(f.on, s * .37, top(f.on) - .005), at(f.off, s * .37, top(f.off) - .005), .018, steel(), parent); return true;
  }
  if (f.look === 'roof') { // planks across, a board up each side, a steel edge and a frame of beams under it
    const n = Math.ceil((f.off - f.on) / .19), l = (f.off - f.on) / n, w = f.w / 2, tone = ['#b98a54', '#c49a63', '#a97b48'];
    for (let i = 0; i < n; i++) { const d = f.on + l * (i + .5); box(f.w, .035, l * 1.03, paint(tone[Math.floor(rand(i + f.s) * 3)]), at(d, 0, top(d) - .02), parent).rotation.x = Math.atan2(top(d - .05) - top(d + .05), .1); }
    for (const s of [-1, 1]) { const p = [], q = [], m = 12; for (let i = 0; i <= m; i++) { const d = mix(f.on, f.off, i / m), y = top(d) - .03; p.push(...at(d, s * (w - .02), y).toArray(), ...at(d, s * (w - .02), Math.min(y, floor(d, s * w)) - .2).toArray()); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); put(g, paint('#8a6236', { side: THREE.DoubleSide }), parent);
      for (let i = 0; i < m; i++) { const a = mix(f.on, f.off, i / m), b = mix(f.on, f.off, (i + 1) / m); pole(at(a, s * w, top(a) - .005), at(b, s * w, top(b) - .005), .022, steel(), parent); if (i % 2) pole(at(a, s * (w + .015), top(a) - .06), at(a, s * (w + .015), floor(a, s * w) - .1), .035, paint('#6f4d29'), parent); } }
    return true;
  }
  if (f.look === 'bin') {
    const mid = (f.on + f.off) / 2, l = f.off - f.on, y = top(mid), tip = Math.atan2(top(f.on) - top(f.off), l), m = paint(f.colour, { shininess: 30 });
    box(f.w, .9, l, m, at(mid, 0, y - .53), parent).rotation.x = tip; box(f.w + .08, .07, l + .06, dark(), at(mid, 0, y - .035), parent).rotation.x = tip;
    for (const s of [-1, 1]) { for (const d of [-.3, 0, .3]) box(.05, .8, .09, m, at(mid + d * l, s * (f.w / 2 + .02), y - .55), parent); for (const d of [f.on + .2, f.off - .2]) { const w = put(new THREE.CylinderGeometry(.12, .12, .08, 10).rotateZ(Math.PI / 2), dark(), parent); w.position.copy(at(d, s * (f.w / 2 - .12), top(d) - 1.04)); } pole(at(f.on, s * f.w / 2, top(f.on)), at(f.off, s * f.w / 2, top(f.off)), .02, steel(), parent); } return true;
  }
  return (drawSignature(f, at, top, floor, parent) || drawTownThing(f, at, top, floor, parent));
}
let ribs = null; const skins = {};
const corrugated = () => ribs ||= canvas(256, 64, (x, w, h) => { for (let i = 0; i < 8; i++) { const g = x.createLinearGradient(i * 32, 0, i * 32 + 32, 0); g.addColorStop(0, '#8a8a8a'); g.addColorStop(.25, '#ffffff'); g.addColorStop(.5, '#ffffff'); g.addColorStop(.75, '#9a9a9a'); g.addColorStop(1, '#8a8a8a'); x.fillStyle = g; x.fillRect(i * 32, 0, 32, h); } });
export function drawStand(f, place, ground, parent) {
  const S = f.s + f.long / 2, y = ground(S, f.x), g = new THREE.Group(); g.position.copy(place(S, f.x, y)); g.rotation.order = 'YXZ'; g.rotation.y = f.way || 0; parent.add(g);
  if (f.look === 'container') {
    const key = f.colour || '#c4392b', skin = skins[key] ||= new THREE.MeshPhongMaterial({ color: key, map: corrugated(), shininess: 24, specular: '#2a2f36' }); put(new THREE.BoxGeometry(f.wide, f.h, f.long).translate(0, f.h / 2 - .1, 0), skin, g);
    for (const x of [-1, 1]) for (const z of [-1, 1]) box(.14, f.h + .04, .14, paint(key), V(x * f.wide / 2, f.h / 2 - .1, z * f.long / 2), g); for (const x of [-.42, -.16, .16, .42]) pole(V(x * f.wide / 1.2, .1, -f.long / 2 - .05), V(x * f.wide / 1.2, f.h - .3, -f.long / 2 - .05), .02, steel(), g);
    box(f.wide - .1, .16, f.long - .1, white(), V(0, f.h - .04, 0), g); return;
  }
  box(f.wide, f.h, f.long, paint(f.colour || '#6b4b2f'), V(0, f.h / 2, 0), g); box(f.wide + .04, .1, f.long + .04, white(), V(0, f.h, 0), g);
}
/* The drop-in tower. The snow on it belongs to the hill. This is what holds it up: pipes, planks, cloth round the sides and a gate over the start. */
export function drawTower(f, place, ground, parent) {
  const w = f.wide / 2 + .42, high = d => f.shape(Math.max(.01, Math.min(f.end - .01, d))), low = d => ground(f.s + d, f.x + w + 1.2), m = steel(), at = (d, x, y) => place(f.s + d, f.x + x, y);
  for (const s of [-1, 1]) {
    const p = [], q = [], u = []; for (let i = 0; i <= 16; i++) { const d = f.end * i / 16, g = low(d), t = g + high(d) + .12, a = at(d, s * w, t), b = at(d, s * w, g - .3); p.push(a.x, a.y, a.z, b.x, b.y, b.z); u.push(d / 5, (t - g) / 1.3, d / 5, 0); if (i) { const k = i * 2; q.push(k - 2, k, k - 1, k - 1, k, k + 1); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); put(g, cloth(), parent);
    for (let d = .1; d < f.end - 2; d += 2) { pole(at(d, s * (w + .06), low(d) - .3), at(d, s * (w + .06), low(d) + high(d) + (d < f.deck ? 1.15 : .3)), .03, m, parent); }
    pole(at(.1, s * (w + .06), low(.1) + high(.1) + 1.1), at(f.deck, s * (w + .06), low(f.deck) + high(f.deck) + 1.1), .03, m, parent);
    pole(at(f.deck, s * (w + .1), low(f.deck)), at(f.deck, s * (w + .1), low(f.deck) + f.h + 3.7), .07, dark(), parent);
  }
  const y = low(0), back = put(new THREE.PlaneGeometry(w * 2, f.h + .3), cloth(), parent); back.position.copy(at(-.35, 0, y + f.h / 2)); const g = low(f.deck) + f.h + 3.4, sign = put(new THREE.PlaneGeometry(w * 2, 1), banner(), parent); sign.position.copy(at(f.deck - .05, 0, g)); sign.rotation.y = Math.PI; const other = put(new THREE.PlaneGeometry(w * 2, 1), banner(), parent); other.position.copy(at(f.deck + .05, 0, g));
}
let cloths = null, banners = null, meshes = null;
const cloth = () => cloths ||= new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, shininess: 4, map: canvas(512, 128, (x, w, h) => { x.fillStyle = '#15191b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ceff29'; x.font = fontOf(92); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SWFT SNOW', w * .5, h * .54); }, true) });
const banner = () => { if (banners) return banners; const map = canvas(2048, 160, (x, w, h) => { x.fillStyle = '#15191b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ceff29'; x.fillRect(0, 0, w, 10); x.fillRect(0, h - 10, w, 10); x.font = fontOf(112); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('SWFT SNOW', w * .14, h * .54); x.fillText('SWFT SNOW', w * .86, h * .54); x.fillStyle = '#ffffff'; x.fillText('STREET SESSION', w * .5, h * .54); }); return banners = new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, shininess: 4, map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .55 }); };
// Cloth hung on the barriers, four kinds in a row.
const hangings = () => meshes ||= new THREE.MeshPhongMaterial({ side: THREE.DoubleSide, shininess: 4, map: canvas(2048, 192, (x, W, h) => [['#15191b', '#ceff29', 'SWFT SNOW'], ['#1f5fb8', '#f3f2ec', 'STREET SESSION'], ['#e0392f', '#f3f2ec', 'SWFT SNOW'], ['#f3f2ec', '#15191b', 'STAND CLEAR OF THE LANDING']].forEach(([back, ink, text], i) => { x.fillStyle = back; x.fillRect(i * 512, 0, 512, h); x.fillStyle = ink; let z = 150; do x.font = fontOf(z); while (x.measureText(text).width > 470 && (z -= 6) > 20); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, i * 512 + 256, h * .54); })) });

/* Everything from `dressing()` in urban.js except the people, whom contestview.js draws because they move. `glow` is how bright the lamps are, 0 to 1. */
export function drawDressing(d, place, ground, parent, { glow = .6, title = 'STREET SESSION' } = {}) {
  // Many of the same thing, in stretches of 90 metres, so that what is out of the picture isn't drawn.
  const sOf = l => l.s ?? l[0]?.s ?? l[2] ?? 0;
  const many = (g, m, list, set, shade = true) => { const parts = new Map(); for (const l of list) { const k = Math.floor(sOf(l) / 90); parts.has(k) ? parts.get(k).push(l) : parts.set(k, [l]); }
    for (const part of parts.values()) { const x = new THREE.InstancedMesh(g, m, part.length), o = new THREE.Object3D(); part.forEach((l, i) => { o.position.set(0, 0, 0); o.rotation.set(0, 0, 0); o.scale.setScalar(1); set(o, l, i); o.updateMatrix(); x.setMatrixAt(i, o.matrix); }); x.castShadow = shade; x.receiveShadow = true; x.computeBoundingSphere(); parent.add(x); } };
  const ends = b => [place(b.s, b.x, ground(b.s, b.x)), place(b.s + 2.3, b.to, ground(b.s + 2.3, b.to))], turn = (o, a, b) => { o.position.addVectors(a, b).multiplyScalar(.5); o.lookAt(b); };
  // Crowd barriers: a frame of steel tube with bars in it, hooked together, most of them with a cloth over the front.
  const frame = weldAll([[2.2, 1.08], [2.2, .16]].map(([l, y]) => new THREE.CylinderGeometry(.019, .019, l, 4, 1, true).rotateX(Math.PI / 2).translate(0, y, 0)).concat([-1.1, 1.1].map(z => new THREE.CylinderGeometry(.019, .019, 1.08, 4, 1, true).translate(0, .54, z)), Array.from({ length: 9 }, (_, i) => new THREE.CylinderGeometry(.009, .009, .92, 3, 1, true).translate(0, .62, -.96 + i * .24)), [-.8, .8].map(z => new THREE.BoxGeometry(.6, .03, .05).translate(0, .02, z))));
  many(frame, steel(), d.barriers, (o, b) => turn(o, ...ends(b)), false);
  { const p = [], u = [], q = []; for (const b of d.barriers) if (b.cloth) { const [a, c] = ends(b), n = p.length / 3, k = -b.side * .04, l = b.art / 4 + .002, r = l + .246; p.push(a.x + k, a.y + .2, a.z + .06, c.x + k, c.y + .2, c.z - .06, c.x + k, c.y + 1.02, c.z - .06, a.x + k, a.y + 1.02, a.z + .06); const [e, f] = b.side > 0 ? [l, r] : [r, l]; u.push(e, 0, f, 0, f, 1, e, 1); q.push(n, n + 1, n + 2, n, n + 2, n + 3); }
    if (p.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); put(g, hangings(), parent, false); } }
  const stand = (o, t) => o.position.copy(place(t.s, t.x, ground(t.s, t.x)));
  // Light towers: a three-sided mast on feet, with six lamps in two rows aimed at the snow.
  const mast = [], H = 8.6; for (const [x, z] of [[.18, 0], [-.12, .17], [-.12, -.17]]) mast.push(new THREE.CylinderGeometry(.028, .028, H, 4, 1, true).translate(x, H / 2, z)); for (let i = 0; i < 14; i++) for (const a of [0, 2.1, 4.2]) mast.push(new THREE.CylinderGeometry(.012, .012, .44, 3, 1, true).rotateZ(i % 2 ? 1 : -1).rotateY(a).translate(0, .3 + i * .6, 0)); for (const z of [-.9, .9]) mast.push(new THREE.BoxGeometry(.07, .06, 1.9).rotateY(z).translate(0, .06, 0)); mast.push(new THREE.BoxGeometry(.08, .08, 2.4).translate(0, H - .1, 0), new THREE.BoxGeometry(.08, .08, 2.4).translate(0, H - .8, 0));
  many(weldAll(mast), dark(), d.towers, (o, t) => { stand(o, t); if (t.side < 0) o.rotation.y = Math.PI; });
  const lamps = d.towers.flatMap(t => [0, 1].flatMap(r => [-.8, 0, .8].map(z => [t, H - .1 - r * .7, z])));
  many(new THREE.CylinderGeometry(.24, .15, .26, 10).rotateZ(Math.PI / 2 - .55), dark(), lamps, (o, [t, y, z]) => { stand(o, t); o.position.y += y; o.position.z += z; o.position.x -= t.side * .16; if (t.side < 0) o.rotation.y = Math.PI; }, false);
  many(new THREE.CircleGeometry(.22, 12), new THREE.MeshBasicMaterial({ color: '#fff4d8', side: THREE.DoubleSide }), lamps, (o, [t, y, z]) => { stand(o, t); o.position.y += y - .09; o.position.z += z; o.position.x -= t.side * .3; o.rotation.set(0, -t.side * Math.PI / 2, 0); o.rotateX(.55); }, false);
  // Loudspeakers, four high.
  many(weldAll([0, 1, 2, 3].map(i => new THREE.BoxGeometry(.7, .56, .95).translate(0, .3 + i * .58, 0))), dark(), d.speakers, stand);
  many(new THREE.CircleGeometry(.2, 12).rotateY(-Math.PI / 2), paint('#4a5058', { side: THREE.DoubleSide }), d.speakers.flatMap(t => [0, 1, 2, 3].flatMap(i => [-.23, .23].map(z => [t, .3 + i * .58, z]))), (o, [t, y, z]) => { stand(o, t); o.position.y += y; o.position.z += z; o.position.x -= t.side * .36; }, false);
  // Strings of lamps over the street.
  const wire = [], bulbs = [], half = Math.max(8, ...d.barriers.slice(0, 1).map(b => Math.abs(b.x))) + 2.4;
  for (const t of d.strings) { const g = ground(t.s, 0), c = place(t.s, 0, g + t.up); let was = null; for (let i = 0; i <= 26; i++) { const x = -half + 2 * half * i / 26, y = c.y + 1.3 * (x / half) ** 2, p = V(c.x + x, y, c.z + (i % 2 ? .02 : 0)); if (was) wire.push(was.x, was.y, was.z, p.x, p.y, p.z); if (i % 26) bulbs.push([p.x, y - .09, p.z]); was = p; } }
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wire, 3)); parent.add(new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#15181c' }))); many(new THREE.SphereGeometry(.055, 5, 3), new THREE.MeshBasicMaterial({ color: '#ffd890' }), bulbs, (o, p) => o.position.set(...p), false); }
  // A soft glow round every lamp.
  { const pts = [...bulbs.map(p => [...p, 0]), ...lamps.filter((_, i) => i % 3 === 1).map(([t, y]) => { const p = place(t.s, t.x - t.side * .4, ground(t.s, t.x) + y); return [p.x, p.y, p.z, 1]; })], map = canvas(64, 64, x => { const r = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (let i = 0; i <= 12; i++) { const k = i / 12; r.addColorStop(k, `rgba(255,${226 - 40 * k | 0},${170 - 70 * k | 0},${(1 - k) ** 3})`); } x.fillStyle = r; x.fillRect(0, 0, 64, 64); });
    for (const big of [0, 1]) { const at = pts.filter(p => p[3] === big); if (!at.length) continue; const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at.flatMap(p => p.slice(0, 3)), 3)); parent.add(new THREE.Points(g, new THREE.PointsMaterial({ map, size: big ? 2.2 + 3 * glow : .5 + .6 * glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: .35 + .6 * glow }))); } }
  for (const t of d.banners) for (const k of [0, 1]) { const m = put(new THREE.PlaneGeometry(half * 1.1, 1.25), banner(), parent); m.position.copy(place(t.s + k * .04, 0, ground(t.s, 0) + t.up)); m.rotation.y = k ? 0 : Math.PI; } // reads from both sides
  // Scaffold decks against the houses, and footbridges.
  const rail = (a, b, m = steel()) => { for (const y of [.55, 1.05]) pole(a.clone().setY(a.y + y), b.clone().setY(b.y + y), .022, m, parent); };
  for (const t of d.decks) { const mid = (t.from + t.to) / 2, y = ground(mid, Math.sign(t.x) * 12) + t.up, l = t.to - t.from; box(t.deep, .08, l, wood(), place(mid, t.x + t.side * t.deep / 2, y - .04), parent);
    for (let s = t.from; s <= t.to + .1; s += l / 4) for (const x of [0, t.deep]) pole(place(s, t.x + t.side * x, ground(s, t.x) - .3), place(s, t.x + t.side * x, y + 1.1), .028, steel(), parent); rail(place(t.from, t.x, y), place(t.to, t.x, y)); const m = put(new THREE.PlaneGeometry(l, .8), t.side > 0 ? banner() : cloth(), parent); m.position.copy(place(mid, t.x - t.side * .05, y - .55)); m.rotation.y = -t.side * Math.PI / 2; }
  for (const b of d.bridges) { const y = ground(b.s, 0) + b.up, c = place(b.s, 0, y); box(b.half * 2, .35, 2.6, paint('#4a525c'), c.clone().setY(y - .2), parent); for (const z of [-1.25, 1.25]) { const m = put(new THREE.PlaneGeometry(b.half * 2, .95), z < 0 ? banner() : paint('#38424d', { side: THREE.DoubleSide }), parent); m.position.set(c.x, y + .5, c.z + z); m.rotation.y = z < 0 ? Math.PI : 0; pole(V(c.x - b.half, y + 1.02, c.z + z), V(c.x + b.half, y + 1.02, c.z + z), .03, steel(), parent); }
    for (const x of [-1, 1]) box(.5, b.up + 1, 2.2, paint('#59626d'), place(b.s, x * (b.half - .3), y - b.up / 2 - .4), parent); }
  // Steps for the crowd round the end.
  for (const t of d.terraces) for (const b of d.barriers) { if (b.side !== t.side || b.s < t.from || b.s > t.to) continue; for (let i = 1; i < t.steps; i++) { const x = (b.x + b.to) / 2 + t.side * (.5 + i * .72); if (Math.abs(x) > (d.deep || 1e9)) break; box(.72, .42 * i + .5, 2.32, paint(i % 2 ? '#7d858f' : '#8d959f'), place(b.s + 1.15, x, ground(b.s + 1.15, Math.sign(x) * 12) + .21 * i - .26), parent); } }
  // The big screen past the finish.
  { const s = d.screen.s, y = ground(s, 0), map = canvas(1024, 512, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, '#12161a'); g.addColorStop(1, '#24303c'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#ceff29'; for (let i = 0; i < 9; i++) x.fillRect(60 + i * 104, h - 40 - 90 * rand(i + 2), 60, 90 * rand(i + 2)); x.font = fontOf(190); x.textAlign = 'center'; x.fillText('SWFT SNOW', w / 2, h * .47); x.fillStyle = '#fff'; x.font = fontOf(84); x.fillText(title, w / 2, h * .68); });
    const m = put(new THREE.PlaneGeometry(11, 5.5), new THREE.MeshBasicMaterial({ map }), parent, false); m.position.copy(place(s, 0, y + 6.2)); m.rotation.y = Math.PI; box(11.6, 6.1, .5, dark(), place(s + .32, 0, y + 6.2), parent); for (const x of [-5, 5]) box(.5, 7, .5, dark(), place(s + .5, x, y + 2.6), parent); }
}
/* A blow-up arch you ride under, `half` metres to each foot. Ours, in the colours of the game. */
export function drawArch(place, y, half, parent, word = 'SWFT SNOW') {
  const N = 28, R = .62, M = 14, p = [], u = [], q = [], high = 5.2; for (let i = 0; i <= N; i++) { const t = Math.PI * i / N, c = Math.cos(t), n = Math.sin(t), X = -half * Math.sign(c) * Math.abs(c) ** .72, Y = high * n ** .72, lean = Math.atan2(n * half, c * high); for (let j = 0; j <= M; j++) { const a = 2 * Math.PI * j / M, r = R * Math.cos(a), w = place(0, X - r * Math.cos(lean), y + Math.max(-.2, Y + r * Math.sin(lean))); p.push(w.x, w.y, w.z + R * Math.sin(a)); u.push(i / N, j / M); if (i && j) { const k = i * (M + 1) + j; q.push(k - M - 2, k - 1, k - M - 1, k - M - 1, k - 1, k); } } }
  const map = canvas(2048, 256, (x, w, h) => { x.fillStyle = '#15191b'; x.fillRect(0, 0, w, h); x.fillStyle = '#ceff29'; for (const a of [0, .3, .64, .94]) x.fillRect(a * w, 0, .06 * w, h); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(q); g.computeVertexNormals(); put(g, new THREE.MeshPhongMaterial({ map, side: THREE.DoubleSide, shininess: 40, specular: '#3a4048' }), parent);
  const sign = canvas(1024, 220, (x, w, h) => { x.fillStyle = '#ceff29'; x.fillRect(0, 0, w, h); x.fillStyle = '#15191b'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = fontOf(200); x.fillText(word, w / 2, h * .55); });
  for (const k of [-1, 1]) { const m = put(new THREE.PlaneGeometry(5.2, 1.1), new THREE.MeshPhongMaterial({ map: sign }), parent); m.position.copy(place(0, 0, y + high)); m.position.z += k * (R + .03); m.rotation.y = k < 0 ? Math.PI : 0; }
}
function weldAll(list) { const p = [], n = []; for (const g of list) { const f = g.index ? g.toNonIndexed() : g; p.push(...f.attributes.position.array); n.push(...f.attributes.normal.array); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return g; }

/* A street full of rails is hundreds of small pieces. Pieces that wear the same material and hold the same details are joined into one, in stretches of `long`
   metres so that what is behind you is still left out. Moving things and instanced ones stay as they are. */
export function fuse(group, long = 80) {
  group.updateMatrixWorld(true); const up = new THREE.Matrix4().copy(group.matrixWorld).invert(), sets = new Map(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = V();
  group.traverse(o => { if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.userData.keep) return; const names = Object.keys(o.geometry.attributes).sort().join(); M.multiplyMatrices(up, o.matrixWorld); if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); v.copy(o.geometry.boundingSphere.center).applyMatrix4(M); const k = [o.material.uuid, names, o.castShadow, o.renderOrder, Math.floor(v.z / long)].join('|'); if (!sets.has(k)) sets.set(k, []); sets.get(k).push(o); });
  for (const list of sets.values()) {
    if (list.length < 2) continue; const names = Object.keys(list[0].geometry.attributes), out = Object.fromEntries(names.map(n => [n, []])), q = [];
    for (const o of list) { M.multiplyMatrices(up, o.matrixWorld); N.getNormalMatrix(M); const g = o.geometry, at = out.position.length / 3;
      for (const n of names) { const a = g.attributes[n]; for (let i = 0; i < a.count; i++) if (n === 'position') { v.fromBufferAttribute(a, i).applyMatrix4(M); out[n].push(v.x, v.y, v.z); } else if (n === 'normal') { v.fromBufferAttribute(a, i).applyMatrix3(N).normalize(); out[n].push(v.x, v.y, v.z); } else for (let k = 0; k < a.itemSize; k++) out[n].push(a.array[i * a.itemSize + k]); }
      if (g.index) for (const i of g.index.array) q.push(at + i); else for (let i = 0; i < g.attributes.position.count; i++) q.push(at + i); }
    const g = new THREE.BufferGeometry(); for (const n of names) g.setAttribute(n, new THREE.Float32BufferAttribute(out[n], list[0].geometry.attributes[n].itemSize)); g.setIndex(q); const m = new THREE.Mesh(g, list[0].material); m.castShadow = list[0].castShadow; m.receiveShadow = list[0].receiveShadow; m.renderOrder = list[0].renderOrder; group.add(m);
    for (const o of list) { o.removeFromParent(); o.geometry.dispose(); }
  }
  return group;
}
