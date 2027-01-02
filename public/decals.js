/* Printing on hard gear and straps: a name, a few stickers and a bandana's pattern. All of it is drawn here in code, on one small picture
   shared by every rider, so there is nothing to download and one more thing to draw for each rider near you. No real brands. */
import * as THREE from './vendor/three-0.170.0.module.min.js';
import { shine } from './stuff.js';
const W = 1024, H = 768;
// Where each print sits on the picture: left, top, width, height
const SPOT = { name: [8, 8, 360, 100], send: [384, 8, 208, 104], peak: [608, 8, 112, 112], bolt: [736, 8, 96, 96], jaw: [8, 516, 640, 244], strap: [8, 132, 1008, 88], paisley: [8, 240, 1008, 264] };
const FONT = 'italic 900 %px "Barlow Condensed","Arial Narrow",Impact,sans-serif';
function draw(g) {
  const say = (t, x, y, px, wide) => { g.font = FONT.replace('%', px); g.textBaseline = 'middle'; g.textAlign = 'center'; g.fillText(t, x, y, wide); };
  g.fillStyle = '#fff'; say('SWFT SNOW', 188, 62, 82, 340);
  { const [x, y, w, h] = SPOT.send; g.fillStyle = '#f3c62f'; g.beginPath(); g.roundRect(x + 4, y + 4, w - 8, h - 8, 16); g.fill(); g.lineWidth = 5; g.strokeStyle = '#17191b'; g.beginPath(); g.roundRect(x + 12, y + 12, w - 24, h - 24, 10); g.stroke(); g.fillStyle = '#17191b'; say('SEND IT', x + w / 2, y + h / 2 + 4, 62, w - 40); }
  { const [x, y, w] = SPOT.peak, c = x + w / 2, m = y + w / 2; g.save(); g.beginPath(); g.arc(c, m, w / 2 - 3, 0, 7); g.fillStyle = '#f4f2ea'; g.fill(); g.beginPath(); g.arc(c, m, w / 2 - 9, 0, 7); g.clip(); g.fillStyle = '#2b6f9e'; g.fillRect(x, y, w, w); g.fillStyle = '#ff8a3c'; g.beginPath(); g.arc(c + 16, m - 14, 15, 0, 7); g.fill();
    g.fillStyle = '#1d2b38'; g.beginPath(); g.moveTo(x, y + w); g.lineTo(c - 12, m - 26); g.lineTo(c + 14, m + 12); g.lineTo(c + 28, m - 4); g.lineTo(x + w, y + w); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(c - 12, m - 26); g.lineTo(c + 1, m - 5); g.lineTo(c - 9, m - 8); g.lineTo(c - 16, m); g.lineTo(c - 24, m - 6); g.fill(); g.restore(); }
  { const [x, y, w] = SPOT.bolt, c = x + w / 2, m = y + w / 2; g.fillStyle = '#c8432b'; g.beginPath(); g.arc(c, m, w / 2 - 3, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); for (const [a, b] of [[10, -34], [-20, 6], [-2, 6], [-10, 34], [20, -8], [2, -8]]) g.lineTo(c + a, m + b); g.fill(); }
  { const [x, y, w, h] = SPOT.strap; g.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const c = x + w * (i + .5) / 4; say('SWFT SNOW', c - 26, y + h / 2 + 3, 42, 160); for (let k = 0; k < 3; k++) { const l = c + 66 + k * 15; g.beginPath(); g.moveTo(l + 14, y + 22); g.lineTo(l + 23, y + 22); g.lineTo(l + 9, y + h - 22); g.lineTo(l, y + h - 22); g.fill(); } } }
  { const [x, y, w] = SPOT.jaw, c = x + w / 2; g.fillStyle = '#fff'; for (const k of [-1, 1]) { g.beginPath(); g.ellipse(c + k * 15, y + 34, 9, 20, k * -.32, 0, 7); g.fill(); g.beginPath(); g.moveTo(c + k * 300, y + 20); g.quadraticCurveTo(c + k * 200, y + 40, c + k * 168, y + 74); g.quadraticCurveTo(c + k * 225, y + 74, c + k * 306, y + 58); g.fill();
      g.beginPath(); g.moveTo(c + k * 262, y + 96); g.quadraticCurveTo(c + k * 250, y + 190, c + k * 120, y + 226); g.lineTo(c, y + 232); g.lineTo(c, y + 212); g.quadraticCurveTo(c + k * 200, y + 208, c + k * 214, y + 104); g.fill(); }
    for (let i = -6; i <= 6; i++) for (const [t, h] of [[82, 50], [138, 46]]) { const q = 1 - Math.abs(i) * .045, b = h * q, X = c + i * 27 * (1 - Math.abs(i) * .008), top = y + t - Math.abs(i) ** 2 * .6 + (t < 100 ? h - b : 0); g.beginPath(); g.roundRect(X - 11 * q, top, 22 * q, b, [6, 6, 9, 9]); g.fill(); } }
  { const [x, y, w, h] = SPOT.paisley; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = g.strokeStyle = '#fff'; g.lineCap = 'round';
    const drop = (cx, cy, r, turn) => { g.save(); g.translate(cx, cy); g.rotate(turn); for (const [k, line] of [[1, 3], [.62, 2.4]]) { const q = r * k; g.lineWidth = line; g.beginPath(); g.moveTo(0, q); g.bezierCurveTo(-q * 1.1, q * .9, -q * .9, -q * .5, q * .35, -q * 1.25); g.bezierCurveTo(q * .15, -q * .5, q * 1.05, q * .1, 0, q); g.stroke(); } g.beginPath(); g.arc(-r * .05, r * .32, r * .2, 0, 7); g.fill(); for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 1.5 + .7; g.beginPath(); g.arc(Math.cos(a) * r * 1.05 - 1, Math.sin(a) * r * 1.02 + r * .1, 2, 0, 7); g.fill(); } g.restore(); };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 17; i++) { const cx = x + 22 + i * 62 + (j % 2) * 31, cy = y + 40 + j * 66; if ((i + j) % 2) drop(cx, cy, 20, (i * 7 + j * 3) % 5 * 1.2); else { for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.beginPath(); g.ellipse(cx + Math.cos(a) * 9, cy + Math.sin(a) * 9, 6, 3, a, 0, 7); g.fill(); } g.beginPath(); g.arc(cx, cy, 2.6, 0, 7); g.fill(); } }
    for (const k of [8, h - 8]) { g.lineWidth = 3; g.beginPath(); g.moveTo(x, y + k); g.lineTo(x + w, y + k); g.stroke(); } g.restore(); }
}
/* A piece of surface from f(u, v), u going the way you read it and v going up, showing one print. The bandana hangs down, so its v does too. */
export function patch(f, name) {
  const [nu, nv] = { strap: [48, 3], paisley: [84, 28], jaw: [36, 20] }[name] || [12, 6], [x, y, w, h] = SPOT[name], pos = [], uv = [], idx = [], down = name === 'paisley';
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv; pos.push(...f(u, v)); uv.push((x + u * w) / W, 1 - (y + (down ? v : 1 - v) * h) / H); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; down ? idx.push(a, b, a + 1, a + 1, b, b + 1) : idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Joins the prints into one shape, each with its colour. There is no canvas in the tests, and then nothing is printed.
export const inked = typeof document === 'undefined' ? null : parts => {
  const out = { position: [], normal: [], uv: [] }, col = [], idx = [], c = new THREE.Color(); let n = 0;
  for (const [g, tone] of parts) { c.set(tone); for (const k in out) for (const v of g.attributes[k].array) out[k].push(v); for (const i of g.index.array) idx.push(i + n); const m = g.attributes.position.count; for (let i = 0; i < m; i++) col.push(c.r, c.g, c.b); n += m; g.dispose(); }
  const g = new THREE.BufferGeometry(); for (const k in out) g.setAttribute(k, new THREE.Float32BufferAttribute(out[k], k === 'uv' ? 2 : 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx); return g;
};
let picture;
export function decal() {
  if (!picture) { const c = document.createElement('canvas'); c.width = W; c.height = H; draw(c.getContext('2d')); picture = new THREE.CanvasTexture(c); picture.colorSpace = THREE.SRGBColorSpace; picture.anisotropy = 8; }
  const m = new THREE.MeshStandardMaterial({ map: picture, vertexColors: true, roughness: .5, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }); m.onBeforeCompile = s => shine(s); m.customProgramCacheKey = () => 'decal'; return m;
}
